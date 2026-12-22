/*
 * motor.js — faz o jogo andar: apresentação, escolha da personagem, diálogos com efeito
 * de digitação, quizzes, minijogo do resistor (e a medida dele com o multímetro), desafios na bancada, progresso e certificado.
 */

// ------------------------------------------------------------------ sons (Web Audio, sem arquivos)
const Som = (() => {
  let ctx = null;
  let ligado = true;
  function nota(freq, inicio, dur, tipo = 'square', vol = 0.06) {
    const o = ctx.createOscillator(), g = ctx.createGain();
    o.type = tipo; o.frequency.value = freq;
    g.gain.setValueAtTime(vol, inicio);
    g.gain.exponentialRampToValueAtTime(0.0001, inicio + dur);
    o.connect(g).connect(ctx.destination);
    o.start(inicio); o.stop(inicio + dur + 0.02);
  }
  function ruido(inicio, dur) {
    const buf = ctx.createBuffer(1, ctx.sampleRate * dur, ctx.sampleRate);
    const d = buf.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / d.length);
    const s = ctx.createBufferSource(), g = ctx.createGain();
    g.gain.value = 0.25; s.buffer = buf; s.connect(g).connect(ctx.destination); s.start(inicio);
  }
  function contexto() {
    ctx = ctx || new (window.AudioContext || window.webkitAudioContext)();
    if (ctx.state === 'suspended') ctx.resume();
    return ctx;
  }
  function tocar(nome) {
    if (!ligado) return;
    try {
      const t = contexto().currentTime;
      if (nome === 'certo') { nota(660, t, 0.1); nota(990, t + 0.09, 0.16); }
      else if (nome === 'erro') nota(150, t, 0.2, 'square', 0.05);
      else if (nome === 'sucesso') [523, 659, 784, 1047].forEach((f, i) => nota(f, t + i * 0.09, 0.2));
      else if (nome === 'estouro') { ruido(t, 0.3); nota(110, t, 0.3, 'sawtooth', 0.06); }
      else if (nome === 'clique') nota(1200, t, 0.03, 'square', 0.02);
      else if (nome === 'golpe') { nota(880, t, 0.05); nota(220, t + 0.05, 0.18, 'sawtooth', 0.06); }
      else if (nome === 'letra') nota(520 + Math.random() * 80, t, 0.025, 'square', 0.012);
    } catch (e) { /* sem áudio, sem problema */ }
  }
  return { tocar, contexto, set ligado(v) { ligado = v; }, get ligado() { return ligado; } };
})();

