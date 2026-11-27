// Mapa e capa (polimento de 27/11): o que o jogador precisa para entender o mapa sem ninguém explicar.
// 1) na capa, Jogar é o botão que chama o olho (cheio), Brinquedos fica discreto;
// 2) da capa para o mapa a íris fecha e abre (sem corte seco);
// 3) parado numa fase liberada, aparece a placa "▶ JOGAR" em cima do Timtim, e tocar nela abre o card da fase;
// 4) andar de uma fase para a vizinha leva menos de 2 s (antes 4 a 5 s);
// 5) o mapa tem um botão de voltar à capa (no celular não havia caminho de volta);
// 6) cada fase mostra o que já é seu: presente (fase vencida) e brinquedo escondido (achado);
// 7) a estante: um nicho por fase, tocar mostra o que falta.
const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  let ok = 0, falhas = 0; const conf = (c, msg) => { if (c) { ok++; console.log('ok', msg); } else { falhas++; console.log('FALHA', msg); } };
  const pg = await b.newPage({ viewport: { width: 960, height: 540 } }); pg.on('pageerror', e => console.log('ERRO', e.message));
  const ev = (fn, a) => pg.evaluate(fn, a), ate = (fn, ms = 6000) => pg.waitForFunction(fn, null, { timeout: ms, polling: 50 }).then(() => true, () => false);
  const abre = async (prog, toys) => { await pg.goto('http://localhost:8765/?q=0&r=a' + Date.now());
    await ev(([p, t]) => { localStorage.setItem('tintim-fases', JSON.stringify(p)); localStorage.setItem('tintim-toys', JSON.stringify(t)); }, [prog, toys]);
    await pg.goto('http://localhost:8765/?q=0&r=b' + Date.now());
    await pg.waitForFunction(() => window.__tintim && __tintim.R.ready && __tintim.state === 'title', null, { timeout: 120000, polling: 100 }); await pg.waitForTimeout(600);
    await pg.keyboard.press('Shift'); await pg.waitForTimeout(400); }; // passa pela tela "aperte para começar" (ela fica com o primeiro toque, que libera o som)

  // 1) a capa
  await abre({}, {});
  const bt = await ev(() => { const a = getComputedStyle(document.getElementById('btnStart')), s = getComputedStyle(document.getElementById('btnShelf'));
    return { a: a.backgroundImage, fa: parseFloat(a.fontSize), fs: parseFloat(s.fontSize) }; });
  conf(/linear-gradient\(rgb\(255, 196, 110\)/.test(bt.a) && bt.fa > bt.fs, 'na capa, Jogar é cheio e maior que Brinquedos');
  // 2) íris na passagem capa → mapa
  await ev(() => { window.__iris = false; new MutationObserver(() => { if (document.getElementById('iris').classList.contains('closed')) window.__iris = true; }).observe(document.getElementById('iris'), { attributes: true }); });
  await ev(() => document.getElementById('btnStart').click());
  conf(await ate(() => TT.mapa.isOpen(), 4000) && await ev(() => window.__iris), 'Jogar fecha a íris antes de mostrar o mapa');
  conf(await ate(() => !document.getElementById('iris').classList.contains('closed'), 2000), 'e a íris abre de novo sobre o mapa');
  // 3) a placa JOGAR
  conf(await ate(() => TT.mapa.state().placa, 2000), 'parado no Parque, aparece a placa de JOGAR em cima do Timtim');
  // 5) voltar
  conf(await ev(() => !document.getElementById('btnMapaVoltar').hidden && document.querySelector('#btnMapaVoltar img').naturalWidth > 0), 'o mapa tem o botão de voltar, com o letreiro de pixel');
  await ev(() => document.getElementById('btnMapaVoltar').click());
  conf(await ate(() => !TT.mapa.isOpen() && __tintim.state === 'title', 3000), 'voltar fecha o mapa e mostra a capa de novo');
  // 3b) tocar na placa abre o card da fase
  await ev(() => document.getElementById('btnStart').click()); await ate(() => TT.mapa.isOpen() && TT.mapa.state().placa, 4000); await pg.waitForTimeout(300);
  const pos = await ev(() => { const q = TT.mapa.state().placa, t = TT.mapa.tela(); return { x: t.x + (q.x + q.w / 2) * t.k, y: t.y + (q.y + 6) * t.k }; });
  await ev(p => document.querySelector('#mapa canvas').dispatchEvent(new PointerEvent('pointerdown', { clientX: p.x, clientY: p.y, bubbles: true })), pos); // o toque na placa
  conf(await ate(() => document.getElementById('title').classList.contains('story'), 3000), 'tocar na placa de JOGAR abre o card da fase');

  // 4) velocidade e 6) prêmios
  await abre({ 1: true, 2: true }, { sanfoninha: true });
  await ev(() => document.getElementById('btnStart').click()); await ate(() => TT.mapa.isOpen() && TT.mapa.state().placa, 4000);
  const pr = await ev(() => TT.mapa.state().premios);
  conf(pr && pr[0].presente && !pr[0].achado && pr[1].presente && pr[1].achado && !pr[2].presente && pr[3] === null, `cada fase sabe o que já é seu (${JSON.stringify(pr)})`);
  const t0 = await ev(() => { TT.mapa.walk(2); return performance.now(); });
  await ate(() => !TT.mapa.state().walking && TT.mapa.state().fase === 2, 6000); const dt = await ev(t0 => performance.now() - t0, t0);
  conf(dt < 2000, `do Quadro ao Arraial o Timtim anda em menos de 2 s (${Math.round(dt)} ms)`);
  conf(await ev(() => !document.getElementById('btnReset').hidden && document.querySelector('#btnReset img').naturalWidth > 0), 'com progresso, o botão de recomeçar aparece com o letreiro de pixel');

  // 7) a estante
  await ev(() => { TT.mapa.close(); document.getElementById('btnShelf').click(); }); await ate(() => document.getElementById('shelf').classList.contains('on'), 3000);
  const es = await ev(() => [...document.querySelectorAll('#nichos .placa span')].map(e => e.textContent).join('|'));
  conf(es === '1 de 2|2 de 2|0 de 2|Em breve|Em breve', `cada nicho conta o que já tem (${es})`);
  await ev(() => document.querySelectorAll('#nichos .nicho')[1].click());
  conf(await ev(() => /Chinela Amarela/.test(document.getElementById('shelfInfo').textContent) && /Sanfoninha/.test(document.getElementById('shelfInfo').textContent)), 'tocar no nicho do Arraial mostra a chinela e a sanfoninha');

  await ev(() => { localStorage.removeItem('tintim-fases'); localStorage.removeItem('tintim-toys'); });
  console.log(`\n${ok} ok, ${falhas} falhas`); await b.close(); process.exit(falhas ? 1 : 0);
})();
