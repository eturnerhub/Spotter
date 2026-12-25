# Joins src/, the font and the 3D library into dist/index.html: one file with everything in it, so it loads nothing from the web.
import base64
t=open('src/index.tpl.html').read()
# disc and stage come before core: core reads your saved data while loading, and checks it against their lists (DISC, SPORT, LSTAGE)
APP=['icons','disc','stage','lists','core','plan','coach','auto','modes','loads','burn','appview','autopilot','impact','gearfx','looks','locker','edit','menu','planner','builder','build','today','queue','recov','loadouts','gearset','views','body','missed','change','health','activity','food','events']
# load order guard: core.js reads your saved data the moment it loads, and its cleaner (sanitize) uses names from disc.js and
# stage.js, so those must come first; events.js starts the app, so it comes last. (December 2026: core loaded before stage
# and every open failed to read saved data.)
assert APP.index('disc')<APP.index('core') and APP.index('lists')<APP.index('core') and APP.index('stage')<APP.index('core') and APP[-1]=='events', 'app load order'
DATA_FILES=['data.js','data_more.js','data_flow.js','data_rec.js','data_next.js','data_gym.js','data_skills.js','data_kb_band.js','data_cardio_rec.js','data_equip.js']
assert DATA_FILES[0]=='data.js' and DATA_FILES.index('data_more.js')<DATA_FILES.index('data_gym.js') and DATA_FILES.index('data_gym.js')<DATA_FILES.index('data_skills.js') and DATA_FILES.index('data_skills.js')<DATA_FILES.index('data_kb_band.js') and DATA_FILES.index('data_kb_band.js')<DATA_FILES.index('data_cardio_rec.js'), 'data load order'
parts={'DATA':'\n'.join(open('src/'+f).read() for f in DATA_FILES),
       'FIG':'\n'.join(open('src/'+f).read() for f in ('fig3d.js','heatmap.js','figmesh.js','figbody.js','figkit.js','figgl.js','fighero.js')),
       'APP':'\n'.join(open('src/app/%s.js'%f).read() for f in APP),
       'THEME':'\n'.join(open('src/'+f).read() for f in ('theme.css','fighero.css','looks.css','screens.css'))}
for f in ('anim_gym.js','anim_skills_kb.js','anim_next.js','anim_cardio.js','anim_reach.js'): parts['DATA']+='\n'+open('src/'+f).read()   # animation clips: after every data file, before core.js stubs moves with none; anim_gym.js first (it holds the shared helpers)
# the font (Archivo, one variable file for every weight and width) and the 3D library, kept in vendor/. build_app.py serves both as files of their own
FONT='vendor/fonts/archivo-latin-standard-normal.woff2'; parts['THREE']=open('vendor/three.min.js').read()
assert '</script' not in parts['THREE'].lower()
parts['FONT']="@font-face{font-family:'Archivo';font-style:normal;font-weight:100 900;font-stretch:62% 125%;font-display:swap;src:url(data:font/woff2;base64,"+base64.b64encode(open(FONT,'rb').read()).decode()+") format('woff2')}"
# the brand mark, drawn once in src/brand.svg (the app icons use it too): in the page's header, and as brandMark() wherever the app
# draws it. Each copy gets its own name for the glow, since a glow inside something hidden can't light another copy
import re
MARK=re.sub(r'\s*\n\s*','',open('src/brand.svg').read()).replace(' xmlns="http://www.w3.org/2000/svg"','').replace(' width="100" height="100"','').replace('<svg ','<svg aria-hidden="true" ')
assert MARK.count('spotter-glow')==2 and '`' not in MARK
parts['MARK']=MARK.replace('spotter-glow','spotter-glow-${id}'); t=t.replace('<!--MARK-->',MARK.replace('spotter-glow','spotter-glow-top'))
for k,v in parts.items():
    assert t.count('/*%s*/'%k)==1, k
    t=t.replace('/*%s*/'%k, v)
open('dist/index.html','w').write(t)
print(len(t), 'bytes')
