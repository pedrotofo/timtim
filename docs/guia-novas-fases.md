# Guia para criar as fases 4 e 5 do Timtim

Escrito em 27/11/2026, depois de polir as fases 1, 2 e 3, o mapa e a capa com o Pedro. Junta tudo o que ele aprovou e tudo
o que ele reprovou, para a fase 4 (**O Quintal da Vizinha**) e a fase 5 (**O Covil do Furtão**) já nascerem no nível das outras.
No mapa elas já existem como "EM BREVE" (`game/src/mapa.js`, `FASES`, com `breve: true`).

Leia antes, nesta ordem: `CLAUDE.md` (skills obrigatórias), `docs/fluxo-de-polimento.md` (o jeito de trabalhar e as ferramentas),
`game/docs/plano-fases.md` (a ideia de cada fase) e a memória do projeto.

---

## 1. Regras que o Pedro já decidiu (não rediscutir)

- **Uma fase = uma ação nova.** A fase ensina a ação primeiro sem perigo, depois misturada; a dificuldade sobe até a penúltima
  tela e há um respiro antes do chefão. Cada fase dura uns 2 minutos.
- **Uma cor e um sentimento por fase.** Fase 1 azul (floresta soturna), fase 2 laranja (Arraial), fase 3 o quadro do Van Gogh
  (amarelo de dia, azul de noite estrelada). Escolher a cor da 4 e da 5 com o Pedro antes de gerar arte.
- **Chefão com luta limpa.** A habilidade da fase pode ajudar, mas **nunca pode ser a única forma de acertar** (ele reprovou o
  lobo que só caía planando e o corvo que só caía lançado do redemoinho). Nada de elementos extras na arena sem perguntar
  (ele reprovou os redemoinhos na arena do corvo: "deixaram o momento do boss sujo").
- **O chefão é ensaiado antes, em pequeno.** Cada golpe dele aparece antes na fase (fase 1: o pombo do rasante; fase 2: a
  galinha choca e o espantalho; fase 3: o corvo do girassol).
- **As dicas na tela dizem a regra de verdade.** Se a regra muda, todas as falas mudam junto (sobrou "plane!" no Arraial depois
  que a regra voltou, e o Pedro achou esquisito).
- **Personagens fiéis às fichas.** O Timtim igual à ficha; a Zara é preta e branca, e o Elvis é branco (dois chihuahuas de pelo
  comprido). Conferir toda arte gerada.
- **Sons só do Artlist** (nunca Openverse). **Imagens no Flow** (Nano Banana, 0 crédito). **Vídeos no Flow** (Veo 3.1 Lite,
  10 créditos por vídeo): pedir ao Pedro antes, a não ser que ele mesmo tenha pedido o vídeo.
- **Entrega só como artefato**, nunca Cloudflare.

## 2. O que o Pedro reprovou (nunca repetir)

1. **Animação de papel.** Nunca achatar, esticar, girar ou espelhar de uma vez a imagem de um personagem. Todo movimento vem de
   vídeo do Flow cortado em quadros. Para trocar de lado, um vídeo de virada. (Ele pediu isso "várias e várias vezes".)
2. **Coisas flutuando.** Postes sobre buracos, mesas com pés que não chegam ao chão, pés de cilindro emendados embaixo de
   tábuas. Plataforma é um objeto inteiro apoiado no chão (mesa, cômoda, armário, palafitas pintadas) ou pendurado com motivo.
3. **Improviso de código no lugar de arte.** Pés de cilindro, caixas, faixas desenhadas por código ficaram "bem feias".
   Quando falta arte, gerar no Flow.
4. **Desfoque para disfarçar arte cortada.** Se a arte está cortada, refazer a arte (ex.: a cabeça do girassol inteira).
5. **Buraco com preto chapado ou linha dura.** Ver a receita do buraco abaixo.
6. **Enfeite sem função na frente do Timtim.** Enfeite fica atrás dele; se tem função (ex.: tina da pescaria), também fica atrás.
7. **Item em cima de item.** Chocolate em cima de biscoitos obriga a pegar o ruim junto. Biscoitos fazem arco por cima do perigo.
8. **Manchas escuras sem sentido no chão** (a "tinta preta" do Van Gogh saiu).

