# Retomar no PC do Pedro — estado em 28/11/2026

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

## O que está aberto, e é decisão do Pedro

1. **A dificuldade da luta é sorteada.** O ataque do Furtão sai de
   `pick[Math.floor(Math.random() * pick.length)]` (`updateBoss`, `game.js`), então a mesma partida
   custa 2 ou 4 corações conforme quantos `pound` caírem. Mudar como o chefão escolhe já foi
   reprovado duas vezes (lobo-guará em 26/11, Corvo-Borrão em 27/11) — por isso não foi mexido.
2. **A tábua de 8040 (fase 1) fica a menos de 20 px do topo do pulo** — o "quase" que o
   `ritmo-das-fases.md` proíbe. Quatro tábuas já desceram por isso em 25/11; esta passou.
3. **O buraco de 8000–8200 exige 78% do alcance se pulado direto** (acima dos 70% bloqueantes).
   Pela tábua de 7880 é trivial, e é a rota prevista.
4. **O `ritmo-das-fases.md` está desatualizado sobre a fase 3**: diz "nenhum salto passa de 27%",
   de 25/11, mas em 27/11 o vão do trigal virou 1000 px de propósito, para só se atravessar pelo
   redemoinho. O `metricas.js` mede 80% ali porque não conhece essa rota — é o teste que precisa
   aprender o redemoinho, não a fase que precisa encolher.
5. **Arte que ainda não existe:** nenhuma. Conferido — o barranco (`barranco-1a/1b`), as
   plataformas (`plataforma-1a/1b`), o parquinho, a placa e a areia da arena **já são pintados do
   Flow**, de 26/11.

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

- **As skills que o `CLAUDE.md` manda abrir** (`platformer`, `game-feel`, `level-design`,
  `audio-design`, `create-game-assets`) não estavam instaladas na sessão da nuvem. Conferir se
  estão no PC antes de mexer no jogo.
- **O som.** Uma sessão de IA não ouve. Toda a mixagem precisa do ouvido do Pedro.
