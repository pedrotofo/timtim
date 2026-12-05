// Renderização 2.5D: um parque à noite pintado em camadas. Fundo em silhuetas com perspectiva atmosférica,
// flora luminosa, fachos de luar, vaga-lumes e pós-processamento (profundidade de campo, bloom, cor fria, vinheta).
// Todo o cenário é desenhado por código; só os personagens são imagens.
(() => {
'use strict';
const TT = window.TT, C = TT.C, S = TT.S;
const { W, H, GROUND, ARENA_X } = C;
const ARR = C.FASE >= 2, VG = C.FASE === 3, END = C.BOSS ? ARENA_X : C.LEVEL_END; // fase 2: o Arraial (a fase vai até a arena do lobo-guará, no fim)
const VG_AR = { 'vg-cadeira': 0.55, 'vg-cama': 1.4567, 'vg-cipreste': 0.3187, 'vg-girassol': 0.6773, 'vg-vaso': 0.8526, 'vg-mesa': 0.7958, 'vg-lampiao': 0.2942, 'vg-toldo': 2.8364, 'vg-moldura': 1.2964 };
const VG_PLAT = { 380: 'cama', 718: 'cadeira', 5000: 'toldo', 5500: 'toldo', 5280: 'mesa', 5730: 'mesa' }; // plataformas que são móveis do quadro (não ganham tábua)
// celular (dedo, não mouse): começa no nível do meio. A tela já tem muitos pixels; o nível máximo pesava e, quando o jogo
// baixava a qualidade sozinho no meio da fase, a imagem dava um tranco (sombras e desfoque sumindo de uma vez)
const MOBILE = matchMedia('(pointer: coarse)').matches;
// com os botões de toque na tela, a câmera mira mais baixo: o chão sobe e o Timtim anda acima dos botões
// (no iPhone ele corria escondido atrás do botão ▶, parecia que tinha sumido)
const DESCE = ('ontouchstart' in window || navigator.maxTouchPoints > 0) ? 16 : 0; // (46 subia demais e cortava o alto da tela)
const R = TT.R = { ready: false, quality: MOBILE ? 1 : 2, flash: 0 };
const cv = document.getElementById('c');
// three.js r187: as versões novas mudaram o jeito de calcular cor e luz. Estas três linhas mantêm o visual que
// já foi aprovado em todas as fases (cor sem conversão, luzes com a força e o alcance de antes).
const NOVO = +THREE.REVISION >= 155; // falso quando entrou o three.js antigo (aparelho sem WebGL 2): ele já calcula cor e luz do jeito de antes
THREE.ColorManagement.enabled = false;
if (NOVO) THREE.ShaderChunk.common = THREE.ShaderChunk.common.replace('return RECIPROCAL_PI * diffuseColor;', 'return diffuseColor;');
if (NOVO) THREE.ShaderChunk.lights_pars_begin = THREE.ShaderChunk.lights_pars_begin.replace(/float getDistanceAttenuation\([^)]*\)\s*\{[\s\S]*?\n\}/,
  'float getDistanceAttenuation( const in float lightDistance, const in float cutoffDistance, const in float decayExponent ) {\n\tif ( cutoffDistance > 0.0 && decayExponent > 0.0 ) return pow( saturate( - lightDistance / cutoffDistance + 1.0 ), decayExponent );\n\treturn 1.0;\n}');
let renderer;
try { renderer = new THREE.WebGLRenderer({ canvas: cv, antialias: false, powerPreference: 'high-performance' }); }
catch (e) { TT.noWebGL = true; TT.noWebGLmsg = String(e && e.message || e); return; }
const GL2 = renderer.capabilities.isWebGL2;
renderer.outputColorSpace = THREE.LinearSRGBColorSpace; // (r187) a saída sem conversão, como antes
renderer.shadowMap.enabled = true; renderer.shadowMap.type = NOVO ? THREE.PCFShadowMap : THREE.PCFSoftShadowMap; // (r187: o PCFSoft deixou de existir; o PCF novo já é macio)

const scene = new THREE.Scene();
scene.background = new THREE.Color(0x020a12);
const FOV = 28, CAM_D = (H / 2) / Math.tan(FOV * Math.PI / 360), CAM_Y = 272, LOOK_Y = 176;
const camera = new THREE.PerspectiveCamera(FOV, W / H, 60, 12000); R.camera = camera; R.scene = scene; R.THREE = THREE; // (para os testes acharem o Timtim na tela)

// paleta: do mais distante (claro, enevoado) ao mais próximo (quase preto)
const PAL = { far: '#14506a', mid: '#0b3447', near: '#06202d', back: '#04151d', front: '#010a0f',
  cyan: 0x6fe9ff, violet: 0xa98bff, warm: 0xffb866, mint: 0x7dffd0 };

// ---------------- texturas ----------------
{ let ultimo = performance.now(); const prog = THREE.DefaultLoadingManager.onProgress;
  THREE.DefaultLoadingManager.onProgress = (...a) => { ultimo = performance.now(); if (prog) prog(...a); };
  // uma imagem que nunca chega deixava o "Carregando…" na tela para sempre: 10 s sem nenhum arquivo novo, o jogo segue com o que tem
  const vigia = setInterval(() => { if (R.ready) return clearInterval(vigia); if (performance.now() - ultimo > 10000) { clearInterval(vigia); THREE.DefaultLoadingManager.onLoad(); } }, 1000); }
let aquecendo = false;
THREE.DefaultLoadingManager.onLoad = () => { if (R.ready || aquecendo) return; aquecendo = true;
  // (r187) os efeitos de luz são preparados em paralelo: a tela de carregamento não congela e a fase não engasga no começo
  warmUp().catch(() => {}).then(() => { R.ready = true; TT.emit('assetsReady'); }); }; // (antes disparava várias vezes: a 2ª apertava "Jogar" de novo e cortava a história da fase 2)
const TL = new THREE.TextureLoader();
const load = p => { const t = TL.load('assets/' + p); t.anisotropy = 4; return t; };
// as animações de vídeo são folhas enormes (até 4096 px). Juntas passavam de 380 MB na placa de vídeo, e o iPhone começava a
// jogar imagens fora: personagens piscando ou sumindo. No celular elas sobem em 75% do tamanho e sem mipmaps (cerca de 40% da memória);
// a tela do celular é pequena, a diferença não aparece.
const loadAnim = p => { const t = TL.load('assets/' + p, MOBILE ? tx => { const im = tx.image, c = document.createElement('canvas');
    c.width = Math.round(im.width * 0.75); c.height = Math.round(im.height * 0.75); c.getContext('2d').drawImage(im, 0, 0, c.width, c.height); tx.image = c; tx.needsUpdate = true; } : undefined);
  t.anisotropy = 4; if (MOBILE) { t.generateMipmaps = false; t.minFilter = THREE.LinearFilter; } return t; };
const AR = { 'tintim-idle': 232 / 220, 'tintim-run': 1.2143, 'tintim-jump': 270 / 200, 'tintim-fall': 240 / 220, 'tintim-hurt': 218 / 220,
  'tintim-win': 189 / 240, 'tintim-sniff': 282 / 220, 'tintim-glide': 353 / 220, galinha: 176 / 230, ovo: 223 / 160, 'brute-walk': 362 / 320, 'brute-charge': 454 / 253, 'brute-bark': 341 / 322, 'brute-ball': 413 / 265, 'brute-dizzy': 374 / 345, 'brute-down': 432 / 209, pigeon: 1.1381, 'monkey-front': 217 / 235, 'monkey-joy': 286 / 260,
  cookie: 129 / 90, 'chi-pb': 245 / 300, 'chi-br': 223 / 300 };
const TEX = {};
AR.choco = 1.25;
for (const k in AR) if (k !== 'choco') TEX[k] = load('sprites/' + k + '.png');
// o lobo-guará (chefão do Arraial) e o bilhete do correio elegante: artes do Google Flow, carregadas só na fase 2
if (C.FASE === 2) { const more = { 'guara-anda': 313 / 320, 'guara-agacha': 601 / 320, 'guara-bote': 470 / 320, 'guara-corre': 534 / 320, 'guara-tonta': 359 / 320, 'guara-uiva': 331 / 320, bilhete: 180 / 160, fruta: 132 / 140 };
  for (const k in more) { AR[k] = more[k]; TEX[k] = load('sprites/' + k + '.png'); }
  TEX['bandana-asa'] = load('sprites/bandana-asa.png'); }
// fase 3: o Corvo-Borrão usa as mesmas poses do lobo-guará (mesmos nomes), os corvos entram no lugar das galinhas,
// a carta ao Theo no lugar do bilhete, a tampinha no lugar da fruta, o tubo de tinta no lugar do ovo e a mancha de tinta no lugar do chocolate
if (C.FASE === 3) { const vg = { 'guara-anda': 0.9062, 'guara-agacha': 1.6, 'guara-bote': 0.9656, 'guara-corre': 1.7031, 'guara-tonta': 0.8906, 'guara-uiva': 0.9906,
    galinha: ['corvo', 1.2478], 'corvo-voa': 0.8696, bilhete: ['carta', 1.285], fruta: ['tampinha', 1.06], tubo: 0.465, 'vangogh-triste': 0.45, 'vangogh-feliz': 0.5575, pincel: 0.6423,
    cookie: 1.6758 }; /* (27/11) o biscoito do Quadro é pintado em pinceladas, ocre e creme com contorno azul-violeta: o laranja vivo das outras fases gritava no trigal e na noite estrelada */
  for (const k in vg) { const [f, ar] = Array.isArray(vg[k]) ? vg[k] : [k, vg[k]]; AR[k] = ar; TEX[k] = load('sprites/vg/' + f + '.png'); }
  TEX['bandana-asa'] = load('sprites/bandana-asa.png'); }
// tiras de quadros desenhados: corrida do Timtim (8), corrida dos chihuahuas e andar do pombo (4 cada)
const FRAMES = { 'tintim-run': 8, 'chi-pb-run': 4, 'chi-br-run': 4, pigeon: 4 };
for (const k in FRAMES) if (TEX[k]) TEX[k].repeat.set(1 / FRAMES[k], 1);
// cada personagem tem a sua cópia da tira, para que nove pombos possam estar em quadros diferentes
const ownTex = k => { const t = load('sprites/' + k + '.png'); t.repeat.set(1 / FRAMES[k], 1); return t; };
// perfis dos chihuahuas (para quando correm); a proporção vem da própria imagem

// ---------------- animações tiradas de vídeo ----------------
// Cada movimento foi gerado como vídeo no Google Flow a partir da arte do personagem; os quadros de um ciclo foram
// recortados e postos numa grade (assets/anim/*.webp, medidas em src/anim-data.js). Assim o movimento é o de um
// animal de verdade, quadro a quadro, sem a "tremedeira" de quadros desenhados um a um.
const ANIM = TT.ANIM || {}, ANIM_TEX = {};
// ajustes à mão que o anim-data.js (gerado de novo a cada animação nova) não pode apagar: o macaco do prêmio tem as perninhas
// soltas, a medição põe o "chão" no lugar errado e ele afundava no chão no fim da fase 1 (aconteceu duas vezes)
const PE_FIXO = { 'macaco-alegre': 0.012 }; for (const k in PE_FIXO) if (ANIM[k]) ANIM[k].foot = PE_FIXO[k];
const animWanted = k => VG ? /^(timtim|zara|elvis|corvo)/.test(k) : ARR ? !/^(pombo|furtao|macaco|corvo)/.test(k) : !/^(galinha|guara|corvo)/.test(k); // no quadro, os bichos são outros: só a turma tem animação de vídeo
for (const k in ANIM) if (animWanted(k)) { const t = ANIM_TEX[k] = loadAnim('anim/' + k + '.webp'); t.repeat.set(1 / ANIM[k].cols, 1 / ANIM[k].rows); }
// toca a animação `name` no sprite m: o corpo fica com `bodyH` de altura (o mesmo tamanho da arte parada), t em segundos.
// Cada sprite tem a sua cópia da textura (mesma imagem na placa de vídeo) para poder estar num quadro diferente.
function playAnim(m, name, bodyH, flip, t, fps = 24, rev = false) {
  const a = ANIM[name], base = ANIM_TEX[name]; if (!a || !base || !base.image || !base.image.width) return false;
  const own = m.userData.anims || (m.userData.anims = {}); let tex = own[name];
  if (!tex) { tex = own[name] = base.clone(); tex.needsUpdate = true; }
  let k = Math.max(0, Math.floor(t * fps)), f;
  if (a.mode === 'ciclo') f = k % a.n; else if (a.mode === 'vaivem') { k %= Math.max(1, 2 * a.n - 2); f = k < a.n ? k : 2 * a.n - 2 - k; } else f = Math.min(a.n - 1, k);
  if (rev) f = a.n - 1 - f; // de trás para a frente (o pouso vira decolagem)
  tex.offset.set((f % a.cols) / a.cols, 1 - (Math.floor(f / a.cols) + 1) / a.rows);
  if (m.material.map !== tex) { m.material.map = tex; if (m.customDepthMaterial) m.customDepthMaterial.map = tex; }
  const h = bodyH / a.body; m.scale.set(h * a.ar * (flip ? -1 : 1), h, 1); m.userData.name = name; m.userData.foot = a.foot * h; return true;
}
AR['chi-pb-run'] = 1.3143; AR['chi-br-run'] = 1.3095; ['chi-pb-run', 'chi-br-run'].forEach(k => { TEX[k] = load('sprites/' + k + '.png'); TEX[k].repeat.set(0.25, 1); });

function rng(seed) { return () => { seed = seed + 0x6D2B79F5 | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
function canvasTex(w, h, draw, repeat) {
  const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c); t.anisotropy = 2;
  if (repeat) t.wrapS = t.wrapT = THREE.RepeatWrapping;
  return t;
}
function speckle(x, w, h, n, colors, r = 1.4, rnd = Math.random) {
  for (let i = 0; i < n; i++) { x.fillStyle = colors[i % colors.length]; x.globalAlpha = 0.1 + rnd() * 0.25;
    x.beginPath(); x.arc(rnd() * w, rnd() * h, rnd() * r + 0.3, 0, 7); x.fill(); }
  x.globalAlpha = 1;
}

// céu: degradê noturno, lua, um véu violeta e estrelas
const texSky = canvasTex(1024, 512, (x, w, h) => {
  const g = x.createLinearGradient(0, 0, 0, h);
  [[0, '#01050c'], [0.3, '#03182a'], [0.56, '#083a50'], [0.7, '#0d5468'], [0.8, '#093b4c'], [1, '#02121b']].forEach(([s, c]) => g.addColorStop(s, c));
  x.fillStyle = g; x.fillRect(0, 0, w, h);
  const blob = (cx, cy, r, stops) => { const q = x.createRadialGradient(cx, cy, 0, cx, cy, r); stops.forEach(([s, c]) => q.addColorStop(s, c)); x.fillStyle = q; x.fillRect(0, 0, w, h); };
  blob(250, 150, 330, [[0, 'rgba(120,80,220,.30)'], [1, 'rgba(120,80,220,0)']]);
  blob(690, 170, 300, [[0, 'rgba(190,245,255,.75)'], [0.16, 'rgba(120,225,250,.38)'], [0.5, 'rgba(60,170,210,.12)'], [1, 'rgba(60,170,210,0)']]);
  x.fillStyle = '#f2ffff'; x.beginPath(); x.arc(690, 170, 30, 0, 7); x.fill();
  const r = rng(7);
  for (let i = 0; i < 260; i++) { x.globalAlpha = 0.15 + r() * 0.6; x.fillStyle = i % 5 ? '#cfefff' : '#ffe9c4'; x.beginPath(); x.arc(r() * w, r() * h * 0.5, r() * 1.1 + 0.25, 0, 7); x.fill(); }
  x.globalAlpha = 1;
});

// uma camada de árvores em silhueta; cada árvore é desenhada três vezes (x, x±largura) para a textura emendar sem costura
function treeLayer(seed, col, n, size, rim) {
  return canvasTex(2048, 1024, (x, w, h) => {
    const r = rng(seed); x.fillStyle = x.strokeStyle = col; x.lineCap = 'round';
    const blob = (q, cx, cy, rad) => { for (let k = 0; k < 9; k++) { const a = q() * 6.28, d = q() * rad * 0.8; x.beginPath(); x.ellipse(cx + Math.cos(a) * d, cy + Math.sin(a) * d * 0.6, rad * (0.45 + q() * 0.4), rad * (0.3 + q() * 0.3), 0, 0, 7); x.fill(); } };
    const tree = (q, bx, by) => {
      const th = h * (0.62 + q() * 0.5) * size, tw = (26 + q() * 34) * size, lean = (q() - 0.5) * tw * 3, tx = bx + lean, ty = by - th;
      x.beginPath(); x.moveTo(bx - tw * 0.8, by); x.bezierCurveTo(bx - tw * 0.3, by - th * 0.3, tx - tw * 0.32, by - th * 0.7, tx - tw * 0.16, ty);
      x.lineTo(tx + tw * 0.16, ty); x.bezierCurveTo(tx + tw * 0.32, by - th * 0.7, bx + tw * 0.36, by - th * 0.3, bx + tw * 0.9, by); x.fill();
      const nb = 3 + Math.floor(q() * 3);
      for (let k = 0; k < nb; k++) { const t = 0.42 + q() * 0.5, px = bx + lean * t, py = by - th * t, dir = k % 2 ? 1 : -1, len = (80 + q() * 150) * (th / 900), ex = px + dir * len, ey = py - len * (0.25 + q() * 0.5);
        x.lineWidth = Math.max(2, tw * 0.24 * (1.25 - t)); x.beginPath(); x.moveTo(px, py); x.quadraticCurveTo(px + dir * len * 0.5, py - len * 0.04, ex, ey); x.stroke();
        blob(q, ex, ey, (55 + q() * 70) * (th / 900)); }
      blob(q, tx, ty, (90 + q() * 80) * (th / 900));
    };
    x.beginPath(); x.moveTo(0, h); for (let i = 0; i <= 32; i++) x.lineTo(i * w / 32, h - 62 - Math.sin(i / 32 * Math.PI * 4 + seed) * 16 - Math.sin(i / 32 * Math.PI * 10) * 7); x.lineTo(w, h); x.fill();
    for (let i = 0; i < n; i++) { const s = Math.floor(r() * 1e9), bx = (i + 0.2 + r() * 0.6) * w / n; [-w, 0, w].forEach(o => tree(rng(s), bx + o, h - 52)); }
    if (rim) { // luar roçando o topo das copas
      x.globalCompositeOperation = 'source-atop'; const g = x.createLinearGradient(0, 0, 0, h);
      g.addColorStop(0, rim); g.addColorStop(0.55, 'rgba(0,0,0,0)'); x.fillStyle = g; x.fillRect(0, 0, w, h); x.globalCompositeOperation = 'source-over'; }
  });
}
// a Vila de Reserva ao fundo, pintada no Google Flow: a mesma vista ao entardecer e à noite, que se misturam ao longo da fase
// cada fase tem uma cor: a fase 1 é azul (floresta enevoada), a fase 2 é laranja (a vila em noite de fogueiras)
// fase 1: floresta noturna pintada (homenagem à linguagem visual de Ori: raios de luz, névoa em camadas, uma figueira anciã brilhando ao longe)
const texFar = ARR ? null : load('bg/floresta-azul.jpg'); if (texFar) texFar.wrapS = THREE.MirroredRepeatWrapping;
// primeiro plano pintado de cada fase: silhuetas escuras com borda de luz (ciano na fase 1, dourada no Arraial)
const texFrente = (VG ? ['frente-vg-1', 'frente-vg-2'] : ARR ? ['frente-arraial-1', 'frente-arraial-2'] : ['frente-raizes-1', 'frente-raizes-2']).map(n => load('props/' + n + '.png')), texGalhos = load(VG ? 'props/galhos-vg.png' : ARR ? 'props/galhos-arraial.png' : 'props/frente-galhos.png');
const FRENTE_AR = VG ? [2.3937, 2.5875] : ARR ? [804 / 320, 770 / 320] : [702 / 320, 808 / 320], GALHO_AR = VG ? 1.4333 : ARR ? 441 / 420 : 504 / 420;
const texVilaT = VG ? load('bg/vg-dia.jpg') : ARR ? load('bg/arraial-mata.jpg') : null, texVilaN = VG ? load('bg/vg-noite.jpg') : texVilaT; // no quadro: o dia vira noite estrelada ao longo do caminho
[texVilaT, texVilaN].forEach(t => { if (t) t.wrapS = THREE.MirroredRepeatWrapping; });
const texSwamp = ARR ? [] : [['pantano-samambaia', 0], ['pantano-taboa', 1], ['pantano-cogumelos', 2], ['flores-luz', 3]].map(([n, k]) => ({ tex: load('props/' + n + '.png'), k }));
const SWAMP_AR = [309 / 260, 284 / 320, 434 / 240, 279 / 220]; // proporções das plantas de pântano recortadas
// versão 3.0: tudo o que era desenhado por código no cenário virou arte quase realista (Google Flow), no estilo dos personagens
const texSoil = load(VG ? 'tex/vg-chao.jpg' : 'tex/terra.jpg'), texWood = load(VG ? 'tex/vg-madeira.jpg' : 'tex/tabuas.jpg'), texDirt = texSoil;
const texBark = ARR ? load('tex/casca.jpg') : null, texStraw = ARR ? load('tex/palha.jpg') : null, texTroncos = ARR ? load('props/troncos.png') : null;
[texSoil, texWood, texBark, texStraw].forEach(t => { if (t) t.wrapS = t.wrapT = THREE.RepeatWrapping; });
const prop = n => load('props/' + n + '.png');
/* (27/11) o capim da borda do chão: no Arraial é a grama verde de verdade; no Quadro Encantado era a MESMA, e aquele verde
   de gramado (matiz 100°, saturação 55%) era a única coisa da fase fora da paleta do Van Gogh — e ainda atravessava todos os
   vãos numa linha reta. Agora a fase 3 tem a sua faixa: trigo seco e mato em pinceladas, ocre e azul-violeta. */
const texCapim = prop(VG ? 'capim-vg' : 'capim');
texCapim.wrapS = THREE.MirroredRepeatWrapping;
const AR2 = { sebe: 716 / 260, capim: VG ? 445 / 160 : 513 / 120, hera: 426 / 200, folhagem: 593 / 300, banco: 491 / 260 };
const PLANTS2 = [['samambaia', 302 / 260], ['flores', 328 / 220], ['agapanto', 275 / 300], ['tropical', 337 / 300]].map(([n, ar]) => ({ tex: prop(n), ar }));
const texFigs = load('bg/figs.png');
// fase 1, a viagem (Flow, 26/11/2026): o caminho passa por três trechos de floresta. Até a Zara, as figueiras com varais de lanternas;
// depois, o bosque antigo (figueiras-de-raiz com cortinas de raízes aéreas, sem lanterna nenhuma: o trecho mais fundo e escuro);
// e, chegando no fim, a borda do parque: árvores mais finas, a grade de ferro e o portão aceso. É o jeito de o jogador sentir que andou.
const ZONAS = ARR ? null : [{ ate: 3600, tex: texFigs, ar: 2.1053 }, { ate: 7000, tex: load('bg/figs-raizes.png'), ar: 1.8849 },
  { ate: 1e9, tex: load('bg/figs-parque.png'), ar: 2.3422, frente: true }]; // (a borda do parque só no plano da frente: atrás continuam as figueiras)
const texParq = ARR ? null : load('props/parquinho-1.png'), texPlaca = ARR ? null : load('props/placa-parquinho.png');
// fase 1, peças pintadas no Flow (26/11/2026) no lugar do que era desenho de código: o caminho de pedra, a faixa de moitas,
// o poste de luz, o banco e a bandeira (um poste torto com lanterna). Medidas: ar = largura/altura; luz = onde fica a lanterna (u, v de cima)
const P1 = ARR ? null : { caminho: load('tex/caminho-1.png'), moitas: load('props/moitas-1.png'), moitasAR: 2.893,
  poste: load('props/poste-1.png'), posteAR: 0.2006, posteLuz: [0.452, 0.162], banco: load('props/banco-1.png'), bancoAR: 1.8514,
  bandeira: load('props/bandeira-1.png'), bandeiraAR: 0.5907, bandeiraLuz: [0.769, 0.35] };
if (P1) P1.caminho.wrapS = THREE.MirroredRepeatWrapping; // repete espelhado: nunca aparece emenda
// pontas de barranco pintadas (Flow, 26/11/2026): o fim do chão quebrado, com raízes caindo, para as beiradas dos buracos.
// u = onde termina a massa de pedra e raiz logo abaixo do chão (medido na transparência da imagem); v = a superfície de pisar
// lajes flutuantes pintadas (Flow, 26/11/2026) para as plataformas da fase 1. v = a superfície de pisar (de cima),
// uL..uR = o trecho pisável da superfície (medidos na transparência da imagem). A 1a é mais grossa (plataformas curtas), a 1b é mais longa.
const PLATS = ARR ? [] : [{ n: 'plataforma-1a', w: 1024, h: 430, v: 0.1211, uL: 0.0549, uR: 0.9139 }, { n: 'plataforma-1b', w: 1024, h: 341, v: 0.1139, uL: 0.019, uR: 0.9382 }]
  .map(q => Object.assign(q, { tex: load('props/' + q.n + '.png') }));
// A profundidade de campo da tela lê a profundidade gravada em cada pixel. Arte com transparência suave não grava a dela,
// e aí o efeito acha que ali só tem o fundo e borra a peça. Esta cópia invisível grava só a profundidade do miolo da arte.
function gravaFundura(m, ordem) { const d = new THREE.Mesh(m.geometry, new THREE.MeshBasicMaterial({ map: m.material.map, alphaTest: 0.6, colorWrite: false, depthWrite: true, depthTest: m.material.depthTest, side: THREE.DoubleSide }));
  d.position.copy(m.position); d.scale.copy(m.scale); d.renderOrder = ordem; scene.add(d); m.userData.fundura = d; return d; }
// a laje pintada no lugar de uma plataforma [x, topo, largura]: a superfície pintada fica exatamente no topo da colisão e o trecho
// pisável da arte cobre a largura da colisão com 8 px de sobra de cada lado (as pontas da arte são arredondadas)
function platArt(x, top, w, k, tint = 0xffffff, set = PLATS) {
  const q = set[w < 150 ? 0 : 1], uc = (q.uL + q.uR) / 2;
  const g = new THREE.PlaneGeometry(1, 1).translate(0.5 - uc, q.v - 0.5, 0);           // o meio da superfície de pisar vira a origem
  const m = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ map: q.tex, color: tint, transparent: true, alphaTest: 0.05, depthWrite: false, side: THREE.DoubleSide, fog: false }));
  const sw = (w + 16) / (q.uR - q.uL), sh = sw * q.h / q.w;
  m.scale.set(sw * (k % 2 ? -1 : 1), sh, 1); m.position.set(x + w / 2, top + 1, -4);
  m.castShadow = true; m.customDepthMaterial = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking, map: q.tex, alphaTest: 0.5, side: THREE.DoubleSide });
  m.userData.base = [m.scale.x, m.scale.y]; add(m, 4); gravaFundura(m, 3); return m;
}
// (27/11) fases 2 e 3 refeitas no molde da fase 1: barranco escuro, quase da cor do chão, com raízes e só o contorno aceso
// (os de antes eram claros e saturados e pareciam ilhas de terra coladas em cima do chão)
// (27/11) no Quadro Encantado voltam as beiradas douradas (3a/3b): como na fase 1, a beirada tem a cor do piso. As escuras (3c/3d) viravam uma mancha preta no chão amarelo
const BARRANCOS = (VG ? [{ n: 'barranco-3a', u: 0.88, v: 0.145 }, { n: 'barranco-3b', u: 0.86, v: 0.117 }] : ARR ? [{ n: 'barranco-2c', u: 0.692, v: 0.227 }, { n: 'barranco-2d', u: 0.693, v: 0.201 }] : [{ n: 'barranco-1a', u: 0.785, v: 0.212 }, { n: 'barranco-1b', u: 0.765, v: 0.224 }]).map(b => Object.assign(b, { tex: load('props/' + b.n + '.png') }));
// Arraial 2.1 (Flow, 26/11/2026): deques de tábua sobre palafitas, a terra batida do caminho, peneira, argola, tanque da pescaria,
// bandeirinhas, barracas de milho e de quentão, palco da quadrilha, balão do checkpoint, espantalho e a coluna de ar quente.
// Antes tábuas, peneiras, argola, tanque e bandeirinhas eram desenhados por código e pareciam mesas, discos e baldes.
const A2 = ARR && !VG ? { deques: [{ n: 'deque-2b', w: 1024, h: 588, v: 0.0347, uL: 0.0063, uR: 0.9906 }, { n: 'deque-2a', w: 1024, h: 398, v: 0.0168, uL: 0.0965, uR: 0.9043 }].map(q => Object.assign(q, { tex: load('props/' + q.n + '.png') })),
  terra: load('tex/terra-batida.jpg'), frente: { tex: load('tex/frente-chao-2.png'), ar: 2.301, h: 260, y: 5, tom: 0xe8d8c8 }, peneira: prop('peneira'), argola: prop('argola-2'), /* (27/11) as fitas com ponta de verdade (antes cortadas retas na borda da arte) */ tanque: prop('tanque'), bandeiras: [prop('bandeirinhas-1'), prop('bandeirinhas-2')], bandAR: [5.6626, 5.9826],
  milho: prop('barraca-milho'), quentao: prop('barraca-quentao'), palco: prop('palco-quadrilha'), balao: prop('balao-checkpoint'), espantalho: prop('espantalho'), ar: load('props/ar-quente.jpg') } : null;
if (A2) A2.frente.tex.wrapS = THREE.MirroredRepeatWrapping;
if (A2) { A2.terra.wrapS = A2.terra.wrapT = THREE.MirroredRepeatWrapping; A2.terra.anisotropy = 16; } // (nitidez máxima no ângulo raso: sem isso o fundo do chão virava riscos)
// Quadro Encantado 3.1 (Flow, 27/11/2026): tábuas pintadas em pinceladas (antes caixas de código com palitos), o caminho de terra do
// trigal, o cavalete do checkpoint (antes o mesmo lampião dos enfeites), barrancos, montes de feno na arena e o girassol gigante
// o x mais perto que fica em cima de chão de verdade (com folga m das beiradas): enfeite em pé não flutua sobre buraco
const naChao = (x, m = 40) => { if (C.grounds.some(([g0, gw]) => x >= g0 + m && x <= g0 + gw - m)) return x; let best = x, bd = 1e9;
  for (const [g0, gw] of C.grounds) for (const c of [g0 + m, g0 + gw - m]) if (gw > 2 * m && Math.abs(c - x) < bd) { bd = Math.abs(c - x); best = c; } return best; };
const A3 = VG ? { tabuas: [{ n: 'tabua-vg-b', w: 1024, h: 357, v: 0.027, uL: 0.0077, uR: 0.9915 }, { n: 'tabua-vg-a', w: 1024, h: 296, v: 0.0259, uL: 0.005, uR: 0.9933 }].map(q => Object.assign(q, { tex: load('props/' + q.n + '.png') })),
  caminho: load('tex/caminho-vg.jpg'), cavalete: prop('cavalete-checkpoint'), feno: prop('feno-vg'), girassol: prop('girassol-alto'),
  frente: { tex: load('tex/frente-chao-3.png'), ar: 2.444, h: 260, y: 5, tom: 0xe8e0d0 } } : null;
if (A3) A3.frente.tex.wrapS = THREE.MirroredRepeatWrapping;
if (A3) { A3.caminho.wrapS = A3.caminho.wrapT = THREE.MirroredRepeatWrapping; A3.caminho.anisotropy = 16; }
// a beirada rasgada do buraco é a folhagem pintada da FRENTE da fase, virada de cabeça para baixo (uma cópia da textura
// com a vertical invertida): já é uma franja de raízes e mato, já está na paleta da fase e não precisa de arte nova.
const texBeira = texFrente.map(t => { const b = t.clone(); b.needsUpdate = true; b.wrapT = THREE.RepeatWrapping; b.repeat.y = -1; b.offset.y = 1; return b; });

// arbustos atrás do caminho, com florzinhas acesas
const texHedge = canvasTex(1024, 256, (x, w, h) => {
  const r = rng(5); x.fillStyle = PAL.back;
  for (let i = 0; i < 40; i++) { const s = Math.floor(r() * 1e9), bx = r() * w; [-w, 0, w].forEach(o => { const q = rng(s), rad = 44 + q() * 50;
    x.beginPath(); x.ellipse(bx + o, h - 20 - q() * 46, rad, rad * (0.6 + q() * 0.3), 0, 0, 7); x.fill(); }); }
  x.fillRect(0, h - 40, w, 40);
  for (let i = 0; i < 70; i++) { const px = r() * w, py = h - 30 - r() * 120, c = i % 4 ? '120,235,255' : '190,150,255';
    const g = x.createRadialGradient(px, py, 0, px, py, 7); g.addColorStop(0, `rgba(${c},.9)`); g.addColorStop(1, `rgba(${c},0)`); x.fillStyle = g; x.fillRect(px - 7, py - 7, 14, 14); }
});
// folhagem de primeiro plano (quase preta, fica desfocada)
const texBush = canvasTex(512, 256, x => { x.filter = 'blur(5px)';
  for (let k = 0; k < 13; k++) { const a = -Math.PI / 2 + (k - 6) * 0.22, len = 150 + (k * 37 % 80);
    x.save(); x.translate(256, 270); x.rotate(a); x.fillStyle = k % 2 ? PAL.front : '#03131a';
    x.beginPath(); x.ellipse(len / 2, 0, len / 2, 15, 0, 0, 7); x.fill(); x.restore(); } });
