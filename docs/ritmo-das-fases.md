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
| 2 | As tábuas da quadrilha passaram a andar no relógio da fase (`S.clock`), não no da música | Andavam **1,55×** mais rápido que o período declarado (picos de 16×), e **saltavam 195 px** ao voltar da pausa. A rota pelo vão de 1380 px dependia da máquina de quem jogava; agora `per` vale o que esta tabela supõe (medido: 21%) |
| 2 | Saiu o chocolate de 1950 | Lento, o Timtim não atravessava o vão de 630 px logo depois (só a 85% do alcance com pulo duplo + planar da tábua) |
| 3 | Tábuas de 2250 e 6150 desceram para 130 px (com os biscoitos de cima) | Mesmo "quase" |
| 2 | Bandeira nova em 4420, antes do vão de 1380 px | Morrer na quadrilha custava 2820 px de repetição — o pior da fase, no pico da fase. Agora custa 1460 |
| 2 | Tábua móvel nova em 4200, sobre chão sólido | A mecânica estreava em 4580, **dentro** do vão de 1380 px: estreava cobrando coração |
| 3 | Os vãos de 2400 e 4400 passaram de 200 px para **500 px** | Os seis vãos mediam 200 a 250 px e se atravessavam com o repertório da fase 1: a fase ensinava cinco coisas e não exigia nenhuma. 500 px passa do pulo duplo (399) e pede pulo duplo + planar |
| 3 | A Zara foi de 2800 para 2300, o corvo de 4400 para 4150, a mancha de tinta de 3900 para 3300 | Ficavam sobre os buracos novos (ou, no caso da tinta, 500 px antes de um que o Timtim lento não atravessa) |
| Todas | Os cinco gatilhos de aviso recuaram | Chegavam de 120 a 320 px antes da mecânica. O banner segura 2700 ms e o Timtim corre a 310 px/s: ler custa 837 px |
| 3 | O redemoinho gira em 1,8 s, não 1,3 s | Uma janela útil de ±10° dava 72 ms, abaixo dos 100 ms de tolerância de borda que o próprio jogo dá |

## Rota de cada buraco (depois das mudanças)

**Fase 1, só pulo e pulo duplo.** Os 7 buracos têm uma tábua no meio: nenhum salto passa de 10% do alcance.
O buraco mais largo (7190–7420, 230 px) se atravessa pela tábua de 7260 ou direto a 68%.

**Fase 2, com planar:**
- 1150–1670 (520 px): aula do planar, a 52% com pulo duplo + planar. Cair não custa coração até aprender.
- 2370–3000 (630 px): a 64% com pulo duplo + planar. É o primeiro buraco que pede os dois juntos.
- 4500–5880 (1380 px): pelas tábuas da quadrilha, nenhum salto passa de 21%.
- 6160–6300: a 16%.

**Fase 3, com planar e redemoinhos** (depois do alargamento de 28/11/2026):
- 2400–2900 (500 px): a **50%** com pulo duplo + planar. O redemoinho de 2520 fica dentro do vão e é a outra rota.
- 4400–4900 (500 px): a **50%**, também com pulo duplo + planar. Não tem tábua no meio: aqui a fase cobra o que ensina.
- Os outros quatro vãos (200–250 px) seguem a 10–27%: são o ritmo entre os dois picos.
A tábua de 3250 (202 px) pede pulo duplo; o redemoinho de 3450 é o outro caminho. As estrelas que piscam
(6420 e 6520) pedem pulo duplo, e são o teste final antes do Corvo-Borrão.

## Ritmo (tensão por trecho de 800 px)

**Esta tabela não se escreve mais à mão: sai de `node game/tests/fases.js`.** Era feita à mão até
28/11/2026, e a conta punha o buraco inteiro no trecho onde ele **começa** — então o interior do vão
de 1380 px da fase 2 aparecia como descanso, e nenhuma revisão enxergava o problema. Agora o buraco
**se espalha** pelos trechos que ocupa, proporcional à sobreposição.

Peso: inimigo 0,16 · buraco 0,1 + largura/4000 · chocolate 0,08 · revoada 0,06 por bicho ·
tábua móvel 0,1 · estrela 0,12. Amigo e bandeira contam como descanso e não entram.

```
Fase 1 — pico em 8000 (38%)      Fase 2 — pico em 5600 (51%)   Fase 3 — pico em 4000 (58%)
    0 ·                              0 ·                           0 ·
  800 ███                          800 ████                      800 ███
 1600 ██████                      1600 ████████                 1600 █████████
 2400 ████                        2400 ██████████               2400 ████████
 3200 ████                        3200 █████                    3200 ███████████
 4000 ██████                      4000 ██████                   4000 ████████████
 4800 ██████                      4800 █████████                4800 ███
 5600 ███████                     5600 ██████████               5600 █████
 6400 █████                       6400 ████████                 6400 ████████
 7200 ██████
 8000 ████████
 8800 ·
```

- As 3 fases começam com um trecho de aula e sobem em dente de serra, com descanso entre os picos.
- Todas têm bandeira logo antes da arena do chefão.
- **Fase 1**: o pico fica em 8000 de 9190 px, no último quarto, e é seguido de descanso. É a régua
  da decisão 8 do `level-design-document.md`.
- **Fase 2**: com a conta espalhada, o interior do vão de 1380 px aparece — 4800 e 5600 são os dois
  trechos mais altos da fase, e o pico está em 5600, no último quarto. Antes a mesma fase parecia
  ter descanso ali.
- **Fase 3**: o pico continua em **4000, no meio da fase**, e o chefe vem na descida (4800 é o
  trecho mais vazio da fase inteira). **Alargar os vãos de 2400 e 4400 não moveu o pico** — o
  documento de desenho de fase previa que moveria, e a previsão estava errada: o que empurra o pico
  para o fim é conteúdo no último terço, que a fase 3 não tem. Fica aberto.

## Perguntas para quem jogar (teste com uma criança)

Jogue do começo ao chefão sem ajuda e anote:
1. Em que lugar não soube para onde ir?
2. Qual salto errou mais de 3 vezes? (diga a fase e o que tinha perto)
3. Qual trecho ficou chato ou comprido demais?
4. Quanto tempo levou cada fase?
