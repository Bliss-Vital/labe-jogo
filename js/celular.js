/*
 * celular.js — o jogo no celular, que é jogado só DEITADO.
 *
 * - Celular em pé: o aviso "Vire o celular" cobre o jogo (quem mostra é o CSS; aqui só o
 *   botão de tela cheia, que no Android também gira a tela sozinho).
 * - Ao entrar em tela cheia, tenta travar a tela deitada (sem erro se o navegador não deixar).
 * - Celular deitado: a bancada tem abas (Dica, Peças, Ações, Código) numa coluna à direita e
 *   o mapa das oficinas vira um carrossel com setas. Nada disso aparece no computador: as abas
 *   e as setas só são mostradas pelo CSS do celular deitado.
 */
(() => {
  'use strict';
  const $ = s => document.querySelector(s);
  const TOQUE = window.matchMedia && window.matchMedia('(pointer: coarse)').matches;
  const deitado = window.matchMedia('(pointer: coarse) and (orientation: landscape) and (max-height: 500px)');
  const reduzirMovimento = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  // ---------------------------------------------------------------- tela cheia e tela deitada
  function travarDeitado() {
    try {
      const o = screen.orientation;
      if (o && o.lock) o.lock('landscape').catch(() => { /* o navegador não deixa travar: tudo bem */ });
    } catch (e) { /* sem suporte */ }
  }
  function entrarTelaCheia() {
    const raiz = document.documentElement;
    if (document.fullscreenElement || !raiz.requestFullscreen) return;
    if (navigator.userActivation && !navigator.userActivation.isActive) return; // só dentro de um toque de verdade
    try {
      const p = raiz.requestFullscreen({ navigationUI: 'hide' });
      if (p && p.catch) p.catch(() => { /* recusou (iPhone, por exemplo) */ });
    } catch (e) { /* sem suporte */ }
  }
  document.addEventListener('fullscreenchange', () => { if (document.fullscreenElement) travarDeitado(); });

  if (TOQUE) {
    // tocar em Começar/Continuar já abre a tela cheia (sem a barra do navegador sobra mais altura)
    ['#btn-comecar', '#btn-continuar'].forEach(id => { const b = $(id); if (b) b.addEventListener('click', entrarTelaCheia); });
    const b = $('#btn-tela-cheia');
    if (b && document.fullscreenEnabled) {
      b.hidden = false;
      b.addEventListener('click', entrarTelaCheia);
    }
  }

  // ---------------------------------------------------------------- bancada: abas
  const tela = $('#tela-bancada');
  const abas = [...document.querySelectorAll('.abas-bancada [data-aba]')];
  const abaCodigo = $('.abas-bancada [data-aba="codigo"]');
  const lateral = $('.bancada-lateral');

  function abrirAba(nome) {
    tela.dataset.aba = nome || '';
    abas.forEach(a => {
      const ativa = a.dataset.aba === nome;
      a.setAttribute('aria-pressed', String(ativa));
      if (ativa) a.classList.remove('novidade');
    });
  }
  abas.forEach(a => a.addEventListener('click', () => {
    // tocar de novo na aba aberta fecha a gaveta e a placa fica livre
    abrirAba(tela.dataset.aba === a.dataset.aba ? '' : a.dataset.aba);
  }));
  document.querySelectorAll('[data-aba-fechar]').forEach(b => b.addEventListener('click', () => abrirAba('')));

  // Conferir na coluna das abas: o mesmo botão da bancada, e a resposta aparece na aba Dica
  const conferir = $('#btn-conferir'), conferirAba = $('#btn-conferir-aba');
  const copiarConferir = () => { conferirAba.disabled = conferir.disabled; };
  new MutationObserver(copiarConferir).observe(conferir, { attributes: true, attributeFilter: ['disabled'] });
  conferirAba.addEventListener('click', () => { conferir.click(); abrirAba('dica'); });
  // depois de pedir dica ou conferir, a resposta da monitora fica à vista
  ['#btn-conferir', '#btn-dica'].forEach(id => $(id).addEventListener('click', () => { if (deitado.matches) abrirAba('dica'); }));
  // os outros botões de ação mexem na placa: fecha a gaveta para ver o resultado
  ['#btn-desfazer', '#btn-remover', '#btn-inverter', '#btn-limpar'].forEach(id => $(id).addEventListener('click', () => {
    if (deitado.matches && sobrePlaca()) abrirAba('');
  }));
  // ligar a fonte (ou enviar o código) também: dá para ver o LED acender
  $('#btn-fonte').addEventListener('click', () => { if (deitado.matches && sobrePlaca()) abrirAba(''); });
  $('#btn-enviar-celular').addEventListener('click', () => { $('#btn-fonte').click(); abrirAba(''); });
  const copiarEnviar = () => {
    const rodando = /Parar/.test($('#btn-fonte').textContent);
    $('#btn-enviar-celular').textContent = rodando ? '■ Parar' : '▶ Enviar';
  };
  new MutationObserver(copiarEnviar).observe($('#btn-fonte'), { childList: true, characterData: true, subtree: true });

  // escolher uma peça na gaveta: a gaveta fecha e o dedo vai para a placa
  $('#gaveta-itens').addEventListener('click', ev => {
    if (!ev.target.closest('.item-gaveta') || !deitado.matches) return;
    setTimeout(() => { if (sobrePlaca()) abrirAba(''); }, 120);
  });

  // a gaveta aberta cobre um pedaço da placa? (nas telas mais largas ela fica ao lado)
  function sobrePlaca() {
    const placa = $('#placa');
    if (!placa || !tela.dataset.aba) return false;
    const a = lateral.getBoundingClientRect(), p = placa.getBoundingClientRect();
    return a.width > 0 && a.left < p.right - 4;
  }
  // tocar na placa com a gaveta por cima: a gaveta fecha
  $('.bancada-area').addEventListener('pointerdown', () => {
    if (deitado.matches && ['dica', 'pecas', 'acoes'].includes(tela.dataset.aba) && sobrePlaca()) abrirAba('');
  });

  // dica nova com a aba Dica fechada: a aba pisca; aviso de erro (curto, LED queimado) abre sozinho
  const dica = $('#dica-monitora');
  new MutationObserver(() => {
    if (!deitado.matches || !tela.classList.contains('ativa') || tela.dataset.aba === 'dica') return;
    if (/\b(erro|ok)\b/.test(dica.className) && tela.dataset.aba !== 'codigo') abrirAba('dica');
    else abas[0].classList.add('novidade');
  }).observe(dica, { childList: true, subtree: true, characterData: true, attributes: true, attributeFilter: ['class'] });

  // desafio novo (a gaveta é montada de novo): começa com a dica aberta; aba Código só com Arduino
  new MutationObserver(() => {
    abaCodigo.hidden = $('#painel-codigo').hidden;
    abrirAba('dica');
    abas[0].classList.remove('novidade');
    copiarConferir();
    copiarEnviar();
  }).observe($('#gaveta-itens'), { childList: true });
  abrirAba('dica');

  // ---------------------------------------------------------------- monte o resistor: tabela de cores
  // No celular deitado a tabela não cabe junto com as faixas: um botão troca entre as duas
  // (no computador o botão fica escondido e a tabela aparece embaixo, como sempre).
  const ilustracao = $('#cena-ilustracao');
  let verTabela = false;
  function botaoTabela() {
    const m = ilustracao.querySelector('.monta-resistor');
    if (!m) { verTabela = false; return; }
    if (m.querySelector('.btn-tabela-cores')) return;
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'btn btn-claro btn-tabela-cores';
    m.insertBefore(b, m.querySelector('.tabela-cores'));
    const mostrar = () => { m.classList.toggle('ver-tabela', verTabela); b.textContent = verTabela ? '◀ Voltar às faixas' : 'Tabela de cores'; };
    b.addEventListener('click', ev => {
      ev.stopPropagation(); // não é botão de faixa nem passa a fala
      verTabela = !verTabela;
      mostrar();
    });
    mostrar();
  }
  new MutationObserver(botaoTabela).observe(ilustracao, { childList: true });

  // ---------------------------------------------------------------- mapa: carrossel com setas
  const lista = $('#lista-oficinas');
  const setas = [...document.querySelectorAll('.seta-carrossel')];
  function atualizarSetas() {
    const max = lista.scrollWidth - lista.clientWidth;
    setas.forEach(s => { s.disabled = +s.dataset.dir < 0 ? lista.scrollLeft <= 2 : lista.scrollLeft >= max - 2; });
  }
  setas.forEach(s => s.addEventListener('click', () => {
    lista.scrollBy({ left: +s.dataset.dir * lista.clientWidth, behavior: reduzirMovimento ? 'auto' : 'smooth' });
  }));
  lista.addEventListener('scroll', atualizarSetas, { passive: true });
  // ao abrir o mapa, mostra a próxima oficina a fazer
  function mostrarProxima() {
    if (!deitado.matches) return;
    const cartoes = [...lista.children];
    const alvo = cartoes.find(c => !c.disabled && !c.classList.contains('feita')) || cartoes.filter(c => !c.disabled).pop();
    if (alvo) {
      const pagina = Math.floor(alvo.offsetLeft / lista.clientWidth); // a lista é position: relative no celular deitado
      lista.scrollLeft = Math.max(0, pagina) * lista.clientWidth;
    }
    atualizarSetas();
  }
  new MutationObserver(() => requestAnimationFrame(mostrarProxima)).observe(lista, { childList: true });
  const aoMudarTamanho = () => { atualizarSetas(); };
  window.addEventListener('resize', aoMudarTamanho);
  if (deitado.addEventListener) deitado.addEventListener('change', () => requestAnimationFrame(mostrarProxima));
})();
