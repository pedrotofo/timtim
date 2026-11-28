// fases.js — tira do jogo, por dentro, a estrutura das três fases: vãos, bandeiras, custo de
// repetição, densidade de plataforma e de inimigo.
//
// Existe porque o `docs/level-design-document.md` é escrito em cima destes números, e número de
// documento que ninguém consegue refazer vira opinião em três semanas. O `metricas.js` mede o
// PULO (a regra dos 70%); este mede a FASE.
//
// Uso: node game/tests/fases.js [url-base] [--json]
const { chromium } = require('playwright');
const http = require('http'), fs = require('fs'), path = require('path');

const RAIZ = path.join(__dirname, '..', '..'), GAME = path.join(RAIZ, 'game');
const JSONO = process.argv.includes('--json');
const TIPO = { '.html': 'text/html', '.js': 'text/javascript', '.json': 'application/json',
  '.png': 'image/png', '.jpg': 'image/jpeg', '.webp': 'image/webp', '.mp3': 'audio/mpeg',
  '.mp4': 'video/mp4', '.webmanifest': 'application/manifest+json', '.svg': 'image/svg+xml' };

const servidor = () => http.createServer((req, res) => {
  const rel = decodeURIComponent(req.url.split('?')[0]).replace(/^\/+/, '') || 'index.html';
  const alvo = path.join(GAME, rel);
  if (!path.resolve(alvo).startsWith(path.resolve(GAME))) { res.writeHead(403).end(); return; }
  fs.readFile(alvo, (e, b) => e ? res.writeHead(404).end()
    : res.writeHead(200, { 'Content-Type': TIPO[path.extname(alvo)] || 'application/octet-stream' }).end(b));
});

(async () => {
  let srv = null, base = process.argv[2] && !process.argv[2].startsWith('--') ? process.argv[2] : null;
  if (!base) { srv = servidor(); await new Promise(ok => srv.listen(0, '127.0.0.1', ok)); base = `http://localhost:${srv.address().port}/`; }
  const nav = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  const tudo = {};
  for (const fase of [1, 2, 3]) {
    const ctx = await nav.newContext({ viewport: { width: 960, height: 540 } }), pg = await ctx.newPage();
    await pg.goto(`${base}?fase=${fase}&q=0`);
    await pg.waitForFunction(() => window.__tintim && __tintim.R.ready, null, { timeout: 60000, polling: 100 });
    tudo[fase] = await pg.evaluate(() => {
      const C = TT.C, S = TT.S, vaos = [], g = C.grounds.slice().sort((a, b) => a[0] - b[0]);
      for (let i = 0; i < g.length - 1; i++) { const fim = g[i][0] + g[i][1], ini = g[i + 1][0]; if (ini > fim) vaos.push([fim, ini, ini - fim]); }
      return { ARENA_X: C.ARENA_X, START_X: C.START_X || 200, checkpoints: C.checkpoints, vaos,
        plats: C.plats.length, movers: (C.movers || []).map(m => ({ x: m.x, w: m.w, ax: m.ax, ay: m.ay, per: m.per })),
        blinks: (C.blinks || []).map(b => b.x), swirls: (C.SWIRLS || []).map(s => s.x),
        inimigos: S.enemies.length, amigos: C.friends.map(f => f.x) };
    });
    await ctx.close();
  }
  await nav.close(); if (srv) srv.close();
  if (JSONO) { console.log(JSON.stringify(tudo, null, 1)); return; }

  for (const f of [1, 2, 3]) {
    const a = tudo[f], jog = a.ARENA_X - a.START_X, cps = [a.START_X, ...a.checkpoints].sort((x, y) => x - y);
    console.log(`\n=== FASE ${f} === ${jog} px jogáveis, ${a.checkpoints.length} bandeiras`);
    console.log('  espaçamento das bandeiras: ' + cps.slice(1).map((c, i) => c - cps[i]).join(' · '));
    let pior = 0, melhor = Infinity;
    for (const [ini, fim, larg] of a.vaos) {
      const custo = fim - Math.max(...cps.filter(c => c <= ini));
      pior = Math.max(pior, custo); melhor = Math.min(melhor, custo);
      console.log(`  vão ${ini}–${fim} (${larg} px): repetição ${custo} px`);
    }
    console.log(`  repetição: pior ${pior} px, melhor ${melhor} px — ${(pior / melhor).toFixed(1)}:1`);
    const l = a.vaos.map(v => v[2]);
    console.log(`  vãos: ${Math.min(...l)}–${Math.max(...l)} px (variação ${Math.max(...l) - Math.min(...l)})`);
    console.log(`  uma plataforma fixa a cada ${Math.round(jog / a.plats)} px · um inimigo a cada ${Math.round(jog / a.inimigos)} px`);
    if (a.movers.length) console.log('  tábuas móveis: ' + a.movers.map(m =>
      `${m.x} (${m.ax ? 'horizontal ' + m.ax : 'vertical ' + m.ay}/${m.w} = ${Math.round(100 * Math.max(m.ax, m.ay) / m.w)}%, per ${m.per.toFixed(2)}s)`).join(' · '));
  }
  console.log('\nAs regras que estes números devem cumprir estão em docs/level-design-document.md.');
})();
