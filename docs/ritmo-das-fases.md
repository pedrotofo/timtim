# Ritmo e medidas das fases 1 a 3

Revisão feita em 25/11/2026 com a skill **level-design** (medidas tiradas do Timtim de verdade, rota de cada buraco,
ritmo de tensão e descanso) e a skill **platformer** (pulo). Para repetir as medições: `node game/tests/metricas.js`.

## Medidas do Timtim (iguais em qualquer computador)

As regras do jogo agora andam em passos fixos de 1/240 s. Antes, o pulo dependia da taxa de quadros:
149 px num computador lento (30 quadros por segundo) e 161 px num rápido (144).

| Movimento | Altura | Tempo no ar | Distância correndo (mesma altura) |
|---|---|---|---|
| Pulo cheio | 162 px | 0,83 s | 257 px |
| Toque curto | 98 px | 0,55 s | — |
| Pulo duplo | 281 px | 1,29 s | 399 px |
| Pulo + planar (fases 2 e 3) | 162 px | 1,74 s | 539 px |
| Pulo duplo + planar | 281 px | 2,90 s | 899 px |

Regras usadas para conferir:
- No caminho principal, nenhum salto passa de **70%** do alcance do movimento que ele pede.
  A conta é `(largura do vão − largura do corpo) ÷ alcance`: o Timtim tem 54 px de corpo, então um
  vão de 150 px pede 96 px de voo, não 150. Medir sem descontar o corpo dá um número bem mais
  assustador e não é o que o `metricas.js` cobra (ver o achado 2 de 28/11, no fim desta página).
- Uma tábua que se alcança com o pulo simples fica pelo menos **20 px abaixo** do topo do pulo
  (ou bem acima, de propósito, pedindo o pulo duplo). Assim nunca fica no "quase".
- Chocolate ou mancha de tinta (5 s lento) não pode vir logo antes de um buraco que o Timtim lento não atravessa.

## O que mudou

| Fase | Mudança | Por quê |
|---|---|---|
| Todas | Pulo calculado em passos fixos | O pulo saía 12 px mais baixo em computador lento |
| 1 | Tábuas de 5220, 6300, 7260 e 8160 desceram de 152 para 130 px | Ficavam a 3 px do topo do pulo; num computador lento nem eram alcançadas |
| 1 | Bandeira nova em 2600 | Eram 13 s correndo até a primeira bandeira, a maior distância das 3 fases, logo na primeira fase |
| 2 | Tábua de 2150 desceu para 130 px (com os biscoitos de cima) | Mesmo "quase" |
| 2 | Saiu o chocolate de 1950 | Lento, o Timtim não atravessava o vão de 630 px logo depois (só a 85% do alcance com pulo duplo + planar da tábua) |
| 3 | Tábuas de 2250 e 6150 desceram para 130 px (com os biscoitos de cima) | Mesmo "quase" |
| 1 | **Tábua de 8040 desceu de 152 para 130 px** (com os biscoitos de cima, de 250 para 272), em 28/11 | Ficava a 10 px do topo do pulo — o mesmo "quase" das quatro de 25/11, que tinha passado |

## Rota de cada buraco (depois das mudanças)

**Fase 1, só pulo e pulo duplo.** Os 7 buracos têm uma tábua no meio: nenhum salto passa de 10% do alcance.
O buraco mais largo (7190–7420, 230 px) se atravessa pela tábua de 7260 ou direto a 68%.

**Fase 2, com planar:**
- 1150–1670 (520 px): aula do planar, a 52% com pulo duplo + planar. Cair não custa coração até aprender.
- 2370–3000 (630 px): a 64% com pulo duplo + planar. É o primeiro buraco que pede os dois juntos.
- 4500–5880 (1380 px): pelas tábuas da quadrilha, nenhum salto passa de 21%.
- 6160–6300: a 16%.

**Fase 3, com planar e redemoinhos:** nos buracos que se pulam, nenhum salto passa de 27%
(1300–1500 a 27%, 4700–4900 a 27%, 5800–6050 a 26%, 6400–6600 a 0% pela estrela de 6420).
As estrelas que piscam (6420 e 6520) pedem pulo duplo, e são o teste final antes do Corvo-Borrão.

**O vão do trigal (2400–3400, 1000 px) é a exceção, e é de propósito** (27/11): ele não se pula, se
atravessa entrando no redemoinho e soltando para a frente. Enquanto o jogador não aprende, cair ali
devolve para a beirada sem perder coração, com a dica na tela. Medido no jogo em 28/11 pelo
`metricas.js`: correndo e pulando na beirada, o redemoinho de 3020 pega o Timtim, a soltura para a
frente voa **842 px** e ele pousa **399 px depois da beirada** de 3400 — folga larga, não é margem
de pixel. A regra dos 70% não se aplica a este vão porque o movimento que ele pede não é o pulo.

