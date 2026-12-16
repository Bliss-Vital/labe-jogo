// Confere que o editor regrava js/historia.js sem perder nada: node ferramentas/testar-editor.js
const fs = require('fs');
const path = require('path');
const S = require('./editor-serializar.js');
const arquivo = path.join(__dirname, '..', 'js', 'historia.js');
const original = fs.readFileSync(arquivo, 'utf8').replace(/\r\n/g, '\n');
const dados = S.ler(original);
const novo = S.cabecalho(original) + S.corpo(dados.PERSONAGENS, dados.OFICINAS);
let falhas = 0;
const ok = (cond, nome) => { console.log(`${cond ? 'ok   ' : 'FALHA'} ${nome}`); if (!cond) falhas++; };
ok(S.iguais(S.ler(novo), dados), 'regravar e ler de novo dá o mesmo conteúdo');
ok(novo === original, 'sem mudar nada, o arquivo regravado fica idêntico ao original');
const truque = { x: { nome: "d'água \\ \"aspas\"\nlinha", n: -1.5, v: true, z: null, l: [1, 'a'] } };
ok(S.iguais(S.ler(S.corpo(truque, [{ id: 'k', 'chave-com-traco': 1, passos: [{ tipo: 'quiz', opcoes: [{ texto: "'" }] }] }])).PERSONAGENS, truque), 'aspas, barras e quebras de linha sobrevivem');
ok(S.CABECALHO === S.cabecalho(original), 'a cópia do cabeçalho (Baixar cópia) é igual à do arquivo');
process.exit(falhas ? 1 : 0);
