// Fase 1: o pombo do rasante (ensaio da investida do Furtão) e o prêmio por pisar nos pombos.
// 1) parado no caminho dele, o rasante machuca; 2) pulando quando ele chega perto, passa por cima sem dano;
// 3) pisar num pombo solta 3 biscoitos que voam até o Timtim.
const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  let ok = 0, falhas = 0; const conf = (c, msg) => { if (c) { ok++; console.log('ok', msg); } else { falhas++; console.log('FALHA', msg); } };
  const abre = async () => { const pg = await b.newPage({ viewport: { width: 640, height: 360 } }); pg.on('pageerror', e => console.log('ERRO', e.message));
    await pg.goto(`http://localhost:8765/?fase=1&q=0&r=r${Date.now()}`);
    await pg.waitForFunction(() => window.__tintim && __tintim.R.ready && __tintim.state === 'title', null, { timeout: 120000, polling: 100 });
    await pg.evaluate(() => TT.start()); await pg.waitForFunction(() => __tintim.state === 'play' && !__tintim.S.cine, null, { timeout: 40000, polling: 100 }); return pg; };
  const ate = (pg, fn, ms = 20000) => pg.waitForFunction(fn, null, { timeout: ms, polling: 50 }).then(() => true, () => false);

  // 1 e 2: o rasante
  for (const pula of [false, true]) {
    const pg = await abre();
    await pg.evaluate(pula => { const S = __tintim.S, p = S.player; p.x = 8760; p.y = TT.C.GROUND - p.h; p.vx = 0; p.vy = 0; p.inv = 0; p.hp = 3; S.hpLost = 0; S.cam.x = 8760 - 380;
      window.__st = []; const e = S.enemies.find(q => q.swoop); const u = TT.update;
      TT.update = dt => { const st = e.st; if (window.__st[window.__st.length - 1] !== st) window.__st.push(st);
        if (pula && st === 'rasante' && p.onGround && e.x - (p.x + p.w) < 150 && e.x > p.x) { TT.input.jumpPressed = true; TT.input.jump = true; }
        if (p.vy > 0) TT.input.jump = false; u(dt); }; }, pula);
    // anda até o pombo avisar e depois espera parado (como quem não sabe o que fazer)
    await pg.evaluate(() => { TT.input.right = true; }); await ate(pg, () => __tintim.S.enemies.find(q => q.swoop).st !== 'pousado');
    await pg.evaluate(() => { TT.input.right = false; });
    await ate(pg, () => ['foi'].includes(__tintim.S.enemies.find(q => q.swoop).st) || __tintim.S.hpLost > 0, 8000); await pg.waitForTimeout(400);
    const r = await pg.evaluate(() => ({ st: window.__st, perdeu: __tintim.S.hpLost }));
    conf(r.st.join('>').startsWith('pousado>aviso>rasante'), `o pombo pousado avisa e depois dá o rasante (${r.st.join(' > ')})`);
    if (pula) conf(r.perdeu === 0, 'pulando quando ele chega, o Timtim passa por cima sem dano');
    else conf(r.perdeu > 0, 'parado no caminho, o rasante machuca');
    await pg.close();
  }
  // 3: o prêmio
  { const pg = await abre();
    const antes = await pg.evaluate(() => { const S = __tintim.S, p = S.player, e = S.enemies[0]; e.x = 2290; e.a = 2280; e.dir = 1; /* num trecho sem biscoito nenhum por perto */ p.x = e.x - 8; p.y = e.y - p.h - 40; p.vy = 300; p.inv = 0; return S.cookies; });
    await ate(pg, () => !__tintim.S.enemies[0].alive, 3000);
    const pisou = await pg.evaluate(() => !__tintim.S.enemies[0].alive);
    conf(pisou, 'pisou no pombo');
    await ate(pg, () => __tintim.S.loot.length === 0, 4000);
    const depois = await pg.evaluate(() => __tintim.S.cookies);
    conf(depois - antes === 3, `pisar no pombo dá 3 biscoitos (ganhou ${depois - antes})`);
    const tot = await pg.evaluate(() => __tintim.S.totalCookies);
    conf(tot > 100, `os biscoitos dos pombos entram no total da fase (${tot})`);
    await pg.close(); }
  console.log(`\n${ok} ok, ${falhas} falhas`); await b.close(); process.exit(falhas ? 1 : 0);
})();
