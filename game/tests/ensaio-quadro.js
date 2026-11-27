// Fase 3 (Quadro Encantado), polimento 3.1: o redemoinho passa a ser necessário e o Corvo-Borrão cobra o redemoinho.
// 1) o grande vão do trigal (2400 a 3400): pirueta + planar não atravessa; entrando no redemoinho e soltando para a frente, atravessa;
// 2) a aula do redemoinho: cair no vão antes de aprender volta para a beirada sem perder coração, com a dica escrita;
// 3) o corvo do girassol (ensaio): joga tubo de tinta onde o Timtim está; pulo comum não o derruba; lançado do redemoinho, sim (+5 biscoitos);
// 4) o Corvo-Borrão: no 1º coração, pular nas costas dele bicando acerta; depois não; lançado do redemoinho nas costas dele voando, acerta;
// 5) a tinta amarela (planar turbinado) vem depois do grande vão.
const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  let ok = 0, falhas = 0; const conf = (c, msg) => { if (c) { ok++; console.log('ok', msg); } else { falhas++; console.log('FALHA', msg); } };
  const pg = await b.newPage({ viewport: { width: 640, height: 360 } }); pg.on('pageerror', e => console.log('ERRO', e.message));
  await pg.goto(`http://localhost:8765/?fase=3&q=0&r=q${Date.now()}`);
  await pg.waitForFunction(() => window.__tintim && __tintim.R.ready && __tintim.state === 'title', null, { timeout: 120000, polling: 100 });
  const ev = (fn, a) => pg.evaluate(fn, a);
  const ate = (fn, ms = 8000, a) => pg.waitForFunction(fn, a, { timeout: ms, polling: 50 }).then(() => true, () => false);
  // simula as regras sem o desenho (passo fixo), para medir pulos com precisão
  await ev(() => { TT.start(); window.__u = TT.update; TT.update = () => {}; });
  const passo = (n, fn) => ev(([n, src]) => { const f = eval(src); for (let i = 0; i < n; i++) { f(); __u(1 / 240); } }, [n, String(fn)]);
  const prepara = (x, extra) => ev(([x, extra]) => { const S = TT.S, C = TT.C; S.mode = 'play'; S.cine = null; S.runners = []; S.runDone = { 3600: 1, 4320: 1 }; S.enemies.forEach(e => e.alive = false); S.tubes = [];
    Object.assign(S.player, { x, y: C.GROUND - 50, vx: 310, vy: 0, onGround: true, hp: 3, inv: 0, egg: 0, dj: true, djT: 0, coyote: 0.1, buffer: 0, orbit: null, landLock: false, swirlT: 0 }, extra || {}); S.hpLost = 0; }, [x, extra]);
  // 1) o grande vão
  const atravessa = async (comRedemoinho) => { await prepara(2250); await ev(() => { TT.S.tut.learned = true; window.__st = { pulou: false, duplo: false }; });
    for (let i = 0; i < 40; i++) { await passo(42, () => { const S = TT.S, p = S.player, I = TT.input, C = TT.C, st = window.__st; I.right = true; I.left = false; I.jumpPressed = false;
        if (!st.pulou && p.x + p.w >= 2400) { I.jumpPressed = true; st.pulou = true; }
        if (st.pulou && !st.duplo && p.vy > 0 && !p.onGround && !p.orbit && !window.__redemoinho) { I.jumpPressed = true; st.duplo = true; }
        if (p.orbit && window.__redemoinho) { const sw = C.SWIRLS[p.orbit.i], a = p.orbit.a, d = sw.d || 1; if (-Math.sin(a) * d > 0.55 && Math.cos(a) * d < 0.15) I.jumpPressed = true; }
        I.jump = st.pulou; });
      const r = await ev(() => ({ x: TT.S.player.x, chao: TT.S.player.onGround, y: TT.S.player.y, perdeu: TT.S.hpLost }));
      if (r.y > 600 || r.perdeu) return { caiu: true, x: Math.round(r.x) }; if (r.chao && r.x > 2420) return { pousou: Math.round(r.x) }; }
    return { fim: true }; };
  await ev(() => { window.__redemoinho = false; }); const r1 = await atravessa();
  conf(!r1.pousou || r1.pousou < 2420, `pirueta e planar não atravessam o grande vão (${JSON.stringify(r1)})`);
  await ev(() => { window.__redemoinho = true; }); const r2 = await atravessa();
  conf(r2.pousou > 3400, `entrando no redemoinho e soltando para a frente, atravessa o grande vão (${JSON.stringify(r2)})`);
  // 2) a aula: cair no vão antes de aprender não custa coração e volta para a beirada
  await prepara(2700, { y: 300, vx: 0, vy: 200, onGround: false }); await ev(() => { TT.S.tut.learned = false; TT.S.tut.tries = 0; window.__dicas = []; TT.on('tutorial', e => window.__dicas.push(e.kind)); });
  await passo(240 * 2, () => { TT.input.right = false; TT.input.jump = false; TT.input.jumpPressed = false; });
  const a2 = await ev(() => ({ x: TT.S.player.x, hp: TT.S.player.hp, tries: TT.S.tut.tries, dicas: window.__dicas }));
  conf(a2.tries >= 1 && a2.hp === 3 && a2.x < 2400, `cair no grande vão durante a aula volta para a beirada sem perder coração (x ${Math.round(a2.x)}, dicas ${a2.dicas.join(',')})`);
  // 3) o corvo do girassol
  const K = await ev(() => TT.C.PERCH);
  await prepara(K.x - 190, { vx: 0 }); // (em cima do chão de 6600, perto do girassol)
  await ev(() => { window.__drop = null; TT.on('crowDrop', () => { if (!window.__drop && TT.S.tubes.length) { const t = TT.S.tubes[TT.S.tubes.length - 1]; window.__drop = Math.round(t.tx - (TT.S.player.x + 27)); } }); TT.S.perch.cd = 0; TT.S.perch.st = 'pousado'; });
  await passo(240 * 1.0, () => { TT.input.right = false; TT.input.jump = false; });
  const tubo = await ev(() => window.__drop);
  conf(tubo !== null && Math.abs(tubo) < 40, `o corvo do girassol joga um tubo de tinta onde o Timtim está (marca a ${tubo} px)`);
  const acerta = async (swirlT) => { await prepara(K.x - 27); await ev(([K, swirlT]) => { const S = TT.S, p = S.player; S.tubes = []; S.perch.st = 'pousado'; S.perch.cd = 99; S.perch.y = K.y; S.perch.x = K.x;
      Object.assign(p, { x: K.x - p.w / 2, y: K.y - K.h - p.h - 20, vx: 0, vy: 150, onGround: false, swirlT, inv: 99, shrugT: 0 }); window.__c0 = S.cookies; }, [K, swirlT]);
    await passo(240 * 1.5, () => { TT.input.right = false; TT.input.jump = false; });
    return ev(() => ({ caiu: TT.S.perch.st === 'caiu', ganhou: TT.S.cookies - window.__c0 })); };
  const p1 = await acerta(0); conf(!p1.caiu, 'caindo nele sem ter saído do redemoinho, o corvo do girassol não cai');
  const p2 = await acerta(1.2); conf(p2.caiu && p2.ganhou >= 5, `lançado do redemoinho, o corvo do girassol cai e solta biscoitos (+${p2.ganhou})`);
  // 4) o Corvo-Borrão
  const corvo = async (hp, st, swirlT) => { await prepara(7300); return ev(([hp, st, swirlT]) => { const S = TT.S, f = S.fox, p = S.player, C = TT.C; S.arena = true; S.bossSeen = true; S.cine = null; S.tubes = [];
      Object.assign(f, { hp, state: st, t: 0, x: C.ARENA_X + 400, y: st === 'peck' ? C.GROUND - f.h : C.GROUND - 345, vx: 0, vy: 0, drops: 0, cd: 99, egg: 99 });
      Object.assign(p, { x: f.x + f.w / 2 - p.w / 2, y: f.y - p.h - 10, vx: 0, vy: 150, onGround: false, swirlT, inv: 99, shrugT: 0 });
      for (let i = 0; i < 60; i++) { TT.input.jump = false; __u(1 / 240); if (f.hp < hp) break; } return f.hp; }, [hp, st, swirlT]); };
  conf(await corvo(3, 'peck', 0) === 2, 'no 1º coração, pular nas costas do Corvo-Borrão bicando acerta');
  conf(await corvo(2, 'peck', 0) === 2, 'no 2º coração, o pulo comum nas costas dele bicando não acerta mais');
  conf(await corvo(2, 'fly', 1.2) === 1, 'no 2º coração, lançado do redemoinho contra ele voando, acerta');
  // depois de acertado (do 2º coração em diante), ele sobe grasnando e o grasnado desliga os redemoinhos um instante
  const grasna = await ev(() => { for (let i = 0; i < 240 * 1.2; i++) { TT.input.jump = false; __u(1 / 240); } return { off: TT.S.fireOff, st: TT.S.fox.state }; });
  conf(grasna.off > 0.5, `acertado, o Corvo-Borrão sobe grasnando e desliga os redemoinhos (${grasna.st}, ${grasna.off.toFixed(2)} s)`);
  // 5) a tinta amarela depois do vão; os redemoinhos da arena
  conf(await ev(() => TT.C.friends.find(f => f.power === 'egg').x > 3400), 'a tinta amarela (planar turbinado) vem depois do grande vão');
  conf(await ev(() => TT.C.SWIRLS.filter(s => s.x > TT.C.ARENA_X).length === 2), 'a arena do corvo tem dois redemoinhos, um em cada canto');
  console.log(`\n${ok} ok, ${falhas} falhas`); await b.close(); process.exit(falhas ? 1 : 0);
})();
