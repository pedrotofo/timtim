"""Recorta a ponta do barranco gerada no Flow (fundo magenta) e prepara para o jogo.
- chave de cor com 'desmultiplicação': nas bordas semitransparentes tira a cor do fundo (sem franja roxa)
- esfuma o lado esquerdo e o pé da imagem: é por ali que a peça encosta no chão do jogo, então não pode ter borda reta
uso: python -I recorta_barranco.py entrada.jpg saida.png [espelhar]"""
import sys
import numpy as np
from PIL import Image

ent, sai = sys.argv[1], sys.argv[2]; espelha = len(sys.argv) > 3 and sys.argv[3] == 'espelhar'
im = np.asarray(Image.open(ent).convert('RGB')).astype(np.float32) / 255.0
R, G, B = im[..., 0], im[..., 1], im[..., 2]
# quanto o pixel "é magenta": vermelho e azul altos, verde baixo
m = np.minimum(R, B) - G
a = 1.0 - np.clip((m - 0.18) / (0.62 - 0.18), 0, 1)          # 0 = fundo, 1 = arte
# desmultiplica: C = (P - (1-a)*FUNDO) / a, com FUNDO = magenta puro
fundo = np.array([1.0, 0.0, 1.0], np.float32)
aa = np.maximum(a, 1e-3)[..., None]
cor = np.clip((im - (1 - a)[..., None] * fundo) / aa, 0, 1)
# sobra de magenta em pixels quase opacos: limita vermelho e azul ao que o verde e o resto permitem
exc = np.clip(np.minimum(cor[..., 0], cor[..., 2]) - cor[..., 1] - 0.08, 0, 1)
cor[..., 0] -= exc * 0.9; cor[..., 2] -= exc * 0.6
H, W = a.shape
x = np.linspace(0, 1, W)[None, :]; y = np.linspace(0, 1, H)[:, None]
ss = lambda t: t * t * (3 - 2 * t)
a = a * ss(np.clip(x / 0.38, 0, 1))                              # lado que encosta no chão: some aos poucos
a = a * ss(np.clip((1 - y) / 0.3, 0, 1))                         # o pé some no escuro do buraco
out = np.dstack([cor, a])
img = Image.fromarray((out * 255).round().astype(np.uint8), 'RGBA')
if espelha: img = img.transpose(Image.FLIP_LEFT_RIGHT)
img = img.resize((1024, round(1024 * H / W)), Image.LANCZOS)
img.save(sai, optimize=True)
al = np.asarray(img)[..., 3]
print(sai, img.size, 'opaco %.0f%%' % (100 * (al > 200).mean()), 'transparente %.0f%%' % (100 * (al < 10).mean()))
