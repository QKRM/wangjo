/* 왕조건설 · 클라이언트와 검증용 Node가 함께 쓰는 시뮬레이터 */
'use strict';
function DynastyEngine(data, rules=2) {
  const VERSION = 1;
  // The save format is stable. Only instantiate the first ruleset when an
  // earlier draft, finished season or leaderboard replay requires it.
  let firstEdition;
  const classic=()=>rules===1?api:(firstEdition??=DynastyEngine(data,1));
  const forSeason=s=>s.league&&!s.ratingsFrom?classic():api;
  const clubs = [
    ['KIA','KIA 타이거즈','광주'],['삼성','삼성 라이온즈','대구'],['LG','LG 트윈스','서울'],
    ['두산','두산 베어스','서울'],['KT','KT 위즈','수원'],['SSG','SSG 랜더스','인천'],
    ['롯데','롯데 자이언츠','부산'],['한화','한화 이글스','대전'],['NC','NC 다이노스','창원'],['키움','키움 히어로즈','서울']
  ];
  const slots = ['포수','1루수','2루수','3루수','유격수','좌익수','중견수','우익수','지명타자',
    '1선발','2선발','3선발','4선발','5선발','불펜 1','불펜 2','불펜 3','불펜 4','불펜 5','마무리'];
  const code = ['C','1B','2B','3B','SS','LF','CF','RF','DH','SP1','SP2','SP3','SP4','SP5','RP1','RP2','RP3','RP4','RP5','CP'];
  const position = {C:'포수','1B':'1루수','2B':'2루수','3B':'3루수',SS:'유격수',OF:'외야수',DH:'지명타자',SP:'선발',RP:'불펜',CP:'마무리',P:'투수'};
  const phases = {draft:'시즌 드래프트',ready:'개막 준비',league:'정규시즌',qualify:'포스트시즌',semi:'준결승',final:'한국시리즈',result:'시즌 결산',protect:'재계약'};
  const levels=['입문','일반','도전'];
  const range=(a,b)=>Array.from({length:b-a},(_,i)=>i+a);
  const times=(n,fn)=>Array.from({length:n},(_,i)=>fn(i));
  const batterSlots=range(0,9), pitchingSlots=range(9,20), allSlots=range(0,20);
  const clamp=(x,lo,hi)=>Math.min(hi,Math.max(lo,x));
  const tot=(a,f=x=>x)=>a.reduce((s,x)=>s+f(x),0);
  const rating=x=>clamp(Math.round(x),30,99);
  const avg=(a,f)=>a.length?tot(a,f)/a.length:0;
  const div=(a,b)=>b?a/b:0;
  const cycle=(a,i)=>a[(i%a.length+a.length)%a.length];
  function hash(...xs) {
    let x=0x811c9dc5;
    for(const v of xs) {
      const str=String(v);
      for(let i=0;i<str.length;i++) x=Math.imul(x^str.charCodeAt(i),16777619);
      x=Math.imul(x^255,16777619);
    }
    return x>>>0;
  }
  function random(seed){
    let x=seed|0;
    return ()=>{
      x=x+0x6D2B79F5|0;
      let t=Math.imul(x^x>>>15,1|x);
      t=t+Math.imul(t^t>>>7,61|t)^t;
      return ((t^t>>>14)>>>0)/4294967296;
    };
  }
  function shuffle(list,rng){
    const out=list.slice();
    for(let i=out.length-1;i>0;i--){
      const j=Math.floor(rng()*(i+1));
      [out[i],out[j]]=[out[j],out[i]];
    }
    return out;
  }
  const sample=(list,rng)=>list[Math.floor(rng()*list.length)];
  const key=(id,y,isP)=>2*(id*10000+y)+(isP?1:0);
  const records=[], byKey=new Map(), profiles=new Map(), bySlot=times(20,()=>[]), lg={};
  function addRecord(r){
    r.key=key(r.id,r.y,r.p);
    const [name,hand,path,draft]=data.people[r.id+(r.p?'p':'h')];
    Object.assign(r,{name,hand,path,draft});
    records.push(r);
    byKey.set(r.key,r);
    if(!profiles.has(r.id))profiles.set(r.id,[]);
    profiles.get(r.id).push(r);
    if(!lg[r.y]) lg[r.y]={b:blankLeague(),p:blankLeague()};
    const z=lg[r.y][r.p?'p':'b'];
    const n=r.p?r.bf:r.pa;
    z.n+=n; z.hit+=r.h-r.hr;z.hr+=r.hr;z.bb+=r.bb+r.hbp;z.k+=r.k;
    if(r.p){z.earned+=r.er;z.outs+=r.outs;}
    else{
      z.tb+=r.tb;z.ab+=r.ab;z.ob+=r.h+r.bb+r.hbp;z.obden+=r.ab+r.bb+r.hbp+r.sf;
      z.games=Math.max(z.games||0,r.g);z.sb=(z.sb||0)+r.sb;z.xbh=(z.xbh||0)+r.db+r.tr;
    }
  }
  function blankLeague(){return {n:0,hit:0,hr:0,bb:0,k:0,earned:0,outs:0,tb:0,ab:0,ob:0,obden:0};}
  for(const [id,y,team,pos,age,g,pa,ab,h,hr,rbi,sb,r,db,tr,bb,hbp,k,cs,sf,sh,tb,e,gdp,av,obp,slg,ops] of data.b){
    addRecord({id,y,team,pos,age,g,pa,ab,h,hr,rbi,sb,r,db,tr,bb,hbp,k,cs,sf,sh,tb,e,gdp,av,obp,slg,ops,p:false});
  }
  for(const [id,y,team,_,age,g,outs,era,w,l,sv,hld,k,bb,h,hr,hbp,r,er,bf,cg,sho] of data.p){
    const ipg=div(outs,3*g);
    const starter=ipg>=3 && (outs>=240||ipg>=4) || cg>=2&&outs>=150&&ipg>=2.7;
    const finisher=sv>=6&&sv>=hld;
    const pos=starter?'SP':finisher?'CP':'RP';
    addRecord({id,y,team,pos,age,g,outs,era,w,l,sv,hld,k,bb,h,hr,hbp,r,er,bf,cg,sho,starter,finisher,ipg,p:true});
  }
  const get=k=>byKey.get(k);
  // Use actual outs (including the last third of an inning), not appearances
  // or batters faced. A relief season and a starter season carry different loads.
  function workload(r){
    const games=lg[r.y].b.games;
    const target=r.p?(r.starter?games:Math.max(45,Math.round(games*.42))):Math.round(games*3.1);
    const fraction=clamp(r.p?r.outs/(target*3):r.pa/target,0,1);
    const weight=fraction*fraction*(2-fraction);
    return {target,weight};
  }
  for(const r of records) {
    const z=lg[r.y][r.p?'p':'b'];
    const n=r.p?r.bf:r.pa;
    const d=n/(n+(r.p?154:128));
    // Regress small samples toward that year's league. Deltas feed the plate-appearance engine.
    const effect=(count,kind,prior)=>clamp(Math.log((count+prior*z[kind]/z.n)/((n+prior)*z[kind]/z.n)),-1.25,1.12);
    r.q={hit:effect(r.h-r.hr,'hit',r.p?210:135),hr:effect(r.hr,'hr',r.p?250:125),
      bb:effect(r.bb+r.hbp,'bb',r.p?136:95),k:effect(r.k,'k',105)};
    const load=rules===1?null:workload(r),w=load?load.weight:1;
    r.load=load;
    // Blend event rates toward the season's league average and the overall
    // grade toward 60, the reserve baseline. Apply the same difference in play.
    r.loadCost=4*(1-w);
    const scaleEvents=()=>{if(w<1)for(const k of Object.keys(r.q))r.q[k]*=w;};
    if(r.p){
      r.valid=r.outs>=60 && r.era!==null;
      r.eligible=[...(r.starter?range(9,14):[]),...(!r.starter||r.sv+r.hld>=6?range(14,20):[])];
      r.relief=r.eligible.includes(14);
      r.whip=div(3*(r.bb+r.h),r.outs);
      const delta=d*(27*z.earned/z.outs-(r.era||0)/100);
      r.run=clamp(delta,-3.5,3.5)*w;
      r.rate=rating(64+6.3*delta+8*r.q.k-7*r.q.bb-5*r.q.hr-18*r.q.hit+Math.min(3,r.outs/175));
      scaleEvents();
      r.stam=rating(34+(r.ipg*8+r.outs/53)*(.7+.3*w));
      r.skills=[['구위',rating(65+32*r.q.k-20*r.q.hit)],['제구',rating(64-38*r.q.bb)],['피홈런 억제',rating(66-27*r.q.hr)],['체력',r.stam]];
    }else{
      r.valid=r.pa>=100 && r.pos!=='P' && r.ops!==null;
      r.eligible=r.pos==='OF'?[5,6,7,8]:r.pos==='DH'?[8]:[code.indexOf(r.pos),8];
      const diff=(div(r.h+r.bb+r.hbp,r.ab+r.bb+r.hbp+r.sf)+div(r.tb,r.ab))-(z.ob/z.obden+z.tb/z.ab);
      r.rate=rating(64+112*d*diff+Math.min(5,52*r.sb/(r.pa+80))+Math.min(3,r.pa/185));
      r.speed=clamp((r.sb+4)/(r.pa+118),0,.12);
      r.gap=clamp((r.db+r.tr+6)/(r.h-r.hr+31),.11,.37);
      scaleEvents();
      if(w<1){
        r.speed=w*r.speed+(1-w)*div(z.sb,z.n);
        r.gap=w*r.gap+(1-w)*div(z.xbh,z.hit);
      }
      r.skills=[['정확도',rating(64+70*r.q.hit-12*r.q.k)],['장타력',rating(66+26*r.q.hr+45*(r.gap-.21))],['선구안',rating(63+34*r.q.bb-5*r.q.k)],['주루',rating(46+485*r.speed)]];
    }
    if(w<1)r.rate=rating(60+(r.rate-60)*w);
    if(r.valid)for(const i of r.eligible)bySlot[i].push(r);
  }
  for(const a of profiles.values())a.sort((a,b)=>b.y-a.y||Number(a.p)-Number(b.p));
  for(const a of bySlot)a.sort((a,b)=>b.rate-a.rate||b.g-a.g||a.key-b.key);
  const archiveSort=(a,b)=>b.y-a.y||b.rate-a.rate;
  records.sort(archiveSort);
  function source(r){return 'https://www.koreabaseball.com/Record/'+data.urls[r.path]+'.aspx?playerId='+r.id;}
  function create({name,club=0,seed,level=1,manager='신인 단장'}={}){
    const clean=(x,n)=>String(x||'').replace(/[<>\u0000-\u001f]/g,'').trim().slice(0,n);
    const custom=clean(name,14);
    const names=[custom||clubs[club][0],...clubs.filter((_,i)=>i!==club).map(c=>c[0])];
    if(new Set(names).size!==10)throw Error('리그에 이미 있는 구단 이름입니다.');
    const st={v:VERSION,db:data.v,manager:clean(manager,12)||'신인 단장',seed:clean(seed||hash(Date.now(),Math.random()),22)||'1982',names,club,level,
      year:1,phase:'draft',roster:Array(20).fill(null),order:batterSlots.slice(),rotation:pitchingSlots.slice(),
      tactics:{hit:0,pen:0},focus:[-1,-1],streak:0,longest:0,titles:0,dynasties:0,history:[],yearLog:[],leaving:[],protect:[-1,-1]};
    startDraft(st);
    return st;
  }
  function startDraft(s){
    if(rules===2)s.draftFrom??=s.year;
    s.phase='draft';s.total=s.roster.filter(x=>!x).length;s.pick=0;s.refresh=s.year===1?3:1;
    s.seen=[];s.offers=[];s.spins=0;s.yearLog=[];s.league=null;s.decisions=[];
    makePack(s);
  }
  const roleOpen=(s,p)=>allSlots.filter(i=>!s.roster[i]&&(i>=9)===p);
  const currentP=s=>!roleOpen(s,false).length;
  const slotFit=(s,r)=>r.eligible.filter(i=>!s.roster[i]);
  const special=s=>s.year===1?[0,4,8,9,13,19].includes(s.pick):s.pick===0||s.pick===2;
  function makePack(s){
    if(s.phase!=='draft'||s.pick>=s.total)throw Error('지명이 종료되었습니다.');
    const rng=random(hash(s.seed,'draft',s.year,s.pick,s.spins));
    const open=roleOpen(s,currentP(s));
    const pools=s.draftFrom?bySlot:classic().bySlot;
    const taken=new Set(s.roster.filter(Boolean).map(x=>get(x.key).id).concat(s.leaving));
    const seen=new Set(s.seen), years=new Set(), names=new Set(), eras=new Set(), pack=[];
    const tiers=special(s)?[[0,.035],[.006,.11],[.05,.31],[.08,.6]]:[[.025,.25],[.04,.37],[.17,.64],[.13,1]];
    for(let j=0;j<4;j++){
      const [l,u]=tiers[j];
      let found;
      for(let t=0;t<180&&!found;t++){
        const slot=sample(open,rng);
        const pool=pools[slot];
        const idx=t<85?Math.floor((l+rng()*(u-l))*pool.length):Math.floor(rng()*pool.length);
        const r=pool[idx];
        if(!r||taken.has(r.id)||names.has(r.name)||years.has(r.y)||seen.has(r.key))continue;
        if(t<24&&eras.has(Math.floor(r.y/10))) continue;
        if(t<12&&slot===19&&!r.finisher) continue;
        found=r;
      }
      if(!found){
        const alternatives=pools[open[0]].filter(r=>!taken.has(r.id)&&!names.has(r.name)&&!years.has(r.y)&&!seen.has(r.key));
        found=sample(alternatives,rng);
      }
      if(!found)throw Error('지명 후보를 구성할 수 없습니다.');
      pack.push(found.key);taken.add(found.id);years.add(found.y);eras.add(Math.floor(found.y/10));names.add(found.name);
    }
    s.offers=shuffle(pack,rng);
    s.seen.push(...s.offers);
  }
  function reroll(s){
    if(s.phase!=='draft'||s.refresh<1)return false;
    s.spins++;s.refresh--;makePack(s);return true;
  }
  function defaultSlot(s,r){
    const fit=slotFit(s,r);
    if(r.finisher&&fit.includes(19))return 19;
    return fit[0];
  }
  function draft(s,k,slot){
    if(s.phase!=='draft'||!s.offers.includes(k)||!slotFit(s,get(k)).includes(slot))return false;
    const r=get(k);
    if(s.roster.some(m=>m&&get(m.key).id===r.id))return false;
    s.roster[slot]={key:k,since:s.year};
    s.yearLog.push([slot,k,s.spins]);s.pick++;s.spins=0;
    if(s.pick===s.total){
      s.phase='ready';s.offers=[];s.seen=[];s.leaving=[];autoArrange(s);s.focus=[-1,-1];
    }else makePack(s);
    return true;
  }
  function autoPick(s){
    if(s.phase!=='draft')return;
    const top=s.offers.map(get).sort((a,b)=>b.rate-a.rate||b.g-a.g)[0];
    return draft(s,top.key,defaultSlot(s,top));
  }
  function autoDraft(s){while(s.phase==='draft')if(!autoPick(s))throw Error('자동 지명 실패');}

  function growth(r,years){
    const a=r.age||28;
    let v=0;
    for(let i=0;i<Math.min(years,30);i++){
      const age=a+i;
      v+=age<=22?3:age<=25?2:age<=27?1:age<=30?0:age<=33?-1:age<=35?-2:-3;
    }
    return clamp(v,-18,10);
  }
  function player(s,i){
    const m=s.roster[i];return m?get(m.key):null;
  }
  function bonus(s,i){
    const m=s.roster[i];if(!m)return 0;
    return growth(get(m.key),s.year-m.since)+(s.focus.includes(i)?3:0);
  }
  function rolePenalty(r,slot){
    if(slot<9||r.eligible.includes(slot))return 0;
    return slot<14?13:5;
  }
  function fieldSlot(s,i){return i<9?i:9+s.rotation.indexOf(i);}
  function value(s,i){
    const r=player(s,i);return r?rating(r.rate+bonus(s,i)-rolePenalty(r,fieldSlot(s,i))):0;
  }
  function bestOrder(ros,score){
    let left=batterSlots.slice();
    const result=Array(9);
    for(const idx of [1,3,0,2,4,5,6,7,8]){
      const calc=i=>{
        const r=get(ros[i].key);
        if(idx===0)return score(i)+r.speed*125+12*r.q.bb-4*r.q.hr;
        if(idx===3||idx===4)return score(i)+r.q.hr*10;
        if(idx===1)return score(i)+5*r.q.bb;
        return score(i);
      };
      left.sort((a,b)=>calc(b)-calc(a));
      result[idx]=left.shift();
    }
    return result;
  }
  function autoArrange(s){
    if(s.roster.some(m=>!m))return;
    const score=i=>player(s,i).rate+bonus(s,i);
    s.order=bestOrder(s.roster,score);
    const sp=range(9,14).sort((a,b)=>score(b)-score(a));
    const pen=range(14,20).sort((a,b)=>score(b)+Math.min(5,player(s,b).sv*.16)-score(a)-Math.min(5,player(s,a).sv*.16));
    const closer=pen.shift();
    pen.sort((a,b)=>score(b)-score(a));
    s.rotation=[...sp,...pen,closer];
  }
  function swap(s,area,from,to){
    if(!['order','rotation'].includes(area)||!Number.isInteger(from)||!Number.isInteger(to))return;
    const a=s[area];
    if(from<0||from>=a.length||to<0||to>=a.length||from===to)return;
    [a[from],a[to]]=[a[to],a[from]];
  }
  const contractB=[1,4,7,2,5,8,0,3,6], contractP=[10,13,16,11,14,17,12,15,18,9,19];
  function expiring(y){
    const pick=(a)=>times(3,i=>cycle(a,3*(y-1)+i));
    return [...pick(contractB),...pick(contractP)];
  }
  function nextExpiry(y,i){
    let x=y;while(!expiring(x).includes(i))x++;return x;
  }
  function nextYear(s){
    if(s.phase!=='protect')return false;
    const exp=expiring(s.year);
    if(!exp.slice(0,3).includes(s.protect[0])||!exp.slice(3).includes(s.protect[1]))return false;
    const out=exp.filter(i=>!s.protect.includes(i));
    s.history[s.history.length-1].kept=s.protect.map(i=>s.roster[i].key);
    s.history[s.history.length-1].proof.keep=s.protect.slice();
    s.leaving=out.map(i=>player(s,i).id);
    for(const i of out)s.roster[i]=null;
    s.focus=[-1,-1];s.protect=[-1,-1];s.year++;
    startDraft(s);return true;
  }
  function emptyStanding(){return {w:0,l:0,d:0,rs:0,ra:0,last:'',home:0};}
  function split(st){return div(st.w,st.w+st.l);}
  function ranks(s){
    const a=s.league.table;
    return range(0,10).sort((i,j)=>split(a[j])-split(a[i])||((a[j].rs-a[j].ra)-(a[i].rs-a[i].ra))||a[j].rs-a[i].rs||hash(s.seed,s.year,'order',i)-hash(s.seed,s.year,'order',j));
  }
  function calendar(seed,y){
    const rng=random(hash(seed,y,'fixtures'));
    let circle=[0,...shuffle(range(1,10),rng)];
    const rounds=[];
    for(let r=0;r<9;r++){
      const pairs=[];
      for(let j=0;j<5;j++){
        const pair=[circle[j],circle[9-j]];
        pairs.push((r+j)%2?pair:pair.reverse());
      }
      rounds.push(pairs);
      circle=[circle[0],circle[9],...circle.slice(1,9)];
    }
    // 16 meetings per pair. Three-game series on alternating home fields, then one each.
    const days=[];
    for(const [rep,flip] of [[3,0],[3,1],[3,0],[3,1],[2,0],[2,1]]){
      for(const round of shuffle(rounds,rng)){
        for(let j=0;j<rep;j++)days.push(round.map(pair=>flip?pair.slice().reverse():pair.slice()));
      }
    }
    return days;
  }
  function rivals(s){
    const rng=random(hash(s.seed,s.year,'teams'));
    const used=new Set(s.roster.map(m=>get(m.key).id));
    const strength=shuffle([.46,.6,.76,.9,1,1.12,1.3,1.47,1.7],rng);
    const teams=[null];
    for(let team=1;team<=9;team++){
      const squad=[];
      const bias=[2.45,1,.46][s.level]*strength[team-1];
      for(let i=0;i<20;i++){
        const candidates=bySlot[i];
        let r;
        for(let attempt=0;attempt<120;attempt++){
          const u=rng();
          const portion=attempt>50?u:clamp(.003+Math.pow(u,1.42)*.252*bias,0,.99);
          r=candidates[Math.floor(candidates.length*portion)];
          if(used.has(r.id))continue;
          if(i===19&&attempt<15&&!r.finisher)continue;
          if(i===8&&attempt<5&&r.pos!=='DH')continue;
          break;
        }
        if(!r||used.has(r.id))r=candidates.find(x=>!used.has(x.id));
        used.add(r.id);
        squad.push({key:r.key,since:s.year});
      }
      const score=i=>get(squad[i].key).rate;
      teams.push({roster:squad,order:bestOrder(squad,score),rotation:[...range(9,14).sort((a,b)=>score(b)-score(a)),...range(14,19).sort((a,b)=>score(b)-score(a)),19],tactics:{hit:0,pen:0}});
    }
    return teams;
  }
  function teamAt(s,t){return t===0?s:s.league.teams[t];}
  function athlete(s,t,i){return get(teamAt(s,t).roster[i].key);}
  const B_FIELDS=['g','pa','ab','h','hr','rbi','r','sb','bb','k','db','tr','cs','sf'];
  const P_FIELDS=['g','gs','outs','w','l','sv','hld','k','bb','h','hr','er','bf','qs'];
  function zero(i){return Object.fromEntries((i<9?B_FIELDS:P_FIELDS).map(k=>[k,0]));}
  const zeros=()=>times(20,zero);
  function startLeague(s){
    if(s.phase!=='ready'||s.roster.some(v=>!v))return false;
    if(rules===2)s.ratingsFrom??=s.year;
    s.league={teams:rivals(s),days:calendar(s.seed,s.year),day:0,table:times(10,emptyStanding),games:[],boxes:[],stats:times(10,zeros),
      fatigue:times(10,()=>Array(20).fill(0)),ps:null,champion:null,rank:0,exit:'',awards:[]};
    s.phase='league';return true;
  }
  function pitchIndex(team,game,post=false){
    return team.rotation[game%(post?4:5)];
  }
  function possibleMatch(s){
    const l=s.league;
    if(s.phase==='league')return {pair:l.days[l.day][0],index:l.day,post:false};
    if(['semi','final'].includes(s.phase)){
      const series=l.ps.series.find(x=>x.teams.includes(0)&&x.winner===null);
      if(series)return {pair:pairFor(series),index:series.games.length,post:true};
    }
    return null;
  }
  function matchTeam(s,t,num,post){
    const team=teamAt(s,t);
    const arr=team.roster.map(m=>get(m.key));
    const extra=allSlots.map(i=>t===0?bonus(s,i)-rolePenalty(arr[i],fieldSlot(s,i)):0);
    const sp=pitchIndex(team,num,post);
    const fatigue=s.league.fatigue[t];
    const pen=team.rotation.slice(5);
    const st=arr[sp];
    const cap=clamp(Math.round(15+(st.stam-74)/6+team.tactics.pen*2.7+extra[sp]/4),8,24);
    return {id:t,arr,extra,order:team.order.slice(),pen,sp,cap,arm:sp,bat:0,score:0,hits:0,walks:0,
      used:[],fatigue,tactics:team.tactics,line:[],box:zeros(),saves:[],leadArm:sp};
  }
  function addPitcher(side,i,lead){
    side.arm=i;
    side.used.push(i);
    const ps=side.box[i];
    ps.g=1;ps.gs=+(i===side.sp);
    if(i!==side.sp&&lead>0&&lead<=3)side.saves.push(i);
  }
  function changePitcher(side,inning,lead,rng,beforeInning){
    const arm=side.arm, ps=side.box[arm], starter=arm===side.sp;
    const early=side.tactics.pen<0;
    let swap=false;
    if(starter){
      const runs=ps.er;
      swap=ps.outs>=side.cap+(beforeInning?0:2) || runs>=7 || (runs>=5&&ps.outs>=9) ||
        (beforeInning&&inning>=7&&runs>=3) || (beforeInning&&inning>=9);
    }else{
      swap=ps.outs>=4||ps.er>=4||(beforeInning&&ps.outs>0&&
        (inning>=8||ps.outs>=3||early||side.fatigue[arm]>32));
    }
    if(!swap)return;
    const options=side.pen.filter(i=>!side.used.includes(i));
    if(!options.length)return;
    const closer=side.pen[5];
    const saveTime=inning>=9&&lead>=0&&lead<=3;
    const tight=Math.abs(lead)<=3;
    const scores=options.map(i=>{
      const order=side.pen.indexOf(i);
      const weight=i===closer?(saveTime?30:inning<9?-23:-3):(tight&&inning>=7?9-order*3:order*2);
      return [i,weight+side.arr[i].rate*.32+side.extra[i]*.5-side.fatigue[i]*.45+rng()*4];
    });
    scores.sort((a,b)=>b[1]-a[1]);
    addPitcher(side,scores[0][0],lead);
  }
  function atBat(rng,b,p,boost,drain,tactic,home){
    const x=b.q,z=p.q;
    const d=(boost-b.loadCost)*.012+(drain+p.loadCost)*.011-p.run*.022+(home?.009:0);
    const power=tactic===1,run=tactic===-1;
    const bb=clamp(.090*Math.exp(.68*x.bb+.64*z.bb+d*.58),.028,.204);
    const hr=clamp(.0265*Math.exp(.78*x.hr+.64*z.hr+d*1.55)*(power?1.19:run?.93:1),.001,.095);
    const so=clamp(.182*Math.exp(.71*x.k+.68*z.k-d*.52)*(power?1.095:run?.945:1),.045,.402);
    const hit=clamp(.209*Math.exp(.79*x.hit+.82*z.hit+d*.54-.115*(z.k+x.k))*(power?.962:1),.105,.339);
    const u=rng();
    if(u<bb)return 'bb';
    if(u<bb+hr)return 'hr';
    if(u<bb+hr+hit){
      if(rng()>=b.gap)return 'h';
      return rng()<(b.tr+1)/(b.db+b.tr+14)?'tr':'db';
    }
    return u<bb+hr+hit+so?'k':'out';
  }

  const playLabel={bb:'볼넷',hr:'홈런',db:'2루타',tr:'3루타',h:'안타',k:'삼진',out:'범타',dp:'병살타',sf:'희생플라이',sb:'도루',cs:'도루 실패'};
  function match(s,pair,num,tag){
    const post=tag!=='L';
    const rng=random(hash(s.seed,'game',s.year,tag,num,...pair));
    const sides=pair.map(t=>matchTeam(s,t,num,post));
    const plays=[];
    let decision=null;
    for(const side of sides){
      for(let i=9;i<20;i++)side.fatigue[i]=Math.max(0,side.fatigue[i]-(post?31:25));
      for(let i=0;i<9;i++)side.box[i].g=1;
      addPitcher(side,side.sp,0);
    }
    const scoreboard=()=>[sides[0].score,sides[1].score];
    const homeAhead=()=>sides[1].score>sides[0].score;
    function half(inning,a){
      const o=sides[a], d=sides[1-a];
      const before=o.score;
      let outs=0,bases=[null,null,null],count=0;
      const walkOff=()=>a===1&&inning>=9&&homeAhead();
      const saveTrace=(i,p,ev,runs)=>{
        if(runs>0&&pair.includes(0))plays.push([inning,a,i,p,ev,runs,...scoreboard()]);
      };
      while(outs<3&&!walkOff()){
        changePitcher(d,inning,d.score-o.score,rng,count===0);
        const arm=d.arm, ps=d.box[arm], p=d.arr[arm];
        const i=o.order[o.bat%9], batter=o.arr[i], bs=o.box[i], runner={i,p:arm};
        if(bases[0]&&!bases[1]&&Math.abs(o.score-d.score)<=5){
          const guy=bases[0], speed=o.arr[guy.i].speed;
          const chance=clamp((speed-.01)*(o.tactics.hit===-1?7.1:o.tactics.hit===1?2.6:4.2),.008,.57);
          if(rng()<chance){
            bases[0]=null;
            if(rng()<clamp(.595+speed*2.9,.55,.89)){
              bases[1]=guy;o.box[guy.i].sb++;saveTrace(guy.i,arm,'sb',0);
            }else{
              o.box[guy.i].cs++;ps.outs++;outs++;saveTrace(guy.i,arm,'cs',0);
              if(outs===3)break;
            }
          }
        }
        o.bat++;count++;ps.bf++;bs.pa++;
        const drain=(d.fatigue[arm]*.11+Math.max(0,ps.outs-(arm===d.sp?14:3))*.86)-d.extra[arm];
        let ev=atBat(rng,batter,p,o.extra[i],drain,o.tactics.hit,a===1);
        let runs=0;
        const score=guy=>{
          if(!guy||walkOff()&&ev!=='hr')return;
          o.score++;runs++;
          o.box[guy.i].r++;d.box[guy.p].er++;
          if(o.score===d.score){decision=null;d.saves.length=0;}
          if(o.score===d.score+1)decision=[a,o.arm,guy.p];
        };
        const [first,second,third]=bases;
        if(ev==='bb'){
          bs.bb++;ps.bb++;o.walks++;
          if(first){
            if(second){if(third)score(third);bases[2]=second;}
            bases[1]=first;
          }
          bases[0]=runner;
        }else{
          bs.ab++;
          if(['hr','db','tr','h'].includes(ev)){
            bs.h++;ps.h++;o.hits++;
            if(ev!=='h')bs[ev]++;
            bases=[null,null,null];
            if(third)score(third);
            if(ev==='hr'){
              ps.hr++;score(second);score(first);score(runner);
            }else if(ev==='tr'){
              score(second);score(first);bases[2]=runner;
            }else if(ev==='db'){
              score(second);
              if(first){
                if(rng()<.37+o.arr[first.i].speed*2+(outs===2?.14:0))score(first);
                else bases[2]=first;
              }
              bases[1]=runner;
            }else{
              if(second){
                if(rng()<.55+o.arr[second.i].speed*2.2+(outs===2?.15:0))score(second);
                else bases[2]=second;
              }
              if(first){
                if(!bases[2]&&rng()<.24+o.arr[first.i].speed*1.8)bases[2]=first;
                else bases[1]=first;
              }
              bases[0]=runner;
            }
          }else{
            outs++;ps.outs++;
            if(ev==='k'){ps.k++;bs.k++;}
            else if(outs<3&&first&&rng()<.23-batter.speed*.48){
              ev='dp';bases[0]=null;outs++;ps.outs++;
            }else if(outs<3&&third&&rng()<.39){
              ev='sf';bs.sf++;bs.ab--;score(third);bases[2]=null;
            }else if(outs<3&&!third&&second&&rng()<.22){
              bases[2]=second;bases[1]=null;
            }
          }
        }
        bs.rbi+=runs;saveTrace(i,arm,ev,runs);
      }
      o.line.push(o.score-before);
    }
    let inning=0;
    do{
      inning++;
      half(inning,0);
      if(inning>=9&&homeAhead())sides[1].line.push(null);
      else half(inning,1);
    }while(inning<9||sides[0].score===sides[1].score&&(post||inning<12));
    const winner=!decision?-1:decision[0];
    let winning=-1,losing=-1,save=-1;
    if(winner!==-1){
      const w=sides[winner],l=sides[1-winner];
      winning=decision[1];losing=decision[2];
      if(winning===w.sp&&w.box[winning].outs<15&&w.used.length>1){
        winning=w.used.slice(1).sort((a,b)=>(w.box[b].outs-3*w.box[b].er)-(w.box[a].outs-3*w.box[a].er))[0];
      }
      w.box[winning].w++;l.box[losing].l++;
      if(w.arm!==winning&&w.arm!==w.sp&&w.box[w.arm].outs>0&&(w.saves.includes(w.arm)||w.box[w.arm].outs>=9)){
        save=w.arm;w.box[save].sv++;
      }
      for(const i of w.saves)if(i!==winning&&i!==save&&i!==w.arm&&w.box[i].outs>0)w.box[i].hld++;
    }
    for(const side of sides){
      if(side.box[side.sp].outs>=18&&side.box[side.sp].er<=3)side.box[side.sp].qs++;
      for(const i of side.used){
        const ps=side.box[i];
        side.fatigue[i]=Math.min(130,side.fatigue[i]+Math.round(ps.bf*2+ps.outs*6+(i===side.sp?0:10)));
      }
      const accum=(post?s.league.ps.stats:s.league.stats)[side.id];
      for(let i=0;i<20;i++)if(side.box[i].g)
        for(const field of i<9?B_FIELDS:P_FIELDS)accum[i][field]+=side.box[i][field];
    }
    const result={pair,score:scoreboard(),win:winner<0?-1:pair[winner]};
    if(pair.includes(0)){
      const box={
        ...result,tag,num,inning,plays,decision:[winning,losing,save],
        line:sides.map(side=>side.line),hits:sides.map(side=>side.hits),walks:sides.map(side=>side.walks),
        bat:sides.map(side=>side.order.map(i=>[i,...B_FIELDS.map(k=>side.box[i][k])])),
        pit:sides.map(side=>side.used.map(i=>[i,...P_FIELDS.map(k=>side.box[i][k])])),
      };
      result.box=s.league.boxes.push(box)-1;
    }
    return result;
  }
  function outcome(game,t=0){return game.win===-1?'무':game.win===t?'승':'패';}
  function day(s){
    const l=s.league, d=l.day;
    const games=l.days[d].map(pair=>{
      const game=match(s,pair,d,'L');
      for(let a=0;a<2;a++){
        const t=pair[a], v=l.table[t];
        const out=outcome(game,t);
        v[out==='승'?'w':out==='패'?'l':'d']++;
        v.rs+=game.score[a];v.ra+=game.score[1-a];v.home+=a;
        v.last=(v.last+out).slice(-10);
      }
      return game;
    });
    l.games.push(games);
    l.day++;
    if(l.day===144){
      const order=ranks(s);l.rank=order.indexOf(0)+1;
      l.ps={stats:times(10,zeros),series:[newSeries(order[0],order[3],3),newSeries(order[1],order[2],3)]};
      if(l.rank<=4)s.phase='qualify';
      else{
        l.exit='정규시즌 탈락';
        s.phase='semi';finishOtherGames(s);
      }
    }
    return games[0];
  }
  function newSeries(a,b,target){return {teams:[a,b],target,wins:[0,0],games:[],winner:null};}
  function pairFor(x){
    const home=(x.target===3?[0,0,1,1,0]:[0,0,1,1,1,0,0])[x.games.length];
    return [x.teams[1-home],x.teams[home]];
  }
  function beginPost(s){
    if(s.phase!=='qualify')return false;
    s.phase='semi';s.league.fatigue=times(10,()=>Array(20).fill(0));return true;
  }
  function playSeries(s,x){
    const game=match(s,pairFor(x),x.games.length,x.target===3?'S':'F');
    x.games.push(game);
    x.wins[x.teams.indexOf(game.win)]++;
    if(x.wins.includes(x.target))x.winner=game.win;
    return game;
  }
  function postseasonDay(s){
    const l=s.league, semis=s.phase==='semi';
    let mine;
    for(const x of l.ps.series){
      if(x.winner!==null)continue;
      const own=x.teams.includes(0);
      const result=playSeries(s,x);
      if(own)mine=result;
    }
    const user=l.ps.series.find(x=>x.teams.includes(0)&&x.target===(semis?3:4));
    if(!user||user.winner!==null){
      for(const x of l.ps.series)while(x.winner===null)playSeries(s,x);
      if(semis){
        const order=ranks(s);
        const finalists=l.ps.series.map(x=>x.winner).sort((a,b)=>order.indexOf(a)-order.indexOf(b));
        l.ps.series.push(newSeries(...finalists,4));
        if(user&&user.winner!==0)l.exit='준결승 탈락';
        s.phase='final';l.fatigue=times(10,()=>Array(20).fill(0));
      }else{
        l.champion=l.ps.series[2].winner;
        if(user)l.exit=l.champion===0?'한국시리즈 우승':'준우승';
        finish(s);
      }
    }
    return mine;
  }
  function finishOtherGames(s){
    while(['semi','final'].includes(s.phase)&&!possibleMatch(s))postseasonDay(s);
  }
  function recordDecision(s){
    if(!possibleMatch(s))return;
    const settings=[s.tactics.hit,s.tactics.pen,...s.focus,...s.order,...s.rotation];
    const prev=s.decisions.at(-1);
    if(!prev||settings.some((item,i)=>prev[i+1]!==item))s.decisions.push([s.league.boxes.length,...settings]);
  }
  function simulate(s,count=1){
    recordDecision(s);
    let latest=null;
    if(s.phase==='league'){
      for(let j=0;j<count&&s.phase==='league';j++)latest=day(s);
    }else if(['semi','final'].includes(s.phase)){
      const was=s.phase;
      for(let j=0;j<count&&s.phase===was;j++){
        latest=postseasonDay(s);finishOtherGames(s);
      }
    }
    return latest;
  }
  // Finish a whole season, including any older save made between games.
  function runSeason(s){
    if(!['ready','league','qualify','semi','final'].includes(s.phase))return false;
    if(forSeason(s)!==api)return classic().runSeason(s);
    if(s.phase==='ready'&&!startLeague(s))return false;
    if(s.phase==='league')simulate(s,144);
    if(s.phase==='qualify')beginPost(s);
    if(s.phase==='semi')simulate(s,5);
    if(s.phase==='final')simulate(s,7);
    return s.phase==='result';
  }
  // Yield actual standings every six games. The iterator only advances a
  // private copy of the club. runSeason can finish the rest at any boundary.
  function* seasonFrames(s){
    const sim=forSeason(s);
    if(s.phase==='ready'&&!sim.startLeague(s))throw Error('개막 준비를 확인하세요.');
    const l=s.league;
    while(s.phase==='league'){
      sim.simulate(s,Math.min(6,144-l.day));
      const {w,d,l:losses}=l.table[0];
      yield {stage:'league',day:l.day,rank:sim.ranks(s).indexOf(0)+1,w,l:losses,d};
    }
    if(s.phase==='qualify')sim.beginPost(s);
    while(s.phase==='semi'||s.phase==='final'){
      const stage=s.phase,series=l.ps.series.find(x=>x.teams.includes(0)&&x.winner===null);
      if(!series)throw Error('시리즈 대진을 확인하세요.');
      const user=series.teams.indexOf(0);
      sim.simulate(s,1);
      yield {stage,opponent:series.teams[1-user],target:series.target,
        own:series.wins[user],other:series.wins[1-user],winner:series.winner,
        games:series.games.map(g=>g.win===0)};
    }
    if(s.phase!=='result')throw Error('진행할 수 없는 시즌입니다.');
  }
  function batterStat(a){
    const obp=div(a.h+a.bb,a.ab+a.bb+a.sf),slg=div(a.h+a.db+2*a.tr+3*a.hr,a.ab);
    return {...a,avg:div(a.h,a.ab),obp,slg,ops:obp+slg};
  }
  function pitcherStat(a){return {...a,era:div(27*a.er,a.outs),whip:div(3*(a.bb+a.h),a.outs)};}
  function leaders(s,stat,scope='league',post=false){
    const src=post?s.league.ps.stats:s.league.stats;
    const batter=['avg','ops','hr','rbi','h','sb','r','obp','slg'].includes(stat);
    const low=['era','whip'].includes(stat);
    const rows=[];
    for(let t=0;t<(scope==='club'?1:10);t++){
      for(const i of batter?batterSlots:pitchingSlots){
        const v=src[t][i]; if(!v.g)continue;
        if(scope!=='club'&&!post&&(low&&v.outs<s.league.day*3||['avg','ops','obp','slg'].includes(stat)&&v.pa<s.league.day*3.1))continue;
        if((low&&!v.outs)||(batter&&!v.ab))continue;
        const a=batter?batterStat(v):pitcherStat(v);
        rows.push({t,i,player:athlete(s,t,i),v:a});
      }
    }
    return rows.sort((a,b)=>(low?1:-1)*(a.v[stat]-b.v[stat])||(b.v.pa||b.v.outs)-(a.v.pa||a.v.outs));
  }
  function power(s){
    const hit=avg(batterSlots,i=>value(s,i)), sp=avg(s.rotation.slice(0,5),i=>value(s,i));
    const pen=avg(s.rotation.slice(5),i=>value(s,i));
    return Math.round((hit*.45+sp*.35+pen*.2)*10)/10;
  }
  function finish(s){
    const l=s.league, win=l.champion===0, v=l.table[0], old=s.streak;
    s.streak=win?s.streak+1:0;
    s.longest=Math.max(s.longest,s.streak);
    if(win)s.titles++;
    if(s.streak===3)s.dynasties++;
    l.awards=['avg','hr','rbi','sb','era','w','k','sv'].map(k=>{
      const top=leaders(s,k)[0];return top?[k,top.t,top.player.key,top.v[k]]:null;
    }).filter(Boolean);
    const bestH=leaders(s,'ops','club')[0],bestP=leaders(s,'k','club')[0];
    const series=l.ps.series.map(x=>({teams:x.teams,wins:x.wins,winner:x.winner}));
    s.history.push({year:s.year,w:v.w,l:v.l,d:v.d,rs:v.rs,ra:v.ra,rank:l.rank,champion:l.champion,exit:l.exit,
      streak:s.streak,before:old,series,awards:l.awards,stars:[bestH.player.key,bestP.player.key],roster:s.roster.map(m=>m.key),
      power:power(s),order:s.order.slice(),rotation:s.rotation.slice(),strengths:allSlots.map(i=>value(s,i)),stats:l.stats[0],
      proof:{picks:s.yearLog,changes:s.decisions}});
    s.phase='result';
  }
  function openProtection(s){
    if(s.phase!=='result')return;
    s.phase='protect';s.protect=[-1,-1];
  }
  function autoProtect(s){
    const slots=expiring(s.year);
    const future=i=>player(s,i).rate+growth(player(s,i),s.year+1-s.roster[i].since);
    s.protect=[slots.slice(0,3),slots.slice(3)].map(a=>a.sort((i,j)=>future(j)-future(i))[0]);
  }

  function check(s){
    const req=test=>{if(!test)throw Error('저장 파일의 형식이나 선수 정보가 맞지 않습니다.');};
    const num=(x,max=1000000)=>Number.isInteger(x)&&x>=0&&x<=max;
    const array=(a,n)=>Array.isArray(a)&&a.length===n;
    const perm=(a,b)=>array(a,b.length)&&new Set(a).size===a.length&&b.every(i=>a.includes(i));
    const text=(x,limit)=>typeof x==='string'&&x.length>0&&x.length<=limit&&!/[<>\u0000-\u001f]/.test(x);
    const members=(ros,allow)=>array(ros,20)&&ros.every((m,i)=>m===null?allow:get(m.key)?.valid&&get(m.key).eligible.includes(i)&&num(m.since,s.year)&&m.since>0)&&
      new Set(ros.filter(Boolean).map(m=>get(m.key).id)).size===ros.filter(Boolean).length;
    const order=t=>perm(t.order,batterSlots)&&perm(t.rotation,pitchingSlots);
    req(s&&s.v===VERSION&&s.db===data.v&&Object.hasOwn(phases,s.phase));
    req(array(s.names,10)&&s.names.every(x=>text(x,14))&&new Set(s.names).size===10&&num(s.club,9)&&num(s.level,2)&&text(s.seed,22));
    req(num(s.year,100000)&&s.year>=1&&members(s.roster,s.phase==='draft')&&order(s)&&text(s.manager,12)&&Array.isArray(s.decisions));
    for(const from of [s.draftFrom,s.ratingsFrom])if(from!==undefined)req(num(from,s.year)&&from>=1);
    if(s.ratingsFrom)req((s.draftFrom||s.year+1)-s.ratingsFrom===0||(s.draftFrom||s.year+1)-s.ratingsFrom===1);
    req([s.streak,s.longest,s.titles,s.dynasties].every(x=>num(x,s.year))&&s.longest>=s.streak&&s.titles>=s.longest);
    req(array(s.focus,2)&&array(s.protect,2)&&s.focus.every((i,k)=>i===-1||(k?pitchingSlots:batterSlots).includes(i)));
    req([-1,0,1].includes(s.tactics.hit)&&[-1,0,1].includes(s.tactics.pen));
    req(array(s.history,s.year-(['protect','result'].includes(s.phase)?0:1)));
    let seq=0,wins=0,long=0,cycles=0;
    s.history.forEach((h,x)=>{
      req(h.year===x+1&&num(h.champion,9)&&num(h.rank,10)&&h.rank>0&&h.w+h.l+h.d===144);
      req(array(h.roster,20)&&h.roster.every(k=>get(k))&&array(h.stars,2)&&h.stars.every(k=>get(k))&&text(h.exit,30));
      req(order(h)&&array(h.strengths,20)&&array(h.stats,20)&&h.proof&&Array.isArray(h.proof.picks)&&Array.isArray(h.proof.changes));
      if(h.champion===0){seq++;wins++;}else seq=0;
      if(seq===3)cycles++;long=Math.max(seq,long);req(h.streak===seq);
    });
    req(seq===s.streak&&long===s.longest&&wins===s.titles&&cycles===s.dynasties);
    req(num(s.pick,20)&&s.total===(s.year===1?20:4)&&s.total-s.pick===s.roster.filter(x=>!x).length);
    req(array(s.yearLog,s.pick)&&s.yearLog.every(([i,k])=>s.roster[i]?.key===k));
    if(s.phase==='draft'){
      req(array(s.offers,4)&&s.offers.every(k=>get(k)?.valid&&slotFit(s,get(k)).length&&get(k).p===currentP(s)&&!s.roster.some(m=>m&&get(m.key).id===get(k).id)));
      req(new Set(s.offers.map(k=>get(k).y)).size===4&&new Set(s.offers.map(k=>get(k).id)).size===4);
      req(Array.isArray(s.seen)&&s.seen.length<=92&&Array.isArray(s.leaving)&&s.leaving.length<=4&&num(s.spins,3)&&num(s.refresh,3));
    }
    if(['ready','draft'].includes(s.phase)){req(!s.league);return s;}
    const l=s.league;
    req(l&&array(l.teams,10)&&l.teams.slice(1).every(t=>members(t.roster,false)&&order(t)));
    req(num(l.day,144)&&array(l.days,144)&&l.days.every(row=>array(row,5)&&perm(row.flat(),range(0,10))&&row[0].includes(0)));
    req(array(l.table,10)&&l.table.every(x=>x.w+x.l+x.d===l.day&&typeof x.last==='string')&&array(l.games,l.day));
    const stats=z=>array(z,10)&&z.every(a=>array(a,20)&&a.every((q,i)=>(i<9?B_FIELDS:P_FIELDS).every(k=>num(q[k]))));
    req(stats(l.stats)&&array(l.fatigue,10)&&l.fatigue.every(a=>array(a,20)&&a.every(x=>num(x,130))));
    req(Array.isArray(l.boxes)&&l.boxes.length>=l.day&&l.boxes.length<=156);
    req(l.boxes.every(b=>array(b.pair,2)&&b.pair.includes(0)&&b.pair.every(x=>num(x,9))&&array(b.score,2)&&array(b.line,2)&&array(b.pit,2)&&array(b.bat,2)&&Array.isArray(b.plays)));
    if(s.phase==='league')req(l.day<144);
    else req(l.day===144&&l.ps&&stats(l.ps.stats)&&Array.isArray(l.ps.series)&&l.ps.series.length>=2&&l.ps.series.length<=3);
    if(['semi','final'].includes(s.phase))req(possibleMatch(s));
    if(['protect','result'].includes(s.phase))req(num(l.champion,9)&&l.champion===s.history[s.year-1].champion);
    return s;
  }
  function serialize(s){
    const raw=JSON.stringify(s);
    return JSON.stringify({game:'왕조건설',schema:VERSION,checksum:hash(raw),state:s});
  }
  function read(raw){
    if(typeof raw!=='string'||raw.length>8e6)throw Error('저장 파일 크기를 확인해 주세요.');
    const d=JSON.parse(raw,(k,v)=>{
      if(['__proto__','prototype','constructor'].includes(k)||typeof v==='string'&&/[<>]/.test(v))throw Error('사용할 수 없는 저장 파일입니다.');
      return v;
    });
    if(d.game!=='왕조건설'||d.schema!==VERSION||d.checksum!==hash(JSON.stringify(d.state)))throw Error('왕조건설 저장 파일이 아니거나 내용이 변경되었습니다.');
    return check(d.state);
  }
  const api={VERSION,rules,classic,forSeason,data,clubs,slots,code,position,phases,levels,batterSlots,pitchingSlots,allSlots,records,get,profiles,bySlot,lg,source,playLabel,
    range,clamp,hash,random,div,avg,tot,create,makePack,reroll,special,slotFit,currentP,roleOpen,defaultSlot,draft,autoPick,autoDraft,
    player,growth,bonus,value,fieldSlot,rolePenalty,swap,autoArrange,expiring,nextExpiry,startLeague,calendar,ranks,split,teamAt,athlete,
    possibleMatch,pitchIndex,outcome,simulate,runSeason,seasonFrames,beginPost,leaders,batterStat,pitcherStat,openProtection,autoProtect,nextYear,
    B_FIELDS,P_FIELDS,power,check,serialize,read};
  return api;
}
if(typeof module!=='undefined'&&module.exports)module.exports=DynastyEngine;
