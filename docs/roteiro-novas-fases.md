# Roteiro de novas fases do Jogo LABe

Proposta de **6 novas oficinas** para continuar o jogo depois de *Arduino: primeiros passos*.
Elas seguem a **Apostila Arduino – LABé (2026.3)**: Prática 2 (botão e buzzer), Prática 3 (servo),
Prática 4 (sensor ultrassônico), Práticas 5 e 6 (display LCD), o capítulo de I2C e o Projeto Final
(Scanner de Presença). A oficina de entradas analógicas (potenciômetro e LDR) não tem uma prática
própria na apostila. Ela foi escrita a partir da página "Pinos analógicos" e precisa ser revisada
pela equipe.

Este documento é só um roteiro: nenhum arquivo do jogo foi mudado.

## Resumo

| Nº no jogo | id sugerido | Oficina | Da apostila | Novidade principal |
| --- | --- | --- | --- | --- |
| 9 | `a2` | Botão e buzzer: o Arduino escuta | Prática 2 | entradas digitais, `digitalRead`, pull-down, `if/else` |
| 10 | `a3` | Servo motor: girar até o ângulo certo | Prática 3 | `Servo`, ângulo, `repetir N vezes` |
| 11 | `a4` | Luz, sombra e potenciômetro | página "Pinos analógicos" (revisar) | `analogRead` de 0 a 1023, LDR, limite |
| 12 | `a5` | Sensor ultrassônico e Monitor Serial | Prática 4 | eco, `pulseIn`, conta da distância, `Serial` |
| 13 | `a6` | Display LCD: o Arduino escreve | Práticas 5 e 6 + I2C | LCD 16×2, `setCursor`, módulo I2C |
| 14 | `a7` | Projeto final: Scanner de Presença | Projeto Final | junta sensor, servo, LEDs, buzzer e LCD |
| 15 | `osc1` | Chefão final: o osciloscópio (já existe) | — | continua sendo a última oficina |

Quem fala nas oficinas: a equipe que já existe em `historia.js` (`alejandra`, `marta`, `livia`,
`suzanne`, `laura`, `aline`, `leticia`, `julia` e as versões `-robotica`). A Suzanne quase não
aparece hoje (só acompanha o desafio `paralelo`), então ganha uma oficina inteira.

---

## Oficina 9 · Botão e buzzer: o Arduino escuta (`a2`)

**Equipe:** Profª Alejandra, técnica Marta, Letícia e Aline de uniforme da robótica.
**Cenário:** `computadores`.

### Objetivo
Até agora o Arduino só "falava" (acendia LED, apitava). Nesta oficina ele passa a **escutar**: lê um
botão e decide o que fazer. É a Prática 2 de verdade da apostila (o desafio `buzzer` de hoje usa
só a saída, sem o botão).

### Conceitos
- **Entrada** (o Arduino lê: botão, sensor) e **saída** (o Arduino comanda: LED, buzzer, motor).
- **Botão táctil**: interruptor momentâneo, só fecha o circuito enquanto está apertado.
  Tem 4 pernas: as de cada lado comprido já são ligadas por dentro.
- `pinMode(2, INPUT)` e `digitalRead(2)`, que devolve HIGH ou LOW.
- **Pino flutuante**: sem nada ligando o pino ao 0 V, ele vira uma "antena" e lê HIGH e LOW ao acaso.
- **Resistor de pull-down** (10 kΩ do pino até o GND): com o botão solto, garante LOW.
- `if (...) { } else { }`: "se... então... senão".
- `delay(10)` no fim do loop para a leitura ficar estável.

### Roteiro de falas (resumo)
1. **Alejandra** abre: "Até agora o Arduino só falava. Hoje ele vai aprender a ouvir!"
2. **Marta** (ilustração `botao`) mostra o botão táctil: a cúpula de metal que encosta nos contatos
   e quais pernas são ligadas por dentro.
3. **Letícia-robótica** explica entrada e saída, `pinMode(2, INPUT)` e `digitalRead(2)`.
4. **Quiz 1.**
5. **Aline-robótica** (ilustração `pino-flutuante`) explica que o pino solto parece uma antena e
   apresenta o resistor de **pull-down** de 10 kΩ.
6. **Quiz 2.**
7. **Letícia-robótica** (ilustração `se-senao`) apresenta o bloco **se / senão**.
8. **Quiz 3.**
9. **Desafio** `botao-buzzer`.
10. **Minijogo** *Siga o ritmo*.
11. **Alejandra** fecha: "Com um botão, o Arduino já toma decisões. Na próxima, ele vai mover um braço!"

### Quiz
1. **Qual a diferença entre um pino de entrada e um de saída?**
   - ✅ Na entrada o Arduino **lê** (botão, sensor); na saída ele **comanda** (LED, buzzer).
   - ❌ Entrada é onde entra a energia da fonte; saída é por onde ela sai.
   - ❌ Não tem diferença, é só o nome.
2. **Sem o resistor de pull-down e com o botão solto, o pino 2 lê:**
   - ✅ Qualquer coisa: ele fica **flutuando**, ora HIGH, ora LOW.
   - ❌ Sempre LOW.
   - ❌ Sempre HIGH.
3. **No código `if (digitalRead(2) == HIGH) { buzzer liga } else { buzzer desliga }`, com o botão solto, o que roda?**
   - ✅ O bloco do **else**: o buzzer fica desligado.
   - ❌ O bloco do if: o buzzer liga.
   - ❌ Nenhum dos dois: o programa para.

*Pergunta extra (opcional):* por que não ligar o pino 2 direto no GND com um fio, em vez do resistor
de 10 kΩ? ✅ Porque ao apertar o botão o 5 V iria direto para o GND: **curto-circuito**.

