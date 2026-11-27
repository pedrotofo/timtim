# Transforma um vídeo do Flow (personagem em fundo cinza liso) numa animação do jogo: assets/anim/<nome>.webp + entrada no anim-data.js.
# Uso: python video_anim.py <video.mp4> <nome> [--ref nome_antigo] [--desde s] [--ate s]
#  - tira o fundo cinza pela distância de cor (borda suave, sem halo cinza);
#  - acha UMA volta do movimento que fecha o laço sem pulo (o quadro mais parecido com o primeiro);
#  - recorta TODOS os quadros na mesma caixa (o corpo sobe e desce como no vídeo, não é recentrado quadro a quadro);
#  - calcula body/foot para o personagem aparecer do mesmo tamanho da animação de referência.
import sys, subprocess, json, re, os, math, tempfile
import numpy as np
from PIL import Image
args = sys.argv[1:]; VID, NOME = args[0], args[1]
opt = lambda k, d=None: args[args.index(k) + 1] if k in args else d
REF = opt('--ref'); DESDE = float(opt('--desde', 0)); ATE = opt('--ate')
G = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
FF = 'ffmpeg'
tmp = tempfile.mkdtemp()
cmd = [FF, '-y', '-loglevel', 'error', '-ss', str(DESDE)] + (['-to', ATE] if ATE else []) + ['-i', VID, '-vf', 'fps=24', os.path.join(tmp, 'q%04d.png')]
subprocess.run(cmd, check=True)
fs = sorted(f for f in os.listdir(tmp) if f.endswith('.png'))
Q = [np.array(Image.open(os.path.join(tmp, f)).convert('RGB')).astype(np.float32) for f in fs]
print('quadros', len(Q))
# o fundo: a cor mediana da borda do primeiro quadro
b0 = np.concatenate([Q[0][:6].reshape(-1, 3), Q[0][-6:].reshape(-1, 3), Q[0][:, :6].reshape(-1, 3), Q[0][:, -6:].reshape(-1, 3)])
BG = np.median(b0, axis=0); print('fundo', BG)
def alfa(q):
  d = np.sqrt(((q - BG) ** 2).sum(-1)); a = np.clip((d - 14) / 26, 0, 1)
  return a
A = [alfa(q) for q in Q]
TRECHO = '--trecho' in args; PASSO = int(opt('--passo', 1))
if TRECHO: Q, A = Q[::PASSO], A[::PASSO]; P = len(A); print('trecho de', P, 'quadros')
# uma volta: o quadro (depois de 10) mais parecido com o primeiro, pela silhueta
m0 = A[0] > .5
dif = [((A[k] > .5) != m0).mean() for k in range(len(A))]
if not TRECHO:
  cands = [(dif[k], k) for k in range(10, min(len(A), 90))]
  best = min(cands); P = best[1]; print('volta de', P, 'quadros, diferença', round(best[0], 4))
  Q, A = Q[:P], A[:P]
# a caixa comum (com folga)
uni = np.zeros_like(A[0]);
for a in A: uni = np.maximum(uni, a)
ys, xs = np.nonzero(uni > .6); y0, y1, x0, x1 = max(0, ys.min() - 6), min(uni.shape[0], ys.max() + 7), max(0, xs.min() - 6), min(uni.shape[1], xs.max() + 7)
if opt('--caixa'): x0, y0, x1, y1 = map(int, opt('--caixa').split(','))  # mesma caixa para todos os movimentos: o corvo não pula de lugar na troca
if '--so-caixa' in args: print('CAIXA', x0, y0, x1, y1); raise SystemExit
print('caixa', x0, y0, x1, y1)
CH = 280; k = CH / (y1 - y0); CW = int(round((x1 - x0) * k))
cel = []
for q, a in zip(Q, A):
  # tira o cinza que vaza na borda: onde a < 1, a cor original = (q - (1-a)*BG)/a
  aa = a[..., None]; col = np.where(aa > .02, (q - (1 - aa) * BG) / np.maximum(aa, .02), 0)
  im = np.dstack([np.clip(col, 0, 255), a * 255]).astype(np.uint8)[y0:y1, x0:x1]
  cel.append(Image.fromarray(im, 'RGBA').resize((CW, CH), Image.LANCZOS))
n = len(cel); cols = max(1, min(n, 4096 // CW)); rows = math.ceil(n / cols) # (no máximo 4096 px de largura: celulares não carregam textura maior)
sheet = Image.new('RGBA', (cols * CW, rows * CH), (0, 0, 0, 0))
for i, c in enumerate(cel): sheet.alpha_composite(c, ((i % cols) * CW, (i // cols) * CH))
out = os.path.join(G, 'assets', 'anim', NOME + '.webp')
if REF == NOME: raise SystemExit('--ref não pode ser a própria animação (ela é substituída antes da medida): copie a antiga com outro nome')
sheet.save(out, 'WEBP', quality=88, method=6); print('folha', out, sheet.size)
# tamanho e pé: comparados com a referência (mesma altura de corpo na tela)
def medidas(cells_alpha, H):
  hs, bots = [], []
  for a in cells_alpha:
    ys = np.nonzero((a > .5).any(1))[0]
    if len(ys): hs.append(ys.max() - ys.min()); bots.append(ys.max())
  return np.median(hs) / H, (H - np.percentile(bots, 20)) / H
ca = [np.array(c)[..., 3] / 255 for c in cel]; r_new, foot = medidas(ca, CH)
src = open(os.path.join(G, 'src', 'anim-data.js'), encoding='utf-8').read()
m = re.search(r'TT\.ANIM = (\{.*\});', src, re.S); D = json.loads(m.group(1))
body = 0.7
if REF and REF in D:
  R = D[REF]; ri = Image.open(os.path.join(G, 'assets', 'anim', REF + '.webp')).convert('RGBA'); rw, rh = ri.size[0] // R['cols'], ri.size[1] // R['rows']
  ra = [np.array(ri.crop(((i % R['cols']) * rw, (i // R['cols']) * rh, (i % R['cols'] + 1) * rw, (i // R['cols'] + 1) * rh)))[..., 3] / 255 for i in range(R['n'])]
  r_old, _ = medidas(ra, rh); body = R['body'] * r_new / r_old
if opt('--igual'): body, foot = D[opt('--igual')]['body'], D[opt('--igual')]['foot']  # mesma caixa e escala: o mesmo tamanho e o mesmo pé
D[NOME] = {'n': n, 'cols': cols, 'rows': rows, 'ar': round(CW / CH, 4), 'mode': 'trecho' if TRECHO else 'ciclo', 'body': round(float(body), 4), 'foot': round(float(foot), 4)}
print('entrada', D[NOME])
novo = src[:m.start(1)] + json.dumps(D, ensure_ascii=False).replace('}, "', '},"') + src[m.end(1):]
open(os.path.join(G, 'src', 'anim-data.js'), 'w', encoding='utf-8', newline='').write(novo)
