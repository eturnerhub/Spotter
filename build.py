# Joins src/, the font and the 3D library into dist/index.html: one file with everything in it, so it loads nothing from the web.
import base64, os
t=open('src/index.tpl.html').read()
# disc and stage come before core: core reads your saved data while loading, and checks it against their lists (DISC, SPORT, LSTAGE)
APP=['icons','disc','stage','lists','core','plan','coach','auto','modes','loads','burn','appview','autopilot','impact','gearfx','looks','locker','edit','menu','planner','builder','build','today','queue','recov','loadouts','gearset','views','body','missed','change','health','activity','food','events']
# load order guard: core.js reads your saved data the moment it loads, and its cleaner (sanitize) uses names from disc.js and
# stage.js, so those must come first; events.js starts the app, so it comes last. (December 2026: core loaded before stage
# and every open failed to read saved data.)
assert APP.index('disc')<APP.index('core') and APP.index('lists')<APP.index('core') and APP.index('stage')<APP.index('core') and APP[-1]=='events', 'app load order'
DATA_FILES=['data.js','data_more.js','data_flow.js','data_rec.js','data_next.js','data_gym.js','data_skills.js','data_kb_band.js','data_cardio_rec.js','data_equip.js']
assert DATA_FILES[0]=='data.js' and DATA_FILES.index('data_more.js')<DATA_FILES.index('data_gym.js') and DATA_FILES.index('data_gym.js')<DATA_FILES.index('data_skills.js') and DATA_FILES.index('data_skills.js')<DATA_FILES.index('data_kb_band.js') and DATA_FILES.index('data_kb_band.js')<DATA_FILES.index('data_cardio_rec.js'), 'data load order'
PAUSE='\nif(BOOT.due()) yield;\n'   # startup is one generator, run a slice at a time (src/boot.js): between files it checks whether it's been long enough
parts={'DATA':PAUSE.join(open('src/'+f).read() for f in DATA_FILES),
       'FIG':PAUSE.join(open('src/'+f).read() for f in ('fig3d.js','heatmap.js','figmesh.js','figbody.js','figkit.js','figgl.js','fighero.js')),
       'APP':PAUSE.join(open('src/app/%s.js'%f).read() for f in APP),
       'THEME':'\n'.join(open('src/'+f).read() for f in ('theme.css','fighero.css','looks.css','screens.css'))}
