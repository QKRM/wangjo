/* Ranking rules shared by the static build and the independent API. */
'use strict';
function DynastyRanking(E){
  const DAY=86400000;
  function week(time=Date.now()){
    const d=new Date(time+9*3600000);
    d.setUTCDate(d.getUTCDate()-(d.getUTCDay()+6)%7);
    return d.toISOString().slice(0,10);
  }
  function span(key){
    const from=new Date(key+'T00:00:00Z');
    const fmt=d=>(d.getUTCMonth()+1)+'월 '+d.getUTCDate()+'일';
    return fmt(from)+' – '+fmt(new Date(+from+6*DAY));
  }
  function capture(s,index=s.history.length-1){
    const h=s.history[index];
    return {...(s.ratingsFrom<=h.year?{rules:2}:{}),name:s.names[0],manager:s.manager,level:s.level,year:h.year,power:h.power,streak:h.streak,
      score:Math.round((h.streak*100+h.power)*10)/10,w:h.w,l:h.l,d:h.d,rank:h.rank,exit:h.exit,
      order:h.order,rotation:h.rotation,roster:h.roster,strengths:h.strengths,stats:h.stats};
  }
  function proof(s,index=s.history.length-1){
    // A club already drafting at upgrade keeps its current set of offers.
    // The first new simulation can therefore precede the first new draft by one year.
    const upgrade=s.ratingsFrom<=index+1?{ratingsFrom:s.ratingsFrom,draftFrom:s.draftFrom||s.ratingsFrom+1}:{};
    return {version:E.VERSION,db:E.data.v,seed:s.seed,name:s.names[0],manager:s.manager,club:s.club,level:s.level,
      ...upgrade,
      seasons:s.history.slice(0,index+1).map(({proof:p},i)=>({picks:p.picks,changes:p.changes,keep:i<index?p.keep:undefined}))};
  }
  function small(row){
    const {order,rotation,roster,strengths,stats,...rest}=row;
    return rest;
  }
  function compare(a,b){return (b.score-a.score)||(b.w-a.w)||(a.stamp-b.stamp)||String(a.id).localeCompare(String(b.id));}
  function ranked(rows){
    const unique=new Set();
    return rows.slice().sort(compare).filter(x=>{
      if(unique.has(x.owner))return false;
      unique.add(x.owner);return true;
    }).map(({owner,...x})=>small(x));
  }
  // No scores, wins or chosen players are trusted. Reconstruct every candidate pack and game.
  function verify(p,deadline=Infinity){
    const requireValid=v=>{if(!v)throw Error('경기 과정과 일치하지 않는 기록입니다.');};
    const a=(v,n)=>Array.isArray(v)&&v.length===n;
    const between=(x,min,max)=>Number.isInteger(x)&&x>=min&&x<=max;
    const perm=(x,base)=>x.length===base.length&&new Set(x).size===x.length&&x.every(v=>base.includes(v));
    requireValid(p&&p.version===E.VERSION&&p.db===E.data.v&&between(p.club,0,9)&&between(p.level,0,2));
    requireValid([p.manager,p.name,p.seed].every(t=>typeof t==='string'&&t.trim()===t&&t.length&&t.length<=22&&!/[<>\u0000-\u001f\u007f\u202a-\u202e\u2066-\u2069]/.test(t)));
    requireValid(p.name.length<=14&&p.manager.length<=12&&Array.isArray(p.seasons)&&p.seasons.length>0);
    const upgraded=p.ratingsFrom!==undefined||p.draftFrom!==undefined;
    if(upgraded)requireValid(E.rules===2&&between(p.ratingsFrom,1,p.seasons.length)&&between(p.draftFrom,p.ratingsFrom,p.ratingsFrom+1));
    const draftAt=year=>upgraded&&year>=p.draftFrom?E:E.classic();
    const s=draftAt(1).create(p);
    for(let y=0;y<p.seasons.length;y++){
      if(Date.now()>deadline)throw Error('검증 시간이 초과되었습니다.');
      const row=p.seasons[y];
      const draft=draftAt(y+1),league=upgraded&&y+1>=p.ratingsFrom?E:E.classic();
      requireValid(row&&a(row.picks,y?4:20)&&Array.isArray(row.changes)&&between(row.changes.length,1,156));
      for(const pick of row.picks){
        requireValid(a(pick,3)&&between(pick[2],0,3));
        for(let x=0;x<pick[2];x++)requireValid(draft.reroll(s));
        requireValid(draft.draft(s,pick[1],pick[0]));
      }
      requireValid(league.startLeague(s));
      let ix=0;
      while(s.phase!=='result'){
        if(s.phase==='qualify')requireValid(league.beginPost(s));
        const decision=row.changes[ix];
        if(decision&&decision[0]===s.league.boxes.length){
          requireValid(a(decision,25)&&between(decision[1],-1,1)&&between(decision[2],-1,1));
          const order=decision.slice(5,14),rotation=decision.slice(14);
          requireValid(perm(order,E.batterSlots)&&perm(rotation,E.pitchingSlots));
          requireValid((decision[3]===-1||E.batterSlots.includes(decision[3]))&&(decision[4]===-1||E.pitchingSlots.includes(decision[4])));
          s.tactics={hit:decision[1],pen:decision[2]};s.focus=decision.slice(3,5);s.order=order;s.rotation=rotation;ix++;
        }
        requireValid(ix>0&&league.simulate(s,1));
      }
      requireValid(ix===row.changes.length&&JSON.stringify(s.decisions)===JSON.stringify(row.changes));
      if(y<p.seasons.length-1){
        requireValid(a(row.keep,2));league.openProtection(s);s.protect=row.keep.slice();requireValid(draftAt(y+2).nextYear(s));
      }
    }
    return capture(s);
  }
  return {week,span,proof,capture,ranked,small,compare,verify};
}
if(typeof module!=='undefined'&&module.exports)module.exports=DynastyRanking;
