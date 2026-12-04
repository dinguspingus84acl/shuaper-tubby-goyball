/* 2027 position rankings sourced from Ranks ROS(5).xlsx on 2026-12-03. */
(()=>{
'use strict';

const ranks2027={"QB":["Josh Allen","Joe Burrow","Drake Maye","Lamar Jackson","Brock Purdy","Trevor Lawrence","Dak Prescott","Caleb Williams","Jayden Daniels","C.J. Stroud","Jared Goff","Jordan Love","Patrick Mahomes","Cam Ward","Jaxson Dart","Jalen Hurts","Matthew Stafford","Tyler Shough","Bryce Young","Fernando Mendoza","Bo Nix","Justin Herbert","Baker Mayfield","Kyler Murray","Sam Darnold","Malik Willis","Michael Penix","Tua Tagovailoa","Deshaun Watson","Geno Smith","Kirk Cousins","Shedeur Sanders","J.J. McCarthy","Jacoby Brissett","Daniel Jones","Aaron Rodgers"],"RB":["Jahmyr Gibbs","Bijan Robinson","Kenneth Walker","Christian McCaffrey","James Cook","Bucky Irving","Chuba Hubbard","Jonathan Taylor","Javonte Williams","Ashton Jeanty","Bhayshul Tuten","De'Von Achane","Jonah Coleman","D'Andre Swift","Derrick Henry","Omarion Hampton","Jeremiyah Love","Kyren Williams","Blake Corum","Josh Jacobs","Saquon Barkley","Chase Brown","Breece Hall","Travis Etienne","Tony Pollard","Jaylen Warren","Cam Skattebo","David Montgomery","TreVeyon Henderson","Quinshon Judkins","Rhamondre Stevenson","Zach Charbonnet","Kyle Monangai","Jacory Croskey-Merritt","Jadarian Price","Rico Dowdle","Jordan Mason","Jonathon Brooks","Kenny Gainwell","Rachaad White","Rj Harvey","JK Dobbins","Aaron Jones","Chris Rodriguez","Keaton Mitchell","Tyjae Spears","Woody Marks","Dylan Sampson","George Holani","Tyler Allgeier","Brian Robinson","Ray Davis","Isiah Pacheco","Tank Bigsby","Emmett Johnson","Jaydon Blue","Kaelon Black","Braelon Allen","Alvin Kamara","MarShawn Lloyd","Samaje Perine","Mike Washington","Seth McGowan","Brashard Smith","Nicholas Singleton","Kaytron Allen","Jordan James","James Conner","Jaylen Wright","Ollie Gordon","Trevor Etienne","Will Shipley","Tyrone Tracy","Justice Hill","DJ Giddens","Isaiah Davis","Sean Tucker","Ty Johnson","Emari Demercado","Emanuel Wilson","Tahj Brooks","Najee Harris","Adam Randall","Demond Claiborne","Lequint Allen","Kimani Vidal","Chris Brooks","Malik Davis","Devin Singletary","Tyler Badie","Jawhar Jordan","Kene Nwangwu","Kendre Miller","Isaac Guerendo","Kaleb Johnson","Phil Mafah","Elijah Mitchell","Jaleel McLaughlin","A.J. Dillon","Khalil Herbert","Devin Neal","Jerome Ford","Damien Martinez","Trey Benson","Eli Heidenreich","Dameon Pierce","Sincere McCormick","Jam Miller","Roschon Johnson","Jarquez Hunter"],"WR":["Jaxon Smith-Njigba","CeeDee Lamb","Puka Nacua","Amon-Ra St. Brown","Ja'Marr Chase","Zay Flowers","Malik Nabers","Drake London","Chris Olave","Justin Jefferson","Matthew Golden","DeVonta Smith","Tee Higgins","Christian Watson","Parker Washington","George Pickens","Carnell Tate","Luther Burden","Nico Collins","DJ Moore","Jaylen Waddle","Garrett Wilson","Tetairoa McMillan","Ladd McConkey","Rome Odunze","Emeka Egbuka","A.J. Brown","Michael Wilson","Jameson Williams","Davante Adams","Rashee Rice","Mike Evans","Terry McLaurin","KC Concepcion","Josh Downs","Jalen Coker","Jordyn Tyson","Denzel Boston","Alec Pierce","Stefon Diggs","DK Metcalf","Makai Lemon","Michael Pittman","Chris Godwin","Quentin Johnston","Marvin Harrison","Wan'Dale Robinson","Brian Thomas","Courtland Sutton","Romeo Doubs","Deebo Samuel","Adonai Mitchell","Caleb Douglas","Jordan Addison","Jayden Reed","De’Zhaun Stribling","Rashid Shaheed","Xavier Worthy","Jalen McMillan","Khalil Shakir","Jalen Nailor","Tre Tucker","Jakobi Meyers","Zachariah Branch","Dontayvion Wicks","Rashod Bateman","Malik Washington","Jauan Jennings","Jaylin Noel","Cyrus Allen","Calvin Ridley","Keon Coleman","Cooper Kupp","Tre Harris","Keenan Allen","Bryce Lance","Jalen Tolbert","Ja’Kobi Lane","Ryan Flournoy","Darnell Mooney","Demario Douglas","Kayshon Boutte","Germie Bernard","Travis Hunter","Chris Bell","Omar Cooper","Isaac TeSlaa","Xavier Legette","Kevin Coleman","Tory Horton","Pat Bryant","Jack Bech","Jerry Jeudy","Darius Slayton","Elijah Sarratt","Dyami Brown","Ted Hurst","Antonio Williams","Tyquan Thornton","Tank Dell","Treylon Burks","Malachi Fields","Savion Williams","Troy Franklin","Kyle Williams","Xavier Restrepo","Christian Kirk","Elic Ayomanor","Marquise Brown","Jordan Whittington","Nick Westbrook-Ikhine","Calvin Austin","Tutu Atwell","Joshua Palmer","Marvin Mims","Elijah Moore","Cedric Tillman","Skyler Bell","Brenen Thompson","Zavion Thomas","Deion Burks","Aaron Anderson","Ray-Ray McCloud","Don’t'e Thornton","Andrei Iosivas","Jonathan Mingo","Roman Wilson","Jalen Royals","Colbie Young","Devaughn Vele","Jahan Dotson"],"TE":["Brock Bowers","Trey McBride","Colston Loveland","Isaiah Likely","George Kittle","Tyler Warren","Harold Fannin","Tucker Kraft","Sam LaPorta","Kyle Pitts","Terrance Ferguson","Dalton Kincaid","Dallas Goedert","Mark Andrews","Travis Kelce","Chig Okonkwo","Greg Dulcich","Dalton Schultz","Juwan Johnson","Hunter Henry","AJ Barner","Jake Ferguson","T.J. Hockenson","Kenyon Sadiq","Brenton Strange","Gunnar Helm","Darren Waller","Pat Freiermuth","Michael Mayer","David Njoku","Evan Engram","Mike Gesicki","Cade Otton","Oronde Gadsden","Dawson Knox","Ja'Tavion Sanders","Elijah Arroyo","Darnell Washington","Erick All Jr.","Eli Stowers","Mason Taylor","Theo Johnson","Max Klare","Justin Joly","Oscar Delp","Jack Endries","Eli Raridon","Nate Boerkircher","Michael Trigg","Noah Fant","Noah Gray","Tyler Conklin","Tyler Higbee"]};

const aliases={
  michaelpenix:'michaelpenixjr',
  marvinharrison:'marvinharrisonjr',
  brianthomas:'brianthomasjr',
  olliegordon:'olliegordonii',
  kennethwalker:'kennethwalkeriii',
  erickalljr:'erickall',
  chigokonkwo:'chigoziemokonkwo'
};

const baseList=list;

function rowsFor2027(pos){
  const names=ranks2027[pos]||[];
  const base=players.filter(p=>p.position===pos);
  const byName=new Map(base.map(p=>[N(p.name),p]));
  return names.map((name,i)=>{
    const raw=N(name);
    const key=aliases[raw]||raw;
    const p=byName.get(key)||byName.get(raw);
    return p
      ? {...p,positionRank:i+1}
      : {id:`rank-2027-${pos.toLowerCase()}-${i+1}-${raw}`,name,team:'—',position:pos,positionRank:i+1,additionalStats:{rankingYear:2027}};
  });
}

list=function(){
  if(positionView==='2027' && ranks2027[position]) return rowsFor2027(position);
  return baseList();
};

const toggle=document.getElementById('positionToggle');
if(!toggle) return;

let button=toggle.querySelector('[data-posview="2027"]');
if(!button){
  button=document.createElement('button');
  button.type='button';
  button.dataset.posview='2027';
  button.textContent='2027';
  const dynasty=toggle.querySelector('[data-posview="DYNASTY"]');
  if(dynasty) toggle.insertBefore(button,dynasty);
  else toggle.appendChild(button);
}

function sync(){
  const eligible=['QB','RB','WR','TE'].includes(position);
  button.hidden=!eligible;
  if(eligible){toggle.hidden=false;button.style.setProperty('display','inline-flex','important');}else{button.style.removeProperty('display');}
  button.classList.toggle('active',eligible && positionView==='2027');
}

button.addEventListener('click',e=>{
  e.preventDefault();
  e.stopPropagation();
  if(!['QB','RB','WR','TE'].includes(position)) return;
  positionView='2027';
  toggle.querySelectorAll('[data-posview]').forEach(b=>b.classList.toggle('active',b===button));
  render();
  sync();
});

document.querySelector('.positions')?.addEventListener('click',()=>{
  requestAnimationFrame(()=>{
    if(positionView==='2027' && !['QB','RB','WR','TE'].includes(position)){
      positionView='ROS';
      toggle.querySelectorAll('[data-posview]').forEach(b=>b.classList.toggle('active',b.dataset.posview==='ROS'));
      render();
    }
    sync();
  });
},true);

toggle.addEventListener('click',()=>requestAnimationFrame(sync),true);
const previousRender=render;
render=function(){if(positionView==='2027'&&!['QB','RB','WR','TE'].includes(position)){positionView='ROS';toggle.querySelectorAll('[data-posview]').forEach(b=>b.classList.toggle('active',b.dataset.posview==='ROS'));}const result=previousRender.apply(this,arguments);sync();return result;};
window.addEventListener('pageshow',sync);
window.addEventListener('load',sync);
sync();
})();