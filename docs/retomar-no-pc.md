# Retomar no PC do Pedro — estado em 29/11/2026

## O que foi feito em 29/11 (commit `e206275`, já no GitHub)

1. **A folha de contato parou de fotografar através do cartão.** Causa achada: o cartão de
   abertura não é desenhado pelo jogo, é HTML (`#bossCard`), e quem o tira da tela é o evento
   `cineEnd`, que só sai quando o relógio termina os 3,6 s de `S.cine`. O `capturar-fases.js`
   zerava `S.cine` à mão, então `cineEnd` nunca acontecia. A fase 1 saía limpa porque esse cartão
   só existe de `FASE >= 2`. **Agora o script também reprova se o cartão estiver na tela na hora de
   fotografar** — visto falhar na versão antiga.
2. **O vão da tela 3 da fase 2 ficou com 540 px, por decisão escrita** (saída (b), escolhida pelo
   Pedro em 29/11): ali o pulo simples + planar é a rota de raspão e a folgada é o pulo duplo +
   planar. O `ensaio-arraial.js` passou a apertar o pulo **dentro da página**, 24 px depois da
   beirada; seis corridas, seis vezes passou. Acabou a falha 1 em 4.
3. **Ferramenta nova `game/ferramentas/fotos_intro.js`**: fotografa e mede os três cards de
   introdução pelo caminho do mapa.
4. **Artefato republicado** (versão 71): só mudaram `index.html` e `src/game.js` — era o trabalho de
   28/11 (Furtão) que a sessão na nuvem nunca publicou. As 301 peças de arte já estavam lá,
   idênticas byte a byte.

Prova completa de 29/11: **14 testes, zero falha**; as duas folhas conferidas, limpas.

## Próxima etapa: os cards de introdução — análise pronta, decisão do Pedro

Medido com `fotos_intro.js` (fotos em `production/intro` e `production/intro-celular`):

- **Narração e tempo de leitura: estão certos.** Card de 8,4 / 7,4 / 7,0 s; a voz entra em +1,2 s e
  dura 6,61 / 5,64 / 4,52 s, sobrando folga no fim. A última palavra aparece em 4,5 / 4,0 / 3,8 s.
  O toque pula nos três, no celular e no computador. Medido duas vezes: o card não é cortado.
- **ACHADO: a Zara está fora da ficha nos três cards.** Ela aparece como chihuahua de **pelo curto**
  (pelagem lisa, rabo sem pluma), e a regra datada diz "os dois chihuahuas de pelo comprido"
  (`fluxo-de-polimento.md`, `guia-novas-fases.md`). O Elvis está certo. O comentário do `intro.js`
  que diz "trio conferido com as fichas (25/11)" está errado quanto a ela.
- **A frase ocupa duas linhas no pergaminho**, contra a regra do Pedro de legenda sempre em uma
  linha só. O pergaminho também fica a 12 px da borda de baixo no 16:9 (não é corte, é aperto).

## Estado anterior (28/11/2026)

Escrito por uma sessão na nuvem, que roda **sem placa de vídeo**: o jogo anda a ~0,4× da
velocidade real ali, e uma prova completa leva 18 a 20 minutos. No PC do Pedro isso cai para
poucos minutos, e o Flow fica ao alcance. Por isso o trabalho passa para cá.

## Onde está

Branch **`claude/pente-fino-187`**, já no GitHub. Ele sai do `claude/three-187` (a linha com a
arte boa) e **não** do `claude/eager-tesla-k2t0ho`, que era um fork de 25/11 sem a passada de arte
de 26 a 28/11. Esse fork fica para trás de propósito.

    git fetch origin && git checkout claude/pente-fino-187

## O que já foi feito (5 commits)

| | O quê |
|---|---|
| 1 | **Aparelhagem de evidência portada**: `provar.js` (roda os 12 testes deste branch), `capturar-fases.js`, `folha-contato.js`, o hook `gate-evidencia.sh` |
| 2 | **`ferramentas/servidor.js` ficou portátil** — tinha `D:/Jobs/_Claude/Jogo Timtim/game` escrito no código, então fora do PC respondia 404 e o jogador automático não rodava em lugar nenhum |
| 3 | **Testes medem em tempo de jogo, não de parede** — era a causa das duas falhas que o `fluxo-de-polimento.md` listava como "antiga e instável conhecida", e das que só quebravam na bateria |
| 4 | **A luta do Furtão**: de 11 corações / 3 mortes para **2 corações / 0 morte**. Teste novo `furtao-pound.js`, visto falhar antes |
| 5 | **`production/evidencia/` saiu do git** (eram 88 MB de prints regeráveis) e o `CLAUDE.md` passou a apontar `design.md` e `ritmo-das-fases.md` |

## O que estava aberto — o Pedro mandou executar em 28/11/2026

Os quatro primeiros pontos eram decisão dele (medida e rota de fase, e o jeito do chefão escolher).
Ele respondeu "pode executar como preferir". Feito:

1. **A dificuldade da luta do Furtão era sorteada** → virou **saquinho embaralhado**. Os ataques
   saem um por vez até o saquinho esvaziar, então em cada rodada de três o salto (o ataque caro)
   sai exatamente uma vez — nunca nenhuma, nunca duas. Nenhum ataque foi mexido: só a ordem. Quem
   joga continua sem prever o próximo. Teste novo `game/tests/furtao-saquinho.js`, visto falhar na
   versão antiga. Detalhe e lição de método em `docs/fluxo-de-polimento.md`.
