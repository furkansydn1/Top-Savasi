# ============================================================
# ASSET PAKETLEYİCİ — CraftPix PNG karelerini kırpar, küçültür, tek sprite sheet yapar.
# Kullanım:  python3 tools/asset-paketle.py "/Users/.../Desktop/Ball War"  assets
#   1. argüman: CraftPix paketlerinin olduğu klasör
#   2. argüman: çıktı klasörü (projenin assets klasörü)
# Çıktı: assets/fx/<anahtar>.png + assets/meta.json (manifest.js'e aktarılacak bilgiler)
# Yeni efekt eklemek için SPEC'e bir satır ekle.
# Gerekenler: pip install pillow numpy
# ============================================================
import os, re, sys, json, math, colorsys
from PIL import Image
import numpy as np

R, OUT = sys.argv[1], sys.argv[2]
FE = 'craftpix-net-153715-fire-and-earth-magic-sprites-for-top-down-games'
BU = 'craftpix-net-207889-magic-buff-effects-pack-for-top-down-games'
EX = 'craftpix-net-358572-explosion-vector-sprite-effects/PNG'
WL = 'craftpix-net-821246-top-down-wind-and-lightning-magic-effects-pack'
FL = 'craftpix-net-836879-cartoon-fire-flame-animation-sprite-set/PNG'
SH = 'craftpix-net-865099-magic-shield-animation-asset-pack'
SP = 'craftpix-net-945346-magic-spell-effects-top-down-vector-asset-pack'
# anahtar: (klasör, ilk kare, son kare, adım, en büyük kenar px, fps, loop, renk kaydırma derece / None)
SPEC = {
 'elektrik.hit':     (f'{WL}/Lightning Strike/PNG', 1, 12, 1, 320, 24, False, None),
 'elektrik.charged': (f'{SH}/Lightning Shield/PNG', 1, 12, 1, 256, 14, True, None),
 'kalkan.block':     (f'{EX}/10', 1, 7, 1, 192, 24, False, None),
 'ates.hit':         (f'{EX}/9', 1, 9, 1, 224, 24, False, None),
 'ates.aura':        (f'{FL}/10', 1, 7, 1, 192, 12, True, None),
 'ates.overheat':    (f'{FE}/Fire Explosion/PNG', 1, 12, 1, 320, 20, False, None),
 'ates.overheatAura':(f'{SH}/Fire Shield/PNG', 1, 8, 1, 256, 12, True, None),
 'yanma.flame':      (f'{FL}/6', 1, 8, 1, 160, 12, True, None),
 'buz.hit':          (f'{SP}/Waterball/PNG', 8, 14, 1, 256, 20, False, None),
 'donma.hit':        (f'{EX}/5', 1, 9, 1, 224, 24, False, None),
 'donma.block':      (f'{SH}/Water Shield/PNG', 1, 8, 1, 256, 10, True, None),
 'ruzgar.dodge':     (f'{EX}/4', 1, 9, 1, 224, 26, False, None),
 'zehir.hit':        (f'{EX}/7', 1, 9, 1, 224, 24, False, None),
 'zehir.aura':       (f'{FL}/7', 1, 6, 1, 160, 10, True, None),
 'vampir.heal':      (f'{BU}/Life Recovery/PNG', 1, 12, 1, 256, 18, False, 205),
 'diken.spike':      (f'{FE}/Earth Spike/PNG', 1, 12, 1, 256, 26, False, None),
 'death.explosion':  (f'{EX}/3', 1, 8, 1, 288, 18, False, None),
}

def frames(d):
    fs = [f for f in os.listdir(d) if f.lower().endswith('.png')]
    return [os.path.join(d, f) for f in sorted(fs, key=lambda f: int(re.findall(r'\d+', f)[-1]))]

def hue(im, deg):
    a = im.split()[3]
    arr = np.asarray(im.convert('RGB')).astype('float32') / 255
    h, s, v = np.vectorize(colorsys.rgb_to_hsv, otypes=[float] * 3)(arr[..., 0], arr[..., 1], arr[..., 2])
    rgb = np.vectorize(colorsys.hsv_to_rgb, otypes=[float] * 3)((h + deg / 360) % 1, s, v)
    out = Image.fromarray((np.stack(rgb, -1) * 255).astype('uint8'), 'RGB'); out.putalpha(a)
    return out

os.makedirs(os.path.join(OUT, 'fx'), exist_ok=True)
meta = {}
for key, (d, a, b, st, mx, fps, loop, hshift) in SPEC.items():
    ims = [Image.open(p).convert('RGBA') for p in frames(os.path.join(R, d))[a - 1:b:st]]
    W, H = ims[0].size
    bb = None
    for im in ims:
        x = im.getbbox()
        if x: bb = x if not bb else (min(bb[0], x[0]), min(bb[1], x[1]), max(bb[2], x[2]), max(bb[3], x[3]))
    ims = [im.crop(bb) for im in ims]
    cw, ch = ims[0].size
    k = min(1, mx / max(cw, ch))
    fw, fh = max(1, round(cw * k)), max(1, round(ch * k))
    ims = [im.resize((fw, fh), Image.LANCZOS) for im in ims]
    if hshift: ims = [hue(im, hshift) for im in ims]
    n = len(ims); cols = min(n, max(1, 2048 // fw)); rows = math.ceil(n / cols)
    sheet = Image.new('RGBA', (cols * fw, rows * fh), (0, 0, 0, 0))
    for i, im in enumerate(ims): sheet.paste(im, ((i % cols) * fw, (i // cols) * fh))
    fn = key.replace('.', '-') + '.png'
    sheet.save(os.path.join(OUT, 'fx', fn), optimize=True)
    meta[key] = dict(file='assets/fx/' + fn, count=n, cols=cols, rows=rows, fps=fps, loop=loop,
                     anchor=[round((W / 2 - bb[0]) / cw, 3), round((H / 2 - bb[1]) / ch, 3)])
    print(key, n, 'kare', f'{fw}x{fh}')
json.dump(meta, open(os.path.join(OUT, 'meta.json'), 'w'), indent=1)