## 3. Receitas que deram certo

### O chão, visto de lado (fases 2 e 3)
- Uma passarela estreita onde se anda (`ZF = 70` em `render3d.js`) e, na frente, a **parede de terra pintada** no Flow
  (`tex/frente-chao-2.png`, `tex/frente-chao-3.png`) descendo até a borda da tela. O chão inteiro com uma textura só, sem faixas.

### O buraco (a referência é a fase 1)
- A **beirada tem a cor do piso** (barranco pintado no Flow, da mesma madeira/terra do chão).
- O **capim do fundo continua por trás do vão**, sem faixa escura no alto.
- **Dentro do vão a luz cai aos poucos**, numa cor escura da própria fase (fase 3: azul-noite `0x34406a`), sem preto chapado e
  sem linha dura. Nada de raízes ou silhuetas penduradas no alto (pareciam reflexo de água).
- Tudo que fica de pé perto do buraco passa por `naChao(x, margem)` para nunca ficar sobre o vão.

### Arte com transparência e o desfoque de profundidade
- A tela desfoca o que fica longe do plano do Timtim. Peça com transparência suave e `depthWrite: false` não marca a própria
  distância e é **desfocada como se fosse o fundo**: chamar `gravaFundura(mesh, ordem)` (e atualizar a cópia se a peça se mexe).

### Plataformas
- Objetos inteiros do Flow, de pé no chão, medidos com `recorta_obj.py`: a altura da arte põe o tampo na altura de pisar
  (`hA = topo / (vBase - vTopo)`), e a colisão cobre o tampo com 8 px de folga de cada lado. Se a proporção não fecha, gerar
  outra peça (pedir "width about 1.2 times the height") ou ajustar a largura da plataforma, nunca esticar a arte.

### Personagens animados (vídeo do Flow → jogo)
1. Quadro de início (e de fim, para fechar o laço) tirado de um vídeo que já está no jogo, num fundo **cinza liso 808080**,
   personagem pequeno no quadro, câmera parada.
2. Pedir no Flow (modo Vídeo → Frames, Veo 3.1 Lite, x2). Pedido em inglês: "2D game animation of this exact painted
   [personagem]… locked camera, always fully inside the frame with wide margin, never cropped… natural organic motion, never flat
   like paper… plain flat solid gray background (hex 808080)… no text, no other characters".
3. Conferir os quadros antes de usar: câmera que aproxima, asa saindo do quadro, sujeira branca no fundo = não usar.
4. `game/ferramentas/video_anim.py <video> <nome> [--trecho --desde s --ate s] [--caixa x0,y0,x1,y1] [--igual nome]`:
   tira o fundo, acha o laço, monta a folha (no máximo 4096 px de largura) e escreve em `anim-data.js`. **Todos os movimentos
   de um personagem na mesma caixa e escala** (`--so-caixa` para medir; usar a união), para ele não pular de lugar na troca.
   Igualar o tamanho pelo tamanho do olho. `--ref` nunca pode ser a própria animação (copiar a antiga com outro nome).
5. No `render3d.js`, cada estado toca o seu vídeo (`playAnim(m, nome, h, espelho, t, fps, deTrasParaFrente)`). Movimento de uma
   vez só = modo `trecho`, com o fps ajustado para durar o tempo do estado.
6. Teste no molde de `tests/corvo-sem-papel.js`: proporção sempre a da folha, sem giro, lado só muda pela virada.

### Mapa, estante e capa
- Fase nova no mapa: tirar `breve: true` em `mapa.js`, ligar o caminho (`ROTA`), e o presente e o brinquedo escondido dela em
  `ui.js` (`PREMIOS`, `TOYS`, `TOY_IMG`, `TOY_DA_FASE`). A estante usa os 5 nichos da pintura (`NICHO_X`).

## 4. Onde mexer no código (cuidado com as armadilhas)

