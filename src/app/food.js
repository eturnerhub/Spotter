/* ---------- Daily Diet, Calorie & Macro Counter (100% offline, localStorage only) ----------
   Powers the swipeable Diet tab right beside Workout on the Home hero deck, plus the offline Food & Meal Logger sheet.
   Values are common USDA-based averages; everything can also be entered custom by calories or macros. */

const MEALS={bf:'Breakfast', lunch:'Lunch', din:'Dinner', snk:'Snack'};
const FOODS=[
  // Breakfast & dairy
  {n:'Eggs (2 large)', s:'2 eggs', m:'bf', cal:145, p:12, c:1, f:10, kw:'egg,scrambled,fried,boiled,omelet'},
  {n:'Egg whites (1 cup)', s:'1 cup', m:'bf', cal:125, p:26, c:2, f:0, kw:'egg,omelet,protein'},
  {n:'Greek yogurt (1 cup)', s:'1 cup plain', m:'bf', cal:150, p:22, c:9, f:2, kw:'yogurt,dairy,breakfast,snack'},
  {n:'Oatmeal (1 cup cooked)', s:'1 cup', m:'bf', cal:160, p:6, c:28, f:3, kw:'oats,porridge,breakfast'},
  {n:'Protein shake (1 scoop)', s:'1 scoop', m:'snk', cal:130, p:25, c:3, f:2, kw:'whey,protein,shake,powder'},
  {n:'Protein smoothie', s:'16 oz', m:'bf', cal:320, p:30, c:38, f:6, kw:'smoothie,shake,berry,banana'},
  {n:'Cottage cheese (1 cup)', s:'1 cup low-fat', m:'snk', cal:180, p:24, c:8, f:5, kw:'dairy,cheese,protein'},
  {n:'Toast with peanut butter', s:'2 slices + 2 tbsp', m:'bf', cal:370, p:14, c:36, f:18, kw:'bread,pb,breakfast'},
  {n:'Avocado toast (2 slices)', s:'2 slices', m:'bf', cal:340, p:10, c:34, f:18, kw:'bread,avocado,breakfast'},
  {n:'Milk / Fairlife (1 cup)', s:'8 oz', m:'snk', cal:120, p:13, c:6, f:5, kw:'milk,dairy,drink'},
  // Proteins
  {n:'Chicken breast (6 oz)', s:'6 oz cooked', m:'lunch', cal:280, p:52, c:0, f:6, kw:'chicken,poultry,grilled,meat'},
  {n:'Salmon fillet (6 oz)', s:'6 oz cooked', m:'din', cal:350, p:38, c:0, f:21, kw:'fish,seafood,omega'},
  {n:'Lean ground beef (6 oz)', s:'6 oz 90/10', m:'din', cal:330, p:42, c:0, f:17, kw:'beef,burger,meat,steak'},
  {n:'Sirloin steak (6 oz)', s:'6 oz cooked', m:'din', cal:310, p:46, c:0, f:13, kw:'beef,steak,meat'},
  {n:'Turkey breast (6 oz)', s:'6 oz cooked', m:'lunch', cal:250, p:50, c:0, f:4, kw:'turkey,poultry,deli'},
  {n:'Tuna can / pouch', s:'1 can (5 oz)', m:'lunch', cal:130, p:28, c:0, f:1, kw:'fish,seafood,tuna'},
  {n:'Shrimp (6 oz cooked)', s:'6 oz', m:'din', cal:170, p:36, c:1, f:2, kw:'seafood,prawn'},
  {n:'Tofu / tempeh (6 oz)', s:'6 oz', m:'lunch', cal:210, p:22, c:6, f:11, kw:'vegan,vegetarian,soy,plant'},
  {n:'Pork chop (6 oz lean)', s:'6 oz cooked', m:'din', cal:290, p:44, c:0, f:11, kw:'pork,meat'},
  // Carbs & fruit
  {n:'Rice (1 cup cooked)', s:'1 cup', m:'din', cal:205, p:4, c:45, f:0, kw:'white rice,brown rice,jasmine,carb'},
  {n:'Sweet potato (medium)', s:'1 medium', m:'din', cal:115, p:2, c:27, f:0, kw:'yam,potato,carb'},
  {n:'Baked potato (medium)', s:'1 medium', m:'din', cal:160, p:4, c:37, f:0, kw:'potato,carb'},
  {n:'Pasta (1 cup cooked)', s:'1 cup', m:'din', cal:220, p:8, c:43, f:1, kw:'noodles,spaghetti,carb'},
  {n:'Quinoa (1 cup cooked)', s:'1 cup', m:'lunch', cal:220, p:8, c:39, f:4, kw:'grain,bowl,carb'},
  {n:'Whole-wheat bagel', s:'1 bagel', m:'bf', cal:270, p:11, c:52, f:2, kw:'bread,bagel,breakfast'},
  {n:'Banana (medium)', s:'1 banana', m:'snk', cal:105, p:1, c:27, f:0, kw:'fruit,preworkout,snack'},
  {n:'Apple (medium)', s:'1 apple', m:'snk', cal:95, p:0, c:25, f:0, kw:'fruit,snack'},
  {n:'Mixed berries (1 cup)', s:'1 cup', m:'snk', cal:75, p:1, c:18, f:0, kw:'strawberries,blueberries,fruit'},
  // Fats & snacks
  {n:'Protein bar', s:'1 bar', m:'snk', cal:210, p:20, c:22, f:7, kw:'bar,quest,rxbar,snack'},
  {n:'Almonds / mixed nuts (1 oz)', s:'1 handful', m:'snk', cal:170, p:6, c:6, f:15, kw:'nuts,walnuts,cashews,snack'},
  {n:'Peanut butter (2 tbsp)', s:'2 tbsp', m:'snk', cal:190, p:8, c:6, f:16, kw:'almond butter,pb,fat'},
  {n:'Avocado (half)', s:'1/2 medium', m:'lunch', cal:120, p:2, c:6, f:11, kw:'guacamole,fat'},
  {n:'Cheese / string cheese', s:'1 oz', m:'snk', cal:100, p:7, c:1, f:8, kw:'cheddar,mozzarella,dairy'},
  {n:'Hummus & veggies', s:'1/3 cup + veg', m:'snk', cal:160, p:6, c:16, f:8, kw:'carrots,dip,snack'},
  // Common meals
  {n:'Chicken & rice bowl', s:'1 bowl', m:'lunch', cal:560, p:48, c:60, f:12, kw:'meal,bowl,lunch,dinner'},
  {n:'Burrito bowl (chicken)', s:'1 bowl', m:'lunch', cal:680, p:46, c:68, f:22, kw:'chipotle,mexican,bowl,rice,beans'},
  {n:'Turkey & cheese sandwich', s:'1 sandwich', m:'lunch', cal:430, p:32, c:42, f:14, kw:'sub,wrap,deli,lunch'},
  {n:'Grilled chicken salad', s:'1 large salad', m:'lunch', cal:410, p:40, c:18, f:18, kw:'salad,greens,dressing'},
  {n:'Burger & fries', s:'1 meal', m:'din', cal:890, p:38, c:82, f:44, kw:'cheeseburger,fast food,dinner'},
  {n:'Pizza (2 slices)', s:'2 slices', m:'din', cal:570, p:24, c:68, f:22, kw:'cheese,pepperoni,pizza'},
  {n:'Sushi roll (8 pieces)', s:'1 roll', m:'din', cal:350, p:16, c:52, f:8, kw:'salmon,tuna,california,japanese'},
  {n:'Steak, potatoes & veggies', s:'1 plate', m:'din', cal:620, p:48, c:46, f:24, kw:'dinner,steak,plate'}
];

