/* User-approved organization: page scroll, section disclosure, and per-position modes.
 * No changes to My Teams layout, roster, league, or favorites. */
(()=>{
'use strict';
const read=(key,fallback)=>{try{return JSON.parse(localStorage.getItem(key)||'null')??fallback;}catch(_){return fallback;}};
const write=(key,value)=>{try{localStorage.setItem(key,JSON.stringify(value));}catch(_){}};
const nav=document.querySelector('.positions'),main=document.querySelector('main'),modal=document.getElementById('modal');
if(!nav||!main)return;
const closeKey='shuaCollapsedSectionsV1',scrollKey='shuaPageScrollV1',rankKey='shuaPositionModesV1';
const collapsed=read(closeKey,{}),savedScroll=read(scrollKey,{}),rankModes=read(rankKey,{});
const ranks=new Set(['QB','RB','WR','TE','FLEX']);
const scrollSelectors=['#board','#tableCard','.st-usage-table','.st-heat-scroll','.st-table-wrap','.st-intel-table','.draft-board'];
function page(){
 const current=nav.querySelector('.pos.active')?.dataset.pos||'HOME';
 return current==='ANALYTICS'?'ANALYTICS:'+ (window.ShuaStudio?.UI?.state?.view||'weekly'):current;
}
function scrollContainers(){
 return scrollSelectors.flatMap(selector=>[...main.querySelectorAll(selector)].filter(el=>el.getClientRects().length&&(el.scrollHeight>el.clientHeight+5||el.scrollWidth>el.clientWidth+5)).map((el,i)=>[selector+'|'+i,el]));
}
let current=page(),restoring=false,restoreId=0,timer=0;
function save(){
 if(restoring||modal?.classList.contains('open')||current==='MYTEAMS')return;
 const boxes={};
 for(const [key,el] of scrollContainers())boxes[key]=[el.scrollLeft,el.scrollTop];
 savedScroll[current]={x:window.scrollX,y:window.scrollY,boxes};
 write(scrollKey,savedScroll);
}
function restore(next){
 if(next==='MYTEAMS')return;
 const id=++restoreId,entry=savedScroll[next]||{x:0,y:0,boxes:{}};
 restoring=true;
 const attempt=()=>{
  if(id!==restoreId||page()!==next)return;
  window.scrollTo({top:entry.y,left:entry.x,behavior:'instant'});
  for(const [key,el] of scrollContainers()){
   const p=entry.boxes?.[key];if(p)el.scrollTo({left:p[0],top:p[1],behavior:'instant'});
  }
 };
 requestAnimationFrame(()=>{attempt();requestAnimationFrame(attempt);});
 // Asynchronous rankings/analytics may arrive after the navigation event.
 setTimeout(()=>{if(id!==restoreId)return;attempt();restoring=false;},350);
}
function syncPage(){
 const next=page();if(next===current)return;
 clearTimeout(timer);current=next;restoreId++;restoring=false;restore(next);
}
document.addEventListener('click',e=>{
 if(e.target.closest('.positions .pos,#shuaCleanNav [data-shua-studio],#shuaCleanNav [data-shua-target]'))save();
 const rank=e.target.closest('.positions .pos');
 if(rank&&ranks.has(rank.dataset.pos)&&rank.dataset.pos!==current){
  const mode=rankModes[rank.dataset.pos];
  if(mode&&['ROS','PRESEASON','DYNASTY','2027'].includes(mode)&&(rank.dataset.pos!=='FLEX'||mode!=='2027')){
   try{
    positionView=mode;
    document.querySelectorAll('#positionToggle [data-posview]').forEach(b=>b.classList.toggle('active',b.dataset.posview===mode));
   }catch(_){}
  }
 }
 if(rank||e.target.closest('#shuaCleanNav [data-shua-studio]'))requestAnimationFrame(syncPage);
 if(e.target.closest('#positionToggle [data-posview]'))setTimeout(()=>{
  const active=nav.querySelector('.pos.active')?.dataset.pos;
  if(ranks.has(active)){try{rankModes[active]=positionView;write(rankKey,rankModes);}catch(_){}}
 },0);
},true);
document.addEventListener('scroll',()=>{
 if(restoring||page()!==current)return;
 clearTimeout(timer);timer=setTimeout(save,100);
},{capture:true,passive:true});
window.addEventListener('pagehide',save);
window.addEventListener('wheel',()=>{if(restoring){restoreId++;restoring=false;}},{passive:true});
window.addEventListener('touchstart',()=>{if(restoring){restoreId++;restoring=false;}},{passive:true});
new MutationObserver(syncPage).observe(nav,{subtree:true,attributes:true,attributeFilter:['class']});
const studio=document.getElementById('shuaAnalyticsSection');
function observeStudio(el){
 if(!el||el.dataset.orgScrollWatch)return;
 el.dataset.orgScrollWatch='1';
 new MutationObserver(records=>{
  syncPage();
  if(records.some(r=>r.attributeName==='data-ready')&&el.dataset.ready==='true'&&restoring&&current.startsWith('ANALYTICS:'))restore(current);
 }).observe(el,{attributes:true,attributeFilter:['data-active-view','data-ready']});
}
observeStudio(studio);
window.addEventListener('ShuaStudioReady',()=>{observeStudio(document.getElementById('shuaAnalyticsSection'));syncPage();});
window.addEventListener('load',()=>setTimeout(()=>{syncPage();restore(current);},160),{once:true});

// Add disclosures only to titled analytics panels and the existing Overview sections.
// Keep the actual DOM, chart, buttons and handlers intact rather than rebuilding them.
function attach(section,head,key,label){
 if(!head||!label||head.querySelector(':scope > .org-disclosure'))return;
 const button=document.createElement('button');button.type='button';button.className='org-disclosure';
 const apply=()=>{
  const closed=collapsed[key]===true;
  section.classList.toggle('org-collapsed',closed);
  button.setAttribute('aria-expanded',String(!closed));
  button.setAttribute('aria-label',(closed?'Expand ':'Collapse ')+label);
  button.title=(closed?'Expand ':'Collapse ')+label;
  button.textContent=closed?'+':'−';
 };
 button.addEventListener('click',e=>{e.preventDefault();e.stopPropagation();collapsed[key]=collapsed[key]!==true;write(closeKey,collapsed);apply();});
 head.classList.add('org-disclosure-head');head.append(button);apply();
}
function decorate(){
 if(!document.body.classList.contains('shua-clean'))return;
 const scope=document.getElementById('shuaAnalyticsSection');
 if(scope&&!scope.hidden)scope.querySelectorAll('.st-panel').forEach(panel=>{
  const head=panel.querySelector(':scope > .st-panel-head'),label=head?.querySelector('h3')?.textContent.trim();
  if(label)attach(panel,head,'analytics:'+scope.dataset.activeView+':'+label,label);
 });
 const overview=document.getElementById('unifiedOverviewPanel');
 if(overview)overview.querySelectorAll('.org-overview-section').forEach(section=>{
  const head=section.querySelector(':scope > h3,:scope > span');
  const label=head?.dataset.orgLabel||head?.textContent.trim();
  if(head&&label){head.dataset.orgLabel=label;attach(section,head,'overview:'+label,label);}
 });
}
let pending=false;
function queue(){if(pending)return;pending=true;requestAnimationFrame(()=>{pending=false;decorate();});}
new MutationObserver(queue).observe(main,{childList:true,subtree:true});
if(modal)new MutationObserver(queue).observe(modal,{childList:true,subtree:true});
queue();
})();
