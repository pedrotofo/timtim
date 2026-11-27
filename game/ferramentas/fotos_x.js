// fotografa o Timtim parado em pontos exatos (x separados por vírgula), na qualidade máxima. Fase: FASE=2 node fotos_x.js <pasta> 400,1100
const { chromium } = require('playwright'); const fs = require('fs');
(async () => { const out = process.argv[2]; fs.mkdirSync(out, { recursive: true });
const b = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
const pg = await b.newPage({ viewport: { width: 1280, height: 720 } }); const errs = [];
pg.on('pageerror', e => errs.push(e.message)); pg.on('console', m => { if (m.type() === 'error') errs.push(m.text().slice(0, 150)); }); pg.on('response', r => { if (r.status() >= 400) errs.push(r.status() + ' ' + r.url().split('/').pop()); });
const until = (fn, a, ms = 60000) => pg.waitForFunction(fn, a, { timeout: ms, polling: 120 }).then(() => true, () => false);
await pg.goto(`http://localhost:8765/?fase=${process.env.FASE || 1}&q=2&r=t${Date.now()}`); await until(() => window.__tintim && __tintim.R.ready && __tintim.state === 'title', null, 120000);
await pg.evaluate(() => TT.start()); await until(() => __tintim.state === 'play' && !__tintim.S.cine, null, 40000);
const XS = process.argv[3].split(",").map(Number); for (let t = 0; t < XS.length; t++) { const px = XS[t];
  const chao = await pg.evaluate(x => TT.C.grounds.some(([g0, gw]) => x >= g0 && x + 54 <= g0 + gw), px);
  const x = chao ? px : px + 200;
  await until(x => { const p = __tintim.player; p.x = x; p.y = TT.C.GROUND - p.h - 2; p.vx = 0; p.vy = 0; p.hp = 3; p.inv = 9999; return Math.abs(__tintim.S.cam.x - Math.max(0, x - TT.C.W * 0.4)) < 6; }, x, 90000);
  await pg.evaluate(() => { __tintim.player.inv = 0; }); await pg.waitForTimeout(150);
  const d = await pg.evaluate(() => new Promise(res => requestAnimationFrame(() => res(document.querySelector('canvas').toDataURL('image/jpeg', 0.9)))));
  fs.writeFileSync(`${out}/x${XS[t]}-${String(t + 1).padStart(2, '0')}.jpg`, Buffer.from(d.split(',')[1], 'base64')); }
console.log(errs.slice(0, 5).join(' | ') || 'sem erros'); await b.close(); })();
