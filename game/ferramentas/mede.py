# Mede o brilho da frente do chão (ao lado do buraco) e de dentro do buraco, em faixas de profundidade.
import sys, json
from PIL import Image
import numpy as np
d = sys.argv[1]; nome = sys.argv[2]
im = Image.open(f"{d}/{nome}.png").convert("RGB"); W, H = im.size
j = json.load(open(f"{d}/{nome}.json"))
x0, x1, y = int(j["x0"] * W), int(j["x1"] * W), int(j["y"] * H)
a = np.asarray(im).astype(float)
def faixa(xa, xb, ya, yb):
    r = a[max(0,ya):yb, max(0,xa):xb]
    return None if r.size == 0 else r.reshape(-1, 3).mean(0)
chao = faixa(x0 - 150, x0 - 20, y + 10, y + 70)        # a frente do chão, logo ao lado do buraco
print(f"frente do chao   {chao.round(1)}  (brilho {chao.mean():.1f})")
for k, (ya, yb) in enumerate([(6, 26), (26, 56), (56, 96), (96, 150)]):
    v = faixa(x0 + 12, x1 - 12, y + ya, y + yb)
    print(f"buraco {ya:3d}-{yb:3d}px  {v.round(1)}  (brilho {v.mean():5.1f}  = {100*v.mean()/chao.mean():.0f}% do chao)")
