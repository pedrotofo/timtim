# Passadas: o formato que substitui o pente fino

Escrito em 28/11/2026, depois de o Pedro dizer que o jogo não ficou polido, que as fases têm
cara de IA, que a fase 1 regrediu e que peças sumiram — tudo isso **depois** de um pente fino
caro, que fechou 26 itens e terminou verde.

Ele estava certo nos três pontos. Este documento é sobre por que o processo não viu nada disso.

## O que deu errado

**1. A evidência não olhava o jogo.** O `provar.js` rodava o `evidencia.js`, que abre o jogo em
`?q=0` e fotografa a **tela de título**. `q=0` é o nível de emergência: desliga sombra,
profundidade de campo, bloom, névoa e os fachos (`R.setQuality`, `render3d.js`). Por cerca de 50
commits, a única prova visual do projeto foi uma imagem de capa com a direção de arte desligada
no botão. Todo "conferido nos dois viewports" dizia respeito à capa.

**2. Quem julgava arte não via pixel.** O `art-director`, o `level-designer` e o `ux-designer`
não têm Bash, por decisão do `CLAUDE.md`. Eles leem documento e escrevem documento. O
`capturar-fases.js` foi escrito justamente para alimentá-los com imagem — e nunca foi ligado ao
gate, então na prática ninguém olhou as fases.

**3. O formato premiava fechar item, não melhorar a tela.** Uma lista de 26 achados, cada um com
conserto de uma a três linhas, é fácil de tocar e dá sensação de progresso. Mas nenhum dos 26
itens era "a fase 1 tem duas fidelidades na mesma tela" — que é o problema real, vale por vinte
itens e não cabe em três linhas.

**4. Decisão datada some em refação.** A regra de gerar imagem no Google Flow (sem gastar
crédito) estava no `CLAUDE.md` desde 21/11 e foi apagada em 25/11, quando o `CLAUDE.md` do
estúdio de agentes substituiu o arquivo inteiro. Em 28/11 ela foi quebrada por desconhecimento.
É o mesmo mecanismo que fez `poste.png`, `banco.png` e `hera.png` — arte pintada, aprovada —
saírem do repo em 24/11 sem ninguém notar.

## O formato

Uma **passada** tem um assunto só, e termina numa imagem que o Pedro aprova ou reprova.

1. **Assunto, não lista.** "A camada que se pisa na fase 1", não "26 achados". Se o assunto não
   couber numa frase, são duas passadas.
2. **Antes.** Capturar a folha de contato antes de mexer (`node game/tests/provar.js` já gera
   `production/evidencia/folha-desktop.png` e `folha-celular.png`). Guardar.
3. **Mexer.**
4. **Depois.** Capturar de novo, e apresentar **antes e depois lado a lado**, não um print
   isolado. Um print isolado não mostra regressão; um par mostra.
5. **O Pedro julga a imagem.** Não o texto do commit, não a lista de itens fechados. Se ele
   reprova, a passada não acabou.
6. **O que não se vê na imagem não entra na passada.** Conserto de física, de relógio, de teste:
   vai em commit próprio, com o teste que prova, não misturado com arte.

## Regras que vieram das três coisas acima

- **Evidência é o jogo rodando, em qualidade cheia, por dentro.** O gate agora fotografa as 3
  fases em 8 pontos, nos dois viewports obrigatórios, em `?q=2`, e junta tudo em duas folhas de
  contato. Nenhuma captura em `q=0` conta como evidência visual de arte. `q=0` continua certo
  para teste de lógica, onde o que importa é velocidade.
- **Olhar antes de dizer pronto.** A folha de contato existe para custar uma olhada. Se eu digo
  "pronto" sem ter olhado, o gate passou mas o processo não.
- **Uma decisão datada não se re-decide, e também não se apaga.** Quando um arquivo de regra for
  substituído, o que sai tem de ser listado no commit. O `CLAUDE.md` já manda não re-decidir o
  que está datado; isto é a outra metade.
- **Arte apagada se procura antes de gerar.** `git log --diff-filter=D --name-only -- 'game/assets/*'`
  custa um segundo e teria devolvido `poste.png`, `banco.png` e `hera.png` sem gerar nada.
- **Antes de gerar imagem, ler a regra de ferramenta no `CLAUDE.md`.** Flow não gasta crédito;
  Artlist, OpenArt e Higgsfield gastam e pedem o "pode" do Pedro.

## O que uma passada entrega

- O par antes/depois, nas duas telas.
- Uma frase dizendo o que mudou e o que **não** mudou.
- O que ficou aberto, nomeado. "Falta o barranco" é melhor que silêncio.

## Passadas feitas

| Data | Assunto | Resultado |
|---|---|---|
| 28/11/2026 | O gate passa a olhar as fases | Feito: `provar.js` fotografa as 3 fases nos 2 viewports em `q=2` e gera as folhas de contato |
| 28/11/2026 | A camada que se pisa na fase 1 | Parcial: chão, topo das lajes e parede dos buracos viraram arte pintada; poste e banco pintados recuperados do git. Falta o barranco e a laje como peça (prompts em `design/art/prompts-flow-fase1.md`) |
