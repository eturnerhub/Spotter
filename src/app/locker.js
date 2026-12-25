/* ---------- Appearance & Unlocks: the locker (Menu, or the milestone bar on Health) ----------
   Four slots that mix freely (colours, the muscle map's heat, background pattern, card finish), a colour for each side of the app
   (accentCard), and how strong the room's light is. An open look is
   worn and saved on the first tap. A locked one is worn for 5 seconds without being saved, with its milestone's progress on a
   bar at the bottom, then the page goes back to what it was. Each swatch carries its own data-theme or data-finish, so it's
   drawn by the same rules as the real thing (looks.css) and can never show something else. */
const PREV_MS=5000;
let LPREV=null;   // {kind, v, t}: the locked look being tried on right now
const lkNum=(n,u)=> u==='lb'? numTxt(Math.round(toU(n))): numTxt(n);
// how far along, in the milestone's own words: 312 / 500 sets
const mileTxt=x=>`${lkNum(x.have,x.unit)} / ${lkNum(x.need,x.unit)} ${x.unit==='lb'? unit(): x.unit+(x.need===1?'':'s')}`;
const mileFor=(v,C)=>(C||computeMilestoneUnlocks()).unlocks.find(x=>x.opens.value===v);
function tryLook(kind,v){ endTry(1); LPREV={kind,v,t:setTimeout(()=>endTry(),PREV_MS)}; applyLook(Object.assign(look(),{[kind]:v})); drawTry(); paintLocker(); }
function endTry(quiet){ if(!LPREV) return; clearTimeout(LPREV.t); LPREV=null; const b=$('.ltry'); if(b) b.remove(); applyLook(); if(!quiet){ paintLocker(); if(ui.view==='looks') render(); } }
function drawTry(){ const m=mileFor(LPREV.v), old=$('.ltry'); if(old) old.remove(); const b=document.createElement('div'); b.className='ltry'; b.setAttribute('role','status');
  b.innerHTML=`<div class="ltr"><b>${esc(LOOKS[LPREV.kind][LPREV.v])}</b><span>${esc(mileTxt(m))}</span></div><i class="lbar"><b style="width:${Math.max(2,m.pct)}%"></b></i><small>${esc(m.how)} to keep it. Trying it on for 5 seconds.</small><em aria-hidden="true"></em>`; document.body.appendChild(b); }
// the figure on the preview card, in the finish being worn
// (and the small body in the heat slot, in the heat being worn)
const LKMAP={chest:5,front_delts:3.4,side_delts:2,biceps:1.4,abs:.6,quads:4.6,upper_back:3,lats:4,rear_delts:1.6,triceps:2.4,glutes:5,hamstrings:3.2,lower_back:.8};
function paintLocker(){ const mp=$('.lkmap'); if(mp) mp.innerHTML=bodySVG(LKMAP,5); const cv=$('.lkfig canvas'); if(!cv||!GLOK()) return; if(!GL.up){ need3D().then(ok=>ok&&paintLocker()); return; } try{ GL.paint(cv,'lateral_raise',.9,bestView('lateral_raise'),BUILD); }catch(e){} }
function lockTile(kind,v,C,cur){ const open=lookOpen(v), m=open? null: mileFor(v,C), n=LOOKS[kind][v], on=cur===v, tr=LPREV&&LPREV.v===v;
  const art= kind==='theme'? `<span class="lsw" data-theme="${v}"><span class="lsc"><i></i><i></i></span><span class="lsb"></span><span class="lsd"><i></i><i></i><i></i></span></span>`
    : kind==='heatPalette'? `<span class="lsw lht" data-heat="${v}"><span class="lsh"></span></span>`
    : kind==='pattern'? `<span class="lsw lpat p-${v}"></span>`
    : `<span class="lsw lfin" data-finish="${v}"><span class="lit-card"></span></span>`;
  return `<button class="ltile${on?' on':''}${open?'':' lock'}${tr?' try':''}" data-act="${open?'lookset':'looktry'}" data-k="${kind}" data-v="${v}" aria-pressed="${on}" aria-label="${esc(n)}${on?', in use':open?'':`, locked. ${esc(m.how)}: ${esc(mileTxt(m))}. Tap to try it for 5 seconds`}">${art}<span class="ltn"><b>${esc(n)}</b>${on? `<em class="lon">${ico('check')}</em>`: open? '': `<em class="llk">${ico('lock')}</em>`}</span>
    ${open? '': `<span class="ltp"><i class="lbar"><b style="width:${m.pct}%"></b></i><small>${esc(mileTxt(m))}</small></span>`}</button>`; }