### Desafio de bancada: `botao-buzzer`
- **Gaveta:** Arduino, botão táctil, buzzer, resistores de 220 Ω e 10 kΩ, fios.
  Comandos: `pinMode`, `digitalWrite`, `delay`, `se digitalRead(...) == HIGH / senão`.
- **Montagem esperada (a da apostila):** buzzer + no pino 8 com 220 Ω em série, buzzer − no GND;
  um lado do botão no 5 V, o outro no pino 2; 10 kΩ do pino 2 até o GND.
- **Código esperado:** setup: `pinMode(2, INPUT)`, `pinMode(8, OUTPUT)`; loop: se `digitalRead(2) == HIGH`
  então `digitalWrite(8, HIGH)` senão `digitalWrite(8, LOW)`; `delay(10)`.
- **O que conta como certo:** a jogadora aperta o botão na bancada (clicar e segurar, ou tocar e
  segurar) pelo menos **2 vezes**; o buzzer apita enquanto o botão está apertado e fica **quieto por
  2 segundos** com o botão solto. Isso só acontece com o pull-down no lugar.
- **Dicas ao vivo:** sem o 10 kΩ, o buzzer "chia sozinho" e a Aline avisa que o pino está flutuando;
  botão com as duas pernas do mesmo lado (já ligadas por dentro) → "esse botão está sempre fechado";
  fio direto do pino 2 ao GND → aviso de curto quando apertar.

### Minijogo novo: *Siga o ritmo*
O buzzer toca uma sequência de bipes **curtos** e **longos**; a jogadora repete segurando o botão
(menos de 0,3 s = curto, mais = longo). Três rodadas: 3, 4 e 5 bipes. Ensina que o Arduino lê o botão
o tempo todo e que "segurar" e "soltar" são HIGH e LOW. Dá para aproveitar o código de segurar e
soltar de `pwm.js`.

### Imagens e sprites para desenhar
- Ilustrações: `botao` (botão por fora e por dentro, com as pernas ligadas), `pino-flutuante`
  (pino como antena, sem e com pull-down), `se-senao` (bloco se/senão em duas cores), `entrada-saida`
  (setas entrando e saindo do Arduino).
- Bancada: sprite do **botão táctil** visto de cima (solto e apertado).
- Quiz: ícone `botao`.

### O que muda no código
- `arduino.js`: pino 2 na lista `PINOS` (hoje vai de 7 a 13); modo `INPUT` que **lê** a tensão do pino;
  bloco **se / senão** com uma lista de comandos dentro de cada lado (hoje o programa é uma lista
  simples, sem blocos dentro de blocos); pinos `5V` e `GND` do Arduino como furos de verdade.
- `simulador.js`: peça `botao` (resistência ~0 apertado, aberto solto); jeito de saber se um nó está
  **flutuando** (sem caminho até o 5 V ou o GND) para sortear HIGH/LOW.
- `bancada.js`: botão que se aperta com o mouse ou o dedo durante a simulação (também no celular).
- `desafios.js`: desafio `botao-buzzer` e ajudante `pinoFlutuando(c, pino)`.
- `motor.js`: passo `{ tipo: 'ritmo', ... }`.

---

## Oficina 10 · Servo motor: girar até o ângulo certo (`a3`)

**Equipe:** Julia, Aline de uniforme da robótica, técnica Marta, Profª Alejandra.
**Cenário:** `computadores`.

### Objetivo
Conhecer o servo motor SG90, que vai até uma **posição** e para lá, e programá-lo para ir e voltar
entre 0°, 90° e 180° (Prática 3).

### Conceitos
- Servo × motor CC da oficina de motores: o motor CC só gira; o servo tem eletrônica e
  **realimentação** (feedback) e obedece a um ângulo, de 0° a 180°.
- Três fios: **marrom** = GND, **vermelho** = 5 V, **laranja** = sinal (pino 9). Tensão de 4,8 a 6 V.
- O sinal é um pulso (PWM): a **largura do pulso** diz o ângulo (no `attach(9, 500, 2500)`:
  500 µs = 0°, 2500 µs = 180°).
- Biblioteca `Servo.h`, objeto `Servo meuServo`, `meuServo.attach(9)`, `meuServo.write(90)`.
- Repetir um número de vezes (o `repeat 10 times` dos blocos / `counter` do C++).
- Usos: braço robótico, cancela, fechadura eletrônica, direção de robô.

### Roteiro de falas (resumo)
1. **Alejandra** abre e lembra do motor da oficina de motores: "e se a gente quiser que ele pare num lugar certinho?"
2. **Julia-robótica** (ilustração `servo`) apresenta o SG90 e conta que a equipe Project Neon usa servos
   nos robôs (garra, direção).
3. **Marta** (ilustração `servo-dentro`): motorzinho, engrenagens e o sensor de posição dentro dele.
4. **Quiz 1.**
5. **Aline-robótica** (ilustração `servo-fios`) mostra os três fios. **Quiz 2.**
6. **Julia-robótica** (ilustração `servo-pulso`) explica que o pulso mais largo leva o braço mais longe,
   e apresenta `attach` e `write`.
7. **Quiz 3.**
8. **Desafio** `servo-vai-e-volta`.
9. **Minijogo** *Mira do servo*.
10. **Desafio** `servo-repete` (opcional): o mesmo movimento só 3 vezes, com o bloco **repetir**.
11. **Alejandra** fecha: "Agora o Arduino escuta e se mexe. Falta ele perceber o mundo: na próxima, sensores!"

### Quiz
1. **Qual a principal diferença entre o servo e o motor da oficina de motores?**
   - ✅ O servo vai até um **ângulo** e fica parado lá.
   - ❌ O servo sempre gira mais rápido.
   - ❌ O servo não precisa de energia.
2. **Qual fio do servo recebe o sinal do Arduino?**
   - ✅ O **laranja**, no pino 9.
   - ❌ O vermelho (ele é o 5 V).
   - ❌ O marrom (ele é o GND).
