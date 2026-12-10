# ux.darshan portfolio

Darshan H S, product designer. Live at **uxdarshan.vercel.app** (once connected to Vercel).

## What's in here

| Folder | What it is |
| --- | --- |
| `site/` | **The live website.** These are the files Vercel publishes: the home page, three case studies and the résumé PDF. Each page is one self-contained HTML file. |
| `home/` | Source for the home page (the pegboard): `src/` has the HTML, CSS, JS, images and videos; `tools/` has the build script and the logo embroidery script. |
| `super-slikk/` | Source for the Super Slikk case study. |
| `shop-the-look/` | Source for the Shop the look case study. |
| `motion/` | Source for the motion case study (frame sequences are zipped in `src/seq/`). |
| `cv/` | Source for the résumé PDF. |
| `shared/` | The cursor used on every page. |
| `assemble.py` | Copies the built pages into `site/` and adds the cursor to the case studies. |
| `vercel.json` | Tells Vercel to publish `site/` and to drop `.html` from addresses (`/motion` instead of `/motion.html`). |

## How updates go live

Vercel watches this repo. Every time a change is committed to `main`, Vercel republishes the site within about a minute, at the same address, so everyone with the link sees the new version.

To update a page: replace the file in `site/` (on GitHub: open `site/`, **Add file → Upload files**, drop the new file, **Commit changes**).

## Rebuilding from source (optional)

You only need this to change a page's source yourself. Needs Node.js and Python 3.

```bash
cd home && npm install && cd ..                       # libraries and fonts the builds inline
pip install pillow numpy opencv-python scipy playwright
python3 home/tools/build.py full                       # → home/dist/index.html
python3 super-slikk/tools/build.py                     # → super-slikk/dist/
python3 shop-the-look/tools/build.py                   # → shop-the-look/dist/
python3 motion/tools/build.py                          # → motion/dist/
python3 cv/build.py                                    # → cv/dist/Darshan-HS-Resume.pdf (uses Chrome)
python3 assemble.py                                    # → site/
```