const texGrass = canvasTex(512, 64, (x, w, h) => { // fileira de capim com pontas iluminadas
  const r = rng(3);
  for (let i = 0; i < 150; i++) { const bx = r() * w, hh = 18 + r() * 44, lean = (r() - 0.5) * 18;
    const g = x.createLinearGradient(0, h, 0, h - hh); g.addColorStop(0, '#062a2c'); g.addColorStop(0.7, '#0f5b56'); g.addColorStop(1, i % 6 ? '#2bb39a' : '#9dffe6');
    x.strokeStyle = g; x.lineWidth = 1.6 + r() * 1.6; x.lineCap = 'round';
    [-w, 0, w].forEach(o => { x.beginPath(); x.moveTo(bx + o, h); x.quadraticCurveTo(bx + o + lean * 0.2, h - hh * 0.6, bx + o + lean, h - hh); x.stroke(); }); }
}, true);
const texTurf = canvasTex(512, 512, (x, w, h) => { // gramado escuro
  x.fillStyle = '#0a2a2d'; x.fillRect(0, 0, w, h);
  for (let i = 0; i < 30; i++) { x.fillStyle = i % 2 ? 'rgba(30,110,100,.14)' : 'rgba(2,12,18,.22)'; x.beginPath(); x.ellipse(Math.random() * w, Math.random() * h, 40 + Math.random() * 80, 14 + Math.random() * 30, Math.random() * 3, 0, 7); x.fill(); }
  speckle(x, w, h, 3200, ['#17625a', '#061a1e', '#2a8a78'], 1.3);
  speckle(x, w, h, 60, ['#8dffe4', '#7fd8ff'], 1.2);
}, true);
const texPath = canvasTex(512, 256, (x, w, h) => { // caminho de pedra do parque
  x.fillStyle = '#12303a'; x.fillRect(0, 0, w, h);
  const r = rng(9);
  for (let j = 0; j < 4; j++) for (let i = 0; i < 8; i++) { const px = i * 64 + (j % 2) * 32 + 4, py = j * 64 + 4, l = 24 + r() * 10;
    x.fillStyle = `hsl(196, 30%, ${l}%)`; x.beginPath(); x.roundRect(px, py, 56, 56, 12); x.fill(); if (px + 56 > w) { x.beginPath(); x.roundRect(px - w, py, 56, 56, 12); x.fill(); }
    x.fillStyle = 'rgba(170,235,255,.07)'; x.beginPath(); x.roundRect(px + 3, py + 3, 50, 16, 8); x.fill(); }
  speckle(x, w, h, 1400, ['#0a1d25', '#4d8794'], 1.2, r);
  const g = x.createLinearGradient(0, 0, 0, h); g.addColorStop(0, 'rgba(10,42,45,1)'); g.addColorStop(0.16, 'rgba(10,42,45,0)'); g.addColorStop(0.84, 'rgba(10,42,45,0)'); g.addColorStop(1, 'rgba(10,42,45,1)');
  x.fillStyle = g; x.fillRect(0, 0, w, h); // as bordas se dissolvem no gramado
});
texPath.wrapS = THREE.RepeatWrapping;
const texSand = ARR ? null : load('tex/areia-1.jpg'); if (texSand) texSand.wrapS = texSand.wrapT = THREE.MirroredRepeatWrapping; // areia do parquinho sob o luar (Flow, 26/11/2026)
const texSandVelha = ARR ? null : null && canvasTex(512, 512, (x, w, h) => { // (a areia antiga, desenhada por código)
  x.fillStyle = '#1d4050'; x.fillRect(0, 0, w, h);
  for (let i = 0; i < 26; i++) { x.fillStyle = i % 2 ? 'rgba(150,225,245,.08)' : 'rgba(2,14,22,.16)';
    x.beginPath(); x.ellipse(Math.random() * w, Math.random() * h, 40 + Math.random() * 70, 8 + Math.random() * 12, 0, 0, 7); x.fill(); }
  speckle(x, w, h, 5000, ['#0f2a36', '#6fb3c4', '#2d5f70'], 1.1);
}, true);
// parede de dentro do buraco: camadas de rocha empilhadas, cada uma com um fio de luz na quina de cima e sombra por baixo.
// É esse par luz/sombra repetido que o olho lê como rocha de verdade; uma textura chapada lê como laje.
// h = matiz, cores em hsl para a paleta de cada fase.
function paredePoco(h, sat, baseL, luzL, musgo) {
  return canvasTex(512, 512, (x, w, hh) => {
    const r = rng(h * 7 + 3);
    const g = x.createLinearGradient(0, 0, 0, hh); // a luz vem de cima e morre descendo
    g.addColorStop(0, `hsl(${h}, ${sat}%, ${baseL + 9}%)`); g.addColorStop(0.5, `hsl(${h}, ${sat}%, ${baseL}%)`); g.addColorStop(1, `hsl(${h - 4}, ${sat - 6}%, ${Math.max(4, baseL - 7)}%)`);
    x.fillStyle = g; x.fillRect(0, 0, w, hh);
    // as camadas: cada faixa tem a sua altura e a sua cor, e a divisa entre elas ondula
    let y = -14;
    const linha = (yy, amp) => { x.beginPath(); x.moveTo(0, yy); const n = 9;
      for (let i = 1; i <= n; i++) x.lineTo(i * w / n, yy + Math.sin(i * 1.7 + h) * amp + (r() - 0.5) * amp * 1.6); return x; };
    while (y < hh + 20) {
      const alt = 34 + r() * 54, l = baseL + (r() - 0.45) * 7, y0 = y;
      y += alt;
      x.save(); linha(y, 5).lineTo(w, hh + 40); x.lineTo(0, hh + 40); x.closePath(); x.clip();
      x.fillStyle = `hsl(${h + (r() - 0.5) * 7}, ${sat}%, ${Math.max(3, l * (1 - y0 / hh * 0.45))}%)`; x.fillRect(0, y0 - 2, w, alt + 6);
      x.restore();
      // a quina de cima pega luz; logo abaixo dela fica a sombra da saliência
      x.strokeStyle = `hsla(${h + 6}, ${sat + 8}%, ${luzL * (1 - y0 / hh * 0.5)}%, .55)`; x.lineWidth = 2.2; linha(y, 5).stroke();
      x.strokeStyle = 'rgba(0,0,0,.4)'; x.lineWidth = 6; linha(y + 6, 5).stroke();
    }
    // rachaduras
    x.lineCap = 'round';
    for (let i = 0; i < 16; i++) { let px = r() * w, py = r() * hh;
      x.strokeStyle = `rgba(0,0,0,${0.22 + r() * 0.3})`; x.lineWidth = 0.8 + r() * 2.2; x.beginPath(); x.moveTo(px, py);
      for (let k = 0; k < 5; k++) { px += (r() - 0.5) * 48; py += r() * 30; x.lineTo(px, py); } x.stroke(); }
    // pedras encravadas: claras em cima, escuras embaixo
    for (let i = 0; i < 34; i++) { const px = r() * w, py = r() * hh, rr = 4 + r() * 11, k = 1 - py / hh * 0.5;
      x.fillStyle = `hsl(${h}, ${sat - 8}%, ${Math.max(3, (baseL + 5) * k)}%)`; x.beginPath(); x.ellipse(px, py, rr, rr * (0.55 + r() * 0.3), r() * 3, 0, 7); x.fill();
      x.fillStyle = `hsla(${h + 8}, ${sat}%, ${luzL * k}%, .5)`; x.beginPath(); x.ellipse(px, py - rr * 0.3, rr * 0.8, rr * 0.22, 0, 0, 7); x.fill();
      x.fillStyle = 'rgba(0,0,0,.35)'; x.beginPath(); x.ellipse(px, py + rr * 0.42, rr * 0.9, rr * 0.2, 0, 0, 7); x.fill(); }
    speckle(x, w, hh, 2600, [`hsl(${h},${sat}%,${baseL + 12}%)`, `hsl(${h},${sat}%,${Math.max(3, baseL - 8)}%)`], 1.5, r);
    if (musgo) for (let i = 0; i < 26; i++) { const px = r() * w, py = r() * hh * 0.75, rr = 5 + r() * 12; // musgo aceso nas quinas de cima
      const q = x.createRadialGradient(px, py, 0, px, py, rr); q.addColorStop(0, musgo); q.addColorStop(1, 'rgba(0,0,0,0)'); x.fillStyle = q; x.fillRect(px - rr, py - rr, rr * 2, rr * 2); }
  }, true);
}

// lateral do chão da fase 1: pedra azul-petróleo escura (a fase 1 é azul, noturna e soturna)
const texRockBlue = paredePoco(196, 30, 13, 44, 'rgba(125,255,208,.38)'); // (o claro da versão anterior clareava o chão da fase inteira: estes valores batem com a pedra escura original)
const texRock = canvasTex(256, 256, (x, w, h) => {
  const g = x.createLinearGradient(0, 0, 0, h); g.addColorStop(0, '#4a3a2a'); g.addColorStop(0.5, '#2e241a'); g.addColorStop(1, '#16110c'); x.fillStyle = g; x.fillRect(0, 0, w, h);
  speckle(x, w, h, 1500, ['#1a130c', '#6a5640']);
  for (let i = 0; i < 26; i++) { x.fillStyle = i % 3 ? '#5c4c3a' : '#3a3026'; x.beginPath(); x.ellipse(Math.random() * w, Math.random() * h, 5 + Math.random() * 9, 3 + Math.random() * 6, Math.random() * 3, 0, 7); x.fill(); } // pedrinhas
  x.strokeStyle = 'rgba(2,10,14,.5)'; x.lineWidth = 2; for (let i = 0; i < 9; i++) { let px = Math.random() * w, py = Math.random() * h; x.beginPath(); x.moveTo(px, py); for (let k = 0; k < 4; k++) { px += (Math.random() - 0.5) * 60; py += Math.random() * 40; x.lineTo(px, py); } x.stroke(); }
}, true);
const texMoss = canvasTex(256, 256, (x, w, h) => {
  x.fillStyle = '#12584f'; x.fillRect(0, 0, w, h);
  speckle(x, w, h, 2200, ['#0a3531', '#2fa68c', '#1d7a69'], 2);
  speckle(x, w, h, 90, ['#aaffea', '#8fe9ff'], 1.5);
}, true);
const texRoots = canvasTex(256, 128, (x, w, h) => { // raízes e cipós pendurados sob as plataformas
  const r = rng(13); x.lineCap = 'round';
  for (let i = 0; i < 26; i++) { const bx = 6 + r() * (w - 12), len = 20 + r() * 100, sway = (r() - 0.5) * 26;
    x.strokeStyle = i % 3 ? '#072029' : '#0d4a44'; x.lineWidth = 1.5 + r() * 3; x.beginPath(); x.moveTo(bx, 0); x.quadraticCurveTo(bx + sway, len * 0.6, bx + sway * 0.4, len); x.stroke();
    if (i % 5 === 0) { const g = x.createRadialGradient(bx + sway * 0.4, len, 0, bx + sway * 0.4, len, 7); g.addColorStop(0, 'rgba(140,255,230,.9)'); g.addColorStop(1, 'rgba(140,255,230,0)'); x.fillStyle = g; x.fillRect(bx + sway * 0.4 - 7, len - 7, 14, 14); } }
});
// tábuas de balanço: madeira quente, tábuas no sentido do comprimento, com frestas escuras e borda gasta clara
const texPlankTop = canvasTex(256, 256, (x, w, h) => { const r = rng(31);
  for (let j = 0; j < 4; j++) { const y0 = j * 64, l = 30 + r() * 8;
    x.fillStyle = `hsl(${24 + r() * 8}, 45%, ${l}%)`; x.fillRect(0, y0, w, 64);
    for (let k = 0; k < 14; k++) { x.strokeStyle = `rgba(40,20,8,${0.12 + r() * 0.18})`; x.lineWidth = 1 + r() * 1.5; const yy = y0 + 6 + r() * 52;
      x.beginPath(); x.moveTo(0, yy); x.bezierCurveTo(w * 0.3, yy + (r() - 0.5) * 6, w * 0.7, yy + (r() - 0.5) * 6, w, yy); x.stroke(); }
    x.fillStyle = 'rgba(255,220,170,.16)'; x.fillRect(0, y0 + 2, w, 5);               // quina gasta pela luz
    x.fillStyle = '#1e0f06'; x.fillRect(0, y0 + 61, w, 3);                               // fresta entre tábuas
    const nx = r() * w; x.fillStyle = 'rgba(30,14,4,.55)'; x.beginPath(); x.ellipse(nx, y0 + 32, 7, 4, 0, 0, 7); x.fill(); } // nó da madeira
  speckle(x, w, h, 500, ['#2a1408', '#a87448'], 1.1, r); }, true);
const texPlankSide = canvasTex(256, 256, (x, w, h) => { const r = rng(37);
  const g = x.createLinearGradient(0, 0, 0, h); g.addColorStop(0, '#7a4e2c'); g.addColorStop(1, '#4a2c16'); x.fillStyle = g; x.fillRect(0, 0, w, h);
  for (let k = 0; k < 40; k++) { x.strokeStyle = `rgba(30,14,4,${0.15 + r() * 0.2})`; x.lineWidth = 1; const yy = r() * h; x.beginPath(); x.moveTo(0, yy); x.lineTo(w, yy + (r() - 0.5) * 4); x.stroke(); }
  [0, 96, 180].forEach(px => { x.fillStyle = '#1e0f06'; x.fillRect(px, 0, 3, h); x.fillStyle = 'rgba(255,220,170,.12)'; x.fillRect(px + 3, 0, 2, h); });
  speckle(x, w, h, 400, ['#2a1408', '#c08a58'], 1.1, r); }, true);
const texRope = canvasTex(16, 256, (x, w, h) => { x.fillStyle = '#8a6a44'; x.fillRect(3, 0, 10, h);
  for (let y = -8; y < h; y += 8) { x.strokeStyle = '#4a3420'; x.lineWidth = 2; x.beginPath(); x.moveTo(3, y); x.lineTo(13, y + 7); x.stroke(); }
  x.fillStyle = 'rgba(255,230,190,.25)'; x.fillRect(5, 0, 2, h); }, true);
const texIvy = canvasTex(256, 64, (x, w, h) => { const r = rng(41); // hera e capim pendurados na borda da tábua
  for (let i = 0; i < 46; i++) { const bx = r() * w, len = 8 + r() * (h - 12), lean = (r() - 0.5) * 10;
    x.strokeStyle = i % 4 ? '#1f5a2c' : '#2f7a3a'; x.lineWidth = 1.4; x.beginPath(); x.moveTo(bx, 0); x.quadraticCurveTo(bx + lean, len * 0.5, bx + lean * 0.6, len); x.stroke();
    for (let k = 6; k < len; k += 7) { x.fillStyle = (i + k) % 3 ? '#2d7a3c' : '#4f9e4a'; x.beginPath(); x.ellipse(bx + lean * (k / len) * 0.8 + (k % 2 ? 3 : -3), k, 3.2, 2, k % 2 ? 0.6 : -0.6, 0, 7); x.fill(); } } });
// franja de capim e raízes caindo na borda dos buracos (antes a borda era uma cunha preta)
const texFringe = canvasTex(512, 64, (x, w, h) => { const r = rng(43);
  x.fillStyle = '#0f3a30'; x.fillRect(0, 0, w, 6);
  for (let i = 0; i < 120; i++) { const bx = r() * w, len = 10 + r() * (h - 10), lean = (r() - 0.5) * 12;
    x.strokeStyle = i % 5 ? '#14503f' : i % 2 ? '#2a8a6a' : '#3a2a18'; x.lineWidth = 1.2 + r() * 2; x.beginPath(); x.moveTo(bx, 0); x.quadraticCurveTo(bx + lean, len * 0.5, bx + lean * 0.4, len); x.stroke(); } }, true);
// bandeirinhas de festa junina nas cores da bandana do Timtim, num barbante que faz barriga
const texBunting = canvasTex(1024, 160, (x, w, h) => {
  const cols = ['#ff7a2a', '#ffd23f', '#35d68f', '#ff5a6e', '#5aa2ff', '#fff0d6'], cy = t => 18 + Math.sin(t * Math.PI) * 58;
  x.strokeStyle = '#3a2a1c'; x.lineWidth = 3; x.beginPath(); for (let i = 0; i <= 40; i++) { const t = i / 40; i ? x.lineTo(t * w, cy(t)) : x.moveTo(0, cy(0)); } x.stroke();
  for (let i = 0; i < 17; i++) { const t = (i + 0.5) / 17, px = t * w, py = cy(t) + 1, fw = 40, fh = 54;
    x.fillStyle = cols[i % cols.length]; x.beginPath(); x.moveTo(px - fw / 2, py); x.lineTo(px + fw / 2, py); x.lineTo(px + fw / 2, py + fh); x.lineTo(px, py + fh - 14); x.lineTo(px - fw / 2, py + fh); x.closePath(); x.fill();
    x.fillStyle = 'rgba(255,255,255,.22)'; x.fillRect(px - fw / 2, py, fw, 6); x.fillStyle = 'rgba(0,0,0,.18)'; x.fillRect(px + fw / 2 - 6, py, 6, fh - 4); } });
const texSoft = canvasTex(64, 64, x => { const g = x.createRadialGradient(32, 32, 0, 32, 32, 32);
  g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(0.35, 'rgba(255,255,255,.45)'); g.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = g; x.fillRect(0, 0, 64, 64); });
const texStar = canvasTex(64, 64, x => { x.fillStyle = '#ffe9a8'; x.beginPath();
  for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i * Math.PI / 5, r = i % 2 ? 10 : 28; x.lineTo(32 + Math.cos(a) * r, 32 + Math.sin(a) * r); } x.closePath(); x.fill(); });
const texShaft = canvasTex(64, 256, (x, w, h) => { // facho de luar
  const g = x.createLinearGradient(0, 0, w, 0); g.addColorStop(0, 'rgba(255,255,255,0)'); g.addColorStop(0.5, 'rgba(255,255,255,1)'); g.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = g; x.fillRect(0, 0, w, h);
  x.globalCompositeOperation = 'destination-in'; const v = x.createLinearGradient(0, 0, 0, h); v.addColorStop(0, 'rgba(0,0,0,.9)'); v.addColorStop(0.75, 'rgba(0,0,0,.35)'); v.addColorStop(1, 'rgba(0,0,0,0)'); x.fillStyle = v; x.fillRect(0, 0, w, h); });
const texMist = canvasTex(256, 128, (x, w, h) => { const v = x.createLinearGradient(0, 0, 0, h); v.addColorStop(0, 'rgba(255,255,255,0)'); v.addColorStop(0.6, 'rgba(255,255,255,1)'); v.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = v; x.fillRect(0, 0, w, h); });
// plantas luminosas: 0 = flores-lanterna em hastes, 1 = cogumelos, 2 = samambaia de luz
function plantTex(kind, rgb) {
  return canvasTex(128, 192, (x, w, h) => {
    const glow = (cx, cy, r, a = 0.8) => { const g = x.createRadialGradient(cx, cy, 0, cx, cy, r); g.addColorStop(0, `rgba(${rgb},${a})`); g.addColorStop(1, `rgba(${rgb},0)`); x.fillStyle = g; x.fillRect(cx - r, cy - r, r * 2, r * 2); };
    x.lineCap = 'round';
    if (kind === 0) [[-34, 74], [26, 132], [4, 176], [44, 62]].forEach(([dx, hh], i) => { const tx = 64 + dx, ty = h - hh;
      x.strokeStyle = '#0b3b40'; x.lineWidth = 3; x.beginPath(); x.moveTo(64 + dx * 0.25, h); x.quadraticCurveTo(64 + dx * 0.2, h - hh * 0.8, tx, ty); x.stroke();
      glow(tx, ty + 6, 26, 0.55); x.fillStyle = `rgb(${rgb})`; x.beginPath(); x.moveTo(tx - 9, ty + 12); x.quadraticCurveTo(tx - 12, ty - 8, tx, ty - 9); x.quadraticCurveTo(tx + 12, ty - 8, tx + 9, ty + 12); x.quadraticCurveTo(tx, ty + 7, tx - 9, ty + 12); x.fill();
      x.fillStyle = 'rgba(255,255,255,.85)'; x.beginPath(); x.ellipse(tx, ty + 3, 3.5, 6, 0, 0, 7); x.fill(); });
    if (kind === 1) [[-26, 58, 22], [16, 104, 34], [42, 40, 16]].forEach(([dx, hh, cw]) => { const tx = 64 + dx, ty = h - hh;
      x.strokeStyle = '#3f7f8a'; x.lineWidth = cw * 0.28; x.beginPath(); x.moveTo(tx + 3, h); x.quadraticCurveTo(tx - 4, h - hh * 0.5, tx, ty + 4); x.stroke();
      glow(tx, ty, cw * 1.5, 0.6); x.fillStyle = `rgb(${rgb})`; x.beginPath(); x.ellipse(tx, ty, cw, cw * 0.62, 0, Math.PI, 0); x.quadraticCurveTo(tx, ty + cw * 0.3, tx - cw, ty); x.fill();
      x.fillStyle = 'rgba(255,255,255,.8)'; [[-0.45, -0.3, 0.14], [0.3, -0.38, 0.1], [0, -0.12, 0.08]].forEach(([a, b, s]) => { x.beginPath(); x.arc(tx + a * cw, ty + b * cw, s * cw, 0, 7); x.fill(); }); });
    if (kind === 2) for (let k = 0; k < 9; k++) { const a = -Math.PI / 2 + (k - 4) * 0.2, len = 120 + (k * 53 % 60);
      const g = x.createLinearGradient(64, h, 64 + Math.cos(a) * len, h + Math.sin(a) * len); g.addColorStop(0, '#0a3338'); g.addColorStop(1, `rgb(${rgb})`);
      x.strokeStyle = g; x.lineWidth = 3; x.beginPath(); x.moveTo(64, h); x.quadraticCurveTo(64 + Math.cos(a) * len * 0.5, h + Math.sin(a) * len * 0.75, 64 + Math.cos(a) * len * 0.92, h + Math.sin(a) * len * 0.82); x.stroke();
      glow(64 + Math.cos(a) * len * 0.92, h + Math.sin(a) * len * 0.82, 9, 0.9); }
  });
}
const PLANTS = [[0, '130,240,255', PAL.cyan], [1, '120,235,255', PAL.cyan], [2, '150,255,225', PAL.mint], [1, '196,160,255', PAL.violet], [0, '190,150,255', PAL.violet]]
  .map(([k, rgb, glow]) => ({ tex: plantTex(k, rgb), glow }));
const texLamp = canvasTex(96, 320, (x, w, h) => { // poste do parque com lanterna acesa
  x.fillStyle = '#04121a'; x.fillRect(44, 70, 8, h - 70); x.fillRect(36, h - 22, 24, 22); x.fillRect(40, 96, 16, 5);
  x.fillStyle = 'rgba(120,220,240,.35)'; x.fillRect(44, 70, 2, h - 70);
  x.fillStyle = '#04121a'; x.beginPath(); x.moveTo(26, 22); x.lineTo(70, 22); x.lineTo(62, 12); x.lineTo(34, 12); x.closePath(); x.fill(); x.fillRect(45, 4, 6, 9);
  const g = x.createLinearGradient(0, 22, 0, 72); g.addColorStop(0, '#fff3d0'); g.addColorStop(1, '#ffb45a'); x.fillStyle = g;
  x.beginPath(); x.moveTo(29, 24); x.lineTo(67, 24); x.lineTo(58, 70); x.lineTo(38, 70); x.closePath(); x.fill();
  x.strokeStyle = '#04121a'; x.lineWidth = 3; x.stroke(); x.beginPath(); x.moveTo(48, 24); x.lineTo(48, 70); x.stroke();
});
const texBench = canvasTex(256, 128, (x, w, h) => { // banco de praça em silhueta
  x.fillStyle = '#04131b'; [[22, 40, 212, 12], [22, 58, 212, 10], [14, 78, 228, 14]].forEach(([a, b, c, d]) => { x.beginPath(); x.roundRect(a, b, c, d, 4); x.fill(); });
  [[34, 36, 9, 92], [213, 36, 9, 92], [22, 90, 9, 38], [225, 90, 9, 38]].forEach(([a, b, c, d]) => x.fillRect(a, b, c, d));
  x.fillStyle = 'rgba(130,225,245,.4)'; [[22, 40, 212, 2], [14, 78, 228, 2]].forEach(([a, b, c, d]) => x.fillRect(a, b, c, d));
});

// ---------------- geometria ----------------
const planeGeo = new THREE.PlaneGeometry(1, 1).translate(0, 0.5, 0);           // âncora na base (pés)
const planeGeoC = new THREE.PlaneGeometry(1, 1);                                // âncora no centro
// boneco de malha: o personagem é um plano em grade, e mover regiões da grade dá vida ao desenho:
// patas que dão passos, rabo que abana e fica para trás, cabeça que acena, peito que respira, pelo que arrasta no ar.
const legGeo = () => { const g = new THREE.PlaneGeometry(1, 1, 8, 6).translate(0, 0.5, 0); g.userData.base = Float32Array.from(g.attributes.position.array); return g; };
const POSE0 = { f: 1, tailX: 0, tailY: 0, headX: 0, headY: 0, breathe: 0, shear: 0 };
function legs(m, ph, amp, o = POSE0) { const pos = m.geometry.attributes.position, b = m.geometry.userData.base, f = o.f || 1;
  for (let i = 0; i < pos.count; i++) { const bx = b[i * 3], by = b[i * 3 + 1], fx = bx * f; let x = bx, y = by;
    const lw = Math.max(0, 1 - by / 0.3);
    if (lw > 0 && amp) { const a = ph + (bx < -0.3 ? 0 : bx < -0.05 ? 1.6 : bx > 0.3 ? Math.PI : bx > 0.05 ? Math.PI + 1.6 : 0.8), k = (Math.abs(bx) < 0.05 ? 0.3 : 1) * lw;
      x += Math.sin(a) * amp * k; y += Math.max(0, Math.cos(a)) * amp * 0.55 * k; }
    if (by > 0.01) {
      const tw = Math.min(1, Math.max(0, -fx - 0.08) / 0.34) * Math.min(1, by * 1.7), hw = Math.min(1, Math.max(0, fx - 0.08) / 0.34) * Math.min(1, Math.max(0, by - 0.22) * 2.2);
      x += (o.tailX * tw * tw + o.headX * hw) * f + o.shear * (by - 0.3) * f; y += o.tailY * tw * tw + o.headY * hw + o.breathe * by * Math.max(0, 1 - Math.abs(bx) * 1.6);
    }
    pos.setXY(i, x, y); }
  pos.needsUpdate = true; }
// mola amortecida: o que é mole (rabo, orelhas, pelo) chega atrasado e passa um pouco do ponto
const spring = (st, target, dt, k = 150, d = 11) => { st.v += ((target - st.x) * k - st.v * d) * dt; st.x += st.v * dt; return st.x; };
const planeGeoTop = new THREE.PlaneGeometry(1, 1).translate(0, -0.5, 0);        // âncora no topo (coisas penduradas)
function boxUV(w, h, d, tile) { // caixa com UVs proporcionais ao tamanho (textura não estica)
  const g = new THREE.BoxGeometry(w, h, d), uv = g.attributes.uv;
  const dims = [[d, h], [d, h], [w, d], [w, d], [w, h], [w, h]];
  for (let f = 0; f < 6; f++) for (let i = 0; i < 4; i++) { const k = f * 4 + i; uv.setXY(k, uv.getX(k) * dims[f][0] / tile, uv.getY(k) * dims[f][1] / tile); }
  return g;
}
const add = (m, order) => { if (order !== undefined) m.renderOrder = order; scene.add(m); return m; };
// recortes entram na passada opaca, que é desenhada de frente para trás: o que fica escondido nem chega a ser pintado
const flatMat = (map, o = {}) => new THREE.MeshBasicMaterial(Object.assign({ map, alphaTest: 0.5, fog: false }, o));
// (2.0) vento: toda a vegetação balança com a brisa e se dobra para longe do Timtim quando ele passa correndo.
// O balanço é feito na placa de vídeo (não pesa): cada ponta de folha se desloca conforme a sua altura a partir da raiz.
const WIND = { t: { value: 0 }, hero: { value: new THREE.Vector4(0, 0, 0, 0) } }; // hero: x, y dos pés, força
function vivo(m, amp = 1) {
  m.onBeforeCompile = sh => { sh.uniforms.wT = WIND.t; sh.uniforms.wHero = WIND.hero; sh.uniforms.wAmp = { value: amp };
    sh.vertexShader = 'uniform float wT, wAmp; uniform vec4 wHero;\n' + sh.vertexShader.replace('#include <project_vertex>', `
      vec4 mvPosition = modelMatrix * vec4(transformed, 1.0);
      { float hh = abs(mvPosition.y - modelMatrix[3].y), px = mvPosition.x, pz = mvPosition.z;
        float sway = sin(wT * 1.25 + px * .011 + pz * .02) * .05 + sin(wT * 2.7 + px * .043 + pz * .07) * .022 + sin(wT * .43 + px * .003) * .035;
        float d = px - wHero.x;
        float near = smoothstep(105., 8., abs(d)) * smoothstep(120., 30., abs(wHero.y - modelMatrix[3].y)) * smoothstep(330., 90., abs(pz)) * wHero.z;
        mvPosition.x += wAmp * (hh * sway + min(hh * .55, 20.) * near * (d >= 0. ? 1. : -1.));
        mvPosition.y -= wAmp * min(hh * .16, 7.) * near; }
      mvPosition = viewMatrix * mvPosition; gl_Position = projectionMatrix * mvPosition;`); };
  m.customProgramCacheKey = () => 'vivo'; return m; }
const glowMat = (c, op = 1) => new THREE.MeshBasicMaterial({ map: texSoft, color: c, opacity: op, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false });
const addMat = (map, c, op) => new THREE.MeshBasicMaterial({ map, color: c, opacity: op, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false });

// ---------------- mundo estático ----------------
const FLOOR_Z0 = -104, FLOOR_Z1 = 470, FD = FLOOR_Z1 - FLOOR_Z0, FZ = (FLOOR_Z0 + FLOOR_Z1) / 2;
const ZF = 70; // (fases 2 e 3) onde termina o chão de andar e começa a parede de terra pintada da frente
const pulses = [], shafts = [], mists = [], ropes = [], buntings = [], figMats = [], landmarks = [], props3 = [], dayMats = []; // dayMats: arte pintada sem luz própria, que acompanha a hora do dia
const vilaMat = new THREE.ShaderMaterial({ uniforms: { a: { value: texVilaT }, b: { value: texVilaN }, k: { value: 0 }, rep: { value: 1 }, tint: { value: new THREE.Color(1, 1, 1) }, haze: { value: new THREE.Color(0.86, 0.66, 0.5) }, hazeK: { value: 0 }, t: { value: 0 }, flow: { value: 0 } },
  vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
  // fase 3: a pintura respira — as pinceladas escorrem devagar em redemoinhos (deformação suave das coordenadas, que muda com o tempo)
  // e o brilho das pinceladas ondula de leve, como tinta fresca pegando luz
  fragmentShader: 'uniform sampler2D a, b; uniform float k, rep, hazeK, t, flow; uniform vec3 tint, haze; varying vec2 vUv; void main(){ vec2 u = vec2(vUv.x * rep, vUv.y); float sh = 1.;'
    + ' if (flow > 0.) { vec2 p = vec2(u.x * 5.2, u.y * 4.); float a = t * .32;'
    + ' vec2 w = vec2(sin(p.y * 2.3 + a + 1.4 * sin(p.x * 1.1 - a * .7)), cos(p.x * 1.9 - a * .8 + 1.4 * sin(p.y * 1.3 + a * .6)));'
    + ' w += .5 * vec2(sin(p.y * 5.1 - a * 1.6 + p.x * 2.), cos(p.x * 4.3 + a * 1.3 - p.y * 1.7));'
    + ' u += w * flow * vec2(1., .8); sh = 1. + .045 * sin(p.x * 9. + p.y * 7. - t * 1.1 + w.x * 3.); }'
    + ' vec3 c = mix(texture2D(a, u).rgb, texture2D(b, u).rgb, k) * tint * sh; float l = dot(c, vec3(.3, .59, .11)); c = mix(c, vec3(l), hazeK * .5); gl_FragColor = vec4(mix(c, haze, hazeK), 1.); }' });
