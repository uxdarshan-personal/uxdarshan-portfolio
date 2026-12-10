"""Build Darshan's résumé PDF from src/cv.html: Outfit and the stitched logo are embedded,
then Chrome prints it to A4."""
import base64, io, pathlib, asyncio
from PIL import Image
from playwright.async_api import async_playwright

ROOT = pathlib.Path(__file__).resolve().parent
PEG = ROOT.parent / 'home'
b64 = lambda b: base64.b64encode(b).decode()

font = PEG / 'node_modules/@fontsource-variable/outfit/files'
ff = ''.join(
    f"@font-face{{font-family:'Outfit';src:url(data:font/woff2;base64,{b64((font / f).read_bytes())}) format('woff2');font-weight:100 900;font-display:block}}"
    for f in ('outfit-latin-wght-normal.woff2', 'outfit-latin-ext-wght-normal.woff2'))
logo = Image.open(PEG / 'raw/logo/patch-full.png').convert('RGBA')
logo = logo.resize((560, round(560 * logo.height / logo.width)), Image.LANCZOS)
buf = io.BytesIO(); logo.save(buf, 'PNG', optimize=True)

html = (ROOT / 'src/cv.html').read_text()
html = html.replace('/*@FONT@*/', ff).replace('/*@LOGO@*/', 'data:image/png;base64,' + b64(buf.getvalue()))
(ROOT / 'dist').mkdir(exist_ok=True)
page_html = ROOT / 'dist/cv.html'
page_html.write_text(html)

async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path='/usr/bin/google-chrome')
        pg = await b.new_page()
        await pg.goto(page_html.as_uri())
        await pg.evaluate('document.fonts.ready')
        out = ROOT / 'dist/Darshan-HS-Resume.pdf'
        await pg.pdf(path=str(out), format='A4', print_background=True, prefer_css_page_size=True)
        await b.close()
        print(out.name, f'{out.stat().st_size / 1024:.0f} KB')

asyncio.run(main())
