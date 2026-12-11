(()=>{ const out=[], today=todayISO(), ws0=addD(wkStart(today),-21); S.since=ws0; S.light.start=''; S.prof.jog=window.__JOG||'ten'; persist();
  const fmt=it=>it.ex+' '+it.sets+'x'+(it.reps||it.sec+'s')+(it.wt!=='bw'?'@'+it.wt:'')+(it.pg?'('+it.pg[1]+')':'')+(it.rs?' rest'+it.rs:'');
  const MODE=window.__MODE||'hit'; let n=0;
  for(let d=ws0; d<today; d=addD(d,1)){ const r=planOf(d); if(!r.L) continue; lockDay(d,true); const p=prog(d), all=itemsFor(d), its=work(all); n++;
    for(const it of all){ const ex=exOf(it), tr=ex.type==='time', of= it.blk==='cardio'? {of:it.sets}: {};
      let sets=it.sets; if(MODE==='quit'&&!ex.warm&&+it.wt>=15) sets=Math.max(1,it.sets-1);
      if(it.blk==='cardio'&&MODE==='cardiofail') sets=Math.max(1,it.sets-2);
      for(let k=0;k<sets;k++){ let reps=it.reps;
        if(MODE==='short'&&!ex.warm&&+it.wt>=15&&k>=1) reps=Math.max(1,it.reps-4);
        setLog(d,it,k, tr? Object.assign({s:it.sec,ps:it.sec},of): Object.assign({r:reps,w:it.wt==='bw'?0:+it.wt,pr:it.reps,ns:it.sets},of)); } p.d[it.id]=sets; }
    p.f={}; for(const it of its) p.f[it.ex]='r'; p.fin=Date.now(); snapVol(d); persist();
    out.push(d+' '+r.L.name+': '+all.filter(x=>!exOf(x).warm||x.blk==='cardio').map(fmt).join(' | ')); }
  const r=planOf(today); out.push('TODAY '+(r.L? r.L.name+': '+itemsFor(today).filter(x=>!exOf(x).warm||x.blk==='cardio').map(fmt).join(' | ')+'\n  why: '+(r.L.why||[]).join(' / '): 'rest'));
  return out.join('\n'); })()
