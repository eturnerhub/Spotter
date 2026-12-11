(()=>{ const out=[], today=todayISO(), ws0=addD(wkStart(today),-21); S.since=ws0; S.light.start=''; persist();
  const fmt=it=>it.ex+' '+it.sets+'x'+(it.reps||it.sec+'s')+(it.wt!=='bw'?'@'+it.wt:'')+(it.pg?'('+it.pg[1]+')':'');
  const MODE=window.__MODE||'hit';
  for(let d=ws0; d<today; d=addD(d,1)){ const r=planOf(d); if(!r.L) continue; lockDay(d,true); const p=prog(d), its=work(itemsFor(d));
    for(const it of its){ for(let k=0;k<it.sets;k++){ const tr= exOf(it).type==='time'; let reps=it.reps;
        if(MODE==='stall'&&it.ex==='db_bench_press') reps=10; if(MODE==='hard') reps=Math.max(1,it.reps-3);
        setLog(d,it,k, tr? {s:it.sec,ps:it.sec}: {r:reps,w:it.wt==='bw'?0:+it.wt,pr:it.reps}); } p.d[it.id]=it.sets; }
    p.f={}; for(const it of its) p.f[it.ex]= MODE==='hard'? 'h': 'r'; snapVol(d); persist();
    out.push(d+' '+r.L.name+(r.light?' LIGHT':'')+': '+its.map(fmt).join(' | ')); }
  const r=planOf(today); out.push('TODAY '+(r.L? r.L.name+(r.light?' LIGHT':'')+': '+work(itemsFor(today)).map(fmt).join(' | ')+'\n  why: '+(r.L.why||[]).join(' / '): 'rest'));
  out.push('wave '+JSON.stringify(waveOf(wkStart(today))));
  return out.join('\n'); })()