2. **A tábua de 8040 (fase 1) a menos de 20 px do topo do pulo** → desceu de 152 para 130 px de
   altura, com os biscoitos de cima (y 250 → 272), igual às quatro de 25/11. Folga de 10 para 32 px.
3. **O buraco de 8000–8200 a "78% do alcance"** → o número estava medido com outra régua: 78% é
   `200 ÷ 257` feito à mão, e a regra da casa (o `metricas.js`) desconta o corpo do Timtim, dando
   56%. A marginalidade que o teste sentia era a tábua de 8040, não a largura do vão; resolvida
   pelo ponto 2, com `alcance-fase1.js` passando três corridas seguidas sempre pela tábua do meio.
   **O buraco ficou com 200 px**: estreitar para 170 deixaria 25 px de cada lado de uma tábua de
   120, e a tábua viraria tampa. A conta dos 70% está agora escrita no `ritmo-das-fases.md`.
4. **O `ritmo-das-fases.md` desatualizado sobre a fase 3** → **o teste aprendeu o redemoinho e a
   fase não encolheu.** Onde um buraco tem redemoinho dentro e o pulo não resolve, o `metricas.js`
   joga a travessia de verdade e cobra pouso com folga. O vão do trigal pousa com 399 px de folga
   (voo de 842 px desde a soltura). A rota a pulo (80%) sai como informação, não como falha.
5. **O som:** continua aberto e é do Pedro. Uma sessão de IA não ouve.

**Achado novo, em aberto (28/11):** o vão da tela 3 da fase 2 (540 px) só se atravessa do chão se o
pulo for apertado **depois** da beirada — apertando na beirada, faltam 20 px e ele cai. São 90% do
alcance do pulo simples + planar, contra os 70% da regra. O `metricas.js` não acusa porque mede
sempre o movimento mais fácil que resolve (ali, o pulo duplo + planar, a 54%). É a causa da falha
intermitente de `tests/ensaio-arraial.js`, reproduzida 1 vez em 4 **sem mudança nenhuma no jogo**.
Não foi mexido: a largura de 540 px é decisão datada de 25/11 (desceu de 630 porque "faltavam
50 px"). As três saídas estão no fim do `docs/ritmo-das-fases.md`, para o Pedro escolher.

Além disso, `metricas.js` e `furtao-saquinho.js` **entraram na prova completa** (`provar.js`, agora
14 testes). O `metricas.js` é o instrumento das regras do `ritmo-das-fases.md`, e rodava só à mão —
foi por isso que a tábua de 8040 passou 50 commits no "quase".

## Arte

Nenhuma peça faltando. Conferido em 28/11: barranco (`barranco-1a/1b`), plataformas
(`plataforma-1a/1b`), parquinho, placa e areia da arena **já são pintados do Flow**, de 26/11.

## Defeito da evidência, achado em 28/11 ao olhar as folhas

Nas folhas de contato, **as 8 fotos da fase 2 e as 8 da fase 3 saem com o cartão de título por
cima** ("O ARRAIAL / Siga as galinhas assustadas até o galinheiro.", "O QUADRO ENCANTADO / O Van
Gogh precisa da sua ajuda."). A fase 1 sai limpa. Ou seja: em duas das três fases a arte está sendo
conferida **através de um cartão**, e é exatamente o tipo de buraco por onde plataforma feia e
chefe escuro passaram por 50 commits. O `capturar-fases.js` precisa dispensar o cartão da história
antes de fotografar. Não foi mexido nesta passada para não misturar com o resto.

## Como rodar rápido (a lição cara desta sessão)

A sessão na nuvem rodou a prova completa cinco vezes. Não faça isso: depois de mexer num teste,
rode **só o teste que mudou**.

    node game/ferramentas/servidor.js &          # porta 8765, deixar rodando
    node game/tests/<o-que-mudou>.js http://localhost:8765/

A prova completa **uma vez, no fim**:

    node game/tests/provar.js

Ela roda os 12 testes, fotografa as 3 fases nos dois viewports em qualidade cheia e escreve
`production/evidencia/folha-desktop.png` e `folha-celular.png`. **Olhe as duas folhas antes de
dizer que está pronto** — até 28/11 a única evidência visual do projeto era a tela de título em
`?q=0`, com a direção de arte desligada no botão, e foi assim que plataforma feia e chefe escuro
passaram por 50 commits.

Para a análise de verdade, o jogador automático (passo 1 do `fluxo-de-polimento.md`):

    node game/ferramentas/joga_fase1.js <pasta>   # idem joga_fase2 / joga_fase3

## Duas coisas que faltam no repositório

- ~~**As skills que o `CLAUDE.md` manda abrir**~~ — conferido em 28/11 no PC do Pedro:
  `platformer`, `game-feel`, `level-design`, `audio-design`, `create-game-assets` e
  `design-taste-frontend` estão todas instaladas. Pendência fechada.
- **O som.** Uma sessão de IA não ouve. Toda a mixagem precisa do ouvido do Pedro.
