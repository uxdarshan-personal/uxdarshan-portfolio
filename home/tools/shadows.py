"""Soft natural shadows: a foliage layer (sways) and a window-frame layer (still). RGBA webp, alpha = shadow."""
import math, random
import numpy as np
from PIL import Image, ImageDraw, ImageFilter
random.seed(4)
W, H = 1800, 1100

def leaf_stamp(L, Wd):
    s = Image.new('L', (int(L * 1.2), int(L * 1.2)), 0)
    d = ImageDraw.Draw(s)
    cx, cy = s.width / 2, s.height / 2
    pts = []
    for i in range(41):
        t = i / 40 * math.pi
        x = cx - L / 2 + (1 - math.cos(t)) / 2 * L
        y = cy - math.sin(t) ** 1.25 * Wd / 2
        pts.append((x, y))
    for i in range(41):
        t = (40 - i) / 40 * math.pi
        x = cx - L / 2 + (1 - math.cos(t)) / 2 * L
        y = cy + math.sin(t) ** 1.25 * Wd / 2
        pts.append((x, y))
    d.polygon(pts, fill=255)
    return s

def branch(img, x0, y0, ang, length, density, scale):
    d = ImageDraw.Draw(img)
    x, y = x0, y0
    steps = int(length / 14)
    for i in range(steps):
        ang += random.uniform(-0.08, 0.08)
        nx, ny = x + math.cos(ang) * 14, y + math.sin(ang) * 14
        d.line([(x, y), (nx, ny)], fill=255, width=max(2, int(5 * scale * (1 - i / steps))))
        x, y = nx, ny
        if random.random() < density:
            for side in (-1, 1):
                if random.random() < 0.85:
                    L = random.uniform(46, 92) * scale; Wd = L * random.uniform(0.34, 0.48)
                    st = leaf_stamp(L, Wd).rotate(-math.degrees(ang + side * random.uniform(0.5, 1.1)), expand=True, resample=Image.BICUBIC)
                    off = L * 0.45
                    px = x + math.cos(ang + side * 0.9) * off - st.width / 2
                    py = y + math.sin(ang + side * 0.9) * off - st.height / 2
                    img.paste(255, (int(px), int(py)), st)
        if random.random() < 0.06 and length > 300:
            branch(img, x, y, ang + random.choice([-1, 1]) * random.uniform(0.4, 0.9), length * 0.45, density, scale * 0.85)

def rgba(mask, color, strength):
    a = (np.asarray(mask, dtype=np.float32) / 255.0) * strength
    out = np.zeros((H, W, 4), dtype=np.uint8)
    out[..., 0], out[..., 1], out[..., 2] = color
    out[..., 3] = np.clip(a * 255, 0, 255).astype(np.uint8)
    return Image.fromarray(out, 'RGBA')

# foliage: mostly from the top-left and the right edge, keeping the centre clear for text
near = Image.new('L', (W, H), 0)
far = Image.new('L', (W, H), 0)
branch(near, -40, 140, 0.18, 760, 0.55, 1.0)
branch(near, -60, 420, -0.22, 520, 0.5, 0.9)
branch(far, W + 40, 60, math.pi - 0.35, 820, 0.6, 1.15)
branch(far, W + 30, 760, math.pi + 0.25, 620, 0.55, 1.05)
branch(far, 300, -50, 1.25, 380, 0.5, 0.8)
near_b = near.filter(ImageFilter.GaussianBlur(15))
far_b = far.filter(ImageFilter.GaussianBlur(26))
leaves = np.maximum(np.asarray(near_b, np.float32) * 0.85, np.asarray(far_b, np.float32) * 0.62)
# fall-off toward the centre column so reading areas stay calm
yy, xx = np.mgrid[0:H, 0:W].astype(np.float32)
centre = np.exp(-(((xx - W * 0.5) / (W * 0.2)) ** 2)) * np.exp(-(((yy - H * 0.55) / (H * 0.5)) ** 2))
leaves *= (1 - 0.7 * centre)
rgba(Image.fromarray(np.clip(leaves, 0, 255).astype(np.uint8)), (58, 68, 92), 0.38).save('src/shadow-leaves.webp', quality=82, method=6)

# window: two soft mullion bars and a sill, skewed as if the sun comes in low from the right
win = Image.new('L', (W, H), 0)
d = ImageDraw.Draw(win)
def quad(p): d.polygon(p, fill=255)
quad([(1180, -40), (1232, -40), (1020, 1140), (968, 1140)])
quad([(1500, -40), (1570, -40), (1380, 1140), (1310, 1140)])
quad([(760, 380), (1900, 250), (1900, 300), (760, 432)])
win = win.filter(ImageFilter.GaussianBlur(26))
w = np.asarray(win, np.float32) * (1 - 0.55 * centre)
rgba(Image.fromarray(np.clip(w, 0, 255).astype(np.uint8)), (60, 66, 88), 0.2).save('src/shadow-window.webp', quality=82, method=6)
# warm light pool where the sun hits
print('ok')
