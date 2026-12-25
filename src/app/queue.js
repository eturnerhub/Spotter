/* ---------- today's exercises, pulled down from the top of the workout ----------
   Pull the header down (or tap the grabber, or the section's name) and every move of the day is there: the one you're on,
   what's still to come in order, and what's done, each with the part of the gym it needs. Tap one you haven't finished and
   it's up next to do right now, behind Start; whatever you skipped stays in the list, straight after it. The order is saved
   with the day (S.order), so a reload keeps it and Undo puts it back. The workout under the list holds still (holdSes). */
const ZONEN={rack:'Rack',db:'Dumbbells',cable:'Cable',machine:'Machine',pull_dip:'Pull-up bar',floor:'Floor',cardio:'Cardio',recovery:'Recovery'};
const zoneOf=ex=> ZONEN[ex.zone]||(ex.ph==='cardio'? 'Cardio': 'Floor');
let WQ=null, QD=null;   // WQ: the list is up (h: its height, y: how much of it shows). QD: a finger on the header or the list's handle
function wqHTML(){ const d=ui.date, items=itemsFor(d), p=S.progress[d]||{d:{}}, cur=sesCur(d,items,p), left=[], done=[]; let wn=0;
  let last='';
  const row=x=>{ const it=x.it, ex=exOf(it), st=x.st, n=doneOf(p,it), ph=phaseOf(it), head= last&&ph!==last? `<li class="wqs">${phPill(ph)}</li>`: ''; last=ph;
    const sub= st!=='done'&&n>0? `${n} of ${it.sets} ${cardioIt(it)?'rounds':'sets'} done`: rxChip(it);
    const lab=`${ex.name}. ${{cur:'Current',next:'Up next',todo:'Still to do',done:'Done'}[st]}. ${zoneOf(ex)}. ${sub}`;
    return head+`<li data-id="${it.id}"><button class="wqr st-${st}" ${phA(ph)} data-act="wqgo" data-id="${it.id}" data-st="${st}" aria-label="${esc(lab)}"${st==='cur'?' aria-current="true"':''}><span class="wqi" aria-hidden="true">${x.ic}</span><span class="wqn"><b>${esc(ex.name)}</b><small>${rangeHtml(sub)}</small></span><span class="wqz">${esc(zoneOf(ex))}</span></button></li>`; };
  let now=null;
  for(const it of items){ const ph=phaseOf(it), full=doneOf(p,it)>=it.sets, num= ph==='main'? ++wn: 0, ic= full? '✓': num? String(num): ico({warm:'flame',cardio:'heart',cool:'leaf'}[ph]||'flame');
    if(cur&&it.id===cur.id&&!full) now={it,ic,st:'cur'}; else if(full) done.push({it,ic,st:'done'}); else left.push({it,ic,st:'todo'}); }
  // the next one is the first still to do after the one you're on (then round to any left earlier in the list)
  if(left.length){ const at=x=>items.indexOf(x.it), c=cur? items.indexOf(cur): -1; left.sort((a,b)=> (at(a)<c)-(at(b)<c)||at(a)-at(b)); left[0].st='next'; }
  // (within each group, a soft pill says which part of the session the moves belong to, and again when that changes, so it reads as a timeline)
  const sec=(k,h,rows)=> { last=''; return rows.length? `<h4 class="wqh k-${k}"><span>${h}</span>${phPill(phaseOf(rows[0].it))}</h4><ul>${rows.map(row).join('')}</ul>`: ''; };
  const busy= T&&T.date===d? `<p class="wqb">${ico('clock')}<span>The timer is running. Finish or cancel it to change exercises.</span></p>`: '';
  return `<header class="wq-h"><div><b>Today's exercises</b><small>${done.length} of ${items.length} done</small></div><button class="btn ghost sm" data-act="wqclose">Close</button></header>
    ${busy}<div class="wq-l">${sec('cur','Current',now? [now]: [])}${sec('next','Up next',left)}${sec('done','Done',done)}</div>
    <div class="wq-g" data-act="wqclose" aria-hidden="true"><i></i></div>`; }
