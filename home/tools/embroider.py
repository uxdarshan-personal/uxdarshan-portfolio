"""Turn the flat ux.darshan logo into an embroidered patch, keeping its exact shapes.
Letters and accents become raised satin stitch, the navy body a fine fill stitch, the edge an
overlocked (merrow) border with a running stitch inside it. Fibre detail comes from a Figma AI
macro of satin-stitch thread (raw/logo/thread.png)."""
import numpy as np, cv2, pathlib
from PIL import Image
from scipy import ndimage as ndi

ROOT = pathlib.Path(__file__).resolve().parent.parent
RAW = ROOT / 'raw' / 'logo'
SS = 2  # work at 2x the source for smooth threads, then shrink
src = Image.open(RAW / 'ux-darshan.png').convert('RGBA')
src = src.resize((src.width * SS, src.height * SS), Image.LANCZOS)
A = np.array(src).astype(np.float32) / 255
rgb, alpha = A[..., :3], A[..., 3]
H, W = alpha.shape
yy, xx = np.mgrid[0:H, 0:W].astype(np.float32)
rng = np.random.default_rng(7)

def hash1(k):
    return (np.sin(k * 12.9898 + 78.233) * 43758.5453) % 1.0

# ---- soft region masks from the flat colours ----
lum = rgb.mean(2)
red = np.clip((rgb[..., 0] - rgb[..., 1] - 0.25) / 0.3, 0, 1) * alpha
light = np.clip((lum - 0.35) / (0.9 - 0.35), 0, 1) * (1 - red) * alpha
solid = alpha > 0.5
d_out = ndi.distance_transform_edt(solid)                    # distance from the outside edge
BORDER = 33 * SS
border = np.clip((BORDER - d_out) / 2.0, 0, 1) * alpha          # the outer ring
body = np.clip(alpha - border - light - red, 0, 1)

# ---- fibre detail from the Figma AI thread macro (high-pass, mirrored tiling) ----
T = np.array(Image.open(RAW / 'thread.png').convert('L')).astype(np.float32) / 255
T = T - cv2.GaussianBlur(T, (0, 0), 6)
T = np.concatenate([T, T[:, ::-1]], 1); T = np.concatenate([T, T[::-1]], 0)
def fibre(scale, ang):
    c, s = np.cos(ang), np.sin(ang)
    u = (xx * c + yy * s) / scale; v = (-xx * s + yy * c) / scale
    return cv2.remap(T, (u % T.shape[1]).astype(np.float32), (v % T.shape[0]).astype(np.float32), cv2.INTER_LINEAR)

# ---- satin stitch: rounded parallel threads, per-thread tone, a little waviness and twist ----
def satin(ang, pitch, wav=0.5):
    c, s = np.cos(ang), np.sin(ang)
    u = xx * c + yy * s; v = -xx * s + yy * c
    k0 = np.floor(u / pitch)
    u = u + wav * pitch * 0.18 * np.sin(v / (pitch * 9) + hash1(k0) * 6.28)
    k = np.floor(u / pitch); t = u / pitch - k
    prof = np.sin(np.pi * t) ** 0.55                        # rounded cross-section
    twist = 0.5 + 0.5 * np.sin(2 * np.pi * (v / (pitch * 2.2) + t * 1.3))
    tone = 0.93 + 0.1 * hash1(k)
    sheen = np.exp(-((t - 0.38) ** 2) / 0.012)                # a glossy line along each thread
    return (0.7 + 0.3 * prof) * tone * (0.96 + 0.06 * twist) + 0.13 * sheen * prof

# ---- tatami fill for the body: fine horizontal rows, needle points staggered on diagonals ----
def tatami(pitch=3.0 * SS, stitch=15 * SS):
    row = np.floor(yy / pitch); t = yy / pitch - row
    prof = np.sin(np.pi * t) ** 0.7
    off = (row * 0.27 % 1.0) * stitch
    sx = (xx + off) / stitch; st = sx - np.floor(sx)
    hole = np.exp(-((st - 0.5) ** 2) / 0.0016)                 # where the needle went in
    return (0.8 + 0.2 * prof) * (1 - 0.22 * hole) * (0.97 + 0.06 * hash1(row))

# ---- raised (puffy) shading from each region's own distance field ----
def puff(mask, r, light_dir=(-0.6, -0.8)):
    m = (mask > 0.5).astype(np.uint8)
    d = ndi.distance_transform_edt(m)
    h = 1 - np.exp(-d / r)
    gy, gx = np.gradient(cv2.GaussianBlur(h.astype(np.float32), (0, 0), 1.2))
    lam = -(gx * light_dir[0] + gy * light_dir[1]) * r * 1.0
    return np.clip(1 + lam - 0.1 * (1 - h), 0.68, 1.22), h

