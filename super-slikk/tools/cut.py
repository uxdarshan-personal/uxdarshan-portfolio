import numpy as np
from PIL import Image
import scipy.ndimage as ndi
OUT = 'src/img/'
def save(im, name, q=84):
    im.save(OUT + name + '.webp', 'WEBP', quality=q, method=6)

# --- generated renders
for n, w in [('hero', 1536), ('ch1', 1024), ('ch2', 1024), ('ch3', 1024), ('ch4', 1024), ('light', 1536)]:
    im = Image.open(f'raw/{n}.png').convert('RGB')
    if im.width != w: im = im.resize((w, round(im.height * w / im.width)), Image.LANCZOS)
    save(im, n, 80)

# --- phones from the concept composite (un-blend the bottom fade into alpha)
src = np.asarray(Image.open('/mnt/user-data/uploads/532e6884-image.png').convert('RGB')).astype(float)
BG = 246.0
phones = [(88, 583, 158), (611, 1106, 258), (1133, 1628, 258), (1656, 2151, 42)]
names = ['orders-history', 'your-refunds', 'saved-address', 'order-summary']
for (x0, x1, top), name in zip(phones, names):
    crop = src[top:, x0:x1 + 1]
    H, W, _ = crop.shape
    L = crop.mean(2)
    edge = np.concatenate([L[:, 5:11], L[:, W - 11:W - 5]], 1).mean(1)   # bezel columns
    d = np.median(edge[120:400])
    t = np.clip((edge - d) / (BG - d), 0, 1)
    t = ndi.uniform_filter1d(t, 9)
    t[:400] = np.minimum(t[:400], 0)  # top part fully opaque
    a = 1 - t
    # rounded top corners: estimate radius from top rows
    dark = L < 160
    R = 0
    for k in range(120):
        row = np.where(dark[k])[0]
        if len(row) and row[0] <= 1: R = k; break
    R = 58
    yy, xx = np.mgrid[0:H, 0:W].astype(float)
    cx = np.where(xx < R, R, np.where(xx > W - 1 - R, W - 1 - R, xx))
    cy = np.where(yy < R, R, yy)
    dist = np.hypot(xx - cx, yy - cy)
    corner = np.clip(R + 0.5 - dist, 0, 1)
    # distance to the rounded-rect boundary (inside positive)
    inside = np.minimum(R - dist, np.minimum(xx + 0.5, W - 0.5 - xx))
    band = inside < 4
    lum_a = np.clip((BG - L) / (BG - d), 0, 1)
    shape = np.where(band, np.minimum(corner, lum_a), corner)
    alpha = np.clip(a[:, None] * shape, 0, 1)
    tt = (1 - a)[:, None, None]
    fg = np.where(tt < 0.98, (crop - BG * tt) / np.maximum(1 - tt, 1e-3), 0)
    fg = np.clip(fg, 0, 255)
    fg[band] = d
    rgba = np.dstack([fg, alpha * 255]).astype(np.uint8)
    # trim fully transparent bottom
    rows = np.where(alpha.max(1) > 0.02)[0]
    rgba = rgba[: rows.max() + 1]
    save(Image.fromarray(rgba, 'RGBA'), 'phone-' + name, 86)
    print(name, rgba.shape, 'radius', R, 'bezel', round(d, 1))

# --- cards with rounded alpha corners
def card_cut(path, boxes, prefix, bgthr):
    im = Image.open(path).convert('RGB'); a = np.asarray(im).astype(float); Lm = a.mean(2)
    for i, (x, y, w, h) in enumerate(boxes):
        c = a[y:y + h, x:x + w]; L = Lm[y:y + h, x:x + w]
        R = 0
        for k in range(60):
            row = np.where(L[k] > bgthr)[0]
            if len(row) and row[0] <= 1: R = k; break
        yy, xx = np.mgrid[0:h, 0:w].astype(float)
        cx = np.clip(xx, R, w - 1 - R); cy = np.clip(yy, R, h - 1 - R)
        m = np.clip(R + 0.5 - np.hypot(xx - cx, yy - cy), 0, 1) if R else np.ones((h, w))
        rgba = np.dstack([c, m * 255]).astype(np.uint8)
        save(Image.fromarray(rgba, 'RGBA'), f'{prefix}-{i + 1}', 88)
        print(prefix, i + 1, (w, h), 'r', R)

card_cut('/mnt/user-data/uploads/9209d630-image.png', [(40, 40, 656, 380), (736, 40, 656, 380), (40, 460, 656, 380), (40, 880, 656, 380)], 'order', 12)
card_cut('/mnt/user-data/uploads/f159d654-image.png', [(48, 48, 656, 264), (48, 340, 656, 264), (48, 632, 656, 364), (48, 1024, 656, 364)], 'delivered', 22)
card_cut('/mnt/user-data/uploads/6e70de48-image.png', [(40, 40, 656, 242), (40, 322, 656, 226)], 'refund', 12)

# product cards on their own plate (keep native #0f0f0f background around text)
P = Image.open('/mnt/user-data/uploads/b480b850-image.png').convert('RGB')
for i, (s, e, t0, t1) in enumerate([(48, 379, 48, 879), (428, 759, 173, 752), (808, 1139, 168, 758), (1188, 1519, 119, 777), (1568, 1899, 119, 777)]):
    pad = 28
    c = P.crop((s - pad, t0 - pad, e + 1 + pad, t1 + 1 + pad))
    save(c, f'product-{i + 1}', 86); print('product', i + 1, c.size)

# thumbnails for the coded demo card
F = Image.open('/mnt/user-data/uploads/f159d654-image.png').convert('RGB')
for i, x in enumerate([66, 192, 318, 444]):
    F.crop((x, 154, x + 114, 294)).save(OUT + f'thumb-{i + 1}.webp', 'WEBP', quality=88)
Image.open('/mnt/user-data/uploads/9209d630-image.png').convert('RGB').crop((67, 163, 173, 301)).save(OUT + 'thumb-spf.webp', 'WEBP', quality=88)