// the list's contents, kept in step if something changes while it's up (a rest running out, say)
function wqDraw(){ const el=$('#wq .wq-p'); if(WQ&&el) morphHTML(el,wqHTML()); }
function wqMount(){ const el=$('#wq'); if(WQ||!SES||$('#ses').hidden||$('#ses').classList.contains('leave')) return false;
  el.innerHTML=`<div class="wq-s" data-act="wqclose"></div><section class="wq-p" role="dialog" aria-modal="true" aria-label="Today's exercises">${wqHTML()}</section>`;
  el.hidden=false; WQ={h:$('.wq-p',el).offsetHeight,y:0,t:0}; holdSes(true); wqAt(0); const l=$('.wq-l',el), c=$('.st-cur',el); if(l&&c) l.scrollTop=0; return true; }
// y: how many pixels of the list show
function wqAt(y){ if(!WQ) return; WQ.y=Math.max(0,Math.min(WQ.h,y)); const el=$('#wq'); $('.wq-p',el).style.transform=`translate3d(0,${(WQ.y-WQ.h).toFixed(1)}px,0)`; $('.wq-s',el).style.opacity=(WQ.y/WQ.h).toFixed(3); }
function wqTo(open,after){ const W=WQ; if(!W) return; const el=$('#wq'), dur= RM.matches? 0: 260;
  el.classList.toggle('mv',dur>0); if(dur) void el.offsetWidth; wqAt(open? W.h: 0); clearTimeout(W.t);
  W.t=setTimeout(()=>{ el.classList.remove('mv'); if(open){ W.open=1; const b=$('.wq-h [data-act=wqclose]',el); if(b&&document.activeElement!==b) b.focus({preventScroll:true}); }
    else { el.hidden=true; el.innerHTML=''; WQ=null; holdSes(false); if(after) after(); const g=$('#ses .s-grab'); if(g&&W.open) g.focus({preventScroll:true}); } },dur+10); }
function wqOpen(){ if(wqMount()){ sfx('next'); wqTo(true); } }
function wqClose(after){ if(!WQ){ if(after) after(); return; } wqTo(false,after); }
// go to a move picked from the list. One that isn't finished comes to the front of what's left, so what you skipped follows it
function queueJump(id){ const d=ui.date, p=S.progress[d]||{d:{}}, it=itemsFor(d).find(x=>x.id===id), cur=sesCur(d,itemsFor(d),p); if(!it) return;
  if(cur&&cur.id===id){ wqClose(); return; }
  if(T&&T.date===d){ toast('The timer is running. Finish or cancel it to change exercises.'); return; }
  const full=doneOf(p,it)>=it.sets, u=snapshot(), was=ui.active, R0= R&&R.date===d? Object.assign({},R): null, left= cur&&doneOf(p,cur)<cur.sets? cur: null;
  if(ui.cele){ clearTimeout(ui.celeT); ui.cele=null; ui.celeF=null; } ui.fins=null; lockDay(d);
  if(!full){ const ids=itemsFor(d).map(x=>x.id), byId=new Map(itemsFor(d).map(x=>[x.id,x])), to=ids.findIndex(k=>doneOf(p,byId.get(k))<byId.get(k).sets), from=ids.indexOf(id);
    if(from>to){ ids.splice(from,1); ids.splice(to,0,id); (S.order=S.order||{})[d]=ids;
      // picked from a later part (a stretch before the lifting, say): only this lets a move leave its own part (see itemsFor)
      const at=ids.map(k=>PHASES.indexOf(phaseOf(byId.get(k)))); if(at.some((v,i)=>i&&v<at[i-1])) prog(d).jp=1; else unjump(d); }
    // started but nothing done on it yet: it goes back to waiting for Start
    if(left&&doneOf(p,left)===0) xDrop(d,left.id); else xStop(d);
    if(R){ if(!R.up) restToUp(id); else if(R.nid!==id) stopRest(true); } }
  ui.active=id; ui.pane='watch'; ui.step=0; ui.edit=null; ui.logv=null; ui.slideDir=1; persist(); phaseTo(id);
  // the cards change while the list is still sliding away, so the new move is simply there
  HOLD.dirty=true; wqClose(()=>{ sfx('next'); if(!full) toast(`${EX[it.ex].name} is up now.${left? ` ${EX[left.ex].name} stays in your list.`: ''}`,()=>{ ui.active=was; if(R0&&(R0.up||R0.end>Date.now())){ R=R0; ensureTick(); } else stopRest(true); u(); }); }); }

