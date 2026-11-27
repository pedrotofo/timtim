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

## Como trabalhar
Leia antes `docs/fluxo-de-polimento.md`: o fluxo aprovado (jogar com o jogador automático, analisar com fotos, propor em
pontos numerados, fazer, testar, publicar como artefato) e as regras de créditos, sons, cor por fase e publicação.

## Fases novas (4 e 5)
Antes de criar qualquer fase nova, leia `docs/guia-novas-fases.md`: as regras que o Pedro já decidiu, o que ele reprovou
(animação de papel, coisas flutuando, improviso de código no lugar de arte, desfoque para esconder arte cortada, buraco com
preto chapado), as receitas que deram certo e as armadilhas do código (`ARR` vale para as fases 2 e 3).

