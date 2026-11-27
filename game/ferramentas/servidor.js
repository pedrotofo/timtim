// Servidor local de testes do jogo (porta 8765): arquivos estáticos da pasta game/, aguentando muitos pedidos ao mesmo tempo
// (o http.server do Python recusava conexões quando a fase pedia dezenas de imagens juntas).
const http = require('http'), fs = require('fs'), path = require('path');
const ROOT = 'D:/Jobs/_Claude/Jogo Timtim/game';
const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css', '.png': 'image/png', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg',
  '.webp': 'image/webp', '.json': 'application/json', '.mp3': 'audio/mpeg', '.wav': 'audio/wav', '.svg': 'image/svg+xml', '.ttf': 'font/ttf', '.woff2': 'font/woff2' };
const srv = http.createServer((req, res) => {
  let p = decodeURIComponent(req.url.split('?')[0].split('#')[0]); if (p.endsWith('/')) p += 'index.html';
  const f = path.join(ROOT, path.normalize(p).replace(/^(\.\.[\/\\])+/, ''));
  if (!f.startsWith(path.normalize(ROOT))) { res.writeHead(403); return res.end(); }
  fs.readFile(f, (err, data) => { if (err) { res.writeHead(404); return res.end('404'); }
    res.writeHead(200, { 'Content-Type': TYPES[path.extname(f).toLowerCase()] || 'application/octet-stream', 'Cache-Control': 'no-store' }); res.end(data); });
});
srv.listen({ port: 8765, backlog: 1024 }, () => console.log('servidor na porta 8765'));
