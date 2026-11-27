// Joga a fase 1 inteira com o controle (direita, pulo, pulo duplo), do começo até derrotar o Furtão.
// O "jogador" decide a cada passo das regras (1/240 s), olhando só o que uma pessoa veria na tela: a beirada à frente,
// o pombo à frente, o chocolate à frente; na arena, foge do Furtão, pula as ondas e as investidas e só ataca quando ele morde a bolinha.
// Ele NÃO busca segredos nem dourados (é um jogador apressado). Registra tudo e tira uma foto a cada ~1,5 s.
const { chromium } = require('playwright'); const fs = require('fs');
(async () => { const out = process.argv[2]; fs.mkdirSync(out, { recursive: true });
const b = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--autoplay-policy=no-user-gesture-required'] });
const pg = await b.newPage({ viewport: { width: 640, height: 360 } }); const errs = [];
pg.on('pageerror', e => errs.push('ERRO ' + e.message)); pg.on('console', m => { if (m.type() === 'error') errs.push(m.text().slice(0, 160)); });
const until = (fn, a, ms = 60000) => pg.waitForFunction(fn, a, { timeout: ms, polling: 100 }).then(() => true, () => false);
await pg.goto(`http://localhost:8765/?fase=1&q=0&r=j${Date.now()}`); await until(() => window.__tintim && __tintim.R.ready && __tintim.state === 'title', null, 120000);
await pg.evaluate(() => {
  const S = __tintim.S, C = TT.C, I = TT.input, log = window.__log = [], ev = window.__ev = [];
  const chao = x => C.grounds.some(([g0, gw]) => x >= g0 && x <= g0 + gw);
  const tela = x => Math.min(10, Math.floor(x / 960) + 1);
  let tJogo = 0, segurar = 0, ultimoPulo = -9, telaAtual = 0, duploFeito = false;
  ['hurt', 'lose', 'checkpoint', 'friend', 'choco', 'stomp', 'jump2', 'cookie', 'gold', 'toy', 'win', 'bossIntro', 'cineEnd', 'finalBlow'].forEach(n => TT.on(n, d => {
    const p = S.player, B = S.boss; ev.push({ t: +tJogo.toFixed(2), n, x: Math.round(p.x), y: Math.round(p.y + p.h), tela: tela(p.x), hp: p.hp, boss: d && d.boss ? 1 : 0, bst: B.state, batk: B.atk, bhp: B.hp, bx: Math.round(B.x), bvx: Math.round(B.vx || 0), ondas: S.waves.map(w => [Math.round(w.x), w.dir, w.v, w.small ? 1 : 0]), inv: +p.inv.toFixed(2) }); }));
  const pula = () => { I.jumpPressed = true; I.jump = true; segurar = 0.3; ultimoPulo = tJogo; };
  const u = TT.update;
  TT.update = dt => {
    tJogo += dt; const p = S.player;
    if (S.mode === 'play' && !S.cine) {
      const t = tela(p.x); if (t !== telaAtual) { telaAtual = t; log.push({ tela: t, t: +tJogo.toFixed(2), hp: p.hp, biscoitos: S.cookies }); }
      segurar -= dt; if (segurar <= 0 && !(p.vy < 0 && segurar > -0.05)) I.jump = false;
      const frente = p.x + p.w, ok = p.onGround && tJogo - ultimoPulo > 0.15;
      if (!S.arena) {
        I.left = false; I.right = true;
        if (p.onGround) duploFeito = false;
        // buraco à frente: pula na beirada
        if (ok && !chao(frente + 8) && !(p.on && p.on.oneWay)) pula();
        // pombo à frente, no chão: pula nele
        else if (ok && S.enemies.some(e => e.alive && e.x > p.x && e.x - frente < 60 && Math.abs((e.y + e.h) - (p.y + p.h)) < 20)) pula();
        // chocolate à frente: pula por cima
        else if (ok && S.items.some(i => i.type === 'choco' && !i.got && i.x - 20 > frente - 10 && i.x - 20 - frente < 46)) pula();
        // caindo sobre o vazio: pulo duplo de socorro
        if (!p.onGround && p.vy > 120 && !duploFeito && p.dj && !chao(p.x + p.w / 2) && p.y + p.h > C.GROUND - 30) { I.jumpPressed = true; I.jump = true; segurar = 0.25; duploFeito = true; }
      } else {
        const B = S.boss, bc = B.x + B.w / 2, pc = p.x + p.w / 2, d = bc - pc, A0 = C.ARENA_X + 30, A1 = C.ARENA_X + C.W - 30;
        if (B.hp > 0 && B.state === 'chew') { // morde a bolinha: hora de pisar nele
          I.right = d > 6; I.left = d < -6; if (ok && Math.abs(d) < 150) pula();
        } else if (B.hp > 0) { // longe dele, do lado com mais espaço
          const alvo = pc < bc ? A0 + 40 : A1 - 40; // foge para o PRÓPRIO lado (nunca atravessa o Furtão pelo chão) I.right = alvo - pc > 20; I.left = alvo - pc < -20;
          // pula pelo TEMPO até o impacto, como uma pessoa que vê o golpe vindo: o pulo leva ~0,35 s para subir acima do Furtão
          const onda = S.waves.some(w => { const dist = (pc - w.x) * w.dir; return dist > 0 && dist / (w.v || 430) < 0.24; });
          const vx = B.vx || 0, folga = Math.abs(d) - (B.w / 2 + p.w / 2);
          const vem = Math.sign(vx) === Math.sign(-d) && Math.abs(vx) > 50 && folga / Math.abs(vx) < 0.34;
          if (ok && (onda || vem)) pula();
          // no ar por cima dele, continua indo para o outro lado (senão cai em cima de quem passou)
          if (!p.onGround && Math.abs(d) < B.w) { I.right = d < 0 ? true : false; I.left = !I.right; }
        } else { I.left = I.right = false; }
      }
    } else { I.left = I.right = false; I.jump = false; }
    u(dt);
  };
});
await pg.evaluate(() => TT.start()); await until(() => __tintim.state === 'play' && !__tintim.S.cine, null, 40000);
await pg.evaluate(() => { const p = __tintim.player; p.x = 9000; __tintim.S.checkpoint = 3; window.__meta = true; });
await until(() => __tintim.S.arena && !__tintim.S.cine, null, 60000); await pg.evaluate(() => { __tintim.S.boss.hp = 2; });
let fotos = 0, ultimaFoto = 0, morte = 0; const t0 = Date.now();
while (Date.now() - t0 < 150 * 1000) {
  await pg.waitForTimeout(250);
  const st = await pg.evaluate(() => ({ m: __tintim.state, x: Math.round(__tintim.player.x), arena: __tintim.S.arena, bhp: __tintim.S.boss.hp }));
  if (st.m === 'lose') { morte++; await pg.waitForTimeout(1800); await pg.evaluate(() => TT.retry()); await until(() => __tintim.state === 'play', null, 15000); continue; }
  if (st.m === 'win' || st.m === 'winning') { await pg.waitForTimeout(1500); break; }
  if (Date.now() - ultimaFoto > 4000 && st.m === 'play') { ultimaFoto = Date.now();
    const d = await pg.evaluate(() => new Promise(res => requestAnimationFrame(() => res(document.querySelector('canvas').toDataURL('image/jpeg', 0.82)))));
    fs.writeFileSync(`${out}/f${String(fotos++).padStart(3, '0')}-x${st.x}.jpg`, Buffer.from(d.split(',')[1], 'base64')); }
}
const r = await pg.evaluate(() => ({ log: window.__log, ev: window.__ev, modo: __tintim.state, biscoitos: __tintim.S.cookies, total: __tintim.S.items.filter(i => i.type === 'cookie').length, perdidos: __tintim.S.hpLost }));
fs.writeFileSync(`${out}/partida.json`, JSON.stringify(r, null, 1));
console.log('fim:', r.modo, '| mortes:', morte, '| corações perdidos:', r.perdidos, '| biscoitos:', r.biscoitos, 'de', r.total, '| tempo real', Math.round((Date.now() - t0) / 1000), 's | fotos', fotos);
console.log(errs.slice(0, 5).join(' | ') || 'sem erros'); await b.close(); })();
