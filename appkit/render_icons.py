# Draws the app icons: the brand mark (src/brand.svg) on a near-black tile, at every size the app needs, into appkit/icons/.
# Only needed after the mark or icon.html changes (build.py says so); the icons are kept in the repo, so a build never needs a browser.
import base64, json, os, sys
from playwright.sync_api import sync_playwright
HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, HERE)
from check_icons import PNGS, stamp
out = sys.argv[1] if len(sys.argv) > 1 else os.path.join(HERE, 'icons'); os.makedirs(out, exist_ok=True)
svg = open(os.path.join(os.path.dirname(HERE), 'src', 'brand.svg')).read()
with sync_playwright() as p:
    b = p.chromium.launch(); pg = b.new_page(); pg.goto('file://' + os.path.join(HERE, 'icon.html'))
    for name, (size, kind) in PNGS.items():
        url = pg.evaluate(f"draw({json.dumps(svg)},{size},'{kind}')"); open(os.path.join(out, name), 'wb').write(base64.b64decode(url.split(',')[1]))
    b.close()
open(os.path.join(out, 'made-from.txt'), 'w').write(stamp() + '\n')
print('ok')
