import re, sys
SW = sys.argv[1]; D = SW + '/pub2/fase2'
def troca(s, a, b): assert s.count(a) == 1, a[:60]; return s.replace(a, b)
G = r'D:/Jobs/_Claude/Jogo Timtim/game'
idx = open(SW + '/pub/game/index.html', encoding='utf-8', newline='').read()
idx = troca(idx, '<title>Timtim e os Brinquedos Perdidos</title>', '<title>Timtim e os Brinquedos Perdidos · O Arraial</title>')
idx = re.sub(r'  <div id="msg">Carregando…</div><script>.*?</script>\n', '  <div id="msg">Começou a festa junina no Arraial…</div>\n', idx, count=1)
open(D + '/index.html', 'w', encoding='utf-8', newline='').write(idx)
for f in ['game.js', 'ui.js']: open(D + '/src/' + f, 'w', encoding='utf-8', newline='').write(open(G + '/src/' + f, encoding='utf-8', newline='').read())
gp = D + '/src/game.js'; g = open(gp, encoding='utf-8', newline='').read()
g = troca(g, "const FASE = TT.FASE = C.FASE = (() => { const q = new URLSearchParams(location.search).get('fase'), h = (location.hash.match(/fase(\d)/) || [])[1]; return +(h || q || 1) === 3 ? 3 : +(h || q || 1) === 2 ? 2 : 1; })();",
          "const FASE = TT.FASE = C.FASE = 2; // versão avulsa: só a fase 2 (O Arraial)")
open(gp, 'w', encoding='utf-8', newline='').write(g)
up = D + '/src/ui.js'; u = open(up, encoding='utf-8', newline='').read()
u = troca(u, "  comIris(() => abrirMapa({ at: ultima(), onPlay: f => { if (f === FASE) { historia(); setTimeout(() => fecharMapaSuave(900), 250); } else goFase(f, true); } })); };", "  historia(); }; // versão avulsa da fase 2: sem mapa, a capa leva direto ao card")
u = troca(u, "  $('btnNext').classList.add('on'); if (FASE >= FASES.length) $('btnNext').textContent = 'Ver o mapa';", "  $('btnNext').classList.remove('on'); // versão avulsa: termina na fase 2\n ")
open(up, 'w', encoding='utf-8', newline='').write(u)
print('ok')
