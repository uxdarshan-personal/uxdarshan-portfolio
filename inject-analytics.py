#!/usr/bin/env python3
"""Inject Vercel Analytics into existing site pages."""
import pathlib

R = pathlib.Path(__file__).resolve().parent
SITE = R / 'site'
ANALYTICS = (R / 'shared' / 'analytics.js').read_text().replace('</script', '<\\/script')

# Pages to update (excluding index.html which is rebuilt)
PAGES = ['motion.html', 'shop-the-look.html', 'super-slikk.html']

for page_name in PAGES:
    page_path = SITE / page_name
    if page_path.exists():
        html = page_path.read_text()
        # Only inject if not already present
        if '_vercel/insights/script.js' not in html:
            analytics_tag = f'<script>{ANALYTICS}</script>'
            html = html.replace('</head>', analytics_tag + '</head>')
            page_path.write_text(html)
            print(f'✓ Injected analytics into {page_name}')
        else:
            print(f'✓ Analytics already present in {page_name}')
    else:
        print(f'✗ {page_name} not found')
