# Fluxo de polimento do Timtim (aprovado pelo Pedro em 26/11/2026, na fase 1)

Este é o jeito de trabalhar que o Pedro aprovou ("gostei muito do critério"). Vale para a fase 2, a fase 3, o mapa-múndi
e os cards de introdução, **um de cada vez**: só se passa para o próximo quando o Pedro aprovar o atual.

## O papel

Pensar como um diretor de jogo sênior de um estúdio grande (referência de acabamento: Moon Studios, Ori). Critério alto,
nada de improviso: cada mudança é medida, fotografada e testada antes de ser entregue. Explicar tudo ao Pedro em
português simples, sem termo técnico.

## As regras que não mudam

- **Skills sempre (27/11/2026):** em todo trabalho no jogo, abrir antes `platformer`, `game-feel`, `level-design`,
  `audio-design`, `create-game-assets` e `design-taste-frontend`, as que couberem na tarefa (lista e uso em `CLAUDE.md`).

- **Entrega só como artefato** (jogo inteiro: https://claude.ai/artifact/28Hmm4cuZkThXb6rWehevK; fase 2 avulsa: https://claude.ai/artifact/K5kvJv3iSKuT3bNqFzJkrN, montada com `game/ferramentas/monta_fase2.py` depois do `monta_pub.py` e publicada em duas partes por ser grande; fase 3 avulsa: https://claude.ai/artifact/U555JE2F7pgNEFFTsjWiou). **Nunca publicar no Cloudflare.**
- **Créditos:** imagens e vídeos no **Google Flow** estão liberados (Nano Banana 2.1, x2, 0 crédito). Qualquer outro serviço
  que gaste crédito (Artlist geração, Higgsfield, OpenArt) só com o ok do Pedro antes.
- **Sons:** só do Artlist (nunca Openverse).
- **O Timtim tem que bater com a ficha dele**; Zara é preta e branca, Elvis é branco, os dois chihuahuas de pelo comprido.
- **Cada fase tem uma cor e um sentimento:** fase 1 azul (floresta soturna), fase 2 laranja (Arraial), fase 3 o quadro do Van Gogh.
- Nada de texto gerado por IA dentro da arte, a não ser que o texto saia escrito certo e seja conferido letra por letra
  (a placa PARQUINHO saiu certa; se não sair, a arte vem sem texto e o jogo escreve).

## O fluxo, passo a passo

1. **Jogar a fase inteira com o jogador automático** (`game/ferramentas/joga_fase1.js`, adaptado à fase). Ele joga como uma
   pessoa apressada: anda para a direita, pula beiradas, inimigos e obstáculos, foge do chefão e ataca na janela certa.
   Registra o tempo por tela, os danos (onde e de quê), as mortes, os biscoitos e tira uma foto a cada ~4 s.
2. **Analisar três coisas, com fotos:**
   - **Arte:** o que ainda é desenho de código, o que se repete demais, o que tem cor que confunde (ex.: enfeite da mesma
     cor do perigo), o que fica escondido atrás de outra coisa.
   - **Curva de aprendizado:** cada tela ensina uma coisa nova, primeiro sem perigo, depois misturada; a dificuldade sobe até
     a penúltima tela e há respiro antes do chefão. Medir: dano por tela, mortes no chefão, e se a fase **ensaia** o que o
     chefão cobra (cada ataque do chefão precisa ter aparecido antes, em pequeno).
   - **Defeitos de jogo:** situações em que o jogador é punido por acertar, colisões injustas, coisas inalcançáveis.
3. **Relatar ao Pedro e propor os pontos** (numerados, curtos). Esperar ele escolher.
4. **Fazer os pontos:**
   - Arte no Flow pelo Chrome (passo a passo abaixo), recortada em código, escolhida entre as duas variações olhando de perto.
   - Código com scripts de troca exata (`rep(a, b)` que exige achar o texto uma vez só) e `node --check` depois.
   - Atenção: comentário `//` no meio de uma linha engole o resto dela; usar `/* */`.
5. **Conferir em fotos de verdade** (`telas.js` para as 10 telas, `fotos_x.js` para pontos exatos) e corrigir o que destoar
   (ex.: a placa escondida atrás da plataforma, halo rosado do recorte, parquinho grande demais).
6. **Testar:**
   - Um teste novo para cada mecânica nova em `game/tests/` (ver o teste falhar na versão antiga antes de confiar nele),
     listado no `game/README.md`.
   - Rodar a bateria inteira: `inicio`, `correcoes`, `smoke`, `smoke-quadro`, `smoke-arraial`, `alcance-fase1`, `rasante-fase1`.
     Se algo falhar, rodar de novo sozinho e rodar **sem a mudança** (git stash) para saber se a falha é antiga.
     (Falha antiga e instável conhecida: no Arraial, "planando, a queda fica lenta" / "soltando o pulo".)
   - Jogar a fase inteira de novo com o jogador automático.
7. **Registrar:** `game/assets/CREDITOS.md` (cada arquivo novo: origem, ferramenta, data), commit no git com a mensagem em
   português e `Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>`.
8. **Publicar o artefato** e conferir antes: `monta_pub.py`, copiar as artes novas para `pub/game/assets/...`
   (o script não copia arte nova sozinho), `confere_pub.js <pasta absoluta> index.html 1,2,3` (o Timtim aparece parado e
   correndo nas três fases), depois publicar só os arquivos que mudaram.
9. **Mandar fotos de antes e depois** (SendUserFile) e o relatório: o que foi feito, os testes, o que não deu para conferir
   (o som, por exemplo, eu não consigo ouvir). Perguntar se aprova e segue para a próxima etapa.

## Ferramentas (em `game/ferramentas/`)

Rodar com `PATH` incluindo `/c/Program Files/nodejs` e `/c/Program Files/Python312`, e
`NODE_PATH=/c/Users/pedro/AppData/Roaming/npm/node_modules` (Playwright). O Bash da máquina não enxerga node/python sem isso.

| Arquivo | Para quê |
|---|---|
| `servidor.js` | servidor local na porta 8765 (deixar rodando em segundo plano) |
| `joga_fase1.js <pasta>` | jogador automático da fase 1, do começo ao chefão; grava `partida.json` e fotos |
| `joga_fase2.js <pasta> [checkpoint] [x0,x1]` | jogador automático do Arraial: pula beiradas segurando o pulo para planar, faz a pirueta quando não alcança, pula galinhas, debandada, espantalho e chocolate; na arena foge do bote, pula a corrida e ataca planando do ar quente. `LIMITE=60` limita o tempo; o 3º argumento grava o rastro do Timtim entre dois x |
| `joga_fase3.js <pasta>` | jogador automático do Quadro Encantado: além do que o do Arraial faz, solta do redemoinho quando o giro aponta para a frente; na arena sai de baixo das marcas, pula nas costas do corvo bicando e, do 2º coração em diante, sobe pelo redemoinho do canto e cai nas costas dele voando |
| `sonda_chefao.js` | começa no último checkpoint com o chefão quase derrotado |
| `telas.js <pasta>` | foto de cada uma das 10 telas da fase 1 em 1280×720 (demora ~7 min sem placa de vídeo) |
| `fotos_x.js <pasta> 8650,9950` | fotos com o Timtim em pontos exatos (`FASE=2` ou `FASE=3` para as outras fases) |
| `recorta_obj.py ent sai maxW maxH [luz]` | tira o fundo magenta, corta justo e mede onde fica a lanterna |
| `recorta_plat.py`, `recorta_barranco.py` | recorte de plataformas (mede a superfície onde se pisa) e barrancos dos buracos |
| `mede.py`, `zoom.py` | medir luminância e ampliar trechos das fotos |
| `monta_pub.py <pasta>` | monta a cópia do jogo para o artefato (em `<pasta>/pub`) |
| `confere_pub.js <pasta absoluta> index.html 1,2,3` | abre a cópia montada e confere se nada falta |

## Google Flow pelo Chrome (o conector do Flow está quebrado)

1. Claude in Chrome, aba nova em `https://flow.google.com/project/fe4b97cf-eba3-4be5-b4ba-bef244ef5a1c`.
2. Modo imagem, Nano Banana 2.1, x2 (0 crédito). Campo do pedido em (640,694), enviar em (1024,694). Dá para mandar vários
   pedidos seguidos.
3. Pedido em inglês, com: tipo de peça ("2D side-scrolling game prop/background layer, straight side view"),
   **"on a perfectly flat solid pure magenta background (hex FF00FF)"**, o assunto, o estilo ("painted storybook… deep teal and
   navy shadows… cohesive with a blue moonlit night forest" — trocar pela cor da fase), margem em volta, "no text, no characters".
   Fundos que se repetem: pedir margem magenta nas bordas esquerda e direita.
4. Baixar pelo ícone de download da linha (a lista muda de lugar enquanto gera: tirar foto antes de clicar). Os zips caem em
   `D:\Downloads`; extrair numa pasta nova e tirar os zips de lá.
5. Recortar com `recorta_obj.py`. Halo semitransparente pode ficar rosado do magenta: passar esses pixels para laranja.

## O que foi feito na fase 1 (25 e 26/11/2026)

- **three.js** atualizado para a r187, com a r149 de reserva para aparelhos sem WebGL2 (o iPhone no visualizador de artefatos).
- **Buracos:** barrancos pintados no Flow, fundo escuro com raízes, folhagem na frente; os passos do Timtim conferidos na beirada.
- **Plataformas, caminho de pedra, moitas, poste, banco, bandeira (checkpoint), chocolate:** tudo pintado no Flow.
- **Curva de aprendizado refeita:** cada tela ensina uma coisa (descrito no topo de `game/src/game.js`); buracos crescendo
  150→230; teste `alcance-fase1.js`.
- **Chefão (Furtão):** depois de uma pisada certa o Timtim era punido pelo contato; agora é empurrado e fica protegido 1,1 s.
- **Fundo em três trechos:** figueiras com lanternas (telas 1–4), bosque antigo com raízes aéreas (5–8), borda do parque com
  grade e portão (9–10).
- **Parquinho, placa PARQUINHO e areia da arena** pintados no Flow.
- **Flores acesas** de rosa para azul-turquesa (o rosa ficou só para o pombo, que é perigo).
- **Ensaio do chefão:** pombo pousado na placa dá um rasante rente ao chão na tela 10 (a investida do Furtão em pequeno);
  pisar num pombo solta 3 biscoitos. Teste `rasante-fase1.js`.
- **Resultado:** o jogador automático vence a fase na 1ª vida, sem dano no percurso, perdendo 2 corações no chefão
  (antes: 9 a 11 mortes no chefão).

## O que foi feito na fase 2, o Arraial (26 e 27/11/2026)

- **Defeito da queda em cadeia:** caindo num buraco, o Timtim voltava no ar e, segurando o pulo, saía planando para o mesmo
  buraco (três quedas e a morte). Agora volta de pé no chão, a 100 px da beirada, e só plana depois de pisar.
- **O vão da tela 3** passou de 630 para 540 px: do chão, pulando e planando, faltavam 50 px.
- **A dica da quadrilha** existia sem texto; agora aparece.
- **Presentes trocados:** o Elvis (invencível) vem antes da quadrilha e a Zara (ovo, planar turbinado) depois. Com o ovo antes,
  dava para atravessar as tábuas sem pisar em nenhuma.
- **Lobo-guará:** tentei exigir a queda planando do 2º coração em diante; o Pedro reprovou ("não faz sentido") e a regra voltou:
  com ele tonto, fuçando ou comendo, o pulo comum acerta em qualquer coração. Planando também acerta.
- **Ensaio do chefão na tela 7:** a galinha choca dá o bote em pequeno (aviso, marca no chão, cansa) e o espantalho só tomba
  com a descida planando vinda do ar quente.
- **Arte pintada no Flow** no lugar do desenho de código: deques sobre palafitas, barrancos de terra nos buracos, terra batida
  no caminho, peneiras da quadrilha, argola, tanque da pescaria (com bandeirinhas, para não confundir com as tinas das barracas),
  dois varais de bandeirinhas mais espaçados, barracas de milho e de quentão e o palco da quadrilha (três trechos de cenário),
  o balão junino do checkpoint (antes era a mesma tocha dos enfeites), o espantalho e a fumaça quente bem visível nas fogueiras.
- **Cores:** o bilhete (prêmio) brilhava no mesmo rosa do chocolate (perigo); agora brilha creme. A madeira escura pintada
  puxava para o roxo: recebe um toque de luz quente.
- Teste novo: `tests/ensaio-arraial.js`.

## O que foi feito na fase 3, o Quadro Encantado (27/11/2026)

- **O redemoinho, a ação da fase, não era necessário:** o jogador automático venceu entrando num só, por acaso. Agora o grande vão do
  trigal (2400 a 3400) só se atravessa saindo do redemoinho para a frente (pirueta + planar alcançam ~920 px), com aula: cair ali antes
  de aprender volta para a beirada sem perder coração, com dica. A tinta amarela (planar turbinado) veio para depois do vão.
- **Corvo-Borrão:** tentei pôr redemoinhos na arena e exigir o golpe lançado deles; o Pedro reprovou (dificultou e sujou a luta) e
  voltou como antes: pular nas costas dele quando desce para bicar. Lição: o chefão não precisa cobrar a ação nova à força.
- **Ensaio na tela 8:** o corvo do girassol gigante joga tubos de tinta com marca vermelha (os do chefão em pequeno) e só cai com o golpe
  do redemoinho.
- **Arte pintada no Flow** no lugar do código: tábuas, barrancos, caminho do trigal, cavalete do checkpoint (antes o mesmo lampião dos
  enfeites), montes de feno na arena (antes vazia) e o girassol gigante. Os redemoinhos de jogo ficaram dourados, com anel aceso.
- Teste novo: `tests/ensaio-quadro.js`. Lição do Flow pelo Chrome: o campo do pedido nem sempre limpa; pedidos seguidos podem se
  juntar num só. Mandar um por vez e conferir o campo vazio (ou recarregar a página) antes do próximo. Sem a janela visível, as fotos
  da aba falham: achar os botões pelo `find` e baixar as imagens pelo endereço delas.

## O que foi feito no mapa e na capa (27/11/2026)

O Pedro aprovou as fases 2 e 3 e pediu o mapa e a tela inicial juntos. Escolheu "todos menos o 10" (manter o mapa em pixel art).
- **Capa:** Jogar cheio, laranja e maior; Brinquedos discreto ao lado.
- **Capa ↔ mapa:** a íris fecha e abre (antes era um corte seco).
- **Mapa:** placa "▶ JOGAR" com o nome da fase em cima do Timtim parado (tocar nela começa); o trecho até a próxima fase aparece
  tracejado; o Timtim anda ~1,3 s por trecho (antes 4 a 5 s); botão "◀ VOLTAR" e "RECOMEÇAR O JOGO" como plaquinhas de madeira com o
  letreiro de pixel do mapa (`TT.mapa.textoPixel`); embaixo de cada fase, a caixinha do presente e a estrela do brinquedo escondido.
- **Brinquedos:** a pintura da casinha (`bg/shelf.jpg`) virou a estante de verdade: cada nicho é uma fase, com o presente e o escondido
  dentro e uma plaquinha embaixo; tocar num nicho mostra o que tem ou como conseguir.
- Teste novo `mapa-capa.js`. No teste, passar antes pela tela "aperte para começar": ela fica com o primeiro toque (libera o som).

## Ajustes finais das fases 2 e 3 (27/11/2026, aprovados)

- **Buracos refeitos** no molde da fase 1: chão visto de lado (passarela + parede de terra pintada), beirada da cor do piso,
  capim do fundo contínuo, vão escurecendo aos poucos (Van Gogh: azul-noite). O Pedro aprovou as fases 2 e 3.
- **Arraial:** tina da pescaria atrás do Timtim; biscoitos em arco por cima do último chocolate; fitas da argola com ponta;
  falas do chefão sem mandar planar.
- **Van Gogh:** girassóis nítidos (`gravaFundura`), sem as manchas de tinta preta, plataformas trocadas por mesa, cômoda e
  guarda-roupa pintados no Flow, de pé no chão.
- **Corvo-Borrão:** voo, virada, mergulho e pouso em vídeos do Flow (a decolagem é o pouso de trás para a frente), e nenhum
  efeito de papel (teste `corvo-sem-papel.js`).

## Situação em 27/11/2026

Aprovados: fase 1, fase 2, fase 3, mapa e capa. **Próxima etapa: os cards de introdução.** Depois: fases 4 e 5, seguindo
`docs/guia-novas-fases.md`.

