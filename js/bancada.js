/*
 * bancada.js — a mesa do laboratório: protoboard interativa, fonte de 5 V e multímetro.
 * Desenha tudo num <svg> e usa o Simulador para saber o que acende (ou queima!).
 */
const Bancada = (() => {
  'use strict';

  // ---------------------------------------------------------------- geometria da placa
  const P = 26;                 // distância entre furos
  const COLS = 24;
  const PAD = 20;
  const BX = 196, BY = 16;      // canto da protoboard (a fonte fica à esquerda)
  const LINHAS = 'abcdefghij';
  const xCol = c => BX + PAD + P / 2 + c * P;
  const Y_A = BY + 90;
  const yLinha = l => (l < 5 ? Y_A + l * P : Y_A + 4 * P + 50 + (l - 5) * P);
  const TRILHAS = {
    tp: { y: BY + 26, no: 'TP', sinal: '+' },
    tn: { y: BY + 26 + P, no: 'TN', sinal: '−' },
    bp: { y: yLinha(9) + P + 12, no: 'BP', sinal: '+' },
    bn: { y: yLinha(9) + 2 * P + 12, no: 'BN', sinal: '−' },
  };
  const LARG = COLS * P + PAD * 2;
  const ALT = TRILHAS.bn.y + 26 - BY;
  const W = BX + LARG + 200;
  const H = BY + ALT + 16;
  const MM_X = BX + LARG + 24;  // multímetro

  const furos = new Map();
  for (let c = 0; c < COLS; c++) {
    for (let l = 0; l < 10; l++) {
      const id = LINHAS[l] + (c + 1);
      furos.set(id, { id, x: xCol(c), y: yLinha(l), no: (l < 5 ? 'S' : 'I') + (c + 1), coluna: c + 1, metade: l < 5 ? 'a–e' : 'f–j' });
    }
    if (c % 6 !== 5) {
      for (const [t, info] of Object.entries(TRILHAS)) {
        const id = t + (c + 1);
        furos.set(id, { id, x: xCol(c), y: info.y, no: info.no, trilha: t });
      }
    }
  }
  // Pinos do Arduino UNO (só aparecem nos desafios de Arduino). O 5V e o GND são as trilhas + e −.
  const ARD_X = 160;
  const PINOS_ARDUINO = [
    { id: 'ard5V', rotulo: '5V', y: 72, no: 'TP' }, { id: 'ardGND1', rotulo: 'GND', y: 98, no: 'TN' },
    { id: 'ardGND2', rotulo: 'GND', y: 160, no: 'TN' },
    ...[13, 12, 11, 10, 9, 8, 7].map((p, i) => ({ id: 'ard' + p, rotulo: ([11, 10, 9].includes(p) ? '~' : '') + p, y: 186 + i * 26, no: 'D' + p })),
  ];
  for (const p of PINOS_ARDUINO) furos.set(p.id, { id: p.id, x: ARD_X, y: p.y, no: p.no, arduino: p.rotulo });
  const noBase = id => furos.get(id).no;
  const grupos = new Map();
  for (const f of furos.values()) {
    if (f.arduino) continue;
    if (!grupos.has(f.no)) grupos.set(f.no, []);
    grupos.get(f.no).push(f);
  }

  const CORES_FIO = [
    { nome: 'vermelho', hex: '#e63946' }, { nome: 'preto', hex: '#26262b' }, { nome: 'amarelo', hex: '#f4c430' },
    { nome: 'verde', hex: '#2a9d8f' }, { nome: 'azul', hex: '#3a86ff' }, { nome: 'laranja', hex: '#f77f00' },
  ];

  // ---------------------------------------------------------------- estado
  let svg, camadas, el = {};
  let config = null;
  let pecas = [];
  let sondas = { v: null, p: null };
  let modoMM = 'V';           // seletor do multímetro: 'V' (tensão) ou 'Ω' (resistência)
  let ligada = false;
  let resultado = null;
  let ferramenta = null;      // { tipo, valor?, cor?, qual? }
  let ferramentas = [];
  let primeiro = null;        // primeiro furo escolhido
  let selecionada = null;     // id da peça ou 'sonda-v'/'sonda-p'
  let hover = null;
  let historico = [];
  let contador = 0;
  let modoArduino = false;
  const energizada = () => (modoArduino ? Arduino.rodando : ligada);
  // para saber se algo piscou/apitou: conta as vezes que apagou depois de aceso
  let piscadas = {}, bipes = {}, antes = {};
  const recemQueimados = new Set();
  const som = nome => { if (typeof Som !== 'undefined') Som.tocar(nome); };
  const reduzirMovimento = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  // celular/tablet: o dedo cobre o furo, então dá para arrastar até o furo certo e soltar
  const TOQUE = window.matchMedia && window.matchMedia('(pointer: coarse)').matches;
  let toque = null, ultimoToque = 0;

  // ---------------------------------------------------------------- utilidades
  function escurecer(hex, f = 0.65) {
    const n = parseInt(hex.slice(1), 16);
    const r = Math.round((n >> 16) * f), g = Math.round(((n >> 8) & 255) * f), b = Math.round((n & 255) * f);
    return `rgb(${r},${g},${b})`;
  }
  function fmtCorrente(i) {
    const a = Math.abs(i);
    if (a < 1e-5) return '0.00 mA';
    if (a < 1) return `${(i * 1000).toFixed(a < 0.01 ? 2 : 1)} mA`;
    return `${i.toFixed(2)} A`;
  }
  const ocupado = id => pecas.some(p => p.a === id || p.b === id);
  function nomePeca(p) {
    if (p.tipo === 'resistor') return `O resistor de ${Arte.ohms(p.valor)}`;
    if (p.tipo === 'led') return `O LED ${p.cor}`;
    if (p.tipo === 'buzzer') return 'O buzzer';
    if (p.tipo === 'motor') return 'O motor';
    return 'O fio';
  }
  function descreverFuro(f) {
    if (f.arduino) {
      if (f.no === 'TP') return 'Pino 5V do Arduino: já está ligado na trilha + da protoboard.';
      if (f.no === 'TN') return 'Pino GND (terra, 0 V) do Arduino: já está ligado na trilha − da protoboard.';
      return `Pino digital ${f.arduino} do Arduino: o programa liga (HIGH = 5 V) e desliga (LOW = 0 V) este pino.`;
    }
    if (f.trilha) {
      const t = TRILHAS[f.trilha];
      return `Trilha ${t.sinal}: todos os furos desta linha estão ligados ao ${t.sinal === '+' ? 'positivo (+)' : 'negativo (−)'} da fonte.`;
    }
    return `Coluna ${f.coluna} (${f.metade}): estes 5 furos estão ligados entre si por dentro da placa.`;
  }

  // ---------------------------------------------------------------- desenho fixo
  function desenharPlaca() {
    let s = `<rect x="${BX}" y="${BY}" width="${LARG}" height="${ALT}" rx="10" fill="#f3f2ee" stroke="#d8d6cf" stroke-width="2"/>`;
    const c1 = yLinha(4) + P / 2 + 4, c2 = yLinha(5) - P / 2 - 4;
    s += `<rect x="${BX + 6}" y="${c1}" width="${LARG - 12}" height="${c2 - c1}" rx="4" fill="#e2e0d9"/>`;
    for (const [t, info] of Object.entries(TRILHAS)) {
      const cor = info.sinal === '+' ? '#e05555' : '#4f7fe0';
      const yl = t === 'tp' || t === 'bp' ? info.y - 12 : info.y + 12;
      s += `<path d="M${BX + 12} ${yl} H${BX + LARG - 12}" stroke="${cor}" stroke-width="2"/>`;
      s += `<text x="${BX + LARG - 8}" y="${info.y + 4}" font-size="13" font-weight="800" fill="${cor}" text-anchor="end">${info.sinal}</text>`;
    }
    for (let c = 0; c < COLS; c++) {
      s += `<text x="${xCol(c)}" y="${Y_A - 13}" font-size="12" font-weight="700" fill="#7d7a72" text-anchor="middle">${c + 1}</text>`;
      s += `<text x="${xCol(c)}" y="${yLinha(9) + 21}" font-size="12" font-weight="700" fill="#7d7a72" text-anchor="middle">${c + 1}</text>`;
    }
    for (let l = 0; l < 10; l++) s += `<text x="${BX + 12}" y="${yLinha(l) + 4.5}" font-size="13" font-weight="700" fill="#7d7a72" text-anchor="middle">${LINHAS[l]}</text>`;
    for (const f of furos.values()) if (!f.arduino) s += `<rect x="${f.x - 4.5}" y="${f.y - 4.5}" width="9" height="9" rx="2" fill="#3b3b3b"/>`;
    return s;
  }

  // fio fixo de um ponto até a ponta esquerda de uma trilha
  function fioFixo(de, trilha, cor) {
    const ate = { x: BX + 10, y: TRILHAS[trilha].y };
    return `<path d="M${de.x} ${de.y} C ${de.x + 30} ${de.y + (ate.y < de.y ? -60 : 60)}, ${ate.x - 50} ${ate.y}, ${ate.x} ${ate.y}" stroke="${cor}" stroke-width="5" fill="none" stroke-linecap="round"/>`;
  }
  const presilhas = () => Object.keys(TRILHAS).map(t => `<rect x="${BX + 6}" y="${TRILHAS[t].y - 4}" width="8" height="8" rx="2" fill="#b8bcc2"/>`).join('');

  function desenharArduino() {
    const ligado = Arduino.rodando;
    const p13 = Arduino.pinos[13];
    const l13 = ligado && (p13.tom || (p13.modo === 'OUTPUT' && p13.valor === 'HIGH'));
    let s = `
      <rect x="34" y="8" width="52" height="46" fill="#c9ced6" stroke="#8a909a" stroke-width="2"/>
      <rect x="104" y="12" width="44" height="38" fill="#222"/>
      <rect x="14" y="26" width="166" height="384" rx="6" fill="#1d5fa0" stroke="#123f6e" stroke-width="3"/>
      <rect x="24" y="72" width="14" height="14" fill="#d62828" stroke="#7a1010" stroke-width="2"/>
      <text x="31" y="100" font-size="8" fill="#cfe3f5" text-anchor="middle">RESET</text>
      <circle cx="58" cy="128" r="10" fill="none" stroke="#fff" stroke-width="3"/><circle cx="78" cy="128" r="10" fill="none" stroke="#fff" stroke-width="3"/>
      <text x="58" y="132" font-size="11" font-weight="700" fill="#fff" text-anchor="middle">−</text><text x="78" y="132" font-size="11" font-weight="700" fill="#fff" text-anchor="middle">+</text>
      <text x="68" y="162" font-size="20" font-weight="700" fill="#fff" text-anchor="middle">UNO</text>
      <rect x="48" y="200" width="40" height="150" fill="#1b1b1b"/>
      ${Array.from({ length: 10 }, (_, i) => `<rect x="44" y="${206 + i * 14}" width="4" height="6" fill="#b8bcc2"/><rect x="88" y="${206 + i * 14}" width="4" height="6" fill="#b8bcc2"/>`).join('')}
      <text x="68" y="280" font-size="8" fill="#888" text-anchor="middle" transform="rotate(-90 68 280)">ATMEGA328P</text>
      <rect x="112" y="70" width="10" height="6" fill="${ligado ? '#2ee66b' : '#245238'}"/>
      <text x="117" y="88" font-size="8" fill="#cfe3f5" text-anchor="middle">ON</text>
      ${l13 ? '<rect x="104" y="176" width="26" height="18" fill="#ffb43b" opacity=".35"/>' : ''}
      <rect x="112" y="182" width="10" height="6" fill="${l13 ? '#ffb43b' : '#6b4a1e'}"/>
      <text x="117" y="200" font-size="8" fill="#cfe3f5" text-anchor="middle">L</text>
      <text x="96" y="428" font-size="12" font-weight="700" fill="#cfc8da" text-anchor="middle" letter-spacing="1">ARDUINO UNO</text>
      <rect x="${ARD_X - 9}" y="60" width="18" height="50" fill="#111"/>
      <rect x="${ARD_X - 9}" y="148" width="18" height="${PINOS_ARDUINO[PINOS_ARDUINO.length - 1].y - 136}" fill="#111"/>`;
    for (const p of PINOS_ARDUINO) {
      s += `<rect x="${ARD_X - 4.5}" y="${p.y - 4.5}" width="9" height="9" fill="#3b3b3b" stroke="#c9a227" stroke-width="1.5"/>`;
      s += `<text x="${ARD_X - 14}" y="${p.y + 3.5}" font-size="10" font-weight="700" fill="#fff" text-anchor="end">${p.rotulo}</text>`;
    }
    const v5 = furos.get('ard5V'), gnd = furos.get('ardGND1');
    s += fioFixo(v5, 'tp', '#e63946') + fioFixo(v5, 'bp', '#e63946') + fioFixo(gnd, 'tn', '#26262b') + fioFixo(gnd, 'bn', '#26262b') + presilhas();
    camadas.fonte.innerHTML = s;
  }

  function desenharFonte() {
    if (modoArduino) { desenharArduino(); return; }
    const curto = resultado && resultado.curto;
    const vTxt = !ligada ? '-.-- V' : curto ? 'CURTO!' : `${Simulador.FONTE_V.toFixed(2)} V`;
    const iTxt = ligada && !curto && resultado ? fmtCorrente(resultado.correnteFonte) : '';
    const corV = !ligada ? '#2b3d33' : curto ? '#ff5b5b' : '#69f0a5';
    const pos = { x: 118, y: 286 }, neg = { x: 154, y: 286 };
    let s = `
      <text x="94" y="128" font-size="13" font-weight="800" fill="#cfc8da" text-anchor="middle" letter-spacing="1">FONTE 5 V</text>
      <rect x="14" y="140" width="162" height="190" rx="12" fill="#26252c" stroke="#45434f" stroke-width="2"/>
      <rect x="28" y="156" width="134" height="76" rx="6" fill="#0c1410"/>
      <text x="154" y="190" font-size="20" font-family="ui-monospace,Consolas,monospace" font-weight="700" fill="${corV}" text-anchor="end" class="${curto ? 'curto-pisca' : ''}">${vTxt}</text>
      <text x="150" y="220" font-size="17" font-family="ui-monospace,Consolas,monospace" fill="#69f0a5" text-anchor="end">${iTxt}</text>
      <g id="fonte-botao" style="cursor:pointer">
        <rect x="26" y="262" width="62" height="40" rx="9" fill="${ligada ? '#2fbf71' : '#5a5866'}" stroke="${ligada ? '#7ff0b0' : '#77758a'}" stroke-width="2"/>
        <text x="57" y="288" font-size="15" font-weight="800" fill="#fff" text-anchor="middle">${ligada ? 'LIGADA' : 'LIGAR'}</text>
      </g>
      <text x="${pos.x}" y="266" font-size="16" font-weight="800" fill="#ff8a8a" text-anchor="middle">+</text>
      <text x="${neg.x}" y="266" font-size="16" font-weight="800" fill="#aab" text-anchor="middle">−</text>
      <circle cx="${pos.x}" cy="${pos.y}" r="11" fill="#d62828" stroke="#8b1414" stroke-width="2"/>
      <circle cx="${neg.x}" cy="${neg.y}" r="11" fill="#151515" stroke="#555" stroke-width="2"/>`;
    // fios fixos da fonte até as trilhas
    s += fioFixo(pos, 'tp', '#e63946') + fioFixo(pos, 'bp', '#e63946') + fioFixo(neg, 'tn', '#26262b') + fioFixo(neg, 'bn', '#26262b') + presilhas();
    camadas.fonte.innerHTML = s;
  }

  // ---------------------------------------------------------------- peças
  function caminhoFio(A, B) {
    const dx = B.x - A.x, dy = B.y - A.y, d = Math.hypot(dx, dy) || 1;
    const curva = Math.min(36, 8 + d * 0.18);
    let nx = -dy / d, ny = dx / d;
    if (ny > 0 || (ny === 0 && nx > 0)) { nx = -nx; ny = -ny; }
    return `M${A.x} ${A.y} Q${(A.x + B.x) / 2 + nx * curva} ${(A.y + B.y) / 2 + ny * curva} ${B.x} ${B.y}`;
  }

  function desenharFio(p, A, B, extra = '') {
    const d = caminhoFio(A, B);
    return `<g class="peca fio${extra}" data-peca="${p.id}">
      <path d="${d}" stroke="rgba(0,0,0,.22)" stroke-width="7" fill="none" stroke-linecap="round" transform="translate(1.5 2.5)"/>
      <path d="${d}" stroke="${escurecer(p.cor)}" stroke-width="7" fill="none" stroke-linecap="round"/>
      <path d="${d}" stroke="${p.cor}" stroke-width="4.5" fill="none" stroke-linecap="round"/>
      <path d="${d}" stroke="transparent" stroke-width="16" fill="none"/>
      <circle cx="${A.x}" cy="${A.y}" r="3.4" fill="#b8bcc2"/><circle cx="${B.x}" cy="${B.y}" r="3.4" fill="#b8bcc2"/>
    </g>`;
  }

  function geometria(A, B) {
    return {
      mx: (A.x + B.x) / 2, my: (A.y + B.y) / 2,
      ang: Math.atan2(B.y - A.y, B.x - A.x) * 180 / Math.PI,
      d: Math.hypot(B.x - A.x, B.y - A.y),
    };
  }

  function desenharResistor(p, A, B, extra = '') {
    const { mx, my, ang, d } = geometria(A, B);
    const L = Math.min(42, Math.max(16, d - 10));
    return `<g class="peca resistor${extra}" data-peca="${p.id}">
      <line x1="${A.x}" y1="${A.y}" x2="${B.x}" y2="${B.y}" stroke="#a7adb4" stroke-width="2.6" stroke-linecap="round"/>
      <g transform="translate(${mx} ${my}) rotate(${ang})">${Arte.resistorSVG(Arte.faixasDoValor(p.valor), { L, h: 13 })}</g>
      <line x1="${A.x}" y1="${A.y}" x2="${B.x}" y2="${B.y}" stroke="transparent" stroke-width="18"/>
      <circle cx="${A.x}" cy="${A.y}" r="2.6" fill="#8e949b"/><circle cx="${B.x}" cy="${B.y}" r="2.6" fill="#8e949b"/>
    </g>`;
  }

  function desenharLed(p, A, B, info, extra = '') {
    const { mx, my, ang } = geometria(A, B);
    const cor = Arte.COR_LED[p.cor];
    const brilho = info && !p.queimado ? info.brilho : 0;
    const corpo = p.queimado ? '#5a5a5a' : cor;
    let s = `<g class="peca led${extra}" data-peca="${p.id}">
      <path d="M${A.x} ${A.y} L${(A.x + mx) / 2} ${(A.y + my) / 2 - 3} L${mx} ${my}" stroke="#a7adb4" stroke-width="2.6" fill="none" stroke-linejoin="round"/>
      <line x1="${B.x}" y1="${B.y}" x2="${mx}" y2="${my}" stroke="#a7adb4" stroke-width="2.6"/>`;
    if (brilho > 0.02) {
      s += `<circle cx="${mx}" cy="${my}" r="${16 + 26 * brilho}" fill="url(#brilho-${p.cor})" opacity="${(0.35 + 0.65 * brilho).toFixed(2)}"/>`;
    }
    s += `<g transform="translate(${mx} ${my}) rotate(${ang})">
        <path d="M8.5 -6.16 A10.5 10.5 0 1 0 8.5 6.16 Z" fill="${p.queimado ? '#3d3d3d' : escurecer(cor, 0.8)}"/>
        <circle r="8" fill="${corpo}" opacity="${p.queimado ? 1 : brilho > 0.02 ? 1 : 0.62}"/>
        ${brilho > 0.02 ? `<circle r="${3 + 3 * brilho}" fill="#fff" opacity="${(0.4 + 0.5 * brilho).toFixed(2)}"/>` : ''}
        <circle cx="-2.6" cy="-2.6" r="2.4" fill="#fff" opacity=".6"/>
        ${p.queimado ? '<path d="M-5 -3 L-1 1 L-3 4 M2 -5 L4 -1 L1 3" stroke="#111" stroke-width="1.6" fill="none"/>' : ''}
      </g>
      <text x="${A.x - 8}" y="${A.y - 7}" font-size="11" font-weight="900" fill="#d62828" text-anchor="middle">+</text>
      <circle cx="${mx}" cy="${my}" r="13" fill="transparent"/>
      <line x1="${A.x}" y1="${A.y}" x2="${B.x}" y2="${B.y}" stroke="transparent" stroke-width="14"/>`;
    if (recemQueimados.has(p.id)) {
      s += `<g class="fumaca"><circle cx="${mx}" cy="${my - 6}" r="6" fill="#9a9a9a"/><circle cx="${mx + 5}" cy="${my - 10}" r="5" fill="#b5b5b5"/><circle cx="${mx - 4}" cy="${my - 12}" r="4" fill="#c9c9c9"/></g>`;
    }
    return s + '</g>';
  }

  function desenharBuzzer(p, A, B, info, extra = '') {
    const { mx, my } = geometria(A, B);
    const soando = info && info.soando;
    let s = `<g class="peca buzzer${extra}" data-peca="${p.id}">
      <line x1="${A.x}" y1="${A.y}" x2="${mx}" y2="${my}" stroke="#a7adb4" stroke-width="2.6"/>
      <line x1="${B.x}" y1="${B.y}" x2="${mx}" y2="${my}" stroke="#a7adb4" stroke-width="2.6"/>
      <circle cx="${mx}" cy="${my}" r="13" fill="#1b1b1b" stroke="#4a4a4a" stroke-width="2"/>
      <circle cx="${mx}" cy="${my}" r="3.5" fill="#555"/>
      <text x="${A.x - 8}" y="${A.y - 7}" font-size="11" font-weight="900" fill="#d62828" text-anchor="middle">+</text>`;
    if (soando) {
      s += [18, 25].map(r => `<path d="M${mx + r * 0.7} ${my - r * 0.7} A${r} ${r} 0 0 1 ${mx + r * 0.7} ${my + r * 0.7} M${mx - r * 0.7} ${my - r * 0.7} A${r} ${r} 0 0 0 ${mx - r * 0.7} ${my + r * 0.7}" stroke="#ff6ec7" stroke-width="2.5" fill="none" class="onda-som"/>`).join('');
    }
    return s + `<line x1="${A.x}" y1="${A.y}" x2="${B.x}" y2="${B.y}" stroke="transparent" stroke-width="16"/></g>`;
  }

  // Motor visto de cima, com uma hélice no eixo. A perna "a" é o terminal da marca vermelha.
  function desenharMotor(p, A, B, info, extra = '') {
    const { mx, my } = geometria(A, B);
    const girando = info && info.girando;
    const pas = [0, 120, 240].map(a => `<ellipse cx="0" cy="-10" rx="4.5" ry="10" fill="#ff6ec7" stroke="#b03a87" stroke-width="1.2" transform="rotate(${a})"/>`).join('');
    const giro = girando && !reduzirMovimento
      ? `<animateTransform attributeName="transform" type="rotate" from="0" to="${360 * info.sentido}" dur="${(0.3 / Math.max(info.velocidade, 0.05)).toFixed(2)}s" repeatCount="indefinite"/>` : '';
    let s = `<g class="peca motor${extra}" data-peca="${p.id}">
      <line x1="${A.x}" y1="${A.y}" x2="${mx}" y2="${my}" stroke="#a7adb4" stroke-width="2.6"/>
      <line x1="${B.x}" y1="${B.y}" x2="${mx}" y2="${my}" stroke="#a7adb4" stroke-width="2.6"/>
      <circle cx="${A.x}" cy="${A.y}" r="6" fill="none" stroke="#d62828" stroke-width="2.5"/>
      <circle cx="${mx}" cy="${my}" r="15" fill="#c3c8cf" stroke="#6f747c" stroke-width="2"/>
      <g transform="translate(${mx} ${my})"><g>${pas}<circle r="3.5" fill="#555"/>${giro}</g></g>`;
    if (girando) {
      // seta por cima do motor mostrando o sentido do giro, e a velocidade embaixo
      const r = 25, horario = info.sentido > 0;
      const g0 = horario ? -150 : -30, g1 = horario ? -30 : -150, rad = g1 * Math.PI / 180;
      const ponto = g => [mx + r * Math.cos(g * Math.PI / 180), my + r * Math.sin(g * Math.PI / 180)];
      const [x0, y0] = ponto(g0), [x1, y1] = ponto(g1);
      const dir = (horario ? Math.atan2(Math.cos(rad), -Math.sin(rad)) : Math.atan2(-Math.cos(rad), Math.sin(rad))) * 180 / Math.PI;
      const rpm = (Math.round(info.rpm / 100) * 100).toLocaleString('pt-BR');
      s += `<path d="M${x0} ${y0} A${r} ${r} 0 0 ${horario ? 1 : 0} ${x1} ${y1}" stroke="#1f9d5c" stroke-width="2.5" fill="none"/>
        <path d="M-6 -5 L4 0 L-6 5 Z" transform="translate(${x1} ${y1}) rotate(${dir})" fill="#1f9d5c"/>
        <text x="${mx}" y="${my + 38}" font-size="10" font-weight="800" fill="#1f7a4a" text-anchor="middle" paint-order="stroke" stroke="#f3f2ee" stroke-width="3">${rpm} rpm</text>`;
    }
    return s + `<circle cx="${mx}" cy="${my}" r="17" fill="transparent"/><line x1="${A.x}" y1="${A.y}" x2="${B.x}" y2="${B.y}" stroke="transparent" stroke-width="16"/></g>`;
  }

  function desenharPecas() {
    const info = new Map();
    if (resultado) for (const l of [...resultado.leds, ...resultado.buzzers, ...resultado.motores]) info.set(l.peca.id, l);
    const ordem = { fio: 0, resistor: 1, led: 2, buzzer: 2, motor: 2 };
    let s = '';
    for (const p of [...pecas].sort((a, b) => ordem[a.tipo] - ordem[b.tipo])) {
      const A = furos.get(p.a), B = furos.get(p.b);
      const extra = selecionada === p.id ? ' selecionada' : '';
      if (p.tipo === 'fio') s += desenharFio(p, A, B, extra);
      else if (p.tipo === 'resistor') s += desenharResistor(p, A, B, extra);
      else if (p.tipo === 'buzzer') s += desenharBuzzer(p, A, B, info.get(p.id), extra);
      else if (p.tipo === 'motor') s += desenharMotor(p, A, B, info.get(p.id), extra);
      else s += desenharLed(p, A, B, info.get(p.id), extra);
    }
    camadas.pecas.innerHTML = s;
  }

  // ---------------------------------------------------------------- multímetro
  // no V⎓: volts (com a fonte ligada); no Ω: ohms, só com a fonte desligada (Infinity = sem caminho)
  function leituraMultimetro() {
    if (!sondas.v || !sondas.p) return null;
    if (modoMM === 'Ω') return energizada() ? null : Simulador.resistencia(pecas, noBase, sondas.v, sondas.p);
    if (!resultado || resultado.curto) return 0;
    return resultado.tensao(sondas.v) - resultado.tensao(sondas.p);
  }

  // [número, unidade] do visor
  function visor(leitura) {
    if (leitura === null) return ['- - -', modoMM];
    if (modoMM === 'V') return [Math.abs(leitura) < 0.005 ? '0.00' : leitura.toFixed(2), 'V'];
    if (leitura === Infinity) return ['OL', 'Ω'];
    if (leitura >= 1e6) return [(leitura / 1e6).toFixed(2), 'MΩ'];
    if (leitura >= 1000) return [(leitura / 1000).toFixed(2), 'kΩ'];
    return [leitura.toFixed(leitura < 100 ? 1 : 0), 'Ω'];
  }

  function desenharMultimetro() {
    if (!config || !config.gaveta.multimetro) { camadas.multimetro.innerHTML = ''; camadas.sondas.innerHTML = ''; return; }
    const X = MM_X, Y0 = 96;
    const [txt, unidade] = visor(leituraMultimetro());
    const longa = unidade.length > 1;
    const com = { x: X + 52, y: Y0 + 252 }, vo = { x: X + 112, y: Y0 + 252 };
    // com seletor: clicar na rodinha gira entre V⎓ e Ω
    const seletor = config.gaveta.multimetro === 'seletor';
    const ohm = modoMM === 'Ω';
    camadas.multimetro.innerHTML = `
      <text x="${X + 82}" y="${Y0 - 10}" font-size="13" font-weight="800" fill="#cfc8da" text-anchor="middle" letter-spacing="1">MULTÍMETRO</text>
      <rect x="${X}" y="${Y0}" width="164" height="286" rx="22" fill="#f07a2a"/>
      <rect x="${X + 12}" y="${Y0 + 12}" width="140" height="262" rx="15" fill="#3a3a42"/>
      <rect x="${X + 22}" y="${Y0 + 24}" width="120" height="58" rx="6" fill="#cfe0c8"/>
      <text x="${X + (longa ? 108 : 116)}" y="${Y0 + 66}" font-size="30" font-family="ui-monospace,Consolas,monospace" font-weight="700" fill="#1f2a1c" text-anchor="end">${txt}</text>
      <text x="${X + (longa ? 139 : 136)}" y="${Y0 + 66}" font-size="${longa ? 13 : 15}" font-weight="800" fill="#1f2a1c" text-anchor="end">${unidade}</text>
      <g id="mm-seletor"${seletor ? ' style="cursor:pointer"' : ''}>${seletor ? '<title>Girar o seletor (V⎓ ou Ω)</title>' : ''}
        <rect x="${X + 24}" y="${Y0 + 100}" width="116" height="100" fill="transparent"/>
        <circle cx="${X + 82}" cy="${Y0 + 160}" r="36" fill="#5a5a64" stroke="${seletor ? '#ffd23f' : '#2b2b31'}" stroke-width="4"/>
        <path d="M${X + 82} ${Y0 + 160} L${X + (ohm ? 108 : 56)} ${Y0 + 134}" stroke="#fff" stroke-width="6" stroke-linecap="round"/>
        <text x="${X + 44}" y="${Y0 + 120}" font-size="${ohm ? 17 : 19}" font-weight="${ohm ? 400 : 800}" fill="${ohm ? '#ccc' : '#ffd23f'}" text-anchor="middle">V⎓</text>
        <text x="${X + 128}" y="${Y0 + 120}" font-size="${ohm ? 19 : 17}" font-weight="${ohm ? 800 : 400}" fill="${ohm ? '#ffd23f' : '#ccc'}" text-anchor="middle">Ω</text>
      </g>
      <text x="${X + 82}" y="${Y0 + 216}" font-size="12" fill="#ccc" text-anchor="middle">A</text>
      <circle cx="${com.x}" cy="${com.y}" r="10" fill="#111" stroke="#777" stroke-width="2"/>
      <circle cx="${vo.x}" cy="${vo.y}" r="10" fill="#d62828"/>
      <text x="${com.x}" y="${com.y + 25}" font-size="11" font-weight="800" fill="#fff" text-anchor="middle">COM</text>
      <text x="${vo.x}" y="${vo.y + 25}" font-size="11" font-weight="800" fill="#fff" text-anchor="middle">VΩ</text>`;

    let s = '';
    for (const [qual, jack, cor, repouso] of [['p', com, '#1a1a1a', { x: X + 30, y: H - 22 }], ['v', vo, '#d62828', { x: X + 134, y: H - 22 }]]) {
      const furo = sondas[qual] && furos.get(sondas[qual]);
      const sel = selecionada === 'sonda-' + qual ? ' selecionada' : '';
      if (furo) {
        const cabo = { x: furo.x + 16, y: furo.y - 22 };
        s += `<g class="sonda${sel}" data-sonda="${qual}">
          <path d="M${jack.x} ${jack.y} C ${jack.x} ${jack.y + 70}, ${cabo.x + 60} ${cabo.y - 80}, ${cabo.x} ${cabo.y}" stroke="${cor}" stroke-width="4" fill="none"/>
          <line x1="${cabo.x}" y1="${cabo.y}" x2="${furo.x + 3}" y2="${furo.y - 4}" stroke="${cor}" stroke-width="8" stroke-linecap="round"/>
          <line x1="${furo.x + 3}" y1="${furo.y - 4}" x2="${furo.x}" y2="${furo.y}" stroke="#d9dde2" stroke-width="3" stroke-linecap="round"/>
          <circle cx="${furo.x}" cy="${furo.y}" r="12" fill="transparent"/>
        </g>`;
      } else {
        s += `<path d="M${jack.x} ${jack.y} Q ${jack.x} ${repouso.y} ${repouso.x} ${repouso.y - 4}" stroke="${cor}" stroke-width="4" fill="none"/>
          <line x1="${repouso.x}" y1="${repouso.y - 4}" x2="${repouso.x + (qual === 'v' ? 18 : -18)}" y2="${repouso.y - 4}" stroke="${cor}" stroke-width="8" stroke-linecap="round"/>`;
      }
    }
    camadas.sondas.innerHTML = s;
  }

  // ---------------------------------------------------------------- destaque e prévia
  function desenharDestaque() {
    if (!hover) { camadas.destaque.innerHTML = ''; return; }
    const g = grupos.get(hover.no);
    const xs = g.map(f => f.x), ys = g.map(f => f.y);
    const x1 = Math.min(...xs) - 10, x2 = Math.max(...xs) + 10, y1 = Math.min(...ys) - 10, y2 = Math.max(...ys) + 10;
    camadas.destaque.innerHTML = `<rect x="${x1}" y="${y1}" width="${x2 - x1}" height="${y2 - y1}" rx="10" fill="#2fbf71" opacity=".22"/>
      <rect x="${hover.x - 8}" y="${hover.y - 8}" width="16" height="16" rx="4" fill="none" stroke="#1f9d5c" stroke-width="2.5"/>`;
  }

  function desenharPrevia() {
    if (!ferramenta || !primeiro) { camadas.previa.innerHTML = ferramenta ? lupa('') : ''; return; }
    const A = furos.get(primeiro);
    let s = `<circle cx="${A.x}" cy="${A.y}" r="8" fill="none" stroke="#ff6ec7" stroke-width="3"/>`;
    if (hover && hover.id !== primeiro) {
      const p = { id: 'previa', tipo: ferramenta.tipo, a: primeiro, b: hover.id, valor: ferramenta.valor, cor: ferramenta.cor };
      const d = { fio: desenharFio, resistor: desenharResistor }[p.tipo];
      const comInfo = { buzzer: desenharBuzzer, motor: desenharMotor }[p.tipo] || desenharLed;
      s += `<g opacity=".55" style="pointer-events:none">${d ? d(p, A, hover) : comInfo(p, A, hover, null)}</g>`;
    }
    camadas.previa.innerHTML = s + lupa(s);
  }

  // Lupa do toque: o dedo cobre o furo, então um círculo acima do dedo mostra a placa ampliada
  // com o furo escolhido no meio (o tamanho é em pixels da tela, para ficar igual em qualquer celular).
  function lupa(previa) {
    if (toque === null || !hover) return '';
    const vb = svg.viewBox.baseVal, larg = svg.getBoundingClientRect().width;
    if (!larg || !vb.width) return '';
    const esc = larg / vb.width;           // pixels da tela por unidade da placa
    const R = 50 / esc;                     // raio da lupa: 50 px na tela
    const Z = Math.max(1.6, 34 / (P * esc)); // furos a ~34 px um do outro dentro da lupa
    // acima do dedo; se não couber (primeiras fileiras), ao lado, para o lado que tem mais espaço
    const longe = R + 40 / esc;
    const cabe = (x, y) => x - R > vb.x && x + R < vb.x + vb.width && y - R > vb.y && y + R < vb.y + vb.height;
    let cx = hover.x, cy = hover.y - longe;
    if (!cabe(cx, cy)) { cx = hover.x + (hover.x > vb.x + vb.width / 2 ? -longe : longe); cy = hover.y; }
    cx = Math.min(Math.max(cx, vb.x + R + 4), vb.x + vb.width - R - 4);
    cy = Math.min(Math.max(cy, vb.y + R + 4), vb.y + vb.height - R - 4);
    return `<g class="lupa" pointer-events="none">
      <clipPath id="lupa-corte"><circle cx="${cx}" cy="${cy}" r="${R}"/></clipPath>
      <circle cx="${cx}" cy="${cy}" r="${R + 3 / esc}" fill="#f4f1ea" stroke="#24123a" stroke-width="${4 / esc}"/>
      <g clip-path="url(#lupa-corte)"><g transform="translate(${cx} ${cy}) scale(${Z}) translate(${-hover.x} ${-hover.y})">
        <use href="#c-placa"/><use href="#c-destaque"/><use href="#c-fonte"/><use href="#c-pecas"/><use href="#c-sondas"/>${previa}
      </g></g>
      <circle cx="${cx}" cy="${cy}" r="${9 * Z}" fill="none" stroke="#ff6ec7" stroke-width="${3 / esc}"/>
    </g>`;
  }

  function desenharTudo() {
    // com uma peça na mão, arrastar o dedo na placa escolhe o furo (em vez de rolar a página)
    svg.classList.toggle('com-ferramenta', !!ferramenta);
    desenharFonte();
    desenharPecas();
    desenharMultimetro();
    desenharDestaque();
    desenharPrevia();
    atualizarControles();
  }

  // ---------------------------------------------------------------- gaveta e controles
  function miniResistor(v) {
    return `<svg viewBox="-24 -8 48 16"><path d="M-24 0 H24" stroke="#a7adb4" stroke-width="2"/>${Arte.resistorSVG(Arte.faixasDoValor(v), { L: 32, h: 12 })}</svg>`;
  }
  function miniLed(cor) {
    return `<svg viewBox="-24 -12 48 24"><path d="M-20 0 H20" stroke="#a7adb4" stroke-width="2"/><circle r="9" fill="${Arte.COR_LED[cor]}"/><circle cx="-3" cy="-3" r="2.5" fill="#fff" opacity=".6"/></svg>`;
  }
  function miniBuzzer() {
    return `<svg viewBox="-24 -12 48 24"><path d="M-20 0 H20" stroke="#a7adb4" stroke-width="2"/><circle r="10" fill="#1b1b1b" stroke="#666" stroke-width="2"/><circle r="3" fill="#666"/></svg>`;
  }
  function miniMotor() {
    const pas = [0, 120, 240].map(a => `<ellipse cx="0" cy="-6" rx="2.6" ry="6" fill="#ff6ec7" transform="rotate(${a})"/>`).join('');
    return `<svg viewBox="-24 -12 48 24"><path d="M-20 0 H20" stroke="#a7adb4" stroke-width="2"/><circle r="10" fill="#c3c8cf" stroke="#6f747c" stroke-width="2"/>${pas}<circle r="2.2" fill="#555"/><circle cx="-20" cy="0" r="3" fill="none" stroke="#d62828" stroke-width="2"/></svg>`;
  }
  function miniSonda(cor) {
    return `<svg viewBox="-24 -8 48 16"><path d="M-22 0 H10" stroke="${cor}" stroke-width="7" stroke-linecap="round"/><path d="M10 0 H22" stroke="#d9dde2" stroke-width="3" stroke-linecap="round"/></svg>`;
  }

  function montarGaveta() {
    const g = config.gaveta;
    ferramentas = [];
    const grupo = (titulo, itens) => `<div class="gaveta-grupo"><span>${titulo}</span><div class="gaveta-itens">${itens.join('')}</div></div>`;
    const item = (ferr, icone, rotulo) => {
      ferramentas.push(ferr);
      return `<button type="button" class="item-gaveta" data-i="${ferramentas.length - 1}" data-tipo="${ferr.tipo}" title="${rotulo}">${icone}<span>${rotulo}</span></button>`;
    };
    let html = '';
    if (g.resistores && g.resistores.length) html += grupo('Resistores', g.resistores.map(v => item({ tipo: 'resistor', valor: v }, miniResistor(v), Arte.ohms(v))));
    if (g.leds && g.leds.length) html += grupo('LEDs', g.leds.map(c => item({ tipo: 'led', cor: c }, miniLed(c), c)));
    if (g.buzzer) html += grupo('Buzzer', [item({ tipo: 'buzzer' }, miniBuzzer(), 'buzzer')]);
    if (g.motor) html += grupo('Motor', [item({ tipo: 'motor' }, miniMotor(), 'motor CC')]);
    if (g.fios) html += grupo('Fios (jumpers)', CORES_FIO.map(c => item({ tipo: 'fio', cor: c.hex }, `<span class="amostra-fio" style="--cor:${c.hex}"></span>`, c.nome)));
    if (g.multimetro) html += grupo('Pontas do multímetro', [item({ tipo: 'sonda', qual: 'v' }, miniSonda('#d62828'), 'vermelha (VΩ)'), item({ tipo: 'sonda', qual: 'p' }, miniSonda('#1a1a1a'), 'preta (COM)')]);
    el.gaveta.innerHTML = html;
  }

  function atualizarControles() {
    el.gaveta.querySelectorAll('.item-gaveta').forEach(b => {
      b.classList.toggle('ativo', ferramenta === ferramentas[+b.dataset.i]);
    });
    el.fonte.classList.toggle('ligada', energizada());
    el.fonte.textContent = modoArduino ? (Arduino.rodando ? '■ Parar o Arduino' : '▶ Enviar código para o Arduino') : (ligada ? 'Desligar fonte' : 'Ligar fonte');
    el.remover.disabled = !selecionada;
    const p = pecas.find(x => x.id === selecionada);
    el.inverter.disabled = !p;
    el.desfazer.disabled = !historico.length;
    el.limpar.disabled = !pecas.length && !sondas.v && !sondas.p;
    instrucao();
  }

  function instrucao() {
    let t;
    const f = ferramenta;
    if (f) {
      if (f.tipo === 'sonda') t = `Clique no furo onde quer encostar a ponta ${f.qual === 'v' ? 'vermelha' : 'preta'} do multímetro.`;
      else if (f.tipo === 'led') t = primeiro ? 'Agora clique no furo da perna CURTA do LED (cátodo, −).' : `LED ${f.cor}: clique no furo da perna LONGA (ânodo, +).`;
      else if (f.tipo === 'buzzer') t = primeiro ? 'Agora clique no furo da perna − do buzzer.' : 'Buzzer: clique no furo da perna + (a mais longa).';
      else if (f.tipo === 'motor') t = primeiro ? 'Agora clique no furo do outro terminal do motor.' : 'Motor: clique no furo do terminal com a marca vermelha.';
      else if (f.tipo === 'resistor') t = primeiro ? 'Agora clique no furo da outra perna.' : `Resistor de ${Arte.ohms(f.valor)}: clique no furo da primeira perna.`;
      else t = primeiro ? 'Agora clique no furo onde o fio termina.' : 'Fio: clique no furo onde o fio começa.';
      t += ' (Esc cancela)';
    } else if (selecionada) {
      t = 'Peça selecionada: “Remover” tira da placa e “Inverter” troca as pernas de lado.';
    } else {
      t = 'Escolha um componente na gaveta. Passe o mouse (ou toque) nos furos para ver quais estão conectados.';
      if (config && config.gaveta.multimetro === 'seletor') t += ' Clique no seletor do multímetro para trocar entre V⎓ e Ω.';
    }
    if (TOQUE) {
      t = t.replace(/\bclique\b/g, 'toque').replace(/\bClique\b/g, 'Toque')
        .replace(' (Esc cancela)', ' Dá para arrastar o dedo até o furo certo e soltar. (Toque de novo na peça da gaveta para cancelar.)')
        .replace('Passe o mouse (ou toque) nos furos', 'Toque nos furos');
    }
    el.instrucao.textContent = t;
  }

  // ---------------------------------------------------------------- ações
  const copiar = () => ({ pecas: pecas.map(p => ({ ...p })), sondas: { ...sondas } });
  function guardar() { historico.push(copiar()); if (historico.length > 80) historico.shift(); }

  // conta quantas vezes cada LED apagou depois de aceso (e cada buzzer parou de apitar)
  function contarEventos() {
    if (!resultado || !modoArduino) { antes = {}; return; }
    for (const l of resultado.leds) {
      if (antes[l.peca.id] && !l.aceso) piscadas[l.peca.id] = (piscadas[l.peca.id] || 0) + 1;
      antes[l.peca.id] = l.aceso;
    }
    for (const z of resultado.buzzers) {
      const k = 'z' + z.peca.id;
      if (antes[k] && !z.soando) bipes[z.peca.id] = (bipes[z.peca.id] || 0) + 1;
      antes[k] = z.soando;
    }
  }

  // motivo: 'pinos' quando só o programa do Arduino mudou a tensão de um pino
  function mudou(motivo = 'montagem') {
    resultado = energizada() ? Simulador.simular(pecas, noBase, modoArduino ? Arduino.fontes() : []) : null;
    contarEventos();
    if (modoArduino) Arduino.somBuzzer(!!resultado && resultado.buzzers.some(z => z.soando), Arduino.frequenciaTocando() || 1400);
    if (resultado && resultado.queimouAgora.length) {
      resultado.queimouAgora.forEach(p => recemQueimados.add(p.id));
      som('estouro');
      setTimeout(() => { recemQueimados.clear(); if (svg) desenharPecas(); }, 1800);
    } else if (resultado && resultado.curto) {
      som('erro');
    }
    desenharTudo();
    if (config && config.aoMudar) config.aoMudar(Object.assign(contexto(), { motivo }));
  }

  function contexto() {
    return {
      pecas, sondas, ligada: energizada(), res: resultado,
      arduino: modoArduino ? { rodando: Arduino.rodando, programa: Arduino.programa, pinos: Arduino.pinos, piscadas, bipes } : null,
      leitura: leituraMultimetro(),
      modo: modoMM,
      // as duas pernas no mesmo grupo de furos (mesma coluna ou mesma trilha)?
      mesmaColuna: p => noBase(p.a) === noBase(p.b),
      // nó elétrico do furo (considera os fios); só faz sentido com a fonte ligada
      no: id => (resultado ? resultado.no(id) : noBase(id)),
      nomePeca,
    };
  }

  function escolherFerramenta(i) {
    const f = ferramentas[i];
    ferramenta = ferramenta === f ? null : f;
    primeiro = null;
    selecionada = null;
    desenharTudo();
  }

  function usarFerramenta(furo) {
    const f = ferramenta;
    if (f.tipo === 'sonda') {
      guardar();
      sondas[f.qual] = furo.id;
      ferramenta = null;
      som('clique');
      mudou();
      return;
    }
    if (ocupado(furo.id)) {
      el.conexao.textContent = 'Esse furo já tem uma perna de componente. Escolha um furo livre.';
      som('erro');
      return;
    }
    if (!primeiro) { primeiro = furo.id; som('clique'); desenharPrevia(); instrucao(); return; }
    if (furo.id === primeiro) { primeiro = null; desenharPrevia(); instrucao(); return; }
    guardar();
    const p = { id: 'p' + (++contador), tipo: f.tipo, a: primeiro, b: furo.id };
    if (f.tipo === 'resistor') p.valor = f.valor;
    else p.cor = f.cor;
    pecas.push(p);
    primeiro = null;
    if (f.tipo !== 'fio') ferramenta = null;
    som('clique');
    mudou();
  }

  function remover() {
    if (!selecionada) return;
    guardar();
    if (selecionada.startsWith('sonda-')) sondas[selecionada.slice(6)] = null;
    else pecas = pecas.filter(p => p.id !== selecionada);
    selecionada = null;
    mudou();
  }

  function inverter() {
    const p = pecas.find(x => x.id === selecionada);
    if (!p) return;
    guardar();
    [p.a, p.b] = [p.b, p.a];
    mudou();
  }

  function desfazer() {
    const ant = historico.pop();
    if (!ant) return;
    pecas = ant.pecas;
    sondas = ant.sondas;
    selecionada = null;
    mudou();
  }

  function limpar() {
    guardar();
    pecas = [];
    sondas = { v: null, p: null };
    selecionada = null;
    mudou();
  }

  function alternarFonte() {
    som('clique');
    if (modoArduino) { if (Arduino.rodando) Arduino.parar(); else Arduino.enviar(); return; }
    ligada = !ligada;
    mudou();
  }

  function girarSeletor() {
    modoMM = modoMM === 'V' ? 'Ω' : 'V';
    som('clique');
    mudou();
  }

  // ---------------------------------------------------------------- eventos
  function pontoSVG(ev) {
    const pt = svg.createSVGPoint();
    pt.x = ev.clientX; pt.y = ev.clientY;
    return pt.matrixTransform(svg.getScreenCTM().inverse());
  }
  function furoMaisProximo(pt) {
    let melhor = null, dm = (P * 0.55) ** 2;
    for (const f of furos.values()) {
      if (f.arduino && !modoArduino) continue;
      const d = (f.x - pt.x) ** 2 + (f.y - pt.y) ** 2;
      if (d < dm) { dm = d; melhor = f; }
    }
    return melhor;
  }

  function aoMover(ev) {
    const f = furoMaisProximo(pontoSVG(ev));
    if (f === hover) return;
    hover = f;
    el.conexao.textContent = f ? descreverFuro(f) : '';
    desenharDestaque();
    desenharPrevia();
  }

  function aoClicar(ev) {
    if (performance.now() - ultimoToque < 700) return; // o toque já foi tratado ao soltar o dedo
    if (ev.target.closest('#fonte-botao')) { alternarFonte(); return; }
    if (ev.target.closest('#mm-seletor') && config.gaveta.multimetro === 'seletor') { girarSeletor(); return; }
    const furo = furoMaisProximo(pontoSVG(ev));
    if (ferramenta) { if (furo) usarFerramenta(furo); return; }
    const pecaEl = ev.target.closest('[data-peca]');
    const sondaEl = ev.target.closest('[data-sonda]');
    if (pecaEl) selecionada = pecaEl.dataset.peca;
    else if (sondaEl) selecionada = 'sonda-' + sondaEl.dataset.sonda;
    else selecionada = null;
    if (!pecaEl && !sondaEl && furo) { hover = furo; el.conexao.textContent = descreverFuro(furo); }
    desenharTudo();
  }

  function aoTeclar(ev) {
    if (!config || !document.getElementById('tela-bancada').classList.contains('ativa')) return;
    if (ev.target.closest && ev.target.closest('input, textarea, select')) return;
    if (ev.key === 'Escape') { ferramenta = null; primeiro = null; selecionada = null; desenharTudo(); }
    else if (ev.key === 'Delete' || ev.key === 'Backspace') { if (selecionada) { ev.preventDefault(); remover(); } }
    else if ((ev.ctrlKey || ev.metaKey) && ev.key.toLowerCase() === 'z') { ev.preventDefault(); desfazer(); }
  }

  function preparar() {
    if (svg) return;
    svg = document.getElementById('placa');
    svg.setAttribute('viewBox', `0 0 ${W} ${H}`);
    const brilhos = Object.entries(Arte.COR_LED).map(([nome, cor]) =>
      `<radialGradient id="brilho-${nome}"><stop offset="0" stop-color="${cor}" stop-opacity=".95"/><stop offset=".45" stop-color="${cor}" stop-opacity=".45"/><stop offset="1" stop-color="${cor}" stop-opacity="0"/></radialGradient>`).join('');
    svg.innerHTML = `<defs>${brilhos}</defs><g id="c-placa">${desenharPlaca()}</g><g id="c-destaque" style="pointer-events:none"></g>
      <g id="c-fonte"></g><g id="c-pecas"></g><g id="c-multimetro"></g><g id="c-sondas"></g><g id="c-previa" style="pointer-events:none"></g>`;
    camadas = {
      destaque: svg.querySelector('#c-destaque'), fonte: svg.querySelector('#c-fonte'), pecas: svg.querySelector('#c-pecas'),
      multimetro: svg.querySelector('#c-multimetro'), sondas: svg.querySelector('#c-sondas'), previa: svg.querySelector('#c-previa'),
    };
    el = {
      gaveta: document.getElementById('gaveta-itens'), instrucao: document.getElementById('status-instrucao'),
      conexao: document.getElementById('status-conexao'), fonte: document.getElementById('btn-fonte'),
      remover: document.getElementById('btn-remover'), inverter: document.getElementById('btn-inverter'),
      desfazer: document.getElementById('btn-desfazer'), limpar: document.getElementById('btn-limpar'),
    };
    svg.addEventListener('pointermove', aoMover);
    // toque com uma peça na mão: o furo mais perto do dedo fica marcado e a peça encaixa ao soltar
    svg.addEventListener('pointerdown', ev => {
      if (ev.pointerType === 'mouse' || !ev.isPrimary || !ferramenta || ev.target.closest('#fonte-botao, #mm-seletor')) return;
      toque = ev.pointerId;
      aoMover(ev);
    });
    svg.addEventListener('pointerup', ev => {
      if (toque !== ev.pointerId) return;
      toque = null;
      desenharPrevia();
      ultimoToque = performance.now();
      const furo = furoMaisProximo(pontoSVG(ev));
      if (furo && ferramenta) usarFerramenta(furo);
    });
    svg.addEventListener('pointercancel', () => { if (toque !== null) { toque = null; desenharPrevia(); } });
    svg.addEventListener('pointerleave', ev => {
      if (ev.pointerType !== 'mouse') return; // no toque, o furo marcado continua aparecendo
      hover = null; el.conexao.textContent = ''; desenharDestaque(); desenharPrevia(); });
    svg.addEventListener('click', aoClicar);
    el.gaveta.addEventListener('click', ev => { const b = ev.target.closest('.item-gaveta'); if (b) escolherFerramenta(+b.dataset.i); });
    el.fonte.addEventListener('click', alternarFonte);
    el.remover.addEventListener('click', remover);
    el.inverter.addEventListener('click', inverter);
    el.desfazer.addEventListener('click', desfazer);
    el.limpar.addEventListener('click', limpar);
    document.addEventListener('keydown', aoTeclar);
  }

  // ---------------------------------------------------------------- API
  // cfg: { gaveta: {resistores, leds, buzzer, motor, fios, multimetro (true ou 'seletor'), arduino, comandos}, manterMontagem, aoMudar(ctx) }
  function iniciar(cfg) {
    preparar();
    config = cfg;
    modoArduino = !!cfg.gaveta.arduino;
    if (!cfg.manterMontagem) { pecas = []; sondas = { v: null, p: null }; historico = []; ligada = false; }
    // sem seletor o multímetro só mede tensão; com seletor, ele fica onde a participante deixou
    if (cfg.gaveta.multimetro !== 'seletor') modoMM = 'V';
    ferramenta = null; primeiro = null; selecionada = null; hover = null;
    piscadas = {}; bipes = {}; antes = {};
    const largura = cfg.gaveta.multimetro ? W : BX + LARG + 16;
    svg.setAttribute('viewBox', `0 0 ${largura} ${H}`);
    svg.style.setProperty('--proporcao', (largura / H).toFixed(4)); // celular deitado: a placa ocupa a altura toda sem sair da tela
    el.conexao.textContent = '';
    document.getElementById('painel-codigo').hidden = !modoArduino;
    document.querySelector('.bancada-corpo').classList.toggle('com-codigo', modoArduino);
    if (modoArduino) {
      Arduino.iniciar({
        editor: document.getElementById('editor-arduino'), comandos: cfg.gaveta.comandos, manter: cfg.manterMontagem,
        aoMudar: motivo => { if (motivo === 'enviou') { piscadas = {}; bipes = {}; antes = {}; } mudou(motivo || 'pinos'); },
      });
    } else Arduino.parar(false);
    montarGaveta();
    mudou();
  }

  function parar() { config = null; ferramenta = null; primeiro = null; if (modoArduino) Arduino.parar(false); }

  return { iniciar, parar };
})();