function foodDay(d){ const F=S&&S.food&&S.food[d]; return F? {w:+F.w||0, items:Array.isArray(F.items)? F.items: []}: {w:0, items:[]}; }
function foodTotals(d){ const F=foodDay(d); let cal=0, p=0, c=0, f=0;
  for(const x of F.items){ cal+=+x.cal||0; p+=+x.p||0; c+=+x.c||0; f+=+x.f||0; }
  return {cal:Math.round(cal), p:Math.round(p), c:Math.round(c), f:Math.round(f), w:F.w, n:F.items.length}; }
function defaultMealNow(){ const h=new Date().getHours(); return h<11? 'bf': h<15? 'lunch': h<21? 'din': 'snk'; }
function recentFoods(){ const seen=new Set(), out=[], today=todayISO();
  for(const d of Object.keys(S.food||{}).sort().reverse()){ if(daysBetween(d,today)>14) continue;
    for(const x of (S.food[d].items||[]).slice().reverse()){ const k=x.n.toLowerCase(); if(seen.has(k)) continue; seen.add(k); out.push(x); if(out.length>=6) return out; } }
  return out; }

function addFoodItem(d,entry){ d=d||ui.date||todayISO(); const u=snapshot();
  S.food=S.food||{}; const F=S.food[d]=S.food[d]||{w:0,items:[]};
  F.items=F.items.concat({id:'f'+newId(), n:String(entry.n||'Quick entry').trim().slice(0,42)||'Quick entry',
    m:['bf','lunch','din','snk'].includes(entry.m)? entry.m: defaultMealNow(),
    cal:Math.max(0,Math.min(5000,Math.round(+entry.cal)||0)),
    p:Math.max(0,Math.min(350,Math.round(+entry.p)||0)),
    c:Math.max(0,Math.min(600,Math.round(+entry.c)||0)),
    f:Math.max(0,Math.min(250,Math.round(+entry.f)||0)),
    qty:Math.max(.25,Math.min(10,Math.round((+entry.qty||1)*4)/4))}).slice(-40);
  persist(); render(); if(!$('#sheet').hidden&&ui.food) openFoodLogger(d,ui.food.tab);
  toast(`Logged ${entry.n} (${Math.round(+entry.cal||0)} kcal).`, u); }
