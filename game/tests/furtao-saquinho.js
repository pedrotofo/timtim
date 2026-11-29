// O Furtão tira os ataques de um saquinho embaralhado, não de um sorteio solto.
//
// Por que existe: até 28/11/2026 o ataque saía de `pick[Math.floor(Math.random() * pick.length)]`
// (updateBoss, game.js). Com a lista de três ataques da última fase da luta, quantos SALTOS
// (pound) caíam numa partida era sorte — e o salto é o ataque caro, o que empurra o Timtim para
// um canto. Medido em duas corridas do jogador automático: a MESMA luta custava 2 ou 4 corações.
// Para uma criança isso é a diferença entre "difícil" e "injusto", e sem culpa dela.
//
// O conserto não mexe em ataque nenhum (mudar o que o chefão faz já foi reprovado duas vezes:
// lobo-guará em 26/11, Corvo-Borrão em 27/11). Mexe só na ORDEM: os ataques entram num saquinho
// embaralhado e saem um por vez até o saquinho esvaziar. Quem joga continua sem saber qual vem
// agora; o que acaba é a partida que sai barata e a que sai caríssima.
//
// O que é conferido aqui:
//   1. em cada rodada (um saquinho) cada ataque sai exatamente uma vez;
//   2. nenhum ataque sai duas vezes seguidas, nem na virada de um saquinho para o outro;
//   3. a ordem continua embaralhada (as rodadas não são todas iguais) — senão viraria decoreba;
//   4. nas fases iniciais da luta, com menos ataques na lista, nada quebra.
//
// Uso: node game/tests/furtao-saquinho.js [url]
const { chromium } = require('playwright');
(async () => {
  const url = (process.argv[2] || 'http://localhost:8765/') + '?fase=1&q=0&r=fs' + Date.now();
  const b = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader',
    '--ignore-gpu-blocklist', '--autoplay-policy=no-user-gesture-required'] });
  const pg = await b.newPage({ viewport: { width: 640, height: 360 } });
  const errs = []; pg.on('pageerror', e => errs.push(e.message));
  const ev = (f, a) => pg.evaluate(f, a);
  const check = (ok, msg) => { console.log((ok ? 'ok   ' : 'FALHA') + ' ' + msg); if (!ok) process.exitCode = 1; };
  const until = (f, ms = 20000) => pg.waitForFunction(f, null, { timeout: ms, polling: 20 }).then(() => true, () => false);

  await pg.goto(url);
  await until(() => window.__tintim && __tintim.R.ready && __tintim.state === 'title', 120000);
  await ev(() => { TT.start(); const S = __tintim.S; S.cine = null; S.mode = 'play'; });

  // Colhe N escolhas seguidas do chefão com `hp` corações. Em vez de esperar a luta inteira (cada
  // ataque leva segundos de jogo), devolve o chefão para 'idle' com o relógio zerado depois de
  // cada escolha: é exatamente o trecho de código que escolhe, rodando N vezes.
  const colhe = (hp, n) => ev(([hp, n]) => {
    const S = __tintim.S, C = TT.C, p = __tintim.player, B = S.boss;
    S.arena = true; S.cine = null; S.bossSeen = true; S.waves = []; S.ball = null;
    B.x = C.ARENA_X + 400; B.y = C.GROUND - B.h; B.vx = 0; B.vy = 0;
    B.bag = []; B.bagPool = ''; B.last = '';                 // saquinho novo, como numa luta nova
    Object.assign(p, { x: C.ARENA_X + 120, y: C.GROUND - p.h - 1, vx: 0, vy: 0, onGround: true, inv: 999, hp: 3 });
    const saiu = [];
    for (let i = 0; i < n * 40 && saiu.length < n; i++) {
      B.hp = hp; B.ballT = 99;                               // a bolinha não entra no meio da colheita
      B.state = 'idle'; B.t = 0; B.cd = 0; B.y = C.GROUND - B.h; B.vy = 0;
      TT.update(1 / 240);
      if (B.state === 'wind' && B.atk) saiu.push(B.atk);
    }
    return saiu;
  }, [hp, n]);

  // --- a última fase da luta: três ataques na lista (investida, latido, salto) ---
  const RODADA = 3, N = RODADA * 10;
  const tres = await colhe(1, N);
  check(tres.length === N, `colheu ${tres.length} escolhas do chefão na última fase da luta (de ${N})`);
  console.log('     ordem: ' + tres.join(' ').replace(/charge/g, 'investida').replace(/bark/g, 'latido').replace(/pound/g, 'salto'));

  // 1) cada rodada de três traz cada ataque uma vez
  const rodadas = []; for (let i = 0; i + RODADA <= tres.length; i += RODADA) rodadas.push(tres.slice(i, i + RODADA));
  const tortas = rodadas.filter(r => new Set(r).size !== RODADA);
  check(tortas.length === 0, `em cada rodada de ${RODADA} ataques, cada um sai uma vez só`
    + (tortas.length ? ` — ${tortas.length} rodada(s) torta(s), ex.: ${tortas[0].join(',')}` : ''));

  // o mesmo dito pelo lado que importa para a criança: o salto não some nem vem três vezes
  const saltos = rodadas.map(r => r.filter(a => a === 'pound').length);
  check(saltos.every(s => s === 1), `o salto (o ataque caro) sai uma vez por rodada, nunca nenhuma nem duas`
    + (saltos.every(s => s === 1) ? '' : ` — contagens: ${saltos.join(',')}`));

  // 2) nunca duas vezes seguidas, inclusive na virada de uma rodada para a outra
  const seguidos = tres.filter((a, i) => i > 0 && a === tres[i - 1]);
  check(seguidos.length === 0, 'nenhum ataque sai duas vezes seguidas'
    + (seguidos.length ? ` — ${seguidos.length} repetição(ões)` : ''));

  // 3) a ordem continua embaralhada: não dá para decorar
  const distintas = new Set(rodadas.map(r => r.join(',')));
  check(distintas.size > 1, `a ordem varia de uma rodada para a outra (${distintas.size} ordens diferentes em ${rodadas.length} rodadas)`);

  // 4) as fases iniciais da luta, com a lista menor
  const um = await colhe(3, 6);
  check(um.length === 6 && um.every(a => a === 'charge'), 'no começo da luta, com um ataque só na lista, sai sempre a investida');
  const dois = await colhe(2, 10);
  const parSeguidos = dois.filter((a, i) => i > 0 && a === dois[i - 1]);
  const soOsDois = dois.every(a => a === 'charge' || a === 'bark');
  check(dois.length === 10 && soOsDois && parSeguidos.length === 0,
    'na fase do meio, com dois ataques, eles se alternam sem repetir' + (dois.length ? ` (${dois.join(',')})` : ''));

  console.log(errs.length ? 'erros no console: ' + errs.slice(0, 3).join(' | ') : 'sem erros');
  if (errs.length) process.exitCode = 1;
  await b.close();
})();