for f in ('anim_gym.js','anim_skills_kb.js','anim_next.js','anim_cardio.js','anim_reach.js'): parts['DATA']+=PAUSE+open('src/'+f).read()   # animation clips: after every data file, before core.js stubs moves with none; anim_gym.js first (it holds the shared helpers)
# the font (Archivo, one variable file for every weight and width) and the 3D library, kept in vendor/. build_app.py serves both as files of their own
FONT='vendor/fonts/archivo-latin-standard-normal.woff2'; parts['THREE']=open('vendor/three.min.js').read()
assert '</script' not in parts['THREE'].lower()
parts['FONT']="@font-face{font-family:'Archivo';font-style:normal;font-weight:100 900;font-stretch:62% 125%;font-display:swap;src:url(data:font/woff2;base64,"+base64.b64encode(open(FONT,'rb').read()).decode()+") format('woff2')}"
# the brand mark, drawn once in src/brand.svg (the app icons use it too). In the page its glow is defined once, at the top (<!--GLOW-->),
# with a softer one for light surfaces, so no two copies share an id; <!--MARK 40--> is a copy 40 px wide, and brandMark(px) draws one
# from the app. "unlit" (the opening screen) has the ring and the S under it once more in grey, for before the light gets there (boot.css)
import re
BRAND=open('src/brand.svg').read(); flat=lambda x: re.sub(r'\s*\n\s*','',x)
glow=flat(re.search(r'<filter.*?</filter>',BRAND,re.S).group(0)); inner=flat(BRAND[BRAND.index('</defs>')+7:BRAND.index('</svg>')])
assert glow.count('slope="0.52"')==1 and glow.count('id="spotter-glow"')==1 and inner.count('spotter-glow')==1 and '`' not in inner
t=t.replace('<!--GLOW-->','<svg class="glows" width="0" height="0" aria-hidden="true"><defs>'+glow+glow.replace('id="spotter-glow"','id="spotter-glow-soft"').replace('slope="0.52"','slope="0.24"')+'</defs></svg>')
t=t.replace('<!--WORD-->',flat(open('src/wordmark.svg').read()).replace(' xmlns="http://www.w3.org/2000/svg"',' class="word"').strip())
off=''.join(re.sub(r' (class|fill|stroke|stroke-linecap)="[^"]*"','',x).replace(' ',' class="boot-off" ',1) for x in re.findall(r'<circle[^>]*>|<path class="boot-path boot-s-[^>]*>',inner)); assert off.count('boot-off')==3, 'the unlit mark'
t=re.sub(r'<!--MARK (\d+)( unlit)?-->',lambda m:f'<svg aria-hidden="true" viewBox="0 0 100 100" width="{m[1]}" height="{m[1]}" fill="none" class="spotter-mark">{inner.replace("<g ",off+"<g ",1) if m[2] else inner}</svg>',t)
parts['MARK']=inner
# the browser tab's icon: the mark, without its glow, on a rounded tile. The app redraws it in the colors on the page (tabLook, looks.js);
# until then, and in the app's icons/favicon.svg, it has the default ones
tab='<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100" fill="none"><rect width="100" height="100" rx="23" fill="var(--canvas, #080915)"/><g transform="translate(50 50) scale(1.06) translate(-50 -50)">'+inner.replace(' filter="url(#spotter-glow)"','')+'</g></svg>'
parts['TAB']=tab; FAVICON=re.sub(r'var\(--[\w-]+, ?((?:[^()]|\([^()]*\))*)\)',r'\1',tab); assert 'var(' not in FAVICON and 'filter' not in FAVICON
import urllib.parse
t=t.replace('<!--FAVICON-->','<link rel="icon" type="image/svg+xml" id="favicon" href="data:image/svg+xml,'+urllib.parse.quote(FAVICON,safe="~()*!.'")+'">')
# the first things on the page (src/boot.js): the script that reads the saved look and draws the opening screen, and the styles it needs,
# which are boot.css and the parts of looks.css between the "first" marks. It has to know which looks need a milestone (LOOK_NEEDS, lists.js)
looks=open('src/looks.css').read(); first=re.findall(r'/\*<first\*/\n(.*?)/\*first>\*/',looks,re.S); assert len(first)==2 and all('--canvas' in x for x in first), 'the first marks in looks.css'
needs=re.search(r'const LOOK_NEEDS=(\{[^}]*\});',open('src/app/lists.js').read())[1]; small=lambda c: re.sub(r'\n\s*','\n',re.sub(r'/\*.*?\*/\n?','',c,flags=re.S)).strip()
boot=open('src/boot.js').read(); assert boot.count('/*NEEDS*/')==1; parts['BOOT']=boot[boot.index('window.BOOT='):].replace('/*NEEDS*/',needs).strip(); parts['FIRST']=small(''.join(first)+open('src/boot.css').read())
for k,v in parts.items():
    assert t.count('/*%s*/'%k)==1, k
    t=t.replace('/*%s*/'%k, v)
# the app's icons (kept in appkit/icons/, so a build never needs a browser) and its manifest: all there, drawn from this mark, right for the app
import sys; sys.path.insert(0,'appkit'); import check_icons
if not os.path.exists('appkit/icons/favicon.svg') or open('appkit/icons/favicon.svg').read()!=FAVICON+'\n': open('appkit/icons/favicon.svg','w').write(FAVICON+'\n')
check_icons.check('appkit/icons',FAVICON,re.search(r'\[data-theme=synth-pulse\]\{--canvas:(#\w{6})',open('src/looks.css').read())[1])
open('dist/index.html','w').write(t)
print(len(t), 'bytes')
