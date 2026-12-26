"""The app's icons and its manifest, checked by build.py every time with nothing but Python itself: every icon the manifest names is
here at the size it says, drawn from the mark as it is now (src/brand.svg), with nothing see-through where a phone cuts its own shape,
and the whole mark inside the circle Android may cut the maskable one to (40% of its width from the middle)."""
import hashlib, json, os, re, struct, zlib
HERE = os.path.dirname(os.path.abspath(__file__)); ROOT = os.path.dirname(HERE)
# name: size, and how it's drawn (icon.html). tile: rounded corners of its own. mask and full: to the edge, for the phone to cut
PNGS = {'icon-192.png': (192, 'tile'), 'icon-512.png': (512, 'tile'), 'icon-maskable-512.png': (512, 'mask'), 'apple-touch-icon.png': (180, 'full'), 'favicon-48.png': (48, 'tab')}

def stamp():
    """what the icons are drawn from. render_icons.py writes it next to them (made-from.txt)"""
    return hashlib.sha256(b''.join(open(os.path.join(ROOT, f), 'rb').read() for f in ('src/brand.svg', 'appkit/icon.html')) + repr(PNGS).encode()).hexdigest()[:16]

def png(path):
    """width, height and the pixels (rows of RGBA bytes) of an 8-bit PNG"""
    d = open(path, 'rb').read(); assert d[:8] == b'\x89PNG\r\n\x1a\n', path
    i, z, w, h, n = 8, b'', 0, 0, 0
    while i < len(d):
        ln, kind = struct.unpack('>I4s', d[i:i + 8]); body = d[i + 8:i + 8 + ln]; i += 12 + ln
        if kind == b'IHDR':
            w, h, bits, col = struct.unpack('>IIBB', body[:10]); assert bits == 8 and col in (2, 6) and not body[12], path; n = 4 if col == 6 else 3
        elif kind == b'IDAT': z += body
    raw, k, prev, rows = zlib.decompress(z), w * n, bytearray(w * n), []
    for y in range(h):
        f, r = raw[y * (k + 1)], bytearray(raw[y * (k + 1) + 1:(y + 1) * (k + 1)])
        if f == 1:
            for x in range(n, k): r[x] = (r[x] + r[x - n]) & 255
        elif f == 2: r = bytearray((a + b) & 255 for a, b in zip(r, prev))
        elif f == 3:
            for x in range(k): r[x] = (r[x] + ((r[x - n] if x >= n else 0) + prev[x]) // 2) & 255
        elif f == 4:
            for x in range(k):
                a, b, c = (r[x - n] if x >= n else 0), prev[x], (prev[x - n] if x >= n else 0); p = a + b - c; pa, pb, pc = abs(p - a), abs(p - b), abs(p - c)
                r[x] = (r[x] + (a if pa <= pb and pa <= pc else b if pb <= pc else c)) & 255
        rows.append(r); prev = r
    if n == 3: rows = [bytearray(b for x in range(w) for b in (*r[3 * x:3 * x + 3], 255)) for r in rows]
    return w, h, rows

def look(path):
    """size, whether every pixel is solid, whether the corners are clear, how much of it is each of the mark's two colours, and how far out they reach"""
    w, h, rows = png(path); near = lambda r, x, c: abs(r[x] - c[0]) < 40 and abs(r[x + 1] - c[1]) < 40 and abs(r[x + 2] - c[2]) < 40
    solid = all(min(r[3::4]) == 255 for r in rows); clear = all(rows[y][x * 4 + 3] == 0 for y in (0, h - 1) for x in (0, w - 1)); n = [0, 0]; far = 0
    for y, r in enumerate(rows):
        for x in range(w):
            for i, c in enumerate(((192, 132, 252), (34, 211, 238))):
                if near(r, 4 * x, c): n[i] += 1; far = max(far, ((x + .5 - w / 2) ** 2 + (y + .5 - h / 2) ** 2) ** .5)
    return {'w': w, 'h': h, 'solid': solid, 'clear': clear, 'work': n[0] / (w * h), 'diet': n[1] / (w * h), 'far': far / w}

def check(folder, favicon, canvas):
    """stops the build with a reason, or says nothing. favicon: the tab icon's drawing. canvas: the default theme's page colour"""
    svg = open(os.path.join(ROOT, 'src', 'brand.svg')).read(); at = os.path.join(folder, 'made-from.txt')
    assert os.path.exists(at) and open(at).read().strip() == stamp(), 'the app icons are older than the mark: run python3 appkit/render_icons.py'
    for name, (size, kind) in PNGS.items():
        v = look(os.path.join(folder, name)); assert (v['w'], v['h']) == (size, size), f'{name} is {v["w"]}x{v["h"]}'
        assert v['work'] > .012 and v['diet'] > .012, f'{name}: half of the mark is missing'
        assert v['solid'] if kind in ('mask', 'full') else v['clear'], f'{name}: its corners are wrong for a {kind}'
        assert kind != 'mask' or v['far'] <= .4, f'{name}: the mark reaches {v["far"]:.0%} from the middle, past the 40% Android keeps'
    assert re.findall(r' d="([^"]+)"', favicon) == re.findall(r' d="([^"]+)"', svg) and 'filter' not in favicon, 'favicon.svg is not the mark'
    m = json.load(open(os.path.join(HERE, 'manifest.webmanifest'))); assert m['name'] and m['short_name'] and m['start_url'] == m['scope'] == './' and m['display'] == 'standalone', 'manifest'
    assert m['background_color'].lower() == m['theme_color'].lower() == canvas.lower(), 'the manifest opens in another colour than the app'
    assert '//' not in json.dumps(m), 'the manifest points off this site'; seen = set()
    for i in m['icons']:
        n = os.path.basename(i['src']); assert i['src'] == 'icons/' + n and n in PNGS and i['sizes'] == '{0}x{0}'.format(PNGS[n][0]) and i['type'] == 'image/png', f'manifest icon {i}'
        assert (i['purpose'] == 'maskable') == (PNGS[n][1] == 'mask'), f'manifest icon {i}'; seen.add((i['purpose'], i['sizes']))
    assert seen == {('any', '192x192'), ('any', '512x512'), ('maskable', '512x512')}, f'manifest icons {seen}'
