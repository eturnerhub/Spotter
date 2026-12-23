/* ---------- recovery cards: what stands in for the 3D figure on a recovery item ----------
   Rolling and massage: a body map with the area to work lit up, and the tool.
   Heat and cold: a warm or cold card with what it should feel like (and water after heat).
   Contrast: the rounds laid out as hot and cold blocks.
   Breathing: a circle that grows as you breathe in and shrinks as you breathe out, at the pattern's pace.
   Drawn as one SVG so it scales like the figures do, in the card, the swap list and the guide. */
const REC_TOOLN={foam:'Foam roller',massageball:'Massage ball',massagegun:'Massage gun',sauna:'Sauna',steam:'Steam room',tub:'Warm bath',coldplunge:'Cold plunge'};
const isRec=id=>!!(EX[id]&&EX[id].rec);
let RCN=0;
function recCard(id,cls){ const ex=EX[id], k=ex.rec, pc='var(--phase-ink,#7FB5DA)';
  const icon=(name,x,y,s,col)=>`<g transform="translate(${x},${y}) scale(${s})"><path d="${IC[name]||IC.spark}" fill="none" stroke="${col}" stroke-width="${(1.8/s*2.2).toFixed(2)}" stroke-linecap="round" stroke-linejoin="round"/></g>`;
  const T=(x,y,txt,sz,o)=>`<text x="${x}" y="${y}" font-size="${sz}" ${o||''}>${esc(txt)}</text>`;
  let body='';
  if(k==='roll'||k==='ball'||k==='gun'){
    // the body map, front and back, with only today's area lit
    const map=bodySVG(ex.hm||{},1,null,(m,v)=> v>0? `color-mix(in srgb, ${pc} ${Math.round(55+v*45)}%, #0B1440)`: '')
      .replace('<svg viewBox="0 0 410 420" class="bodysvg"','<svg x="0" y="4" width="232" height="212" viewBox="0 0 410 420" class="bodysvg"');
    const feet= ex.spots==='feet'? [76,124,286,334].map(x=>`<ellipse cx="${(x*232/410).toFixed(1)}" cy="${(4+402*212/420).toFixed(1)}" rx="7" ry="4" fill="${pc}"/>`).join(''): '';
    body=`${map}${feet}<circle cx="318" cy="92" r="60" fill="color-mix(in srgb, ${pc} 14%, transparent)" stroke="${pc}" stroke-width="3"/>${icon(ex.tool,270,44,4,pc)}
      ${T(318,192,REC_TOOLN[ex.tool]||'',22,'text-anchor="middle" class="rct"')}`; }
  else if(k==='heat'||k==='cold'){
    // (an id of its own each time: the card can be on screen twice, as the move and as the next card's peek)
    const hot=k==='heat', c1= hot? '#FFB067': '#8FE3FF', c2= hot? '#FF6A5C': '#4D8DFF', gid='rg'+id+'-'+(++RCN);
    const temp= hot? ({sauna:'Hot and dry',steam:'Hot and steamy',tub:'Warm water'}[ex.tool]||'Warm')
      : ex.tool==='coldplunge'? (S.unit==='kg'? '10 to 15°C': '50 to 59°F'): 'Cool to cold';
    body=`<defs><linearGradient id="${gid}" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${c1}"/><stop offset="1" stop-color="${c2}"/></linearGradient></defs>
      <rect x="6" y="10" width="388" height="200" rx="28" fill="url(#${gid})" opacity=".16"/><rect x="6" y="10" width="388" height="200" rx="28" fill="none" stroke="url(#${gid})" stroke-width="3"/>
      <circle cx="96" cy="110" r="62" fill="url(#${gid})" opacity=".9"/>${icon(hot? (ex.tool||'sauna'): 'coldplunge',48,62,4,'#0B1440')}
      ${T(184,102,temp,30,'class="rct"')}${hot? `${icon('drop',182,124,1.6,c1)}${T(214,146,'Drink water after',19,'class="rcs"')}`: T(184,146,'Slow breaths out',19,'class="rcs"')}`; }
  else if(k==='contrast'){
    // two rounds of about 12 minutes hot and 3 minutes cold, laid out to scale
    const seg=[['Hot',12,'#FF8A5C'],['Cold',3,'#5AA8FF'],['Hot',12,'#FF8A5C'],['Cold',3,'#5AA8FF']], W=372, tot=seg.reduce((a,s)=>a+s[1],0); let x=14;
    body=seg.map(([n,m,c])=>{ const w=W*m/tot-6, r=`<rect x="${x}" y="70" width="${w}" height="64" rx="14" fill="${c}" opacity=".9"/>${w>60? T(x+w/2,110,n,20,'text-anchor="middle" fill="#0B1440" font-weight="700"'): ''}${T(x+w/2,160,m+' min',17,'text-anchor="middle" class="rcs"')}`; x+=w+6; return r; }).join('')
      +T(200,44,'Two rounds',22,'text-anchor="middle" class="rct"')+`${icon('drop',138,176,1.4,'#FF8A5C')}${T(166,196,'Water between rounds',17,'class="rcs"')}`; }
  else if(k==='breath'){
    const b=ex.br||[4,0,6,0], tot=b.reduce((a,v)=>a+v,0), pct=v=>(v/tot*100).toFixed(2), a1=b[0], a2=a1+b[1], a3=a2+b[2], nm='br'+b.join('');
    // the circle grows over the breath in, stays for a hold, shrinks over the breath out; the words follow along
    const kf=`@keyframes ${nm}{0%{transform:scale(.55)}${pct(a1)}%{transform:scale(1)}${pct(a2)}%{transform:scale(1)}${pct(a3)}%{transform:scale(.55)}100%{transform:scale(.55)}}`
      +['in','h1','out','h2'].map((w,i)=>{ const s=[0,a1,a2,a3][i], e=[a1,a2,a3,tot][i]; if(e<=s) return ''; return `@keyframes ${nm}${w}{0%,${pct(Math.max(0,s-.01))}%{opacity:0}${pct(s)}%,${pct(e-.01)}%{opacity:1}${pct(e)}%,100%{opacity:0}}`; }).join('');
    const word=(w,txt)=>`<text x="200" y="122" font-size="28" text-anchor="middle" class="brw" style="animation:${nm}${w} ${tot}s linear infinite">${txt}</text>`;
    body=`<style>${kf}</style><circle cx="200" cy="110" r="96" fill="none" stroke="${pc}" stroke-opacity=".25" stroke-width="2" stroke-dasharray="4 6"/>
      <circle class="brc" cx="200" cy="110" r="92" fill="color-mix(in srgb, ${pc} 22%, transparent)" stroke="${pc}" stroke-width="3" style="transform-origin:200px 110px;animation:${nm} ${tot}s ease-in-out infinite"/>
      ${word('in',(ex.brw||[])[0]||'Breathe in')}${b[1]?word('h1',(ex.brw||[])[1]||'Hold'):''}${word('out',(ex.brw||[])[2]||'Breathe out')}${b[3]?word('h2',(ex.brw||[])[3]||'Hold'):''}`; }
  return `<svg viewBox="0 0 400 220" class="figsvg reccard rc-${k} ${cls||''}" role="img" aria-label="${esc(ex.name)}">${body}</svg>`; }