## Ritmo (tensão por trecho de 800 px)

Conta: inimigo 0,16 · buraco 0,1 + largura/4000 · chocolate 0,08 · revoada 0,06 por bicho ·
tábua móvel 0,1 · estrela 0,12; amigo e bandeira contam como descanso.

```
Fase 1          Fase 2              Fase 3
   0 ·            0 ·                 0 ·
 800 ███        800 █████           800 █         (redemoinho de aula, sobre o chão)
1600 ████      1600 █████████       1600 █████████ (girassóis que sobem e descem)
2400 ████      2400 ██              2400 █████
3200 ██████    3200 ██████          3200 █████████
4000 ██        4000 ██████████      4000 ███████████ (o pico: revoada de 4 + buraco)
4800 ████      4800 ████            4800 ·         (descanso: amigo + bandeira)
5600 ████████  5600 ·  (amigo)      5600 ████
6400 █████     6400 █████████       6400 ████████  (estrelas)
7200 ███
8000 ████████
8800 ·  (bandeira antes do chefão)
```

- As 3 fases começam com um trecho de aula e sobem em dente de serra, com descanso entre os picos. É o que a skill pede.
- Todas têm bandeira logo antes da arena do chefão.
- Fase 2: o trecho de 1600 é o mais alto da fase logo depois da aula (galinhas, inimigo, o vão de 630 px).
  Tirar o chocolate desse trecho já baixou a tensão; o resto ficou de propósito, porque é o "agora sem rede" do planar.
- Fase 3: as estrelas que piscam vêm logo antes do chefão, sem descanso. Ficou assim porque o cartão de abertura
  da luta serve de pausa, e cair nelas volta para a bandeira de 6080, bem perto.

## Perguntas para quem jogar (teste com uma criança)

Jogue do começo ao chefão sem ajuda e anote:
1. Em que lugar não soube para onde ir?
2. Qual salto errou mais de 3 vezes? (diga a fase e o que tinha perto)
3. Qual trecho ficou chato ou comprido demais?
4. Quanto tempo levou cada fase?

## Achados de 28/11/2026, e o que foi feito (o Pedro decidiu na mesma data)

Os três achados abaixo foram medidos por `metricas.js` e `alcance-fase1.js`. Ficaram em aberto
porque medida e rota de fase são decisão do Pedro; ele mandou executar, e o que foi feito está
escrito depois de cada um.

1. **A tábua de 8040 (fase 1) ficava a menos de 20 px do topo do pulo.** Exatamente o "quase" que
   a regra desta página proíbe. As tábuas de 5220, 6300, 7260 e 8160 já desceram por isso em 25/11;
   a de 8040 passou.
   **Feito:** desceu de 152 para 130 px de altura, e os biscoitos de cima dela com ela (de y 250
   para 272), igual às quatro de 25/11. A folga até o topo do pulo foi de 10 para **32 px**.
   `metricas.js` passou a acusar isso na prova completa, não só quando alguém roda à mão.
2. **O buraco de 8000–8200 da fase 1 (200 px) "exigia 78% do alcance se pulado direto".**
   **Resolvido, e o número de 78% estava medido com outra régua.** Duas coisas se misturaram aqui:
   - **A régua.** Os 78% são `200 ÷ 257`, a conta feita à mão no comentário do `alcance-fase1.js`.
     A regra desta página é medida pelo `metricas.js`, que desconta o corpo do Timtim:
     `(200 − 54) ÷ 257 = 56%`. Pela régua da casa este vão nunca esteve fora dos 70%. Por isso a
     conta usada está agora escrita no alto desta página — foi a falta dela que gerou o alarme.
   - **A marginalidade, que era real.** O que fazia o teste ir e voltar não era a largura do vão:
     era a tábua de 8040, que ficava a 10 px do topo do pulo. Quem pulava da beirada pousava nela
     por margem de pixel. Com a tábua a 130 px (achado 1), a folga virou 32 px e o pouso ficou
     garantido: `alcance-fase1.js` passou três corridas seguidas, sempre "pousou na plataforma do
     meio", nenhuma marcada como MARGINAL.
   **O buraco continua com 200 px**, de propósito. Estreitar para 170 foi considerado e descartado:
   a tábua do meio tem 120 px de largura, então num vão de 170 sobrariam 25 px de cada lado — a
   tábua viraria uma tampa, e o buraco deixaria de se ler como buraco. Hoje são 40 px de cada lado.
