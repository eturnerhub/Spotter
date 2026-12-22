
/* ---------- straight means straight ----------
   Moves that lock the arms out, hang from them or stand on them, nudged so the elbows really open there: the hands go a little
   further, the bar sits a little higher or the body is pushed a little further off its hands. Runs after every clip is in place. */
(()=>{
  const names=an=>an.keys? an.keys.map((_,i)=>i): ['A','M','B'].filter(k=>an[k]), at=(an,k)=>an.keys? an.keys[k]: an[k];
  const own=id=>{ const e=EX[id]; if(!e||!e.anim) return null; const a=e.anim=Object.assign({},e.anim); for(const k of ['A','M','B','keys','props','lines']) if(a[k]) a[k]=JSON.parse(JSON.stringify(a[k])); return a; };
  const add=(p,d)=>{ for(let i=0;i<3;i++) if(d[i]) p[i]=Math.round(((p[i]||0)+d[i])*10)/10; };
  // the hands of one key: a key that says nothing about them has them where the last one left them
  const hand=(an,k,d,arm)=>{ const L=names(an), i=L.indexOf(k), q=at(an,k), key=arm||'aN'; if(!q[key]) for(let j=i-1;j>=0;j--) if(at(an,L[j])[key]){ q[key]=JSON.parse(JSON.stringify(at(an,L[j])[key])); break; } if(q[key]&&Array.isArray(q[key].to)) add(q[key].to,d); };
  // [move, key, how far the hands go]
  for(const [id,...m] of [
    ['standing_ohp','B',[0,-6,0]], ['seated_ohp','B',[0,-6,0]], ['bb_ohp','B',[0,-7,0]], ['band_press','B',[0,-4.8,0]], ['ath_db_push_press',3,[0,-4.6,0]], ['bb_seated_ohp','B',[0,-6,0]], ['mach_shoulder_press','B',[0,-8.5,0]], ['smith_ohp','B',[0,-6,0]],
    ['kb_single_arm_ohp',3,[0,-1.7,0]], ['kb_push_press',4,[0,-1.7,0]], ['kb_windmill','A',[0,-6.2,0],'M',[1,-6.8,-.8]], ['yog_low_lunge','B',[1.4,-7.6,0]], ['med_ball_oh_slam',0,[1.2,-6.6,0]], ['med_ball_rot_slam',0,[1.1,-6.2,2.6]],
    ['lat_pulldown','A',[.8,-3.8,1]], ['band_lat_pulldown','A',[1.9,-5.4,.8]], ['yog_downward_dog','A',[8,0,0],'M',[7,0,0],'B',[8,0,0]], ['childs_pose','A',[3,0,0],'B',[7,0,0]],
    ['kb_turkish_get_up',2,[0,-2.8,0],3,[0,-6.8,.6],4,[.3,-7,.8],5,[.4,-6,.6],6,[.2,-4.4,0],7,[.2,-2.6,0],8,[0,-.7,0],9,[0,-1.2,0]]]){
    const an=own(id); if(an) for(let i=0;i<m.length;i+=2) if(at(an,m[i])) hand(an,m[i],m[i+1]); }
  // hanging: the bar goes up, and so does the body in every key that isn't the hang itself
  for(const [id,up,hang] of [['pull_up',5.2,['A']],['chin_up',5.5,['A']],['assisted_pull_up',5,['A']],['weighted_pull_up',5,['A']],['band_assisted_pull_up',4.8,['A']],['eccentric_pull_up',5.2,['B']],['chest_to_bar_pull_up',5.1,['A']],['lsit_pull_up',4.7,['A']],['archer_pull_up',3.9,['A']],
    ['hanging_knee_raise',5.6,['A','B']],['hanging_leg_raise',5.3,['A','B']],['dead_hang',4.6,['A','B']],['scapular_pull_up',4.7,['A','B']]]){
    const an=own(id); if(!an) continue; const d=[0,-up,0]; for(const p of an.props||[]) if(p.b==='pbar') p.y-=up; for(const l of an.lines||[]) for(const p of l.path||[l.a,l.b]) if(Array.isArray(p)&&p[1]<0) add(p,d);
    for(const k of names(an)){ const q=at(an,k); for(const a of ['aN','aF']) if(q[a]&&Array.isArray(q[a].to)) add(q[a].to,d); if(q.hip&&!hang.includes(k)) add(q.hip,d); } }
  // standing on the hands: the body is pushed further away from them
  for(const [id,...m] of [['wall_handstand_hold','A',[0,-4.3,0],'B',[0,-4.1,0]],['wall_handstand_push_up','A',[0,-4.3,0]],['elevated_pike_push_up','A',[-4.8,-2,0]],['feet_elevated_pike_push_up','A',[0,-5.4,0]],['pike_push_up','A',[0,-2.2,0]]]){
    const an=own(id); if(an) for(let i=0;i<m.length;i+=2){ const q=at(an,m[i]); if(q&&q.hip) add(q.hip,m[i+1]); } }
})();
