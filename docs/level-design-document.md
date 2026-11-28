# Documento de desenho de fase — Timtim

Escrito em 28/11/2026 para destravar o **Grupo E** do `docs/laudo-pente-fino.md`, que o laudo
trava neste documento. Ele responde as 12 perguntas que o laudo listou.

**A régua é a fase 1.** Ninguém reclamou dela, e ela foi construída com uma regra. Cada decisão
aqui é um número **medido na fase 1**, não uma opinião. Para repetir as medições:
`node game/tests/metricas.js` e `node game/tests/fases.js`.

Onde este documento e o `ritmo-das-fases.md` falarem da mesma coisa, **este manda** — o outro passa
a ser o registro das medições. Fatos não-negociáveis de personagem e as decisões datadas de
`design.md` e do art bible **não** se mexem aqui.

## As medidas, antes das decisões

| | Fase 1 (régua) | Fase 2 | Fase 3 |
|---|---|---|---|
| Trecho jogável (início → arena) | 9190 px | 6740 px | 6740 px |
| Bandeiras | 4 | 4 | 4 |
| Espaçamento das bandeiras | 2350 · 1560 · 2320 · 2780 | 1520 · 1340 · **2840** · **440** | 1360 · 2040 · 1350 · 1130 |
| Repetição: pior / melhor | 2270 / 520 = **4,4:1** | **2820** / 400 = **7,0:1** | 1990 / 520 = 3,8:1 |
| Vãos (min–max) | 120–230 px | 140–1380 px | 200–250 px (**variação de 50 px**) |
| Salto mais difícil do caminho | 68% do alcance | 64% | **27%** |
| Plataforma fixa a cada | **328 px** | **1348 px** (4,1× mais rala) | 449 px |
| Inimigo a cada | 1021 px | 1685 px | 1685 px |

> **Correção de um número do laudo.** O laudo disse "custo de repetição no pico: 47:1, contra 2,5:1
> na fase 1". Medido fase a fase, da bandeira anterior até o fim do perigo, é **7,0:1 na fase 2
> contra 4,4:1 na fase 1**. O defeito é real e está no mesmo lugar — o pior caso da fase 2 (2820 px)
> é 24% pior que o pior caso da fase 1 (2270 px), e cai justamente no vão de 1380 px. Mas a conta
> publicada estava errada, e é por ela que as decisões abaixo não são tomadas.

---

## 1 · A frase da fase

**A regra:** cada fase ensina **uma ação nova**. O resto é variação dela, ou repertório herdado.
Variação é a mesma ação cobrada de outro jeito; mecânica nova é a que precisa de um aviso próprio
para ser entendida.

| Fase | A frase | Variação da frase | Herdado (não se ensina de novo) |
|---|---|---|---|
| 1 | **Pule, pule duplo e pise.** | altura da tábua, largura do vão, inimigo sobre plataforma | — |
| 2 | **Plane.** | ar quente das fogueiras (levanta quem plana), tábua móvel (planar até um alvo que anda) | pulo, pulo duplo, pisão |
| 3 | **Solte do redemoinho na direção certa.** | estrela que pisca (tábua móvel com janela), toldo que quica (impulso vertical) | pulo, pulo duplo, pisão, planar, girassol móvel |

O `game.js:34` já dizia *"A fase 2 ensina uma única ação nova: planar"* e entregava seis; o
`game.js:67` dizia o mesmo da fase 3 e entregava cinco. **A frase não muda — o que muda é a conta
do que é novo.** Pela tabela acima a fase 2 entrega 1 ação nova + 2 variações, e a fase 3 entrega
1 + 2. O girassol móvel da fase 3 deixa de ser novidade porque a tábua móvel já estreou na fase 2;
a argola é conteúdo opcional (ver 6), não mecânica.

## 2 · Os três x de cada mecânica

**A regra, tirada da aula do planar (que é a única bem-feita hoje):** toda mecânica tem três
posições declaradas.

1. **Estreia segura** — sobre chão sólido ou com a queda sem custo. Errar aqui não tira coração.
2. **Prática sem risco** — pelo menos um uso onde errar custa tempo, nunca coração.
3. **Cobrança** — a partir daqui vale coração.

Entre a estreia e a cobrança tem de existir **pelo menos um uso do passo 2**, e os três x somam
**no mínimo 1000 px**.

