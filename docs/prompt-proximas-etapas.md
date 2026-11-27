# Prompt para as próximas etapas do polimento

Ordem: fase 2 (Arraial) → fase 3 (Quadro do Van Gogh) → mapa-múndi → **cards de introdução** → fases 4 e 5. Uma de cada vez.

**Situação em 27/11/2026:** fases 1, 2 e 3, mapa e capa aprovados. Próximo: cards de introdução. Para criar as fases 4 e 5,
ler também `docs/guia-novas-fases.md` (tudo o que o Pedro aprovou e reprovou até aqui).
Depois de cada aprovação do Pedro, trocar a etapa no prompt abaixo e começar uma sessão nova (ou dar /clear).

Copie e cole o bloco abaixo, trocando `[ETAPA]` pela etapa da vez.

---

```
Vamos polir o [ETAPA] do jogo Timtim com o mesmo critério da fase 1.

Antes de tudo, leia o arquivo docs/fluxo-de-polimento.md: ele tem o jeito de trabalhar que eu aprovei, as regras
(só artefato, nunca Cloudflare; Flow liberado pelo Chrome, o resto só com meu ok; sons só do Artlist), as ferramentas
em game/ferramentas/ e tudo o que foi feito na fase 1. Leia também game/docs/design.md, game/docs/plano-fases.md e a
parte do código que cuida do [ETAPA].

Pense como um diretor de jogo sênior da Moon Studios. Critério alto, nada de improviso.

1. Teste o [ETAPA] de ponta a ponta do jeito certo para ele (numa fase: jogando inteira com um jogador automático
   adaptado do joga_fase1.js; no mapa e nos cards: abrindo, navegando e fotografando cada estado).
2. Analise com fotos: a arte (o que ainda é desenho de código, o que se repete, cores que confundem, o que fica
   escondido), a curva de aprendizado / clareza para o jogador, e defeitos de jogo.
3. Me mande o relatório com os pontos numerados e espere eu escolher.
4. Faça o que eu aprovar, conferindo em fotos de verdade, com teste novo para cada mecânica nova, a bateria inteira
   de testes e o jogo jogado de novo.
5. Registre (CREDITOS.md, git) e publique no artefato do jogo inteiro, conferindo antes com o confere_pub.js.
6. Me mande antes e depois e pergunte se aprovo para seguirmos para a próxima etapa.
```

---

## O que olhar em cada etapa (pistas para começar)

- **Fase 2, o Arraial (laranja, festa junina):** a mecânica nova é planar com a bandana. Conferir se a fase ensaia o que o
  chefão (lobo-guará) cobra: planar no ar quente das fogueiras e descer na crina, desviar do bote (marca no chão) e da
  corrida, o latido que apaga as fogueiras. Ver a repetição do fundo, a arte das tábuas da quadrilha, das barracas, da
  arena do galinheiro. Testes que já existem: `smoke-arraial.js` (tem a falha antiga e instável do planar: resolver ou
  tornar o teste estável).
- **Fase 3, o Quadro Encantado (Van Gogh):** corvos no lugar dos pombos, chefão Corvo-Borrão, cartas ao Theo, tubos de
  tinta. Conferir a curva, a clareza do que é perigo num cenário pintado e cheio de cor, e o ensaio dos golpes do chefão.
  Teste: `smoke-quadro.js`.
- **Mapa-múndi** (`game/src/mapa.js`, `game/mapa.html`): ilha em pixel art 16-bit com o caminho de fase em fase. Conferir a
  leitura (onde estou, para onde vou, o que está trancado), a animação do Timtim andando, as fases "breves" (Quintal da
  Vizinha e Covil do Furtão), o toque no celular.
- **Cards de introdução** (`game/src/intro.js`, `game/src/ui.js`): um quadro pintado por fase com zoom lento, pergaminho e
  frase, narração do Pedro (`assets/voice/intro-faseN.mp3`). Conferir se o trio (Timtim, Zara, Elvis) bate com as fichas,
  o tempo de leitura, o toque que pula, e a coerência de estilo entre os três cards.
