// Joga a fase 2 (o Arraial) inteira com o controle, do começo até expulsar o lobo-guará. Adaptado do joga_fase1.js.
// O "jogador" decide a cada passo das regras olhando só o que uma pessoa veria: a beirada à frente (pula e segura o pulo
// para planar; no alto do pulo, se o outro lado ainda está longe, faz a pirueta e continua planando), a galinha à frente,
// a debandada vindo, o chocolate. Na arena: foge do bote (sai de onde está a marca), pula a corrida, e ataca de dois
// jeitos: pulo comum quando o lobo está de lombo baixo (fuçando, tonto, comendo) e, fora disso, sobe no ar quente da
// fogueira do canto e desce planando na crina. Ele NÃO busca segredos nem dourados (é um jogador apressado).
// Uso: node joga_fase2.js <pasta>   (grava partida.json e uma foto a cada ~4 s)
const { chromium } = require('playwright'); const fs = require('fs');
(async () => { const out = process.argv[2]; fs.mkdirSync(out, { recursive: true });
const b = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--autoplay-policy=no-user-gesture-required'] });
const pg = await b.newPage({ viewport: { width: 640, height: 360 } }); const errs = [];
pg.on('pageerror', e => errs.push('ERRO ' + e.message)); pg.on('console', m => { if (m.type() === 'error') errs.push(m.text().slice(0, 160)); });
const until = (fn, a, ms = 60000) => pg.waitForFunction(fn, a, { timeout: ms, polling: 100 }).then(() => true, () => false);
await pg.goto(`http://localhost:8765/?fase=2&q=0&r=j${Date.now()}`); await until(() => window.__tintim && __tintim.R.ready && __tintim.state === 'title', null, 120000);
await pg.evaluate(() => {
  const S = __tintim.S, C = TT.C, I = TT.input, log = window.__log = [], ev = window.__ev = [];
  const chao = x => C.grounds.some(([g0, gw]) => x >= g0 && x <= g0 + gw);
  const proxChao = x => { const g = C.grounds.find(([g0]) => g0 > x); return g ? g[0] : 1e9; };
  const tela = x => Math.min(9, Math.floor(x / 960) + 1);
  let tJogo = 0, ultimoPulo = -9, telaAtual = 0, planar = false, duploFeito = false, lado = 0;
  // o que estava perto quando ele se machucou (para saber de quê)
  const causa = () => { const p = S.player, pc = p.x + p.w / 2, F = S.fox;
    if (p.y > C.H) return 'buraco';
    if (S.arena) return 'lobo:' + F.state + (F.atk ? '/' + F.atk : '');
    if (S.runners.some(r => r.kind === 'run' && Math.abs(r.x + r.w / 2 - pc) < 70)) return 'debandada';
    if (S.enemies.some(e => e.alive && Math.abs(e.x + e.w / 2 - pc) < 70)) return 'galinha';
    return '?'; };
  ['hurt', 'lose', 'checkpoint', 'friend', 'choco', 'egg', 'jump2', 'glide', 'tutorial', 'stampedeWarn', 'stampede', 'henBounce', 'cookie', 'gold', 'note', 'toy',
   'foxIntro', 'cineEnd', 'foxHit', 'foxDodge', 'foxPounce', 'foxDash', 'foxRoar', 'foxEat', 'bonk', 'foxBump', 'finalBlow', 'win', 'rematch'].forEach(n => TT.on(n, d => {
    const p = S.player, F = S.fox;
    ev.push({ t: +tJogo.toFixed(2), n, x: Math.round(p.x), y: Math.round(p.y), tela: tela(p.x), hp: p.hp, k: d && d.kind, c: n === 'hurt' ? causa() : undefined,
      fst: S.arena ? F.state : undefined, fhp: S.arena ? F.hp : undefined, fx: S.arena ? Math.round(F.x) : undefined }); }));
  const pula = () => { I.jumpPressed = true; I.jump = true; ultimoPulo = tJogo; planar = true; };
  // quem cai num buraco solta o botão até pisar de novo (o Timtim reaparece no ar)
  let solta = 0; TT.on('hurt', () => { solta = 0.6; planar = false; });
  const u = TT.update;
  TT.update = dt => {
    tJogo += dt; const p = S.player;
    if (window.__traco && p.x > __traco[0] && p.x < __traco[1] && Math.round(tJogo * 240) % 6 === 0) ev.push({ tr: 1, t: +tJogo.toFixed(2), x: Math.round(p.x), b: Math.round(p.y + p.h), vy: Math.round(p.vy), g: p.gliding ? 1 : 0, j: I.jump ? 1 : 0, dj: p.dj ? 1 : 0, og: p.onGround ? 1 : 0, pl: planar ? 1 : 0 });
    if (S.mode === 'play' && !S.cine) {
      const t = tela(p.x); if (t !== telaAtual) { telaAtual = t; log.push({ tela: t, t: +tJogo.toFixed(2), hp: p.hp, biscoitos: S.cookies }); }
      const frente = p.x + p.w, pc = p.x + p.w / 2, ok = p.onGround && tJogo - ultimoPulo > 0.15;
      solta -= dt; if (p.onGround) { planar = false; duploFeito = false; solta = 0; }
      if (!S.arena) {
        I.left = false; I.right = true;
        // segura o pulo: sobe mais alto e, depois do topo, plana até pisar de novo
        I.jump = !p.onGround && solta <= 0 && (planar || tJogo - ultimoPulo < 0.3);
        // beirada à frente: pula e vai planar
        // (em cima de uma tábua com chão embaixo, ele só desce andando)
        if (ok && !chao(frente + 8)) { pula(); planar = true; }
        // galinha à frente, no chão: pula nela
        else if (ok && S.enemies.some(e => e.alive && e.x > p.x && e.x - frente < 60 && Math.abs((e.y + e.h) - (p.y + p.h)) < 40)) { pula(); }
        // debandada vindo: pula quando faltam ~0,25 s
        else if (ok && S.runners.some(r => r.kind === 'run' && !r.air && r.x > pc && (r.x - frente) / (Math.abs(r.vx) + 310) < 0.25)) { pula(); }
        // o espantalho à frente (ainda em pé): pula por cima (quica na cabeça dele)
        else if (ok && C.SCARE && !S.scare.hit && C.SCARE.x - 27 > frente - 10 && C.SCARE.x - 27 - frente < 50) pula();
        // chocolate à frente: pula por cima
        else if (ok && S.items.some(i => i.type === 'choco' && !i.got && i.x - 20 > frente - 10 && i.x - 20 - frente < 46)) pula();
        // no topo do pulo sobre um vão: se planando não alcança o outro lado, faz a pirueta (e continua planando depois)
        if (planar && !p.onGround && !duploFeito && p.dj && p.vy > 0 && !chao(pc)) {
          const alvo = proxChao(pc), queda = Math.max(0, C.GROUND - (p.y + p.h)), q = p.egg > 0 ? C.EGG.fall : 135, alcance = queda / q * Math.abs(p.vx || 310);
          const sobPlat = TT.SOLIDS.some(s => s.oneWay && (!s.trail) && s.y > p.y + p.h && s.x < pc + alcance && s.x + s.w > pc);
          if (alvo - pc > alcance && !sobPlat) { I.jumpPressed = true; duploFeito = true; }
        }
        // caindo sobre o vazio sem planar (soltou?): pirueta de socorro
        if (!p.onGround && p.vy > 120 && !duploFeito && p.dj && !chao(pc) && p.y + p.h > C.GROUND - 30) { I.jumpPressed = true; I.jump = true; duploFeito = true; planar = true; }
      } else {
        const F = S.fox, fc = F.x + F.w / 2, d = fc - pc, A0 = C.ARENA_X + 40, A1 = C.ARENA_X + C.W - 40;
        const fogos = C.fires.filter(f => f.x > C.ARENA_X), baixo = ['tired', 'bonk', 'eat'].includes(F.state) && F.hp === 3; // (2.1) depois do 1º coração o pulo comum não acerta mais
        I.left = I.right = false;
        if (F.hp <= 0) { I.jump = false; }
        else if (F.state === 'air' || (F.state === 'wind' && F.atk === 'pounce')) { // o bote: sai de onde ele vai cair
          const alvo = F.state === 'air' ? F.tx : pc; const vai = pc < alvo ? -1 : 1; const dest = vai < 0 ? A0 : A1;
          I.right = vai > 0 && pc < dest; I.left = vai < 0 && pc > dest; I.jump = !p.onGround && p.vy > -40 && false;
          if (F.state === 'air' && Math.abs(pc - F.tx) < 120 && ok && F.vy > 0 && (C.GROUND - F.y - F.h) < 140) { pula(); }
        }
        else if (F.state === 'dash' || (F.state === 'wind' && F.atk === 'dash')) { // a corrida: pula e plana por cima quando ele chega
          const vx = F.vx || F.dir * 600, folga = Math.abs(d) - (F.w / 2 + p.w / 2);
          if (F.state === 'dash' && Math.sign(vx) === Math.sign(-d) && ok && folga / Math.abs(vx) < 0.3) { pula(); planar = true; }
          I.jump = !p.onGround && planar;
          if (!p.onGround && Math.abs(d) < F.w) { I.right = d < 0; I.left = d > 0; }
        }
        else if (baixo) { // de lombo baixo: corre até ele e pisa
          I.right = d > 8; I.left = d < -8; I.jump = !p.onGround && tJogo - ultimoPulo < 0.3;
          if (ok && Math.abs(d) < 140) pula();
        }
        else if (F.state === 'hurt' || F.state === 'roar') { const dest = d > 0 ? A0 : A1; I.right = dest > pc + 20; I.left = dest < pc - 20; I.jump = false; }
        else { // sobe no ar quente da fogueira mais longe dele e desce planando na crina
          const fogo = fogos.reduce((a, f) => Math.abs(f.x - fc) > Math.abs(a.x - fc) ? f : a, fogos[0]);
          if (p.onGround) { lado = 0; const dx = fogo.x - pc; I.right = dx > 10; I.left = dx < -10; I.jump = false;
            if (Math.abs(dx) < 30 && ok && !(S.fireOff > 0)) { pula(); planar = true; } }
          else { I.jump = planar || tJogo - ultimoPulo < 0.3;
            // subindo na coluna: fica nela até o alto; lá em cima vai até ficar sobre ele
            const alto = p.y < C.FIRE.top + 60;
            if (alto || p.vy > 0 && Math.abs(fogo.x - pc) > 70) { const alvo = fc + (F.vx || 0) * 0.4; I.right = alvo > pc + 12; I.left = alvo < pc - 12; }
            else { const dx = fogo.x - pc; I.right = dx > 8; I.left = dx < -8; } }
        }
      }
    } else { I.left = I.right = false; I.jump = false; }
    u(dt);
  };
});
const traco = process.argv[4] ? process.argv[4].split(',').map(Number) : null, cp = process.argv[3] != null && process.argv[3] !== '-' ? +process.argv[3] : -1;
await pg.evaluate(([tr, cp]) => { window.__traco = tr; TT.start(); if (cp >= 0) { __tintim.S.cine = null; __tintim.S.checkpoint = cp; __tintim.S.tut.learned = true; TT.retry(); } }, [traco, cp]);
const limite = +(process.env.LIMITE || 14 * 60);
let fotos = 0, ultimaFoto = 0, morte = 0; const t0 = Date.now();
while (Date.now() - t0 < limite * 1000) {
  await pg.waitForTimeout(250);
  const st = await pg.evaluate(() => ({ m: __tintim.state, x: Math.round(__tintim.player.x), arena: __tintim.S.arena }));
  if (st.m === 'lose') { morte++; await pg.evaluate(n => window.__ev.push({ n: 'MORTE', k: n, x: Math.round(__tintim.player.x) }), morte); await pg.waitForTimeout(1800); await pg.evaluate(() => TT.retry()); await until(() => __tintim.state === 'play', null, 15000); continue; }
  if (st.m === 'win' || st.m === 'winning') { await pg.waitForTimeout(1500); break; }
  if (Date.now() - ultimaFoto > 4000 && st.m === 'play') { ultimaFoto = Date.now();
    const d = await pg.evaluate(() => new Promise(res => requestAnimationFrame(() => res(document.querySelector('canvas').toDataURL('image/jpeg', 0.82)))));
    fs.writeFileSync(`${out}/f${String(fotos++).padStart(3, '0')}-x${st.x}.jpg`, Buffer.from(d.split(',')[1], 'base64')); }
}
const r = await pg.evaluate(() => ({ log: window.__log, ev: window.__ev, modo: __tintim.state, biscoitos: __tintim.S.cookies, total: __tintim.S.items.filter(i => i.type === 'cookie').length, perdidos: __tintim.S.hpLost, tut: __tintim.S.tut, x: Math.round(__tintim.player.x) }));
fs.writeFileSync(`${out}/partida.json`, JSON.stringify(r, null, 1));
console.log('fim:', r.modo, '| x', r.x, '| mortes:', morte, '| corações perdidos:', r.perdidos, '| biscoitos:', r.biscoitos, 'de', r.total, '| aula do planar, tentativas:', r.tut.tries || 0, '| tempo real', Math.round((Date.now() - t0) / 1000), 's | fotos', fotos);
console.log(errs.slice(0, 5).join(' | ') || 'sem erros'); await b.close(); })();