3. **A fase 3 mudou e esta página não acompanhou.** Aqui estava escrito "nenhum salto passa de
   27%", de 25/11, mas em 27/11 o vão do trigal foi alargado para 2400–3400 (1000 px) de propósito,
   para só se atravessar saindo do redemoinho. O `metricas.js` media 80% ali porque não conhecia
   essa rota.
   **Feito: o teste aprendeu o redemoinho, e a fase não encolheu.** Onde um buraco tem redemoinho
   dentro *e* o pulo não resolve, o `metricas.js` agora **joga** a travessia com as regras do
   jogador automático (corre, pula na beirada segurando o pulo, deixa o redemoinho pegar, solta
   quando o giro aponta para a frente, plana) e cobra pouso com pelo menos 40 px de folga depois da
   beirada. Resultado: pousa com 399 px de folga. A rota a pulo (80%) sai dita como **informação**,
   não como falha. Onde o pulo já resolve dentro dos 70% (4700 e 5800, que têm redemoinho perto),
   vale a conta normal. O teste foi visto falhar: com a soltura do redemoinho enfraquecida de
   820 para 430 px/s, ele acusa "CAIU no buraco".
   A linha da rota da fase 3, no meio desta página, foi reescrita com esses números.

## O vão da tela 3 da fase 2: 540 px é de raspão, de propósito (decidido em 29/11/2026)

**O vão da tela 3 da fase 2 (2370–2910, 540 px) só se atravessa do chão se o pulo for apertado
DEPOIS da beirada.** Medido varrendo o momento do aperto, com o Timtim correndo a 310 px/s:

| Onde o pulo é apertado | Borda direita no pouso | Resultado |
|---|---|---|
| na beirada (ponta do pé em 2366) | 2890 | **cai** (faltam 20 px) |
| 8 px depois | 2915 | passa por 5 px |
| 24 px depois | 2930 | passa por 20 px |
| 72 px depois | 2384 → 2970 | passa por 60 px |

Quem aperta exatamente na beirada **cai**; quem aperta um pouco depois passa, usando a tolerância
de borda. Em números da regra desta página: o salto pede **90%** do alcance do pulo simples + planar
(539 px), contra os 70% que esta página manda. Com o pulo duplo + planar sobra muito (54%), e é por
isso que o `metricas.js` dá 54% e não acusa nada: ele mede sempre o movimento **mais fácil** que
resolve o buraco, e aqui o mais fácil é o pulo duplo.

É também a causa da falha intermitente de `tests/ensaio-arraial.js` ("do chão, pulando e planando,
atravessa o vão da tela 3"): o teste manda apertar o pulo do Node, e a ida e volta até o navegador
faz o aperto chegar alguns pixels depois da beirada — às vezes o bastante para passar, às vezes não.
Reproduzido 1 vez em 4 no `game.js` sem mudança nenhuma. **O teste está certo: ele está sentindo
uma marginalidade de verdade.**

**Decisão do Pedro, 29/11/2026: fica a saída (b).** A largura **continua 540 px**, e isso passa a
estar escrito como intencional: em 25/11 este vão desceu de 630 para 540 exatamente porque "do chão,
pulando e planando, faltavam 50 px" — 540 foi escolhido para passar raspando. Aqui o pulo simples +
planar é a rota **de raspão**, o "agora sem rede" do planar, e a rota folgada é o **pulo duplo +
planar** (54% do alcance). É a única exceção escrita à regra dos 70% desta página, e vale só para
este vão. Quem apertar exatamente na beirada cai: isso é o ensinamento do lugar, não um defeito.
A saída (a), estreitar para ~430 px, foi descartada: desfaria uma decisão datada de 25/11.

**O que mudou foi o teste, não a fase.** O `tests/ensaio-arraial.js` agora aperta o pulo **dentro da
página**, num ponto fixo 24 px depois da beirada (pé do Timtim em 2390), por um gancho no
`TT.update`. Antes ele esperava a beirada na página e mandava o aperto do Node: a ida e volta fazia
o aperto chegar alguns pixels adiante — às vezes o bastante para passar, às vezes não, e era essa a
falha 1 em 4. Agora o pouso cai sempre entre x 2879 e 2889: **seis corridas seguidas, seis vezes
passou**, contra as três em quatro de antes.

**Lição de método:** teste que vai e volta não é teste instável — é teste medindo com régua errada,
igual às duas falhas "antigas e instáveis" de 28/11, que eram tempo de parede. Quando o jogo cobra
precisão de pixel, o comando tem de nascer dentro da página.
