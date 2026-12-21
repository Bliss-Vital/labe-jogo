/*
 * editor-serializar.js — transforma PERSONAGENS e OFICINAS de volta no texto de js/historia.js,
 * no mesmo formato do arquivo escrito à mão (aspas simples, um passo por linha, quiz em várias linhas).
 * Usado por ferramentas/editor.html e pelo teste ferramentas/testar-editor.js.
 */
const Serializar = (() => {
  'use strict';
  const IDENT = /^[A-Za-z_$][\w$]*$/;
  const chave = k => (IDENT.test(k) ? k : `'${k}'`);

  function lit(v) {
    if (v === null) return 'null';
    if (typeof v === 'string') return `'${v.replace(/\\/g, '\\\\').replace(/'/g, "\\'").replace(/\r?\n/g, '\\n')}'`;
    if (typeof v === 'number' || typeof v === 'boolean') return String(v);
    if (Array.isArray(v)) return `[${v.map(lit).join(', ')}]`;
    const ks = Object.keys(v).filter(k => v[k] !== undefined);
    if (!ks.length) return '{}';
    return `{ ${ks.map(k => `${chave(k)}: ${lit(v[k])}`).join(', ')} }`;
  }

  const par = (p, k) => `${chave(k)}: ${lit(p[k])}`;
  const ehObjeto = v => v !== null && typeof v === 'object' && !Array.isArray(v);

  function passo(p) {
    const ks = Object.keys(p).filter(k => p[k] !== undefined);
    // minijogos (com "sucesso" ou com objetos dentro) ficam em várias linhas, como no arquivo original
    if (!Array.isArray(p.opcoes) && (ks.includes('sucesso') || ks.some(k => ehObjeto(p[k])))) {
      const textos = ['texto', 'sucesso'].filter(k => ks.includes(k));
      const objetos = ks.filter(k => ehObjeto(p[k]));
      const simples = ks.filter(k => !textos.includes(k) && !objetos.includes(k));
      const linhas = [simples, objetos, ...textos.map(k => [k])].filter(g => g.length);
      return ['      {', ...linhas.map(g => `        ${g.map(k => par(p, k)).join(', ')},`), '      },'].join('\n');
    }
    if (!Array.isArray(p.opcoes)) return `      ${lit(p)},`;
    const resto = Object.keys(p).filter(k => k !== 'opcoes' && p[k] !== undefined).map(k => `${chave(k)}: ${lit(p[k])}`);
    return [
      '      {',
      ...(resto.length ? [`        ${resto.join(', ')},`] : []),
      '        opcoes: [',
      ...p.opcoes.map(o => `          ${lit(o)},`),
      '        ],',
      '      },',
    ].join('\n');
  }

  function oficina(o) {
    const linhas = ['  {'];
    for (const k of Object.keys(o)) {
      if (k === 'passos' || o[k] === undefined) continue;
      linhas.push(`    ${chave(k)}: ${lit(o[k])},`);
    }
    linhas.push('    passos: [', ...(o.passos || []).map(passo), '    ],', '  },');
    return linhas.join('\n');
  }

  // O texto de "const PERSONAGENS = ..." até o fim do arquivo (o cabeçalho de comentários fica de fora).
  function corpo(PERSONAGENS, OFICINAS) {
    const ps = ['const PERSONAGENS = {'];
    for (const [id, p] of Object.entries(PERSONAGENS)) {
      if (id === 'aline-robotica') ps.push('  // com o uniforme da equipe de robótica (oficina de Arduino)');
      ps.push(`  ${chave(id)}: ${lit(p)},`);
    }
    ps.push('};');
    return `${ps.join('\n')}\n\nconst OFICINAS = [\n${OFICINAS.map(oficina).join('\n\n')}\n];\n`;
  }

  // Lê um texto de historia.js e devolve { PERSONAGENS, OFICINAS }.
  function ler(texto) {
    return new Function(`${texto}\n;return { PERSONAGENS, OFICINAS };`)();
  }

  // Separa o cabeçalho (comentários antes de "const PERSONAGENS") do resto.
  function cabecalho(texto) {
    const i = texto.indexOf('const PERSONAGENS');
    return i < 0 ? null : texto.slice(0, i);
  }

  function iguais(a, b) {
    return JSON.stringify(a) === JSON.stringify(b);
  }

  // Cópia do cabeçalho de js/historia.js, para o "Baixar cópia" quando o editor não consegue ler o arquivo.
  // O teste ferramentas/testar-editor.js avisa quando o cabeçalho do arquivo mudar e esta cópia precisar acompanhar.
  const CABECALHO = "/*\n * historia.js — personagens e roteiro das oficinas. É aqui que se edita o conteúdo!\n *\n * Cada oficina tem uma lista de \"passos\", que acontecem em ordem:\n *\n *   { quem: 'suzanne', texto: 'Oi, {nome}!' }        fala (clique para avançar)\n *       quem: id de PERSONAGENS, 'voce' (a jogadora) ou 'narrador'\n *       quem fala aparece na cena; na narração ela continua lá\n *   sozinha: true                                    tira a monitora da cena (ex.: no corredor)\n *   grupo: ['aline-robotica', 'julia-robotica']      várias da equipe juntas na frente da sala;\n *                                                    saem com grupo: null ou quando outra pessoa fala\n *       no texto: {nome} vira o nome da jogadora, **negrito** destaca palavras\n *   ilustracao: 'agua'                               mostra uma ilustração (veja arte.js);\n *                                                    ela fica na tela até outra ou ilustracao: null\n *   cenario: 'corredor' | 'laboratorio' | 'computadores'   troca o fundo\n *\n *   { tipo: 'quiz', quem, pergunta, opcoes: [{ texto, certa: true, resposta }] }\n *       as opções aparecem embaralhadas; \"resposta\" é o comentário depois do clique\n *       opções com icone: 'resistor' | 'led' | 'capacitor' | 'multimetro' | 'fonte' | 'protoboard' | 'arduino' | 'buzzer' | 'motor'\n *   { tipo: 'resistor', quem, texto, alvo: 4700 }     minijogo de montar o resistor pelas cores\n *       medir: { quem, texto, pontas, polaridade, trocou, sucesso }\n *                                                    depois das cores, mede o resistor com o multímetro\n *                                                    (veja medida.js): texto = girar o seletor até o Ω,\n *                                                    pontas = encostar as pontas, polaridade = depois da medida;\n *                                                    medir: true usa as falas padrão; {medida} = valor no visor\n *   { tipo: 'pwm', quem, texto, faixa: [40, 60], segundos: 4, sucesso }\n *                                                    minijogo do PWM: segurar = motor ligado; {cicloPWM} = % ligado\n *   { tipo: 'osciloscopio', quem, texto, sinal, inicio, meta, controles, zero, sucesso }\n *                                                    minijogo dos botões do osciloscópio (veja osciloscopio.js);\n *                                                    meta: 'volts' | 'tempo' | 'trigger' | 'tudo'\n *   { tipo: 'desafio', id: 'primeiro-led' }           abre a bancada (veja desafios.js)\n *     quem: 'aline' (opcional) troca quem acompanha o desafio; sem ele, vale a monitora da ficha do desafio\n *\n * Uma oficina com chefao: 'Nome' mostra a barra de vida do chefão no alto da cena:\n * cada pergunta e cada rodada do osciloscópio acertada tira um pedaço dela.\n */\n\n// A equipe do LABe no jogo.\n// folha 'personagens' = img/personagens.png (desenhos de fotos/personagens/*.piskel);\n// folha 'monitoras' = img/monitoras.png (fotos/personagens/monitoras.piskel).\n// folha 'laura' = img/laura.png (fotos/personagens/laura-oculos.png), com o dobro de detalhe (64x64).\n// sprite = número do quadro contando do 0 (o quadro 6 do Piskel é o sprite 5).\n// Os quadros usados aqui não aparecem na escolha de personagem da jogadora.\n// reserva = quadro antigo de img/personagens.png que também fica fora da escolha (o desenho velho da pessoa).\n// folha 'aline' = img/aline.png (fotos/personagens/aline-editada (1).png), com 4x o detalhe (128x128).\n// folhas 'julia' e 'leticia' = img/julia.png e img/leticia.png (fotos/personagens/julia-editada.png e leticia-editada.png), também 128x128; o quadro 1 é o uniforme da robótica.\n";

  return { lit, corpo, ler, cabecalho, iguais, CABECALHO };
})();

if (typeof module !== 'undefined') module.exports = Serializar;
