// provar.js — a prova completa do Timtim, igual no Windows, no macOS e no Linux.
//
// Substitui o provar.sh, que só rodava no Linux: ele chamava python3 (no Windows é python ou py)
// e usava /dev/tcp, que o Git Bash não suporta. Aqui o servidor é Node, que os testes já exigem.
//
// Roda os três smoke tests, a evidência nos dois viewports obrigatórios e, se game.js mudou, as
// métricas (a regra dos 70%). Em caso de sucesso escreve production/evidencia/prova.ok — o recibo
// que .claude/hooks/gate-evidencia.sh confere.
//
// Uso: node game/tests/provar.js        (ou: npm run provar)
const http = require('http'), fs = require('fs'), path = require('path');
const { spawn, execFileSync } = require('child_process');

const RAIZ = path.join(__dirname, '..', '..');         // a raiz do repositório
const GAME = path.join(RAIZ, 'game');
const OUT = path.join(RAIZ, 'production', 'evidencia');
const RECIBO = path.join(OUT, 'prova.ok');
const TIPO = { '.html': 'text/html', '.js': 'text/javascript', '.json': 'application/json',
  '.png': 'image/png', '.jpg': 'image/jpeg', '.webp': 'image/webp', '.mp3': 'audio/mpeg',
  '.mp4': 'video/mp4', '.webmanifest': 'application/manifest+json', '.svg': 'image/svg+xml' };

function servidor() {
  return http.createServer((req, res) => {
    const rel = decodeURIComponent(req.url.split('?')[0]).replace(/^\/+/, '') || 'index.html';
    const alvo = path.join(GAME, rel);
    if (!path.resolve(alvo).startsWith(path.resolve(GAME))) { res.writeHead(403).end(); return; }
    fs.readFile(alvo, (e, b) => e
      ? res.writeHead(404).end()
      : res.writeHead(200, { 'Content-Type': TIPO[path.extname(alvo)] || 'application/octet-stream' }).end(b));
  });
}

// roda um teste e repassa a saída; devolve o código de saída
function rodar(arquivo, args = []) {
  return new Promise(ok => {
    const p = spawn(process.execPath, [path.join(__dirname, arquivo), ...args],
      { cwd: RAIZ, stdio: 'inherit' });
    p.on('close', c => ok(c === 0));
    p.on('error', e => { console.error('não deu para rodar ' + arquivo + ': ' + e.message); ok(false); });
  });
}

// game.js mudou? então as métricas entram (a regra dos 70%). Sem git, não arrisca: não roda.
function gameJsMudou() {
  try {
    execFileSync('git', ['diff', '--quiet', 'HEAD', '--', 'game/src/game.js'],
      { cwd: RAIZ, stdio: 'ignore' });
    return false;                       // saiu 0: sem mudança
  } catch (e) {
    return e.status === 1;              // saiu 1: mudou. Outro código: git indisponível
  }
}

(async () => {
  fs.mkdirSync(OUT, { recursive: true });
  fs.rmSync(RECIBO, { force: true });

  // Porta 0 = o sistema escolhe uma livre, e a URL vai por argumento para cada teste (todos
  // aceitam process.argv[2]). Com porta fixa, duas provas ao mesmo tempo colidiam.
  // Porta 8765 fixa: os testes proprios deste branch (ensaio-arraial, ensaio-quadro,
  // corvo-sem-papel, mapa-capa, rasante-fase1) tem a porta escrita no codigo e nao aceitam url
  // por argumento. Enquanto for assim, duas provas ao mesmo tempo colidem — e o erro diz isso.
  const srv = servidor();
  await new Promise((ok, erro) => {
    srv.once('error', e => erro(new Error(e.code === 'EADDRINUSE'
      ? 'a porta 8765 ja esta em uso: outra prova rodando, ou um servidor esquecido aberto'
      : e.message)));
    srv.listen(8765, '127.0.0.1', ok);
  });
  const url = `http://localhost:${srv.address().port}/`;

  let falhas = 0;
  // Os testes deste branch, todos. Os tres smoke primeiro; depois as regressoes proprias
  // (o rasante do pombo, o alcance da fase 1, o corvo sem efeito de papel, os ensaios dos dois
  // chefoes, o mapa e a capa).
  const TESTES = ['smoke.js', 'smoke-arraial.js', 'smoke-quadro.js', 'inicio.js', 'correcoes.js',
    'alcance-fase1.js', 'rasante-fase1.js', 'corvo-sem-papel.js', 'ensaio-arraial.js',
    'ensaio-quadro.js', 'mapa-capa.js', 'furtao-pound.js'];
  for (const t of TESTES) {
    console.log(`\n=== ${t} ===`);
    if (!await rodar(t, [url])) falhas++;
  }

  console.log('\n=== evidência (desktop + iphone) ===');
  if (!await rodar('evidencia.js', [OUT])) falhas++;

  // As fases em qualidade cheia (28/11/2026). O evidencia.js fotografa a tela de titulo em
  // ?q=0 — e q=0 DESLIGA sombra, profundidade de campo, bloom, nevoa e os fachos (setQuality,
  // render3d.js). Por 50 commits a unica prova visual do projeto foi uma capa com a direcao de
  // arte desligada, e foi assim que plataforma feia, cena escura e chefe invisivel passaram.
  // Aqui o jogo e fotografado por dentro, em ?q=2, nos dois viewports obrigatorios, e as 48
  // capturas viram duas folhas de contato: uma olhada, nao 48 arquivos.
  console.log('\n=== fases em qualidade cheia (desktop) ===');
  const FASES = path.join(OUT, 'fases'), FASES_CEL = path.join(OUT, 'fases-celular');
  if (!await rodar('capturar-fases.js', [FASES])) falhas++;
  console.log('\n=== fases em qualidade cheia (celular) ===');
  if (!await rodar('capturar-fases.js', [FASES_CEL, '--mobile'])) falhas++;
  console.log('\n=== folhas de contato ===');
  if (!await rodar('folha-contato.js', [FASES, path.join(OUT, 'folha-desktop.png')])) falhas++;
  if (!await rodar('folha-contato.js', [FASES_CEL, path.join(OUT, 'folha-celular.png')])) falhas++;

  if (gameJsMudou()) {
    console.log('\n=== métricas (game.js mudou: a regra dos 70%) ===');
    if (!await rodar('metricas.js', [url])) falhas++; // a URL vai junto: a porta é sorteada, não é mais a 8765
  }

  srv.close();

  if (falhas) {
    console.log(`\n${falhas} etapa(s) falharam — nenhum recibo escrito.`);
    process.exit(1);
  }
  fs.writeFileSync(RECIBO, new Date().toISOString() + '\n');
  console.log(`\nProva completa. Recibo: ${path.relative(RAIZ, RECIBO)}`);
  console.log('Olhe antes de dizer pronto:');
  console.log('  ' + path.join(path.relative(RAIZ, OUT), 'folha-desktop.png'));
  console.log('  ' + path.join(path.relative(RAIZ, OUT), 'folha-celular.png'));
})().catch(e => { console.error('provar.js quebrou: ' + e.message); process.exit(2); });
