# O que conferir jogando — pente fino, 28/11/2026

Para subir o jogo:

    npm install          (só na primeira vez)
    npx playwright install chromium   (só se for rodar os testes)
    npm run jogar

Abre em `http://localhost:8080/`. `?fase=2` e `?fase=3` entram direto numa fase.
No celular, use a vista de iPhone **deitado** nas ferramentas do navegador: é o segundo caso
obrigatório da matriz de dispositivos.

---

## Também dá para jogar sem instalar nada

O jogo foi publicado como artefato privado do Pedro em 28/11/2026:

**https://claude.ai/artifact/HoJw7KKy3FZRpF1mwYtpXq**

São 211 arquivos e 55,6 MB — o jogo inteiro, menos os testes, os documentos e as duas fichas de
referência, que não rodam. Três coisas a saber:

- **O publicador embrulha a página num esqueleto próprio**, então o `index.html` (que é um documento
  completo) vira um documento dentro do outro. Conferido medindo o arquivo publicado servido no
  lugar do original: canvas, fundo e safe-area **idênticos** nos dois viewports, sem erro de página.
  A única perda real é o `user-scalable=no` do viewport do jogo — **no celular um toque duplo pode
  dar zoom na página**.
- **É privado.** Compartilhar o link distribui junto a trilha e a locução geradas por IA, que são as
  três linhas ⚠️ em aberto do `assets/CREDITOS.md`.
- **Não tem miniatura** (arquivos demais para a captura automática). Dá para pôr uma pelo menu
  Compartilhar.

Para atualizar o artefato numa próxima sessão, publique passando essa URL — sem ela, sai um artefato
novo em outro endereço.

## Os controles

Setas ou A/D andam, **Espaço** pula (segurar no ar plana, nas fases 2 e 3), **↓** fareja.
**Esc** ou **P** pausa, e o botão ❙❙ no canto também. O jogo **pausa sozinho** ao perder o foco da
janela ou ao trocar de aba (`blur` e `visibilitychange`), então clicar fora dele já para o jogo.
O ♪ ao lado tira o som.

## As dez coisas que mudaram, e onde olhar

| # | Onde | O que você deve ver | Se estiver errado |
|---|---|---|---|
| 1 | **Fase 2, tábuas da quadrilha** (x≈4500–5900) | Elas andam parelho. **Troque de aba no meio da travessia e volte**: a tábua continua de onde estava | Antes saltava até 195 px num quadro |
| 2 | **Fase 2, x≈4200** | Uma tábua da quadrilha **sobre chão sólido**, antes do buraco. Cair dela não custa coração | A mecânica estreava dentro do buraco de 1380 px |
| 3 | **Fase 2, x≈4420** | Bandeira nova antes da quadrilha. Morrer lá volta pertinho | Voltava 2820 px |
| 4 | **Fase 3, x=2400 e x=4400** | Dois buracos de **500 px**: só se atravessam com pulo duplo **e** planando. No de 2400 o redemoinho é a rota alternativa | Antes todos os seis buracos eram de 200–250 px |
| 5 | **Fase 3, redemoinho** | Gira mais devagar (1,8 s a volta): dá tempo de mirar a soltura | Pedia 72 ms de precisão |
| 6 | **Avisos de mecânica** (fogueira, tábua, toldo, estrela, redemoinho) | O aviso chega **antes** de a coisa aparecer, com tempo de ler | Chegava com a coisa já na tela |
| 7 | **Luta do lobo-guará** | Ele não repete o mesmo ataque duas vezes seguidas, não corre colado em você, e o aviso do último coração não é relâmpago | Saíam quatro corridas seguidas, e corrida a 1 px |
| 8 | **Luta do Furtão** | Ele é **marrom**, como na abertura pintada | Era cinza-azulado |
| 9 | **Cards de abertura das fases 2 e 3** | Os dois falam do Furtão: é uma história só | Pareciam três aventuras soltas |
| 10 | **Fim da fase 3** | O card de vitória termina com o fecho: três brinquedos de volta, o resto com o Furtão, e a turma sabe o caminho do covil | Caía no mapa entre duas faixas "EM BREVE" |

## O que **não** mudou, e por quê

- **A crina do lobo-guará segue preta.** Clarear foi tentado e desfeito: o violeta que ela mostra na
  tela vem da sombra roxa do Arraial (decisão datada de 25/11), não do sprite — o sprite original,
  preto, também lê violeta-ardósia. Ver `tools/clarear-crina.py` e o laudo.
- **A coleira de espinhos do Furtão ficou**: a abertura pintada tem coleira.
- **Itens 24 e 25** (poses repetidas do chefe, props na zona de leitura): medidos, não mexidos. São
  decisão de direção de arte, e a tentativa errada esconde o Timtim no celular.

## As perguntas que ainda são suas

1. O **Corvo-Borrão** não exige a ação que a fase 3 ensina. Põe um redemoinho na arena, ou a fase 3
   passa a ser a fase do planar?
2. O **pico da fase 3** continua no meio da fase. Mover pede conteúdo novo no último terço.
3. As três linhas ⚠️ do `CREDITOS.md` (música e voz de IA).
4. Encurtar o `arraial.mp3` de 64 para 32 compassos.
5. A **corrida do Timtim** usa altura 88; o fato não-negociável diz 82.

## Se quiser repetir as medições

    npm run provar      prova completa (smokes, relógio, chefe, evidência, métricas) — ~9 min
    npm run fases       vãos, bandeiras, custo de repetição e a curva de tensão das 3 fases
    npm run metricas    a regra dos 70%