const pocos = []; // onde ficam os buracos (começo e fim de cada vão)
const sky = add(new THREE.Mesh(planeGeoC, new THREE.MeshBasicMaterial({ map: texSky, fog: false })), 1); // por último entre os opacos
sky.scale.set(4700, 2700, 1); sky.position.set(0, 300, -3000);
(function buildWorld() {
  const r = rng(101);
  // camadas de árvores: a distância real dá o parallax; a cor mais clara ao longe dá a névoa
  const layer = (tex, z, y0, w, hgt, espelha, tom) => { const m = vivo(flatMat(tex), 0.3); if (tom) { m.color.set(tom); m.userData.tom = tom; } else dayMats.push(m);
    for (let x = -3400, i = 0; x < 13400; x += w, i++) { const q = new THREE.Mesh(planeGeo, m); q.scale.set((w + 2) * (espelha && i % 2 ? -1 : 1), hgt, 1); q.position.set(x + w / 2, y0, z); add(q); } };
  // fundo pintado: a floresta distante cobre o céu e se repete espelhada, sem emenda
  { const w = 18000, hgt = 1900;
    if (ARR) { vilaMat.uniforms.rep.value = w / (hgt * 1376 / 768);
      const q = new THREE.Mesh(planeGeo, vilaMat); q.scale.set(w, hgt, 1); q.position.set(5000, -560, -2200); add(q); }
    else { texFar.repeat.set(w / (hgt * 1376 / 768), 1);
      const q = new THREE.Mesh(planeGeo, new THREE.MeshBasicMaterial({ map: texFar, fog: false })); q.scale.set(w, hgt, 1); q.position.set(5000, -620, -2200); add(q); } }
  // figueiras pintadas com varais de lanternas, em dois planos: o de trás menor e azulado pela distância
  const figs = (z, y0, hgt, tint, x0) => { const frente = z > -800;
    if (ZONAS) { // fase 1: cada trecho tem a sua arte; na troca de trecho as copas se sobrepõem um pouco, para não aparecer o corte
      const mats = new Map(); const mat = t => { if (!mats.has(t)) { const m = flatMat(t, { color: tint, alphaTest: 0.4, side: THREE.DoubleSide }); m.userData.plano = frente ? 1 : 0; figMats.push(m); mats.set(t, m); } return mats.get(t); };
      let zAnt = null;
      for (let x = -3400 + x0, i = 0; x < 13400; i++) { const zn = ZONAS.find(q => x + 300 < q.ate && (frente || !q.frente)) || ZONAS[0], w = hgt * zn.ar;
        if (zAnt && zAnt !== zn) x -= w * 0.12; zAnt = zn;
        const q = new THREE.Mesh(planeGeo, mat(zn.tex)); q.scale.set((i % 2 ? -1 : 1) * w, hgt * (zn.frente ? 0.8 : 1), 1); q.position.set(x + w / 2, y0, z - (i % 2) * 2); add(q); x += w; }
      return; }
    const m = flatMat(ARR ? texTroncos : texFigs, { color: tint, alphaTest: 0.4, side: THREE.DoubleSide }), w = hgt * (ARR ? 556 / 900 : 2.1053); m.userData.plano = figMats.length; figMats.push(m);
    for (let x = -3400 + x0, i = 0; x < 13400; x += w * (ARR ? 1.9 + (i % 3) * 0.35 : 1), i++) { const q = new THREE.Mesh(planeGeo, m); q.scale.set((i % 2 ? -1 : 1) * w, hgt, 1); q.position.set(x + w / 2, y0, z); add(q); } }; // no Arraial os troncos ficam espaçados: a clareira aparece entre eles
  if (VG) { /* o quadro do fundo já tem os ciprestes */ } else if (ARR) { figs(-1250, -420, 1700, 0x4c7896, 0); figs(-560, -230, 1150, 0xa9c4d6, 330); } else { figs(-1250, -330, 1450, 0x4c7896, 0); figs(-520, -150, 1020, 0xa9c4d6, 900); }
  // fase 1: a sebe pintada (Flow), uma peça sim, outra espelhada. Baixa e escurecida: ela fica atrás do jogo, e as plataformas e os
  // biscoitos, que ficam na mesma altura, precisam destacar dela (alta e clara, ela virava um paredão onde as lajes sumiam)
  if (!ARR) layer(P1.moitas, -98, -8, Math.round(112 * P1.moitasAR), 112, true, 0x6a7a86);
  // (27/11) fases 2 e 3: a mesma faixa de moitas de fundo da fase 1, pintada na cor de cada uma. Atrás dos buracos ela fecha o
  // vão (antes o buraco era uma caixa preta de bordas retas)
  else { const mt = VG ? { t: prop('moitas-3'), ar: 2.7302, tom: 0xc8c0b0 } : { t: prop('moitas-2'), ar: 2.621, tom: 0xd8b8a0 }; layer(mt.t, -98, -8, Math.round(118 * mt.ar), 118, true, mt.tom); }
  // névoa entre as camadas e fachos de luar
  [[-1750, -360, 900, 0x2aa7c0, 0.11, -22], [-900, -230, 620, 0x1c8fa8, 0.1, -18], [-300, -70, 330, 0x167d92, 0.1, -12]].forEach(([z, y, hgt, c, op, order], i) => {
    const m = add(new THREE.Mesh(planeGeo, addMat(texMist, c, op)), order); m.scale.set(20000, hgt, 1); m.position.set(5000, y, z); mists.push({ m, op, i, night: new THREE.Color(c) }); });
  for (let i = 0; i < 22; i++) { const near = i % 3 === 0, z = near ? -260 : -1050, k = near ? 1 : 1.9;
    const m = add(new THREE.Mesh(planeGeoTop, addMat(texShaft, i % 4 === 1 ? 0xa9a0ff : 0x8fe6ff, 0.2)), near ? -11 : -19);
    m.scale.set((150 + r() * 190) * k, 1150 * k, 1); m.position.set(-400 + i * 560 + r() * 300, 760 * (near ? 1 : 1.25), z); m.rotation.z = -0.34 - r() * 0.1; shafts.push({ m, rot: m.rotation.z, ph: r() * 6, op: (near ? 0.12 : 0.2) * 1.75, night: m.material.color.clone() }); }
  // abismo e fundação
  const dark = new THREE.MeshBasicMaterial({ color: ARR ? 0x100503 : 0x010910, fog: false }); // o fundo dos buracos tem a cor da fase (no Arraial, terra escura, não azul)
  const pit = new THREE.Mesh(planeGeoC, dark); pit.scale.set(16000, 700, 1); pit.rotation.x = -Math.PI / 2; pit.position.set(5000, -300, 180); add(pit);
  const found = new THREE.Mesh(planeGeoC, dark); found.scale.set(16000, 300, 1); found.position.set(5000, -150, -100); add(found);
  // chão: cada trecho é um bloco de pedra coberto de grama; os buracos são vãos de verdade
  const side = new THREE.MeshLambertMaterial({ map: ARR ? texSoil : texRockBlue });
  const grassM = vivo(flatMat(ARR ? texCapim : texGrass, { alphaTest: ARR ? 0.4 : 0.35, side: THREE.DoubleSide }), 1.5); if (ARR) dayMats.push(grassM);
  const grassRow = (x0, x1, y, z, hgt, order) => { const w = x1 - x0, g = new THREE.PlaneGeometry(w, hgt).translate(0, hgt / 2, 0), uv = g.attributes.uv;
    for (let i = 0; i < uv.count; i++) uv.setX(i, uv.getX(i) * w / (hgt * (ARR ? AR2.capim : 8)) + z * 0.013);
    const m = new THREE.Mesh(g, grassM); m.position.set(x0 + w / 2, y, z); add(m); };
  const mk = (x0, x1, top, arena) => {
    // (27/11) fases 2 e 3: o chão é uma textura só, de ponta a ponta (antes eram três faixas: caminho pintado, capim atravessado e outra
    // terra, e o chão parecia listrado)
    // (27/11) e o chão é lido de lado, como num jogo pintado: uma faixa estreita de terra onde se anda (até z = ZF) e, na frente
    // dela, a parede de terra pintada descendo até a borda da tela. Antes era uma placa vista de cima ocupando o terço de baixo da
    // tela, e o buraco cortava nela um retângulo preto de quinas retas
    const limpo = !arena && (A2 || A3), w = x1 - x0, g = boxUV(w, 300, limpo ? ZF - FLOOR_Z0 : FD, arena ? 420 : limpo ? 620 : 180), topM = new THREE.MeshLambertMaterial({ map: limpo ? (A3 ? A3.caminho : A2.terra) : top, color: arena ? 0x8c9cab : limpo ? (A3 ? 0xe8dcc8 : 0xd8c0a8) : 0xffffff }); // (a areia pintada da arena: maior e um pouco apagada, senão vira uma placa clara)
    const m = new THREE.Mesh(g, [side, side, topM, side, side, side]); m.position.set(x0 + w / 2, -150, limpo ? (FLOOR_Z0 + ZF) / 2 : FZ); m.receiveShadow = true; add(m);
    if (limpo) { const F = A3 ? A3.frente : A2.frente, fg = new THREE.PlaneGeometry(w, F.h).translate(0, -F.h / 2, 0), fuv = fg.attributes.uv;
      for (let i = 0; i < fuv.count; i++) fuv.setX(i, (x0 + fuv.getX(i) * w) / (F.h * F.ar));
      const face = new THREE.Mesh(fg, new THREE.MeshBasicMaterial({ map: F.tex, color: F.tom, transparent: true, alphaTest: 0.3, fog: false })); face.position.set(x0 + w / 2, F.y, ZF + 0.5); add(face, 1); }
    if (arena) return;
    if (!ARR) { const pg = new THREE.PlaneGeometry(w, 150), uv = pg.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setX(i, (x0 + uv.getX(i) * w) / 300);
    const p = new THREE.Mesh(pg, new THREE.MeshLambertMaterial({ map: P1 ? P1.caminho : texPath, color: P1 ? 0x8fa6b4 : 0xffffff, transparent: true, depthWrite: !P1 })); /* fase 1: pedras pintadas, um pouco apagadas para não brigar com o Timtim */ p.rotation.x = -Math.PI / 2; p.position.set(x0 + w / 2, 0.6, 6); p.receiveShadow = true; add(p, -1); }
    grassRow(x0, x1, 0, -86, 30, -7); if (!A2 && !A3) { grassRow(x0, x1, 0, 92, 15, 6); grassRow(x0, x1, 0, 210, 22, 6); } // (fases 2 e 3: só o capim do fundo, junto das moitas)
    if (ARR && !limpo && x1 - x0 > 560) litEdge(x0 + 230, x1 - 230, 0, 118); // (no chão limpo das fases 2 e 3 o fio de luz parecia um risco atravessado) // (em pedaço curto de chão a conta invertia e a linha cruzava o barranco) // (o fio de luz para antes da beirada: antes atravessava o barranco na altura dos pés)
  };
  // borda acesa: um filete de luz quente na quina de cima do chão e de cada plataforma, como o musgo aceso de Ori
  function litEdge(x0, x1, y, z) { const w = x1 - x0;
    const line = add(new THREE.Mesh(planeGeoC, new THREE.MeshBasicMaterial({ color: 0xffe0b0, transparent: true, opacity: 0.55, depthWrite: false, blending: THREE.AdditiveBlending, fog: false })), 6); line.scale.set(w, 3, 1); line.position.set(x0 + w / 2, y - 1, z);
    const soft = add(new THREE.Mesh(planeGeoC, glowMat(0xffc888, 0.22)), 5); soft.scale.set(w * 1.04, 34, 1); soft.position.set(x0 + w / 2, y - 2, z - 1); }
  const spans = [];
  C.grounds.forEach(([x, w], i) => {
    const x0 = i === 0 ? -1600 : x, x1 = x + w;
    if (C.BOSS && x1 > ARENA_X) { mk(x0, ARENA_X, texTurf); mk(ARENA_X, ARENA_X + 2400, texSand, true); spans.push([x0, ARENA_X]); } else { mk(x0, x1, ARR ? texDirt : texTurf); spans.push([x0, x1]); }
  });
  if (C.BOSS) { const curb = new THREE.Mesh(boxUV(14, 10, FD, 60), side); curb.position.set(ARENA_X, 4, FZ); curb.receiveShadow = true; add(curb); }
  // plataformas: tábuas de balanço penduradas nas figueiras por duas cordas, com hera caindo da borda
  // (antes eram lajes de pedra flutuando, sem motivo para estar no ar)
  const plankTop = new THREE.MeshLambertMaterial({ map: texWood, color: 0xcbb8a8, emissive: 0x0e0804 }), plankSide = new THREE.MeshLambertMaterial({ map: texWood, color: 0xb89878, emissive: 0x0e0602 });
  const poleM = new THREE.MeshLambertMaterial({ map: texBark || texWood, color: 0xd8c0a8 }), tieM = new THREE.MeshLambertMaterial({ map: texRope, color: 0xc8a070 });
  const moss = new THREE.MeshLambertMaterial({ map: texMoss, emissive: 0x0d4a40 }), rootM = vivo(flatMat(texRoots, { alphaTest: 0.3 }), 0.5);
  // fase 1: lajes flutuantes pintadas (pedra azul, musgo, raízes penduradas). Antes eram caixas com o tampo azul-claro, que liam
  // como peças de construção e não como parte da floresta. Um brilho de musgo bem fraco por trás dá a sensação de magia.
  if (!ARR) C.plats.forEach(([x, y, w], k) => { platArt(x, GROUND - y, w, k);
    const gl = add(new THREE.Mesh(planeGeoC, glowMat(PAL.mint, 0.12)), 3); gl.scale.set(w * 1.3, 44, 1); gl.position.set(x + w / 2, GROUND - y - 12, -8);
    pulses.push({ m: gl, base: 0.12, ph: x }); });
  if (A2) C.plats.forEach(([x, y, w], k) => { const top = GROUND - y; platArt(x, top, w, k, 0xffffff, A2.deques).material.color.setRGB(1.35, 1.12, 0.9); litEdge(x, x + w, top, 33);
    // deque muito alto: as palafitas pintadas não chegam ao chão; dois troncos escuros continuam a descida atrás da arte
    if (top > 220) for (const lx of [x + w * 0.2, x + w * 0.8]) { const H2 = top - 120; const pole = new THREE.Mesh(new THREE.CylinderGeometry(7, 8.5, H2, 10), new THREE.MeshLambertMaterial({ map: texBark || texWood, color: 0x6a4a3a }));
      pole.position.set(lx, H2 / 2, -10); add(pole); } });
  // (27/11) as plataformas do Quadro são móveis inteiros pintados no Flow, de pé no chão, com o tampo na altura de pisar:
  // mesa de cozinha nas baixas, cômoda na média e guarda-roupa na alta (antes eram tábuas com pés de cilindro emendados embaixo)
  if (A3) { const MOVEIS = [{ n: 'vg-mesa-alta', ar: 1.417, vt: 0.0061, vb: 0.9919 }, { n: 'vg-comoda', ar: 0.7789, vt: 0.0039, vb: 0.9948 }, { n: 'vg-guarda-roupa', ar: 0.5726, vt: 0.0029, vb: 0.9962 }]
      .map(q => Object.assign(q, { mat: flatMat(prop(q.n), { alphaTest: 0.35, transparent: true, side: THREE.DoubleSide }) }));
    C.plats.forEach(([x, y, w], k) => { if (VG_PLAT[x]) return; const top = GROUND - y, q = top >= 260 ? MOVEIS[2] : top >= 180 ? MOVEIS[1] : MOVEIS[0];
      const hA = top / (q.vb - q.vt), m = add(new THREE.Mesh(planeGeo, q.mat), 4); // a altura da arte põe o tampo no topo da plataforma e os pés no chão
      m.scale.set(hA * q.ar * (k % 2 ? -1 : 1), hA, 1); m.position.set(x + w / 2, -(1 - q.vb) * hA, -4); gravaFundura(m, 3); litEdge(x, x + w, top, 33); }); }
  if (ARR && !A2 && !A3) for (const [x, y, w] of C.plats) { if (VG && VG_PLAT[x]) continue; // a cama, a cadeira, os toldos e as mesas já são a plataforma
    const top = GROUND - y;
    const m = new THREE.Mesh(boxUV(w, 16, 64, 128), [plankSide, plankSide, plankTop, plankSide, plankSide, plankSide]);
    m.position.set(x + w / 2, top - 8, 0); m.castShadow = m.receiveShadow = true; add(m); litEdge(x, x + w, top, 33);
    // palafitas: dois (ou três) pares de troncos descendo até o chão ou até o fundo do buraco, com amarração de corda
    const legs = w > 260 ? [x + 16, x + w / 2, x + w - 16] : [x + 16, x + w - 16], H = top + 330;
    for (const lx of legs) for (const lz of [20, -20]) {
      const pole = new THREE.Mesh(new THREE.CylinderGeometry(6.5, 8, H, 10), poleM); pole.position.set(lx + (lz > 0 ? 0 : 6), top - 16 - H / 2, lz); pole.castShadow = true; add(pole);
      const tie = new THREE.Mesh(new THREE.CylinderGeometry(8.5, 8.5, 7, 10), tieM); tie.position.set(lx + (lz > 0 ? 0 : 6), top - 26, lz); add(tie); }
    const brace = new THREE.Mesh(new THREE.CylinderGeometry(4, 4, Math.hypot(w - 32, 70), 8), poleM); brace.rotation.z = Math.atan2(70, w - 32) - Math.PI / 2; brace.position.set(x + w / 2, top - 58, 20); add(brace); // trave em diagonal
  }
  // O BURACO. A fase é feita de silhuetas escuras com um fio de luz fria na borda, contra um fundo claro.
  // O buraco segue essa mesma regra: é o ponto MAIS ESCURO da tela (mais escuro que a frente do chão), e a fundura
  // vem de camadas de silhueta em profundidades diferentes, nunca de clarear a parede.
  //   fundo: quase preto, escurecendo até o breu em poucos passos (nada de "parede" iluminada)
  //   lateral: o corte do chão, só um tom acima do fundo, para o vão ter espessura
  //   raízes: silhuetas penduradas em três profundidades, com o fio de luz da fase na borda de cima
  //   lá no fundo: dois ou três esporos acesos, pequenos, que dão a escala da queda
  { const sorted = spans.slice().sort((a, b) => a[0] - b[0]);
    const Z_FUNDO = -99, Z_MEIO = -40, Z_BEIRA = 215;
    const BREU = VG ? 0x0a0a16 : ARR ? 0x0c0603 : 0x02090e;                       // a cor do fundo do buraco
    const LUZ = VG ? 0xe8d9a8 : ARR ? 0xffb878 : 0x7fd8ec;                        // o fio de luz na borda das raízes
    // A luz SÓ CAI, nunca sobe: do alto do vão para baixo o brilho diminui sempre. Uma faixa clara no meio da parede
    // (o que eu tinha antes) lê como uma prateleira iluminada e entrega que é um painel, não um buraco.
    // Em números: logo abaixo da beirada o vão fica em cerca de 20% do brilho do chão ao lado, e aos 150 px é breu.
    const queda = canvasTex(8, 256, (x, w, h) => { const g = x.createLinearGradient(0, 0, 0, h);
      [[0, .42], [.054, .36], [.143, .21], [.268, .1], [.45, .02], [1, 0]].forEach(([k, v]) => { const c = Math.round(255 * v); g.addColorStop(k, `rgb(${c},${c},${c})`); });
      x.fillStyle = g; x.fillRect(0, 0, w, h); });
    const fundoMat = new THREE.MeshBasicMaterial({ map: queda, color: VG ? 0x34406a : ARR ? 0x4a2a14 : 0x184254, fog: false });
    // (27/11) fases 2 e 3: o alto do vão começa transparente e escurece em 90 px, então a moita de trás desce para dentro
    // do buraco em vez de terminar numa tampa preta reta na linha do chão
    const sobe = canvasTex(8, 256, (x, w, h) => { const g = x.createLinearGradient(0, 0, 0, h);
      [[0, 0], [.07, .35], [.16, .85], [.3, 1], [1, 1]].forEach(([k, v]) => { const c = Math.round(255 * v); g.addColorStop(k, `rgb(${c},${c},${c})`); });
      x.fillStyle = g; x.fillRect(0, 0, w, h); });
    const fundoSuave = new THREE.MeshBasicMaterial({ color: BREU, alphaMap: sobe, transparent: true, depthWrite: false, fog: false });
    // (27/11) no Quadro Encantado a luz cai mais devagar: o vão começa no azul da noite estrelada e só escurece lá embaixo
    if (A3) fundoMat.map = canvasTex(8, 256, (x, w, h) => { const g = x.createLinearGradient(0, 0, 0, h);
      [[0, .12], [.035, .5], [.08, .72], [.2, .45], [.38, .2], [.6, .07], [1, .03]].forEach(([k, v]) => { const c = Math.round(255 * v); g.addColorStop(k, `rgb(${c},${c},${c})`); });
      x.fillStyle = g; x.fillRect(0, 0, w, h); });
    const ladoMat = new THREE.MeshBasicMaterial({ map: queda, color: fundoMat.color.clone().multiplyScalar(0.72), fog: false }); // o corte lateral, de raspão para a luz, fica um tom abaixo do fundo
    // as raízes: a folhagem pintada da fase virada de cabeça para baixo, achatada em silhueta quase preta
    const raizMat = texBeira.map(t => new THREE.MeshBasicMaterial({ map: t, color: VG ? 0x241e30 : ARR ? 0x281810 : 0x0e2834, transparent: true, alphaTest: 0.35, depthWrite: false, side: THREE.DoubleSide, fog: false }));
    const raizFundo = raizMat.map(m => { const c = m.clone(); c.color.multiplyScalar(0.55); return c; });
    // as plantas que entram nas quinas: a arte da própria fase, escurecida em silhueta
    const beiraPlantas = (ARR ? PLANTS2.map(q => ({ tex: q.tex, ar: q.ar })) : texSwamp.map(q => ({ tex: q.tex, ar: SWAMP_AR[q.k] })))
      .map(q => ({ ar: q.ar, mat: new THREE.MeshBasicMaterial({ map: q.tex, color: VG ? 0x2a2434 : ARR ? 0x241410 : 0x0c1e28, transparent: true, alphaTest: 0.35, depthWrite: false, side: THREE.DoubleSide, fog: false }) }));
    const capimT = (ARR ? texCapim : texGrass).clone(); capimT.needsUpdate = true; capimT.wrapS = THREE.RepeatWrapping; capimT.wrapT = THREE.ClampToEdgeWrapping;
    const capimMat = new THREE.MeshBasicMaterial({ map: capimT, color: VG ? 0x8a7a50 : ARR ? 0x6a4520 : 0x3c6a62, transparent: true, alphaTest: 0.3, depthWrite: false, side: THREE.DoubleSide, fog: false });
    for (let i = 1; i < sorted.length; i++) {
      const x0 = sorted[i - 1][1], x1 = sorted[i][0], w = x1 - x0; if (w < 20) continue;
      const cx = x0 + w / 2, ALT = 560;
      // o corte do chão dos dois lados: dá espessura ao vão sem clarear nada
      const LADO_A_LADO = A2 || A3; // (27/11) fases 2 e 3, chão visto de lado: o vão é só o fundo escurecendo, sem paredes nem franjas de quinas retas
      for (const [lx, lado] of LADO_A_LADO ? [] : [[x0, 1], [x1, -1]]) {
        const ZB = FLOOR_Z1, d = ZB - Z_FUNDO, lm = new THREE.Mesh(new THREE.PlaneGeometry(d, ALT), ladoMat);
        lm.rotation.y = Math.PI / 2 * lado; lm.position.set(lx, -ALT / 2, (Z_FUNDO + ZB) / 2); add(lm, -2);
      }
      const fg = new THREE.PlaneGeometry(w + 8, ALT);
      if (A3) grassRow(x0 - 2, x1 + 2, -8, -86, 38, -7); // o capim do fundo segue por trás do vão (sem ele aparecia o pé escuro da moita, uma faixa preta)
      // (27/11) no Quadro Encantado, como na fase 1: a luz cai aos poucos dentro do vão, em azul da noite estrelada, até o escuro (nem palha avermelhada, nem preto chapado com linha dura)
      const fundo = new THREE.Mesh(fg, A3 ? fundoMat : LADO_A_LADO ? fundoSuave : fundoMat); fundo.position.set(cx, -ALT / 2, Z_FUNDO); add(fundo, -3);
      // raízes penduradas em três profundidades: é o deslocamento entre elas, com a câmera andando, que vira fundura
      let k = Math.floor(x0 / 131);
      for (const [z, alt, mats, ordem] of LADO_A_LADO ? [] : [[Z_FUNDO + 14, 0.55, raizFundo, -2], [Z_MEIO, 0.8, raizFundo, -2], [Z_BEIRA, 1.15, raizMat, 8]]) {
        for (let bx = x0 - 50; bx < x1 + 24; k++) { const bw = Math.min(230 + (k * 53) % 110, x1 + 50 - bx); if (bw < 56) break;
          const m = add(new THREE.Mesh(planeGeoTop, mats[k % mats.length]), ordem);
          m.scale.set(bw * (k % 2 ? -1 : 1), (54 + (k * 37) % 40) * alt, 1); m.position.set(bx + bw / 2, 3, z + (k % 3) * 5);
          bx += bw * 0.78; }
      }
      // O CAPIM DA BORDA DE CIMA. Na perspectiva do jogo, a borda que aparece no alto do vão é a borda LONGE,
      // e é a linha reta dela que denuncia o recorte. O capim da própria fase continua por cima do vão e cai
      // para dentro, exatamente como o mato cai na beirada de um barranco de verdade.
      if (!LADO_A_LADO) { const cg = new THREE.PlaneGeometry(w + 30, 40).translate(0, -20, 0), cuv = cg.attributes.uv;
        for (let q = 0; q < cuv.count; q++) cuv.setXY(q, cuv.getX(q) * (w + 30) / 190 + x0 * 0.005, 1 - cuv.getY(q)); // de cabeça para baixo: as pontas acesas ficam embaixo
        const cm = new THREE.Mesh(cg, capimMat); cm.position.set(cx, 2, Z_FUNDO + 26); add(cm, -2); }
      // AS DUAS BEIRADAS (fase 1): um barranco pintado de cada lado, com a quina em cima da beirada do buraco e o corpo
      // sobre o chão. A peça esfuma para o lado do chão e para baixo, então não deixa emenda.
      if (BARRANCOS.length) {
        const BZ = -40, BW = 330; // logo atrás do plano do Timtim: a quina pintada fica na altura dos pés dele e a pedra desce para o vão
        for (const [lx, lado] of [[x0, 1], [x1, -1]]) {
          const k = Math.abs(Math.round(lx / 113)) % BARRANCOS.length, b = BARRANCOS[k], ar = 572 / 1024;
          const g = new THREE.PlaneGeometry(1, 1).translate(0.5 - b.u, b.v - 0.5, 0);   // a quina do barranco vira a origem
          const m = add(new THREE.Mesh(g, new THREE.MeshBasicMaterial({ map: b.tex, transparent: true, alphaTest: 0.02, depthWrite: false, depthTest: false, fog: false })), 4); // por cima do bloco do chão (senão ele esconde a pedra), mas antes do Timtim (ordem 4 < 6)
          // a caixa do Timtim tem 54 px e ele só cai quando ela passa inteira da quina: o centro dele chega a 25 px além dela.
          // A ponta pintada fica a 22 px da quina, então ele nunca aparece de pé no ar e o pulo continua exatamente igual.
          m.scale.set(BW * lado, BW * ar, 1); m.position.set(lx + lado * 22, 3, BZ); gravaFundura(m, 3);
          // (27/11) no Arraial o barranco pintado é escuro demais e sumia no breu do buraco: tom médio, como o da fase 1
          if (ARR && !VG) m.material.color.setRGB(1.7, 1.38, 1.18); }
      }
      // AS DUAS QUINAS. Uma quina vertical perfeita entrega o recorte. Em cada beirada entra uma planta da própria fase,
      // em silhueta, passando por cima da quina — é o que o resto do cenário já faz com as moitas, e desmancha a linha reta.
      for (const [lx, lado] of [[x0, 1], [x1, -1]]) {
        if (BARRANCOS.length) continue;
        const k = Math.abs(Math.round(lx / 97)) % beiraPlantas.length, bp = beiraPlantas[k];
        const h = 38 + (k * 23) % 16, m = add(new THREE.Mesh(planeGeo, bp.mat), 8);     // pequena: só encobre a quina
        m.scale.set(h * bp.ar * lado, h, 1); m.position.set(lx - lado * 10, -12, Z_BEIRA - 110);
        const fio = add(new THREE.Mesh(planeGeoC, glowMat(LUZ, 0.22)), 7);                    // o fio de luz da fase na quina
        fio.scale.set(34, 56, 1); fio.position.set(lx, -16, Z_BEIRA - 70); }
      // lá no fundo, dois ou três esporos acesos: dão a escala da queda sem iluminar a parede
      for (let g = 0; g < 3; g++) { const gx = cx + ((g - 1) * w * 0.3) + ((g * 61) % 30) - 15, gy = -96 - ((g * 53) % 70);
        const ml = add(new THREE.Mesh(planeGeoC, glowMat(VG ? 0xffe08a : ARR ? 0xff9a48 : PAL.cyan, 0.34)), -2);
        const sz = 22 + (g * 29) % 16; ml.scale.set(sz, sz, 1); ml.position.set(gx, gy, Z_MEIO + 8);
        pulses.push({ m: ml, base: 0.34, ph: gx * 0.021, slow: g % 2 === 0 }); }
      pocos.push({ x0, x1 });
    } }
  // franja de capim e raízes nas bordas dos buracos (não nas fases 2 e 3: com o chão de lado ela ficava pendurada no vão como uma grade verde)
  { const fr = new THREE.MeshLambertMaterial({ map: texFringe, transparent: true, alphaTest: 0.3, side: THREE.DoubleSide });
    const sorted = spans.slice().sort((a, b) => a[0] - b[0]), edges = [];
    sorted.forEach(([a, b], i) => { if (i > 0 && a > sorted[i - 1][1] + 1) edges.push(a + 1); if (i < sorted.length - 1 && sorted[i + 1][0] > b + 1) edges.push(b - 1); });
    for (const ex of A2 || A3 ? [] : edges) { const g = new THREE.PlaneGeometry(FD, 54).translate(0, -27, 0); const uv = g.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setX(i, uv.getX(i) * FD / 220);
      const m = new THREE.Mesh(g, fr); m.rotation.y = Math.PI / 2; m.position.set(ex, 0.5, FZ); add(m); } }
  // flora luminosa atrás e à frente do caminho
  const plantM = PLANTS2.map(p => vivo(flatMat(p.tex, { alphaTest: 0.4, side: THREE.DoubleSide }))), plantDark = PLANTS2.map(p => vivo(flatMat(p.tex, { alphaTest: 0.4, side: THREE.DoubleSide, color: 0x56646a }))); dayMats.push(...plantM);
  const swampM = texSwamp.map(s => vivo(flatMat(s.tex, { alphaTest: 0.35, side: THREE.DoubleSide }))), swampDark = texSwamp.map(s => vivo(flatMat(s.tex, { alphaTest: 0.35, side: THREE.DoubleSide, color: 0x4a5a70 })));
  if (!ARR) for (const [x0, x1] of spans.concat([[ARENA_X + 20, ARENA_X + 1000]])) for (let x = Math.max(-300, x0 + 50); x < x1 - 50; x += 130 + r() * 170) {
    const k0 = Math.floor(r() * swampM.length), front = x0 < ARENA_X && r() < 0.22, k = front && k0 === 1 ? 0 : k0; // na frente da câmera só plantas baixas: as taboas altas escondiam o Timtim
    const hgt = (front ? 44 : 58) + r() * (front ? 34 : 56) + (k === 1 ? 40 : 0), z = front ? 120 + r() * 120 : -92 + r() * 44;
    const ar = SWAMP_AR[texSwamp[k].k], m = add(new THREE.Mesh(planeGeo, (front ? swampDark : swampM)[k]), front ? 8 : -6); m.scale.set(hgt * ar * (r() < 0.5 ? -1 : 1), hgt, 1); m.position.set(x, -3, z);
    // brilho de pântano: fraco nas samambaias e taboas, mais forte embaixo dos cogumelos
    const g = add(new THREE.Mesh(planeGeoC, glowMat(k === 3 ? 0x5ad8ff : k === 2 ? PAL.cyan : 0x5fd8c0, k >= 2 ? 0.34 : 0.14)), front ? 8 : -6); g.scale.set(hgt * 2.1, hgt * 1.6, 1); g.position.set(x, hgt * 0.4, z - 1); pulses.push({ m: g, base: k >= 2 ? 0.34 : 0.14, ph: x * 0.37 });
  }
  if (ARR && !VG) for (const [x0, x1] of spans) for (let x = Math.max(-300, x0 + 50); x < x1 - 50; x += 170 + r() * 220) {
    const k = Math.floor(r() * PLANTS2.length), front = x0 < ARENA_X && r() < 0.22, hgt = (front ? 70 : 62) + r() * 46, z = front ? 140 + r() * 110 : -92 + r() * 40;
    const m = add(new THREE.Mesh(planeGeo, (front ? plantDark : plantM)[k]), front ? 8 : -6); m.scale.set(hgt * PLANTS2[k].ar * (r() < 0.5 ? -1 : 1), hgt, 1); m.position.set(x, -2, z); props3.push(m);
    r(); r(); // (mantém a mesma sequência de sorteios do cenário)
  }
  // postes com luz quente, e a poça de luz que eles fazem no chão
  const lampM = flatMat(VG ? prop('vg-lampiao') : ARR ? prop('tocha') : P1.poste, { alphaTest: 0.4 }), benchM = flatMat(P1 ? P1.banco : texBench, { alphaTest: 0.4 });
  for (let x0 = 260, i = 0; x0 < END - 100; x0 += (VG ? 1560 : 880), i++) { const x = naChao(x0, 50); /* (27/11) no Quadro os lampiões da fileira se somavam aos três fixos do terraço: quatro ou cinco na mesma tela */ // (27/11) o poste/tocha nunca fica em pé em cima de um buraco (antes só andava 170 px e às vezes continuava no vão)
    const m = add(new THREE.Mesh(planeGeo, lampM)); if (ARR) { m.scale.set(190 * (VG ? VG_AR['vg-lampiao'] : 84 / 420), 190, 1); m.position.set(x, -4, -72); } /* (27/11) o lampião do Quadro usava a proporção da tocha do Arraial (0,20) e saía 32% estreito; agora usa a dele (0,2942) */ else { m.scale.set(236 * P1.posteAR, 236, 1); m.position.set(x, -2, -72); }
    const g = add(new THREE.Mesh(planeGeoC, glowMat(PAL.warm, 0.6)), -4); g.scale.set(ARR ? 210 : 230, ARR ? 210 : 230, 1); g.position.set(ARR ? x : x + (P1.posteLuz[0] - 0.5) * 236 * P1.posteAR, ARR ? 172 : -2 + 236 * (1 - P1.posteLuz[1]), -70); /* o brilho na lanterna pintada */ pulses.push({ m: g, base: 0.6, ph: i * 2.2, slow: true });
    const pool = add(new THREE.Mesh(planeGeoC, glowMat(PAL.warm, 0.2)), 0); pool.rotation.x = -Math.PI / 2; pool.scale.set(420, 230, 1); pool.position.set(x, 1.2, -10);
    if (!ARR && i % 2 === 0 && spans.some(([a, b]) => x + 150 > a + 60 && x + 150 < b - 60)) { const b = add(new THREE.Mesh(planeGeo, benchM)); b.scale.set(66 * P1.bancoAR, 66, 1); b.position.set(x + 150, -2, -78); }
  }
  // varal de luzinhas nas cores da bandana do Timtim
  const cols = [0xff7a2a, 0xffd23f, 0x35d68f, 0xff5a6e, 0x5aa2ff, 0xfff0d6].map(c => new THREE.Color(c));
  const pos = [], col = [], line = [];
  if (!ARR) for (let x0 = 150; x0 < END - 600; x0 += 760) {
    const len = 560, n = 13;
    for (let i = 0; i <= n; i++) { const t = i / n, x = x0 + t * len, y = 268 - Math.sin(t * Math.PI) * 38;
      if (i > 0) line.push(x, y, -60); if (i < n) line.push(x, y, -60);
      if (i > 0 && i < n) { const c = cols[i % cols.length]; pos.push(x, y - 6, -59); col.push(c.r, c.g, c.b); } }
  }
  const bg = new THREE.BufferGeometry(); bg.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); bg.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  add(new THREE.Points(bg, new THREE.PointsMaterial({ map: texSoft, size: 95, vertexColors: true, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false })), -3);
  // bandeirinhas de festa junina entre um varal de luz e outro, um pouco mais atrás
  const buntM = flatMat(texBunting, { alphaTest: 0.4, side: THREE.DoubleSide }), buntM2 = A2 && A2.bandeiras.map(t => flatMat(t, { alphaTest: 0.35, side: THREE.DoubleSide }));
  // (2.1) bandeirinhas pintadas, duas versões, uma fileira a cada ~700 px (antes uma a cada 430: duas fileiras em toda tela poluíam o alto)
  if (ARR && !VG) for (let x0 = 530, i = 0; x0 < END - 300; x0 += A2 ? 700 + (i % 2) * 120 : 430, i++) { const m = add(new THREE.Mesh(planeGeoTop, A2 ? buntM2[i % 2] : buntM)); const bw = 520 + (i % 3) * 50;
    m.scale.set(bw * (A2 && i % 4 > 1 ? -1 : 1), A2 ? bw / A2.bandAR[i % 2] : bw * 0.13, 1); m.position.set(x0 + 280, (ARR ? 330 + (i % 3) * 45 : 360 + (i % 2) * 30), ARR ? -120 - (i % 3) * 90 : -330); buntings.push({ m, ph: i * 1.7 }); }
  const lg = new THREE.BufferGeometry(); lg.setAttribute('position', new THREE.Float32BufferAttribute(line, 3));
  add(new THREE.LineSegments(lg, new THREE.LineBasicMaterial({ color: 0x06202b, fog: false })), -4);
  if (C.BOSS) { // placa e parquinho só existem na fase do chefão
  // placa do parquinho, com letras acesas
  // (Flow, 26/11/2026) poste de madeira com a tábua em flecha escrita PARQUINHO e uma lanterna; o pombo do rasante fica pousado na tábua
  { const PH = 188, PW = PH * 0.7976, px = ARENA_X - 60, pm = flatMat(texPlaca, { alphaTest: 0.4 }); dayMats.push(pm);
    const pl = add(new THREE.Mesh(planeGeo, pm)); pl.scale.set(PW, PH, 1); pl.position.set(px, -4, -41); gravaFundura(pl, 0);
    const lg = add(new THREE.Mesh(planeGeoC, glowMat(PAL.warm, 0.55)), 3); lg.scale.set(120, 120, 1); lg.position.set(px + (0.625 - 0.5) * PW, -4 + PH * (1 - 0.207), -39); pulses.push({ m: lg, base: 0.55, ph: 2, slow: true }); }
  if (false) { // (a placa antiga, de código)
  const poleM = new THREE.MeshLambertMaterial({ color: 0x0c2c38 });
  const pole = new THREE.Mesh(new THREE.CylinderGeometry(4, 4, 120, 8), poleM); pole.position.set(ARENA_X - 150, 60, -45); pole.castShadow = true; add(pole);
  const signT = canvasTex(512, 192, x => { x.fillStyle = '#062230'; x.fillRect(0, 0, 512, 192); x.strokeStyle = '#7fe9ff'; x.lineWidth = 6; x.strokeRect(10, 10, 492, 172);
    x.shadowColor = '#7fe9ff'; x.shadowBlur = 18; x.fillStyle = '#eaffff'; x.font = '600 70px Georgia, serif'; x.textAlign = 'center'; x.fillText('PARQUINHO', 256, 102); x.font = 'bold 46px system-ui'; x.fillStyle = '#ffd98a'; x.shadowColor = '#ffb866'; x.fillText('➜', 256, 160); });
  const sign = new THREE.Mesh(new THREE.BoxGeometry(150, 56, 6), new THREE.MeshBasicMaterial({ map: signT, fog: false })); sign.position.set(ARENA_X - 150, 128, -41); add(sign); }
  // parquinho: silhuetas contra um clarão de lua
  const moon = add(new THREE.Mesh(planeGeoC, glowMat(0x8fe8ff, 0.5)), -15); moon.scale.set(1500, 1300, 1); moon.position.set(ARENA_X + 500, 300, -500); pulses.push({ m: moon, base: 0.5, ph: 1, slow: true });
  // parquinho de verdade (balanço, escorregador, trepa-trepa e gangorra), no lugar das silhuetas desenhadas por código
  const playM = flatMat(texParq, { alphaTest: 0.3 }); dayMats.push(playM); // (Flow, 26/11/2026) balanço com lanternas, escorregador e gangorra
  const play = add(new THREE.Mesh(planeGeo, playM)); play.scale.set(1060, 1060 / 2.7805, 1); play.position.set(ARENA_X + 500, -10, -150);
  { const lp = add(new THREE.Mesh(planeGeoC, glowMat(PAL.warm, 0.32)), -4); lp.scale.set(520, 260, 1); lp.position.set(ARENA_X + 500 + (0.2 - 0.5) * 1060, -10 + 381 * 0.82, -148); pulses.push({ m: lp, base: 0.32, ph: 3, slow: true }); } // as lanternas do balanço
  const apool = add(new THREE.Mesh(planeGeoC, glowMat(0x7fe0ff, 0.16)), 0); apool.rotation.x = -Math.PI / 2; apool.scale.set(1100, 420, 1); apool.position.set(ARENA_X + 480, 1.2, 40);
  }
  // primeiro plano: folhagens escuras entre a câmera e o jogo, embaixo e penduradas em cima
  const FRONT = VG ? 0xd8d0e0 : ARR ? 0x4a2a1e : 0xffffff; // no Arraial, o primeiro plano vira silhueta quase preta (o jogo fica entre ela e o fundo claro)
  const frenteM = texFrente.map(t => vivo(new THREE.MeshBasicMaterial({ map: t, color: FRONT, transparent: true, depthWrite: false, fog: false, side: THREE.DoubleSide }), 0.42));
  // os galhos pendurados na frente não viram mancha preta no meio da tela: no Arraial ficam num marrom quente e meio transparentes
  const galhoM = texGalhos && vivo(new THREE.MeshBasicMaterial({ map: texGalhos, color: VG ? 0xfff6f0 : ARR ? 0x7a5340 : 0xffffff, opacity: VG ? 0.95 : ARR ? 0.7 : 1, transparent: true, depthWrite: false, fog: false, side: THREE.DoubleSide }), 0.3);
  for (let i = 0, x = -200; x < END - 300; i++, x += 620 + (i * 397 % 420)) {
    const m = new THREE.Mesh(planeGeo, frenteM[i % 2]), hh = 150 + (i % 3) * 22; m.scale.set(hh * FRENTE_AR[i % 2] * (i % 4 > 1 ? -1 : 1), hh, 1); m.position.set(x, -78 - DESCE, 350 + (i % 2) * 50); add(m, 9); // (desce junto com a câmera do celular: senão aparecia o corte reto de baixo da folhagem)
    if (i % 2) { const t = new THREE.Mesh(planeGeoTop, galhoM); const gh = 250 + (i % 3) * 30; t.scale.set(gh * GALHO_AR * (i % 4 === 1 ? -1 : 1), gh, 1); t.position.set(x + 310, ARR ? 600 : 500, 330); add(t, 9); }
  }
  // (fase 1) nos dois cantos de baixo de cada buraco entra uma peça da folhagem de primeiro plano: na frente do chão o corte
  // do bloco ainda aparecia como duas linhas verticais secas; a silhueta escura da frente vira a moldura do barranco
  // (2.1/3.1) nas fases 2 e 3 também: sem ela o barranco parecia uma ilha de terra pousada no chão e o corte do chão aparecia como degrau reto
  const cantoM = PLANTS2.map(q => new THREE.MeshBasicMaterial({ map: q.tex, color: 0x2a160e, transparent: true, alphaTest: 0.3, depthWrite: false, side: THREE.DoubleSide, fog: false }));
  pocos.forEach((q, n) => { for (const [lx, lado] of [[q.x0, -1], [q.x1, 1]]) {
    // (no Arraial as folhas largas da frente, desfocadas, viravam borrões escuros sobre o chão: ali entram samambaias em silhueta,
    // como as da fase 1, cobrindo só a quina do chão)
    if (ARR && !VG) { const sm = PLANTS2[(n + (lado > 0 ? 1 : 0)) % 2 ? 0 : 3], hh = 150 + (n * 37) % 30, m = new THREE.Mesh(planeGeo, cantoM[(n + (lado > 0 ? 1 : 0)) % 2 ? 0 : 3]);
      m.scale.set(hh * sm.ar * lado, hh, 1); m.position.set(lx + lado * hh * sm.ar * 0.2, -70 - DESCE, 330); add(m, 9); continue; }
    const k = (n + (lado > 0 ? 1 : 0)) % 2, hh = 140 + (n * 37) % 30, m = new THREE.Mesh(planeGeo, frenteM[k]);
    m.scale.set(hh * FRENTE_AR[k] * lado, hh, 1); m.position.set(lx + lado * hh * FRENTE_AR[k] * 0.22, -36 - DESCE, 380); add(m, 9); } });
})();
// ---------------- o Arraial (fase 2) ----------------
// barracas ao fundo, fogueiras com a coluna de ar quente visível, tábuas da quadrilha que dançam e o mastro de São João no fim
const fireM = [], moverM = [], fireLights = [], lanterns = [];
if (ARR && !VG) {
  const tBarraca = prop('barraca'), tPescaria = prop('pescaria'), tFogueira = prop('fogueira'), tMastro = prop('mastro');
  // barracas em fila atrás do terreiro, alternando comidas e pescaria, cada uma com a sua luz quente
  for (let x = 380, i = 0; x < C.LEVEL_END - 300; x += 560 + (i * 173 % 160), i++) {
    // (2.1) três trechos com barracas próprias (antes as mesmas duas se repetiam pela fase inteira)
    const zona = x < 3000 ? 0 : x < 5900 ? 1 : 2, pesc = i % 2 === 1;
    const [tex, ar, hgt] = zona === 0 ? (pesc ? [tPescaria, 361 / 420, 230] : [tBarraca, 459 / 420, 240]) : zona === 1 ? (pesc ? [A2.palco, 1.1982, 250] : [A2.quentao, 1.7886, 170]) : (pesc ? [A2.quentao, 1.7886, 170] : [A2.milho, 1.2762, 220]);
    const m = add(new THREE.Mesh(planeGeo, flatMat(tex, { alphaTest: 0.4 }))); m.scale.set(hgt * ar * (i % 4 === 2 ? -1 : 1), hgt, 1); m.position.set(x, -14, -150 - (i % 2) * 40); landmarks.push(m);
    const g = add(new THREE.Mesh(planeGeoC, glowMat(0xffb060, 0.35)), -4); g.scale.set(320, 220, 1); g.position.set(x, 120, -140); pulses.push({ m: g, base: 0.35, ph: i * 1.3, slow: true });
  }
  // lanternas de cabaça penduradas por cordas compridas entre as árvores, balançando devagar: a luz âmbar do Arraial
  const lantM = flatMat(prop('lanterna'), { alphaTest: 0.35 });
  for (let x = 250, i = 0; x < C.LEVEL_END; x += 560 + (i * 131 % 260), i++) { const h = 300 + (i % 3) * 60, z = -40 - (i % 3) * 70;
    const m = add(new THREE.Mesh(planeGeoTop, lantM)); m.scale.set(h * 102 / 480, h, 1); m.position.set(x, 560, z); landmarks.push(m);
    const g = add(new THREE.Mesh(planeGeoC, glowMat(0xffa040, 0.55)), 4); g.scale.set(160, 160, 1); g.position.set(x, 560 - h * 0.78, z + 1);
    lanterns.push({ m, g, h, x, ph: i * 1.7 }); pulses.push({ m: g, base: 0.55, ph: i * 2.1 }); }
  // fogueiras: a arte pintada, um brilho que respira, e a coluna de ar quente (um véu dourado subindo) que mostra onde dá para subir planando
  const colT = canvasTex(64, 256, (x, w, h) => { const g = x.createLinearGradient(0, 0, w, 0); g.addColorStop(0, 'rgba(255,255,255,0)'); g.addColorStop(0.5, 'rgba(255,255,255,1)'); g.addColorStop(1, 'rgba(255,255,255,0)');
    x.fillStyle = g; x.fillRect(0, 0, w, h); x.globalCompositeOperation = 'destination-in'; const v = x.createLinearGradient(0, h, 0, 0); v.addColorStop(0, 'rgba(0,0,0,.9)'); v.addColorStop(0.7, 'rgba(0,0,0,.35)'); v.addColorStop(1, 'rgba(0,0,0,0)'); x.fillStyle = v; x.fillRect(0, 0, w, h); });
  for (const f of C.fires) {
    // a fogueira fica atrás dos personagens (z negativo): quem passa por ela passa na frente, nunca é coberto pelo fogo
    const m = add(new THREE.Mesh(planeGeo, flatMat(tFogueira, { alphaTest: 0.3 })), 2); m.scale.set(150 * 242 / 360, 150, 1); m.position.set(f.x, -6, -14);
    const g = add(new THREE.Mesh(planeGeoC, glowMat(0xff9a3a, 0.7)), 2); g.scale.set(300, 260, 1); g.position.set(f.x, 70, -12);
    const pool = add(new THREE.Mesh(planeGeoC, glowMat(0xff8a30, 0.35)), 0); pool.rotation.x = -Math.PI / 2; pool.scale.set(520, 300, 1); pool.position.set(f.x, 1.2, 20);
    const col = add(new THREE.Mesh(planeGeo, addMat(A2 ? A2.ar : colT, A2 ? 0xffffff : 0xffc070, 0.16)), 7); col.scale.set(C.FIRE.col * (A2 ? 3.4 : 2.2), GROUND - C.FIRE.top - 60, 1); col.position.set(f.x, A2 ? 40 : 60, -10);
    fireM.push({ f, m, g, col, ph: f.x * 0.01 });
  }
  for (let i = 0; i < 2; i++) { const l = new THREE.PointLight(0xff9a40, 0, 520, 1.6); scene.add(l); fireLights.push(l); }
  // mastro de São João no fim, com um clarão em volta
  const ms = add(new THREE.Mesh(planeGeo, flatMat(tMastro, { alphaTest: 0.35 }))); ms.scale.set(440 * 344 / 620, 440, 1); ms.position.set(C.MASTRO_X, -8, -30); landmarks.push(ms);
  const mg = add(new THREE.Mesh(planeGeoC, glowMat(0xffd27a, 0.4)), -4); mg.scale.set(520, 620, 1); mg.position.set(C.MASTRO_X, 260, -40); pulses.push({ m: mg, base: 0.4, ph: 0, slow: true });
  // galinheiro no fundo da arena do lobo-guará
  const gal = add(new THREE.Mesh(planeGeo, flatMat(prop('galinheiro'), { alphaTest: 0.35 }))); gal.scale.set(300 * 590 / 520, 300, 1); gal.position.set(ARENA_X + 300, -6, -70); landmarks.push(gal);
  const galG = add(new THREE.Mesh(planeGeoC, glowMat(0xffc070, 0.3)), -4); galG.scale.set(420, 300, 1); galG.position.set(ARENA_X + 300, 150, -66); pulses.push({ m: galG, base: 0.3, ph: 1, slow: true });
  // tanque da pescaria: tina de madeira com água; pular dentro solta os biscoitos escondidos
  if (C.TUB && A2) { const t = C.TUB, tw = t.w * 1.6, tm = add(new THREE.Mesh(planeGeo, flatMat(A2.tanque, { alphaTest: 0.3 })), 4); tm.scale.set(tw, tw / 1.3395, 1); tm.position.set(t.x, -4, -24); // (27/11) atrás do Timtim: na frente, ele passava escondido por trás da tina
    const tg = add(new THREE.Mesh(planeGeoC, glowMat(0x7fe0ff, 0.25)), 3); tg.scale.set(170, 80, 1); tg.position.set(t.x, tw / 1.3395 * 0.8, -26); R.tub = { water: null, peixes: [], tg, t }; }
  else if (C.TUB) { const t = C.TUB, tub = new THREE.Mesh(new THREE.CylinderGeometry(t.w / 2, t.w / 2 * 0.86, 44, 28, 1, true), new THREE.MeshLambertMaterial({ map: texBark, color: 0xc89060, side: THREE.DoubleSide })); tub.scale.z = 0.7; tub.position.set(t.x, 0 + 22, 24); tub.castShadow = tub.receiveShadow = true; add(tub);
    const hoopM = new THREE.MeshLambertMaterial({ color: 0x5a3a22 }); [8, 36].forEach(yy => { const r = new THREE.Mesh(new THREE.TorusGeometry(t.w / 2 * (1 - yy / 44 * 0.14) + 1, 2.2, 6, 28), hoopM); r.rotation.x = Math.PI / 2; r.scale.y = 0.7; r.position.set(t.x, 0 + yy, 24); add(r); });
    const water = new THREE.Mesh(new THREE.CircleGeometry(t.w / 2 - 3, 28), new THREE.MeshBasicMaterial({ color: 0x3fa6b8, transparent: true, opacity: 0.85 })); water.rotation.x = -Math.PI / 2; water.scale.y = 0.7; water.position.set(t.x, 0 + 38, 24); add(water);
    const peixes = [0xff7a2a, 0xffd23f, 0xff5a6e].map((c, k) => { const f = add(new THREE.Mesh(new THREE.ConeGeometry(5, 18, 6), new THREE.MeshLambertMaterial({ color: c, emissive: c, emissiveIntensity: 0.25 }))); f.rotation.z = Math.PI / 2; return f; });
    const tg = add(new THREE.Mesh(planeGeoC, glowMat(0x7fe0ff, 0.25)), 3); tg.scale.set(150, 70, 1); tg.position.set(t.x, 0 + 40, 22);
    R.tub = { water, peixes, tg, t }; }
  // argola: um aro de fitas pendurado por uma corda; atravessar planando ou pulando revela o biscoito dourado
  if (C.HOOP && A2) { const h = C.HOOP, gr = new THREE.Group(); add(gr); gr.position.set(h.x, (GROUND - h.y), 10);
    const AW = 180, AH = AW / 0.763, ring = new THREE.Mesh(planeGeoC, flatMat(A2.argola, { alphaTest: 0.3, side: THREE.DoubleSide })); ring.scale.set(AW, AH, 1); ring.position.y = -0.035 * AH; gr.add(ring); // o furo da arte (no meio, 46% de cima) fica no centro da argola do jogo
    const rope = new THREE.Mesh(new THREE.CylinderGeometry(1.2, 1.2, 600, 5), new THREE.MeshLambertMaterial({ color: 0x3a2a1c })); rope.position.y = AH * 0.46 + 300; gr.add(rope);
    const hg = add(new THREE.Mesh(planeGeoC, glowMat(0xffe14d, 0.35)), 4); hg.scale.set(h.r * 3.4, h.r * 3.4, 1); hg.position.set(h.x, (GROUND - h.y), 8); R.hoop = { gr, hg, h }; }
  else if (C.HOOP) { const h = C.HOOP, gr = new THREE.Group(); add(gr); gr.position.set(h.x, (GROUND - h.y), 10);
    const ring = new THREE.Mesh(new THREE.TorusGeometry(h.r, 4, 8, 40), new THREE.MeshLambertMaterial({ map: texStraw, color: 0xffd27a, emissive: 0x2a1404 })); gr.add(ring);
    const rope = new THREE.Mesh(new THREE.CylinderGeometry(1.2, 1.2, 600, 5), new THREE.MeshLambertMaterial({ color: 0x3a2a1c })); rope.position.y = h.r + 300; gr.add(rope);
    for (let k = 0; k < 8; k++) { const a = -Math.PI / 2 + (k - 3.5) * 0.22, f = new THREE.Mesh(planeGeoTop, new THREE.MeshBasicMaterial({ color: [0xff7a2a, 0xffd23f, 0x35d68f, 0xff5a6e, 0x5aa2ff][k % 5], side: THREE.DoubleSide, fog: false }));
      f.scale.set(5, 28 + (k * 7 % 14), 1); f.position.set(Math.cos(a) * h.r, Math.sin(a) * h.r, 0); gr.add(f); }
    const hg = add(new THREE.Mesh(planeGeoC, glowMat(0xffe14d, 0.35)), 4); hg.scale.set(h.r * 3.4, h.r * 3.4, 1); hg.position.set(h.x, (GROUND - h.y), 8);
    R.hoop = { gr, hg, h }; }
  // tábuas da quadrilha: madeira com bandeirinhas penduradas embaixo, que balançam no passo da dança
  const strawM = new THREE.MeshLambertMaterial({ map: texStraw, color: 0xffe0b0, emissive: 0x1a0c02 }), rimM = new THREE.MeshLambertMaterial({ map: texStraw, color: 0xb88a50 });
  const FITAS = [0xff7a2a, 0xffd23f, 0x35d68f, 0xff5a6e, 0x5aa2ff, 0xfff0d6].map(c => new THREE.MeshBasicMaterial({ color: c, side: THREE.DoubleSide, fog: false }));
  if (A2) for (const s of TT.MOVERS) { const pw = s.w * 1.2, ph = pw / 1.6292; // a peneira pintada: o meio do trançado (22% de cima) é onde se pisa
    const m = add(new THREE.Mesh(planeGeo, flatMat(A2.peneira, { alphaTest: 0.3, side: THREE.DoubleSide })), 4); m.scale.set(pw, ph, 1); m.userData.peneira = ph; m.material.color.setRGB(1.3, 1.12, 0.92);
    const b = new THREE.Group(); add(b); const g = add(new THREE.Mesh(planeGeoC, glowMat(0xffd27a, 0.18)), 3); g.scale.set(s.w * 1.5, 50, 1); moverM.push({ s, m, b, g }); }
  else for (const s of TT.MOVERS) {
    const m = new THREE.Mesh(new THREE.CylinderGeometry(s.w / 2, s.w / 2 * 0.9, 14, 32), [rimM, strawM, rimM]); m.scale.z = 64 / s.w; m.castShadow = m.receiveShadow = true; add(m); // peneira (o topo é o lado de pisar)
    const b = new THREE.Group(); add(b); // fitas penduradas na borda da frente
    for (let k = 0; k < 7; k++) { const f = new THREE.Mesh(planeGeoTop, FITAS[k % FITAS.length]); f.scale.set(7, 34 + (k * 13 % 22), 1); f.position.set((k / 6 - 0.5) * s.w * 0.86, 0, 0); f.rotation.z = (k - 3) * 0.05; b.add(f); }
    const g = add(new THREE.Mesh(planeGeoC, glowMat(0xffd27a, 0.18)), 3); g.scale.set(s.w * 1.5, 50, 1); moverM.push({ s, m, b, g }); }
}