3. **Com `meuServo.write(90)`, o braço do servo:**
   - ✅ Vai para o **meio** do curso e para.
   - ❌ Dá 90 voltas.
   - ❌ Gira durante 90 segundos.

### Desafio de bancada: `servo-vai-e-volta`
- **Gaveta:** Arduino, servo SG90, fios. Comandos: `servo.attach`, `servo.write`, `delay`.
- **Montagem:** marrom no GND, vermelho no 5 V, laranja no pino 9 (pelas trilhas da protoboard,
  como no desenho da apostila).
- **Código:** setup: `meuServo.attach(9)`; loop: `write(180)`, `delay(1000)`, `write(90)`, `delay(1000)`,
  `write(0)`, `delay(1000)`.
- **O que conta como certo:** o jogo registra os ângulos em que o servo **parou**; precisa ter passado
  por 0°, 90° e 180°, nessa ordem ou não.
- **Dicas ao vivo:** fios trocados (vermelho e marrom invertidos → "o servo não liga, confira as cores");
  laranja num pino diferente do `attach` → "o código fala com o pino 9, mas o fio laranja está no pino X";
  `write` sem `delay` depois → "o servo nem chega lá e já recebe outra ordem".

**`servo-repete` (opcional):** mesma montagem, com o bloco **repetir 3 vezes**. Certo: o servo faz o
ciclo completo 3 vezes e para.

### Minijogo novo: *Mira do servo*
Uma bandeirinha aparece em volta do servo, em ângulos como 30°, 120° e 165°. A jogadora escolhe o
número do `write()` com ◀ ▶ (de 15 em 15) e aperta **Enviar**; o braço gira e tem que apontar para a
bandeirinha. Na última rodada o jogo mostra a **largura do pulso** (1500 µs) e a jogadora descobre o
ângulo (90°). Dá para aproveitar a ideia dos botões ◀ ▶ de `osciloscopio.js`.

### Imagens e sprites para desenhar
- Ilustrações: `servo` (SG90 com o braço), `servo-dentro` (motor, engrenagens, sensor de posição),
  `servo-fios` (os três fios com as cores), `servo-pulso` (três pulsos largos/estreitos e o braço
  em 0°, 90° e 180°).
- Bancada: sprite do **servo visto de cima** com o **braço em várias posições** (girando de 15 em 15°)
  e o conector de 3 fios.
- Minijogo: bandeirinha, arco de 0 a 180° com as marcações.
- Quiz: ícone `servo`.

### O que muda no código
- `arduino.js`: comandos `servo.attach(pino)`, `servo.write(ângulo)` e o bloco **repetir N vezes**.
- `simulador.js`: peça `servo` com **3 terminais** (hoje toda peça tem 2 pernas, `a` e `b`); ele só
  funciona com 5 V e GND certos e um pino com `attach`.
- `bancada.js`: encaixe de peças de 3 e 4 pernas; animação do braço girando devagar até o ângulo.
- `desafios.js`: `servo-vai-e-volta`, `servo-repete`, ajudante `angulosVisitados(c)`.
- `motor.js`: passo `{ tipo: 'servo', alvos: [30, 120, 165], pulso: 1500 }`.

---

## Oficina 11 · Luz, sombra e potenciômetro: entradas analógicas (`a4`)

**Equipe:** técnica Lívia, Julia, Laura, Profª Alejandra.
**Cenário:** `laboratorio` e depois `computadores`.

> **Revisar:** a apostila explica os pinos analógicos (0 a 1023, LDR e potenciômetro), mas não tem
> uma prática com eles. Conferir se a equipe quer essa oficina ou se ela vira parte da do LCD
> (o potenciômetro do contraste).

### Objetivo
Mostrar que nem tudo é só HIGH ou LOW: o Arduino lê tensões **entre** 0 e 5 V e transforma em números.
Ligar isso ao **divisor de tensão** da oficina de circuitos equivalentes e fazer um **poste automático**
que acende no escuro.

### Conceitos
- Digital (2 valores) × analógico (muitos valores).
- Pinos **A0 a A5** e o conversor **ADC**: 0 V vira 0 e 5 V vira 1023. `analogRead(A0)`.
- **Potenciômetro**: um resistor com um cursor no meio, ou seja, um **divisor de tensão ajustável**.
- **LDR** (resistor dependente de luz): mais luz, **menos** resistência. LDR + resistor fixo = divisor.
- **Limite** (limiar): `se analogRead(A0) < 300 → acende`.
- Gancho com o PWM: `analogWrite` (0 a 255) nos pinos com **~**, para o brilho do LED.

### Roteiro de falas (resumo)
1. **Lívia** (ilustração `digital-analogico`): "Uma lâmpada com interruptor tem dois estados. E o
   botão de volume do rádio?"
2. **Julia** lembra do divisor de tensão da oficina dela e apresenta o **potenciômetro** (ilustração
   `potenciometro`).
3. **Desafio** `potenciometro-meio` (com o multímetro, que a jogadora já conhece).
4. **Lívia** (ilustração `adc`) mostra a régua de 0 a 1023 e o `analogRead`. **Quiz 1** e **Quiz 2.**
5. **Laura** (ilustração `ldr`): o LDR, o sensor dos postes de rua. **Quiz 3.**
6. **Minijogo** *Pôr do sol*.
7. **Desafio** `poste-automatico`.
8. **Alejandra** fecha com o `analogWrite` e o brilho do LED, ligando ao PWM da oficina de motores, e
   anuncia o sensor ultrassônico.

### Quiz
1. **O `analogRead` devolve números de:**
   - ✅ 0 a 1023.
   - ❌ 0 a 255 (esse é o do `analogWrite`).
   - ❌ 0 a 5.
