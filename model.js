const names=['Sailant','Rix','THT','Tatch','Dreiniac','Exait','Fake Saint','Xibalba','Marmota Hawaiana','Siner','CameliaGamer','Futter','Jova','Joker','Xaerlan','Jugador #16'];
function initial(){return {players:names.slice(),captains:['',''],picks:[],started:false,first:0,rev:0,rubrics:['Versatilidad','Estrategia','Carisma','Skill Individual','Conocimiento General'],ratings:{}};}
function current(s){return (s.first+s.picks.length)%2;}
function available(s){return s.players.filter(n=>!s.captains.includes(n)&&!s.picks.some(p=>p.name===n));}
function teamMembers(s,i){return [s.captains[i],...s.picks.filter(p=>p.team===i).map(p=>p.name)].filter(Boolean);}
function teamStats(s,i){const members=teamMembers(s,i),rated=members.filter(n=>Array.isArray(s.ratings[n])),totals=Array.from({length:5},(_,j)=>rated.reduce((sum,n)=>sum+s.ratings[n][j],0));return {count:members.length,rated:rated.length,totals,average:rated.length?totals.map(x=>x/rated.length):null};}
function apply(s,a,role){
 if(!a||typeof a.type!=='string')throw Error('Acción inválida.');
 if(a.type==='pick'){
  if(!s.started||!available(s).includes(a.name))throw Error('Jugador no disponible.');
  if(role!=='host'&&role!==String(current(s)))throw Error('No es tu turno.');
  if(a.rev!==s.rev)throw Error('El draft cambió. Selecciona de nuevo.');
  s.picks.push({name:a.name,team:current(s)});
 }else{
  if(role!=='host')throw Error('Solo el organizador puede hacer esto.');
  switch(a.type){
   case 'rubrics': {if(s.started)throw Error('El draft ya comenzó.');if(!Array.isArray(a.labels)||a.labels.length!==5||a.labels.some(x=>typeof x!=='string'||!x.trim()||x.length>30))throw Error('Escribe cinco nombres válidos.');s.rubrics=a.labels.map(x=>x.trim());break;}
   case 'rating': {if(s.started)throw Error('El draft ya comenzó.');if(!s.players.includes(a.name)||!Array.isArray(a.values)||a.values.length!==5||a.values.some(x=>!Number.isInteger(x)||x<0||x>5)||a.values.reduce((x,y)=>x+y,0)!==17)throw Error('Se requieren cinco valores de 0 a 5 que sumen 17.');s.ratings[a.name]=a.values.slice();break;}
   case 'start': if(s.players.length!==16)throw Error('Se necesitan exactamente 16 jugadores.'); if(s.started||!s.players.includes(a.captains?.[0])||!s.players.includes(a.captains?.[1])||a.captains[0]===a.captains[1])throw Error('Elige dos capitanes diferentes.'); s.captains=a.captains.slice(0,2);s.first=a.first===1?1:0;s.started=true;s.picks=[];break;
   case 'rename': {if(s.started)throw Error('El draft ya comenzó.');const n=String(a.name||'').trim(),i=s.players.indexOf(a.oldName);if(i<0||!n||Object.hasOwn(Object.prototype,n)||n.length>35||s.players.some((p,j)=>j!==i&&p.toLowerCase()===n.toLowerCase()))throw Error('Nombre inválido o repetido.');s.players[i]=n;if(s.ratings[a.oldName]){s.ratings[n]=s.ratings[a.oldName];delete s.ratings[a.oldName];}break;}
   case 'add': {if(s.started)throw Error('El draft ya comenzó.');const n=String(a.name||'').trim();if(!n||Object.hasOwn(Object.prototype,n)||n.length>35||s.players.some(p=>p.toLowerCase()===n.toLowerCase())||s.players.length>=16)throw Error('Nombre inválido o repetido.');s.players.push(n);break;}
   case 'remove': if(s.started)throw Error('El draft ya comenzó.');s.players=s.players.filter(n=>n!==a.name);delete s.ratings[a.name];break;
   case 'undo': if(!s.picks.length)throw Error('No hay picks para deshacer.');s.picks.pop();break;
   case 'reset': s.started=false;s.picks=[];s.captains=['',''];break;
   default:throw Error('Acción inválida.');
  }
 }
 s.rev++;return s;
}
if(typeof module!=='undefined')module.exports={initial,current,available,teamMembers,teamStats,apply};
