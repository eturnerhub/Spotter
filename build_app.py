# Builds Spotter as its own installable app: one folder you can put on any web host.
# Everything it needs is inside (the 3D library, the font, the icons), it works offline after the first visit,
# and nothing loads from anywhere else. Run build.py first; this takes dist/index.html apart again:
#   index.html           the opening screen and the empty page, small enough to be on the screen at once (src/boot.js)
#   app.<print>.js, .css the app, read while the opening screen is up. The print in the name changes with what's inside, so an old
#                        page can never get a new file, or the other way round
#   three.min.js         the 3D library, read when a figure is wanted
# python3 build_app.py [FOLDER] [--test]     --test leaves the tests' way in (window.__t) open on http as well
import hashlib, json, os, re, shutil, sys

ROOT = os.path.dirname(os.path.abspath(__file__))
VENDOR = os.path.join(ROOT, 'vendor')   # three.min.js and the Archivo font, kept here so the build needs no downloads
args = [a for a in sys.argv[1:] if not a.startswith('--')]; TEST = '--test' in sys.argv
OUT = os.path.abspath(args[0]) if args else os.path.join(ROOT, 'app')
def put(name, text):
    os.makedirs(os.path.dirname(os.path.join(OUT, name)), exist_ok=True); open(os.path.join(OUT, name), 'w').write(text)
print_of = lambda b: hashlib.sha256(b if isinstance(b, bytes) else b.encode()).hexdigest()

shutil.rmtree(OUT, ignore_errors=True)
os.makedirs(os.path.join(OUT, 'fonts'))
shutil.copy(os.path.join(VENDOR, 'three.min.js'), os.path.join(OUT, 'three.min.js'))
FONT = 'fonts/archivo-latin-standard-normal.woff2'; shutil.copy(os.path.join(VENDOR, FONT), os.path.join(OUT, FONT))
# the icons and the manifest, both checked by build.py
shutil.copytree(os.path.join(ROOT, 'appkit', 'icons'), os.path.join(OUT, 'icons'), ignore=shutil.ignore_patterns('made-from.txt'))
shutil.copy(os.path.join(ROOT, 'appkit', 'manifest.webmanifest'), os.path.join(OUT, 'manifest.webmanifest'))

# ---- the page, taken apart
t = open(os.path.join(ROOT, 'dist', 'index.html')).read()
def swap(a, b):
    global t
    assert t.count(a) == 1, a[:80]
    t = t.replace(a, b)
def cut(a, b):
    """takes the one part that starts with a and ends with b out of the page, and gives back what was between them"""
    global t
    assert t.count(a) == 1, a[:80]
    i = t.index(a); j = t.index(b, i); s = t[i + len(a):j]; t = t[:i] + t[j + len(b):].lstrip('\n')
    return s
face = cut('<style id="font">', '</style>'); css = cut('<style id="css">', '</style>').strip() + '\n'; js = cut('<script id="app">', '</script>').strip() + '\n'
assert cut('<script type="text/plain" id="lib3d">', '</script>') == open(os.path.join(VENDOR, 'three.min.js')).read()
cut('<link rel="icon"', '>')   # the tab's icon is a file of its own here (the app redraws it in your colors)
if TEST:
    a = "if(location.protocol==='file:')"; assert t.count(a) == 1 and js.count(a) == 1; t = t.replace(a, 'if(1)'); js = js.replace(a, 'if(1)')
JS, CSS = f'app.{print_of(js)[:10]}.js', f'app.{print_of(css)[:10]}.css'
put(JS, js); put(CSS, css)
face = re.sub(r'src:url\(data:[^)]*\) format\(\'woff2\'\)', f"src:url({FONT}) format('woff2')", face); assert FONT in face and 'data:' not in face
i = t.index('<style>'); t = t[:i] + '<style>' + face + '\n' + t[i + 7:]
swap('<script>BOOT.show()</script>', f"<script>BOOT.show('{JS}','{CSS}')</script>")
swap('<!--app-->\n',
     f'<link rel="preload" href="{JS}" as="script">\n<link rel="preload" href="{CSS}" as="style">\n<link rel="preload" href="{FONT}" as="font" type="font/woff2" crossorigin>\n'
     '<link rel="manifest" href="manifest.webmanifest">\n'
     '<link rel="icon" type="image/png" sizes="48x48" href="icons/favicon-48.png">\n<link rel="icon" type="image/svg+xml" id="favicon" href="icons/favicon.svg">\n'
     '<link rel="apple-touch-icon" href="icons/apple-touch-icon.png">\n<meta name="apple-mobile-web-app-capable" content="yes">\n'
     '<meta name="apple-mobile-web-app-status-bar-style" content="black-translucent">\n<meta name="apple-mobile-web-app-title" content="Spotter">\n'
     '<meta name="mobile-web-app-capable" content="yes">\n<meta name="description" content="Workouts built fresh each day from your logs, your recovery, and the time and equipment you have.">\n')
swap('</body>', '''<script>
// works offline once installed, and asks the browser to keep this app's data. Both once Home is up. The browser looks for a new version
// each time the app opens; one that's been left open for an hour or more looks when you come back to it
BOOT.soon(()=>{ if('serviceWorker' in navigator&&(location.protocol==='https:'||location.hostname==='localhost'||location.hostname==='127.0.0.1')) navigator.serviceWorker.register('sw.js').then(r=>{ let at=Date.now();
    document.addEventListener('visibilitychange',()=>{ if(!document.hidden&&Date.now()-at>36e5){ at=Date.now(); r.update().catch(()=>{}); } }); }).catch(()=>{});
  if(navigator.storage&&navigator.storage.persist) navigator.storage.persist().catch(()=>{}); });
</script>
</body>''')
# nothing may load from anywhere but this folder
away = [x for s in (t, css, js) for x in re.findall(r'''(?:src|href)=["']https?:[^"']*|url\(["']?https?:[^)]*|@import[^;]*|(?:fetch|importScripts)\(["']https?:[^"']*''', s)]
assert not away, away[:3]
put('index.html', t)

# ---- the offline worker. It knows a print of every file, so a version is only ever put together from its own files
files = sorted(os.path.relpath(os.path.join(b, n), OUT).replace(os.sep, '/') for b, _, ns in os.walk(OUT) for n in ns)
prints = {('./' if f == 'index.html' else f): print_of(open(os.path.join(OUT, f), 'rb').read())[:16] for f in files}
ver = 'spotter-' + print_of(json.dumps(prints, sort_keys=True))[:12]
put('sw.js', open(os.path.join(ROOT, 'appkit', 'sw.js')).read().replace("'/*VERSION*/'", json.dumps(ver)).replace('{/*FILES*/}', json.dumps(prints)))
total = sum(os.path.getsize(os.path.join(OUT, f)) for f in files + ['sw.js'])
print(f'{len(files) + 1} files, {total // 1024} KB, {ver}  (the page itself: {len(t) // 1024} KB)')
