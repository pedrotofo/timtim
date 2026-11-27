import sys, json
from PIL import Image
d = sys.argv[1]; nome = sys.argv[2]
im = Image.open(f"{d}/{nome}.png").convert("RGB"); W, H = im.size
j = json.load(open(f"{d}/{nome}.json"))
x0, x1, y = int(j["x0"] * W), int(j["x1"] * W), int(j["y"] * H)
m = max(60, int((x1 - x0) * 0.5))
box = (max(0, x0 - m), max(0, y - 110), min(W, x1 + m), min(H, y + 200))
im.crop(box).resize(((box[2] - box[0]) * 2, (box[3] - box[1]) * 2), Image.LANCZOS).save(f"{d}/{nome}-zoom.png")
print("recorte", box)
