// folha-contato.js — junta as capturas das fases numa folha de contato única.
//
// Por que existe: o gate mandava olhar 24 (ou 48) arquivos soltos, e por isso ninguém olhava.
// Uma imagem só, com o nome de cada quadro escrito em cima, custa uma olhada — e é a olhada que
// o Pedro dá quando eu digo "pronto". Ver a fase é o controle de qualidade que faltava: até
// 28/11/2026 a única evidência visual do projeto era a tela de título, em qualidade 0.
//
// Decodifica e desenha num canvas do Chromium (mesmo caminho do comparar-prints.js): sem
// dependência nova, roda igual no Windows, no macOS e no Linux.
//
// Uso: node game/tests/folha-contato.js <pasta-com-png> <saida.png> [colunas]
const { chromium } = require('playwright');
const fs = require('fs'), path = require('path');

const [ENTRADA, SAIDA, COLS] = process.argv.slice(2);
if (!ENTRADA || !SAIDA) {
  console.error('uso: node game/tests/folha-contato.js <pasta-com-png> <saida.png> [colunas]');
  process.exit(2);
}
if (!fs.existsSync(ENTRADA)) { console.error('não existe: ' + ENTRADA); process.exit(2); }

const COLUNAS = parseInt(COLS || '4', 10);
const LARG = 480;                       // largura de cada miniatura na folha
const FAIXA = 26;                       // altura da tarja com o nome do quadro

const arquivos = fs.readdirSync(ENTRADA).filter(f => f.endsWith('.png')).sort();
if (!arquivos.length) { console.error('nenhum .png em ' + ENTRADA); process.exit(2); }

const quadros = arquivos.map(f => ({
  nome: f.replace(/\.png$/, ''),
  uri: 'data:image/png;base64,' + fs.readFileSync(path.join(ENTRADA, f)).toString('base64'),
}));

(async () => {
  const navegador = await chromium.launch();
  const pg = await navegador.newPage();

  const b64 = await pg.evaluate(async ({ quadros, COLUNAS, LARG, FAIXA }) => {
    const carregar = uri => new Promise((ok, erro) => {
      const im = new Image(); im.onload = () => ok(im); im.onerror = () => erro(new Error('imagem inválida')); im.src = uri;
    });
    const imagens = await Promise.all(quadros.map(q => carregar(q.uri)));

    // todas as capturas do jogo têm a mesma proporção; a primeira define a altura da célula
    const prop = imagens[0].height / imagens[0].width;
    const celW = LARG, celH = Math.round(LARG * prop) + FAIXA;
    const linhas = Math.ceil(imagens.length / COLUNAS);

    const cv = document.createElement('canvas');
    cv.width = celW * COLUNAS; cv.height = celH * linhas;
    const x = cv.getContext('2d');
    x.fillStyle = '#15161a'; x.fillRect(0, 0, cv.width, cv.height);

    imagens.forEach((im, i) => {
      const cx = (i % COLUNAS) * celW, cy = Math.floor(i / COLUNAS) * celH;
      x.drawImage(im, cx, cy + FAIXA, celW, celH - FAIXA);
      x.fillStyle = '#0b0c0f'; x.fillRect(cx, cy, celW, FAIXA);
      x.fillStyle = '#9fffe0'; x.font = '15px monospace'; x.textBaseline = 'middle';
      x.fillText(quadros[i].nome, cx + 10, cy + FAIXA / 2);
      x.strokeStyle = '#2a2d35'; x.lineWidth = 1; x.strokeRect(cx + 0.5, cy + 0.5, celW - 1, celH - 1);
    });
    return cv.toDataURL('image/png').split(',')[1];
  }, { quadros, COLUNAS, LARG, FAIXA });

  await navegador.close();
  fs.mkdirSync(path.dirname(path.resolve(SAIDA)), { recursive: true });
  fs.writeFileSync(SAIDA, Buffer.from(b64, 'base64'));
  const kb = Math.round(fs.statSync(SAIDA).size / 1024);
  console.log(`folha de contato: ${quadros.length} quadros, ${kb} KB  ${SAIDA}`);
})().catch(e => { console.error('folha-contato.js quebrou: ' + e.message); process.exit(2); });
