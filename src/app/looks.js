/* ---------- milestones, and the looks they open ----------
   computeMilestoneUnlocks(history, profile) reads the log and says how far along each milestone is. The same log always gives
   the same answer, so someone who's trained for a year has whatever that year earned the first time this runs. Nothing here
   asks for a perfect week or can be lost: once earned it's kept in S.appearance.earned, even when very old workouts leave
   the log. The saved choices are S.appearance {theme, heatPalette, ambient, pattern, finish}; look() is what to actually show,
   with the default in place of anything not open yet. applyLook() puts them on the page as data-theme, data-heat, data-ambient,
   data-pattern and data-finish for the stylesheet, and gives the 3D figure the finish's rim and trim colours (FB.FINISH, figbody.js).
   The two sides of the app can have a color of their own: S.appearance.workoutAccent and dietAccent hold a name from ACCENTS
   (lists.js), or '' to match the theme. They go on the page as data-work and data-diet, and the browser tab's icon is redrawn in them. */
const MILES=[
  ['w10','10 workouts','Log 10 workouts','workouts',10,'workout'],
  ['w25','25 workouts','Log 25 workouts','workouts',25,'workout'],
  ['block1','First 4-week block','Train four weeks in a row','run',4,'week'],
  ['pr10','10 personal records','Set 10 personal records','prs',10,'record'],
  ['weeks6','6 weeks of training','Train in 6 different weeks','weeks',6,'week'],
  ['sets500','500 sets','Finish 500 lifting sets','sets',500,'set'],
  ['cardio300','300 minutes of cardio','Add up 300 minutes of cardio','cardio',300,'minute'],
  ['stretch25','25 cool-downs','Finish 25 cool-downs','cools',25,'cool-down'],
  ['w50','50 workouts','Log 50 workouts','workouts',50,'workout'],
  ['weeks12','12 weeks of training','Train in 12 different weeks','weeks',12,'week'],
  ['lb100k','100,000 lb lifted','Lift 100,000 lb in all','lbs',100000,'lb'],
  ['sets1000','1,000 sets','Finish 1,000 lifting sets','sets',1000,'set'],
  ['pr25','25 personal records','Set 25 personal records','prs',25,'record'],
  ['w100','100 workouts','Log 100 workouts','workouts',100,'workout']];
// everything the milestones count, in one pass over the log
function trainStats(history){ const st={workouts:0,sets:0,reps:0,lbs:0,prs:0,cardio:0,cools:0,weeks:0,run:0}, best={}, wk={}; let sec=0;
  for(const d of Object.keys(history||{}).filter(k=>DATERE.test(k)).sort()){ const p=history[d]; if(!p) continue; const beat=new Set(); let n=0, cool=0;
    for(const id in (p.l||{})) for(const x of p.l[id]){ const ex=x&&EX[x.e]; if(!ex||!didSet(x)) continue; n++; const ph=partOf(ex);
      if(ph==='cardio') sec+=x.s||0; else if(ph==='cool') cool++;
      if(ph!=='main'||ex.warm) continue; st.sets++; if(x.s==null){ st.reps+=xReps(x); st.lbs+=xLoad(x)*(ex.eq==='pair'?2:1); }
      const k=bestKey(x), v=strengthOf(x); if(best[k]!=null&&v>best[k]+.01) beat.add(k); if(best[k]==null||v>best[k]) best[k]=v; }
    st.prs+=beat.size; if(cool) st.cools++; if(p.fin||n>=3){ st.workouts++; const w=wkStart(d); wk[w]=(wk[w]||0)+1; } }
  const W=Object.keys(wk).sort(); st.weeks=W.length; let run=0; W.forEach((w,i)=>{ run= i&&daysBetween(W[i-1],w)===7? run+1: 1; st.run=Math.max(st.run,run); });
  st.cardio=Math.floor(sec/60); st.lbs=Math.round(st.lbs); return st; }
