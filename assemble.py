"""Put the finished website together in site/: the home page, the three case studies (with the shared
cursor added) and the résumé PDF, side by side so the links between them work.
Run the builds first (see README), then: python3 assemble.py"""
import json, pathlib, shutil
R = pathlib.Path(__file__).resolve().parent
SITE = R / 'site'
CUR = (R / 'shared' / 'cursor.js').read_text().replace('</script', '<\\/script')
ANALYTICS = (R / 'shared' / 'analytics.js').read_text().replace('</script', '<\\/script')

PAGES = {
    'super-slikk.html': (R / 'super-slikk/dist/Super Slikk case study.html', {}, ''),
    'shop-the-look.html': (R / 'shop-the-look/dist/shop-the-look.html',
                           {'drag': '.dial, .b-rows', 'grow': '.slot img, video'}, ''),
    'motion.html': (R / 'motion/dist/motion.html',
                    {'drag': '.hero-stage', 'grow': '.vw-track',
                     'labels': [['.vc, .rc, .sea, .lk', 'Watch', 'play']]},
                    '.cur{display:none!important}'),  # the page's older cursor steps aside
}

def inject(html, opts, css):
    tag = (f'<script>window.__cursorOpts={json.dumps(opts)};</script>'
           f'<script>{CUR}</script>'
           f'<script>{ANALYTICS}</script>' + (f'<style>{css}</style>' if css else ''))
    assert html.count('</head>') == 1
    return html.replace('</head>', tag + '</head>')

SITE.mkdir(exist_ok=True)
shutil.copy(R / 'home/dist/index.html', SITE / 'index.html')
for name, (src, opts, css) in PAGES.items():
    (SITE / name).write_text(inject(src.read_text(), opts, css))
shutil.copy(R / 'cv/dist/Darshan-HS-Resume.pdf', SITE / 'Darshan-HS-Resume.pdf')
for p in sorted(SITE.iterdir()):
    print(f'{p.name:28s} {p.stat().st_size / 1e6:6.2f} MB')
