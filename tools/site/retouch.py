"""Light, non-generative retouch of the owner's real product photos.

Nothing is invented: every pixel comes from the original photo.
  1. Dust and lint: small bright specks on the dark towelling are found with a top-hat filter and painted out from
     the fabric around them (OpenCV inpaint, a few pixels each).
  2. Creases: frequency separation on the fabric only. The fine weave (high frequency) is kept as it is; only the
     broad light-and-shadow of the folds (low frequency) is pulled part of the way toward a smoother version.
  3. A touch deeper black on the towelling, as the owner asked earlier ("fabric a bit blacker").
The fabric mask is dark, low-saturation pixels; backgrounds, logos, piping and embroidery are left alone.

python3 tools/site/retouch.py <in.jpg> <out.png> [crease 0-1 default 0.4] [deepen 0-1 default 0.12]
"""
import sys
import cv2
import numpy as np

src, dst = sys.argv[1], sys.argv[2]
CREASE = float(sys.argv[3]) if len(sys.argv) > 3 else 0.4
DEEPEN = float(sys.argv[4]) if len(sys.argv) > 4 else 0.12

img = cv2.imread(src, cv2.IMREAD_COLOR)
h, w = img.shape[:2]
s = w / 1536.0  # parameters tuned on the 1536px-wide originals

lab = cv2.cvtColor(img, cv2.COLOR_BGR2LAB).astype(np.float32)
L = lab[..., 0]
hsv = cv2.cvtColor(img, cv2.COLOR_BGR2HSV)
sat = hsv[..., 1].astype(np.float32)

# fabric mask: dark and grey (towelling, and also dark leather, which tolerates the same light touch)
# decided on a blurred copy, so the mask follows regions (the cover, a seat) and never the weave's light and dark loops
Lb = cv2.GaussianBlur(L, (0, 0), 14 * s); Sb = cv2.GaussianBlur(sat, (0, 0), 14 * s)
fab = ((Lb < 150) & (Sb < 50)).astype(np.uint8) * 255
fab = cv2.morphologyEx(fab, cv2.MORPH_OPEN, np.ones((int(21 * s) | 1,) * 2, np.uint8))
core = cv2.erode(fab, np.ones((int(15 * s) | 1,) * 2, np.uint8))  # keep away from edges, logos and piping
soft = cv2.GaussianBlur(core.astype(np.float32) / 255.0, (0, 0), 24 * s)

# 1. dust and lint: small bright specks inside the fabric
gray = cv2.cvtColor(img, cv2.COLOR_BGR2GRAY)
k = cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (int(9 * s) | 1,) * 2)
tophat = cv2.morphologyEx(gray, cv2.MORPH_TOPHAT, k)
# a speck must stand well clear of the weave: bright against its surroundings and against the local texture level
local = cv2.GaussianBlur(gray.astype(np.float32), (0, 0), 6 * s)
spots = ((tophat > 55) & (gray.astype(np.float32) - local > 50) & (core > 0)).astype(np.uint8)
n, lab_ids, stats, _ = cv2.connectedComponentsWithStats(spots, 8)
keep = np.zeros_like(spots)
for i in range(1, n):
    a = stats[i, cv2.CC_STAT_AREA]
    bw, bh = stats[i, cv2.CC_STAT_WIDTH], stats[i, cv2.CC_STAT_HEIGHT]
    if a <= 40 * s * s and max(bw, bh) <= 12 * s:  # specks and lint threads only, never the embroidery
        keep[lab_ids == i] = 255
keep = cv2.dilate(keep, np.ones((3, 3), np.uint8))
out = cv2.inpaint(img, keep, 3, cv2.INPAINT_TELEA) if keep.any() else img.copy()

# 2. creases: masked (normalised) blurs so bright surroundings never bleed into the fabric
o = out.astype(np.float32)
m = (fab > 0).astype(np.float32)
def mblur(x, sig):
    num = cv2.GaussianBlur(x * m[..., None], (0, 0), sig)
    den = cv2.GaussianBlur(m, (0, 0), sig)[..., None] + 1e-4
    return num / den
low = mblur(o, 7 * s)        # the folds' light and shadow
smooth = mblur(o, 38 * s)    # what the fabric would look like lying flat
fixed = o + (smooth - low) * CREASE
# 3. slightly deeper black on the fabric
fixed = fixed * (1.0 - DEEPEN)
a = soft[..., None]
res = o * (1 - a) + fixed * a
cv2.imwrite(dst, np.clip(res, 0, 255).astype(np.uint8))
print(dst.split('/')[-1], 'specks removed:', int(cv2.connectedComponents(keep)[0] - 1))
