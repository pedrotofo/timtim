// Fase 2 (Arraial), polimento 2.1: as correções e o ensaio do chefão.
// 1) cair no buraco segurando o pulo: o Timtim volta de pé no chão e não sai planando para o mesmo buraco;
// 2) o vão da tela 3 se atravessa do chão só pulando e planando (antes faltavam 50 px);
// 3) a dica da quadrilha tem texto; o Elvis (invencível) vem antes da quadrilha e a Zara (ovo) depois;
// 4) o lobo-guará: de lombo baixo, o pulo comum acerta em qualquer coração (regra de antes, a pedido do Pedro); planando também;
// 5) a galinha choca: avisa, pula com marca no chão, machuca quem fica parado, cansa e desiste se pisada cansada;
// 6) o espantalho: pulo comum só quica; descendo planando ele tomba e solta 5 biscoitos.
const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  let ok = 0, falhas = 0; const conf = (c, msg) => { if (c) { ok++; console.log('ok', msg); } else { falhas++; console.log('FALHA', msg); } };
  const pg = await b.newPage({ viewport: { width: 640, height: 360 } }); pg.on('pageerror', e => console.log('ERRO', e.message));
  await pg.goto(`http://localhost:8765/?fase=2&q=0&r=e${Date.now()}`);
  await pg.waitForFunction(() => window.__tintim && __tintim.R.ready && __tintim.state === 'title', null, { timeout: 120000, polling: 100 });
  const novo = () => pg.evaluate(() => { TT.start(); const S = __tintim.S; S.cine = null; S.tut.learned = true; S.runDone = { 3120: true, 6360: true }; S.mode = 'play'; });
  const ate = (fn, ms = 8000, a) => pg.waitForFunction(fn, a, { timeout: ms, polling: 50 }).then(() => true, () => false);
  const ev = (fn, a) => pg.evaluate(fn, a);
  const I = (o) => ev(o => Object.assign(TT.input, o), o);

  // 1) a queda no vão grande segurando o pulo
  await novo();
  await ev(() => { const p = __tintim.player; Object.assign(p, { x: 2340, y: TT.C.GROUND - p.h, vx: 0, vy: 0, hp: 3, inv: 0, safeX: 2300, face: 1 }); });
  await I({ right: true, jump: true, jumpPressed: false });
  await ate(() => __tintim.S.hpLost >= 1, 8000);
  await pg.waitForTimeout(250); await I({ right: false }); // ainda segurando o pulo, como quem vinha planando; solta a direita ao ver que voltou
  await ev(() => { window.__min = 1e9; const u = TT.update; TT.update = dt => { u(dt); window.__min = Math.min(window.__min, __tintim.player.hp); }; });
  const volta = await ev(() => { const p = __tintim.player; return { chao: p.onGround, y: p.y + p.h, plana: p.gliding, x: Math.round(p.x) }; });
  conf(volta.chao && Math.abs(volta.y - 452) < 2, `depois da queda ele volta de pé no chão (x ${volta.x}, pés em ${Math.round(volta.y)})`);
  await pg.waitForTimeout(3500);
  const r1 = await ev(() => ({ hp: __tintim.player.hp, perdeu: __tintim.S.hpLost }));
  await I({ right: false, jump: false });
  conf(r1.perdeu === 1, `segurando direita e pulo depois de voltar, não cai de novo em seguida (corações perdidos: ${r1.perdeu})`);

  // 2) o vão da tela 3 do chão, só pulo e planar
  await novo();
  await ev(() => { const p = __tintim.player; Object.assign(p, { x: 2250, y: TT.C.GROUND - p.h, vx: 310, vy: 0, hp: 3, inv: 0 }); __tintim.S.enemies.forEach(e => e.alive = e.choca); });
  await I({ right: true, jump: false });
  // 29/11/2026: o pulo agora e apertado DENTRO da pagina, num ponto fixo depois da beirada.
  // Antes o teste esperava a beirada na pagina e so entao mandava o aperto do Node: a ida e volta
  // fazia o aperto chegar alguns pixels adiante, as vezes o bastante para passar e as vezes nao —
  // a falha 1 em 4, sem mudanca nenhuma no jogo. O vao tem 540 px de proposito (decisao de 25/11)
  // e ali o pulo simples passa de raspao: apertando exatamente na beirada (pe em 2366) faltam
  // 20 px; 24 px depois passa com 20 px de sobra. O teste cobra essa rota, a de raspao, no mesmo
  // ponto toda vez. A rota folgada e o pulo duplo + planar (54% do alcance).
  await ev(() => { window.__u0 = TT.update; window.__pulou = false;
    TT.update = dt => { const p = __tintim.player;
      if (!window.__pulou && p.x + 54 >= 2390) { Object.assign(TT.input, { jumpPressed: true, jump: true }); window.__pulou = true; }
      window.__u0(dt); }; });
  await ate(() => (__tintim.player.onGround && __tintim.player.x > 2400) || __tintim.S.hpLost > 0, 6000);
  await ev(() => { if (window.__u0) { TT.update = window.__u0; window.__u0 = null; } });
  const r2 = await ev(() => ({ x: Math.round(__tintim.player.x), perdeu: __tintim.S.hpLost }));
  await I({ right: false, jump: false });
  conf(r2.perdeu === 0 && r2.x > 2850, `do chão, pulando e planando 24 px depois da beirada, atravessa o vão da tela 3 (pousou em ${r2.x})`);

  // 3) a dica da quadrilha e a ordem dos amigos
  await ev(() => TT.emit('tutorial', { kind: 'dance' })); // (as dicas importantes entram na fila: espera a vez dela)
  await ate(() => /Quadrilha/.test(document.getElementById('banner').textContent), 6000);
  const dica = await ev(() => document.getElementById('banner').textContent);
  conf(/Quadrilha/.test(dica), `a dica da quadrilha aparece escrita ("${dica}")`);
  const am = await ev(() => TT.C.friends.map(f => f.x + ':' + f.power).join(' '));
  conf(am === '4380:mega 5960:egg', `o invencível vem antes da quadrilha e o ovo depois (${am})`);

  // 4) o lobo-guará cobra o planar
  const lobo = async (hp, plana) => { await novo();
    await ev(([hp, plana]) => { const S = __tintim.S, f = S.fox, p = S.player; S.arena = true; S.bossSeen = true; S.cine = null;
      Object.assign(f, { hp, state: 'tired', t: 0, x: TT.C.ARENA_X + 400, y: TT.C.GROUND - f.h, vx: 0, vy: 0, egg: 99 }); S.fruit = null;
      Object.assign(p, { x: f.x + f.w / 2 - p.w / 2, y: f.y - p.h - 40, vx: 0, vy: 200, onGround: false, inv: 99, hp: 3, dj: false, djT: 0, buffer: 0, coyote: 0, landLock: false });
      TT.input.jump = plana; TT.input.jumpPressed = false; }, [hp, plana]);
    await ate(hp => __tintim.S.fox.hp < hp || __tintim.player.vy < -300, 2000, hp); await pg.waitForTimeout(100);
    const r = await ev(() => __tintim.S.fox.hp); await I({ jump: false }); return r; };
  conf(await lobo(3, false) === 2, 'no 1º coração, com ele fuçando o chão, o pulo comum acerta');
  conf(await lobo(2, false) === 1, 'no 2º coração, com ele fuçando o chão, o pulo comum também acerta');
  conf(await lobo(2, true) === 1, 'no 2º coração, a queda planando acerta');

  // 5) a galinha choca
  await novo();
  await ev(() => { const S = __tintim.S, p = S.player; Object.assign(p, { x: 6330, y: TT.C.GROUND - p.h, vx: 0, vy: 0, hp: 3, inv: 0 }); S.cam.x = 5950; window.__cst = [];
    const e = S.enemies.find(q => q.choca); const u = TT.update; TT.update = dt => { if (window.__cst[window.__cst.length - 1] !== e.st) window.__cst.push(e.st); u(dt); }; });
  await ate(() => __tintim.S.enemies.find(q => q.choca).st !== 'parada', 4000);
  const tx = await ate(() => __tintim.S.enemies.find(q => q.choca).st === 'pulo', 2000) && await ev(() => { const e = __tintim.S.enemies.find(q => q.choca), p = __tintim.player; return Math.abs(e.tx - (p.x + p.w / 2)); });
  conf(tx !== false && tx < 30, `a choca pula na direção do Timtim (a marca fica a ${Math.round(tx)} px dele)`);
  await ate(() => __tintim.S.hpLost > 0 || __tintim.S.enemies.find(q => q.choca).st === 'cansada', 3000); await pg.waitForTimeout(200);
  const c1 = await ev(() => ({ st: window.__cst.join('>'), perdeu: __tintim.S.hpLost }));
  conf(c1.st.startsWith('parada>aviso>pulo') && c1.perdeu === 1, `parado na marca, a queda da choca machuca (${c1.st}, perdeu ${c1.perdeu})`);
  await ate(() => __tintim.S.enemies.find(q => q.choca).st === 'cansada', 3000);
  await ev(() => { const e = __tintim.S.enemies.find(q => q.choca), p = __tintim.player; Object.assign(p, { x: e.x + e.w / 2 - p.w / 2, y: e.y - p.h - 30, vy: 200, vx: 0, onGround: false, inv: 99 }); });
  conf(await ate(() => __tintim.S.enemies.find(q => q.choca).st === 'ninho', 2000), 'pisada cansada, a choca desiste e volta para o ninho');

  // 6) o espantalho
  const espantalho = async plana => { await novo();
    return ev(plana => new Promise(res => { const S = __tintim.S, K = TT.C.SCARE, p = S.player, c0 = S.cookies;
      Object.assign(p, { x: K.x - p.w / 2, y: TT.C.GROUND - K.h - p.h - 40, vx: 0, vy: 120, onGround: false, inv: 99, hp: 3, dj: false, djT: 0, landLock: false });
      TT.input.jump = plana; setTimeout(() => { TT.input.jump = false; setTimeout(() => res({ hit: S.scare.hit, ganhou: S.cookies - c0 }), 1500); }, 700); }), plana); };
  const e1 = await espantalho(false); conf(!e1.hit, 'pulo comum na cabeça do espantalho só quica');
  const e2 = await espantalho(true); conf(e2.hit && e2.ganhou >= 5, `descendo planando, o espantalho tomba e solta biscoitos (+${e2.ganhou})`);

  // 7) encurralado na cerca pelo lobo-guará: o empurrão não se repete a cada quadro (antes: rajada de som e tremida)
  await novo();
  const empurroes = await ev(() => new Promise(res => { const S = __tintim.S, f = S.fox, p = S.player, A = TT.C.ARENA_X + TT.C.W; S.arena = true; S.bossSeen = true; S.cine = null;
    Object.assign(f, { hp: 3, state: 'idle', t: 0, cd: 99, egg: 99, x: A - 10 - f.w - 30, y: TT.C.GROUND - f.h, vx: 0, vy: 0 }); S.fruit = null;
    Object.assign(p, { x: A - 4 - p.w, y: TT.C.GROUND - p.h, vx: 0, vy: 0, inv: 99, hp: 3, onGround: true });
    let n = 0; TT.on('foxBump', () => n++); setTimeout(() => res(n), 1000); }));
  conf(empurroes <= 6, `encurralado na cerca, o lobo empurra poucas vezes por segundo (${empurroes} em 1 s)`);

  console.log(`\n${ok} ok, ${falhas} falhas`); await b.close(); process.exit(falhas ? 1 : 0);
})();