2. **Com 2,5 V no pino A0, o `analogRead(A0)` dá mais ou menos:**
   - ✅ Uns 512 (a metade de 1023).
   - ❌ 2,5.
   - ❌ 255.
3. **No LDR, quando a luz aumenta, a resistência:**
   - ✅ Diminui.
   - ❌ Aumenta.
   - ❌ Não muda: ele só funciona no escuro.

### Desafios de bancada
**`potenciometro-meio`**
- **Gaveta:** fonte, potenciômetro de 10 kΩ, fios, multímetro (`seletor`).
- **Montagem:** as pernas das pontas no + e no −; a do meio (cursor) é a saída.
- **O que conta como certo:** ponta preta no −, vermelha no cursor, seletor em V⎓ e a jogadora girou o
  botão até ler **entre 2,4 e 2,6 V**.

**`poste-automatico`**
- **Gaveta:** Arduino, LDR, resistor de 10 kΩ, resistor de 220 Ω, LED, fios.
  Comandos: `pinMode`, `digitalWrite`, `delay`, `se analogRead(A0) < [número] / senão`.
- **Montagem:** 5 V → LDR → A0 → 10 kΩ → GND (divisor); pino 13 → 220 Ω → LED → GND.
- **Código:** se `analogRead(A0) < 300` (ou o número que a jogadora escolher) então LED HIGH, senão LOW.
- **O que conta como certo:** o jogo testa com o **sol do lado da bancada** (um controle de luz): com
  pouca luz o LED acende, com muita luz apaga. As duas situações precisam funcionar.
- **Dicas ao vivo:** o LDR sozinho no A0, sem o resistor de 10 kΩ → "o pino está flutuando de novo!";
  limite 0 ou 1023 → "com esse número o LED nunca muda".

### Minijogo novo: *Pôr do sol*
Uma cena com o céu escurecendo e o número do `analogRead` caindo ao lado. A jogadora arrasta o
**limite** para que o poste acenda **no entardecer**: nem de dia (gasta energia), nem só na noite
fechada. Três cidades com sensores um pouco diferentes, para mostrar que o limite se ajusta na prática.

### Imagens e sprites para desenhar
- Ilustrações: `digital-analogico` (interruptor × botão de volume), `potenciometro` (por fora e o
  divisor por dentro), `adc` (régua de 0 V a 5 V em cima e de 0 a 1023 embaixo), `ldr` (LDR com o
  "sol" e a "nuvem"), `poste`.
- Bancada: sprites de **potenciômetro** (com o botão girando) e **LDR**; controle de luz (sol/nuvem).
- Minijogo: céu em 4 tons (dia, tarde, entardecer, noite), poste apagado e aceso, régua do limite.
- Quiz: ícones `potenciometro` e `ldr`.

### O que muda no código
- `arduino.js`: pinos A0–A5; bloco `se analogRead(A0) < N`; (opcional) `analogWrite(pino, 0..255)` nos
  pinos 3, 5, 6, 9, 10 e 11.
- `simulador.js`: peças `potenciometro` (3 terminais, dois resistores que mudam com o giro) e `ldr`
  (resistência que depende da luz, por exemplo uns 2 kΩ no claro e 200 kΩ no escuro).
- `bancada.js`: girar o potenciômetro e mudar a luz durante a simulação; um visor com o número lido
  no A0 (antes do Monitor Serial existir).
- `desafios.js`: `potenciometro-meio`, `poste-automatico`.
- `motor.js`: passo `{ tipo: 'limiar', ... }`.

---

## Oficina 12 · Sensor ultrassônico e Monitor Serial (`a5`)

**Equipe:** Aline e Letícia de uniforme da robótica, técnica Marta, técnica Lívia, Profª Alejandra.
**Cenário:** `computadores`.

### Objetivo
Medir distâncias com o HC-SR04 e ver os valores no **Monitor Serial** (Prática 4). É a oficina que a
Profª Alejandra já promete no fim de *Arduino: primeiros passos*.

### Conceitos
- **Eco**: o som bate no objeto e volta. Morcegos e golfinhos fazem isso.
- **Ultrassom**: som agudo demais para a gente ouvir (o HC-SR04 usa uns 40 kHz).
- Os 4 pinos: **VCC** (5 V), **GND**, **Trig** (dispara) e **Echo** (devolve o tempo).
- O pulso de 10 µs no Trig, o `pulseIn(ECHO, HIGH)` e a conta
  **distância = tempo × 0,034 ÷ 2** (o som anda 0,034 cm por microssegundo; divide por 2 porque vai e volta).
- Alcance de 2 cm a 4 m.
- `Serial.begin(9600)`, `Serial.print`, `Serial.println` e o **Monitor Serial**; a velocidade
  (baud rate) tem que ser a mesma dos dois lados.
- Usos: sensor de ré, robô que desvia de obstáculos, medidor de nível de caixa d’água.

### Roteiro de falas (resumo)
1. **Alejandra**: "Prometi sensores, e hoje eles chegam!"
2. **Aline-robótica** (ilustração `eco`): grita num corredor vazio, o eco volta; o sensor faz a mesma coisa.
3. **Marta** (ilustração `ultrassonico`): os dois "olhinhos" T e R e os 4 pinos.
4. **Letícia-robótica** (ilustração `trig-echo`): o pulso no Trig, o tempo no Echo e a conta.
   **Quiz 1** e **Quiz 2.**
5. **Desafio** `medir-distancia`.
6. **Lívia** (ilustração `monitor-serial`): o Monitor Serial e o baud rate. **Quiz 3.**
7. **Minijogo** *Estacione o carrinho*.
8. **Desafio** `alarme-de-re` (opcional).
9. **Alejandra** fecha: "Os números aparecem no computador. E se o próprio projeto tivesse uma telinha?"

