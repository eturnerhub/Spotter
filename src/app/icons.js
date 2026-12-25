/* ---------- icons and small illustrations (all drawn here, nothing loaded) ---------- */
const IC={thumb:'M7.5 10.5v9h-3v-9zM7.5 10.5l3.6-6.3c1.4 0 2.4 1 2.1 2.5l-.6 3.8h5.2a2 2 0 0 1 2 2.4l-1.3 5.6a2 2 0 0 1-2 1.5H7.5',
  db:'M4 9.5v5M7 7v10M17 7v10M20 9.5v5M7 12h10',
  bench:'M3 10.5h18M6 10.5v7M18 10.5v7M4 17.5h4M16 17.5h4',
  chair:'M7.5 3.5v16.5M7.5 12.5h9.5v7.5M7.5 8.5h7',
  table:'M3.5 8.5h17M5.5 8.5v11M18.5 8.5v11M5.5 12.5h13',
  step:'M4 13.5h16v6.5H4zM7.5 13.5V9.5h9v4',
  bb:'M2 12h20M5 8.5v7M8 6.5v11M16 6.5v11M19 8.5v7',
  kb:'M9 10V8.4a3 3 0 0 1 6 0V10M12 10a5.2 5.2 0 1 1 0 10.4A5.2 5.2 0 1 1 12 10z',
  bands:'M4 8c4-3.6 12 3.6 16 0M4 16c4-3.6 12 3.6 16 0M4 8v8M20 8v8',
  pullup:'M3 5h18M6 5v15M18 5v15M10 5v3.5M14 5v3.5',
  cable:'M6 3.5v17M6 5.5h12M18 5.5v8.5M18 14a2.2 2.2 0 1 0 0 4.4 2.2 2.2 0 1 0 0-4.4M4 20.5h4',
  machines:'M5 3.5v17M19 3.5v17M8.5 7.5h7M8.5 10.5h7M8.5 13.5h7M8.5 16.5h7',
  home:'M4 11l8-7 8 7M6 9.6V20h12V9.6M10 20v-5.5h4V20',
  apt:'M5 20.5V4h14v16.5M9 8h2M13 8h2M9 12h2M13 12h2M9 16h2M13 16h2M3 20.5h18',
  hotel:'M3 18.5V7.5M3 14h18v4.5M21 14v-1.5a3 3 0 0 0-3-3h-7V14M7 9.4a1.6 1.6 0 1 0 0 3.2 1.6 1.6 0 1 0 0-3.2',
  gym:'M4 9.5v5M7 7v10M17 7v10M20 9.5v5M7 12h10',
  park:'M12 21.5v-7M12 3a5 5 0 0 0-5 5c0 3.2 2.2 5.4 5 5.4s5-2.2 5-5.4a5 5 0 0 0-5-5zM8.5 21.5h7',
  bw:'M12 6.2a2 2 0 1 0 0-4 2 2 0 1 0 0 4M12 7.5v6.5M7.5 10h9M12 14l-3 7M12 14l3 7',
  custom:'M4 7h9M17 7h3M15 4.8v4.4M4 17h3M11 17h9M9 14.8v4.4',
  check:'M5 12.5l4.5 4.5L19 7.5', plus:'M12 5v14M5 12h14', restart:'M4.6 13a7.5 7.5 0 1 0 1.9-6.4M5 3.8v4.4h4.4', back:'M15 5l-7 7 7 7', edit:'M4 20h4L19 9l-4-4L4 16v4zM13 7l4 4', body:'M12 3.5a2.2 2.2 0 1 1 0 4.4 2.2 2.2 0 0 1 0-4.4zM6.5 9.5h11M12 9.5v5.5M12 15l-3 5.5M12 15l3 5.5', trash:'M4.5 7h15M9.5 7V4.5h5V7M6.5 7l1 13h9l1-13M10.5 10.5v6M13.5 10.5v6', swap:'M5 8.5h13l-3.5-3.5M19 15.5H6l3.5 3.5',
  sun:'M12 7.5a4.5 4.5 0 1 0 0 9 4.5 4.5 0 1 0 0-9M12 2.5v2M12 19.5v2M2.5 12h2M19.5 12h2M5.3 5.3l1.4 1.4M17.3 17.3l1.4 1.4M5.3 18.7l1.4-1.4M17.3 6.7l1.4-1.4',
  moon:'M19 14.5A7.5 7.5 0 0 1 9.5 5a7.5 7.5 0 1 0 9.5 9.5z',
  clock:'M12 3.5a8.5 8.5 0 1 0 0 17 8.5 8.5 0 1 0 0-17M12 7.5V12l3 2',
  flame:'M12 3c1 3.5 5 5 5 10a5 5 0 0 1-10 0c0-2.5 1.5-3.5 2-5.5C10.5 9 11.5 7 12 3z',
  foam:'M6 8.5h12a3.5 3.5 0 0 1 0 7H6a3.5 3.5 0 0 1 0-7zM6 8.5a3.5 3.5 0 0 0 0 7M10 8.5v7M14 8.5v7',
  massageball:'M12 5a7 7 0 1 0 0 14 7 7 0 0 0 0-14M5.6 9.5c3.5 1.6 9.3 1.6 12.8 0M5.6 14.5c3.5-1.6 9.3-1.6 12.8 0',
  massagegun:'M8 7.5h9.5a2.5 2.5 0 0 1 0 5H8zM8 10H5M5 8v4M12 12.5l-1 7.5h3.5l-.5-7.5',
  sauna:'M8 3.5c-1.2 1.4 1.2 2.6 0 4M12 3.5c-1.2 1.4 1.2 2.6 0 4M16 3.5c-1.2 1.4 1.2 2.6 0 4M4 11.5h16M4 16h16M6 11.5v8M18 11.5v8',
  steam:'M4 19.5h16M8 15.5c-1.6-1.8 1.6-3 0-5s1.6-3 0-5M12 15.5c-1.6-1.8 1.6-3 0-5s1.6-3 0-5M16 15.5c-1.6-1.8 1.6-3 0-5s1.6-3 0-5',
  coldplunge:'M12 3v18M4.2 7.5l15.6 9M4.2 16.5l15.6-9M9.8 4.8l2.2 2 2.2-2M9.8 19.2l2.2-2 2.2 2',
  tub:'M3 12h18v1.5a5.5 5.5 0 0 1-5.5 5.5h-7A5.5 5.5 0 0 1 3 13.5zM6 12V6.5a2.2 2.2 0 0 1 4.4 0M7.5 19l-1 2M16.5 19l1 2',
  pool:'M3 16.5c2-1.4 4-1.4 6 0s4 1.4 6 0 4-1.4 6 0M3 20.5c2-1.4 4-1.4 6 0s4 1.4 6 0 4-1.4 6 0M8 13.5v-8a2 2 0 0 1 4 0M16 13.5v-8a2 2 0 0 0-4 0M8 9h8',
  drop:'M12 3.5c3 4.4 6 7.4 6 11a6 6 0 0 1-12 0c0-3.6 3-6.6 6-11z',
  breath:'M3 9h11.5a3 3 0 1 0-3-3M3 13h15a3 3 0 1 1-3 3M3 17h6',
  leaf:'M5 19c0-8 5-13 14-14-1 9-6 14-14 14zM5 19l7-7',
  cal:'M4.5 6.5h15v13h-15zM4.5 10.5h15M9 3.5v4M15 3.5v4', list:'M5 4.5h14v15H5zM8.5 8.5h7M8.5 12h7M8.5 15.5h4', chart:'M4 19.5h16M6 15l4-4.5 3 3 5-6.5', user:'M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM4.5 20c1.4-3.6 4.3-5.5 7.5-5.5s6.1 1.9 7.5 5.5', trophy:'M8 4.5h8v4a4 4 0 0 1-8 0zM8 6.5H5.5a2.5 2.5 0 0 0 2.6 3M16 6.5h2.5a2.5 2.5 0 0 1-2.6 3M12 12.5v3.5M8.5 19.5h7M10 16h4v3.5h-4z', gear:'M12 9a3 3 0 1 0 0 6 3 3 0 1 0 0-6M12 3.5v2.2M12 18.3v2.2M3.5 12h2.2M18.3 12h2.2M6 6l1.6 1.6M16.4 16.4L18 18M6 18l1.6-1.6M16.4 7.6L18 6',
  star:'M12 3.6l2.5 5.3 5.8.8-4.2 4 1 5.8L12 16.7l-5.1 2.8 1-5.8-4.2-4 5.8-.8z', lock:'M6.5 11h11v8.5h-11zM8.7 11V8.2a3.3 3.3 0 0 1 6.6 0V11M12 14.4v2',
  minus:'M5 12h14', fwd:'M9 5l7 7-7 7', down:'M6 9l6 6 6-6', x:'M6.5 6.5l11 11M17.5 6.5l-11 11',
  spark:'M12 3.5l1.9 5.1 5.1 1.9-5.1 1.9-1.9 5.1-1.9-5.1-5.1-1.9 5.1-1.9zM18.5 15.5l.8 2.2 2.2.8-2.2.8-.8 2.2-.8-2.2-2.2-.8 2.2-.8z',
  up:'M4 16.5l5.5-5.5 4 4 6.5-6.5M15 8.5h5v5',
  heart:'M12 19.5s-7.5-4.6-7.5-10a4.2 4.2 0 0 1 7.5-2.6 4.2 4.2 0 0 1 7.5 2.6c0 5.4-7.5 10-7.5 10z',
  out:'M13 4.5a1.6 1.6 0 1 0 0 3.2 1.6 1.6 0 0 0 0-3.2M11.5 9.5l-2 4.5 3 2.5-1 4.5M11.5 9.5l3 2.5 2.5-.5M9.5 14l-3 1M13.5 16.5l2 4',
  tread:'M3.6 17.2h12.8a1.5 1.5 0 0 1 0 3H3.6a1.5 1.5 0 0 1 0-3zM16.8 17.2l2-10.7M14.6 6.5h5.8M15 4.4l5 0M18.1 10.6h-3.9',
  bike:'M6.5 13a3.5 3.5 0 1 0 0 7 3.5 3.5 0 0 0 0-7M17.5 13a3.5 3.5 0 1 0 0 7 3.5 3.5 0 0 0 0-7M6.5 16.5l4-7h5l2 7M10.5 9.5l3 7h-7M9 6.5h3',
  ellip:'M6.6 19.6a3.7 3.7 0 1 0 0-7.4 3.7 3.7 0 0 0 0 7.4zM6.6 15.9l13 2.2M6.6 15.9L18 12.6M9.6 4l3.2 5.2 4.6 8.4M17 4l-2.6 5.4-4.6 5.4M2.8 21h18.4',
  stairs:'M3.5 20.5v-3.8h4.2v-3.8h4.2V9.1h4.2V5.3h4.4v15.2zM4 11.6l8.4-8M4 11.6v2.1',
  skierg:'M12 8.9v9.6M12 8.9a2.9 2.9 0 1 0 0-5.8 2.9 2.9 0 0 0 0 5.8zM9.7 7.6l-3 7M14.3 7.6l3 7M5.4 14.1l2.6 1.1M16 15.2l2.6-1.1M6.5 20.9l5.5-2.4 5.5 2.4',
  waves:'M21 8.6v6.8M21 12h-2.4M18.6 12c-1.6-5.6-3.8-5.8-5.4-2.4s-3.4 3.2-4.8.2S5 6.4 3 8.4M18.6 12c-1.6 5.6-3.8 5.8-5.4 2.6s-3.4-3-4.8 0S5 17.8 3 15.8',
  rower:'M2.5 18.6h19M18 14.4a3.4 3.4 0 1 0 0-6.8 3.4 3.4 0 0 0 0 6.8zM14.6 11H7M7 8.6v4.8M18 14.4v4.2M5.8 18.6v-2.5h5v2.5M4 18.6v2M20 18.6v2',
  rope:'M5.2 3.5h2v5.6h-2zM16.8 3.5h2v5.6h-2zM6.2 9.1C3 15.5 6.6 20.5 12 20.5S21 15.5 17.8 9.1',
  // the rest of the equipment list (data_equip.js), drawn the same way
  ezbar:'M2 12h4.6l2-2.2 3.4 4.4 3.4-4.4 2 2.2H22M5 8.5v7M19 8.5v7', trapbar:'M2 12h3.6M18.4 12H22M5.6 12l3.4-5h6l3.4 5-3.4 5H9zM3.6 9v6M20.4 9v6',
  plate:'M12 4a8 8 0 1 0 0 16 8 8 0 0 0 0-16M12 10a2 2 0 1 0 0 4 2 2 0 0 0 0-4', club:'M4.5 19.5l6-7.6M10 12.6l5.6-8a2.5 2.5 0 0 1 4 3l-6.4 7.4a2 2 0 0 1-3.2-2.4zM3.4 18.4l2.4 2',
  rings:'M4 3.5h16M7.5 3.5v7.5M16.5 3.5v7.5M7.5 11a3.7 3.7 0 1 0 0 7.4 3.7 3.7 0 0 0 0-7.4M16.5 11a3.7 3.7 0 1 0 0 7.4 3.7 3.7 0 0 0 0-7.4',
  vest:'M8.2 4c.5 2.2 1.9 3.4 3.8 3.4S15.3 6.2 15.8 4l3.4 1.6v5c-.9.9-1.4 2.2-1.4 3.8V20H6.2v-5.6c0-1.6-.5-2.9-1.4-3.8v-5zM12 7.4V20M8.4 14.6h1.8M13.8 14.6h1.8',
  cuff:'M4.5 8.5h11.4a3.6 3.6 0 0 1 0 7.2H4.5zM8.6 8.5v7.2M15.8 11.2v1.8', belt:'M2.8 9.5h18.4v5H2.8zM9.4 7.8h5.2v8.4H9.4zM12 12h2.6',
  ball:'M12 4a8 8 0 1 0 0 16 8 8 0 0 0 0-16M4.7 8.8c4.6 2.6 10 2.6 14.6 0M4.7 15.2c4.6-2.6 10-2.6 14.6 0', bag:'M5.4 9h13.2a2 2 0 0 1 2 2v5.6a2 2 0 0 1-2 2H5.4a2 2 0 0 1-2-2V11a2 2 0 0 1 2-2zM8.4 9c0-4.4 7.2-4.4 7.2 0M7.4 9v9.6M16.6 9v9.6',
  wheel:'M12 6.4a5.6 5.6 0 1 0 0 11.2 5.6 5.6 0 0 0 0-11.2M12 10.7a1.3 1.3 0 1 0 0 2.6 1.3 1.3 0 0 0 0-2.6M1.8 12h4.6M17.6 12h4.6', grip:'M7 4l3.4 11.2M17 4l-3.4 11.2M10.4 15.2a2.3 2.3 0 1 0 3.2 0M5.6 8.4h2.7M15.7 8.4h2.7',
  rack:'M6 3.5v17M18 3.5v17M4 20.5h4M16 20.5h4M6 5h12M2.8 11h18.4M4.6 8.8v4.4M19.4 8.8v4.4', dip:'M3.6 9h6.2M14.2 9h6.2M5.4 9v11M18.6 9v11M3.4 20h4M16.6 20h4',
  ladder:'M7 3.5v17M17 3.5v17M7 7h10M7 11h10M7 15h10M7 19h10', sled:'M2.8 15.8c0 1.2.8 2 2 2h14.4a2 2 0 0 0 2-2M7 17.8V5.5M15.5 17.8V5.5M7 9h8.5M10 13.4h2.6',
  mat:'M4 16.5h17M4 16.5a4.6 4.6 0 1 1 4.6-4.6 2.7 2.7 0 1 1-2.7-2.7M21 16.5v-3', block:'M3.8 10l3.2-3.4h13.2L17 10zM3.8 10v7.6H17V10M17 17.6l3.2-3.4V6.6', wedge:'M3.2 18.4h17.6V8.2z',
  bosu:'M3.4 15a8.6 8.6 0 0 1 17.2 0zM5.4 15v2.8h13.2V15', ring:'M12 4.4a7.6 7.6 0 1 0 0 15.2 7.6 7.6 0 0 0 0-15.2M2.4 9.6v4.8M21.6 9.6v4.8', boots:'M7.6 3.6h6.2v8.8l4.8 2.9a2 2 0 0 1 1 1.7v3H7.6zM7.6 8h6.2M7.6 12.4h6.2',
  pack:'M5.6 6h12.8a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H5.6a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2zM8.8 9.6c-1.1 1.1 1.1 2 0 3.4M12 9.6c-1.1 1.1 1.1 2 0 3.4M15.2 9.6c-1.1 1.1 1.1 2 0 3.4',
  search:'M10.8 4.5a6.3 6.3 0 1 0 0 12.6 6.3 6.3 0 0 0 0-12.6M15.5 15.5l4.5 4.5'
};
// plus, minus and remove drawn as icons so they sit dead centre in their buttons (text glyphs sit low in this font)
// a section title: a tinted icon tile, the title, and an optional short line under it
const ttl=(icon,t,tone,sub,tag)=>`<div class="ttl t-${tone||'ac'}"><span class="ti">${ico(icon)}</span><div><${tag||'h3'}>${t}</${tag||'h3'}>${sub?`<small>${sub}</small>`:''}</div></div>`;
/* a chapter of a page: a small spaced-out title that sits above its cards, never inside one, so every screen has the same few
   steps down: page title, chapter, card. sub is one short line, and most chapters don't need it (.sch and .sct, screens.css) */
