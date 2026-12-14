import re
t=open('src/index.tpl.html').read()
# disc and stage come before core: core reads your saved data while loading, and checks it against their lists (DISC, SPORT, LSTAGE)
APP=['icons','disc','stage','core','plan','coach','auto','planner','builder','build','today','recov','loadouts','views','body','missed','change','events']
parts={'DATA':open('src/data.js').read()+'\n'+open('src/data_more.js').read()+'\n'+open('src/data_flow.js').read()+'\n'+open('src/data_rec.js').read()+'\n'+open('src/data_next.js').read(),
       'FIG':'\n'.join(open('src/'+f).read() for f in ('fig3d.js','heatmap.js','figgl.js')),
       'APP':'\n'.join(open('src/app/%s.js'%f).read() for f in APP),
       'THEME':open('src/theme.css').read()}
for k,v in parts.items(): t=t.replace('/*%s*/'%k, v)
open('dist/index.html','w').write(t)
print(len(t), 'bytes')
