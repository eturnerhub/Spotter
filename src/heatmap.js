/* ---------- body heat map ---------- */
const mir = pts => pts.map(([x,y])=>[200-x,y]);
const SIL_L=[[92,44],[91,58],[84,62],[72,66],[60,69],[52,74],[47,84],[46,98],[45,118],[44,140],[43,162],[44,182],[45,198],[44,210],[45,222],[50,229],[56,225],[58,212],[58,198],[60,180],[62,160],[63,140],[65,118],[68,108],[70,124],[72,146],[75,168],[76,182],[73,198],[70,216],[68,242],[69,266],[72,292],[72,310],[69,334],[71,362],[75,386],[73,398],[70,405],[80,410],[92,406],[91,392],[90,370],[91,344],[93,318],[94,300],[96,270],[98,244],[100,230]];
const SIL = smooth(SIL_L.concat(mir(SIL_L.slice(0,-1)).reverse()));
const PARTS = {
 front:[
  ['traps',[[93,52],[88,58],[78,63],[69,67],[80,68],[92,64]]],
  ['side_delts',[[63,68],[54,72],[48,82],[47,96],[51,105],[55,96],[56,84],[60,75]]],
  ['front_delts',[[72,68],[64,70],[58,78],[57,92],[60,104],[66,100],[69,88],[72,78]]],
  ['chest',[[98,70],[86,68],[75,70],[70,78],[68,92],[71,102],[80,108],[92,108],[98,104]]],
  ['biceps',[[52,108],[48,121],[48,138],[53,148],[59,144],[62,128],[61,113],[57,106]]],
  ['forearms',[[47,153],[45,170],[46,191],[51,199],[57,195],[60,176],[61,157],[55,151]]],
  ['abs',[[99,112],[88,112],[85,128],[85,152],[87,174],[92,188],[99,192]]],
  ['obliques',[[83,113],[74,117],[72,134],[74,158],[79,177],[86,186],[84,160],[83,134]]],
  ['quads',[[78,207],[71,222],[69,250],[72,280],[78,296],[87,296],[92,280],[92,250],[90,226],[85,211]]],
  ['adductors',[[99,228],[94,230],[93,246],[94,264],[96,270],[99,252]]],
  ['calves',[[71,316],[67,334],[69,358],[74,370],[78,352],[78,326]]],
  ['calves',[[89,318],[91,338],[89,362],[86,370],[84,350],[85,328]]]
 ],
 back:[
  ['traps',[[100,48],[93,52],[86,58],[70,67],[80,74],[90,88],[100,120]]],
  ['side_delts',[[57,70],[49,77],[46,90],[49,104],[52,94],[51,82]]],
  ['rear_delts',[[67,68],[58,71],[52,80],[53,94],[60,92],[66,82]]],
  ['upper_back',[[71,80],[67,92],[72,102],[84,104],[88,93],[80,83]]],
  ['lats',[[69,105],[67,122],[72,148],[82,168],[95,172],[98,150],[92,124],[83,108]]],
  ['lower_back',[[99,144],[93,146],[91,168],[93,190],[99,196]]],
  ['triceps',[[51,107],[47,122],[47,140],[52,148],[58,142],[61,124],[59,109],[55,104]]],
  ['forearms',[[47,153],[45,170],[46,191],[51,199],[57,195],[60,176],[61,157],[55,151]]],
  ['glutes',[[99,199],[88,197],[77,204],[72,221],[76,238],[88,244],[99,240]]],
  ['hamstrings',[[77,246],[71,260],[70,283],[75,300],[86,302],[93,286],[94,260],[90,248]]],
  ['adductors',[[99,246],[96,250],[95,268],[97,282],[99,264]]],
  ['calves',[[73,312],[68,332],[70,356],[78,370],[86,366],[90,342],[88,318],[81,308]]]
 ]
};
const BODY = {};
for(const side of ['front','back']) BODY[side] = PARTS[side].map(([m,pts])=>[m, smooth(pts)+smooth(mir(pts))]);
// how hard a muscle was worked, from a little (0) to a full week (1): four stops, read from the heat map someone picked (data-heat,
// --heat-1 to --heat-4 in looks.css) so the map, the small bodies and the bars always agree. The colour theme has no say in them,
// except that Daylight has its own deeper set. rest is a muscle that hasn't worked, pick one you tapped that has nothing to show.
// looks.js reads them again when either choice changes
const HEAT={at:[0,.36,.72,1],c:[[181,74,52],[224,89,47],[255,143,58],[255,201,77]],rest:'#4b515e',pick:'#c6ccd8',floor:'#24272e'};
function readHeat(){ const s=getComputedStyle(document.body), g=k=>{ const m=/^#([0-9a-f]{6})$/i.exec(s.getPropertyValue(k).trim()); return m? '#'+m[1]: ''; };
  for(let i=0;i<4;i++){ const h=g('--heat-'+(i+1)); if(h) HEAT.c[i]=[1,3,5].map(k=>parseInt(h.slice(k,k+2),16)); } HEAT.rest=g('--map-rest')||HEAT.rest; HEAT.pick=g('--map-pick')||HEAT.pick; HEAT.floor=g('--map-floor')||HEAT.floor; }
function heatRGB(v){ v=Math.max(0,Math.min(1,v)); let i=1; while(i<3&&v>HEAT.at[i]) i++; const a=HEAT.at[i-1], t=(v-a)/(HEAT.at[i]-a); return HEAT.c[i-1].map((c,j)=>Math.round(c+(HEAT.c[i][j]-c)*t)); }
const heat=v=>`rgb(${heatRGB(v).join(',')})`, heatHex=v=>'#'+heatRGB(v).map(x=>x.toString(16).padStart(2,'0')).join('');
function bodySVG(vals,max,sel,colorFn){
  const sx=BUILD.sx;
  const g=(side,ox)=>{
    let s=`<g transform="translate(${r1(ox+100*(1-sx))},4) scale(${r1(sx*100)/100},1)"><path d="${SIL}" class="sil"/><ellipse cx="100" cy="24" rx="16" ry="20" class="sil"/>`;
    for(const [m,d] of BODY[side]){
      const v=vals[m]||0, col= colorFn? colorFn(m,v) : (v>0? heat(v/max): '');
      s+=`<path d="${d}" data-m="${m}" class="mu${col?'':' m0'}${sel===m?' msel':''}"${col?` style="fill:${col}"`:''}><title>${MUSCLES[m].name}</title></path>`;
    }
    return s+'</g>';
  };
  return `<svg viewBox="0 0 410 420" class="bodysvg" role="img" aria-label="Muscle heat map, front and back">${g('front',0)}${g('back',210)}<text x="100" y="418" class="bl">Front</text><text x="310" y="418" class="bl">Back</text></svg>`;
}
