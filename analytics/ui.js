/* The nine remaining approved dashboards, implemented as interactive components. */
(function(){
'use strict';
const S=globalThis.ShuaStudio,C=S.Chart,{esc:E,fmt:F,num:N,mean:avg,sum,key,aggregate:A,games:G}=S;
if(S.UI)return;
const main=document.querySelector('main'),navigation=document.querySelector('.positions');if(!main||!navigation)return;
const pages=[['usage','Usage analytics','Snap share, routes, targets and yards per route.'],['intelligence','Fantasy Intelligence','Decision tools based on verified opportunities and disclosed models.'],['consistency','Boom / bust consistency','Hit rates, observed floor and week-to-week variance.'],['teams','Team opportunity','See who controls the offense.'],['injury','Injury impact','Compare teammate usage with and without a starter.'],['schedule','Schedule','Position-specific opponents, week by week.'],['startsit','Compare','Compare players for the current NFL week.'],['weekly','Weekly performance','Scorers, opportunity leaders and changes from recent form.']];
// The 2026 regular season opened on Thursday September 10. NFL weeks run
// Thursday to Wednesday, so recorded Thursday games don't advance Compare.
function currentCompareWeek(now=new Date()){
 const parts=Object.fromEntries(new Intl.DateTimeFormat('en-US',{timeZone:'America/New_York',year:'numeric',month:'2-digit',day:'2-digit'}).formatToParts(now).filter(p=>p.type!=='literal').map(p=>[p.type,Number(p.value)]));
 const today=Date.UTC(parts.year,parts.month-1,parts.day);
 return Math.max(1,Math.min(18,Math.floor((today-Date.UTC(2026,8,10))/604800000)+1));
}
let section=document.getElementById('shuaAnalyticsSection');if(!section){section=document.createElement('section');section.id='shuaAnalyticsSection';section.hidden=true;main.append(section);}section.className='st-studio';
let button=document.querySelector('.positions [data-pos="ANALYTICS"]');if(!button){button=document.createElement('button');button.className='pos';button.dataset.pos='ANALYTICS';button.textContent='Analytics';navigation.append(button);}button.id='studioNav';
let state={view:'weekly',year:2026,pos:'RB',player:'',team:'DET',week:0,range:0,rankSource:'big-board.json',playoffs:false,compare:[],outWeeks:null};try{const saved=JSON.parse(localStorage.getItem('shuaStudioStateV1')||'null');if(saved){state={...state,...saved};if(!pages.some(p=>p[0]===state.view))state.view='weekly';if(![2024,2025,2026].includes(+state.year))state.year=2026;state.outWeeks=null;}}catch(e){}
state.studioSearch=''; // Previous in-page search must never silently filter the data.
if(state.usageSortVersion!==3){state.usageGroup='volume';state.usageMetric='espnPositionRank';state.usageSortDirection='asc';state.usageSortVersion=3;}
let dataset=null,epoch=0,renderId=0,visible=false,historyData=null,hiddenBefore=new Map();
const WEEKLY_REFRESH_MS=5*60*1000;
let weeklyReport=null,weeklyRequest=null,weeklyWeekOverride=null;
const viewSettingsKey='shuaStudioViewSettingsV1';
let viewSettings={};try{const v=JSON.parse(localStorage.getItem(viewSettingsKey)||'{}');if(v&&typeof v==='object'&&!Array.isArray(v))viewSettings=v;}catch(_){}
const sharedFields=['year','pos','player','team','week','range','rankSource','playoffs','compare','injuredKey','injuryInitialized'];
function rememberView(){
 const entry=Object.fromEntries(sharedFields.map(k=>[k,state[k]]));
 entry.weeklyWeekOverride=weeklyWeekOverride;
 viewSettings[state.view]=entry;
 try{localStorage.setItem(viewSettingsKey,JSON.stringify(viewSettings));}catch(_){}
}
function restoreView(view){
 const entry=viewSettings[view];if(!entry)return false;
 for(const k of sharedFields)if(Object.hasOwn(entry,k))state[k]=entry[k];
 weeklyWeekOverride=entry.weeklyWeekOverride??null;
 if(view==='startsit'){state.year=2026;state.week=currentCompareWeek();}
 if(view==='schedule'||view==='intelligence')state.year=2026;
 return true;
}
function linkedView(){const m=location.hash.match(/^#analytics\/([a-z]+)$/);return m&&pages.some(p=>p[0]===m[1])?m[1]:null;}
const initialView=linkedView();if(initialView){if(state.view==='schedule'&&initialView!=='schedule'&&[2024,2025,2026].includes(+state.scheduleReturnYear)){state.year=+state.scheduleReturnYear;state.scheduleReturnYear=null;}state.view=initialView;state.week=0;}
if(initialView==='intelligence')state.year=2026;
if(state.view==='weekly'){state.year=S.Data.YEAR;state.week=0;}
if(state.view==='startsit'){state.year=2026;state.week=currentCompareWeek();state.compare=[];}
if(state.view==='schedule'&&+state.year!==2026){state.scheduleReturnYear=+state.year;state.year=2026;}
restoreView(state.view);
function updateLink(){if(!visible)return;try{const u=new URL(location.href);u.hash='analytics/'+state.view;history.replaceState(history.state,'',u);}catch(e){}}
function navigate(view){if(!pages.some(p=>p[0]===view))view='consistency';
 const changed=view!==state.view; if(visible&&dataset&&changed)rememberView();
 if(view==='intelligence'&&state.year!==2026){state.intelReturnYear=state.year;state.year=2026;}
 else if(state.view==='intelligence'&&view!=='intelligence'&&[2024,2025,2026].includes(+state.intelReturnYear)){state.year=+state.intelReturnYear;state.intelReturnYear=null;}
 if(view==='schedule'){if(state.view!=='schedule'&&+state.year!==2026)state.scheduleReturnYear=+state.year;state.year=2026;}
 if(view==='startsit'){state.year=2026;if(state.view!=='startsit')state.compare=[];}
 else if(state.view==='schedule'&&[2024,2025,2026].includes(+state.scheduleReturnYear)){state.year=+state.scheduleReturnYear;state.scheduleReturnYear=null;}
 if(view==='weekly'&&state.view!==view){state.year=S.Data.YEAR;weeklyWeekOverride=null;}
 state.view=view;state.outWeeks=null;if(view==='injury'&&changed)state.injuryInitialized=0;
 const recalled=changed&&restoreView(view);
 const matching=dataset&&dataset.year===+state.year;
 if(!recalled&&changed)state.week=view==='startsit'?currentCompareWeek():matching?Math.min(18,['matchup','schedule'].includes(view)?dataset.latestWeek+1:dataset.latestWeek):0;
 if(visible){if(matching){render();refreshWeekly();}else load();}else open();
}

const color=(rank)=>rank==null?'':rank<=10?'easy':rank<=20?'neutral':'tough';
const icon=(kind='chart')=>`<svg class="st-icon" viewBox="0 0 24 24" aria-hidden="true">${({chart:'<path d="M4 20V11M10 20V4M16 20V8M2 22h20"/>',trend:'<path d="m3 17 6-7 5 4 7-10M16 4h5v5"/>',target:'<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="5"/><circle cx="12" cy="12" r="1"/>',calendar:'<rect x="3" y="5" width="18" height="16" rx="3"/><path d="M7 2v6M17 2v6M3 10h18M7 14h2M12 14h2M7 17h2M12 17h2"/>',shield:'<path d="m12 2 9 4v6c0 5-9 10-9 10S3 17 3 12V6Z"/><path d="m8 12 3 3 5-6"/>',cup:'<path d="M8 3h8v8a4 4 0 0 1-8 0V3ZM8 5H3v4c0 3 5 4 5 4M16 5h5v4c0 3-5 4-5 4M12 15v6M7 21h10"/>'})[kind]||''}</svg>`;
const panel=(title,subtitle,body,kind='chart',tag='')=>`<section class="st-panel"><header class="st-panel-head"><div><h3>${icon(kind)}${E(title)}</h3>${subtitle?`<p>${E(subtitle)}</p>`:''}</div>${tag?`<span class="st-tag">${E(tag)}</span>`:''}</header>${body}</section>`;
const note=(text,warn=false)=>`<div class="st-callout${warn?' warning':''}">${text}</div>`;
const method=text=>`<details class="st-method"><summary>Data and calculation notes</summary>${text}</details>`;
const metric=(label,value,sub='',cls='')=>`<div class="st-metric ${N(value)===null&&value==='—'?'unavailable ':''}${cls}"><span>${E(label)}</span><b>${E(value)}</b><small>${E(sub)}</small></div>`;
function logo(team,cls='st-logo'){const t=S.canonicalTeam(team);return S.teams[t]?`<img class="${cls}" src="https://a.espncdn.com/i/teamlogos/nfl/500/${t==='WAS'?'wsh':t.toLowerCase()}.png" alt="" loading="lazy">`:'';}
function face(p,cls='st-face'){const headshot=window.ShuaPlayerFaces?.url(p?.name)||p?.headshot;return headshot?`<img class="${cls}" data-st-initials="${E((p.name||'?').split(' ').map(n=>n[0]).slice(0,2).join(''))}" src="${E(headshot)}" alt="" loading="lazy" decoding="async">`:`<span class="${cls} st-avatar-fallback" aria-hidden="true">${E((p?.name||'?').split(' ').map(n=>n[0]).slice(0,2).join(''))}</span>`;}
const meta=p=>`<div class="st-player-meta">${logo(p.team)}<span>${E(p.team)} · ${E(p.position)}</span></div>`;
function person(p){return `<div class="st-person">${face(p)}<div class="st-person-copy"><button type="button" data-st-open="${E(p.key)}"><strong>${E(p.name)}</strong></button><small>${logo(p.team)}${E(p.team)} · ${E(p.position)}</small></div></div>`;}
function hero(p,items=[],aside){return `<div class="st-hero"><div class="st-hero-art">${logo(p.team,'st-watermark')}${face(p)}</div><div class="st-hero-copy"><span class="st-eyebrow">${E(dataset.year)} · PLAYER FOCUS</span><h3>${E(p.name)}</h3>${meta(p)}<div class="st-hero-stat">${items.map(([l,v])=>`<div><strong>${E(v)}</strong><small>${E(l)}</small></div>`).join('')}</div></div>${aside?`<div class="st-hero-side"><b>${E(aside[0])}</b><span>${E(aside[1])}</span></div>`:''}</div>`;}
function feature(p,i,value,label,extra=''){return `<article class="st-feature"><button type="button" data-st-open="${E(p.key)}"><div class="st-feature-top">${logo(p.team,'st-watermark')}${face(p)}<span class="st-place">${i+1}</span></div><h4>${E(p.name)}</h4>${meta(p)}<span class="st-big-value">${E(value)}<small>${E(label)}</small></span></button>${extra}</article>`;}
function spark(a){const v=a.filter(x=>N(x)!==null);if(v.length<2)return '';const lo=Math.min(...v),hi=Math.max(...v),pts=v.map((x,i)=>`${4+i*86/(v.length-1)},${26-(x-lo)/(hi-lo||1)*22}`);return `<svg class="st-spark" viewBox="0 0 94 32" aria-hidden="true"><path d="M${pts.join('L')}" stroke="#24efa0" stroke-width="1.8" fill="none"/>${pts.map(p=>`<circle cx="${p.split(',')[0]}" cy="${p.split(',')[1]}" r="2" fill="#24efa0"/>`).join('')}</svg>`;}
function chartName(p){const a=String(p.name||'').trim().split(/\s+/);if(a.length===1)return a[0];const suffix=/^(?:jr\.?|sr\.?|ii|iii|iv|v)$/i.test(a.at(-1));const surname=a.slice(suffix?-2:-1).join(' ');return a[0][0]+'. '+surname;}
function rankedRows(rows,value,subtitle,limit=10,through=state.week||18){return rows.slice(0,limit).map((p,i)=>`<div class="st-rank-row"><span class="st-rank-num">${i+1}</span>${person(p)}<div class="st-score ${String(value(p)).startsWith('-')?'negative':''}">${E(value(p))}<small>${E(subtitle)}</small></div>${spark(G(p,through).slice(-5).map(g=>g.points))}</div>`).join('')||C.empty();}
function selectedPlayers(){return dataset.players.filter(p=>state.pos==='FLEX'?p.position!=='QB':p.position===state.pos).sort((a,b)=>(A(b).points||0)-(A(a).points||0));}
function selected(){let list=selectedPlayers(),p=list.find(p=>p.key===state.player)||list[0];if(p)state.player=p.key;return p;}
function select(id,label,options,value){return `<label class="${id==='stPlayer'||id==='stInjuredPlayer'?'st-player-control':''}"><span class="st-label">${E(label)}</span><select id="${id}">${options.map(([v,n])=>`<option value="${E(v)}" ${String(v)===String(value)?'selected':''}>${E(n)}</option>`).join('')}</select></label>`;}
function controls({player=false,team=false,week=false,range=false,ranking=false,playoffs=false,season=true}={}){let h=season?select('stSeason','Season',[2026,2025,2024].map(y=>[y,y]),state.year):'';if(week)h+=select('stWeek','Week',Array.from({length:18},(_,i)=>[i+1,'Week '+(i+1)]),state.week||dataset.latestWeek);if(player){const p=selected();h+=select('stPlayer','Player',selectedPlayers().map(p=>[p.key,p.name]),p?.key);}if(team)h+=select('stTeam','Team',Object.entries(S.teams).sort((a,b)=>a[1].localeCompare(b[1])),state.team);if(range)h+=select('stRange','Sample',[['0','Season to date'],['4','Last 4 weeks'],['6','Last 6 weeks']],state.range);if(ranking)h+=select('stRankSource','Your rankings',[['big-board.json','Overall · Big Board'],['ros-rankings.json','Position · Rest of season']],state.rankSource);if(playoffs)h+=select('stPlayoffs','Schedule window',[['remaining','Selected week onward'],['playoffs','Fantasy playoffs · W15–17']],state.playoffs?'playoffs':'remaining');return `<div class="st-controls">${h}</div>`;}
function positions(){return `<div class="st-position" aria-label="Position">${[...S.positions,'FLEX'].map(p=>`<button type="button" data-st-pos="${p}" aria-pressed="${state.pos===p}">${p}</button>`).join('')}</div>`;}
function upcoming(p,week=state.week){return dataset.schedule[p.team]?.[week];}
function defenseForPosition(pos,through,last=0){
 if(dataset.year!==2026)return S.defense(dataset,pos,through,last);
 return S.Data.espnDefense(dataset.espnRatings,pos);
}
function opponentHtml(p,def,week=state.week){const m=upcoming(p,week),d=def.byTeam[m?.opponent];if(m?.bye)return '<span class="st-tag">BYE</span>';return `<span class="st-tag">${m?.opponent?logo(m.opponent):''}${E(m?.opponent||'—')} · ${d?(d.espnRank?'ESPN OPRK '+d.espnRank:d.rank+' easy rank'):'unrated'}</span>`;}
function lineFor(p){const gs=G(p,state.week||18),points=gs.map(g=>g.points);return C.line({title:'Weekly PPR points and rolling averages',labels:gs.map(g=>'W'+g.week),series:[{name:'Weekly PPR',values:points},{name:'3-game average',values:S.rolling(points,3)},{name:'5-game average',values:S.rolling(points,5)}],unit:'PPR points · hover, tap, or focus a week'});}
function trends(){const p=selected();if(!p)return C.empty();const gs=G(p,state.week),a=A(p,state.week),co=S.consistency(p,state.week),best=gs.reduce((b,g)=>!b||g.points>b.points?g:b,null),first=avg(gs.slice(0,5).map(g=>g.points)),last=avg(gs.slice(-5).map(g=>g.points));return positions()+controls({player:true,week:true})+hero(p,[['Total PPR',F(a.points)],['Points / game',F(a.ppg)],['Targets / game',F(a.n?a.targets/a.n:null)]],[F(last),'last 5 games PPG'])+panel('Weekly PPR points','Production with 3-game and 5-game rolling averages.',lineFor(p),'trend')+`<div class="st-metrics">${metric('Double-digit games',F(co.rates.find(x=>x.threshold===10)?.percent??(gs.length?100*gs.filter(g=>g.points>=10).length/gs.length:null),0,'%'),gs.filter(g=>g.points>=10).length+' of '+gs.length+' appearances')}${metric('Best week',F(best?.points),best?'Week '+best.week+' · '+best.opponent:'No games')}${metric('Last 5 appearances',F(last),'PPR points per game')}${metric('Change vs first 5',F(first?100*(last-first)/Math.abs(first):null,0,'%'),'Descriptive change, not a projection')}</div>`+panel('Weekly opportunity','Targets and carries, aligned to actual appearances.',C.bars({title:'Weekly targets and carries',labels:gs.map(g=>'W'+g.week),series:[{name:'Targets',values:gs.map(g=>g.targets),color:C.colors[1],digits:0},{name:'Carries',values:gs.map(g=>g.rushAtt),color:C.colors[0],digits:0}]}),'target')+method('Rolling averages start only after 3 or 5 recorded appearances. Byes and missing data are not filled with zeros. Negative fantasy-point games are retained.');}
function matchup(){const through=Math.min(dataset.latestWeek,state.week-1),def=defenseForPosition(state.pos,through,state.range);const list=selectedPlayers().filter(p=>A(p,through).n).map(p=>({...p,d:def.byTeam[upcoming(p)?.opponent]})).filter(p=>p.d).sort((a,b)=>a.d.rank-b.d.rank||(a.customRank||1000)-(b.customRank||1000));let body=positions()+controls({week:true,range:dataset.year!==2026});if(!def)return body+note('Verified ESPN PPR ratings are temporarily unavailable. No locally calculated opponent ranks are shown.',true);if(!def.rows.length)return body+note('No completed games exist before the selected week. Choose a later week; future results are never used to grade an earlier matchup.',true);body+=panel('Best matchups this week','Sorted by ESPN full-PPR opponent points allowed to '+state.pos+'s.',`<div class="st-podium">${list.slice(0,3).map((p,i)=>feature(p,i,(p.d.espnRank?'ESPN '+p.d.espnRank:p.d.rank+' easy rank'),upcoming(p).opponent+' · '+F(p.d.allowed)+' PPR allowed')).join('')||C.empty('No opponents returned for the selected week.')}</div>`,'cup','Week '+state.week);body+=panel('Position-adjusted opponent outlook','ESPN OPRK 32 is easiest, 1 is hardest.',list.slice(0,16).map((p,i)=>`<div class="st-rank-row"><span class="st-rank-num">${i+1}</span><div>${person(p)}<div style="margin:6px 0 0">${opponentHtml(p,def)}</div></div><div class="st-score ${color(p.d.rank)}">${p.d.espnRank||p.d.rank}<small>of ${def.rows.length} defenses</small></div>${spark(p.d.series.slice(-4).map(g=>g.points))}</div>`).join(''));body+=panel('Fantasy points allowed to '+state.pos+'s','A larger bar is a more favorable matchup for this position.',C.bars({title:'PPR points allowed per defensive game',labels:def.rows.slice(0,12).map(d=>d.team),series:[{name:'PPR allowed / game',values:def.rows.slice(0,12).map(d=>d.allowed)}]}));return body+method(dataset.year===2026?'ESPN full-PPR position-specific opponent ranks, 1 hardest / 32 easiest. Snapshot scoring period '+dataset.espnRatings.scoringPeriodId+'; updated '+new Date(dataset.espnRatings.fetchedAt).toLocaleString()+'.':'Historical player-PPR-allowed matchup ranks, rank 1 easiest.');}
function opportunity(){const p=selected();if(!p)return C.empty();const through=state.week,a=A(p,through,state.range),members=S.teamShares(dataset,p.team,through,state.range),own=members.find(x=>x.key===p.key),metrics=[['snapRate','Snap rate',a.snapRate,'%'],['routeRate','Route participation',a.routeRate,'%'],['targetShare','Target share',own?.targetShare,'%'],['rushAtt','Carries',a.rushAtt,''],['redZone','Red-zone opportunities',a.redZone,''],['inside10','Touches inside 10',a.inside10,'']];const peers=selectedPlayers().filter(x=>A(x,through,state.range).n>=Math.min(3,a.n));const derived=x=>{const aa=A(x,through,state.range),s=S.teamShares(dataset,x.team,through,state.range).find(y=>y.key===x.key);return {...aa,targetShare:s?.targetShare};};const pp=peers.map(x=>({...x,m:derived(x)}));const dims=metrics.filter(m=>N(m[2])!==null);if(dims.length<3)dims.push(['workload','Workload / game',a.workload,'']);const percentile=(v,k)=>{const vs=pp.map(x=>x.m[k]).filter(v=>N(v)!==null);return vs.length?100*vs.filter(x=>x<=v).length/vs.length:0;};return positions()+controls({player:true,week:true,range:true})+hero(p,[['Targets',F(a.targets,0)],['Carries',F(a.rushAtt,0)],['Custom rank',p.customPositionRank?'#'+p.customPositionRank:'—']])+`<div class="st-metrics">${metrics.map(([k,l,v,u])=>metric(l,F(v,u?1:0,u),N(v)===null?'Not reported by this source':p.position+' rank '+(1+pp.filter(x=>N(x.m[k])!==null&&x.m[k]>v).length))).join('')}</div><div class="st-grid2">${panel('Usage profile radar','Within-position metric percentiles, not mixed raw units.',C.radar(dims.map(m=>m[1].replace('opportunities','opps').replace('Touches inside','Inside')), [{name:p.name,values:dims.map(m=>percentile(m[2],m[0]))},{name:'Position median',values:dims.map(m=>percentile(S.quantile(pp.map(x=>x.m[m[0]]),.5),m[0])),color:'#769ab7'}]))}${panel('Where the volume comes from','Player versus same-position average.',metrics.filter(m=>N(m[2])!==null).map(([k,l,v,u])=>`<div class="st-compare-metric"><span>${E(l)}<small style="display:block">Position average ${F(avg(pp.map(x=>x.m[k])),1,u)}</small></span><b>${F(v,1,u)}</b></div>`).join(''),'target')}</div>`+panel('Recent opportunity trend','Last five appearances in the selected period.',C.line({title:'Targets and carries over recent appearances',labels:G(p,through).slice(-5).map(g=>'W'+g.week),series:[{name:'Targets',values:G(p,through).slice(-5).map(g=>g.targets)},{name:'Carries',values:G(p,through).slice(-5).map(g=>g.rushAtt)}],area:false}))+method('Snap and route participation are separate fields. Routes are never estimated from snaps. Target share uses recorded team targets over the selected window. Red-zone opportunity = carries + targets at or inside the 20; inside-10 touches = carries + receptions. A dash means the feed did not report that metric; it is not zero.');}
function consistency(){
 const pos=state.pos;
 const filters=state.hitFilters||[0,0,0,0];
 const cohort=selectedPlayers().map(p=>({p,c:S.consistency(p,state.week)}))
   .filter(x=>x.c.n>0&&x.c.rates.every((r,i)=>(r.percent||0)>=(filters[i]||0)))
   .sort((a,b)=>(b.c.rates[state.hitSort||0]?.percent||0)-(a.c.rates[state.hitSort||0]?.percent||0));
 const thresholds=(selectedPlayers().map(p=>S.consistency(p,state.week)).find(c=>c.rates?.length)?.rates)||[];
 const columns=thresholds.map((x,i)=>'<th><div class="st-hit-filter-head"><button type="button" data-st-hit-sort="'+i+'" aria-label="Sort by '+x.threshold+' point hit rate">'+x.threshold+'+'+((state.hitSort||0)===i?' ↓':'')+'</button><select data-st-hit-filter="'+i+'" aria-label="Minimum '+x.threshold+' point hit rate">'+[0,25,50,75,100].map(n=>'<option value="'+n+'"'+((filters[i]||0)===n?' selected':'')+'>'+(n===0?'All':'≥'+n+'%')+'</option>').join('')+'</select></div></th>').join('');
 return positions()+panel(pos+' hit-rate comparison','',`<div class="st-table-wrap st-hit-rate-table"><table><thead><tr><th>Player</th><th>GP</th>${columns}</tr></thead><tbody>${cohort.map(x=>`<tr><td>${person(x.p)}</td><td>${x.c.n}</td>${x.c.rates.map((r,i)=>`<td><b style="color:${C.colors[i]}">${F(r.percent,0,'%')}</b></td>`).join('')}</tr>`).join('')}</tbody></table></div>`).replace('class="st-panel"','class="st-panel st-hit-rate-full-panel"');
}
let rankedUsage=null,rankedUsagePending=false,rankedUsageError='';
const usageCatalog=[
 ['espnPositionRank','Current ESPN position rank','ESPN #',0,''],
 ['snapShare','Snap share','Snap %',1,'%'],
 ['routesRun','Charted routes run','Routes',0,''],
 ['routeParticipation','Route participation','Route %',1,'%'],
 ['targetsPerGame','Targets per recorded game','Tgt/G',1,''],
 ['carriesPerGame','Carries per recorded game','Car/G',1,''],
 ['targetShare','Target share','Target %',1,'%'],
 ['carryShare','Team rushing attempt share','Carry %',1,'%'],
 ['opportunityShare','Position opportunity share','Opp %',1,'%'],
 ['redZoneOpportunities','Red-zone opportunities','RZ opp',0,''],
 ['highValueTouches','Inside-10 high-value touches','HVT',0,''],
 ['airYardsShare','Air yards share','Air %',1,'%'],
 ['wopr','Weighted opportunity rating','WOPR',2,''],
 ['aDOT','Average depth of target','aDOT',1,''],
 ['receivingYardsShare','Team receiving yards share','Rec Yds %',1,'%'],
 ['recentOpportunityChange','Last 3 weeks vs prior 3: opportunities per game','L3 Δ',1,''],
 ['targetsPerRouteRun','Targets per route run','TPRR',1,'%'],
 ['yardsPerRouteRun','Yards per route run','YPRR',2,''],
 ['yacPerReception','Yards after catch per reception','YAC/R',1,''],
 ['receivingFirstDowns','Receiving first downs','Rec 1D',0,''],
 ['expectedFantasyPointsPerGame','Expected fantasy points per game','xFP/G',1,''],
 ['fantasyPointsOverExpected','Fantasy points over expected','FPOE',1,''],
 ['redZoneTargetShare','Red-zone target share','RZ Tgt %',1,'%'],
 ['insideFiveCarryShare','Inside-5 carry share','I5 Car %',1,'%'],
 ['insideTenTargets','Inside-10 targets','I10 Tgt',0,''],
 ['routeParticipationTrend','Last 3 vs previous 3 weeks route participation','Route Δ',1,' pp'],
 ['deepTargetRate','Deep target rate','Deep %',1,'%'],
 ['receivingFirstDownsPerRoute','Receiving first downs per route','Rec 1D/R',1,'%'],
 ['yardsAfterContactPerCarry','Yards after contact per carry','YACo/C',2,''],
 ['qbDesignedRushesPerGame','QB designed rushes per game','Des R/G',1,''],
 ['expectedFantasyPointsTrend','Last 3 vs previous 3 weeks expected fantasy points','xFP Δ',1,''],
 ['expectedTouchdowns','Expected touchdowns','xTD',2,''],
 ['endZoneTargets','End-zone targets','EZ Tgt',0,''],
 ['targetShareTrend','Last 3 vs previous 3 weeks target share','Tgt Δ',1,' pp'],
 ['fantasyPointsPerOpportunity','Fantasy points per opportunity','FP/Opp',2,''],
 ['explosivePlayRate','Explosive play rate','Expl %',1,'%'],
 ['rushingSuccessRate','Rushing success rate','Rush S%',1,'%'],
 ['firstReadTargetShare','First-read target share','1st Rd %',1,'%'],
 ['averageSeparation','Average separation at target arrival','Sep',2,' yd'],
 ['epaPerDropback','EPA per QB dropback','EPA/DB',2,''],
 ['completionPctOverExpected','Completion percentage over expected','CPOE',1,' pp'],
 ['pressureToSackRate','Pressure-to-sack rate','P/S %',1,'%']
];
// One definition per field keeps the table compact and gives every value the same explanation.
// Formulas intentionally match the verified snapshot builders, including their coverage windows.
const usageDescriptions={
 espnPositionRank:['Season-to-date PPR scoring finish among players at the same position.','Order recorded ESPN PPR point totals from highest to lowest; tied totals use points per game.'],
 snapShare:['How often the player was on the field for their team\'s offensive snaps.','Player offensive snaps ÷ team offensive snaps × 100, using games with both counts.'],
 routesRun:['How many receiving routes the player ran in charted games.','Add verified HeatRadar routes from valid reported weeks.'],
 routeParticipation:['How often the player ran a route on their team\'s passing plays.','Verified charted routes ÷ team passing-play opportunities in those weeks × 100.'],
 targetsPerGame:['Average passes thrown toward the player per recorded game.','Total recorded ESPN targets ÷ games with recorded stats.'],
 carriesPerGame:['Average rushing attempts by the player per recorded game.','Total recorded ESPN rushing attempts ÷ games with recorded stats.'],
 targetShare:['Percentage of the team\'s passes targeted to this player.','Player targets ÷ team targets reconstructed from player stats in the same weeks × 100.'],
 carryShare:['Percentage of the team\'s rushing attempts taken by this player.','Player carries ÷ team carries reconstructed from the same recorded weeks × 100.'],
 opportunityShare:['Share of targets and carries among teammates at this position.','Player (targets + carries) ÷ all teammates\' (targets + carries) at the same position and weeks × 100.'],
 redZoneOpportunities:['Chances to score from inside the opponent\'s 20-yard line.','Add recorded red-zone rushing attempts and pass targets.'],
 highValueTouches:['Rushing attempts and completed catches inside the opponent\'s 10.','Add inside-10 carries and receptions; incomplete targets do not count.'],
 airYardsShare:['How much of the team\'s intended passing yardage went toward this player.','Player air yards ÷ team air yards × 100 across matched nflverse/ESPN weeks.'],
 wopr:['Weighted measure of receiving opportunity from targets and air yards.','1.5 × (player targets ÷ team targets) + 0.7 × (player air yards ÷ team air yards), on matched weeks.'],
 aDOT:['Average distance downfield that the player was targeted.','Total receiving air yards ÷ total targets across matched nflverse/ESPN weeks.'],
 receivingYardsShare:['Percentage of the team\'s receiving yards earned by the player.','Player receiving yards ÷ team receiving yards × 100 across matched nflverse/ESPN weeks.'],
 recentOpportunityChange:['Whether targets plus carries per game have risen or fallen recently.','Average (targets + carries) per game in the latest three NFL weeks minus the previous three; at least two games per window.'],
 targetsPerRouteRun:['How often the player draws a target while running a route.','Charted targets ÷ charted routes × 100; requires at least eight valid routes.'],
 yardsPerRouteRun:['Receiving yards gained for every route the player ran.','Charted receiving yards ÷ charted routes; requires at least eight valid routes.'],
 yacPerReception:['Average receiving yards gained after the catch.','Total yards after catch ÷ receptions across matched nflverse/ESPN weeks.'],
 receivingFirstDowns:['How many receptions resulted in a first down.','Sum recorded nflverse receiving first downs across matched ESPN weeks.'],
 expectedFantasyPointsPerGame:['Expected PPR points from the player\'s actual opportunities and their quality. This is a model estimate, not a projection.','Add ffopportunity modeled passing, rushing and receiving PPR points, then divide by matched games.'],
 fantasyPointsOverExpected:['How many PPR points the player scored above or below opportunity-based expectations. Positive values indicate outperformance.','Actual PPR points minus ffopportunity modeled PPR points, summed across matched weeks.'],
 redZoneTargetShare:['Percentage of the team\'s red-zone passes targeted at this player.','Player targets on plays starting at the opponent 20 or closer ÷ all team targets there × 100, using matching weeks.'],
 insideFiveCarryShare:['Percentage of the team\'s goal-line carries taken by this player.','Player carries starting at the opponent 5 or closer ÷ all team carries there × 100; excludes QB kneeldowns.'],
 insideTenTargets:['How often passes were thrown to the player inside the opponent\'s 10-yard line.','Count play-by-play targets on snaps starting at the opponent 10 or closer, including incomplete passes.'],
 routeParticipationTrend:['Change in how often the player ran a route on team passing plays. Positive means more participation recently.','Weighted route participation during the last three charted NFL weeks minus the previous three, in percentage points; at least two verified weeks per window.'],
 deepTargetRate:['Percentage of the player\'s targets that traveled at least 20 yards downfield.','Targets with 20 or more air yards ÷ all player targets × 100 in verified nflverse weeks.'],
 receivingFirstDownsPerRoute:['How often one of the player\'s routes resulted in a receiving first down.','Receiving first downs from nflverse ÷ verified HeatRadar routes in those exact same weeks × 100; at least eight routes.'],
 yardsAfterContactPerCarry:['Average rushing yards earned after a defender first made contact.','PFR rushing yards after contact ÷ PFR rushing attempts from matched games.'],
 qbDesignedRushesPerGame:['Average called quarterback runs, separate from scrambles.','QB rushing attempts excluding flagged scrambles and kneeldowns ÷ recorded games verified in play-by-play.'],
 expectedFantasyPointsTrend:['Recent change in opportunity-based expected PPR points.','Average ffopportunity xFP in the latest three NFL weeks minus the previous three; at least two matched games in each window.'],
 expectedTouchdowns:['Expected touchdowns from opportunity quality. Currently unavailable without a validated player-level touchdown model.','Requires a calibrated xTD model for each player opportunity; no verified 2026 model is available.'],
 endZoneTargets:['Targets thrown toward a receiver in the end zone, whether caught or missed.','Count passes whose verified air yards reach or exceed the distance from the line of scrimmage to the goal line.'],
 targetShareTrend:['How much of the team passing workload a player is gaining or losing.','Average weekly target share in the latest three weeks minus the previous three, in percentage points; at least two verified weeks each.'],
 fantasyPointsPerOpportunity:['Actual PPR production per rushing attempt or target.','Recorded ESPN PPR fantasy points ÷ total recorded rushing attempts and targets.'],
 explosivePlayRate:['How frequently a player gains a large chunk of yards on a touch.','Rushes gaining 10+ yards plus receptions gaining 20+ yards ÷ all rushes and receptions × 100.'],
 rushingSuccessRate:['Share of carries that gain enough yards for the down and distance.','Gain 40% of yards to go on first down, 60% on second, or 100% on third/fourth, divided by verified rushes × 100.'],
 firstReadTargetShare:['How often a player is the designed first read. No verified 2026 charting is available.','Designed first-read targets ÷ team designed first-read targets × 100; cannot be inferred from total targets.'],
 averageSeparation:['Distance from the nearest defender when the ball reaches the targeted receiver.','Target-weighted NFL Next Gen Stats separation in yards across matched games; unavailable when 2026 tracking is unpublished.'],
 epaPerDropback:['Average expected points added by the offense on a quarterback dropback.','Sum nflverse play EPA for QB dropbacks, including sacks ÷ verified dropbacks.'],
 completionPctOverExpected:['How much the QB outperforms modeled completion probability.','Average nflverse CPOE on attempts with reported completion probability (minimum 10 and at least 75% of verified attempts), in percentage points.'],
 pressureToSackRate:['How frequently recorded defensive pressure turns into a sack.','PFR times sacked ÷ PFR times pressured × 100 across matched games.']
};
const usageGroups={
 volume:['espnPositionRank','snapShare','routesRun','routeParticipation','targetsPerGame','carriesPerGame','targetShare','carryShare','recentOpportunityChange'],
 opportunity:['espnPositionRank','targetShare','opportunityShare','airYardsShare','wopr','aDOT','redZoneOpportunities','highValueTouches'],
 efficiency:['espnPositionRank','targetsPerRouteRun','yardsPerRouteRun','yacPerReception','receivingFirstDowns','receivingYardsShare','aDOT','wopr'],
 advanced:['espnPositionRank','expectedFantasyPointsPerGame','fantasyPointsOverExpected','redZoneTargetShare','insideFiveCarryShare','insideTenTargets','routeParticipationTrend','deepTargetRate','receivingFirstDownsPerRoute','yardsAfterContactPerCarry','qbDesignedRushesPerGame'],
 signals:['espnPositionRank','expectedFantasyPointsTrend','expectedTouchdowns','endZoneTargets','targetShareTrend','fantasyPointsPerOpportunity','explosivePlayRate','rushingSuccessRate','firstReadTargetShare','averageSeparation','epaPerDropback','completionPctOverExpected','pressureToSackRate']
};
const usageRouteFields=new Set(['routesRun','routeParticipation','targetsPerRouteRun','yardsPerRouteRun']);
const usageReceivingFields=new Set(['aDOT','wopr','receivingYardsShare','yacPerReception','receivingFirstDowns','airYardsShare']);
let usageTooltip=null,usageTooltipAnchor=null,usageTooltipPinned=false,usageLastPointerType='';
function hideUsageTooltip(){
 if(usageTooltip)usageTooltip.hidden=true;
 if(usageTooltipAnchor?.matches?.('.st-usage-info'))usageTooltipAnchor.setAttribute('aria-expanded','false');
 usageTooltipAnchor=null;usageTooltipPinned=false;
}
function usageCoverage(field,anchor){
 if(dataset?.year!==2026)return '';
 const id=anchor.closest('tr')?.dataset.stUsageKey;
 if(!id)return '';
 const player=rankedUsage?.players?.[id];
 if(!player)return '';
 if(usageGroups.signals.includes(field)){
  const c=player.nextUsageCoverage||{};
  if(field==='expectedTouchdowns')return 'Unavailable: no validated player-specific expected-touchdown model.';
  if(field==='firstReadTargetShare')return 'Unavailable: no verified first-read target charting.';
  if(field==='averageSeparation'&&!c.ngsWeeks)return 'Unavailable: official 2026 Next Gen Stats receiving data has not been published.';
  if(field==='expectedFantasyPointsTrend')return 'Coverage: '+(c.trendRecentWeeks||0)+' recent and '+(c.trendPriorWeeks||0)+' previous xFP weeks.';
  if(field==='targetShareTrend')return 'Coverage: '+(c.targetRecentWeeks||0)+' recent and '+(c.targetPriorWeeks||0)+' previous PBP weeks.';
  if(field==='pressureToSackRate')return 'Coverage: '+(c.pressureWeeks||0)+' PFR passing weeks.';
  if(field==='averageSeparation')return 'Coverage: '+(c.ngsWeeks||0)+' NGS receiving weeks.';
  return 'Coverage: '+(c.pbpWeeks||0)+' matched play-by-play weeks; ESPN games for FP/Opp.';
 }
 if(field==='routeParticipationTrend'){
  const c=player.routeTrendCoverage;
  return c?'Coverage: '+c.recentWeeks+' recent and '+c.priorWeeks+' earlier verified route weeks, through W'+c.throughWeek+'.':'Not enough verified route weeks in both windows.';
 }
 if(field==='receivingFirstDownsPerRoute'){
  const c=player.firstDownRouteCoverage;
  return c?'Coverage: '+c.matchedWeeks+' of '+c.chartedWeeks+' charted route weeks matched to nflverse play-by-play.':'No usable overlapping route/play-by-play weeks.';
 }
 if(field==='expectedFantasyPointsPerGame'||field==='fantasyPointsOverExpected'){
  const c=player.expectedPointsCoverage;
  return c?'Coverage: '+c.matchedWeeks+' of '+c.espnWeeks+' games matched to ffopportunity.':'No matching expected-points games.';
 }
 if(field==='yardsAfterContactPerCarry'){
  const c=player.pfrRushingCoverage;
  return c?'Coverage: '+c.matchedWeeks+' of '+c.espnWeeks+' games matched to PFR.':'No verified PFR carries for these games.';
 }
 if(['redZoneTargetShare','insideFiveCarryShare','insideTenTargets','deepTargetRate','qbDesignedRushesPerGame'].includes(field)){
  const c=player.advancedPbpCoverage;
  return c?'Coverage: '+c.matchedWeeks+' of '+c.espnWeeks+' games verified in nflverse play-by-play.':'No matching play-by-play games.';
 }
 if(usageRouteFields.has(field)){
  const c=player.routeCoverage;
  return c?'Coverage: '+c.chartedWeeks+' verified route weeks'+(c.excludedWeeks?.length?'; excluded uncertain weeks '+c.excludedWeeks.join(', '):'')+'.':'No verified route charting for this player.';
 }
 if(usageReceivingFields.has(field)){
  const c=player.nflverseCoverage;
  return c?'Coverage: '+c.matchedWeeks+' of '+c.espnWeeks+' recorded weeks matched to nflverse.':'No matched nflverse weeks for this player.';
 }
 if(field==='recentOpportunityChange'&&player.recentOpportunityCoverage){
  const c=player.recentOpportunityCoverage;
  return 'Coverage: '+c.recentWeeks+' recent and '+c.priorWeeks+' prior recorded games.';
 }
 return '';
}
function showUsageTooltip(anchor,pinned=false){
 const field=anchor?.dataset.stUsageField||anchor?.closest('[data-st-usage-field]')?.dataset.stUsageField;
 const description=usageDescriptions[field];
 if(!description||!visible||state.view!=='usage')return;
 if(!usageTooltip){
  usageTooltip=document.createElement('div');
  usageTooltip.id='stUsageTooltip';usageTooltip.className='st-usage-tooltip';
  usageTooltip.setAttribute('role','tooltip');usageTooltip.hidden=true;
  document.body.append(usageTooltip);
 }
 if(usageTooltipAnchor?.matches?.('.st-usage-info'))usageTooltipAnchor.setAttribute('aria-expanded','false');
 usageTooltipAnchor=anchor;usageTooltipPinned=pinned;
 if(anchor.matches('.st-usage-info'))anchor.setAttribute('aria-expanded','true');
 const label=usageCatalog.find(m=>m[0]===field)?.[1]||field;
 const coverage=usageCoverage(field,anchor);
 usageTooltip.innerHTML='<strong>'+E(label)+'</strong><p>'+E(description[0])+'</p><small><b>Calculation:</b> '+E(description[1])+'</small>'+(coverage?'<em>'+E(coverage)+'</em>':'');
 usageTooltip.hidden=false;
 const anchorRect=anchor.getBoundingClientRect(),tipRect=usageTooltip.getBoundingClientRect();
 const left=Math.max(8,Math.min(innerWidth-tipRect.width-8,anchorRect.left+(anchorRect.width-tipRect.width)/2));
 let top=anchorRect.top-tipRect.height-9;
 if(top<8)top=anchorRect.bottom+9;
 if(top+tipRect.height>innerHeight-8)top=Math.max(8,innerHeight-tipRect.height-8);
 usageTooltip.style.left=Math.round(left)+'px';
 usageTooltip.style.top=Math.round(top)+'px';
}
let usageRankDataset=null,usageRankCache=null;
function currentEspnPositionRanks(){
 if(usageRankDataset===dataset&&usageRankCache)return usageRankCache;
 const ranks=new Map();
 for(const position of ['QB','RB','WR','TE']){
  const ranked=dataset.players.filter(p=>p.position===position)
   .map(p=>({p,total:A(p,18)})).filter(x=>x.total.n>0&&N(x.total.points)!==null)
   .sort((a,b)=>b.total.points-a.total.points||(N(b.total.ppg)??-Infinity)-(N(a.total.ppg)??-Infinity)||a.p.name.localeCompare(b.p.name));
  ranked.forEach((x,i)=>ranks.set(x.p.key,i+1));
 }
 usageRankDataset=dataset;usageRankCache=ranks;
 return ranks;
}
function fetchRankedUsage(){
 if(rankedUsage||rankedUsagePending||rankedUsageError)return;
 rankedUsagePending=true;
 Promise.all([
  S.Data.json('analytics/data/ranked-usage-2026.json?v=20261118-usage-complete-v3',{cache:'no-store'}),
  S.Data.json('analytics/data/expected-weekly-2026.json?v=20261026-fantasy-intelligence9',{cache:'no-store'})
 ]).then(([data,weekly])=>{
  if(data.schema!==1||data.season!==2026||!data.players)throw new Error('Invalid ranked-player usage snapshot');
  if(weekly.schema!==1||weekly.season!==2026||weekly.throughWeek!==data.throughWeek||!weekly.players)throw new Error('Invalid expected-week PPR snapshot');
  for(const [id,byWeek] of Object.entries(weekly.players))if(data.players[id])data.players[id].expectedWeeklyPpr=byWeek;
  rankedUsage=data;
 }).catch(err=>{rankedUsageError=err.message||String(err);}).finally(()=>{
  rankedUsagePending=false;
  if(visible&&dataset?.year===2026){
   if(['usage','intelligence'].includes(state.view))render();
   else if(state.view==='startsit'){const advanced=section.querySelector('#stAdvancedComparison');if(advanced)advanced.innerHTML=advancedComparison();}
  }
 });
}
function usage(){
 const isCurrent=dataset.year===2026;
 if(isCurrent&&!rankedUsage){
  fetchRankedUsage();
  return rankedUsageError?note('Ranked-player usage data is unavailable: '+E(rankedUsageError),true)+'<button type="button" class="st-button" data-st-usage-retry>Retry loading usage</button>':'<div class="st-loading">Loading ranked-player usage…</div>';
 }
 const group=Object.hasOwn(usageGroups,state.usageGroup)?state.usageGroup:'volume';
 const metrics=usageGroups[group].map(field=>usageCatalog.find(m=>m[0]===field));
 if(!metrics.some(m=>m[0]===state.usageMetric)){state.usageMetric='espnPositionRank';state.usageSortDirection='asc';}
 let entries=[];
 if(isCurrent){
  const actual=new Map(dataset.players.map(p=>[p.key,p]));
  const rankedPositions=new Map(Object.entries(dataset.rankData?.position||{}).flatMap(([pos,rows])=>(rows||[]).map(r=>[key(r.name),pos])));
  entries=Object.entries(rankedUsage.players).map(([id,row])=>{
   const canonical=key(row.name||id),player=actual.get(canonical)||actual.get(id);
   const p={...(player||{}),key:canonical,name:row.name||player?.name,team:player?.team||row.team||'',position:player?.position||row.position||rankedPositions.get(canonical)||'',headshot:player?.headshot||''};
   return {p,...S.completeUsageFromGames(dataset,p,row,dataset.latestWeek)};
  });
 }else{
  const players=dataset.players.filter(p=>['QB','RB','WR','TE'].includes(p.position));
  const targets=new Map();
  for(const p of players){const a=A(p,state.week);if(N(a.targets)!==null)targets.set(p.team,(targets.get(p.team)||0)+a.targets);}
  entries=players.map(p=>{const a=A(p,state.week),t=N(a.targets),routes=N(a.routes);
   return {p,snapShare:N(a.snapRate),targetShare:t!==null&&targets.get(p.team)>0?100*t/targets.get(p.team):null,
    opportunityShare:null,redZoneOpportunities:N(a.redZone),routesRun:routes,routeParticipation:N(a.routeRate),
    targetsPerRouteRun:routes>0&&t!==null?100*t/routes:null,
    yardsPerRouteRun:routes>0&&N(a.recYds)!==null?a.recYds/routes:null,airYardsShare:null,
    targetsPerGame:a.n>0&&t!==null?t/a.n:null,carriesPerGame:a.n>0&&N(a.rushAtt)!==null?a.rushAtt/a.n:null,
    carryShare:null,highValueTouches:N(a.inside10),recentOpportunityChange:null,
    wopr:null,aDOT:null,receivingYardsShare:null,yacPerReception:null,receivingFirstDowns:null};
  });
 }
 const espnRanks=currentEspnPositionRanks();
 entries=entries.map(x=>({...x,espnPositionRank:espnRanks.get(x.p.key)??null}));
 const chosen=metrics.find(m=>m[0]===state.usageMetric)||metrics[0];
 const sortDirection=state.usageSortDirection==='asc'?'asc':'desc';
 const rankedOrder=new Map((dataset.rankData?.overall||[]).map((name,i)=>[key(name),i]));
 const rows=entries.filter(x=>(!state.usagePos||state.usagePos==='ALL'||(state.usagePos==='FLEX'?x.p.position!=='QB':x.p.position===state.usagePos)))
  .sort((a,b)=>{
   const av=N(a[chosen[0]]),bv=N(b[chosen[0]]);
   if(av===null&&bv!==null)return 1;
   if(bv===null&&av!==null)return -1;
   if(av!==null&&bv!==null&&av!==bv)return sortDirection==='asc'?av-bv:bv-av;
   return (rankedOrder.get(a.p.key)??9999)-(rankedOrder.get(b.p.key)??9999)||a.p.name.localeCompare(b.p.name);
  });
 const groupButtons='<div class="st-usage-groups" role="group" aria-label="Usage stat category">'+[['volume','Volume'],['opportunity','Opportunity'],['efficiency','Efficiency'],['advanced','Advanced'],['signals','Signals']].map(([id,label])=>'<button type="button" data-st-usage-group="'+id+'" aria-pressed="'+(group===id)+'">'+label+'</button>').join('')+'</div>';
 const nav='<div class="st-usage-controls"><label>Position <select id="stUsagePos">'+['ALL','QB','RB','WR','TE','FLEX'].map(p=>'<option value="'+p+'"'+((state.usagePos||'ALL')===p?' selected':'')+'>'+p+'</option>').join('')+'</select></label>'+groupButtons+'<label class="st-usage-rank-filter">Rank by <select id="stUsageMetric">'+metrics.map(m=>'<option value="'+m[0]+'"'+(chosen[0]===m[0]?' selected':'')+'>'+m[1]+'</option>').join('')+'</select></label></div>';
 const subtitle=isCurrent?rankedUsage.rankedPlayers+' ranked players · ESPN through W'+rankedUsage.throughWeek+(rankedUsage.routeThroughWeek?' · charted routes through W'+rankedUsage.routeThroughWeek:''):'Historical '+dataset.year+' recorded games';
 const cells=rows.map(x=>'<tr data-st-usage-key="'+E(x.p.key)+'"><td>'+person(x.p)+'</td>'+metrics.map(([field,label,,decimals,suffix])=>{
  const value=N(x[field]);
  const signed=['recentOpportunityChange','routeParticipationTrend','fantasyPointsOverExpected','expectedFantasyPointsTrend','targetShareTrend','epaPerDropback','completionPctOverExpected'].includes(field);
  const shown=(field==='espnPositionRank'&&value!==null?'#':'')+(signed&&value>0?'+':'')+F(x[field],decimals,suffix);
  const classes=[chosen[0]===field?'st-usage-focused':'',signed&&value!==null?(value>0?'st-usage-gaining':value<0?'st-usage-losing':''):''].filter(Boolean).join(' ');
  return '<td data-st-usage-field="'+E(field)+'"'+(classes?' class="'+classes+'"':'')+'>'+shown+'</td>';
 }).join('')+'</tr>').join('');
 const headers=metrics.map(([field,label,short])=>{
  const active=chosen[0]===field,nextDirection=active?(sortDirection==='desc'?'ascending':'descending'):(field==='espnPositionRank'?'ascending':'descending');
  const indicator=active?(sortDirection==='asc'?'↑':'↓'):'↕';
  return '<th scope="col" data-st-usage-field="'+E(field)+'" class="'+(active?'st-usage-focused':'')+'" aria-sort="'+(active?(sortDirection==='asc'?'ascending':'descending'):'none')+'"><span class="st-usage-head"><button type="button" class="st-usage-sort'+(active?' is-active':'')+'" data-st-usage-sort="'+E(field)+'" aria-label="Sort '+E(label)+' '+nextDirection+'">'+E(short)+' <span class="st-usage-sort-icon" aria-hidden="true">'+indicator+'</span></button><button type="button" class="st-usage-info" data-st-usage-info="'+E(field)+'" aria-label="Explain '+E(label)+' and its calculation" aria-controls="stUsageTooltip" aria-expanded="false">ⓘ</button></span></th>';
 }).join('');
 const table='<div class="st-table-wrap st-usage-table"><table><thead><tr><th scope="col">Player</th>'+headers+'</tr></thead><tbody>'+cells+'</tbody></table></div>';
 const footnote=isCurrent?'<div class="st-usage-note">Hover over ⓘ beside a stat (or tap ⓘ on a phone) for its meaning and calculation. — means unavailable, not zero. <details class="st-usage-method"><summary>Sources and coverage</summary><p>ESPN supplies recorded games and opportunities; nflverse/PFR supplies snaps, red-zone, passing pressure and receiving metrics. <a href="https://heatradar.app/nfl/routes" target="_blank" rel="noopener noreferrer">HeatRadar</a> supplies charted routes, TPRR, YPRR and route trend through Week '+E(rankedUsage.routeThroughWeek||'—')+'. <a href="https://ffopportunity.ffverse.com/" target="_blank" rel="noopener noreferrer">ffopportunity</a> supplies modeled xFP, FPOE and recent xFP trends. <a href="https://github.com/nflverse/nflverse-data" target="_blank" rel="noopener noreferrer">nflverse play-by-play and PFR advanced data (CC BY 4.0)</a> supply verified remaining measures. xTD and first-read share are blank without suitable models or charting; NGS separation remains blank while its 2026 source is unavailable. Hover each ⓘ for source-week coverage.</p></details></div>':
  '<p class="st-usage-note">Hover over ⓘ beside a stat (or tap ⓘ on a phone) for its meaning and formula. Historical usage uses available recorded games; unverified metrics remain blank.</p>';
 return nav+panel('Usage analytics',subtitle,table+footnote);
}
/* Weekly target-share mix modeled after the supplied stacked Cardinals chart. */
function weeklyTargetShare(team){
 const through=Math.min(18,Math.max(0,dataset.latestWeek||0));
 const weeks=Array.from({length:through},(_,i)=>({week:i+1,total:0,counts:new Map()}));
 const candidates=new Map();
 for(const p of dataset.players){
  for(const g of G(p,through)){
   if(g.team!==team||!weeks[g.week-1])continue;
   const targets=N(g.targets);
   if(targets===null||targets<0)continue;
   const current=weeks[g.week-1];current.total+=targets;
   if(!targets)continue;
   current.counts.set(p.key,(current.counts.get(p.key)||0)+targets);
   if(!candidates.has(p.key))candidates.set(p.key,{player:p,total:0});
   candidates.get(p.key).total+=targets;
  }
 }
 const leaders=[...candidates.values()].sort((a,b)=>b.total-a.total||a.player.name.localeCompare(b.player.name)).slice(0,5);
 const palette=['#a31d43','#e8aa23','#eef1f5','#8298a9','#d44d61'];
 const compact=leaders.map((x,i)=>({key:x.player.key,name:x.player.name,player:x.player,color:palette[i],darkText:i===1||i===2}));
 const optionTeams=Object.entries(S.teams).sort((a,b)=>a[1].localeCompare(b[1]));
 const chooser=state.team==='ALL'?'<label class="st-tss-team-select">Team <select id="stTargetShareTeam" aria-label="Target share chart team">'+optionTeams.map(([code,name])=>'<option value="'+E(code)+'"'+(code===team?' selected':'')+'>'+E(name)+'</option>').join('')+'</select></label>':'';
 const legend='<div class="st-tss-legend">'+compact.map(x=>'<div class="st-tss-legend-player"><span class="st-tss-portrait" style="--st-tss-color:'+x.color+'">'+face(x.player,'st-tss-face')+'</span><button type="button" data-st-open="'+E(x.key)+'" title="'+E(x.name)+'">'+E(x.name)+'</button></div>').join('')+'<div class="st-tss-legend-player st-tss-other"><span class="st-tss-portrait st-tss-other-dot" style="--st-tss-color:#24354b">Other</span><span>Other players</span></div></div>';
 const rows=weeks.map(w=>{
  const isBye=!!dataset.schedule?.[team]?.[w.week]?.bye;
  if(w.total===0)return '<div class="st-tss-week-row"><b>W'+w.week+'</b><div class="st-tss-empty">'+(isBye?'BYE':'No recorded targets')+'</div><span class="st-tss-count">—</span></div>';
  const selectedCount=compact.reduce((total,p)=>total+(w.counts.get(p.key)||0),0);
  const segments=compact.map(p=>({name:p.name,targets:w.counts.get(p.key)||0,color:p.color,darkText:p.darkText}));
  if(w.total>selectedCount)segments.push({name:'Other players',targets:w.total-selectedCount,color:'#24354b',darkText:false});
  const labels=segments.filter(p=>p.targets>0).map(p=>p.name+' '+F(100*p.targets/w.total,1,'%')+' ('+p.targets+' targets)');
  const html=segments.filter(p=>p.targets>0).map(p=>{
   const value=100*p.targets/w.total;
   return '<span class="st-tss-piece'+(p.darkText?' st-tss-dark-text':'')+'" style="width:'+value.toFixed(4)+'%;background:'+p.color+'" title="'+E(p.name)+' · '+F(value,1,'%')+' · '+p.targets+' targets">'+(value>=11?F(value,0,'%'):'')+'</span>';
  }).join('');
  return '<div class="st-tss-week-row"><b>W'+w.week+'</b><div class="st-tss-track" role="img" aria-label="Week '+w.week+': '+E(labels.join('; '))+'">'+html+'</div><span class="st-tss-count">'+w.total+' tgt</span></div>';
 }).join('');
 const inside='<div class="st-tss-heading">'+logo(team,'st-tss-team-logo')+'<div><strong>'+E(S.teams[team]||team)+' TARGET SHARE</strong><small>Week by week · Top five target leaders</small></div>'+chooser+'</div>'+(compact.length?legend+'<div class="st-tss-weeks">'+rows+'</div>':note('No recorded targets are available for this team in the selected season.',true))+'<p class="st-tss-footnote">Percent of targets recorded for this team in the ESPN player-game feed each week. “Other” groups the remaining recorded players. The latest week may be incomplete until games finish; missing targets are never treated as official team totals.</p>';
 return '<div id="stTargetSharePanel">'+panel('Weekly target share',dataset.year+' · through Week '+through,inside,'target')+'</div>';
}
/* Team-specific paired snap / opportunity bars inspired by the supplied
   Washington RB reference. Opp% is positional carries + targets share. */
const opportunityColors={
 ARI:['#97233f','#ffb612'],ATL:['#a71930','#a5acaf'],BAL:['#241773','#c4a454'],BUF:['#00338d','#e5293f'],
 CAR:['#0085ca','#bfc0bf'],CHI:['#0b162a','#f06d27'],CIN:['#fb4f14','#ffaf67'],CLE:['#311d00','#ff6c26'],
 DAL:['#003594','#869397'],DEN:['#002244','#ff762e'],DET:['#0076b6','#b0b7bc'],GB:['#203731','#ffb612'],
 HOU:['#03202f','#e83e49'],IND:['#002c5f','#a2aaad'],JAX:['#006778','#d7a22a'],KC:['#e31837','#ffb81c'],
 LAC:['#0080c6','#ffc20e'],LAR:['#003594','#ffa300'],LV:['#22252a','#a5acaf'],MIA:['#008e97','#fc4c02'],
 MIN:['#4f2683','#ffc62f'],NE:['#002244','#e44356'],NO:['#29251c','#d3bc8d'],NYG:['#0b2265','#e33b48'],
 NYJ:['#125740','#9bccb8'],PHI:['#004c54','#a5acaf'],PIT:['#22252a','#ffb612'],SEA:['#002244','#69be28'],
 SF:['#aa0000','#b3995d'],TB:['#d50a0a','#ff7900'],TEN:['#0c2340','#4b92db'],WAS:['#5a1414','#ffb612']
};
function positionOpportunityShare(team){
 const through=Math.min(dataset.latestWeek||0,18),selection=state.teamWindow||'STD';
 const chosenWeek=selection==='STD'?0:Number(selection);
 const groups=S.positionOpportunityShares(dataset,team,through,chosenWeek);
 const [primary,accent]=opportunityColors[team]||['#173b55','#30bcdb'];
 const period=chosenWeek?'Week '+chosenWeek:'Season to Date · through Week '+through;
 const bar=(value,cls,label,player)=>{
  const valid=N(value)!==null&&value>=0;
  const v=valid?Math.min(100,value):0;
  return '<div class="st-osp-column'+(valid?'':' st-osp-no-data')+'" style="--st-osp-height:'+v.toFixed(3)+'%"'
   +' title="'+E(player+' · '+label+': '+(valid?F(value,1,'%'):'unavailable'))+'">'
   +'<span class="st-osp-number">'+(valid?F(value,0,'%'):'—')+'</span>'
   +'<span class="st-osp-bar '+cls+'"></span></div>';
 };
 const positionChart=pos=>{
  const rows=groups[pos],total=rows[0]?.positionOpportunities;
  const header='<header class="st-osp-position-header"><strong>'+pos+'</strong><small>'
   +rows.length+' players · '+(N(total)===null?'No reported opportunities':F(total,0)+' opportunities')+'</small></header>';
  const players=rows.map(x=>{
   const p=x.player,detail=F(x.opportunities,0)+' recorded opportunities',name=E(p.name);
   return '<div class="st-osp-player" role="listitem">'
    +'<div class="st-osp-pair" role="img" aria-label="'+name+': snap '+F(x.snapShare,1,'%')+', opportunity '+F(x.opportunityShare,1,'%')+'">'
    +bar(x.snapShare,'st-osp-snap','Snap share',p.name)
    +bar(x.opportunityShare,'st-osp-opp','Opportunity share',p.name)+'</div>'
    +'<button type="button" class="st-osp-player-button" data-st-open="'+E(p.key)+'" aria-label="Open '+name+' player card" title="'+name+' · '+E(detail)+'">'
    +'<span class="st-osp-portrait">'+face(p,'st-osp-face')+'</span><span class="st-osp-player-name">'+name+'</span></button>'
    +'<small class="st-osp-opps">'+F(x.opportunities,0)+' opp</small></div>';
  }).join('');
  return '<section class="st-osp-position">'+header+(players?'<div class="st-osp-players" role="list" aria-label="'+pos+' snap and opportunity shares">'+players+'</div>':
   '<div class="st-osp-empty">No recorded '+pos+' opportunities or snaps for this period.</div>')+'</section>';
 };
 const heading='<div class="st-osp-heading">'+logo(team,'st-osp-logo')
  +'<div class="st-osp-team-title"><strong>'+E(S.teams[team]||team)+'</strong><small>'+E(period)+'</small></div>'
  +'<div class="st-osp-legend" aria-label="Chart key"><span><i class="st-osp-key-snap"></i>Snap%</span><span><i class="st-osp-key-opp"></i>Opp%</span></div></div>';
 const caption='<p class="st-osp-note">Snap% = player offensive snaps ÷ team offensive snaps for games with reported counts (reported snap rate used when counts are missing). Opp% = player carries + targets ÷ all recorded carries + targets from <strong>the same position</strong> on this team. Both use '+E(period)+'. Missing data is shown as —; partial weeks may be incomplete.</p>';
 return '<div id="stPositionSharePanel">'+panel('Snap & opportunity share','RB · WR · TE',
  '<div class="st-osp-body" style="--st-osp-primary:'+primary+';--st-osp-accent:'+accent+'">'
   +heading+['RB','WR','TE'].map(positionChart).join('')+caption+'</div>','chart')+'</div>';
}
function teams(){
 const selected=state.teamWindow||'STD',week=Number(selected),through=Math.min(dataset.latestWeek,18),allNFL=state.team==='ALL';
 const members=(allNFL?dataset.players.map(p=>({...p,...A(p,through)})):S.teamShares(dataset,state.team,through,0)).map(p=>{
  if(selected==='STD')return p;
  const gs=G(p,through).filter(g=>(allNFL||g.team===state.team)&&g.week===week);
  if(!gs.length)return null;
  const one=A({...p,games:gs},week);
  return {...p,...one};
 }).filter(Boolean);
 const total=key=>members.reduce((sum,p)=>sum+(N(p[key])||0),0);
 const totals={targets:total('targets'),rushAtt:total('rushAtt'),redZone:total('redZone')};
 for(const p of members){p.targetShare=S.pct(p.targets,totals.targets);p.carryShare=S.pct(p.rushAtt,totals.rushAtt);}
 members.sort((a,b)=>((b.targets||0)+(b.rushAtt||0))-((a.targets||0)+(a.rushAtt||0)));
 const displayMembers=allNFL?members.slice(0,12):members;
 const carr=members.filter(p=>p.position==='RB'&&N(p.rushAtt)>0).sort((a,b)=>b.rushAtt-a.rushAtt);
 const tgt=members.filter(p=>p.position==='WR'&&N(p.targets)>0).sort((a,b)=>b.targets-a.targets);
 const teTargets=members.filter(p=>p.position==='TE'&&N(p.targets)>0).sort((a,b)=>b.targets-a.targets);
 const red=members.filter(p=>N(p.redZone)>0).sort((a,b)=>b.redZone-a.redZone);
 const snapPos=state.teamSnapPos||'ALL';
 const snaps=members.filter(p=>N(p.snapRate)!==null&&(snapPos==='ALL'||(snapPos==='FLEX'?p.position!=='QB':p.position===snapPos))).sort((a,b)=>b.snapRate-a.snapRate).slice(0,12);
 const opportunityPos=state.teamOpportunityPos||'ALL';
 const opportunityRows=members.filter(p=>opportunityPos==='ALL'||(opportunityPos==='FLEX'?p.position!=='QB':p.position===opportunityPos)).sort((a,b)=>(N(b.targets)||0)-(N(a.targets)||0)).slice(0,12);
 const positionDenom=(p,key,pos)=>members.filter(x=>x.team===p.team&&x.position===pos).reduce((n,x)=>n+(N(x[key])||0),0);
 const shareRows=(players,key,pos)=>'<div class="st-team-share-ranked">'+players.slice(0,12).map((p,i)=>'<div class="st-team-share-item"><span class="st-rank-num">'+(1+players.filter(x=>x.team===p.team&&N(x[key])>N(p[key])).length)+'</span>'+person(p)+'<b>'+F(S.pct(p[key],positionDenom(p,key,pos)),1,'%')+'</b></div>').join('')+'</div>';
 const redRows='<div class="st-team-share-ranked">'+red.slice(0,12).map((p,i)=>'<div class="st-team-share-item"><span class="st-rank-num">'+(i+1)+'</span>'+person(p)+'<b>'+F(p.redZone,0)+'</b></div>').join('')+'</div>';
 const snapRows='<div class="st-team-opportunity-pos">'+['ALL','QB','RB','WR','TE','FLEX'].map(pos=>'<button type="button" data-st-team-snap-pos="'+pos+'" aria-pressed="'+(snapPos===pos)+'">'+pos+'</button>').join('')+'</div><div class="st-team-snap-graph">'+snaps.map((p,i)=>'<div class="st-team-snap-row"><span class="st-team-snap-rank">'+(i+1)+'</span><div class="st-team-snap-player">'+face(p,'st-team-snap-face')+'<span>'+E(p.name)+'</span>'+logo(p.team,'st-team-snap-logo')+'<small>'+E(p.position)+'</small>'+'</span></div><div class="st-team-snap-track"><div style="width:'+Math.max(0,Math.min(100,p.snapRate))+'%"></div></div><b>'+F(p.snapRate,1,'%')+'</b></div>').join('')+'</div>';
 const options=Array.from({length:18},(_,i)=>[String(i+1),'Week '+(i+1)]);
 const teamOptions=[['ALL','Entire NFL'],...Object.entries(S.teams).sort((a,b)=>a[1].localeCompare(b[1]))];
 const toolbar='<div class="st-team-logo-picker">'+(allNFL?'':logo(state.team,'st-team-filter-logo'))+'<div class="st-team-custom-picker"><button type="button" data-st-team-menu-toggle aria-expanded="false" aria-label="Choose NFL team">'+(allNFL?'🏈':logo(state.team,'st-team-menu-logo'))+'<span>'+(allNFL?'Entire NFL':E(allNFL?'Entire NFL':S.teams[state.team]))+'</span><span>⌄</span></button><div class="st-team-menu" id="stTeamMenu" hidden>'+teamOptions.map(([code,name])=>'<button type="button" data-st-select-team="'+E(code)+'">'+(code==='ALL'?'🏈':logo(code,'st-team-menu-logo'))+'<span>'+E(name)+'</span></button>').join('')+'</div></div></div>'+'<button type="button" class="st-team-std" data-st-team-std aria-pressed="'+(selected==='STD')+'">Season to Date</button>'+select('stTeamWindow','Week',options,selected==='STD'?String(through):selected);

 return '<div class="st-controls">'+toolbar+'</div>'
 +panel('Team shares · '+E(allNFL?'Entire NFL':S.teams[state.team]),selected==='STD'?'Through Week '+through:'Week '+week,
   '<div class="st-team-hero">'+(allNFL?'🏈':logo(state.team,'st-team-hero-logo'))+'<strong>'+E(S.teams[state.team])+'</strong></div><div class="st-grid2">'+panel('RB carry share','Among recorded RB rush attempts',shareRows(carr,'rushAtt','RB'))
   +panel('WR target share','Among recorded WR targets',shareRows(tgt,'targets','WR'))
   +panel('TE target share','Among recorded TE targets',shareRows(teTargets,'targets','TE'))
   +panel('Red-zone opportunities','Recorded carries plus targets inside the 20; not receptions alone',redRows)
   +panel('Offensive snap rate','Weighted by recorded snaps and team snaps for this period',snapRows)+'</div>')
 +panel('Opportunity leaders','', '<div class="st-team-opportunity-pos">'+['ALL','RB','WR','TE','FLEX'].map(pos=>'<button type="button" data-st-team-opportunity-pos="'+pos+'" aria-pressed="'+(opportunityPos===pos)+'">'+pos+'</button>').join('')+'</div><div class="st-table-wrap"><table><thead><tr><th>#</th><th>Player</th><th>Carries</th><th>Carry share</th><th>Targets</th><th>Target share</th><th>RZ opportunities</th><th>Snap rate</th></tr></thead><tbody>'+opportunityRows.map((p,i)=>'<tr><td class="st-team-opportunity-rank">'+(i+1)+'</td><td>'+person(p)+'</td><td>'+F(p.rushAtt,0)+'</td><td>'+F(p.carryShare,1,'%')+'</td><td>'+F(p.targets,0)+'</td><td>'+F(p.targetShare,1,'%')+'</td><td>'+F(p.redZone,0)+'</td><td>'+F(p.snapRate,1,'%')+'</td></tr>').join('')+'</tbody></table></div>')
 +weeklyTargetShare(allNFL?(S.teams[state.targetShareChartTeam]?state.targetShareChartTeam:'ARI'):state.team)
 +positionOpportunityShare(allNFL?(S.teams[state.targetShareChartTeam]?state.targetShareChartTeam:'ARI'):state.team)
 +'<div id="stReceiverEfficiencyMount" class="st-receiver-efficiency-slot"></div>';
}
async function rankings(id){const base=positions()+controls({player:true,ranking:true});const host=document.getElementById('stContent');host.innerHTML=base+`<div id="stRankBody" class="st-loading">Reading your published ranking revisions…</div>`;let result;try{result=await S.Data.rankHistory(state.rankSource);}catch(e){if(id===renderId)document.getElementById('stRankBody').innerHTML=note('Ranking revisions could not be retrieved. '+E(e.message),true);return;}if(id!==renderId)return;historyData=result;const p=selected();if(!p)return;const snaps=result.snapshots.filter(x=>x.ranks?.[p.key]),labels=snaps.map(x=>new Date(x.date).toLocaleDateString('en-US',{month:'short',day:'numeric'})),values=snaps.map(x=>x.ranks[p.key].rank),latest=values.at(-1),delta=values.length>1?values[0]-latest:null;const current=result.snapshots.at(-1)?.ranks||{},near=Object.entries(current).filter(([k,v])=>state.rankSource==='big-board.json'||v.position===state.pos).sort((a,b)=>a[1].rank-b[1].rank),idx=near.findIndex(([k])=>k===p.key);const first3=snaps.slice(-3);document.getElementById('stRankBody').outerHTML=`<div id="stRankBody">${hero(p,[['Latest custom rank',latest?'#'+latest:'Unranked'],['Published revisions',snaps.length]],delta===null?null:[(delta>0?'+':'')+delta+' places','change over shown revisions'])}${snaps.length===1?note('One published snapshot is available for this player. A line is not invented between nonexistent revisions.'):''}${panel('Ranking position over time','Lower numbers are better. Dates come from the actual Git commits.',C.line({title:'Custom ranking movement',labels,series:[{name:state.rankSource==='big-board.json'?'Your overall rank':'Your '+state.pos+' ROS rank',values}],invert:true,area:false}),'trend')}${panel('Revision timeline','Recorded commit messages—not inferred injury or performance events.',`<div class="st-timeline">${first3.map(s=>`<div><small>${E(new Date(s.date).toLocaleDateString())}</small><b>#${s.ranks[p.key].rank}</b><p>${E(s.message)}</p></div>`).join('')}</div>`)}${panel('Nearby in your rankings','Current neighboring players, in your exact order.',`<div class="st-grid4">${near.slice(Math.max(0,idx-2),idx+3).filter(([k])=>k!==p.key).map(([k,r])=>{const x=dataset.players.find(p=>p.key===k)||{key:k,name:r.name,position:r.position||'',team:''};return `<div class="st-feature">${person(x)}<span class="st-big-value">#${r.rank}<small>Custom rank</small></span></div>`;}).join('')}</div>`)}${method('Source: '+E(state.rankSource)+'. These charts read real Git revisions and never substitute ESPN finishing ranks. Missing players are omitted from a revision rather than assigned a fabricated rank. The underlying ranking files are not modified by Analytics.')}</div>`;}
function schedulePositions(roster){
 const options=['QB','RB','WR','TE','DST'].map(pos=>[pos,pos==='DST'?'D/ST':pos]);
 const current=options.some(([pos])=>pos===state.schedulePos)?state.schedulePos:'QB';
 return '<div class="st-position st-schedule-positions" role="group" aria-label="Schedule positions">'+options.map(([pos,label])=>'<button type="button" data-st-schedule-pos="'+pos+'" aria-pressed="'+(current===pos)+'">'+label+'</button>').join('')+'</div>';
}
function schedulePlayer(p){
 const portrait=p.position==='DST'?logo(p.team,'st-schedule-face st-schedule-team-photo'):face(p,'st-schedule-face');
 const content='<span class="st-schedule-avatar">'+portrait+'</span><span class="st-schedule-person-info"><strong>'+E(p.name)+'</strong><small>'+logo(p.team,'st-schedule-team-logo')+'<span>'+E(p.team||'Team unavailable')+' · '+E(p.position==='DST'?'D/ST':p.position)+'</span></small></span>';
 return p.position==='DST'
   ?'<div class="st-schedule-person st-schedule-defense">'+content+'</div>'
   :'<button type="button" class="st-schedule-person st-schedule-person-button" data-st-open="'+E(p.key)+'" aria-label="Open '+E(p.name)+' player profile">'+content+'</button>';
}
function showScheduleSuggestions(inputText){
 const root=section.querySelector('#stScheduleSuggestions'),input=section.querySelector('#stScheduleSearch');
 if(!root||!input)return;
 const query=String(inputText||'').trim().toLowerCase();
 const positions=['QB','RB','WR','TE','DST'];
 const players=positions.flatMap(pos=>dataset?.scheduleRoster?.[pos]||[]);
 if(query.length<2){
  root.hidden=true;root.replaceChildren();input.setAttribute('aria-expanded','false');
  return;
 }
 const results=players.filter(p=>p.name.toLowerCase().includes(query)).sort((a,b)=>{
  const sameA=a.position===state.schedulePos?0:1,sameB=b.position===state.schedulePos?0:1;
  const startA=a.name.toLowerCase().startsWith(query)?0:1,startB=b.name.toLowerCase().startsWith(query)?0:1;
  return startA-startB||sameA-sameB||(a.rosRank||999)-(b.rosRank||999)||a.name.localeCompare(b.name);
 }).slice(0,9);
 root.innerHTML=results.map(p=>'<button type="button" role="option" class="st-schedule-suggestion" data-st-suggest="'+E(p.key)+'" data-st-suggest-pos="'+E(p.position)+'" aria-label="Show '+E(p.name)+' in Schedule">'+
 (p.position==='DST'?logo(p.team,'st-schedule-suggestion-face'):face(p,'st-schedule-suggestion-face'))+
 '<span class="st-schedule-suggest-copy"><strong>'+E(p.name)+'</strong><small>'+logo(p.team,'st-schedule-suggestion-logo')+E(p.team)+' · '+E(p.position==='DST'?'D/ST':p.position)+'</small></span></button>').join('')
 ||'<div class="st-schedule-no-match">No matching players or defenses</div>';
 root.hidden=false;input.setAttribute('aria-expanded','true');
}
function openScheduleSuggestion(btn){
 const pos=btn.dataset.stSuggestPos,k=btn.dataset.stSuggest;
 if(!['QB','RB','WR','TE','DST'].includes(pos)||!k)return;
 state.schedulePos=pos;
 state.scheduleFocusKey=k;
 state.scheduleQuery='';
 state.scheduleScrollPending=true;
 render();
}
function dstDifficulty(ds,through,last){
 const start=last?Math.max(1,through-last+1):1,byWeek=new Map();
 for(const player of ds.players)for(const game of G(player,through)){
  if(game.week<start||!S.teams[game.team])continue;
  const id=game.team+'|'+game.week;
  if(!byWeek.has(id))byWeek.set(id,{team:game.team,week:game.week,turnovers:0});
  byWeek.get(id).turnovers+=(N(game.interceptions)||0)+(N(game.fumblesLost)||0);
 }
 const rows=Object.keys(S.teams).map(team=>{
  const games=[...byWeek.values()].filter(g=>g.team===team);
  return {team,allowed:avg(games.map(g=>g.turnovers)),games:games.length};
 }).filter(row=>row.allowed!==null);
 rows.sort((a,b)=>b.allowed-a.allowed||a.team.localeCompare(b.team));
 rows.forEach(row=>row.rank=1+rows.filter(x=>x.allowed>row.allowed).length);
 return {rows,byTeam:Object.fromEntries(rows.map(x=>[x.team,x]))};
}
function schedule(){
 const teamMode=state.scheduleDisplay==='team';
 const toolbar='<div class="st-schedule-toolbar"><label class="st-schedule-display-picker"><span class="st-label">View</span><select id="stScheduleDisplay" aria-label="Schedule rows"><option value="player"'+(!teamMode?' selected':'')+'>Player</option><option value="team"'+(teamMode?' selected':'')+'>Team</option></select></label><div class="st-schedule-search-wrap"><label for="stScheduleSearch"><span class="st-label">Search</span></label><input id="stScheduleSearch" type="search" placeholder="Search players" role="combobox" aria-autocomplete="list" aria-controls="stScheduleSuggestions" aria-expanded="false" autocomplete="off" value="'+E(state.scheduleQuery||'')+'"><div id="stScheduleSuggestions" role="listbox" aria-label="Matching players" hidden></div></div><div class="st-schedule-filters">'+controls({week:true,season:false})+'</div></div>';
 if(!dataset.scheduleRoster&&!dataset.scheduleRosterError){
  if(!dataset.scheduleRosterPending){
   const currentDataset=dataset;
   currentDataset.scheduleRosterPending=S.Data.scheduleRoster(currentDataset).then(roster=>{
    currentDataset.scheduleRoster=roster;
    if(visible&&dataset===currentDataset&&state.view==='schedule')render();
   }).catch(err=>{
    currentDataset.scheduleRosterError=String(err.message||err);
    if(visible&&dataset===currentDataset&&state.view==='schedule')render();
   });
  }
  return toolbar+panel('Loading matchups','Including every ranked player and all 32 defenses.',C.empty('Loading complete position rankings, headshots and teams…'));
 }
 if(dataset.scheduleRosterError)return toolbar+note('Unable to load schedule rosters: '+E(dataset.scheduleRosterError),true);
 const roster=dataset.scheduleRoster;
 const pos=['QB','RB','WR','TE','DST'].includes(state.schedulePos)?state.schedulePos:'QB';
 const searchActive=!!String(state.scheduleQuery||'').trim();
 const players=teamMode?Object.keys(S.teams).map((team,index)=>({key:'team-'+team,name:S.teams[team],team,position:pos,rosOrder:index})):searchActive?Object.values(roster).flat():roster[pos]||[];
 const through=Math.min(state.week-1,dataset.latestWeek);
 if(!dataset.espnRatings)return schedulePositions(roster)+toolbar+note('ESPN full-PPR matchup rankings are temporarily unavailable. '+E(dataset.espnRatingsError||'Retry later.')+' No local rankings are substituted.',true);
 const ratings={};
 for(const p of new Set(players.map(p=>p.position))){
  ratings[p]=S.Data.espnDefense(dataset.espnRatings,p);
 }
 const weeks=Array.from({length:Math.max(0,19-state.week)},(_,i)=>i+state.week);
 const rows=players.map((player,index)=>{
  const grades=weeks.filter(w=>!dataset.schedule[player.team]?.[w]?.bye).map(w=>ratings[player.position]?.byTeam[dataset.schedule[player.team]?.[w]?.opponent]).filter(Boolean);
  return {...player,rosOrder:index,average:avg(grades.map(d=>d.allowed)),rankAverage:avg(grades.map(d=>d.espnRank))};
 });
 const activeWeek=weeks.includes(+state.scheduleSortWeek)&&state.scheduleSortWeek!=null?+state.scheduleSortWeek:null;
 const sortDirection=state.scheduleSortDirection==='hard'?'hard':'easy';
 const difficultyAt=(p,week)=>{
  const opponent=dataset.schedule[p.team]?.[week];
  if(!opponent||opponent.bye||!S.teams[opponent.opponent])return null;
  return N(ratings[p.position]?.byTeam[opponent.opponent]?.rank);
 };
 if(activeWeek!==null)rows.sort((a,b)=>{
  const ra=difficultyAt(a,activeWeek),rb=difficultyAt(b,activeWeek);
  if(ra===null)return rb===null?a.rosOrder-b.rosOrder:1;
  if(rb===null)return -1;
  const delta=sortDirection==='hard'?rb-ra:ra-rb;
  return delta||a.rosOrder-b.rosOrder;
 });
 const metricLabel=p=>p.position==='DST'?'opponent offensive turnovers / game':'PPR allowed per game';
 let body=schedulePositions(roster)+toolbar;
 const cells=rows.map(p=>{
  const highlighted=state.scheduleFocusKey===p.key;
  const playerRow='<tr data-st-schedule-key="'+E(p.key)+'" data-st-schedule-name="'+E(p.name.toLowerCase())+'" class="'+(highlighted?'st-schedule-highlight':'')+'"><th scope="row" class="st-heat-player">'+(teamMode?'<button type="button" class="st-schedule-team-inline" data-st-depth-team="'+E(p.team)+'">'+logo(p.team,'st-schedule-team-logo')+'<strong>'+E(p.name)+'</strong></button>':schedulePlayer(p))+'</th>';
  return playerRow+weeks.map(w=>{
   const opponent=dataset.schedule[p.team]?.[w];
   const matchup=ratings[p.position]?.byTeam[opponent?.opponent];
   const hasOpponent=opponent?.known&&!opponent.bye&&!!S.teams[opponent.opponent];
   const unavailable=!S.teams[p.team]||!opponent?.known;
   const label=opponent?.bye?'BYE':hasOpponent?(opponent.home?'vs ':'@ ')+opponent.opponent:'—';
   const matchupHtml=hasOpponent?'<span class="st-week-opponent">'+logo(opponent.opponent,'st-week-opponent-logo').replace('alt=""','alt="'+E(opponent.opponent)+'"')+'</span>':E(label);
   const difficulty=opponent?.bye?'bye':unavailable?'':color(matchup?.rank);
   const tip=p.name+' · Week '+w+' · '+label+(matchup?' · ESPN OPRK '+matchup.espnRank+'/32 · '+F(matchup.allowed,1)+' '+metricLabel(p):' · opponent rating unavailable');
   return '<td><div class="st-heat-cell '+difficulty+'" tabindex="0" title="'+E(tip)+'"><b>'+matchupHtml+'</b><small>'+(!opponent?.bye&&matchup?String(matchup.espnRank):'—')+'</small></div></td>';
  }).join('')+'</tr>';
 }).join('');
 const weekHead=weeks.map(w=>{
  const selected=activeWeek===w,indicator=selected?(sortDirection==='easy'?'↑':'↓'):'';
  const description=selected?(sortDirection==='easy'?'Easiest first':'Hardest first'):'Sort by matchup difficulty';
  return '<th scope="col" aria-sort="'+(selected?(sortDirection==='easy'?'ascending':'descending'):'none')+'"><button type="button" class="st-week-sort'+(selected?' active':'')+'" data-st-sort-week="'+w+'" aria-label="Week '+w+': '+description+'" title="Week '+w+' · '+description+'">W'+w+(indicator?' <span class="st-week-sort-icon" aria-hidden="true">'+indicator+'</span>':'')+'</button></th>';
 }).join('');
 body+='<section class="st-panel st-schedule-heatmap-panel">'+
  '<div class="st-heat-scroll"><table class="st-heat-table"><thead><tr><th class="st-heat-player" scope="col">'+(teamMode?'Team':'Player')+'</th>'+weekHead+'</tr></thead><tbody id="stScheduleRows">'+cells+'</tbody></table></div></section>';
 const bestTeams=Object.keys(S.teams).map(team=>{
  const grades=weeks.map(w=>{
   const matchup=dataset.schedule[team]?.[w];
   if(!matchup?.known||matchup.bye)return null;
   return ratings[pos]?.byTeam[matchup.opponent]?.espnRank??null;
  }).filter(Number.isFinite);
  return {team,rankAverage:avg(grades)};
 }).sort((a,b)=>{
  if(a.rankAverage===null)return b.rankAverage===null?S.teams[a.team].localeCompare(S.teams[b.team]):1;
  if(b.rankAverage===null)return -1;
  return b.rankAverage-a.rankAverage||S.teams[a.team].localeCompare(S.teams[b.team]);
 });
 body+=panel('Best Remaining Schedules','',
  '<div class="st-schedule-best" id="stScheduleBest">'+bestTeams.map((entry,i)=>
   '<button type="button" class="st-schedule-best-row st-schedule-best-team-button" data-st-depth-team="'+E(entry.team)+'"><span class="st-rank-num">'+(i+1)+'</span><span class="st-schedule-best-team">'+logo(entry.team,'st-schedule-best-team-logo')+'<strong>'+E(S.teams[entry.team])+'</strong></span><b class="st-schedule-average">'+(entry.rankAverage===null?'—':F(entry.rankAverage,1))+'</b></button>'
  ).join('')+'</div>','cup').replace('class="st-panel"','class="st-panel st-schedule-best-panel"');
 if(state.scheduleScrollPending&&state.scheduleFocusKey){
  const focus=state.scheduleFocusKey;
  state.scheduleScrollPending=false;
  requestAnimationFrame(()=>{
   if(state.view!=='schedule')return;
   const el=[...document.querySelectorAll('#stScheduleRows tr')].find(x=>x.dataset.stScheduleKey===focus);
   if(el){el.hidden=false;el.scrollIntoView({block:'center',inline:'nearest',behavior:'instant'});}
  });
 }
 return body;
}
function injuryLabel(p){
 const code=String(p.injuryStatus||'').toUpperCase().replace(/[\s-]+/g,'_');
 return {OUT:'Out',DOUBTFUL:'Doubtful',QUESTIONABLE:'Questionable',INJURY_RESERVE:'Injured reserve',INJURED_RESERVE:'Injured reserve',IR:'Injured reserve',PUP:'PUP',DAY_TO_DAY:'Day-to-day'}[code]||null;
}
function injuryShortLabel(p){
 return {Out:'O',Questionable:'Q','Injured reserve':'IR',Doubtful:'D','Day-to-day':'DTD',PUP:'PUP'}[injuryLabel(p)]||'—';
}
function injuryCases(){
 return dataset.players.filter(p=>S.positions.includes(p.position)&&injuryLabel(p)).sort((a,b)=>{
  const score=p=>{const usage=A(p,dataset.latestWeek);return(p.customRank?Math.max(0,900-6*p.customRank):0)+(p.customPositionRank?Math.max(0,250-8*p.customPositionRank):0)+(usage.ppg||0)*13+(usage.workload||0)*3;};
  return score(b)-score(a)||a.name.localeCompare(b.name);
 });
}
function injuryDetail(p){
 const rows=Object.entries(p.availability||{}).map(([w,v])=>({week:+w,detail:v.detail||''})).filter(x=>x.week<=dataset.latestWeek&&x.detail).sort((a,b)=>b.week-a.week);
 return rows.length?'Last reported W'+rows[0].week+' · '+rows[0].detail:'Current injury details unavailable';
}
function injuryWatch(starter,outWeeks){
 const latest=dataset.latestWeek;
 const eligible=dataset.players.filter(p=>p.team===starter.team&&p.key!==starter.key&&S.positions.includes(p.position)&&!['Out','Injured reserve','PUP','Doubtful'].includes(injuryLabel(p)));
 const preferred=p=>starter.position==='RB'?p.position==='RB':starter.position==='QB'?p.position==='QB':p.position==='WR'||p.position==='TE';
 const split=outWeeks.length?S.splits(dataset,starter,starter.team,latest,outWeeks):{out:[],withWeeks:[],rows:[]};
 const measured=split.rows.filter(r=>r.delta!==null&&r.delta>0&&r.nWith>=1&&r.nWithout>=1&&eligible.some(p=>p.key===r.player.key)).sort((a,b)=>b.delta-a.delta).slice(0,5);
 const used=new Set(measured.map(r=>r.player.key));
 const watch=eligible.filter(p=>!used.has(p.key)).map(p=>({player:p,recent:A(p,latest,4),season:A(p,latest),preferred:preferred(p)})).filter(x=>x.recent.n||x.season.n).sort((a,b)=>Number(b.preferred)-Number(a.preferred)||(b.recent.workload??b.season.workload??0)-(a.recent.workload??a.season.workload??0)).slice(0,6);
 return {split,measured,watch};
}
function injury(){
 const current=dataset.year===2026,all=injuryCases();
 if(!all.length)return controls()+panel('Offensive injury report','Reported designations for QBs, RBs, WRs and TEs.',C.empty('No injured offensive players in the current snapshot.'));
 const pos=state.injuryPos||'ALL',status=state.injuryStatus||'ALL';
 const filtered=all.filter(p=>(pos==='ALL'||(pos==='FLEX'?p.position!=='QB':p.position===pos))&&(status==='ALL'||injuryLabel(p)===status));
 const starter=filtered.find(p=>p.key===state.injuredKey)||filtered[0];
 if(starter)state.injuredKey=starter.key;
 const snapshot=dataset.snapshotAt?new Date(dataset.snapshotAt):null,valid=snapshot&&!isNaN(snapshot.getTime());
 const stamp=valid?snapshot.toLocaleString('en-US',{month:'short',day:'numeric',hour:'numeric',minute:'2-digit'}):'Unknown';
 const stale=!valid||Date.now()-snapshot.getTime()>48*3600000;
 let output='';
 output+='<div class="st-injury-filters">'+select('stSeason','Season',[[2026,'2026']],2026)+select('stInjuryPos','Position',[['ALL','All positions'],['FLEX','FLEX'],['QB','QB'],['RB','RB'],['WR','WR'],['TE','TE']],pos)+select('stInjuryStatus','Status',[['ALL','All injury statuses'],['Out','Out'],['Questionable','Questionable'],['Doubtful','Doubtful'],['Injured reserve','Injured reserve'],['PUP','PUP']],status)+'</div>';
 const listing=filtered.map(p=>'<div class="st-injury-item'+(p.key===starter?.key?' selected':'')+'" data-name="'+E(p.name.toLowerCase())+'"><button type="button" class="st-injury-profile-open" data-st-open="'+E(p.key)+'" aria-label="Open player card: '+E(p.name)+'">'+face(p,'st-injury-face')+'<span class="st-injury-name"><b>'+logo(p.team,'st-injury-team-logo')+E(p.name)+'</b><small>'+E(p.team)+' · '+E(p.position)+'</small></span></button><button type="button" class="st-injury-select" data-st-injury="'+E(p.key)+'" aria-pressed="'+(p.key===starter?.key)+'" aria-label="Analyze injury impact: '+E(p.name)+'"><span class="st-injury-tag '+E(injuryLabel(p).toLowerCase().replace(/\s+/g,'-'))+'">'+E(injuryShortLabel(p))+'</span></button></div>').join('');
 output+='<div class="st-injury-layout"><aside class="st-injury-browser"><div class="st-injury-browser-top"><b>Injury report</b><span id="stInjuryCount">'+filtered.length+' players</span></div><label><span class="st-label">Find injured player</span><input id="stInjurySearch" type="search" placeholder="Search players" autocomplete="off" value="'+E(state.injurySearch||'')+'"></label><div class="st-injury-list" id="stInjuryList">'+listing+'</div><p class="st-injury-time">ESPN player designations, snapshot: '+E(stamp)+(stale?' · Over 48 hours old':'')+'. Check final game-day availability.</p></aside><div class="st-injury-detail">';
 if(!starter)return output+C.empty('No players match these filters.')+'</div></div>';
 const out=Object.entries(starter.availability||{}).filter(([w,r])=>+w<=dataset.latestWeek&&String(r.status).toLowerCase()==='out').map(([w])=>+w).sort((a,b)=>a-b);
 const impact=injuryWatch(starter,out),measured=impact.measured,watch=impact.watch;
 const combined=[...measured.map(r=>({p:r.player,value:r.delta,measured:true,source:r.nWith+' games with · '+r.nWithout+' out'})),...watch.map(w=>({p:w.player,value:w.recent.workload??w.season.workload,measured:false,source:w.preferred?'Similar position / recent usage':'Other offensive usage'}))].slice(0,5);
 output+=hero(starter,[['Injury status',injuryLabel(starter)],['Season PPR / game',F(A(starter).ppg)],['Verified Out weeks',out.length]],[starter.team,'Impact analysis']);
 output+='<button type="button" class="st-injury-focused-profile" data-st-open="'+E(starter.key)+'">View '+E(starter.name)+' player card ↗</button>';
 output+='<p class="st-injury-note">'+E(injuryDetail(starter))+'. Injury status is a snapshot, not a confirmed upcoming-game absence.</p>';
 if(stale)output+=note('Injury designations are over 48 hours old. Verify today’s official report before deciding your lineup.',true);
 output+=panel('Who benefits most?','Recorded gains first; other teammates are ranked by relevant opportunities, not projected increases.',combined.length?'<div class="st-podium">'+combined.slice(0,3).map((x,i)=>feature(x.p,i,(x.measured?'+':'')+F(x.value),x.measured?'observed extra opps / game':'recent opps / game','<p class="st-injury-evidence">'+(x.measured?'Observed in reported Out games':'Watch candidate · not a projection')+'<small>'+E(x.source)+'</small></p>')).join('')+'</div>':C.empty('No teammate workload data is available.'),'cup');
 output+=panel('Beneficiary rankings','Observed increases reflect carries + targets per game. Watch candidates reflect existing opportunity.',combined.map((x,i)=>'<div class="st-injury-benefit-row"><span class="st-rank-num">'+(i+1)+'</span>'+person(x.p)+'<div class="st-injury-impact'+(x.measured?' measured':'')+'"><b>'+(x.measured?'+':'')+F(x.value)+'</b><small>'+(x.measured?'observed gain':'recent workload')+'</small></div></div>').join('')||C.empty(),'target');
 const cohort=combined.slice(0,5).map(x=>x.p);
 if(measured.length&&out.length){
  const rows=impact.split.rows.filter(r=>r.nWith>=1&&r.nWithout>=1&&cohort.some(p=>p.key===r.player.key)).slice(0,6);
  output+=panel('With vs. without '+starter.name,'Actual teammate carries and targets per game during confirmed Out reports.',C.bars({title:'Recorded opportunity with and without the injured player',labels:rows.map(r=>chartName(r.player)),series:[{name:'With starter',values:rows.map(r=>r.with),color:'#7798b5'},{name:'In reported Out weeks',values:rows.map(r=>r.without),color:C.colors[0]}]}),'trend');
 }else{
  output+=panel('Available teammate workload','Baseline opportunities per game; not an injury-specific gain.',C.bars({title:'Teammate opportunities per game',labels:cohort.map(chartName),series:[{name:'Recorded workload',values:cohort.map(p=>A(p,dataset.latestWeek,4).workload??A(p,dataset.latestWeek).workload),color:C.colors[0]}]}),'trend');
 }
 const weeks=[...new Set(cohort.flatMap(p=>G(p,dataset.latestWeek).slice(-5).map(g=>g.week)))].sort((a,b)=>a-b);
 output+=panel('Opportunity trends','Weekly carries + targets for the most relevant teammates.',C.line({title:'Recent weekly teammate opportunities',labels:weeks.map(w=>'W'+w),series:cohort.slice(0,3).map(p=>({name:p.name,values:weeks.map(w=>{const game=G(p,dataset.latestWeek).find(g=>g.week===w);return game?(game.targets??0)+(game.rushAtt??0):null;})})),area:false}),'trend');
 output+=note(out.length?'Officially reported Out weeks in this season: '+out.join(', ')+'. '+(measured.length?'Measured gains compare games with and without the selected player.':'No comparable sample supports a measured opportunity increase yet.'):'No weekly Out designation was found for this player in the recorded season. Teammates shown are usage-based watch candidates, not confirmed beneficiaries.');

 return output+'</div></div>';
}
// Compare has no season, week or position
// selectors, and no separate selected-player panel above each search field.
function currentWeekCompare(){
 state.year=2026;
 state.week=currentCompareWeek();
 const byKey=new Map(dataset.players.map(p=>[p.key,p]));
 const keys=Array.isArray(state.compare)?state.compare.slice(0,4):[];
 const slots=Array.from({length:4},(_,i)=>byKey.get(keys[i])||null);
 const chosen=slots.filter(Boolean);
 const week=state.week;
 const search='<div class="st-controls st-compare-searches">'+slots.map((p,i)=>
   '<div class="st-compare-picker'+(p?' is-selected':'')+'"><label for="stCompareSearch'+i+'">Player '+(i+1)+'</label>'+
   '<div class="st-compare-search-line">'+
   (p?'<div class="st-compare-selected" aria-hidden="true">'+face(p,'st-compare-selected-face')+
    '<div class="st-compare-selected-info"><strong>'+E(p.name)+'</strong><span class="st-compare-selected-team">'+
    logo(p.team,'st-compare-selected-logo')+E(S.teams[S.canonicalTeam(p.team)]||p.team)+' · '+E(p.position)+
    '</span></div></div>':'')+
   '<input id="stCompareSearch'+i+'" type="search" data-st-compare-search="'+i+'" '+
   'role="combobox" aria-autocomplete="list" aria-expanded="false" aria-controls="stCompareResults'+i+'" '+
   'placeholder="Search players…" autocomplete="off" value="'+E(p?.name||'')+'">'+
   (p?'<button class="st-compare-clear" data-st-compare-clear="'+i+'" type="button" aria-label="Clear Player '+(i+1)+'">×</button>':'')+
   '</div><div id="stCompareResults'+i+'" class="st-compare-results" data-st-compare-results="'+i+'" role="listbox" hidden></div></div>'
  ).join('')+'</div>';
 if(!chosen.length)return search;
 const through=Math.min(week-1,dataset.latestWeek);
 const defenses=new Map();
 const info=chosen.map(p=>{
  if(!defenses.has(p.position))defenses.set(p.position,defenseForPosition(p.position,through,state.range));
  const def=defenses.get(p.position);
  const a=A(p,through),recent=G(p,through).slice(-3),opponent=upcoming(p,week);
  const d=def?.byTeam?.[opponent?.opponent];
  const co=S.consistency(p,through);
  const m=S.teamShares(dataset,p.team,through).find(x=>x.key===p.key);
  const recentPpg=avg(recent.map(g=>g.points));
  const adj=d&&def?.league?Math.max(-.15,Math.min(.15,.2*(d.allowed/def.league-1))):0;
  const estimate=recentPpg===null||opponent?.bye?null:recentPpg*(1+adj);
  return {p,a,d,def,co,recentPpg,estimate,targetShare:m?.targetShare};
 });
 // Compare each metric across the selected players. An unavailable number
 // must never be treated as zero, and lower custom ranks are better.
 const comparisonMetrics=[
  ['Last 3 PPG',x=>x.recentPpg,x=>F(x.recentPpg)],
  ['Opportunities / game',x=>x.a.workload,x=>F(x.a.workload)],
  ['Target share',x=>x.targetShare,x=>F(x.targetShare,1,'%')],
  ['Your custom rank',x=>x.p.customPositionRank||null,x=>x.p.customPositionRank?'#'+x.p.customPositionRank:'—',true],
  ['Season PPR',x=>x.a.points,x=>F(x.a.points)],
  ['Games played',x=>x.a.n,x=>F(x.a.n,0)],
  ['Targets',x=>x.a.targets,x=>F(x.a.targets,0)],
  ['Receiving yards',x=>x.a.recYds,x=>F(x.a.recYds,0)],
  ['Rushing yards',x=>x.a.rushYds,x=>F(x.a.rushYds,0)],
  ['Observed P10',x=>x.co.floor,x=>F(x.co.floor)]
 ];
 const comparisonRows=x=>comparisonMetrics.map(([label,read,format,lowerIsBetter])=>{
  const value=N(read(x));
  const peers=info.map(p=>N(read(p))).filter(v=>v!==null);
  const leader=info.length>1&&value!==null&&peers.length>1&&
   peers.every(v=>lowerIsBetter?value<=v:value>=v);
  return '<div class="st-compare-metric'+(leader?' shua-v25-leader':'')+'"><span>'+label+'</span><b>'+format(x)+'</b></div>';
 }).join('');
 const cards='<div class="st-comparison'+(chosen.length===1?' single':'')+'">'+info.map((x,i)=>feature(x.p,i,F(x.estimate),'Trend-based PPR estimate',
  '<p>'+(x.def?opponentHtml(x.p,x.def,week):'<span class="st-tag">Matchup rating unavailable</span>')+'</p>'+
  comparisonRows(x)
 )).join('')+'</div>';
 const advanced='<div id="stAdvancedComparison">'+advancedComparison()+'</div>';
 return search+advanced+cards;
}
function advancedComparison(){
 if(rankedUsageError)return note('Advanced comparison data could not load. '+E(rankedUsageError),true)+'<button type="button" class="st-button" data-st-usage-retry>Retry advanced comparison</button>';
 if(!rankedUsage){fetchRankedUsage();return '<div class="st-loading">Loading advanced comparison…</div>';}
 return S.IntelligenceView.render({dataset,usage:rankedUsage,state,person,panel,face,logo,comparisonOnly:true});
}
function showCompareSuggestions(input){
 const index=Number(input.dataset.stCompareSearch);
 const box=section.querySelector('[data-st-compare-results="'+index+'"]');
 if(!box||!dataset)return;
 const q=key(input.value.trim());
 if(!q){box.replaceChildren();box.hidden=true;input.setAttribute('aria-expanded','false');return;}
 const matched=dataset.players.filter(p=>p.key.includes(q)).sort((a,b)=>
  (a.key.startsWith(q)?0:1)-(b.key.startsWith(q)?0:1)||
  (a.customRank||9999)-(b.customRank||9999)||a.name.localeCompare(b.name)).slice(0,12);
 box.innerHTML=matched.length?matched.map(p=>
  '<button type="button" role="option" data-st-choose-compare="'+index+'" data-st-key="'+E(p.key)+'">'+
  face(p,'st-compare-option-face')+'<span>'+E(p.name)+'<small>'+E(p.position)+' · '+E(p.team)+'</small></span>'+
  logo(p.team,'st-compare-option-logo')+'</button>').join(''):
  '<div class="st-compare-no-results">No matching players</div>';
 box.hidden=false;input.setAttribute('aria-expanded','true');
}
function chooseComparedPlayer(option){
 if(!option||!dataset)return;
 const index=Number(option.dataset.stChooseCompare),chosen=option.dataset.stKey;
 if(!Number.isInteger(index)||index<0||index>3||!dataset.players.some(p=>p.key===chosen))return;
 section.querySelector('[data-st-compare-search="'+index+'"]')?.blur();
 state.compare=Array.from({length:4},(_,i)=>i===index?chosen:state.compare[i]===chosen?null:state.compare[i]||null);
 render();
}
function isCurrentWeekly(){
 return visible&&state.view==='weekly'&&+state.year===S.Data.YEAR&&dataset?.year===S.Data.YEAR;
}
function weeklyCurrentWeek(){
 return weeklyReport?.currentWeek??currentCompareWeek();
}
async function refreshWeekly(){
 if(!isCurrentWeekly()||document.hidden||weeklyRequest)return;
 weeklyRequest=S.Data.loadWeekly(dataset,weeklyReport);
 try{
  weeklyReport=await weeklyRequest;
  if(isCurrentWeekly()){
   const host=section.querySelector('#stContent');
   const focusedId=host?.contains(document.activeElement)&&document.activeElement.id;
   if(host)host.innerHTML=weekly();
   if(focusedId)document.getElementById(focusedId)?.focus({preventScroll:true});
  }
 }finally{weeklyRequest=null;}
}
function weekly(){
 const live=dataset.year===S.Data.YEAR;
 const current=live?weeklyCurrentWeek():null;
 const week=live?(weeklyWeekOverride??current):state.week;
 const players=live&&weeklyReport?weeklyReport.players:dataset.players;
 const configs={
  QB:[['points','PPR Points'],['average','Points Per Game'],['passYds','Passing Yards'],['passTD','Passing Touchdowns'],['completions','Completions'],['passAtt','Pass Attempts'],['rushYds','Rushing Yards'],['rushTD','Rushing Touchdowns']],
  RB:[['points','PPR Points'],['average','Points Per Game'],['rushAtt','Rush Attempts'],['rushYds','Rushing Yards'],['rushTD','Rushing Touchdowns'],['targets','Targets'],['receptions','Receptions'],['recYds','Receiving Yards'],['recTD','Receiving Touchdowns']],
  WR:[['points','PPR Points'],['average','Points Per Game'],['targets','Targets'],['receptions','Receptions'],['recYds','Receiving Yards'],['recTD','Receiving Touchdowns']],
  TE:[['points','PPR Points'],['average','Points Per Game'],['targets','Targets'],['receptions','Receptions'],['recYds','Receiving Yards'],['recTD','Receiving Touchdowns']],
  FLEX:[['points','PPR Points'],['average','Points Per Game']]
 };
 const position=Object.hasOwn(configs,state.weeklyPos)?state.weeklyPos:'FLEX';
 const available=configs[position];
 const selected=available.some(([k])=>k===state.weeklyMetric)?state.weeklyMetric:'points';
 const title=available.find(([k])=>k===selected)?.[1]||'PPR Points';
 const candidates=players.filter(p=>position==='FLEX'?p.position!=='QB':p.position===position).map(p=>{
  const g=G(p).find(x=>x.week===week);
  if(!g)return null;
  const appearances=G(p,week);
  const value=selected==='points'?N(g.points):selected==='average'?avg(appearances.map(x=>x.points)):N(g[selected]);
  return value===null?null:{...p,g,rankValue:value};
 }).filter(Boolean).sort((a,b)=>b.rankValue-a.rankValue||a.name.localeCompare(b.name));
 const positionFilter='<div class="st-weekly-positions" role="group" aria-label="Weekly positions">'+Object.keys(configs).map(p=>'<button type="button" data-st-weekly-pos="'+p+'" aria-pressed="'+(position===p)+'">'+p+'</button>').join('')+'</div>';
 const metricFilter='<label class="st-weekly-metric-filter">Rank by <select id="stWeeklyMetric">'+available.map(([k,label])=>'<option value="'+k+'"'+(selected===k?' selected':'')+'>'+label+'</option>').join('')+'</select></label>';
 const weeks=live?Array.from({length:current},(_,i)=>i+1):dataset.weeks;
 const filters='<div class="st-controls">'+select('stSeason','Season',[2026,2025,2024].map(y=>[y,y]),state.year)+
  select('stWeek','Week',weeks.map(w=>[w,'Week '+w+(w===current?' · Current':'')]),week)+'</div>';
 const rows=candidates.length?rankedRows(candidates,p=>F(p.rankValue,selected==='points'||selected==='average'?1:0),'',12,week):
  C.empty(live&&!weeklyReport&&week===current?'Checking ESPN for Week '+week+' scores…':'No scores available for this filter in Week '+week+' yet.');
 return positionFilter+filters+panel('','', '<div class="st-weekly-rank-toolbar"><strong>Top 12 · '+E(title)+'</strong>'+metricFilter+'</div>'+rows,'cup');
}
function intelligence(){
 if(dataset.year!==2026)return note('Fantasy Intelligence uses the verified 2026 expected-points and opportunity snapshot. Choose the current season.',true);
 if(!rankedUsage){
  fetchRankedUsage();
  return rankedUsageError?note('Fantasy Intelligence source data could not be loaded: '+E(rankedUsageError),true)+'<button type="button" class="st-button" data-st-usage-retry>Retry source data</button>':'<div class="st-loading">Loading verified fantasy intelligence…</div>';
 }
 return S.IntelligenceView.render({dataset,usage:rankedUsage,state,person,panel,face,logo});
}
const renderers={trends,matchup,opportunity,usage,intelligence,consistency,teams,schedule,injury,startsit:currentWeekCompare,weekly};

function setAnalyticsLeadingAvatar(player){
 const leading=section.querySelector('#stGlobalLeadingAvatar'),magnifier=section.querySelector('.st-global-search-icon');
 if(!leading||!magnifier)return;
 leading.hidden=!player;magnifier.toggleAttribute('hidden',!!player);
 leading.innerHTML=player?face(player,'st-global-leading-image'):'';
}
function showAnalyticsPlayerMatches(query){
 const box=section.querySelector('#stGlobalPlayerMatches'),input=section.querySelector('#stGlobalSearch');
 if(!box||!input||!dataset){return;}
 const q=String(query||'').toLowerCase().trim(),namekey=q.replace(/[^a-z0-9]/g,'');
 if(q.length<2){setAnalyticsLeadingAvatar(null);box.hidden=true;box.innerHTML='';input.setAttribute('aria-expanded','false');return;}
 const options=dataset.players.filter(p=>p.name.toLowerCase().includes(q)||key(p.name).includes(namekey))
  .sort((a,b)=>{const an=a.name.toLowerCase(),bn=b.name.toLowerCase(),ax=an.startsWith(q)?0:1,bx=bn.startsWith(q)?0:1;return ax-bx||an.localeCompare(bn);}).slice(0,9);
 setAnalyticsLeadingAvatar(options[0]||null);
 box.innerHTML=options.length?options.map(p=>'<button type="button" role="option" class="st-global-player-match" data-st-open="'+E(p.key)+'">'+face(p,'st-global-player-face')+
  '<span class="st-global-player-match-label"><b>'+E(p.name)+'</b><small>'+E(p.position)+' · '+E(p.team)+'</small></span><span class="st-global-player-chevron" aria-hidden="true">›</span></button>').join(''):
  '<div class="st-global-search-empty">No matching players</div>';
 box.hidden=false;input.setAttribute('aria-expanded','true');
}
section.addEventListener('error',event=>{
 const img=event.target;if(!img?.matches?.('.st-global-leading-image'))return;
 const backup=document.createElement('span');backup.className='st-global-leading-image st-avatar-fallback';
 backup.textContent=img.dataset.stInitials||'?';img.replaceWith(backup);
},true);
function applyStudioSearch(){
 if(state.view==='weekly')return;
 const q=(state.studioSearch||'').trim().toLowerCase();
 section.querySelectorAll('#stContent .st-rank-row,#stContent .st-injury-item,#stContent .st-team-snap-row,#stContent .st-hit-rate-table tbody tr,#stContent .st-usage-table tbody tr,#stContent .st-table-wrap tbody tr,#stContent .st-schedule-best-row').forEach(el=>{el.hidden=!!q&&!el.textContent.toLowerCase().includes(q);});
}
function shell(){
 // The bottom Analytics menu owns navigation, and Tools owns player search.
 // Render the active dashboard's controls and chart without redundant bars.
 section.innerHTML=`
  <div class="st-layout">
   <div class="st-workspace" id="stWorkspace" role="region" aria-label="${E(pages.find(p=>p[0]===state.view)?.[1]||'Analytics dashboard')}">
    <div id="stContent"></div>
    <footer id="stSource" class="st-footnote"></footer>
   </div>
  </div>`;
}
function persist(){updateLink();rememberView();try{localStorage.setItem('shuaStudioStateV1',JSON.stringify({...state,outWeeks:null}));}catch(e){}}
function render(){hideUsageTooltip();if(!visible||!dataset)return;const id=++renderId;C.reset();section.dataset.activeView=state.view;shell();const host=document.getElementById('stContent');try{if(state.view==='rankings')rankings(id);else host.innerHTML=renderers[state.view]();}catch(e){host.innerHTML=note('This dashboard could not render. '+E(e.message),true);console.error('SHUA Studio render',e);}
 try{window.ShuaVisualSix?.decorateCompare?.(section);}catch(e){console.warn('SHUA comparison decoration',e);}
 const footer=document.getElementById('stSource');if(footer)footer.hidden=['consistency','weekly','injury','teams','startsit'].includes(state.view);if(footer)footer.textContent=dataset.source+' · '+dataset.year+' · through recorded Week '+dataset.latestWeek+(dataset.snapshotAt?' · snapshot '+new Date(dataset.snapshotAt).toLocaleString():'');if(state.view==='teams'&&S.ReceiverEfficiency)S.ReceiverEfficiency.mount(state.team);persist();section.dataset.ready='true';}
function rerenderUsage(){
 hideUsageTooltip();
 const host=section.querySelector('#stContent');
 if(!host||state.view!=='usage'||!dataset){render();return;}
 host.innerHTML=usage();
 persist();
}
let firstLoad=true;
async function load(){const id=++epoch;if(firstLoad){firstLoad=false;let saved=null;try{saved=JSON.parse(localStorage.getItem('shuaStudioStateV1')||'null');}catch(e){}if(!saved?.year&&!['schedule','weekly'].includes(state.view)){state.year=await S.Data.preferredYear();if(id!==epoch)return;}}if(state.view==='schedule')state.year=2026;shell();const host=document.getElementById('stContent');section.dataset.ready='false';host.innerHTML='<div class="st-loading">Loading verified season data…<div class="st-skeleton" aria-hidden="true"></div></div>';try{const data=await S.Data.load(+state.year);if(id!==epoch)return;
if(data.year===2026){
 try{data.espnRatings=await S.Data.espnMatchups(2026);data.espnRatingsError=null;}
 catch(err){data.espnRatingsError=err.message||String(err);data.espnRatings=null;}
 if(id!==epoch)return;
}
dataset=data;state.week=Math.max(1,Math.min(18,state.week||(['matchup','schedule','startsit'].includes(state.view)?dataset.latestWeek+1:dataset.latestWeek)));render();refreshWeekly();}catch(e){if(id!==epoch)return;host.innerHTML=note(E(e.message),true)+`<button type="button" class="st-button" data-st-archive="2025">Open the 2025 historical dashboards</button> <button type="button" class="st-button" data-st-retry>Retry current season</button>`;section.dataset.ready='error';}}
function open(){if(!visible&&state.view==='weekly'){if(!viewSettings.weekly)state.year=S.Data.YEAR;weeklyWeekOverride=viewSettings.weekly?.weeklyWeekOverride??null;}if(state.view==='schedule'&&+state.year!==2026){state.scheduleReturnYear=+state.year;state.year=2026;}visible=true;document.body.classList.add('shua-studio-open');document.body.classList.remove('fantasy-home-mode','stats-mode','compare-mode','trade-mode','mobile-menu-open','my-teams-open','shua-stock-open');for(const child of main.children){if(child===section)continue;if(!hiddenBefore.has(child))hiddenBefore.set(child,child.hidden);child.hidden=true;}section.hidden=false;navigation.querySelectorAll('.pos').forEach(b=>b.classList.toggle('active',b===button));try{localStorage.setItem('shuaPageStateV2',JSON.stringify({section:'ANALYTICS'}));}catch(e){}if(dataset&&dataset.year===+state.year){render();refreshWeekly();}else load();}
function close(){hideUsageTooltip();visible=false;try{if(linkedView()){const u=new URL(location.href);u.hash='';history.replaceState(history.state,'',u);}}catch(e){}document.body.classList.remove('shua-studio-open');epoch++;renderId++;section.hidden=true;for(const [el,hidden] of hiddenBefore){if(el.isConnected)el.hidden=hidden;}hiddenBefore.clear();}
function showPlayer(k){hideUsageTooltip();const searchResults=section.querySelector('#stGlobalPlayerMatches');if(searchResults)searchResults.hidden=true;const p=(isCurrentWeekly()?weeklyReport?.players.find(x=>x.key===k):null)||dataset?.players.find(x=>x.key===k)||Object.values(dataset?.scheduleRoster||{}).flat().find(x=>x.key===k);if(!p)return;let found=null;try{const candidates=[...(typeof board!=='undefined'?board:[]),...(typeof players!=='undefined'?players:[])];found=candidates.find(x=>key(x.name)===p.key);}catch(e){}if(found&&typeof window.profile==='function'){window.profile(found.id);document.getElementById('modal').dataset.studioProfile='1';return;}if(window.ShuaEspnLive?.openStatsPlayerByName?.(p.name)){document.getElementById('modal').dataset.studioProfile='1';return;}if(window.openUnifiedPlayerProfileByName){window.openUnifiedPlayerProfileByName(p.name);return;}state.view='trends';state.pos=p.position;state.player=p.key;state.week=dataset.latestWeek;render();}
button.onclick=()=>open();
window.setInterval(refreshWeekly,WEEKLY_REFRESH_MS);
document.addEventListener('visibilitychange',refreshWeekly);
window.addEventListener('hashchange',()=>{const v=linkedView();if(v)navigate(v);else if(visible)close();});
document.addEventListener('click',e=>{const b=e.target.closest?.('.positions .pos');if(b&&b!==button&&visible)close();},true);
section.addEventListener('pointerover',e=>{
 if(e.pointerType==='touch')return;
 const anchor=e.target.closest?.('.st-usage-info');
 if(anchor&&(anchor!==usageTooltipAnchor||usageTooltip?.hidden))showUsageTooltip(anchor);
});
section.addEventListener('pointerout',e=>{
 if(e.pointerType==='touch')return;
 const anchor=e.target.closest?.('.st-usage-info');
 if(anchor&&anchor===usageTooltipAnchor&&!anchor.contains(e.relatedTarget))hideUsageTooltip();
});
section.addEventListener('focusin',e=>{
 if(e.target.matches?.('.st-usage-info:focus-visible')&&!usageTooltipPinned)showUsageTooltip(e.target);
});
section.addEventListener('focusout',e=>{
 if(!usageTooltipPinned&&e.target===usageTooltipAnchor&&e.target.matches?.('.st-usage-info'))hideUsageTooltip();
});
document.addEventListener('pointerdown',e=>{
 usageLastPointerType=e.pointerType;
 if(usageTooltipPinned&&!e.target.closest?.('.st-usage-info'))hideUsageTooltip();
});
document.addEventListener('keydown',e=>{if(e.key==='Escape'){hideUsageTooltip();const found=section.querySelector('#stGlobalPlayerMatches');if(found)found.hidden=true;}});
window.addEventListener('resize',hideUsageTooltip);
window.addEventListener('scroll',hideUsageTooltip,true);
section.addEventListener('click',e=>{
 const clearSearch=e.target.closest('[data-st-clear-search]');
 if(clearSearch){state.studioSearch='';const input=section.querySelector('#stGlobalSearch');if(input){input.value='';input.setAttribute('aria-expanded','false');input.focus();}const results=section.querySelector('#stGlobalPlayerMatches');if(results){results.hidden=true;results.innerHTML='';}setAnalyticsLeadingAvatar(null);applyStudioSearch();return;}
 const intelView=e.target.closest('[data-st-intel-view]');if(intelView&&state.view==='intelligence'){state.intelView=intelView.dataset.stIntelView;render();return;}
 const intelPos=e.target.closest('[data-st-intel-position]');if(intelPos&&state.view==='intelligence'){state.intelPosition=intelPos.dataset.stIntelPosition;render();return;}
 const intelTrade=e.target.closest('[data-st-intel-trade]');if(intelTrade&&state.view==='intelligence'){state.intelTradeMode=intelTrade.dataset.stIntelTrade;render();return;}
 const intelRankMode=e.target.closest('[data-st-intel-rankmode]');if(intelRankMode&&state.view==='intelligence'){state.intelRankMode=intelRankMode.dataset.stIntelRankmode;render();return;}
 if(e.target.closest('[data-st-intel-reset]')&&state.view==='intelligence'){state.intelWeights={...S.Intelligence.weightsDefault};render();return;}
 const usageInfo=e.target.closest('[data-st-usage-info]');
 if(usageInfo&&state.view==='usage'){
  if(usageLastPointerType==='touch'||usageLastPointerType==='pen'){
   const wasPinned=usageTooltipPinned&&usageTooltipAnchor===usageInfo;
   if(wasPinned)hideUsageTooltip();else showUsageTooltip(usageInfo,true);
  }
  return;
 }
 const usageRetry=e.target.closest('[data-st-usage-retry]');if(usageRetry){rankedUsageError='';fetchRankedUsage();render();return;}
 const usageGroup=e.target.closest('[data-st-usage-group]');if(usageGroup&&state.view==='usage'){
  const group=usageGroup.dataset.stUsageGroup;
  if(!Object.hasOwn(usageGroups,group)||state.usageGroup===group)return;
  state.usageGroup=group;
  state.usageMetric='espnPositionRank';
  state.usageSortDirection='asc';
  rerenderUsage();
  return;
 }
 const usageSort=e.target.closest('[data-st-usage-sort]');if(usageSort&&state.view==='usage'){
  const field=usageSort.dataset.stUsageSort;
  const previous=state.usageMetric;
  state.usageSortDirection=previous===field?(state.usageSortDirection==='asc'?'desc':'asc'):(field==='espnPositionRank'?'asc':'desc');
  state.usageMetric=field;
  const wrap=section.querySelector('.st-usage-table'),left=wrap?.scrollLeft||0,top=wrap?.scrollTop||0;
  rerenderUsage();
  const next=section.querySelector('.st-usage-table');if(next){next.scrollLeft=left;next.scrollTop=top;}
  return;
 }
 const compareClear=e.target.closest('[data-st-compare-clear]');if(compareClear){state.compare[Number(compareClear.dataset.stCompareClear)]=null;render();return;}
 const chooseCompare=e.target.closest('[data-st-choose-compare]');if(chooseCompare){chooseComparedPlayer(chooseCompare);return;}
 const suggestion=e.target.closest('[data-st-suggest]');
 if(suggestion&&state.view==='schedule'){openScheduleSuggestion(suggestion);return;}
 const currentSuggestions=section.querySelector('#stScheduleSuggestions');
 if(currentSuggestions&&!e.target.closest('.st-schedule-search-wrap'))currentSuggestions.hidden=true;
 const boom=e.target.closest('[data-st-open-boom]');if(boom){document.getElementById('close')?.click();navigate('consistency');open();return;}
 const weeklyPos=e.target.closest('[data-st-weekly-pos]');if(weeklyPos){state.weeklyPos=weeklyPos.dataset.stWeeklyPos;render();return;}
 const snapChoice=e.target.closest('[data-st-team-snap-pos]');if(snapChoice){state.teamSnapPos=snapChoice.dataset.stTeamSnapPos;render();return;}
 const teamOpportunity=e.target.closest('[data-st-team-opportunity-pos]');if(teamOpportunity){state.teamOpportunityPos=teamOpportunity.dataset.stTeamOpportunityPos;render();return;}
 const teamToggle=e.target.closest('[data-st-team-menu-toggle]');if(teamToggle){const menu=section.querySelector('#stTeamMenu');if(menu){menu.hidden=!menu.hidden;teamToggle.setAttribute('aria-expanded',String(!menu.hidden));}return;}
 const teamChoice=e.target.closest('[data-st-select-team]');if(teamChoice){const next=teamChoice.dataset.stSelectTeam;if(next==='ALL'){if(S.teams[state.team])state.targetShareChartTeam=state.team;}else state.targetShareChartTeam=next;state.team=next;render();return;}
 const std=e.target.closest('[data-st-team-std]');if(std){state.teamWindow='STD';render();return;}
 const hitSort=e.target.closest('[data-st-hit-sort]');if(hitSort){state.hitSort=Number(hitSort.dataset.stHitSort);render();return;}
 const weekSort=e.target.closest('[data-st-sort-week]');
 if(weekSort&&state.view==='schedule'){
  const week=+weekSort.dataset.stSortWeek;
  if(state.scheduleSortWeek!==week){state.scheduleSortWeek=week;state.scheduleSortDirection='easy';}
  else if(state.scheduleSortDirection==='easy'){state.scheduleSortDirection='hard';}
  else{state.scheduleSortWeek=null;state.scheduleSortDirection=null;}
  const oldScroll=section.querySelector('.st-heat-scroll');
  const x=oldScroll?.scrollLeft||0,y=oldScroll?.scrollTop||0;
  render();
  const nextScroll=section.querySelector('.st-heat-scroll');
  if(nextScroll){nextScroll.scrollLeft=x;nextScroll.scrollTop=y;}
  return;
 }
 const tab=e.target.closest('[data-st-view]');if(tab){navigate(tab.dataset.stView);return;}const injured=e.target.closest('[data-st-injury]');if(injured){state.injuredKey=injured.dataset.stInjury;render();return;}const schedulePos=e.target.closest('[data-st-schedule-pos]');if(schedulePos){state.schedulePos=schedulePos.dataset.stSchedulePos;state.scheduleFocusKey='';state.scheduleQuery='';render();return;}const pos=e.target.closest('[data-st-pos]');if(pos){state.pos=pos.dataset.stPos;state.player='';state.compare=[];render();return;}const teamLink=e.target.closest('[data-st-depth-team]');if(teamLink){
  const team=teamLink.dataset.stDepthTeam;
  window.shuaScheduleDepthReturn={view:'schedule',scrollX:window.scrollX,scrollY:window.scrollY,heatX:section.querySelector('.st-heat-scroll')?.scrollLeft||0,heatY:section.querySelector('.st-heat-scroll')?.scrollTop||0};
  const depthSelect=document.getElementById('depthTeam');
  const depthButton=document.querySelector('.positions [data-pos="DEPTH"]');
  if(depthSelect){depthSelect.value=team;depthSelect.dispatchEvent(new Event('change',{bubbles:true}));}
  if(depthButton)depthButton.click();
  if(depthSelect){depthSelect.value=team;depthSelect.dispatchEvent(new Event('change',{bubbles:true}));}
  return;
 }const player=e.target.closest('[data-st-open]');if(player){showPlayer(player.dataset.stOpen);return;}const arch=e.target.closest('[data-st-archive]');if(arch){state.year=+arch.dataset.stArchive;state.week=0;load();}if(e.target.closest('[data-st-retry]')){S.Data.clear();load();}});
section.addEventListener('keydown',e=>{if((e.key==='Enter'||e.key===' ')&&e.target.matches('.st-schedule-best-row[data-st-open]')){e.preventDefault();showPlayer(e.target.dataset.stOpen);}});
// Suggestions, rather than blur/change on a text input, own player selection.
section.addEventListener('change',e=>{
 if(e.target.matches('[data-st-compare-search]'))e.stopImmediatePropagation();
},true);
section.addEventListener('change',e=>{if(e.target.id==='stUsageMetric')state.usageSortDirection=e.target.value==='espnPositionRank'?'asc':'desc';},true);
section.addEventListener('change',e=>{
 if(e.target.id!=='stTargetShareTeam'||!S.teams[e.target.value])return;
 state.targetShareChartTeam=e.target.value;
 const old=section.querySelector('#stTargetSharePanel');
 if(old)old.outerHTML=weeklyTargetShare(e.target.value);
 const opportunity=section.querySelector('#stPositionSharePanel');
 if(opportunity)opportunity.outerHTML=positionOpportunityShare(e.target.value);
 persist();
},true);
section.addEventListener('change',e=>{
 if(state.view!=='intelligence')return;
 if(e.target.matches('[data-st-intel-weight]')){const id=e.target.dataset.stIntelWeight;if(!Object.hasOwn(S.Intelligence.weightsDefault,id))return;state.intelWeights={...S.Intelligence.weightsDefault,...state.intelWeights,[id]:Number(e.target.value)};render();return;}
 if(e.target.id==='stIntelPlayer'){state.intelPlayer=e.target.value;render();return;}
 if(e.target.id==='stIntelSort'){state.intelSort=e.target.value;render();return;}
 if(/^stIntelCompare[0-3]$/.test(e.target.id)){
  const chosen=[0,1,2,3].map(i=>document.getElementById('stIntelCompare'+i)?.value).filter(Boolean);
  state.intelCompareKeys=[...new Set(chosen)];render();return;
 }
});
section.addEventListener('change',e=>{if(e.target.id==='stWeeklyChartWeek'){state.weeklyChartWeek=Number(e.target.value);render();return;}if(e.target.matches('[data-st-compare-search]')){const idx=Number(e.target.dataset.stCompareSearch),candidate=dataset.players.find(p=>p.position===state.pos&&p.name.toLowerCase()===e.target.value.trim().toLowerCase());if(candidate){state.compare[idx]=candidate.key;render();}return;}if(e.target.id==='stTeamMetric'){state.teamMetric=e.target.value;render();return;}if(e.target.id==='stTeamWindow'){state.teamWindow=e.target.value;render();return;}if(e.target.id==='stWeeklyMetric'){state.weeklyMetric=e.target.value;render();return;}if(e.target.id==='stWeeklyPos'){state.weeklyPos=e.target.value;render();return;}if(e.target.id==='stUsagePos'){state.usagePos=e.target.value;rerenderUsage();return;}if(e.target.id==='stUsageMetric'){state.usageMetric=e.target.value;rerenderUsage();return;}if(e.target.id==='stScheduleDisplay'){state.scheduleDisplay=e.target.value;state.scheduleQuery='';state.scheduleFocusKey='';render();return;}if(e.target.matches('[data-st-hit-filter]')){state.hitFilters=state.hitFilters||[0,0,0,0];state.hitFilters[Number(e.target.dataset.stHitFilter)]=Number(e.target.value);render();return;}const id=e.target.id,v=e.target.value;if(id==='stDashboard'){navigate(v);return;}if(id==='stSchedulePlayer'){state.scheduleFocusKey=v;state.scheduleScrollPending=true;render();return;}if(id==='stInjuryPos'){state.injuryPos=v;state.injuredKey='';render();return;}if(id==='stInjuryStatus'){state.injuryStatus=v;state.injuredKey='';render();return;}if(id==='stSeason'){if(state.view==='schedule'||state.view==='intelligence')return;state.year=+v;state.week=0;state.outWeeks=null;weeklyWeekOverride=null;load();return;}if(id==='stPlayer'){state.player=v;state.outWeeks=null;}else if(id==='stTeam'){state.team=v;state.player='';state.outWeeks=null;}else if(id==='stWeek'){if(isCurrentWeekly())weeklyWeekOverride=+v===weeklyCurrentWeek()?null:+v;state.week=+v;state.outWeeks=null;if(state.view==='schedule'){state.scheduleSortWeek=null;state.scheduleSortDirection=null;}}else if(id==='stRange')state.range=+v;else if(id==='stRankSource')state.rankSource=v;else if(id==='stPlayoffs'){state.playoffs=v==='playoffs';state.scheduleSortWeek=null;state.scheduleSortDirection=null;}else if(id==='stInjuredPlayer'){state.player=v;state.outWeeks=null;}else if(id.startsWith('stCompare')){state.compare=[0,1,2,3].map(i=>document.getElementById('stCompare'+i)?.value).filter(Boolean);state.compare=[...new Set(state.compare)];}else if(e.target.matches('[data-st-out]'))state.outWeeks=[...section.querySelectorAll('[data-st-out]:checked')].map(e=>+e.dataset.stOut);else return;render();});
section.addEventListener('input',e=>{if(e.target.id==='stGlobalSearch'){state.studioSearch=e.target.value;const clear=section.querySelector('[data-st-clear-search]');if(clear)clear.hidden=!state.studioSearch;showAnalyticsPlayerMatches(state.studioSearch);if(state.view!=='weekly')applyStudioSearch();return;}
 const picker=e.target.closest('[data-st-compare-search]');if(picker){showCompareSuggestions(picker);return;}
 if(e.target.id!=='stScheduleSearch')return;
 const search=e.target.value.trim().toLowerCase();state.scheduleQuery=search;
 const cursor=e.target.selectionStart;
 render();
 const field=section.querySelector('#stScheduleSearch');
 if(field){field.focus({preventScroll:true});if(cursor!==null)field.setSelectionRange(cursor,cursor);}
 let count=0;
 section.querySelectorAll('#stScheduleRows tr').forEach(row=>{
  row.hidden=!!search&&!row.dataset.stScheduleName.includes(search);
  if(!row.hidden)count++;
 });
 showScheduleSuggestions(search);
});
section.addEventListener('input',e=>{if(e.target.id!=='stInjurySearch')return;const q=e.target.value.toLowerCase().trim();state.injurySearch=q;let count=0;section.querySelectorAll('#stInjuryList .st-injury-item[data-name]').forEach(el=>{el.hidden=!!q&&!el.dataset.name.includes(q);if(!el.hidden)count++;});const counter=document.getElementById('stInjuryCount');if(counter)counter.textContent=count+' players';});
section.addEventListener('focusin',e=>{
 if(e.target.matches('[data-st-compare-search]')){
  e.target.select();
  if(e.target.value)showCompareSuggestions(e.target);
 }
});
// A touch on an option should select it before iOS blurs the search field or
// dismisses the keyboard; click remains the mouse/keyboard fallback.
section.addEventListener('pointerdown',e=>{
 const option=e.target.closest('[data-st-choose-compare]');
 if(!option||e.pointerType==='mouse')return;
 e.preventDefault();
 chooseComparedPlayer(option);
},{passive:false});
section.addEventListener('click',e=>{
 if(e.target.closest('.st-compare-picker'))return;
 section.querySelectorAll('[data-st-compare-results]').forEach(box=>{box.hidden=true;});
 section.querySelectorAll('[data-st-compare-search]').forEach(input=>input.setAttribute('aria-expanded','false'));
});
section.addEventListener('keydown',e=>{
 const search=e.target.closest('[data-st-compare-search]');
 const option=e.target.closest('[data-st-choose-compare]');
 if(search){
  const suggestions=section.querySelector('[data-st-compare-results="'+search.dataset.stCompareSearch+'"]');
  if(e.key==='Escape'&&suggestions){suggestions.hidden=true;search.setAttribute('aria-expanded','false');return;}
  if(e.key==='Enter'&&suggestions&&!suggestions.hidden){
   const first=suggestions.querySelector('[data-st-choose-compare]');
   if(first){e.preventDefault();first.click();}return;
  }
  if(e.key==='ArrowDown'&&suggestions&&!suggestions.hidden){
   const first=suggestions.querySelector('[data-st-choose-compare]');
   if(first){e.preventDefault();first.focus();}return;
  }
 }else if(option&&e.key==='Escape'){
  const searchInput=section.querySelector('[data-st-compare-search="'+option.dataset.stChooseCompare+'"]');
  e.preventDefault();searchInput?.focus();
  section.querySelector('[data-st-compare-results="'+option.dataset.stChooseCompare+'"]').hidden=true;
  searchInput?.setAttribute('aria-expanded','false');
 }
});
section.addEventListener('keydown',e=>{
 if(e.target.id==='stScheduleSearch'){
  const popup=section.querySelector('#stScheduleSuggestions');
  if(e.key==='Escape'){if(popup)popup.hidden=true;e.target.setAttribute('aria-expanded','false');return;}
  if(e.key==='ArrowDown'&&popup&&!popup.hidden){
   const first=popup.querySelector('[data-st-suggest]');
   if(first){e.preventDefault();first.focus();}
  }
 }else if(e.target.matches('[data-st-suggest]')){
  if(e.key==='Escape'){e.preventDefault();section.querySelector('#stScheduleSearch')?.focus();section.querySelector('#stScheduleSuggestions').hidden=true;}
  if(e.key==='ArrowDown'||e.key==='ArrowUp'){
   const options=[...section.querySelectorAll('[data-st-suggest]')],idx=options.indexOf(e.target);
   const next=options[idx+(e.key==='ArrowDown'?1:-1)];if(next){e.preventDefault();next.focus();}
  }
 }
});
let weeklyDrag=null;
section.addEventListener('pointerdown',e=>{
 if(state.view!=='weekly'||e.pointerType==='mouse')return;
 const button=e.target.closest('[data-st-weekly-pos]'),bar=button?.closest('.st-weekly-positions');
 if(!bar)return;
 weeklyDrag={id:e.pointerId,bar,last:button.dataset.stWeeklyPos};
 try{bar.setPointerCapture(e.pointerId);}catch(_){}
});
section.addEventListener('pointermove',e=>{
 const d=weeklyDrag;if(!d||e.pointerId!==d.id)return;
 const buttons=[...d.bar.querySelectorAll('[data-st-weekly-pos]')];
 const nearest=buttons.reduce((best,b)=>{const r=b.getBoundingClientRect(),distance=Math.abs(e.clientX-(r.left+r.right)/2);return !best||distance<best.distance?{b,distance}:best;},null)?.b;
 if(nearest){d.last=nearest.dataset.stWeeklyPos;buttons.forEach(b=>b.setAttribute('aria-pressed',String(b===nearest)));e.preventDefault();}
});
section.addEventListener('pointerup',e=>{
 const d=weeklyDrag;if(!d||e.pointerId!==d.id)return;
 weeklyDrag=null;try{d.bar.releasePointerCapture(e.pointerId);}catch(_){}
 if(state.weeklyPos!==d.last){state.weeklyPos=d.last;render();}
});
section.addEventListener('pointercancel',()=>{weeklyDrag=null;});
let boomDrag=null,boomReturnGesture=null;
section.addEventListener('pointerdown',e=>{
 if(state.view!=='consistency'||e.pointerType!=='touch')return;
 const bar=e.target.closest('.st-position'),button=e.target.closest('[data-st-pos]');
 if(bar&&button){boomDrag={id:e.pointerId,bar,last:button.dataset.stPos};try{bar.setPointerCapture(e.pointerId);}catch(_){}return;}
 if(window.shuaBoomReturnPlayer)boomReturnGesture={id:e.pointerId,x:e.clientX,y:e.clientY};
});
section.addEventListener('pointermove',e=>{
 if(!boomDrag||e.pointerId!==boomDrag.id)return;
 const buttons=[...boomDrag.bar.querySelectorAll('[data-st-pos]')];
 const closest=buttons.reduce((best,b)=>{const box=b.getBoundingClientRect(),d=Math.abs(e.clientX-(box.left+box.right)/2);return !best||d<best.d?{b,d}:best;},null)?.b;
 if(closest&&closest.dataset.stPos!==boomDrag.last){boomDrag.last=closest.dataset.stPos;buttons.forEach(b=>b.setAttribute('aria-pressed',String(b===closest)));e.preventDefault();}
});
section.addEventListener('pointerup',e=>{
 if(boomDrag&&e.pointerId===boomDrag.id){const pos=boomDrag.last;boomDrag=null;if(state.pos!==pos){state.pos=pos;render();}return;}
 if(boomReturnGesture&&e.pointerId===boomReturnGesture.id){const g=boomReturnGesture;boomReturnGesture=null;if(e.clientX-g.x< -60&&Math.abs(e.clientX-g.x)>Math.abs(e.clientY-g.y)*1.2){const name=window.shuaBoomReturnPlayer;window.shuaBoomReturnPlayer=null;close();window.openUnifiedPlayerProfileByName?.(name);}}
});
let schedulePositionDrag=null;
function schedulePositionAt(x,y,bar){
 const rect=bar.getBoundingClientRect();
 if(y<rect.top-35||y>rect.bottom+35)return null;
 const buttons=[...bar.querySelectorAll('[data-st-schedule-pos]')];
 return buttons.reduce((best,b)=>{
  const r=b.getBoundingClientRect(),distance=Math.abs(x-(r.left+r.right)/2);
  return !best||distance<best.distance?{pos:b.dataset.stSchedulePos,distance}:best;
 },null)?.pos||null;
}
section.addEventListener('pointerdown',e=>{
 if(state.view!=='schedule'||e.pointerType==='mouse')return;
 const btn=e.target.closest('[data-st-schedule-pos]'),bar=btn?.closest('.st-schedule-positions');
 if(!bar)return;
 schedulePositionDrag={id:e.pointerId,bar,last:btn.dataset.stSchedulePos,moved:false};
 try{bar.setPointerCapture(e.pointerId);}catch(_){}
});
section.addEventListener('pointermove',e=>{
 const drag=schedulePositionDrag;
 if(!drag||e.pointerId!==drag.id)return;
 const pos=schedulePositionAt(e.clientX,e.clientY,drag.bar);
 if(pos&&pos!==drag.last){
  drag.last=pos;drag.moved=true;
  drag.bar.querySelectorAll('[data-st-schedule-pos]').forEach(btn=>btn.setAttribute('aria-pressed',String(btn.dataset.stSchedulePos===pos)));
  e.preventDefault();
 }
});
section.addEventListener('pointerup',e=>{
 const drag=schedulePositionDrag;
 if(!drag||e.pointerId!==drag.id)return;
 schedulePositionDrag=null;
 try{drag.bar.releasePointerCapture(e.pointerId);}catch(_){}
 if(drag.moved){
  state.schedulePos=drag.last;state.scheduleFocusKey='';state.scheduleQuery='';
  render();e.preventDefault();
 }
});
section.addEventListener('pointercancel',e=>{if(schedulePositionDrag?.id===e.pointerId)schedulePositionDrag=null;});
section.addEventListener('contextmenu',e=>{if(e.target.closest('.st-schedule-positions'))e.preventDefault();});
section.addEventListener('keydown',e=>{const tab=e.target.closest('[role=tab]');if(!tab||!['ArrowLeft','ArrowRight','ArrowDown','ArrowUp','Home','End'].includes(e.key))return;e.preventDefault();const tabs=[...section.querySelectorAll('[role=tab]')],i=tabs.indexOf(tab),next=e.key==='Home'?0:e.key==='End'?tabs.length-1:(i+(['ArrowRight','ArrowDown'].includes(e.key)?1:-1)+tabs.length)%tabs.length;tabs[next].click();section.querySelectorAll('[role=tab]')[next]?.focus();});
document.addEventListener('error',e=>{if(e.target?.tagName==='IMG'&&e.target.closest?.('#shuaAnalyticsSection,.st-profile-insights')){const img=e.target;if(img.dataset.stInitials){const fallback=document.createElement('span');fallback.className=img.className+' st-avatar-fallback';fallback.textContent=img.dataset.stInitials;fallback.setAttribute('aria-hidden','true');img.replaceWith(fallback);}else{img.style.visibility='hidden';img.setAttribute('aria-hidden','true');}}},true);
let resize=0,layoutWidth=window.innerWidth;window.addEventListener('resize',()=>{if(window.innerWidth===layoutWidth)return;layoutWidth=window.innerWidth;clearTimeout(resize);resize=setTimeout(()=>{if(visible&&dataset)render();},220);},{passive:true});
C.install();
function openSchedule(name='',position=''){
 const supplied=String(position||'').toUpperCase().replace(/[^A-Z]/g,'');
 if(['QB','RB','WR','TE','DST'].includes(supplied))state.schedulePos=supplied;
 else state.schedulePos='QB';
 state.scheduleFocusKey=name?S.key(name):'';
 state.scheduleQuery='';
 state.scheduleScrollPending=!!name;
 navigate('schedule');
}
let shuaDepthGesture=null;
function shuaDepthStart(x,y,target){
 const depth=document.getElementById('depthSection');
 if(!window.shuaScheduleDepthReturn||!depth||depth.hidden||!depth.contains(target))return;
 if(target.closest('input,select,button,[role="listbox"],.depth-select-wrap'))return;
 shuaDepthGesture={x,y};
}
function shuaDepthEnd(x,y){
 const start=shuaDepthGesture;shuaDepthGesture=null;
 if(!start)return;
 const dx=x-start.x,dy=y-start.y;
 if(dx < -55&&Math.abs(dx)>Math.abs(dy)*1.25)window.shuaReturnFromDepthToSchedule?.();
}
document.addEventListener('pointerdown',e=>{if(e.pointerType!=='touch')return;shuaDepthStart(e.clientX,e.clientY,e.target);},true);
document.addEventListener('pointerup',e=>{if(e.pointerType==='touch')shuaDepthEnd(e.clientX,e.clientY);},true);
document.addEventListener('pointercancel',()=>{shuaDepthGesture=null;},true);
document.addEventListener('touchstart',e=>{if(!('PointerEvent' in window)&&e.touches.length===1)shuaDepthStart(e.touches[0].clientX,e.touches[0].clientY,e.target);},{passive:true,capture:true});
document.addEventListener('touchend',e=>{if(!('PointerEvent' in window)&&e.changedTouches.length)shuaDepthEnd(e.changedTouches[0].clientX,e.changedTouches[0].clientY);},{passive:true,capture:true});
window.shuaReturnFromDepthToSchedule=function(){
 const saved=window.shuaScheduleDepthReturn;if(!saved)return false;
 window.shuaScheduleDepthReturn=null;
 open();
 navigate('schedule');
 requestAnimationFrame(()=>requestAnimationFrame(()=>{
   const sc=section.querySelector('.st-heat-scroll');
   if(sc){sc.scrollLeft=saved.heatX;sc.scrollTop=saved.heatY;}
   window.scrollTo(saved.scrollX,saved.scrollY);
 }));
 return true;
};
S.UI={open,close,navigate,openSchedule,get state(){return state;},get dataset(){return dataset;},async profile(name,target){
 const ds=await S.Data.load(+state.year),p=ds.players.find(p=>p.key===key(name));
 if(!p){target.innerHTML=C.empty('No recorded appearances in '+state.year+'.');return;}
 const gs=G(p),c=S.consistency(p);
 let actualVsExpected='';
 if(ds.year===2026){
  let weekly=rankedUsage?.players?.[p.key]?.expectedWeeklyPpr;
  if(!weekly){try{weekly=(await S.Data.json('analytics/data/expected-weekly-2026.json?v=20261026-fantasy-intelligence9',{cache:'no-store'}))?.players?.[p.key];}catch(e){/* Do not invent expected points when offline. */}}
  if(weekly&&Object.keys(weekly).length){
   actualVsExpected='<h3 class="st-intel-profile-title">Expected vs actual PPR</h3>'+C.line({title:'Observed vs expected full-PPR scoring',labels:gs.map(g=>'W'+g.week),series:[{name:'Actual ESPN PPR',values:gs.map(g=>g.points)},{name:'Verified ffopportunity xFP',values:gs.map(g=>N(weekly[g.week])),color:C.colors[1]}],area:false})+
    '<p class="st-intel-source">Expected values represent modeled opportunity quality for recorded games, not future projections. Missing values are not zero.</p>';
  }
 }
 target.innerHTML=C.line({title:'Weekly scoring',labels:gs.map(g=>'W'+g.week),series:[{name:'PPR',values:gs.map(g=>g.points)}]})+
  actualVsExpected+'<button type="button" class="st-boom-link" data-st-open-boom>Boom Bust ↗</button>'+`<div class="st-grid4">${c.rates.map((r,i)=>C.ring(r.percent,r.threshold+'+',r.count+'/'+c.n+' games',C.colors[i])).join('')}</div>`;
}};
const depth=document.getElementById('depthSection');if(depth&&!document.getElementById('stDepthLink')){const div=document.createElement('div');div.id='stDepthLink';div.style.margin='10px 0';div.innerHTML='<button type="button" class="st-button">View team opportunity charts ↗</button>';div.querySelector('button').onclick=()=>{state.team=S.canonicalTeam(document.getElementById('depthTeam')?.value||'DET');state.view='teams';state.week=0;open();};depth.prepend(div);}
window.dispatchEvent(new Event('ShuaStudioReady'));
let restored=false;try{restored=JSON.parse(localStorage.getItem('shuaPageStateV2')||'null')?.section==='ANALYTICS';}catch(e){}if(button.dataset.pending==='1'||restored||initialView)open();
})();
