// Alcance da fase 1: joga os trechos com o controle de verdade (direita + pulo + pulo duplo) e falha se algum ficar impossível
// ou se o pulo duplo deixar de ser necessário onde ele é ensinado (o dourado da coluna e a laje alta da tela 6).
// Uso: (cd game && python3 -m http.server 8765 &) ; node game/tests/alcance-fase1.js [url]
const { chromium } = require('playwright');
(async () => { const url = process.argv[2] || 'http://localhost:8765/'; const b = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
const pg = await b.newPage({ viewport: { width: 960, height: 540 } });
let F = 1; // fator do ritmo da maquina, medido depois que a fase comeca (ver esperaJogo abaixo)
const until = (fn, a, ms = 30000) => pg.waitForFunction(fn, a, { timeout: Math.min(120000, ms * F), polling: 16 }).then(() => true, () => false);
await pg.goto(url + '?fase=1&q=0'); await until(() => window.__tintim && __tintim.R.ready && __tintim.state === 'title', null, 120000);
await pg.evaluate(() => TT.start()); await until(() => __tintim.state === 'play' && !__tintim.S.cine, null, 40000);
// 28/11/2026: este teste cronometrava o pulo com waitForTimeout (tempo de PAREDE) enquanto o pulo
// anda em tempo de JOGO (S.clock, passo de 1/240 s). Sem placa de video o jogo roda a ~0,4x, entao
// "solta o pulo depois de 900 ms" soltava com ~360 ms de jogo e o alcance medido saia menor: o
// teste acusava "o dourado fica fora de alcance" em uma corrida e passava na seguinte.
const mede = async () => { const a = await pg.evaluate(() => __tintim.S.clock); await pg.waitForTimeout(1000);
  const b = await pg.evaluate(() => __tintim.S.clock); F = Math.min(12, Math.max(1, 1 / Math.max(0.08, b - a))); return F; };
const esperaJogo = async (seg, capMs = 60000) => { const alvo = await pg.evaluate(() => __tintim.S.clock) + seg;
  return pg.waitForFunction(a => __tintim.S.clock >= a, alvo, { timeout: capMs, polling: 20 }).then(() => true, () => false); };
console.log(`     (ritmo da maquina: ${(await mede()).toFixed(1)}x de folga nos prazos)`);
const solta = () => pg.evaluate(() => { Object.assign(TT.input, { left: false, right: false, jump: false, jumpPressed: false }); });
const poe = (x, y) => pg.evaluate(([x, y]) => { const p = __tintim.player; Object.assign(p, { x, y: y === undefined ? TT.C.GROUND - p.h : y, vx: 0, vy: 0, hp: 3, inv: 999, dj: true }); __tintim.S.enemies.forEach(e => e.alive = false); }, [x, y]);
const pulo = () => pg.evaluate(() => { TT.input.jump = true; TT.input.jumpPressed = true; });
const res = [];
const D = await pg.evaluate(() => ({ gold: TT.C.FASE === 1 && __tintim.S.items.find(i => i.type === 'gold').x, laje: TT.C.plats.find(p => p[1] <= 230 && p[0] > 4800) }));
// 1) cada buraco, correndo e pulando na beirada (pulo simples)
const vaos = await pg.evaluate(() => { const g = TT.C.grounds.slice().sort((a, b) => a[0] - b[0]), v = []; for (let i = 1; i < g.length; i++) { const a = g[i - 1][0] + g[i - 1][1], c = g[i][0]; if (c - a > 20 && c < TT.C.ARENA_X) v.push([a, c]); } return v; });
// Uma tentativa so nao basta neste teste: o buraco de 8000-8200 tem 200 px e o pulo simples corre
// 257, ou seja 78% do alcance — acima dos 70% que docs/ritmo-das-fases.md manda, e registrado la
// como achado de 28/11/2026. Um salto a 78% passa ou nao passa por margem de pixels, entao a
// medida de UMA tentativa e um sorteio, nao um resultado. Aqui ele tenta duas vezes: falhar as
// duas e defeito; passar na segunda e marginalidade, e sai dito na tela em vez de escondido.
// (Tentei arranque de 400 px em vez de 220 para ele chegar com velocidade cheia: piorou, porque
//  no caminho mais longo ele esbarra em coisa antes do buraco.)
for (const [x0, x1] of vaos) { let ok = false, r = null, tent = 0;
 while (!ok && tent < 2) { tent++;
  await solta(); await poe(x0 - 220); await esperaJogo(0.15);
  await pg.evaluate(() => { TT.input.right = true; });
  await until(x0 => __tintim.player.x + __tintim.player.w >= x0 - 2, x0, 5000); await pulo();
  await until(() => !__tintim.player.onGround, null, 2000); await pg.evaluate(() => { TT.input.jumpPressed = false; });
  const chegou = await until(([x0, x1]) => __tintim.player.onGround || __tintim.player.y > TT.C.GROUND + 40, [x0, x1], 4000);
  r = await pg.evaluate(x1 => { const p = __tintim.player; return { chao: p.onGround, alem: p.x + p.w > x1, y: Math.round(p.y + p.h), plat: !!(p.on && p.on.oneWay) }; }, x1);
  ok = chegou && r.chao && (r.alem || r.plat); }
 res.push([`buraco ${x0}-${x1} (${x1 - x0} px), pulo simples`
   + (r && r.plat ? ' (pousou na plataforma do meio)' : '')
   + (ok && tent > 1 ? ` — MARGINAL: passou na ${tent}a tentativa` : ''), ok]); }
// 2) a coluna do pulo duplo: o dourado (5050, 150) parado embaixo, pulo + duplo no alto
await solta(); await poe(5050 - 27); await esperaJogo(0.2);
await pulo(); await until(() => !__tintim.player.onGround, null, 2000); await until(() => __tintim.player.vy > -60, null, 3000); await pg.evaluate(() => { TT.input.jumpPressed = false; }); await pulo();
await esperaJogo(0.9); await solta();
res.push(['tela 6: o dourado da coluna com o pulo duplo', await pg.evaluate(() => __tintim.S.items.some(i => i.type === 'gold' && Math.abs(i.x - 5050) < 5 && i.got))]);
// e sem o duplo ele NÃO alcança (o dourado ensina o pulo duplo)
await pg.evaluate(() => { __tintim.S.items.forEach(i => { if (i.type === 'gold' && Math.abs(i.x - 5050) < 5) i.got = false; }); });
await poe(5050 - 27); await esperaJogo(0.2); await pulo(); await esperaJogo(0.1); await pg.evaluate(() => { TT.input.jumpPressed = false; }); await esperaJogo(1.0); await solta();
res.push(['tela 6: sem o duplo o dourado fica fora de alcance', await pg.evaluate(() => !__tintim.S.items.some(i => i.type === 'gold' && Math.abs(i.x - 5050) < 5 && i.got))]);
// 3) a laje alta (5250, topo 220): só com o pulo duplo
for (const duplo of [true, false]) { await solta(); await poe(5110); await esperaJogo(0.2);
  await pg.evaluate(() => { TT.input.right = true; }); await pulo(); await until(() => !__tintim.player.onGround, null, 2000); await pg.evaluate(() => { TT.input.jumpPressed = false; });
  if (duplo) { await until(() => __tintim.player.vy > -80, null, 3000); await pulo(); await esperaJogo(0.08); await pg.evaluate(() => { TT.input.jumpPressed = false; }); }
  await until(() => __tintim.player.x > 5270, null, 3000); await pg.evaluate(() => { TT.input.right = false; });
  await until(() => __tintim.player.onGround, null, 3000);
  const em = await pg.evaluate(() => Math.round(__tintim.player.y + __tintim.player.h));
  res.push([`tela 6: laje alta ${duplo ? 'COM' : 'SEM'} o pulo duplo (pés em ${em}; laje em 220)`, duplo ? em === 220 : em !== 220]); }
await solta(); await b.close();
let ruim = 0; for (const [t, ok] of res) { console.log(ok ? 'ok   ' : 'FALHA', t); if (!ok) ruim++; } process.exit(ruim ? 1 : 0); })();
