import os as _os, pathlib as _pl; _T=_os.path.dirname(_os.path.abspath(__file__)); _R=_os.path.dirname(_T); _U=_pl.Path(_R,'dist','index.html').as_uri(); _O=_os.path.join(_T,'out'); _os.makedirs(_O,exist_ok=True)
# changed moves: each shows its badge on the title, tapping the title reads the note, the header never changes size and nothing overlaps. Usage: W H [shots]
import sys, json; sys.path.insert(0,_T)
from gl import page
from playwright.sync_api import sync_playwright
setup=open(_os.path.join(_T,'setup_line.txt')).read().strip(); setup=setup[setup.index('"')+1:setup.rindex('"')]
def E(pg,c): return pg.evaluate("c=>window.__t(c)",c)
W=int(sys.argv[1]); H=int(sys.argv[2]); SHOT=len(sys.argv)>3
M="""(()=>{ const q=s=>document.querySelector('#ses .pane:not(.peek) '+s)||document.querySelector('#ses '+s), r=e=>e? e.getBoundingClientRect(): null, f=v=>v? Math.round(v): '-';
  const o={}; const add=(k,s,w)=>{ const b=r(q(s)); o[k]= b? f(b[w]): '-'; };
  add('hdrBot','.s-band','bottom'); add('rowTop','.xcar','top'); add('titleTop','.xcar .xt.on','top'); add('titleBot','.xcar .xt.on','bottom'); add('subTop','.xsub','top');
  add('card','.sxc','top'); add('tilesTop','.sxs','top'); add('tilesBot','.sxs','bottom'); add('figTop','.sxl','top'); add('figBot','.sxl','bottom'); add('cueTop','.sxf','top'); add('vseg','.vseg','top'); add('cardBot','.sxc','bottom'); add('dock','.s-dock','top');
  o.name=(q('.xcar .xt.on .xl')||{}).textContent;
  const car=document.querySelector('#ses .xcar'), hit=(a,b,p=1)=>a.left<b.right-p&&a.right>b.left+p&&a.top<b.bottom-p&&a.bottom>b.top+p, pgb=r(document.querySelector('#ses .s-prog')), sub=document.querySelector('#ses .xsub'), sb=sub&&sub.firstElementChild? r(sub.firstElementChild): null, cr=r(car), bad=[];
  const vis=[...car.querySelectorAll('.xt,.xsp')].filter(e=>e.style.visibility!=='hidden'&&+e.style.opacity>.12);
  for(const e of vis){ const R=r(e), l=e.querySelector('.xl'); if(R.top<pgb.bottom) bad.push('into bar: '+l.textContent); if(sb&&R.bottom>sb.top) bad.push('over muscles: '+l.textContent); if(R.left<cr.left-1||R.right>cr.right+1) bad.push('off edge: '+l.textContent);
    if(l.scrollWidth>l.clientWidth+1||l.scrollHeight>l.clientHeight+1) bad.push('text cut: '+l.textContent); if(e.classList.contains('xt')&&l.getClientRects().length&&Math.round(l.offsetHeight/(parseFloat(getComputedStyle(l).lineHeight)||20))>2) bad.push('title over 2 lines: '+l.textContent); }
  const bg=car.querySelector('.xt.on .xbg'); o.badge=bg? bg.className.replace('xbg ',''): '';
  if(bg){ const B=r(bg); if(B.top<pgb.bottom) bad.push('badge into bar'); for(const e of vis) if(!e.classList.contains('on')&&hit(B,r(e),0)) bad.push('badge over '+e.textContent); if(B.right>cr.right+6) bad.push('badge off edge'); }
  for(let i=0;i<vis.length;i++) for(let j=i+1;j<vis.length;j++) if(hit(r(vis[i]),r(vis[j]))) bad.push('names overlap: '+vis[i].textContent+' / '+vis[j].textContent);
  o.bad=bad.join('; '); return JSON.stringify(o); })()"""
with sync_playwright() as p:
    b,ctx,pg,errs=page(p,w=W,h=H,dpr=2); pg.goto(_U); pg.wait_for_timeout(600); E(pg,setup); pg.wait_for_timeout(300)
    E(pg,"(()=>{ for(let k=0;k<7;k++){ const x=addD(todayISO(),k); if(planOf(x).L){ ui.date=x; break; } } go('today'); return 0; })()"); pg.wait_for_timeout(400)
    E(pg,"""(()=>{ const d=ui.date, its=itemsFor(d); S.mods[d]=S.mods[d]||{}; S.subs[d]=S.subs[d]||{};
      S.mods[d][its[4].id]={wt:10}; S.mods[d][its[6].id]={reps:8}; const alt=Object.keys(EX).find(k=>k!==its[5].ex&&EX[k].pat&&EX[k].pat===EX[its[5].ex].pat)||Object.keys(EX).find(k=>k!==its[5].ex); S.subs[d][its[5].id]=alt;
      const c=its.find(x=>phaseOf(x)==='cool'); if(c) S.mods[d][c.id]={sec:45}; persist(); render(); return 0; })()"""); pg.wait_for_timeout(300)
    pg.click('[data-act=start]'); pg.wait_for_timeout(3300)
    n=E(pg,"itemsFor(ui.date).length"); rows=[]
    box=pg.query_selector('#ses .pane:not(.peek)').bounding_box(); y=box['y']+box['height']*.5
    for k in range(n+1):
        pg.wait_for_timeout(900); rows.append(json.loads(E(pg,M)))
        if SHOT: pg.screenshot(path=_os.path.join(_O,f'badge_{k}.png'))
        if rows[-1].get('badge') and not rows[-1].get('tapped'):
            pg.click('#ses .xcar .xt.on'); pg.wait_for_timeout(400); print('tap title ->', pg.inner_text('#toast')[:90].replace('\n',' ')); pg.wait_for_timeout(200)
        pg.mouse.move(W-40,y); pg.mouse.down()
        for s in range(1,7): pg.mouse.move(W-40-(W*.6)*s/6,y); pg.wait_for_timeout(16)
        pg.mouse.up()
    for r in rows:
        if r.get('bad'): print('BAD', r['name'], '::', r['bad'])
    print('badges:', [(r['name'][:18], r.get('badge')) for r in rows if r.get('badge')])
    keys=[k for k in rows[0] if k not in ('name','bad','badge')]
    for r in rows: print(f"{r['name'][:26]:26}", ' '.join(f"{k}:{r[k]}" for k in keys))
    print('VARIES:', [k for k in keys if len(set(r[k] for r in rows if r.get('name')!='Finish'))>1])
    print('errs',errs[:3]); b.close()
