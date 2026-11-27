import re, shutil, os, sys
G = r'D:/Jobs/_Claude/Jogo Timtim/game'; SW = sys.argv[1]
def pagina(s):
    for a in ['<!doctype html>\n', '<html lang="pt-BR">\n', '<head>\n', '</head>\n', '<body>\n', '</body>\n', '</html>\n']:
        assert s.count(a) == 1, a; s = s.replace(a, '')
    # o three.js vai junto, em vendor/ (o r187 não existe mais como arquivo único no CDN). O carregador na página
    # escolhe o r187 (WebGL 2) ou o r149 (aparelhos sem WebGL 2, como o leitor de artefatos do iPhone).
    assert s.count('"three.min.js"') == 1 and s.count('"three-r149.min.js"') == 1, 'o carregador do three.js mudou'
    return s
def troca(s, a, b): assert s.count(a) == 1, a[:60]; return s.replace(a, b)
idx = open(G + '/index.html', encoding='utf-8', newline='').read().replace('\r\n', '\n')
for dest in ['pub/game', 'pub3/fase3']:
    for f in os.listdir(G + '/src'): shutil.copyfile(G + '/src/' + f, SW + '/' + dest + '/src/' + f)
    os.makedirs(SW + '/' + dest + '/vendor', exist_ok=True)
    for v in ['three.min.js', 'three-r149.min.js']: shutil.copyfile(G + '/vendor/' + v, SW + '/' + dest + '/vendor/' + v)
open(SW + '/pub/game/index.html', 'w', encoding='utf-8', newline='').write(pagina(idx))
# fase 3 avulsa: fase fixa, sem mapa, título e frase de carregamento próprios
p3 = pagina(idx)
p3 = troca(p3, '<title>Timtim e os Brinquedos Perdidos</title>', '<title>Timtim e os Brinquedos Perdidos · O Quadro Encantado</title>')
p3 = re.sub(r'  <div id="msg">Carregando…</div><script>.*?</script>\n', '  <div id="msg">Um corvo pintado fugiu do quadro com o pincel do Van Gogh…</div>\n', p3, count=1)
open(SW + '/pub3/fase3/index.html', 'w', encoding='utf-8', newline='').write(p3)
gp = SW + '/pub3/fase3/src/game.js'; g = open(gp, encoding='utf-8', newline='').read()
g = troca(g, "const FASE = TT.FASE = C.FASE = (() => { const q = new URLSearchParams(location.search).get('fase'), h = (location.hash.match(/fase(\d)/) || [])[1]; return +(h || q || 1) === 3 ? 3 : +(h || q || 1) === 2 ? 2 : 1; })();",
          "const FASE = TT.FASE = C.FASE = 3; // versão avulsa: só a fase 3 (O Quadro Encantado)")
open(gp, 'w', encoding='utf-8', newline='').write(g)
up = SW + '/pub3/fase3/src/ui.js'; u = open(up, encoding='utf-8', newline='').read()
u = troca(u, "  comIris(() => abrirMapa({ at: ultima(), onPlay: f => { if (f === FASE) { historia(); setTimeout(() => fecharMapaSuave(900), 250); } else goFase(f, true); } })); };", "  historia(); }; // versão avulsa da fase 3: sem mapa, a capa leva direto ao card")
u = troca(u, "  $('btnNext').classList.add('on'); if (FASE >= FASES.length) $('btnNext').textContent = 'Ver o mapa';", "  $('btnNext').classList.toggle('on', FASE < FASES.length); // versão avulsa: sem o botão do mapa\n ")
open(up, 'w', encoding='utf-8', newline='').write(u)
print('ok')