// o espantalho da festa (ensaio da crina): balança quando o Timtim quica nele e tomba quando ele desce planando em cima
const scareR = A2 && C.SCARE ? (() => { const K = C.SCARE, hh = K.h * 1.25, m = add(new THREE.Mesh(planeGeo, flatMat(A2.espantalho, { alphaTest: 0.3, side: THREE.DoubleSide })), 4);
  m.scale.set(hh * 0.877, hh, 1); m.position.set(K.x, -4, -6); const g = add(new THREE.Mesh(planeGeoC, glowMat(0xffd27a, 0.25)), 3); g.scale.set(180, 120, 1); g.position.set(K.x, hh * 0.85, -8);
  return { m, g, hh }; })() : null;
// ---------------- fase 3: o Quadro Encantado (o mundo dos quadros do Van Gogh) ----------------
// Tudo aqui é arte do Google Flow pintada em pinceladas: o quarto de Arles, girassóis, o vaso, o terraço do café,
// lampiões, ciprestes, a moldura dourada, os redemoinhos e as estrelas da Noite Estrelada.
const VGR = { swirls: [], blinks: [], movers: [], toldos: [] };
if (VG) {
  const mats = {}, mat = n => mats[n] || (mats[n] = flatMat(prop(n), { alphaTest: 0.35, side: THREE.DoubleSide }));
  const place = (n, x, h, z = -40, y = -6, flip = false) => { if (z > -110 && y < 0) x = naChao(x, 40); // (27/11) o que fica em pé na frente das moitas nunca flutua sobre um buraco
    const m = add(new THREE.Mesh(planeGeo, mat(n))); m.scale.set(h * VG_AR[n] * (flip ? -1 : 1), h, 1); m.position.set(x, y, z); landmarks.push(m); return m; };
  const glow = (x, y, z, s, c, op) => { const g = add(new THREE.Mesh(planeGeoC, glowMat(c, op)), -4); g.scale.set(s, s, 1); g.position.set(x, y, z); pulses.push({ m: g, base: op, ph: x * 0.01, slow: true }); return g; };
  // o Quarto: a moldura por onde a turma entra, a cama e a cadeira (as duas são plataformas)
  place('vg-moldura', 120, 270, -70); glow(120, 140, -68, 420, 0xffd27a, 0.3);
  place('vg-cama', 495, 160, -2); place('vg-cadeira', 748, 262, -2); place('vg-cadeira', 1180, 230, -90, -6, true);
  // os Girassóis: só os que o Timtim pisa (mais abaixo). O campo de girassóis de enfeite saiu em 25/11/2026: perto do buraco
  // eles pareciam plataformas, o jogador tentava pular neles e caía. Fica o vaso famoso.
  place('vg-vaso', 3660, 300, -60); glow(3660, 200, -58, 380, 0xffd060, 0.22); // (3.1: o grande vão engoliu o lugar antigo, 2960)
  // o Trigal: girassóis esparsos e um cipreste
  place('vg-cipreste', 3420, 520, -130); place('vg-cipreste', 4480, 460, -150, -6, true);
  // o Terraço do Café: toldos que quicam (com mastros de ferro), mesas, lampiões
  const ironM = new THREE.MeshLambertMaterial({ color: 0x1c2a4a });
  for (const [x, y, w, b] of C.plats) { if (!b) continue; const top = GROUND - y, hgt = w / VG_AR['vg-toldo'];
    const m = place('vg-toldo', x + w / 2, hgt, -1, top - hgt + 6); VGR.toldos.push({ m, x, w, hgt, base: top - hgt + 6, bt: 0 });
    for (const px of [x + 12, x + w - 12]) { const pole = add(new THREE.Mesh(new THREE.CylinderGeometry(3, 3.5, top, 8), ironM)); pole.position.set(px, top / 2, -6); } }
  place('vg-mesa', 5320, 89, -2); place('vg-mesa', 5770, 89, -2);
  for (const x of [4960, 5420, 6210]) { place('vg-lampiao', x, 280, -60); glow(x, 238, -58, 230, 0xffc860, 0.55); } // (o de 5880 ficava em cima do buraco)
  // a Noite Estrelada: ciprestes, estrelas grandes no céu, e o cipreste do morro do chefão
  { const fm = flatMat(A3.feno, { alphaTest: 0.3 }); for (const [x, h, z, fl] of [[ARENA_X + 520, 190, -130, false], [ARENA_X + 90, 150, -170, true]]) { const m = add(new THREE.Mesh(planeGeo, fm)); m.scale.set(h * 1.7178 * (fl ? -1 : 1), h, 1); m.position.set(x, -8, z); landmarks.push(m); } }
  place('vg-cipreste', 6330, 500, -110); place('vg-cipreste', ARENA_X + 300, 600, -80); place('vg-cipreste', ARENA_X + 820, 420, -120, -6, true);
  /* (27/11) a estrela era outra espiral, igual à do redemoinho: na mesma tela havia quatro círculos iguais e só um dava para
     entrar. Agora a espiral é só do redemoinho (o que se joga) e a estrela é a da Noite Estrelada, um núcleo aceso com raios. */
  const starTex = load('sprites/vg/estrela.png'), swirlTex = load('sprites/vg-redemoinho.png');
  const softM = (tex, op) => new THREE.MeshBasicMaterial({ map: tex, transparent: true, opacity: op, depthWrite: false, fog: false });
  for (const [x, y, s] of [[6150, 560, 140], [6500, 640, 110], [6800, 520, 160], [7150, 640, 120], [7500, 560, 150], [4300, 640, 90], [5200, 600, 110], [5700, 660, 90]]) {
    const m = add(new THREE.Mesh(planeGeoC, softM(starTex, 0.9)), -6); m.scale.set(s, s, 1); m.position.set(x, y, -300); pulses.push({ m, base: 0.9, ph: x * 0.013 }); }
  // redemoinhos de jogo: a espiral pintada girando, com um brilho que mostra que dá para entrar
  for (const s of C.SWIRLS) { const m = add(new THREE.Mesh(planeGeoC, softM(swirlTex, 0.95)), 4); m.scale.set(s.r * 2.7 * (s.d || 1), s.r * 2.7, 1); m.position.set(s.x, GROUND - s.y, -6);
    const g = add(new THREE.Mesh(planeGeoC, glowMat(0xffc848, 0.3)), 3); g.scale.set(s.r * 3.4, s.r * 3.4, 1); g.position.set(s.x, GROUND - s.y, -8);
    m.material.color.setRGB(1.12, 1.0, 0.72); // (3.1) dourado: o céu do quadro também tem espirais, e os redemoinhos de jogo sumiam nelas
    const ring = add(new THREE.Mesh(new THREE.RingGeometry(0.9, 1, 48), new THREE.MeshBasicMaterial({ color: 0xffe07a, transparent: true, opacity: 0.8, blending: THREE.AdditiveBlending, depthWrite: false, fog: false })), 4);
    ring.scale.set(s.r * 1.25, s.r * 1.25, 1); ring.position.set(s.x, GROUND - s.y, -5);
    VGR.swirls.push({ s, m, g, ring, a: 0 }); }
  // estrelas que piscam: são plataformas; acesas seguram, apagadas não
  for (const b of C.blinks) { const m = add(new THREE.Mesh(planeGeoC, softM(starTex, 1)), 4); m.scale.set(b.w * 1.25, b.w * 1.25, 1); m.position.set(b.x + b.w / 2, GROUND - b.y - 4, -2);
    const g = add(new THREE.Mesh(planeGeoC, glowMat(0xfff0a0, 0.5)), 3); g.scale.set(b.w * 2.4, b.w * 2.4, 1); g.position.set(b.x + b.w / 2, GROUND - b.y, -4); VGR.blinks.push({ b, m, g, k: 1 }); }
  // cabeças de girassol que sobem e descem: a cabeça é a plataforma, o caule desce até o chão
  // A cabeça fica deitada para trás, virada para cima como um disco, e o Timtim pisa no meio dela (antes a flor ficava de frente
  // e ele pisava na ponta das pétalas, parecendo estar dentro da flor). O caule continua em pé, da cabeça até o chão.
  { const base = mat('vg-girassol'), part = (oy, ry) => { const m2 = base.clone(); m2.map = base.map.clone(); m2.map.repeat.set(1, ry); m2.map.offset.set(0, oy); return m2; };
    // (27/11) a cabeça vem de um recorte com a borda de baixo esfumada: antes o corte reto no meio das pétalas e folhas aparecia
    // (27/11) refeita: a flor inteira e nítida (a parte de baixo das pétalas vem do espelho da de cima só onde o caule e a folha
    // cobriam), no lugar do recorte esfumado que parecia desfocado
    const headM = base.clone(); headM.map = prop('vg-girassol-cabeca-2'); headM.alphaTest = 0.3; headM.transparent = true; headM.depthWrite = false; const stemM = part(0, 0.53);
    for (const s of TT.MOVERS) { const h = 300, w = h * VG_AR['vg-girassol'];
      const head = add(new THREE.Mesh(planeGeoC, headM)); head.scale.set(w * 1.05, w * 1.05 * 273 / 249, 1); head.rotation.x = -1.05; landmarks.push(head); gravaFundura(head, 0); // (27/11) grava a distância dela: sem isso a tela achava que ali era o fundo pintado e desfocava a flor
      const stem = add(new THREE.Mesh(planeGeoTop, stemM)); stem.scale.set(w, h * 0.53, 1); landmarks.push(stem);
      VGR.movers.push({ s, head, stem, h }); } }
  // a moldura dourada no lugar da argola: atravessar revela um tubo de tinta dourado
  if (C.HOOP) { const h = C.HOOP, gr = new THREE.Group(); add(gr); gr.position.set(h.x, GROUND - h.y, 10); const fh = h.r * 2.3;
    const fm = new THREE.Mesh(planeGeoC, mat('vg-moldura')); fm.scale.set(fh * VG_AR['vg-moldura'], fh, 1); gr.add(fm); landmarks.push(fm);
    /* (27/11) a moldura pairava no céu sem nada segurando: agora pende de um fio escuro, como a argola do Arraial */
    const fio = new THREE.Mesh(new THREE.CylinderGeometry(1.2, 1.2, 600, 5), new THREE.MeshLambertMaterial({ color: 0x241e3a })); fio.position.y = fh / 2 + 300; gr.add(fio);
    const hg = add(new THREE.Mesh(planeGeoC, glowMat(0xffe14d, 0.35)), 4); hg.scale.set(h.r * 3.4, h.r * 3.4, 1); hg.position.set(h.x, GROUND - h.y, 8); R.hoop = { gr, hg, h }; }
  TT.on('bounce', e => { const q = VGR.toldos.find(q => e.x > q.x - 20 && e.x < q.x + q.w + 20); if (q) q.bt = 0.35; });
}
// checkpoints: uma lanterna que acende
const flags = C.checkpoints.map(x => {
  if (A3) { const t = add(new THREE.Mesh(planeGeo, flatMat(A3.cavalete, { alphaTest: 0.3 }))); t.scale.set(180 * 0.478, 180, 1); t.position.set(x, -4, -40); }
  else if (VG) { const t = add(new THREE.Mesh(planeGeo, flatMat(prop('vg-lampiao'), { alphaTest: 0.4 }))); t.scale.set(170 * 0.2942, 170, 1); t.position.set(x, -4, -40); }
  else if (A2) { const t = add(new THREE.Mesh(planeGeo, flatMat(A2.balao, { alphaTest: 0.3 }))); t.scale.set(200 * 0.2236, 200, 1); t.position.set(x, -4, -40); }
  else if (ARR) { const t = add(new THREE.Mesh(planeGeo, flatMat(prop('tocha'), { alphaTest: 0.4 }))); t.scale.set(150 * 84 / 420, 150, 1); t.position.set(x, -4, -40); }
  else { const h = 150, t = add(new THREE.Mesh(planeGeo, flatMat(P1.bandeira, { alphaTest: 0.4 }))); t.scale.set(h * P1.bandeiraAR, h, 1); t.position.set(x, -2, -40); }
  const lx = A3 ? x + (0.685 - 0.5) * 180 * 0.478 : ARR || VG ? x : x + (P1.bandeiraLuz[0] - 0.5) * 150 * P1.bandeiraAR, ly = A3 ? -4 + 180 * (1 - 0.275) : A2 ? -4 + 200 * (1 - 0.169) : ARR || VG ? 122 : -2 + 150 * (1 - P1.bandeiraLuz[1]); // a lanterna pintada (no Arraial, o balão)
  const halo = add(new THREE.Mesh(planeGeoC, glowMat(0x8fb6c4, 0.15)), 3); halo.position.set(lx, ly, -38);
  const core = add(new THREE.Mesh(planeGeoC, glowMat(0xffffff, 0.3)), 3); core.position.set(lx, ly, -37);
  return { halo, core, up: 0, on: false };
});
// ---------------- segredos ----------------
// moita falsa: um arbusto denso na frente do caminho; quando o Timtim entra, ela fica translúcida e mostra o que esconde
const texFalse = canvasTex(512, 320, (x, w, h) => { const r = rng(21);
  for (let i = 0; i < 70; i++) { const px = 40 + r() * (w - 80), py = h - 16 - r() * (h * 0.72) * Math.sin(Math.PI * (px / w)), rad = 34 + r() * 40;
    x.fillStyle = i % 3 ? '#062a2c' : '#0b3a3a'; x.beginPath(); x.ellipse(px, py, rad, rad * 0.75, r() * 3, 0, 7); x.fill(); }
  x.fillStyle = '#062a2c'; x.fillRect(30, h - 30, w - 60, 30);
  for (let i = 0; i < 160; i++) { const px = 50 + r() * (w - 100), py = h - 10 - r() * h * 0.7 * Math.sin(Math.PI * (px / w)); // folhinhas com a borda iluminada
    x.fillStyle = i % 4 ? 'rgba(43,179,154,.55)' : 'rgba(157,255,230,.7)'; x.beginPath(); x.ellipse(px, py, 6, 3, r() * 3, 0, 7); x.fill(); }
  for (let i = 0; i < 9; i++) { const px = 70 + r() * (w - 140), py = h - 40 - r() * 140, c = i % 3 ? '190,150,255' : '120,235,255';
    const g = x.createRadialGradient(px, py, 0, px, py, 9); g.addColorStop(0, `rgba(${c},.95)`); g.addColorStop(1, `rgba(${c},0)`); x.fillStyle = g; x.fillRect(px - 9, py - 9, 18, 18); } });
