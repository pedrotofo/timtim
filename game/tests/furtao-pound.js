// O salto do Furtão (pound) não pode tirar coração pelo corpo dele na descida.
//
// Por que existe: em 28/11/2026 o jogador automático venceu a fase 1 com 3 mortes e 11 corações,
// contra os 2 corações registrados em 26/11 no docs/fluxo-de-polimento.md. O percurso (telas 1 a 9)
// não tirou um coração sequer: tudo acontecia na arena. Instrumentado, 100% dos corações eram
// "esbarrão no corpo do Furtão", nenhum era onda de choque, e três dos quatro aconteciam com o
// chefe em 'jump' e o Timtim DENTRO do corpo dele (distância de -59 a -90 px), no ar.
//
// O ataque 'pound' salta para a posição onde o Timtim está (b.tx = pcx, em updateBoss). Quem se
// move não escapa: o alvo é recalculado no início do salto, e na descida o corpo dele cobre quem
// estiver ali. O perigo desse ataque são as DUAS ONDAS que ele solta ao pousar — essas se leem e
// se pulam. O corpo, caindo, não dá janela de leitura nenhuma.
//
// Regra conferida aqui: com o Furtão no ar (state 'jump'), encostar no corpo dele não tira
// coração. As ondas do pouso continuam tirando, e a investida (charge) também.
//
// Uso: node game/tests/furtao-pound.js [url]
const { chromium } = require('playwright');
(async () => {
  const url = (process.argv[2] || 'http://localhost:8765/') + '?fase=1&q=0&r=fp' + Date.now();
  const b = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader',
    '--ignore-gpu-blocklist', '--autoplay-policy=no-user-gesture-required'] });
  const pg = await b.newPage({ viewport: { width: 640, height: 360 } });
  const errs = []; pg.on('pageerror', e => errs.push(e.message));
  const ev = (f, a) => pg.evaluate(f, a);
  const check = (ok, msg) => { console.log((ok ? 'ok   ' : 'FALHA') + ' ' + msg); if (!ok) process.exitCode = 1; };
  const until = (f, ms = 20000, a) => pg.waitForFunction(f, a, { timeout: ms, polling: 20 }).then(() => true, () => false);

  await pg.goto(url);
  await until(() => window.__tintim && __tintim.R.ready && __tintim.state === 'title', 120000);
  await ev(() => { TT.start(); const S = __tintim.S; S.cine = null; S.mode = 'play'; });

  // leva a luta para a última fase do chefe, que é quando o 'pound' existe (ph >= 2, hp <= 1)
  const pos = await ev(() => {
    const S = __tintim.S, C = TT.C, p = __tintim.player, B = S.boss;
    S.arena = true; S.cine = null; S.bossSeen = true; S.waves = []; S.ball = null;
    B.hp = 1; B.state = 'idle'; B.t = 0; B.cd = 99;          // ele não escolhe sozinho durante o teste
    B.x = C.ARENA_X + 400; B.y = C.GROUND - B.h; B.vx = 0; B.vy = 0;
    Object.assign(p, { x: B.x + B.w / 2 - p.w / 2, y: C.GROUND - p.h - 1, vx: 0, vy: 0,
      onGround: true, inv: 9, hp: 3, mega: 0, safeT: 0, shrugT: 0 }); // inv na preparação: entre um evaluate e o outro correm quadros com ele dentro do corpo do chefe parado, e esse esbarrão é legítimo
    return { ax: C.ARENA_X, bx: B.x, px: p.x, hp: p.hp };
  });
  check(pos.hp === 3, 'a luta começa com os três corações');

  // 1) o corpo dele caindo em cima do Timtim: força o salto e mantém o Timtim embaixo
  await ev(() => {
    const S = __tintim.S, C = TT.C, B = S.boss, p = __tintim.player;
    p.hp = 3; p.inv = 0; p.safeT = 0; p.shrugT = 0;   // a medição começa limpa aqui
    B.state = 'jump'; B.t = 0; B.tx = p.x + p.w / 2; B.vy = -1050;
    B.vx = (B.tx - (B.x + B.w / 2)) / (2 * 1050 / C.GRAV);
    window.__hp0 = p.hp;
  });
  // segura o Timtim no lugar durante toda a descida: é o pior caso, ele não tem para onde ir
  // Prende o Timtim embaixo SÓ enquanto ele está caindo ('jump'). Assim que o Furtão toca o chão,
  // solta: ficar dentro do corpo dele depois do ataque é esbarrão legítimo e deve tirar coração.
  // (Primeira versão deste teste prendia até o fim e cobrava o impossível: o coração caía com o
  //  chefe já em 'idle', o que está certo.)
  const r = await ev(() => new Promise(ok => {
    const S = __tintim.S, C = TT.C, p = __tintim.player, x0 = p.x;
    let n = 0, hpNoPouso = null, hp = p.hp; window.__q = []; const u = TT.update;
    TT.update = dt => { u(dt); n++;
      if (p.hp < hp) { window.__q.push({ estado: S.boss.state, by: Math.round(S.boss.y), bvy: Math.round(S.boss.vy), ondas: S.waves.length, pvy: Math.round(p.vy), dist: Math.round((p.x+p.w/2)-(S.boss.x+S.boss.w/2)) }); hp = p.hp; }
      if (S.boss.state === 'jump') { p.x = x0; p.y = C.GROUND - p.h - 1; p.vx = 0; p.vy = 0; }
      else if (hpNoPouso === null && n > 2) { hpNoPouso = p.hp; TT.update = u; ok({ hpNoPouso, estado: S.boss.state, passos: n }); }
      if (n > 900) { TT.update = u; ok({ hpNoPouso: p.hp, estado: S.boss.state, passos: n }); } };
    setTimeout(() => { TT.update = u; ok({ hpNoPouso: p.hp, estado: S.boss.state, passos: -1 }); }, 15000);
  }));
  console.log('     quedas: ' + JSON.stringify(await ev(() => window.__q)));
  check(r.passos > 2, `o salto do Furtão aconteceu com o Timtim embaixo (${r.passos} passos até o pouso)`);
  check(r.hpNoPouso === 3, `o corpo do Furtão caindo não tira coração do Timtim embaixo (ficou com ${r.hpNoPouso})`);

  // 2) as ondas do pouso CONTINUAM tirando: o perigo do ataque é elas
  await ev(() => { const S = __tintim.S, C = TT.C, p = __tintim.player;
    p.hp = 3; p.inv = 0; p.safeT = 0; p.mega = 0;
    Object.assign(p, { x: C.ARENA_X + 500, y: C.GROUND - p.h - 1, vy: 0, vx: 0, onGround: true });
    S.waves = [{ x: p.x + p.w / 2 + 120, dir: -1, v: 330, t: 0, small: true }]; });
  const tomouDaOnda = await until(() => __tintim.player.hp < 3, 8000);
  check(tomouDaOnda, 'a onda do pouso continua tirando coração (o perigo do ataque são elas)');

  console.log(errs.length ? 'erros no console: ' + errs.slice(0, 3).join(' | ') : 'sem erros');
  if (errs.length) process.exitCode = 1;
  await b.close();
})();