**Onde as fases estão hoje:**

| Mecânica | Estreia | Prática | Cobrança | Veredito |
|---|---|---|---|---|
| planar (f2) | 1150, sem custo | — | 2370 | **falta o passo 2.** São 700 px da aula à cobrança |
| tábua móvel (f2) | **4580, dentro do vão de 1380 px** | — | 4580 | **não tem estreia.** Estreia cobrando |
| ar quente (f2) | 3410, sobre chão | 4040 | 6610 | ok |
| redemoinho (f3) | 880, sobre chão | 2520 | 3450 (rota alternativa) | ok |
| girassol (f3) | 1650, sobre chão | 1900 · 2150 | — | ok, mas nunca cobra |
| toldo (f3) | 5000, sobre chão | 5500 | — | ok, mas nunca cobra |
| estrela (f3) | **6420, dentro do vão de 6400–6600** | — | 6420 | **não tem estreia** |

**O que muda:** a fase 2 ganha uma tábua móvel sobre chão sólido antes de 4500 (item 21 do laudo),
e o planar ganha um uso sem risco entre 1670 e 2370. A fase 3 ganha uma estrela que pisca sobre
chão sólido antes de 6400.

## 3 · O que cada fase pressupõe da anterior

Por escrito, porque hoje não está em lugar nenhum:

- **Fase 1** não pressupõe nada. É a primeira coisa que a pessoa joga.
- **Fase 2** pressupõe: pulo, pulo duplo, pisão, e a tolerância de borda. **Não** pressupõe mira fina.
- **Fase 3** pressupõe tudo da 1 e da 2, mais **tábua móvel** e **planar**. É por isso que o girassol
  não precisa de aula e a estrela que pisca precisa só de estreia.

Quem entra pela fase 2 ou 3 direto pelo mapa já venceu a anterior: o mapa só libera assim.

## 4 · Alvo de tamanho de vão, por fase

**A regra muda de objeto: mede-se o SALTO, não o buraco.** O vão de 1380 px da fase 2 não é um
salto de 1380 px — é quatro saltos de 21%. Medir o buraco escondeu isso por três revisões.

Fica valendo, além da regra dos 70% que já existe:

> **Em cada fase, pelo menos dois saltos do caminho principal ficam entre 45% e 70% do alcance do
> movimento que a fase ensina.**

Abaixo de 45% a mecânica é enfeite; acima de 70% é o "quase" que a regra antiga já proíbe.

| Fase | Movimento que ela ensina | Alcance | Faixa alvo do salto | Hoje |
|---|---|---|---|---|
| 1 | pulo / pulo duplo | 257 / 399 px | 115–180 px (simples) | **ok**: 68% no vão de 7190 |
| 2 | pulo duplo + planar | 899 px | 405–629 px | **ok**: 52% e 64% |
| 3 | pulo duplo + planar | 899 px | 405–629 px | **reprovado**: o máximo é 27% |

**O que muda:** dois vãos da fase 3 vão para a faixa (item 22). Os candidatos medidos são
**4700–4900** e **5800–6050**, que hoje são 200 e 250 px, e ficam em trechos de chão com espaço à
direita.

## 5 · Distância máxima de repetição

**A regra, tirada do pior caso da fase 1:**

> Nenhum ponto de uma fase fica a mais de **2300 px** da bandeira anterior (o pior caso da fase 1).
> **No pico da fase, no máximo 1800 px** — que é o que o pico da própria fase 1 mede (vão de
> 8120–8280, bandeira em 6480).

> Os 1800 px são medidos, não escolhidos. A primeira versão deste documento dizia 1200, que eu tinha
> arredondado “para baixo porque pico é pico” — e nenhuma das três fases cumpria, nem a régua. Uma
> regra que reprova a fase que ninguém reclamou está errada.

A segunda metade é o que falta hoje: a fase 2 tem 2820 px exatamente no pico. Quanto mais difícil o
trecho, mais perto a bandeira — e a fase 2 faz o inverso (2840 px no trecho mais duro, 440 px no
mais fácil).

**O que muda:** uma bandeira nova na fase 2 logo antes do vão de 1380 px (item 20). Com ela o pior
caso da fase 2 cai de 2820 para **1460 px** — melhor que o próprio pico da fase 1. Mais perto que
isso não dá: bandeira não fica de pé dentro de um buraco de 1380 px.

