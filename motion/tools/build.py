"""Build the Motion case study into one self-contained HTML file.
Images (img/**.webp) and videos (media/*.mp4) are inlined as data URIs; fonts and libraries come from node_modules."""
import base64, pathlib, re, sys
from PIL import Image
ROOT = pathlib.Path(__file__).resolve().parent.parent
SRC, DIST = ROOT / 'src', ROOT / 'dist'
NM = ROOT.parent / 'home' / 'node_modules'  # shared: run `npm install` in home/
b64 = lambda p: base64.b64encode(p.read_bytes()).decode()
FONTS = [('@fontsource-variable/outfit', 'outfit-latin-wght-normal.woff2', 'U+0000-00FF,U+0131,U+0152-0153,U+02BB-02BC,U+02C6,U+02DA,U+02DC,U+0304,U+0308,U+0329,U+2000-206F,U+20AC,U+2122,U+2191,U+2193,U+2212,U+2215,U+FEFF,U+FFFD'),
         ('@fontsource-variable/outfit', 'outfit-latin-ext-wght-normal.woff2', 'U+0100-02BA,U+02BD-02C5,U+02C7-02CC,U+02CE-02D7,U+02DD-02FF,U+0304,U+0308,U+0329,U+1D00-1DBF,U+1E00-1E9F,U+1EF2-1EFF,U+2020,U+20A0-20AB,U+20AD-20C0,U+2113,U+2C60-2C7F,U+A720-A7FF')]
VENDOR = [('gsap', 'dist/gsap.min.js'), ('gsap', 'dist/ScrollTrigger.min.js'), ('lenis', 'dist/lenis.min.js')]
cache = {}
def uri(rel, mime):
    if rel not in cache:
        cache[rel] = f'data:{mime};base64,' + b64(SRC / rel)
    return cache[rel]
def dims(m):
    tag, rel = m.group(0), m.group(1)
    if 'width=' in tag: return tag
    w, h = Image.open(SRC / f'img/{rel}.webp').size
    return tag.replace('<img ', f'<img width="{w}" height="{h}" ', 1)
def build(out_name):
    ff = ''.join(f"@font-face{{font-family:'Outfit';src:url(data:font/woff2;base64,{b64(NM/pkg/'files'/f)}) format('woff2');font-style:normal;font-weight:100 900;font-display:block;unicode-range:{ur}}}" for pkg, f, ur in FONTS)
    vendor = '\n'.join('<script>' + (NM / pkg / p).read_text().replace('</script', '<\\/script') + '</script>' for pkg, p in VENDOR)
    html = (SRC / 'index.html').read_text()
    html = re.sub(r'<img [^>]*?src="img/([\w/-]+)\.webp"[^>]*>', dims, html)
    css = (SRC / 'styles.css').read_text()
    js = (SRC / 'main.js').read_text()
    # scroll-scrubbed frame sequences, one zip of webp frames per animation
    import zipfile
    seq = {}
    for z in sorted((SRC / 'seq').glob('*.zip')):
        with zipfile.ZipFile(z) as zf:
            seq[z.stem] = ['data:image/webp;base64,' + base64.b64encode(zf.read(n)).decode() for n in sorted(zf.namelist()) if n.endswith('.webp')]
    import json
    js = js.replace('/*@SEQ@*/', 'window.__SEQ=' + json.dumps(seq) + ';')
    html = html.replace('<!--@FONTS@-->', f'<style>{ff}</style>').replace('/*@CSS@*/', css).replace('<!--@VENDOR@-->', vendor).replace('/*@JS@*/', js.replace('</script', '<\\/script'))
    html = re.sub(r'img/([\w/-]+)\.webp', lambda m: uri(f'img/{m.group(1)}.webp', 'image/webp'), html)
    html = re.sub(r'media/([\w-]+)\.mp4', lambda m: uri(f'media/{m.group(1)}.mp4', 'video/mp4'), html)
    DIST.mkdir(exist_ok=True)
    out = DIST / out_name
    out.write_text(html)
    dup = [k for k in cache if html.count(cache[k]) > 1]
    print(out.name, f'{out.stat().st_size / 1024:.0f} KB', ('duplicated: ' + ', '.join(dup)) if dup else '')
build(sys.argv[1] if len(sys.argv) > 1 else 'motion.html')
