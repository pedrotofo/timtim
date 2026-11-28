// chefes.js — regressão do item 23 do laudo: o lobo-guará escolhe o ataque por estado e distância,
// e não por sorteio puro.
//
// O defeito (game.js:320): `f.atk = ph >= 1 && !f.roarCd && Math.random() < 0.35 ? 'roar'
// : Math.random() < 0.55 ? 'pounce' : 'dash'` — sorteio sem anti-repetição e sem olhar a distância,
// enquanto o Furtão da fase 1 já filtrava o último ataque. O padrão certo existia no projeto, numa
// fase só. E no último coração havia 45% de chance de emendar bote com corrida usando 0,30 s de
// aviso, pousando onde o jogador estava.
//
// Uso: node game/tests/chefes.js [url-base]
const { chromium } = require('playwright');
const http = require('http'), fs = require('fs'), path = require('path');

const RAIZ = path.join(__dirname, '..', '..'), GAME = path.join(RAIZ, 'game');
const TIPO = { '.html': 'text/html', '.js': 'text/javascript', '.json': 'application/json',
  '.png': 'image/png', '.jpg': 'image/jpeg', '.webp': 'image/webp', '.mp3': 'audio/mpeg',
  '.mp4': 'video/mp4', '.webmanifest': 'application/manifest+json', '.svg': 'image/svg+xml' };
const servidor = () => http.createServer((req, res) => {
  const rel = decodeURIComponent(req.url.split('?')[0]).replace(/^\/+/, '') || 'index.html';
  const alvo = path.join(GAME, rel);
  if (!path.resolve(alvo).startsWith(path.resolve(GAME))) { res.writeHead(403).end(); return; }
  fs.readFile(alvo, (e, b) => e ? res.writeHead(404).end()
    : res.writeHead(200, { 'Content-Type': TIPO[path.extname(alvo)] || 'application/octet-stream' }).end(b));
});

const falhas = [];
const confere = (nome, ok, detalhe) => {
  console.log(`${ok ? '  ok  ' : ' FALHA'} ${nome}${detalhe ? ' — ' + detalhe : ''}`);
  if (!ok) falhas.push(nome);
};

// Põe a luta do lobo-guará em pé e devolve as decisões de ataque observadas.
//
// O Timtim anda devagar de um lado ao outro da arena, em vez de ficar preso a uma distância fixa:
// preso, ele saía da arena quando o chefe encostava na parede e o jogo o empurrava para o colo do
// chefe — a distância media 493 px e valia 39. Andando, as distâncias variam sozinhas e são lidas
// no instante da decisão, que é o que a regra fala.
async function lutar(pg, { hp, n }) {
  await pg.evaluate(hp => {
    const S = TT.S, f = S.fox, p = S.player, C = TT.C;
    f.hp = hp; f.state = 'idle'; f.cd = 0.4; f.t = 0; f.last = ''; f.roarCd = 0;
    TT.demo.noHurt = true;
    window.__atk = [];
    const orig = TT.update;
    let estado = f.state, t0 = 0, dist0 = 0;
    TT.update = dt => {
      const a = C.ARENA_X + 150, b = C.ARENA_X + C.W - 210;      // vai e volta dentro da arena
      p.x = a + (b - a) * (0.5 + 0.5 * Math.sin(S.clock * 0.85));
      p.vx = 0; p.vy = 0; p.y = C.GROUND - p.h; p.inv = 9;
      S.fruit = null; S.gifts.length = 0;                        // sem fruta: ela desvia o chefe para 'toFruit'
      // acelera as esperas do chefe (fuçar o chão, tontura da parede, comer) para o teste não levar
      // quatro minutos. NÃO toca na escolha do ataque nem no aviso, que é o que está sendo medido.
      if (['tired', 'bonk', 'eat'].includes(f.state) && f.t > 0.22) f.t = 99;
      if (f.state === 'idle' && f.cd > 0.25) f.cd = 0.25;
      const antes = f.state, d = Math.abs((p.x + p.w / 2) - (f.x + f.w / 2));
      orig(dt);
      // qualquer entrada em 'wind' zera o cronômetro, não só a que vem de 'idle': a emenda do 3º
      // coração entra em 'wind' vindo de 'air', e era exatamente ela que tinha o aviso curto.
      if (antes !== 'wind' && f.state === 'wind') { t0 = S.clock; dist0 = d; }
      if (antes === 'wind' && f.state !== 'wind')
        window.__atk.push({ atk: f.atk, aviso: +(S.clock - t0).toFixed(3), dist: Math.round(dist0) });
      estado = f.state;
    };
  }, hp);
  await pg.waitForFunction(k => window.__atk.length >= k, n, { timeout: 90000, polling: 60 }).catch(() => {});
  return pg.evaluate(() => window.__atk);
}

