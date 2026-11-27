// Abre a cópia montada para o artefato (com nomes de arquivo exatos, como num servidor de verdade) e confere:
// nenhum arquivo faltando, o Timtim visível e com imagem carregada parado e correndo, nas 3 fases.
const http = require('http'), fs = require('fs'), path = require('path'); const { chromium } = require('playwright');
const ROOT = process.argv[2], PAG = process.argv[3], FASES = (process.argv[4] || '1,2,3').split(',');
const existeExato = f => { let cur = path.parse(f).root; for (const part of f.slice(cur.length).split(path.sep)) { if (!part) continue; if (!fs.existsSync(cur) || !fs.readdirSync(cur).includes(part)) return false; cur = path.join(cur, part); } return fs.statSync(cur).isFile(); };
const T = { '.html': 'text/html', '.js': 'text/javascript', '.png': 'image/png', '.jpg': 'image/jpeg', '.webp': 'image/webp', '.mp3': 'audio/mpeg', '.mp4': 'video/mp4', '.json': 'application/json', '.webmanifest': 'application/json' };
const srv = http.createServer((q, r) => { const f = path.join(ROOT, decodeURIComponent(q.url.split('?')[0].split('#')[0])); if (!existeExato(f)) { r.writeHead(404); return r.end(); } r.writeHead(200, { 'Content-Type': T[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(r); });
srv.listen(8791, async () => { const b = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] }); let ruim = 0;
  for (const fase of FASES) { const pg = await b.newPage({ viewport: { width: 960, height: 540 } }); const falta = [], errs = [];
    pg.on('response', r => { if (r.status() >= 400) falta.push(r.status() + ' ' + r.url().replace('http://localhost:8791/', '')); }); pg.on('pageerror', e => errs.push(e.message));
    const until = (fn, ms = 20000) => pg.waitForFunction(fn, null, { timeout: ms, polling: 100 }).then(() => true, () => false);
    await pg.goto(`http://localhost:8791/${PAG}#fase${fase}`); const pronto = await until(() => window.__tintim && __tintim.R.ready && __tintim.state === 'title', 120000);
    await pg.evaluate(() => TT.start()); await until(() => __tintim.state === 'play' && !__tintim.S.cine, 40000); await pg.waitForTimeout(800);
    const olha = () => pg.evaluate(() => { const m = __tintim.R.tintimMesh, mp = m.material.map; return { nome: m.userData.name, vis: m.visible, img: !!(mp && mp.image && (mp.image.width || mp.image.naturalWidth)) }; });
    const parado = await olha(); await pg.evaluate(() => { TT.input.right = true; }); await pg.waitForTimeout(900); const correndo = await olha(); const fa = await pg.evaluate(() => TT.FASE);
    const ok = pronto && !falta.length && !errs.length && parado.img && correndo.img && correndo.nome === 'tintim-run'; if (!ok) ruim++;
    console.log(ok ? 'ok   ' : 'FALHA', 'fase', fa, JSON.stringify({ parado, correndo }), falta.slice(0, 6).join(' | '), errs.slice(0, 3).join(' | ')); await pg.close(); }
  await b.close(); srv.close(); process.exit(ruim ? 1 : 0); });
