"""Recorta um objeto do Flow (fundo magenta): tira o magenta sem franja, corta justo, cabe em max_w x max_h
e mede o ponto mais claro (a lanterna), em fração da imagem final. uso: entrada saida max_w max_h [luz]"""
import sys, json
import numpy as np
from PIL import Image
ent, sai, mw, mh = sys.argv[1], sys.argv[2], int(sys.argv[3]), int(sys.argv[4]); luz = len(sys.argv) > 5
im = np.asarray(Image.open(ent).convert('RGB')).astype(np.float32) / 255.0
m = np.minimum(im[..., 0], im[..., 2]) - im[..., 1]
a = 1.0 - np.clip((m - 0.18) / (0.62 - 0.18), 0, 1)
fundo = np.array([1.0, 0.0, 1.0], np.float32)
cor = np.clip((im - (1 - a)[..., None] * fundo) / np.maximum(a, 1e-3)[..., None], 0, 1)
exc = np.clip(np.minimum(cor[..., 0], cor[..., 2]) - cor[..., 1] - 0.08, 0, 1); cor[..., 0] -= exc * 0.9; cor[..., 2] -= exc * 0.6
# só o objeto: some com pontinhos soltos longe dele (esporos), pela maior mancha de linhas/colunas opacas
op = a > 0.5; rows = np.where(op.mean(1) > 0.004)[0]; cols = np.where(op.mean(0) > 0.004)[0]
y0, y1, x0, x1 = rows.min(), rows.max(), cols.min(), cols.max(); p = 4
y0, x0 = max(0, y0 - p), max(0, x0 - p); y1, x1 = min(a.shape[0] - 1, y1 + p), min(a.shape[1] - 1, x1 + p)
a, cor = a[y0:y1 + 1, x0:x1 + 1], cor[y0:y1 + 1, x0:x1 + 1]; H, W = a.shape
out = {'arq': sai.split('/')[-1], 'ar': round(W / H, 4)}
if luz:  # a lanterna: o miolo dos pixels mais claros da metade de cima
    lum = (cor * [0.3, 0.59, 0.11]).sum(-1) * a; top = lum[:H // 2]
    thr = np.percentile(top[top > 0], 99.3); ys, xs = np.where(top >= thr)
    out['luz'] = [round(float(xs.mean()) / W, 3), round(float(ys.mean()) / H, 3)]
img = Image.fromarray((np.dstack([cor, a]) * 255).round().astype(np.uint8), 'RGBA')
k = min(mw / W, mh / H); img = img.resize((max(1, round(W * k)), max(1, round(H * k))), Image.LANCZOS); img.save(sai, optimize=True)
out['px'] = img.size; print(json.dumps(out))