/* pulling: a finger that starts on the header and moves down brings the list with it; on the list's own top or handle, up
   puts it away. The header never scrolls the page or reloads it (touch-action and the touchmove guard below). */
document.addEventListener('pointerdown',e=>{ if(e.button>0||!SES||QD) return; const hd=e.target.closest('#ses .s-band'), gr=e.target.closest('#wq .wq-g,#wq .wq-h,#wq .wq-s'); if(!hd&&!gr) return;
  if(hd&&(WQ||HOLD.on||$('#ses').classList.contains('enter'))) return; QD={id:e.pointerId,x:e.clientX,y:e.clientY,up:!!gr,on:false,y0:0,h:[]}; });
document.addEventListener('pointermove',e=>{ const q=QD; if(!q||e.pointerId!==q.id) return; const dx=e.clientX-q.x, dy=e.clientY-q.y;
  if(!q.on){ if(Math.abs(dx)>12&&Math.abs(dx)>Math.abs(dy)){ QD=null; return; } if(q.up? dy>-7: dy<8) return;
    if(!q.up&&!wqMount()){ QD=null; return; } if(!WQ){ QD=null; return; } q.on=true; clearTimeout(WQ.t); $('#wq').classList.remove('mv'); q.y0=WQ.y; try{ (q.up? $('#wq'): $('#ses .s-band')).setPointerCapture(q.id); }catch(_){} }
  // the list's bottom edge comes down to meet the finger, then stays under it
  q.to= q.up? q.y0+dy: dy+q.y*Math.min(1,dy/90); const now=performance.now(); q.h.push([now,q.to]); while(q.h.length>2&&now-q.h[0][0]>90) q.h.shift();
  if(!q.raf) q.raf=requestAnimationFrame(()=>{ q.raf=0; if(QD===q) wqAt(q.to); }); });
const qdEnd=e=>{ const q=QD; if(!q||e.pointerId!==q.id) return; QD=null; if(!q.on||!WQ) return; if(q.raf) cancelAnimationFrame(q.raf);
  // (the tap this would otherwise make on whatever it started on is not a tap)
  swallow=true; setTimeout(()=>swallow=false,300); const a=q.h[0], b=q.h[q.h.length-1], v=(b[1]-a[1])/Math.max(16,b[0]-a[0]);
  const open= e.type==='pointercancel'? q.up: Math.abs(v)>.3? v>0: q.up? WQ.y>WQ.h*.7: WQ.y>Math.min(WQ.h*.3,110); if(open&&!q.up) sfx('next'); wqTo(open); };
document.addEventListener('pointerup',qdEnd); document.addEventListener('pointercancel',qdEnd);
// a drag that starts on the header or the list's handle belongs to the app: the browser must not pull to refresh
for(const id of ['ses','wq']){ const el=document.getElementById(id); if(el) el.addEventListener('touchmove',e=>{ if(e.cancelable&&(QD||(e.target.closest&&e.target.closest('.s-band,.wq-g,.wq-h,.wq-s')))) e.preventDefault(); },{passive:false}); }
