# Mudanças no Jogo LABe

O que mudou no jogo, da mudança mais recente para a mais antiga. Serve para a equipe do LABe saber o
que conferir no site: <https://bliss-vital.github.io/labe-jogo/>. O conteúdo de cada oficina está em
[`CONTEUDO.md`](CONTEUDO.md).

## 21/12/2026

- **Auditoria de layout:** conferimos 3.283 telas no computador e no celular. Corrigido: no celular, a
  pergunta do quiz não some mais, as falas longas não ficam embaixo do "toque para continuar", o código do
  Arduino deixa o Conferir à vista e a bancada não corta a dica; no computador com tela menor, a bancada, a
  abertura, o certificado e o resistor cabem sem rolar; letras da protoboard e do multímetro maiores.
- **Roteiro de novas fases:** proposta de 6 oficinas novas de Arduino em `docs/roteiro-novas-fases.md`.
- **Celular só deitado:** com o celular em pé aparece o aviso "Vire o celular". Deitado, nenhuma tela
  precisa passar o dedo: o mapa das oficinas virou um carrossel com setas, a abertura, a escolha e o
  certificado ficaram em duas colunas, e a bancada tem abas (Dica, Peças, Ações, Conferir) à direita.
  No computador, nada muda.
- **Quem acompanha o desafio:** no editor das oficinas, o passo de desafio ganhou o campo "Quem".
- **Monitoras:** a oficina 2 agora é da Julia, e a parte de série e paralelo da oficina 4 é da Laura.

## 17/12/2026

- **Jogar pelo celular:** o jogo ficou bom de jogar no navegador do celular, em pé e deitado. No
  computador, nada muda.
- **Celular deitado:** a fala vai para a direita e a cena fica à esquerda, então as ilustrações, o
  multímetro, o PWM, o osciloscópio, o resistor e as opções do quiz cabem na tela.
- **Bancada no celular:** deitado, a placa fica à esquerda, e a dica, os botões e a gaveta ficam numa
  coluna à direita. Em pé, aparece o aviso “Vire o celular”, com a opção de continuar em pé.
- **Lupa na protoboard:** com uma peça escolhida, o dedo na placa mostra uma lupa com o furo ampliado. Dá
  para arrastar o dedo até o furo certo, e a peça encaixa ao soltar.
- **Toque:** botões maiores para o dedo, sem zoom no toque duplo. As falas e as dicas dizem “toque” em vez
  de “clique”, e o aviso da caixa de diálogo diz “toque para continuar”. O campo do nome não fica
  escondido pelo teclado.
- **Julia e Letícia novas:** os desenhos que a Julia editou (Julia de blusa rosa, Letícia de blusa roxa),
  com 4x o detalhe; na oficina de Arduino elas continuam com a camisa verde da robótica.
- **Cabelo azul com o olho da Aline:** a personagem de cabelo azul curto da escolha ganhou o olho de traço
  fino da Aline. Quem já tinha escolhido essa personagem vê o desenho novo sem escolher de novo.
- **Quiz em pé:** o retrato de quem fala fica pequeno ao lado do nome, e as opções com figura ficam lado a
  lado.

## 16/12/2026

- **Botão Conferir na bancada:** a jogadora decide quando a montagem está pronta. Se estiver errada, a
  monitora diz o que está errado ou faltando (LED ao contrário, falta o resistor, fonte desligada...).
  Os avisos de segurança (LED queimado, curto) continuam aparecendo sozinhos.
- **Medir o resistor (oficina 2):** depois de montar as cores do resistor de 4,7 kΩ, a jogadora gira o
  seletor do multímetro até o Ω e encosta as pontas nas pernas. O resistor não tem polaridade: trocar as
  pontas mostra o mesmo valor.
- **Oficina 1:** os textos da ilustração do cano de água não se encostam mais.
- **Oficina 3:** seta apontando o canal da protoboard, e a ilustração do LED virou foto, com o lado
  chanfrado bem visível.
- **Personagens:** a Laura entrou na equipe (de óculos), e a Aline ganhou olhos novos. O jogo agora aceita
  desenhos com mais detalhe (64x64 ou 128x128), que aparecem do mesmo tamanho dos outros.
- **Editor das oficinas** (`ferramentas/editor.html`): muda falas, perguntas, quem aparece em cada
  oficina e a equipe, sem mexer no código.

## 24/10/2026

- **Nova oficina: Circuitos equivalentes** (oficina 6): o ohmímetro (seletor em Ω), resistência
  equivalente em série e em paralelo, divisor de tensão e equivalente de Thévenin. Baseada no capítulo 1
  do livro *A Arte da Eletrônica*.
- **Nova oficina: Chefão final, o osciloscópio** (oficina 9): o osciloscópio aparece como chefão, com uma
  barra de vida que cai a cada acerto, e um minijogo para girar os botões VOLTS/DIV, TEMPO/DIV e TRIGGER.
- Com as oficinas novas, **Motores elétricos** passa a ser a oficina 7 e **Arduino** a oficina 8.
- **Setas do teclado:** além do clique, da barra de espaço e do Enter, as setas → e ↓ passam as falas.
  O aviso da caixa de diálogo agora diz “clique ou aperte → para continuar”.
- **Código de cores (oficina 2):** a segunda pergunta passou a mostrar um resistor vermelho, preto e
  laranja, de 20 000 Ω (20 kΩ), no lugar do de 330 Ω.
- **Protoboard (oficina 3):** as trilhas de baixo têm duas fileiras e os rótulos não ficam mais um em
  cima do outro.
- Testes novos do ohmímetro, do divisor de tensão e do minijogo do osciloscópio.

## 18/10/2026

- Digitar `123juliavital` no lugar do nome libera todas as oficinas (modo monitora). Fica salvo no
  navegador até alguém entrar com outro nome ou clicar em recomeçar.

## 17/10/2026

Primeira versão do jogo, publicada no GitHub Pages.

- **Jogo e bancada virtual:** as oficinas viram uma história com diálogos, perguntas e desafios
  montados numa bancada (protoboard, fonte de 5 V, resistores, LEDs, fios e multímetro). O simulador
  calcula tensões e correntes. No fim aparece o certificado.
- **Oficinas 1 a 5:** bem-vinda ao laboratório, código de cores, protoboard e o primeiro LED, série e
  paralelo, medindo com o multímetro.
- **Visual em pixel art:** tela de apresentação, escolha de personagem (3 em cima e 3 embaixo, também no
  celular) e personagens desenhadas no Piskel.
- **Código de cores:** tabela de cores embaixo do resistor nas perguntas, na explicação e no minijogo de
  montar o resistor. Os números usam uma fonte mais legível (na anterior, o 2 e o 5 pareciam 8 e S).
- **Equipe do LABe no jogo:** Profª Alejandra, as monitoras Suzanne, Aline, Letícia e Julia e as técnicas
  Marta e Lívia, em rodízio entre as oficinas.
- **Oficina de Motores elétricos:** abre com a equipe de robótica Project Neon. Motor CC na bancada,
  inverter o sentido do giro, deixar o motor mais devagar com um resistor e o minijogo do PWM com o
  carrinho.
- **Oficina de Arduino:** Arduino UNO na bancada, código montado em blocos (`setup()`, `loop()`,
  `pinMode`, `digitalWrite`, `delay`, `tone` e `noTone`) e as práticas pisca LED e buzzer.
- **`CONTEUDO.md`:** guia das oficinas para a equipe revisar.
- `#livre` no fim do link libera todas as oficinas sem jogar na ordem.
