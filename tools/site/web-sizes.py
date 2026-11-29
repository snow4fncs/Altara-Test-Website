"""Web sizes for the owner's lightly retouched photos (Product Photos/light-retouch/*.png).
Same file names the pages already use (opt/np-<name>-*), so every page picks them up:
  -1200.jpg, -1200.webp, -800.webp (gallery and viewer), -320.jpg (4:3 thumb for cart and menus), -640.webp (tiles)
python3 tools/site/web-sizes.py
"""
import os
from PIL import Image
os.chdir(os.path.join(os.path.dirname(__file__), '..', '..', 'Product Photos'))
for f in sorted(os.listdir('light-retouch')):
    if not f.endswith('.png'):
        continue
    n = f[:-4]
    im = Image.open(f'light-retouch/{f}').convert('RGB')
    W, H = im.size
    for w, suf, kw in [(1200, '1200.jpg', dict(quality=84, optimize=True, progressive=True)),
                       (1200, '1200.webp', dict(quality=80, method=6)),
                       (800, '800.webp', dict(quality=80, method=6)),
                       (640, '640.webp', dict(quality=78, method=6))]:
        im.resize((w, round(H * w / W)), Image.LANCZOS).save(f'opt/np-{n}-{suf}', **kw)
    th = round(W * 3 / 4); top = max(0, min(H - th, round(H * 0.5 - th / 2)))
    im.crop((0, top, W, top + th)).resize((320, 240), Image.LANCZOS).save(f'opt/np-{n}-320.jpg', quality=82)
    print(n, W, H)
