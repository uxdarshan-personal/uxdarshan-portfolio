"""Make 1:1 product tiles on white from the generated sheets and the phase 1 screens.
Each item is found on its white background, cropped to its bounds, centred in a square with even margins
(the dev note: aspect ratio locked 1:1, images centred) and saved as webp."""
import numpy as np
from PIL import Image
from scipy import ndimage as ndi
import pathlib

ROOT = pathlib.Path(__file__).resolve().parent.parent
RAW, OUT = ROOT / 'raw', ROOT / 'src' / 'img' / 'g'
OUT.mkdir(parents=True, exist_ok=True)
SIZE = 560


def whiten(a, lo=243):
    """push near-white, unsaturated pixels to pure white so stray off-white boxes vanish"""
    a = a.astype(np.float32)
    mn, mx = a.min(2), a.max(2)
    soft = (mn >= lo) & (mx - mn < 8)
    k = np.clip((mn - lo) / (255 - lo), 0, 1)[..., None]
    a = np.where(soft[..., None], a + (255 - a) * k, a)
    return a.clip(0, 255).astype(np.uint8)


def whiten_hard(a, lo=234, hi=245):
    """screens: the product boxes are a few shades off white; flatten them completely"""
    a = a.astype(np.float32)
    mn, mx = a.min(2), a.max(2)
    k = np.clip((mn - lo) / (hi - lo), 0, 1) * (mx - mn < 8)
    a = a + (255 - a) * k[..., None]
    return a.clip(0, 255).astype(np.uint8)


def object_mask(a, t=10):
    d = 255 - a.min(2).astype(int)
    m = d > t
    m = ndi.binary_opening(m, iterations=1)
    m = ndi.binary_closing(m, iterations=3)
    return m


def tile(a, box, name, margin=0.1, size=SIZE):
    x0, y0, x1, y1 = box
    crop = a[y0:y1, x0:x1]
    h, w = crop.shape[:2]
    side = int(max(w, h) * (1 + 2 * margin))
    sq = np.full((side, side, 3), 255, np.uint8)
    ox, oy = (side - w) // 2, (side - h) // 2
    sq[oy:oy + h, ox:ox + w] = crop
    im = Image.fromarray(sq).resize((size, size), Image.LANCZOS)
    im.save(OUT / f'{name}.webp', 'WEBP', quality=86, method=6)
    return im


def split_sheet(path, names, t=10):
    a = whiten(np.array(Image.open(path).convert('RGB')))
    m = object_mask(a, t)
    # the prompts put one item in each third of the sheet
    W = m.shape[1]
    runs = [(round(W * i / len(names)), round(W * (i + 1) / len(names))) for i in range(len(names))]
    for (c0, c1), name in zip(runs, names):
        sub = m[:, c0:c1]
        lab, n = ndi.label(sub)
        sizes = ndi.sum(sub, lab, range(1, n + 1))
        sub = np.isin(lab, [i + 1 for i, sz in enumerate(sizes) if sz > 0.01 * sizes.max()])
        ys, xs = np.where(sub)
        box = (c0 + xs.min(), ys.min(), c0 + xs.max() + 1, ys.max() + 1)
        tile(a, box, name)
        print(name, box)


def from_screen(path, box, name, t=12):
    """box = rough area around one product in a 720-wide screen; the item is found inside it"""
    a = whiten_hard(np.array(Image.open(path).convert('RGB')))
    x0, y0, x1, y1 = box
    sub = object_mask(a[y0:y1, x0:x1], t)
    lab, n = ndi.label(sub)
    sizes = ndi.sum(sub, lab, range(1, n + 1))
    keep = np.isin(lab, [i + 1 for i, s in enumerate(sizes) if s > 0.02 * sizes.max()])
    ys, xs = np.where(keep)
    bb = (x0 + xs.min(), y0 + ys.min(), x0 + xs.max() + 1, y0 + ys.max() + 1)
    tile(a, bb, name)
    print(name, bb)


if __name__ == '__main__':
    G = RAW / 'gen'
    split_sheet(G / 's1-office.png', ['top-shirt', 'bot-beige', 'shoe-loafer'])
    split_sheet(G / 's7-office.png', ['top-cardigan', 'bot-grey', 'shoe-flats'])
    split_sheet(G / 's2-wk-tops.png', ['top-tank', 'top-breton', 'top-sweat'], t=6)
    split_sheet(G / 's3-wk-bottoms.png', ['bot-jeans', 'bot-cargo', 'bot-shorts'])
    split_sheet(G / 's4-wk-shoes.png', ['shoe-white', 'shoe-sandal', 'shoe-runner'], t=6)
    split_sheet(G / 's5-dresses.png', ['dress-black', 'dress-red', 'dress-green'])
    split_sheet(G / 's6-date-shoes.png', ['shoe-strappy', 'shoe-gold', 'shoe-red'])
    # the real phase 1 products
    from_screen(RAW / 'p1-office.png', (150, 250, 570, 660), 'top-vest')
    from_screen(RAW / 'p1-office.png', (140, 665, 580, 1095), 'bot-skirt')
    from_screen(RAW / 'p1-office.png', (240, 1095, 500, 1310), 'shoe-sneaker')
    from_screen(RAW / 'p1-office-swiped.png', (140, 250, 600, 670), 'top-polo')
    from_screen(RAW / 'p1-office-swiped.png', (240, 1095, 500, 1310), 'shoe-pumps')