### Quiz
1. **Por que a conta da distância divide por 2?**
   - ✅ Porque o som vai até o objeto **e volta**.
   - ❌ Porque o sensor tem dois olhinhos.
   - ❌ Para dar o resultado em centímetros.
2. **O eco voltou depois de 1000 µs. A que distância está o objeto?**
   - ✅ 17 cm (1000 × 0,034 ÷ 2).
   - ❌ 34 cm (faltou dividir por 2).
   - ❌ 1,7 cm.
3. **O Monitor Serial mostra só símbolos estranhos. O que você confere primeiro?**
   - ✅ Se a velocidade do Monitor é a mesma do `Serial.begin(9600)`.
   - ❌ Se o sensor está muito longe.
   - ❌ Se o cabo USB está ao contrário.

### Desafios de bancada
**`medir-distancia`**
- **Gaveta:** Arduino, sensor HC-SR04, fios. Blocos: `Serial.begin`, `disparar pulso no Trig`,
  `tempo = pulseIn(Echo)`, `distância = tempo × 0,034 ÷ 2`, `Serial.print`, `delay`.
- **Montagem (a da apostila):** VCC → 5 V, GND → GND, Trig → pino 9, Echo → pino 10.
- **O que conta como certo:** na frente do sensor tem uma caixa que a jogadora arrasta numa régua;
  o Monitor Serial mostra a distância e ela bate com a régua (até 2 cm de diferença) em **duas
  posições diferentes**.
- **Dicas ao vivo:** Trig e Echo trocados → "o Echo nunca responde, confira qual fio vai em qual
  pino"; faltou dividir por 2 → "o número está o dobro da régua..."; baud diferente → texto embaralhado.

**`alarme-de-re` (opcional):** soma um buzzer no pino 8; se a distância for menor que 10 cm, apita.
Certo: com a caixa a 5 cm o buzzer apita, com 30 cm fica quieto.

### Minijogo novo: *Estacione o carrinho*
Um carrinho de ré com o sensor na traseira. A jogadora segura um botão para dar ré; o "pi... pi...
pi" fica mais rápido conforme chega perto da parede e o Monitor Serial mostra a distância. A meta é
parar **entre 5 e 10 cm** sem bater (menos de 2 cm). Três vagas, cada uma com um ponto de parada
diferente. Dá para aproveitar o segurar e soltar de `pwm.js`.

### Imagens e sprites para desenhar
- Ilustrações: `eco` (pessoa no corredor e as ondas indo e voltando), `ultrassonico` (HC-SR04 de frente,
  T e R, 4 pinos), `trig-echo` (pulso curto no Trig e pulso longo no Echo, como na apostila),
  `monitor-serial` (janela com "Distância: 25 cm" em linhas).
- Bancada: sprite do **HC-SR04 visto de cima**, **caixa** que se arrasta e **régua**; painel do
  **Monitor Serial**.
- Minijogo: carrinho de ré (de lado), parede, vagas, ondinhas saindo do sensor.
- Quiz: ícone `ultrassonico`.

### O que muda no código
- `arduino.js`: variáveis `tempo` e `distância` (só essas duas, com nome fixo, para não precisar de um
  editor de variáveis); blocos do ultrassom; `Serial.begin` e `Serial.print/println`.
- Painel novo do **Monitor Serial** na bancada (no celular, uma aba a mais ao lado de Código).
- `simulador.js`: peça `ultrassonico` com 4 terminais; o tempo do Echo vem da posição da caixa.
- `desafios.js`: `medir-distancia`, `alarme-de-re`, ajudante `serialMostrou(c, número)`.
- `motor.js`: passo `{ tipo: 'estacionar', ... }`.

---

## Oficina 13 · Display LCD: o Arduino escreve (`a6`)

**Equipe:** Suzanne, Julia de uniforme da robótica, técnica Marta, Profª Alejandra.
**Cenário:** `computadores`.

### Objetivo
Escrever mensagens num display LCD 16×2 (Prática 5), entender o módulo **I2C** (capítulo 3) e mostrar
a distância do sensor na tela (Prática 6, Alerta de proximidade).

### Conceitos
- LCD 16×2: **16 colunas e 2 linhas**, 32 caracteres no total.
- Comunicação **paralela** (vários fios ao mesmo tempo, 6 ou mais) × **serial** (um bit de cada vez,
  menos fios).
- Os pinos do LCD (VSS, VDD, VO do **contraste**, RS, E, D4 a D7, A e K da luz de fundo) e o
  **potenciômetro de 10 kΩ** do contraste.
- `lcd.begin(16, 2)`, `lcd.setCursor(coluna, linha)` (conta a partir do **0**), `lcd.print("...")`.
- Apagar uma linha escrevendo espaços por cima.
- **Módulo I2C**: só 4 fios (GND, VCC, **SDA** no A4, **SCL** no A5); endereço 0x27 ou 0x3F; o Arduino é
  o **mestre** e o display é o **escravo**.

### Roteiro de falas (resumo)
1. **Suzanne**: "Oi, {nome}! Faz tempo que a gente não se vê! Hoje o Arduino vai escrever."
2. **Marta** (ilustração `lcd`): o LCD, as 16 colunas e 2 linhas e a luz de fundo.
3. **Suzanne** (ilustração `lcd-pinos`): os 16 pinos e o potenciômetro do contraste, ligando com a
   oficina do potenciômetro. **Quiz 3** (contraste).
4. **Julia-robótica** (ilustração `paralelo-serial`): "Nos robôs, os pinos acabam rápido! Por isso a
   gente usa o **I2C**." **Quiz 2.**
5. **Suzanne** (ilustração `lcd-cursor`): `setCursor`, contando do zero. **Quiz 1.**
6. **Minijogo** *Cabe no visor?*
7. **Desafio** `lcd-ola`.
8. **Desafio** `alerta-proximidade`.
9. **Alejandra** fecha: "Você já tem todas as peças. Está pronta para o projeto final!"

