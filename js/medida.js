/*
 * medida.js — etapa do minijogo do resistor: medir o resistor montado com o multímetro.
 * A jogadora gira o seletor até o Ω e encosta as duas pontas de prova, uma em cada perna.
 * O resistor não tem polaridade: com as pontas trocadas, o visor mostra o mesmo valor.
 * Funciona com mouse, toque (tocar na ponta e depois na perna, ou arrastar) e teclado.
 */
const MedidaResistor = (() => {
  'use strict';
  // um resistor de verdade nunca dá o valor exato das cores: este fica 0,4% abaixo (dentro dos 5% da faixa dourada)
  const FATOR = 0.996;

  // ---------------------------------------------------------------- o que o multímetro mostra
  // modo: 'V' ou 'Ω'; pontas: { v: 'a' | 'b' | null, p: ... } (v = vermelha, p = preta; a e b são as pernas)
  // devolve a leitura em ohms (ou volts no V⎓), ou null com alguma ponta solta
  function leitura({ modo, pontas, valor }) {
    if (!pontas.v || !pontas.p) return null;
    if (modo !== 'Ω') return 0;                 // resistor sozinho, sem fonte: não há tensão
    if (pontas.v === pontas.p) return 0;        // as duas na mesma perna: mede só o fio
    return valor * FATOR;                       // tanto faz o sentido: resistor não tem polaridade
  }
  // [número, unidade] do visor, no mesmo jeito do multímetro da bancada
  function visor(l, modo) {
    if (l === null) return ['- - -', modo];
    if (modo !== 'Ω') return ['0.00', 'V'];
    if (l >= 1e6) return [(l / 1e6).toFixed(2), 'MΩ'];
    if (l >= 1000) return [(l / 1000).toFixed(2), 'kΩ'];
    return [l.toFixed(l < 100 ? 1 : 0), 'Ω'];
  }

  // ---------------------------------------------------------------- desenho (viewBox 600 × 340)
  const W = 600, H = 340;
  const X = 20, Y0 = 26;                                    // canto do multímetro
  const SEL = { x: X + 82, y: Y0 + 160 };                   // centro do seletor
  const JACK = { p: { x: X + 52, y: Y0 + 252 }, v: { x: X + 112, y: Y0 + 252 } };
  const COR = { v: '#d62828', p: '#1a1a1a' };
  const RES = { x: 410, y: 130, L: 170 };                    // resistor deitado na bancada
  const PERNA = { a: { x: 280, y: 196 }, b: { x: 540, y: 196 } }; // onde a ponta encosta
  const REPOUSO = { p: { x: 330, y: 318 }, v: { x: 480, y: 318 } };
  const ANG = 18;                                            // inclinação da caneta (graus)
  const COMPR = 74;                                          // comprimento da caneta até o cabo

  let el = null, svg = null, cfg = null;
  let modo = 'V', pontas = { v: null, p: null }, fase = 'seletor', segurando = null, arrasto = null, medido = false;
  let ultimoSentido = null;   // onde estava a ponta vermelha na última medida boa (para saber se trocou)

  const tocar = nome => { if (typeof Som !== 'undefined') Som.tocar(nome); };

  function topoCaneta(tip) {
    const r = ANG * Math.PI / 180;
    return { x: tip.x + Math.sin(r) * COMPR, y: tip.y - Math.cos(r) * COMPR };
  }
  function ondeEsta(qual) {
    if (arrasto && arrasto.qual === qual && arrasto.moveu) return arrasto.pos;
    return pontas[qual] ? PERNA[pontas[qual]] : REPOUSO[qual];
  }

  function desenharMultimetro() {
    const ohm = modo === 'Ω';
    const [txt, unidade] = visor(leitura({ modo, pontas, valor: cfg.valor }), modo);
    const longa = unidade.length > 1;
    const destaque = fase === 'seletor';
    return `
      <rect x="${X}" y="${Y0}" width="164" height="286" rx="22" fill="#f07a2a"/>
      <rect x="${X + 12}" y="${Y0 + 12}" width="140" height="262" rx="15" fill="#3a3a42"/>
      <rect x="${X + 22}" y="${Y0 + 24}" width="120" height="58" rx="6" fill="${medido && ohm ? '#dff5d2' : '#cfe0c8'}"/>
      <text class="med-visor" x="${X + (longa ? 108 : 116)}" y="${Y0 + 66}" font-size="30" font-family="ui-monospace,Consolas,monospace" font-weight="700" fill="#1f2a1c" text-anchor="end">${txt}</text>
      <text x="${X + (longa ? 139 : 136)}" y="${Y0 + 66}" font-size="${longa ? 13 : 15}" font-weight="800" fill="#1f2a1c" text-anchor="end">${unidade}</text>
      <g id="med-seletor" data-acao="seletor" tabindex="0" role="button" aria-label="Seletor do multímetro, agora em ${ohm ? 'ohms (resistência)' : 'volts (tensão)'}. Toque para girar." style="cursor:pointer">
        <rect x="${X + 24}" y="${Y0 + 100}" width="116" height="100" fill="transparent"/>
        ${destaque ? `<circle class="med-pulso" cx="${SEL.x}" cy="${SEL.y}" r="44" fill="none" stroke="#ffd23f" stroke-width="4" stroke-dasharray="8 6"/>` : ''}
        <circle cx="${SEL.x}" cy="${SEL.y}" r="36" fill="#5a5a64" stroke="${destaque ? '#ffd23f' : '#2b2b31'}" stroke-width="4"/>
        <path d="M${SEL.x} ${SEL.y} L${X + (ohm ? 108 : 56)} ${Y0 + 134}" stroke="#fff" stroke-width="6" stroke-linecap="round"/>
        <text x="${X + 44}" y="${Y0 + 120}" font-size="${ohm ? 14 : 16}" font-weight="${ohm ? 400 : 800}" fill="${ohm ? '#ccc' : '#ffd23f'}" text-anchor="middle">V⎓</text>
        <text x="${X + 128}" y="${Y0 + 120}" font-size="${ohm ? 18 : 16}" font-weight="800" fill="${ohm ? '#ffd23f' : '#ccc'}" text-anchor="middle">Ω</text>
      </g>
      <text x="${X + 82}" y="${Y0 + 216}" font-size="12" fill="#ccc" text-anchor="middle">A</text>
      <circle cx="${JACK.p.x}" cy="${JACK.p.y}" r="10" fill="#111" stroke="#777" stroke-width="2"/>
      <circle cx="${JACK.v.x}" cy="${JACK.v.y}" r="10" fill="#d62828"/>
      <text x="${JACK.p.x}" y="${JACK.p.y + 25}" font-size="11" font-weight="800" fill="#fff" text-anchor="middle">COM</text>
      <text x="${JACK.v.x}" y="${JACK.v.y + 25}" font-size="11" font-weight="800" fill="#fff" text-anchor="middle">VΩ</text>`;
  }

  // seta amarela piscando, com a ponta em (x, y), vindo da direita
  function setaApontando(x, y, rotulo) {
    return `<g class="med-seta" pointer-events="none">
      <path d="M${x} ${y} l18 -14 v8 h40 v12 h-40 v8 Z" fill="#ffd23f" stroke="#24123a" stroke-width="3" stroke-linejoin="round"/>
      <rect x="${x + 64}" y="${y - 30}" width="${rotulo.length * 9 + 20}" height="30" fill="#fff6d6" stroke="#24123a" stroke-width="3"/>
      <text x="${x + 74}" y="${y - 10}" font-size="14" font-weight="800" fill="#24123a">${rotulo}</text>
    </g>`;
  }
  // seta para baixo, com a ponta em (x, y)
  const setaBaixo = (x, y) => `<path class="med-seta" pointer-events="none" d="M${x} ${y} l-14 -16 h8 v-20 h12 v20 h8 Z" fill="#ffd23f" stroke="#24123a" stroke-width="3" stroke-linejoin="round"/>`;

  function desenharResistor() {
    const { x, y, L } = RES;
    // pernas: saem do corpo, dobram para baixo e terminam onde a ponta encosta
    let s = '';
    for (const [lado, sinal] of [['a', -1], ['b', 1]]) {
      const P = PERNA[lado];
      const livre = fase !== 'seletor' && !Object.values(pontas).includes(lado);
      s += `<path d="M${x + sinal * L / 2} ${y} H${P.x} V${P.y}" stroke="#9aa0a6" stroke-width="5" fill="none"/>`;
      s += `<g data-acao="perna" data-perna="${lado}" tabindex="${fase === 'seletor' ? -1 : 0}" role="button" aria-label="Perna ${lado === 'a' ? 'esquerda' : 'direita'} do resistor" style="cursor:${fase === 'seletor' ? 'default' : 'pointer'}">
        <circle cx="${P.x}" cy="${P.y - 16}" r="40" fill="transparent"/>
        ${livre ? `<circle class="med-pulso" cx="${P.x}" cy="${P.y}" r="13" fill="none" stroke="#ffd23f" stroke-width="4"/>` : ''}
        <circle cx="${P.x}" cy="${P.y}" r="5" fill="#c4c8cd"/>
      </g>`;
    }
    s += `<g transform="translate(${x} ${y})">${Arte.resistorSVG(Arte.faixasDoValor(cfg.valor), { L, h: 50 })}</g>`;
    s += `<text x="${x}" y="${y - 40}" font-size="15" font-weight="800" fill="#24123a" text-anchor="middle">${Arte.ohms(cfg.valor)}</text>`;
    return s;
  }

  function desenharPonta(qual) {
    const tip = ondeEsta(qual), topo = topoCaneta(tip), jack = JACK[qual], cor = COR[qual];
    const sel = segurando === qual;
    const nome = qual === 'v' ? 'vermelha' : 'preta';
    return `<path d="M${jack.x} ${jack.y} C ${jack.x} ${jack.y + 60}, ${topo.x + 40} ${topo.y + 90}, ${topo.x} ${topo.y}" stroke="${cor}" stroke-width="4" fill="none" pointer-events="none"/>
      <g data-acao="ponta" data-ponta="${qual}" tabindex="${fase === 'seletor' ? -1 : 0}" role="button" aria-label="Ponta de prova ${nome}${pontas[qual] ? ', encostada numa perna' : ''}${sel ? ', segurando' : ''}" style="cursor:${fase === 'seletor' ? 'default' : 'grab'}">
        ${sel ? `<circle cx="${(tip.x + topo.x) / 2}" cy="${(tip.y + topo.y) / 2}" r="${COMPR / 2 + 8}" fill="#ffd23f" opacity=".35"/>` : ''}
        <g transform="translate(${tip.x} ${tip.y}) rotate(${ANG})">
          <rect x="-22" y="-${COMPR + 12}" width="44" height="${COMPR + 20}" fill="transparent"/>
          <rect x="-6" y="-${COMPR}" width="12" height="${COMPR - 18}" fill="${cor}" stroke="#24123a" stroke-width="2"/>
          <rect x="-9" y="-24" width="18" height="6" fill="${cor}" stroke="#24123a" stroke-width="2"/>
          <path d="M0 -18 V0" stroke="#d9dde2" stroke-width="3" stroke-linecap="round"/>
        </g>
      </g>`;
  }

  function mensagem() {
    if (fase === 'seletor') return modo === 'Ω' ? '' : 'Toque no <b>seletor</b> para girar até o <b>Ω</b>.';
    if (modo !== 'Ω') return 'O seletor saiu do Ω! No V⎓ o resistor sozinho dá 0 V. Gira de volta para o <b>Ω</b>.';
    if (segurando) return `Segurando a ponta <b>${segurando === 'v' ? 'vermelha' : 'preta'}</b>: toque numa perna do resistor.`;
    if (pontas.v && pontas.p && pontas.v === pontas.p) return 'As duas pontas estão na <b>mesma perna</b>: assim o multímetro só mede o fio. Coloque uma em cada perna.';
    if (pontas.v && pontas.p) return medido ? 'Quer conferir? Troque as pontas de lugar: o valor continua o mesmo.' : '';
    return 'Toque numa <b>ponta de prova</b> e depois numa <b>perna</b> do resistor (ou arraste).';
  }

  function desenhar() {
    if (!el) return;
    let s = `<rect x="200" y="${H - 50}" width="${W - 200}" height="50" fill="#d9d2e2"/>`;
    s += desenharResistor() + desenharMultimetro();
    // a ponta segurada fica por cima
    for (const q of ['p', 'v'].sort((a, b) => (a === segurando) - (b === segurando))) s += desenharPonta(q);
    if (fase === 'seletor' && modo !== 'Ω') s += setaApontando(X + 142, Y0 + 114, 'Ω = resistência');
    if (fase === 'pontas' && !segurando) for (const lado of ['a', 'b']) if (!Object.values(pontas).includes(lado)) s += setaBaixo(PERNA[lado].x, PERNA[lado].y - 22);
    const foco = document.activeElement && svg.contains(document.activeElement) ? document.activeElement : null;
    const chave = foco ? ['data-acao', 'data-ponta', 'data-perna'].map(a => foco.getAttribute(a)).join('|') : null;
    svg.innerHTML = s;
    el.querySelector('.med-dica').innerHTML = mensagem();
    el.querySelector('.med-trocar').hidden = !(medido && pontas.v && pontas.p && pontas.v !== pontas.p);
    // devolve o foco do teclado ao mesmo elemento depois de redesenhar
    if (chave) {
      const [acao, ponta, perna] = chave.split('|');
      const sel = `[data-acao="${acao}"]` + (ponta && ponta !== 'null' ? `[data-ponta="${ponta}"]` : '') + (perna && perna !== 'null' ? `[data-perna="${perna}"]` : '');
      const novo = svg.querySelector(sel);
      if (novo) novo.focus();
    }
  }

  // ---------------------------------------------------------------- ações
  function girar() {
    modo = modo === 'Ω' ? 'V' : 'Ω';
    tocar('clique');
    if (fase === 'seletor' && modo === 'Ω') {
      fase = 'pontas';
      tocar('certo');
      if (cfg.aoSeletor) cfg.aoSeletor();
    }
    conferir();
  }
  function pegar(qual) {
    if (fase === 'seletor') return;
    segurando = segurando === qual ? null : qual;
    tocar('clique');
    desenhar();
  }
  function colocar(qual, lado) {
    pontas[qual] = lado;
    segurando = null;
    tocar('clique');
    conferir();
  }
  function conferir() {
    const l = leitura({ modo, pontas, valor: cfg.valor });
    const certa = modo === 'Ω' && l !== null && l > 0;
    if (certa && !medido) {
      medido = true;
      fase = 'medido';
      desenhar();
      ultimoSentido = pontas.v;
      if (cfg.aoMedir) cfg.aoMedir({ leitura: l, pontas: { ...pontas } });
      return;
    }
    desenhar();
    if (certa && medido && cfg.aoTrocar && pontas.v !== ultimoSentido) cfg.aoTrocar({ leitura: l, pontas: { ...pontas } });
    if (certa) ultimoSentido = pontas.v;
  }
  function trocar() {
    if (!pontas.v || !pontas.p) return;
    pontas = { v: pontas.p, p: pontas.v };
    segurando = null;
    tocar('clique');
    conferir();
  }

  // ---------------------------------------------------------------- mouse, toque e teclado
  function ponto(ev) {
    const m = svg.getScreenCTM();
    if (!m) return { x: 0, y: 0 };
    const p = new DOMPoint(ev.clientX, ev.clientY).matrixTransform(m.inverse());
    return { x: p.x, y: p.y };
  }
  function pernaPerto(pos) {
    let melhor = null, d0 = 46;
    for (const lado of ['a', 'b']) {
      const d = Math.hypot(pos.x - PERNA[lado].x, pos.y - PERNA[lado].y);
      if (d < d0) { d0 = d; melhor = lado; }
    }
    return melhor;
  }
  function aoApertar(ev) {
    const alvo = ev.target.closest('[data-acao]');
    if (!alvo) { if (segurando) { segurando = null; desenhar(); } return; }
    const acao = alvo.dataset.acao;
    ev.preventDefault();
    if (acao === 'seletor') { girar(); return; }
    if (fase === 'seletor') return;
    if (acao === 'ponta') {
      const qual = alvo.dataset.ponta;
      arrasto = { qual, id: ev.pointerId, inicio: ponto(ev), pos: ponto(ev), moveu: false, jaSegurava: segurando === qual };
      try { svg.setPointerCapture(ev.pointerId); } catch (e) { /* sem captura, sem problema */ }
      segurando = qual;
      desenhar();
    } else if (acao === 'perna' && segurando) colocar(segurando, alvo.dataset.perna);
  }
  function aoMover(ev) {
    if (!arrasto || ev.pointerId !== arrasto.id) return;
    const pos = ponto(ev);
    if (!arrasto.moveu && Math.hypot(pos.x - arrasto.inicio.x, pos.y - arrasto.inicio.y) < 8) return;
    arrasto.moveu = true;
    // a ponta segue o dedo (um pouco acima dele, para dar para ver)
    arrasto.pos = { x: Math.max(10, Math.min(W - 10, pos.x)), y: Math.max(10, Math.min(H - 4, pos.y)) };
    desenhar();
  }
  function aoSoltar(ev) {
    if (!arrasto || ev.pointerId !== arrasto.id) return;
    const a = arrasto;
    arrasto = null;
    if (a.moveu) {
      const lado = pernaPerto(a.pos);
      if (lado) colocar(a.qual, lado);
      else { pontas[a.qual] = null; segurando = null; desenhar(); }
    } else if (a.jaSegurava) { segurando = null; desenhar(); }
  }
  function aoTeclar(ev) {
    if (ev.key !== 'Enter' && ev.key !== ' ') return;
    const alvo = ev.target.closest && ev.target.closest('[data-acao]');
    if (!alvo) return;
    ev.preventDefault();
    ev.stopPropagation();
    const acao = alvo.dataset.acao;
    if (acao === 'seletor') girar();
    else if (fase === 'seletor') return;
    else if (acao === 'ponta') pegar(alvo.dataset.ponta);
    else if (acao === 'perna' && segurando) colocar(segurando, alvo.dataset.perna);
  }

  // ---------------------------------------------------------------- começar e parar
  // opcoes: { valor, aoSeletor(), aoMedir({ leitura, pontas }), aoTrocar({ leitura, pontas }) }
  function iniciar(painel, opcoes) {
    parar();
    cfg = opcoes;
    modo = 'V'; pontas = { v: null, p: null }; fase = 'seletor'; segurando = null; arrasto = null; medido = false; ultimoSentido = null;
    painel.innerHTML = `<div class="medida">
      <svg class="med-svg" viewBox="0 0 ${W} ${H}" shape-rendering="crispEdges" font-family="'Silkscreen','Pixelify Sans',system-ui,sans-serif" aria-label="Multímetro e resistor de ${Arte.ohms(opcoes.valor)}"></svg>
      <div class="med-rodape"><p class="med-dica" aria-live="polite"></p><button type="button" class="btn btn-claro med-trocar" hidden>⇄ Trocar as pontas</button></div>
    </div>`;
    el = painel.querySelector('.medida');
    svg = el.querySelector('svg');
    svg.addEventListener('pointerdown', aoApertar);
    svg.addEventListener('pointermove', aoMover);
    svg.addEventListener('pointerup', aoSoltar);
    svg.addEventListener('pointercancel', aoSoltar);
    svg.addEventListener('keydown', aoTeclar);
    el.querySelector('.med-trocar').addEventListener('click', ev => { ev.stopPropagation(); trocar(); });
    desenhar();
  }
  function parar() { el = null; svg = null; arrasto = null; }

  return {
    iniciar, parar, leitura, visor, FATOR,
    // para os testes e para o motor
    get estado() { return { modo, pontas: { ...pontas }, fase, segurando, medido }; },
    girar, pegar, colocar, trocar,
  };
})();