## 6 · Onde mora o conteúdo opcional

**A regra:** o opcional (biscoito dourado, brinquedo escondido, carta, argola, pescaria) fica
**fora do caminho principal** e **nunca dentro do pico**. Pegar o opcional é uma escolha de rota,
não um imposto no trecho mais difícil.

Hoje a carta de 4060 da fase 3 fica dentro do pico (x=4000, a revoada de 4 corvos mais o vão).
**O que muda:** ela anda para um trecho de descanso.

## 7 · Antecedência de aviso

**A conta:** o banner segura **2700 ms**, e o Timtim corre a **310 px/s**. Ler o aviso enquanto
corre custa **837 px**.

> **O gatilho fica 840 px antes do x em que a mecânica passa a custar coração.** Na estreia segura
> basta chegar antes de a mecânica entrar na tela — a tela tem 960 px e a câmera olha à frente.

A distinção importa porque errar a estreia não custa nada: ali o aviso explica o que a pessoa está
vendo, e não precisa de tempo de reação. Sem ela, a fase 2 fica impossível de arrumar: são 1500 px
de chão sólido (3000–4500) para ensinar duas coisas, e dois avisos de 840 px não cabem.

| Aviso | Gatilho | Mecânica | Antecedência | |
|---|---|---|---|---|
| `fire` | 3130 | fogueira em 3410 | 280 px | reprovado |
| `dance` | 4380 | tábua móvel em 4580 | 200 px | reprovado |
| `bounce` | 4880 | toldo em 5000 | 120 px | reprovado |
| `blink` | 6260 | estrela em 6420 | 160 px | reprovado |
| `swirl` | 560 | redemoinho em 880 | 320 px | reprovado |

Os cinco reprovam. O aviso chega quando a mecânica já está na tela — a pessoa lê o texto enquanto
cai. **O que muda:** os cinco gatilhos recuam para 840 px antes (ou para o começo do trecho, quando
não houver 840 px de pista).

## 8 · Onde fica o pico da fase

**A regra, tirada da fase 1:** o pico fica **no último quarto** do trecho jogável, e é seguido de
descanso — uma bandeira — antes da arena.

- Fase 1: pico em 8000 de 9190. **Último quarto.** Bandeira em 9260 antes da arena. ok
- Fase 2: pico em 4000–5880 de 6740. Último terço. ok
- Fase 3: **pico em 4000 de 6740 — no meio**, e o chefe vem na descida.

**O que muda: nada ainda, e a previsão desta seção estava errada.** A primeira versão dizia que
alargar dois vãos moveria o pico da fase 3 sozinho. Alarguei **2400 e 4400** (e não 4700 e 5800, que
tinham colateral demais: três plataformas, um amigo e uma bandeira em cima de buraco), e a conta de
tensão corrigida mostra o pico **ainda em 4000**, com 4800 como o trecho mais vazio da fase.

O que empurra um pico para o fim é **conteúdo no último terço**, e a fase 3 não tem. Isso é desenho
novo, não conserto de medida: **fica aberto**, com o número na mão (`node game/tests/fases.js`).

## 9 · O chefe exige a mecânica da fase?

**A regra:** o chefe cobra a frase da fase, e ela foi cobrada pelo menos uma vez **antes** da arena.

| Fase | Chefe | Exige a frase? | |
|---|---|---|---|
| 1 | Furtão | pular e pisar | ok |
| 2 | Lobo-guará | cair planando na crina | ok |
| 3 | Corvo-Borrão | **não.** Um bot venceu com e sem planar: o dorso fica a 110 px e o pulo cheio sobe 162 | reprovado |

A fase 3 é a única que falha, e falha duas vezes: o chefe não pede a frase, e o texto `FOXTXT.egg`
manda planar, que não dá altura nenhuma (a instrução certa só aparece **depois de perder**).

> **Isto é decisão do Pedro, não deste documento.** São dois caminhos, e eles levam a jogos
> diferentes:
> **(a)** pôr um redemoinho na arena do Corvo-Borrão, e aí a frase da fase 3 é cobrada pelo chefe
> como nas outras duas; ou
> **(b)** aceitar que a fase 3 é a fase do planar aplicada a um cenário novo, trocar a frase da fase
> para "plane", e rebaixar o redemoinho a variação.
> O conserto do **texto** (item 6 do Grupo A) já foi feito e não depende desta escolha.