### Quiz
1. **`lcd.setCursor(0, 1)` coloca o cursor:**
   - ✅ Na primeira coluna da **segunda** linha (a contagem começa no 0).
   - ❌ Na primeira coluna da primeira linha.
   - ❌ Na segunda coluna da primeira linha.
2. **Por que usar o módulo I2C no display?**
   - ✅ Ele usa só **2 fios de dados** (SDA e SCL) em vez de 6 ou mais.
   - ❌ Ele deixa as letras maiores.
   - ❌ Ele faz o display funcionar sem energia.
3. **A luz de fundo acendeu, mas não aparece nenhuma letra. O que você ajusta primeiro?**
   - ✅ O **potenciômetro do contraste**.
   - ❌ O `delay` do loop.
   - ❌ O resistor do LED do pino 13.

### Desafios de bancada
**`lcd-ola`**
- **Gaveta:** Arduino, display LCD com módulo I2C, fios. Comandos: `lcd.begin`, `lcd.setCursor`,
  `lcd.print` (com um campo de texto de até 16 letras).
- **Montagem:** GND → GND, VCC → 5 V, SDA → A4, SCL → A5.
- **Código:** `lcd.begin()`, `setCursor(0, 0)`, `print("Ola, {nome}!")`, `setCursor(0, 1)`, `print("LABe")`.
- **O que conta como certo:** a linha de cima tem algum texto e a linha de baixo mostra **LABe**.
- **Dicas ao vivo:** SDA e SCL trocados → tela acesa e vazia, "confira qual fio vai no A4"; texto com mais
  de 16 letras → "o que passou da coluna 15 sumiu"; os dois `print` na mesma linha → "faltou o setCursor
  da segunda linha".
- *Modo desafio extra (opcional):* montar o LCD **sem** o módulo I2C, no modo paralelo da Prática 5,
  com o potenciômetro do contraste. Bom para mostrar por que o I2C existe.

**`alerta-proximidade`** (Prática 6)
- **Gaveta:** a do `lcd-ola` mais o HC-SR04.
- **Código:** setup escreve `Distancia:` na linha 0; loop mede, apaga a linha 1 e escreve o número e `cm`.
- **O que conta como certo:** a jogadora arrasta a caixa e o número na linha de baixo acompanha a régua
  em duas posições.

### Minijogo novo: *Cabe no visor?*
Uma grade de 16×2. Em cada rodada aparece uma mensagem e a jogadora escolhe o `setCursor(coluna, linha)`:
1. Centralizar **LABe** na linha de cima (resposta: coluna 6).
2. Colocar **Distancia: 25 cm** (16 letras certinhas) na linha de baixo (resposta: coluna 0).
3. Uma mensagem de 19 letras: a jogadora vê o fim ser cortado e escolhe uma versão mais curta.

### Imagens e sprites para desenhar
- Ilustrações: `lcd` (o display com a grade de 16×2 marcada), `lcd-pinos` (os 16 pinos com nomes e o
  potenciômetro), `paralelo-serial` (muitos fios × dois fios), `i2c` (mestre e escravos no mesmo par de
  fios), `lcd-cursor` (setas mostrando coluna e linha começando do 0).
- Bancada: sprite do **LCD com módulo I2C atrás**, com **fonte de caracteres** em pixel para o visor
  (letras, números e espaço; os acentos podem virar letra sem acento, como no LCD de verdade).
- Minijogo: grade 16×2 grande e legível.
- Quiz: ícone `lcd`.

### O que muda no código
- `arduino.js`: comandos do LCD; o texto do `print` aceita `{distância}`; pinos A4 e A5 como SDA e SCL.
- `simulador.js`: peça `lcd-i2c` com 4 terminais (só confere se está alimentada e se SDA/SCL estão no
  lugar certo; não precisa simular o protocolo).
- `bancada.js`: desenhar o texto no visor; no celular, a lupa precisa funcionar em cima do LCD.
- `desafios.js`: `lcd-ola`, `alerta-proximidade`, ajudante `lcdLinha(c, 0|1)`.
- `motor.js`: passo `{ tipo: 'lcd', rodadas: [...] }`.

---

## Oficina 14 · Projeto final: Scanner de Presença (`a7`)

**Equipe:** todas. Profª Alejandra abre e fecha; Marta e Lívia trazem as peças; Aline, Letícia e Julia
de uniforme da robótica ajudam no código; Laura e Suzanne fazem os testes.
**Cenário:** `computadores` (sugestão: um cenário novo de **feira de projetos** para o fim).

### Objetivo
Juntar tudo num projeto de verdade, como no Projeto Final da apostila: um **radar** que varre o
ambiente com o servo, mede a distância com o sensor ultrassônico e avisa quando algo chega perto.

### Conceitos
- Entrada (sensor) + atuador (servo) + sinalização (LED verde, LED vermelho e buzzer) + interface (LCD I2C).
- **Mapa de conexões** antes de montar (a tabela da apostila: LIVRE no 7, ALERTA no 5, servo no 10,
  Echo no 8, Trig no 9, SDA no A4, SCL no A5).
- **Constantes** no começo do código (`const int TRIG_PIN = 9;`, `LIMITE_DISTANCIA`): muda num lugar só.
- **Função** `medirDistancia()` com `return`.
- Varredura com `for`: do ângulo mínimo ao máximo, de N em N graus, e depois de volta.
- Dois **estados**: LIVRE (servo girando, LED verde, "LIVRE" no LCD) e BLOQUEADO (servo para,
  LED vermelho e buzzer, "BLOQ" no LCD).
- Usos: cancela automática, barreira de segurança, detector de presença.

