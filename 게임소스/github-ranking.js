/* Public leaderboard for GitHub Pages. Public Issues are the records.
   Browser requests are read-only. A human submits on github.com.
   The issue contains a replay, never a browser token, a save or a trusted score. */
'use strict';
function DynastyGitHub(E,R) {
  const marker='[왕조건설]';
  const base='https://github.com/';
  const rowsByKey=new Map(E.records.map((r,i)=>[r.key,i]));
  let oldIndices;
  const tokenRe=/^WJ1\.([A-Za-z0-9_-]+)\.([A-Za-z0-9_-]+)\.([a-f0-9]{8})$/;
  function validRepo(name){
    if(typeof name!=='string')return false;
    const [owner,repo,...extra]=name.split('/');
    return !extra.length&&!!owner&&!!repo&&/^[A-Za-z0-9](?:[A-Za-z0-9-]{0,37}[A-Za-z0-9])?$/.test(owner)&&
      /^[A-Za-z0-9_.-]{1,100}$/.test(repo)&&repo!=='.'&&repo!=='..';
  }
  function resolve(place,setting='auto'){
    if(setting==='off')return '';
    if(setting!=='auto'&&setting!=='')return validRepo(setting)?setting:'';
    const host=(place.hostname||'').toLowerCase();
    const match=/^([a-z0-9-]+)\.github\.io$/.exec(host);
    if(!match||place.protocol!=='https:')return '';
    const first=place.pathname.split('/').filter(Boolean)[0];
    const name=match[1]+'/'+(first&&!/\.html?$/i.test(first)?first:host);
    return validRepo(name)?name:'';
  }
  function base64(bytes){
    let raw='';
    for(let i=0;i<bytes.length;i+=8192)raw+=String.fromCharCode(...bytes.subarray(i,i+8192));
    return btoa(raw).replace(/\+/g,'-').replace(/\//g,'_').replace(/=+$/,'');
  }
  function bytes(str){
    return Uint8Array.from(atob(str.replace(/-/g,'+').replace(/_/g,'/')),c=>c.charCodeAt(0));
  }
  const check=(ok)=>{if(!ok)throw Error('왕조건설 등록 코드를 확인하세요.');};
  const crc=(header,log)=>E.hash('wj1',header,log).toString(16).padStart(8,'0');
  // Keep the prefilled URL short. Use the immutable row index of the versioned data
  // and one byte for each decision. Full seasons and rosters are reconstructed.
  function encode(p){
    const {version,db,seed,name,manager,club,level,seasons}=p;
    const n=seasons.length;
    // The first eight fields reproduce launch codes exactly. Row order depends
    // on ratings, so the two optional upgrade years also select the index table.
    const upgrade=p.ratingsFrom===undefined?[]:[p.ratingsFrom,p.draftFrom];
    const indices=upgrade.length?rowsByKey:(oldIndices??=new Map(E.classic().records.map((r,i)=>[r.key,i])));
    const header=base64(new TextEncoder().encode(JSON.stringify([version,db,seed,name,manager,club,level,n,...upgrade])));
    const data=[];
    check(E.records.length<=65536&&n>0);
    for(const [y,z] of seasons.entries()){
      check(z.picks.length===(y?4:20));
      for(const [slot,k,rolls] of z.picks){
        const ix=indices.get(k);
        check(ix!==undefined&&slot>=0&&slot<=19&&rolls>=0&&rolls<=3);
        data.push(slot*4+rolls,ix>>8,ix&255);
      }
      check(z.changes.length>0&&z.changes.length<=156);
      data.push(z.changes.length);
      for(const a of z.changes){
        check(a.length===25&&a.every(v=>Number.isInteger(v)&&v>=-1&&v<=155));
        for(const v of a)data.push(v+1);
      }
      if(y<n-1){check(z.keep?.length===2);data.push(...z.keep);}
    }
    const log=base64(Uint8Array.from(data));
    const code='WJ1.'+header+'.'+log+'.'+crc(header,log);
    check(JSON.stringify(decode(code))===JSON.stringify(p));
    return code;
  }
  function decode(code){
    check(typeof code==='string'&&code.length<64000);
    const m=tokenRe.exec(code);
    check(m&&m[1].length<1000&&m[3]===crc(m[1],m[2]));
    const header=JSON.parse(new TextDecoder('utf-8',{fatal:true}).decode(bytes(m[1])));
    check(Array.isArray(header)&&(header.length===8||header.length===10));
    const [version,db,seed,name,manager,club,level,n,ratingsFrom,draftFrom]=header;
    check(version===E.VERSION&&db===E.data.v&&Number.isInteger(level)&&level>=0&&level<=2);
    check([seed,name,manager].every(v=>typeof v==='string'&&v.length&&v.length<=22));
    const input=bytes(m[2]),seasons=[];
    check(Number.isSafeInteger(n)&&n>=1&&input.length>=40*n+46);
    const upgraded=header.length===10;
    if(upgraded)check(E.rules===2&&Number.isSafeInteger(ratingsFrom)&&ratingsFrom>=1&&ratingsFrom<=n&&
      Number.isSafeInteger(draftFrom)&&draftFrom>=ratingsFrom&&draftFrom<=ratingsFrom+1);
    const rows=upgraded?E.records:E.classic().records;
    let i=0;
    const read=()=>{check(i<input.length);return input[i++];};
    for(let y=0;y<n;y++){
      const picks=[],changes=[];
      for(let j=0;j<(y?4:20);j++){
        const a=read(),row=rows[read()*256+read()];
        check(a<80&&row);
        picks.push([a>>2,row.key,a&3]);
      }
      const count=read();
      check(count>0&&count<=156);
      for(let j=0;j<count;j++)changes.push(Array.from({length:25},()=>read()-1));
      const line={picks,changes};
      if(y<n-1)line.keep=[read(),read()];
      seasons.push(line);
    }
    check(i===input.length);
    return {version,db,seed,name,manager,club,level,...(upgraded?{ratingsFrom,draftFrom}:{}),seasons};
  }
  function draft(repo,p){
    check(validRepo(repo));
    const code=encode(p);
    const title=marker+' 주간 랭킹 · '+E.levels[p.level]+' · '+p.seasons.length+'년 차';
    const body='왕조건설 시즌 기록입니다. 이 이슈를 열어 두면 주간 랭킹에 표시됩니다.\n\n```text\n'+code+'\n```';
    const url=new URL(base+repo+'/issues/new');
    url.searchParams.set('title',title);url.searchParams.set('body',body);
    // Long careers can exceed an intermediary's URL limit. The complete body is
    // always available for manual paste and the short link still includes a title.
    const manual=url.href.length>5800;
    if(manual)url.searchParams.delete('body');
    return {code,title,body,href:url.href,manual};
  }
  function parse(issue){
    if(!issue||issue.pull_request||issue.state!=='open'||!issue.title?.startsWith(marker)||
      !Number.isSafeInteger(issue.number)||issue.number<1||issue.user?.type!=='User'||!Number.isSafeInteger(issue.user?.id)||issue.user.id<1||
      typeof issue.body!=='string'||issue.body.length>65536||typeof issue.created_at!=='string')return null;
    const stamp=Date.parse(issue.created_at);
    if(!Number.isFinite(stamp))return null;
    const lines=issue.body.split(/\r?\n/).map(x=>x.trim()).filter(x=>x.startsWith('WJ1.'));
    if(lines.length!==1)return null;
    try{
      const proof=decode(lines[0]);
      return {id:String(issue.number),owner:String(issue.user.id),stamp,week:R.week(stamp),level:proof.level,
        author:/^[a-zA-Z0-9-]{1,39}$/.test(issue.user.login||'')?issue.user.login:'',
        proof,code:lines[0]};
    }catch{return null;}
  }
  function scan(issues){
    const seen=new Set(),items=[];
    let skipped=0;
    for(const issue of issues){
      if(!issue||issue.state!=='open'||issue.pull_request||typeof issue.title!=='string'||!issue.title.startsWith(marker))continue;
      const row=parse(issue);
      if(!row){skipped++; continue;}
      if(seen.has(row.id))continue;
      seen.add(row.id);items.push(row);
    }
    // The oldest submission of an identical replay by that account keeps its original week.
    items.sort((a,b)=>a.stamp-b.stamp||Number(a.id)-Number(b.id));
    const repeats=new Set();
    const records=items.filter(x=>{
      const key=x.owner+'_'+x.code;
      if(repeats.has(key))return false;
      repeats.add(key);return true;
    });
    return {records,skipped};
  }
  function compose(item,snapshot){
    check(snapshot.level===item.level&&snapshot.year===item.proof.seasons.length);
    return {...snapshot,id:item.id,stamp:item.stamp,week:item.week,owner:item.owner,author:item.author};
  }
  function pageURL(repo,number){
    check(validRepo(repo)&&Number.isSafeInteger(number)&&number>=1);
    return 'https://api.github.com/repos/'+repo+'/issues?state=open&sort=created&direction=desc&per_page=100&page='+number;
  }
  async function page(repo,number,read=fetch){
    const controller=new AbortController();
    const timer=setTimeout(()=>controller.abort(),14000);
    try{
      const response=await read(pageURL(repo,number),{method:'GET',headers:{Accept:'application/vnd.github+json'},
        credentials:'omit',referrerPolicy:'no-referrer',cache:'no-store',signal:controller.signal});
      if(!response.ok){
        if([404,410].includes(response.status))throw Error('전체 순위가 아직 열리지 않았습니다.');
        if([403,429].includes(response.status)){
          const reset=Number(response.headers.get('x-ratelimit-reset'));
          const min=reset?Math.ceil((reset*1000-Date.now())/60000):0;
          throw Error('일시적으로 조회가 제한됐습니다.'+(min>0?' 약 '+min+'분 후 다시 시도하세요.':''));
        }
        throw Error('잠시 후 다시 시도하세요.');
      }
      const rows=await response.json();
      check(Array.isArray(rows)&&rows.length<=100);
      const link=response.headers.get('link');
      return {rows,more:link?/rel="next"/.test(link):rows.length===100};
    }finally{clearTimeout(timer);}
  }
  return {validRepo,resolve,encode,decode,draft,parse,scan,compose,pageURL,page,base};
}
if(typeof module!=='undefined'&&module.exports)module.exports=DynastyGitHub;