const SLOTS=[['theme','Colors','Buttons, cards and the glow behind them'],['heatPalette','Muscle heat map','How hard each muscle worked, on every body map. It stays when you change your colors'],['pattern','Background','What sits behind the cards. It steps back during a workout'],['finish','Card finish','The edge of every card, and the trim on your 3D figure']];
// a color for each side of the app, worn by the logo and by Home. Match theme goes back to the theme's own pair
function accentCard(theme){ const go=(k,n,ic,b)=>[`<span class="act ${k[0]}">${ico(ic)}${n}</span>`,`<span class="acgo ${k[0]}">${b}</span>`], W=go('work','Workout','db','Start'), D=go('diet','Diet','leaf','Log food');
  const side=(k,n)=>{ const cur=S.appearance[SIDES[k]]; return `<div class="acs" role="group" aria-label="${n} color"><div class="ach"><span><b>${n}</b><small>${cur? ACCENTS[cur]: esc(LOOKS.theme[theme])}</small></span><button class="chip" data-act="accent" data-k="${k}" data-v="" aria-pressed="${!cur}">Match theme</button></div>
    <div class="acg">${Object.entries(ACCENTS).map(([v,t])=>`<button class="acb" data-act="accent" data-k="${k}" data-v="${v}" aria-pressed="${cur===v}" aria-label="${t}" style="--sw:var(--c-${v})"><i>${cur===v? ico('check'): ''}</i></button>`).join('')}</div></div>`; };
  return `<section class="lslot"><h2>Section &amp; Logo Colors</h2><p>For your logo, and both sides of Home</p><div class="acx"><div class="acp" aria-hidden="true">${brandMark(92)}<div class="acw">${W[0]}${D[0]}${W[1]}${D[1]}</div></div>${side('work','Workout')}${side('diet','Diet')}</div></section>`; }
function viewLooks(){ const C=computeMilestoneUnlocks(), L=look(), got=Object.keys(S.appearance.earned).length, nx=C.next, amb=S.appearance.ambient;
  queueMicrotask(()=>requestAnimationFrame(paintLocker));
  return `${pgHead(PAGE_N.looks)}
    <section class="lit-card lkprev" aria-hidden="true"><span class="lkfig"><canvas></canvas></span><span class="lkx"><small>Active Theme</small><b>${esc(LOOKS.theme[L.theme])}</b><span>${esc(LOOKS.pattern[L.pattern])}, ${esc(LOOKS.finish[L.finish].toLowerCase())}</span><span class="lkhn"><i class="lkheat"></i>${esc(LOOKS.heatPalette[L.heatPalette])} map</span></span></section>
    <div class="lkamb"><span>Background Glow</span><div class="seg sm" role="group" aria-label="Background Glow">${Object.entries(LOOKS.ambient).map(([k,n])=>`<button data-act="lookset" data-k="ambient" data-v="${k}" aria-pressed="${amb===k}">${n}</button>`).join('')}</div></div>
    ${mileBar(nx,got)}
    ${SLOTS.map(([k,h,s])=>`<section class="lslot"><h2>${h}</h2><p>${s}</p>${k==='heatPalette'? `<div class="lkmw"><div class="lkmap" aria-hidden="true">${bodySVG(LKMAP,5)}</div><p class="lkey4"><span>A little</span><i class="lkheat"></i><span>Full week</span></p></div>`: ''}<div class="lgridx k-${k}">${Object.keys(LOOKS[k]).map(v=>lockTile(k,v,C,L[k])).join('')}</div></section>${k==='theme'? accentCard(L.theme): ''}`).join('')}
    <p class="note lkn">Unlock new styles permanently as you train. Tap any locked style to preview it.</p>`; }
// the next milestone, as one bar. Also on Health, where a tap opens the locker
function mileBar(nx,got,go){ const n=Object.keys(LOOK_NEEDS).length, tag=go?'button':'div'; if(!nx) return `<${tag} class="milb done"${go?' data-act="page" data-v="looks"':''}><span class="mlt"><b>Every style is unlocked</b><span>${n} of ${n}</span></span></${tag}>`;
  return `<${tag} class="milb"${go?' data-act="page" data-v="looks"':''}><span class="mlt"><b>Next unlock: ${esc(nx.opens.name)}</b><span>${got} of ${n} unlocked</span></span><i class="lbar"><b style="width:${nx.pct}%"></b></i><span class="mls"><span>${esc(nx.how)}</span><span>${esc(mileTxt(nx))}</span></span></${tag}>`; }