/* ---------- a move with no pose yet (the newer library, until the .glb character arrives) ----------
   The body map with the muscles it works lit up, its group's icon, what it works and its pace. Same size as a recovery card. */
const noPose=id=>!!(EX[id]&&(EX[id].rec||(EX[id].anim||{}).np));
const NX_IC={yoga:'breath',dance:'spark',athletic:'up',landing:'up',trot:'body',rotpow:'body',rotcore:'body'};
function moveCard(id,cls){ const ex=EX[id], pc='var(--phase-ink,#7FB5DA)', mm=ex.hm||ex.m||{}, gs=nxGroups(id)||[];
  const ld=(NEED[id]||{}).load, nd=((NEED[id]||{}).need||[]).flat();
  const gymIc= ld==='bb'||ld==='ez'||nd.includes('barbell')||nd.includes('ez_bar')||nd.includes('landmine')? 'bb'
    : ld==='stack'||nd.includes('cable')||nd.includes('lat_pull')? 'cable'
    : ld==='mach'||ld==='smith'||nd.some(x=>MACH_KEYS.includes(x)||x==='smith')? 'machines'
    : ld==='db'? 'db' : ld==='kb'? 'kb' : nd.includes('pullup')||nd.includes('dip_bar')? 'pullup' : 'body';
  const ic=NX_IC[gs[0]]||gymIc;
  // muscles in warm heat colors, like every other body map in the app
  const map=bodySVG(mm,1,null,(m,v)=> v>0? heat(Math.min(1,.35+v*.6)): '')
    .replace('<svg viewBox="0 0 410 420" class="bodysvg"','<svg x="0" y="4" width="232" height="212" viewBox="0 0 410 420" class="bodysvg"');
  const top=Object.entries(mm).sort((a,b)=>b[1]-a[1])[0], what= ex.warm&&(ex.wk||[]).length? ex.wk[0]: top&&MUSCLES[top[0]]? mName(top[0]): '';
  const T=(x,y,txt,sz,o)=>`<text x="${x}" y="${y}" font-size="${sz}" ${o||''}>${esc(txt)}</text>`;
  return `<svg viewBox="0 0 400 220" class="figsvg reccard rc-move ${cls||''}" role="img" aria-label="${esc(ex.name)}">${map}
    <circle cx="318" cy="84" r="56" fill="color-mix(in srgb, ${pc} 14%, transparent)" stroke="${pc}" stroke-width="3"/>
    <g transform="translate(272,38) scale(3.8)"><path d="${IC[ic]||IC.spark}" fill="none" stroke="${pc}" stroke-width="1.1" stroke-linecap="round" stroke-linejoin="round"/></g>
    ${what? T(318,170,what,21,'text-anchor="middle" class="rct"'): ''}${ex.uni? T(318,198,'Each side',17,'text-anchor="middle" class="rcs"'): ''}</svg>`; }
