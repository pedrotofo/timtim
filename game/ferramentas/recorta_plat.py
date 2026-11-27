"""Recorta a plataforma do Flow (fundo magenta), corta justo na arte e mede onde fica o chão de pisar.
uso: python recorta_plat.py entrada.jpg saida.png"""
import sys, json
import numpy as np
from PIL import Image
ent, sai = sys.argv[1], sys.argv[2]
im = np.asarray(Image.open(ent).convert('RGB')).astype(np.float32) / 255.0
m = np.minimum(im[..., 0], im[..., 2]) - im[..., 1]
a = 1.0 - np.clip((m - 0.18) / (0.62 - 0.18), 0, 1)
fundo = np.array([1.0, 0.0, 1.0], np.float32)
cor = np.clip((im - (1 - a)[..., None] * fundo) / np.maximum(a, 1e-3)[..., None], 0, 1)
exc = np.clip(np.minimum(cor[..., 0], cor[..., 2]) - cor[..., 1] - 0.08, 0, 1); cor[..., 0] -= exc * 0.9; cor[..., 2] -= exc * 0.6
# esporos soltos no ar longe da plataforma viram ruído: só fica o maior pedaço e o que está perto dele
ys, xs = np.where(a > 0.5); x0, x1, y0, y1 = xs.min(), xs.max(), ys.min(), ys.max()
pad = 6; x0, y0 = max(0, x0 - pad), max(0, y0 - pad); x1, y1 = min(a.shape[1] - 1, x1 + pad), min(a.shape[0] - 1, y1 + pad)
a, cor = a[y0:y1 + 1, x0:x1 + 1], cor[y0:y1 + 1, x0:x1 + 1]; H, W = a.shape
# o chão de pisar: no miolo (35%..65% da largura), a primeira linha bem opaca
tops = [int(np.argmax(a[:, c] > 0.92)) for c in range(int(W * .35), int(W * .65))]
v = float(np.median(tops)) / H
# até onde o chão é pisável (a linha logo abaixo da superfície fica opaca)
lin = a[min(H - 1, int(v * H) + 4)]; ok = np.where(lin > 0.9)[0]
uL, uR = ok.min() / W, ok.max() / W
img = Image.fromarray((np.dstack([cor, a]) * 255).round().astype(np.uint8), 'RGBA')
k = 1024 / W; img = img.resize((1024, round(H * k)), Image.LANCZOS); img.save(sai, optimize=True)
print(json.dumps({'arq': sai.split('/')[-1], 'w': img.size[0], 'h': img.size[1], 'v': round(v, 4), 'uL': round(uL, 4), 'uR': round(uR, 4)}))