const hedgeM = C.hedges.map(hd => { const m = add(new THREE.Mesh(planeGeo, new THREE.MeshBasicMaterial({ map: texFalse, transparent: true, depthWrite: false, fog: false })), 9);
  m.scale.set(hd.w + 70, 168, 1); m.position.set(hd.x + hd.w / 2, -6, 48);
  m.userData.glow = add(new THREE.Mesh(planeGeoC, glowMat(0x7dff6a, 0)), 9); m.userData.glow.scale.set(hd.w + 120, 190, 1); m.userData.glow.position.set(hd.x + hd.w / 2, 80, 50);
  return m; });
// caminho de cheiro: lajes que só aparecem depois de farejadas; crescem do nada com uma luz verde
const scentMoss = new THREE.MeshLambertMaterial({ map: texMoss, emissive: 0x0e4a2a, color: 0x9fdcc0 });
// (fase 1) o caminho de cheiro usa a mesma laje pintada, tingida de verde: aparece crescendo a partir do ponto de pisar
const trailM = C.trails.map(t => t.plats.map(([x, y, w], k) => { let m;
  if (PLATS.length) { m = platArt(x, GROUND - y, w, k + 1, 0xa8ffc8); m.visible = false; m.userData.fundura.visible = false; }
  else { m = new THREE.Mesh(boxUV(w, 18, 70, 120), [scentMoss, scentMoss, scentMoss, scentMoss, scentMoss, scentMoss]);
    m.position.set(x + w / 2, GROUND - y - 9, 0); m.castShadow = true; m.visible = false; add(m); m.userData.base = [1, 1]; }
  const gl = add(new THREE.Mesh(planeGeoC, glowMat(0x7dff6a, 0)), 3); gl.scale.set(w * 1.7, 60, 1); gl.position.set(x + w / 2, GROUND - y, 34);
  return { m, gl, x, y, w, k, up: 0 }; }));
// o rastro de cheiro: uma fita de luzinhas verdes que sai do focinho e serpenteia até o segredo
const SCENT_N = 34, scentM = []; for (let i = 0; i < SCENT_N; i++) { const m = add(new THREE.Mesh(planeGeoC, glowMat(i % 4 ? 0x7dff6a : 0xd8ffb0, 0)), 10); m.visible = false; scentM.push(m); } // na frente de tudo, até da moita
// vaga-lumes e esporos de luz flutuando em volta da câmera
const FLY = ARR ? 40 : 70, flies = [];
{ const r = rng(55); for (let i = 0; i < FLY; i++) { const m = add(new THREE.Mesh(planeGeoC, glowMat(ARR ? (i % 3 === 0 ? 0xffc070 : 0xffe6a0) : i % 5 === 0 ? 0xfff0a8 : i % 3 === 0 ? PAL.violet : PAL.cyan, 0.8)), 8);
  flies.push({ m, x: r() * 1500, y: 20 + r() * 400, z: -90 + r() * 400, s: 4 + r() * 9, ph: r() * 6.28, sp: 0.4 + r() * 1.2 }); } }

// (2.0) o ar tem coisas: folhas caindo na floresta, brasas subindo no Arraial, pinceladas soltas no quadro.
// Elas rodopiam com o vento e se espalham quando o Timtim passa por elas.
const DRIFT = [], BOKEH = [];
{ const texLeaf = canvasTex(64, 64, x => { const g = x.createLinearGradient(8, 32, 56, 32); g.addColorStop(0, 'rgba(255,255,255,.55)'); g.addColorStop(0.5, '#fff'); g.addColorStop(1, 'rgba(255,255,255,.8)');
    x.fillStyle = g; x.beginPath(); x.moveTo(6, 32); x.quadraticCurveTo(30, 6, 58, 32); x.quadraticCurveTo(30, 54, 6, 32); x.fill();
    x.strokeStyle = 'rgba(0,0,0,.25)'; x.lineWidth = 2; x.beginPath(); x.moveTo(8, 32); x.lineTo(56, 32); x.stroke(); });
  /* (27/11) as pinceladas soltas no ar eram um retângulo de cantos arredondados desenhado em código: de perto pareciam
     adesivos de plástico. Agora é uma pincelada de tinta de verdade, pintada no Flow, quase branca para receber a cor. */
  const texDab = VG ? load('sprites/vg/pincelada.png') : canvasTex(64, 32, x => { x.fillStyle = '#fff'; x.beginPath(); x.roundRect(4, 8, 56, 16, 8); x.fill(); x.fillStyle = 'rgba(0,0,0,.14)'; x.fillRect(8, 18, 48, 3); });
  const cols = VG ? [0xffd23f, 0x4f7cff, 0xfff2c0, 0xff9a3a, 0x2f58c8] : ARR ? [0xffb060, 0xffe0a0, 0xff7a30] : [0x2fb8a0, 0x7de8d8, 0x1f7f86, 0xc9a8ff, 0x9dffe6];
  const r = rng(77), n = MOBILE ? 16 : 28, ember = ARR && !VG;
  for (let i = 0; i < n; i++) { const mat = ember ? glowMat(cols[i % cols.length], 0.9) : new THREE.MeshBasicMaterial({ map: VG ? texDab : texLeaf, color: cols[i % cols.length], transparent: true, opacity: VG ? 0.8 : 0.88, depthWrite: false, side: THREE.DoubleSide, fog: false });
    DRIFT.push({ m: add(new THREE.Mesh(planeGeoC, mat), 8), ember, x: r() * 1800, y: r() * 540, z: -70 + r() * 280, s: ember ? 3 + r() * 4 : 7 + r() * 8, ph: r() * 6.28, sp: 0.55 + r() * 0.9, px: 0, py: 0 }); }
  // bolinhas de luz bem perto da lente: grandes, fracas e lentas, como poeira iluminada fora de foco
  for (let i = 0; i < (MOBILE ? 6 : 11); i++) BOKEH.push({ m: add(new THREE.Mesh(planeGeoC, glowMat(VG ? 0xfff0b0 : ARR ? 0xffb868 : (i % 3 ? 0x8fe6ff : 0xc0a8ff), 0.06)), 10), x: r() * 900, y: 90 + r() * 330, z: 520 + r() * 260, s: 38 + r() * 70, ph: r() * 6.28, sp: 0.3 + r() * 0.5 }); }

// ---------------- luz e sombra ----------------
const amb = new THREE.AmbientLight(0x6f9cc0, 0.85); scene.add(amb);
const sun = R.sun = new THREE.DirectionalLight(0xa6dcff, 0.6); sun.castShadow = true; // o luar
sun.shadow.mapSize.set(2048, 2048); sun.shadow.bias = -0.0006; sun.shadow.normalBias = 1.5;
// (r187) sombras macias: a borda da sombra se espalha (radius) e a sombra não fica preta chapada (intensity), como luz de lua de verdade
sun.shadow.radius = 5; sun.shadow.intensity = 0.8;
Object.assign(sun.shadow.camera, { left: -900, right: 900, top: 620, bottom: -420, near: 100, far: 2200 });
scene.add(sun); scene.add(sun.target);
const heroLight = new THREE.PointLight(ARR ? 0xffe6c0 : 0xcff2ff, 0.9, ARR ? 430 : 480, 1.5); scene.add(heroLight); // o Timtim ilumina o chão por onde passa

// ---------------- sprites ----------------
// (2.0) luz de contorno: a borda do personagem virada para a luz (lua, fogueiras, sol do quadro) ganha um filete claro,
// pintado DENTRO da silhueta. É o que separa o personagem do fundo num filme. (A tentativa antiga era uma cópia maior
// atrás do desenho, que parecia uma aura recortada; esta acompanha o pelo, quadro a quadro.)
const RIM_COL = new THREE.Color(VG ? 0xfff0c4 : ARR ? 0xffdcae : 0xa8ecff), RIM_DIR = VG ? [0.5, 0.86] : ARR ? [-0.34, 0.94] : [0.42, 0.9], rimSprites = [];
function rimMat(mat, k = 1) { const u = mat.userData.rim = { dir: { value: new THREE.Vector2() }, col: { value: RIM_COL.clone().multiplyScalar(0.62 * k) } };
  mat.onBeforeCompile = sh => { sh.uniforms.rimDir = u.dir; sh.uniforms.rimCol = u.col;
    sh.fragmentShader = 'uniform vec2 rimDir; uniform vec3 rimCol;\n#define RIM_UV ' + (NOVO ? 'vMapUv' : 'vUv') + '\n' + sh.fragmentShader
      .replace('#include <map_fragment>', `#include <map_fragment>
        vec3 rimAdd = vec3(0.);
        #ifdef USE_MAP
          { float a1 = texture2D(map, RIM_UV + rimDir).a, a2 = texture2D(map, RIM_UV + rimDir * 2.2).a;
            rimAdd = rimCol * clamp((diffuseColor.a - a1) * 1.5 + (diffuseColor.a - a2) * .55, 0., 1.) * smoothstep(.3, .75, diffuseColor.a); }
        #endif`)
      .replace('#include <opaque_fragment>', 'outgoingLight += rimAdd;\n#include <opaque_fragment>').replace('#include <output_fragment>', 'outgoingLight += rimAdd;\n#include <output_fragment>'); };
  mat.customProgramCacheKey = () => 'rim'; return mat; }
function sprite(name, order = 5, shadow = true, tint = 0xffffff) {
  const mat = new THREE.MeshBasicMaterial({ map: TEX[name], color: tint, transparent: true, alphaTest: 0.3, side: THREE.DoubleSide, fog: false });
  const m = new THREE.Mesh(planeGeo, mat); if (shadow) { rimMat(mat); rimSprites.push(m); }
  if (shadow) { m.castShadow = true; m.customDepthMaterial = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking, map: TEX[name], alphaTest: 0.5, side: THREE.DoubleSide }); }
  m.userData.name = name; return add(m, order);
}
function setAnim(m, name, h, flip, frame = 0, n = 1) {
  const t = (m.userData.own && m.userData.own[name]) || TEX[name];
  if (m.material.map !== t) { m.material.map = t; if (m.customDepthMaterial) m.customDepthMaterial.map = t; }
  m.userData.name = name; if (n > 1) t.offset.x = (frame % n) / n;
  m.scale.set(h * AR[name] * (flip ? -1 : 1), h, 1);
}
const NIGHT = 0x9db3da; // criaturas sob o luar; o Timtim e os amigos têm luz própria
const tintim = sprite('tintim-idle', 6, true, 0xfffaf2); R.tintimMesh = tintim; tintim.material.userData.rim.col.value.multiplyScalar(0.55); // (ele já é branco: o filete de luz nele é só um toque) // (para os testes olharem o desenho)
// a bandana que vira asa-delta na planada: um pano com ondas que correm do nó para a ponta (a ponta solta balança mais)
let capeK = 0; const cape = TEX['bandana-asa'] ? add(new THREE.Mesh(new THREE.PlaneGeometry(1, 1, 12, 1).translate(-0.5, 0.15, 0),
  new THREE.MeshBasicMaterial({ map: TEX['bandana-asa'], color: 0xfff2e6, transparent: true, alphaTest: 0.2, side: THREE.DoubleSide, fog: false })), 5) : null;
const capeX = [], capeY = []; if (cape) { const pa = cape.geometry.attributes.position; for (let i = 0; i < pa.count; i++) { capeX.push(pa.getX(i)); capeY.push(pa.getY(i)); } cape.visible = false; R.capeMesh = cape; }
const halo = add(new THREE.Mesh(planeGeoC, glowMat(ARR ? 0xffdfa8 : 0xbfeeff, 0.38)), 4);
// contorno de luz: uma cópia do Timtim um pouco maior, somando luz atrás dele; só a borda aparece (o corpo opaco cobre o resto).
// É a linguagem de Ori: o herói pequeno e luminoso, recortado contra a floresta escura.
const rim = add(new THREE.Mesh(tintim.geometry, new THREE.MeshBasicMaterial({ color: ARR ? 0xffc890 : 0x8fe6ff, transparent: true, opacity: 0.55, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, fog: false })), 5);
const aura = add(new THREE.Mesh(planeGeoC, glowMat(0xffaa33)), 5); aura.visible = false;
const ghostM = [0, 1, 2, 3, 4, 5].map(() => { const m = add(new THREE.Mesh(planeGeo, new THREE.MeshBasicMaterial({ map: TEX['tintim-jump'], color: 0x4fc6ff, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, fog: false })), 4); m.visible = false; return m; });
tintim.geometry = legGeo();
const tailX = { x: 0, v: 0 }, tailY = { x: 0, v: 0 }, earS = { x: 0, v: 0 }; let faceS = 1;
const ghosts = []; let ghostT = 0;
// Brutão: um sprite por pose (andar, investir, latir, morder a bolinha, tonto, derrotado), com patas que se mexem por deformação
const bruteM = sprite('brute-walk', 5, true, 0xf2e2d2); bruteM.geometry = legGeo(); bruteM.userData.ph = 0;
bruteM.userData.stars = [0, 1, 2].map(() => { const s = add(new THREE.Mesh(planeGeoC, new THREE.MeshBasicMaterial({ map: texStar, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false })), 7); s.scale.set(20, 20, 1); s.visible = false; return s; });
const bruteGlow = add(new THREE.Mesh(planeGeoC, glowMat(0xffe14d, 0)), 4); // brilho amarelo na hora certa de pisar
const bruteWarn = add(new THREE.Mesh(planeGeoC, glowMat(0xff2a55, 0)), 4); // vermelho no aviso de ataque
const bruteShadow = add(new THREE.Mesh(planeGeoC, new THREE.MeshBasicMaterial({ map: texSoft, color: 0xff1f44, transparent: true, opacity: 0, depthWrite: false, fog: false })), 4); // marca vermelha no chão: onde o pisão do terremoto vai cair
// bolinha vermelha de borracha, desenhada por código
const texBall = canvasTex(64, 64, x => { const g = x.createRadialGradient(24, 22, 4, 32, 32, 30); g.addColorStop(0, '#ff8a8a'); g.addColorStop(0.5, '#e8283c'); g.addColorStop(1, '#8a0f1e');
  x.fillStyle = g; x.beginPath(); x.arc(32, 32, 29, 0, 7); x.fill(); x.strokeStyle = 'rgba(255,240,220,.85)'; x.lineWidth = 3; x.beginPath(); x.arc(32, 32, 20, 0.4, 2.6); x.stroke(); });
const ballM = add(new THREE.Mesh(planeGeoC, new THREE.MeshBasicMaterial({ map: texBall, transparent: true, depthWrite: false })), 6); ballM.visible = false;
const ballGlow = add(new THREE.Mesh(planeGeoC, glowMat(0xffe14d, 0.7)), 5); ballGlow.visible = false;
// onda de choque do latido: um arco de luz que corre pelo chão
const texWave = canvasTex(64, 128, x => { const g = x.createLinearGradient(0, 0, 64, 0); g.addColorStop(0, 'rgba(255,230,150,0)'); g.addColorStop(0.55, 'rgba(255,230,150,.95)'); g.addColorStop(1, 'rgba(255,255,255,0)');
  x.fillStyle = g; x.beginPath(); x.ellipse(32, 128, 30, 124, 0, Math.PI, 0); x.fill(); });
const waveM = [0, 1, 2, 3].map(() => { const m = add(new THREE.Mesh(planeGeoC, new THREE.MeshBasicMaterial({ map: texWave, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false })), 6); m.visible = false; return m; });
const foxM = sprite(ARR ? 'guara-anda' : 'cookie', 5, ARR, 0xffffff); foxM.material.color.setRGB(1.32, 1.2, 1.1); foxM.geometry = legGeo(); foxM.userData.ph = 0; foxM.visible = false; // o lobo-guará mais aceso que o cenário (antes ficava apagado no laranja)
const foxGlow = add(new THREE.Mesh(planeGeoC, glowMat(0xffe14d, 0)), 4), foxWarn = add(new THREE.Mesh(planeGeoC, glowMat(0xff2a55, 0)), 4);
const foxMark = add(new THREE.Mesh(planeGeoC, new THREE.MeshBasicMaterial({ map: texSoft, color: 0xff1f44, transparent: true, opacity: 0, depthWrite: false, fog: false })), 4);
const chocaMark = add(new THREE.Mesh(planeGeoC, new THREE.MeshBasicMaterial({ map: texSoft, color: 0xff1f44, transparent: true, opacity: 0, depthWrite: false, fog: false })), 4), chocaGold = add(new THREE.Mesh(planeGeoC, glowMat(0xffe14d, 0)), 4);
const foxStars = [0, 1, 2].map(() => { const s = add(new THREE.Mesh(planeGeoC, new THREE.MeshBasicMaterial({ map: texStar, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false })), 7); s.scale.set(20, 20, 1); s.visible = false; return s; });
if (!ARR) [foxGlow, foxWarn, foxMark].forEach(q => { q.visible = false; });
// galinhas em debandada e as que o lobo-guará caça na arena
const fruitM = sprite(ARR ? 'fruta' : 'cookie', 6, ARR); fruitM.geometry = planeGeoC; fruitM.visible = false;
const fruitG = add(new THREE.Mesh(planeGeoC, glowMat(0xc8ff7a, 0.5)), 5); fruitG.visible = false;
const roarM = [0, 1, 2].map(() => { const m = add(new THREE.Mesh(new THREE.RingGeometry(0.82, 1, 48), new THREE.MeshBasicMaterial({ color: 0xffe2b0, transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending, fog: false, side: THREE.DoubleSide })), 7); m.visible = false; return m; });
let roarT = 9, roarAt = { x: 0, y: 0 };
const runnerM = ARR ? Array.from({ length: 14 }, () => { const m = sprite('galinha', 6, true, 0xffffff); m.geometry = legGeo(); m.material.color.setRGB(1.15, 1.08, 1.02); m.visible = false; return m; }) : [];


// contorno de luz nos personagens do Arraial: um tom frio e claro, o oposto do laranja do cenário, separa quem se mexe
// (galinhas, lobo-guará, Zara e Elvis) do fundo. É a mesma linguagem do contorno do Timtim.
const actorRims = [];
function addRim(src, color, op) { const r = add(new THREE.Mesh(src.geometry, new THREE.MeshBasicMaterial({ color, transparent: true, opacity: op, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, fog: false })), (src.renderOrder || 5) - 1);
  actorRims.push({ src, r, op }); return r; }
function updateRims() { for (const q of actorRims) { const s = q.src, r = q.r; r.visible = s.visible; if (!s.visible) continue;
  r.geometry = s.geometry; r.material.map = s.material.map; r.position.set(s.position.x, s.position.y - 1.5, s.position.z - 0.4); r.rotation.z = s.rotation.z; r.scale.set(s.scale.x * 1.06, s.scale.y * 1.05, 1); } }
R.foe = ARR ? 'galinha' : 'pigeon'; const FOE = R.foe; // inimigo da fase: pombo no Parque, galinha caipira de chapéu de palha no Arraial
const perchR = VG && C.PERCH ? (() => { const K = C.PERCH, hh = (GROUND - K.y) / 0.97, st = add(new THREE.Mesh(planeGeo, flatMat(A3.girassol, { alphaTest: 0.3, side: THREE.DoubleSide })), 3);
  st.scale.set(hh * 0.3545, hh, 1); st.position.set(K.x, -4, -4); const m = sprite('galinha', 5, true, 0xffffff); const w = add(new THREE.Mesh(planeGeoC, glowMat(0xff2a55, 0)), 4);
  return { st, m, w }; })() : null;
const pigeonM = S.enemies.map(() => { const m = sprite(FOE, 5, true, 0xffffff); m.geometry = legGeo(); m.userData.warn = add(new THREE.Mesh(planeGeoC, glowMat(0xff2a55, 0.8)), 6);
  if (ARR) m.material.color.setRGB(1.15, 1.08, 1.02); else { m.material.color.setRGB(1.75, 1.6, 1.85); m.userData.own = { pigeon: ownTex('pigeon') }; m.material.map = m.customDepthMaterial.map = m.userData.own.pigeon; } return m; });
// barra de chocolate meio desembrulhada, desenhada por código. Contorno creme grosso e embalagem vermelha viva
// para não sumir no cenário escuro; o brilho vermelho (a cor de "perigo" do jogo, igual ao aviso dos pombos) faz o resto.
if (VG) { TEX.borrao = load('sprites/vg/borrao.png'); } TEX.choco = canvasTex(160, 128, x => { x.translate(80, 64); x.rotate(-0.18);
  const bar = () => { x.beginPath(); x.roundRect(-62, -40, 124, 80, 8); };
  x.lineJoin = 'round'; x.strokeStyle = '#fff3d6'; x.lineWidth = 12; bar(); x.stroke();
  x.beginPath(); x.moveTo(-68, -46); x.lineTo(-6, -46); x.lineTo(-18, 46); x.lineTo(-68, 46); x.closePath(); x.stroke();
  x.fillStyle = '#4a2414'; bar(); x.fill();
  for (let j = 0; j < 2; j++) for (let i = 0; i < 3; i++) { const px = -56 + i * 38, py = -34 + j * 35; x.fillStyle = '#9a5a30'; x.beginPath(); x.roundRect(px, py, 34, 31, 5); x.fill();
    x.fillStyle = '#d08a52'; x.beginPath(); x.roundRect(px + 3, py + 3, 28, 9, 4); x.fill(); x.fillStyle = '#5e2f14'; x.fillRect(px + 3, py + 25, 28, 4); }
  x.fillStyle = '#ff3d5e'; x.beginPath(); x.moveTo(-66, -44); x.lineTo(-8, -44); x.lineTo(-20, 44); x.lineTo(-66, 44); x.closePath(); x.fill();
  x.fillStyle = '#ffd98a'; x.fillRect(-66, -10, 52, 20); x.strokeStyle = '#fff3d6'; x.lineWidth = 3; x.beginPath(); x.moveTo(-8, -44); x.lineTo(-14, -20); x.lineTo(-6, 0); x.lineTo(-16, 22); x.lineTo(-20, 44); x.stroke(); });
// brinquedo perdido do Parque: o Patinho Quá-Quá, de borracha e meio mordido (arte do Google Flow, a mesma da estante)
if (VG) { TEX.toy = load('sprites/toy-girassol.png'); AR.toy = 178 / 200; } else if (ARR) { TEX.toy = load('sprites/toy-sanfona.png'); AR.toy = 297 / 200; } else { TEX.toy = load('sprites/toy-duck.png'); AR.toy = 214 / 200; }
if (VG) { TEX.choco = TEX.borrao; AR.choco = 1.62; } else { TEX.choco = load('sprites/chocolate.png'); AR.choco = 2.1832; } // chocolate pintado (Flow, 26/11/2026)
const GOLD = VG ? 'tubo' : 'cookie'; // no quadro, os dourados são tubos de tinta
// fase 3: os tubos de tinta que o Corvo-Borrão derruba (e a marca de onde cada um cai), as manchas que ficam no chão,
// o pincel do Van Gogh, o próprio Van Gogh e o vermelho de raiva do corvo (uma cópia da silhueta pintada de vermelho por cima)
const TUBE_TINT = [0xfff4d0, 0x9cc0ff, 0xff9a8a], SPLAT_TINT = [0xffd23f, 0x3f6cff, 0xe8283c];
/* (27/11) a mancha que fica no chão era uma elipse com sete bolinhas, desenhada em código. Agora é um respingo de tinta a
   óleo pintado no Flow (quase branco, tingido com a cor do tubo que caiu). */
const texSplat = VG ? load('sprites/vg/respingo.png') : null;
const tubeM = VG ? Array.from({ length: 10 }, () => { const m = sprite('tubo', 7, false); m.geometry = planeGeoC; m.visible = false; return m; }) : [];
const tubeMarkM = VG ? Array.from({ length: 10 }, () => { const m = add(new THREE.Mesh(planeGeoC, new THREE.MeshBasicMaterial({ map: texSoft, color: 0xff1f44, transparent: true, opacity: 0, depthWrite: false, fog: false })), 4); m.visible = false; return m; }) : [];
const splatM = VG ? Array.from({ length: 10 }, () => { const m = add(new THREE.Mesh(planeGeoC, new THREE.MeshBasicMaterial({ map: texSplat, transparent: true, depthWrite: false, fog: false })), 5); m.visible = false; return m; }) : [];
const brushM = VG ? sprite('pincel', 7, false) : null; if (brushM) { brushM.geometry = planeGeoC; brushM.visible = false; }
const brushG = VG ? add(new THREE.Mesh(planeGeoC, glowMat(0xffe14d, 0.55)), 6) : null; if (brushG) brushG.visible = false;
const vgM = VG ? sprite('vangogh-triste', 5, true, 0xfff4ea) : null; if (vgM) vgM.visible = false;
const crowRedM = VG ? add(new THREE.Mesh(planeGeo, new THREE.ShaderMaterial({ uniforms: { map: { value: null }, op: { value: 0 }, rep: { value: new THREE.Vector2(1, 1) }, off: { value: new THREE.Vector2(0, 0) } }, transparent: true, depthWrite: false, side: THREE.DoubleSide,
  vertexShader: 'uniform vec2 rep; uniform vec2 off; varying vec2 vUv; void main(){ vUv = uv * rep + off; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
  fragmentShader: 'uniform sampler2D map; uniform float op; varying vec2 vUv; void main(){ float a = texture2D(map, vUv).a; if (a < .3) discard; gl_FragColor = vec4(1., .14, .08, op); }' })), 6) : null;
if (crowRedM) crowRedM.visible = false;
if (VG) { TT.on('tubeSplat', e => burst(e.x, GROUND - 10, [SPLAT_TINT[e.c], SPLAT_TINT[e.c], 0xffffff], 16, 280)); TT.on('crowRed', e => burst(e.x, e.y + 30, [0xff2a2a, 0xff7a5a, 0xffd0c0], 30, 360));
  TT.on('vgHappy', e => { burst(e.x, e.y, [0xffd23f, 0x3f6cff, 0xffffff, 0xff9a3a], 44, 420, 300); }); }
const itemM = S.items.map(it => { const m = sprite(it.type === 'gold' ? GOLD : it.type, 5, false, it.type === 'gold' ? (VG ? 0xfff0d0 : 0xffd640) : 0xfff4e0); m.geometry = planeGeoC;
  m.userData.glow = add(new THREE.Mesh(planeGeoC, glowMat(it.type === 'choco' ? 0xff3355 : it.type === 'cookie' ? 0xffc76a : it.type === 'toy' ? 0x9dff7a : it.type === 'bilhete' ? 0xfff0c8 : 0xffe14d)), 4);
  return m; });
const friendM = S.friends.map(f => { const m = sprite(f.kind, 5, true, 0xfff6ec); m.geometry = legGeo();
  m.userData.glow = add(new THREE.Mesh(planeGeoC, glowMat(0xffd9a0, 0.3)), 4); return m; });
R.dbg = { brute: () => bruteM, friends: () => friendM, fox: () => foxM, vg: () => vgM, crowRed: () => crowRedM }; // (para os testes inspecionarem o desenho)
const lootM = Array.from({ length: 9 }, () => { const m = sprite('cookie', 7, false, 0xfff4e0); m.geometry = planeGeoC; m.visible = false; return m; }); // os biscoitos que saltam do pombo pisado
// (4/12) o biscoito pego voa até o Timtim e some nele, em vez de estourar parado: a luz que o herói recolhe, na linguagem de Ori. A regra não muda (a caixa de pegar e a conta são as mesmas); é só o desenho
const flyM = Array.from({ length: 8 }, () => { const m = sprite('cookie', 7, false, 0xfff4e0); m.geometry = planeGeoC; m.visible = false; return m; }), flyQ = [];
const giftM = [0, 1].map(() => { const m = sprite(C.GIFT_ITEM, 7, false); m.geometry = planeGeoC; m.visible = false;
  m.userData.glow = add(new THREE.Mesh(planeGeoC, glowMat(0xffd27a, 0.8)), 6); m.userData.glow.visible = false; return m; });
// no Arraial, galinhas, lobo-guará, Zara, Elvis e o ovo ganham o contorno de luz fria
// (os contornos de luz nos personagens do Arraial saíram: pareciam uma aura recortada em volta de cada um)
// cena do roubo: um segundo Furtão (o chefão real só aparece na arena) com o Macaco Fedido pendurado na boca
const thiefM = sprite('brute-charge', 6, true, 0xf2e2d2); thiefM.geometry = legGeo(); thiefM.userData.ph = 0; thiefM.visible = false;
const carryM = sprite('monkey-front', 7, true, 0xfff4e6); carryM.geometry = planeGeoTop; carryM.visible = false;
// boca de cada pose do Furtão, em fração da imagem (o desenho olha para a esquerda): [x, y a partir do topo]
const MOUTH = { 'brute-walk': [0.2, 0.38], 'brute-charge': [0.07, 0.55] };
// o macaco solto no fim da luta: voa girando, cai do lado do Timtim e pula de alegria
const prizeM = sprite('monkey-joy', 7, true, 0xfff4e6); prizeM.geometry = planeGeoC; prizeM.visible = false;
const prizeGlow = add(new THREE.Mesh(planeGeoC, glowMat(0xffd27a, 0.6)), 6); prizeGlow.visible = false;
let runPhase = 0, sq = 1, sqV = 0, rotS = 0, tintimLast = '', tintimT0 = 0, tintimHurt = false, tintimHurtT = 0;

