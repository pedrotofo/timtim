# Timtim: instruções de produção do jogo

## Skills: usar sempre (pedido do Pedro, 27/11/2026)
Toda vez que mexer no jogo (fase, chefão, mapa, cards, arte, som, interface), abra antes as skills que cabem na tarefa.
Na dúvida, abra. Não espere o pedido citar a skill.

- `platformer`: pulo, planar, beiradas, buracos, checkpoints, perigos.
- `game-feel`: o "peso" das batidas, tremida de tela, pausa no acerto, esticar e amassar.
- `level-design`: ordem das telas, ritmo, onde cada habilidade é ensinada e cobrada.
- `audio-design`: mistura dos sons e da música (os sons continuam vindo só do Artlist).
- `create-game-assets`: arte gerada no Flow, recorte, fundo transparente, ficha dos personagens, créditos.
- `design-taste-frontend`: olho de design para a composição da tela, menus, cards, mapa e a página do artefato.

As skills de jogo foram escritas para Godot e Unity. O Timtim é three.js no navegador, então use as regras de sensação e
de desenho de fase e traduza a parte de código para o jeito do projeto (`game/src/game.js`, `render3d.js`, `ui.js`, `main.js`).

## Fontes de verdade — leia antes de mexer em qualquer coisa

@game/docs/design.md
@docs/ritmo-das-fases.md

Decisões de arte e de jogo vivem datadas no `design.md`; medidas e rota de fase, no
`ritmo-das-fases.md`. **Nunca re-decida o que já está datado nesses arquivos** — se discorda de
uma decisão datada, diga, não refaça. (28/11/2026: estes dois arquivos existiam aqui mas o
`CLAUDE.md` não apontava para eles, então uma sessão nova não os lia sozinha.)

O que cada documento manda:

| Arquivo | Manda em |
|---|---|
| `game/docs/design.md` | pilares, cor e sentimento de cada fase, direção de arte datada |
| `docs/ritmo-das-fases.md` | medidas do pulo, rota de cada buraco, regra dos 70%, ritmo por trecho |
| `docs/fluxo-de-polimento.md` | **como trabalhar**: os 9 passos, créditos, sons, publicação |
| `docs/guia-novas-fases.md` | o que o Pedro já reprovou e as receitas que deram certo |

## Como trabalhar
Leia antes `docs/fluxo-de-polimento.md`: o fluxo aprovado (jogar com o jogador automático, analisar com fotos, propor em
pontos numerados, fazer, testar, publicar como artefato) e as regras de créditos, sons, cor por fase e publicação.

## Fases novas (4 e 5)
Antes de criar qualquer fase nova, leia `docs/guia-novas-fases.md`: as regras que o Pedro já decidiu, o que ele reprovou
(animação de papel, coisas flutuando, improviso de código no lugar de arte, desfoque para esconder arte cortada, buraco com
preto chapado), as receitas que deram certo e as armadilhas do código (`ARR` vale para as fases 2 e 3).