### Roteiro de falas (resumo)
1. **Alejandra** (ilustração `scanner`): "Chegou a hora de juntar tudo o que você aprendeu num
   projeto só." Apresenta o Scanner de Presença.
2. **Marta** e **Lívia** trazem as peças e mostram o **mapa de conexões** (ilustração `mapa-conexoes`).
3. **Letícia-robótica**: constantes no topo e o `LIMITE_DISTANCIA`. **Quiz 1.**
4. **Aline-robótica** (ilustração `estados`): LIVRE e BLOQUEADO. **Quiz 2.**
5. **Julia-robótica**: a função `medirDistancia()` usada na ida e na volta. **Quiz 3.**
6. **Desafio** `scanner` (com a barra de **checklist** no alto, como a barra de vida do chefão).
7. **Minijogo** *Ajuste o radar*.
8. **Laura** e **Suzanne** testam com "intrusos" (a mão, uma caixa, um gato de pelúcia) e comemoram.
9. **Alejandra** (`grupo` com toda a equipe): "Você fez um projeto completo! Agora, o último desafio
   do laboratório te espera..." e chama o chefão (osciloscópio).

### Quiz
1. **Por que colocar os números dos pinos em constantes no começo do código?**
   - ✅ Para mudar num lugar só, se precisar trocar um pino.
   - ❌ Porque o Arduino só lê o começo do código.
   - ❌ Para o programa rodar mais rápido.
2. **`LIMITE_DISTANCIA` é 10 e o sensor mede 7 cm. O que acontece?**
   - ✅ O servo para, o LED vermelho e o buzzer ligam e o LCD mostra **BLOQ**.
   - ❌ O servo gira mais rápido.
   - ❌ Nada: 7 é menor que 10, então está livre.
3. **Para que serve a função `medirDistancia()`?**
   - ✅ Para usar o mesmo pedaço de código na ida e na volta da varredura, sem copiar tudo de novo.
   - ❌ Para o sensor medir mais longe.
   - ❌ Ela é obrigatória em todo programa de Arduino, igual ao `setup()`.

### Desafio de bancada: `scanner`
- **Gaveta:** Arduino, servo com o HC-SR04 preso em cima, LCD com módulo I2C, LED verde, LED vermelho,
  dois resistores de 220 Ω, buzzer, fios.
- **Código:** vem um **esqueleto com lacunas**, como na apostila (as partes cor-de-rosa): os números dos
  pinos, o `LIMITE_DISTANCIA`, o ângulo mínimo e máximo e o passo. A jogadora completa as lacunas em vez
  de montar tudo do zero.
- **O que conta como certo (checklist, cada item tira um pedaço da barra):**
  1. LCD mostra `Distancia:` e o número.
  2. Sem nada por perto: servo varre, LED verde aceso, LCD mostra **LIVRE**.
  3. Caixa a 7 cm num ângulo de 60°: quando o servo chega lá, ele **para**, LED vermelho e buzzer ligam,
     LCD mostra **BLOQ**.
  4. Caixa a 30 cm: o scanner **ignora** (não dá alarme falso).
  5. Tirando a caixa: a varredura **volta** sozinha.
