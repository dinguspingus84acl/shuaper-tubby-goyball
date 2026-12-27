/* Shared layout rules; preserve existing controls and their event handlers. */
(()=>{
'use strict';
const order=['ALL','QB','RB','WR','TE','FLEX','K','D/ST'];
function sortPositions(container){
 const children=[...container.children];
 if(children.length<3)return;
 const value=el=>(el.value||el.textContent).trim().toUpperCase();
 if(!children.every(el=>order.includes(value(el))))return;
 const sorted=[...children].sort((a,b)=>order.indexOf(value(a))-order.indexOf(value(b)));
 if(sorted.some((el,i)=>el!==children[i]))sorted.forEach(el=>container.append(el));
}
function overview(){
 const root=document.getElementById('unifiedOverviewPanel');if(!root)return;
 const stats=root.querySelector('#stats');
 if(stats){
  let ranks=root.querySelector('.org-rankings');
  if(!ranks){ranks=document.createElement('section');ranks.className='org-rankings org-overview-section';ranks.innerHTML='<h3>Rankings</h3>';stats.before(ranks);ranks.append(stats);}
  let matchup=root.querySelector('.org-matchup');
  if(!matchup){matchup=document.createElement('section');matchup.className='org-matchup org-overview-section';matchup.innerHTML='<h3>Matchup</h3><div class="org-matchup-stats stats"></div>';ranks.after(matchup);}
  // Move the actual card so its click/tooltip behavior remains intact.
  [...stats.children].filter(el=>/strength of schedule|matchup|opponent/i.test(el.textContent)).forEach(el=>matchup.lastElementChild.append(el));
  matchup.hidden=!matchup.lastElementChild.children.length;
 }
 const notes=root.querySelector('.note-box');
 if(notes){notes.classList.add('org-overview-section');const label=notes.querySelector(':scope > span');if(label&&!label.querySelector('.org-disclosure')&&label.textContent!=='Your Notes')label.textContent='Your Notes';}
}
function leaguePicker(){
 const root=document.getElementById('shuaMyTeams');if(!root)return;
 const grid=root.querySelector('.myteams-grid');if(!grid)return;
 let label=root.querySelector('.org-league-picker');
 if(!label){label=document.createElement('label');label.className='org-league-picker';label.append('League ');const select=document.createElement('select');select.setAttribute('aria-label','League');label.append(select);grid.before(label);select.addEventListener('change',()=>{const trigger=root.querySelector('[data-myteams-open="'+select.value+'"]');if(trigger&&trigger.getAttribute('aria-expanded')!=='true')trigger.click();});}
 const select=label.querySelector('select');
 const triggers=[...grid.querySelectorAll('[data-myteams-open]')];
 const entries=triggers.map(el=>[el.dataset.myteamsOpen,el.querySelector('.myteams-league')?.textContent+' · '+el.querySelector('.myteams-name')?.textContent]);
 const signature=JSON.stringify(entries);
 if(select.dataset.entries!==signature){select.replaceChildren(new Option('Choose a league',''),...entries.map(([value,text])=>new Option(text,value)));select.dataset.entries=signature;}
 const active=triggers.find(el=>el.getAttribute('aria-expanded')==='true');
 const selected=active?.dataset.myteamsOpen||'';if(select.value!==selected)select.value=selected;
}
function organize(){
 document.querySelectorAll('.st-position,.st-team-opportunity-pos,#stUsagePos,[data-myteams-wire-filters],.myteams-wire-filters').forEach(sortPositions);
 overview();leaguePicker();
}
// Preserve the originating list and any independently scrolling table.
const playerRows='tr:has([data-st-open]),.st-rank-row,.st-team-snap-row,.st-team-share-item,.st-injury-item,.st-schedule-best-row,.myteams-wire-line,.myteams-boxscore-player,.ls-log tbody tr';
const playerTrigger='[data-st-open],[data-myteams-player],[data-ls-player]';
let returnPosition=null,wasOpen=false;
function rememberPosition(target){
 if(document.getElementById('modal')?.classList.contains('open'))return;
 const scrolls=[];
 for(let el=target;el&&el!==document.body;el=el.parentElement){
  if(el!==document.scrollingElement&&(el.scrollHeight>el.clientHeight||el.scrollWidth>el.clientWidth))scrolls.push([el,el.scrollTop,el.scrollLeft]);
 }
 returnPosition={x:window.scrollX,y:window.scrollY,scrolls};
}
document.addEventListener('click',e=>{
 if(e.target.closest('#modal'))return;
 if(e.target.closest('#rows tr[data-id],#board [data-id],'+playerTrigger+','+playerRows))rememberPosition(e.target);
},true);
document.addEventListener('click',e=>{
 if(e.target.closest('button,a,input,select,textarea,summary,[role="button"],label'))return;
 const row=e.target.closest(playerRows);if(!row)return;
 const triggers=row.querySelectorAll(playerTrigger);
 if(triggers.length===1)triggers[0].click();
});
function restoreListPosition(){
 const modal=document.getElementById('modal');const open=!!modal?.classList.contains('open');
 if(wasOpen&&!open&&returnPosition){
  const saved=returnPosition;returnPosition=null;
  const restore=()=>{window.scrollTo({left:saved.x,top:saved.y,behavior:'instant'});for(const [el,top,left] of saved.scrolls)if(el.isConnected){el.scrollTo({top,left,behavior:'instant'});}};
  requestAnimationFrame(()=>{restore();requestAnimationFrame(restore);});
 }
 wasOpen=open;
}
const modal=document.getElementById('modal');
if(modal)new MutationObserver(restoreListPosition).observe(modal,{attributes:true,attributeFilter:['class']});
let queued=false;
const observer=new MutationObserver(()=>{if(queued)return;queued=true;requestAnimationFrame(()=>{queued=false;observer.disconnect();organize();observe();});});
function observe(){observer.observe(document.body,{childList:true,subtree:true,attributes:true,attributeFilter:['hidden','aria-expanded']});}
organize();observe();
})();