- **`game.js`, linha do `const FASE`**: hoje só reconhece 1, 2 e 3. Liberar 4 e 5.
- **`render3d.js`: `const ARR = C.FASE >= 2, VG = C.FASE === 3`.** A fase 3 foi feita em cima da "espinha" do Arraial (`ARR` é
  verdadeiro na 2 e na 3). Uma fase 4 cairia dentro do Arraial: criar uma bandeira própria (ex.: `QV = C.FASE === 4`) e revisar
  cada `if (ARR …)` e `if (VG …)`. O mesmo para `animWanted` (quais animações cada fase carrega).
- `game.js`: um bloco `if (FASE === N) Object.assign(C, {...})` com chão (`grounds`), plataformas, inimigos, itens
  (`…Items()`), amigos, bilhetes, brinquedo, chefão. `render3d.js`: o cenário. `ui.js`: nome (`FASES`), frase do card
  (`STORY`), dica de controles (`hint`), textos das dicas. `main.js`: sons. `intro.js`: o card pintado e a narração.
- Publicação: `monta_pub.py` (jogo inteiro e fase 3 avulsa) e `monta_fase2.py` (fase 2 avulsa) trocam linhas exatas do
  `ui.js` e do `game.js`. Se essas linhas mudarem, atualizar os montadores. Fazer um montador igual para cada fase avulsa nova.

## 5. Testes

- Um teste por mecânica nova em `game/tests/`, **visto falhando na versão antiga** antes de confiar nele (rodar com `git stash`).
- Bateria: `inicio`, `correcoes`, `smoke`, `smoke-arraial`, `smoke-quadro`, `alcance-fase1`, `rasante-fase1`,
  `ensaio-arraial`, `ensaio-quadro`, `mapa-capa`, `corvo-sem-papel`, e os novos da fase.
- Falhas antigas e instáveis (passam ao repetir): no Arraial, "galinha da debandada tira um coração", "choca desiste",
  "vão da tela 3". Rodar de novo e sem a mudança antes de culpar o código novo.
- Um jogador automático por fase (`joga_faseN.js`, adaptado do da fase 3), que joga do começo até vencer o chefão. Se a regra
  do chefão mudar, atualizar o jogador (o da fase 3 ainda procurava redemoinhos que tinham saído).
- No teste, passar pela tela "aperte para começar" (`keyboard.press('Shift')` depois de ~800 ms): ela fica com o primeiro toque.

## 6. Publicar

- Três artefatos: jogo inteiro `28Hmm4cuZkThXb6rWehevK` (pasta `pub/game`, arquivos nos dois caminhos `game/x` e `x`), fase 2
  avulsa `K5kvJv3iSKuT3bNqFzJkrN` (`pub2/fase2`, caminhos `x`), fase 3 avulsa `U555JE2F7pgNEFFTsjWiou` (`pub3/fase3`,
  `fase3/x` e `x`). Copiar a arte nova para as pastas montadas (o montador não copia), conferir com `confere_pub.js`, publicar
  só o que mudou. Publicação nova inteira passa de 64 MB e 255 arquivos: mandar em duas partes.

## 7. Google Flow pelo Chrome (o que funcionou em 27/11)

- Projeto: `https://flow.google.com/project/fe4b97cf-eba3-4be5-b4ba-bef244ef5a1c`. Configurações no botão "Gatilho de
  configurações" (Imagem/Vídeo, formato 16:9, 4:3, 1:1, 3:4 ou 9:16, x2). **Tirar foto antes de clicar no menu**: ele muda de
  lugar. Se aparecer "Olá, Pedro!", o agente do Flow ligou sozinho: desligar no botão "Agente do Flow".
- Enviar imagem: trocar o `click` dos `input[type=file]` por um que só põe o campo na página (ver a conversa de 27/11) e usar a
  ferramenta de envio de arquivo do Chrome nele. Escolher na lista pela `ref` da opção e "Incluir no comando" pela `ref` (clique
  por coordenada já abriu o editor de imagem por engano duas vezes).
- Conferir que o campo do pedido só tem o texto novo antes de "Iniciar geração" (Enter não envia).
- Baixar imagem em tamanho cheio: trocar o fim do endereço `=s512-rw` por `=s2048`, desenhar num canvas e baixar. Baixar vídeo:
  abrir o vídeo e usar o botão de download, opção 720p. Os arquivos caem em `D:\Downloads`.
- Guardar os originais em `arte-flow/` (vídeos em `arte-flow/videos/`).
