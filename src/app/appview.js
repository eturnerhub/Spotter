/* ---------- what the app shows ----------
   One place decides which tabs, Home cards and Health cards appear for what someone uses Spotter for (S.appFocus). Pages ask
   appView() and never check S.appFocus themselves. Nothing is deleted by switching: hidden pages keep their data. A workout
   that's underway always stays in reach. */
function appView(f){ f=APPFOCI[f]? f: APPFOCI[S.appFocus]? S.appFocus: 'both'; const lift=f!=='diet', food=f==='both'||f==='diet', light=f==='lifting_light_fuel';
  return {focus:f,
    tabs:{today:true, plan:lift, progress:true},
    // hero: which panes the card at the top of Home has. fuel: one line with calories and protein instead of the food pane
    home:{hero:[lift&&'workout',food&&'diet'].filter(Boolean), fuel:light, mood:lift, activity:true, coach:lift, list:lift, week:lift, recovery:lift},
    progress:{lifts:lift, training:lift, recovery:lift, body:true, diet:food? 'full': light? 'light': 'off'},
    menu:{training:lift}}; }
function setAppFocus(f){ if(!APPFOCI[f]||S.appFocus===f) return; S.appFocus=f; const V=appView(); if(!V.tabs.plan&&['plan','builder','exercises'].includes(ui.view)) ui.view='today'; ui.homeTab=V.home.hero[0]; }
// lifting with a light food target: the two numbers that matter, and nothing to log
function fuelLine(d){ const ft=foodTargets(d); return `<button class="hdiet lite" data-go="progress"><div class="hd-top"><span class="hd-t">${ico('leaf')}<b>Food today</b></span></div><div class="hd-grid two"><span><b>${ft.cal.toLocaleString()}</b><small>kcal</small></span><span><b>${ft.pro[0]}–${ft.pro[1]}g</b><small>protein</small></span></div></button>`; }
