"""Build the pegboard site. full = everything inlined (for Darshan). light = libs/fonts from jsDelivr (for remote render checks)."""
import base64, pathlib, json, sys
ROOT = pathlib.Path(__file__).resolve().parent.parent
SRC, NM, DIST = ROOT / 'src', ROOT / 'node_modules', ROOT / 'dist'
b64 = lambda p: base64.b64encode(p.read_bytes()).decode()
ver = lambda p: json.loads((NM / p / 'package.json').read_text())['version']
FONTS = [
  ('Outfit', '@fontsource-variable/outfit', 'outfit-latin-wght-normal.woff2', 'normal', '100 900'),
  ('Outfit', '@fontsource-variable/outfit', 'outfit-latin-ext-wght-normal.woff2', 'normal', '100 900'),
]
VENDOR = [('gsap', 'dist/gsap.min.js'), ('gsap', 'dist/ScrollTrigger.min.js'), ('lenis', 'dist/lenis.min.js')]
def assets_js():
  import json
  d = {p.stem: 'data:image/webp;base64,' + b64(p) for p in sorted((SRC/'assets').glob('*.webp'))}
  d.update({p.stem: 'data:video/mp4;base64,' + b64(p) for p in sorted((SRC/'media').glob('*.mp4'))})
  return 'window.__ASSETS=' + json.dumps(d) + ';\n'

def build(mode):
  if mode == 'full':
    ff = ''.join(f"@font-face{{font-family:'{n}';src:url(data:font/woff2;base64,{b64(NM/pkg/'files'/f)}) format('woff2');font-style:{st};font-weight:{w};font-display:block}}" for n, pkg, f, st, w in FONTS)
    vendor = '\n'.join('<script>' + (NM/pkg/p).read_text().replace('</script', '<\\/script') + '</script>' for pkg, p in VENDOR)
  else:
    ff = ''.join(f"@font-face{{font-family:'{n}';src:url(https://cdn.jsdelivr.net/npm/{pkg}@{ver(pkg)}/files/{f}) format('woff2');font-style:{st};font-weight:{w};font-display:block}}" for n, pkg, f, st, w in FONTS)
    vendor = '\n'.join(f'<script src="https://cdn.jsdelivr.net/npm/{pkg}@{ver(pkg)}/{p}"></script>' for pkg, p in VENDOR)
  # the shared portfolio cursor (also injected into the case-study pages)
  vendor += '\n<script>' + (ROOT.parent/'shared'/'cursor.js').read_text().replace('</script', '<\\/script') + '</script>'
  # Vercel Web Analytics
  vendor += '\n<script>' + (ROOT.parent/'shared'/'analytics.js').read_text().replace('</script', '<\\/script') + '</script>'
  css = (SRC/'styles.css').read_text()
  for f in ('paint.webp',):
    css = css.replace(f'url("{f}")', f'url("data:image/webp;base64,{b64(SRC/f)}")')
  html = (SRC/'index.html').read_text()
  html = html.replace('<!--@FONTS@-->', f'<style>{ff}</style>').replace('/*@CSS@*/', css).replace('<!--@VENDOR@-->', vendor).replace('/*@JS@*/', assets_js() + (SRC/'main.js').read_text())
  out = DIST / ('index.html' if mode == 'full' else 'light.html')
  out.write_text(html); print(out.name, f'{out.stat().st_size/1024:.0f} KB')
DIST.mkdir(exist_ok=True)
for m in (sys.argv[1:] or ['full', 'light']): build(m)
