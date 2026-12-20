import re
t=open('src/index.tpl.html').read()
# disc and stage come before core: core reads your saved data while loading, and checks it against their lists (DISC, SPORT, LSTAGE)
APP=['icons','disc','stage','core','plan','coach','auto','planner','builder','build','today','recov','loadouts','views','body','missed','change','activity','food','events']
# load order guard: core.js reads your saved data the moment it loads, and its cleaner (sanitize) uses names from disc.js and
# stage.js, so those must come first; events.js starts the app, so it comes last. (December 2026: core loaded before stage
# and every open failed to read saved data.)
assert APP.index('disc')<APP.index('core') and APP.index('stage')<APP.index('core') and APP[-1]=='events', 'app load order'
parts={'DATA':open('src/data.js').read()+'\n'+open('src/data_more.js').read()+'\n'+open('src/data_flow.js').read()+'\n'+open('src/data_rec.js').read()+'\n'+open('src/data_next.js').read(),
       'FIG':'\n'.join(open('src/'+f).read() for f in ('fig3d.js','heatmap.js','figgl.js')),
       'APP':'\n'.join(open('src/app/%s.js'%f).read() for f in APP),
       'THEME':open('src/theme.css').read()}
for k,v in parts.items(): t=t.replace('/*%s*/'%k, v)
open('dist/index.html','w').write(t)
print(len(t), 'bytes')