(async () => {
  let srv = null, base = process.argv[2];
  if (!base) { srv = servidor(); await new Promise(ok => srv.listen(0, '127.0.0.1', ok)); base = `http://localhost:${srv.address().port}/`; }
  const nav = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader',
    '--ignore-gpu-blocklist', '--autoplay-policy=no-user-gesture-required'] });
  const ctx = await nav.newContext({ viewport: { width: 960, height: 540 } }), pg = await ctx.newPage();
  const erros = []; pg.on('pageerror', e => erros.push(e.message));

  await pg.goto(`${base}?fase=2&q=0`);
  await pg.waitForFunction(() => window.__tintim && __tintim.R.ready, null, { timeout: 60000, polling: 100 });
  await pg.waitForTimeout(600); await pg.click('#btnStart').catch(() => {});
  await pg.waitForTimeout(500); await pg.keyboard.press('Enter').catch(() => {});
  await pg.waitForTimeout(900); await pg.keyboard.press('Space').catch(() => {});
  await pg.waitForFunction(() => __tintim.state === 'play', null, { timeout: 40000, polling: 50 });
  await pg.waitForFunction(() => !__tintim.S.cine, null, { timeout: 40000, polling: 50 }).catch(() => {});
  // entra na arena e deixa a cartela do chefe passar
  await pg.evaluate(() => { const p = __tintim.player; p.x = TT.C.ARENA_X + 300; p.inv = 9999; });
  await pg.waitForFunction(() => __tintim.S.arena, null, { timeout: 30000, polling: 50 });
  await pg.waitForFunction(() => !__tintim.S.cine, null, { timeout: 40000, polling: 50 }).catch(() => {});

  const DMIN = 260, DMAX = 620;                     // FOXC.dashMin / FOXC.pounceMax
  const d = await lutar(pg, { hp: 3, n: 18 });
  // o leque que a regra deixa para cada distância (com 3 corações não há latido)
  const leque = x => (x.dist > DMIN ? 1 : 0) + (x.dist < DMAX ? 1 : 0);

  // 1. onde cabe mais de um ataque, ele não repete o anterior (o Furtão da fase 1 já fazia isso).
  // Onde só cabe um, repetir é o certo: de 689 px o bote não alcança e só resta a corrida.
  const comEscolha = d.filter((a, i) => i && leque(a) > 1);
  const repetidos = d.filter((a, i) => i && leque(a) > 1 && a.atk === d[i - 1].atk);
  confere('onde cabe mais de um ataque, nenhum repete o anterior',
    comEscolha.length >= 4 && repetidos.length === 0,
    `${d.length} ataques, ${comEscolha.length} com escolha, ${repetidos.length} repetidos (${d.map(a => a.atk[0] + a.dist).join(' ')})`);

  // 2. a corrida precisa de pista: de perto ela atropela antes de dar para ler o aviso
  const dashPerto = d.filter(a => a.atk === 'dash' && a.dist <= DMIN);
  confere('nenhuma corrida escolhida de perto',
    d.some(a => a.atk === 'dash') && dashPerto.length === 0,
    `${d.filter(a => a.atk === 'dash').length} corridas, a mais curta a ${Math.min(...d.filter(a => a.atk === 'dash').map(a => a.dist))} px`);

  // 3. o bote só de onde ele alcança
  const botLonge = d.filter(a => a.atk === 'pounce' && a.dist >= DMAX);
  confere('nenhum bote escolhido de longe demais',
    d.some(a => a.atk === 'pounce') && botLonge.length === 0,
    `${d.filter(a => a.atk === 'pounce').length} botes, o mais longe a ${Math.max(...d.filter(a => a.atk === 'pounce').map(a => a.dist))} px`);

  // 4. último coração: nenhum aviso abaixo do aviso normal da rodada (a emenda de 0,30 s)
  const ultimo = await lutar(pg, { hp: 1, n: 16 });
  const curto = ultimo.filter(a => a.aviso < 0.45);
  confere('último coração: nenhum aviso abaixo de 0,45 s',
    ultimo.length >= 10 && curto.length === 0,
    `${ultimo.length} ataques, menor aviso ${Math.min(...ultimo.map(a => a.aviso)).toFixed(2)} s`);

  confere('sem erro de página', erros.length === 0, erros.join(' | '));
  await nav.close(); if (srv) srv.close();
  console.log(falhas.length ? `\nchefes.js: ${falhas.length} falha(s)` : '\nchefes.js: verde');
  process.exitCode = falhas.length ? 1 : 0;
})();
