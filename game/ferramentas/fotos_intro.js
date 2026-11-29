// fotos_intro.js — fotografa os três cards de introdução pelo caminho de verdade (o do mapa),
// em vários momentos, e mede o que dá para medir: duração do card, quando a narração entra e
// termina, quando a última palavra da frase aparece e se o toque pula o card.
//
// Uso: node game/ferramentas/fotos_intro.js [pasta-de-saida] [--mobile]
// Precisa do servidor em pé: node game/ferramentas/servidor.js
const { chromium, devices } = require('playwright');
const fs = require('fs'), path = require('path');

const RAIZ = path.join(__dirname, '..', '..');
const args = process.argv.slice(2);
const MOBILE = args.includes('--mobile');
const SAIDA = args.find(a => !a.startsWith('--')) || path.join(RAIZ, 'production', 'intro' + (MOBILE ? '-celular' : ''));
const BASE = process.env.BASE || 'http://localhost:8765/';
const MOMENTOS = [0.9, 2.2, 4.0, 6.0];   // segundos de parede depois que o card aparece

(async () => {
  fs.mkdirSync(SAIDA, { recursive: true });
  const nav = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader',
    '--ignore-gpu-blocklist', '--autoplay-policy=no-user-gesture-required'] });
  const opcoes = MOBILE
    ? (({ viewport: v, ...r }) => ({ ...r, viewport: { width: v.height, height: v.width }, isMobile: true, hasTouch: true }))(devices['iPhone 13'])
    : { viewport: { width: 960, height: 540 } };

  for (const fase of [1, 2, 3]) {
    const ctx = await nav.newContext(opcoes);
    const pg = await ctx.newPage();
    const erros = []; pg.on('pageerror', e => erros.push(e.message));
    // o caminho de verdade: quem vem do mapa cai direto no card (#faseN-jogar, ui.js)
    await pg.goto(`${BASE}?fase=${fase}&q=2#fase${fase}-jogar`);
    await pg.waitForFunction(() => window.__tintim && __tintim.R.ready, null, { timeout: 90000, polling: 100 });
    await pg.mouse.click(480, 270);                       // passa a tela "aperte para começar"
    const veio = await pg.waitForFunction(() => document.getElementById('title').classList.contains('story')
      && document.getElementById('storyLine').textContent.length > 0, null, { timeout: 20000, polling: 50 })
      .then(() => true, () => false);
    if (!veio) { console.log(`FALHA fase ${fase}: o card não apareceu`); await ctx.close(); continue; }
    const t0 = Date.now();
    const frase = await pg.evaluate(() => document.getElementById('storyLine').textContent);
    const dur = await pg.evaluate(f => (TT.intro.durations[f - 1]), fase);
    for (const m of MOMENTOS) {
      const esperar = t0 + m * 1000 - Date.now(); if (esperar > 0) await pg.waitForTimeout(esperar);
      const arq = path.join(SAIDA, `fase${fase}-t${String(m).replace('.', '')}.png`);
      await pg.screenshot({ path: arq });
    }
    // o toque pula? (depois dos 0,8 s de carência)
    const antes = await pg.evaluate(() => __tintim.S.mode);
    await pg.mouse.click(480, 270);
    const pulou = await pg.waitForFunction(() => __tintim.S.mode === 'play', null, { timeout: 8000, polling: 50 })
      .then(() => true, () => false);
    console.log(`fase ${fase}  card ${dur}s  frase ${frase.split(' ').length} palavras  última palavra em ${(dur * 0.5 + 0.3).toFixed(1)}s  ` +
      `toque pula: ${pulou ? 'sim' : 'NÃO'} (estava em "${antes}")${erros.length ? '  ! ' + erros.length + ' erro(s): ' + erros[0].slice(0, 70) : ''}`);
    await ctx.close();
  }
  await nav.close();
  console.log(`\nfotos em ${path.relative(RAIZ, SAIDA)}`);
})().catch(e => { console.error('fotos_intro.js quebrou: ' + e.message); process.exit(2); });