// ---------------- partículas (todas de luz) ----------------
const POOL = 170, parts = [], pmesh = [];
for (let i = 0; i < POOL; i++) { const m = add(new THREE.Mesh(planeGeoC, glowMat(0xffffff)), 7); m.visible = false; pmesh.push(m); }
function spawn(o) { if (parts.length < POOL) parts.push(Object.assign({ vx: 0, vy: 0, g: 900, life: 0.6, r: 4, grow: 0, color: 0xffffff, z: 8, hard: false }, o)); }
function burst(x, y, colors, n, spd = 260, g = 500) {
  for (let i = 0; i < n; i++) { const a = Math.random() * Math.PI * 2, s = spd * (0.3 + Math.random() * 0.7);
    spawn({ x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s - 120, g, life: 0.5 + Math.random() * 0.5, r: 3 + Math.random() * 4, color: colors[i % colors.length], hard: true }); }
}
const MOTE = [0xbff4ff, 0x7fe0ff, 0xd9fff2];
const dustPuff = (x, y, n, spread) => { for (let i = 0; i < n; i++) spawn({ x, y: y - 2, vx: (Math.random() - 0.5) * spread, vy: -20 - Math.random() * 70, g: -40, life: 0.6, r: 3 + Math.random() * 3, grow: 5, color: MOTE[i % 3] }); };
TT.on('dust', e => spawn({ x: e.x, y: e.y - 4, vx: e.dir * (20 + Math.random() * 50), vy: -30 - Math.random() * 50, g: -60, life: 0.7, r: 2.5 + Math.random() * 2.5, grow: 3, color: MOTE[Math.floor(Math.random() * 3)] }));
TT.on('land', e => { dustPuff(e.x, e.y, 10, 260); sqV -= 5; if (!TT.calmo) kickV -= 46; });
TT.on('dig', e => spawn({ x: e.x, y: e.y - 4, vx: (Math.random() - 0.5) * 160, vy: -60 - Math.random() * 120, g: 500, life: 0.5, r: 3 + Math.random() * 3, color: 0xb89a6a }));
TT.on('bonk', e => { burst(e.x, e.y, [0xfff2c8, 0xffd98a, 0xffffff], 14, 260); dustPuff(e.x, GROUND, 10, 320); });
TT.on('pound', e => { dustPuff(e.x, e.y, 22, 700); burst(e.x, e.y - 10, [0x8a7a5a, 0xb89a6a, 0x5a4a3a], 18, 360, 900); });
TT.on('bigBark', e => { for (let i = 0; i < 10; i++) { const a = -0.6 + i * 0.13; spawn({ x: e.x, y: e.y + 30, vx: Math.cos(a) * 300 * (Math.random() < 0.5 ? 1 : -1), vy: Math.sin(a) * 300, g: 0, life: 0.45, r: 4, grow: 14, color: 0xfff2c8 }); } });
TT.on('ballBounce', e => dustPuff(e.x, e.y, 4, 120));
TT.on('chew', e => burst(e.x, e.y - 20, [0xffe14d, 0xffffff], 8, 160, 200));
TT.on('shrug', e => burst(e.x, e.y + 10, [0xffffff, 0xc4cfe6], 8, 200));
TT.on('throw', e => burst(e.x, e.y, [0xff5a6e, 0xffffff], 6, 120, 200));
TT.on('jump', e => { dustPuff(e.x, e.y, 5, 120); sqV += 3.4; });
TT.on('jump2', e => { sqV += 3; for (let i = 0; i < 14; i++) { const a = i / 14 * 6.28; spawn({ x: e.x + Math.cos(a) * 20, y: e.y + Math.sin(a) * 14, vx: Math.cos(a) * 190, vy: Math.sin(a) * 120, g: 0, life: 0.4, r: 4, grow: -4, color: MOTE[i % 3], hard: true }); } });
TT.on('cookie', e => { if (flyQ.length < flyM.length) { burst(e.x, e.y, [0xffd98a, 0xffb65a, 0xfff2c8], 3, 120); flyQ.push({ x: e.x, y: e.y, t: 0 }); } else burst(e.x, e.y, [0xffd98a, 0xffb65a, 0xfff2c8], 8, 170); });
TT.on('choco', e => { burst(e.x, e.y, [0x9a5a30, 0xff3355, 0x4a2414], 16, 220); sqV -= 4; });
TT.on('power', e => burst(e.x, e.y, [0xffe14d, 0xff8a2a, 0xffffff], 24, 320));
TT.on('hurt', e => burst(e.x, e.y + 20, [0xff5a7e, 0xffc0d0], 12, 240));
TT.on('stomp', e => { burst(e.x, e.y, [0xfff2c8, 0x8fe9ff, 0xffffff], e.boss ? 22 : 12, e.boss ? 380 : 260); dustPuff(e.x, e.y + 40, 6, 300); });
TT.on('monkeyLand', e => { dustPuff(e.x, e.y, 10, 260); burst(e.x, e.y - 30, [0xffd98a, 0xff9fc0, 0xffffff, 0x8fe9ff], 30, 300, 300); });
TT.on('laugh', e => burst(e.x - 40, e.y, [0xfff2c8, 0xffffff], 6, 120, -40));
TT.on('finalBlow', e => { R.flash = 0.85; burst(e.x, e.y, [0x8fe9ff, 0xffd98a, 0xffffff, 0xa98bff], 40, 520); });
TT.on('checkpoint', e => { flags[e.index].on = true; burst(e.x, GROUND - 122, [0xffd98a, 0xffb866, 0xffffff], 18, 240, 200); });
TT.on('friend', e => burst(e.x, e.y, [0xffd98a, 0xff9fc0, 0xffffff], 10, 150, 100));
TT.on('egg', e => burst(e.x, e.y, [0xfff4c8, 0xffd23f, 0xffffff], 26, 300, 200));
TT.on('gift', e => burst(e.x, e.y, [0xffd98a, 0xff7d9c, 0xffffff, 0x8fe9ff], 22, 260, 200));
TT.on('sniff', e => { for (let i = 0; i < 5; i++) spawn({ x: e.x, y: e.y, vx: (Math.random() - 0.5) * 60, vy: -30 - Math.random() * 40, g: -20, life: 0.5, r: 2.5, grow: 4, color: 0x9dff7a }); });
TT.on('reveal', e => { R.flash = 0.25; const t = C.trails.find(q => q.id === e.id); t.plats.forEach(([x, y, w]) => burst(x + w / 2, y, [0x7dff6a, 0xd8ffb0, 0xffffff], 14, 220, 120)); });
TT.on('toy', e => { burst(e.x, e.y, [0x9dff7a, 0xffd23f, 0xffffff, 0x8fe9ff], 36, 360, 200); R.flash = 0.3; });
// o Furtão ri com o macaco na boca: o Timtim leva um susto (estica para cima e volta), parado, encarando o ladrão
TT.on('laugh', () => { sqV += 5.5; });
TT.on('start', e => { camSettle = 0; parts.length = 0; flyQ.length = 0; if (!e.retry) trailM.flat().forEach(q => { q.up = 0; }); ghosts.length = 0; R.flash = 0; R.zoom = 1; sq = 1; sqV = 0; if (!e.retry) flags.forEach(f => { f.on = false; f.up = 0; }); });
let confettiT = 0;
TT.on('win', () => { confettiT = 4; });
TT.on('splash', e => { burst(e.x, e.y - 40, [0x7fe0ff, 0xd9fff2, 0xffffff], 26, 320, 700); R.flash = 0.15; });
TT.on('hoop', e => { burst(e.x, e.y, [0xffe14d, 0xff7a2a, 0xffffff], 30, 340, 200); R.flash = 0.2; });
TT.on('note', e => burst(e.x, e.y, [0xff8fb8, 0xffd0e0, 0xffffff], 18, 220, 150));
TT.on('cluck', e => burst(e.x, e.y + 20, [0xfff2dc, 0xc8864a, 0xfff2dc], 6, 160, 300));
TT.on('foxPounce', e => dustPuff(e.x, e.y, 10, 300));
TT.on('foxRoar', e => { roarT = 0; roarAt = { x: e.x, y: e.y }; R.flash = 0.12; S.trauma = Math.min(1, S.trauma + 0.3); });
TT.on('fruitLand', e => dustPuff(e.x, e.y, 6, 160));
TT.on('foxEat', e => burst(e.x, e.y, [0xb8e86a, 0xfff2a8, 0xffffff], 12, 200));
TT.on('henRevenge', e => burst(e.x, e.y, [0xfff2dc, 0xc8864a, 0xffd23f, 0xffffff], 30, 320));
TT.on('foxBump', e => burst(e.x, e.y, [0xfff2c8, 0xffffff], 8, 200));
TT.on('henBounce', e => burst(e.x, e.y, [0xfff2dc, 0xc8864a, 0xffffff], 10, 220));
TT.on('foxDash', e => dustPuff(e.x, e.y, 12, 360));
TT.on('foxDodge', e => burst(e.x, e.y + 30, [0xffd9a0, 0xffffff], 10, 220));
TT.on('foxHit', e => burst(e.x, e.y + 20, [0xff7a2a, 0xfff2dc, 0xffffff], 20, 320));
TT.on('foxDefeated', e => { confettiT = 5; burst(e.x, GROUND - 260, [0xff7a2a, 0xffd23f, 0x35d68f, 0xff5a6e, 0x5aa2ff, 0xffffff], 50, 420, 300); });
/* (27/11) o confete do fim sai nas cores da fase: no Quadro, tinta dourada, azul cobalto e creme (antes as cores de festa junina da bandana, em todas as fases) */
TT.on('goal', e => { R.flash = 0.35; confettiT = 5; burst(e.x, GROUND - 260, VG ? [0xffd23f, 0x3f6cff, 0xfff2c0, 0xff9a3a, 0x2f58c8, 0xffffff] : [0xff7a2a, 0xffd23f, 0x35d68f, 0xff5a6e, 0x5aa2ff, 0xffffff], 50, 420, 300); });

// ---------------- pós-processamento ----------------
const VERT = 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0., 1.); }';
const quadScene = new THREE.Scene(), quadCam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
const quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2)); quad.frustumCulled = false; quadScene.add(quad);
let rt, rtA, rtB;
if (GL2) {
  // (r187) luz em alta faixa: a cena é desenhada em "meia precisão" e o que brilha pode passar do branco. Lanternas, fogueiras e
  // vaga-lumes ganham um brilho mais rico (a curva da cor final já sabe suavizar esse excesso) e os degradês escuros do céu
  // perdem as faixas. Se a placa de vídeo não aceitar, fica como antes.
  const gl = renderer.getContext(), HDR = !!(gl.getExtension('EXT_color_buffer_half_float') || gl.getExtension('EXT_color_buffer_float'));
  const tp = HDR ? { type: THREE.HalfFloatType } : {}; R.hdr = HDR;
  rt = new THREE.WebGLRenderTarget(W, H, Object.assign({ depthTexture: new THREE.DepthTexture(W, H) }, tp));
  rtA = new THREE.WebGLRenderTarget(W / 4, H / 4, tp); rtB = new THREE.WebGLRenderTarget(W / 4, H / 4, tp);
}
const brightMat = new THREE.ShaderMaterial({ uniforms: { t: { value: null }, px: { value: new THREE.Vector2() } }, vertexShader: VERT, depthTest: false, fragmentShader: `
  precision mediump float; uniform sampler2D t; uniform vec2 px; varying vec2 vUv;
  void main(){ vec3 c = (texture2D(t, vUv + px * vec2(-1., -1.)).rgb + texture2D(t, vUv + px * vec2(1., -1.)).rgb + texture2D(t, vUv + px * vec2(-1., 1.)).rgb + texture2D(t, vUv + px * vec2(1., 1.)).rgb) * .25;
    float l = max(c.r, max(c.g, c.b)); gl_FragColor = vec4(c * smoothstep(.5, .95, l), 1.); }` });
const blurMat = new THREE.ShaderMaterial({ uniforms: { t: { value: null }, dir: { value: new THREE.Vector2() } }, vertexShader: VERT, depthTest: false, fragmentShader: `
  precision mediump float; uniform sampler2D t; uniform vec2 dir; varying vec2 vUv;
  void main(){ vec3 c = texture2D(t, vUv).rgb * .227;
    c += (texture2D(t, vUv + dir * 1.385).rgb + texture2D(t, vUv - dir * 1.385).rgb) * .316;
    c += (texture2D(t, vUv + dir * 3.231).rgb + texture2D(t, vUv - dir * 3.231).rgb) * .0703; gl_FragColor = vec4(c, 1.); }` });
const compMat = new THREE.ShaderMaterial({ depthTest: false, vertexShader: VERT,
  uniforms: { tScene: { value: null }, tDepth: { value: null }, tBloom: { value: null }, res: { value: new THREE.Vector2(W, H) },
    near: { value: camera.near }, far: { value: camera.far }, focus: { value: CAM_D }, dof: { value: 1 }, time: { value: 0 }, flash: { value: 0 }, gray: { value: 0 }, bloomK: { value: ARR ? 0.5 : 0.8 }, heroK: { value: ARR ? 0.7 : 0.35 }, hero: { value: new THREE.Vector2(0.5, 0.5) }, expo: { value: ARR ? 1.18 : 1.25 }, shade: { value: new THREE.Vector3(.80, 1.02, 1.16) } },
  fragmentShader: `
  precision highp float;
  uniform sampler2D tScene, tDepth, tBloom; uniform vec2 res; uniform float near, far, focus, dof, time, flash, gray, bloomK, expo, heroK; uniform vec3 shade; uniform vec2 hero;
  varying vec2 vUv;
  float hash(vec2 p){ return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }
  void main(){
    vec3 col = texture2D(tScene, vUv).rgb;
    if (dof > 0.) {
      // profundidade de campo: o plano do jogo fica nítido; o fundo vira pintura e o primeiro plano desfoca
      float z = texture2D(tDepth, vUv).x * 2. - 1.;
      float d = 2. * near * far / (far + near - z * (far - near));
      float coc = clamp((abs(d - focus) / focus - .11) * 1.5, 0., 1.) * (d > focus ? .7 : 1.);
      if (coc > .02) {
        vec2 r = coc * dof * 4.2 * (res.y / 540.) / res;
        col += texture2D(tScene, vUv + r * vec2(1., 0.)).rgb + texture2D(tScene, vUv + r * vec2(-1., 0.)).rgb
             + texture2D(tScene, vUv + r * vec2(0., 1.)).rgb + texture2D(tScene, vUv + r * vec2(0., -1.)).rgb
             + texture2D(tScene, vUv + r * vec2(.7, .7)).rgb + texture2D(tScene, vUv + r * vec2(-.7, .7)).rgb
             + texture2D(tScene, vUv + r * vec2(.7, -.7)).rgb + texture2D(tScene, vUv + r * vec2(-.7, -.7)).rgb;
        col /= 9.;
      }
    }
    vec3 bl = texture2D(tBloom, vUv).rgb;
    col += bl * bloomK;                                              // bloom: tudo que brilha vaza luz (menos no Arraial, que já é claro)
    col = 1. - exp(-col * expo);                                     // as luzes saturam com suavidade, sem estourar
    float l = dot(col, vec3(.299, .587, .114));
    col = mix(vec3(l), col, 1.18 * (1. - gray));                     // saturação
    col = clamp(col, 0., 1.); col = mix(col, col * col * (3. - 2. * col), .5);                // contraste suave
    col = mix(col * shade, col, smoothstep(.25, .9, l)); // sombras puxam para o rosado no entardecer e para o azul-petróleo à noite; as luzes ficam puras
    vec2 hq = (vUv - hero) * vec2(1.78, 1.); col *= mix(1. - .2 * heroK, 1. + .08 * heroK, smoothstep(.75, .05, length(hq))); // poça de luz no herói
    vec2 q = vUv - .5; col *= 1. - dot(q, q) * 1.05;                 // vinheta
    col += (hash(vUv * res + time) - .5) * .014;                     // grão fino
    gl_FragColor = vec4(mix(col, vec3(.85, .97, 1.), flash), 1.);
  }` });
function pass(mat, target) { quad.material = mat; renderer.setRenderTarget(target); renderer.render(quadScene, quadCam); }

// ---------------- qualidade e tamanho ----------------
const MAX_SCALE = [1, 1.5, 2];
R.resize = () => {
  const r = cv.getBoundingClientRect(), dpr = window.devicePixelRatio || 1;
  const sc = Math.min(MAX_SCALE[R.quality], Math.max(1, (r.width || W) * dpr / W));
  const w = Math.round(W * sc), h = Math.round(H * sc);
  // mesmo tamanho: não mexe. Redimensionar apaga a tela por um quadro, e o Safari do iPhone dispara 'resize' toda vez que a barra
  // de endereço aparece ou some: era a imagem piscando
  if (w === R.w && h === R.h) return; R.w = w; R.h = h;
  renderer.setSize(w, h, false);
  if (GL2) { rt.setSize(w, h); rtA.setSize(w >> 2, h >> 2); rtB.setSize(w >> 2, h >> 2); compMat.uniforms.res.value.set(w, h); }
};
R.setQuality = q => { R.quality = Math.max(0, Math.min(2, q)); sun.castShadow = R.quality > 0; compMat.uniforms.dof.value = R.quality > 1 ? 1 : 0;
  const rich = R.quality > 0; // no nível mais leve saem a névoa, os fachos e metade dos vaga-lumes
  mists.forEach(q => { q.m.visible = rich || q.i === 0; }); shafts.forEach((q, i) => { q.m.visible = rich || i % 3 === 0; }); flies.forEach((f, i) => { f.m.visible = rich || i % 2 === 0; }); pulses.forEach(q => { q.m.visible = rich || !!q.slow; });
  R.resize(); };
addEventListener('resize', R.resize); R.resize();

