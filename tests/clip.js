window.__clip=function(root){ root=root||document.body; const out=[], seen=new Set(), W=innerWidth, H=innerHeight;
  const desc=e=>{ let s=e.tagName.toLowerCase(); if(e.id) s+='#'+e.id; if(e.className&&typeof e.className==='string') s+='.'+e.className.trim().split(/\s+/).slice(0,3).join('.'); const p=e.parentElement; return (p? (p.className&&typeof p.className==='string'? p.tagName.toLowerCase()+'.'+p.className.trim().split(/\s+/)[0]: p.tagName.toLowerCase())+' > ': '')+s; };
  const tw=document.createTreeWalker(root,NodeFilter.SHOW_TEXT);
  let n; while(n=tw.nextNode()){ const txt=n.textContent.trim(); if(!txt) continue; const e=n.parentElement; if(!e||e.closest('svg,.peek,[inert],[hidden],script,style,template')) continue; { const dd=e.closest('details:not([open])'); if(dd&&!e.closest('summary')) continue; }
    const c=getComputedStyle(e); if(c.visibility==='hidden'||+c.opacity===0) continue;
    const rg=document.createRange(); rg.selectNodeContents(n); const rs=[...rg.getClientRects()].filter(r=>r.width>0&&r.height>0); if(!rs.length) continue;
    const r={left:Math.min(...rs.map(x=>x.left)),right:Math.max(...rs.map(x=>x.right)),top:Math.min(...rs.map(x=>x.top)),bottom:Math.max(...rs.map(x=>x.bottom))};
    if(c.textOverflow==='ellipsis'&&e.scrollWidth>e.clientWidth+1){ out.push(['ellipsis',txt.slice(0,40),desc(e)]); continue; }
    // text spilling out of the nearest box that has a background or border (it would overlap its neighbours)
    { let bx=e, n2=0; while(bx&&bx!==document.body&&n2++<6){ const bc=getComputedStyle(bx), boxed=(bc.backgroundColor!=='rgba(0, 0, 0, 0)'&&bc.backgroundColor!=='transparent')||parseFloat(bc.borderLeftWidth)>0;
        if(boxed){ const br=bx.getBoundingClientRect(); if(r.right>br.right+1.5||r.left<br.left-1.5){ out.push(['spill',txt.slice(0,40),desc(e),'out of '+desc(bx)]); } break; }
        if(bc.overflowX!=='visible') break; bx=bx.parentElement; } }
    // the nearest ancestor that clips
    let a=e, why=null;
    while(a&&a!==document.documentElement){ const ac=getComputedStyle(a);
      if(ac.overflowX!=='visible'||ac.overflowY!=='visible'){ const ar=a.getBoundingClientRect(), bl=parseFloat(ac.borderLeftWidth)||0, br=parseFloat(ac.borderRightWidth)||0;
        const hScroller=(ac.overflowX==='auto'||ac.overflowX==='scroll')&&a.scrollHeight<=a.clientHeight+1;
        const vScroller=(ac.overflowY==='auto'||ac.overflowY==='scroll')&&!hScroller;
        if(!hScroller&&(r.right>ar.right-br+1.5||r.left<ar.left+bl-1.5)){ why=['cut-x',txt.slice(0,40),desc(e),'by '+desc(a)]; break; }
        if(!vScroller&&ac.overflowY!=='visible'&&(r.bottom>ar.bottom+1.5||r.top<ar.top-1.5)&&a!==e){ why=['cut-y',txt.slice(0,40),desc(e),'by '+desc(a)]; break; }
        if(hScroller||vScroller) break; }
      a=a.parentElement; }
    if(!why&&!e.closest('.xtabs,.wstrip,.strip,[style*="overflow"]')&&(r.right>W+1)){ let h=e.parentElement, hs=false; while(h){ const hc=getComputedStyle(h); if(hc.overflowX==='auto'||hc.overflowX==='scroll'){ hs=true; break; } h=h.parentElement; } if(!hs) why=['offscreen',txt.slice(0,40),desc(e)]; }
    if(why){ const k=why.join('|'); if(!seen.has(k)){ seen.add(k); out.push(why); } } }
  if(document.documentElement.scrollWidth>W+1) out.push(['page-wider',document.documentElement.scrollWidth+' > '+W]);
  return out; };
