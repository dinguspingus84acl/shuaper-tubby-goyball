(()=>{
'use strict';

const nav=document.querySelector('.positions');
const main=document.querySelector('main');
if(!nav||!main||document.getElementById('espnLiveSection'))return;

const SEASON=2026;
const PPR_PRESET_ID=3;
const REFRESH_MS=60000;
const POSITION_BY_ID={1:'QB',2:'RB',3:'WR',4:'TE'};
const TEAM_BY_ID={0:'FA',1:'ATL',2:'BUF',3:'CHI',4:'CIN',5:'CLE',6:'DAL',7:'DEN',8:'DET',9:'GNB',10:'TEN',11:'IND',12:'KAN',13:'LVR',14:'LAR',15:'MIA',16:'MIN',17:'NWE',18:'NOR',19:'NYG',20:'NYJ',21:'PHI',22:'ARI',23:'PIT',24:'LAC',25:'SFO',26:'SEA',27:'TAM',28:'WAS',29:'CAR',30:'JAX',33:'BAL',34:'HOU'};
const TEAM_SLUGS={ARI:'ari',ATL:'atl',BAL:'bal',BUF:'buf',CAR:'car',CHI:'chi',CIN:'cin',CLE:'cle',DAL:'dal',DEN:'den',DET:'det',GNB:'gb',GB:'gb',HOU:'hou',IND:'ind',JAX:'jax',JAC:'jax',KAN:'kc',KC:'kc',LAC:'lac',SD:'lac',LAR:'lar',STL:'lar',LVR:'lv',LV:'lv',OAK:'lv',MIA:'mia',MIN:'min',NWE:'ne',NE:'ne',NOR:'no',NO:'no',NYG:'nyg',NYJ:'nyj',PHI:'phi',PIT:'pit',SEA:'sea',SFO:'sf',SF:'sf',TAM:'tb',TB:'tb',TEN:'ten',WAS:'wsh',WSH:'wsh'};
const TEAM_FULL_NAMES={ARI:'Arizona Cardinals',ATL:'Atlanta Falcons',BAL:'Baltimore Ravens',BUF:'Buffalo Bills',CAR:'Carolina Panthers',CHI:'Chicago Bears',CIN:'Cincinnati Bengals',CLE:'Cleveland Browns',DAL:'Dallas Cowboys',DEN:'Denver Broncos',DET:'Detroit Lions',GB:'Green Bay Packers',GNB:'Green Bay Packers',HOU:'Houston Texans',IND:'Indianapolis Colts',JAX:'Jacksonville Jaguars',JAC:'Jacksonville Jaguars',KC:'Kansas City Chiefs',KAN:'Kansas City Chiefs',LAC:'Los Angeles Chargers',LAR:'Los Angeles Rams',LV:'Las Vegas Raiders',LVR:'Las Vegas Raiders',MIA:'Miami Dolphins',MIN:'Minnesota Vikings',NE:'New England Patriots',NWE:'New England Patriots',NO:'New Orleans Saints',NOR:'New Orleans Saints',NYG:'New York Giants',NYJ:'New York Jets',PHI:'Philadelphia Eagles',PIT:'Pittsburgh Steelers',SEA:'Seattle Seahawks',SF:'San Francisco 49ers',SFO:'San Francisco 49ers',TB:'Tampa Bay Buccaneers',TAM:'Tampa Bay Buccaneers',TEN:'Tennessee Titans',WAS:'Washington Commanders',WSH:'Washington Commanders'};
const norm=s=>{const key=String(s||'').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/[^a-z0-9]/g,'');return key==='lutherburdeniii'?'lutherburden':key;};
const PLAYER_NAME_ALIASES={kennethwalkeriii:'kennethwalker'};
const nameKey=s=>PLAYER_NAME_ALIASES[norm(s)]||norm(s);

const STAT_CONFIG={
  QB:[
    {key:'points',label:'PPR Pts'},
    {key:'average',label:'PPG'},
    {key:'passYds',label:'Pass Yds'},
    {key:'passTD',label:'Pass TD'},
    {key:'completions',label:'Comp'},
    {key:'passAtt',label:'Pass Att'},
    {key:'rushYds',label:'Rush Yds'},
    {key:'rushTD',label:'Rush TD'}
  ],
  RB:[
    {key:'points',label:'PPR Pts'},
    {key:'average',label:'PPG'},
    {key:'rushAtt',label:'Rush Att'},
    {key:'rushYds',label:'Rush Yds'},
    {key:'rushTD',label:'Rush TD'},
    {key:'targets',label:'Targets'},
    {key:'receptions',label:'Rec'},
    {key:'recYds',label:'Rec Yds'},
    {key:'recTD',label:'Rec TD'}
  ],
  WR:[
    {key:'points',label:'PPR Pts'},
    {key:'average',label:'PPG'},
    {key:'targets',label:'Targets'},
    {key:'receptions',label:'Rec'},
    {key:'recYds',label:'Rec Yds'},
    {key:'recTD',label:'Rec TD'}
  ],
  TE:[
    {key:'points',label:'PPR Pts'},
    {key:'average',label:'PPG'},
    {key:'targets',label:'Targets'},
    {key:'receptions',label:'Rec'},
    {key:'recYds',label:'Rec Yds'},
    {key:'recTD',label:'Rec TD'}
  ],
  FLEX:[
    {key:'points',label:'PPR Pts'},
    {key:'average',label:'PPG'},
    {key:'passYds',label:'Pass Yds'},
    {key:'passTD',label:'Pass TD'},
    {key:'completions',label:'Comp'},
    {key:'passAtt',label:'Pass Att'},
    {key:'rushAtt',label:'Rush Att'},
    {key:'rushYds',label:'Rush Yds'},
    {key:'rushTD',label:'Rush TD'},
    {key:'targets',label:'Targets'},
    {key:'receptions',label:'Rec'},
    {key:'recYds',label:'Rec Yds'},
    {key:'recTD',label:'Rec TD'}
  ]
};

let rows=[];
let statsRows=[];
let statsSeason=SEASON;
let statsLastUpdated=null;
let activeFilter='FLEX';
let activeTeam='ALL';
let activeStat='points';
let statView='TOTAL';
let sortDirection='DESC';
let selectedStatsName='';
const STATS_UI_STATE_KEY='shuaEspnStatsUiStateV3';
try{
  const saved=JSON.parse(localStorage.getItem(STATS_UI_STATE_KEY)||'null');
  if(saved){
    const yr=Number(saved.statsSeason);if(Number.isFinite(yr)&&yr>=1999&&yr<=SEASON)statsSeason=yr;
    if(Object.hasOwn(STAT_CONFIG,saved.activeFilter))activeFilter=saved.activeFilter;
    if(typeof saved.activeTeam==='string'&&saved.activeTeam)activeTeam=saved.activeTeam;
    if(typeof saved.activeStat==='string'&&saved.activeStat)activeStat=saved.activeStat;
    if(['TOTAL','PERGAME'].includes(saved.statView))statView=saved.statView;
    if(['ASC','DESC'].includes(saved.sortDirection))sortDirection=saved.sortDirection;
  }
}catch(e){}
function saveStatsUiState(){
  try{localStorage.setItem(STATS_UI_STATE_KEY,JSON.stringify({statsSeason,activeFilter,activeTeam,activeStat,statView,sortDirection}))}catch(e){}
}
function syncStatsControls(){
  document.querySelectorAll('[data-espn-filter]').forEach(button=>{
    const selected=button.dataset.espnFilter===activeFilter;
    button.classList.toggle('active',selected);
    button.setAttribute('aria-pressed',String(selected));
  });
  document.querySelectorAll('[data-espn-view]').forEach(x=>x.classList.toggle('active',x.dataset.espnView===statView));
  const y=document.getElementById('espnStatsYear');if(y)y.value=String(statsSeason);
  const t=document.getElementById('espnTeamFilter');if(t)t.value=activeTeam;
}
let loading=false;
let timer=null;
let lastUpdated=null;
let openGameLogId=null;
const proSchedules=new Map();
const gameLogCache=new Map();
const gameLogModes=new Map();
const gameLogYears=new Map();
const snapRateYears=new Map();
const gameLogFinishCache=new Map();
const careerYearsCache=new Map();
const historicalSeasonCache=new Map();
let historicalIndexPromise=null;
let headshotIndexPromise=null;

const style=document.createElement('style');
style.id='espnLiveStyles';
style.textContent=`
@media(min-width:1001px){
 #espnLiveSection .espn-live-toolbar{display:flex!important;align-items:center!important;justify-content:flex-start!important;gap:9px!important;flex-wrap:wrap!important}
 #espnLiveSection .espn-team-filter-wrap{margin-left:0!important;min-width:100px!important}
 #espnLiveSection .espn-live-head{font-size:.53rem!important;letter-spacing:0!important;padding:5px 10px!important}
 #espnLiveSection .espn-live-head>div:nth-child(-n+2){font-size:.53rem!important;font-weight:800!important}
}

@media(min-width:1001px){#espnLiveSection .espn-stat-bar{grid-template-columns:1fr!important}#espnLiveSection .espn-stat-primary{gap:10px!important}#espnLiveSection .espn-team-filter-wrap{min-width:110px!important}#espnLiveSection .espn-chart-sort{display:flex;justify-content:flex-end;padding:7px 12px;background:#07182a}#espnLiveSection .espn-chart-sort select{max-width:245px}}\n
@media(min-width:1001px){
 #espnLiveSection .espn-live-head,#espnLiveSection .espn-live-row{grid-template-columns:48px minmax(230px,1fr) 215px!important}
 #espnLiveSection .espn-live-head> :nth-child(3),#espnLiveSection .espn-live-head> :nth-child(4),#espnLiveSection .espn-live-head> :nth-child(5),
 #espnLiveSection .espn-live-row> .espn-pos,#espnLiveSection .espn-live-row> .espn-team,#espnLiveSection .espn-live-row> .espn-points{display:none!important}
 #espnLiveSection .espn-player-meta-pos{display:inline!important}
}

#espnLiveSection{margin-top:8px}
.espn-live-shell{display:grid;gap:8px}
.espn-sticky-controls{display:grid;gap:8px}
body.stats-mode .espn-sticky-controls{position:sticky;top:var(--shua-ranking-sticky-top,68px);z-index:31;background:#061522;padding-bottom:5px}
.phone-mode.stats-mode .espn-sticky-controls{top:0}
.espn-live-toolbar{display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap}
body.stats-mode #positionToggle{display:none!important}
body:not(.phone-mode) .positions .espn-live-btn{display:inline-flex!important}
.espn-live-filters,.espn-stat-filters{display:flex;gap:6px;flex-wrap:wrap}
.espn-team-filter-wrap{position:relative;display:flex;align-items:center;gap:6px;margin-left:auto;width:auto;min-width:0}
.espn-team-filter-title{flex:0 0 auto;color:#dbeafe;font-size:.68rem;font-weight:1000;text-transform:uppercase;letter-spacing:.035em;white-space:nowrap}
.espn-team-filter-button{flex:0 0 188px;width:188px;height:36px;display:grid;grid-template-columns:22px minmax(0,1fr);align-items:center;gap:6px;border:1px solid #ffffff25;border-radius:8px;background:#0b2139;color:#fff;padding:0 8px;font-size:.68rem;font-weight:950;text-align:left}
.espn-team-filter-logo{width:22px;height:22px;object-fit:contain;flex:0 0 22px}
.espn-team-filter-label{white-space:nowrap;overflow:hidden;text-overflow:clip}
.espn-team-filter-menu{position:absolute;right:0;top:calc(100% + 5px);z-index:90;width:225px;max-height:330px;overflow-y:auto;border:1px solid #ffffff25;border-radius:9px;background:#081a2d;box-shadow:0 14px 30px #000a}
.espn-team-filter-menu[hidden]{display:none!important}
.espn-team-filter-option{width:100%;min-height:42px;display:grid;grid-template-columns:26px minmax(0,1fr);gap:8px;align-items:center;border:0;border-top:1px solid #ffffff10;background:transparent;color:#fff;padding:8px 10px;text-align:left;font-size:.74rem;font-weight:950}
.espn-team-filter-option:first-child{border-top:0}
.espn-team-filter-option:hover,.espn-team-filter-option.active{background:#123554}
.espn-team-filter-option img{width:24px;height:24px;object-fit:contain}
.espn-team-filter-option .espn-team-logo-spacer{width:24px;height:24px}
.espn-filter,.espn-stat-btn,.espn-view-btn,.espn-refresh,.espn-year-select{border:1px solid var(--l);background:transparent;color:var(--m);border-radius:8px;padding:8px 11px;font-weight:900}
.espn-filter.active,.espn-stat-btn.active,.espn-view-btn.active,.espn-refresh:active{background:#183d63!important;color:#fff!important}.espn-year-select{background:#081a2d;color:#fff;min-width:82px}
.espn-stat-bar{display:grid;grid-template-columns:minmax(0,1fr) 215px;align-items:start;gap:10px;padding:7px 9px;border:1px solid #ffffff16;border-radius:10px;background:#07182a}
.espn-stat-primary{display:flex;align-items:center;gap:7px;min-width:0;flex-wrap:wrap}
.espn-stats-right-controls{display:grid;grid-template-columns:1fr;gap:5px;justify-self:end;width:215px}
.espn-stats-right-controls .espn-year-select{justify-self:end;width:86px;min-width:86px}
.espn-stats-right-controls .espn-column-stat-select{width:215px}
.espn-selected-stat-head-spacer{width:100%;min-height:1px}
.espn-stat-label{color:#7f93aa;font-size:.62rem;font-weight:950;text-transform:uppercase;letter-spacing:.08em;white-space:nowrap}
.espn-stat-btn,.espn-view-btn{padding:6px 9px;font-size:.65rem}
.espn-live-meta{display:flex;gap:10px;align-items:center;flex-wrap:wrap;color:var(--m);font-size:.68rem}
.espn-chart-sort{display:flex;align-items:center;justify-content:flex-end;gap:7px;padding:7px 12px;background:#07182a}
.espn-chart-sort .espn-column-stat-select{max-width:220px}
.espn-live-card{border:1px solid var(--l);border-radius:12px;overflow:hidden;background:#091c30e8}
.espn-live-head,.espn-live-row{display:grid;grid-template-columns:48px minmax(230px,1.8fr) 58px 68px 82px 215px;gap:8px;align-items:center}
.espn-live-head{padding:8px 10px;color:var(--m);font-size:.62rem;font-weight:900;text-transform:uppercase;letter-spacing:.05em;background:#07182a}
.espn-live-head .espn-selected-stat-head-spacer{justify-self:end}
.espn-sort-head{border:0;background:transparent;color:inherit;padding:0;font:inherit;font-weight:900;text-transform:uppercase;letter-spacing:.05em;cursor:pointer;display:inline-flex;align-items:center;justify-content:flex-end;gap:4px;width:100%;text-align:right}
.espn-sort-head:hover{color:#fff}
.espn-sort-head .sort-arrow{font-size:.68rem;color:#7fb6e5}
.espn-column-stat-select{
  width:100%;min-width:0;height:38px;
  border:1px solid #ffffff2b;border-radius:8px;
  background:#081a2d;color:#fff;
  padding:0 28px 0 10px;
  font-size:.72rem;font-weight:950;outline:none;
  white-space:nowrap;text-align:right;text-align-last:right;
}
.espn-column-stat-select:focus{border-color:#6aaee5}
.espn-chart-sort label{color:#9aafc4;font-size:.68rem;font-weight:900;white-space:nowrap;margin-right:7px}
.phone-mode .espn-column-stat-select{
  width:100%!important;height:40px!important;
  min-width:0!important;padding:0 24px 0 8px!important;
  font-size:.66rem!important;font-weight:950!important;
  text-align:right!important;text-align-last:right!important;
}
.espn-live-row{padding:8px 10px;border-top:1px solid #ffffff12;min-height:58px}
.espn-rank{color:var(--r);font-weight:950}
.espn-player{display:flex;align-items:center;gap:9px;min-width:0}.espn-headshot{width:38px;height:38px;border-radius:50%;object-fit:cover;object-position:center 15%;background:#17314a;border:1px solid #ffffff30;flex:0 0 38px}.espn-headshot-fallback{display:flex;align-items:center;justify-content:center;color:#dbeafe;font-size:.68rem;font-weight:950}
.espn-player-copy{min-width:0;display:grid;gap:3px;overflow:visible}.espn-player-meta{display:flex;align-items:center;gap:4px;color:#8ca0b5;font-size:.58rem;font-weight:850;line-height:1}.espn-player-meta .espn-team-logo{width:16px;height:16px;flex-basis:16px}.espn-player-meta-pos{display:none}
.espn-player-name{font-weight:950;white-space:nowrap;overflow:visible;text-overflow:clip;line-height:1.1}
.espn-name-btn{border:0;background:transparent;color:inherit;padding:0;font:inherit;font-weight:950;text-align:left;cursor:pointer;max-width:none;white-space:nowrap;overflow:visible;text-overflow:clip;line-height:1.1;word-break:normal;overflow-wrap:normal}
.espn-name-btn:hover{text-decoration:underline}
.espn-profile-gamelog{margin-top:12px;border:1px solid var(--l);border-radius:10px;background:#07182a;overflow:hidden}
.espn-profile-gamelog-btn{width:100%;min-height:42px;border:0;background:#0b2139;color:#d7e6f5;padding:9px 12px;font-weight:950;text-align:left;display:flex;align-items:center;justify-content:space-between}
.espn-profile-gamelog-btn span{color:#8ca0b5;font-size:.66rem;font-weight:800}
.espn-profile-gamelog-panel{padding:0 10px 10px;background:#061522}
.espn-player-block{border-top:1px solid #ffffff12}
.espn-player-block:first-child{border-top:0}
.espn-player-block .espn-live-row{border-top:0}
.espn-game-log{background:#061522;border-top:1px solid #ffffff18;padding:0 10px 10px}
.espn-game-log[hidden]{display:none!important}
.espn-game-log-title{display:flex;justify-content:space-between;align-items:center;gap:8px;padding:9px 0 7px;font-size:.68rem;font-weight:950}
.espn-game-log-title span{color:#7f93aa;font-size:.58rem;font-weight:800}
.espn-game-log-year-row{display:flex;align-items:center;gap:7px;padding:0 0 8px}
.espn-game-log-year-label{color:#7f93aa;font-size:.58rem;font-weight:950;text-transform:uppercase;letter-spacing:.06em}
.espn-game-log-year-select{min-width:92px;border:1px solid #ffffff20;background:#081a2d;color:#fff;border-radius:8px;padding:6px 28px 6px 9px;font-size:.65rem;font-weight:950}
.espn-game-log-tab{border:1px solid #ffffff20;background:#081a2d;color:#91a4ba;border-radius:8px;padding:6px 10px;font-size:.62rem;font-weight:950}
.espn-game-log-tab.active{background:#183d63;color:#fff;border-color:#ffffff35}
.espn-game-log-tabs{display:flex;gap:6px;flex-wrap:wrap;padding:0 0 8px}
.espn-game-log-summary{
  display:flex;align-items:center;gap:8px;flex-wrap:wrap;
  margin:0 0 8px;padding:8px 10px;border:1px solid #ffffff12;border-radius:9px;
  background:#07182a;color:#dbe7f3;font-variant-numeric:tabular-nums
}
.espn-game-log-summary strong{font-size:.7rem}
.espn-game-log-summary span{color:#8da1b7;font-size:.62rem;font-weight:850}
.espn-game-log-controls{
  position:sticky;top:0;z-index:7;background:#061522;
  padding-top:4px
}
.espn-game-log-opponent{display:flex;align-items:center;gap:6px;min-width:0}
.espn-game-log-opponent-logo{width:18px;height:18px;object-fit:contain;flex:0 0 18px}
.espn-game-log-opponent{gap:5px;width:max-content;min-width:0;max-width:100%;min-height:28px;padding:3px 5px;border:1px solid transparent;border-radius:8px;box-sizing:border-box;font-size:12px;white-space:nowrap;justify-content:flex-start}
.espn-game-log-opponent .espn-game-log-opponent-logo{width:18px;height:18px;flex:0 0 18px}
.espn-game-log-opponent>span{display:inline;white-space:nowrap;flex:0 0 auto;text-align:left}
.espn-game-log-table th:nth-child(2),.espn-game-log-table td:nth-child(2){width:106px!important;min-width:106px!important;max-width:none!important;white-space:nowrap!important;text-align:left!important}
body.phone-mode .espn-game-log-table th:nth-child(2),body.phone-mode .espn-game-log-table td:nth-child(2){width:106px!important;min-width:106px!important;max-width:none!important}
.espn-game-log-table-wrap{max-width:100%;overflow-x:auto!important}
.espn-game-log-opponent.gl-sos-easy{background:linear-gradient(145deg,#087c53,#0c573f);border-color:#22d99666;color:#d3ffed}
.espn-game-log-opponent.gl-sos-neutral{background:linear-gradient(145deg,#9a7524,#715524);border-color:#e0b94e88;color:#fff0c4}
.espn-game-log-opponent.gl-sos-tough{background:linear-gradient(145deg,#a22d47,#712136);border-color:#ff657a55;color:#ffe4ea}
.espn-game-log-opponent.gl-sos-easy>span,.espn-game-log-opponent.gl-sos-neutral>span,.espn-game-log-opponent.gl-sos-tough>span{color:inherit;font-weight:900}
.espn-game-log-table .gl-pts-high{color:#74e39b!important;background:transparent!important}
.espn-game-log-table .gl-pts-mid{color:#f3f7fb!important;background:transparent!important}
.espn-game-log-table .gl-pts-low{color:#ef8798!important;background:transparent!important}
.espn-game-log-table-wrap{overflow-x:auto}
.espn-game-log-table{
  width:auto;min-width:540px;max-width:100%;border-collapse:collapse;
  font-size:.76rem;font-variant-numeric:tabular-nums
}
.espn-game-log-table th,.espn-game-log-table td{
  padding:8px 5px;border-top:1px solid #ffffff10;text-align:center;line-height:1.15
}
.espn-game-log-table th{
  color:#7f93aa;font-size:.59rem;text-transform:uppercase;letter-spacing:.035em;font-weight:900
}
.espn-game-log-table td{font-weight:850;color:#d4dfeb}
.espn-game-log-table th:first-child,.espn-game-log-table td:first-child{width:38px;text-align:center}
.espn-game-log-table th:nth-child(2),.espn-game-log-table td:nth-child(2){width:52px;text-align:left}
.espn-game-log-table .gl-pts{text-align:center;font-weight:1000;color:#fff}
.espn-game-log-table .gl-stat{text-align:center;color:#d2deea;font-weight:900}
.espn-game-log-table .gl-col-turnovers{min-width:58px}
.espn-game-log-table tbody tr{height:34px}
.espn-game-log-empty{padding:12px 4px;color:#7f93aa;font-size:.62rem}
.espn-team-logo{width:22px;height:22px;object-fit:contain;flex:0 0 22px}
.espn-pos{font-weight:900}
.espn-points,.espn-selected-stat{text-align:right;font-weight:900;justify-self:end;width:100%;padding-right:2px}
.espn-selected-stat{color:#dbeafe;background:transparent;box-shadow:none}
#espnLiveRows>.espn-live-row.stats-selected{background:#0d2a42!important;box-shadow:inset 4px 0 0 #35d07f}
#espnSelectedStatHead{background:transparent;box-shadow:none;border-radius:0;padding:0}
.espn-team{display:flex;align-items:center;gap:6px;color:var(--m);font-size:.68rem;white-space:nowrap}
.espn-team .espn-team-logo{width:20px;height:20px;flex-basis:20px}
.espn-status{padding:18px;text-align:center;color:var(--m)}
.espn-error{color:#ff8b9d}
.espn-live-source{font-size:.62rem;color:#73879e}
@media(min-width:701px){
  /* Desktop Stats-tab row hover */
  .espn-live-row{
    transition:background .14s ease,transform .14s ease,filter .14s ease,box-shadow .14s ease
  }
  .espn-player-block>.espn-live-row:hover,
  #espnLiveRows>.espn-live-row:hover{
    background:#102943!important;
    transform:translateY(-1px);
    filter:brightness(1.14);
    box-shadow:inset 4px 0 0 #5f8fb8,0 5px 16px rgba(0,0,0,.24)
  }
  .espn-player-block>.espn-live-row:hover .espn-rank,
  #espnLiveRows>.espn-live-row:hover .espn-rank{color:#fff!important}
  .espn-player-block>.espn-live-row:hover .espn-headshot,
  #espnLiveRows>.espn-live-row:hover .espn-headshot{
    transform:scale(1.09);border-color:#ffffffcc
  }
  .espn-live-row .espn-headshot{transition:transform .14s ease,border-color .14s ease}
  #espnLiveRows>.espn-live-row{position:relative;cursor:pointer;padding-right:30px}
  #espnLiveRows>.espn-live-row:after{content:"›";position:absolute;right:9px;top:50%;transform:translate(-5px,-50%);font-size:1.35rem;font-weight:1000;color:#9db1c5;opacity:0;transition:opacity .14s ease,transform .14s ease}
  #espnLiveRows>.espn-live-row:hover:after{opacity:1;transform:translate(0,-50%)}
  .espn-game-log-title{
    padding:14px 14px 10px;font-size:.82rem;
    border:1px solid #ffffff12;border-bottom:0;border-radius:12px 12px 0 0;
    background:linear-gradient(180deg,#0a1c30,#07182a)
  }
  .espn-game-log-title span{font-size:.66rem}
  .espn-game-log-year-row{
    padding:10px 14px 8px;border-left:1px solid #ffffff12;border-right:1px solid #ffffff12;
    background:#07182a
  }
  .espn-game-log-controls{
    position:sticky;top:0;z-index:8;
    border-left:1px solid #ffffff12;border-right:1px solid #ffffff12;
    background:#07182a;box-shadow:0 8px 18px #0005
  }
  .espn-game-log-year-row{border-left:0!important;border-right:0!important}
  .espn-game-log-tabs{
    padding:0 14px 11px;border-left:0;border-right:0;
    background:#07182a
  }
  .espn-game-log-summary{
    margin:0 0 10px;padding:10px 12px;border-radius:10px
  }
  .espn-game-log-tab{padding:7px 13px;font-size:.68rem}
  .espn-game-log-table-wrap{
    width:100%;overflow:hidden;border:1px solid #ffffff14;border-radius:0 0 12px 12px;
    background:#061522;box-shadow:inset 0 1px 0 #ffffff08
  }
  .espn-game-log-table{
    width:100%;min-width:0;max-width:none;table-layout:fixed;
    font-size:.84rem
  }
  .espn-game-log-table thead{background:#0a1d31}
  .espn-game-log-table th{
    height:34px;padding:8px 6px;font-size:.62rem;color:#8da2b9;
    border-top:0;border-bottom:1px solid #ffffff14
  }
  .espn-game-log-table td{
    height:39px;padding:9px 6px;font-size:.84rem;border-top:1px solid #ffffff0d
  }
  .espn-game-log-table tbody tr:nth-child(even){background:#ffffff025}
  .espn-game-log-table tbody tr:hover{background:#ffffff055}
  .espn-game-log-table th:first-child,.espn-game-log-table td:first-child{width:52px}
  .espn-game-log-table th:nth-child(2),.espn-game-log-table td:nth-child(2){width:78px;padding-left:12px}
  .espn-game-log-table .gl-pts{font-size:.9rem;color:#fff}
  .espn-game-log-table .gl-stat{font-size:.86rem;color:#d7e3ef}
  .espn-game-log-table .gl-col-turnovers{width:84px}
}

@media(max-width:700px){
  .phone-mode.stats-mode .espn-live-toolbar{padding-right:58px!important}
  .phone-mode.stats-mode .espn-live-head,.phone-mode.stats-mode .espn-live-row{grid-template-columns:34px minmax(0,1fr) 168px!important;gap:5px!important}
  .espn-live-head,.espn-live-row{grid-template-columns:34px minmax(0,1fr) 168px;gap:5px}
  .espn-live-head>*:nth-child(3),.espn-live-row>*:nth-child(3){display:none}
  .espn-live-head>*:nth-child(4),.espn-live-row>*:nth-child(4){display:none}
  .espn-live-head>*:nth-child(5),.espn-live-row>*:nth-child(5){display:none}
  .espn-live-row{padding:7px 6px;min-height:58px;height:auto}
  .phone-mode.stats-mode .espn-live-card{overflow:visible}
  .phone-mode.stats-mode .espn-live-head{padding-left:6px!important;padding-right:6px!important}
  .espn-player-name{font-size:.69rem;white-space:nowrap!important;overflow:visible!important;text-overflow:clip!important}.espn-player{gap:7px;align-items:center}.espn-name-btn{font-size:.69rem!important;white-space:nowrap!important;overflow:visible!important;text-overflow:clip!important;line-height:1.1!important;letter-spacing:-.01em}.espn-player-meta{font-size:.54rem}.espn-player-meta .espn-team-logo{width:14px;height:14px;flex-basis:14px}.espn-player-meta-pos{display:inline!important}
  .espn-headshot{width:34px;height:34px;flex-basis:34px}
  .espn-selected-stat{font-size:.74rem;text-align:right!important;justify-self:end!important;width:168px!important;padding-right:2px!important}
  .espn-live-toolbar{display:grid;grid-template-columns:1fr;gap:7px}.espn-live-filters{display:grid;grid-template-columns:repeat(5,minmax(0,1fr));gap:4px;width:100%}.espn-filter{padding:7px 3px;font-size:.62rem;min-width:0}.espn-team-filter-wrap{width:auto;margin-left:0;justify-self:start;display:flex;gap:6px}.espn-team-filter-title{font-size:.64rem}.espn-team-filter-button{flex-basis:188px;width:188px;min-height:36px;font-size:.66rem}.espn-team-filter-menu{left:auto;right:0;width:225px;max-height:48vh}.espn-live-meta{display:flex;justify-content:flex-end;width:100%;align-items:center}.espn-year-select{min-height:38px;padding:6px 8px}.espn-stat-bar{display:grid!important;grid-template-columns:minmax(0,1fr) 168px!important;align-items:start!important;gap:6px!important;padding:6px 7px!important}
  .espn-stat-primary{display:flex!important;align-items:center!important;gap:6px!important;min-width:0!important;flex-wrap:wrap!important}
  .espn-stat-primary>.espn-stat-label{width:auto!important;flex:0 0 auto}
  .espn-stats-right-controls{display:grid!important;grid-template-columns:1fr!important;gap:5px!important;justify-self:end!important;width:168px!important}
  .espn-stats-right-controls .espn-year-select{justify-self:end!important;min-width:72px!important;width:72px!important}
  .espn-stats-right-controls .espn-column-stat-select{width:168px!important;justify-self:end!important}
  .espn-stat-label{width:auto}
  .espn-stat-filters{flex-wrap:nowrap;overflow-x:auto;width:100%;padding-bottom:2px;-webkit-overflow-scrolling:touch;scrollbar-width:none}.espn-stat-filters::-webkit-scrollbar{display:none}
  .espn-stat-btn{flex:0 0 auto}
  .espn-game-log-table-wrap{width:100%;overflow-x:auto;-webkit-overflow-scrolling:touch}
  .espn-game-log-table{
    display:table!important;width:100%!important;min-width:0!important;max-width:none!important;
    table-layout:fixed!important;border-collapse:collapse!important;font-size:.82rem!important
  }
  .espn-game-log-table thead{display:table-header-group!important}
  .espn-game-log-table tbody{display:table-row-group!important}
  .espn-game-log-table tr{display:table-row!important;border:0!important;height:36px!important}
  .espn-game-log-table th,.espn-game-log-table td{
    display:table-cell!important;white-space:nowrap!important;
    padding:8px 3px!important;border-top:1px solid #ffffff10!important;
    text-align:center!important
  }
  .espn-game-log-table th{font-size:.58rem!important;letter-spacing:.02em!important}
  .espn-game-log-table td{font-size:.82rem!important;font-weight:900!important}
  .espn-game-log-table .gl-pts{font-size:.88rem!important;font-weight:1000!important}
  .espn-game-log-table th:first-child,.espn-game-log-table td:first-child{
    width:34px!important;position:sticky;left:0;z-index:2;background:#061522
  }
  .espn-game-log-table th:nth-child(2),.espn-game-log-table td:nth-child(2){
    width:48px!important;text-align:left!important
  }
  .espn-game-log-table .gl-col-turnovers{width:58px!important}
  .espn-game-log-table .gl-pts-high{color:#74e39b!important;background:transparent!important}
  .espn-game-log-table .gl-pts-mid{color:#f3f7fb!important;background:transparent!important}
  .espn-game-log-table .gl-pts-low{color:#ef8798!important;background:transparent!important}
  .espn-game-log-controls{
    position:sticky!important;top:0!important;z-index:9!important;
    margin:0!important;padding-top:4px!important;background:#061522!important;
    box-shadow:0 6px 14px #0006
  }
  .espn-game-log-summary{padding:7px 8px!important;margin-bottom:6px!important}
  .espn-game-log-summary strong{font-size:.65rem!important}
  .espn-game-log-summary span{font-size:.56rem!important}
  .espn-game-log-opponent{gap:4px}
  .espn-game-log-opponent-logo{width:15px;height:15px;flex-basis:15px}
  .espn-game-log-tabs{flex-wrap:nowrap;overflow-x:auto;width:100%;padding-bottom:6px}
  .espn-game-log-tab{flex:0 0 auto}
  .espn-game-log-year-row{justify-content:flex-start}
  .espn-game-log-year-select{font-size:.7rem;min-height:36px}
}
`;

style.textContent += `
/* Game logs are category tables again: all columns fit; no sideways scrolling. */
.espn-game-log-table-wrap{width:100%!important;max-width:100%!important;overflow-x:hidden!important;touch-action:pan-y}
.espn-game-log-table{display:table!important;width:100%!important;min-width:0!important;max-width:100%!important;table-layout:fixed!important}
.espn-game-log-table th,.espn-game-log-table td{box-sizing:border-box!important;min-width:0!important;width:auto!important;padding:8px 3px!important;white-space:nowrap!important}
.espn-game-log-table th:first-child,.espn-game-log-table td:first-child{position:static!important;width:9%!important;min-width:0!important;background:transparent!important}
.espn-game-log-table th:nth-child(2),.espn-game-log-table td:nth-child(2){position:static!important;left:auto!important;width:23%!important;min-width:0!important;max-width:none!important;padding-left:2px!important;background:transparent!important;box-shadow:none!important}
.espn-game-log-table .espn-game-log-opponent{width:100%;max-width:100%;min-width:0;padding:2px 1px;gap:3px;font-size:inherit}
.espn-game-log-table .espn-game-log-opponent-logo{width:15px;height:15px;flex-basis:15px}
.espn-game-log-table .espn-game-log-opponent>span{min-width:0;overflow:hidden;text-overflow:clip}
.espn-game-log-snap-view .espn-game-log-summary{margin:2px 0 9px}
.espn-snap-game-log .gl-snap-rate{color:#69dca2!important;font-weight:1000!important}
.espn-snap-note{padding:9px 3px;color:#8fa6bc;font-size:.64rem;line-height:1.35}
@media(max-width:700px){
 body.phone-mode .espn-game-log-table-wrap{overflow-x:hidden!important}
 body.phone-mode .espn-game-log-table{width:100%!important;min-width:0!important;max-width:100%!important;table-layout:fixed!important}
 body.phone-mode .espn-game-log-table th,body.phone-mode .espn-game-log-table td{font-size:clamp(.63rem,2.7vw,.78rem)!important;padding:8px 1px!important;min-width:0!important}
 body.phone-mode .espn-game-log-table th{font-size:clamp(.49rem,2.15vw,.58rem)!important;letter-spacing:0!important}
 body.phone-mode .espn-game-log-table th:first-child,body.phone-mode .espn-game-log-table td:first-child{width:9%!important}
 body.phone-mode .espn-game-log-table th:nth-child(2),body.phone-mode .espn-game-log-table td:nth-child(2){width:23%!important;min-width:0!important;max-width:none!important}
 .espn-game-log-table .espn-game-log-opponent-logo{width:13px;height:13px;flex-basis:13px}
 body.phone-mode .espn-game-log-table .gl-col-turnovers{width:auto!important}
}
/* Every weekly amount uses the same larger type, including PTS, instead of tiny mobile values. */
.espn-game-log-table tbody td,.espn-game-log-table tbody td.gl-stat,.espn-game-log-table tbody td.gl-pts,
.espn-snap-game-log tbody td{font-size:1.04rem!important;font-weight:950!important;line-height:1.08;font-variant-numeric:tabular-nums}
@media(max-width:700px){
 body.phone-mode .espn-game-log-table tbody td,body.phone-mode .espn-game-log-table tbody td.gl-stat,
 body.phone-mode .espn-game-log-table tbody td.gl-pts,body.phone-mode .espn-snap-game-log tbody td{
  font-size:clamp(.9rem,4vw,1.02rem)!important;padding:10px 1px!important
 }
}
`;
style.textContent += "\n.espn-game-log-tabs{\n display:flex!important;flex-wrap:nowrap!important;gap:5px!important;\n overflow-x:auto!important;width:100%!important;padding:4px 0 10px!important;\n scrollbar-width:none;-webkit-overflow-scrolling:touch;\n}\n.espn-game-log-tabs::-webkit-scrollbar{display:none}\n.espn-game-log-tabs .espn-game-log-tab{\n flex:0 0 auto;min-height:37px!important;padding:7px 13px!important;\n border-radius:9px!important;border:1px solid #38536b!important;\n background:#11283d!important;color:#a9bfd2!important;\n font-size:12px!important;font-weight:900!important;cursor:pointer;\n}\n.espn-game-log-tabs .espn-game-log-tab.active,\n.espn-game-log-tabs .espn-game-log-tab[aria-pressed=\"true\"]{\n background:#235f87!important;color:#fff!important;\n border-color:#6eaccd!important;box-shadow:inset 0 1px 0 #ffffff1c!important;\n}\n.espn-game-log-tabs .espn-game-log-tab:focus-visible{outline:2px solid #35d07f;outline-offset:2px}\n";
document.head.appendChild(style);

const section=document.createElement('section');
section.id='espnLiveSection';
section.hidden=true;
section.innerHTML=`
  <div class="espn-live-shell">
    <div class="espn-sticky-controls">
      <div class="espn-live-toolbar">
        <div class="espn-live-filters">
          ${Object.keys(STAT_CONFIG).map(position=>`<button type="button" class="espn-filter" data-espn-filter="${position}">${position}</button>`).join('')}
        </div>
        <div class="espn-team-filter-wrap">
          <span class="espn-team-filter-title">Teams</span>
          <button id="espnTeamFilterButton" class="espn-team-filter-button" type="button" aria-haspopup="listbox" aria-expanded="false">
            <img id="espnTeamFilterLogo" class="espn-team-filter-logo" alt="" hidden>
            <span id="espnTeamFilterLabel" class="espn-team-filter-label">All</span>
          </button>
          <div id="espnTeamFilterMenu" class="espn-team-filter-menu" role="listbox" hidden></div>
          <select id="espnTeamFilter" hidden aria-hidden="true" tabindex="-1"><option value="ALL">All</option></select>
        </div>
        <select id="espnStatsYear" class="espn-year-select" aria-label="Stats year"></select>
        <span class="espn-leader-count" id="espnStatsCount" aria-live="polite"></span>
        <span class="espn-stats-fetched" id="espnStatsFetched" role="status"></span>
      </div>
      <div class="espn-stat-bar">
        <div class="espn-stat-primary">
          <span class="espn-stat-label">Stats</span>
          <div class="espn-stat-filters">
            <button type="button" class="espn-view-btn active" data-espn-view="TOTAL">Season</button>
            <button type="button" class="espn-view-btn" data-espn-view="PERGAME">Per Game</button>
          </div>
        </div>
        <div class="espn-stats-right-controls">
          <label for="espnColumnStatSelect">Rank by stat</label>
          <select id="espnColumnStatSelect" class="espn-column-stat-select" aria-label="Sort players by stat"></select>
        </div>
      </div>
    </div>
    <div class="espn-live-card">
    <div class="espn-live-head">
        <div>Rank</div><div>Player</div><div>Pos</div><div>Team</div><div>PPR Pts</div><div id="espnSelectedStatHead" class="espn-selected-stat-head">Stat</div>
      </div>
      <div id="espnLiveRows"><div class="espn-status">Open Stats to load rankings.</div></div>
    </div>
  </div>
`;

const trade=document.getElementById('tradeSection');
const depth=document.getElementById('depthSection');
if(trade&&trade.parentNode===main)main.insertBefore(section,trade.nextSibling);
else if(depth&&depth.parentNode===main)main.insertBefore(section,depth.nextSibling);
else main.appendChild(section);

function teamLogo(team){
  const slug=TEAM_SLUGS[team];
  return slug?`<img class="espn-team-logo" src="https://a.espncdn.com/i/teamlogos/nfl/500/${slug}.png" alt="">`:'';
}
function faceUrlList(value){
  if(Array.isArray(value))return [...new Set(value.map(String).map(x=>x.trim()).filter(Boolean))];
  if(value&&typeof value==='object'){
    const arr=Array.isArray(value.urls)?value.urls:Array.isArray(value.headshots)?value.headshots:[value.url||value.headshot||''];
    return [...new Set(arr.map(String).map(x=>x.trim()).filter(Boolean))];
  }
  const s=String(value||'').trim();
  return s?[s]:[];
}
function playerFaceCandidates(player){
  const urls=[];
  urls.push(...(window.ShuaPlayerFaces?.urls(player?.name||'')||[]));
  urls.push(...faceUrlList(player?.headshots));
  urls.push(...faceUrlList(player?.headshot));
  try{
    if(typeof playerPhotoId==='function'){
      const sid=playerPhotoId(player?.name||'',player?.team||'',player?.position||'');
      if(sid)urls.push('https://sleepercdn.com/content/nfl/players/thumb/'+sid+'.jpg');
    }
  }catch(e){}
  const id=String(player?.id||'');
  if(/^\d+$/.test(id))urls.push('https://a.espncdn.com/i/headshots/nfl/players/full/'+id+'.png');
  return [...new Set(urls.filter(Boolean))];
}
window.ShuaAdvanceFace=window.ShuaAdvanceFace||function(img){
  try{
    const urls=String(img.dataset.faceUrls||'').split('|').map(decodeURIComponent).filter(Boolean);
    let i=Number(img.dataset.faceIndex||0)+1;
    if(i<urls.length){
      img.dataset.faceIndex=String(i);
      img.src=urls[i];
      return;
    }
    const initials=img.dataset.faceInitials||'?';
    img.outerHTML='<span class="'+(img.dataset.faceFallbackClass||'espn-headshot espn-headshot-fallback')+'">'+initials+'</span>';
  }catch(e){
    img.style.display='none';
  }
};
function faceImgHtml(player,className='espn-headshot',fallbackClass='espn-headshot espn-headshot-fallback'){
  const urls=playerFaceCandidates(player);
  const initials=String(player?.name||'?').split(/\s+/).filter(Boolean).map(x=>x[0]).join('').slice(0,2).toUpperCase()||'?';
  if(!urls.length)return '<span class="'+fallbackClass+'">'+initials+'</span>';
  const encoded=urls.map(encodeURIComponent).join('|');
  return '<img class="'+className+'" src="'+urls[0]+'" alt="'+String(player?.name||'')+'" loading="lazy" data-face-urls="'+encoded+'" data-face-index="0" data-face-initials="'+initials+'" data-face-fallback-class="'+fallbackClass+'" onerror="window.ShuaAdvanceFace(this)">';
}

function playerHeadshot(player){
  return faceImgHtml(player);
}

function statSource(s){return Number(s?.statSourceId ?? s?.statTypeId ?? -1)}
function splitType(s){return Number(s?.statSplitTypeId ?? (Number(s?.scoringPeriodId||0)===0?0:1))}
function seasonStat(stats,year=SEASON){
  const exact=stats.find(s=>Number(s?.seasonId)===year&&statSource(s)===0&&splitType(s)===0);
  if(exact)return exact;
  return stats.find(s=>Number(s?.seasonId)===year&&statSource(s)===0&&Number(s?.scoringPeriodId||0)===0)||null;
}
function rawStat(season,id){
  const value=season?.stats?.[id] ?? season?.stats?.[String(id)] ?? 0;
  const num=Number(value);
  return Number.isFinite(num)?num:0;
}
function parsePlayer(entry,year=SEASON){
  const p=entry?.player || entry?.playerPoolEntry?.player || entry;
  if(!p)return null;
  const position=POSITION_BY_ID[Number(p.defaultPositionId)];
  if(!position)return null;
  const stats=p.stats || entry?.playerPoolEntry?.stats || entry?.stats || [];
  const season=seasonStat(Array.isArray(stats)?stats:[],year);
  const total=Number(season?.appliedTotal ?? entry?.appliedStatTotal ?? entry?.playerPoolEntry?.appliedStatTotal ?? 0);
  const avg=Number(season?.appliedAverage);
  const name=p.fullName || p.displayName || p.name;
  if(!name||!Number.isFinite(total))return null;
  return {
    id:String(p.id ?? entry?.id ?? ''),
    name,
    position,
    team:TEAM_BY_ID[Number(p.proTeamId)]||'—',
    proTeamId:Number(p.proTeamId)||0,
    experienceYears:Number(p.proExperience ?? p.experience?.years ?? p.experience ?? 0)||0,
    points:total,
    average:Number.isFinite(avg)?avg:null,
    gamesPlayed:rawStat(season,210)||((Number.isFinite(avg)&&avg>0)?Math.max(1,Math.round(total/avg)):0),
    passAtt:rawStat(season,0),
    completions:rawStat(season,1),
    passYds:rawStat(season,3),
    passTD:rawStat(season,4),
    interceptions:rawStat(season,20),
    rushAtt:rawStat(season,23),
    rushYds:rawStat(season,24),
    rushTD:rawStat(season,25),
    recYds:rawStat(season,42),
    recTD:rawStat(season,43),
    receptions:rawStat(season,53),
    targets:rawStat(season,58),
    fumblesLost:rawStat(season,72)
  };
}
function endpointFilter(year=SEASON){
  return JSON.stringify({
    players:{
      filterSlotIds:{value:[0,2,4,6]},
      filterStatsForSourceIds:{value:[0]},
      filterStatsForSplitTypeIds:{value:[0]},
      sortAppliedStatTotal:{sortAsc:false,sortPriority:1,value:'00'+year},
      sortPercOwned:{sortPriority:2,sortAsc:false},
      limit:700,
      offset:0,
      filterStatsForTopScoringPeriodIds:{value:20,additionalValue:['00'+year]}
    }
  });
}
async function fetchEspn(year=SEASON){
  const path=`/apis/v3/games/ffl/seasons/${year}/segments/0/leaguedefaults/${PPR_PRESET_ID}?scoringPeriodId=0&view=kona_player_info`;
  const urls=[
    'https://lm-api-reads.fantasy.espn.com'+path,
    'https://fantasy.espn.com'+path
  ];
  let lastError=null;
  for(const url of urls){
    try{
      const res=await fetch(url,{
        cache:'no-store',
        mode:'cors',
        headers:{
          'Accept':'application/json',
          'X-Fantasy-Filter':endpointFilter(year),
          'X-Fantasy-Source':'kona'
        }
      });
      if(!res.ok)throw new Error('ESPN returned '+res.status);
      const data=await res.json();
      const list=Array.isArray(data)?data:(data.players||[]);
      const parsed=list.map(x=>parsePlayer(x,year)).filter(Boolean).filter(p=>p.points!==0||p.average!==null);
      if(!parsed.length)throw new Error('ESPN returned no fantasy scoring rows');
      return parsed;
    }catch(err){lastError=err}
  }
  throw lastError||new Error('ESPN data request failed');
}

function csvCells(line){
  const out=[];let cur='';let quoted=false;
  for(let i=0;i<line.length;i++){
    const ch=line[i];
    if(ch==='"'){
      if(quoted&&line[i+1]==='"'){cur+='"';i++}
      else quoted=!quoted;
    }else if(ch===','&&!quoted){out.push(cur);cur=''}
    else cur+=ch;
  }
  out.push(cur);
  return out;
}
function legacyTeamCode(team){
  const map={GB:'GNB',KC:'KAN',LV:'LVR',NE:'NWE',NO:'NOR',SF:'SFO',TB:'TAM',WSH:'WAS',LA:'LAR'};
  const t=String(team||'').trim().toUpperCase();
  return map[t]||t||'—';
}
function numField(row,name){
  const n=Number(row?.[name]);
  return Number.isFinite(n)?n:0;
}
async function loadHistoricalIndex(){
  if(historicalIndexPromise)return historicalIndexPromise;
  historicalIndexPromise=(async()=>{
    const res=await fetch('legacy-stats/index.json?v=20261010-career8',{cache:'force-cache'});
    if(!res.ok)throw new Error('Historical player index returned '+res.status);
    const data=await res.json();
    return data?.players||{};
  })();
  try{return await historicalIndexPromise}catch(e){historicalIndexPromise=null;throw e}
}
async function loadHeadshotIndex(){
  if(headshotIndexPromise)return headshotIndexPromise;
  headshotIndexPromise=(async()=>{
    const res=await fetch('legacy-stats/headshots.json?v=20261010-headshots8',{cache:'force-cache'});
    if(!res.ok)throw new Error('Historical headshot index returned '+res.status);
    const data=await res.json();
    return data?.headshots||{};
  })();
  try{return await headshotIndexPromise}catch(e){headshotIndexPromise=null;return{}}
}
async function enrichHeadshots(list){
  if(!Array.isArray(list)||!list.length)return list||[];
  const map=await loadHeadshotIndex();
  return list.map(p=>{
    if((p.headshots&&p.headshots.length)||p.headshot)return p;
    const urls=faceUrlList(map[norm(p.name)]);
    return urls.length?{...p,headshot:urls[0],headshots:urls}:p;
  });
}

async function fetchHistoricalSeason(year){
  year=Number(year);
  if(historicalSeasonCache.has(year))return historicalSeasonCache.get(year);
  const promise=(async()=>{
    const res=await fetch('legacy-stats/'+year+'.json?v=20261010-seasons8',{cache:'force-cache'});
    if(!res.ok)throw new Error('Local historical stats returned '+res.status);
    const data=await res.json();
    const rows=Array.isArray(data)?data:(data.rows||[]);
    if(!rows.length)throw new Error('Local historical stats are empty for '+year);
    return rows;
  })();
  historicalSeasonCache.set(year,promise);
  try{return await promise}catch(e){historicalSeasonCache.delete(year);throw e}
}
async function fetchLegacyNflverseStats(year){
  return fetchHistoricalSeason(year);
}
function mergeLegacyStats(espnRows,legacyRows){
  const out=[...(espnRows||[])];
  const byNamePos=new Map(out.map(p=>[norm(p.name)+'|'+p.position,p]));
  for(const legacy of legacyRows||[]){
    const key=norm(legacy.name)+'|'+legacy.position;
    const existing=byNamePos.get(key);
    if(existing){
      if(!existing.headshot&&legacy.headshot)existing.headshot=legacy.headshot;
      if((!existing.team||existing.team==='—')&&legacy.team)existing.team=legacy.team;
      if(!existing.gamesPlayed&&legacy.gamesPlayed)existing.gamesPlayed=legacy.gamesPlayed;
      continue;
    }
    out.push(legacy);
    byNamePos.set(key,legacy);
  }
  return out;
}
async function fetchStatsSeasonData(year){
  if(year>2017){
    const modern=await fetchEspn(year);
    const enriched=year<=2025?await enrichHeadshots(modern):modern;
    return enriched.map(p=>({...p,seasonYear:year,source:p.source||'espn'}));
  }
  const [espnResult,legacyResult]=await Promise.allSettled([
    fetchEspn(year),
    fetchLegacyNflverseStats(year)
  ]);
  const espnRows=espnResult.status==='fulfilled'?espnResult.value:[];
  const legacyRows=legacyResult.status==='fulfilled'?legacyResult.value:[];
  const merged=mergeLegacyStats(espnRows,legacyRows).map(p=>({...p,seasonYear:year,source:p.source||'espn'}));
  if(merged.length)return merged;
  if(espnResult.status==='rejected')throw espnResult.reason;
  if(legacyResult.status==='rejected')throw legacyResult.reason;
  throw new Error('No historical stats available');
}


async function getHistoricalCareer(name){
  const rawKey=norm(name);
  const key=nameKey(name);
  const index=await loadHistoricalIndex();
  const meta=index[rawKey]||index[key];
  if(!meta)return [];
  if(Array.isArray(meta.history)&&meta.history.length){
    return meta.history.map(x=>({...x})).sort((a,b)=>b.year-a.year);
  }
  if(!meta?.years?.length)return [];
  const years=[...meta.years].sort((a,b)=>b-a);
  const results=await Promise.all(years.map(async year=>{
    try{
      const seasonRows=await fetchHistoricalSeason(year);
      const player=seasonRows.find(p=>nameKey(p.name)===key&&(!meta.position||p.position===meta.position))||
        seasonRows.find(p=>nameKey(p.name)===key);
      if(!player)return null;
      const position=player.position||meta.position;
      const posRows=seasonRows.filter(p=>p.position===position).sort((a,b)=>b.points-a.points||a.name.localeCompare(b.name));
      const i=posRows.findIndex(p=>nameKey(p.name)===key);
      return {...player,year,rank:i>=0?i+1:null,games:player.gamesPlayed,ppg:player.average,teamAbbr:player.team};
    }catch(e){return null}
  }));
  return results.filter(Boolean).sort((a,b)=>b.year-a.year);
}
function liveCareerRow(name){
  const key=nameKey(name);
  const p=rows.find(x=>nameKey(x.name)===key)||null;
  if(!p)return null;
  const posRows=rows.filter(x=>x.position===p.position).sort((a,b)=>b.points-a.points||((b.average??-Infinity)-(a.average??-Infinity))||a.name.localeCompare(b.name));
  const i=posRows.findIndex(x=>String(x.id)===String(p.id));
  return {
    ...p,
    year:SEASON,
    seasonYear:SEASON,
    rank:i>=0?i+1:null,
    games:p.gamesPlayed,
    ppg:p.average,
    teamAbbr:p.team,
    source:'espn-live'
  };
}
async function getCompleteCareer(name){
  const historical=await getHistoricalCareer(name).catch(()=>[]);
  let live=liveCareerRow(name);
  if(!live){
    try{
      await ensureCurrentRows();
      live=liveCareerRow(name);
    }catch(e){}
  }
  const all=[...(live?[live]:[]),...historical];
  const seen=new Set();
  return all
    .filter(x=>{
      const key=Number(x.year);
      if(!Number.isFinite(key)||seen.has(key))return false;
      seen.add(key);return true;
    })
    .sort((a,b)=>b.year-a.year);
}

async function loadHistoricalPlayerYear(name,year){
  const key=norm(name);
  const rows=await fetchHistoricalSeason(Number(year));
  return rows.find(p=>nameKey(p.name)===key)||null;
}
async function hydrateHistoricalCareerYear(career,name,year){
  const detailed=await loadHistoricalPlayerYear(name,year);
  if(!detailed)return career;
  const summary=career.find(x=>Number(x.year)===Number(year));
  const merged={...summary,...detailed,year:Number(year),rank:summary?.rank??null,gamesPlayed:detailed.gamesPlayed,games:detailed.games,ppg:detailed.average,teamAbbr:detailed.team};
  return career.map(x=>Number(x.year)===Number(year)?merged:x);
}
async function getAnyHistoricalPlayer(name,preferredYear){
  const career=await getHistoricalCareer(name);
  if(!career.length)return null;
  if(preferredYear){
    const exact=career.find(x=>Number(x.year)===Number(preferredYear));
    if(exact)return exact;
  }
  return career[0];
}
function historicalGameLogHtml(player,career,year){
  year=Number(year);
  const seasonRow=career.find(x=>Number(x.year)===year)||career[0];
  if(!seasonRow)return '<div class="espn-game-log-empty">No game stats found.</div>';
  const years=career.map(x=>Number(x.year));
  const modes=gameLogModesFor(seasonRow.position);
  let mode=gameLogModes.get('hist:'+norm(player.name))||defaultGameLogMode(seasonRow.position);
  if(!modes.some(x=>x.key===mode))mode=modes[0].key;
  const yearSelect='<div class="espn-game-log-year-row"><span class="espn-game-log-year-label">Years</span><select class="espn-game-log-year-select" data-hist-gl-year>'+
    years.map(y=>'<option value="'+y+'"'+(y===year?' selected':'')+'>'+y+'</option>').join('')+
    '</select></div>';
  const tabs='<div class="espn-game-log-tabs" role="group" aria-label="Game log category">'+modes.map(x=>'<button type="button" class="espn-game-log-tab'+(x.key===mode?' active':'')+'" aria-pressed="'+(x.key===mode)+'" data-hist-gl-mode="'+x.key+'">'+x.label+'</button>').join('')+'</div>';
  const title='<div class="espn-game-log-title"><strong>'+seasonRow.name+' Game Log</strong><span>'+year+' · PPR</span></div>';
  const games=Array.isArray(seasonRow.games)?seasonRow.games:[];
  const histGp=Number(seasonRow.gamesPlayed)||games.filter(g=>g?.hasStats&&!g.zeroWeek).length;
  const histPts=Number.isFinite(Number(seasonRow.points))?Number(seasonRow.points):games.reduce((sum,g)=>sum+(g?.hasStats?Number(g.totalPoints||0):0),0);
  const histPpg=Number.isFinite(Number(seasonRow.average))?Number(seasonRow.average):(Number.isFinite(Number(seasonRow.ppg))?Number(seasonRow.ppg):(histGp?histPts/histGp:null));
  const summary=gameLogSummaryHtml(year,histPts,histPpg,histGp,seasonRow.position,seasonRow.rank);
  const controls='<div class="espn-game-log-controls">'+yearSelect+tabs+'</div>';
  if(mode==='snaps')return title+controls+'<div class="espn-game-log-snap-view" data-embedded-snap-rates></div>';
  if(!games.length)return title+summary+controls+'<div class="espn-game-log-empty">No game stats found for '+year+'.</div>';
  const cols=gameLogColumns(mode,seasonRow.position);
  return title+summary+controls+
    '<div class="espn-game-log-table-wrap"><table class="espn-game-log-table"><thead><tr><th>WK</th><th>OPP</th>'+
    cols.map(col=>'<th class="'+(col.key==='pts'?'gl-pts ':'')+'gl-col-'+col.key+'">'+col.label+'</th>').join('')+
    '</tr></thead><tbody>'+
    games.map(g=>'<tr><td>'+g.week+'</td><td>'+gameLogOpponentHtml(g.opponent)+'</td>'+
      cols.map(col=>'<td class="'+(col.key==='pts'?'gl-pts'+gameLogPointsClass(g,mode,seasonRow.position)+' ':'gl-stat ')+'gl-col-'+col.key+'">'+gameLogCell(g,col.key,mode,seasonRow.position)+'</td>').join('')+
    '</tr>').join('')+
    '</tbody></table></div>';
}
function bindHistoricalGameLog(panel,player,career,year){
  colorGameLogMatchups(panel,year,player?.position||career?.find(x=>Number(x.year)===Number(year))?.position);
  const snapTarget=panel.querySelector('[data-embedded-snap-rates]');
  if(snapTarget)void renderSnapRatesData(player.name,snapTarget,year,{embedded:true});
  panel.querySelectorAll('[data-hist-gl-mode]').forEach(btn=>{
    btn.onclick=e=>{
      e.preventDefault();e.stopPropagation();
      gameLogModes.set('hist:'+norm(player.name),btn.dataset.histGlMode);
      panel.innerHTML=historicalGameLogHtml(player,career,year);
      bindHistoricalGameLog(panel,player,career,year);
    };
  });
  const select=panel.querySelector('[data-hist-gl-year]');
  if(select){
    select.onchange=async e=>{
      const nextYear=Number(e.target.value);
      panel.innerHTML='<div class="espn-game-log-empty">Loading '+nextYear+' game log…</div>';
      const hydrated=await hydrateHistoricalCareerYear(career,player.name,nextYear);
      const nextPlayer=hydrated.find(x=>Number(x.year)===nextYear)||player;
      nextPlayer.games=await completePointWeeks(nextPlayer.games||[],nextYear,nextPlayer);
      await attachGameLogSnapRates(nextPlayer,nextYear,nextPlayer?.games||[]);
       panel.innerHTML=historicalGameLogHtml(nextPlayer,hydrated,nextYear);
      bindHistoricalGameLog(panel,nextPlayer,hydrated,nextYear);
    };
  }
}
async function renderHistoricalGameLog(name,target,preferredYear){
  let career=await getHistoricalCareer(name);
  if(!career.length)return false;
  const year=Number(preferredYear)||Number(career[0].year);
  career=await hydrateHistoricalCareerYear(career,name,year);
  const player=career.find(x=>Number(x.year)===year)||career[0];
  player.games=await completePointWeeks(player.games||[],year,player);
  await attachGameLogSnapRates(player,year,player?.games||[]);
   target.innerHTML=historicalGameLogHtml(player,career,year);
  bindHistoricalGameLog(target,player,career,year);
  return true;
}
function historicalHeadshot(player){
  return String(player?.headshot||'').trim();
}
function historicalTeamLogoUrl(team){
  const slug=TEAM_SLUGS[team];
  return slug?'https://a.espncdn.com/i/teamlogos/nfl/500/'+slug+'.png':'';
}

function configForFilter(){
  return STAT_CONFIG[activeFilter]||STAT_CONFIG.FLEX;
}
function statLabel(key){
  return (configForFilter().find(x=>x.key===key)||STAT_CONFIG.FLEX.find(x=>x.key===key)||{label:key}).label;
}
function rawPlayerStatValue(p,key){
  const v=p?.[key];
  if(v===null||v===undefined||!Number.isFinite(Number(v)))return 0;
  return Number(v);
}
function statValue(p,key){
  const raw=rawPlayerStatValue(p,key);
  if(statView!=='PERGAME')return raw;
  if(key==='average')return raw;
  if(key==='points'&&Number.isFinite(Number(p?.average)))return Number(p.average);
  const gp=Number(p?.gamesPlayed)||0;
  return gp>0?raw/gp:raw;
}
function displayStatLabel(key){
  const label=statLabel(key);
  if(statView!=='PERGAME'||key==='average')return label;
  if(key==='points')return 'PPR/G';
  return label+'/G';
}
function fullStatLabel(key){
  const labels={
    points:'PPR Points',
    average:'Points Per Game',
    passYds:'Passing Yards',
    passTD:'Passing Touchdowns',
    completions:'Completions',
    passAtt:'Pass Attempts',
    rushAtt:'Rush Attempts',
    rushYds:'Rushing Yards',
    rushTD:'Rushing Touchdowns',
    targets:'Targets',
    receptions:'Receptions',
    recYds:'Receiving Yards',
    recTD:'Receiving Touchdowns'
  };
  if(key==='points'&&statView==='PERGAME')return 'Points';
  return labels[key]||statLabel(key);
}
function formatStat(p,key){
  const v=statValue(p,key);
  if(statView==='PERGAME')return v.toFixed(1);
  if(key==='points'||key==='average')return v.toFixed(1);
  return Number.isInteger(v)?String(v):v.toFixed(1);
}
function rankRows(list,filter){
  let filtered=list.filter(p=>filter==='FLEX'?p.position!=='QB':p.position===filter);
  if(activeTeam!=='ALL')filtered=filtered.filter(p=>String(p.team||'').toUpperCase()===activeTeam);
  const dir=sortDirection==='ASC'?1:-1;
  return [...filtered].sort((a,b)=>{
    const delta=statValue(a,activeStat)-statValue(b,activeStat);
    if(delta!==0)return delta*dir;
    const pts=(Number(a.points)||0)-(Number(b.points)||0);
    if(pts!==0)return pts*dir;
    return a.name.localeCompare(b.name);
  });
}
function updateSortHeaders(){
  const points=document.getElementById('espnPointsHead');
  if(points){
    const a=points.querySelector('.sort-arrow');
    if(a)a.textContent=activeStat==='points'?(sortDirection==='ASC'?'▲':'▼'):'';
  }
}
function sortFromHeader(key){
  const next=key==='points'?'points':activeStat;
  if(activeStat===next)sortDirection=sortDirection==='DESC'?'ASC':'DESC';
  else{activeStat=next;sortDirection='DESC'}
  saveStatsUiState();renderStatFilters();render();updateSortHeaders();
}
function statsSummary(p){
  if(p.position==='QB'){
    return `${formatStat(p,'passYds')} Pass Yds · ${formatStat(p,'passTD')} Pass TD · ${formatStat(p,'rushYds')} Rush Yds · ${formatStat(p,'rushTD')} Rush TD`;
  }
  if(p.position==='RB'){
    return `${formatStat(p,'rushAtt')} Rush · ${formatStat(p,'rushYds')} Rush Yds · ${formatStat(p,'rushTD')} Rush TD · ${formatStat(p,'targets')} Tgt · ${formatStat(p,'receptions')} Rec · ${formatStat(p,'recYds')} Rec Yds`;
  }
  return `${formatStat(p,'targets')} Tgt · ${formatStat(p,'receptions')} Rec · ${formatStat(p,'recYds')} Rec Yds · ${formatStat(p,'recTD')} Rec TD`;
}

function gameLogStatLine(position,s){
  const passAtt=rawStat(s,0),comp=rawStat(s,1),passYds=rawStat(s,3),passTD=rawStat(s,4),ints=rawStat(s,20);
  const rushAtt=rawStat(s,23),rushYds=rawStat(s,24),rushTD=rawStat(s,25);
  const recYds=rawStat(s,42),recTD=rawStat(s,43),rec=rawStat(s,53),targets=rawStat(s,58);
  if(position==='QB')return comp+'/'+passAtt+' CMP, '+passYds+' YDS, '+passTD+' TD, '+ints+' INT · '+rushAtt+' CAR, '+rushYds+' YDS, '+rushTD+' TD';
  if(position==='RB')return rushAtt+' CAR, '+rushYds+' YDS, '+rushTD+' TD · '+rec+'/'+targets+' REC, '+recYds+' YDS, '+recTD+' TD';
  return rec+'/'+targets+' REC, '+recYds+' YDS, '+recTD+' TD'+(rushAtt?' · '+rushAtt+' CAR, '+rushYds+' YDS':'');
}
async function fetchProSchedule(year=SEASON){
  if(proSchedules.has(year))return proSchedules.get(year);
  const path='/apis/v3/games/ffl/seasons/'+year+'?view=proTeamSchedules_wl';
  const urls=['https://lm-api-reads.fantasy.espn.com'+path,'https://fantasy.espn.com'+path];
  for(const url of urls){
    try{
      const r=await fetch(url,{cache:'no-store',mode:'cors',headers:{'Accept':'application/json'}});
      if(!r.ok)continue;
      const d=await r.json();
      const teams=d?.settings?.proTeams||d?.proTeams||[];
      if(teams.length){proSchedules.set(year,teams);return teams}
    }catch(e){}
  }
  proSchedules.set(year,[]);
  return [];
}
function opponentLabel(proTeamId,week,year=SEASON){
  const schedule=proSchedules.get(year)||[];
  if(!schedule.length||!proTeamId)return '—';
  const team=schedule.find(t=>Number(t.id)===Number(proTeamId));
  const games=team?.proGamesByScoringPeriod?.[String(week)]||team?.proGamesByScoringPeriod?.[week]||[];
  const g=Array.isArray(games)?games[0]:games;
  if(!g)return team&&Number(team.byeWeek)===Number(week)?'BYE':'—';
  const home=Number(g.homeProTeamId??g.homeTeamId??g.home?.proTeamId??g.home?.teamId??0);
  const away=Number(g.awayProTeamId??g.awayTeamId??g.away?.proTeamId??g.away?.teamId??0);
  let opp=0,prefix='';
  if(home&&Number(proTeamId)===home){opp=away;prefix='vs '}
  else if(away&&Number(proTeamId)===away){opp=home;prefix='@ '}
  else{opp=Number(g.opponentProTeamId??g.opponentId??0)}
  return opp?(prefix+(TEAM_BY_ID[opp]||'OPP')):'—';
}
function deepStats(entry){
  const pool=entry?.playerPoolEntry||entry;
  const p=pool?.player||entry?.player||pool;
  return p?.stats||pool?.stats||entry?.stats||[];
}
function gameLogCacheKey(player,year){return String(player.id)+':'+year}

async function completePointWeeks(games,year,player){
 if(!games.some(g=>g.hasStats!==false&&g.totalPoints!=null))return games;
 const teams=await fetchProSchedule(year);
 const lookup=new Map(games.map(g=>[Number(g.week),g]));
 const totalWeeks=Number(year)>=2021?18:17;
 return Array.from({length:totalWeeks},(_,i)=>{
  const week=i+1,record=lookup.get(week);
  if(record?.hasStats&&record.totalPoints!=null)return record;
  const team=canonicalGameLogTeam(record?.team||player.team);
  const scheduled=teams.find(t=>canonicalGameLogTeam(TEAM_BY_ID[t.id])===team||Number(t.id)===Number(player.proTeamId));
  const entries=scheduled?.proGamesByScoringPeriod?.[week];
  const game=Array.isArray(entries)?entries[0]:entries;
  const opponent=opponentLabel(scheduled?.id,week,year);
  if(game?.statsOfficial)return {
   week,opponent,hasStats:true,totalPoints:0,zeroWeek:true,
   passAtt:0,completions:0,passYds:0,passTD:0,interceptions:0,
   rushAtt:0,rushYds:0,rushTD:0,recYds:0,recTD:0,receptions:0,targets:0,fumblesLost:0
  };
  return {...record,week,opponent,hasStats:false,totalPoints:null};
 });
}

let currentSeasonSnapPromise=null;
function getCurrentSeasonSnapDataset(){
 if(!currentSeasonSnapPromise)currentSeasonSnapPromise=
  fetch('analytics/data/season-2026.json?v=20261120-snap-refresh-v2',{cache:'no-store'})
   .then(r=>{if(!r.ok)throw Error('No weekly snap source');return r.json()}).catch(()=>{currentSeasonSnapPromise=null;return null;});
 return currentSeasonSnapPromise;
}
async function attachGameLogSnapRates(player,year,games){
 if(!Array.isArray(games)||!games.length)return games;
 let matches=[];
 if(Number(year)===SEASON){
  const ds=await getCurrentSeasonSnapDataset();
  const id=String(player?.id||''),normalized=nameKey(player?.name||'');
  const season=ds?.players?.find(p=>id&&String(p.id)===id)||
    ds?.players?.find(p=>nameKey(p.name)===normalized);
  matches=season?.games||[];
 }else if(Number(year)>=2013&&window.ShuaPlayerHistory?.getWeeklySnapRates){
  matches=await window.ShuaPlayerHistory.getWeeklySnapRates(player?.name,year,player?.position).catch(()=>[]);
 }
 const lookup=new Map(matches.map(g=>[Number(g.week),g]));
 for(const game of games){
  const r=lookup.get(Number(game.week));
  const raw=r?.snapRate??r?.snapPct;
  const n=raw===null||raw===undefined||raw===''?null:Number(raw);
  const snaps=r?.snaps??r?.offenseSnaps,teamSnaps=r?.teamSnaps;
  let percent=n!==null&&Number.isFinite(n)?(r?.snapRate===null||r?.snapRate===undefined?(n<=1.5?n*100:n):n):null;
  if(percent===null&&snaps!=null&&teamSnaps>0)percent=100*Number(snaps)/Number(teamSnaps);
  game.snapRate=Number.isFinite(percent)?Math.max(0,Math.min(100,percent)):null;
  game.snapCount=snaps!==null&&snaps!==undefined&&Number.isFinite(Number(snaps))?Number(snaps):null;
  game.teamSnapCount=teamSnaps!==null&&teamSnaps!==undefined&&Number.isFinite(Number(teamSnaps))?Number(teamSnaps):null;
 }
 return games;
}

function availableGameLogYears(player){
  const cached=careerYearsCache.get(String(player.id));
  if(cached?.length)return cached;
  const exp=Math.max(0,Number(player?.experienceYears)||0);
  const first=Math.max(1999,SEASON-exp);
  const years=[];
  for(let y=SEASON;y>=first;y--)years.push(y);
  return years.length?years:[SEASON];
}
async function discoverGameLogYears(player){
  const localCareer=await getCompleteCareer(player.name).catch(()=>[]);
  if(localCareer.some(x=>Number(x.year)<SEASON)){
    const years=localCareer.map(x=>Number(x.year)).filter(Number.isFinite).sort((a,b)=>b-a);
    if(rows.some(x=>nameKey(x.name)===nameKey(player.name))&&!years.includes(SEASON))years.unshift(SEASON);
    careerYearsCache.set(String(player.id),years);
    return years;
  }
  const key=String(player.id);
  const cached=careerYearsCache.get(key);
  if(cached?.length)return cached;

  let firstYear=null;
  const exp=Math.max(0,Number(player?.experienceYears)||0);
  if(exp>0)firstYear=Math.max(1999,SEASON-exp);

  try{
    const r=await fetch('https://site.api.espn.com/apis/common/v3/sports/football/nfl/athletes/'+player.id,{cache:'no-store',mode:'cors'});
    if(r.ok){
      const d=await r.json();
      const a=d?.athlete||d;
      const debut=Number(a?.debutYear||a?.debut?.year||0);
      const draft=Number(a?.draft?.year||a?.draftYear||0);
      const yearsExp=Number(a?.experience?.years||a?.experience||0);
      if(debut)firstYear=debut;
      else if(draft)firstYear=draft;
      else if(yearsExp>0)firstYear=Math.max(1999,SEASON-yearsExp);
    }
  }catch(e){}

  // Fallback for players where ESPN omits career metadata:
  // look backward until we find the first season with actual weekly stats.
  if(!firstYear||firstYear>=SEASON){
    let oldestFound=SEASON,misses=0,foundOlder=false;
    for(let y=SEASON-1;y>=Math.max(1999,SEASON-27);y--){
      try{
        const rows=await fetchGameLog(player,y);
        if(rows.length){
          oldestFound=y;
          foundOlder=true;
          misses=0;
        }else{
          misses++;
          if(foundOlder&&misses>=2)break;
        }
      }catch(e){
        misses++;
        if(foundOlder&&misses>=2)break;
      }
    }
    if(foundOlder)firstYear=oldestFound;
  }

  firstYear=Math.max(1999,Math.min(SEASON,firstYear||SEASON));
  const years=[];
  for(let y=SEASON;y>=firstYear;y--)years.push(y);
  careerYearsCache.set(key,years);
  return years;
}
async function fetchGameLog(player,year=SEASON){
  year=Number(year)||SEASON;
  if(year>=1999&&year<=2025){
    try{
      const historical=await loadHistoricalPlayerYear(player.name,year);
      if(historical&&Array.isArray(historical.games)&&historical.games.length){
        const localRows=await completePointWeeks(historical.games.map(g=>({...g,hasStats:true})),year,historical);
        const localKey=gameLogCacheKey(player,year);
        await attachGameLogSnapRates(player,year,localRows);
         gameLogCache.set(localKey,{ts:Date.now(),rows:localRows,source:'local'});
        return localRows;
      }
    }catch(e){}
  }
  const cacheKey=gameLogCacheKey(player,year);
  const cached=gameLogCache.get(cacheKey);
  const ttl=year===SEASON?REFRESH_MS:86400000;
  if(cached&&Date.now()-cached.ts<ttl)return cached.rows;

  const schedulePromise=fetchProSchedule(year);
  const filter=JSON.stringify({players:{
    filterIds:{value:[Number(player.id)]},
    filterStatsForSourceIds:{value:[0]},
    filterStatsForTopScoringPeriodIds:{value:20,additionalValue:['00'+year,'10'+year]}
  }});
  const base='/apis/v3/games/ffl/seasons/'+year+'/segments/0/leaguedefaults/'+PPR_PRESET_ID;
  const candidates=[
    'https://lm-api-reads.fantasy.espn.com'+base+'?view=kona_playercard',
    'https://lm-api-reads.fantasy.espn.com'+base+'?view=kona_player_info',
    'https://fantasy.espn.com'+base+'?view=kona_player_info'
  ];
  let list=null,lastError=null;
  for(const url of candidates){
    try{
      const r=await fetch(url,{cache:year===SEASON?'no-store':'force-cache',mode:'cors',headers:{'Accept':'application/json','X-Fantasy-Filter':filter,'X-Fantasy-Source':'kona'}});
      if(!r.ok)throw new Error('ESPN returned '+r.status);
      const d=await r.json();
      const arr=Array.isArray(d)?d:(d.players||[]);
      const exact=arr.find(x=>String((x?.playerPoolEntry?.player||x?.player||x)?.id||'')===String(player.id));
      if(exact){list=[exact];break}
      if(arr.length===1){list=arr;break}
    }catch(e){lastError=e}
  }
  if(!list)throw lastError||new Error('No game log data');

  await schedulePromise;
  const pool=list[0]?.playerPoolEntry||list[0];
  const histPlayer=pool?.player||list[0]?.player||pool;
  const historicalTeamId=Number(histPlayer?.proTeamId)||player.proTeamId;
  const stats=deepStats(list[0]);
  const byWeek=new Map();
  (Array.isArray(stats)?stats:[]).forEach(s=>{
    const week=Number(s?.scoringPeriodId||0);
    if(Number(s?.seasonId)!==year||statSource(s)!==0||week<=0||week>20)return;
    const pts=Number(s?.appliedTotal);
    if(!Number.isFinite(pts)&&!s?.stats)return;
    const prev=byWeek.get(week);
    const size=Object.keys(s?.stats||{}).length;
    const prevSize=Object.keys(prev?.stats||{}).length;
    if(!prev||size>prevSize)byWeek.set(week,s);
  });

  const makeRow=(week,s)=>({
    week,
    opponent:opponentLabel(historicalTeamId,week,year),
    hasStats:!!s,
    totalPoints:s&&Number.isFinite(Number(s.appliedTotal))?Number(s.appliedTotal):null,
    passAtt:s?rawStat(s,0):null,
    completions:s?rawStat(s,1):null,
    passYds:s?rawStat(s,3):null,
    passTD:s?rawStat(s,4):null,
    interceptions:s?rawStat(s,20):null,
    rushAtt:s?rawStat(s,23):null,
    rushYds:s?rawStat(s,24):null,
    rushTD:s?rawStat(s,25):null,
    recYds:s?rawStat(s,42):null,
    recTD:s?rawStat(s,43):null,
    receptions:s?rawStat(s,53):null,
    targets:s?rawStat(s,58):null,
    fumblesLost:s?rawStat(s,72):null
  });

  let log;
  if(year===SEASON){
    log=[];
    for(let week=1;week<=18;week++)log.push(makeRow(week,byWeek.get(week)||null));
  }else{
    log=[...byWeek.entries()].sort((a,b)=>a[0]-b[0]).map(([week,s])=>makeRow(week,s));
  }
  log=await completePointWeeks(log,year,{...player,proTeamId:historicalTeamId});
  await attachGameLogSnapRates(player,year,log);
   gameLogCache.set(cacheKey,{ts:Date.now(),rows:log});
  return log;
}
function gameLogModesFor(position){
  if(position==='QB')return [{key:'pass',label:'Passing'},{key:'rush',label:'Rushing'},{key:'snaps',label:'Snap Rates'}];
  // Players with both rushing and receiving usage can switch between the two views.
  return [{key:'rush',label:'Rushing'},{key:'rec',label:'Receiving'},{key:'snaps',label:'Snap Rates'}];
}
function defaultGameLogMode(position){
  return position==='QB'?'pass':position==='RB'?'rush':'rec';
}
function categoryPoints(g,mode,position){
  if(!g?.hasStats)return null;
  return Number(g.totalPoints)||0;
}
function gameLogColumns(mode,position){
 const cols=[{label:'PTS',key:'pts'}];
 if(mode==='pass')return cols.concat([
  {label:'CMP',key:'completions'},{label:'ATT',key:'passAtt'},
  {label:'YDS',key:'passYds'},{label:'TD',key:'passTD'},
  {label:'I/F',key:'turnovers'}
 ]);
 if(mode==='rush')return cols.concat([
  {label:'ATT',key:'rushAtt'},{label:'YDS',key:'rushYds'},
  {label:'TD',key:'rushTD'}
 ]);
 return cols.concat([
  {label:'REC',key:'receptions'},{label:'TGT',key:'targets'},
  {label:'YDS',key:'recYds'},{label:'TD',key:'recTD'}
 ]);
}
function cleanGameLogOpponent(value){
  return String(value??'')
    .trim()
    .replace(/^@\s*/i,'')
    .replace(/^vs\.?\s*/i,'')
    .trim();
}
function gameLogOpponentHtml(value){
  const opp=cleanGameLogOpponent(value)||'—';
  const slug=TEAM_SLUGS[opp]||TEAM_SLUGS[String(opp).toUpperCase()];
  const logo=slug?'<img class="espn-game-log-opponent-logo" src="https://a.espncdn.com/i/teamlogos/nfl/500/'+slug+'.png" alt="">':'';
  const teamCode=slug?String(opp).toUpperCase().replace(/[^A-Z0-9]/g,''):'';
  return '<span class="espn-game-log-opponent" data-gl-opponent="'+teamCode+'">'+logo+'<span>'+opp+'</span></span>';
}
const gameLogDifficultyCache=new Map();
function canonicalGameLogTeam(opp){
  const code=String(opp||'').trim().toUpperCase();
  return ({GNB:'GB',KAN:'KC',LVR:'LV',NWE:'NE',NOR:'NO',SFO:'SF',TAM:'TB',WSH:'WAS',JAC:'JAX',OAK:'LV',STL:'LAR',SD:'LAC'})[code]||code;
}
function gameLogDifficulty(year,position){
  const season=Number(year),pos=String(position||'').toUpperCase();
  if(!['QB','RB','WR','TE'].includes(pos))return Promise.resolve(null);
  const key=season+'|'+pos;
  if(gameLogDifficultyCache.has(key))return gameLogDifficultyCache.get(key);
  const promise=(async()=>{
    if(season!==SEASON){
      const board=await fetchHistoricalSeason(season),totals=new Map();
      for(const player of board){
        for(const game of Array.isArray(player.games)?player.games:[]){
          const team=canonicalGameLogTeam(cleanGameLogOpponent(game.opponent));
          if(!TEAM_SLUGS[team]||!game.hasStats)continue;
          if(!totals.has(team))totals.set(team,{points:0,weeks:new Set()});
          const total=totals.get(team);total.weeks.add(Number(game.week));
          if(player.position===pos&&Number.isFinite(Number(game.totalPoints)))total.points+=Number(game.totalPoints);
        }
      }
      const allowed=[...totals].map(([team,x])=>({team,allowed:x.points/x.weeks.size}));
      const grades=Object.fromEntries(allowed.map(x=>[x.team,{...x,rank:1+allowed.filter(y=>y.allowed>x.allowed+1e-8).length}]));
      return {grades,source:'historical',season};
    }
    if(!window.ShuaStudio?.Data?.espnMatchups)await window.ShuaStudioLoader?.load?.();
    const data=window.ShuaStudio?.Data;
    if(!data?.espnMatchups||!data?.espnDefense)return null;
    const snapshot=await data.espnMatchups(SEASON);
    const def=data.espnDefense(snapshot,pos);
    return def?{grades:def.byTeam,through:snapshot.scoringPeriodId,fetchedAt:snapshot.fetchedAt}:null;
  })().catch(()=>null);
  gameLogDifficultyCache.set(key,promise);
  return promise;
}
function colorGameLogMatchups(panel,year,position){
  const items=panel?.querySelectorAll?.('.espn-game-log-opponent[data-gl-opponent]');
  if(!items?.length)return;
  const token=Number(year)+'|'+String(position||'').toUpperCase();
  panel.dataset.glMatchupToken=token;
  void gameLogDifficulty(year,position).then(data=>{
    if(!data||panel.dataset.glMatchupToken!==token)return;
    for(const item of panel.querySelectorAll('.espn-game-log-opponent[data-gl-opponent]')){
      item.classList.remove('gl-sos-easy','gl-sos-neutral','gl-sos-tough');
      const team=canonicalGameLogTeam(item.dataset.glOpponent);
      const rank=Number(data.grades?.[team]?.rank);
      if(!Number.isFinite(rank)||rank<=0)continue;
      item.classList.add(rank<=10?'gl-sos-easy':rank<=20?'gl-sos-neutral':'gl-sos-tough');
      item.title=data.source==='historical'?year+' '+position+' matchup ease rank '+rank+' of '+Object.keys(data.grades).length+' (1 easiest), season full-PPR points allowed per game from the historical archive':
        'ESPN '+position+' opponent rank '+data.grades[team].espnRank+' of 32 (32 easiest; 1 hardest), ESPN full-PPR matchup snapshot, period '+data.through;
    }
  });
}
function gameLogPointsClass(g,mode,position){
  const pts=categoryPoints(g,mode,position);
  if(pts===null||!Number.isFinite(Number(pts)))return '';
  const n=Number(pts);
  const pos=String(position||'').toUpperCase();
  if(n<(pos==='QB'?15:10))return ' gl-pts-low';
  const greenThreshold=pos==='QB'?20:['RB','WR','TE'].includes(pos)?15:25;
  return n>greenThreshold?' gl-pts-high':' gl-pts-mid';
}
function gameLogFinishKey(player,year){
  return String(player?.id||nameKey(player?.name||''))+':'+Number(year);
}
function currentPositionRank(player){
  const match=rows.find(x=>String(x.id)===String(player?.id))||rows.find(x=>nameKey(x.name)===nameKey(player?.name));
  if(!match)return null;
  const ranked=rows.filter(x=>x.position===match.position)
    .sort((a,b)=>b.points-a.points||((b.average??-Infinity)-(a.average??-Infinity))||a.name.localeCompare(b.name));
  const i=ranked.findIndex(x=>String(x.id)===String(match.id));
  return i>=0?i+1:null;
}
async function ensureGameLogFinish(player,year){
  year=Number(year)||SEASON;
  const cacheKey=gameLogFinishKey(player,year);
  if(gameLogFinishCache.has(cacheKey))return gameLogFinishCache.get(cacheKey);
  let rank=null;
  let position=player?.position||'';
  if(year===SEASON){
    rank=currentPositionRank(player);
  }else{
    try{
      const local=await getHistoricalCareer(player?.name||'');
      const row=local.find(x=>Number(x.year)===year);
      if(row?.rank){rank=Number(row.rank);position=row.position||position}
    }catch(e){}
    if(!rank){
      try{
        const seasonRows=await fetchStatsSeasonData(year);
        const wantedId=String(player?.id||'');
        const wantedName=nameKey(player?.name||'');
        const row=seasonRows.find(x=>wantedId&&String(x.id)===wantedId)||
          seasonRows.find(x=>nameKey(x.name)===wantedName&&(!position||x.position===position))||null;
        if(row){
          position=row.position||position;
          const ranked=seasonRows.filter(x=>x.position===position)
            .sort((a,b)=>b.points-a.points||((b.average??-Infinity)-(a.average??-Infinity))||a.name.localeCompare(b.name));
          const i=ranked.findIndex(x=>String(x.id)===String(row.id));
          rank=i>=0?i+1:null;
        }
      }catch(e){}
    }
  }
  const result={rank:Number.isFinite(Number(rank))?Number(rank):null,position};
  gameLogFinishCache.set(cacheKey,result);
  return result;
}
function gameLogSummaryHtml(year,points,ppg,gp,position,finishRank){
  const total=Number(points);
  const avg=Number(ppg);
  const games=Number(gp);
  const ppr=Number.isFinite(total)?total.toFixed(1):'—';
  const ppgText=Number.isFinite(avg)?avg.toFixed(1):'—';
  const gpText=Number.isFinite(games)?String(Math.round(games)):'—';
  const pos=String(position||'').toUpperCase();
  const finish=Number.isFinite(Number(finishRank))?'#'+Number(finishRank):'—';
  const label=Number(year)===SEASON?'ESPN '+pos+' Rank':'ESPN '+pos+' Finish';
  return '<div class="espn-game-log-summary"><strong>'+year+' Season</strong><span>'+ppgText+' PPG · '+ppr+' PPR · '+gpText+' GP · '+label+' '+finish+'</span></div>';
}
function gameLogCell(g,key,mode,position){
  if(!g?.hasStats)return '—';
  if(key==='pts'){
    const pts=categoryPoints(g,mode,position);
    return pts===null?'—':Number(pts).toFixed(1);
  }
  if(key==='snapRate')return g.snapRate===null||g.snapRate===undefined||!Number.isFinite(Number(g.snapRate))?'—':Number(g.snapRate).toFixed(1)+'%';
   if(key==='turnovers')return Number(g.interceptions||0)+'/'+Number(g.fumblesLost||0);
  const raw=g[key];
  if(raw===null||raw===undefined||raw==='')return '—';
  const v=Number(raw);
  return Number.isFinite(v)?(Number.isInteger(v)?String(v):v.toFixed(1)):'—';
}
function snapRateHtml(name,year,years,games,{embedded=false}={}){
 const known=games.filter(g=>Number.isFinite(Number(g.snapRate))&&g.snapRate!==null&&g.snapRate!==undefined);
 const counted=games.filter(g=>Number.isFinite(Number(g.snapCount))&&g.snapCount!==null&&g.snapCount!==undefined);
 const avg=known.length?known.reduce((s,g)=>s+Number(g.snapRate),0)/known.length:null;
 const total=counted.length?counted.reduce((s,g)=>s+Number(g.snapCount),0):null;
 const selector='<div class="espn-game-log-year-row"><span class="espn-game-log-year-label">Years</span><select class="espn-game-log-year-select" data-snap-year aria-label="Snap rate season">'+
  years.map(y=>'<option value="'+y+'"'+(Number(y)===Number(year)?' selected':'')+'>'+y+'</option>').join('')+'</select></div>';
 const summary='<div class="espn-game-log-summary"><strong>'+year+' Season</strong><span>'+
  (avg===null?'—':avg.toFixed(1)+'%')+' Avg Snap Rate · '+
  (total===null?'—':Math.round(total))+' Offensive Snaps · '+known.length+' Weeks Tracked</span></div>';
 const title='<div class="espn-game-log-title"><strong>'+name+' Snap Rates</strong><span>'+year+' Season</span></div>';
 const info='<p class="espn-snap-note">Snap % = offensive snaps played ÷ team offensive snaps. Unavailable weeks show —.</p>';
 const heading=embedded?'':title+selector;
 if(!games.length)return heading+'<div class="espn-game-log-empty">No weekly snap data found for '+year+'.</div>';
 const table='<div class="espn-game-log-table-wrap"><table class="espn-game-log-table espn-snap-game-log"><thead><tr><th>WK</th><th>OPP</th><th>SNAPS</th><th>SNAP %</th></tr></thead><tbody>'+
  [...games].sort((a,b)=>Number(a.week)-Number(b.week)).map(g=>'<tr><td>'+g.week+'</td><td>'+gameLogOpponentHtml(g.opponent)+'</td><td class="gl-stat">'+
   (g.snapCount===null||g.snapCount===undefined?'—':Math.round(g.snapCount))+'</td><td class="gl-stat gl-snap-rate">'+
   (g.snapRate===null||g.snapRate===undefined?'—':Number(g.snapRate).toFixed(1)+'%')+'</td></tr>').join('')+
  '</tbody></table></div>';
 return heading+summary+(known.length?'':'<div class="espn-game-log-empty">Snap percentages are unavailable for this season.</div>')+table+info;
}
let snapRenderCounter=0;
async function completeSnapWeeks(player,year,games){
 const dataset=Number(year)===SEASON?await getCurrentSeasonSnapDataset():null;
 const season=dataset?.players?.find(p=>nameKey(p.name)===nameKey(player.name));
 const team=season?.team||player.team;
 const teams=await fetchProSchedule(year);
 const scheduleTeam=teams.find(t=>TEAM_BY_ID[t.id]===team);
 const byWeek=new Map(games.map(g=>[Number(g.week),g]));
 const totalWeeks=Number(year)>=2021?18:17;
 return Array.from({length:totalWeeks},(_,i)=>{
  const week=i+1,record=byWeek.get(week);
  const matchup=dataset?.schedule?.[team]?.[week];
  const opponent=record?.opponent&&record.opponent!=='—'?record.opponent:
   matchup?.opponent||opponentLabel(scheduleTeam?.id,week,year);
  if(record?.hasStats!==false&&record)return {...record,opponent};
  // A missing player row is zero only when the source records team snaps
  // for that same completed game. Future and unavailable data stay blank.
  const teamGame=dataset?.players?.flatMap(p=>p.games||[]).find(g=>
   g.team===team&&Number(g.week)===week&&Number(g.teamSnaps)>0);
  const bye=matchup?.bye||opponent==='BYE';
  const zero=!!teamGame&&!bye;
  return {...record,week,opponent,snapCount:zero?0:null,snapRate:zero?0:null};
 });
}
async function renderSnapRatesData(name,target,explicitYear=null,{embedded=false}={}){
 if(!target)return;
 const token=String(++snapRenderCounter);
 target.dataset.snapRenderToken=token;
 target.innerHTML='<div class="espn-game-log-empty">Loading snap rates…</div>';
 const key=nameKey(name);
 try{
  const player=rows.find(p=>nameKey(p.name)===key)||statsRows.find(p=>nameKey(p.name)===key)||{id:'',name};
  const career=await getHistoricalCareer(name).catch(()=>[]);
  const years=[...new Set([...availableGameLogYears(player),...career.map(p=>Number(p.year))])].filter(y=>Number.isInteger(y)&&y>=1999&&y<=SEASON).sort((a,b)=>b-a);
  let year=Number(explicitYear)||snapRateYears.get(key)||SEASON;
  if(!years.includes(year))year=years[0]||SEASON;
  snapRateYears.set(key,year);
  let games=[];
  if(year===SEASON){
   const ds=await getCurrentSeasonSnapDataset();
   const season=ds?.players?.find(p=>player.id&&String(p.id)===String(player.id))||ds?.players?.find(p=>nameKey(p.name)===key);
   if(season?.games?.length){
    games=season.games.map(g=>({...g}));
    await attachGameLogSnapRates(season,year,games);
   }
  }
  if(!games.length){
   const historical=career.find(p=>Number(p.year)===year);
   if(historical){
    const hydrated=await hydrateHistoricalCareerYear(career,name,year);
    const row=hydrated.find(p=>Number(p.year)===year)||historical;
    games=Array.isArray(row.games)?row.games.map(g=>({...g})):[];
    await attachGameLogSnapRates(row,year,games);
   }else if(player.id){
    games=await fetchGameLog(player,year).catch(()=>[]);
   }
  }
  games=await completeSnapWeeks(player,year,games);
  if(target.dataset.snapRenderToken!==token)return;
  target.innerHTML=snapRateHtml(name,year,years,games,{embedded});
  colorGameLogMatchups(target,year,player.position);
  const select=target.querySelector('[data-snap-year]');
  if(select)select.onchange=()=>{const chosen=Number(select.value);snapRateYears.set(key,chosen);void renderSnapRatesData(name,target,chosen)};
 }catch(e){
  if(target.dataset.snapRenderToken===token)target.innerHTML='<div class="espn-game-log-empty espn-error">Could not load snap rates right now.</div>';
 }
}
function gameLogHtml(player,opts={}){
  const years=availableGameLogYears(player);
  let year=Number(opts.year)||gameLogYears.get(String(player.id))||SEASON;
  if(!opts.year&&!years.includes(year))year=years[0]||SEASON;
  const cacheKey=gameLogCacheKey(player,year);
  const cached=gameLogCache.get(cacheKey);
  const modes=gameLogModesFor(player.position);
  let mode=gameLogModes.get(String(player.id))||defaultGameLogMode(player.position);
  if(!modes.some(x=>x.key===mode))mode=modes[0].key;
  const showYearSelect=opts.showYearSelect!==false;
  const yearSelect=showYearSelect?'<div class="espn-game-log-year-row"><span class="espn-game-log-year-label">Years</span><select class="espn-game-log-year-select" data-gl-year-select>'+
    years.map(y=>'<option value="'+y+'"'+(y===year?' selected':'')+'>'+y+'</option>').join('')+
    '</select></div>':'';
  const tabs='<div class="espn-game-log-tabs" role="group" aria-label="Game log category">'+modes.map(x=>'<button type="button" class="espn-game-log-tab'+(x.key===mode?' active':'')+'" aria-pressed="'+(x.key===mode)+'" data-gl-mode="'+x.key+'">'+x.label+'</button>').join('')+'</div>';
  const title='<div class="espn-game-log-title"><strong>'+player.name+' Game Log</strong><span>'+year+' · PPR</span></div>';
  const controls='<div class="espn-game-log-controls">'+yearSelect+tabs+'</div>';
  if(mode==='snaps')return title+controls+'<div class="espn-game-log-snap-view" data-embedded-snap-rates></div>';
  if(!cached)return title+controls+'<div class="espn-game-log-empty">Loading '+year+' game log…</div>';
  if(cached.error)return title+controls+'<div class="espn-game-log-empty espn-error">Could not load '+year+' game log.</div>';
  if(!cached.rows.length)return title+controls+'<div class="espn-game-log-empty">No game stats found for '+year+'.</div>';
  const played=cached.rows.filter(g=>g?.hasStats&&!g.zeroWeek);
  const totalPts=played.reduce((sum,g)=>sum+Number(g.totalPoints||0),0);
  const gp=played.length;
  const finishInfo=gameLogFinishCache.get(gameLogFinishKey(player,year))||{};
  const summary=gameLogSummaryHtml(year,totalPts,gp?totalPts/gp:null,gp,player.position,finishInfo.rank);
  const cols=gameLogColumns(mode,player.position);
  return title+summary+controls+
    '<div class="espn-game-log-table-wrap"><table class="espn-game-log-table"><thead><tr><th>WK</th><th>OPP</th>'+
    cols.map(c=>'<th class="'+(c.key==='pts'?'gl-pts ':'')+'gl-col-'+c.key+'">'+c.label+'</th>').join('')+
    '</tr></thead><tbody>'+
    cached.rows.map(g=>'<tr class="'+(!g.hasStats?'gl-unplayed':'')+'"><td>'+g.week+'</td><td>'+gameLogOpponentHtml(g.opponent)+'</td>'+
      cols.map(c=>'<td class="'+(c.key==='pts'?'gl-pts'+gameLogPointsClass(g,mode,player.position)+' ':'gl-stat ')+'gl-col-'+c.key+'">'+gameLogCell(g,c.key,mode,player.position)+'</td>').join('')+
    '</tr>').join('')+
    '</tbody></table></div>';
}
function bindGameLogModeButtons(panel,player,opts={}){
  const matchupYear=Number(opts.year)||gameLogYears.get(String(player.id))||SEASON;
  colorGameLogMatchups(panel,matchupYear,player.position);
  const snapTarget=panel.querySelector('[data-embedded-snap-rates]');
  if(snapTarget)void renderSnapRatesData(player.name,snapTarget,matchupYear,{embedded:true});
  panel.querySelectorAll('[data-gl-mode]').forEach(btn=>{
    btn.onclick=e=>{
      e.preventDefault();e.stopPropagation();
      gameLogModes.set(String(player.id),btn.dataset.glMode);
      panel.innerHTML=gameLogHtml(player,opts);
      bindGameLogModeButtons(panel,player,opts);
    };
  });
  const select=panel.querySelector('[data-gl-year-select]');
  if(select){
    select.onchange=async e=>{
      const year=Number(e.target.value);
      gameLogYears.set(String(player.id),year);
      const nextOpts={...opts,year};
      panel.innerHTML=gameLogHtml(player,nextOpts);
      bindGameLogModeButtons(panel,player,nextOpts);
      if(gameLogModes.get(String(player.id))==='snaps')return;
      try{
        await Promise.all([fetchGameLog(player,year),ensureGameLogFinish(player,year)]);
      }catch(err){
        gameLogCache.set(gameLogCacheKey(player,year),{ts:Date.now(),rows:[],error:true});
      }
      if(gameLogYears.get(String(player.id))===year){
        panel.innerHTML=gameLogHtml(player,nextOpts);
        bindGameLogModeButtons(panel,player,nextOpts);
      }
    };
  }
}
async function toggleGameLog(id){
  const player=rows.find(p=>String(p.id)===String(id));
  if(!player)return;
  if(openGameLogId===String(id)){openGameLogId=null;render();return}
  openGameLogId=String(id);
  render();
  try{
    const year=gameLogYears.get(String(player.id))||SEASON;
    await fetchGameLog(player,year);
  }catch(e){
    const year=gameLogYears.get(String(player.id))||SEASON;
    gameLogCache.set(gameLogCacheKey(player,year),{ts:Date.now(),rows:[],error:true});
  }
  if(openGameLogId===String(id))render();
}


function ensureProfileGameLogUi(){
  let wrap=document.getElementById('espnProfileGameLogWrap');
  if(wrap)return wrap;
  const profileBox=document.querySelector('#modal .profile');
  const notes=profileBox?.querySelector('.note-box');
  if(!profileBox)return null;
  wrap=document.createElement('div');
  wrap.id='espnProfileGameLogWrap';
  wrap.className='espn-profile-gamelog';
  wrap.hidden=true;
  wrap.innerHTML='<button type="button" id="espnProfileGameLogBtn" class="espn-profile-gamelog-btn">Game Log <span>2026 PPR</span></button><div id="espnProfileGameLogPanel" class="espn-profile-gamelog-panel" hidden></div>';
  if(notes)profileBox.insertBefore(wrap,notes);else profileBox.appendChild(wrap);
  document.getElementById('espnProfileGameLogBtn').onclick=async()=>{
    const id=wrap.dataset.espnId;
    const player=rows.find(p=>String(p.id)===String(id));
    const panel=document.getElementById('espnProfileGameLogPanel');
    if(!player||!panel)return;
    if(!panel.hidden){
      panel.hidden=true;
      document.getElementById('espnProfileGameLogBtn').firstChild.textContent='Game Log ';
      return;
    }
    panel.hidden=false;
    document.getElementById('espnProfileGameLogBtn').firstChild.textContent='Hide Game Log ';
    panel.innerHTML='<div class="espn-game-log-empty">Loading game log…</div>';
    try{
      await fetchGameLog(player);
      panel.innerHTML=gameLogHtml(player);
      bindGameLogModeButtons(panel,player);
    }catch(e){
      gameLogCache.set(String(id),{ts:Date.now(),rows:[],error:true});
      panel.innerHTML=gameLogHtml(player);
      bindGameLogModeButtons(panel,player);
    }
  };
  return wrap;
}
function resetProfileGameLog(player){
  const wrap=ensureProfileGameLogUi();
  if(!wrap)return;
  wrap.hidden=false;
  wrap.dataset.espnId=String(player.id);
  if(!gameLogModes.has(String(player.id)))gameLogModes.set(String(player.id),defaultGameLogMode(player.position));
  const panel=document.getElementById('espnProfileGameLogPanel');
  if(panel){panel.hidden=true;panel.innerHTML=''}
  const btn=document.getElementById('espnProfileGameLogBtn');
  if(btn)btn.firstChild.textContent='Game Log ';
}
function hideProfileGameLog(){
  const wrap=document.getElementById('espnProfileGameLogWrap');
  if(wrap)wrap.hidden=true;
}
function openEspnPlayerProfile(player){
  selectedStatsName=nameKey(player.name);
  render();
  const modal=document.getElementById('modal');
  if(modal)modal.dataset.statsName=player.name;
  if(window.openUnifiedPlayerProfileByName){
    window.openUnifiedPlayerProfileByName(player.name,player);
    return;
  }
  const localId=localPlayerId(player.name);
  if(localId){
    try{profile(localId)}catch(e){}
  }else{
    const modal=document.getElementById('modal');
    if(!modal)return;
    document.getElementById('pn').textContent=player.name;
    document.getElementById('pn').className='';
    document.getElementById('pm').textContent=player.team+' · '+player.position;
    document.getElementById('profileTop').innerHTML='<div class="person"></div>'+teamLogo(player.team);
    document.getElementById('injuryStatus').innerHTML='';
    const cfg=STAT_CONFIG[player.position]||STAT_CONFIG.FLEX;
    document.getElementById('stats').innerHTML=cfg.slice(0,4).map(x=>'<div class="stat"><span>'+x.label+'</span><b>'+formatStat(player,x.key)+'</b></div>').join('');
    document.getElementById('playerNotes').textContent='No notes provided.';
    modal.classList.add('open');
    document.body.style.overflow='hidden';
  }
  resetProfileGameLog(player);
}

function renderTeamFilter(){
  const select=document.getElementById('espnTeamFilter');
  const button=document.getElementById('espnTeamFilterButton');
  const menu=document.getElementById('espnTeamFilterMenu');
  const logo=document.getElementById('espnTeamFilterLogo');
  const label=document.getElementById('espnTeamFilterLabel');
  if(!select||!button||!menu)return;
  const teams=[...new Set(statsRows.map(p=>String(p.team||'').toUpperCase()).filter(Boolean).filter(x=>x!=='FA'&&x!=='—'))].sort();
  if(activeTeam!=='ALL'&&!teams.includes(activeTeam))activeTeam='ALL';
  select.innerHTML='<option value="ALL">All</option>'+teams.map(t=>'<option value="'+t+'">'+t+'</option>').join('');
  select.value=activeTeam;
  label.textContent=activeTeam==='ALL'?'All':(TEAM_FULL_NAMES[activeTeam]||activeTeam);
  const slug=TEAM_SLUGS[activeTeam];
  if(logo){
    if(activeTeam!=='ALL'&&slug){logo.src='https://a.espncdn.com/i/teamlogos/nfl/500/'+slug+'.png';logo.alt=activeTeam+' logo';logo.hidden=false}
    else{logo.hidden=true;logo.removeAttribute('src');logo.alt=''}
  }
  menu.innerHTML='<button type="button" class="espn-team-filter-option'+(activeTeam==='ALL'?' active':'')+'" data-espn-team="ALL" role="option" aria-selected="'+(activeTeam==='ALL'?'true':'false')+'"><span class="espn-team-logo-spacer"></span><span>All</span></button>'+
    teams.map(t=>{
      const s=TEAM_SLUGS[t];
      return '<button type="button" class="espn-team-filter-option'+(activeTeam===t?' active':'')+'" data-espn-team="'+t+'" role="option" aria-selected="'+(activeTeam===t?'true':'false')+'">'+
        (s?'<img src="https://a.espncdn.com/i/teamlogos/nfl/500/'+s+'.png" alt="">':'<span class="espn-team-logo-spacer"></span>')+
        '<span>'+(TEAM_FULL_NAMES[t]||t)+'</span></button>';
    }).join('');
  menu.querySelectorAll('[data-espn-team]').forEach(opt=>opt.onclick=e=>{
    e.preventDefault();e.stopPropagation();
    activeTeam=opt.dataset.espnTeam||'ALL';
    saveStatsUiState();
    menu.hidden=true;button.setAttribute('aria-expanded','false');
    renderTeamFilter();render();
  });
  button.onclick=e=>{
    e.preventDefault();e.stopPropagation();
    menu.hidden=!menu.hidden;
    button.setAttribute('aria-expanded',menu.hidden?'false':'true');
  };
}
function renderStatFilters(){
  const select=document.getElementById('espnColumnStatSelect');
  const cfg=configForFilter().filter(x=>statView!=='PERGAME'||x.key!=='average');
  if(!cfg.some(x=>x.key===activeStat))activeStat='points';
  const heading=document.getElementById('espnSelectedStatHead');
  if(heading)heading.textContent=displayStatLabel(activeStat);
  if(select){
    select.innerHTML=cfg.map(x=>'<option value="'+x.key+'">'+fullStatLabel(x.key)+'</option>').join('');
    select.value=activeStat;
    select.onchange=()=>{
      activeStat=select.value||'points';
      sortDirection='DESC';
      saveStatsUiState();
      renderStatFilters();
      render();
    };
  }
}
function localPlayerId(name){
  try{
    const aliases={kylepittssr:'kylepitts',orondegadsdenii:'orondegadsden',haroldfanninJr:'haroldfannin'};
    const n=norm(name),key=aliases[n]||n;
    const p=players.find(x=>norm(x.name)===key||norm(x.name)===n);
    return p?.id||'';
  }catch(e){return''}
}
function render(){
  const box=document.getElementById('espnLiveRows');
  renderTeamFilter();
  if(!statsRows.length){
    if(!loading)box.innerHTML='<div class="espn-status">No ESPN scoring data loaded.</div>';
    return;
  }
  const ranked=rankRows(statsRows,activeFilter);
  const maxStat=Math.max(1,...ranked.map(player=>Math.max(0,statValue(player,activeStat))));
  const scope=document.getElementById('espnStatsCount');
  if(scope)scope.textContent=ranked.length+' players';
  const freshness=document.getElementById('espnStatsFetched');
  if(freshness){
    const stamp=statsLastUpdated instanceof Date&&Number.isFinite(statsLastUpdated.getTime())?statsLastUpdated:null;
    freshness.textContent=stamp?'ESPN fetched '+stamp.toLocaleDateString([], {month:'short',day:'numeric'})+' · '+stamp.toLocaleTimeString([], {hour:'numeric',minute:'2-digit'}):'Saved ESPN statistics';
    if(stamp)freshness.dateTime=stamp.toISOString();
  }
  box.innerHTML=ranked.map((p,i)=>{
    const percent=Math.max(0,Math.min(100,Math.round(statValue(p,activeStat)/maxStat*100)));
    return `<div class="espn-live-row${selectedStatsName===nameKey(p.name)?' stats-selected':''}" data-espn-position="${p.position}" data-espn-player-id="${p.id}">
      <div class="espn-rank">#${i+1}</div>
      <div class="espn-player">${playerHeadshot(p)}<div class="espn-player-copy"><button type="button" class="espn-name-btn" data-espn-open-player="${p.id}">${p.name}</button><div class="espn-player-meta">${teamLogo(p.team)}<span>${p.team}</span><span class="espn-player-meta-pos"> · ${p.position}</span></div></div></div>
      <div class="espn-pos">${p.position}</div>
      <div class="espn-team">${teamLogo(p.team)}<span>${p.team}</span></div>
      <div class="espn-points">${formatStat(p,'points')}</div>
      <div class="espn-selected-stat">${formatStat(p,activeStat)}</div>
    </div>`;
  }).join('');
  box.querySelectorAll('[data-espn-open-player]').forEach(btn=>{
    btn.onclick=e=>{
      e.preventDefault();
      e.stopPropagation();
      const player=statsRows.find(p=>String(p.id)===String(btn.dataset.espnOpenPlayer));
      if(player)openEspnPlayerProfile(player);
    };
  });
  box.querySelectorAll('.espn-live-row[data-espn-player-id]').forEach(row=>{
    row.onclick=e=>{
      if(e.target.closest('button,a,input,select'))return;
      const player=statsRows.find(p=>String(p.id)===String(row.dataset.espnPlayerId));
      if(player)openEspnPlayerProfile(player);
    };
  });
}
function setUpdatedLabel(message,error=false){
  const el=document.getElementById('espnLastUpdated');
  if(!el)return;
  el.textContent=message;
  el.classList.toggle('espn-error',!!error);
}
function currentCacheKey(){return 'shuaEspnLivePprStats'}
function statsCacheKey(year){return 'shuaEspnStatsV5:'+year}
function hydrateRowsFromCache(){
  if(rows.length)return true;
  try{
    const cached=JSON.parse(localStorage.getItem(currentCacheKey())||localStorage.getItem('shuaEspnLivePpr')||'null');
    if(cached?.rows?.length){
      rows=cached.rows;
      lastUpdated=new Date(cached.ts||Date.now());
      if(statsSeason===SEASON&&!statsRows.length){statsRows=[...rows];statsLastUpdated=lastUpdated}
      return true;
    }
  }catch(e){}
  return false;
}
async function ensureCurrentRows(){
  if(rows.length)return rows;
  if(hydrateRowsFromCache()){
    fetchEspn(SEASON).then(fresh=>{
      if(!fresh.length)return;
      rows=fresh;
      lastUpdated=new Date();
      try{localStorage.setItem(currentCacheKey(),JSON.stringify({ts:lastUpdated.getTime(),rows}))}catch(e){}
      if(statsSeason===SEASON){statsRows=[...rows];statsLastUpdated=lastUpdated;if(!section.hidden){render();updateStatsLabels()}}
    }).catch(()=>{});
    return rows;
  }
  const fresh=await fetchEspn(SEASON);
  rows=fresh;
  lastUpdated=new Date();
  try{localStorage.setItem(currentCacheKey(),JSON.stringify({ts:lastUpdated.getTime(),rows}))}catch(e){}
  return rows;
}
function hydrateStatsCache(year){
  try{
    const key=year===SEASON?currentCacheKey():statsCacheKey(year);
    const cached=JSON.parse(localStorage.getItem(key)||'null');
    if(cached?.rows?.length){
      statsRows=cached.rows;
      statsLastUpdated=new Date(cached.ts||Date.now());
      if(year===SEASON&&!rows.length){rows=[...cached.rows];lastUpdated=statsLastUpdated}
      return true;
    }
  }catch(e){}
  return false;
}
function updateStatsLabels(){
  const sub=document.getElementById('sub');
  if(sub)sub.textContent=statsSeason+' full-PPR scoring leaders';
}
async function loadStatsSeason(year,{force=false}={}){
  year=Number(year)||SEASON;
  statsSeason=year;
  saveStatsUiState();
  const select=document.getElementById('espnStatsYear');
  if(select&&Number(select.value)!==year)select.value=String(year);
  statsRows=[];
  statsLastUpdated=null;
  updateStatsLabels();

  if(!force&&hydrateStatsCache(year)){
    render();
    updateStatsLabels();
    if(year===SEASON){
      ensureCurrentRows().catch(()=>{});
    }
    return statsRows;
  }

  const box=document.getElementById('espnLiveRows');
  if(box)box.innerHTML='<div class="espn-loading" role="status" aria-label="Loading '+year+' ESPN stats"><span>Loading '+year+' ESPN stats…</span>'+
    Array.from({length:5},()=>'<div class="espn-loading-row" aria-hidden="true"><i></i><i></i><i></i></div>').join('')+'</div>';
  loading=true;
  try{
    const fresh=year===SEASON?(force?await fetchEspn(SEASON):await ensureCurrentRows()):await fetchStatsSeasonData(year);
    if(statsSeason!==year)return statsRows;
    statsRows=[...fresh];
    statsLastUpdated=new Date();
    if(year===SEASON){rows=[...fresh];lastUpdated=statsLastUpdated}
    try{
      localStorage.setItem(year===SEASON?currentCacheKey():statsCacheKey(year),JSON.stringify({ts:statsLastUpdated.getTime(),rows:statsRows}));
    }catch(e){}
    render();
    updateStatsLabels();
  }catch(err){
    if(statsSeason===year){
      if(!statsRows.length&&hydrateStatsCache(year)){
        render();
        updateStatsLabels();
      }else if(!statsRows.length&&box){
        box.innerHTML='<div class="espn-status espn-error">Could not load '+year+' ESPN stats.</div>';
      }
    }
  }finally{
    loading=false;
  }
  return statsRows;
}
async function refresh(){
  return loadStatsSeason(statsSeason,{force:true});
}
function showEspn(){
  try{position='ESPN'}catch(e){}
  document.body.classList.remove('fantasy-home-mode','mobile-menu-open');
  document.body.classList.add('stats-mode');
  document.querySelectorAll('.positions .pos').forEach(b=>b.classList.toggle('active',b.dataset.pos==='ESPN'));
  const tagged=document.getElementById('taggedControls');if(tagged)tagged.classList.remove('open');
  const ids=['teamControls','overallToggle','positionToggle','board','tableCard','mockSection','depthSection','tradeSection','compareSection'];
  ids.forEach(id=>{const el=document.getElementById(id);if(el)el.hidden=true});
  section.hidden=false;
  document.getElementById('title').textContent='Stats';
  syncStatsControls();
  renderStatFilters();
  updateStatsLabels();
  if(!statsRows.length)loadStatsSeason(statsSeason);
  else render();
  if(timer)clearInterval(timer);
  timer=setInterval(()=>{if(!section.hidden&&statsSeason===SEASON)loadStatsSeason(SEASON,{force:true})},REFRESH_MS);
  
  
}
function hideEspn(){
  section.hidden=true;
  document.body.classList.remove('stats-mode');
  if(timer){clearInterval(timer);timer=null}
}

const button=document.createElement('button');
button.className='pos espn-live-btn';
button.dataset.pos='ESPN';
button.textContent='Stats';
const tradeBtn=nav.querySelector('[data-pos="TRADE"]');
const depthBtn=nav.querySelector('[data-pos="DEPTH"]');
if(tradeBtn)tradeBtn.insertAdjacentElement('afterend',button);
else if(depthBtn)depthBtn.insertAdjacentElement('afterend',button);
else nav.appendChild(button);
button.onclick=e=>{e.preventDefault();showEspn()};

document.querySelectorAll('[data-espn-filter]').forEach(b=>{
  b.onclick=()=>{
    activeFilter=b.dataset.espnFilter;
    const cfg=configForFilter();
    if(!cfg.some(x=>x.key===activeStat))activeStat='points';
    sortDirection='DESC';
    syncStatsControls();
    saveStatsUiState();
    renderStatFilters();
    render();
  };
});
document.querySelectorAll('[data-espn-view]').forEach(b=>{
  b.onclick=()=>{
    statView=b.dataset.espnView==='PERGAME'?'PERGAME':'TOTAL';
    document.querySelectorAll('[data-espn-view]').forEach(x=>x.classList.toggle('active',x===b));
    saveStatsUiState();
    renderStatFilters();
    render();
  };
});
const statsYearSelect=document.getElementById('espnStatsYear');
if(statsYearSelect){
  const years=[];
  for(let y=SEASON;y>=1999;y--)years.push(y);
  statsYearSelect.innerHTML=years.map(y=>'<option value="'+y+'">'+y+'</option>').join('');
  statsYearSelect.value=String(statsSeason);
  statsYearSelect.onchange=e=>{
    statsSeason=Number(e.target.value)||SEASON;
    saveStatsUiState();
    syncStatsControls();
    renderStatFilters();
    loadStatsSeason(statsSeason);
    if(timer){clearInterval(timer);timer=null}
    if(Number(e.target.value)===SEASON)timer=setInterval(()=>{if(!section.hidden&&statsSeason===SEASON)loadStatsSeason(SEASON,{force:true})},REFRESH_MS);
  };
}
syncStatsControls();
document.getElementById('close')?.addEventListener('click',hideProfileGameLog);
document.getElementById('modal')?.addEventListener('click',e=>{if(e.target===document.getElementById('modal'))hideProfileGameLog()});

document.addEventListener('click',e=>{
  const navBtn=e.target.closest('.positions .pos');
  if(navBtn&&navBtn.dataset.pos!=='ESPN')hideEspn();
  const teamMenu=document.getElementById('espnTeamFilterMenu');
  const teamButton=document.getElementById('espnTeamFilterButton');
  if(teamMenu&&!e.target.closest('.espn-team-filter-wrap')){
    teamMenu.hidden=true;
    if(teamButton)teamButton.setAttribute('aria-expanded','false');
  }
});
document.addEventListener('keydown',e=>{
  if(e.key==='Escape'){
    const teamMenu=document.getElementById('espnTeamFilterMenu');
    const teamButton=document.getElementById('espnTeamFilterButton');
    if(teamMenu)teamMenu.hidden=true;
    if(teamButton)teamButton.setAttribute('aria-expanded','false');
  }
});


const profilePreloadInFlight=new Map();
function warmImage(url){
  url=String(url||'').trim();
  if(!url)return;
  try{const img=new Image();img.decoding='async';img.loading='eager';img.src=url}catch(e){}
}
async function prefetchProfilePlayer(name,{gameLog=false}={}){
  const key=nameKey(name);
  if(!key)return null;
  const existing=profilePreloadInFlight.get(key);
  if(existing)return existing;
  const task=(async()=>{
    await ensureCurrentRows().catch(()=>{});
    const p=rows.find(x=>nameKey(x.name)===key)||statsRows.find(x=>nameKey(x.name)===key)||null;
    if(!p)return null;
    playerFaceCandidates(p).slice(0,2).forEach(warmImage);
    warmImage(historicalTeamLogoUrl(p.team));
    if(gameLog)await fetchGameLog(p,SEASON).catch(()=>{});
    return p;
  })().finally(()=>profilePreloadInFlight.delete(key));
  profilePreloadInFlight.set(key,task);
  return task;
}
async function prefetchProfilePlayers(names,{gameLogs=0,concurrency=3}={}){
  const unique=[...new Set((names||[]).map(String).map(x=>x.trim()).filter(Boolean))];
  if(!unique.length)return;
  await ensureCurrentRows().catch(()=>{});
  let cursor=0;
  const workers=Array.from({length:Math.max(1,Math.min(Number(concurrency)||3,4))},async()=>{
    while(cursor<unique.length){
      const idx=cursor++;
      await prefetchProfilePlayer(unique[idx],{gameLog:idx<Number(gameLogs||0)}).catch(()=>{});
    }
  });
  await Promise.all(workers);
}

window.ShuaEspnLive={
  async ensureData(){
    return ensureCurrentRows();
  },
  prefetchPlayer(name,options){
    return prefetchProfilePlayer(name,options);
  },
  prefetchPlayers(names,options){
    return prefetchProfilePlayers(names,options);
  },
  getCurrentStatsSequence(){
    return rankRows(statsRows,activeFilter).map((p,i)=>({
      id:'stats:'+encodeURIComponent(p.name),
      name:p.name,
      rank:'#'+(i+1),
      position:p.position,
      team:p.team
    }));
  },
  openStatsPlayerByName(name){
    const p=statsRows.find(x=>nameKey(x.name)===nameKey(name))||rows.find(x=>nameKey(x.name)===nameKey(name));
    if(!p)return false;
    openEspnPlayerProfile(p);
    return true;
  },
  getPlayerByName(name){
    return rows.find(p=>nameKey(p.name)===nameKey(name))||null;
  },
  async getAnyPlayerByName(name,preferredYear){
    if(preferredYear&&Number(preferredYear)===SEASON){
      await ensureCurrentRows().catch(()=>{});
      const live=rows.find(p=>nameKey(p.name)===nameKey(name));
      if(live)return {...live,seasonYear:SEASON,year:SEASON,source:'espn-live'};
    }
    return statsRows.find(p=>nameKey(p.name)===nameKey(name))||rows.find(p=>nameKey(p.name)===nameKey(name))||await getAnyHistoricalPlayer(name,preferredYear);
  },
  async getAnalyticsSchedule(){
    const teams=await fetchProSchedule(SEASON);
    return teams.map(t=>({id:Number(t.id),team:TEAM_BY_ID[Number(t.id)]||t.abbrev||'',weeks:Object.fromEntries(Array.from({length:18},(_,i)=>{const week=i+1;return [week,opponentLabel(t.id,week,SEASON)]}))}));
  },
  async getAnalyticsDataset(){
    await ensureCurrentRows().catch(()=>{});
    return rows.map(p=>({id:String(p.id||''),name:p.name,team:p.team,position:p.position,points:Number(p.points)||0,ppg:Number(p.average)||0,gamesPlayed:Number(p.gamesPlayed)||0,targets:Number(p.targets)||0,receptions:Number(p.receptions)||0,rushAtt:Number(p.rushAtt)||0,passAtt:Number(p.passAtt)||0,rushYds:Number(p.rushYds)||0,recYds:Number(p.recYds)||0}));
  },
  async getAnalyticsGameLog(name){
    await ensureCurrentRows().catch(()=>{});
    const p=rows.find(x=>nameKey(x.name)===nameKey(name));
    if(!p)return [];
    try{const games=await fetchGameLog(p,SEASON);return games.filter(g=>g?.hasStats&&Number.isFinite(Number(g.totalPoints))).map(g=>({week:Number(g.week)||0,points:Number(g.totalPoints),opponent:cleanGameLogOpponent(g.opponent)}));}catch(e){return []}
  },
  getHistoricalCareer,
  getCompleteCareer,
  async getCareerSeasonBoard(year){return Number(year)===SEASON?ensureCurrentRows():fetchHistoricalSeason(Number(year));},
  async getCareerPpgRank(row){
    const year=Number(row.year),pos=String(row.position||'').toUpperCase(),key=nameKey(row.name);
    const ppg=p=>{
      const gp=Number(p.gamesPlayed??p.games);
      if(!(gp>0))return null;
      if(p.points!=null&&p.points!==''&&Number.isFinite(Number(p.points)))return Number(p.points)/gp;
      const avg=p.ppg??p.average;
      return avg!=null&&avg!==''&&Number.isFinite(Number(avg))?Number(avg):null;
    };
    let pool=[];
    if(year===SEASON)pool=await ensureCurrentRows();
    else{
      const index=await loadHistoricalIndex();
      for(const [k,meta] of Object.entries(index)){
        const h=Array.isArray(meta.history)?meta.history.find(x=>Number(x.year)===year):null;
        if(h)pool.push({...h,name:h.name||meta.name||k,position:h.position||meta.position});
      }
    }
    const compute=list=>{
      const unique=new Map();
      for(const p of list){
        if(String(p.position||'').toUpperCase()!==pos||ppg(p)===null)continue;
        const k=nameKey(p.name)||String(p.id);
        if(!unique.has(k))unique.set(k,p);
      }
      const players=[...unique.values()];
      const target=players.find(p=>row.id!=null&&String(p.id)===String(row.id))||players.find(p=>nameKey(p.name)===key);
      if(!target||players.length<2)return null;
      const value=ppg(target);
      return 1+players.filter(p=>ppg(p)>value+1e-8).length;
    };
    let result=compute(pool);
    if(result===null&&year!==SEASON)result=compute(await fetchHistoricalSeason(year));
    return result;
  },
  getPlayerHeadshotUrl(player){return playerFaceCandidates(player)[0]||''},
  getPlayerHeadshotUrls(player){return playerFaceCandidates(player)},
  getTeamLogoUrl(team){return historicalTeamLogoUrl(team)},
  async getHeadshotByName(name){
    const current=rows.find(p=>nameKey(p.name)===nameKey(name))||statsRows.find(p=>nameKey(p.name)===nameKey(name));
    if(current){
      const direct=String(current.headshot||'').trim();
      if(direct)return direct;
      if(/^\d+$/.test(String(current.id||'')))return 'https://a.espncdn.com/i/headshots/nfl/players/full/'+current.id+'.png';
    }
    try{
      if(typeof playerPhotoId==='function'){
        const sid=playerPhotoId(name,'','');
        if(sid)return 'https://sleepercdn.com/content/nfl/players/thumb/'+sid+'.jpg';
      }
    }catch(e){}
    const map=await loadHeadshotIndex();
    return faceUrlList(map[norm(name)])[0]||'';
  },
  getPositionRank(name){
    const p=rows.find(x=>nameKey(x.name)===nameKey(name));
    if(!p)return null;
    const ranked=rows.filter(x=>x.position===p.position)
      .sort((a,b)=>b.points-a.points||((b.average??-Infinity)-(a.average??-Infinity))||a.name.localeCompare(b.name));
    const i=ranked.findIndex(x=>String(x.id)===String(p.id));
    return i>=0?i+1:null;
  },
  async getComparisonSnapshot(name){
    await ensureCurrentRows().catch(()=>{});
    const p=rows.find(x=>nameKey(x.name)===nameKey(name))||statsRows.find(x=>nameKey(x.name)===nameKey(name))||null;
    if(!p)return {name,position:'—',team:'—',espnRank:null,points:null,ppg:null,recent:[],latestFinish:null,headshot:'',teamLogo:''};
    const ranked=rows.filter(x=>x.position===p.position)
      .sort((a,b)=>b.points-a.points||((b.average??-Infinity)-(a.average??-Infinity))||a.name.localeCompare(b.name));
    const espnRank=ranked.findIndex(x=>String(x.id)===String(p.id))+1||null;
    let recent=[];
    try{
      await fetchGameLog(p,SEASON);
      const gl=gameLogCache.get(gameLogCacheKey(p,SEASON))?.rows||[];
      recent=gl.filter(g=>g?.hasStats&&Number.isFinite(Number(g.totalPoints))).slice(-5).map(g=>({week:g.week,points:Number(g.totalPoints),opponent:cleanGameLogOpponent(g.opponent)}));
    }catch(e){}
    let latestFinish=null;
    try{
      const career=await getCompleteCareer(name);
      const hist=career.find(x=>Number(x.year)<SEASON&&Number.isFinite(Number(x.rank)));
      if(hist)latestFinish={year:Number(hist.year),rank:Number(hist.rank),position:hist.position||p.position,ppg:Number.isFinite(Number(hist.ppg??hist.average))?Number(hist.ppg??hist.average):null};
    }catch(e){}
    return {
      id:String(p.id||''),name:p.name,position:p.position,team:p.team,
      espnRank,points:Number.isFinite(Number(p.points))?Number(p.points):null,
      ppg:Number.isFinite(Number(p.average))?Number(p.average):null,
      recent,latestFinish,
      headshot:playerFaceCandidates(p)[0]||'',
      teamLogo:historicalTeamLogoUrl(p.team)
    };
  },
  async renderPlayerStats(name,target){
    if(!target)return;
    target.innerHTML='<div class="espn-game-log-empty">Loading ESPN data…</div>';
    try{
      await ensureCurrentRows();
      const p=rows.find(x=>nameKey(x.name)===nameKey(name));
      if(!p){target.innerHTML='<div class="espn-game-log-empty">No ESPN data found for this player.</div>';return}
      const posRows=rows.filter(x=>x.position===p.position).sort((a,b)=>b.points-a.points||((b.average??-Infinity)-(a.average??-Infinity)));
      const rank=posRows.findIndex(x=>String(x.id)===String(p.id))+1;
      const cfg=STAT_CONFIG[p.position]||STAT_CONFIG.FLEX;
      target.innerHTML='<div class="unified-rank-grid">'+
        '<div class="unified-rank-card"><span>ESPN '+p.position+' Rank</span><b>#'+(rank||'—')+'</b></div>'+
        '<div class="unified-rank-card"><span>PPR Points</span><b>'+p.points.toFixed(1)+'</b></div>'+
        '<div class="unified-rank-card"><span>PPG</span><b>'+(p.average===null?'—':p.average.toFixed(1))+'</b></div>'+
      '</div><div class="unified-stat-grid">'+
        cfg.filter(x=>!['points','average'].includes(x.key)).map(x=>'<div class="unified-stat-item"><span>'+x.label+'</span><b>'+formatStat(p,x.key)+'</b></div>').join('')+
      '</div>';
    }catch(e){
      target.innerHTML='<div class="espn-game-log-empty espn-error">Could not load ESPN data right now.</div>';
    }
  },
  async renderSnapRates(name,target,year=null){
    await renderSnapRatesData(name,target,year);
  },
  async renderGameLog(name,target){
    if(!target)return;
    target.innerHTML='<div class="espn-game-log-empty">Loading game log…</div>';
    try{
      const p=rows.find(x=>nameKey(x.name)===nameKey(name));
      if(!p){
        if(await renderHistoricalGameLog(name,target))return;
        await this.ensureData();
      }
      const current=rows.find(x=>nameKey(x.name)===nameKey(name));
      if(!current){
        if(await renderHistoricalGameLog(name,target))return;
        target.innerHTML='<div class="espn-game-log-empty">No game log found for this player.</div>';
        return;
      }
      if(!gameLogYears.has(String(current.id)))gameLogYears.set(String(current.id),SEASON);
      const year=gameLogYears.get(String(current.id))||SEASON;
      await Promise.all([fetchGameLog(current,year),ensureGameLogFinish(current,year)]);
      target.innerHTML=gameLogHtml(current);
      bindGameLogModeButtons(target,current);
      discoverGameLogYears(current).then(()=>{
        if(gameLogYears.get(String(current.id))===year){
          const swipeX=target.querySelector('.espn-game-log-table-wrap')?.scrollLeft||0;
          target.innerHTML=gameLogHtml(current);
          const table=target.querySelector('.espn-game-log-table-wrap');if(table)table.scrollLeft=swipeX;
          bindGameLogModeButtons(target,current);
        }
      }).catch(()=>{});
    }catch(e){
      try{if(await renderHistoricalGameLog(name,target))return}catch(_){}
      target.innerHTML='<div class="espn-game-log-empty espn-error">Could not load this game log right now.</div>';
    }
  },
  async renderGameLogYear(name,year,target){
    if(!target)return;
    target.innerHTML='<div class="espn-game-log-empty">Loading '+year+' game log…</div>';
    try{
      if(Number(year)>=1999&&Number(year)<=2025){
        let hist=await getHistoricalCareer(name);
        if(hist.some(x=>Number(x.year)===Number(year))){
          hist=await hydrateHistoricalCareerYear(hist,name,Number(year));
          const row=hist.find(x=>Number(x.year)===Number(year));
          row.games=await completePointWeeks(row.games||[],Number(year),row);
          await attachGameLogSnapRates(row,Number(year),row?.games||[]);
           target.innerHTML=historicalGameLogHtml(row,hist,Number(year));
          bindHistoricalGameLog(target,row,hist,Number(year));
          return;
        }
      }
      await this.ensureData();
      const p=rows.find(x=>nameKey(x.name)===nameKey(name));
      if(!p){target.innerHTML='<div class="espn-game-log-empty">No game log found for this player.</div>';return}
      await Promise.all([fetchGameLog(p,Number(year)),ensureGameLogFinish(p,Number(year))]);
      const opts={year:Number(year),showYearSelect:false};
      target.innerHTML=gameLogHtml(p,opts);
      bindGameLogModeButtons(target,p,opts);
    }catch(e){
      target.innerHTML='<div class="espn-game-log-empty espn-error">Could not load '+year+' game log right now.</div>';
    }
  }
};
hydrateRowsFromCache();
if(rows.length){statsRows=[...rows];statsLastUpdated=lastUpdated}
renderStatFilters();
})();