/* each milestone: how far along (have of need), whether it's earned, and what it opens. Someone who trains without weights
   can't add up pounds, so for them that one counts reps instead: 5,000 of them */
function computeMilestoneUnlocks(history,profile){ history=history||S.progress; const st=trainStats(history), p=profile||S.prof, bare=st.sets>=60&&st.lbs/Math.max(1,st.sets)<60||p.kind==='care'||p.kind==='stretch';
  const U=MILES.map(([id,n,how,key,need,u])=>{ if(key==='lbs'&&bare){ key='reps'; need=5000; n='5,000 reps'; how='Do 5,000 reps in all'; u='rep'; }
    const have=Math.min(need,st[key]), look=Object.keys(LOOK_NEEDS).find(k=>LOOK_NEEDS[k]===id), kind=Object.keys(LOOKS).find(k=>LOOKS[k][look]); return {id,name:n,how,have,need,unit:u,pct:Math.floor(have/need*100),got:have>=need,opens:{kind,value:look,name:LOOKS[kind][look]}}; });
  return {stats:st,unlocks:U,earned:U.filter(x=>x.got).map(x=>x.id),next:U.filter(x=>!x.got).sort((a,b)=>b.have/b.need-a.have/a.need)[0]||null}; }
// save what's been earned. Gives back only what's new since last time
function claimUnlocks(){ const E=S.appearance.earned, C=computeMilestoneUnlocks(), nw=C.unlocks.filter(x=>x.got&&!E[x.id]); for(const x of nw) E[x.id]=todayISO(); return nw; }
const lookOpen=v=> !LOOK_NEEDS[v]||!!S.appearance.earned[LOOK_NEEDS[v]];
function look(){ const A=S.appearance, o={}; for(const k in LOOKS) o[k]= LOOKS[k][A[k]]&&lookOpen(A[k])? A[k]: LOOK_DEF[k]; return o; }
// false when it isn't open yet
function chooseLook(kind,v){ if(!LOOKS[kind]||!LOOKS[kind][v]||!lookOpen(v)) return false; S.appearance[kind]=v; applyLook(); return true; }
const SIDES={work:'workoutAccent',diet:'dietAccent'};
function chooseAccent(side,v){ if(!SIDES[side]||(v&&!Object.keys(ACCENTS).includes(v))) return false; S.appearance[SIDES[side]]=v||''; applyLook(); return true; }
// the browser tab's icon: the mark on a tile of the page's own color, in the colors on the page right now
function tabLook(css){ const el=$('#favicon'), h=TABICON.replace(/var\((--[\w-]+), ?((?:[^()]|\([^()]*\))*)\)/g,(m,k,def)=>css.getPropertyValue(k).trim()||def); if(el&&tabLook.on!==h){ tabLook.on=h; el.href='data:image/svg+xml,'+encodeURIComponent(h); } }
let LOOK_ON='satin';
const LOOK_AT=k=> k==='heatPalette'? 'heat': k;   // the attribute each choice goes by on the page
// (on <html> as well as <body>, so the page behind everything takes the theme's colour too)
function applyLook(L){ L=L||look(); for(const el of [document.documentElement,document.body]) { for(const k in L) el.dataset[LOOK_AT(k)]=L[k]; for(const k in SIDES){ const v=S.appearance[SIDES[k]]; if(v) el.dataset[k]=v; else delete el.dataset[k]; } }
  readHeat(); if(typeof GL!=='undefined'&&GL&&GL.theme) GL.theme(); const css=getComputedStyle(document.body), mt=$('meta[name=theme-color]'); if(mt) mt.content=css.getPropertyValue('--canvas').trim()||'#080915'; tabLook(css);
  // the figure only changes when the finish does
  if(L.finish!==LOOK_ON&&typeof FB!=='undefined'&&FB.setLook&&typeof THREE!=='undefined'){ LOOK_ON=L.finish; FB.setLook(Object.assign({accent:null},FB.LOOKS.clay,FB.FINISH[L.finish]||{})); } }