- **Dicas ao vivo:** cada item da checklist que falha aponta a peça (por exemplo "o LED verde não acende:
  o código usa o pino 7 e o LED está no pino 6").

### Minijogo novo: *Ajuste o radar*
Uma tela de radar (o arco de 0 a 180° com a linha girando) e objetos aparecendo. A jogadora escolhe o
**passo** do `for` (5°, 15° ou 45°) e o **delay**. Com passo grande, um objeto estreito escapa entre dois
"tiros"; com passo pequeno e delay grande, a volta demora demais e o objeto passa antes. Meta: pegar
3 objetos em menos de 20 segundos. Mostra que no projeto real sempre tem um **meio-termo**.

### Imagens e sprites para desenhar
- Ilustrações: `scanner` (o projeto montado, inspirado no desenho da apostila), `mapa-conexoes`
  (tabela visual com cores de fio), `estados` (LIVRE em verde × BLOQUEADO em vermelho), `radar`.
- Bancada: **servo com o sensor em cima** girando; os objetos (caixa, mão, gato de pelúcia) e a régua
  em arco.
- Cenário novo opcional: **feira de projetos** (mesas com projetos, cartazes do LABe e do Project Neon).
- Sprites: a equipe toda numa pose de comemoração (para o `grupo` final); dá para fazer uma versão
  "segurando o projeto" de uma ou duas personagens.
- Quiz: ícone `scanner`.

### O que muda no código
- `arduino.js`: modo **esqueleto com lacunas** (um código pronto em que só alguns campos se editam), `for`
  de ângulo, função `medirDistancia`, os estados. Pode ser um "bloco grande" pronto em vez de blocos
  soltos, para não deixar o editor complicado demais.
- `simulador.js`/`bancada.js`: tudo das oficinas anteriores junto; testar o desempenho no celular.
- `desafios.js`: `scanner` com uma lista de itens de checklist (cada um com seu `verificar` e sua dica).
- `motor.js`: reaproveitar a barra do `chefao` como **barra de checklist** (`checklist: 'Scanner'`);
  passo `{ tipo: 'radar', ... }`.

---

## Mudanças gerais no código (para todas as oficinas novas)

- **`historia.js`:** as 6 oficinas novas entre `a1` e `osc1`, com `trilha: 'Arduino'` (e `trilha:
  'Projeto final'` na `a7`). Ajustar as últimas falas da `a1` (hoje ela já chama o chefão) e as
  primeiras da `osc1` ("você já acendeu LEDs... e programou sensores, servo e display").
  Ideia boa para o golpe final do osciloscópio: mostrar o **pulso do servo** (1,5 ms a cada 20 ms).
- **`arduino.js`:** é a maior mudança. Hoje o programa é uma lista simples com 5 comandos e pinos de 7 a
  13. Precisa de: pinos 2 a 13, A0 a A5, 5 V e GND; blocos dentro de blocos (se/senão, repetir, for);
  leitura de pinos; duas ou três variáveis com nome fixo; Monitor Serial; LCD.
- **`simulador.js`:** peças com **3 e 4 terminais** (servo, potenciômetro, ultrassônico, LCD) e peças que
  mudam durante a simulação (botão, potenciômetro, LDR). Saber quando um nó está flutuando.
- **`bancada.js`** e **`celular.js`:** encaixe de peças com mais de duas pernas; controles novos (apertar
  o botão, girar o potenciômetro, luz, arrastar a caixa); painéis do Monitor Serial e do LCD; abas novas
  no celular deitado sem criar rolagem.
- **`desafios.js`:** os desafios novos e os ajudantes citados em cada oficina.
- **`motor.js`:** os passos dos minijogos novos (`ritmo`, `servo`, `limiar`, `estacionar`, `lcd`, `radar`)
  e a barra de checklist.
- **`arte.js`:** as ilustrações listadas e os ícones de quiz novos (`botao`, `servo`, `potenciometro`,
  `ldr`, `ultrassonico`, `lcd`, `scanner`).
- **`ferramentas/editor.html`:** aceitar os tipos de passo novos.
- **Testes:** casos novos em `testes/simulador.html` (botão, flutuante, divisor do LDR, servo).
- **Documentos:** `CONTEUDO.md` (aproveitar para corrigir: hoje a oficina 2 é da Julia e não da Suzanne,
  e a Laura aparece na oficina 4) e `MUDANCAS.md`; subir o `?v=` dos arquivos.

---

## Ideias gerais

### Conquistas (medalhas)
Aparecem no mapa e no certificado. Sempre positivas, sem punir erro:
- **Mão na massa:** terminou o primeiro desafio de bancada.
- **Errar faz parte:** queimou um LED e montou de novo com resistor.
- **Olho clínico:** acertou todas as perguntas de uma oficina de primeira.
- **Sem pedir dica:** fez um desafio sem usar o botão de dica.
- **Ouvido afinado:** venceu o *Siga o ritmo* sem errar.
- **Estacionou de primeira:** acertou as três vagas do sensor de ré.
- **Engenheira de verdade:** terminou o Scanner de Presença.
- **Domadora de chefão:** venceu o osciloscópio.

### Modo professora
- Abrir qualquer oficina direto (já existe com `#livre`), mas com uma tela de escolha mais clara.
- **Modo projetor:** letras maiores, sem tempo nos minijogos, a professora avança as falas.
- **Gabarito:** uma página para imprimir com as perguntas, as respostas e as montagens de cada desafio
  (dá para gerar a partir de `historia.js` e `desafios.js`).
- **Ligar com a oficina real:** cada oficina do jogo mostra a página da apostila que ela segue.
- Sem servidor e sem dados das alunas: o progresso continua só no navegador de cada uma.

### Acessibilidade
- Tamanho de letra ajustável e um modo de **alto contraste**.
- **Daltonismo:** no código de cores dos resistores, mostrar o nome ou o número da cor ao passar o mouse;
  nos LEDs, escrever "aceso" e "apagado", sem depender só da cor; fios da bancada com nome além da cor.
- **Leitor de tela:** as falas num `aria-live`; os botões dos quizzes e da gaveta com nomes claros;
  tudo funcionando pelo teclado.
- Minijogos de tempo (*Siga o ritmo*, *Estacione o carrinho*, PWM) com uma opção **sem pressa** (mais
  tempo, ou apertar em vez de segurar).
- **Legenda de sons:** quando o buzzer apita ou o sensor faz "pi pi pi", aparece um texto.
- Opção de **menos animação** (para quem fica enjoada com movimento).

### Sons
- Botão de som ligado/desligado bem visível, e **começar desligado** (em sala de aula, trinta
  computadores apitando juntos é demais).
- Sons curtos de acerto, de erro (suave, nada de "buzina") e de oficina concluída.
- O buzzer da bancada tocando a nota de verdade do `tone()`; o "pi pi pi" do sensor de ré acelerando;
  um "zzzt" curtinho quando o servo gira.
- Trilha de fundo opcional, bem baixinha, só no mapa.

---

## Ordem sugerida

**Para jogar** (a ordem das oficinas no mapa):
1. Botão e buzzer (`a2`)
2. Servo motor (`a3`)
3. Luz, sombra e potenciômetro (`a4`)
4. Sensor ultrassônico e Monitor Serial (`a5`)
5. Display LCD (`a6`)
6. Projeto final: Scanner de Presença (`a7`)
7. Chefão final: o osciloscópio (`osc1`, já existe)

O osciloscópio continua no fim porque o jogo já trata ele como o chefão final, e no golpe final dá para
mostrar sinais das oficinas novas (o pulso do servo, o Echo do sensor).

**Para construir** (do que destrava mais coisas para o que depende de tudo):
1. Base do Arduino: pinos novos, leitura de entrada e blocos dentro de blocos. Sem isso nenhuma
   oficina nova funciona. Fazer junto com a `a2` (botão), que é a mais simples.
2. Peças de 3 e 4 pernas na bancada. Fazer junto com a `a3` (servo).
3. Monitor Serial e variáveis. Fazer junto com a `a5` (ultrassônico).
4. LCD. Fazer junto com a `a6`.
5. `a4` (analógico): depende de a equipe confirmar que quer essa oficina, por isso pode esperar.
6. `a7` (projeto final), que usa tudo.

Conquistas, acessibilidade e sons podem entrar a qualquer momento, em paralelo. Alto contraste, tamanho
de letra e som começando desligado são os mais rápidos e valem para o jogo que já existe.
