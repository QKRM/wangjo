/* Read an Issues list once, then verify selected weeks and tiers in a worker.
   This module has no write access to any repository. */
'use strict';
function DynastyPublicBoard(E,R,G,repo,{reader,verify}={}){
  const completed=new Map(),snapshots=new Map(),replays=new Map();
  let last=0,pages=0,more=false,issues=[],records=[],skipped=0,fetching=null;
  let worker=null,serial=0,idleTimer,queue=Promise.resolve(),canUseWorker=typeof Worker!=='undefined';
  const dispose=()=>{clearTimeout(idleTimer);worker?.terminate();worker=null;};
  function background(proof){
    if(verify)return verify(proof);
    if(!canUseWorker)return new Promise((resolve,reject)=>setTimeout(()=>{
      try{resolve(R.verify(proof,Date.now()+30000));}catch(error){reject(error);}
    },0));
    return new Promise((resolve,reject)=>{
      try{
        if(!worker){
          const program=DynastyEngine.toString()+'\n'+DynastyRanking.toString()+'\n('+workerMain.toString()+')();';
          const url=URL.createObjectURL(new Blob([program],{type:'text/javascript'}));
          try{worker=new Worker(url);}finally{URL.revokeObjectURL(url);}
          worker.postMessage({data:E.data});
        }
        clearTimeout(idleTimer);
        const timer=setTimeout(()=>{dispose();reject(Error('검증 시간 초과'));},35000);
        worker.onerror=()=>{
          clearTimeout(timer);dispose();canUseWorker=false;
          background(proof).then(resolve,reject);
        };
        worker.onmessage=ev=>{
          clearTimeout(timer);
          idleTimer=setTimeout(dispose,60000);
          if(ev.data.ok)resolve(ev.data.row);
          else reject(Error('일치하지 않는 시즌'));
        };
        worker.postMessage({proof});
      }catch{
        dispose();canUseWorker=false;
        background(proof).then(resolve,reject);
      }
    });
  }
  function workerMain(){
    let verifier;
    self.onmessage=ev=>{
      if(ev.data.data){verifier=DynastyRanking(DynastyEngine(ev.data.data));return;}
      try{self.postMessage({ok:true,row:verifier.verify(ev.data.proof,Date.now()+30000)});}
      catch{self.postMessage({ok:false});}
    };
  }
  function memorize(key,row){
    if(completed.size>=300)completed.delete(completed.keys().next().value);
    completed.set(key,row);return row;
  }
  function replay(item){
    if(completed.has(item.code))return Promise.resolve(completed.get(item.code));
    if(replays.has(item.code))return replays.get(item.code);
    const run=queue.then(()=>background(item.proof)).then(
      row=>memorize(item.code,row),
      ()=>memorize(item.code,null)
    ).finally(()=>replays.delete(item.code));
    queue=run.catch(()=>{});replays.set(item.code,run);
    return run;
  }
  async function download(extra){
    // Read in bounded batches to respect the public IP quota. Never present a partial
    // week as final. More pages can be requested from the ranking screen.
    const next=extra?issues.slice():[],begin=extra?pages+1:1;
    let n=begin,following=false;
    for(;n<begin+3;n++){
      const result=await G.page(repo,n,reader);
      next.push(...result.rows.filter(x=>x?.title?.startsWith('[왕조건설]')&&!x.pull_request));
      following=result.more;
      const tail=Date.parse(result.rows.at(-1)?.created_at);
      if(!following||(Number.isFinite(tail)&&R.week(tail)<R.week()))break;
    }
    const scanned=G.scan(next);
    issues=next;records=scanned.records;skipped=scanned.skipped;
    pages=Math.min(n,begin+2);last=Date.now();more=following;
    snapshots.clear();
  }
  function cancel(){serial++;}
  async function list({week='',level=1,refresh=false,extra=false,progress=()=>{}}={}){
    const run=++serial;
    let warning='';
    try{
      if(!fetching&&(refresh||extra||Date.now()-last>90000)){
        fetching=download(extra&&more).finally(()=>{fetching=null;});
      }
      if(fetching)await fetching;
    }catch(error){
      warning=error.name==='AbortError'?'기록 조회가 늦어지고 있습니다.':error instanceof TypeError?'연결 상태를 확인해 주세요.':error.message;
      if(!last)throw Error(warning);
    }
    if(run!==serial)return null;
    const now=R.week(),key=week||now;
    const weeks=[...new Set([now,key,...records.map(i=>i.week)])].sort().reverse();
    const targets=records.filter(i=>i.week===key&&i.level===level);
    const rows=[],byId=new Map();let rejected=0;
    for(let index=0;index<targets.length;index++){
      const item=targets[index];
      progress(index+1,targets.length);
      const snapshot=await replay(item);
      if(run!==serial)return null;
      if(!snapshot){rejected++;continue;}
      const full=G.compose(item,snapshot);
      rows.push(full);byId.set(item.id,full);
    }
    const leaders=R.ranked(rows).slice(0,100);
    snapshots.clear();
    for(const row of leaders)snapshots.set(row.id,byId.get(row.id));
    return {week:key,weeks,rows:leaders,more,warning,stamp:last,rejected,skipped,checked:targets.length};
  }
  return {list,get:id=>snapshots.get(String(id)),cancel,dispose};
}
if(typeof module!=='undefined'&&module.exports)module.exports=DynastyPublicBoard;
