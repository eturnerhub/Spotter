# The app icon: the Spotter dumbbell from the app's header, dark on the gold tile, drawn at every size the app needs.
import base64, os, sys
from playwright.sync_api import sync_playwright
out = sys.argv[1]; os.makedirs(out, exist_ok=True)
with sync_playwright() as p:
    b = p.chromium.launch(); pg = b.new_page(); pg.goto('file://' + os.path.join(os.path.dirname(os.path.abspath(__file__)), 'icon.html'))
    for name, size, mask in [('icon-192.png', 192, False), ('icon-512.png', 512, False), ('maskable-512.png', 512, True), ('apple-touch-icon.png', 180, True), ('favicon-48.png', 48, False)]:
        url = pg.evaluate(f"draw({size},{str(mask).lower()})"); open(os.path.join(out, name), 'wb').write(base64.b64decode(url.split(',')[1]))
    b.close()
print('ok')
