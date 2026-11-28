# Prompts do Flow — a arte que falta na fase 1

**Para quem roda no PC do Pedro** (Claude Desktop ou `claude remote-control`, com o Chrome aberto
e a extensão Claude in Chrome conectada): gere cada peça abaixo no `flow.google.com` com
**Nano Banana Pro**, salve no caminho indicado e confira pelo critério de aceite.

Numa sessão na nuvem não há como gerar: ver a regra de geração de arte no `CLAUDE.md`.

**Método (tirado da sessão de 24-27/11, que gerou os fundos, props e móveis):** gerar no Flow com
**Nano Banana 2.1**, pedindo **fundo magenta liso** (não "transparent background": o Flow entrega
melhor assim), e recortar depois com o `recorta_obj.py`. Os originais ficam em `arte-flow/`, fora
do git. Custo: 0 créditos.

> `docs/guia-novas-fases.md` e `tools/recorta_obj.py` têm o passo a passo e o recorte, **existem
> só no clone local do Pedro** — não estão em nenhum commit deste repositório. Vale commitar os
> dois na próxima sessão no PC.

## Por que estas peças

Em 24/11/2026 a passada "versão 3.0" trocou cenário desenhado por código por arte pintada —
mas **só nas fases 2 e 3**. A fase 1 ficou com a camada que se pisa desenhada em canvas,
embaixo de um fundo pintado. Duas fidelidades na mesma tela: é isso que dá a cara de colagem,
não a cor nem a luz.

Em 28/11 o chão, o topo das lajes e a parede dos buracos da fase 1 passaram a usar textura
pintada (`tex/grama-noite.jpg`, `tex/musgo.jpg`, `tex/pedra-azul.jpg`). Faltam as duas peças
abaixo, que são **recorte**, não textura que repete.

## Regras que valem para as três (não re-decidir)

- Fase 1 é **azul**: noite soturna, "cara de pântano". Paleta azul-petróleo, musgo ciano-menta,
  magenta só como acento pontual. (`game/docs/design.md`)
- Linguagem visual de **Ori**: silhueta primeiro, luz depois; pintado, nunca PBR.
- **Onde se pisa é reto e angular.** A aresta de cima é reta e horizontal, sem exceção —
  a curva orgânica fica para raiz, galho e samambaia. (`design/art/art-bible.md`, Seção 3)
- Sem personagem, sem texto, sem logo, sem moldura.

---

## 1. `game/assets/props/barranco.png` — a ponta do buraco (prioridade)

É a peça que falta há mais tempo: hoje a boca do buraco termina numa parede de pedra e numa
franja de capim desenhada em código.

> Hand-painted cutaway of the edge of a pit in a nocturnal swamp forest floor, seen straight on
> from the side. The top edge is **perfectly straight and horizontal** — a clean flat line of
> ground. Below that line, a ragged vertical bank of dark wet earth and petrol-blue stone, with
> torn roots, hanging tendrils and a few clumps of damp moss trailing down and thinning out
> toward the bottom. A thin rim of cold cyan moonlight catches the top edge and the nearest
> roots; everything deeper is near-black. Palette strictly deep blue-teal (#1b3f4a to #07161d)
> with cyan-mint moss accents. Stylised painterly game art in the visual language of Ori and the
> Blind Forest. **Flat solid magenta background (#FF00FF)** for cutout, no ground plane behind
> it, no characters, no text, no frame. Vertical composition.

- **Formato:** gerar com fundo magenta, recortar com `recorta_obj.py` e salvar PNG com alfa,
  retrato, por volta de 512×768.
- **Aceite:** a borda de cima tem de ser uma linha reta — se vier arredondada ou em cunha, não
  serve: ela é a informação de onde se pisa. As raízes podem passar da linha para baixo, nunca
  para cima.

## 2. `game/assets/props/laje.png` — a laje como peça inteira (opcional, alto ganho)

Hoje a plataforma é uma caixa com textura em cima. Vista quase de perfil pela câmera, ela lê
chapada. Uma laje pintada como peça resolve de vez.

> Hand-painted single floating stone slab for a 2.5D platformer, seen straight on from slightly
> below. The top surface is a **perfectly straight horizontal line** and reads as a flat walkable
> ledge, lit by a thin rim of cold cyan-mint light along its front edge. The slab body is dark
> wet petrol-blue rock, chunky and angular, slightly wider at the top than the bottom. Patches of
> glowing cyan moss cling to the top edge and spill a little over the front face; a few thin
> roots and tendrils hang from the underside. Palette strictly deep blue-teal (#1b3f4a to
> #07161d) with cyan-mint moss. Stylised painterly game art in the visual language of Ori and the
> Blind Forest. **Flat solid magenta background (#FF00FF)** for cutout, no characters, no text,
> no frame, no cast shadow. Wide horizontal composition.

- **Formato:** gerar com fundo magenta, recortar com `recorta_obj.py` e salvar PNG com alfa,
  paisagem, por volta de 768×256.
- **Aceite:** o topo reto e horizontal; a peça tem de funcionar esticada em larguras diferentes
  (as lajes do jogo vão de ~130 a ~260 px), então nada de detalhe forte no meio que denuncie o
  esticão — detalhe nas pontas e na aresta de cima.

## 3. `hera.png` — **não precisa do Flow**

A hera pintada existe no git (apagada em `24f0061`). Recupera-se com:

    git show 24f0061^:game/assets/props/hera.png > game/assets/props/hera.png

Proporção 426/200. Era usada pendurada na borda da tábua (`AR2.hera`).

---

## Depois de gerar

1. Salvar nos caminhos acima.
2. `node game/tests/provar.js` — a prova agora fotografa as 3 fases nos dois viewports e escreve
   `production/evidencia/folha-desktop.png` e `folha-celular.png`.
3. Olhar a folha de contato antes de dizer que está pronto. Esse é o ponto: até 28/11/2026 a
   única evidência visual do projeto era a tela de título, em `?q=0` — com a direção de arte
   desligada no botão.
