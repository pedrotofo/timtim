// Laço principal, trilha/efeitos ligados aos eventos, e qualidade adaptativa.
(() => {
'use strict';
const TT = window.TT, S = TT.S, R = TT.R;

const sfxOn = (ev, name) => TT.on(ev, () => TT.sfx(name));
sfxOn('sniff', 'sniff'); sfxOn('reveal', 'reveal'); sfxOn('toy', 'toy'); sfxOn('jump', 'jump'); sfxOn('jump2', 'jump2'); TT.on('friend', e => TT.sfx(e.kind === 'chi-pb' ? 'yapZara' : 'yapElvis')); sfxOn('gift', 'gift'); sfxOn('land', 'land'); { let n = 0, at = 0; const ESC = [0, 2, 4, 5, 7, 9, 11, 12]; TT.on('cookie', () => { const a = performance.now(); n = a - at < 900 ? Math.min(n + 1, 7) : 0; at = a; TT.sfx('cookie', Math.pow(2, ESC[n] / 12)); }); } /* (4/12) biscoitos pegos em fileira sobem a escala, um degrau cada, até uma oitava; parou 0,9 s, volta ao tom normal. O som é o mesmo do Artlist, só tocado mais agudo */ sfxOn('power', 'power'); TT.on('stomp', e => { TT.sfx('thud'); TT.sfx(e.boss ? 'stomp' : TT.FASE === 3 ? 'crowSmall' : 'pigeon'); }); sfxOn('hurt', 'hurt');
sfxOn('bark', 'bossWoof'); sfxOn('bigBark', 'bigBark'); sfxOn('bonk', 'bonk'); sfxOn('pound', 'pound'); TT.on('throw', e => { TT.sfx('throwBall'); TT.sfx(e.kind === 'chi-pb' ? 'yapZara' : 'yapElvis'); }); sfxOn('chew', 'squeak'); sfxOn('shrug', 'boing'); sfxOn('choco', 'choco'); sfxOn('checkpoint', 'checkpoint'); sfxOn('bossIntro', 'boss'); sfxOn('finalBlow', 'final'); sfxOn('laugh', 'laugh'); sfxOn('goal', 'final'); { let gAt = 0; TT.on('glide', () => { const n = performance.now(); if (n - gAt > 600) TT.sfx('glide'); gAt = n; }); } sfxOn('monkeyFree', 'squeak'); sfxOn('monkeyLand', 'gift');
// Arraial: raposa, galinhas assustadas e as brincadeiras
sfxOn('foxIntro', 'boss'); TT.on('foxRoar', () => TT.sfx(TT.FASE === 3 ? 'crowCaw' : 'bigBark')); // (no quadro, o grasnado do corvo) sfxOn('foxEat', 'squeak'); sfxOn('fruitLand', 'land'); sfxOn('henRevenge', 'henCoop'); sfxOn('foxPounce', 'jump2'); sfxOn('foxDodge', 'boing'); { let ck = 0; TT.on('cluck', () => TT.sfx(TT.FASE === 3 ? 'crowSmall' : ++ck % 2 ? 'cluck1' : 'cluck2')); } // na fase 3 quem se assusta são corvos (antes cacarejavam) sfxOn('splash', 'gift'); sfxOn('hoop', 'star'); sfxOn('note', 'ui'); sfxOn('foxDash', 'bossWoof'); sfxOn('foxSniff', 'squeak'); sfxOn('bossJump', 'jump2'); sfxOn('gold', 'star'); sfxOn('henBounce', 'henFlap'); sfxOn('henJump', 'henFlap');
// fase 3: o Corvo-Borrão (bater de asas, tubo caindo, tinta espirrando, bicadas) e o Van Gogh comemorando
sfxOn('crowFly', 'crowWings'); sfxOn('crowDrop', 'throwBall'); sfxOn('tubeSplat', 'choco'); sfxOn('crowPeck', 'thud'); sfxOn('crowRed', 'pound');
sfxOn('swoopWarn', 'pigeon'); sfxOn('swoop', 'diveWhistle'); sfxOn('crowCaw', 'crowCaw'); sfxOn('crowDiveWarn', 'diveWhistle'); sfxOn('crowDefeated', 'crowCaw'); sfxOn('swirlIn', 'swirl'); sfxOn('swirlOut', 'swirl'); sfxOn('egg', 'eggCrack');
TT.on('foxHit', () => TT.sfx(TT.FASE === 3 ? 'crowCaw' : 'yelp')); TT.on('foxDefeated', () => { if (TT.FASE !== 3) TT.sfx('whimper'); }); sfxOn('brushLand', 'land'); sfxOn('vgHappy', 'gift');
TT.on('start', () => { TT.music(S.arena ? 'boss' : 'level'); TT.audioDuck(false); TT.ambience(true, S.arena ? 0.5 : 1); });
// (2.0) passos com o som do piso, um farfalhar de vez em quando no mato, e o ambiente da fase (mais baixo na luta, mudo na pausa e na derrota)
{ let ult = 0; TT.on('step', e => { let k = 1 + Math.floor(Math.random() * 4); if (k === ult) k = k % 4 + 1; ult = k; TT.sfx((e.wood ? 'stepMadeira' : 'stepGrama') + k); if (!e.wood && Math.random() < 0.12) TT.sfx('rustle'); }); }
TT.on('cineEnd', e => { if (e.type === 'boss' || e.type === 'fox') TT.ambience(true, 0.5); }); TT.on('lose', () => TT.ambience(false)); TT.on('win', () => TT.ambience(true, 0.6));
TT.on('pause', () => TT.ambience(true, 0.25)); TT.on('resume', () => TT.ambience(true, S.arena ? 0.5 : 1));
TT.on('bossIntro', () => TT.music(null)); TT.on('foxIntro', () => TT.music(null));
TT.on('cineEnd', e => { if (e.type === 'boss' || e.type === 'fox') TT.music('boss'); });
TT.on('rematch', () => TT.music('boss'));
TT.on('finalBlow', () => TT.music(null));
TT.on('win', () => TT.sfx('win'));
TT.on('lose', () => { TT.music(null); TT.sfx('lose'); });
TT.on('pause', () => TT.audioDuck(true)); TT.on('resume', () => TT.audioDuck(false));


if (TT.noWebGL || !R || !R.frame) return;
const qp = new URLSearchParams(location.search).get('q'); // ?q=0..2 fixa a qualidade (para testes)
if (qp !== null) R.setQuality(+qp);
let last = performance.now(), acc = 0, n = 0, warm = 0, step = 0;
const STEP = 1 / 240;
TT.on('start', () => { warm = 2; acc = 0; n = 0; });
function loop(now) {
  const raw = (now - last) / 1000, dt = Math.min(0.033, raw); last = now;
  TT.pollPad();
  // as regras andam em passos fixos de 1/240 s: o pulo sai com a mesma altura em qualquer computador e em qualquer tela
  // (antes o passo era o tempo do quadro e o pulo ia de 149 px a 30 quadros por segundo a 161 px a 144)
  step += dt; let k = 0;
  while (step >= STEP && k < 10) { TT.update(STEP); step -= STEP; k++; }
  R.frame(dt);
  TT.uiFrame();
  // qualidade adaptativa: abaixo de ~45 quadros por segundo, simplifica (sem desfoque → sem sombras/pós)
  warm -= raw;
  if (qp === null && warm < 0 && S.mode === 'play' && raw < 0.5) { acc += raw; n++; if (acc > 2.5) { if (n / acc < 45 && R.quality > 0) R.setQuality(R.quality - 1); acc = 0; n = 0; } }
  requestAnimationFrame(loop);
}
requestAnimationFrame(loop);
window.__tintim = { get state() { return S.mode; }, get player() { return S.player; }, get boss() { return S.boss; }, get storyScene() { return TT.storyScene ? TT.storyScene() : -1; }, S, R };
})();
