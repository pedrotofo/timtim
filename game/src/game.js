// Timtim e os Brinquedos Perdidos — regras do jogo (física, inimigos, chefão, fluxo). Sem nada de desenho aqui.
(() => {
'use strict';
const TT = window.TT = window.TT || {};

const TOQUE = typeof window !== 'undefined' && ('ontouchstart' in window || navigator.maxTouchPoints > 0);
const C = TT.C = {
  W: 960, H: 540, GROUND: 452, GRAV: 2300, JUMP_V: -860, RUN: 310, FAST: 440, SLOW: 175,
  LEVEL_END: 10400, ARENA_X: 9440,
  // FASE 1, O PARQUE — a fase que ensina o jogo. Cada tela (960 px) apresenta UMA coisa nova, primeiro num lugar sem perigo,
  // e só depois as coisas se misturam; a dificuldade sobe até a tela 9 e a tela 10 é o respiro antes do chefão.
  //   tela 1 (0–960)       andar e juntar biscoitos; a moita secreta para quem for curioso
  //   tela 2 (960–1920)    pular: uma plataforma baixa e o primeiro buraco, estreito, com biscoitos desenhando o salto
  //   tela 3 (1920–2880)   o primeiro pombo, sozinho, em chão plano; biscoitos em cima dele ensinam a pisar
  //   tela 4 (2880–3840)   a Zara e o presente; a primeira bandeira; plataforma e buraco de novo, para treinar
  //   tela 5 (3840–4800)   o primeiro chocolate, sozinho, com um arco de biscoitos mostrando o pulo por cima
  //   tela 6 (4800–5760)   o pulo duplo: uma coluna de biscoitos subindo até o dourado, sem perigo embaixo; depois uma laje que só ele alcança
  //   tela 7 (5760–6720)   a primeira combinação: bandeira, buraco com plataforma no meio e um pombo do outro lado
  //   tela 8 (6720–7680)   respiro: o Elvis, e o caminho de cheiro até o brinquedo escondido
  //   tela 9 (7680–8640)   a subida: dois pombos com um buraco no meio, o buraco mais largo da fase, chocolate no pouso
  //   tela 10 (8640–9440)  o ensaio: um pombo pousado na placa do parquinho dá um rasante rente ao chão (é a investida do Furtão
//                        em pequeno: aviso, depois vem rápido; pula-se por cima ou pisa-se nele); bandeira, e a arena
  // pisar num pombo vale a pena: saltam 3 biscoitos dele (ensina a pisada que derrota o chefão)
  // os buracos crescem: 150, 140, 180, 200, 230
  grounds: [[0, 1250], [1400, 2300], [3840, 2260], [6280, 1720], [8200, 260], [8690, 1710]],
  plats: [
    [960, 340, 170],                                    // tela 2: a única plataforma, baixa
    [3480, 330, 150],                                   // tela 4: treino
    [5250, 220, 160], [5520, 320, 140],                 // tela 6: a laje alta (só com o pulo duplo) e a de descer
    [6130, 320, 120],                                   // tela 7: plataforma no meio do buraco
    [7880, 320, 120], [8040, 322, 120], [8540, 280, 100], // tela 9: degraus sobre os buracos (8040 desceu de 152 para 130 px de altura em 28/11: ficava a 10 px do topo do pulo)
    [9120, 330, 160],                                   // tela 10
  ],
  checkpoints: [3300, 5800, 7720, 9000],
  // amigos chihuahuas que esperam no caminho e entregam biscoito: a Zara na tela 4, o Elvis no respiro da tela 8
  friends: [{ x: 3000, kind: 'chi-pb' }, { x: 6850, kind: 'chi-br' }], GIFT: 3,
};
const W0 = C.W;
// ---- fase 2: o Arraial ----
// As fases são escolhidas pelo endereço (index.html?fase=2): cada uma carrega só o que é dela, e a fase 1 fica intacta.
// A fase 2 ensina uma única ação nova: planar com a bandana aberta (segurar o pulo no ar). Ordem:
// palco + primeiro vão (só planando) → vão maior → fogueiras (o ar quente levanta quem plana) → quadrilha
// (tábuas de bandeirinhas que dançam no ritmo) → tudo junto, com o brinquedo perdido no alto de uma fogueira → mastro de São João.
const FASE = TT.FASE = C.FASE = (() => { const q = new URLSearchParams(location.search).get('fase'), h = (location.hash.match(/fase(\d)/) || [])[1]; return +(h || q || 1) === 3 ? 3 : +(h || q || 1) === 2 ? 2 : 1; })();
Object.assign(C, { BOSS: true, FOX: false, GLIDE: false, PREFIGHT: false, SWIRLS: [], blinks: [], fires: [], movers: [], FOXTXT: { egg: 'Ovo cozido! Agora pula na crina dele!', fruit: 'Ó a fruta-do-lobo, lobão!' }, GOAL_X: C.ARENA_X, MASTRO_X: 0, GIFT_ITEM: 'cookie', NOTES: [], TUB: null, HOOP: null, STAMPEDES: [], GLIDE_TUT: null, EGG: { time: 12, fall: 70, lift: -470 } });
if (FASE === 2) Object.assign(C, {
  BOSS: false, FOX: true, GLIDE: true, PREFIGHT: true, LEVEL_END: 7900, ARENA_X: 7900 - W0, GOAL_X: 7900 - W0 + 120, MASTRO_X: 7580, START_X: 200, BPM: 97.98,
  grounds: [[0, 1150], [1670, 700], [2910, 1590], [5880, 280], [6300, 1600]], // (2.1) o vão da tela 3 tinha 630 px: do chão, planando, o Timtim chegava 50 px antes e escorregava pela parede; agora 540
  plats: [[700, 330, 450], [2150, 322, 200], [3500, 90, 170], [4120, 140, 150]], // (2.0) saiu a tábua alta da primeira tela: o começo é só o palco
  // tábuas da quadrilha: x e y da posição de descanso, ax/ay = quanto vão e voltam, per = período (s: 4 tempos da trilha, a 97,98 BPM), ph = fase do passo
  movers: [{ x: 4580, y: 320, w: 150, ax: 100, ay: 0, per: 240 / 97.98, ph: 0 }, { x: 4950, y: 290, w: 140, ax: 0, ay: 70, per: 240 / 97.98, ph: Math.PI },
           { x: 5280, y: 320, w: 150, ax: 110, ay: 0, per: 240 / 97.98, ph: Math.PI / 2 }, { x: 5600, y: 280, w: 140, ax: 0, ay: 80, per: 240 / 97.98, ph: 0 }],
  fires: [{ x: 3410 }, { x: 4040 }, { x: 6610 }, { x: 7040 }, { x: 7810 }], // as duas últimas ficam nos cantos da arena do lobo-guará
  // brincadeiras juninas: cair dentro do tanque da pescaria solta biscoitos; atravessar a argola revela um biscoito dourado
  // aula do planar: o primeiro vão (de 1150 a 1670) só se atravessa planando; cair nele não custa coração até aprender
  GLIDE_TUT: { edge: 1150, land: 1670 },
  TUB: { x: 2120, w: 96 }, HOOP: { x: 5440, y: 130, r: 44 },
  // galinhas em debandada: quando o Timtim passa de 'at', um bando de n galinhas vem correndo da direita
  STAMPEDES: [{ at: 3120, n: 3 }, { at: 6360, n: 4 }], // (2.0) a primeira debandada vinha logo depois da aula de planar, junto com a primeira galinha: agora cada coisa tem a sua vez, e a última é a maior
  // bilhetes da turma: escondidos no arraial, cada um com uma piada canina entre os três amigos (nada de romance: são amigos)
  NOTES: [{ x: 1900, y: 300, text: 'Para o Timtim: dancei quadrilha com o meu próprio rabo e ganhei o concurso. O rabo quer revanche. Ass.: o Elvis.' },
    { x: 2700, y: 170, text: 'Para o Furtão: devolve os brinquedos ou ninguém dança quadrilha com você. Ass.: a Zara.' },
    { x: 3650, y: 20, text: 'Para a Zara: achei o melhor lugar do arraial pra enterrar osso: atrás da barraca de pamonha. Não conta pro Timtim. Ass.: o Elvis.' },
    { x: 6040, y: 300, text: 'Para o Lobo-guará: galinha não é brinquedo! Vai comer fruta-do-lobo. Ass.: todos os cães da vila.' }],
  checkpoints: [1720, 3060, 5900, 6340],
  // a Zara e o Elvis ajudam jogando ovo cozido, a comida preferida do Timtim: o primeiro, antes da quadrilha, dá o planar
  // turbinado (cai bem devagar e o ar quente sobe mais); o segundo, antes do trecho final, deixa invencível
  // (2.1) o ovo vinha antes da quadrilha e com ele dava para atravessar as tábuas inteiras planando, sem pisar em nenhuma: agora vem depois
  friends: [{ x: 4380, kind: 'chi-br', power: 'mega' }, { x: 5960, kind: 'chi-pb', power: 'egg' }], GIFT_ITEM: 'ovo',
  // (2.1) ensaio do chefão na tela 7: a galinha choca dá o bote (aviso, marca no chão, cai, cansa) e o espantalho só cai com a descida planando
  SCARE: { x: 6770, w: 54, h: 130, loot: 5 },
  hedges: [],
  trails: [{ id: 'sanfona', at: 6610, plats: [[6690, 120, 130], [6555, 10, 120]] }],
  TOY: { id: 'sanfoninha', x: 6615, y: -40 },
});
// ---- fase 3: o Quadro Encantado (dentro dos quadros do Van Gogh) ----
// Reaproveita a espinha do Arraial (planar, chefão em três rodadas) e ensina UMA ação nova: o redemoinho.
// Trechos: o Quarto (cama e cadeira, primeiro redemoinho) → os Girassóis (cabeças que sobem e descem, o vaso)
// → o Trigal com Corvos (corvos andando, revoadas) → o Terraço do Café (toldos que quicam, manchas de tinta)
// → a Noite Estrelada (estrelas que piscam, o cipreste) → o morro do Corvo-Borrão (o mesmo motor da luta do lobo-guará).
if (FASE === 3) Object.assign(C, {
  BOSS: false, FOX: true, GLIDE: true, LEVEL_END: 7900, ARENA_X: 7900 - W0, GOAL_X: 7900 - W0 + 120, MASTRO_X: 7900 - W0 + 300, START_X: 200, BPM: 84,
  // (3.1) o grande vão do trigal (2400 a 3400) só se atravessa pelo redemoinho: antes todos os vãos se passavam planando e o
  // jogador automático venceu a fase entrando num redemoinho uma vez só, por acaso. Enquanto aprende, cair ali não custa coração.
  grounds: [[0, 1300], [1500, 900], [3400, 1300], [4900, 900], [6050, 350], [6600, 1300]], // (pirueta e planar alcançam ~920 px: o vão tem 1000)
  // [x, y, largura, quica]: a cama, a cadeira e a estante do quarto; tábuas pintadas; os toldos do café quicam; as mesas
  // (a cama e a cadeira pisam na altura do cobertor e do assento desenhados; as mesas, no tampo)
  plats: [[380, 372, 230], [718, 312, 84], [1000, 150, 160], [2222, 322, 168], /* (27/11) as mesas baixas têm o tampo pintado com 184 px: a colisão cobre o tampo (168, com 8 de folga de cada lado) */
          [3750, 320, 170], [4000, 240, 150], [4296, 320, 168], [5000, 340, 200, 1], [5280, 378, 80], [5500, 340, 200, 1], [5730, 378, 80], [6126, 322, 168]],
  // cabeças de girassol que sobem e descem devagar
  movers: [{ x: 1650, y: 330, w: 120, ax: 0, ay: 50, per: 2.6, ph: 0 }, { x: 1900, y: 270, w: 120, ax: 0, ay: 60, per: 2.6, ph: 2 }, { x: 2150, y: 320, w: 120, ax: 0, ay: 50, per: 2.6, ph: 4 }],
  // redemoinhos: pegam o Timtim no ar e giram com ele; apertar o pulo solta na direção em que ele está indo (d = sentido do giro)
  // (3.1) o primeiro, no quarto, é o de treino (sem perigo embaixo); dois no grande vão; um baixo antes da arena para o ensaio do
  // corvo do girassol; e dois na arena, nos cantos, para alcançar o Corvo-Borrão voando
  SWIRLS: [{ x: 880, y: 230, r: 70, d: 1 }, { x: 2600, y: 300, r: 70, d: 1 }, { x: 3020, y: 235, r: 70, d: 1 }, { x: 4800, y: 240, r: 70, d: 1 },
           { x: 5930, y: 230, r: 70, d: 1 }, { x: 6230, y: 100, r: 64, d: -1 }, { x: 6690, y: 300, r: 70, d: 1 }], // (o morro do chefão sem redemoinhos: o Pedro preferiu a luta limpa, 27/11)
  // ensaio do chefão: um corvo pousado no alto de um girassol gigante joga tubos de tinta (marca vermelha no chão) e só cai com o
  // Timtim lançado do redemoinho caindo nas costas dele, como o Corvo-Borrão do 2º coração em diante
  PERCH: { x: 6840, y: 200, w: 56, h: 44, every: 2.4, loot: 5 },
  // estrelas que piscam: só seguram enquanto estão acesas
  blinks: [{ x: 6420, y: 260, w: 100, per: 2.4, ph: 0 }, { x: 6520, y: 180, w: 100, per: 2.4, ph: 1.2 }],
  fires: [], GLIDE_TUT: { edge: 2400, land: 3400, kind: 'swirl' }, TUB: null, HOOP: { x: 4150, y: 120, r: 46 },
  STAMPEDES: [{ at: 3600, n: 3 }, { at: 4320, n: 4 }], // revoadas de corvos rasantes
  NOTES: [{ x: 1060, y: 100, text: 'Para o Theo, o gato do museu: entramos no quadro! Se o Furtão perguntar, a gente não está aqui. Ass.: a Zara.' },
    { x: 2210, y: 240, text: 'Theo, este trigo faz cócegas na barriga. Já mordi três girassóis achando que eram biscoito. Ass.: o Elvis.' },
    { x: 4060, y: 180, text: 'Theo, o céu daqui gira mais que o Timtim correndo atrás do rabo. Ass.: a Zara (tonta).' },
    { x: 5560, y: 150, text: 'Para o Corvo-Borrão: devolve o pincel do Van Gogh! Sem ele não sai nem um girassol. Ass.: a Zara e o Elvis.' }],
  checkpoints: [1560, 3600, 4950, 6080],
  friends: [{ x: 3500, kind: 'chi-pb', power: 'egg' }, { x: 5150, kind: 'chi-br', power: 'mega' }], GIFT_ITEM: 'tubo', // (3.1) a tinta amarela vem depois do grande vão (com ela dava para atravessar só planando)
  hedges: [],
  trails: [{ id: 'girassol', at: 6200, plats: [[6260, 20, 110], [6120, -80, 110]] }],
  TOY: { id: 'girassol', x: 6175, y: -130 }, // o escondido da fase (o presente do Van Gogh, a bolinha mordedora, vem no fim)
  FOXTXT: { egg: 'Tinta amarela! Agora pula nas costas dele!', fruit: 'Ó a tampinha dourada, corvão!' },
});
C.SWIRL = { w: Math.PI * 2 / 1.3, speed: 820 }; // uma volta a cada 1,3 s; a soltura sai a 820 px/s
C.FIRE = { w: 64, h: 62, col: 64, top: -70, lift: -380 }; // a chama não machuca; a coluna de ar quente sobe até y = top
const { W, H, GROUND, GRAV, JUMP_V, RUN, FAST, LEVEL_END, ARENA_X } = C; // (já com o trecho novo e a fase escolhida)
// ---- segredos (em coordenadas finais) ----
// O faro: segurando ↓ o Timtim para e fareja, e um rastro verde de cheiro aponta o segredo mais próximo.
// - moita falsa: parece um arbusto qualquer, mas dá para entrar nela; esconde biscoitos (a primeira fica logo atrás do
//   ponto de partida, para quem farejar ou andar para a esquerda no começo).
// - caminho de cheiro: plataformas invisíveis que o faro revela. Elas levam ao brinquedo perdido da fase.
if (FASE === 1) {
  C.START_X = 250;
  C.hedges = [{ x: 0, w: 200 }];
  C.trails = [{ id: 'duck', at: 7230, plats: [[7170, 312, 110], [7300, 182, 100], [7150, 62, 130]] }]; // tela 8, o respiro
  C.TOY = { id: 'patinho', x: 7215, y: 12 }; // o brinquedo perdido do Parque, no alto do caminho de cheiro
}
C.SNIFF = { reveal: 0.35, range: 700 }; // farejando por 0,35 s revela o caminho de cheiro a até 700 px

// ---- eventos (o jogo avisa; som, tela e interface reagem) ----
const handlers = {};
TT.on = (n, f) => { (handlers[n] = handlers[n] || []).push(f); };
const emit = TT.emit = (n, d) => { (handlers[n] || []).forEach(f => f(d || {})); };

TT.input = { left: false, right: false, jump: false, jumpPressed: false, sniff: false };

function makeItems() {
  if (FASE === 2) return arraialItems();
  if (FASE === 3) return quadroItems();
  const it = [], G = GROUND - 40;
  const cookie = (x, y, trail) => it.push({ type: 'cookie', x, y, got: false, trail });
  // tela 1: andar e juntar; um arco baixo ensina a pular
  [300, 360, 420, 480].forEach(x => cookie(x, G)); [[640, 350], [690, 322], [740, 350]].forEach(([x, y]) => cookie(x, y));
  // tela 2: a plataforma e o arco do primeiro buraco
  [1005, 1045, 1085].forEach(x => cookie(x, 290)); [[1280, 345], [1325, 318], [1370, 345]].forEach(([x, y]) => cookie(x, y)); [1500, 1560, 1620].forEach(x => cookie(x, G));
  // tela 3: o pombo sozinho; os biscoitos em cima dele só saem pulando nele
  [2060, 2110].forEach(x => cookie(x, G)); [[2440, 330], [2490, 300], [2540, 330]].forEach(([x, y]) => cookie(x, y)); [2780, 2830].forEach(x => cookie(x, G));
  // tela 4: (a Zara joga três) a plataforma de treino e o segundo buraco
  [3150, 3200].forEach(x => cookie(x, G)); [3515, 3555, 3595].forEach(x => cookie(x, 280)); [[3725, 345], [3770, 318], [3815, 345]].forEach(([x, y]) => cookie(x, y));
  // tela 5: o arco por cima do primeiro chocolate mostra o pulo
  [3920, 3970].forEach(x => cookie(x, G)); [[4080, 350], [4150, 316], [4220, 350]].forEach(([x, y]) => cookie(x, y)); [4450, 4500, 4550].forEach(x => cookie(x, G));
  // tela 6: a coluna do pulo duplo (o pulo simples alcança os dois de baixo; os de cima e o dourado só com o duplo)
  [4900, 4950].forEach(x => cookie(x, G)); [G, 330, 270, 210].forEach(y => cookie(5050, y));
  [5290, 5330, 5370].forEach(x => cookie(x, 170)); [5555, 5595].forEach(x => cookie(x, 270)); [5680, 5730].forEach(x => cookie(x, G));
  // tela 7: a combinação
  [5880, 5930].forEach(x => cookie(x, G)); [6160, 6210].forEach(x => cookie(x, 270)); [6380, 6430].forEach(x => cookie(x, 330)); [6600, 6650].forEach(x => cookie(x, G));
  // tela 8: respiro (o Elvis joga três); o caminho de cheiro leva a dois biscoitos e ao brinquedo
  [6950, 7000].forEach(x => cookie(x, G)); [7450, 7500, 7550].forEach(x => cookie(x, G));
  [[7335, 130], [7375, 130]].forEach(([x, y]) => cookie(x, y, 'duck'));
  // tela 9: a subida
  [7760, 7810].forEach(x => cookie(x, G)); [7915, 7955].forEach(x => cookie(x, 270)); [8075, 8115].forEach(x => cookie(x, 272));
  [8280, 8330, 8380].forEach(x => cookie(x, 330)); [8590].forEach(x => cookie(x, 230)); [8850, 8900].forEach(x => cookie(x, G));
  // tela 10: calma
  for (let x = 9050; x <= 9300; x += 50) cookie(x, G); [9155, 9195, 9235].forEach(x => cookie(x, 280));
  // segredos: a moita falsa do começo
  [45, 95, 145].forEach(x => cookie(x, G));
  // biscoitos dourados: o primeiro ensina o pulo duplo (tela 6); os outros pedem o duplo em cima de buraco (telas 7 e 9)
  [[5050, 150], [6190, 150], [8100, 90]].forEach(([x, y]) => it.push({ type: 'gold', x, y, got: false }));
  // chocolates: o primeiro sozinho (tela 5), depois um no pouso do buraco mais largo (tela 9)
  [4150, 8760].forEach(x => it.push({ type: 'choco', x, y: GROUND - 34, got: false }));
  it.push({ type: 'toy', id: C.TOY.id, x: C.TOY.x, y: C.TOY.y, got: false, trail: 'duck' });
  // nada encosta no tampo de musgo: o que está sobre uma plataforma fica no mínimo 50px acima dela
  // (o tampo é desenhado em perspectiva e o item flutua, então a 40px ele parecia entrar no bloco)
  for (const o of it) for (const [px, py, pw] of C.plats.concat(...C.trails.map(t => t.plats))) if (o.x > px - 20 && o.x < px + pw + 20 && o.y < py && o.y > py - 50) o.y = py - 50;
  return it;
}
// itens do Arraial: os biscoitos desenham o caminho (o arco do primeiro vão ensina a descer planando; a fila na coluna
// de ar quente ensina a subir); os dourados ficam no alto do palco, no topo da primeira fogueira e entre duas tábuas da quadrilha
function quadroItems() {
  const it = [], G = GROUND - 40, cookie = (x, y, trail) => it.push({ type: 'cookie', x, y, got: false, trail });
  [300, 360].forEach(x => cookie(x, G)); [430, 490, 550].forEach(x => cookie(x, 300)); cookie(740, 280); [1030, 1090].forEach(x => cookie(x, 100));
  [[780, 200], [880, 140], [980, 200]].forEach(([x, y]) => cookie(x, y)); // em volta do primeiro redemoinho
  [1600, 1660].forEach(x => cookie(x, G)); [1710, 1960, 2210].forEach(x => cookie(x, 180)); [2300, 2350].forEach(x => cookie(x, 272));
  [[2520, 300], [2560, 255], [2640, 255]].forEach(([x, y]) => cookie(x, y)); [[2780, 230], [2860, 210], [2940, 215]].forEach(([x, y]) => cookie(x, y)); // o arco da saída do redemoinho
  [[3110, 230], [3180, 250]].forEach(([x, y]) => cookie(x, y)); [3440, 3500, 3560].forEach(x => cookie(x, G));
  for (let x = 3600; x <= 3720; x += 60) cookie(x, G); [3800, 3860, 4050, 4110, 4350, 4410].forEach((x, i) => cookie(x, i < 2 ? 270 : i < 4 ? 190 : 270));
  [4550, 4610].forEach(x => cookie(x, G)); [[4750, 170], [4800, 150], [4850, 170]].forEach(([x, y]) => cookie(x, y));
  [5060, 5120].forEach(x => cookie(x, 170)); [5560, 5620].forEach(x => cookie(x, 170)); [5300, 5750].forEach(x => cookie(x, 320));
  [[5880, 170], [5930, 150], [5980, 170]].forEach(([x, y]) => cookie(x, y)); [6120, 6180].forEach(x => cookie(x, 272));
  [6440, 6540].forEach((x, i) => cookie(x, i ? 130 : 210)); [6700, 6760, 6820].forEach(x => cookie(x, G));
  cookie(6290, -30, 'girassol');
  [[1060, 60], [3300, 170], [5520, 60]].forEach(([x, y]) => it.push({ type: 'gold', x, y, got: false })); // os três tubos de tinta dourados
  it.push({ type: 'gold', x: 4150, y: 60, got: false, trail: 'argola' }); // a moldura dourada revela mais um
  C.NOTES.forEach((n, i) => it.push({ type: 'bilhete', x: n.x, y: n.y, got: false, idx: i })); // cartas ao Theo
  // (27/11) as manchas de tinta preta (o chocolate desta fase) saíram a pedido do Pedro: liam como sujeira no quadro
  it.push({ type: 'toy', id: C.TOY.id, x: C.TOY.x, y: C.TOY.y, got: false, trail: 'girassol' });
  for (const o of it) for (const [px, py, pw] of C.plats.concat(...C.trails.map(t => t.plats))) if (o.x > px - 20 && o.x < px + pw + 20 && o.y < py && o.y > py - 50) o.y = py - 50;
  return it;
}
function arraialItems() {
  const it = [], G = GROUND - 40, cookie = (x, y, trail) => it.push({ type: 'cookie', x, y, got: false, trail });
  [300, 360, 420, 480].forEach(x => cookie(x, G)); [780, 840, 1040, 1100].forEach(x => cookie(x, 280));
  [[1230, 290], [1330, 320], [1430, 350], [1530, 380], [1630, 405]].forEach(([x, y]) => cookie(x, y));
  for (let x = 1800; x <= 2100; x += 60) cookie(x, G); [2200, 2290].forEach(x => cookie(x, 272));
  [[2480, 250], [2600, 270], [2720, 290], [2840, 320], [2960, 350]].forEach(([x, y]) => cookie(x, y));
  [3120, 3180, 3240].forEach(x => cookie(x, G)); [330, 250, 170, 90].forEach(y => cookie(3410, y)); [3560, 3620].forEach(x => cookie(x, 40));
  [4170, 4230].forEach(x => cookie(x, 90)); [4290, 4340].forEach(x => cookie(x, G));
  [[4655, 250], [5020, 200], [5355, 250], [5670, 180]].forEach(([x, y]) => cookie(x, y));
  [5950, 6020, 6090].forEach(x => cookie(x, G)); [6400, 6460].forEach(x => cookie(x, G)); [[6840, G - 60], [6900, G - 110], [6960, G - 60]].forEach(([x, y]) => cookie(x, y)); // (27/11) arco por cima do chocolate (antes dois biscoitos no chão embaixo dele: não dava para pegar um sem o outro)
  cookie(6750, 70, 'sanfona');
  [[900, 110], [3410, -10]].forEach(([x, y]) => it.push({ type: 'gold', x, y, got: false }));
  it.push({ type: 'gold', x: 5505, y: 140, got: false, trail: 'argola' }); // só aparece depois de atravessar a argola
  [[2075, 340], [2100, 300], [2125, 280], [2150, 300], [2175, 340]].forEach(([x, y]) => cookie(x, y, 'pescaria')); // saem do tanque da pescaria
  C.NOTES.forEach((n, i) => it.push({ type: 'bilhete', x: n.x, y: n.y, got: false, idx: i }));
  [3880, 6900].forEach(x => it.push({ type: 'choco', x, y: GROUND - 34, got: false })); // (2.1) o segundo saiu de baixo do espantalho // (o de 1950 saiu: lento, o Timtim não atravessava o vão de 2370)
  it.push({ type: 'toy', id: C.TOY.id, x: C.TOY.x, y: C.TOY.y, got: false, trail: 'sanfona' });
  for (const o of it) for (const [px, py, pw] of C.plats.concat(...C.trails.map(t => t.plats))) if (o.x > px - 20 && o.x < px + pw + 20 && o.y < py && o.y > py - 50) o.y = py - 50;
  return it;
}
function makeEnemies() {
  if (FASE === 3) return [[3580, 3450, 3700], [3850, 3720, 4100], [4400, 4300, 4650], [1750, 1520, 2350]] // (o fim do trajeto + a largura do corvo não passa da beirada)
    .map(([x, a, b]) => ({ x, y: GROUND - 30, w: 38, h: 30, a, b, dir: -1, alive: true, t: Math.random() * 6, dy: 0 }));
  if (FASE === 2) return [[2200, 1900, 2340], // (2.0) a primeira galinha fica mais longe do pouso da aula de planar
     [3720, 3540, 3900]]
    .map(([x, a, b]) => ({ x, y: GROUND - 30, w: 38, h: 30, a, b, dir: -1, alive: true, t: Math.random() * 6, dy: 0 }))
    .concat([chocaStart()]); // (2.1) a galinha choca da tela 7 (o bote do lobo-guará em pequeno)
  // fase 1: o primeiro pombo sozinho (tela 3); depois só onde ele se mistura com o resto (tela 7) e os da subida (tela 9).
  // [onde começa, limite esquerdo, limite direito] — todos dentro de um chão só, sem chegar na beirada
  return [[2500, 2280, 2700], [6500, 6330, 6620], [7900, 7760, 7990], [8330, 8210, 8440]]
    .map(([x, a, b]) => ({ x, y: GROUND - 30, w: 38, h: 30, a, b, dir: -1, alive: true, t: Math.random() * 6, dy: 0 }))
    .concat([Object.assign({ swoop: true, w: 38, h: 30, a: 0, b: 0, alive: true, t: 0, dy: 0 }, swoopStart())]);
}
// o pombo do rasante fica pousado em cima da placa do parquinho, olhando o Timtim chegar
function swoopStart() { return { x: C.ARENA_X - 60 - 45 - 19, y: GROUND - 145 - 28, dir: -1, st: 'pousado', stT: 0 }; }
// a galinha choca (Arraial, tela 7): defende o ninho. Parada olhando o Timtim; quando ele chega perto, se arrepia (aviso
// vermelho), dá um pulo alto na direção dele (a marca no chão mostra onde vai cair) e, depois de cair, fica cansada (brilho
// dourado). Só machuca a queda do pulo. Pisada cansada, ela desiste e volta para o ninho. É o bote do lobo-guará em pequeno.
const CHOCA = { x: 6450, warn: 0.75, vy: -780, tired: 1.5, cd: 1.6, near: [90, 380] };
function chocaStart() { return { choca: true, x: CHOCA.x, y: GROUND - 36, w: 44, h: 36, a: 6330, b: 6600, dir: -1, alive: true, t: 0, dy: 0, st: 'parada', stT: 0, vx: 0, vy: 0, tx: CHOCA.x, cd: 0 }; }
const LOOT = 3; // biscoitos que saltam de um pombo pisado
// ---- Furtão, o chefão (no código ainda "boss"/"brute") ----
// Três corações = três fases, e cada fase traz um ataque novo: investida, latidão (onda no chão) e pisão do terremoto.
// O ponto fraco é a bolinha: de tempos em tempos a Zara ou o Elvis jogam uma, o Brutão não resiste, vai buscar e fica
// mordendo. Só nessa hora um pisão na cabeça acerta. Fora disso ele sacode o Timtim para o alto, sem dano para ninguém.
const BOSS = { ballEvery: [5, 6, 7], chew: [3.0, 2.5, 2.1], charge: [520, 590, 660], wind: { charge: 0.75, bark: 0.6, pound: 0.5 } };
// ---- o Lobo-guará, chefão do Arraial (no código ainda "fox") ----
// Ele invadiu o galinheiro. É alto: o pulo comum só bate na canela dele, que dá um passo para trás, e o Timtim quica.
// O ponto fraco é o lombo, onde fica a crina: para alcançar, o Timtim sobe no ar quente das fogueiras dos cantos e desce
// PLANANDO em cima dele. Há também janelas em que ele fica de lombo baixo e qualquer pisão acerta (brilho dourado):
// fuçando o chão depois do bote, tonto depois de bater na cerca e comendo a fruta-do-lobo.
// Ataques, sempre com aviso vermelho:
//  - bote: agacha e dá o salto alto de lobo-guará; a marca no chão mostra onde ele vai cair; depois fica fuçando o chão;
//  - corrida: cava o chão e atravessa a arena com as pernas compridas; se bater na cerca, fica tonto;
//  - latido rouco (a partir do 2º coração): apaga o ar quente das fogueiras por 2 s e derruba quem estiver planando.
// Rodadas: 1º coração devagar, com janelas longas; 2º entra o latido; 3º mais rápido, emendando o bote com a corrida.
// A Zara e o Elvis se revezam: ovo cozido para o Timtim (planar turbinado) e fruta-do-lobo no chão da arena (ele para
// para comer). No terceiro golpe, as galinhas criam coragem, saem do galinheiro e expulsam o lobo-guará para a mata.
const FOXC = { prowl: [100, 130, 160], wind: [0.75, 0.6, 0.48], dash: [560, 640, 720], sniff: [1.5, 1.25, 1.0], bonk: [1.3, 1.1, 0.9], eat: [2.3, 2.0, 1.7],
  roarWind: 0.7, roarOff: 2.0, throwEvery: 7 };
function makeFox() { return { x: ARENA_X + 640, y: GROUND - 110, w: 120, h: 110, vx: 0, vy: 0, dir: -1, hp: 3, state: FASE === 3 ? 'perch' : 'idle', t: 0, cd: 1.6, atk: '', tx: 0, egg: 5, hurt: 0, roarCd: 0, throws: 0, drops: 0, red: false }; }
// ---- o Corvo-Borrão, chefão do Quadro Encantado (usa o mesmo objeto S.fox; desenhado com as poses 'guara-*' da pasta vg) ----
// O Van Gogh pintou um corvo tão bem feito que ele ganhou vida, se rebelou e fugiu com o pincel favorito do pintor.
// Rodada: ele voa pelo alto do morro derrubando tubos de tinta (uma marca vermelha no chão mostra onde cada um cai);
// acabados os tubos, mergulha (outra marca) e fica bicando o chão, distraído: é a hora de pular nas costas dele.
// Cada golpe deixa a rodada seguinte mais difícil (mais tubos, mais rápido, bicando menos tempo). No último coração
// ele fica vermelho de raiva. Derrotado, solta o pincel; o Van Gogh aparece feliz e comemora com a turma.
const CROW = { fly: [170, 215, 280], drops: [3, 4, 6], gap: [1.0, 0.78, 0.52], warn: [0.62, 0.5, 0.38], peck: [3.0, 2.5, 2.1], dive: [0.6, 0.5, 0.4], flyY: GROUND - 345, tubeG: GRAV * 0.6 };
// tubos de tinta caindo (do Corvo-Borrão e do corvo do girassol): no chão viram uma mancha que some
function updateTubes(dt, playing) { const p = S.player, cine = !!S.cine;
  for (let i = S.tubes.length - 1; i >= 0; i--) { const t = S.tubes[i]; t.vy += CROW.tubeG * dt; t.x += t.vx * dt; t.y += t.vy * dt; t.rot += t.spin * dt;
    if (t.y >= GROUND - 14) { S.tubes.splice(i, 1); S.splats.push({ x: t.x, t: 0, c: t.c }); emit('tubeSplat', { x: t.x, y: GROUND, c: t.c }); continue; }
    if (playing && !cine && overlap(p, { x: t.x - 13, y: t.y - 24, w: 26, h: 48 })) hurt(t.x); }
  for (let i = S.splats.length - 1; i >= 0; i--) if ((S.splats[i].t += dt) > 1.4) S.splats.splice(i, 1); }
// o corvo do girassol (fase 3, antes da arena): pousado no alto, joga um tubo de tinta onde o Timtim está (a marca vermelha avisa);
// pulo comum não chega nele; o Timtim lançado do redemoinho é um projétil: acertou, ele cai e solta biscoitos
function updatePerch(dt, prevBottom, playing) { const q = S.perch, K = C.PERCH, p = S.player; if (!q) return; q.t += dt;
  if (q.st === 'caiu') { q.y += 520 * dt; q.x += 160 * dt; return; }
  const pcx = p.x + p.w / 2, near = playing && !S.cine && pcx > K.x - 620 && pcx < K.x + 120;
  if (q.st === 'pousado' && near && (q.cd -= dt) <= 0) { q.st = 'mira'; q.t = 0; q.tx = Math.max(K.x - 420, Math.min(K.x + 80, pcx)); emit('crowAim', { x: q.tx, y: GROUND }); }
  else if (q.st === 'mira' && q.t > 0.6) { const y0 = K.y, T = Math.sqrt(2 * (GROUND - 14 - y0) / CROW.tubeG);
    S.tubes.push({ x: K.x, y: y0, vx: (q.tx - K.x) / T, vy: 0, rot: 0, spin: 7, c: q.n++ % 3, tx: q.tx }); q.st = 'pousado'; q.cd = K.every; emit('crowDrop', { x: K.x, y: y0 }); }
  if (!playing || S.cine) return;
  const box = { x: K.x - K.w / 2, y: K.y - K.h, w: K.w, h: K.h }; if (!overlap(p, box)) return;
  if (p.swirlT > 0) { q.st = 'caiu'; q.y = box.y; q.x = K.x; p.vy = -700; S.hitstop = 0.1; S.trauma = Math.min(1, S.trauma + 0.35);
    emit('stomp', { x: K.x, y: box.y, boss: false }); emit('perchHit', { x: K.x, y: box.y });
    for (let k = 0; k < K.loot; k++) S.loot.push({ x: K.x, y: box.y, vx: (k - (K.loot - 1) / 2) * 120, vy: -520 - (k % 2) * 90, t: -k * 0.05 }); }
  else if (!(p.shrugT > 0)) { p.vy = Math.max(p.vy, 260); p.vx = (Math.sign(pcx - K.x) || -1) * 200; p.shrugT = 0.35; emit('perchBump', { x: K.x, y: box.y }); } } // sem o redemoinho, ele bate as asas e empurra
function updateCrow(dt, prevBottom, playing) {
  const p = S.player, f = S.fox, ph = Math.max(0, Math.min(2, 3 - f.hp)), cine = S.cine && S.cine.type === 'fox';
  f.t += dt; f.hurt = Math.max(0, f.hurt - dt); S.fireOff = Math.max(0, (S.fireOff || 0) - dt); // (o grasnado desliga os redemoinhos por um instante)
  const fx = f.x + f.w / 2, pcx = p.x + p.w / 2, go = st => { f.state = st; f.t = 0; };
  const clampX = x => Math.max(ARENA_X + 90, Math.min(ARENA_X + W - 90, x));
  if (f.state === 'flee') { f.dir = 1; f.vx = 380; f.vy = Math.max(-430, f.vy - 900 * dt); f.x += f.vx * dt; f.y += f.vy * dt; return; } // vai embora voando, sem o pincel
  if (cine) { f.vx = 0; if (f.state === 'perch' && f.t > 1.4) { go('caw'); emit('crowCaw', { x: fx, y: f.y }); } }
  else if (playing) switch (f.state) {
    case 'perch': case 'caw': go('rise'); f.vy = -150; emit('crowFly', { x: fx, y: f.y }); break;
    // (27/11) voo mais natural: sobe forte no começo e vai freando até a altura de cruzeiro (antes chegava a 460 e parava seco lá em cima)
    case 'rise': { const falta = f.y - CROW.flyY, alvo = -Math.max(70, Math.min(460, falta * 3.2)); f.vy += (alvo - f.vy) * Math.min(1, dt * 5);
      f.vx += ((ARENA_X + W / 2 - f.w / 2 - f.x) * 1.1 - f.vx) * Math.min(1, dt * 1.6);
      if (falta <= 6) { f.y = CROW.flyY; f.vy = 0; go('fly'); f.drops = CROW.drops[ph]; f.cd = 0.6; f.dir = pcx < fx ? -1 : 1; } break; }
    // (27/11) ronda com inércia: perto da cerca ele freia e faz a curva (antes batia na parede e virava de uma vez), e a altura
    // ondula devagar, como um pássaro que plana entre as batidas de asa
    case 'fly': { const dw = f.dir > 0 ? ARENA_X + W - 60 - (f.x + f.w) : f.x - (ARENA_X + 60), freia = Math.max(0.15, Math.min(1, dw / 170));
      f.vx += (f.dir * CROW.fly[ph] * freia - f.vx) * Math.min(1, dt * 2.2); if (dw < 8) f.dir = -f.dir;
      const y1 = CROW.flyY + Math.sin(f.t * 2.1) * 12 + Math.sin(f.t * 0.9) * 10, y0 = f.y; f.y += (y1 - f.y) * Math.min(1, dt * 4); f.vy = (f.y - y0) / Math.max(dt, 1e-3); f.cd -= dt; // (vai até a altura da onda aos poucos: voltando da mira não dá tranco)
      if (f.cd <= 0) { if (f.drops > 0) { go('aim'); f.tx = clampX(pcx + p.vx * 0.35); emit('crowAim', { x: f.tx, y: GROUND }); }
        else if (!S.tubes.length) { go('diveWind'); f.tx = clampX(pcx); f.dir = Math.sign(f.tx - fx) || f.dir; emit('crowDiveWarn', { x: f.tx, y: GROUND }); } } // (27/11) já vira para o alvo enquanto grita: o desenho faz a virada filmada antes do mergulho
      break; }
    case 'aim': f.vx += (Math.max(-520, Math.min(520, (f.tx - f.w / 2 - f.x) * 4.5)) - f.vx) * Math.min(1, dt * 7); if (f.t >= CROW.warn[ph]) { // (27/11) acelera até a marca em vez de pular para a velocidade // vai para cima da marca e solta o tubo quase reto
      const y0 = f.y + f.h * 0.7, T = Math.sqrt(2 * (GROUND - 14 - y0) / CROW.tubeG);
      S.tubes.push({ x: fx, y: y0, vx: (f.tx - fx) / T, vy: 0, rot: 0, spin: (Math.random() < 0.5 ? -1 : 1) * (5 + Math.random() * 4), c: (f.drops + ph) % 3, tx: f.tx });
      f.drops--; f.cd = CROW.gap[ph]; go('fly'); emit('crowDrop', { x: fx, y: y0 }); } break;
    // (27/11) antes do mergulho ele toma impulso: sobe um pouco e recolhe; o mergulho é uma curva (desce acelerando e o x chega suave)
    case 'diveWind': f.vx *= Math.pow(0.02, dt); f.y = Math.max(CROW.flyY - 40, f.y - 55 * dt); if (f.t >= CROW.dive[ph]) { go('dive'); f.sx = f.x; f.sy = f.y; } break;
    case 'dive': { const k = Math.min(1, f.t / 0.5), kx = k * k * (3 - 2 * k); f.x = f.sx + (f.tx - f.w / 2 - f.sx) * kx; f.y = f.sy + (GROUND - f.h - f.sy) * k * k; f.vx = 0; f.vy = 700;
      if (k >= 1) { f.y = GROUND - f.h; f.vy = 0; go('peck'); S.trauma = Math.min(1, S.trauma + 0.3); emit('land', { x: fx, y: GROUND }); emit('crowPeck', { x: fx, y: GROUND, first: !S.peckSeen }); S.peckSeen = true; } break; }
    case 'peck': f.vx = 0; if (f.t >= CROW.peck[ph]) { go('rise'); f.vy = -150; emit('crowFly', { x: fx, y: f.y }); } break; // bicando o chão, distraído
    case 'hurt': f.vx = 0; if (f.t > 1.0) { go('rise'); f.vy = -150; emit('crowFly', { x: fx, y: f.y }); } break;
  }
  if (['rise', 'fly', 'aim', 'diveWind'].includes(f.state)) { f.x += f.vx * dt; if (f.state === 'rise') f.y += f.vy * dt; if (Math.abs(f.vx) > 20 && f.state !== 'diveWind') f.dir = Math.sign(f.vx); }
  else if (f.state === 'hurt' && f.y < GROUND - f.h) f.y = Math.min(GROUND - f.h, f.y + 760 * dt); // acertado no ar, cai até o chão
  else if (f.state !== 'dive') f.y = GROUND - f.h;
  f.x = Math.max(ARENA_X + 10, Math.min(ARENA_X + W - 10 - f.w, f.x));
  if (!playing || cine) return;
  const hb = { x: f.x + 14, y: f.y + 16, w: f.w - 28, h: f.h - 16 };
  if (!overlap(p, hb)) return;
  const fromAbove = p.vy > 0 && (prevBottom <= f.y + 34 || p.y + p.h < f.y + f.h * 0.55), flying = ['rise', 'fly', 'aim', 'diveWind'].includes(f.state);
  if (f.state === 'peck' && fromAbove) { // acertou as costas!
    f.hp--; f.hurt = 0.4; go('hurt'); p.vy = -720; p.shrugT = 0.5; S.hitstop = 0.12; S.trauma = Math.min(1, S.trauma + 0.55);
    emit('stomp', { x: fx, y: f.y, boss: true }); emit('foxHit', { x: fx, y: f.y, hp: f.hp });
    if (f.hp === 1) { f.red = true; emit('crowRed', { x: fx, y: f.y }); }
    if (f.hp <= 0) { go('flee'); f.vy = -250; S.mode = 'winning'; S.winT = 0; S.slowT = 0.6; S.tubes.length = 0;
      S.brush = { x: fx, y: f.y + 20, vx: (fx < ARENA_X + W / 2 ? 1 : -1) * 90, vy: -560, rot: 0, rest: false };
      S.friends.forEach((q, i) => { q.home = Math.max(ARENA_X + 60, p.x - 120 - i * 85) + (p.x < ARENA_X + 300 ? 330 : 0); q.vx = 0; });
      emit('finalBlow', { x: fx, y: f.y }); emit('foxDefeated', { x: fx, y: f.y }); emit('crowDefeated', { x: fx, y: f.y }); }
  } else if (f.state === 'hurt' && fromAbove) { p.vy = -520; p.shrugT = 0.45; }
  else if (f.state === 'dive') { if (!(p.shrugT > 0)) hurt(fx); } // o mergulho machuca: a marca no chão avisou
  else if (flying) { p.vy = Math.max(p.vy, 380); p.vx = (Math.sign(pcx - fx) || 1) * 240; p.shrugT = 0.3; emit('foxBump', { x: (pcx + fx) / 2, y: p.y }); } // no ar ele bate as asas e empurra, sem tirar coração
  else if (f.state !== 'hurt') { const d = Math.sign(pcx - fx) || 1; p.vx = d * 380; p.vy = Math.min(p.vy, -300); p.shrugT = 0.3; emit('foxBump', { x: (pcx + fx) / 2, y: p.y + p.h / 2 }); }
}
// o Van Gogh: triste no começo da fase, pedindo ajuda; no fim aparece feliz onde o pincel caiu e comemora com a turma
function updateVanGogh(dt) {
  const v = S.vg, b = S.brush; if (!v) return; v.t += dt;
  if (b && !b.rest) { b.vy += GRAV * dt; b.x += b.vx * dt; b.y += b.vy * dt; b.rot += 9 * dt;
    b.x = Math.max(ARENA_X + 120, Math.min(ARENA_X + W - 120, b.x));
    if (b.y >= GROUND - 18) { b.y = GROUND - 18; b.rest = true; b.rot = 0; b.t = 0; emit('brushLand', { x: b.x, y: GROUND }); } }
  if (b && b.rest && (b.t += dt) > 0.5 && v.mood === 'sad') { // o pincel caiu: o dono vem correndo da esquerda da tela buscar
    v.mood = 'run'; v.t = 0; v.x = S.cam.x - 110; v.face = 1; v.tx = b.x - 46; }
  if (v.mood === 'run') { v.x = Math.min(v.tx, v.x + 560 * dt);
    if (v.x >= v.tx) { v.mood = 'happy'; v.t = 0; v.face = Math.sign(S.player.x - v.x) || -1; S.brush = null; // pegou o pincel: comemora
      emit('vgHappy', { x: v.x, y: GROUND - 120 }); emit('vgSay', { line: 'Meu pincel! Obrigado, Timtim! Vou pintar vocês três agora mesmo!', dur: 3.4 }); } }
}
function updateFox(dt, prevBottom, playing) {
  const p = S.player, f = S.fox, ph = Math.max(0, Math.min(2, 3 - f.hp)), cine = S.cine && S.cine.type === 'fox';
  f.t += dt; f.hurt = Math.max(0, f.hurt - dt); f.roarCd = Math.max(0, f.roarCd - dt);
  S.fireOff = Math.max(0, (S.fireOff || 0) - dt); p.noGlide = Math.max(0, (p.noGlide || 0) - dt);
  const fx = f.x + f.w / 2, pcx = p.x + p.w / 2, onGround = f.y + f.h >= GROUND - 0.5;
  const go = st => { f.state = st; f.t = 0; };
  // fruta-do-lobo jogada pelos amigos: voa em arco e fica no chão até ele comer
  const fr = S.fruit;
  if (fr && !fr.rest) { fr.vy += GRAV * dt; fr.x += fr.vx * dt; fr.y += fr.vy * dt; if (fr.y >= GROUND - 22) { fr.y = GROUND - 22; fr.rest = true; emit('fruitLand', { x: fr.x, y: GROUND, first: !S.fruitSeen }); S.fruitSeen = true; } }
  if (f.state === 'flee') { f.dir = 1; f.vx = 600; f.x += f.vx * dt; return; } // foge para a mata, sem parede que o segure
  // na apresentação ele volta trotando para o lado direito da arena, longe do Timtim (antes ficava onde estava caçando as
  // galinhas, às vezes bem em cima da entrada, e a luta começava com o Timtim esbarrando nele)
  if (cine) { const tx = Math.min(ARENA_X + W - 150, Math.max(fx, pcx + 400)), d = tx - fx;
    if (Math.abs(d) > 14) { f.dir = Math.sign(d); f.vx += (f.dir * 340 - f.vx) * Math.min(1, dt * 6); } else { f.vx *= 0.8; f.dir = Math.sign(pcx - fx) || -1; } }
  else if (playing) switch (f.state) {
    case 'idle': { if (fr && fr.rest && onGround) { go('toFruit'); break; }
      const d = Math.sign(pcx - fx) || f.dir; f.dir = d; f.vx += (d * FOXC.prowl[ph] - f.vx) * Math.min(1, dt * 3);
      f.cd -= dt; if (f.cd <= 0 && onGround) {
        f.atk = ph >= 1 && !f.roarCd && Math.random() < 0.35 ? 'roar' : Math.random() < 0.55 ? 'pounce' : 'dash'; go('wind'); }
      break; }
    case 'toFruit': { if (!fr) { go('idle'); f.cd = 0.6; break; } const d = Math.sign(fr.x - fx) || f.dir; f.dir = d; f.vx = d * 330;
      if (Math.abs(fr.x - fx) < 26) { S.fruit = null; f.vx = 0; go('eat'); emit('foxEat', { x: fx, y: GROUND - 40 }); } break; }
    case 'wind': { f.vx *= 0.8; f.dir = Math.sign(pcx - fx) || f.dir; // aviso: agacha (bote), cava o chão (corrida) ou enche o peito (latido)
      const w = f.atk === 'roar' ? FOXC.roarWind : f.combo ? 0.3 : FOXC.wind[ph];
      if (f.t >= w) { f.combo = false;
        if (f.atk === 'pounce') { go('air'); f.tx = Math.max(ARENA_X + 80, Math.min(ARENA_X + W - 80, pcx)); f.vy = -900; f.vx = (f.tx - fx) / (2 * 900 / GRAV); emit('foxPounce', { x: fx, y: GROUND }); }
        else if (f.atk === 'roar') { go('roar'); f.roarCd = 6; S.fireOff = FOXC.roarOff; emit('foxRoar', { x: fx - f.dir * 40, y: f.y + 20, first: !S.roarSeen }); S.roarSeen = true;
          if (p.gliding && Math.abs(pcx - fx) < 460) { p.vy = Math.max(p.vy, 520); p.noGlide = 0.7; p.gliding = false; } } // o latido derruba quem está planando perto
        else { go('dash'); f.vx = f.dir * FOXC.dash[ph]; emit('foxDash', { x: fx, y: GROUND }); } }
      break; }
    case 'air': if (onGround && f.t > 0.2) { f.vx = 0; S.trauma = Math.min(1, S.trauma + 0.35); emit('land', { x: fx, y: GROUND });
      if (ph === 2 && Math.random() < 0.45) { f.atk = 'dash'; f.combo = true; go('wind'); } else { go('tired'); emit('foxSniff', { x: fx, y: GROUND }); } } break; // no 3º coração, às vezes emenda o bote com a corrida
    case 'dash': if ((f.dir < 0 && f.x <= ARENA_X + 14) || (f.dir > 0 && f.x + f.w >= ARENA_X + W - 14)) { f.vx = 0; go('bonk'); S.trauma = Math.min(1, S.trauma + 0.4); emit('bonk', { x: f.dir < 0 ? f.x : f.x + f.w, y: GROUND - 50 }); } break;
    case 'tired': f.vx *= 0.8; if (f.t > FOXC.sniff[ph]) { go('idle'); f.cd = 1.1 - ph * 0.2; } break; // fuçando o chão, de lombo baixo
    case 'bonk': f.vx *= 0.8; if (f.t > FOXC.bonk[ph]) { go('idle'); f.cd = 1.0; } break;
    case 'eat': f.vx *= 0.8; if (f.t > FOXC.eat[ph]) { go('idle'); f.cd = 0.8; } break;
    case 'roar': f.vx *= 0.8; if (f.t > 1.0) { go('idle'); f.cd = 0.9; } break;
    case 'dodge': if (onGround && f.t > 0.25) { f.vx = 0; go('idle'); f.cd = 0.6; } break;
    case 'hurt': f.vx *= 0.85; if (f.t > 1.1) { go('idle'); f.cd = 0.9; } break;
  }
  f.vy += GRAV * dt; f.x += f.vx * dt; f.y += f.vy * dt;
  if (f.y + f.h > GROUND) { f.y = GROUND - f.h; f.vy = 0; }
  f.x = Math.max(ARENA_X + 10, Math.min(ARENA_X + W - 10 - f.w, f.x));
  // a Zara e o Elvis se revezam, um de cada canto: ovo cozido para o Timtim, fruta-do-lobo para distrair o lobo-guará
  if (playing && !cine) { f.egg -= dt; if (f.egg <= 0 && !S.gifts.length && !S.fruit) { f.egg = FOXC.throwEvery; f.throws++; const q = S.friends[f.throws % 2];
    if (f.throws % 2) { S.gifts.push({ sx: q.x + q.face * 18, sy: GROUND - 58, x: q.x, y: GROUND - 58, t: 0, kind: 0, fight: true }); emit('friend', { x: q.x, y: GROUND - 70, kind: q.kind, line: C.FOXTXT.egg }); }
    else { const tx = Math.max(ARENA_X + 160, Math.min(ARENA_X + W - 160, ARENA_X + W / 2 + (Math.random() - 0.5) * 360)), T = 2 * 650 / GRAV;
      S.fruit = { x: q.x, y: GROUND - 58, vx: (tx - q.x) / T, vy: -650, rest: false }; emit('friend', { x: q.x, y: GROUND - 70, kind: q.kind, line: C.FOXTXT.fruit }); }
    q.hop = 0.9; } }
  if (!playing || cine) return;
  const hb = { x: f.x + 14, y: f.y + 12, w: f.w - 28, h: f.h - 12 };
  if (!overlap(p, hb)) return;
  const fromAbove = p.vy > 0 && (prevBottom <= f.y + 30 || p.y + p.h < f.y + f.h * 0.55), low = ['tired', 'bonk', 'eat'].includes(f.state);
  if (fromAbove) {
    if (f.state === 'hurt') { p.vy = -520; p.shrugT = 0.45; return; }
    // (2.1) o pulo comum, com ele de lombo baixo, só acerta no 1º coração; depois só a queda planando (antes dava para vencer sem planar)
    if (p.gliding || low) { // acertou a crina!
      f.hp--; f.hurt = 0.4; go('hurt'); p.vy = -720; p.shrugT = 0.5; S.hitstop = 0.12; S.trauma = Math.min(1, S.trauma + 0.55);
      emit('stomp', { x: fx, y: f.y, boss: true }); emit('foxHit', { x: fx, y: f.y, hp: f.hp });
      if (f.hp <= 0) { go('flee'); S.mode = 'winning'; S.winT = 0; S.slowT = 0.6; S.fruit = null;
        S.friends.forEach((q, i) => { q.home = Math.max(ARENA_X + 60, p.x - 120 - i * 85) + (p.x < ARENA_X + 300 ? 330 : 0); q.vx = 0; });
        // as galinhas criam coragem: saem do galinheiro e correm atrás dele até a mata
        if (FASE === 2) for (let i = 0; i < 5; i++) S.runners.push({ kind: 'chaser', x: ARENA_X + 260 - i * 55, y: GROUND - 30, w: 38, h: 30, vx: 470 + i * 12, t: i * 0.7 });
        emit('finalBlow', { x: fx, y: f.y }); emit('foxDefeated', { x: fx, y: f.y }); if (FASE === 2) emit('henRevenge', { x: ARENA_X + 300, y: GROUND - 40 }); }
    } else { // pulo comum: só bate na canela; ele dá um passo para trás e o Timtim quica
      go('dodge'); f.vy = -380; f.vx = (fx < pcx ? -1 : 1) * 280; p.vy = -600; p.shrugT = 0.45; emit('foxDodge', { x: fx, y: f.y }); }
  } else if ((f.state === 'dash' || (f.state === 'air' && f.vy > 0)) && p.mega <= 0 && !(p.shrugT > 0)) hurt(fx); // só machucam os ataques avisados: a corrida e a queda do bote
  else if (f.state !== 'hurt' && f.state !== 'dodge' && !(low && p.vy < 0) && !(p.shrugT > 0)) { /* (2.1) encurralado na cerca, o empurrão repetia a cada quadro: som e tremida em rajada */ // encostou fora de um ataque: o lobo-guará empurra, sem tirar coração
    const d = Math.sign(pcx - fx) || 1; p.vx = d * 380; p.vy = Math.min(p.vy, -300); p.shrugT = 0.3; emit('foxBump', { x: (pcx + fx) / 2, y: p.y + p.h / 2 }); }
}
// ---- galinhas em debandada (Arraial) ----
// De vez em quando um bando vem correndo da direita para a esquerda, fugindo do lobo-guará: o Timtim tem de pular por
// cima (ou planar). Antes de elas aparecerem, poeira e cacarejo na beirada direita da tela avisam. Encostar de lado machuca;
// caindo em cima de uma, ele quica (ela não some, só está fugindo). No fim, na arena, o lobo-guará aparece caçando três delas.
const groundAt = x => C.grounds.some(([g0, gw]) => x >= g0 && x <= g0 + gw);
function updateRunners(dt, prevBottom, playing) {
  const p = S.player, cam = S.cam;
  for (const st of C.STAMPEDES) {
    if (!playing || S.runDone[st.at] || p.x < st.at || p.x > st.at + 500) continue;
    S.runDone[st.at] = true; S.warn = { t: 0, n: st.n };
    emit('stampedeWarn', { x: cam.x + W, y: GROUND, first: !S.warnedOnce }); S.warnedOnce = true;
  }
  if (S.warn) { S.warn.t += dt; if (S.warn.t >= 0.9) { for (let i = 0; i < S.warn.n; i++) {
      let x = cam.x + W + 40 + i * 85; if (!groundAt(x + 19)) { const g = C.grounds.find(([g0]) => g0 > x); if (!g) continue; x = g[0] + 40 + i * 85; }
      S.runners.push({ kind: 'run', x, y: GROUND - 30, w: 38, h: 30, vx: -(390 + Math.random() * 70), t: Math.random() * 3 }); }
    S.warn = null; emit('stampede', { x: cam.x + W, y: GROUND }); } }
  for (let i = S.runners.length - 1; i >= 0; i--) {
    const r = S.runners[i]; r.t += dt;
    if (r.kind === 'arena') { // perseguida pelo lobo-guará dentro da arena, de um lado para o outro
      r.x += r.vx * dt; if (r.x < ARENA_X + 30) { r.x = ARENA_X + 30; r.vx = Math.abs(r.vx); } if (r.x > ARENA_X + 430) { r.x = ARENA_X + 430; r.vx = -Math.abs(r.vx); } } // fica na parte da arena que já aparece para quem chega
    else r.x += r.vx * dt;
    // na beirada de um buraco ela dá um pulo batendo as asas e cai do outro lado (antes atravessava flutuando)
    if (r.air) { r.jv += 1500 * dt; r.jy += r.jv * dt; r.x += r.vx * (r.boost - 1) * dt;
      if (r.jy >= 0 && groundAt(r.x + r.w / 2)) { r.jy = 0; r.jv = 0; r.air = false; emit('henLand', { x: r.x + r.w / 2, y: GROUND }); } }
    else { const dir = Math.sign(r.vx) || -1, cx = r.x + r.w / 2;
      if (groundAt(cx) && !groundAt(cx + dir * 22)) {
        const segs = C.grounds.filter(([g0, gw]) => dir < 0 ? g0 + gw < cx : g0 > cx);
        const land = segs.length ? (dir < 0 ? segs.reduce((a, s) => s[0] + s[1] > a[0] + a[1] ? s : a) : segs.reduce((a, s) => s[0] < a[0] ? s : a)) : null;
        if (land) { const edge = dir < 0 ? land[0] + land[1] - 30 : land[0] + 30, d = Math.abs(edge - cx), T = Math.min(0.85, d / Math.abs(r.vx));
          r.boost = d / T / Math.abs(r.vx); r.jv = -1500 * T / 2; r.jy = 0; r.air = true; emit('henJump', { x: cx, y: GROUND - 20 }); } } }
    r.y = GROUND - 30 + (r.air ? r.jy : -Math.abs(Math.sin(r.t * 14)) * 16);
    if ((r.x < cam.x - 200 && r.kind !== 'arena') || r.x > C.LEVEL_END + 400 || r.jy > 500) { S.runners.splice(i, 1); continue; }
    // galinha pulando um buraco não machuca: no vão grande do Arraial ela cruzava com o Timtim planando, e o empurrão jogava ele no buraco
    if (r.kind !== 'run' || r.air || !playing || S.cine || !overlap(p, r)) continue;
    if (p.vy > 0 && prevBottom <= r.y + 16) { p.vy = -640; p.shrugT = 0.3; emit('cluck', { x: r.x + r.w / 2, y: r.y }); emit('henBounce', { x: r.x + r.w / 2, y: r.y }); }
    else if (!(p.shrugT > 0)) hurt(r.x + r.w / 2);
  }
}
// antes da luta: o lobo-guará caça três galinhas na arena; quando o Timtim chega, elas fogem para a esquerda passando por ele
function preFight(dt) {
  const p = S.player, f = S.fox;
  if (S.bossSeen || p.x < ARENA_X - 900) return;
  if (!S.chaseOn) { S.chaseOn = true; for (let i = 0; i < 3; i++) S.runners.push({ kind: 'arena', x: ARENA_X + 220 + i * 60, y: GROUND - 30, w: 38, h: 30, vx: -270 - i * 25, t: i }); f.state = 'chase'; f.x = ARENA_X + 480; }
  const hens = S.runners.filter(r => r.kind === 'arena'); if (!hens.length) return;
  const tx = hens.reduce((a, r) => a + r.x, 0) / hens.length - Math.sign(hens[0].vx) * 140;
  const d = Math.sign(tx - (f.x + f.w / 2)) || f.dir; f.dir = d; f.vx += (d * 330 - f.vx) * Math.min(1, dt * 4);
  if (Math.abs(tx - (f.x + f.w / 2)) < 40) f.vx *= 0.8;
  f.x = Math.max(ARENA_X + 10, Math.min(ARENA_X + 560, f.x + f.vx * dt));
}
function scatterHens() { S.runners.forEach(r => { if (r.kind === 'arena') { r.kind = 'flee'; r.vx = -(470 + Math.random() * 80); } }); if (S.chaseOn) emit('cluck', { x: ARENA_X + 300, y: GROUND - 40 }); }
function makeBoss() {
  return { name: 'Furtão', x: ARENA_X + 700, y: GROUND - 100, w: 150, h: 100, vx: 0, vy: 0, dir: -1, hp: 3,
    state: 'idle', atk: '', last: '', bag: [], bagPool: '', t: 0, cd: 1.8, hurt: 0, spin: 0, landT: 0, turnT: 0, tx: 0, ballT: 4, thrower: 0 };
}
function makePlayer(x) {
  return { x, y: GROUND - 50, w: 54, h: 50, vx: 0, vy: 0, onGround: true, face: 1, hp: 3, inv: 0, fast: 0, mega: 0, slow: 0,
    safeX: x, coyote: 0, buffer: 0, landT: 0, won: false, hurtT: 0, dj: true, djT: 0, sniff: 0, egg: 0 };
}

const SOLIDS = [];
for (const [x, w] of C.grounds) SOLIDS.push({ x, y: GROUND, w, h: 200, oneWay: false });
for (const [x, y, w, b] of C.plats) SOLIDS.push({ x, y, w, h: 18, oneWay: true, bounce: !!b });
for (const b of C.blinks) SOLIDS.push({ x: b.x, y: b.y, w: b.w, h: 18, oneWay: true, blink: b });
TT.blinkOn = b => (((TT.S.clock || 0) + b.ph) % b.per) < b.per * 0.62; // acesa 62% do tempo
for (const t of C.trails) for (const [x, y, w] of t.plats) SOLIDS.push({ x, y, w, h: 18, oneWay: true, trail: t.id }); // só existem depois de farejadas
// tábuas da quadrilha: sólidos que se movem; a posição é recalculada a cada quadro e quem está em cima vai junto
const MOVERS = C.movers.map(m => { const s = { x: m.x, y: m.y, w: m.w, h: 18, oneWay: true, mover: m, dx: 0, dy: 0 }; SOLIDS.push(s); return s; });
TT.MOVERS = MOVERS;
TT.beatClock = () => { const b = TT.beatTime && TT.beatTime(); return b != null ? b : S.clock; }; // tempo da música quando há trilha do Arraial; senão o relógio da fase
function moveMovers(clock) {
  for (const s of MOVERS) { const m = s.mover, a = Math.PI * 2 * clock / m.per + m.ph, nx = m.x + m.ax * Math.sin(a), ny = m.y + m.ay * Math.sin(a);
    s.dx = nx - s.x; s.dy = ny - s.y; s.x = nx; s.y = ny; }
}
moveMovers(0);
// fogueiras: a chama machuca quem encosta; a coluna de ar quente em cima levanta quem está planando
const inColumn = (p, f) => Math.abs(p.x + p.w / 2 - f.x) < C.FIRE.col && p.y > C.FIRE.top;
const solid = s => (!s.trail || S.revealed[s.trail]) && (!s.blink || TT.blinkOn(s.blink));
TT.SOLIDS = SOLIDS;
const overlap = (a, b) => a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y;

const S = TT.S = { mode: 'title' };
function reset() {
  Object.assign(S, {
    player: makePlayer(C.START_X), items: makeItems(), enemies: makeEnemies(), boss: makeBoss(), ball: null, waves: [],
    cam: { x: 0, y: 0, look: 0 }, time: 0, clock: 0, cookies: 0, arena: false, trauma: 0, hitstop: 0,
    gold: 0, timeScale: 1, slowT: 0, cine: null, checkpoint: -1, bossSeen: false, hpLost: 0, winT: 0, dustT: 0,
    thief: null, prize: null, revealed: {}, toy: false, scent: null, fox: makeFox(), fruit: null, fireOff: 0, notes: 0, runners: [], runDone: {}, warn: null, chaseOn: false, warnedOnce: false, roarSeen: false, fruitSeen: false,
    friends: C.friends.map(f => ({ x: f.x, home: f.x, vx: 0, follow: 0, kind: f.kind, power: f.power, given: false, hop: 0, face: -1, t: 0 })), gifts: [], loot: [], tut: {},
    tubes: [], splats: [], brush: null, perch: C.PERCH ? { st: 'pousado', t: 0, cd: 1.2, n: 0, x: C.PERCH.x, y: C.PERCH.y } : null, scare: C.SCARE ? { hit: false, t: 0, wob: 0 } : null, peckSeen: false, vg: FASE === 3 ? { x: C.START_X - 85, mood: 'sad', t: 0, face: 1 } : null,
  });
  S.totalCookies = S.items.filter(i => i.type === 'cookie').length + C.friends.length * C.GIFT + (FASE === 1 ? S.enemies.length * LOOT : 0) + (C.SCARE ? C.SCARE.loot : 0) + (C.PERCH ? C.PERCH.loot : 0);
}
// para onde o faro aponta: o segredo ainda não achado mais perto (biscoito dourado, moita falsa, caminho de cheiro);
// se não houver nenhum por perto, o rastro segue o cheiro do Macaco Fedido, para a direita.
function scentTarget(p) {
  const px = p.x + p.w / 2; let best = null, bd = 1500;
  const consider = (x, y, kind) => { const d = Math.abs(x - px); if (d < bd) { bd = d; best = { x, y, kind }; } };
  for (const it of S.items) if (!it.got && (it.type === 'gold' || it.type === 'toy')) consider(it.x, it.y, it.type);
  for (const h of C.hedges) if (S.items.some(it => !it.got && it.type === 'cookie' && it.x > h.x && it.x < h.x + h.w)) consider(h.x + h.w / 2, GROUND - 50, 'hedge');
  for (const t of C.trails) if (!S.revealed[t.id]) consider(t.at, t.plats[0][1] - 20, 'trail');
  return best || { x: Math.min(C.BOSS ? ARENA_X + 600 : C.MASTRO_X, px + 700), y: GROUND - 60, kind: 'monkey' };
}
reset();

// a fase abre com o roubo: o Timtim fica parado e o Furtão passa correndo com o Macaco Fedido na boca,
// para na frente dele, ri e foge para a direita (para onde a fase vai). Só então o controle é liberado.
const STEAL = { inT: 1.0, laughT: 3.3, dur: 4.6 }; // a risada gravada dura ~2,2 s: ele fica parado rindo até ela acabar
TT.start = () => { reset(); S.mode = 'play';
  if (FASE >= 2) { S.cine = { type: 'arraial', t: 0, dur: 3.6 }; moveMovers(0); emit('start'); emit('arraialIntro'); return; } // cartão de abertura do Arraial
  if (TT.stealSeen) { emit('start'); return; }
  TT.stealSeen = true; S.thief = { x: -260, dir: 1, state: 'run', t: 0, laughed: false };
  S.cine = { type: 'steal', t: 0, dur: STEAL.dur }; emit('start'); emit('stealIntro'); };
TT.retry = () => {
  if (S.checkpoint < 0) return TT.start();
  const x = C.checkpoints[S.checkpoint];
  S.player = makePlayer(x); S.player.inv = 1.6; S.scent = null; S.boss = makeBoss(); S.fox = makeFox(); S.tubes = []; S.splats = []; S.brush = null; S.fruit = null; S.fireOff = 0; S.runners = []; S.runDone = {}; S.warn = null; S.chaseOn = false; S.ball = null; S.thief = null; S.prize = null; S.waves = []; S.arena = false; S.cine = null; S.timeScale = 1; S.slowT = 0; S.hitstop = 0; S.gifts = []; S.loot = [];
  for (const e of S.enemies) if (e.choca && e.st !== 'ninho' && e.st !== 'longe') Object.assign(e, chocaStart()); // a choca volta para o lugar
  for (const e of S.enemies) if (e.swoop && e.alive) Object.assign(e, swoopStart()); // o rasante volta a ficar pousado para tentar de novo
  S.cam.x = Math.max(0, x - W * 0.4); S.cam.look = 0; S.mode = 'play';
  emit('start', { retry: true });
};
TT.pause = () => { if (S.mode === 'play') { S.mode = 'pause'; emit('pause'); } };
TT.resume = () => { if (S.mode === 'pause') { S.mode = 'play'; emit('resume'); } };

function stats() {
  const allCookies = S.cookies >= Math.ceil(S.totalCookies * 0.8), noHit = S.hpLost === 0, allGold = S.gold >= 3;
  return { notes: S.notes, notesTotal: C.NOTES.length, cookies: S.cookies, total: S.totalCookies, time: S.time, hpLost: S.hpLost, gold: S.gold, toy: S.toy, allCookies, noHit, allGold, stars: 1 + (allCookies ? 1 : 0) + (allGold ? 1 : 0) };
}

// modo demonstração (só o script que grava o vídeo de apresentação liga): o Timtim não leva dano
TT.demo = { noHurt: false };
// arena: os amigos esperam fora da tela, à esquerda do Timtim, até a apresentação do chefão acabar; aí entram juntos para os seus cantos
function friendsWait(homes) { S.friends.forEach((f, i) => { f.x = ARENA_X - 90 - i * 60; f.home = f.x; f.given = true; f.follow = 0; f.vx = 0; }); S.friendsHome = homes; }
function hurt(fromX) {
  const p = S.player;
  if (p.inv > 0 || p.mega > 0 || (p.safeT || 0) > 0 || S.mode !== 'play' || TT.demo.noHurt) return;
  p.hp--; S.hpLost++; p.inv = 1.6; p.hurtT = 0.5; S.trauma = Math.min(1, S.trauma + 0.6); S.hitstop = 0.08;
  p.vy = -500; p.vx = (fromX != null ? (Math.sign(p.x + p.w / 2 - fromX) || -p.face) : -p.face) * 260;
  emit('hurt', { x: p.x + p.w / 2, y: p.y });
  if (p.hp <= 0) { S.mode = 'lose'; emit('lose', stats()); }
}

// ---------------- atualização ----------------
TT.update = (rdt) => {
  S.trauma = Math.max(0, S.trauma - rdt * 1.4);
  if (!['play', 'winning', 'win', 'lose'].includes(S.mode)) return;
  if (S.hitstop > 0) { S.hitstop -= rdt; return; } // congela um instante no impacto
  if (S.slowT > 0) { S.slowT -= rdt; S.timeScale = S.slowT > 0 ? 0.2 : 1; }
  const dt = rdt * S.timeScale;
  S.clock += dt;
  // cena do Furtão roubando o macaco (fase 1): o card já contou a história, então o pulo encerra a cena (o Furtão sai correndo)
  if (S.cine && S.cine.type === 'steal' && TT.input.jumpPressed && S.cine.t > 0.6) { TT.input.jumpPressed = false; S.cine.t = S.cine.dur;
    if (S.thief && S.thief.t < STEAL.laughT) S.thief.t = STEAL.laughT; }
  if (S.cine) { S.cine.t += rdt; if (S.cine.t >= S.cine.dur) { const type = S.cine.type; S.cine = null; emit('cineEnd', { type });
  } } // (na fase 3 o Van Gogh não conta mais a história dentro da fase: o card dele já contou; ele fica triste no começo)
  updateThief(rdt); updatePrize(rdt);
  const playing = S.mode === 'play', locked = !playing || !!S.cine;
  if (playing && !S.cine) S.time += dt;
  if (S.mode === 'winning') {
    S.winT += rdt;
    // vencido o Furtão, o Timtim desce de cima dele e comemora do lado (antes comemorava em pé dentro do corpo do bulldog)
    const bb = S.boss, pp = S.player, onBoss = C.BOSS && bb.hp <= 0 && Math.abs(pp.x + pp.w / 2 - (bb.x + bb.w / 2)) < bb.w * 0.8;
    if (onBoss && pp.onGround && !pp.won) { pp.vx = (Math.sign(pp.x + pp.w / 2 - (bb.x + bb.w / 2)) || 1) * 240; pp.face = Math.sign(pp.vx); }
    if (S.winT > 0.9 && S.player.onGround && !onBoss) { if (C.BOSS && !S.player.won) S.player.face = Math.sign(bb.x + bb.w / 2 - pp.x) || 1; S.player.won = true; }
    if (S.winT > (FASE === 3 ? 6.4 : 3.2)) { S.mode = 'win'; S.player.won = true; emit('win', stats()); } // na fase 3, tempo para o Van Gogh comemorar
  }

  const p = S.player, I = TT.input;
  if (MOVERS.length) { moveMovers(TT.beatClock()); if (p.on && p.on.mover && p.onGround) { p.x += p.on.dx; p.y += p.on.dy; } }
  p.inv = Math.max(0, p.inv - dt); p.safeT = Math.max(0, (p.safeT || 0) - dt); p.pushT = Math.max(0, (p.pushT || 0) - dt); p.fast = Math.max(0, p.fast - dt); p.mega = Math.max(0, p.mega - dt); p.slow = Math.max(0, p.slow - dt);
  p.hurtT = Math.max(0, p.hurtT - dt); p.shrugT = Math.max(0, (p.shrugT || 0) - dt); p.egg = Math.max(0, (p.egg || 0) - dt); p.swirlT = p.onGround ? 0 : Math.max(0, (p.swirlT || 0) - dt);

  const speed = p.fast > 0 || p.mega > 0 ? FAST : p.slow > 0 ? C.SLOW : RUN;
  // faro: no chão, segurando ↓, ele para e fareja; o rastro aparece e, com um instante de faro, o caminho de cheiro se revela
  const sniffing = !locked && I.sniff && p.onGround && playing;
  p.sniff = sniffing ? p.sniff + dt : 0;
  if (sniffing) {
    if (!S.scent || p.sniff === dt) emit('sniff', { x: p.x + p.w / 2 + p.face * 26, y: p.y + p.h - 12 });
    S.scent = Object.assign(scentTarget(p), { t: (S.scent && S.scent.t) || 0, fade: 1 }); S.scent.t += dt;
    if (S.scent.x !== p.x + p.w / 2) p.face = Math.sign(S.scent.x - (p.x + p.w / 2)) || p.face;
    if (p.sniff > C.SNIFF.reveal) for (const t of C.trails) if (!S.revealed[t.id] && Math.abs(t.at - (p.x + p.w / 2)) < C.SNIFF.range) {
      S.revealed[t.id] = true; emit('reveal', { id: t.id, x: t.at, y: t.plats[0][1] }); emit('banner', { text: 'Caminho de cheiro!', important: true }); }
  } else if (S.scent) { S.scent.fade -= dt / 1.2; if (S.scent.fade <= 0) S.scent = null; } // o rastro some devagar
  const dir = locked || sniffing ? 0 : (I.right ? 1 : 0) - (I.left ? 1 : 0);
  const target = dir * speed, accel = p.onGround ? 2600 : 1900;
  if (p.launchT > 0 || p.pushT > 0) { /* solto do redemoinho, ou lançado pelo acerto no chefão: mantém o impulso um instante */ }
  else if (p.vx < target) p.vx = Math.min(target, p.vx + accel * dt);
  else if (p.vx > target) p.vx = Math.max(target, p.vx - accel * dt);
  if (dir) p.face = dir;
  // dentro de uma moita falsa
  const pcx0 = p.x + p.w / 2; S.inHedge = C.hedges.findIndex(h => pcx0 > h.x && pcx0 < h.x + h.w && p.y + p.h > GROUND - 140);

  // redemoinho (fase 3): pega o Timtim no ar e gira com ele; apertar o pulo solta na direção em que ele está indo.
  // O latido/grasnado do chefão desliga os redemoinhos (S.fireOff), como desligava o ar quente.
  if (C.SWIRLS.length) { p.swirlCd = Math.max(0, (p.swirlCd || 0) - dt); p.launchT = Math.max(0, (p.launchT || 0) - dt);
    if (!p.orbit && playing && !p.onGround && !(p.swirlCd > 0) && !(S.fireOff > 0)) for (let i = 0; i < C.SWIRLS.length; i++) { const s = C.SWIRLS[i], dx = p.x + p.w / 2 - s.x, dy = p.y + p.h / 2 - s.y;
      if (dx * dx + dy * dy < (s.r * 0.8) ** 2) { p.orbit = { i, a: Math.atan2(dy, dx) }; p.gliding = false; emit('swirlIn', { x: s.x, y: s.y }); break; } }
    if (p.orbit && ((I.jumpPressed && !locked) || S.fireOff > 0 || !playing)) { const s = C.SWIRLS[p.orbit.i], a = p.orbit.a, d = s.d || 1, sp = C.SWIRL.speed;
      p.vx = -Math.sin(a) * d * sp; p.vy = Math.cos(a) * d * sp - 120; p.orbit = null; p.swirlCd = 0.5; p.launchT = 0.45; p.boostT = 0.6; p.dj = true; I.jumpPressed = false; p.buffer = 0; p.swirlT = 1.8;
      if (p.vx) p.face = Math.sign(p.vx); emit('swirlOut', { x: p.x + p.w / 2, y: p.y + p.h / 2 }); } }
  p.coyote = p.onGround ? 0.1 : Math.max(0, p.coyote - dt);
  const pressedNow = !locked && I.jumpPressed;
  p.buffer = pressedNow ? 0.12 : Math.max(0, p.buffer - dt);
  I.jumpPressed = false;
  if (p.onGround) p.dj = true;
  p.djT = Math.max(0, p.djT - dt); p.boostT = Math.max(0, (p.boostT || 0) - dt);
  if (p.buffer > 0 && p.coyote > 0) { p.vy = JUMP_V; p.coyote = 0; p.buffer = 0; p.onGround = false; emit('jump', { x: p.x + p.w / 2, y: p.y + p.h }); }
  else if (pressedNow && !p.onGround && p.dj) { // pulo duplo: uma pirueta no ar
    p.dj = false; p.buffer = 0; p.vy = JUMP_V * 0.86; p.djT = 0.42; if (dir) p.vx = dir * Math.max(Math.abs(p.vx), speed * 0.8);
    emit('jump2', { x: p.x + p.w / 2, y: p.y + p.h / 2 });
  }
  // pulo variável (soltar o pulo corta a subida); o impulso do redemoinho e do toldo não é cortado, senão o quique morre no meio
  if ((locked || !I.jump) && p.vy < -300 && !(p.boostT > 0)) p.vy += GRAV * 1.4 * dt;
  const hang = !p.onGround && I.jump && !locked && Math.abs(p.vy) < 130 ? 0.55 : 1; // flutua um instante no topo do pulo
  // planar (fase 2 em diante): segurando o pulo no ar, depois do topo, a bandana abre como asa-delta e a queda fica lenta;
  // em cima de uma fogueira o ar quente levanta, até o topo da coluna
  const lifted = C.GLIDE && !(S.fireOff > 0) && C.fires.some(f => inColumn(p, f));
  if (p.onGround || pressedNow) p.landLock = false; // (a trava do planar depois de cair solta ao pisar ou ao apertar o pulo de novo)
  const gl = C.GLIDE && !p.onGround && !locked && I.jump && !p.landLock && p.djT <= 0 && !(p.noGlide > 0) && !(p.hurtT > 0) && (p.vy > -40 || p.gliding);
  if (gl && !p.gliding) emit('glide', { x: p.x + p.w / 2, y: p.y });
  p.gliding = gl;
  // com o ovo cozido (planar turbinado) a queda é mais lenta e o ar quente levanta mais forte
  const fall = p.egg > 0 ? C.EGG.fall : 135, lift = p.egg > 0 ? C.EGG.lift : C.FIRE.lift;
  if (gl && lifted) p.vy += (lift - p.vy) * Math.min(1, dt * 2.6);
  // planando a queda chega a 135 px/s e para aí (antes a conta deixava ~190 e mudava com a taxa de quadros);
  // vindo de uma queda rápida, ele freia suave até 135
  else if (gl) { if (p.vy < fall) p.vy = Math.min(fall, p.vy + GRAV * 0.3 * dt); else p.vy += (fall - p.vy) * Math.min(1, dt * 9); }
  else p.vy = Math.min(p.vy + GRAV * hang * dt, 1200);
  if (gl && lifted && p.y < C.FIRE.top + 20) p.vy = Math.max(p.vy, -60); // no alto da coluna ele fica pairando

  p.x += p.vx * dt;
  p.x = Math.max(S.arena ? ARENA_X + 4 : 0, Math.min(LEVEL_END - p.w - 4, p.x));
  for (const s of SOLIDS) if (!s.oneWay && solid(s) && overlap(p, s)) { if (p.vx > 0) p.x = s.x - p.w; else if (p.vx < 0) p.x = s.x + s.w; }
  const prevBottom = p.y + p.h;
  p.y += p.vy * dt;
  const wasGround = p.onGround; p.onGround = false; p.on = null;
  for (const s of SOLIDS) {
    if (!solid(s) || !overlap(p, s)) continue;
    if (s.oneWay) { if (p.vy >= 0 && prevBottom <= s.y + 2 + Math.max(0, -(s.dy || 0))) { p.y = s.y - p.h; p.vy = 0; p.onGround = true; p.on = s;
      if (s.bounce) { p.vy = -1080; p.boostT = 0.8; p.onGround = false; p.on = null; p.dj = true; emit('bounce', { x: p.x + p.w / 2, y: s.y }); } } } // toldo: cama elástica
    else if (p.vy >= 0) { p.y = s.y - p.h; p.vy = 0; p.onGround = true; }
    else { p.y = s.y + s.h; p.vy = 0; }
  }
  if (p.onGround) p.gliding = false;
  if (p.onGround && !wasGround) { p.landT = 0.18; emit('land', { x: p.x + p.w / 2, y: p.y + p.h }); }
  { if (C.TUB && playing && !S.revealed.pescaria && Math.abs(p.x + p.w / 2 - C.TUB.x) < C.TUB.w / 2 && p.y + p.h >= GROUND - 2) { S.revealed.pescaria = true; emit('splash', { x: C.TUB.x, y: GROUND }); emit('banner', { text: 'Pescaria!' }); } }
  p.landT = Math.max(0, p.landT - dt);
  if (p.onGround && p.y + p.h >= GROUND - 1) p.safeX = p.x;
  S.dustT -= dt;
  if (p.onGround && Math.abs(p.vx) > 160 && S.dustT <= 0) { S.dustT = 0.06; emit('dust', { x: p.x + p.w / 2 - p.face * 14, y: p.y + p.h, dir: -p.face }); }
  // (2.0) passos: um toque a cada passada (a distância entre dois apoios das patas), com o piso em que ele está
  if (p.onGround && Math.abs(p.vx) > 40) { S.stepD = (S.stepD || 0) + Math.abs(p.vx) * dt; if (S.stepD > 58) { S.stepD = 0; emit('step', { x: p.x + p.w / 2, wood: C.FASE >= 2 && p.y + p.h < GROUND - 1 }); } } else S.stepD = 40;

  if (p.orbit) { const s = C.SWIRLS[p.orbit.i], d = s.d || 1, R = s.r * 0.62; p.orbit.a += d * C.SWIRL.w * dt;
    p.x = s.x + Math.cos(p.orbit.a) * R - p.w / 2; p.y = s.y + Math.sin(p.orbit.a) * R - p.h / 2; p.vx = 0; p.vy = 0; p.onGround = false; p.gliding = false;
    p.face = -Math.sin(p.orbit.a) * d >= 0 ? 1 : -1; }
  // buraco
  if (p.y > H + 80) {
    if (!playing) { p.y = H + 80; p.vy = 0; }
    else if (C.GLIDE_TUT && !S.tut.learned && p.x + p.w / 2 > C.GLIDE_TUT.edge - 60 && p.x < C.GLIDE_TUT.land + 40) { // aula do planar: volta para a beirada, sem perder coração
      Object.assign(p, C.GLIDE_TUT.kind === 'swirl' ? { x: C.GLIDE_TUT.edge - 160, y: GROUND - p.h, onGround: true } : { x: C.GLIDE_TUT.edge - 110, y: 330 - p.h - 40 }, { vx: 0, vy: 0, inv: 0.6, gliding: false, landLock: true, orbit: null });
      S.tut.tries = (S.tut.tries || 0) + 1; S.tut.slowed = false; emit('tutorial', { kind: C.GLIDE_TUT.kind === 'swirl' ? 'swirlRetry' : 'glideRetry' }); }
    else {
      p.hp--; S.hpLost++; S.trauma = 0.6; emit('hurt', { x: p.x, y: H });
      if (p.hp <= 0) { S.mode = 'lose'; emit('lose', stats()); }
      // (2.1) antes ele reaparecia 110 px acima do chão; quem segurava o pulo (natural, estava planando) saía planando de
      // volta para o mesmo buraco: três quedas seguidas e a morte. Agora volta de pé no chão firme e só plana depois de pisar.
      // e com folga da beirada: de pé, inteiro em cima do chão, a 100 px da quina
      else { const g = C.grounds.find(([g0, gw]) => p.safeX >= g0 - 2 && p.safeX <= g0 + gw + 2) || C.grounds[0]; /* (o pé de trás ainda está no chão) */
        const bx = Math.max(g[0] + 20, Math.min(g[0] + g[1] - p.w - 100, p.safeX - 40 * p.face));
        Object.assign(p, { x: bx, y: GROUND - p.h, vx: 0, vy: 0, inv: 1.6, onGround: true, gliding: false, landLock: true }); }
    }
  }

  if (playing && C.GLIDE) {
    // a fogueira não machuca: é nela que o Timtim pula para subir no ar quente (machucar ali só atrapalhava)
    // dicas na hora certa: o planar antes do primeiro vão, o ar quente antes da primeira fogueira
    const GT = C.GLIDE_TUT;
    const sw = GT && GT.kind === 'swirl', K = k => (sw ? 'swirl' : 'glide') + k;
    if (GT && !S.tut.glide && p.x + p.w > GT.edge - 240) { S.tut.glide = true; emit('tutorial', { kind: K('Edge') }); }
    if (sw && !S.tut.learned && !S.tut.slowed && p.orbit && p.x > GT.edge - 60) { S.tut.slowed = true; S.slowT = 0.9; emit('tutorial', { kind: 'swirlHold' }); } // dentro do redemoinho do vão: o tempo desacelera e a dica diz quando soltar
    // pulou o vão sem planar: o tempo desacelera um instante e a dica volta, para dar tempo de segurar o pulo
    if (GT && !sw && !S.tut.learned && !S.tut.slowed && !p.onGround && !p.gliding && p.vy > 60 && p.x > GT.edge - 20 && p.x < GT.land - 80) { S.tut.slowed = true; S.slowT = 0.9; emit('tutorial', { kind: 'glideHold' }); }
    if (GT && !S.tut.learned && p.onGround && p.x > GT.land) { S.tut.learned = true; emit('tutorial', { kind: K('Ok') }); }
    if (FASE === 2 && !S.tut.fire && p.x > 3130) { S.tut.fire = true; emit('tutorial', { kind: 'fire' }); }
    if (FASE === 2 && !S.tut.dance && p.x > 4380) { S.tut.dance = true; emit('tutorial', { kind: 'dance' }); }
    // fase 3: as três coisas novas, cada uma na hora em que aparece pela primeira vez
    if (FASE === 3 && !S.tut.swirl && p.x > 560) { S.tut.swirl = true; emit('tutorial', { kind: 'swirl' }); }
    if (FASE === 3 && !S.tut.bounce && p.x > 4880) { S.tut.bounce = true; emit('tutorial', { kind: 'bounce' }); }
    if (FASE === 3 && !S.tut.blink && p.x > 6260) { S.tut.blink = true; emit('tutorial', { kind: 'blink' }); }
    if (C.HOOP && !S.revealed.argola && Math.hypot(p.x + p.w / 2 - C.HOOP.x, p.y + p.h / 2 - C.HOOP.y) < C.HOOP.r) { S.revealed.argola = true; emit('hoop', C.HOOP); emit('banner', { text: FASE === 3 ? 'Tubo dourado!' : 'Biscoito dourado!' }); }
    // chegada: o mastro de São João (só sem chefe; no Arraial a vitória é derrotar o lobo-guará)
    if (!C.FOX && p.x + p.w / 2 > C.GOAL_X) { S.mode = 'winning'; S.winT = 0; p.gliding = false; emit('goal', { x: C.MASTRO_X });
      S.friends.forEach((f, i) => { f.home = C.MASTRO_X - 150 + i * 260; f.given = true; f.follow = 0; }); }
  }
  if (playing) for (const t of C.trails) if (!S.revealed[t.id] && C.TOY && Math.hypot(p.x + p.w / 2 - C.TOY.x, p.y - C.TOY.y) < 150) { S.revealed[t.id] = true; emit('reveal', { id: t.id, x: t.at, y: t.plats[0][1] }); }
  if (playing) {
    // checkpoints
    C.checkpoints.forEach((cx, i) => { if (i > S.checkpoint && p.x > cx) { S.checkpoint = i; emit('checkpoint', { index: i, x: cx }); } });
    // itens
    for (const it of S.items) {
      if (it.got || (it.trail && !S.revealed[it.trail])) continue;
      const box = { x: it.x - 20, y: it.y - 20, w: 40, h: 40 };
      if (!overlap(p, box)) continue;
      it.got = true;
      if (it.type === 'cookie') { S.cookies++; emit('cookie', it); }
      if (it.type === 'gold') { S.gold++; emit('power', it); emit('gold', it); }
      if (it.type === 'choco') { if (p.mega <= 0) { p.slow = 5; p.fast = 0; emit('choco', it); } }
      if (it.type === 'toy') { S.toy = true; S.hitstop = 0.1; emit('toy', it); emit('banner', { important: true, text: FASE === 3 ? 'Brinquedo perdido: o Girassol de Apito!' : FASE === 2 ? 'Brinquedo perdido: a Sanfoninha!' : 'Brinquedo perdido: o Patinho!' }); }
      if (it.type === 'bilhete') { S.notes++; emit('note', { x: it.x, y: it.y, text: C.NOTES[it.idx].text, n: S.notes, total: C.NOTES.length }); }
    }
  }

  // amigos: quando o Timtim chega perto, dão um pulinho e jogam um biscoito de presente
  const pcx = p.x + p.w / 2;
  for (const f of S.friends) {
    f.t += dt; f.hop = Math.max(0, f.hop - dt); f.follow = Math.max(0, f.follow - dt);
    // corre ao encontro do Timtim, acompanha uns passos depois do presente e volta para o seu lugar
    const seen = playing && Math.abs(pcx - f.home) < 460, chase = seen && (!f.given || f.follow > 0);
    const goal = Math.max(f.home - 20, Math.min(f.home + 280, chase ? pcx - Math.sign(pcx - f.x) * 70 : f.home));
    if (S.friendsHome && !S.cine) { S.friends.forEach((g, i) => { g.home = S.friendsHome[i]; g.rush = 4; }); S.friendsHome = null; } // a apresentação acabou: entram
    f.rush = Math.max(0, (f.rush || 0) - dt);
    const want = f.hop > 0.35 || Math.abs(goal - f.x) < 10 ? 0 : Math.sign(goal - f.x) * (chase || !playing || f.rush > 0 ? 260 : 130);
    f.vx += (want - f.vx) * Math.min(1, dt * 9);
    // amigos não andam no ar: se o próximo passo sai do chão (beirada de um buraco), param na beirada
    { const nx = f.x + f.vx * dt, edge = nx + Math.sign(f.vx) * 16; if (groundAt(f.x) && !groundAt(edge)) f.vx = 0; else f.x = nx; }
    if (Math.abs(f.vx) > 30) f.face = Math.sign(f.vx); else if (seen || !playing) f.face = pcx < f.x ? -1 : 1;
    if (playing && !f.given && Math.abs(pcx - f.x) < 120) {
      f.given = true; f.hop = 0.9; f.follow = 3.2; S.gifts.push({ sx: f.x + f.face * 18, sy: GROUND - 58, x: f.x, y: GROUND - 58, t: 0, kind: S.friends.indexOf(f) });
      emit('friend', { x: f.x, y: GROUND - 70, kind: f.kind });
    }
  }
  for (let i = S.loot.length - 1; i >= 0; i--) { const c = S.loot[i]; c.t += dt; if (c.t < 0) continue; // os biscoitos do prêmio saltam do pombo e voam até o Timtim
    if (c.t < 0.42) { c.vy += GRAV * 0.55 * dt; c.x += c.vx * dt; c.y += c.vy * dt; c.hx = c.x; c.hy = c.y; }
    else { const k = Math.min(1, (c.t - 0.42) / 0.28), q = k * k; c.x = c.hx + (pcx - c.hx) * q; c.y = c.hy + (p.y + p.h / 2 - c.hy) * q;
      if (k >= 1) { S.loot.splice(i, 1); S.cookies++; emit('cookie', { x: c.x, y: c.y }); } } }
  for (let i = S.gifts.length - 1; i >= 0; i--) {
    const g = S.gifts[i]; g.t += dt / 0.8; const k = Math.min(1, g.t), e = k * k * (3 - 2 * k);
    g.x = g.sx + (pcx - g.sx) * e; g.y = g.sy + (p.y + p.h / 2 - g.sy) * e - Math.sin(k * Math.PI) * 110;
    if (k >= 1) {
      S.gifts.splice(i, 1); if (S.mode !== 'play' && S.mode !== 'winning') continue; if (!g.fight && C.GIFT_ITEM !== 'ovo') S.cookies += C.GIFT; p.hp = Math.min(3, p.hp + 1);
      const pw = S.friends[g.kind] && S.friends[g.kind].power;
      p.slow = 0; if (pw === 'none') { /* só o biscoito e o coração */ } else if (pw === 'egg') { p.egg = C.EGG.time; emit('egg', { x: g.x, y: g.y }); }
      else if (pw === 'fast' || (!pw && g.kind === 0)) p.fast = 8; else p.mega = 9;
      emit('gift', { x: g.x, y: g.y }); emit('power', g);
    }
  }

  // pombos
  for (const e of S.enemies) {
    if (!e.alive) { if (FASE === 3) { e.y -= 300 * dt; e.x -= 180 * dt; } else { e.dy += GRAV * dt; e.y += e.dy * dt; } continue; } // corvo pisado sai voando
    e.t += dt;
    if (FASE === 2 && !e.choca) { const d = (p.x + p.w / 2) - (e.x + e.w / 2), near = playing && Math.abs(d) < 230 && Math.abs(p.y - e.y) < 220;
      e.bolt = Math.max(0, (e.bolt || 0) - dt);
      if (near && !e.bolt) e.dir = d > 0 ? -1 : 1; // foge para longe do Timtim
      if (near && !e.scared) emit('cluck', { x: e.x + e.w / 2, y: e.y });
      e.scared = near || e.bolt > 0; const sp = e.bolt > 0 ? 250 : near ? 185 : 70; e.x += e.dir * sp * dt;
      const hop = e.scared ? Math.abs(Math.sin(e.t * (e.bolt > 0 ? 13 : 10))) * (e.bolt > 0 ? 40 : 22) : 0; e.y = GROUND - 30 - hop; // pulinhos de susto
      if (e.x < e.a || e.x > e.b) { e.x = Math.max(e.a, Math.min(e.b, e.x)); if (near && !e.bolt) { e.bolt = 0.6; e.dir = d > 0 ? 1 : -1; emit('cluck', { x: e.x + e.w / 2, y: e.y }); } else if (!e.bolt) e.dir = e.x <= e.a ? 1 : -1; } // encurralada: dispara passando por ele
    } else if (e.choca) { // a galinha choca: parada → aviso → pulo (com marca) → cansada
      e.stT += dt; const ex = e.x + e.w / 2, d = (p.x + p.w / 2) - ex; e.cd = Math.max(0, e.cd - dt);
      if (e.st === 'parada') { e.dir = d > 0 ? 1 : -1; e.y = GROUND - e.h; if (playing && !S.cine && !e.cd && Math.abs(d) > CHOCA.near[0] && Math.abs(d) < CHOCA.near[1] && Math.abs(p.y + p.h - GROUND) < 160) { e.st = 'aviso'; e.stT = 0; emit('chocaWarn', { x: ex, y: e.y, first: !S.chocaSeen }); S.chocaSeen = true; } }
      else if (e.st === 'aviso') { e.dir = d > 0 ? 1 : -1; if (e.stT > CHOCA.warn) { e.st = 'pulo'; e.stT = 0; const T = 2 * -CHOCA.vy / GRAV;
          e.tx = Math.max(e.a, Math.min(e.b, p.x + p.w / 2)); e.vy = CHOCA.vy; e.vx = (e.tx - ex) / T; emit('chocaJump', { x: ex, y: e.y }); } }
      else if (e.st === 'pulo') { e.vy += GRAV * dt; e.x += e.vx * dt; e.y += e.vy * dt; if (e.vx) e.dir = Math.sign(e.vx);
        if (e.y + e.h >= GROUND && e.vy > 0) { e.y = GROUND - e.h; e.vy = 0; e.vx = 0; e.st = 'cansada'; e.stT = 0; S.trauma = Math.min(1, S.trauma + 0.2); emit('land', { x: e.x + e.w / 2, y: GROUND }); } }
      else if (e.st === 'cansada') { if (e.stT > CHOCA.tired) { e.st = 'parada'; e.stT = 0; e.cd = CHOCA.cd; } }
      else if (e.st === 'ninho') { e.dir = 1; e.x += 160 * dt; e.y = GROUND - e.h - Math.abs(Math.sin(e.t * 12)) * 14; if (e.x > e.b + 60) e.st = 'longe'; continue; } // desistiu: volta para o ninho
      else continue;
      if (!playing || !overlap(p, e)) continue;
      if (p.vy > 0 && (prevBottom <= e.y + 18 || p.y + p.h / 2 < e.y + e.h / 2) && e.st !== 'pulo') { p.vy = -600; S.hitstop = 0.05;
        emit('cluck', { x: e.x + e.w / 2, y: e.y }); emit('henBounce', { x: e.x + e.w / 2, y: e.y });
        if (e.st === 'cansada') { e.st = 'ninho'; e.stT = 0; emit('chocaGiveUp', { x: e.x + e.w / 2, y: e.y }); } continue; }
      if (e.st === 'pulo' && e.vy > 0) { if (!(p.shrugT > 0)) hurt(e.x + e.w / 2); continue; } // só a queda do pulo machuca
      if (!(p.shrugT > 0)) { const dd = Math.sign(p.x + p.w / 2 - (e.x + e.w / 2)) || -1; p.vx = dd * 330; p.vy = Math.min(p.vy, -260); p.shrugT = 0.3; emit('foxBump', { x: e.x + e.w / 2, y: p.y + p.h / 2 }); } // encostar nela parada só empurra
      continue;
    } else if (e.swoop) { // o rasante: pousado → aviso (0,7 s, ele se arrepia e arrulha) → desce em curva e passa rente ao chão a 520 px/s
      e.stT += dt; const ex = e.x + e.w / 2, d = ex - (p.x + p.w / 2);
      if (e.st === 'pousado') { if (playing && !S.cine && d > 120 && d < 470) { e.st = 'aviso'; e.stT = 0; emit('swoopWarn', { x: ex, y: e.y }); } }
      else if (e.st === 'aviso') { if (e.stT > 0.7) { e.st = 'rasante'; e.stT = 0; e.x0 = e.x; e.y0 = e.y; emit('swoop', { x: ex, y: e.y }); } }
      else if (e.st === 'rasante') { e.x -= 520 * dt; const k = Math.min(1, (e.x0 - e.x) / 220); e.y = e.y0 + (GROUND - 34 - e.y0) * (1 - (1 - k) * (1 - k));
        if (e.x0 - e.x > 1000 || e.x < S.cam.x - 120) { e.st = 'foi'; e.stT = 0; } }
      else { e.x -= 420 * dt; e.y -= 360 * dt; continue; } // foi embora voando
      if (e.st !== 'rasante') continue; // pousado no alto, não encosta em ninguém
    } else { e.x += e.dir * 70 * dt; if (e.x < e.a) { e.x = e.a; e.dir = 1; } if (e.x > e.b) { e.x = e.b; e.dir = -1; } }
    if (!playing || !overlap(p, e)) continue;
    // caindo por cima (mesmo com ela dando pulinhos de susto): quica e ela foge
    if (FASE === 2 && (p.mega > 0 || (p.vy > 0 && (prevBottom <= e.y + 18 || p.y + p.h / 2 < e.y + e.h / 2)))) { if (p.mega <= 0) p.vy = -560; e.bolt = 0.8; e.dir = (e.x + e.w / 2) < p.x + p.w / 2 ? -1 : 1; e.scared = true; S.hitstop = 0.04;
      emit('cluck', { x: e.x + e.w / 2, y: e.y }); emit('henBounce', { x: e.x + e.w / 2, y: e.y }); continue; }
    if (FASE === 2 && (e.bolt > 0 || p.shrugT > 0)) continue;
    if (p.mega > 0 || (p.vy > 0 && prevBottom <= e.y + 14)) {
      e.alive = false; e.dy = -400; S.hitstop = 0.05; S.trauma = Math.min(1, S.trauma + 0.25);
      if (p.mega <= 0) p.vy = -560;
      emit('stomp', { x: e.x + e.w / 2, y: e.y, boss: false });
      if (FASE === 1) for (let k = 0; k < LOOT; k++) S.loot.push({ x: e.x + e.w / 2, y: e.y, vx: (k - 1) * 150, vy: -520 - (k % 2) * 90, t: -k * 0.05 }); // o prêmio
    } else hurt(e.x + e.w / 2);
  }

  // o espantalho da festa (Arraial, tela 7): o ensaio da crina. Pulo comum na cabeça só quica; caindo PLANANDO em cima,
  // ele tomba e solta biscoitos. Encostar de lado só empurra. Depois de tombado, não atrapalha mais.
  if (S.scare) { const sc = S.scare, K = C.SCARE; sc.t += dt; sc.wob = Math.max(0, sc.wob - dt);
    const box = { x: K.x - K.w / 2, y: GROUND - K.h, w: K.w, h: K.h };
    if (playing && !sc.hit && overlap(p, box)) {
      if (p.vy > 0 && (prevBottom <= box.y + 30 || p.y + p.h < box.y + 40)) {
        if (p.gliding) { sc.hit = true; sc.t = 0; p.vy = -720; S.hitstop = 0.1; S.trauma = Math.min(1, S.trauma + 0.35); emit('stomp', { x: K.x, y: box.y, boss: false }); emit('scareHit', { x: K.x, y: box.y });
          for (let k = 0; k < K.loot; k++) S.loot.push({ x: K.x, y: box.y + 10, vx: (k - (K.loot - 1) / 2) * 120, vy: -520 - (k % 2) * 90, t: -k * 0.05 }); }
        else { p.vy = -600; p.shrugT = 0.35; sc.wob = 0.6; emit('scareBounce', { x: K.x, y: box.y }); } }
      else if (!(p.shrugT > 0)) { const dd = Math.sign(p.x + p.w / 2 - K.x) || -1; p.vx = dd * 300; p.vy = Math.min(p.vy, -200); p.shrugT = 0.25; sc.wob = 0.5; emit('foxBump', { x: K.x, y: p.y + p.h / 2 }); } } }

  // arena
  if (playing && C.BOSS && !S.arena && p.x > ARENA_X + 120) {
    S.arena = true;
    // os chihuahuas entram juntos pela esquerda depois da apresentação do chefão e ficam um em cada canto, prontos para jogar a bolinha
    // (antes o Elvis entrava pela direita, colado no Furtão, ainda na apresentação: parecia parceiro dele)
    friendsWait([ARENA_X + 50, ARENA_X + W - 70]);
    if (!S.bossSeen) { S.bossSeen = true; S.cine = { type: 'boss', t: 0, dur: 3.4, barks: 0 }; emit('bossIntro'); }
    else emit('rematch');
  }
  if (S.arena && C.BOSS) updateBoss(dt, prevBottom, playing);
  if (playing && C.FOX && !S.arena && p.x > ARENA_X + 120) { S.arena = true;
    friendsWait([ARENA_X + 190, ARENA_X + W - 210]);
    scatterHens(); if (FASE !== 3) S.fox.state = 'idle'; S.fox.vx = 0; S.fox.dir = -1; S.fox.cd = Math.max(S.fox.cd || 0, 1.6); // sem teleporte: ele continua de onde estava caçando (antes sumia e reaparecia do outro lado)
    if (!S.bossSeen) { S.bossSeen = true; S.cine = { type: 'fox', t: 0, dur: 3.2 }; emit('foxIntro'); } else emit('rematch'); }
  if (C.FOX && C.PREFIGHT && !S.arena) preFight(dt);
  if (FASE === 3) { updateTubes(dt, playing); updatePerch(dt, prevBottom, playing); }
  if (C.FOX) updateRunners(dt, prevBottom, playing);
  if (S.arena && C.FOX) (FASE === 3 ? updateCrow : updateFox)(dt, prevBottom, playing);
  updateVanGogh(dt);

  // câmera
  const cam = S.cam;
  // (4/12) planando ou solto do redemoinho, a câmera olha mais longe para o pouso entrar na tela antes (no toque, menos: os botões de andar ficam no canto esquerdo). Só desliza, não afasta
  const lookK = p.gliding || p.launchT > 0 ? (TOQUE ? 0.42 : 0.52) : 0.32;
  cam.look += (Math.max(-190, Math.min(190, p.vx * lookK)) - cam.look) * Math.min(1, dt * 2.5);
  // no celular ele fica um pouco mais para o meio da tela, longe dos botões de andar no canto
  const want = S.arena ? ARENA_X : Math.max(0, Math.min(ARENA_X, p.x - W * (TOQUE ? 0.45 : 0.4) + cam.look));
  cam.x += (want - cam.x) * Math.min(1, dt * 5);
  const wantY = S.arena ? Math.max(C.FOX ? -170 : -60, Math.min(FASE === 3 ? -50 : 0, (p.y + p.h - (GROUND - 150)) * (C.FOX ? 0.45 : 0.3))) : Math.max(-260, Math.min(0, (p.y + p.h - (GROUND - 70)) * 0.6)); // sobe junto quando ele vai alto (planando, a argola): não fica colado no placar
  cam.y += (wantY - cam.y) * Math.min(1, dt * 3.4);
};

function updateThief(rdt) {
  const q = S.thief; if (!q) return; q.t += rdt;
  const p = S.player, stop = p.x + p.w / 2 + 330;
  if (q.t < STEAL.inT) { const k = q.t / STEAL.inT; q.state = 'run'; q.dir = 1; q.x = -260 + (stop + 260) * (1 - (1 - k) * (1 - k)); }
  else if (q.t < STEAL.laughT) { // vira para o Timtim e ri com o macaco na boca
    if (q.state !== 'laugh') { q.state = 'laugh'; q.dir = -1; q.x = stop; emit('laugh', { x: q.x, y: GROUND - 120 }); }
  } else { q.state = 'run'; q.dir = 1; q.x += 980 * rdt; if (q.x > S.cam.x + W + 400) S.thief = null; }
  if (S.thief && q.x > S.cam.x - 60) p.face = q.x > p.x ? 1 : -1; // só se vira quando o ladrão aparece na tela
}
function updatePrize(rdt) {
  const m = S.prize; if (!m) return; m.t += rdt;
  if (!m.rest) { const dt = rdt * S.timeScale; m.vy += GRAV * dt; m.x += m.vx * dt; m.y += m.vy * dt; m.spin += dt * 9;
    if (m.y >= GROUND - 30 && m.vy > 0) { m.y = GROUND - 30; m.rest = true; m.t = 0; m.spin = 0; emit('monkeyLand', { x: m.x, y: GROUND }); } }
}
function throwBall() {
  const b = S.boss, f = S.friends[b.thrower++ % 2], fromLeft = f.home < ARENA_X + W / 2;
  // cai do lado oposto ao do Brutão, para ele precisar atravessar a arena (e o Timtim ter tempo de chegar)
  const bx = b.x + b.w / 2, tx = bx > ARENA_X + W / 2 ? ARENA_X + 170 + Math.random() * 220 : ARENA_X + W - 390 + Math.random() * 220;
  S.ball = { x: f.x, y: GROUND - 56, vx: (tx - f.x) / 1.15, vy: -620, rest: false, held: false };
  f.hop = 0.7; f.face = fromLeft ? 1 : -1;
  emit('throw', { x: f.x, y: GROUND - 60, kind: f.kind });
}
function updateBall(dt) {
  const q = S.ball; if (!q || q.held) return;
  if (q.rest) return;
  q.vy += GRAV * 0.75 * dt; q.x += q.vx * dt; q.y += q.vy * dt;
  if (q.x < ARENA_X + 20) { q.x = ARENA_X + 20; q.vx = Math.abs(q.vx) * 0.6; }
  if (q.x > ARENA_X + W - 20) { q.x = ARENA_X + W - 20; q.vx = -Math.abs(q.vx) * 0.6; }
  if (q.y > GROUND - 14) { q.y = GROUND - 14; if (q.vy > 140) emit('ballBounce', { x: q.x, y: GROUND }); q.vy = -q.vy * 0.48; q.vx *= 0.72; if (Math.abs(q.vy) < 90) { q.vy = 0; q.vx = 0; q.rest = true; } }
}
function updateBoss(dt, prevBottom, playing) {
  const p = S.player, b = S.boss, ph = Math.max(0, Math.min(2, 3 - b.hp));
  const cine = S.cine && S.cine.type === 'boss' ? S.cine : null;
  if (cine) { // apresentação: o Brutão late duas vezes para a câmera
    const n = cine.t > 1.7 ? 2 : cine.t > 1.0 ? 1 : 0;
    if (n > cine.barks) { cine.barks = n; b.state = 'bark'; b.t = 0; emit('bigBark', { x: b.x + b.w / 2, y: b.y }); S.trauma = Math.min(1, S.trauma + 0.3); }
  }
  b.hurt = Math.max(0, b.hurt - dt); b.landT = Math.max(0, b.landT - dt); b.turnT = Math.max(0, b.turnT - dt); b.t += dt;
  const bx = b.x + b.w / 2, pcx = p.x + p.w / 2, onGround = b.y + b.h >= GROUND - 0.5;
  if (b.hp <= 0) { b.vy += GRAV * dt; b.y = Math.min(GROUND - b.h, b.y + b.vy * dt); b.x += b.vx * dt; b.vx *= 0.97; return; }
  const face = d => { if (d && d !== b.dir) { b.dir = d; b.turnT = 0.25; } };
  const go = (st) => { b.state = st; b.t = 0; };
  const idle = cd => { go('idle'); b.cd = cd; };

  updateBall(dt);
  // a bolinha: chega de tempos em tempos, quando ele não está no meio de um ataque
  // (o relógio corre sempre; se ele estiver no meio de uma investida ou salto, a bolinha espera ele terminar)
  if (!cine && playing && !S.ball && !['alert', 'fetch', 'chew', 'hurt'].includes(b.state)) { b.ballT -= dt; if (b.ballT <= 0 && ['idle', 'bark', 'bonk', 'land'].includes(b.state)) { throwBall(); go('alert'); } }

  if (cine || !playing) b.vx *= 0.9;
  else switch (b.state) {
    case 'idle': { // anda devagar na direção do Timtim e escolhe o próximo ataque
      face(Math.sign(pcx - bx)); b.vx += (b.dir * (70 + ph * 25) - b.vx) * Math.min(1, dt * 3);
      b.cd -= dt;
      if (b.cd <= 0 && onGround) {
        const pool = ['charge'].concat(ph >= 1 ? ['bark'] : [], ph >= 2 ? ['pound'] : []);
        /* Saquinho em vez de sorteio (28/11/2026). Antes era pick[Math.random()], então quantos
           saltos (pound) caíam numa partida era sorte, e a mesma luta custava 2 ou 4 corações.
           Agora os ataques entram num saquinho embaralhado e saem um por vez: em cada rodada de
           três, cada ataque sai exatamente uma vez. Quem joga continua sem saber qual vem agora
           (a ordem é embaralhada), mas duas partidas custam o mesmo. Não muda ataque nenhum. */
        if (!b.bag || !b.bag.length || b.bagPool !== pool.join()) {
          b.bagPool = pool.join();
          const saco = pool.slice();
          for (let i = saco.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); const t = saco[i]; saco[i] = saco[j]; saco[j] = t; }
          if (saco.length > 1 && saco[0] === b.last) saco.push(saco.shift()); /* nunca o mesmo duas vezes seguidas */
          b.bag = saco;
        }
        b.atk = b.last = b.bag.shift(); go('wind');
      }
      break; }
    case 'wind': { // aviso do ataque: cava o chão, enche o peito ou se agacha — dá para ler o que vem
      b.vx *= 0.8; face(Math.sign(pcx - bx));
      if (b.atk === 'charge' && Math.random() < dt * 14) emit('dig', { x: bx - b.dir * 50, y: GROUND });
      if (b.t >= BOSS.wind[b.atk] * (ph === 2 ? 0.8 : 1)) {
        if (b.atk === 'charge') { go('charge'); b.vx = b.dir * BOSS.charge[ph]; emit('bark'); }
        else if (b.atk === 'bark') { go('bark'); S.waves.push({ x: bx + b.dir * 70, dir: b.dir, v: 430 + ph * 70, t: 0 }); if (ph >= 2) S.waves.push({ x: bx - b.dir * 70, dir: -b.dir, v: 380, t: 0 }); emit('bigBark', { x: bx, y: b.y }); S.trauma = Math.min(1, S.trauma + 0.3); }
        else { go('jump'); b.tx = Math.max(ARENA_X + 90, Math.min(ARENA_X + W - 90, pcx)); b.vy = -1050; b.vx = (b.tx - bx) / (2 * 1050 / GRAV); emit('bossJump', { x: bx, y: GROUND }); }
      }
      break; }
    case 'charge': // atravessa a arena até dar com a cara na parede
      if ((b.dir < 0 && b.x <= ARENA_X + 12) || (b.dir > 0 && b.x + b.w >= ARENA_X + W - 12)) { b.vx = 0; go('bonk'); S.trauma = Math.min(1, S.trauma + 0.4); emit('bonk', { x: b.dir < 0 ? b.x : b.x + b.w, y: GROUND - 50 }); }
      break;
    case 'bonk': b.vx *= 0.8; if (b.t > 0.7) idle(1.1 - ph * 0.2); break;
    case 'bark': b.vx *= 0.8; if (b.t > 0.75) idle(1.2 - ph * 0.25); break;
    case 'jump': if (onGround && b.t > 0.2) { b.vx = 0; go('land'); S.trauma = Math.min(1, S.trauma + 0.65); emit('pound', { x: bx, y: GROUND });
        S.waves.push({ x: bx + 80, dir: 1, v: 330, t: 0, small: true }, { x: bx - 80, dir: -1, v: 330, t: 0, small: true }); } break;
    case 'land': if (b.t > 0.55) idle(1.0); break;
    case 'alert': b.vx *= 0.7; face(Math.sign((S.ball ? S.ball.x : pcx) - bx)); if (b.t > 0.35) go('fetch'); break; // orelhas em pé: bolinha!
    case 'fetch': { // corre atrás da bolinha
      const q = S.ball; if (!q) { idle(0.5); break; }
      face(Math.sign(q.x - bx)); const d = q.x - (bx + b.dir * 55);
      b.vx += ((Math.abs(d) > 10 ? Math.sign(d) * 430 : 0) - b.vx) * Math.min(1, dt * 6);
      if (q.rest && Math.abs(d) < 26) { b.vx = 0; q.held = true; go('chew'); emit('chew', { x: q.x, y: GROUND }); }
      break; }
    case 'chew': b.vx = 0; if (S.ball) { S.ball.x = bx + b.dir * 58; S.ball.y = GROUND - 16; }
      if (b.t > BOSS.chew[ph]) { S.ball = null; b.ballT = BOSS.ballEvery[ph]; idle(0.5); emit('bark'); } break;
    case 'hurt': b.vx *= 0.85; if (b.t > 1.1) { b.ballT = BOSS.ballEvery[ph]; idle(0.7); emit('bigBark', { x: bx, y: b.y }); } break;
  }
  b.vy += GRAV * dt; b.x += b.vx * dt; b.y += b.vy * dt;
  if (b.y + b.h > GROUND) { if (b.vy > 350) b.landT = 0.24; b.y = GROUND - b.h; b.vy = 0; }
  b.x = Math.max(ARENA_X + 10, Math.min(ARENA_X + W - 10 - b.w, b.x));

  // ondas de choque do latido: correm pelo chão; é preciso pular
  for (let i = S.waves.length - 1; i >= 0; i--) {
    const w = S.waves[i]; w.t += dt; w.x += w.dir * w.v * dt;
    if (w.x < ARENA_X - 40 || w.x > ARENA_X + W + 40) { S.waves.splice(i, 1); continue; }
    const hh = w.small ? 22 : 34;
    if (playing && !cine && p.y + p.h > GROUND - hh && Math.abs(pcx - w.x) < 20 + p.w / 2 && p.mega <= 0) hurt();
  }

  if (!playing || cine) return;
  const hb = { x: b.x + 12, y: b.y + 10, w: b.w - 24, h: b.h - 10 };
  if (!overlap(p, hb)) return;
  // pular nele nunca tira coração: caindo por cima (mesmo nas costas, com ele andando ou investindo) conta como pisão.
  // O desenho do Furtão é mais alto que o corpo de colisão, então "por cima" é qualquer contato com o Timtim descendo
  // e com os pés acima da metade do corpo dele. Só esbarrar de lado, no chão, machuca.
  if (p.vy > 0 && (prevBottom <= b.y + 28 || p.y + p.h < b.y + b.h * 0.6)) {
    if (b.state === 'chew') { // pisão na cabeça enquanto ele está distraído: acerta!
      b.hp--; b.hurt = 0.4; go('hurt'); S.ball = null; p.vy = -760;
      // o acerto lança o Timtim para LONGE do Furtão e o deixa protegido um instante (sem piscar). Antes ele quicava reto e caía
      // colado no Furtão, que é largo: assim que ele se levantava, o encostão tirava um coração. O jogo punia o jogador logo depois do acerto.
      p.vx = (Math.sign(pcx - bx) || -b.dir) * 330; p.safeT = 1.1; p.pushT = 0.35;
      S.hitstop = 0.12; S.trauma = Math.min(1, S.trauma + 0.55);
      emit('stomp', { x: bx, y: b.y, boss: true });
      if (b.hp <= 0) {
        b.vy = -500; b.vx = -b.dir * 180; S.waves.length = 0;
        S.mode = 'winning'; S.winT = 0; S.slowT = 0.75;
        S.friends.forEach((f, i) => { f.home = Math.max(ARENA_X + 60, p.x - 120 - i * 85) + (p.x < ARENA_X + 300 ? 330 : 0); f.vx = 0; });
        // o Macaco Fedido pula do Furtão e cai bem do lado do Timtim
        const land = Math.max(ARENA_X + 60, Math.min(ARENA_X + W - 60, pcx + (bx > pcx ? 70 : -70))), vy = -980, T = 2 * -vy / GRAV;
        S.prize = { x: bx + b.dir * 50, y: b.y + 20, vx: (land - (bx + b.dir * 50)) / T, vy, rest: false, t: 0, spin: 0 };
        emit('finalBlow', { x: bx, y: b.y }); emit('monkeyFree', { x: bx, y: b.y });
      }
    } else { p.vy = -720; p.vx = (pcx < bx ? -1 : 1) * 280; p.dj = true; p.shrugT = 0.45; emit('shrug', { x: bx, y: b.y }); } // ele sacode o Timtim para o alto
  // depois da sacudida o Timtim ainda passa por dentro do corpo dele subindo: isso não é esbarrão, não tira coração
  // 'jump' entra na lista em 28/11/2026: o ataque 'pound' salta PARA ONDE O TIMTIM ESTÁ
  // (b.tx = pcx, acima), então quem se move não escapa — o alvo é fixado no começo do salto e, na
  // descida, o corpo dele cobre quem estiver ali. Medido com o jogador automático: 100% dos
  // corações perdidos na arena eram esbarrão no corpo, nenhum era onda, e três de quatro com ele
  // em 'jump' e o Timtim DENTRO do corpo dele, no ar. O perigo deste ataque são as duas ondas que
  // ele solta ao pousar: essas se leem e se pulam. O corpo caindo não dá janela de leitura.
  // 'land' entra junto: medido, o coração caía no INSTANTE do pouso, com o Timtim a 0 px do
  // centro do corpo. Excluir só o 'jump' não resolvia — a troca de estado acontece no mesmo
  // quadro em que ele encosta no chão. Os 0,55 s de 'land' são a janela para sair de baixo; as
  // duas ondas nascem a 80 px de cada lado e correm para fora, então quem ficou embaixo tem de
  // correr, mas não leva dano por ter sido esmagado.
  // Regressão: game/tests/furtao-pound.js.
  } else if (!['chew', 'hurt', 'bonk', 'jump', 'land'].includes(b.state) && p.mega <= 0 && !(p.shrugT > 0)) hurt();
}
})();