## 10 · Os marcos próprios da fase

**A regra:** cada fase tem **pelo menos três marcos** só dela, e cada marco **muda a rota** — não é
decoração. Fase 1: sebe com biscoito escondido, caminho de cheiro, parquinho. Fase 2: pescaria,
argola, mastro. Fase 3: argola, caminho de cheiro do girassol, moldura.

Hoje as três cumprem. Fica declarado para não se perder: **a fase 3 não pode ser a fase 2 com outro
papel de parede** (achado da Parte 4 do laudo), e marco repetido entre fases não conta.

## 11 · Regra de plataforma móvel

**A regra, em três partes:**

1. **Um eixo por fase.** A fase inteira usa o mesmo, para a pessoa aprender uma leitura só.
2. **Amplitude no máximo 70% da largura da tábua.** Assim a tábua sempre cobre parte da posição de
   descanso, e existe um instante parado que dá para mirar.
3. **Um período por fase.**

| | Eixo | Amplitude / largura | Período | |
|---|---|---|---|---|
| Fase 2 | **misturado**: 2 horizontais (ax 100, 110) e 2 verticais (ay 70, 80) | 67% · 50% · **73%** · 57% | 2,449 s | reprova em 1 e 2 |
| Fase 3 | vertical (ay 50, 60, 50) | 42% · 50% · 42% | 2,6 s | ok |

**O que muda:** a fase 2 passa a ser **horizontal**, como a primeira tábua que a pessoa vê, e a de
amplitude 110 cai para 105 (70% de 150). Só entra se as métricas continuarem verdes: as quatro
tábuas são a rota do vão de 1380 px.

## 12 · Quanta precisão o jogo pode pedir

**A regra:** nenhuma mecânica pede precisão menor do que a menor tolerância que o próprio jogo dá.

O jogo dá **100 ms** de tolerância na borda (coyote) e **120 ms** de pulo antecipado (buffer). Então:

> **Piso de 100 ms.** Nenhuma janela de ação abaixo disso.

O redemoinho gira uma volta a cada **1,3 s** (`C.SWIRL.w`). Uma janela útil de ±10° são **72 ms** —
abaixo do piso, e é a ação mais exigente do jogo. **O que muda:** o período sobe para **1,8 s**, o
que põe os mesmos ±10° em 100 ms. Só entra com as métricas verdes: o redemoinho de 3450 é rota do
vão de 3350–3550.

---

## O que isto manda fazer, na ordem

| # | Item do laudo | O que | Decidido em |
|---|---|---|---|
| 1 | 20 | bandeira nova na fase 2 antes do vão de 1380 px | 5 |
| 2 | 21 | tábua móvel da fase 2 sobre chão sólido antes de 4500 | 2 |
| 3 | 22 | alargar 4700–4900 e 5800–6050 na fase 3 para a faixa de 45–70% | 4 e 8 |
| 4 | — | estrela que pisca com estreia sobre chão na fase 3 | 2 |
| 5 | — | os cinco gatilhos de aviso recuam para 840 px | 7 |
| 6 | — | período do redemoinho de 1,3 s para 1,8 s | 12 |
| 7 | — | tábuas da fase 2 todas horizontais, amplitude ≤ 70% da largura | 11 |
| 8 | — | a carta de 4060 sai do pico da fase 3 | 6 |
| 9 | 23 | ataque do lobo-guará por estado e distância; matar a emenda de 0,30 s | — (é IA de chefe, não desenho de fase) |
| 10 | 24 · 25 · 26 | separação na tela, zona de leitura, fio do Furtão e fecho | — (interface, arte e narrativa) |

**Pendente do Pedro:** a decisão 9 (o Corvo-Borrão exige a frase da fase 3, ou a frase muda).

## O que este documento acrescenta aos testes

Duas regras viraram número conferível e entram no `metricas.js`:

- **45–70%**: pelo menos dois saltos do caminho principal na faixa (decisão 4).
- **2300 / 1800 px**: repetição máxima, e no pico (decisão 5).

Sem isso elas viram conselho, e conselho é o que o laudo mostrou que não funciona aqui.