(() => {
  'use strict';
  const $ = s => document.querySelector(s);
  const CHAVE = 'labe-jogo-v1';
  const MODO_LIVRE = /[?&#]livre\b/.test(location.search + location.hash);
  // digitado no lugar do nome, libera todas as oficinas (fica salvo até trocar de nome)
  const CODIGO_LIVRE = '123juliavital';
  // oficinas ainda em desenvolvimento: ficam travadas para todo mundo na versão publicada (branch main),
  // até com o código ou o ?livre. Na branch jogo-desenvolvimento esta lista não existe.
  // Quando uma oficina ficar pronta, tire o id dela daqui.
  const EM_DESENVOLVIMENTO = new Set(['eq1', 'm1', 'a1', 'osc1']);

  // ---------------------------------------------------------------- progresso salvo
  function carregar() {
    try { const s = localStorage.getItem(CHAVE); return s ? JSON.parse(s) : null; } catch (e) { return null; }
  }
  const estado = Object.assign({ nome: '', personagem: null, concluidas: {}, vars: {}, som: true, livre: false }, carregar() || {});
  function salvar() {
    try { localStorage.setItem(CHAVE, JSON.stringify(estado)); } catch (e) { /* navegador sem armazenamento */ }
  }
  Som.ligado = estado.som;

  // ---------------------------------------------------------------- texto
  const escapar = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  function formatar(t) {
    return paraToque(escapar(t))
      .replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>')
      .replace(/\{(\w+)\}/g, (m, k) => (k === 'nome' ? escapar(estado.nome) : k in estado.vars ? escapar(estado.vars[k]) : '…'));
  }
  const estrelasHTML = n => `<span class="estrelas" aria-label="${n} de 3 estrelas">${'★'.repeat(n)}<span class="apagada">${'★'.repeat(3 - n)}</span></span>`;
  const reduzirMovimento = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  // celular/tablet (dedo em vez de mouse): os textos falam em tocar, não em clicar
  const TOQUE = window.matchMedia && window.matchMedia('(pointer: coarse)').matches;
  const paraToque = t => (!TOQUE ? t : t
    .replace(/Passe o mouse nos furos/g, 'Toque nos furos').replace(/passar o mouse \(ou tocar\)/g, 'tocar')
    .replace(/\bclique\b/g, 'toque').replace(/\bClique\b/g, 'Toque'));
  // quadros de img/personagens.png que são da equipe (professora, monitoras, técnicas) não podem ser escolhidos
  const daEquipe = new Set(Object.values(PERSONAGENS).flatMap(p => [p.folha === 'personagens' ? p.sprite : null, p.reserva]).filter(n => n != null));
  const escolhiveis = () => {
    const n = Pixel.folhas.personagens ? Pixel.folhas.personagens.quadros : 0;
    return Array.from({ length: n }, (_, i) => i).filter(i => !daEquipe.has(i));
  };
  const temPersonagem = () => estado.personagem !== null && escolhiveis().includes(estado.personagem);
  const spriteJogadora = (escala, espelhar = false) => Pixel.sprite('personagens', estado.personagem || 0, { escala, espelhar });
  const spriteMonitora = (id, escala) => Pixel.sprite(PERSONAGENS[id].folha, PERSONAGENS[id].sprite, { escala, espelhar: true });
  const rostoMonitora = (id, escala) => Pixel.rosto(PERSONAGENS[id].folha, PERSONAGENS[id].sprite, escala, true);

  // ---------------------------------------------------------------- telas e modais
  function mostrarTela(id) {
    document.querySelectorAll('.tela').forEach(t => t.classList.toggle('ativa', t.id === id));
  }
  const telaAtiva = id => $('#' + id).classList.contains('ativa');

  function modal(html) {
    fecharModal();
    const m = document.createElement('div');
    m.className = 'modal';
    m.id = 'modal';
    m.innerHTML = `<div class="modal-cartao" role="dialog" aria-modal="true">${html}</div>`;
    document.body.appendChild(m);
    const b = m.querySelector('.btn');
    if (b) b.focus();
    return m;
  }
  function fecharModal() { const m = $('#modal'); if (m) m.remove(); }

  // confirmação dentro da página (o visualizador do claude.ai não mostra confirm())
  function confirmar(texto, sim, aoConfirmar) {
    const m = modal(`<h2>Tem certeza?</h2><p>${texto}</p><div class="modal-acoes"><button class="btn btn-claro" data-r="nao">Cancelar</button><button class="btn btn-rosa" data-r="sim">${sim}</button></div>`);
    m.addEventListener('click', ev => {
      const b = ev.target.closest('button');
      if (!b) return;
      fecharModal();
      if (b.dataset.r === 'sim') aoConfirmar();
    });
  }

  function confete() {
    if (reduzirMovimento) return;
    const cores = ['#f39bc9', '#dcaaf0', '#ffd23f', '#2ee66b', '#3d8bff', '#ff3b3b'];
    for (let i = 0; i < 36; i++) {
      const c = document.createElement('div');
      c.className = 'confete';
      c.style.left = Math.random() * 100 + 'vw';
      c.style.background = cores[i % cores.length];
      c.style.animationDelay = Math.random() * 0.6 + 's';
      c.style.animationDuration = 1.8 + Math.random() * 1.4 + 's';
      document.body.appendChild(c);
      setTimeout(() => c.remove(), 4000);
    }
  }

  function atualizarBotoesSom() {
    document.querySelectorAll('.btn-som').forEach(b => {
      b.classList.toggle('mudo', !estado.som);
      b.setAttribute('aria-label', estado.som ? 'Desligar sons' : 'Ligar sons');
      b.title = b.getAttribute('aria-label');
    });
  }
  document.addEventListener('click', ev => {
    if (!ev.target.closest('.btn-som')) return;
    estado.som = !estado.som;
    Som.ligado = estado.som;
    salvar();
    atualizarBotoesSom();
    Som.tocar('clique');
  });

  // fundos pixelados das telas de janela
  function fundoPixel(alvo, id) {
    Pixel.rasterizar('fundo-' + id, Arte.fundo(id), 320, 180)
      .then(c => { $(alvo).innerHTML = `<img class="pixelado" alt="" src="${c.toDataURL()}">`; })
      .catch(() => { $(alvo).innerHTML = Arte.fundo(id); });
  }

  // ---------------------------------------------------------------- apresentação
  function abrirApresentacao() {
    fecharModal();
    const pode = estado.nome && temPersonagem();
    $('#btn-continuar').hidden = !pode;
    if (pode) $('#btn-continuar').textContent = `Continuar como ${estado.nome}`;
    mostrarTela('tela-apresentacao');
  }
  $('#btn-comecar').addEventListener('click', () => { Som.tocar('clique'); abrirEscolha(); });
  $('#btn-continuar').addEventListener('click', () => { Som.tocar('clique'); abrirMapa(); });

  // ---------------------------------------------------------------- escolha da personagem
  let escolhida = null;
  function abrirEscolha() {
    fecharModal();
    const lista = $('#lista-personagens');
    const opcoes = escolhiveis();
    escolhida = temPersonagem() ? estado.personagem : null;
    lista.innerHTML = opcoes.length ? '' : '<p class="aviso-sem-imagem">Não encontrei as personagens (img/personagens.png).</p>';
    opcoes.forEach((quadro, k) => {
      const b = document.createElement('button');
      b.type = 'button';
      b.className = 'opcao-personagem';
      b.setAttribute('role', 'radio');
      b.setAttribute('aria-checked', String(quadro === escolhida));
      b.setAttribute('aria-label', `Personagem ${k + 1}`);
      b.innerHTML = Pixel.sprite('personagens', quadro, { escala: 3 });
      b.addEventListener('click', () => {
        escolhida = quadro;
        lista.querySelectorAll('.opcao-personagem').forEach(x => x.setAttribute('aria-checked', String(x === b)));
        Som.tocar('clique');
      });
      lista.appendChild(b);
    });
    $('#nome').value = estado.nome || '';
    mostrarTela('tela-escolha');
  }
  const tremer = el => { el.classList.remove('tremer'); void el.offsetWidth; el.classList.add('tremer'); };
  $('#form-escolha').addEventListener('submit', ev => {
    ev.preventDefault();
    const campo = $('#nome');
    const nome = campo.value.trim().replace(/\s+/g, ' ');
    if (escolhida === null) { tremer($('#lista-personagens')); Som.tocar('erro'); return; }
    if (!nome) { tremer(campo); campo.focus(); Som.tocar('erro'); return; }
    if (estado.nome && nome.toLowerCase() !== estado.nome.toLowerCase()) {
      // outra pessoa jogando neste computador: começa do zero
      estado.concluidas = {};
      estado.vars = {};
    }
    estado.nome = nome;
    estado.livre = nome.toLowerCase() === CODIGO_LIVRE;
    estado.personagem = escolhida;
    salvar();
    Som.tocar('certo');
    abrirMapa();
  });
  $('#btn-voltar-abertura').addEventListener('click', abrirApresentacao);

  // ---------------------------------------------------------------- mapa das oficinas
  // uma oficina já concluída continua liberada, mesmo que entre uma oficina nova antes dela
  const emDesenvolvimento = i => EM_DESENVOLVIMENTO.has(OFICINAS[i].id);
  const liberada = i => !emDesenvolvimento(i) && (MODO_LIVRE || estado.livre || i === 0 || !!estado.concluidas[OFICINAS[i].id] || !!estado.concluidas[OFICINAS[i - 1].id]);
  function abrirMapa() {
    fecharModal();
    Bancada.parar();
    MinijogoPWM.parar();
    Osciloscopio.parar();
    $('#mapa-saudacao').textContent = `Olá, ${estado.nome}!`;
    $('#mapa-avatar').innerHTML = spriteJogadora(2);
    const lista = $('#lista-oficinas');
    lista.innerHTML = '';
    OFICINAS.forEach((o, i) => {
      const feita = estado.concluidas[o.id];
      const ok = liberada(i);
      const b = document.createElement('button');
      b.type = 'button';
      b.className = 'cartao-oficina' + (feita ? ' feita' : '') + (o.chefao ? ' cartao-chefao' : '') + (emDesenvolvimento(i) ? ' em-desenvolvimento' : '');
      b.disabled = !ok;
      b.innerHTML = `<span class="num">Oficina ${i + 1}${o.trilha ? ' · ' + escapar(o.trilha) : ''}</span><h3>${escapar(o.titulo)}</h3><p>${escapar(o.resumo)}</p>
        <span class="status">${emDesenvolvimento(i) ? '🚧 Em desenvolvimento' : feita ? `${estrelasHTML(feita)} Jogar de novo` : ok ? 'Começar ▶' : '🔒 Conclua a oficina anterior'}</span>`;
      b.addEventListener('click', () => iniciarOficina(i));
      lista.appendChild(b);
    });
    $('#btn-certificado').hidden = !OFICINAS.every(o => estado.concluidas[o.id]);
    mostrarTela('tela-mapa');
  }

  // ---------------------------------------------------------------- cena
  // monitora: quem da equipe está em cena; grupo: várias da equipe juntas na frente da sala
  // vida: quanto falta para vencer o chefão (só na oficina que tem chefao)
  const cena = { indice: 0, oficina: null, i: 0, erros: 0, monitora: null, grupo: null, ilustracao: null, cenario: null, esperando: null, aoAvancar: null, vida: 0 };

  // aplica o que um passo muda em quem está em cena
  function elencoDoPasso(p) {
    if (p.sozinha) { cena.monitora = null; cena.grupo = null; }
    if ('grupo' in p) cena.grupo = p.grupo || null;
    if (p.quem && PERSONAGENS[p.quem]) {
      cena.monitora = p.quem;
      // se alguém de fora do grupo fala, o grupo sai da frente da sala
      if (cena.grupo && !cena.grupo.includes(p.quem)) cena.grupo = null;
    }
  }
  let digitacao = null;

  function definirCenario(id) {
    cena.cenario = id;
    Palco.definirFundo(id);
  }

  function definirIlustracao(id) {
    Osciloscopio.parar();
    MedidaResistor.parar();
    const painel = $('#cena-ilustracao');
    cena.ilustracao = id || null;
    if (!id) { painel.hidden = true; painel.innerHTML = ''; }
    else { painel.innerHTML = Arte.ilustracao(id); painel.hidden = false; }
    painel.classList.toggle('alta', !!id && /^(resistor|codigo-cores)/.test(id));
    atualizarElenco(null);
  }

  // quem está em cena e quem está falando
  function atualizarElenco(quem) {
    if (cena.grupo) {
      const i = cena.grupo.indexOf(quem);
      Palco.definirElenco(cena.grupo.map(id => PERSONAGENS[id]), estado.personagem, i >= 0 ? i : quem === 'voce' ? 'jogadora' : null, !!cena.ilustracao);
      return;
    }
    const falando = quem && PERSONAGENS[quem] ? 'monitora' : quem === 'voce' ? 'jogadora' : null;
    Palco.definirElenco(cena.monitora ? PERSONAGENS[cena.monitora] : null, estado.personagem, falando, !!cena.ilustracao);
  }

  function digitar(alvo, html, aoTerminar) {
    if (digitacao) digitacao.parar();
    alvo.innerHTML = html;
    alvo.scrollTop = 0;
    const nos = [];
    const w = document.createTreeWalker(alvo, NodeFilter.SHOW_TEXT);
    while (w.nextNode()) nos.push(w.currentNode);
    const textos = nos.map(n => n.textContent);
    let ni = 0, ci = 0, timer = null, passos = 0;
    const fim = () => { digitacao = null; Palco.falar(false); aoTerminar && aoTerminar(); };
    const completar = () => { clearTimeout(timer); nos.forEach((n, i) => { n.textContent = textos[i]; }); fim(); };
    if (reduzirMovimento) { fim(); return; }
    nos.forEach(n => { n.textContent = ''; });
    Palco.falar(true);
    const passo = () => {
      for (let k = 0; k < 2; k++) {
        if (ni >= nos.length) { fim(); return; }
        ci++;
        nos[ni].textContent = textos[ni].slice(0, ci);
        if (ci >= textos[ni].length) { ni++; ci = 0; }
      }
      if (alvo.scrollHeight > alvo.clientHeight + 1) alvo.scrollTop = alvo.scrollHeight; // celular: a fala longa rola sozinha
      if (++passos % 3 === 0) Som.tocar('letra');
      timer = setTimeout(passo, 22);
    };
    digitacao = { completar, parar: () => clearTimeout(timer) };
    passo();
  }

  function falar(quem, html, depois) {
    elencoDoPasso({ quem });
    atualizarElenco(quem);
    const caixa = $('#caixa-dialogo'), nome = $('#dialogo-nome'), retrato = $('#dialogo-retrato');
    const narracao = !quem || quem === 'narrador';
    caixa.classList.toggle('narracao', narracao);
    caixa.classList.toggle('sem-retrato', narracao);
    nome.hidden = narracao;
    if (!narracao) {
      const jogadora = quem === 'voce';
      nome.textContent = jogadora ? estado.nome : PERSONAGENS[quem].nome;
      nome.style.background = jogadora ? 'var(--rosa-escuro)' : PERSONAGENS[quem].cor;
      retrato.className = 'dialogo-retrato' + (jogadora ? ' jogadora' : '');
      retrato.innerHTML = jogadora ? Pixel.rosto('personagens', estado.personagem, 4, true) : rostoMonitora(quem, 4);
    }
    $('#dialogo-opcoes').innerHTML = '';
    $('#dialogo-feedback').hidden = true;
    $('#dialogo-seta').hidden = true;
    caixa.scrollTop = 0;
    digitar($('#dialogo-texto'), html, () => {
      if (depois) depois();
      else $('#dialogo-seta').hidden = false;
    });
  }

  function iniciarOficina(indice, passoInicial = 0) {
    if (emDesenvolvimento(indice)) { abrirMapa(); return; }
    fecharModal();
    const o = OFICINAS[indice];
    Object.assign(cena, { indice, oficina: o, i: passoInicial, erros: 0, monitora: null, grupo: null, ilustracao: null, cenario: null, esperando: null, aoAvancar: null, continuar: null });
    cena.vida = o.passos.slice(passoInicial).filter(golpeia).length;
    atualizarChefao();
    $('#cena-titulo').textContent = `Oficina ${indice + 1} · ${o.titulo}`;
    // ao retomar no meio, reaplica cenário, monitora e ilustração dos passos anteriores
    let cen = 'laboratorio', ilu = null;
    for (let k = 0; k < passoInicial; k++) {
      const p = o.passos[k];
      if (p.cenario) cen = p.cenario;
      elencoDoPasso(p);
      if ('ilustracao' in p) ilu = p.ilustracao;
      if (p.tipo === 'resistor' || p.tipo === 'desafio' || p.tipo === 'pwm' || p.tipo === 'osciloscopio') ilu = null;
    }
    const primeiro = o.passos[passoInicial];
    definirCenario(primeiro && primeiro.cenario ? primeiro.cenario : cen);
    definirIlustracao(passoInicial ? ilu : null);
    mostrarTela('tela-cena');
    executar();
  }

  function executar() {
    const p = cena.oficina.passos[cena.i];
    if (!p) { concluirOficina(); return; }
    if (p.cenario) definirCenario(p.cenario);
    elencoDoPasso(p);
    if ('ilustracao' in p) definirIlustracao(p.ilustracao);
    if (p.tipo === 'quiz') mostrarQuiz(p);
    else if (p.tipo === 'resistor') mostrarMontaResistor(p);
    else if (p.tipo === 'pwm') mostrarPWM(p);
    else if (p.tipo === 'osciloscopio') mostrarOsciloscopio(p);
    else if (p.tipo === 'desafio') abrirDesafio(p);
    else if (p.texto) { falar(p.quem, formatar(p.texto)); cena.esperando = 'clique'; }
    else avancar();
  }

  function avancar() {
    // uma etapa dentro do mesmo passo (ex.: depois de montar o resistor, medir ele)
    if (cena.continuar) { const f = cena.continuar; cena.continuar = null; cena.esperando = null; f(); return; }
    if (cena.aoAvancar) { cena.aoAvancar(); cena.aoAvancar = null; }
    cena.esperando = null;
    cena.i++;
    executar();
  }

  function tocarAvanco() {
    if (digitacao) { digitacao.completar(); return; }
    if (cena.esperando === 'clique') avancar();
  }

  // ---------------------------------------------------------------- quiz
  function embaralhar(lista) {
    const a = [...lista];
    for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; }
    return a;
  }

  function mostrarQuiz(p) {
    cena.esperando = 'quiz';
    falar(p.quem, formatar(p.pergunta), () => {
      const caixa = $('#dialogo-opcoes');
      caixa.className = 'dialogo-opcoes' + (p.opcoes.some(o => o.icone) ? ' com-icones' : '');
      for (const o of embaralhar(p.opcoes)) {
        const b = document.createElement('button');
        b.type = 'button';
        b.className = 'opcao';
        b.innerHTML = (o.icone ? '<span class="opcao-icone"></span>' : '') + `<span>${formatar(o.texto)}</span>`;
        if (o.icone) { Pixel.icone(b.querySelector('.opcao-icone'), o.icone, 60, 50); b.setAttribute('aria-label', `Opção: ${o.icone}`); }
        b.addEventListener('click', ev => { ev.stopPropagation(); responder(o, b); });
        caixa.appendChild(b);
      }
    });
  }

  function responder(o, botao) {
    const fb = $('#dialogo-feedback');
    fb.hidden = false;
    if (o.certa) {
      Som.tocar('certo');
      botao.classList.add('certa');
      $('#dialogo-opcoes').querySelectorAll('button').forEach(b => { b.disabled = true; });
      fb.className = 'dialogo-feedback certo';
      fb.innerHTML = '✔ ' + formatar(o.resposta || 'Isso mesmo!');
      $('#dialogo-seta').hidden = false;
      cena.esperando = 'clique';
      botao.blur();
      golpe();
    } else {
      Som.tocar('erro');
      cena.erros++;
      botao.classList.add('errada');
      botao.disabled = true;
      fb.className = 'dialogo-feedback errado';
      fb.innerHTML = '✘ ' + formatar(o.resposta || 'Ainda não... tenta outra!');
    }
    // no celular deitado a caixa não rola (overflow: clip): a pergunta fica à vista
    if (getComputedStyle($('#caixa-dialogo')).overflowY !== 'clip') fb.scrollIntoView({ block: 'nearest' });
  }

  // ---------------------------------------------------------------- minijogo: monte o resistor
  function mostrarMontaResistor(p) {
    cena.esperando = 'resistor';
    const faixas = ['marrom', 'preto', 'preto'];
    const painel = $('#cena-ilustracao');
    const rotulos = ['1ª faixa', '2ª faixa', '3ª faixa (multiplicador)'];
    let terminou = false;
    function desenhar() {
      painel.innerHTML = `<div class="monta-resistor">
        <svg viewBox="-150 -40 300 80" shape-rendering="crispEdges" aria-label="Resistor com as faixas ${faixas.join(', ')}"><path d="M-150 0 H150" stroke="#9aa0a6" stroke-width="5"/>${Arte.resistorSVG(faixas, { L: 200, h: 62 })}</svg>
        <div class="faixas-controles">${faixas.map((f, i) => `
          <div class="faixa-ctrl"><span class="rotulo">${rotulos[i]}</span>
            <button type="button" data-f="${i}" data-d="-1" aria-label="Cor anterior da ${rotulos[i]}" ${terminou ? 'disabled' : ''}>◀</button>
            <span class="cor-nome"><i style="background:${Arte.CORES[f]}"></i>${f}</span>
            <button type="button" data-f="${i}" data-d="1" aria-label="Próxima cor da ${rotulos[i]}" ${terminou ? 'disabled' : ''}>▶</button>
          </div>`).join('')}</div>
        <button type="button" class="btn" id="btn-conferir" ${terminou ? 'disabled' : ''}>Conferir</button>
        <div class="tabela-cores">${Arte.ilustracao('codigo-cores')}</div>
      </div>`;
      painel.hidden = false;
      painel.classList.add('alta');
    }
    painel.onclick = ev => {
      const b = ev.target.closest('button');
      if (!b || terminou) return;
      ev.stopPropagation();
      if (b.id === 'btn-conferir') return conferir();
      const i = +b.dataset.f, d = +b.dataset.d;
      faixas[i] = Arte.ORDEM[(Arte.ORDEM.indexOf(faixas[i]) + d + 10) % 10];
      Som.tocar('clique');
      desenhar();
      const foco = painel.querySelector(`button[data-f="${i}"][data-d="${d}"]`);
      if (foco) foco.focus();
    };
    function conferir() {
      const v = Arte.valorDasFaixas(faixas);
      const fb = $('#dialogo-feedback');
      fb.hidden = false;
      if (v === p.alvo) {
        terminou = true;
        Som.tocar('certo');
        fb.className = 'dialogo-feedback certo';
        fb.innerHTML = `✔ Perfeito! ${faixas.join(', ')} = ${Arte.ohms(v)}.`;
        $('#dialogo-seta').hidden = false;
        cena.esperando = 'clique';
        cena.aoAvancar = () => { painel.onclick = null; definirIlustracao(null); };
        if (p.medir) cena.continuar = () => mostrarMedida(p, v);
        desenhar();
      } else {
        Som.tocar('erro');
        cena.erros++;
        fb.className = 'dialogo-feedback errado';
        fb.innerHTML = `✘ Essas cores dão ${Arte.ohms(v)}. ${formatar(p.dica || 'Tenta de novo!')}`;
      }
    }
    cena.ilustracao = 'resistor';
    desenhar();
    falar(p.quem, formatar(p.texto), () => {});
  }

  // ---------------------------------------------------------------- etapa: medir o resistor com o multímetro
  // vem depois de acertar as cores, quando o passo do resistor tem medir (veja historia.js)
  function mostrarMedida(p, valor) {
    const m = Object.assign({
      quem: p.quem,
      texto: 'Agora vamos medir com o **multímetro**! Para medir resistência, o seletor vai no **Ω** (ohm). Gira o seletor até onde a seta aponta.',
      pontas: 'Isso, no Ω! Agora encoste as pontas de prova: a **vermelha** numa perna do resistor e a **preta** na outra.',
      polaridade: 'O visor marcou **{medida}**! E olha só: o resistor **não tem polaridade**, não tem lado certo. Tanto faz qual ponta vai em qual perna.',
      trocou: 'Trocou as pontas e o visor continua em {medida}: resistor não tem lado certo!',
      sucesso: `{medida}: pertinho dos ${Arte.ohms(valor)} das cores. A faixa dourada diz que ele pode variar até 5%.`,
    }, p.medir === true ? {} : p.medir);
    const painel = $('#cena-ilustracao');
    const fb = $('#dialogo-feedback');
    cena.esperando = 'medir';
    cena.ilustracao = 'medida';
    painel.hidden = false;
    painel.classList.add('alta');
    // tocar no multímetro e nas pontas não passa a fala
    painel.onclick = ev => { if (ev.target.closest('svg, button')) ev.stopPropagation(); };
    cena.aoAvancar = () => { MedidaResistor.parar(); painel.onclick = null; definirIlustracao(null); };
    MedidaResistor.iniciar(painel, {
      valor,
      aoSeletor: () => falar(m.quem, formatar(m.pontas), () => {}),
      aoMedir: ({ leitura }) => {
        estado.vars.medida = Arte.ohms(leitura);
        salvar();
        falar(m.quem, formatar(m.polaridade), () => {
          fb.hidden = false;
          fb.className = 'dialogo-feedback certo';
          fb.innerHTML = '✔ ' + formatar(m.sucesso);
          $('#dialogo-seta').hidden = false;
          cena.esperando = 'clique';
        });
      },
      aoTrocar: () => {
        if (cena.esperando !== 'clique') return;
        fb.hidden = false;
        fb.className = 'dialogo-feedback certo';
        fb.innerHTML = '✔ ' + formatar(m.trocou);
      },
    });
    falar(m.quem, formatar(m.texto), () => {});
  }

  // ---------------------------------------------------------------- minijogo: você é o PWM
  function mostrarPWM(p) {
    cena.esperando = 'pwm';
    cena.ilustracao = 'pwm';
    const painel = $('#cena-ilustracao');
    painel.onclick = null;
    painel.hidden = false;
    painel.classList.add('alta');
    MinijogoPWM.iniciar(painel, {
      faixa: p.faixa, segundos: p.segundos,
      aoVencer: info => {
        Som.tocar('certo');
        estado.vars.cicloPWM = String(info.ciclo);
        salvar();
        const fb = $('#dialogo-feedback');
        fb.hidden = false;
        fb.className = 'dialogo-feedback certo';
        fb.innerHTML = '✔ ' + formatar(p.sucesso || 'Isso é PWM!');
        $('#dialogo-seta').hidden = false;
        cena.esperando = 'clique';
        cena.aoAvancar = () => { MinijogoPWM.parar(); definirIlustracao(null); };
      },
    });
    falar(p.quem, formatar(p.texto), () => {});
  }

  // ---------------------------------------------------------------- minijogo: os botões do osciloscópio
  // depois de vencer, a tela continua ligada (com os botões travados) até a próxima ilustração
  function mostrarOsciloscopio(p) {
    cena.esperando = 'osciloscopio';
    cena.ilustracao = 'osciloscopio';
    const painel = $('#cena-ilustracao');
    painel.onclick = null;
    painel.hidden = false;
    painel.classList.add('alta');
    Osciloscopio.iniciar(painel, {
      sinal: p.sinal, zero: p.zero, inicio: p.inicio, meta: p.meta, controles: p.controles,
      aoVencer: () => {
        Som.tocar('certo');
        golpe();
        const fb = $('#dialogo-feedback');
        fb.hidden = false;
        fb.className = 'dialogo-feedback certo';
        fb.innerHTML = '✔ ' + formatar(p.sucesso || 'Golpe certeiro!');
        $('#dialogo-seta').hidden = false;
        cena.esperando = 'clique';
      },
    });
    falar(p.quem, formatar(p.texto), () => {});
  }

  // ---------------------------------------------------------------- chefão final
  // cada pergunta e cada rodada do osciloscópio acertada tira um pedaço da vida do chefão
  const golpeia = p => p.tipo === 'quiz' || p.tipo === 'osciloscopio';

  function atualizarChefao(perdeu = false) {
    const o = cena.oficina, hud = $('#chefao');
    hud.hidden = !o.chefao;
    $('#cena-palco').classList.toggle('com-chefao', !!o.chefao);
    if (!o.chefao) return;
    const total = o.passos.filter(golpeia).length;
    hud.classList.toggle('vencido', cena.vida === 0);
    $('#chefao-nome').textContent = cena.vida ? `Chefão final: ${o.chefao}` : `${o.chefao}: vencido!`;
    $('#chefao-vida').innerHTML = Array.from({ length: total }, (_, k) =>
      `<i class="${k < cena.vida ? 'cheio' : k === cena.vida && perdeu ? 'perdeu' : ''}"></i>`).join('');
    hud.setAttribute('aria-label', `Vida do chefão: ${cena.vida} de ${total}`);
    if (perdeu) tremer(hud);
  }

  function golpe() {
    if (!cena.oficina.chefao || cena.vida <= 0) return;
    cena.vida--;
    atualizarChefao(true);
    setTimeout(() => Som.tocar(cena.vida ? 'golpe' : 'sucesso'), 150);
    if (!cena.vida) confete();
  }

  // ---------------------------------------------------------------- desafios na bancada
  const bancada = { desafio: null, concluido: false, dica: 0, autoAtiva: false };

  function mostrarDica(texto, tipo = 'info') {
    $('#dica-monitora').className = 'dica-monitora' + (tipo === 'info' ? '' : ' ' + tipo);
    $('#dica-texto').innerHTML = paraToque(texto);
  }

  function abrirDesafio(p) {
    const d = DESAFIOS[p.id];
    if (!d) { avancar(); return; }
    cena.esperando = null;
    Object.assign(bancada, { desafio: d, concluido: false, dica: 0, autoAtiva: false, contexto: null });
    $('#btn-conferir').disabled = false;
    $('#bancada-objetivo').innerHTML = `<span class="rotulo">${escapar(d.titulo)}:</span>${formatar(d.objetivo)}`;
    // quem acompanha: a do passo (quem: 'aline'), ou a que está na ficha do desafio
    bancada.monitora = PERSONAGENS[p.quem] ? p.quem : d.monitora;
    const m = PERSONAGENS[bancada.monitora];
    $('#dica-avatar').innerHTML = rostoMonitora(bancada.monitora, 3);
    $('#dica-nome').textContent = m.nome;
    mostrarDica(formatar(d.intro || 'Bora montar! Quando terminar, aperte **Conferir**. Se precisar, peça uma dica.'));
    $('#btn-dica').disabled = !(d.dicas && d.dicas.length);
    mostrarTela('tela-bancada');
    Bancada.iniciar({ gaveta: d.gaveta, manterMontagem: !!d.manterMontagem, aoMudar: verificarDesafio });
  }

  // a cada mudança na bancada: só os avisos ao vivo (segurança e montagem). O veredito de
  // "funcionou" fica para o botão Conferir, quando a participante decide que terminou.
  function verificarDesafio(c) {
    const d = bancada.desafio;
    bancada.contexto = c;
    if (!d || bancada.concluido) return;
    const auto = dicaAutomatica(c, d);
    if (auto) { mostrarDica(formatar(auto.texto), auto.tipo); bancada.autoAtiva = true; }
    else if (bancada.autoAtiva && c.motivo !== 'pinos') {
      mostrarDica(c.ligada ? 'Nada de errado por aqui. Quando terminar, aperte **Conferir**!' : formatar(d.intro || 'Continue montando!'));
      bancada.autoAtiva = false;
    }
  }

  function conferirDesafio() {
    const d = bancada.desafio, c = bancada.contexto;
    if (!d || !c || bancada.concluido) return;
    const r = conferirMontagem(c, d);
    if (r.certo) {
      bancada.concluido = true;
      $('#btn-conferir').disabled = true;
      if (d.aoConcluir) Object.assign(estado.vars, d.aoConcluir(c) || {});
      salvar();
      mostrarDica('Funcionou!', 'ok');
      setTimeout(() => mostrarSucessoDesafio(d), 900);
      return;
    }
    mostrarDica(formatar(r.texto), r.tipo === 'info' ? 'aviso' : r.tipo);
    bancada.autoAtiva = true;
    Som.tocar('erro');
    tremer($('#dica-monitora'));
  }

  function mostrarSucessoDesafio(d) {
    Som.tocar('sucesso');
    confete();
    const quem = bancada.monitora || d.monitora;
    const m = PERSONAGENS[quem];
    const caixa = modal(`<div class="palco-mini">${spriteMonitora(quem, 3)}${spriteJogadora(3)}</div><h2>Funcionou!</h2><p><strong>${escapar(m.nome)}:</strong> ${formatar(d.sucesso)}</p>
      <div class="modal-acoes"><button class="btn" id="btn-seguir">Continuar a história ▶</button></div>`);
    caixa.querySelector('#btn-seguir').addEventListener('click', () => {
      fecharModal();
      Bancada.parar();
      mostrarTela('tela-cena');
      avancar();
    });
  }

  $('#btn-dica').addEventListener('click', () => {
    const d = bancada.desafio;
    if (!d || !d.dicas) return;
    mostrarDica(formatar(d.dicas[bancada.dica % d.dicas.length]));
    bancada.autoAtiva = true;
    bancada.dica++;
    Som.tocar('clique');
  });
  $('#btn-conferir').addEventListener('click', conferirDesafio);
  $('#btn-sair-bancada').addEventListener('click', () => {
    confirmar('Se sair agora, você volta para a lista de oficinas e recomeça esta oficina depois.', 'Sair', abrirMapa);
  });

  // ---------------------------------------------------------------- fim de oficina e certificado
  function concluirOficina() {
    const o = cena.oficina, i = cena.indice;
    const estrelas = cena.erros === 0 ? 3 : cena.erros <= 2 ? 2 : 1;
    estado.concluidas[o.id] = Math.max(estado.concluidas[o.id] || 0, estrelas);
    salvar();
    Som.tocar('sucesso');
    confete();
    const ultima = i === OFICINAS.length - 1;
    const proxima = !ultima ? (emDesenvolvimento(i + 1) ? '' : `<button class="btn" id="btn-proxima">Próxima oficina ▶</button>`) : `<button class="btn" id="btn-ver-cert">Ver meu certificado</button>`;
    const comentario = cena.erros === 0 ? 'Sem nenhum erro nas perguntas!' : `Você errou ${cena.erros} ${cena.erros === 1 ? 'vez' : 'vezes'} e seguiu em frente. É assim que se aprende!`;
    const titulo = o.chefao ? 'Chefão vencido!' : `Oficina ${i + 1} concluída!`;
    const m = modal(`<div class="palco-mini">${spriteJogadora(3)}</div><h2>${titulo}</h2>${estrelasHTML(estrelas)}<p><strong>${escapar(o.titulo)}</strong></p><p>${comentario}</p>
      <div class="modal-acoes"><button class="btn btn-claro" id="btn-mapa">Ver oficinas</button>${proxima}</div>`);
    m.querySelector('#btn-mapa').addEventListener('click', abrirMapa);
    const bp = m.querySelector('#btn-proxima');
    if (bp) bp.addEventListener('click', () => iniciarOficina(i + 1));
    const bc = m.querySelector('#btn-ver-cert');
    if (bc) bc.addEventListener('click', abrirCertificado);
  }

  function abrirCertificado() {
    fecharModal();
    $('#cert-nome').textContent = estado.nome;
    $('#cert-avatar').innerHTML = spriteJogadora(4);
    $('#cert-lista').innerHTML = OFICINAS.map(o => `<li>${escapar(o.titulo)} ${estrelasHTML(estado.concluidas[o.id] || 0)}</li>`).join('');
    $('#cert-data').textContent = new Date().toLocaleDateString('pt-BR', { day: 'numeric', month: 'long', year: 'numeric' });
    mostrarTela('tela-certificado');
  }

  // ---------------------------------------------------------------- eventos gerais
  $('#tela-cena').addEventListener('click', ev => {
    if (ev.target.closest('button, input, .barra')) return;
    if (ev.target.closest('#cena-ilustracao') && ['resistor', 'medir', 'pwm', 'osciloscopio'].includes(cena.esperando)) return;
    tocarAvanco();
  });
  // espaço, Enter e as setas → e ↓ passam as falas (a seta ↑ é do minijogo do PWM)
  const TECLAS_AVANCO = [' ', 'Enter', 'ArrowRight', 'ArrowDown'];
  document.addEventListener('keydown', ev => {
    if (!telaAtiva('tela-cena') || $('#modal')) return;
    if (!TECLAS_AVANCO.includes(ev.key)) return;
    const ativo = document.activeElement;
    // num botão em foco, espaço e Enter apertam o botão; as setas só não passam a fala dentro de um campo
    const seta = ev.key.startsWith('Arrow');
    if (ativo && !ativo.disabled && (ativo.tagName === 'INPUT' || (!seta && ativo.tagName === 'BUTTON'))) return;
    ev.preventDefault();
    tocarAvanco();
  });
  $('#btn-voltar-mapa').addEventListener('click', () => {
    confirmar('Voltar para a lista de oficinas? O progresso desta oficina será perdido.', 'Voltar', abrirMapa);
  });
  $('#btn-trocar-personagem').addEventListener('click', abrirEscolha);
  $('#btn-trocar').addEventListener('click', () => {
    confirmar('Isso apaga o progresso salvo neste navegador e volta para o começo.', 'Recomeçar', () => {
      Object.assign(estado, { nome: '', personagem: null, concluidas: {}, vars: {}, livre: false });
      salvar();
      abrirApresentacao();
    });
  });
  $('#btn-certificado').addEventListener('click', abrirCertificado);
  $('#btn-cert-voltar').addEventListener('click', abrirMapa);

  // ---------------------------------------------------------------- celular
  // no celular não tem mouse nem seta do teclado: as falas passam com um toque
  if (TOQUE) {
    $('#dialogo-seta').textContent = 'toque para continuar ▼';
    $('#painel-codigo .painel-ajuda').textContent = paraToque($('#painel-codigo .painel-ajuda').textContent);
  }
  // celular em pé, celular deitado (abas da bancada, setas do mapa): veja celular.js
  // quando o teclado virtual abre, o campo do nome continua à vista
  $('#nome').addEventListener('focus', () => {
    if (TOQUE) setTimeout(() => $('#nome').scrollIntoView({ block: 'center', behavior: reduzirMovimento ? 'auto' : 'smooth' }), 350);
  });

  // ---------------------------------------------------------------- início
  document.querySelectorAll('.passo-icone').forEach(el => Pixel.icone(el, el.dataset.icone, 52, 44));
  fundoPixel('#fundo-abertura', 'corredor');
  fundoPixel('#fundo-escolha', 'corredor');
  fundoPixel('#fundo-certificado', 'laboratorio');
  atualizarBotoesSom();

  // Quando a página é atualizada no visualizador do claude.ai, retoma do mesmo ponto.
  const hot = window.claude && window.claude.hot;
  if (hot && hot.snapshot) {
    hot.snapshot(() => ({ tela: document.querySelector('.tela.ativa')?.id, oficina: cena.indice, passo: cena.i }));
  }
  function comecar(dados) {
    Pixel.pronto.then(() => {
      const pronta = estado.nome && temPersonagem();
      if (dados && pronta && dados.tela && !['tela-apresentacao', 'tela-escolha'].includes(dados.tela)) {
        if ((dados.tela === 'tela-cena' || dados.tela === 'tela-bancada') && OFICINAS[dados.oficina]) { iniciarOficina(dados.oficina, dados.passo || 0); return; }
        if (dados.tela === 'tela-certificado') { abrirCertificado(); return; }
        abrirMapa();
        return;
      }
      if (dados && dados.tela === 'tela-escolha') { abrirEscolha(); return; }
      abrirApresentacao();
    });
  }
  if (hot && hot.ready) hot.ready(comecar);
  else comecar(hot && hot.data ? hot.data : null);
})();
