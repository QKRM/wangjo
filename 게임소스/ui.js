'use strict';
(()=>{
const $=q=>document.querySelector(q), root=$('#app'), sheet=$('#sheet'), toast=$('#toast');
const E=DynastyEngine(JSON.parse($('#kbo').textContent)), R=DynastyRanking(E);
const {slots,code,position,phases,levels,clubs,get,player,div}=E;
const STORE='dynasty:1:', SAVES=STORE+'save:', BOARD=STORE+'board', STAT_TAB=STORE+'player-view';
const safeStorage={
  get(k){try{return localStorage.getItem(k);}catch{return null;}},
  set(k,x){try{localStorage.setItem(k,x);return true;}catch{return false;}},
  del(k){try{localStorage.removeItem(k);}catch{}}
};
const loadedJSON=(k,defaultValue)=>{try{return JSON.parse(safeStorage.get(k))??defaultValue;}catch{return defaultValue;}};
const esc=s=>String(s??'').replace(/[&<>"']/g,k=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[k]));
const clean=(s,l)=>String(s??'').replace(/[<>\u0000-\u001f\u007f\u202a-\u202e\u2066-\u2069]/g,'').trim().slice(0,l);
const idHex=()=>Array.from(crypto.getRandomValues(new Uint8Array(16)),n=>n.toString(16).padStart(2,'0')).join('');
const fresh=()=>Math.floor(crypto.getRandomValues(new Uint32Array(1))[0]).toString(36).toUpperCase().padStart(6,'0');
const comma=n=>Number(n).toLocaleString('ko-KR');
const rate=(x,d=3)=>x===null||x===undefined||!Number.isFinite(x)?'–':x.toFixed(d).replace(/^0\./,'.');
const scaled=n=>n==null?'–':rate(n/1000);
const era=x=>x==null?'–':(x/100).toFixed(2);
const ip=n=>`${Math.floor(n/3)}${['','⅓','⅔'][n%3]}`;
const plus=n=>(n>0?'+':'')+n;
const rec=v=>`${v.w}승 ${v.l}패 ${v.d}무`;
const yearText=y=>`${y}년 차`;
const path={
 shield:'M3 3h18v13l-9 6-9-6z M7 8l2 6 3-5 3 5 2-6',
 home:'M3 10l9-7 9 7v11h-7v-7h-4v7H3z',people:'M15 21v-2a5 5 0 00-5-5H7a5 5 0 00-5 5v2M12 7a4 4 0 11-8 0 4 4 0 018 0M16 3a4 4 0 010 8m1 3a5 5 0 015 5v2',
 cal:'M3 6h18v15H3z M7 3v5M17 3v5M3 11h18M7 15h2M12 15h2M7 18h2',
 trophy:'M6 3h12v6a6 6 0 01-12 0zM6 5H2v1a6 6 0 005 6M18 5h4v1a6 6 0 01-5 6M12 15v6M7 21h10',
 chart:'M3 20h18M5 16v-6h3v6M11 16V4h3v12M17 16V7h3v9',
 clock:'M3 12a9 9 0 119 9 9 9 0 01-8-5M12 7v6l4 2M3 5v7h5',
 book:'M12 6C9 3 5 3 2 4v15c3-1 7-1 10 2 3-3 7-3 10-2V4c-3-1-7-1-10 2v15',
 search:'M17.5 10a7.5 7.5 0 11-15 0 7.5 7.5 0 0115 0M16 16l6 6',save:'M4 3h13l4 4v14H3V3zM8 3v6h8V3M7 21v-8h10v8',
 check:'M4 12l5 5L20 6',x:'M6 6l12 12M6 18L18 6',next:'M9 5l7 7-7 7',prev:'M15 5l-7 7 7 7',
 arrow:'M4 12h16m-7-7 7 7-7 7',menu:'M4 6h16M4 12h16M4 18h16',
 refresh:'M3 11a9 9 0 0115-6l3 3M21 3v5h-5M21 13a9 9 0 01-15 6l-3-3M3 21v-5h5',
 info:'M21 12a9 9 0 11-18 0 9 9 0 0118 0M12 11v6M12 7h.01',
 wand:'M4 21l-2-2L14 7l3 3L5 22zM11 10l3 3M19 2v4M17 4h4M5 5v4M3 7h4M19 14v5M17 16h4',
 down:'M12 3v12m-5-5 5 5 5-5M4 15v6h16v-6',up:'M12 16V3m-5 5 5-5 5 5M4 15v6h16v-6',
 play:'M6 4l14 8-14 8z',fast:'M3 5l9 7-9 7zM12 5l9 7-9 7z',pause:'M8 5v14M16 5v14',
 list:'M9 6h12M9 12h12M9 18h12M3 6h1M3 12h1M3 18h1',
 swap:'M3 8h17m-4-4 4 4-4 4M21 16H4m4-4-4 4 4 4',external:'M13 3h8v8M21 3L11 13M10 5H4v15h15v-6',
 plus:'M12 4v16M4 12h16',dot:'M10 12h4',more:'M4 12h1m6 0h1m6 0h1'
};
const icon=k=>`<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="${path[k]||path.dot}"/></svg>`;
function btn(label,a,cls='btn',ico='',extra=''){
  return `<button type="button" data-a="${esc(a)}" class="${cls}" ${extra}>${ico?icon(ico):''}${label}</button>`;
}
const nextBtn=(name,a,cls='btn primary',ext='')=>btn(name+icon('arrow'),a,cls,'',ext);
const iconBtn=(name,a,ic,cls='icon')=>btn('',a,cls,ic,`aria-label="${esc(name)}" title="${esc(name)}"`);
const badge=(v,c='')=>`<span class="pill ${c}">${v}</span>`;
const note=(v,c='')=>`<div class="note ${c}">${icon('info')}<div>${v}</div></div>`;
const numStat=(k,v,c='')=>`<div class="stat"><dt>${k}</dt><dd class="nums ${c}">${v}</dd></div>`;
const gridStats=(items,cls='')=>`<dl class="statgrid ${cls}">${items.map(it=>numStat(...it)).join('')}</dl>`;
const title=(heading,desc='',right='',top='')=>`<div class="headline"><div>${top?`<div class="kicker">${top}</div>`:''}<h1 tabindex="-1">${heading}</h1>${desc?`<p>${desc}</p>`:''}</div>${right}</div>`;
const head=(name,tail='')=>`<div class="cardhead"><h2>${name}</h2>${tail}</div>`;
const card=(name,body,tail='',cls='')=>`<section class="card ${cls}">${name?head(name,tail):''}${body}</section>`;
const external=(url,label)=>`<a href="${esc(url)}" target="_blank" rel="noopener noreferrer">${label}</a>`;
const seg=(opts,active,act,cls='seg')=>`<div class="${cls}">${opts.map(([v,n])=>btn(n,act+':'+v,String(v)===String(active)?'on':'','',`aria-pressed="${String(v)===String(active)}"`)).join('')}</div>`;
const options=(a,active)=>a.map(([v,n])=>`<option value="${esc(v)}" ${String(active)===String(v)?'selected':''}>${esc(n)}</option>`).join('');
const select=(a,active,act,label,cls='')=>`<select class="${cls}" data-change="${act}" aria-label="${esc(label)}">${options(a,active)}</select>`;
const table=(heads,body,cls='')=>`<div class="scroll"><table class="${cls}"><thead><tr>${heads.map(x=>typeof x==='string'?`<th>${x}</th>`:`<th class="${x[1]}">${x[0]}</th>`).join('')}</tr></thead><tbody>${body}</tbody></table></div>`;
const empty=(h,t,a='')=>`<div class="empty"><h3>${h}</h3>${t}${a}</div>`;
const brand=()=>btn(icon('shield')+'왕조건설','nav:home','brand');
const labelPlayer=(r,info='',extra='')=>`<span class="name">${esc(r.name)}${extra}</span><span class="subname">${info||`${r.y} ${esc(r.team)}`}</span>`;
const navInfo={home:['home','단장실'],squad:['people','선수단'],league:['cal','리그 센터'],history:['clock','구단 연혁'],archive:['search','기록실'],ranking:['trophy','주간 랭킹'],guide:['book','게임 안내'],save:['save','저장 관리']};
const blankHome=()=>({club:0,name:'',manager:'',level:1,seed:fresh(),ownSeed:false,open:false});
let home=blankHome(),slot=Number(safeStorage.get(STORE+'slot'))||1;
let s=null, page='home', previous='home', saved=true, modal='',modalBack=[],offlineMsg='',choice=null,assignment=-1;
let statTab=safeStorage.get(STAT_TAB)==='ability'?'ability':'real';
let squadTab='bat',leagueTab='table',sortStat='hr',scope='league',statPost=false,simBusy=false,swapFrom=null,calPage=0,rankWeek='',rankLevel=1;
let arch={kind:'b',year:0,team:'',pos:'',name:'',sort:'hr',dir:-1,page:0},timer,rankCache=null;
let slotConflict=false, viewedEntry=null;
const reduced=window.matchMedia('(prefers-reduced-motion: reduce)');
const html=document.documentElement;
const originalIcon=$('link[rel=icon]').href;
let currentView='',currentPanel='',lastOffers='';
function theme(){
  const team=clubs[s?.club??home.club][0];
  if(html.dataset.club===team)return;
  html.dataset.club=team;
  const style=getComputedStyle(html);
  $('meta[name=theme-color]').content=style.getPropertyValue('--nav').trim();
  $('link[rel=icon]').href=originalIcon.replace('4e45b3',style.getPropertyValue('--ac').trim().slice(1));
}
function motion(node,frames,duration=190,delay=0){
  if(!node?.animate||reduced.matches)return;
  node.animate(frames,{duration,delay,fill:'backwards',easing:'cubic-bezier(.2,.7,.24,1)'});
}
function reveal(node,shift=5,duration=190,delay=0){
  motion(node,[{opacity:.26,transform:`translateY(${shift}px)`},{opacity:1,transform:'none'}],duration,delay);
}
function tabPreference(tab){
  if(!['real','ability'].includes(tab)||statTab===tab)return;
  statTab=tab;
  safeStorage.set(STAT_TAB,tab);
  if(page==='home'&&s?.phase==='draft')refreshScout();
}
function loadSlot(n){
  const raw=safeStorage.get(SAVES+n);if(!raw)return null;
  try{return E.read(raw);}catch{offlineMsg='저장 파일을 읽을 수 없습니다. 저장 관리에서 다른 구단을 선택해 주세요.';return null;}
}
if(slot<1||slot>3)slot=1;
s=loadSlot(slot);
function notify(msg){
  clearTimeout(timer);toast.textContent=msg;
  const host=sheet.open?sheet:document.body;
  if(toast.parentNode!==host)host.append(toast);
  toast.classList.add('show');timer=setTimeout(()=>toast.classList.remove('show'),2900);
}
function persist(){
  if(!s||slotConflict)return;
  const key=SAVES+slot;
  saved=safeStorage.set(key,E.serialize(s));
  if(saved){
    safeStorage.set(STORE+'slot',String(slot));
    safeStorage.set(key+':meta',JSON.stringify({name:s.names[0],year:s.year,phase:s.phase,stamp:Date.now(),manager:s.manager,level:s.level,streak:s.streak}));
  }
}
window.addEventListener('storage',e=>{
  if(s&&e.key===SAVES+slot){
    slotConflict=true;saved=false;
    notify('다른 탭에서 저장했습니다. 새로고침하거나 현재 구단을 파일로 보관하세요.');
    document.querySelectorAll('.synced').forEach(el=>el.textContent='저장 충돌');
  }
});
function closeSheet(){
  if(sheet.contains(toast))document.body.append(toast);
  if(sheet.open)sheet.close();
  document.body.classList.remove('modal-open');
  modal='';modalBack=[];viewedEntry=null;
}
function showSheet(id,name,content,wide=false,back=false){
  const replace=sheet.open;
  if(sheet.contains(toast))document.body.append(toast);
  if(back&&sheet.open)modalBack.push([modal,sheet.innerHTML,sheet.className,sheet.scrollTop]);
  if(!back&&modal!==id)modalBack=[];
  modal=id;
  sheet.className=wide?'wide':'';
  sheet.innerHTML=`<div class="sheethead">${modalBack.length?iconBtn('이전 화면','sheetback','prev','bare'):''}<h2 id="sheet-title" class="flex">${name}</h2>${iconBtn('닫기','close','x','bare')}</div>${content}`;
  if(!sheet.open)sheet.showModal();sheet.scrollTop=0;document.body.classList.add('modal-open');
  if(replace)reveal(sheet.lastElementChild,4,160);
}
function backSheet(){
  if(!modalBack.length)return closeSheet();
  const [id,html,cls,top]=modalBack.pop();
  if(sheet.contains(toast))document.body.append(toast);
  modal=id;sheet.className=cls;sheet.innerHTML=html;sheet.scrollTop=top;
  reveal(sheet.lastElementChild,-4,160);
}
sheet.addEventListener('cancel',ev=>{ev.preventDefault();backSheet();});
sheet.addEventListener('click',ev=>{
  if(ev.target!==sheet)return;
  const r=sheet.getBoundingClientRect();
  if(ev.clientX<r.left||ev.clientX>r.right||ev.clientY<r.top||ev.clientY>r.bottom)closeSheet();
});
function ask(h,t,a,yes='확인',danger=false){
  showSheet('ask',h,`<div class="panel stack"><div class="text">${t}</div><div class="actions right">${btn('취소','close')}${btn(yes,a,danger?'btn danger':'btn primary')}</div></div>`);
}
function navBtn(n){
  const [ic,name]=navInfo[n];
  return btn(name+(s&&n==='squad'?`<span>${s.roster.filter(Boolean).length}/20</span>`:''),'nav:'+n,'nav '+(page===n?'on':''),ic,page===n?'aria-current="page"':'');
}
function navItems(){
  return `<div class="navgroup">구단 운영</div>${['home','squad','league','history'].map(navBtn).join('')}<div class="navgroup">기록</div>${['archive','ranking'].map(navBtn).join('')}<div class="railBottom">${navBtn('guide')}${navBtn('save')}<span class="railFoot">KBO 1982 – 2026 · v1.1</span></div>`;
}
function clubBlock(){
  return `<div class="navclub"><div class="clubInitial">${s?esc(s.names[0].slice(0,/^[a-z]+$/i.test(s.names[0])?3:2)):icon('people')}</div><div class="flex"><b>${s?esc(s.names[0]):'새 구단'}</b><small class="ellipsis">${s?esc(s.manager)+' · '+yearText(s.year):'창단 준비 중'}</small></div></div>`;
}
function top(){
  return `<header class="top">${brand()}<div class="crumb">${s?esc(s.names[0])+' '+yearText(s.year):'왕조건설'}${icon('next')}<b>${page==='home'?(!s?'구단 창단':s.phase==='draft'?s.year===1?'창단 드래프트':'보강 드래프트':s.phase==='ready'?'시즌 준비':phases[s.phase]):navInfo[page][1]}</b></div><div class="topmeta">
   ${s?btn(saved?'자동 저장됨':slotConflict?'다른 탭 저장 중':'저장 불가','nav:save','synced '+(!saved?'red':''),saved?'check':'info'):''}
   ${s?`<div class="streak" title="한국시리즈 3연속 우승이 목표입니다">${icon('trophy')}<span class="desktop">연속 우승</span><span class="streaklights">${[1,2,3].map(i=>`<i class="${s.streak>=i?'lit':''}"></i>`).join('')}</span><b>${s.streak>3?s.streak+'회':s.streak+' / 3'}</b></div>`:btn('게임 안내','nav:guide','link subtle','book')}
   ${iconBtn('메뉴','menu','menu','onlymob bare')}</div></header>`;
}
function bottom(){
  if(!s||page==='home'&&s.phase==='draft')return '';
  return `<nav class="mobilebar" aria-label="빠른 이동">${['home','squad','league','ranking'].map(n=>btn(n==='league'?'리그':n==='ranking'?'랭킹':navInfo[n][1],'nav:'+n,page===n?'on':'',navInfo[n][0])).join('')}${btn('더보기','menu','','more')}</nav>`;
}
function go(n){
  if(!navInfo[n])return;
  if(page==='ranking'&&n!=='ranking')publicBoard?.cancel();
  closeSheet();previous=page;page=n;swapFrom=null;
  if(n==='ranking'){rankLevel=s?.level??home.level;rankWeek='';rankCache=null;}
  if(n==='league'){calPage=Math.floor(Math.max(0,(s?.league?.day||1)-1)/12);leagueTab='table';}
  paint(true);
}
function paint(reset=false){
  theme();
  const view=page==='home'?(s?.phase||'founding'):page;
  const offers=view==='draft'?s.offers.join(','):'';
  const panel=page==='squad'?squadTab:page==='league'?[leagueTab,scope,sortStat,statPost,calPage].join('/'):
    page==='archive'?[arch.kind,arch.page].join('/'):page==='ranking'?[rankLevel,boardMode,rankWeek,!!rankCache].join('/'):'';
  const mobile=bottom();
  const body=({home:desk,squad:squadView,league:leagueView,history:historyView,ranking:rankingView,archive:archiveView,guide:guideView,save:saveView})[page]();
  const warn=slotConflict?'다른 탭에서 이 구단에 저장했습니다. 새로고침하거나 파일로 보관하세요.':!saved?'브라우저 저장 공간이 부족하거나 차단되었습니다. 저장 관리에서 파일을 내려받으세요.':offlineMsg;
  root.innerHTML=`<div class="shell"><aside class="rail">${brand()}${clubBlock()}${navItems()}</aside>
    <div class="work">${top()}<main class="${mobile?'hasbar ':''}${!s&&page==='home'?'home':''}">${warn?note(warn,'warn'):''}${body}</main>${mobile}</div></div>`;
  if(reset){window.scrollTo(0,0);$('main h1')?.focus({preventScroll:true});}
  // Leave the fixed navigation and mobile draft footer anchored during transitions.
  if(view!==currentView){
    reveal($('.seasonGo')?$('.headline > div:first-child'):$('.headline'),5,195);
    if(view!=='draft')reveal($('main > .stack, main > .grid, main > .duo, main > .ranklayout, main > .card'),6,220,28);
    if(view==='result'){
      reveal($('.resultbanner'),7,310,55);
      motion($('.won .trophy'),[{transform:'scale(.72)'},{transform:'scale(1.12)',offset:.65},{transform:'none'}],400,105);
    }
  }else if(panel!==currentPanel){
    if(page==='archive')reveal($('#recordList'),4,160);
    if(page==='ranking')reveal($('.ranklayout .scroll, .ranklayout .empty'),3,170);
    if(page==='squad'||page==='league'){
      motion($('main .tabs .on'),[{opacity:.46},{opacity:1}],150);
      for(const el of document.querySelectorAll('main .tabs ~ .scroll, main .tabs ~ .panel, main .tabs ~ .bracket, main .tabs ~ .gamerow'))reveal(el,4,160);
    }
  }
  if(offers&&offers!==lastOffers){
    document.querySelectorAll('.picktable tbody tr').forEach((tr,i)=>reveal(tr,5,160,i*32));
    reveal($('.scoutbody'),4,175);
  }
  currentView=view;currentPanel=panel;lastOffers=offers;
  if(page==='ranking'&&!rankCache)loadRank();
}
function commit(reset=false){
  persist();paint(reset);
}

function desk(){
  if(!s)return founding();
  if(s.phase==='draft')return draftView();
  if(s.phase==='result')return resultView();
  if(s.phase==='protect')return contractView();
  return readyView();
}
function founding(){
  const preview=E.create({seed:home.seed});
  const fields=`<div class="homeTitle"><h2>구단 창단</h2>${badge('저장 슬롯 '+slot)}</div>
    <div class="formgrid">
      <div class="field">구단 선택<div class="clubgrid">${clubs.map(([n],i)=>btn(n,'club:'+i,'clubbtn '+(i===home.club?'on':''),'',`data-club="${n}" aria-label="${clubs[i][1]}" aria-pressed="${i===home.club}"`)).join('')}</div></div>
      <div class="two"><label class="field">단장 이름<input id="manager" value="${esc(home.manager)}" autocomplete="off" maxlength="12" placeholder="신인 단장"></label><label class="field">구단 이름<input id="teamname" value="${esc(home.name)}" maxlength="14" autocomplete="off" placeholder="${clubs[home.club][0]}"></label></div>
      <div class="field">리그 난이도${seg(levels.map((x,i)=>[i,x]),home.level,'level')}<small>${['우승에 처음 도전할 때 추천합니다.','상대 팀의 전력이 고르게 섞입니다.','상대 팀이 상위권 선수 위주로 구성됩니다.'][home.level]}</small></div>
      <details id="seed-exp" ${home.open?'open':''}><summary>드래프트 코드 설정 <span class="muted tiny">· 선택</span></summary>
      <label class="field"><input id="seed" maxlength="22" autocomplete="off" value="${esc(home.seed)}" aria-label="드래프트 코드"><small>같은 코드와 지명 순서를 쓰면 같은 후보가 나옵니다.</small></label></details>
      ${nextBtn('드래프트 시작','found','btn primary large w100')}
      <div class="spread"><span class="tiny muted">이 브라우저에 자동 저장</span>${btn('저장 불러오기','nav:save','link','save')}</div>
    </div>`;
  const peek=table(['선수',['위치','left'],'타율','홈런','OPS'],preview.offers.map(get).map(r=>`<tr class="clickable" data-a="player:${r.key}"><td>${btn(labelPlayer(r),'player:'+r.key,'left')}</td><td class="left">${badge(r.pos)}</td><td>${scaled(r.av)}</td><td>${r.hr}</td><td><b>${scaled(r.ops)}</b></td></tr>`).join(''),'peek');
  const steps=[['시대를 섞어 20명 지명','타자 9명과 투수 11명을 뽑아 타순과 보직을 정합니다.'],['클릭 한 번으로 시즌 결산','정규시즌 144경기를 치르고 상위 4팀이 포스트시즌을 진행합니다.'],['두 명과 재계약하고 다시 도전','계약이 끝난 6명 중 타자와 투수 한 명씩을 남깁니다.']];
  return title('한국시리즈 3연패에 도전하세요','1982–2026 KBO 정규시즌 기록으로 만드는 나만의 구단',btn('주간 랭킹','nav:ranking','btn','trophy'))+
    `<div class="grid homegrid">${card('',fields,'','panel')}<div class="stack">
      ${card('첫 지명 후보',peek+`<div class="cardfoot"><span class="sm muted">실제 시즌 기록 · 네 명 중 한 명 선택</span>${btn('다시 섞기','shuffle','link','refresh')}</div>`,badge('미리보기','brandcolor'))}
      ${card('',`<div class="stack">${steps.map(([a,b],i)=>`<div class="miniStep"><span>${i+1}</span><div><b>${a}</b><p class="sm muted gap4">${b}</p></div></div>`).join('')}</div>`,'','panel')}
      <div class="spread">${btn('기록실 열기','nav:archive','link','search')}${btn('데이터 출처','sources','link subtle','info')}</div>
    </div></div>`;
}
function focusChoice(key){
  choice=key;assignment=E.defaultSlot(s,get(key));
}
function refreshScout(){
  const scout=$('.scout');
  if(!scout)return;
  const compare=statTab==='ability';
  $('.picktable').classList.toggle('compare',compare);
  const label=$('.pickcard h2 .pill');
  label.textContent=compare?'기록 + 전력':'실제 기록';
  label.className='pill '+(compare?'brandcolor':'good');
  const oldBars=[...scout.querySelectorAll('.bar i')].map(el=>el.style.width);
  for(const row of document.querySelectorAll('.pickable')){
    const selected=row.dataset.a==='choose:'+choice;
    row.classList.toggle('on',selected);
    row.querySelector('button').setAttribute('aria-pressed',String(selected));
  }
  scout.outerHTML=candidatePanel();
  const positions=$('.openroles .positions');
  if(positions)positions.outerHTML=openSlots();
  reveal($('.scoutbody'),3,160);
  document.querySelectorAll('.scout .bar i').forEach((bar,i)=>{
    motion(bar,[{width:oldBars[i]||'0%'},{width:bar.style.width}],225,i*22);
  });
}
function recordStats(r,full=false){
  if(r.p){
    const core=[['경기',r.g],['이닝',ip(r.outs)],['ERA',era(r.era),'ac'],['탈삼진',r.k],['승',r.w],['패',r.l],['세이브',r.sv],['홀드',r.hld]];
    return gridStats(full?core.concat([['WHIP',r.outs?r.whip.toFixed(2):'–'],['볼넷',r.bb],['피안타',r.h],['피홈런',r.hr],['자책점',r.er],['상대 타자',r.bf],['완투',r.cg],['완봉',r.sho]]):core);
  }
  const core=[['타율',scaled(r.av)],['출루율',scaled(r.obp)],['장타율',scaled(r.slg)],['OPS',scaled(r.ops),'ac'],['타석',r.pa],['홈런',r.hr],['타점',r.rbi],['도루',r.sb]];
  return gridStats(full?core.concat([['경기',r.g],['타수',r.ab],['안타',r.h],['득점',r.r],['2루타',r.db],['3루타',r.tr],['볼넷',r.bb],['삼진',r.k],['사구',r.hbp],['도루자',r.cs],['희생타',r.sh],['희생플라이',r.sf]]):core);
}
function ability(r,at=-1,entry=null){
  const historical=entry&&at>=0&&entry.roster[at]===r.key;
  const applied=!entry&&s&&at>=0&&player(s,at)===r;
  if(historical&&entry.rules!==2)r=E.classic().get(r.key);
  if(applied&&s.league&&!s.ratingsFrom)r=E.forSeason(s).get(r.key);
  const v=historical?entry.strengths[at]:applied?E.forSeason(s).value(s,at):r.rate;
  const future=applied?s.year-s.roster[at].since:0;
  const effect=historical?`시즌 보정 ${plus(v-r.rate)}`:`다음 시즌 성장 ${plus(E.growth(r,future+1)-E.growth(r,future))}${applied&&s.focus.includes(at)?' · 집중 훈련 +3':''}${applied&&E.rolePenalty(r,E.fieldSlot(s,at))?' · 보직 전환 −'+E.rolePenalty(r,E.fieldSlot(s,at)):''}`;
  const usage=r.load?`<div class="workload"><span>${r.p?(r.starter?'선발':'구원')+' '+ip(r.outs)+'이닝':'타자 '+r.pa+'타석'} · 기준 ${r.load.target}${r.p?'이닝':'타석'}</span>${badge(r.load.weight<1?'출장량 보정':'기준 충족',r.load.weight<1?'brandcolor':'good')}</div>`:'';
  return `<div class="spread"><b>${historical?yearText(entry.year)+' 당시 전력':'게임 종합'}</b><span class="bigger ac">${v}</span></div><div class="skills">${r.skills.map(([k,n])=>`<div><span>${k}</span><div class="bar"><i style="width:${n}%"></i></div><b>${n}</b></div>`).join('')}</div>
    ${usage}<div class="sm muted gap8">기본 전력 ${r.rate} · ${effect}</div>`;
}
function handLabel(r){
  const m={R:'우',S:'양',L:'좌'},[b,p]=r.hand.split('/');
  return `${m[p]||''}투${m[b]||''}타`;
}
const roleLabel=r=>r.p?(r.starter&&r.relief?'선발·구원':r.starter?'선발':r.finisher?'마무리':'불펜'):position[r.pos];
function bio(r){
  return `${r.y} ${esc(r.team)} · ${roleLabel(r)}${!r.p&&r.y<2001?'(추정)':''} · ${handLabel(r)}${r.age?' · '+r.age+'세':''}`;
}
function candidateTable(){
  const pit=E.currentP(s);
  const headers=[['선수 · 시즌','left'],['위치','left'],['전력','gradecell'],...(pit?[['승–패','widecell'],'이닝','ERA','탈삼진',['세이브','extraCol']]:[['타석','widecell'],'타율','홈런','OPS',['도루','extraCol']])];
  return table(headers,s.offers.map(get).map(r=>`<tr class="pickable ${r.key===choice?'on':''}" data-a="choose:${r.key}">
    <td>${btn(`<i class="radio"></i><span>${labelPlayer(r)}</span>`,'choose:'+r.key,'inline left','',`aria-pressed="${r.key===choice}"`)}</td>
    <td class="left">${badge(r.pos,!r.p?'':r.starter?'brandcolor':'good')}</td>
    <td class="gradecell"><b>${r.rate}</b></td>
    ${pit?`<td class="widecell">${r.w}–${r.l}</td><td>${ip(r.outs)}</td><td><b>${era(r.era)}</b></td><td>${r.k}</td><td class="extraCol">${r.sv}</td>`:
      `<td class="widecell">${r.pa}</td><td>${scaled(r.av)}</td><td>${r.hr}</td><td><b>${scaled(r.ops)}</b></td><td class="extraCol">${r.sb}</td>`}
    </tr>`).join(''),'picktable'+(statTab==='ability'?' compare':''));
}
function candidatePanel(){
  const r=get(choice),fit=E.slotFit(s,r);
  return `<div class="scout"><div class="spread"><div class="flex"><div class="row"><h2>${esc(r.name)}</h2>${badge(r.pos,'brandcolor')}</div><p class="muted sm gap4">${bio(r)}</p></div>${btn('상세 기록','player:'+choice,'link','search')}</div>
    ${seg([['real','실제 기록'],['ability','게임 능력']],statTab,'drafttab','tabs')}
    <div class="scoutbody">${statTab==='real'?recordStats(r):ability(r)}</div>
    <div class="pickfooter"><div class="slotselect"><b>배치</b>${fit.length>1?select(fit.map(i=>[i,slots[i]]),assignment,'assign','배치할 위치'):`<span>${slots[assignment]}</span>`}</div>
    <div class="pickaction">${nextBtn(`${esc(r.name)}<span class="desktop"> · ${slots[assignment]}</span> 지명`,'pick:'+choice,'btn primary large w100')}</div></div></div>`;
}
function openSlots(){
  const group=(list,name)=>`<div class="positionline"><span>${name}</span><div class="chiplist">${list.map(i=>{
    const r=player(s,i);return `<span class="slot ${r?'taken':i===assignment?'on':''}" title="${slots[i]}${r?' '+esc(r.name):''}">${code[i]}${r?icon('check'):''}</span>`;
  }).join('')}</div></div>`;
  return `<div class="positions">${group(E.batterSlots,'타자')}${group(E.pitchingSlots.slice(0,5),'선발')}${group(E.pitchingSlots.slice(5),'구원')}</div>`;
}
function draftView(){
  if(!s.offers.includes(choice))focusChoice(s.offers[0]);
  const pit=E.currentP(s);
  const label=s.year===1?'창단 드래프트':'보강 드래프트';
  const n=s.roster.filter(Boolean).length,b=s.roster.slice(0,9).filter(Boolean).length;
  return `<div class="draft">${title(label+` <small class="round">${s.pick+1}<em> / ${s.total}</em></small>`,
    `${yearText(s.year)} · ${pit?'투수':'타자'} 지명 · 서로 다른 네 시즌 중 한 명 선택`,btn('남은 지명 자동','autopick','btn','wand'))}
    <div class="draftlayout"><div class="stack">
     ${card('지명 후보 '+(statTab==='ability'?badge('기록 + 전력','brandcolor'):badge('실제 기록','good')),candidateTable()+`<div class="cardfoot"><span class="muted sm">${pit?'SP 선발 · RP 불펜 · CP 마무리':'선수 이름을 눌러 기록을 비교하세요.'}</span>${btn('다시 뽑기 '+s.refresh+'회','reroll','link','refresh',s.refresh?'':'disabled')}</div>`,`<span class="muted sm">${pit?'투수':'타자'} ${pit?n-b:b} / ${pit?11:9}명</span>`,'pickcard')}
     ${card('선수단 '+badge(n+'/20'),openSlots(),btn('명단 보기','nav:squad','link','people'),'openroles desktop')}
    </div><div class="card">${candidatePanel()}</div></div>
    <div class="onlymob spread draftstatus">${btn('선수단 '+n+'/20','nav:squad','link','people')}${btn('남은 자리','slots','link subtle','list')}</div>
    </div>`;
}
function playerDetail(k,kind='real',back=false){
  const r=get(k);
  if(!r)return;
  if(kind==='ability'&&!r.valid)kind='real';
  // Keep a historical or ranked roster separate from the active club through nested profiles.
  const entry=sheet.open&&['snapshot','player'].includes(modal)?viewedEntry:null;
  const index=entry?entry.roster.indexOf(k):s?s.roster.findIndex(m=>m?.key===k):-1;
  const annual=E.data.annual[r.id];
  let content='';
  if(kind==='real'){
    content=recordStats(r,true)+`<div class="detailsource sm text">
    <p>${r.g}경기 · ${r.p?'투수 보직은 경기당 이닝과 세이브 등으로 분류':'수비 위치는 '+(r.y<2001?'공개 자료를 토대로 추정':'시즌 수비 출장 등을 바탕으로 분류')}</p>
    ${r.draft?`<p>기록실 지명 표기 · ${esc(r.draft)}</p>`:''}
    ${annual?`<p>연감 명단 대조 · ${external(annual[4]+'#page='+annual[3],esc(annual[0]+'년 '+annual[1]+' · 연감 '+annual[3]+'쪽'))}</p>`:''}
    <p>${external(E.source(r),'KBO 기록실 원문')} <span class="muted">· 선수 ID ${r.id}</span></p>
    ${!r.valid?`<p class="muted">기록실 전용 시즌입니다. 지명 기준은 타자 100타석, 투수 20이닝 이상입니다.</p>`:''}
    </div>`;
  }else if(kind==='club'&&index>=0&&entry){
    const field=r.p?slots[9+entry.rotation.indexOf(index)]:(entry.order.indexOf(index)+1)+'번 · '+slots[index];
    content=`<h3>${esc(entry.name)} · ${yearText(entry.year)} 정규시즌</h3>
      <p class="sm muted gap4">${field} · 당시 전력 ${entry.strengths[index]}</p>
      <div class="gap8">${gameStats(entry.stats[index],r.p)}</div>`;
  }else if(kind==='club'&&index>=0&&s?.league){
    const gl=s.league;
    content=`<h3>${s.year}년 차 정규시즌</h3><div class="gap8">${gameStats(gl.stats[0][index],r.p)}</div>${gl.ps&&gl.ps.stats[0][index].g?`<h3 class="topgap">포스트시즌</h3><div class="gap8">${gameStats(gl.ps.stats[0][index],r.p)}</div>`:''}`;
  }else if(kind==='ability'){
    const legacy=entry&&index>=0?entry.rules!==2:index>=0&&s?.league&&!s.ratingsFrom;
    content=ability(r,index,entry)+`<p class="sm muted topgap">${legacy?'이 시즌에는 업데이트 전 평가 방식을 적용했습니다.':'출장량이 기준보다 적으면 기록의 영향을 줄여 평가합니다. 기준은 시즌 길이와 보직에 따라 다릅니다.'} 실제 성적은 그대로입니다.</p>`;
  }else{
    const a=E.profiles.get(r.id).filter(x=>x.p===r.p);
    const hs=r.p?['시즌','팀','이닝','ERA','탈삼진','세이브']:['시즌','팀','타석','타율','홈런','OPS'];
    content=table(hs,a.map(x=>`<tr data-a="seasonrecord:${x.key}" class="clickable ${x.key===k?'on':''}"><td>${btn(x.y,'seasonrecord:'+x.key,'statbtn')}</td><td>${esc(x.team)}</td>${(x.p?[ip(x.outs),era(x.era),x.k,x.sv]:[x.pa,scaled(x.av),x.hr,scaled(x.ops)]).map(v=>`<td>${v}</td>`).join('')}</tr>`).join(''),'tight');
  }
  showSheet('player',`${esc(r.name)} <span class="sm muted">${r.y} ${esc(r.team)}</span>`,`<div class="playerinfo">${bio(r)}</div>${seg([['real','실제 기록'],['career','연도별'],...(index>=0&&(entry||s?.league)?[['club',entry?'당시 성적':'구단 성적']]:[]),...(r.valid?[['ability','게임 능력']]:[])],kind,'playerkind:'+k,'tabs')}<div class="panel">${content}</div>`,false,back);
}

function noClub(heading){
  return title(heading)+card('',empty('아직 운영 중인 구단이 없습니다.','구단을 창단하거나 저장 파일을 불러오세요.',nextBtn('구단 창단','nav:home')));
}
const realRow=(r)=>r.p?`${ip(r.outs)}이닝 · ERA ${era(r.era)} · ${r.k}K`:`타율 ${scaled(r.av)} · ${r.hr}홈런 · OPS ${scaled(r.ops)}`;
const playStats=(v,p)=>p?`${ip(v.outs)}이닝 · ERA ${v.outs?(v.er*27/v.outs).toFixed(2):'–'} · ${v.k}K`:`타율 ${v.ab?rate(v.h/v.ab):'–'} · ${v.hr}홈런 · ${v.rbi}타점`;
function lineup(part,edit=false,small=false){
  const pitch=part==='rotation',empty=s.phase==='draft';
  const list=empty?(pitch?E.pitchingSlots:E.batterSlots):s[part];
  const upcoming=s.league&&E.possibleMatch(s);
  const next=upcoming?E.pitchIndex(s,upcoming.index,upcoming.post):s.rotation[0];
  const heads=[[pitch?'보직':'타순','left'],['선수 · 시즌','left'],...(pitch?[]:[['위치','left']]),[pitch?'이닝':'타율','widecell'],[pitch?'ERA':'OPS','realcol'],...(small?[]:[['계약 만료','extraCol']]),'전력',...(edit?['교체']:[])];
  return table(heads,list.map((i,x)=>{
    const r=player(s,i),from=swapFrom?.part===part&&swapFrom.x===x;
    const warn=r&&pitch&&E.rolePenalty(r,x+9)>0;
    const first=pitch?slots[x+9]:empty?slots[i]:(x+1)+'번';
    if(!r)return `<tr><td>${first}</td><td class="left muted" colspan="${heads.length-1}">미지명</td></tr>`;
    const now=pitch&&next===i&&!empty&&['ready','league','semi','final','qualify'].includes(s.phase);
    return `<tr class="${from?'on':''}"><td class="${now?'ac strong':''}">${first}${now?' •':''}</td>
      <td class="left">${btn(labelPlayer(r,'',s.focus.includes(i)?' <small class="ac">훈련</small>':warn?' <small class="brown">전환</small>':''),'player:'+r.key,'left')}</td>
      ${pitch?'':`<td class="left">${badge(code[i])}</td>`}
      <td class="widecell">${pitch?ip(r.outs):scaled(r.av)}</td><td class="realcol">${pitch?era(r.era):scaled(r.ops)}</td>${small?'':`<td class="extraCol">${E.nextExpiry(s.year,i)===s.year?badge('올해','gold'):E.nextExpiry(s.year,i)+'년 차'}</td>`}
      <td><b class="${warn?'brown':E.forSeason(s).value(s,i)>=80?'green':''}">${E.forSeason(s).value(s,i)}</b></td>
      ${edit?`<td>${btn(swapFrom&&swapFrom.part===part?(from?'취소':'여기로'):icon('swap'),'swap:'+part+':'+x,'swap '+(from?'ac':''),'',`aria-label="${esc(r.name)} ${first} 교체"`)}</td>`:''}</tr>`;
  }).join(''),'tight roster');
}
function rosterSummary(){
  const complete=!s.roster.includes(null);
  const filled=list=>list.filter(i=>s.roster[i]);
  const value=list=>Math.round(E.avg(filled(list),i=>E.forSeason(s).value(s,i)))||'–';
  return `<section class="card summary">${[[complete?'팀 전력':'선수단',complete?E.forSeason(s).power(s).toFixed(1):filled(E.allSlots).length+'/20'],['타선',value(E.batterSlots)],['선발진',value(s.rotation.slice(0,5))],['불펜',value(s.rotation.slice(5))]].map(([a,b],ix)=>`<div><span>${a}</span><strong class="${ix===0?'ac':''}">${b}</strong></div>`).join('')}</section>`;
}
function controls(){
  const choices=(q)=>[[-1,'집중 훈련 없음'],...(q?E.pitchingSlots:E.batterSlots).map(i=>[i,player(s,i).name+' · '+slots[E.fieldSlot(s,i)]])];
  const setting=(k,h,a,d)=>`<div class="field">${h}${seg(a,s.tactics[k],'tactic:'+k)}<small>${d[s.tactics[k]+1]}</small></div>`;
  return `<div class="formgrid">
    ${setting('hit','타격 전술',[[-1,'기동력'],[0,'균형'],[1,'장타']],['도루 시도가 늘고 홈런 확률이 소폭 줄어듭니다.','각 타자의 원래 타격 성향을 살립니다.','홈런과 삼진이 늘고 일반 안타는 줄어듭니다.'])}
    ${setting('pen','투수 교체',[[-1,'빠르게'],[0,'균형'],[1,'길게']],['선발을 빨리 내리고 불펜을 자주 씁니다.','투구 내용과 체력에 따라 교체합니다.','선발에게 한 이닝가량 더 맡깁니다.'])}
    <div class="rule" style="margin:0"></div>
    <div><h3>집중 훈련 ${badge('전력 +3','good')}</h3><p class="muted sm gap4">해당 시즌에만 적용됩니다.</p></div>
    <label class="field">타자 한 명 ${select(choices(0),s.focus[0],'focus:0','타자 훈련')}</label>
    <label class="field">투수 한 명 ${select(choices(1),s.focus[1],'focus:1','투수 훈련')}</label>
  </div>`;
}
function squadView(){
  if(!s)return noClub('선수단');
  const editable=['ready','league','qualify','semi','final'].includes(s.phase);
  const pitch=squadTab==='pit',team=squadTab==='plan'&&editable;
  const label=s.phase==='draft'?'지명 계속':s.phase==='ready'?'시즌 준비':'단장실';
  const part=pitch?'rotation':'order';
  const tabs=[['bat','타순'],['pit','투수진'],...(editable?[['plan','전술 · 훈련']]:[])];
  return title('선수단',`${esc(s.names[0])} · ${yearText(s.year)} · ${phases[s.phase]}`,nextBtn(label,'nav:home'))+
    `<div class="stack">${rosterSummary()}<div class="duo squadlayout">
      <section class="card">${seg(tabs,team?'plan':pitch?'pit':'bat','squadtab','tabs')}
        ${team?`<div class="panel">${controls()}</div>`:`
          ${editable?`<div class="cardhead"><span class="sm text">${swapFrom?'맞바꿀 선수를 선택하세요.':'두 선수의 교체 버튼을 차례로 누르세요.'}</span>${btn('추천 편성','arrange','link nowrap','wand')}</div>`:''}
          ${lineup(part,editable)}
          <div class="cardfoot sm muted">${s.phase==='draft'?'지명을 마치면 타순과 보직을 바꿀 수 있습니다.':pitch?'• 다음 선발 · 선발과 구원 간 보직 전환 시 전력 감소':'선수 이름을 누르면 해당 시즌 원기록을 볼 수 있습니다.'}</div>`}
      </section>
      <div class="stack">
        ${editable&&!team?card('전술과 훈련',`<div class="panel">${controls()}</div>`,'','sideplan'):''}
        ${s.phase==='draft'?card('남은 자리',openSlots()):contractsMini()}
      </div></div></div>`;
}
function contractsMini(){
  return card('이번 시즌 계약 만료',`<div class="panel"><div class="chiplist">${E.expiring(s.year).map(i=>badge(esc(player(s,i).name)+' · '+code[i])).join('')}</div><p class="sm muted topgap">시즌이 끝나면 타자 한 명과 투수 한 명을 남길 수 있습니다.</p></div>`);
}
function readyView(){
  const fresh=s.phase==='ready';
  const label=fresh?'시즌 시뮬레이션':'남은 시즌 시뮬레이션';
  const desc=fresh?'144경기와 포스트시즌을 한 번에 진행합니다.':'현재까지의 경기 결과를 유지하고 결산까지 진행합니다.';
  const hit=['기동력','균형','장타'][s.tactics.hit+1], pen=['빠르게','균형','길게'][s.tactics.pen+1];
  return title(fresh?'시즌 준비':phases[s.phase],`${esc(s.names[0])} · ${yearText(s.year)} · ${levels[s.level]} 리그`,
    `<div class="seasonGo">${btn(label,'runseason','btn primary large','fast')}</div>`)+
   `<div class="stack prepare">${rosterSummary()}
    <div class="card cardhead"><div class="flex"><b>${desc}</b><p class="sm muted gap4">타격 ${hit} · 투수 교체 ${pen} · 훈련 ${s.focus.filter(x=>x>=0).length}/2명</p></div>${btn('전술 · 훈련','edit:plan','btn nowrap','list')}</div>
    <div class="two lineupgrid">
      ${card('선발 타순',lineup('order',false,true),btn('타순 편집','edit:bat','link','swap'))}
      ${card('투수진',lineup('rotation',false,true),btn('보직 편집','edit:pit','link','swap'))}
    </div>
    <p class="muted sm">타율·OPS·이닝·ERA는 선수의 실제 시즌 기록입니다. 전력은 이번 시즌에 적용되는 게임 수치입니다.</p></div>`;
}
function tableOfLeague(){
  const l=s.league, order=E.ranks(s), top=l.table[order[0]];
  return table(['순위',['구단','left'],'승','패','무','승률',['승차','widecell'],['득실차','widecell'],['최근 10경기','extraCol']],order.map((t,i)=>{
    const v=l.table[t];
    const gap=((top.w-v.w)-(top.l-v.l))/2;
    return `<tr class="clickable ${t===0?'isme ':''}${i===3?'cutline':''}" data-a="opponent:${t}"><td>${l.day?i+1:'–'}</td><td class="left">${btn(esc(s.names[t]),'opponent:'+t,'statbtn teamname')}</td><td>${v.w}</td><td>${v.l}</td><td>${v.d}</td><td><b>${v.w+v.l?rate(E.split(v)):'–'}</b></td><td class="widecell">${i===0?'–':gap.toFixed(1)}</td><td class="widecell ${v.rs>=v.ra?'green':'red'}">${plus(v.rs-v.ra)}</td><td class="extraCol">${v.last?`${v.last.split('승').length-1}승 ${v.last.split('패').length-1}패 ${v.last.split('무').length-1}무`:'–'}</td></tr>`;
  }).join(''),'tight standings')+`<div class="cardfoot sm muted">상위 4팀 진출 · 승률이 같으면 득실차, 득점, 추첨 순</div>`;
}
function opponent(t){
  if(t===0)return go('squad');
  const team=E.teamAt(s,t);
  const group=(list,p)=>table([p?'보직':'타순',['선수 · 시즌','left'],'원기록','전력'],list.map((i,x)=>{
    const r=E.athlete(s,t,i);return `<tr><td>${p?slots[x+9]:(x+1)+'번'}</td><td class="left">${btn(labelPlayer(r),'player:'+r.key,'left')}</td><td>${p?'ERA '+era(r.era):'OPS '+scaled(r.ops)}</td><td>${r.rate}</td></tr>`;
  }).join(''),'tight');
  showSheet('opponent',esc(s.names[t])+' · 가상 엔트리',group(team.order,false)+group(team.rotation,true));
}
function teamSummary(){
  const l=s.league, v=l.table[0];
  const data=[['리그 순위',l.day?E.ranks(s).indexOf(0)+1+'위':'–'],['승률',v.w+v.l?rate(E.split(v)):'–'],['득실차',plus(v.rs-v.ra)],['팀 전력',E.forSeason(s).power(s).toFixed(1)]];
  return `<section class="card summary">${data.map(([a,b],i)=>`<div><span>${a}</span><strong class="${!i?'ac':''}">${b}</strong></div>`).join('')}</section>`;
}
function scoreRow(g,i){
  const side=g.pair.indexOf(0),result=E.outcome(g);
  return btn(`<span class="tiny muted">${i}</span>${badge(result,result==='승'?'good':result==='패'?'bad':'')}<b class="nums">${g.score[side]} – ${g.score[1-side]}</b><span class="ellipsis">${esc(s.names[g.pair[1-side]])}</span><em>${side?'홈':'원정'}</em>${icon('next')}`,'box:'+g.box,'gamerow');
}
function bracket(){
  const ps=s.league.ps;
  if(!ps)return empty('정규시즌 진행 중','144경기를 마치면 상위 4팀의 대진이 정해집니다.');
  return `<div class="seriesList">${ps.series.map((x,j)=>{
    const label=j===2?'한국시리즈':'준결승 '+(j+1);
    const team=(i)=>`<span class="seriesTeam ${x.teams[i]===0?'ac ':''}${x.winner===x.teams[i]?'strong':'muted'}">${esc(s.names[x.teams[i]])}</span>`;
    return `<section class="seriesPart"><div class="seriesName">${label}${x.winner!==null?badge(esc(s.names[x.winner])+(j===2?' 우승':' 진출'),j===2?'gold':'good'):''}</div>
       <div class="seriesLine">${team(0)}<b>${x.wins[0]} – ${x.wins[1]}</b>${team(1)}</div>
       ${x.games.length?`<div class="seriesScore">${x.games.map((game,i)=>{
         const a=game.pair.indexOf(x.teams[0]);
         const str=`<small>${i+1}차전</small><b>${game.score[a]}–${game.score[1-a]}</b>`;
         return game.pair.includes(0)?btn(str,'box:'+game.box,'seriesChip '+(game.win===0?'win':'loss'),'',
            `aria-label="${label} ${i+1}차전 ${E.outcome(game)} · 박스스코어"`):`<span class="seriesChip">${str}</span>`;
       }).join('')}</div>`:''}</section>`;
  }).join('')}<div class="cardfoot tiny muted">팀 표시 순서대로 점수를 적었습니다. 내 구단 경기를 누르면 상세 기록이 열립니다.</div></div>`;
}
const statNames={avg:'타율',ops:'OPS',obp:'출루율',slg:'장타율',rbi:'타점',h:'안타',r:'득점',hr:'홈런',sb:'도루',era:'ERA',w:'승리',k:'탈삼진',sv:'세이브',hld:'홀드',whip:'WHIP',outs:'이닝',qs:'QS'};
const batNames=['avg','ops','hr','rbi','h','sb','r','obp','slg'];
const pitNames=['era','w','k','sv','hld','whip','outs','qs'];
function statText(k,n){return ['avg','ops','obp','slg'].includes(k)?rate(n):['era','whip'].includes(k)?n.toFixed(2):k==='outs'?ip(n):n;}
function clubLeaders(){
  const keys=['avg','hr','rbi','w','k','sv'];
  if(!s.league.day)return empty('첫 경기 전','정규시즌 성적을 집계합니다.');
  return `<div class="leaders">${keys.map(k=>{
    const a=E.leaders(s,k,'club')[0];
    return a?btn(`<span class="muted">${statNames[k]}</span><strong>${esc(a.player.name)}</strong><b>${statText(k,a.v[k])}</b>`,'seasonplayer:0:'+a.i+':0','leader'):'';
  }).join('')}</div>`;
}
function statsView(){
  const l=s.league,post=!!l.ps&&statPost;
  const p=pitNames.includes(sortStat);
  const top=E.leaders(s,sortStat,scope,post);
  const keys=p?['w','l','sv','hld','outs','k','era','whip','qs']:['avg','h','hr','rbi','sb','r','obp','slg','ops'];
  const cols=[sortStat,...keys.filter(k=>k!==sortStat)];
  const name=k=>k==='l'?'패':statNames[k];
  return `<div class="filters">${seg([['league','리그'],['club','내 구단']],scope,'scope')}${seg([['b','타자'],['p','투수']],p?'p':'b','stattype')}
    ${select((p?pitNames:batNames).map(k=>[k,statNames[k]+' 순']),sortStat,'sortstat','정렬 기록')}
    ${l.ps?seg([[0,'정규'],[1,'PS']],Number(post),'statpost'):''}</div>
    ${top.length?table(['순위',['선수','left'],...cols.map((k,i)=>[k==='l'?'패':btn(name(k),'sortstat:'+k,i===0?'sort':''),i>=4?'widecell':i>=2?'tblmid':''])],top.map((x,i)=>`<tr class="clickable ${x.t===0?'isme':''}" data-a="seasonplayer:${x.t}:${x.i}:${Number(post)}"><td>${i+1}</td><td class="left">${btn(labelPlayer(x.player,esc(s.names[x.t])+' · '+x.player.y),'seasonplayer:'+x.t+':'+x.i+':'+Number(post),'left')}</td>
      ${cols.map((k,j)=>`<td class="${j>=4?'widecell':j>=2?'tblmid':j===0?'ac strong':''}">${['era','whip'].includes(k)&&!x.v.outs?'–':statText(k,x.v[k])}</td>`).join('')}</tr>`).join(''),'tight statstable'):empty('해당 기록이 없습니다.','경기를 진행하거나 다른 지표를 선택하세요.')}
    <div class="cardfoot muted sm">게임에서 치른 ${post?'포스트시즌':'정규시즌'} 성적입니다. ${!post&&scope==='league'?'리그 비율 순위는 경기당 3.1타석 또는 1이닝 이상을 적용합니다.':''}</div>`;
}
function gameStats(a,p){
  const v=p?E.pitcherStat(a):E.batterStat(a);
  return gridStats((p?[['경기',v.g],['선발',v.gs],['이닝',ip(v.outs)],['ERA',v.outs?v.era.toFixed(2):'–'],['승',v.w],['패',v.l],['홀드',v.hld],['세이브',v.sv],['탈삼진',v.k],['볼넷',v.bb],['피안타',v.h],['피홈런',v.hr]]:
    [['경기',v.g],['타석',v.pa],['타율',v.ab?rate(v.avg):'–'],['OPS',v.ab?rate(v.ops):'–'],['안타',v.h],['홈런',v.hr],['타점',v.rbi],['도루',v.sb],['득점',v.r],['볼넷',v.bb],['삼진',v.k],['도루자',v.cs]]));
}
function seasonPlayer(t,i,ps){
  const r=E.athlete(s,t,i);
  showSheet('seasonplayer',esc(r.name)+' · '+esc(s.names[t]),`<div class="panel stack"><h3>${r.y} ${esc(r.team)} 실제 기록</h3>${recordStats(r)}
    <h3>${yearText(s.year)} ${ps?'포스트시즌':'정규시즌'} 게임 성적</h3>${gameStats((ps?s.league.ps:s.league).stats[t][i],r.p)}${btn('선수 상세 보기','player:'+r.key,'link','search')}</div>`);
}
function calendarView(){
  const l=s.league;const start=calPage*12;
  const pick=select(E.range(0,12).map(i=>[i,(i*12+1)+'–'+(i*12+12)+'경기']),calPage,'calpage','경기 범위');
  return `<div class="filters">${iconBtn('이전 일정','prevcal','prev')}${pick}${iconBtn('다음 일정','nextcal','next')}${btn('최근 경기','recentcal','link')}</div>
  ${l.days.slice(start,start+12).map(([pair],k)=>{
    const i=start+k;
    if(i<l.day)return scoreRow(l.games[i][0],i+1);
    const side=pair.indexOf(0);
    return `<div class="gamerow"><span class="tiny muted">${i+1}</span>${badge('예정')}<b>vs</b><span class="ellipsis">${esc(s.names[pair[1-side]])}</span><em>${side?'홈':'원정'}</em></div>`;
  }).join('')}`;
}
function leagueView(){
  if(!s)return noClub('리그 센터');
  if(!s.league)return title('리그 센터')+card('',empty('시즌 준비 중입니다.','시즌 시뮬레이션을 마치면 경기별 결과, 순위, 개인 성적이 표시됩니다.',nextBtn('단장실로','nav:home')));
  return title('리그 센터',`${yearText(s.year)} · 정규시즌 ${s.league.day} / 144경기`,nextBtn('단장실','nav:home'))+
    `<div class="stack">${teamSummary()}<section class="card">${seg([['table','순위'],['cal','경기 결과'],['stats','개인 성적'],['ps','포스트시즌']],leagueTab,'ltab','tabs')}
    ${{table:tableOfLeague,cal:calendarView,stats:statsView,ps:bracket}[leagueTab]()}</section></div>`;
}

function boxScore(b){
  return table(['구단',...E.range(1,b.inning+1).map(String),'R','H','BB'],b.pair.map((t,i)=>`<tr class="${t===0?'isme':''}"><td>${esc(s.names[t])}</td>${b.line[i].map(n=>`<td class="${n?'strong':''}">${n??'X'}</td>`).join('')}<td><b>${b.score[i]}</b></td><td>${b.hits[i]}</td><td>${b.walks[i]}</td></tr>`).join(''),'mini linescore');
}
function gameLabel(b){return b.tag==='L'?`정규시즌 ${b.num+1}경기`:`${b.tag==='S'?'준결승':'한국시리즈'} ${b.num+1}차전`;}
function playText(b,ev){
  const [inn,side,batter,p,play,runs,away,home]=ev;
  const bat=E.athlete(s,b.pair[side],batter), arm=E.athlete(s,b.pair[1-side],p);
  return `<div class="playline"><span class="tiny muted">${inn}회${side?'말':'초'}</span><div class="flex"><b>${esc(bat.name)} ${E.playLabel[play]}</b> ${runs?badge(runs+'득점',b.pair[side]===0?'good':'bad'):''}<span class="subname">${esc(s.names[b.pair[side]])} 공격 · 투수 ${esc(arm.name)}</span></div><b>${away} – ${home}</b></div>`;
}
function boxTable(b,x,pitch){
  const rows=pitch?b.pit[x]:b.bat[x], fields=pitch?E.P_FIELDS:E.B_FIELDS;
  return table(pitch?['투수','이닝','피안타','볼넷','삼진','자책']:['타자','타수','안타','홈런','타점','득점'],rows.map(([i,...arr],j)=>{
    const q=Object.fromEntries(fields.map((k,h)=>[k,arr[h]]));
    const r=E.athlete(s,b.pair[x],i);
    const info=pitch?(q.w?'승':q.l?'패':q.sv?'세':q.hld?'홀':''):j+1;
    return `<tr><td>${btn(`<span class="muted tiny">${info}</span> ${esc(r.name)}`,'player:'+r.key,'statbtn')}</td>
      ${(pitch?[ip(q.outs),q.h,q.bb,q.k,q.er]:[q.ab,q.h,q.hr,q.rbi,q.r]).map(v=>`<td>${v}</td>`).join('')}</tr>`;
  }).join(''),'mini');
}
function boxView(id,tab='points'){
  const b=s.league?.boxes[id];if(!b)return;
  const result=E.outcome(b);
  let text=tab==='points'?(b.plays.map(ev=>playText(b,ev)).join('')||empty('무득점 경기','양 팀이 득점 없이 경기를 마쳤습니다.')):boxTable(b,+tab,false)+boxTable(b,+tab,true);
  const wi=b.pair.indexOf(b.win),[win,lose,sv]=b.decision;
  const arms=wi>=0?`<div class="group sm"><span class="green">승 ${esc(E.athlete(s,b.win,win).name)}</span> <span class="red">패 ${esc(E.athlete(s,b.pair[1-wi],lose).name)}</span>${sv>=0?' · 세 '+esc(E.athlete(s,b.win,sv).name):''}</div>`:'';
  showSheet('box',gameLabel(b)+' · 경기 결과',`<div class="matchfinal"><strong>${esc(s.names[b.pair[0]])} ${b.score[0]} – ${b.score[1]} ${esc(s.names[b.pair[1]])}</strong>${badge(result==='무'?'무승부':result==='승'?'승리':'패배',result==='승'?'good':result==='패'?'bad':'')}${arms}</div>${boxScore(b)}
   ${seg([['points','득점 장면'],['0',esc(s.names[b.pair[0]])],['1',esc(s.names[b.pair[1]])]],tab,'box:'+id,'tabs boxnav')}<div>${text}</div>
   <div class="cardfoot"><span class="muted tiny">게임 속 경기 기록</span>${btn('닫기','close','btn primary')}</div>`,true);
}
const simulation=$('#simulation');
function simLayout(team){
  const stages=[['league','정규시즌'],['semi','준결승'],['final','한국시리즈']];
  const stepper=stages.map(([id,label],i)=>`<span data-step="${id}"><i>${i+1}</i>${label}</span>`).join(icon('next'));
  return `<header class="simTop">
    <div class="row flex">${icon('shield')}<div class="flex"><h2 id="sim-title" class="ellipsis">${esc(team.names[0])}</h2>
    <div>${yearText(team.year)} · ${levels[team.level]} 리그</div></div></div>
    <div class="simNow"><i aria-hidden="true"><b></b><b></b><b></b></i>시즌 진행 중</div>
    </header>
    <div class="simWrap">
      <div class="simSteps">${stepper}</div>
      <div id="sim-stage" class="srOnly" role="status"></div>
      <div id="sim-stats"></div>
      <div class="simFoot">${btn('결과 바로 보기','simskip','btn','fast','autofocus')}</div>
    </div>`;
}
function simChart(){
  return `<div class="simRegular">
    <div class="spread simNumbers">
      <span><strong id="sim-day">0</strong><small> / 144경기</small></span>
      <span class="ac"><strong id="sim-rank">–</strong>위</span>
    </div>
    <div class="simProgress" role="progressbar" aria-label="정규시즌 경기 수" aria-valuemin="0" aria-valuemax="144" aria-valuenow="0"><div></div></div>
    <div class="spread simRecord"><b id="sim-record">0승 0패 0무</b><span>승률 <b id="sim-pct">–</b></span></div>
    <div class="simTrend">
      <div class="spread"><b>순위 변화</b><span id="sim-cut">상위 4팀 진출</span></div>
      <div class="chartPlot" aria-hidden="true">
        <span>1위</span><span>4위</span><span>10위</span>
        <svg viewBox="0 0 432 90" preserveAspectRatio="none">
          <path d="M0 0H432M0 90H432" class="chartGrid"/>
          <path d="M0 30H432" class="chartCut"/>
          <path class="chartArea"/><path class="chartLine"/>
        </svg>
        <i class="chartDot" hidden></i>
      </div>
    </div>
  </div>`;
}
function simSeries(team,frame){
  const {stage,opponent,target,own,other,winner,games}=frame;
  const count=target*2-1,final=stage==='final';
  const label=winner===null?(own===other?'시리즈 동률':own>other?'시리즈 우세':'시리즈 열세'):
    winner===0?(final?'한국시리즈 우승':'한국시리즈 진출'):(final?'준우승':'준결승 탈락');
  const tiles=E.range(0,count).map(i=>`<div><small>${i+1}차전</small><b class="${i>=games.length?'unplayed':games[i]?'win':'loss'}">${i>=games.length?'–':games[i]?'승':'패'}</b></div>`).join('');
  return `<div class="simPost">
    <div class="spread"><b>${phases[stage]} ${games.length}차전</b><span class="sm muted">${count}전 ${target}선승</span></div>
    <div class="seriesScore"><span class="ellipsis ac">${esc(team.names[0])}</span><strong><b class="ac">${own}</b><i>–</i>${other}</strong><span class="ellipsis">${esc(team.names[opponent])}</span></div>
    <div class="seriesTiles">${tiles}</div>
    <div class="seriesStatus">${label}${winner===null?' · '+(final?'우승':'결승 진출')+'까지 '+(target-own)+'승':''}</div>
  </div>`;
}
function simDisplay(team){
  let stage='',line='',firstX=0,priorRank;
  const stats=$('#sim-stats');
  return frame=>{
    const changed=stage!==frame.stage;
    if(changed){
      stage=frame.stage;
      const current=['league','semi','final'].indexOf(stage);
      simulation.querySelectorAll('[data-step]').forEach((el,i)=>{
        el.className=i===current?'current':i<current?'passed':'';
        if(i===current)el.setAttribute('aria-current','step');else el.removeAttribute('aria-current');
        if(i<current)el.querySelector('i').innerHTML=icon('check');
      });
      $('#sim-stage').textContent=phases[stage]+' 진행 중';
      if(stage==='league')stats.innerHTML=simChart();
    }
    if(stage==='league'){
      const {day,rank}=frame;
      $('#sim-day').textContent=day;
      $('#sim-rank').textContent=rank||'–';
      $('#sim-record').textContent=rec(frame);
      $('#sim-pct').textContent=frame.w+frame.l?rate(E.split(frame)):'–';
      const bar=$('.simProgress');
      bar.setAttribute('aria-valuenow',String(day));
      bar.firstElementChild.style.transform='scaleX('+(day/144)+')';
      if(day&&rank){
        const x=day*3,y=(rank-1)*10;
        if(!line)firstX=x;
        line+=(line?' L':'M')+x+' '+y;
        $('.chartLine').setAttribute('d',line);
        $('.chartArea').setAttribute('d',line+' V90 H'+firstX+' Z');
        const dot=$('.chartDot');dot.hidden=false;
        dot.style.left=(day/144*100)+'%';dot.style.top=(y/90*100)+'%';
        if(day===144){
          $('#sim-cut').textContent=rank<=4?'준결승 진출':'정규시즌 탈락';
          $('#sim-cut').className=rank<=4?'green strong':'strong';
        }
        if(priorRank!==rank)reveal($('#sim-rank'),priorRank<rank?-3:3,120);
        priorRank=rank;
      }
    }else{
      stats.innerHTML=simSeries(team,frame);
      if(changed)reveal(stats.firstElementChild,6,200);
      const tile=stats.querySelectorAll('.seriesTiles b')[frame.games.length-1];
      motion(tile,[{opacity:.4,transform:'scale(.78)'},{opacity:1,transform:'none'}],170);
    }
  };
}
function runSeason(){
  if(simBusy||!s||!['ready','league','qualify','semi','final'].includes(s.phase))return;
  simBusy=true;
  const current=s;
  let next,frames,draw,tick,done=false;
  const skip=()=>advance(true);
  const hide=()=>{if(document.hidden)skip();};
  const escape=ev=>{ev.preventDefault();skip();};
  function finish(error){
    if(done)return;
    done=true;clearTimeout(tick);
    document.removeEventListener('visibilitychange',hide);
    window.removeEventListener('pagehide',skip);
    simulation.removeEventListener('cancel',escape);
    reduced.removeEventListener?.('change',skip);
    if(simulation.open)simulation.close();
    simulation.innerHTML='';document.body.classList.remove('modal-open');
    simBusy=false;
    if(error){
      console.error(error);
      notify('시즌 진행에 실패했습니다. 이전 편성은 유지됩니다.');return;
    }
    if(s!==current)return;
    next.history.at(-1).finishedAt=Date.now();
    s=next;page='home';statPost=false;commit(true);
  }
  function advance(fast=false){
    if(done)return;
    try{
      clearTimeout(tick);
      if(fast||reduced.matches||document.hidden){
        if(next.phase!=='result'&&!E.runSeason(next))throw Error('진행할 수 없는 시즌입니다.');
      }else{
        const step=frames.next();
        if(!step.done){
          const frame=step.value;
          draw(frame);
          const wait=frame.stage==='league'?(frame.day===144?560:128):(frame.winner===null?310:620);
          tick=setTimeout(advance,wait);
          return;
        }
      }
      E.check(next);
    }catch(error){finish(error);return;}
    finish();
  }
  try{
    next=structuredClone(current);
    frames=E.seasonFrames(next);
    simulation.innerHTML=simLayout(next);
    draw=simDisplay(next);
    if(['league','ready'].includes(next.phase)){
      const day=next.league?.day||0,t=next.league?.table[0]||{w:0,l:0,d:0};
      draw({stage:'league',day,rank:day?E.ranks(next).indexOf(0)+1:0,w:t.w,l:t.l,d:t.d});
    }
    $('button[data-a=simskip]').addEventListener('click',skip,{once:true});
    simulation.addEventListener('cancel',escape);
    document.addEventListener('visibilitychange',hide);
    window.addEventListener('pagehide',skip);
    reduced.addEventListener?.('change',skip);
    document.body.classList.add('modal-open');
    simulation.showModal();
    if(next.phase==='ready'&&!reduced.matches&&!document.hidden)tick=setTimeout(advance,100);
    else advance();
  }catch(error){finish(error);}
}
function seasonReport(){
  const l=s.league, t=l.table[0];
  const batting=1+l.table.filter(a=>a.rs>t.rs).length, pitching=1+l.table.filter(a=>a.ra<t.ra).length;
  const before=s.history.at(-2);
  const diff=before?t.w-before.w:0;
  const comparison=before?`지난 시즌보다 ${diff>0?diff+'승 더 거뒀습니다.':diff<0?(-diff)+'승 줄었습니다.':'승수가 같습니다.'}`:'';
  const rankNames=`득점 ${batting}위 · 실점 ${pitching}위`;
  const name=esc(s.names[0]);
  return `<div class="teamreport">
    <div class="spread"><b>${name}의 정규시즌</b>${badge(rankNames,'brandcolor')}</div>
    <p class="sm muted gap4">${t.rs}득점 · ${t.ra}실점 · 경기당 ${(t.rs/144).toFixed(2)}득점, ${(t.ra/144).toFixed(2)}실점</p>
    ${comparison?`<p class="sm text gap4">${comparison}</p>`:''}
  </div>`+clubLeaders();
}
function resultView(){
  const l=s.league,h=s.history.at(-1),win=h.champion===0;
  const name=s.streak===3?'쓰리핏 · 왕조 달성':win?('한국시리즈 '+(s.streak>1?s.streak+'연속 ':'')+'우승'):h.exit;
  const sub=win?(s.streak>=3?`${esc(s.names[0])} · ${s.streak}년 연속 우승. 다음 시즌에도 기록이 이어집니다.`:`앞으로 ${3-s.streak}년 더 연속 우승하면 쓰리핏입니다.`):
    h.before?`${h.before}년 연속 우승 기록이 끝났습니다. 통산 우승은 그대로 남습니다.`:'내년에는 한국시리즈 우승에 다시 도전하세요.';
  return title(name,`${yearText(s.year)} · 정규시즌 ${h.rank}위 · ${rec(h)}`,nextBtn('재계약 진행','protect'))+
   `<div class="stack">
    <section class="card panel resultbanner ${win?'won':''}"><div class="spread wrap"><div class="row"><div class="trophy">${icon('trophy')}</div><div><h2>우승 구단 · ${esc(s.names[h.champion])}</h2><p class="sm muted gap4">${sub}</p></div></div>${badge('연속 우승 '+h.streak+'회',win?'gold':'')}</div></section>
    ${teamSummary()}
    <div class="duo resultparts"><div class="stack">${card('포스트시즌 결과',bracket(),btn('경기 결과','lpage:cal','link','cal'))}
      ${card('우리 구단 성적',seasonReport(),btn('개인 성적','lpage:stats','link','chart'))}</div>
    <div class="stack">${submitCard(s.history.length-1)}
      ${card('정규시즌 부문별 1위',`<div class="leaders">${l.awards.map(([k,t,key,n])=>btn(`<span class="muted">${statNames[k]}</span><span class="flex ellipsis">${esc(get(key).name)} <small class="muted">${esc(s.names[t])}</small></span><b>${statText(k,n)}</b>`,'player:'+key,'leader '+(t===0?'ac':''))).join('')}</div>`,btn('리그 순위','nav:league','link'))}
    </div></div>
    <div class="spread">${btn('구단 연혁','nav:history','btn','clock')}${nextBtn('재계약 진행','protect')}</div>
    </div>`;
}
function contractView(){
  const exp=E.expiring(s.year),ready=s.protect.every(i=>i>=0);
  const group=(a,n)=>card(n?'투수 재계약':'타자 재계약',`<div class="contracts">${a.map(i=>{
    const r=player(s,i),on=s.protect[n]===i,years=s.year-s.roster[i].since;
    const next=r.rate+E.growth(r,years+1),now=r.rate+E.growth(r,years);
    const v=s.league.stats[0][i];
    return `<div class="contract ${on?'on':''}">
     <div class="spread">${btn(`<span class="radio"></span><span><b>${esc(r.name)}</b> ${badge(slots[E.fieldSlot(s,i)])}<span class="subname">${r.y} ${esc(r.team)} · ${realRow(r)}</span></span>`,'keep:'+i,'row flex left','',`aria-pressed="${on}"`)}${btn('상세','player:'+r.key,'link')}</div>
     <div class="sm text gap8">이번 시즌 · ${v.g?playStats(v,r.p):'출장 없음'}</div>
     <div class="spread gap8"><span class="sm">내년 기본 전력 <b>${E.clamp(next,30,99)}</b> <span class="${next>=now?'green':'red'}">${plus(next-now)}</span></span>${btn(on?'재계약 선택됨':'재계약 선택','keep:'+i,'compact '+(on?'tint':''))}</div></div>`;
  }).join('')}</div>`,badge(s.protect[n]<0?'0 / 1':'1 / 1',s.protect[n]>=0?'good':''));
  return title('재계약',`${s.year+1}년 차를 함께할 타자 1명과 투수 1명을 선택하세요.`,btn('추천 선택','autokeep','btn','wand'))+
   `<div class="stack">${note('계약 만료 6명 중 2명과 재계약합니다. 나머지 14명은 잔류하고 빈 네 자리는 새로 지명합니다.')}
    <div class="two contractgrid">${group(exp.slice(0,3),0)}${group(exp.slice(3),1)}</div>
    <div class="card cardfoot"><div class="flex">${ready?s.protect.map(i=>badge(esc(player(s,i).name),'good')).join(' '):'타자와 투수를 한 명씩 선택하세요.'}</div>${nextBtn('다음 시즌으로','nextyear','btn primary',ready?'':'disabled')}</div>
    ${btn('시즌 결산으로 돌아가기','backresult','link subtle','prev')}</div>`;
}
function historyView(){
  if(!s)return noClub('구단 연혁');
  const rows=s.history.slice().reverse();
  return title('구단 연혁',`${esc(s.names[0])} · ${esc(s.manager)} · ${levels[s.level]} 리그`,nextBtn('단장실','nav:home'))+
    `<div class="stack"><div class="card summary">${[['통산 우승',s.titles],['연속 우승',s.streak],['최장 연속',s.longest],['왕조 달성',s.dynasties]].map(([k,n])=>`<div><span>${k}</span><strong>${n}회</strong></div>`).join('')}</div>
    ${card('시즌 기록',rows.length?rows.map(h=>`<div class="historyItem">
      <div class="spread wrap"><div><b>${yearText(h.year)}</b> ${badge(h.exit,h.champion===0?'good':'')} ${h.streak===3?badge('쓰리핏','gold'):''}
      <div class="muted sm gap4">정규 ${h.rank}위 · ${rec(h)} · 우승 ${esc(s.names[h.champion])}</div></div>
      <div class="actions">${btn('당시 엔트리','old:'+h.year,'compact','people')}${btn(sharedBoard?'랭킹 등록':'내 기록 보기','submit:'+(h.year-1),'compact','trophy')}</div></div>
      <div class="group sm text gap8"><b>전력 ${h.power.toFixed(1)}</b> · 연속 우승 ${h.streak}회 · 대표 선수 ${h.stars.map(k=>esc(get(k).name)).join(' / ')}</div>
      ${h.kept?`<div class="sm muted gap4">재계약 · ${h.kept.map(k=>esc(get(k).name)).join(', ')}</div>`:''}</div>`).join(''):empty('아직 완료된 시즌이 없습니다.','시즌을 마치면 당시 타순과 투수진이 남습니다.'))}
    ${card('구단 정보',`<div class="panel sm text">${slots.length}명 엔트리 · 드래프트 코드 <b>${esc(s.seed)}</b> · 창단 구단 ${esc(clubs[s.club][1])}<br>한국시리즈에서 3시즌 연속 우승하면 왕조 1회를 기록합니다. 4연패부터는 연속 우승 수와 최장 기록이 늘어납니다.</div>`)}
    </div>`;
}
function snapshot(x,ranked=false){
  viewedEntry=x;
  const team=(p,list)=>table([p?'보직':'타순',['선수 · 시즌','left'],[p?'구분':'위치','widecell'],'실제 기록','전력'],list.map((i,j)=>{
    const r=get(x.roster[i]),v=x.stats[i];
    const order=p?slots[9+j]:`${j+1}번<span class="subname snapshotPos">${slots[i]}</span>`;
    return `<tr><td>${order}</td><td class="left">${btn(labelPlayer(r),'player:'+r.key,'left')}</td><td class="widecell">${p?roleLabel(r):slots[i]}</td>
      <td>${p?'ERA '+era(r.era):'OPS '+scaled(r.ops)}<span class="subname">${p?ip(r.outs)+'이닝':r.hr+'홈런'}</span></td><td><b>${x.strengths[i]}</b></td></tr>
    <tr class="gameSub"><td></td><td colspan="4" class="left muted">${v.g?'게임 · '+playStats(v,p):'게임 · 등판 없음'}</td></tr>`;
  }).join(''),'tight snapshot');
  showSheet('snapshot','당시 엔트리 · '+esc(x.name),`<div class="panel"><h3>${esc(x.manager)} · ${yearText(x.year)} · ${esc(x.exit)}</h3>
    <div class="muted sm gap4">${levels[x.level]} · 정규 ${x.rank}위 · ${rec(x)}</div>
    <div class="topgap">${gridStats([['팀 전력',x.power.toFixed(1)],['연속 우승',x.streak+'회'],['점수',x.score.toFixed(1),'ac']],'f3')}</div>
    <p class="tiny muted topgap">해당 시즌의 최종 편성입니다. 선수 이름을 누른 뒤 ‘당시 성적’에서 정규시즌 기록을 볼 수 있습니다.</p></div>
    ${head('타순 · 9명')}${team(false,x.order)}${head('투수진 · 11명')}${team(true,x.rotation)}<div class="cardfoot">${btn('닫기','close','btn w100')}</div>`,true);
}
function archiveData(){
  const sort=arch.sort;
  const filtered=E.records.filter(r=>r.p===(arch.kind==='p')&&(!arch.year||r.y===arch.year)&&(!arch.team||r.team===arch.team)&&
    (!arch.pos||r.pos===arch.pos)&&(!arch.name||r.name.toLocaleLowerCase().includes(arch.name.toLocaleLowerCase())));
  const cmp=(x,y)=>x===y?0:x==null?1:y==null?-1:(x-y)*arch.dir;
  return filtered.sort((a,b)=>cmp(a[sort],b[sort])||(b.p?b.outs-a.outs:b.pa-a.pa)||b.y-a.y);
}
function archiveRows(){
  const rows=archiveData(),p=arch.kind==='p',max=Math.max(1,Math.ceil(rows.length/30));
  arch.page=E.clamp(arch.page,0,max-1);
  const cols=p?[['g','경기'],['outs','이닝'],['era','ERA'],['w','승'],['l','패'],['k','탈삼진'],['sv','세이브'],['hld','홀드']]:[['g','경기'],['pa','타석'],['av','타율'],['hr','홈런'],['rbi','타점'],['sb','도루'],['ops','OPS']];
  const keys=[...new Set([arch.sort,...(p?['outs','era','k','w','sv']:['av','hr','ops','pa','rbi']),...cols.map(a=>a[0])])];
  const order=keys.map(key=>cols.find(v=>v[0]===key)).filter(Boolean);
  const getvalue=(r,k)=>k==='era'?era(r.era):['av','ops'].includes(k)?scaled(r[k]):k==='outs'?ip(r.outs):r[k];
  return `<div class="spread archiveCount"><span class="muted sm">${comma(rows.length)}개 시즌 기록</span>${select([['y','최근 시즌'],...cols].map(([k,n])=>[k,n+(k==='y'?'':' 순')]),arch.sort,'archsort','기록 정렬')}</div>`+
    (rows.length?table([['선수 · 시즌','left'],['위치','left'],...order.map(([k,n],j)=>[btn(n+(k===arch.sort?(arch.dir<0?' ↓':' ↑'):''),'archsort:'+k,k===arch.sort?'sort':''),j>=4?'widecell':j>=3?'tblmid':''])],rows.slice(arch.page*30,(arch.page+1)*30).map(r=>`<tr class="clickable" data-a="player:${r.key}"><td>${btn(labelPlayer(r),'player:'+r.key,'left')}</td><td class="left">${badge(r.pos)}</td>${order.map(([k],j)=>`<td class="${j>=4?'widecell':j>=3?'tblmid':j===0?'strong':''}">${getvalue(r,k)}</td>`).join('')}</tr>`).join(''),'tight archiveTable'):empty('검색 결과가 없습니다.','연도 또는 구단 조건을 바꿔 보세요.'))+
    `<div class="cardfoot">${btn('이전','archprev','compact','prev',arch.page<=0?'disabled':'')}<span class="muted sm">${arch.page+1} / ${max}</span>${btn('다음','archnext','compact','next',arch.page>=max-1?'disabled':'')}</div>`;
}
function archiveView(){
  const p=arch.kind==='p';
  const teams=[...new Set(E.records.map(x=>x.team))].sort((a,b)=>a.localeCompare(b,'ko'));
  return title('기록실','1982–2026 KBO 정규시즌 · 선수 3,624명',btn('데이터 출처','sources','btn','info'))+
    `<section class="card">${seg([['b','타자 10,209'],['p','투수 7,971']],arch.kind,'archtype','tabs')}
    <div class="filters archiveFilter"><input type="search" id="search" value="${esc(arch.name)}" placeholder="선수 이름 검색" aria-label="선수 이름 검색" autocomplete="off" maxlength="25">
    ${select([[0,'모든 연도'],...E.range(1982,2027).reverse().map(y=>[y,y+'년'])],arch.year,'archyear','기록 연도')}
    ${select([['','모든 구단'],...teams.map(x=>[x,x])],arch.team,'archteam','당시 소속팀')}
    ${select([['','모든 위치'],...(p?['SP','RP','CP']:['C','1B','2B','3B','SS','OF','DH','P']).map(x=>[x,position[x]])],arch.pos,'archpos','위치')}
    ${btn('초기화','archreset','link subtle','refresh')}</div>
    <div class="sm muted archivehint">${p?'선발·불펜·마무리는 게임용 분류입니다.':'2000년까지 수비 위치는 추정치입니다.'} 비율 기록은 규정 타석·이닝 제한 없이 표시합니다.</div>
    <div id="recordList">${archiveRows()}</div></section>`;
}

const G=DynastyGitHub(E,R);
const githubRepo=G.resolve(location,$('meta[name="ranking-github"]').content);
const publicBoard=githubRepo?DynastyPublicBoard(E,R,G,githubRepo):null;
const api=githubRepo?'':$('meta[name="ranking-api"]').content||(['localhost','127.0.0.1'].includes(location.hostname)&&location.port==='58604'?'/api':'');
const sharedBoard=!!(api||githubRepo);
let boardMode=sharedBoard?'all':'mine';
let rankRequest=0,submitting=false;
function ownerToken(){
  let owner=safeStorage.get(STORE+'owner');
  if(!owner||!/^[0-9a-f]{32}$/.test(owner)){
    owner=idHex();
    if(!safeStorage.set(STORE+'owner',owner))throw Error('브라우저 저장소 사용을 허용해 주세요.');
  }
  return owner;
}
async function request(path,init){
  const controller=new AbortController(),timeout=setTimeout(()=>controller.abort(),22000);
  try{
    const res=await fetch(api+path,{...init,credentials:'omit',signal:controller.signal,cache:'no-store'});
    const data=await res.json();
    if(!res.ok)throw Error(data.error||'랭킹 요청에 실패했습니다.');
    return data;
  }finally{clearTimeout(timeout);}
}
function localBoard(){
  const board=loadedJSON(BOARD,[]);
  return Array.isArray(board)?board:[];
}
const githubActive=()=>!!githubRepo&&boardMode==='all';
function personalRows(){
  const entries=localBoard(),seen=new Set(entries.map(x=>x.id));
  // A local season can enter personal standings without an online submission.
  for(let i=1;i<=3;i++){
    let club;
    if(i===slot)club=s;
    else {
      const data=safeStorage.get(SAVES+i);
      if(data)try{club=E.read(data);}catch{continue;}
    }
    if(!club)continue;
    for(let j=0;j<club.history.length;j++){
      const h=club.history[j];
      if(!Number.isSafeInteger(h.finishedAt)||h.finishedAt<1||h.finishedAt>Date.now()+60000)continue;
      const id='season-'+i+'-'+j;
      if(!seen.has(id)){
        entries.push({...R.capture(club,j),id,stamp:h.finishedAt,owner:i,week:R.week(h.finishedAt)});
        seen.add(id);
      }
    }
  }
  return entries;
}
let personalCache=[];
let readOption=null;
function reloadRank(option=null){
  publicBoard?.cancel();
  rankCache=null;
  if(option!=='extra')rankWeek='';
  readOption=option;
  paint();
}
async function loadRank(){
  const token=++rankRequest;
  const opt=readOption;
  readOption=null;
  try{
    let payload;
    if(githubActive()){
      payload=await publicBoard.list({level:rankLevel,week:rankWeek,refresh:opt==='refresh',extra:opt==='extra',
        progress:(i,n)=>{const info=$('#rank-progress');if(info&&token===rankRequest)info.textContent=`시즌 기록 확인 중 · ${i} / ${n}`;}
      });
    }else if(api&&boardMode==='all'){
      payload=await request('/rankings?level='+rankLevel+(rankWeek?'&week='+encodeURIComponent(rankWeek):''));
    }else{
      const now=R.week(),week=rankWeek||now, entries=personalRows();
      personalCache=entries;
      payload={week,weeks:[...new Set([now,...entries.map(b=>b.week)])].sort().reverse(),rows:R.ranked(entries.filter(b=>b.week===week&&b.level===rankLevel))};
    }
    if(!payload||page!=='ranking'||token!==rankRequest)return;
    rankCache=payload;rankWeek=payload.week;
  }catch(e){
    if(page!=='ranking'||token!==rankRequest)return;
    rankCache={failed:true,message:githubActive()?e.message:''};
  }
  paint();
}
function rankViewRows(){
  if(!rankCache)return empty('<span id="rank-progress" role="status">순위를 불러오는 중</span>','');
  if(rankCache.failed)return empty('순위를 불러오지 못했습니다.',(rankCache.message?esc(rankCache.message)+' ':'')+'게임과 저장은 계속할 수 있습니다.',btn('다시 시도','rankrefresh','btn','refresh'));
  const a=rankCache.rows;
  if(!a.length)return empty('표시할 기록이 없습니다.',boardMode==='mine'?'시즌을 마치면 여기에 최고 기록이 남습니다.':'시즌 결산이나 구단 연혁에서 기록을 등록해 보세요.',nextBtn(s?'단장실로':'구단 창단','nav:home'));
  return table(['순위',['구단 · 단장','left'],['시즌','widecell'],'전력','연속 우승','점수',['엔트리','widecell']],a.map((x,i)=>`<tr class="clickable" data-a="entry:${esc(x.id)}">
    <td><b>${i+1}</b></td><td class="left">${btn(`<span class="name teamname">${esc(x.name)}</span><span class="subname teamname">${esc(x.manager)}</span>`,'entry:'+x.id,'left')}</td>
    <td class="widecell">${yearText(x.year)}</td><td>${x.power.toFixed(1)}</td><td>${x.streak>=3?badge(x.streak+'회','gold'):x.streak+'회'}</td>
    <td class="ac strong">${x.score.toFixed(1)}</td><td class="widecell">${btn('명단 보기','entry:'+x.id,'link right')}</td></tr>`).join(''),'ranktable');
}
function publicDetails(){
  if(!githubActive())return '';
  const older=rankCache?.more?`<div class="cardfoot ghSource"><span class="sm muted">일부 기록만 조회했습니다.</span>${btn('더 불러오기','rankmore','compact')}</div>`:'';
  const skipped=rankCache?.rejected?`<p class="sm muted panel">이번 주에 재현할 수 없는 기록 ${rankCache.rejected}건을 제외했습니다.</p>`:'';
  const stale=rankCache?.warning?note(esc(rankCache.warning)+' 마지막으로 받아 온 순위입니다.','warn'):'';
  return stale+older+skipped;
}
function rankingView(){
  const wks=rankCache?.weeks||[rankWeek||R.week()];
  const mine=boardMode==='mine';
  return title('주간 랭킹','매주 월요일 0시 갱신 · 한국 시간',btn('새로고침','rankrefresh','btn','refresh'))+
    `<div class="ranklayout"><section class="card">
      ${sharedBoard?seg([['all','전체 순위'],['mine','내 기록']],boardMode,'boardsource','tabs'):''}
      <div class="filters spread">${seg(levels.map((x,i)=>[i,x]),rankLevel,'ranklevel')}${select(wks.map(w=>[w,w.slice(0,4)+'년 '+R.span(w)]),rankWeek,'rankweek','랭킹 주간')}</div>
      ${publicDetails()}${rankViewRows()}<div class="cardfoot sm muted">구단을 누르면 등록 당시의 타순, 투수진, 정규시즌 성적이 열립니다.</div></section>
      <div class="stack">${card('점수 계산',`<div class="panel"><div class="strong ac">연속 우승 횟수 × 100 + 팀 전력</div>
        <p class="sm text gap8">팀 전력은 타선 45%, 선발진 35%, 구원진 20%를 반영합니다. 동점이면 정규시즌 승수, 먼저 등록한 순으로 정합니다.</p>
        <p class="sm muted topgap">${mine?'이 기기의 저장 슬롯별로 해당 주에 마친 시즌 중 최고 점수를 표시합니다.':'등록한 주에 집계합니다. 여러 번 등록하면 난이도별 최고 점수 하나만 남습니다.'}</p></div>`)}
        ${s?.history.length?submitCard(s.history.length-1):''}
        ${mine&&sharedBoard?note('내 기록은 이 기기에서만 보입니다. 전체 순위에 올리려면 랭킹 등록을 선택하세요.'):''}
      </div></div>`;
}
function showGitHubForm(index){
  const x=R.capture(s,index);
  let draft;
  try{draft=G.draft(githubRepo,R.proof(s,index));}
  catch{return notify('등록 코드 생성에 실패했습니다. 저장 파일과 시즌 버전을 확인해 주세요.');}
  const footer=`<details class="ghCode" ${draft.manual?'open':''}><summary>${draft.manual?'긴 기록입니다. 아래 본문을 복사하세요.':'작성 화면이 비어 있을 때 사용할 본문'}</summary>
    <textarea id="issue-code" rows="4" readonly aria-label="등록용 본문">${esc(draft.body)}</textarea>
    <div class="spread">${btn('본문 복사','copyproof','compact')}${external(G.base+githubRepo+'/issues/new?title='+encodeURIComponent(draft.title),'빈 작성 화면 열기')}</div></details>`;
  showSheet('github','주간 랭킹 등록',`<div class="panel stack">
    <div><h3>${esc(x.name)} · ${yearText(x.year)} · ${x.score.toFixed(1)}점</h3>
    <p class="sm muted gap4">${esc(x.manager)} · ${levels[x.level]} · 연속 우승 ${x.streak}회</p></div>
    <p class="text sm">등록하면 다른 단장들이 당시 선수 20명의 타순과 보직, 개인 성적을 볼 수 있습니다.</p>
    <p class="sm muted">GitHub 로그인이 필요합니다. 계정명, 단장명, 구단명과 드래프트 코드, 시즌 운영 내역이 공개 이슈로 남습니다.</p>
    <p class="sm text">새 창에서 ${draft.manual?'복사한 본문을 붙여 넣고':'내용을 확인하고'} <b>Create</b>를 누른 뒤 여기로 돌아오세요.</p>
    ${footer}
    <a class="btn primary large w100 ghOpen" target="_blank" rel="noopener noreferrer" href="${esc(draft.href)}">등록 화면 열기 ${icon('arrow')}</a>
    ${btn('등록 후 순위 확인','afterissue:'+x.level,'btn w100','refresh')}
    ${btn('내 기록만 보기','deviceask:'+index,'link subtle')}
    </div>`);
}
async function copyProof(){
  const area=$('#issue-code');
  if(!area)return;
  try{await navigator.clipboard.writeText(area.value);notify('등록용 본문을 복사했습니다.');}
  catch{area.focus();area.select();notify('선택한 내용을 복사해 주세요.');}
}
function submitCard(index){
  const x=R.capture(s,index);
  return card('주간 랭킹',`<div class="panel"><div class="spread"><div class="flex"><b>${esc(x.name)} · ${yearText(x.year)}</b><p class="muted sm gap4"><span class="nowrap">연속 우승 ${x.streak}회 × 100</span> <span class="nowrap">+ 전력 ${x.power.toFixed(1)}</span></p></div><strong class="bigger ac">${x.score.toFixed(1)}</strong></div>
  <div class="actions topgap">${btn('엔트리 보기','old:'+x.year,'btn flex')}${btn(sharedBoard?'랭킹 등록':'내 기록 보기','submit:'+index,'btn primary flex','trophy')}</div></div>`,badge(levels[x.level]));
}
function showPersonal(index){
  const h=s.history[index];
  if(!h)return;
  closeSheet();
  // Older save versions did not record a completion time. Start their private
  // ranking at the time the user explicitly chooses to add the record.
  if(!h.finishedAt){h.finishedAt=Date.now();persist();}
  boardMode='mine';rankLevel=s.level;rankWeek=R.week(h.finishedAt);
  rankCache=null;page='ranking';paint(true);
}
function submitAsk(index){
  if(!sharedBoard)return showPersonal(index);
  if(githubRepo)return showGitHubForm(index);
  const x=R.capture(s,index);
  ask('주간 랭킹에 등록할까요?',`<b>${esc(x.name)} · ${esc(x.manager)} · ${x.score.toFixed(1)}점</b>
  <p class="gap8">등록하면 ${yearText(x.year)}의 단장명과 구단명, 20명 엔트리와 성적이 ${api==='/api'?'이 PC의 전체 순위에':'전체 순위에'} 공개됩니다.</p>
  <p class="sm muted gap8">점수를 확인하기 위해 드래프트 코드와 시즌 운영 내역, 임의의 식별자를 보냅니다. 등록 시점을 기준으로 집계합니다.</p>`,'postrank:'+index,'랭킹 등록');
}
async function submitRank(index){
  if(submitting||!s?.history[index])return;
  submitting=true;
  const x=R.capture(s,index),p=R.proof(s,index),current=s;
  const button=sheet.querySelector('[data-a^="postrank:"]');
  if(button){button.disabled=true;button.textContent='확인 중…';}
  try{
    const result=await request('/rankings',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({token:ownerToken(),proof:p})});
    if(current!==s||modal!=='ask'||!button?.isConnected)return;
    boardMode='all';
    if(modal==='ask')closeSheet();
    if(!s||s.names[0]!==x.name)return;
    rankLevel=x.level;rankWeek=result.week;rankCache=null;page='ranking';paint(true);
    notify(result.duplicate?'이미 등록된 시즌입니다. 기존 랭킹을 엽니다.':'등록했습니다. 주간 최고 기록이 순위에 반영됩니다.');
  }catch(e){
    if(button){button.disabled=false;button.textContent='다시 등록';}
    notify(e.name==='AbortError'||e instanceof TypeError?'기록을 등록하지 못했습니다. 잠시 후 다시 시도하세요.':e.message);
  }finally{submitting=false;}
}
async function showRankEntry(id){
  try{
    const row=boardMode==='mine'?personalCache.find(e=>e.id===id):githubActive()?publicBoard.get(id):await request('/rankings/'+encodeURIComponent(id));
    if(row&&page==='ranking')snapshot(row,true);
  }catch{notify('엔트리를 불러오지 못했습니다.');}
}
function saveView(){
  const cards=[1,2,3].map(i=>{
    const m=loadedJSON(SAVES+i+':meta',null),active=i===slot;
    return `<section class="card panel stack"><div class="spread"><h2>슬롯 ${i}</h2>${active?badge('현재 슬롯','brandcolor'):''}</div>
      <div>${m?`<h3>${esc(m.name)} · ${esc(m.manager)}</h3>
      <div class="sm muted gap4">${m.year}년 차 · ${phases[m.phase]} · ${levels[m.level]}</div><div class="sm text">연속 우승 ${m.streak}회</div><div class="tiny muted gap8">${new Date(m.stamp).toLocaleString('ko-KR')}</div>`:`<b>빈 슬롯</b><p class="sm muted gap4">새 구단으로 시작할 수 있습니다.</p>`}</div>
      <div class="actions">${btn(m?'이어하기':'구단 창단','load:'+i,'btn '+(active?'primary':''))}${m?btn('새 구단','new:'+i,'btn'):''}</div></section>`;
  }).join('');
  return title('저장 관리','자동 저장은 현재 브라우저와 접속 주소에 연결됩니다.')+
    `<div class="stack"><div class="three saves">${cards}</div>
    ${card('파일로 옮기기',`<div class="panel stack"><p class="text">PC와 휴대폰 사이에서 이어 하려면 저장 파일을 내려받아 다른 기기에서 불러오세요. 현재 슬롯 ${slot}에 적용됩니다.</p><div class="actions">
      ${btn('저장 파일 다운로드','export','btn','down',s?'':'disabled')}${btn('저장 파일 불러오기','import','btn','up')}</div></div>`)}
    ${note('시크릿 창을 닫거나 브라우저의 사이트 데이터를 지우면 저장이 사라질 수 있습니다. 다른 기기와 자동으로 동기화되지 않습니다.')}
    </div>`;
}
function saveFile(){
  if(!s)return;
  const url=URL.createObjectURL(new Blob([E.serialize(s)],{type:'application/json'}));
  const a=document.createElement('a');a.href=url;a.download=`왕조건설_슬롯${slot}_${s.year}년차.json`;
  document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),30000);
}
let pendingFile;
$('#file-open').addEventListener('change',async ev=>{
  const f=ev.target.files[0];ev.target.value='';
  if(!f)return;
  try{
    if(f.size>8e6)throw Error('8MB 이하 파일을 선택하세요.');
    pendingFile=E.read(await f.text());
    ask('저장 파일 불러오기',`${esc(pendingFile.names[0])} · ${pendingFile.year}년 차를 슬롯 ${slot}에 저장합니다. 이 슬롯의 기존 저장은 교체됩니다.`,'usefile','불러오기');
  }catch{pendingFile=null;notify('이 버전과 맞는 왕조건설 저장 파일을 선택하세요.');}
});
function selectSave(n,makeNew=false){
  if(![1,2,3].includes(n))return;
  closeSheet();s=null;slot=n;slotConflict=false;saved=true;offlineMsg='';choice=null;home=blankHome();
  if(makeNew){safeStorage.del(SAVES+n);safeStorage.del(SAVES+n+':meta');}
  else s=loadSlot(n);
  safeStorage.set(STORE+'slot',String(slot));go('home');
}
function sourcesBlock(){
  return `<div class="stack sm text">
    <section><h3>실제 정규시즌 기록</h3><p class="gap4">${external(E.data.source,'netsong · KBO Player Stats 1982–2026')} v7 (2026.10.13). ${external(E.data.license,'CC BY-NC-SA 4.0')}. 출처는 ${external('https://www.koreabaseball.com/Record/Player/HitterBasic/Basic1.aspx','KBO 기록실')}입니다. 45개 시즌, 3,624명의 타격 10,209행과 투구 7,971행을 사용합니다.</p></section>
    <section><h3>가공 범위</h3><p class="gap4">필요 열 선택, 이닝 변환, OPS·WHIP 계산, 포지션·보직 분류와 게임 능력치 환산을 거쳤습니다. 1982–1985년 출루율은 당시 표기 방식에 맞췄습니다. 2000년까지 타자 수비 위치는 추정이며 2001년부터는 출장 기록 등을 바탕으로 분류했습니다. 외야는 좌·중·우 모두 가능합니다.</p></section>
    <section><h3>지명 이력</h3><p class="gap4">기존 프로젝트에서 뽑은 2022–2026년 ${external('https://www.koreabaseball.com/Kbo/Board/Ebook/EbookYear.aspx','연감 명단')} 550건 중 259건에 연감 단서를 추가했습니다. 이번 게임은 정규시즌 기록이 기준이고 역대 신인 전체 명단을 재현하지 않습니다.</p></section>
    <section><h3>사용 범위</h3><p class="gap4">비공식 비영리 야구 게임입니다. 한국야구위원회와 구단이 운영하거나 후원하는 서비스가 아닙니다. 게임 결과는 가상입니다. 가공한 시즌 데이터에는 ${external(E.data.license,'CC BY-NC-SA 4.0')}을 적용합니다. 자료 재사용 시 ${external('https://www.koreabaseball.com/Etc/Policy.aspx','KBO 이용약관')}과 원자료 권리를 확인하세요.</p></section>
  </div>`;
}
function guideView(){
  const notes=[
    ['왕조의 조건','같은 구단으로 한국시리즈 3시즌 연속 우승이 목표입니다. 정규시즌 1위만으로는 횟수가 늘지 않습니다. 우승에 실패하면 연속 기록이 0이 되고 통산 우승과 최장 기록은 남습니다.'],
    ['지명과 실제 기록','타자 9명과 투수 11명을 뽑습니다. 100타석 이상 타자 또는 20이닝 이상 투수의 서로 다른 시즌 4개를 비교하세요. 첫해 3번, 다음 해부터 1번 다시 뽑을 수 있습니다. 한 사람은 한 시즌만 보유할 수 있습니다.'],
    ['게임 능력과 출장량','선수 비교에 쓰는 탭은 직접 바꿀 때까지 유지됩니다. 정규시즌 길이에 따라 타자는 경기당 3.1타석, 선발은 1이닝, 구원은 0.42이닝(최소 45이닝)을 게임 기준으로 씁니다. 기준에 못 미치면 종합 전력은 60점에, 경기에서 쓰는 타격·투구 확률은 당시 리그 평균에 가까워집니다.'],
    ['선수단 운영','두 교체 버튼으로 타순과 보직을 맞바꿉니다. 본래 보직이 아닌 구원 투수의 선발 전환은 전력 −13, 선발의 구원 전환은 −5입니다. 불펜 1번부터 중요한 상황에 우선 투입하고 9회 접전은 마무리를 우선합니다. 시즌을 진행하기 전에 운영 방식을 정하세요.'],
    ['시즌 진행','시즌 시뮬레이션 한 번으로 정규시즌부터 한국시리즈까지 마칩니다. 팀당 144경기, 상대마다 홈 8경기와 원정 8경기입니다. 정규시즌은 연장 12회까지, 포스트시즌은 승부가 날 때까지 진행합니다. 승률이 같으면 득실차, 득점, 추첨 순으로 비교합니다. 1위와 4위, 2위와 3위가 5전 3선승 준결승을 치릅니다. 한국시리즈는 7전 4선승입니다.'],
    ['재계약과 성장','시즌마다 6명의 계약이 끝납니다. 타자 1명, 투수 1명을 보호하고 4명을 보강합니다. 기록 자체는 보존하고 나이에 따라 게임 전력만 변합니다. 시즌 집중 훈련은 해마다 새로 지정합니다.'],
    ['주간 랭킹','결산 또는 구단 연혁에서 원하는 시즌을 직접 등록합니다. 한국 시간 월요일 0시 기준, 연속 우승 횟수 × 100 + 팀 전력으로 집계합니다. 일반·도전·입문 기록은 따로 비교합니다.'+' 시즌을 마치면 이 기기에 자동으로 저장됩니다. 전체 순위에 올릴 기록은 직접 선택하세요.'],
    ['기록 읽기','OPS는 출루율과 장타율의 합입니다. ERA는 9이닝당 자책점, WHIP는 이닝당 볼넷과 피안타의 합입니다. 투구 이닝 뒤의 ⅓과 ⅔는 아웃 1개와 2개입니다. 게임 내 경기에서는 실책과 사구를 별도로 만들지 않습니다.']
  ];
  return title('게임 안내','기록을 보고 선수를 고르고, 승부를 보며 팀을 조정하세요.',nextBtn('단장실','nav:home'))+
   `<div class="duo"><div class="card panel stack">${notes.map(([a,b])=>`<section><h3>${a}</h3><p class="sm text gap4">${b}</p></section>`).join('')}</div>
    ${card('기록과 출처',`<div class="panel">${sourcesBlock()}</div>`)}</div>`;
}

function resetArchive(){
  arch={kind:arch.kind,year:0,team:'',pos:'',name:'',sort:arch.kind==='b'?'hr':'w',dir:-1,page:0};
}
function changeArchiveSort(k,toggle=false){
  arch.dir=toggle&&arch.sort===k?-arch.dir:k==='era'?1:-1;arch.sort=k;arch.page=0;paint();
}
function editSquad(part){squadTab=part;go('squad');}
let draftLock=false;
function actions(raw){
  const [a,b,c,d]=raw.split(':'),n=Number(b),m=Number(c);
  switch(a){
    case 'nav':return go(b);
    case 'menu':return showSheet('menu','메뉴',`<div class="drawer">${clubBlock()}${navItems()}</div>`);
    case 'close':return closeSheet();
    case 'sheetback':return backSheet();
    case 'sources':return showSheet('sources','기록과 출처',`<div class="panel">${sourcesBlock()}</div>`);
    case 'club':{
      if(s||!clubs[n]||n===home.club)return;
      home.club=n;theme();
      document.querySelectorAll('.clubbtn').forEach((el,i)=>{
        el.classList.toggle('on',i===n);el.setAttribute('aria-pressed',String(i===n));
      });
      $('#teamname').placeholder=clubs[n][0];
      return;
    }
    case 'level':home.level=n;return paint();
    case 'shuffle':home.seed=fresh();home.ownSeed=false;paint();return reveal($('.peek tbody'),5,175);
    case 'found':{
      if(s)return;
      const backup=loadSlot(slot);
      if(backup){s=backup;go('save');notify('기존 구단이 있습니다. 빈 슬롯을 선택하세요.');return;}
      try{
        s=E.create({...home,seed:clean(home.seed,22)||fresh()});
      }catch(e){notify(e.message);return;}
      choice=null;page='home';return commit(true);
    }
    case 'choose':if(n!==choice&&s.offers.includes(n)){focusChoice(n);refreshScout();}return;
    case 'pick':{
      if(draftLock||n!==choice||!E.draft(s,n,assignment))return;
      draftLock=true;setTimeout(()=>{draftLock=false;},285);
      choice=null;commit(true);
      if(s.phase==='ready')notify('20명을 모두 지명했습니다. 타순과 투수진을 확인하세요.');
      else if(!get(n).p&&E.currentP(s))notify('타자 지명 완료 · 이제 투수진을 꾸리세요.');
      else notify(get(n).name+' 지명 완료');
      return;
    }
    case 'drafttab':return tabPreference(b);
    case 'reroll':if(E.reroll(s)){choice=null;commit();}return;
    case 'autopick':return ask('남은 선수를 자동으로 뽑을까요?',`이미 지명한 선수는 유지합니다. 남은 ${s.total-s.pick}명은 매번 나온 네 후보 중 게임 전력이 높은 선수를 뽑습니다.`,'doauto','자동 지명');
    case 'doauto':closeSheet();E.autoDraft(s);choice=null;return commit(true);
    case 'slots':return showSheet('slots','선수단 구성',openSlots()+`<div class="panel">${btn('명단 전체 보기','nav:squad','btn w100')}</div>`);
    case 'player':return playerDetail(n,statTab,sheet.open);
    case 'playerkind':tabPreference(c);return playerDetail(n,c);
    case 'seasonrecord':return playerDetail(n,statTab,true);
    case 'edit':return editSquad(b);
    case 'squadtab':squadTab=b;swapFrom=null;return paint();
    case 'arrange':E.autoArrange(s);swapFrom=null;commit();reveal($('.roster tbody'),4,160);return notify('타순과 투수 보직을 추천 순서로 편성했습니다.');
    case 'swap':{
      if(swapFrom?.part===b){
        const first=swapFrom.x;
        E.swap(s,b,first,m);swapFrom=null;commit();
        if(first!==m){
          const rows=document.querySelectorAll('.roster tbody tr');
          reveal(rows[first],first<m?10:-10);reveal(rows[m],first<m?-10:10);
        }
        return;
      }else{swapFrom={part:b,x:m};paint();return;}
    }
    case 'tactic':s.tactics[b]=m;return commit();
    case 'runseason':return runSeason();
    case 'box':return boxView(n,c||'points');
    case 'opponent':return opponent(n);
    case 'seasonplayer':return seasonPlayer(n,m,+d);
    case 'lpage':page='league';leagueTab=b;calPage=Math.floor(Math.max(0,s.league.day-1)/12);return paint(true);
    case 'ltab':leagueTab=b;return paint();
    case 'prevcal':calPage=Math.max(0,calPage-1);return paint();
    case 'nextcal':calPage=Math.min(11,calPage+1);return paint();
    case 'recentcal':calPage=Math.floor(Math.max(0,s.league.day-1)/12);return paint();
    case 'stattype':sortStat=b==='b'?'hr':'w';return paint();
    case 'scope':scope=b;return paint();
    case 'statpost':statPost=!!n;return paint();
    case 'sortstat':sortStat=b;return paint();
    case 'protect':E.openProtection(s);return commit(true);
    case 'keep':
    case 'autokeep':{
      if(a==='autokeep')E.autoProtect(s);else if(E.expiring(s.year).includes(n))s.protect[n<9?0:1]=n;
      commit();
      for(const row of document.querySelectorAll('.contract.on')){
        if(a==='autokeep'||row.querySelector(`[data-a="keep:${n}"]`))motion(row.querySelector('.radio'),[{transform:'scale(.65)'},{transform:'scale(1.14)'},{transform:'none'}],235);
      }
      return;
    }
    case 'backresult':if(s.phase==='protect')s.phase='result';return commit(true);
    case 'nextyear':return ask('재계약을 확정할까요?',`${s.protect.map(i=>esc(player(s,i).name)).join(', ')} 선수를 남기고 4명을 보강합니다. 이번 시즌 엔트리는 구단 연혁에 보관합니다.`,'newseason','확정하고 지명');
    case 'newseason':closeSheet();if(E.nextYear(s)){choice=null;statPost=false;commit(true);}return;
    case 'old':return snapshot(R.capture(s,n-1));
    case 'entry':return showRankEntry(b);
    case 'ranklevel':rankLevel=n;rankCache=null;return paint();
    case 'rankrefresh':return reloadRank('refresh');
    case 'rankmore':return reloadRank('extra');
    case 'boardsource':boardMode=b;return reloadRank();
    case 'copyproof':return copyProof();
    case 'afterissue':{
      closeSheet();boardMode='all';rankLevel=n;page='ranking';window.scrollTo(0,0);
      return reloadRank('refresh');
    }
    case 'deviceask':return showPersonal(n);
    case 'submit':return submitAsk(n);
    case 'postrank':return submitRank(n);
    case 'archtype':arch.kind=b;arch.pos='';arch.page=0;arch.sort=b==='b'?'hr':'w';arch.dir=-1;return paint();
    case 'archreset':resetArchive();return paint();
    case 'archprev':arch.page--;return paint(true);
    case 'archnext':arch.page++;return paint(true);
    case 'archsort':return changeArchiveSort(b,true);
    case 'export':return saveFile();
    case 'import':return $('#file-open').click();
    case 'usefile':if(pendingFile){closeSheet();s=pendingFile;pendingFile=null;slotConflict=false;offlineMsg='';choice=null;page='home';commit(true);}return;
    case 'load':return selectSave(n);
    case 'new':return ask('슬롯 '+n+'의 구단을 교체할까요?','기존 구단과 이 슬롯의 연혁이 삭제됩니다. 보관하려면 해당 슬롯을 불러와 저장 파일을 먼저 내려받으세요.','reset:'+n,'삭제하고 창단',true);
    case 'reset':return selectSave(n,true);
  }
}
document.addEventListener('click',ev=>{
  const target=ev.target.closest('[data-a]');
  if(!target||target.disabled||simBusy)return;
  const act=target.dataset.a;
  actions(act);
  if(ev.detail===0&&act&&!sheet.open){
    const next=[...document.querySelectorAll('button[data-a]')].find(el=>el.dataset.a===act&&el.getClientRects().length);
    if(next&&!target.isConnected)next.focus({preventScroll:true});
  }
});
document.addEventListener('input',ev=>{
  const el=ev.target;
  if(el.id==='manager')home.manager=el.value;
  if(el.id==='teamname')home.name=el.value;
  if(el.id==='seed'){home.seed=el.value;home.ownSeed=true;}
  if(el.id==='search'){
    arch.name=el.value.trim().slice(0,25);arch.page=0;
    $('#recordList').innerHTML=archiveRows();
  }
});
document.addEventListener('toggle',ev=>{if(ev.target.id==='seed-exp'&&ev.target.isConnected)home.open=ev.target.open;},true);
document.addEventListener('change',ev=>{
  const el=ev.target;
  if(el.id==='seed'){
    home.seed=clean(el.value,22)||fresh();home.open=true;
    const first=E.create({seed:home.seed}).offers.map(get);
    const preview=$('.peek');
    if(preview){
      preview.querySelector('tbody').innerHTML=first.map(r=>`<tr class="clickable" data-a="player:${r.key}"><td>${btn(labelPlayer(r),'player:'+r.key,'left')}</td><td class="left">${badge(r.pos)}</td><td>${scaled(r.av)}</td><td>${r.hr}</td><td><b>${scaled(r.ops)}</b></td></tr>`).join('');
    }
    el.value=home.seed;
  }
  if(!el.dataset.change)return;
  const [key,i]=el.dataset.change.split(':'),v=el.value;
  switch(key){
    case 'assign':assignment=+v;return refreshScout();
    case 'focus':s.focus[+i]=+v;return commit();
    case 'calpage':calPage=+v;break;
    case 'sortstat':sortStat=v;break;
    case 'rankweek':rankWeek=v;rankCache=null;break;
    case 'archsort':return changeArchiveSort(v);
    case 'archyear':arch.year=+v;arch.page=0;break;
    case 'archteam':arch.team=v;arch.page=0;break;
    case 'archpos':arch.pos=v;arch.page=0;break;
  }
  paint();
});
paint();
})();
