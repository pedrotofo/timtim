// Corvo-Borrão sem "efeito de papel" (pedido do Pedro, 27/11, repetido várias vezes): a imagem do corvo nunca é
// achatada, esticada, girada nem espelhada de uma vez. Todo movimento vem dos vídeos do Flow.
// Roda 20 s de luta com o Timtim protegido e confere quadro a quadro:
//  1) a proporção da imagem é sempre a da animação (largura/altura = ar da folha de quadros);
//  2) a imagem não gira (rotation.z = 0);
//  3) o lado só muda durante a virada filmada (corvo-vira), nunca de um quadro para o outro.
const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  let ok = 0, falhas = 0; const conf = (c, msg) => { if (c) { ok++; console.log('ok', msg); } else { falhas++; console.log('FALHA', msg); } };
  const pg = await b.newPage({ viewport: { width: 960, height: 540 } }); pg.on('pageerror', e => console.log('ERRO', e.message));
  await pg.goto('http://localhost:8765/?fase=3&q=0&r=p' + Date.now());
  await pg.waitForFunction(() => window.__tintim && __tintim.R.ready && __tintim.state === 'title', null, { timeout: 120000, polling: 100 });
  await pg.evaluate(() => { TT.start(); const S = __tintim.S, f = S.fox, p = S.player; S.cine = null; S.mode = 'play'; S.arena = true; S.bossSeen = true;
    Object.assign(f, { hp: 3, state: 'perch', t: 0, x: TT.C.ARENA_X + 500, y: TT.C.GROUND - f.h, vx: 0, vy: 0, egg: 99 });
    Object.assign(p, { x: TT.C.ARENA_X + 300, y: TT.C.GROUND - p.h, vx: 0, inv: 1e9, hp: 3 });
    window.__ruim = { prop: [], gira: [], vira: [] }; window.__nomes = new Set(); let antes = null;
    const olha = () => { const m = __tintim.R.dbg.fox(), nome = m.userData.name, a = TT.ANIM[nome]; if (m.visible && a) {
      __nomes.add(nome);
      const prop = Math.abs(m.scale.x / m.scale.y); if (Math.abs(prop - a.ar) > 0.01) __ruim.prop.push(nome + ' ' + prop.toFixed(3) + '≠' + a.ar);
      if (Math.abs(m.rotation.z) > 1e-4) __ruim.gira.push(nome + ' ' + m.rotation.z.toFixed(3));
      const lado = Math.sign(m.scale.x); if (antes && lado !== antes.lado && nome !== 'corvo-vira' && antes.nome !== 'corvo-vira') __ruim.vira.push(antes.nome + '→' + nome);
      antes = { lado, nome }; } requestAnimationFrame(olha); }; olha(); });
  for (let i = 0; i < 20; i++) { await pg.waitForTimeout(1000); await pg.evaluate(() => { const f = __tintim.S.fox; if (f.hp < 3) f.hp = 3; }); }
  const r = await pg.evaluate(() => ({ prop: __ruim.prop.slice(0, 4), np: __ruim.prop.length, gira: __ruim.gira.slice(0, 4), ng: __ruim.gira.length, vira: __ruim.vira.slice(0, 4), nv: __ruim.vira.length, nomes: [...__nomes].join(' ') }));
  console.log('animações vistas:', r.nomes);
  conf(r.np === 0, `a imagem nunca é achatada nem esticada (${r.np} quadros ruins ${r.prop.join(', ')})`);
  conf(r.ng === 0, `a imagem nunca gira (${r.ng} quadros ruins ${r.gira.join(', ')})`);
  conf(r.nv === 0, `só troca de lado pela virada filmada (${r.nv} espelhadas de uma vez ${r.vira.join(', ')})`);
  conf(/corvo-vira/.test(r.nomes) && /corvo-mergulha/.test(r.nomes) && /corvo-voa/.test(r.nomes), 'a luta usa o voo, a virada e o mergulho filmados');
  console.log(`\n${ok} ok, ${falhas} falhas`); await b.close(); process.exit(falhas ? 1 : 0);
})();
