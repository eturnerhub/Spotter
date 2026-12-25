# The app icon: the brand mark (src/brand.svg) on a near-black tile, drawn at every size the app needs.
import base64, json, os, sys
from playwright.sync_api import sync_playwright
out = sys.argv[1]; os.makedirs(out, exist_ok=True); here = os.path.dirname(os.path.abspath(__file__))
svg = open(os.path.join(os.path.dirname(here), 'src', 'brand.svg')).read()
with sync_playwright() as p:
    b = p.chromium.launch(); pg = b.new_page(); pg.goto('file://' + os.path.join(here, 'icon.html'))
    for name, size, kind in [('icon-192.png', 192, 'tile'), ('icon-512.png', 512, 'tile'), ('maskable-512.png', 512, 'mask'), ('apple-touch-icon.png', 180, 'full'), ('favicon-48.png', 48, 'tab')]:
        url = pg.evaluate(f"draw({json.dumps(svg)},{size},'{kind}')"); open(os.path.join(out, name), 'wb').write(base64.b64decode(url.split(',')[1]))
    b.close()
print('ok')