function removeFoodItem(d,fid){ const F=S.food&&S.food[d]; if(!F||!F.items) return; const u=snapshot();
  F.items=F.items.filter(x=>x.id!==fid);
  if(!F.items.length&&!(F.w>0)) delete S.food[d];
  persist(); render(); if(!$('#sheet').hidden&&ui.food) openFoodLogger(d,ui.food.tab);
  toast('Food entry removed.', u); }
function addWaterOz(d,delta){ d=d||ui.date||todayISO(); const u=snapshot();
  S.food=S.food||{}; const F=S.food[d]=S.food[d]||{w:0,items:[]};
  F.w=Math.max(0,Math.min(300,(+F.w||0)+delta));
  if(!F.items.length&&!F.w) delete S.food[d];
  persist(); render(); if(!$('#sheet').hidden&&ui.food) openFoodLogger(d,ui.food.tab);
  toast(delta>0? `+${delta} oz water logged (${F.w} oz today).`: `Water updated (${F.w} oz).`, u); }

/* ---------- Diet Hero Pane (same 4-part height & structure as Workout Hero for flicker-free swiping) ---------- */
function dietHeroPane(d){ const ft=foodTargets(d), tot=foodTotals(d), dm=S.prof.dietMode||'full';
  const rem=ft.cal-tot.cal, pct=Math.min(100,Math.round(tot.cal/Math.max(1,ft.cal)*100));
  const proTgt=Math.round((ft.pro[0]+ft.pro[1])/2), waterTgtOz=Math.round(ft.water*33.8);
  const wDispStr= S.unit==='kg'? `${(tot.w*0.02957).toFixed(1)}L`: `${tot.w} oz`;
  const wTgtStr= S.unit==='kg'? `${ft.water}L`: `${waterTgtOz} oz`;
  const tag= ft.burnKcal? `+${ft.burnKcal} workout`: ft.actKcal? `+${ft.actKcal} activity`: ft.lact? 'Lactation buffer': ft.preg? 'Pregnancy': ft.teen? 'Growth fueling': ft.lose? 'Fat-loss target': ft.gain? 'Building target': 'Training target';
  const headline= tot.n? (rem>=0? `${rem.toLocaleString()} kcal left`: `${Math.abs(rem).toLocaleString()} kcal over`): `${ft.cal.toLocaleString()} kcal`;
  const pills=[[tot.cal.toLocaleString(),'eaten'],[ft.cal.toLocaleString(),'target'],[wDispStr,'water']];
  const bar=(name,cur,tgt,unitTxt,cls)=>{ const bp=Math.min(100,Math.round(cur/Math.max(1,tgt)*100));
    return `<div class="dmac ${cls}"><span><b>${name}</b><small>${cur} / ${tgt}${unitTxt}</small></span><i class="hwb"><b style="width:${bp}%"></b></i></div>`; };
  const macs= dm==='simple'
    ? bar('Protein',tot.p,proTgt,'g','m-pro') + bar('Water',tot.w,waterTgtOz,' oz','m-wat') + bar('Calories',tot.cal,ft.cal,' kcal','m-cal')
    : bar('Protein',tot.p,proTgt,'g','m-pro') + bar('Carbs',tot.c,ft.carb,'g','m-carb') + bar('Fat',tot.f,ft.fat,'g','m-fat');
  const logLine= tot.n
    ? `${plural(tot.n,'item')} logged today · ${tot.p}g protein · ${wDispStr} / ${wTgtStr} water`
    : `Goal: ${ft.pro[0]}–${ft.pro[1]}g protein · ${wTgtStr} water. Tap below to count what you eat.`;
  return `<section class="hero dhero">
    <div class="hhtop"><div><p class="eyebrow">Daily fueling · ${esc(tag)}</p>
      <h1>${esc(headline)}</h1></div>
      <div class="hpills">${pills.map(([a,b])=>`<span><b>${a}</b><small>${b}</small></span>`).join('')}</div></div>
    <div class="dcalbar"><div class="dcalh"><span>Calorie progress</span><b>${pct}%</b></div><i class="hwb dcal-b"><b style="width:${pct}%"></b></i></div>
    <div class="dmacs">${macs}</div>
    <p class="dnote">${esc(logLine)}</p>
    <button class="btn go dgo" data-act="foodopen" data-d2="${d}" data-tab="add">${tot.n? '+ Log food or meal': '+ Log your first meal'}</button>
    <div class="hacts"><button class="hbtn" data-act="wateradd" data-d2="${d}" data-oz="8">${ico('plus')}<span>+8 oz water<small>${esc(wDispStr)} of ${esc(wTgtStr)}</small></span></button>
      <button class="hbtn" data-act="foodopen" data-d2="${d}" data-tab="log">${ico('list')}<span>${tot.n? `Today's log (${tot.n})`: 'View log'}<small>Edit meals &amp; water</small></span></button></div>
  </section>`; }

/* ---------- Offline Food & Calorie Counter Sheet ---------- */
function foodFiltered(q){ q=String(q||'').trim().toLowerCase();
  if(!q) return FOODS;
  return FOODS.filter(x=>x.n.toLowerCase().includes(q)||x.kw.includes(q)||x.s.toLowerCase().includes(q)); }
function foodListHTML(q,mult){ const list=foodFiltered(q), rec= !q? recentFoods(): [], sc=v=>Math.round(v*mult);
  const row=(x,idx,isRec)=>`<button class="ftile" data-act="${isRec?'foodrec':'foodadd'}" data-i="${idx}">
    <div><b>${esc(x.n)}</b><small>${esc(isRec? `${x.cal} kcal`: `${x.s}${mult!==1?` × ${mult}`:''}`)} · P ${sc(x.p)}g · C ${sc(x.c)}g · F ${sc(x.f)}g</small></div>
    <span class="fcalp">+${sc(x.cal)}</span></button>`;
  return `${rec.length?`<p class="lbl">Recent</p><div class="flist">${rec.map((x,i)=>row(x,i,true)).join('')}</div>`:''}
    <p class="lbl">${q?'Matches':'Everyday foods'}</p>
    ${list.length? `<div class="flist">${list.slice(0,24).map(x=>row(x,FOODS.indexOf(x),false)).join('')}</div>`
      : `<div class="actempty"><p class="note">No exact match for “${esc(q)}”.</p><button class="btn mint sm" data-act="foodtab" data-v="custom">Add “${esc(q.slice(0,26))}” as custom</button></div>`}`; }

function openFoodLogger(d,tab){ d=d||ui.date||todayISO();
  const U= ui.food&&ui.food.d===d? ui.food: (ui.food={d, tab:tab||'add', meal:defaultMealNow(), mult:1, q:''});
  if(tab) U.tab=tab;
  const ft=foodTargets(d), tot=foodTotals(d), F=foodDay(d), rem=ft.cal-tot.cal;
  const tabs=`<div class="seg sm" role="tablist"><button data-act="foodtab" data-v="add" aria-pressed="${U.tab==='add'}">Add food</button><button data-act="foodtab" data-v="custom" aria-pressed="${U.tab==='custom'}">Custom</button><button data-act="foodtab" data-v="log" aria-pressed="${U.tab==='log'}">Today (${tot.n})</button></div>`;
  const sumBar=`<div class="fsum"><span><b>${tot.cal.toLocaleString()}</b><small>of ${ft.cal.toLocaleString()} kcal</small></span><span><b>${tot.p}g</b><small>protein</small></span><span><b>${tot.c}g</b><small>carbs</small></span><span><b>${tot.f}g</b><small>fat</small></span></div>`;
  let body='';
  if(U.tab==='add'){
    const mChips=Object.entries(MEALS).map(([k,n])=>`<button class="chip" data-act="foodmeal" data-v="${k}" aria-pressed="${U.meal===k}">${n}</button>`).join('');
    const sChips=[.5,1,1.5,2].map(v=>`<button class="chip" data-act="foodmult" data-v="${v}" aria-pressed="${U.mult===v}">${v}×</button>`).join('');
    body=`<div class="chips sm" role="group" aria-label="Meal">${mChips}</div>
      <div class="fmult"><span>Serving</span><div class="chips sm" role="group">${sChips}</div></div>
      <label class="field actsearch"><input id="foodq" type="search" value="${esc(U.q||'')}" placeholder="Search chicken, eggs, rice, shake, bowl..." autocomplete="off"></label>
      <div id="foodlist">${foodListHTML(U.q,U.mult)}</div>`; }
  else if(U.tab==='custom'){
    const mChips=Object.entries(MEALS).map(([k,n])=>`<button class="chip" data-act="foodmeal" data-v="${k}" aria-pressed="${U.meal===k}">${n}</button>`).join('');
    body=`<div class="chips sm" role="group" aria-label="Meal">${mChips}</div>
      <label class="field">Food or meal name<input id="fcn" maxlength="42" value="${esc(U.q||'')}" placeholder="e.g., Homemade chili, protein oats"></label>
      <div class="fgrid">
        <label class="field">Calories (kcal)<input id="fccal" type="number" inputmode="numeric" min="0" max="5000" placeholder="Auto"></label>
        <label class="field">Protein (g)<input id="fcp" type="number" inputmode="numeric" min="0" max="350" placeholder="0"></label>
        <label class="field">Carbs (g)<input id="fcc" type="number" inputmode="numeric" min="0" max="600" placeholder="0"></label>
        <label class="field">Fat (g)<input id="fcf" type="number" inputmode="numeric" min="0" max="250" placeholder="0"></label>
      </div>
      <p class="note sm">Leave Calories blank to calculate automatically from your macros (4 kcal/g protein &amp; carbs, 9 kcal/g fat).</p>
      <div class="lrow"><button class="btn mint" data-act="foodcust">Add to today</button></div>`; }
  else {
    const wTgt=Math.round(ft.water*33.8);
    const itemsHTML= F.items.length
      ? `<ul class="actbl">${F.items.slice().reverse().map(x=>`<li><div><b>${esc(x.n)}</b><small>${esc(MEALS[x.m]||'Meal')} · ${x.cal} kcal · P ${x.p}g · C ${x.c}g · F ${x.f}g</small></div><button class="btn xs ghost" data-act="fooddel" data-d2="${d}" data-fid="${x.id}" aria-label="Remove">×</button></li>`).join('')}</ul>`
      : `<p class="note">Nothing logged yet for ${d===todayISO()?'today':nice(d,{month:'short',day:'numeric'})}. Switch to Add food or Custom to log a meal.</p>`;
    body=`<div class="fwater"><div><b>Water today</b><small>${F.w} of ${wTgt} oz</small></div><div class="fwb"><button class="btn xs ghost" data-act="wateradd" data-d2="${d}" data-oz="-8" aria-label="Minus 8 oz">−8</button><button class="btn xs mint" data-act="wateradd" data-d2="${d}" data-oz="8">+8 oz</button><button class="btn xs ghost" data-act="wateradd" data-d2="${d}" data-oz="16">+16 oz</button></div></div>
      <p class="lbl">Meals &amp; snacks</p>${itemsHTML}
      <div class="lrow"><button class="btn ghost sm" data-go="progress">Diet mode &amp; weekly weigh-ins</button></div>`; }
  openSheet(`<div class="shh"><h2>Daily food log</h2><button class="btn ghost sm" data-act="close">Done</button></div>
    <p class="note sm">${rem>=0?`${rem.toLocaleString()} kcal remaining`:`${Math.abs(rem).toLocaleString()} kcal over target`} · saved only on this device.</p>
    ${sumBar}${tabs}${body}`); }