// ---------------- quadro a quadro ----------------
const Y = y => GROUND - y, sdtA = live => Math.min(live, 0.02);
R.zoom = 1; let fxS = W / 2, fyS = LOOK_Y, time = 0, camSettle = 0, idleT = 0, kick = 0, kickV = 0;
const ease = t => t * t * (3 - 2 * t);
R.frame = (rdt) => {
  time += rdt;
  const p = S.player, clock = S.clock, live = S.hitstop > 0 ? 0 : rdt * S.timeScale;

  // Timtim: o corpo estica e achata com uma mola, inclina com a velocidade e dá uma pirueta no pulo duplo
  const moving = Math.abs(p.vx) > 20 && p.onGround, fast = p.fast > 0 || p.mega > 0;
  if (moving) runPhase += Math.abs(p.vx) * live / 15; // passo acompanha a velocidade: as patas não patinam
  let name = 'tintim-idle', h = 80, fr = 0, nf = 1;
  if (p.won) { name = 'tintim-win'; h = 92; }
  else if (p.hurtT > 0 || S.mode === 'lose') name = 'tintim-hurt';
  else if (!p.onGround) { if (p.vy < 0 || p.djT > 0) { name = 'tintim-jump'; h = 77; } else { name = 'tintim-fall'; h = 82; } }
  else if (moving) { name = 'tintim-run'; h = 88; nf = 8; fr = Math.floor(runPhase) % 8; } // a corrida desenhada (8 quadros), com o corpo ondulando
  const sniffing = p.sniff > 0 && p.onGround && name === 'tintim-idle'; // farejando: pose própria, focinho no chão, focinho tremendo
  if (sniffing) { name = 'tintim-sniff'; h = 69; }
  if (p.gliding && !p.won && p.hurtT <= 0) { name = 'tintim-glide'; h = 78; } // o corpo do pulo, esticado; a bandana abre atrás como asa-delta
  // virar: espelha na hora e dá uma agachadinha de impulso (antes a imagem se espremia de lado e parecia um papel girando)
  if (p.face !== faceS) { faceS = p.face; sqV -= 4; }
  // animação de vídeo de cada estado (a corrida continua na tira própria, que acompanha a velocidade)
  const hurtNow = p.hurtT > 0 || S.mode === 'lose' || name === 'tintim-hurt'; if (hurtNow && !tintimHurt) tintimHurtT = time; tintimHurt = hurtNow;
  if (name !== tintimLast) { tintimLast = name; tintimT0 = time; }
  // (a comemoração usa a pose desenhada tintim-win, fiel à ficha: a animação de vídeo timtim-comemora deixava os olhos com mancha preta de panda)
  const TANIM = { 'tintim-hurt': ['timtim-machuca', 80], 'tintim-glide': ['timtim-pulo', 78], 'tintim-jump': ['timtim-pulo', 78], 'tintim-fall': ['timtim-pulo', 78], 'tintim-sniff': ['timtim-fareja', 70], 'tintim-idle': ['timtim-parado', 80] }[name];
  // planando, ele fica nos quadros do pulo em que está todo esticado (11 a 14), indo e voltando devagar, como quem rema no vento
  const tA = name === 'tintim-glide' ? (11 + Math.round(1.5 + 1.5 * Math.sin(time * 4))) / 24 : name === 'tintim-fall' ? (12 + Math.round(1 + Math.sin(time * 9))) / 24
    : name === 'tintim-jump' ? Math.min(time - tintimT0, 11 / 24) : name === 'tintim-hurt' ? time - tintimHurtT : time - tintimT0; // subindo: o pulo vai até esticar e para ali
  const tAnim = !!TANIM && playAnim(tintim, TANIM[0], TANIM[1], faceS < 0, tA);
  if (!tAnim) setAnim(tintim, name, h, faceS < 0, fr, nf);
  { // rabo, orelhas e pelo seguem o corpo com atraso; parado, ele respira, abana o rabo e olha em volta
    const air = !p.onGround, sp = Math.min(1, Math.abs(p.vx) / C.FAST), stride = runPhase * Math.PI / 4, idle = p.onGround && !moving && !p.won;
    const happy = idle ? Math.sin(time * 11) * (0.025 + 0.02 * Math.max(0, Math.sin(time * 0.7))) : p.won ? Math.sin(time * 16) * 0.05 : 0;
    const tX = spring(tailX, -sp * 0.07 + happy + (moving ? Math.sin(stride) * 0.02 : 0), sdtA(live));
    const tY = spring(tailY, (air ? Math.max(-0.1, Math.min(0.1, p.vy / 5000)) : 0) + (moving ? Math.cos(stride) * 0.03 : 0), sdtA(live), 120, 9);
    const eY = spring(earS, (air ? Math.max(-0.05, Math.min(0.05, p.vy / 9000)) : 0) + (moving ? -Math.cos(stride + 0.7) * 0.022 : idle ? Math.sin(time * 1.3) * 0.012 : 0), sdtA(live), 200, 14);
    if (tAnim) legs(tintim, 0, 0); else legs(tintim, 0, 0, { f: 1, tailX: tX, tailY: tY, headX: sniffing ? Math.sin(time * 9) * 0.006 : idle ? Math.sin(time * 0.9) * 0.012 : sp * 0.015, headY: sniffing ? Math.sin(time * 26) * 0.01 : eY, breathe: idle ? Math.sin(time * 2.6) * 0.022 : 0, shear: air ? -Math.max(-0.05, Math.min(0.05, p.vx / 9000)) : 0 }); }
  const sdt = Math.min(live, 0.02);
  sqV += (-(sq - 1) * 260 - sqV * 15) * sdt; sq = Math.max(0.72, Math.min(1.3, sq + sqV * sdt));
  const squash = sq * (p.onGround ? 1 + Math.sin(clock * 3) * 0.015 : 1 + Math.min(0.08, Math.abs(p.vy) / 9000));
  tintim.scale.x *= 2 - squash; tintim.scale.y *= squash;
  // correndo, o tronco sobe e desce como uma onda: o corpo quica e inclina para a frente e para trás a cada passada
  const wave = moving ? Math.sin(runPhase * Math.PI / 4) : 0;
  // a tira da corrida tem 3 px de sobra embaixo (de 210): desconta, para os pés ficarem na mesma linha do Timtim parado
  // (h 88 deixa o corpo correndo da mesma altura do parado; antes, com 82, ele encolhia e subia a cada largada e parada)
  const tx = p.x + p.w / 2, ty = Y(p.y + p.h) - 2 - (tAnim ? tintim.userData.foot * squash : name === 'tintim-run' ? h * squash * 3 / 210 : 0) + (moving ? Math.abs(Math.sin(runPhase * Math.PI / 8)) * 3 : 0);
  const rotT = p.won ? 0 : sniffing ? 0 : p.onGround ? -(p.vx / C.FAST) * 0.07 + wave * 0.06 * p.face : -Math.max(-0.32, Math.min(0.32, p.vy / 2400)) * p.face;
  rotS += (rotT - rotS) * Math.min(1, rdt * (moving ? 30 : 16));
  const flip = p.djT > 0 ? -p.face * Math.PI * 2 * ease(1 - p.djT / 0.42) : 0;
  tintim.rotation.z = rotS + flip;
  const pivot = flip ? (tAnim ? tintim.userData.foot * squash + TANIM[1] * 0.5 : h * 0.5) : 0; // a pirueta gira em torno do meio do corpo, não dos pés
  tintim.position.set(tx + Math.sin(tintim.rotation.z) * pivot, ty + pivot - Math.cos(tintim.rotation.z) * pivot, 3);
  tintim.visible = !(p.inv > 0 && Math.floor(time * 20) % 2);
  if (cape) { capeK += ((name === 'tintim-glide' ? 1 : 0) - capeK) * Math.min(1, rdt * (name === 'tintim-glide' ? 14 : 20));
    cape.visible = capeK > 0.03 && tintim.visible;
    if (cape.visible) { const sx = Math.abs(tintim.scale.x), sy = tintim.scale.y, f = faceS, rz = tintim.rotation.z;
      const nx = f * sx * 0.13, ny = sy * 0.5; // o nó da bandana, no pescoço
      cape.position.set(tintim.position.x + nx * Math.cos(rz) - ny * Math.sin(rz), tintim.position.y + nx * Math.sin(rz) + ny * Math.cos(rz), tintim.position.z - 0.3);
      cape.rotation.z = rz + f * 0.12; cape.scale.set(f * 134 * capeK, 52 * (0.6 + 0.4 * capeK), 1);
      const pa = cape.geometry.attributes.position, wv = 13 + Math.min(10, Math.abs(p.vy) / 40);
      for (let i = 0; i < pa.count; i++) { const x = capeX[i]; pa.setY(i, capeY[i] + Math.sin(x * 7 + time * wv) * 0.09 * -x); }
      pa.needsUpdate = true; } }
  rim.geometry = tintim.geometry; rim.material.map = tintim.material.map; rim.visible = false; // o contorno de luz parecia uma aura recortada em volta dele: desligado
  rim.position.set(tintim.position.x, tintim.position.y - 2, tintim.position.z - 0.6); rim.rotation.z = tintim.rotation.z; rim.scale.set(tintim.scale.x * 1.07, tintim.scale.y * 1.06, 1);
  rim.material.opacity = (ARR ? 0.5 : 0.6) + Math.sin(time * 3.1) * 0.06 + (p.egg > 0 ? 0.25 : 0);
  if (p.egg > 0 && Math.random() < live * (p.gliding ? 40 : 12)) spawn({ x: tx - p.face * 30 + (Math.random() - 0.5) * 30, y: p.y + 10 + Math.random() * 20, vx: -p.face * 40, vy: 20 + Math.random() * 40, g: 30, life: 0.7, r: 2 + Math.random() * 2, color: Math.random() < 0.5 ? 0xffe08a : 0xfff4c8, hard: true });
  // dor de barriga: fica esverdeado, anda encolhido e solta bolhinhas
  tintim.material.color.set(p.slow > 0 ? 0xbfe8a0 : 0xfffaf2); if (p.slow > 0) { tintim.scale.y *= 0.93;
    if (Math.random() < live * 9) spawn({ x: tx - p.face * 14, y: p.y + 18, vx: (Math.random() - 0.5) * 30, vy: -50 - Math.random() * 40, g: -30, life: 0.9, r: 2.5 + Math.random() * 2.5, grow: 2, color: 0x9dff4a }); }
  const hs = 150 + Math.sin(time * 2.4) * 10 + (fast ? 30 : 0);
  halo.position.set(tx, ty + 34, 1); halo.scale.set(hs * (ARR ? 0.95 : 1.1), hs * (ARR ? 0.85 : 1), 1); halo.material.opacity = (S.mode === 'lose' ? 0.06 : ARR ? 0.15 : 0.2) + Math.sin(time * 3.1) * 0.02; // (2.0) bem mais discreto: com a luz em alta faixa o halo somava com o brilho geral e parecia dois brilhos, um em cima do outro
  heroLight.position.set(tx, ty + 46, 60); heroLight.intensity = S.mode === 'lose' ? 0.3 : 0.95 + Math.sin(time * 3.1) * 0.06;
  const left = Math.max(p.fast, p.mega); // no último segundo e meio a aura pisca: o poder está acabando
  aura.visible = fast && !(left < 1.5 && Math.floor(time * 8) % 2);
  if (aura.visible) { aura.position.set(tx, ty + 38, 1); const s = 130 + Math.sin(time * 9) * 12; aura.scale.set(s, s, 1);
    if (p.mega > 0) aura.material.color.setHSL((time * 0.9) % 1, 1, 0.5); else aura.material.color.set(0xffd23f); aura.material.opacity = p.mega > 0 ? 0.7 : 0.4; }
  // rastro de luz: silhuetas que ficam para trás na pirueta e no turbo
  ghostT -= live;
  if ((p.djT > 0 || (fast && Math.abs(p.vx) > 200)) && ghostT <= 0 && tintim.visible) { ghostT = 0.04; if (ghosts.length >= ghostM.length) ghosts.shift();
    const tm = tintim.material.map; ghosts.push({ tex: tm, ox: tm.offset.x, oy: tm.offset.y, name, x: tintim.position.x, y: tintim.position.y, sx: tintim.scale.x, sy: tintim.scale.y, rot: tintim.rotation.z, life: 0.28 }); }
  for (let i = ghosts.length - 1; i >= 0; i--) { ghosts[i].life -= live; if (ghosts[i].life <= 0) ghosts.splice(i, 1); }
  ghostM.forEach((m, i) => { const g = ghosts[i]; m.visible = !!g; if (!g) return;
    const c = m.userData.c || (m.userData.c = {}); let t = c[g.tex.uuid]; if (!t) { t = c[g.tex.uuid] = g.tex.clone(); t.needsUpdate = true; } t.offset.set(g.ox, g.oy);
    if (m.material.map !== t) m.material.map = t;
    m.position.set(g.x, g.y, 2); m.scale.set(g.sx, g.sy, 1); m.rotation.z = g.rot; m.material.opacity = g.life * 1.6; });

  // amigos chihuahuas e o biscoito que eles jogam
  S.friends.forEach((f, i) => {
    const m = friendM[i], near = Math.abs(tx - f.x) < 420;
    const run = Math.abs(f.vx) > 40, gal = f.t * 15 + i;
    const party = S.mode === 'winning' || S.mode === 'win';
    const jump = f.hop > 0 ? Math.abs(Math.sin(f.hop * Math.PI / 0.3)) * 28 * Math.min(1, f.hop * 2.5) : party && !run ? Math.abs(Math.sin(f.t * 8 + i * 1.3)) * 24 : 0;
    const hop = jump + (run ? Math.abs(Math.sin(gal)) * 9 : near ? Math.abs(Math.sin(f.t * 7)) * 5 : 0);
    const who = f.kind === 'chi-pb' ? 'zara' : 'elvis', // a Zara é a chihuahua preta e branca (chi-pb); o Elvis é o branco (chi-br)
      /* (27/11) a animação de pulo só quando ele pula de verdade: com o Timtim por perto, a Zara e o Elvis tocavam o salto filmado sem sair do chão, e no quadro do ar o cachorro ficava esticado, parecendo outro bicho */
      fa = run ? [who + '-corre', 56, f.t * Math.abs(f.vx) / 230] : jump > 2 ? [who + '-pula', 62, f.t] : [who + '-parado', 62, f.t + i * 0.7];
    const fAnim = playAnim(m, fa[0], fa[1], f.face < 0, fa[2]); if (!fAnim) setAnim(m, run ? f.kind + '-run' : f.kind, run ? 56 : 62, f.face < 0, Math.floor(gal * 2 / Math.PI), run ? 4 : 1);
    // galope: estica no ar e achata no chão; parado, respira; no pulo de alegria, estica
    const br = run ? 1 + Math.sin(gal * 2) * 0.07 : jump > 2 ? 1.1 : 1 + Math.sin(f.t * 3 + i) * 0.025; m.scale.x *= 2 - br; m.scale.y *= br;
    m.position.set(f.x, (fAnim ? jump - m.userData.foot : hop), -36 + (run || f.follow > 0 ? 14 : 0)); m.rotation.z = fAnim ? 0 : run ? Math.sin(gal) * 0.13 * -f.face : Math.sin(f.t * (near ? 9 : 2)) * (near ? 0.06 : 0.015);
    if (fAnim) legs(m, 0, 0); else legs(m, gal, 0, { f: 1, tailX: Math.sin(f.t * (near ? 15 : 5) + i) * (near || party ? 0.05 : 0.018), tailY: run ? Math.cos(gal) * 0.03 : 0,
      headX: run ? 0.01 : Math.sin(f.t * 1.1 + i * 2) * 0.014, headY: run ? -Math.cos(gal + 0.6) * 0.025 : Math.sin(f.t * 2.2 + i) * 0.012, breathe: run ? 0 : Math.sin(f.t * 3 + i) * 0.02, shear: 0 });
    const g = m.userData.glow; g.position.set(f.x, 30 + hop, -38); const s = 120 + Math.sin(f.t * 2.2) * 8; g.scale.set(s, s, 1); g.material.opacity = f.given ? 0.2 : 0.34;
  });
  lootM.forEach((m, i) => { const c = S.loot && S.loot[i]; m.visible = !!c && c.t >= 0; if (!m.visible) return; m.scale.set(27 * AR.cookie, 27, 1); m.position.set(c.x, Y(c.y), 6); m.rotation.z = c.t * 14; });
  { const p = S.player, tx = p ? p.x + p.w / 2 : 0, ty = p ? p.y + p.h * 0.45 : 0; // o voo dura 0,2 s e acelera no fim; ao chegar, uma faísca pequena no corpo dele
    for (let i = flyQ.length - 1; i >= 0; i--) { const c = flyQ[i]; c.t += rdt / 0.2; if (c.t >= 1 || !p) { if (p) burst(tx, ty, [0xffd98a, 0xfff2c8], 4, 130); flyQ.splice(i, 1); } }
    flyM.forEach((m, i) => { const c = flyQ[i]; m.visible = !!c; if (!c) return; const k = c.t * c.t, s = 27 * (1 - 0.55 * k); m.scale.set(s * AR.cookie, s, 1); m.position.set(c.x + (tx - c.x) * k, Y(c.y + (ty - c.y) * k), 6); m.rotation.z = c.t * 9; }); }
  giftM.forEach((m, i) => { const g = S.gifts[i], gl = m.userData.glow; m.visible = gl.visible = !!g; if (!g) return;
    const gs = C.GIFT_ITEM === 'ovo' ? 44 : C.GIFT_ITEM === 'tubo' ? 46 : 30; m.scale.set(gs * AR[C.GIFT_ITEM], gs, 1); m.position.set(g.x, Y(g.y), 5); m.rotation.z = g.t * (C.GIFT_ITEM === 'ovo' ? 5 : 9); gl.position.set(g.x, Y(g.y), 4); gl.scale.set(ARR ? 92 : 86, ARR ? 92 : 86, 1); if (ARR) gl.material.color.set(0xffe2a0); // o ovo: maior e com um brilho claro, para não sumir no laranja
    if (Math.random() < 0.6) spawn({ x: g.x, y: g.y, vx: (Math.random() - 0.5) * 40, vy: (Math.random() - 0.5) * 40, g: 60, life: 0.45, r: 3, color: 0xffd98a }); });

  // Brutão
  { const g = S.boss, m = bruteM, x = g.x + g.w / 2, flip = g.dir > 0, st = g.state, dead = g.hp <= 0;
    let n = 'brute-walk', ph = 150, y = Y(g.y + g.h) - 4, walking = false;
    if (dead) { n = 'brute-down'; ph = 96; }
    else if (st === 'hurt') { n = 'brute-dizzy'; ph = 160; }
    else if (st === 'chew') { n = 'brute-ball'; ph = 116; }
    else if (st === 'bark' || (st === 'wind' && g.atk === 'bark')) { n = 'brute-bark'; ph = 156; }
    else if (st === 'charge' || st === 'jump' || (st === 'fetch' && Math.abs(g.vx) > 200)) { n = 'brute-charge'; ph = 124; }
    else { walking = Math.abs(g.vx) > 12; if (walking) { m.userData.ph += Math.abs(g.vx) * live / 16; y += Math.abs(Math.sin(m.userData.ph)) * 4; } }
    const turn = g.turnT > 0 ? g.turnT / 0.25 : 0; // ao virar: espelha na hora e o corpo afunda e volta, como quem gira o peso (sem espremer de lado como papel)
    const BA = dead ? null : { 'brute-walk': walking ? 'furtao-anda' : null, 'brute-charge': 'furtao-investe', 'brute-bark': 'furtao-late', 'brute-ball': 'furtao-morde', 'brute-dizzy': 'furtao-tonto' }[n];
    const bAnim = !!BA && playAnim(m, BA, ph, flip, BA === 'furtao-anda' ? m.userData.ph / 6 : time); if (!bAnim) setAnim(m, n, ph, flip); if (bAnim) y -= m.userData.foot;
    let sy = 1, rot = 0, dx = 0;
    if (!dead && st !== 'hurt') {
      const air = g.y + g.h < GROUND - 4, k = st === 'wind' ? Math.min(1, g.t / 0.3) : 0;
      if (st === 'wind' && g.atk === 'charge') { sy = 1 - 0.12 * k; rot = g.dir * 0.08 * k; dx = Math.sin(time * 60) * 2.5 * k; } // cava o chão e treme
      else if (st === 'wind' && g.atk === 'pound') { sy = 1 - 0.22 * k; }                                                        // agacha para saltar
      else if (st === 'wind' && g.atk === 'bark') { sy = 1 + 0.08 * k; rot = -g.dir * 0.08 * k; }                                // enche o peito
      else if (st === 'bonk') { dx = Math.sin(time * 40) * 3 * Math.max(0, 1 - g.t / 0.7); rot = Math.sin(time * 18) * 0.05; }
      else if (st === 'alert') { sy = 1 + 0.06 * Math.sin(Math.min(1, g.t / 0.35) * Math.PI); }                                 // orelhas em pé: bolinha!
      else if (st === 'chew') { sy = 1 + Math.sin(time * 14) * 0.03; rot = Math.sin(time * 7) * 0.03; }                         // mastigando, feliz
      else if (air) { sy = 1 + Math.min(0.14, Math.abs(g.vy) / 4500); rot = -g.dir * Math.max(-0.25, Math.min(0.25, g.vy / 3000)); }
      else if (g.landT > 0) sy = 1 - g.landT * 1.2;
      else if (!walking) sy = 1 + Math.sin(clock * 6) * 0.02; // respira pesado
    }
    if (turn > 0) sy *= 1 - 0.1 * Math.sin(turn * Math.PI); m.scale.x *= 2 - sy; m.scale.y *= sy;
    m.position.set(x + dx, y, 1); m.rotation.z = dead ? 0 : rot + (walking ? Math.sin(m.userData.ph) * 0.035 : 0);
    const calm = !dead && st !== 'hurt';
    legs(m, m.userData.ph, 0, { f: -1, tailX: st === 'chew' ? Math.sin(clock * 22) * 0.05 : calm ? Math.sin(clock * 9) * 0.015 : 0, tailY: walking ? Math.cos(m.userData.ph) * 0.02 : 0,
      headX: 0, headY: walking ? Math.sin(m.userData.ph * 2) * 0.02 : calm ? Math.sin(clock * 2) * 0.01 : 0, breathe: calm && !walking ? Math.sin(clock * 4) * 0.02 : 0, shear: 0 });
    const stp = Math.floor(m.userData.ph / Math.PI); if (walking && stp !== m.userData.stp) { m.userData.stp = stp; spawn({ x: x + g.dir * 40, y: GROUND - 3, vx: -g.dir * 30, vy: -25, g: -30, life: 0.5, r: 4, grow: 6, color: 0xfff2c8 }); }
    if (st === 'charge' && Math.random() < 0.7) spawn({ x: x - g.dir * 60, y: GROUND - 4, vx: -g.dir * (40 + Math.random() * 60), vy: -30 - Math.random() * 60, g: -40, life: 0.6, r: 4 + Math.random() * 3, grow: 8, color: 0xfff2c8 });
    m.visible = C.BOSS && !(g.hurt > 0 && Math.floor(time * 30) % 2) && (S.arena || S.cam.x > ARENA_X - W - 200);
    // pontos de leitura: amarelo = pode pisar; vermelho = ataque vindo; sombra = onde o pisão do terremoto vai cair
    const yes = st === 'chew' && !dead; bruteGlow.material.opacity += ((yes ? 0.5 + 0.2 * Math.sin(time * 8) : 0) - bruteGlow.material.opacity) * Math.min(1, live * 10);
    bruteGlow.position.set(x + g.dir * 40, y + 105, 0.5); bruteGlow.scale.set(180, 120, 1); bruteGlow.visible = m.visible;
    const warn = st === 'wind' && !dead; bruteWarn.material.opacity += ((warn ? 0.7 + 0.3 * Math.sin(time * 20) : 0) - bruteWarn.material.opacity) * Math.min(1, live * 12);
    bruteWarn.position.set(x, y + 70, 0.4); bruteWarn.scale.set(260, 200, 1); bruteWarn.visible = m.visible;
    const sh = st === 'jump' && !dead; bruteShadow.material.opacity += ((sh ? 0.8 + 0.2 * Math.sin(time * 18) : 0) - bruteShadow.material.opacity) * Math.min(1, live * 10);
    bruteShadow.position.set(g.tx, Y(GROUND) + 26, 6); bruteShadow.scale.set(230, 64, 1);
    m.userData.stars.forEach((s, k) => { s.visible = st === 'hurt' && !dead; if (s.visible) { const a = time * 6 + k * 2.1; s.position.set(x - g.dir * 30 + Math.cos(a) * 34, y + 150 + Math.sin(a) * 8, 4 + Math.sin(a)); s.rotation.z = a; } });
  }
  // Furtão fugindo com o macaco (abertura da fase)
  { const q = S.thief; thiefM.visible = carryM.visible = !!q;
    if (q) {
      const run = q.state === 'run', n = run ? 'brute-charge' : 'brute-walk', h = run ? 124 : 150, flip = q.dir > 0;
      const qv = thiefM.userData.qx == null ? 0 : Math.abs(q.x - thiefM.userData.qx) / Math.max(rdt, 1e-3); thiefM.userData.qx = q.x;
      thiefM.userData.ph += (run ? Math.min(22, 4 + qv / 40) : 0) * rdt;
      setAnim(thiefM, n, h, flip);
      // rindo: o corpo sacode em soluços curtos ("he-he-he") e a cabeça balança
      const lt = run ? 0 : q.t - 1.0, giggle = run ? 0 : Math.abs(Math.sin(lt * 15)) * Math.max(0, 1 - lt / 2.4);
      const sy = run ? 1 + Math.sin(thiefM.userData.ph * 2) * 0.05 : 1 + giggle * 0.07;
      thiefM.scale.x *= 2 - sy; thiefM.scale.y *= sy;
      const y = Y(GROUND) - 4 + (run ? Math.abs(Math.sin(thiefM.userData.ph)) * 10 : 0);
      thiefM.position.set(q.x, y, 48); thiefM.rotation.z = run ? 0.06 * -q.dir : Math.sin(lt * 15) * 0.03 * Math.max(0, 1 - lt / 2.4);
      legs(thiefM, thiefM.userData.ph, run ? 0.07 : 0, { f: -1, tailX: Math.sin(time * 14) * 0.03, tailY: 0, headX: 0, headY: giggle * 0.03, breathe: 0, shear: run ? -0.04 * q.dir : 0 });
      if (run && Math.random() < 0.8) spawn({ x: q.x - q.dir * 60, y: GROUND - 4, vx: -q.dir * (40 + Math.random() * 60), vy: -30 - Math.random() * 60, g: -40, life: 0.6, r: 4 + Math.random() * 3, grow: 8, color: 0xfff2c8 });
      // o macaco pendurado pela boca, balançando com a corrida
      const w = Math.abs(thiefM.scale.x), mo = MOUTH[n], mx = (mo[0] - 0.5) * w * (flip ? -1 : 1), my = (1 - mo[1]) * thiefM.scale.y;
      setAnim(carryM, 'monkey-front', 62, flip);
      carryM.position.set(q.x + mx, y + my + 12, 50);
      carryM.rotation.z = (flip ? 0.5 : -0.5) + Math.sin(time * (run ? 16 : 6)) * (run ? 0.25 : 0.12);
    } }
  // Macaco Fedido livre: gira no ar, cai e pula de alegria junto com a turma
  { const m = S.prize; prizeM.visible = prizeGlow.visible = !!m;
    if (m) {
      const mAnim = m.rest && playAnim(prizeM, 'macaco-alegre', 70, m.x < tx, m.t);
      const hop = m.rest && !mAnim ? Math.abs(Math.sin(m.t * 7)) * 26 : 0, h = m.rest ? 70 : 62;
      if (!mAnim) setAnim(prizeM, m.rest && Math.sin(m.t * 7) < 0.2 ? 'monkey-front' : 'monkey-joy', h, m.x < tx);
      // a comemoração é um pulo: apoia a animação no chão pelo pé (antes o Macaco afundava no chão ao aterrissar)
      prizeM.position.set(m.x, mAnim ? Y(GROUND) + prizeM.scale.y / 2 - prizeM.userData.foot : Y(m.y) + hop, 7); prizeM.rotation.z = mAnim ? 0 : m.rest ? Math.sin(m.t * 7) * 0.12 : -m.spin;
      prizeGlow.position.set(m.x, Y(m.y) + hop, 6); const gs = 150 + Math.sin(time * 5) * 14; prizeGlow.scale.set(gs, gs, 1);
      if (!m.rest && Math.random() < 0.8) spawn({ x: m.x, y: m.y, vx: (Math.random() - 0.5) * 60, vy: (Math.random() - 0.5) * 60, g: 60, life: 0.5, r: 3, color: 0xffd98a });
    } }
  // bolinha e ondas de choque
  { const q = S.ball; ballM.visible = ballGlow.visible = !!q;
    if (q) { const r = 26; ballM.position.set(q.x, Y(q.y), 6); ballM.scale.set(r, r, 1); ballM.rotation.z -= q.vx * live / 13;
      ballGlow.position.set(q.x, Y(q.y), 5); const gs = 70 + Math.sin(time * 9) * 8; ballGlow.scale.set(gs, gs, 1); ballGlow.material.opacity = q.held ? 0.35 : 0.7; }
    waveM.forEach((m, i) => { const w = S.waves[i]; m.visible = !!w; if (!w) return; const h = w.small ? 46 : 70;
      m.position.set(w.x, Y(GROUND) + h / 2, 6); m.scale.set(46 * w.dir, h * (0.9 + 0.1 * Math.sin(time * 30)), 1); m.material.opacity = Math.min(1, 0.4 + w.t * 3); }); }

  // o lobo-guará: uma pose desenhada para cada momento, e as patas andando por deformação
  if (ARR && !VG) { const g = S.fox, m = foxM, x = g.x + g.w / 2, st = g.state, air = g.y + g.h < GROUND - 4;
    let n = 'guara-anda', h = 200, walking = false, y = Y(g.y + g.h) - 4, sy = 1, rot = 0, dx = 0;
    if (st === 'hurt' || st === 'bonk') { n = 'guara-tonta'; h = 193; rot = Math.sin(time * 9) * 0.06; }
    else if (st === 'roar' || (st === 'wind' && g.atk === 'roar')) { n = 'guara-uiva'; h = 198; sy = st === 'roar' ? 1 + Math.sin(time * 40) * 0.02 : 1 + 0.06 * Math.min(1, g.t / 0.5); } // enche o peito e solta o latido rouco
    else if (st === 'eat') { n = 'guara-agacha'; h = 114; sy = 1 + Math.sin(time * 14) * 0.035; rot = Math.sin(time * 7) * 0.03; // comendo a fruta, distraído
      if (Math.random() < live * 6) spawn({ x: x + g.dir * 100, y: GROUND - 16, vx: (Math.random() - 0.5) * 120, vy: -80 - Math.random() * 80, g: 500, life: 0.5, r: 2.5, color: Math.random() < 0.5 ? 0xb8e86a : 0xfff2a8, hard: true }); }
    else if (st === 'wind' || st === 'tired') { n = 'guara-agacha'; h = 114;
      if (st === 'wind' && g.atk === 'pounce') { rot = Math.sin(time * 24) * 0.04; sy = 1 - 0.08 * Math.min(1, g.t / 0.3); } // rebola antes do bote
      else if (st === 'wind') { dx = Math.sin(time * 60) * 2.5; } // cava o chão antes da corrida
      else { sy = 1 + Math.sin(time * 16) * 0.035; rot = Math.sin(time * 11) * 0.04; // fuçando o chão depois do bote, de lombo baixo
        if (Math.random() < live * 8) spawn({ x: x + g.dir * 105, y: GROUND - 4, vx: (Math.random() - 0.5) * 90, vy: -40 - Math.random() * 60, g: 300, life: 0.5, r: 3, color: 0xb89a6a }); } }
    else if (st === 'air' || st === 'dodge') { n = 'guara-bote'; h = 156; rot = -g.dir * Math.max(-0.3, Math.min(0.3, g.vy / 2400)) * (st === 'dodge' ? -1 : 1); }
    else if (st === 'dash' || st === 'flee' || st === 'chase' || st === 'toFruit') { n = 'guara-corre'; h = 135; m.userData.ph += 26 * rdt; y += Math.abs(Math.sin(m.userData.ph)) * 6; }
    else { walking = Math.abs(g.vx) > 12; if (walking) { m.userData.ph += Math.abs(g.vx) * live / 14; y += Math.abs(Math.sin(m.userData.ph)) * 3; } else sy = 1 + Math.sin(clock * 3) * 0.015; }
    const flip = st === 'dodge' ? g.vx < 0 : g.dir > 0;
    const GA = { idle: walking ? 'guara-anda' : null, chase: 'guara-corre', dash: 'guara-corre', flee: 'guara-corre', toFruit: 'guara-corre', roar: 'guara-late', eat: 'guara-come', tired: 'guara-fucha', hurt: 'guara-tonto', bonk: 'guara-tonto' }[st] || (st === 'wind' && g.atk === 'roar' ? 'guara-late' : null);
    const gAnim = !!GA && playAnim(m, GA, h, flip, GA === 'guara-anda' ? m.userData.ph / 5 : time);
    if (gAnim) { sy = 1; rot = 0; y = Y(g.y + g.h) - 4 - m.userData.foot; } else setAnim(m, n, h, flip); m.scale.x *= 2 - sy; m.scale.y *= sy;
    m.position.set(x + dx, y, 1); m.rotation.z = gAnim ? 0 : rot + (walking ? Math.sin(m.userData.ph) * 0.03 : 0);
    if (gAnim) legs(m, 0, 0); else legs(m, m.userData.ph, walking ? 0.06 : 0, { f: -1, tailX: Math.sin(clock * (walking ? 7 : 3)) * 0.03, tailY: walking ? Math.cos(m.userData.ph) * 0.02 : 0, headX: 0, headY: walking ? Math.sin(m.userData.ph * 2) * 0.015 : 0, breathe: 0, shear: st === 'dash' ? -0.05 * g.dir : 0 });
    m.visible = C.FOX && !(g.hurt > 0 && Math.floor(time * 30) % 2) && (S.arena || S.cam.x > ARENA_X - W - 200) && g.x < C.LEVEL_END + 400;
    if ((st === 'dash' || st === 'flee' || (st === 'wind' && g.atk === 'dash')) && Math.random() < 0.7) spawn({ x: x - g.dir * 50, y: GROUND - 4, vx: -g.dir * (40 + Math.random() * 60), vy: -30 - Math.random() * 60, g: -40, life: 0.6, r: 4 + Math.random() * 3, grow: 8, color: 0xffd9a0 });
    // leitura: dourado = dá para pisar (cansada ou tonta); vermelho = ataque vindo; marca no chão = onde o bote vai cair
    const yes = (st === 'tired' || st === 'bonk' || st === 'eat') && m.visible; foxGlow.material.opacity += ((yes ? 0.5 + 0.2 * Math.sin(time * 8) : 0) - foxGlow.material.opacity) * Math.min(1, live * 10);
    foxGlow.position.set(x, y + 100, 0.5); foxGlow.scale.set(200, 130, 1); foxGlow.visible = m.visible;
    const warn = st === 'wind' && m.visible; foxWarn.material.opacity += ((warn ? 0.6 + 0.3 * Math.sin(time * 20) : 0) - foxWarn.material.opacity) * Math.min(1, live * 12);
    foxWarn.position.set(x, y + 60, 0.4); foxWarn.scale.set(250, 170, 1); foxWarn.visible = m.visible;
    const sh = st === 'air'; foxMark.material.opacity += ((sh ? 0.7 + 0.2 * Math.sin(time * 18) : 0) - foxMark.material.opacity) * Math.min(1, live * 10);
    foxMark.position.set(g.tx, Y(GROUND) + 22, 6); foxMark.scale.set(200, 56, 1);
    // fruta-do-lobo no ar ou no chão
    { const q = S.fruit; fruitM.visible = fruitG.visible = !!q; if (q) { const b = q.rest ? Math.sin(time * 4) * 3 : 0; fruitM.scale.set(34 * AR.fruta, 34, 1); fruitM.position.set(q.x, Y(q.y) + b, 6); fruitM.rotation.z = q.rest ? 0 : time * 8;
      fruitG.position.set(q.x, Y(q.y) + b, 5); const s = 80 + Math.sin(time * 5) * 8; fruitG.scale.set(s, s, 1); } }
    // onda do latido: três anéis saindo da boca
    roarT += rdt; roarM.forEach((r, k) => { const t = roarT - k * 0.12; r.visible = t > 0 && t < 0.7; if (!r.visible) return; const s = 40 + t * 900; r.scale.set(s, s, 1); r.position.set(roarAt.x, Y(roarAt.y), 8); r.material.opacity = 0.7 * (1 - t / 0.7); });
    foxStars.forEach((s, k) => { s.visible = (st === 'hurt' || st === 'bonk') && m.visible; if (s.visible) { const a = time * 6 + k * 2.1; s.position.set(x + Math.cos(a) * 34, y + 160 + Math.sin(a) * 8, 4 + Math.sin(a)); s.rotation.z = a; } });
  }
  // fase 3: o Corvo-Borrão. Voa (asas abertas batendo), mira gritando antes de soltar cada tubo, mergulha de bico para baixo,
  // bica o chão (brilho dourado = hora de pular nas costas), fica tonto quando apanha. No último coração, vermelho de raiva.
  if (VG) { const g = S.fox, m = foxM, st = g.state, x = g.x + g.w / 2;
    // Corvo-Borrão, como os outros chefões: cada movimento é um vídeo curto (Veo 3.1 Lite, Google Flow) cortado em quadros:
    // voando (bate as asas no lugar), bicando, tonto e grasnando. Só o mergulho e o pouso parado usam a arte parada.
    // (antes eram só poses paradas trocadas umas pelas outras, com o corpo balançando por código: ficava duro)
    const cs = m.userData.cs || (m.userData.cs = { rot: 0, fl: 0, st: '', land: 0, face: g.dir || 1, py: g.y, vy: 0 });
    // (27/11) a velocidade vertical de verdade (subindo, ondulando, mergulhando), para inclinar o bico
    cs.vy += ((live > 0 ? (g.y - cs.py) / live : 0) - cs.vy) * Math.min(1, live * 8); cs.py = g.y;
    if (cs.st !== st) { if (st === 'peck' || (st === 'perch' && cs.st)) cs.land = 0.24; cs.prev = cs.st; cs.st = st; cs.t0 = time; }
    const noEstado = time - (cs.t0 || 0);
    cs.land = Math.max(0, cs.land - live);
    const airborne = st === 'rise' || st === 'fly' || st === 'flee' || st === 'aim';
    if (airborne) cs.fl += live * (st === 'rise' || st === 'flee' ? 1.35 : st === 'aim' ? 1.2 : 1); // relógio do bater de asas (mais rápido subindo e fugindo)
    let n = 'guara-anda', h = 200, y = Y(g.y + g.h) - 4, sy = 1, rot = 0, A = null, at = time, fpsA = 24, flipA = null, revA = false;
    // (27/11) NADA de efeito de papel: a imagem do corvo nunca é achatada, esticada, girada nem espelhada de uma vez.
    // Todo movimento vem dos vídeos do Flow. Para trocar de lado ele SEMPRE faz a virada filmada (cs.vis é o lado que está desenhado).
    const dir = g.dir || 1, lf = dir < 0 ? 1 : -1;
    if (cs.vis === undefined) cs.vis = dir;
    if (st === 'hurt') { A = 'corvo-tonto'; h = 190; }
    else if (st === 'caw' || st === 'diveWind') { A = 'corvo-grasna'; h = 185; }
    else if (st === 'peck' && noEstado < 0.35 && ANIM['corvo-pousa']) { A = 'corvo-pousa'; h = 178; at = noEstado; fpsA = ANIM['corvo-pousa'].n / 0.35; } // (27/11) o pouso (Flow): garras para a frente e asas abertas freando, antes de bicar
    else if (st === 'peck') { A = 'corvo-bica'; h = 124;
      const k = (time * 24 / ANIM['corvo-bica'].n) % 1; if (k < 0.06 && Math.random() < 0.35) spawn({ x: x - lf * 92, y: GROUND - 6, vx: (Math.random() - 0.5) * 140, vy: -90 - Math.random() * 90, g: 600, life: 0.5, r: 3, color: Math.random() < 0.5 ? 0xffd23f : 0x5a7cff, hard: true }); }
    else if (st === 'dive') { A = 'corvo-mergulha'; h = 178; at = noEstado; fpsA = ANIM['corvo-mergulha'].n / 0.5; } // (27/11) o mergulho de verdade (Flow): bate as asas uma vez, recolhe e aponta o bico para baixo
    else if (airborne) { A = 'corvo-voa'; h = 178; at = cs.fl;
      // (27/11) a decolagem: o pouso de trás para a frente (garras saindo do chão, asas abrindo), nos primeiros 0,45 s da subida
      if (st === 'rise' && noEstado < 0.45 && ANIM['corvo-pousa'] && cs.prev !== 'fly') { A = 'corvo-pousa'; at = noEstado; fpsA = ANIM['corvo-pousa'].n / 0.45; revA = true; }
    }
    // a virada filmada: no ar (ou se preparando para o mergulho), quando o lado desenhado não é o lado para onde ele vai.
    // Em terra ele não troca de lado (o jogo só muda a direção dele no ar). A decolagem termina antes de a virada começar.
    const podeVirar = ['rise', 'fly', 'aim', 'diveWind', 'dive', 'flee'].includes(st) && A !== 'corvo-pousa';
    if (!cs.vira && cs.vis !== dir) { if (podeVirar) cs.vira = { t0: time, para: dir, dur: st === 'diveWind' || st === 'dive' ? 0.45 : 0.7 }; else if (!['rise'].includes(st)) cs.vis = dir; }
    if (cs.vira) { const tv = time - cs.vira.t0; if (tv >= cs.vira.dur || st === 'hurt') { cs.vis = cs.vira.para; cs.vira = null; }
      else { A = 'corvo-vira'; h = 178; at = tv; fpsA = ANIM['corvo-vira'].n / cs.vira.dur; revA = false; flipA = cs.vira.para < 0; } } // (o vídeo vai da esquerda para a direita; espelhado, da direita para a esquerda)
    const anim = !!A && playAnim(m, A, h, flipA === null ? cs.vis > 0 : flipA, at, fpsA, revA);
    if (anim) y = Y(g.y + g.h) - 4 - m.userData.foot * ((airborne || st === 'dive' || A === 'corvo-vira') && A !== 'corvo-pousa' ? 0.3 : 1); else setAnim(m, n, h, cs.vis > 0); // (decolando, as garras ainda estão no chão)
    // (27/11) o sobe-e-desce do corpo a cada batida já vem no vídeo novo do voo (Flow, Veo 3.1 Lite): os quadros não são recentrados
    // a inclinação segue o alvo devagar
    cs.rot = 0; legs(m, 0, 0);
    m.position.set(x, y, 1); m.rotation.z = cs.rot; rot = cs.rot;
    m.visible = C.FOX && !(g.hurt > 0 && Math.floor(time * 30) % 2) && (S.arena || S.cam.x > ARENA_X - W - 200) && g.x < C.LEVEL_END + 400 && g.y > -700;
    if (g.red) m.material.color.setRGB(1.6, 0.8, 0.74); else m.material.color.setRGB(1.32, 1.2, 1.1);
    { const r = crowRedM; r.visible = m.visible && g.red; if (r.visible) { r.geometry = m.geometry; r.material.uniforms.map.value = m.material.map; r.material.uniforms.rep.value.copy(m.material.map.repeat); r.material.uniforms.off.value.copy(m.material.map.offset); r.material.uniforms.op.value = 0.42 + 0.14 * Math.sin(time * 9);
      r.position.set(x, y, 1.6); r.scale.copy(m.scale); r.rotation.z = rot; } }
    const yes = st === 'peck' && m.visible; foxGlow.material.opacity += ((yes ? 0.55 + 0.2 * Math.sin(time * 8) : 0) - foxGlow.material.opacity) * Math.min(1, live * 10);
    foxGlow.position.set(x, y + 70, 0.5); foxGlow.scale.set(220, 140, 1); foxGlow.visible = m.visible;
    const warn = false; foxWarn.material.opacity += ((warn ? 0.6 + 0.3 * Math.sin(time * 20) : 0) - foxWarn.material.opacity) * Math.min(1, live * 12); // (o corvo não tem mais a bola vermelha borrada atrás dele, nem com raiva nem mirando: parecia defeito. O aviso é o alvo no chão e o grito
    foxWarn.position.set(x, y + 60, 0.4); foxWarn.scale.set(260, 180, 1); foxWarn.visible = m.visible;
    const mk = st === 'aim' || st === 'diveWind' || st === 'dive'; foxMark.material.opacity += ((mk ? 0.7 + 0.2 * Math.sin(time * 18) : 0) - foxMark.material.opacity) * Math.min(1, live * 10);
    foxMark.position.set(g.tx, Y(GROUND) + 22, 6); foxMark.scale.set(st === 'aim' ? 110 : 200, st === 'aim' ? 36 : 56, 1); foxMark.visible = foxMark.material.opacity > 0.01;
    foxStars.forEach((s, k) => { s.visible = st === 'hurt' && m.visible; if (s.visible) { const a = time * 6 + k * 2.1; s.position.set(x + Math.cos(a) * 34, y + 170 + Math.sin(a) * 8, 4 + Math.sin(a)); s.rotation.z = a; } });
    // tubos de tinta caindo (cada um com a marca de onde vai cair) e as manchas que eles deixam
    tubeM.forEach((q, i) => { const t = S.tubes[i], mk2 = tubeMarkM[i]; q.visible = mk2.visible = !!t; if (!t) return;
      q.material.color.setHex(TUBE_TINT[t.c]); q.position.set(t.x, Y(t.y), 7); q.scale.set(74 * AR.tubo, 74, 1); q.rotation.z = t.rot;
      mk2.position.set(t.tx, Y(GROUND) + 22, 6); mk2.scale.set(110, 36, 1); mk2.material.opacity = 0.6 + 0.25 * Math.sin(time * 18); });
    splatM.forEach((q, i) => { const s = S.splats[i]; q.visible = !!s; if (!s) return; const k = Math.min(1, s.t / 0.12);
      q.material.color.setHex(SPLAT_TINT[s.c]); q.position.set(s.x, Y(GROUND) + 12, 6.5); q.scale.set(120 * (0.5 + 0.5 * k), 120 / 2.4379 * (0.5 + 0.5 * k), 1); /* (27/11) a altura segue a proporção do respingo pintado */ q.material.opacity = Math.min(1, (1.4 - s.t) * 2); });
    // o pincel caindo e o Van Gogh
    { const b = S.brush; brushM.visible = brushG.visible = !!b; if (b) { brushM.position.set(b.x, Y(b.y) + (b.rest ? 6 + Math.sin(time * 5) * 3 : 0), 7); brushM.rotation.z = b.rest ? 0.9 : b.rot; brushM.scale.set(84 * AR.pincel, 84, 1);
      brushG.position.set(b.x, Y(b.y) + 8, 6); const s = 110 + Math.sin(time * 6) * 10; brushG.scale.set(s, s, 1); } }
    { const v = S.vg; vgM.visible = !!v; if (v) { const happy = v.mood === 'happy', run = v.mood === 'run';
      // correndo: passadas rápidas (sobe e desce curto) e o corpo inclinado para a frente; feliz: pulinhos de comemoração
      const hop = happy ? Math.abs(Math.sin(v.t * 6.5)) * 30 : run ? Math.abs(Math.sin(v.t * 15)) * 12 : 0;
      setAnim(vgM, happy || run ? 'vangogh-feliz' : 'vangogh-triste', happy || run ? 182 : 170, v.face > 0); const br = happy || run ? 1 : 1 + Math.sin(time * 2) * 0.012; vgM.scale.y *= br;
      vgM.position.set(v.x, hop, run ? 4 : -30); vgM.rotation.z = run ? -v.face * 0.12 + Math.sin(v.t * 15) * 0.04 : happy ? Math.sin(v.t * 6.5) * 0.05 : Math.sin(time * 0.9) * 0.015; } }
  }
  // galinheiro: as galinhas espiam pela tela até o lobo-guará fugir
  // galinhas correndo: pulinhos, asas batendo e penas voando
  runnerM.forEach((m, i) => { const r = S.runners[i]; m.visible = !!r; if (!r) return;
    const rAnim = !VG && playAnim(m, 'galinha-foge', 72, r.vx > 0, r.t * 1.2); if (!rAnim) { setAnim(m, VG ? 'corvo-voa' : 'galinha', VG ? 80 : 72, r.vx > 0); const f = Math.sin(r.t * 32); m.scale.y *= 1 + f * 0.06; m.scale.x *= 1 - f * 0.04; }
    m.position.set(r.x + r.w / 2, Y(r.y + r.h) - 2, 2); m.rotation.z = Math.sin(r.t * 24) * 0.12 + (r.vx < 0 ? -0.08 : 0.08);
    if (rAnim) { m.position.y -= m.userData.foot; m.rotation.z = r.air ? -Math.sign(r.vx) * Math.max(-0.35, Math.min(0.35, r.jv / 2500)) : 0; legs(m, 0, 0); } else legs(m, r.t * 24, 0.14, { f: -1, tailX: Math.sin(r.t * 20) * 0.04, tailY: 0, headX: 0.04, headY: 0, breathe: 0, shear: r.vx < 0 ? 0.05 : -0.05 }); // no pulo do buraco: bico para cima subindo, para baixo caindo
    if (Math.random() < live * 7) spawn({ x: r.x + r.w / 2, y: r.y + 10, vx: -r.vx * 0.2 + (Math.random() - 0.5) * 80, vy: -50 - Math.random() * 70, g: 110, life: 0.9, r: 2.5 + Math.random() * 2, color: Math.random() < 0.6 ? 0xfff2dc : 0xc8864a, hard: true });
    if (Math.random() < live * 10 && r.y > GROUND - 60) spawn({ x: r.x + r.w / 2, y: GROUND - 3, vx: -r.vx * 0.1, vy: -20, g: -30, life: 0.5, r: 3, grow: 6, color: 0xffd9a0 }); });
  // aviso da debandada: poeira levantando na beirada direita da tela
  // a debandada avisa com poeira de terra subindo na borda da tela (antes era um clarão branco estourado)
  if (S.warn && Math.random() < live * 30) spawn({ x: S.cam.x + W - 10 + Math.random() * 40, y: GROUND - 4 - Math.random() * 16, vx: -60 - Math.random() * 80, vy: -30 - Math.random() * 60, g: -30, life: 0.7, r: 3 + Math.random() * 3, grow: 4, color: 0xa06a3a });
  if (perchR && S.perch) { const q = S.perch, m = perchR.m, flip = (S.player.x + 27) > q.x;
    if (q.st === 'caiu') { setAnim(m, 'corvo-voa', 70, true); m.rotation.z = -0.6; m.position.set(q.x, Y(q.y + 44), 0); m.visible = q.y < H + 200; perchR.w.material.opacity = 0; }
    else { setAnim(m, 'galinha', 64, flip); m.position.set(q.x, Y(C.PERCH.y) - 2, 0); m.rotation.z = q.st === 'mira' ? Math.sin(time * 30) * 0.1 : 0; m.visible = true;
      perchR.w.material.opacity = q.st === 'mira' ? 0.8 + 0.3 * Math.sin(time * 20) : 0; perchR.w.position.set(q.x, Y(C.PERCH.y) + 30, 2); perchR.w.scale.set(130, 100, 1); } }
  // pombos
  S.enemies.forEach((e, i) => {
    const m = pigeonM[i], fr = ARR && e.alive && e.scared;
    const eAnim = e.alive && !e.swoop && playAnim(m, ARR ? (fr ? 'galinha-foge' : 'galinha-anda') : 'pombo-anda', ARR ? 72 : 64, e.dir > 0, e.t * (fr ? 1.3 : 1) + i * 0.41);
    if (!eAnim) { if (VG) setAnim(m, e.alive ? 'galinha' : 'corvo-voa', e.alive ? 64 : 76, e.dir > 0); else if (ARR) setAnim(m, 'galinha', 72, e.dir > 0); else setAnim(m, 'pigeon', 64, e.dir > 0, e.alive ? Math.floor(e.t * 7) : 1, 4); }
    if (fr) { const f = Math.sin(e.t * 30); m.scale.y *= 1 + f * 0.06; m.scale.x *= 1 - f * 0.04; // bate as asas, arrepiada
      if (Math.random() < live * 9) spawn({ x: e.x + e.w / 2 + (Math.random() - 0.5) * 40, y: e.y + 10 + Math.random() * 20, vx: (Math.random() - 0.5) * 120, vy: -60 - Math.random() * 80, g: 120, life: 0.9, r: 2.5 + Math.random() * 2, color: Math.random() < 0.6 ? 0xfff2dc : 0xc8864a, hard: true }); }
    m.position.set(e.x + e.w / 2, Y(e.y + e.h) - 2 + (eAnim ? -m.userData.foot : e.alive ? Math.abs(Math.sin(e.t * 12)) * 3 : 0), 0);
    m.rotation.z = eAnim || (VG && !e.alive) ? 0 : e.alive ? (ARR ? Math.sin(e.t * (fr ? 22 : 9)) * (fr ? 0.12 : 0.06) : 0) : Math.PI; m.visible = e.y < H + 200; m.castShadow = e.alive; // a galinha gingando de um lado para o outro
    // perigo à vista: um halo rosado que pulsa atrás de cada pombo, mais forte quando o Timtim chega perto
    { const w = m.userData.warn, near = Math.max(0, 1 - Math.abs(tx - m.position.x) / 420), s = 120 + Math.sin(time * 6 + i) * 14 + near * 30;
      w.visible = e.alive && m.visible; w.position.set(m.position.x, m.position.y + 30, 2); w.scale.set(s * 1.25, s, 1); w.material.opacity = ARR ? 0.18 + near * 0.3 + Math.sin(time * 6 + i) * 0.06 : 0.75 + near * 0.25 + Math.sin(time * 6 + i) * 0.15; }
    if (e.choca) { const st = e.st, w = m.userData.warn, cx = e.x + e.w / 2; legs(m, 0, 0);
      const an = (st === 'pulo' || st === 'ninho') && playAnim(m, 'galinha-foge', 86, e.dir > 0, e.t * 1.4); if (!an) setAnim(m, 'galinha', 86, e.dir > 0);
      m.position.set(cx, Y(e.y + e.h) - 2 - (an ? m.userData.foot : 0), 0); m.rotation.z = 0; m.visible = st !== 'longe';
      if (st === 'aviso') { const f = Math.sin(time * 40); m.scale.x *= 1.14 + f * 0.05; m.scale.y *= 1.14 - f * 0.05; m.rotation.z = Math.sin(time * 26) * 0.08; } // arrepiada
      else if (st === 'pulo') m.rotation.z = -e.dir * Math.max(-0.35, Math.min(0.35, e.vy / 2000));
      else if (st === 'cansada') { m.scale.y *= 1 + Math.sin(time * 14) * 0.05; m.rotation.z = Math.sin(time * 7) * 0.05; } // ofegante
      w.visible = m.visible && (st === 'aviso' || st === 'pulo'); w.material.opacity = st === 'aviso' ? 0.9 + Math.sin(time * 20) * 0.3 : 0.5; w.position.set(cx, m.position.y + 34, 2); w.scale.set(170, 130, 1);
      const mk = st === 'pulo'; chocaMark.material.opacity += ((mk ? 0.75 + 0.2 * Math.sin(time * 18) : 0) - chocaMark.material.opacity) * Math.min(1, live * 12);
      chocaMark.position.set(e.tx, Y(GROUND) + 18, 6); chocaMark.scale.set(110, 34, 1);
      const gd = st === 'cansada'; chocaGold.material.opacity += ((gd ? 0.5 + 0.2 * Math.sin(time * 8) : 0) - chocaGold.material.opacity) * Math.min(1, live * 10);
      chocaGold.position.set(cx, m.position.y + 40, 0.5); chocaGold.scale.set(140, 100, 1);
      return; }
    if (e.swoop && e.alive) { // o rasante: arrepiado no aviso, inclinado de bico para baixo na descida, asas batendo
      const st = e.st, w = m.userData.warn; legs(m, 0, 0); m.position.y = Y(e.y + e.h);
      if (st === 'aviso') { const f = Math.sin(time * 40); m.scale.x *= 1.12 + f * 0.05; m.scale.y *= 1.12 - f * 0.05; m.rotation.z = Math.sin(time * 26) * 0.08; w.material.opacity = 1.6; w.scale.multiplyScalar(1.35); }
      else if (st === 'rasante' || st === 'foi') { const k = Math.min(1, (e.x0 - e.x) / 220); m.rotation.z = st === 'foi' ? -0.5 : 0.45 * (1 - k); m.scale.y *= 1 + Math.sin(time * 34) * 0.12;
        if (Math.random() < live * 40) spawn({ x: e.x + e.w, y: e.y + 12 + Math.random() * 10, vx: 80, vy: -20 + Math.random() * 40, g: 0, life: 0.35, r: 2.5, color: 0xffc8f0 }); } // rastro de vento
      return; }
    // pombo anda como pombo: a cabeça vai e volta a cada passo
    if (eAnim) legs(m, 0, 0); else legs(m, e.t * (ARR ? (fr ? 22 : 9) : 12), ARR && e.alive ? (fr ? 0.12 : 0.06) : 0, { f: -1, tailX: ARR && e.alive ? Math.sin(e.t * 9) * 0.03 : 0, tailY: e.alive ? Math.sin(e.t * 12) * 0.02 : 0,
      headX: ARR && e.alive ? Math.max(0, Math.sin(e.t * 9)) * 0.05 : 0, headY: ARR && e.alive ? -Math.max(0, Math.sin(e.t * 9)) * 0.02 : 0, breathe: 0, shear: 0 }); // a galinha bica o chão a cada passo
  });
  // itens: flutuam, giram devagar e pulsam como pequenas luzes
  S.items.forEach((it, i) => {
    const hid = it.trail && !S.revealed[it.trail], m = itemM[i]; m.visible = !it.got && !hid; const g = m.userData.glow; g.visible = m.visible;
    if (!m.visible) return;
    const ck = it.type === 'cookie', gd = it.type === 'gold', hh = ck ? 27 : gd ? 36 : it.type === 'toy' ? 40 : it.type === 'bilhete' ? 38 : it.type === 'choco' && !VG ? 36 : 54, bob = Math.sin(clock * 3 + it.x * 0.05) * 5;
    m.scale.set(hh * AR[gd ? GOLD : it.type], hh, 1); m.position.set(it.x, Y(it.y) + bob, 0);
    m.rotation.y = Math.sin(clock * 2.2 + it.x * 0.01) * (ck ? 0.75 : 0.4); m.rotation.z = Math.sin(clock * 3 + it.x) * 0.12;
    const s = (ck ? 62 : it.type === 'choco' ? 130 : it.type === 'toy' ? 150 : 104) + Math.sin(clock * 5 + it.x * 0.03) * (ck ? 8 : 12); g.scale.set(s, s, 1); g.position.set(it.x, Y(it.y) + bob, -2); g.material.opacity = ck ? 0.5 : it.type === 'choco' ? 0.7 + 0.25 * Math.sin(clock * 6 + it.x) : 0.6;
  });
  // segredos: moita falsa, caminho de cheiro e o rastro
  { const sc = S.scent;
    hedgeM.forEach((m, i) => { const inside = S.inHedge === i, hd = C.hedges[i];
      const want = inside ? 0.3 : 1; m.material.opacity += (want - m.material.opacity) * Math.min(1, rdt * 8);
      m.rotation.z = inside && Math.abs(p.vx) > 20 ? Math.sin(time * 18) * 0.015 : 0; // farfalha quando ele passa
      const lit = sc && sc.kind === 'hedge' && Math.abs(sc.x - (hd.x + hd.w / 2)) < 5 ? sc.fade * Math.min(1, sc.t * 2) : 0;
      m.userData.glow.material.opacity = lit * (0.35 + 0.15 * Math.sin(time * 6)); });
    C.trails.forEach((t, ti) => trailM[ti].forEach(q => { const on = !!S.revealed[t.id];
      q.up = on ? Math.min(1, q.up + rdt * 2.2 * (q.up > 0 || q.k === 0 || trailM[ti][q.k - 1].up > 0.5 ? 1 : 0)) : 0; // crescem uma depois da outra
      const e = Math.max(0.01, ease(q.up)), bs = q.m.userData.base; q.m.visible = q.up > 0; q.m.scale.set(bs[0] * e, bs[1] * e, 1); const fd = q.m.userData.fundura; if (fd) { fd.visible = q.m.visible; fd.scale.copy(q.m.scale); }
      q.gl.material.opacity = on ? 0.18 + 0.5 * (1 - q.up) + 0.06 * Math.sin(time * 3 + q.k) : 0;
      // antes de farejar: de vez em quando um fiapo verde no ar, uma dica de que tem algo ali
      if (!on && Math.random() < live * 0.8 && Math.abs(q.x - tx) < 700) spawn({ x: q.x + Math.random() * q.w, y: q.y - 6, vx: (Math.random() - 0.5) * 20, vy: -20, g: -10, life: 1.2, r: 2, grow: 1, color: 0x7dff6a }); }));
    const a = sc ? Math.min(1, sc.t * 3) * Math.max(0, sc.fade) : 0;
    if (a > 0) {
      const x0 = tx + p.face * 30, y0 = Y(p.y + p.h - 14); let dx = sc.x - x0, dy = Y(sc.y) - y0; const L = Math.hypot(dx, dy), lim = 760;
      if (L > lim) { dx *= lim / L; dy *= lim / L; }
      const cx = x0 + dx * 0.5, cy = y0 + dy * 0.5 + 70 + Math.min(120, Math.abs(dx) * 0.12), flow = (time * 1.4) % 1;
      scentM.forEach((m, i) => { const u = Math.min(1, ((i + flow) / SCENT_N) * Math.min(1, sc.t * 2.2)), v = 1 - u; // a fita cresce do focinho até o alvo
        const bx = v * v * x0 + 2 * v * u * cx + u * u * (x0 + dx), by = v * v * y0 + 2 * v * u * cy + u * u * (y0 + dy), wob = Math.sin(u * 14 - time * 6) * 10 * Math.sin(u * Math.PI);
        m.visible = true; m.position.set(bx, by + wob, 52 * u); const r = (i % 4 ? 16 : 26) * (0.6 + 0.4 * Math.sin(u * Math.PI)); m.scale.set(r, r, 1);
        m.material.opacity = a * (0.35 + 0.5 * Math.sin(u * Math.PI)); });
    } else scentM.forEach(m => { m.visible = false; }); }
  // lanternas de checkpoint, flora, fachos e névoa respirando
  flags.forEach((f, i) => { f.up += ((f.on ? 1 : 0) - f.up) * Math.min(1, rdt * 4); const s = 46 + f.up * 150 + (f.on ? Math.sin(time * 3 + i) * 10 : 0);
    f.halo.scale.set(s, s, 1); f.halo.material.color.set(f.on ? 0xffc27a : 0x8fb6c4); f.halo.material.opacity = 0.15 + f.up * 0.6; f.core.scale.set(22 + f.up * 14, 22 + f.up * 14, 1); f.core.material.opacity = 0.3 + f.up * 0.7; });
  for (const q of pulses) q.m.material.opacity = q.base * (0.78 + 0.22 * Math.sin(time * (q.slow ? 0.9 : 1.9) + q.ph));
  for (const q of buntings) q.m.rotation.x = Math.sin(time * 1.3 + q.ph) * 0.18; // a brisa balança as bandeirinhas
  if (ARR) {
    const off = S.fireOff > 0 ? Math.min(1, S.fireOff * 3) : 0; // o latido do lobo-guará apaga o ar quente por um instante
    for (const q of fireM) { const fl = 1 + Math.sin(time * 13 + q.ph) * 0.03 + Math.sin(time * 21 + q.ph * 2) * 0.02; q.m.scale.y = 150 * fl * (1 - off * 0.35);
      q.g.material.opacity = (0.6 + Math.sin(time * 9 + q.ph) * 0.12) * (1 - off * 0.8); q.col.material.opacity = (A2 ? 0.55 + Math.sin(time * 2.2 + q.ph) * 0.12 : 0.12 + Math.sin(time * 2.2 + q.ph) * 0.04) * (1 - off); if (A2) q.col.scale.x = C.FIRE.col * 3.4 * (1 + Math.sin(time * 1.7 + q.ph) * 0.06); // (2.1) a fumaça quente bem visível: mostra onde dá para subir
      if (off && Math.random() < live * 10 && Math.abs(q.f.x - fxS) < 900) spawn({ x: q.f.x + (Math.random() - 0.5) * 40, y: GROUND - 80, vx: (Math.random() - 0.5) * 30, vy: -50 - Math.random() * 40, g: -10, life: 1.4, r: 6, grow: 14, color: 0x8a7a6a });
      if (Math.random() < live * 22 && Math.abs(q.f.x - fxS) < 900) spawn({ x: q.f.x + (Math.random() - 0.5) * 50, y: GROUND - 70, vx: (Math.random() - 0.5) * 40, vy: -160 - Math.random() * 220, g: -30, life: 1.4 + Math.random(), r: 1.6 + Math.random() * 1.6, color: Math.random() < 0.5 ? 0xffb050 : 0xffe08a, z: 14 }); }
    const near = fireM.slice().sort((a, b) => Math.abs(a.f.x - fxS) - Math.abs(b.f.x - fxS));
    fireLights.forEach((l, i) => { const q = near[i]; if (!q) return; l.position.set(q.f.x, 90, 60); l.intensity = 1.4 + Math.sin(time * 11 + i) * 0.25; });
    const bt = TT.beatClock ? TT.beatClock() : clock, beat = Math.pow(1 - (bt * C.BPM / 60) % 1, 3); // um pulso por tempo da trilha (97,98 BPM)
    if (R.tub) { const q = R.tub, on = !!S.revealed.pescaria; q.peixes.forEach((f, k) => { const a = time * (0.9 + k * 0.3) + k * 2.1; f.visible = !on; f.position.set(q.t.x + Math.cos(a) * q.t.w * 0.3, Y(GROUND) + 39, 24 + Math.sin(a) * q.t.w * 0.2); f.rotation.y = -a; });
      q.tg.material.opacity = on ? 0.08 : 0.2 + 0.08 * Math.sin(time * 3); }
    if (R.hoop) { const q = R.hoop, on = !!S.revealed.argola; q.gr.rotation.z = Math.sin(time * 1.1) * 0.08; q.gr.rotation.y = Math.sin(time * 0.7) * 0.3; q.hg.material.opacity = on ? 0.12 : 0.28 + 0.12 * beat; }
    if (scareR && S.scare) { const sc = S.scare, k = sc.hit ? Math.min(1, sc.t / 0.5) : 0; scareR.m.rotation.z = sc.hit ? -1.35 * k * k : Math.sin(time * 18) * 0.12 * sc.wob;
      scareR.g.material.opacity = sc.hit ? 0 : 0.18 + 0.1 * Math.sin(time * 3); }
    for (const q of lanterns) { const a = Math.sin(time * 0.9 + q.ph) * 0.06; q.m.rotation.z = a; q.g.position.x = q.x + Math.sin(a) * q.h * 0.78; }
    for (const q of moverM) { const s = q.s; if (q.m.userData.peneira) q.m.position.set(s.x + s.w / 2, Y(s.y) - q.m.userData.peneira * 0.64, 0); else q.m.position.set(s.x + s.w / 2, Y(s.y) - 8, 0); q.b.position.set(s.x + s.w / 2, Y(s.y) - 12, 30); q.b.rotation.x = Math.sin(time * 2.6 + s.x) * 0.25 + beat * 0.2; q.b.children.forEach((f, k) => { f.rotation.z = Math.sin(time * 3 + k + s.x * 0.01) * 0.18; });
      q.g.position.set(s.x + s.w / 2, Y(s.y) + 2, 34); q.g.material.opacity = 0.14 + beat * 0.18; q.m.rotation.z = Math.sin(Math.PI * 2 * bt / s.mover.per + s.mover.ph) * 0.03; }
  }

  if (VG) { const off = S.fireOff > 0 ? Math.min(1, S.fireOff * 3) : 0;
    for (const q of VGR.swirls) { q.a -= (q.s.d || 1) * live * 2.6; q.m.rotation.z = q.a; const on = 1 - off * 0.8; q.m.material.opacity = 0.95 * on; q.g.material.opacity = (0.26 + Math.sin(time * 3 + q.s.x) * 0.08) * on;
      if (q.ring) { const rk = 1 + 0.06 * Math.sin(time * 4 + q.s.x); q.ring.scale.set(q.s.r * 1.25 * rk, q.s.r * 1.25 * rk, 1); q.ring.material.opacity = (0.55 + 0.3 * Math.sin(time * 4 + q.s.x)) * on; }
      const k = 1 + Math.sin(time * 2.2 + q.s.x) * 0.04; q.m.scale.set(q.s.r * 2.7 * k * (q.s.d || 1), q.s.r * 2.7 * k, 1);
      if (Math.random() < live * 6 * on && Math.abs(q.s.x - fxS) < 900) { const a = Math.random() * 6.3, rr = q.s.r * 1.1; spawn({ x: q.s.x + Math.cos(a) * rr, y: q.s.y + Math.sin(a) * rr, vx: -Math.sin(a) * 60 * (q.s.d || 1), vy: Math.cos(a) * 60 * (q.s.d || 1), g: 0, life: 0.8, r: 2.4, color: Math.random() < 0.6 ? 0xffd860 : 0xfff0b0 }); } }
    for (const q of VGR.blinks) { const on = TT.blinkOn(q.b), ph = ((S.clock + q.b.ph) % q.b.per) / q.b.per, warn = on && ph > 0.5; // pisca antes de apagar
      q.k += ((on ? 1 : 0.18) - q.k) * Math.min(1, rdt * 10); const fl = warn ? 0.55 + 0.45 * Math.abs(Math.sin(time * 18)) : 1;
      q.m.material.opacity = q.k * fl; q.g.material.opacity = 0.5 * q.k * fl; const sc = q.b.w * 1.25 * (0.9 + 0.1 * q.k); q.m.scale.set(sc, sc, 1); q.m.rotation.z += live * 0.3; }
    for (const q of VGR.movers) { const s = q.s, cx = s.x + s.w / 2, sw = Math.sin(time * 1.3 + s.x) * 0.02;
      // o caule vai sempre da cabeça até dentro do chão: quando a flor sobe e desce, é o caule que estica e encolhe
      // (antes ele tinha tamanho fixo e, com a flor no alto, ficava solto no ar: parecia flutuar)
      q.head.position.set(cx, Y(s.y) - 6, -2); q.head.rotation.z = sw; { const d = q.head.userData.fundura; if (d) { d.position.copy(q.head.position); d.rotation.copy(q.head.rotation); } } q.stem.position.set(cx, Y(s.y) - 14, -6); q.stem.rotation.z = sw * 0.3;
      q.stem.scale.y = Math.max(40, Y(s.y) - 14 - Y(GROUND) + 10); }
    for (const q of VGR.toldos) { q.bt = Math.max(0, q.bt - live); const k = Math.sin(q.bt / 0.35 * Math.PI) * 0.18; q.m.scale.y = q.hgt * (1 - k); q.m.position.y = q.base + q.hgt * k; }
    if (R.hoop) { const q = R.hoop, on = !!S.revealed.argola; q.gr.rotation.z = Math.sin(time * 1.1) * 0.06; q.gr.rotation.y = Math.sin(time * 0.7) * 0.25; q.hg.material.opacity = on ? 0.12 : 0.3 + 0.1 * Math.sin(time * 4); }
  }
  for (const q of ropes) q.m.rotation.z = Math.sin(time * 0.9 + q.ph) * 0.004;
  for (const q of shafts) { q.m.material.opacity = q.op * (0.55 + 0.45 * Math.sin(time * 0.35 + q.ph)); q.m.rotation.z = q.rot + Math.sin(time * 0.21 + q.ph * 1.7) * 0.022; } // (2.0) os fachos de luz oscilam devagar, como luz passando por copas que se mexem
  for (const q of mists) { q.m.material.opacity = q.op * (0.85 + 0.15 * Math.sin(time * 0.25 + q.i * 2)); q.m.position.x = 5000 + Math.sin(time * 0.05 + q.i) * 120; }

  updateRims();
  // partículas
  if (confettiT > 0) { confettiT -= rdt; for (let k = 0; k < 2; k++) spawn({ x: S.cam.x + Math.random() * W, y: -20, vx: (Math.random() - 0.5) * 120, vy: 60 + Math.random() * 120, g: 60, life: 3.2, r: 3 + Math.random() * 3,
    color: [0x8fe9ff, 0xffd98a, 0x7dffd0, 0xff9fc0, 0xa98bff][Math.floor(Math.random() * 5)], hard: true }); }
  for (let i = parts.length - 1; i >= 0; i--) { const q = parts[i]; q.life -= live; if (q.life <= 0) { parts.splice(i, 1); continue; }
    q.vy += q.g * live; q.x += q.vx * live; q.y += q.vy * live; q.r = Math.max(0.5, q.r + q.grow * live); }
  for (let i = 0; i < POOL; i++) { const m = pmesh[i], q = parts[i]; m.visible = !!q; if (!q) continue;
    m.position.set(q.x, Y(q.y), q.z); m.scale.set(q.r * 3.2, q.r * 3.2, 1); m.material.color.set(q.color); m.material.opacity = Math.min(1, q.life * (q.hard ? 3 : 1.8)); }

  // câmera: segue, olha à frente, treme com o impacto, e aproxima nas cenas
  const cx = S.cam.x + W / 2, up = -S.cam.y;
  let zt = 1, fx = cx, fy = LOOK_Y + up * 0.9;
  if (S.cine && S.cine.type === 'boss') { const t = S.cine.t, k = ease(Math.min(1, t / 0.7)) * (1 - ease(Math.max(0, Math.min(1, (t - 2.8) / 0.6))));
    zt = 1 + 0.34 * k; fx = cx + (ARENA_X + 760 - cx) * k; fy = LOOK_Y - 95 * k; }
  else if (S.cine && S.cine.type === 'steal') { const t = S.cine.t, k = ease(Math.min(1, t / 0.8)) * (1 - ease(Math.max(0, Math.min(1, (t - 3.8) / 0.8))));
    zt = 1 + 0.16 * k; fx = cx + (p.x + p.w / 2 + 170 - cx) * k; fy = LOOK_Y - 40 * k; }
  else if (S.cine && S.cine.type === 'fox') { const t = S.cine.t, k = ease(Math.min(1, t / 0.7)) * (1 - ease(Math.max(0, Math.min(1, (t - 2.6) / 0.6))));
    zt = 1 + 0.32 * k; fx = cx + (S.fox.x + S.fox.w / 2 - 80 - cx) * k; fy = LOOK_Y - 80 * k; }
  else if (S.cine && S.cine.type === 'arraial') { const t = S.cine.t, k = ease(Math.min(1, t / 0.6)) * (1 - ease(Math.max(0, Math.min(1, (t - 2.9) / 0.7))));
    zt = 1 + 0.12 * k; fx = cx + (p.x + p.w / 2 + 120 - cx) * k; fy = LOOK_Y - 30 * k; }
  else if (S.mode === 'winning' || S.mode === 'win') { zt = 1.2; fx = cx + (p.x + p.w / 2 - cx) * 0.6; fy = LOOK_Y - 60; }
  // (2.0) câmera de cinema: parado, ela chega mais perto bem devagar (um momento para olhar a paisagem); planando ou no turbo,
  // ela abre para mostrar o caminho; e cada pouso dá um pequeno "peso" na imagem.
  const livre = !S.cine && S.mode === 'play';
  idleT = livre && p.onGround && !moving ? idleT + rdt : 0;
  if (livre) zt = 1 + 0.05 * ease(Math.max(0, Math.min(1, (idleT - 2) / 3))) - (S.arena ? 0 : p.gliding ? 0.04 : fast ? 0.03 : 0);
  kickV += (-kick * 190 - kickV * 15) * Math.min(rdt, 0.03); kick += kickV * Math.min(rdt, 0.03);
  const kk = Math.min(1, rdt * (livre ? (zt > R.zoom ? 0.9 : 2.2) : 4));
  // depois de uma cena a câmera ainda desliza um instante até o lugar do jogo (antes dava um pulo: o lobo-guará parecia sumir e reaparecer)
  if (S.cine || S.mode !== 'play') camSettle = 0.9; else camSettle = Math.max(0, camSettle - rdt);
  const ks = camSettle > 0 ? Math.min(1, rdt * (4 + (0.9 - camSettle) * 10)) : 1;
  R.zoom += (zt - R.zoom) * kk; fxS += (fx - fxS) * ks; fyS += (fy - fyS) * ks;
  const tr = S.trauma * S.trauma * (TT.calmo ? 0.2 : 1), sx = tr * 16 * Math.sin(time * 71), sy = tr * 11 * Math.sin(time * 93 + 1); // "menos tremor": 20% do tremor
  camera.position.set(fxS + sx + Math.sin(time * 0.6) * 1.5, CAM_Y + (fyS - LOOK_Y) - DESCE + sy + kick + Math.sin(time * 0.8) * 1.2, CAM_D);
  camera.lookAt(fxS + sx, fyS - DESCE + sy + kick, 0); camera.rotation.z += tr * 0.025 * Math.sin(time * 57);
  camera.zoom = R.zoom; camera.updateProjectionMatrix();
  sun.target.position.set(fxS, 0, 0); sun.position.set(fxS + 250, 820, 380); sun.target.updateMatrixWorld();
  sky.position.set(camera.position.x, camera.position.y + 30, -3000); // o céu está no infinito: acompanha a câmera
  for (const f of flies) { const fxw = ((f.x - fxS * 0.9 + time * 12 * f.sp) % 1500 + 1500) % 1500 - 750;
    f.m.position.set(fxS + fxw + Math.sin(time * f.sp + f.ph) * 26, f.y + Math.sin(time * f.sp * 0.7 + f.ph * 2) * 34, f.z);
    const tw = Math.max(0, Math.sin(time * f.sp * 1.6 + f.ph)); f.m.scale.set(f.s * (0.6 + tw), f.s * (0.6 + tw), 1); f.m.material.opacity = 0.15 + tw * 0.75; }

  // (2.0) vento e a passagem do Timtim pela vegetação
  WIND.t.value = time; { const h = WIND.hero.value, f = p.onGround ? Math.min(1, 0.25 + Math.abs(p.vx) / 260) : 0; h.set(tx, ty, h.z + (f - h.z) * Math.min(1, rdt * 7), 0); }
  // (2.0) luz de contorno: a direção da luz vira um deslocamento na imagem de cada personagem (conta o espelhamento e o quadro da animação)
  for (const m of rimSprites) { if (!m.visible) continue; const mp = m.material.map, u = m.material.userData.rim, sx = m.scale.x, sy = m.scale.y || 1; if (!mp || !sx) continue;
    u.dir.value.set(RIM_DIR[0] * 2.6 / sx * mp.repeat.x, RIM_DIR[1] * 2.6 / sy * mp.repeat.y); }
  // (2.0) folhas, brasas e pinceladas: caem (ou sobem), rodopiam, e fogem do Timtim quando ele passa
  { const rich = R.quality > 0, hy = ty + 36, hv = Math.min(1, Math.abs(p.vx) / 240 + Math.abs(p.vy) / 500);
    DRIFT.forEach((d, i) => { d.m.visible = rich || i % 2 === 0; if (!d.m.visible) return;
      d.y += (d.ember ? 34 : -24) * d.sp * live; d.x += (-16 * d.sp + Math.sin(time * 0.7 * d.sp + d.ph) * 22) * live + d.px * live; d.y += d.py * live;
      d.px *= Math.max(0, 1 - live * 2.2); d.py *= Math.max(0, 1 - live * 2.2);
      if (d.y < -12) { d.y = 540; d.px = d.py = 0; } else if (d.y > 560) { d.y = d.ember ? 6 : 540; d.px = d.py = 0; }
      if (d.x < fxS - 900) d.x += 1800; else if (d.x > fxS + 900) d.x -= 1800;
      const dx = d.x - tx, dy = d.y - hy, dd = Math.hypot(dx, dy);
      if (dd < 92 && Math.abs(d.z) < 150 && hv > 0.15) { const k = (92 - dd) * 9 * hv * live; d.px += dx / (dd + 1) * k * 9 + p.vx * 0.012 * k; d.py += dy / (dd + 1) * k * 7 + 3 * k; }
      const fl = Math.sin(time * 2.1 * d.sp + d.ph);
      d.m.position.set(d.x, d.y, d.z); d.m.rotation.z = d.ph + time * 0.9 * d.sp + fl * 0.6;
      if (d.ember) { const tw = 0.6 + 0.4 * Math.sin(time * 5 * d.sp + d.ph); d.m.scale.set(d.s * tw, d.s * tw, 1); d.m.material.opacity = 0.35 + 0.55 * tw * Math.max(0, 1 - d.y / 520); }
      else d.m.scale.set(d.s * 1.5, d.s * (0.25 + 0.75 * Math.abs(fl)), 1); });
    for (const b of BOKEH) { b.m.visible = rich; if (!rich) continue; const bx = ((b.x - fxS * 0.35 + time * 7 * b.sp) % 900 + 900) % 900 - 450;
      b.m.position.set(fxS + bx * 0.62, b.y + Math.sin(time * 0.3 * b.sp + b.ph) * 26, b.z); const s = b.s * (0.85 + 0.15 * Math.sin(time * 0.5 + b.ph)); b.m.scale.set(s, s, 1);
      b.m.material.opacity = 0.035 + 0.035 * (0.5 + 0.5 * Math.sin(time * 0.6 * b.sp + b.ph * 2)); } }

  dayLight(fxS);
  R.flash = Math.max(0, R.flash - rdt * 2.2);
  if (GL2 && R.quality > 0) {
    renderer.setRenderTarget(rt); renderer.render(scene, camera);
    brightMat.uniforms.t.value = rt.texture; brightMat.uniforms.px.value.set(1 / rt.width, 1 / rt.height); pass(brightMat, rtA);
    for (let i = 1; i <= 2; i++) { // dois passes de desfoque, o segundo mais largo: halos macios
      blurMat.uniforms.t.value = rtA.texture; blurMat.uniforms.dir.value.set(i * 1.6 / rtA.width, 0); pass(blurMat, rtB);
      blurMat.uniforms.t.value = rtB.texture; blurMat.uniforms.dir.value.set(0, i * 1.6 / rtA.height); pass(blurMat, rtA); }
    const u = compMat.uniforms; u.tScene.value = rt.texture; u.tDepth.value = rt.depthTexture; u.tBloom.value = rtA.texture;
    { const hs = R.toScreen(S.player.x + S.player.w / 2, S.player.y + S.player.h / 2); u.hero.value.x += (hs.x - u.hero.value.x) * Math.min(1, rdt * 6); u.hero.value.y += (1 - hs.y - u.hero.value.y) * Math.min(1, rdt * 6); }
    u.time.value = time % 100; u.flash.value = TT.calmo ? Math.min(R.flash, 0.1) : R.flash; u.gray.value += ((S.mode === 'lose' ? 0.75 : 0) - u.gray.value) * Math.min(1, rdt * 3);
    pass(compMat, null);
  } else { renderer.setRenderTarget(null); renderer.render(scene, camera); }
};
// ---------------- a cor de cada fase ----------------
// Cada fase tem uma cor predominante e um sentimento próprio, para ficar claro que mudou de fase:
// fase 1 (o Parque) = AZUL, noite soturna de pântano; fase 2 (o Arraial) = LARANJA, festa quente iluminada por fogueiras.
// k = 1 usa a paleta azul (NIGHT_); k = 0 usa a paleta laranja (DUSK, que aqui é o Arraial).
const DAY = { x0: 1400, x1: ARENA_X - 700 };
const DUSK = { bg: new THREE.Color(0x140604), figB: new THREE.Color(0x2a160e), figF: new THREE.Color(0x4a2e20), mist: new THREE.Color(0x9a4418), shaft: new THREE.Color(0xc2722e),
  amb: new THREE.Color(0xffb27a), sun: new THREE.Color(0xffc89a), mark: new THREE.Color(0xc99a7a), bunt: new THREE.Color(0xffe2c4), shade: new THREE.Vector3(.8, .76, 1.08) };
