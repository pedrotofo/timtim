#!/usr/bin/env node
// servir.js — sobe o jogo para jogar no navegador. Não há etapa de build: o game/ é estático.
//
// Existia um buraco bobo: os testes sabiam subir um servidor (cada um sobe o seu), e não havia
// como um humano simplesmente ABRIR o jogo. Era preciso lembrar de um python -m http.server.
//
// Uso:  npm run jogar          (porta 8080, ou PORT=xxxx)
//       npm run jogar -- 9000
const http = require('http'), fs = require('fs'), path = require('path');

const RAIZ = path.join(__dirname, '..'), GAME = path.join(RAIZ, 'game');
const PORTA = +(process.argv[2] || process.env.PORT || 8080);
const TIPO = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8',
  '.json': 'application/json', '.png': 'image/png', '.jpg': 'image/jpeg', '.webp': 'image/webp',
  '.mp3': 'audio/mpeg', '.mp4': 'video/mp4', '.webmanifest': 'application/manifest+json',
  '.svg': 'image/svg+xml', '.ico': 'image/x-icon', '.css': 'text/css; charset=utf-8' };

http.createServer((req, res) => {
  const rel = decodeURIComponent(req.url.split('?')[0]).replace(/^\/+/, '') || 'index.html';
  const alvo = path.join(GAME, rel);
  if (!path.resolve(alvo).startsWith(path.resolve(GAME))) { res.writeHead(403).end(); return; }
  fs.readFile(alvo, (e, b) => e
    ? res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' }).end('não achei ' + rel)
    : res.writeHead(200, { 'Content-Type': TIPO[path.extname(alvo)] || 'application/octet-stream' }).end(b));
}).listen(PORTA, () => {
  const u = `http://localhost:${PORTA}/`;
  console.log(`\n  O Timtim está no ar:  ${u}\n`);
  console.log(`  fase 2 direto:        ${u}?fase=2`);
  console.log(`  fase 3 direto:        ${u}?fase=3`);
  console.log(`  no celular, abra as ferramentas do navegador e ligue a vista de iPhone (deitado).`);
  console.log(`\n  Ctrl+C para parar.\n`);
});