def colour(c):
    return np.array(c, np.float32)[None, None, :] / 255

# letters and accents: satin at opposing angles, raised
L_sh, _ = puff(light, 16 * SS)
R_sh, _ = puff(red, 10 * SS)
letters = colour((238, 238, 238)) * (satin(np.radians(-48), 6.5 * SS) * L_sh)[..., None] * (1 + 0.5 * fibre(0.9, np.radians(-48)))[..., None]
accent = colour((250, 95, 94)) * (satin(np.radians(48), 6.0 * SS) * R_sh)[..., None] * (1 + 0.5 * fibre(0.9, np.radians(48)))[..., None]

# body: fill stitch, with a soft shadow where the raised letters sit on it
body_c = colour((45, 56, 74)) * (tatami() * (1 + 0.35 * fibre(1.3, 0)))[..., None]
raised = np.clip(light + red, 0, 1)
shadow = cv2.GaussianBlur(np.roll(np.roll(raised, 5 * SS, 0), 4 * SS, 1), (0, 0), 4 * SS)
body_c = body_c * (1 - 0.45 * shadow)[..., None]

# running stitch just inside the border, dashes laid along the contour
cnts, _ = cv2.findContours(solid.astype(np.uint8), cv2.RETR_EXTERNAL, cv2.CHAIN_APPROX_NONE)
cnt = max(cnts, key=len)[:, 0, :].astype(np.float32)
seg = np.r_[0, np.cumsum(np.hypot(*np.diff(cnt, axis=0).T))]
arc = np.full((H, W), -1, np.float32)
arc[cnt[:, 1].astype(int), cnt[:, 0].astype(int)] = seg
_, (iy, ix) = ndi.distance_transform_edt(arc < 0, return_indices=True)
s = arc[iy, ix]                                                  # arc length of the nearest edge point
INSET = BORDER + 11 * SS
run_band = np.clip(1 - np.abs(d_out - INSET) / (1.6 * SS), 0, 1)
dash = (np.sin(2 * np.pi * s / (22 * SS)) > -0.15).astype(np.float32)
run = run_band * dash * (alpha > 0.5)
run_c = colour((112, 128, 156)) * (0.85 + 0.25 * np.sin(np.pi * np.clip(1 - np.abs(d_out - INSET) / (1.6 * SS), 0, 1)))[..., None]

# merrow border: tight stitches wrapping over the edge, perpendicular to it, rounded across the band
bt = np.clip(d_out / BORDER, 0, 1)
across = np.sin(np.pi * np.clip(bt * 0.92 + 0.04, 0, 1)) ** 0.6
k = np.floor(s / (4.2 * SS)); t = s / (4.2 * SS) - k
wrap = np.sin(np.pi * t) ** 0.6 * (0.94 + 0.1 * hash1(k))
border_c = colour((66, 83, 108)) * ((0.55 + 0.45 * across) * (0.62 + 0.42 * wrap) + 0.12 * np.exp(-((bt - 0.35) ** 2) / 0.02) * wrap)[..., None]

# ---- compose ----
out = body_c * body[..., None] + letters * light[..., None] + accent * red[..., None] + border_c * border[..., None]
out = out * (1 - run[..., None]) + run_c * run[..., None]
# fuzzy fibre edge on the outline
fz = cv2.GaussianBlur(rng.random((H, W)).astype(np.float32), (0, 0), 0.8)
d_in = ndi.distance_transform_edt(~solid)
fringe = ((d_out > 0) & (d_out < 3 * SS)) | ((d_in > 0) & (d_in < 2 * SS))
a2 = np.clip(alpha + (fz - 0.5) * 0.9 * fringe, 0, 1) * (d_in < 2 * SS)
img = np.dstack([np.clip(out / np.maximum(alpha, 1e-3)[..., None] * (alpha > 0)[..., None], 0, 1), a2])
big = Image.fromarray((img * 255).astype(np.uint8), 'RGBA').resize((W // SS, H // SS), Image.LANCZOS)
big.save(RAW / 'patch-full.png')
for w, name in [(240, 'logo'), (900, 'logo-big')]:
    im = big.resize((w, round(w * big.height / big.width)), Image.LANCZOS)
    im.save(ROOT / 'src' / 'assets' / f'{name}.webp' if name == 'logo' else RAW / f'{name}.webp', 'WEBP', quality=90, method=6)
print('ok', big.size)