const NIGHT_ = { bg: new THREE.Color(0x020a12), figB: new THREE.Color(0x4c7896), figF: new THREE.Color(0xa9c4d6), amb: new THREE.Color(0x6f9cc0), sun: new THREE.Color(0xa6dcff),
  mark: new THREE.Color(0xffffff), bunt: new THREE.Color(0xa8b8d4), shade: new THREE.Vector3(.80, 1.02, 1.16) };
const VGP = { bg: new THREE.Color(0x0c1430), figB: new THREE.Color(0x1c2a40), figF: new THREE.Color(0x2c3a3a), mist: new THREE.Color(0x7088c8), shaft: new THREE.Color(0xf6e08a),
  amb: new THREE.Color(0xfff2d8), sun: new THREE.Color(0xffe8b0), mark: new THREE.Color(0xffffff), bunt: new THREE.Color(0xffffff), shade: new THREE.Vector3(.96, .97, 1.04) };
if (VG) Object.assign(DUSK, VGP); // a fase 3 usa a família quente do Arraial com as cores do quadro
const tmpC = new THREE.Color();
function dayLight(cx) {
  const k = ARR ? 0 : 1; // a cor é da fase inteira: não muda ao longo do caminho
  vilaMat.uniforms.k.value = VG ? ease(Math.max(0, Math.min(1, (cx - 4300) / 1300))) : 0; // no quadro: o dia dos girassóis vira noite estrelada no terraço do café (uma passagem curta, sem as duas pinturas misturadas por muito tempo)
  if (VG) { vilaMat.uniforms.tint.value.setRGB(0.7, 0.68, 0.73); vilaMat.uniforms.hazeK.value = 0.16; vilaMat.uniforms.flow.value = 0.006; vilaMat.uniforms.t.value = time; } /* mais apagado, para o que está na frente se destacar */ else if (ARR) { vilaMat.uniforms.tint.value.setRGB(0.74, 0.6, 0.52); vilaMat.uniforms.hazeK.value = 0.32; } else vilaMat.uniforms.tint.value.setScalar(0.9); // o fundo do Arraial recua: mais escuro, para o que se mexe aparecer
  scene.background.copy(DUSK.bg).lerp(NIGHT_.bg, k);
  for (const m of figMats) m.color.copy(m.userData.plano ? DUSK.figF : DUSK.figB).lerp(m.userData.plano ? NIGHT_.figF : NIGHT_.figB, k);
  for (const q of mists) q.m.material.color.copy(DUSK.mist).lerp(q.night, k);
  for (const q of shafts) q.m.material.color.copy(DUSK.shaft).lerp(q.night, k);
  amb.color.copy(DUSK.amb).lerp(NIGHT_.amb, k); amb.intensity = 0.95 - 0.1 * k;
  sun.color.copy(DUSK.sun).lerp(NIGHT_.sun, k); sun.intensity = 0.8 - 0.2 * k;
  tmpC.copy(DUSK.mark).lerp(NIGHT_.mark, k); for (const m of landmarks) m.material.color.copy(tmpC); for (const m of dayMats) m.color.copy(tmpC);
  tmpC.copy(DUSK.bunt).lerp(NIGHT_.bunt, k); for (const q of buntings) q.m.material.color.copy(tmpC);
  compMat.uniforms.shade.value.copy(DUSK.shade).lerp(NIGHT_.shade, k);
}
// Antes, a primeira vez que cada imagem aparecia na tela ela era enviada à placa de vídeo no meio do jogo,
// e o primeiro segundo da fase engasgava (quadros de até 0,8 s). Agora isso acontece no carregamento.
async function warmUp() {
  const seen = new Set(), up = t => { if (t && t.isTexture && !seen.has(t)) { seen.add(t); renderer.initTexture(t); } };
  scene.traverse(o => { (Array.isArray(o.material) ? o.material : [o.material]).forEach(m => { if (m) { up(m.map); if (m.uniforms) for (const k in m.uniforms) up(m.uniforms[k].value); } }); });
  Object.values(TEX).forEach(up); Object.values(ANIM_TEX).forEach(up); // as animações de vídeo também sobem para a placa antes do jogo começar
  if (GL2 && renderer.initRenderTarget) [rt, rtA, rtB].forEach(t => renderer.initRenderTarget(t));
  // prepara também os efeitos de tela (brilho, desfoque e a cor final), que antes só ficavam prontos no primeiro quadro
  try { renderer.compile(quadScene, quadCam); [brightMat, blurMat, compMat].forEach(m => { quad.material = m; renderer.compile(quadScene, quadCam); }); } catch (e) { /* só uma otimização */ }
  if (!renderer.compileAsync) { renderer.compile(scene, camera); return; } // (three.js antigo)
  return Promise.race([renderer.compileAsync(scene, camera), new Promise(r => setTimeout(r, 8000))]); // no máximo 8 s esperando
}
// projeta um ponto do mundo na tela (0..1), para efeitos de interface como a íris
R.toScreen = (x, y) => { const v = new THREE.Vector3(x, Y(y), 0).project(camera); return { x: (v.x + 1) / 2, y: (1 - v.y) / 2 }; };
})();