const sch=(h,sub)=>`<header class="sch"><h2>${h}</h2>${sub?`<p>${sub}</p>`:''}</header>`;
const sect=(h,body,sub,cls)=>`<section class="sct${cls?' '+cls:''}">${sch(h,sub)}${body}</section>`;
// page header: icon tile, eyebrow and the big title
const PM=d=> ico(d==='x'?'x':d<0?'minus':'plus','pm');
const ico=(k,cls)=>`<svg viewBox="0 0 24 24" class="ic${cls?' '+cls:''}" aria-hidden="true"><path d="${IC[k]||IC.custom}"/></svg>`;
const LO_KINDS={home:'Home',apt:'Apartment gym',hotel:'Hotel',gym:'Gym',park:'Park',bw:'Bodyweight',custom:'Custom'};
// the coach's mark: the Spotter dumbbell in a soft mint circle
const COACH='<span class="cav" aria-hidden="true"><svg viewBox="0 0 32 32"><rect x="5" y="12" width="3.4" height="8" rx="1.4"/><rect x="23.6" y="12" width="3.4" height="8" rx="1.4"/><rect x="9" y="9.5" width="3.4" height="13" rx="1.4"/><rect x="19.6" y="9.5" width="3.4" height="13" rx="1.4"/><rect x="12" y="14.8" width="8" height="2.4" rx="1"/></svg></span>';
// the signature behind every hero: weight-plate rings with a volt centre, and two lane lines along the bottom
function scene(kind){
  const mid= kind==='night'? '<mask id="scm"><rect width="220" height="220" fill="#fff"/><circle cx="157" cy="64" r="13" fill="#000"/></mask><circle cx="150" cy="70" r="15" class="sc-moon" mask="url(#scm)"/><circle cx="96" cy="30" r="1.6" class="sc-dot"/><circle cx="120" cy="88" r="1.3" class="sc-dot"/>'
    : kind==='done'? '<circle cx="150" cy="70" r="9" class="sc-volt"/><circle cx="118" cy="34" r="3" class="sc-blue"/><circle cx="140" cy="96" r="2.4" class="sc-volt"/><circle cx="104" cy="70" r="2" class="sc-dot"/><circle cx="196" cy="104" r="2.6" class="sc-blue"/>'
    : '';
  return `<svg viewBox="0 0 220 220" class="sky" aria-hidden="true"><g class="sc-rings">${[28,48,70,94,120].map(r=>`<circle cx="150" cy="70" r="${r}"/>`).join('')}</g>${mid}</svg><svg viewBox="0 0 300 40" class="scene" aria-hidden="true" preserveAspectRatio="none">
    <path d="M0 26 C 60 12, 110 18, 160 24 S 250 30, 300 18" class="sc-l1"/><path d="M0 34 C 80 24, 140 30, 200 33 S 270 30, 300 27" class="sc-l2"/></svg>`; }
