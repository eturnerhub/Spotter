# Builds Spotter as its own installable app: one folder you can put on any web host.
# Everything it needs is inside (the 3D library, the fonts, the icons), it works offline after the first visit,
# and nothing loads from anywhere else. Run build.py first; this starts from dist/index.html.
import hashlib, json, os, shutil, subprocess, sys

ROOT = os.path.dirname(os.path.abspath(__file__))
VENDOR = os.path.join(ROOT, 'vendor')   # three.min.js and the Archivo font, kept here so the build needs no downloads
OUT = os.path.join(ROOT, 'app')

shutil.rmtree(OUT, ignore_errors=True)
os.makedirs(os.path.join(OUT, 'fonts'))
os.makedirs(os.path.join(OUT, 'icons'))

# the 3D library, served from the app's own folder
shutil.copy(os.path.join(VENDOR, 'three.min.js'), os.path.join(OUT, 'three.min.js'))

# fonts: Archivo, one variable file (weight and width), latin only
faces = []
src = os.path.join(VENDOR, 'fonts')
name = 'archivo-latin-standard-normal.woff2'
shutil.copy(os.path.join(src, name), os.path.join(OUT, 'fonts', name))
faces.append(f"@font-face{{font-family:'Archivo';font-style:normal;font-weight:100 900;font-stretch:62% 125%;font-display:swap;src:url({name}) format('woff2-variations'),url({name}) format('woff2')}}")
open(os.path.join(OUT, 'fonts', 'fonts.css'), 'w').write('\n'.join(faces) + '\n')

# icons
subprocess.run([sys.executable, os.path.join(ROOT, 'appkit', 'render_icons.py'), os.path.join(OUT, 'icons')], check=True)

# the page: local library and fonts, the manifest, and the offline worker
t = open(os.path.join(ROOT, 'dist', 'index.html')).read()
def swap(a, b):
    global t
    assert t.count(a) == 1, a[:80]
    t = t.replace(a, b)
swap('<script src="https://cdn.jsdelivr.net/npm/three@0.149.0/build/three.min.js"></script>', '<script src="three.min.js"></script>')
swap('<link rel="preconnect" href="https://fonts.googleapis.com">\n', '')
swap('<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>\n', '')
swap('<link href="https://fonts.googleapis.com/css2?family=Archivo:wdth,wght@62..125,100..900&display=swap" rel="stylesheet">',
     '<link rel="stylesheet" href="fonts/fonts.css">\n<link rel="manifest" href="manifest.webmanifest">\n'
     '<link rel="icon" type="image/png" sizes="48x48" href="icons/favicon-48.png">\n<link rel="icon" type="image/png" sizes="192x192" href="icons/icon-192.png">\n'
     '<link rel="apple-touch-icon" href="icons/apple-touch-icon.png">\n<meta name="apple-mobile-web-app-capable" content="yes">\n'
     '<meta name="apple-mobile-web-app-status-bar-style" content="black-translucent">\n<meta name="apple-mobile-web-app-title" content="Spotter">\n'
     '<meta name="mobile-web-app-capable" content="yes">\n<meta name="description" content="Workouts built fresh each day from your logs, your recovery, and the time and equipment you have.">')
# no account sync outside Claude: the app keeps everything on the device (backups move it between devices)
i, j = t.index('async function flush(){'), t.index('/* ---------- plan math ---------- */')
t = t[:i] + 'async function flush(){}\nasync function initDb(){}\n\n' + t[j:]
swap("let dl=null; try{ dl= window.claude&&typeof window.claude.use==='function'? await window.claude.use('downloads'): null; }catch(e){ dl=null; }", 'let dl=null;')
swap("// inside Claude a page can't download on its own: the platform's save does it. Anywhere else, a normal download.\n", '')
swap("syncMsg='Saved on this device.'", "syncMsg='Saved on this device. A backup now and then keeps a copy safe.'")
swap('</body>', '''<script>
// works offline once installed, and asks the browser to keep this app's data
if('serviceWorker' in navigator&&(location.protocol==='https:'||location.hostname==='localhost'||location.hostname==='127.0.0.1'))
  addEventListener('load',()=>{ navigator.serviceWorker.register('sw.js').catch(()=>{}); });
try{ navigator.storage&&navigator.storage.persist&&navigator.storage.persist(); }catch(e){}
</script>
</body>''')
open(os.path.join(OUT, 'index.html'), 'w').write(t)

manifest = {
    'id': './', 'name': 'Spotter', 'short_name': 'Spotter',
    'description': 'Workouts built fresh each day from your logs, your recovery, and the time and equipment you have.',
    'start_url': './', 'scope': './', 'display': 'standalone', 'orientation': 'any',
    'background_color': '#080915', 'theme_color': '#080915', 'categories': ['health', 'fitness', 'lifestyle'],
    'icons': [
        {'src': 'icons/icon-192.png', 'sizes': '192x192', 'type': 'image/png', 'purpose': 'any'},
        {'src': 'icons/icon-512.png', 'sizes': '512x512', 'type': 'image/png', 'purpose': 'any'},
        {'src': 'icons/maskable-512.png', 'sizes': '512x512', 'type': 'image/png', 'purpose': 'maskable'}]}
open(os.path.join(OUT, 'manifest.webmanifest'), 'w').write(json.dumps(manifest, indent=2) + '\n')

# the offline worker: every file listed up front; the page itself fresh from the web when online, from the cache when not
files = []
for base, _, names in os.walk(OUT):
    for n in names:
        files.append(os.path.relpath(os.path.join(base, n), OUT).replace(os.sep, '/'))
files = sorted(f for f in files if f != 'sw.js')
h = hashlib.sha256()
for f in files:
    h.update(open(os.path.join(OUT, f), 'rb').read())
ver = 'spotter-' + h.hexdigest()[:12]
sw = f'''// Spotter offline worker ({ver})
const V='{ver}', CORE={json.dumps(['./'] + files)};
self.addEventListener('install',e=>{{ e.waitUntil(caches.open(V).then(c=>c.addAll(CORE)).then(()=>self.skipWaiting())); }});
self.addEventListener('activate',e=>{{ e.waitUntil(caches.keys().then(ks=>Promise.all(ks.filter(k=>k!==V).map(k=>caches.delete(k)))).then(()=>self.clients.claim())); }});
self.addEventListener('fetch',e=>{{ const r=e.request; if(r.method!=='GET'||new URL(r.url).origin!==location.origin) return;
  if(r.mode==='navigate'){{ e.respondWith(fetch(r,{{cache:'no-cache'}}).then(res=>{{ if(res.ok){{ const cp=res.clone(); caches.open(V).then(c=>c.put('./',cp)); }} return res; }}).catch(()=>caches.match('./'))); return; }}
  e.respondWith(caches.match(r).then(m=>m||fetch(r).then(res=>{{ if(res.ok){{ const cp=res.clone(); caches.open(V).then(c=>c.put(r,cp)); }} return res; }}))); }});
'''
open(os.path.join(OUT, 'sw.js'), 'w').write(sw)
total = sum(os.path.getsize(os.path.join(OUT, f)) for f in files + ['sw.js'])
print(f'{len(files) + 1} files, {total // 1024} KB, {ver}')
