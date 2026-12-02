const names=['Sailant','Rix','THT','Tatch','Dreiniac','Exait','Fake Saint','Xibalba','Marmota Hawaiana','Siner','CameliaGamer','Futter','Jova','Joker','Xaerlan','Jugador #16'];
function initial(){return {players:names.slice(),captains:['',''],picks:[],started:false,first:0,rev:0,rubrics:['Versatilidad','Estrategia','Carisma','Skill Individual','Conocimiento General'],ratings:{},controllers:{},clock:null,groups:null,clashMode:'A'};}
function current(s){return (s.first+s.picks.length)%2;}
function available(s){return s.players.filter(n=>!s.captains.includes(n)&&!s.picks.some(p=>p.name===n));}
function teamMembers(s,i){return [s.captains[i],...s.picks.filter(p=>p.team===i).map(p=>p.name)].filter(Boolean);}
function controllerStats(s,members){return {yes:members.filter(n=>s.controllers?.[n]===true).length,no:members.filter(n=>s.controllers?.[n]===false).length,unknown:members.filter(n=>typeof s.controllers?.[n]!=='boolean').length};}
function teamStats(s,i){const members=teamMembers(s,i),rated=members.filter(n=>Array.isArray(s.ratings[n])&&s.ratings[n].length===5&&s.ratings[n].every(v=>Number.isFinite(v)&&v>=0&&v<=5)),totals=Array.from({length:5},(_,j)=>rated.reduce((sum,n)=>sum+s.ratings[n][j],0));return {count:members.length,rated:rated.length,controllers:controllerStats(s,members),totals,average:rated.length?totals.map(x=>x/rated.length):null};}
const PICK_MS=30000, RESERVE_MS=30000;
function draftComplete(s){return s.started&&available(s).length===0;}
function newClock(now,bank=[RESERVE_MS,RESERVE_MS],paused=false){return {bank:bank.slice(),startedAt:paused?null:now,elapsed:0};}
function clockInfo(s,now=Date.now()){
 const c=s.clock;if(!s.started||draftComplete(s)||!c)return null;
 const team=current(s),elapsed=Math.max(0,c.elapsed+(c.startedAt===null?0:Math.max(0,now-c.startedAt)));
 const bank=c.bank.slice();bank[team]-=Math.min(bank[team],Math.max(0,elapsed-PICK_MS));
 return {team,normal:Math.max(0,PICK_MS-elapsed),bank,paused:c.startedAt===null,expired:elapsed>=PICK_MS+c.bank[team]};
}
function newGroups(s){return {players:Object.fromEntries(s.players.map(n=>[n,{points:0,eliminated:false}])),rounds:[]};}
function upgradeState(s,now=Date.now()){
 let changed=false;if(!s.controllers||typeof s.controllers!=='object'||Array.isArray(s.controllers)){s.controllers={};changed=true;}if(!['A','B','both','off'].includes(s.clashMode)){s.clashMode='A';changed=true;}if(!Object.hasOwn(s,'clock')){s.clock=s.started&&!draftComplete(s)?newClock(now,undefined,true):null;changed=true;}
 if(!Object.hasOwn(s,'groups')){s.groups=draftComplete(s)?newGroups(s):null;changed=true;}return changed;
}
function apply(s,a,role,now=Date.now()){
 if(!a||typeof a.type!=='string')throw Error('Acción inválida.');
 if(a.type==='pick'){
  if(!s.started||!available(s).includes(a.name))throw Error('Jugador no disponible.');
  if(role!=='host'&&role!==String(current(s)))throw Error('No es tu turno.');
  if(a.rev!==s.rev)throw Error('El draft cambió. Selecciona de nuevo.');
  const t=clockInfo(s,now);if(!t)throw Error('Temporizador no disponible.');
  if(t.paused)throw Error('El draft está en pausa.');
  if(t.expired&&role!=='host')throw Error('Tiempo agotado. Espera al organizador.');
  s.picks.push({name:a.name,team:current(s)});
  s.clock=draftComplete(s)?null:newClock(now,t.bank);
  if(draftComplete(s))s.groups=newGroups(s);
 }else{
  if(role!=='host')throw Error('Solo el organizador puede hacer esto.');
  switch(a.type){
   case 'clashMode': {if(!['A','B','both','off'].includes(a.mode))throw Error('Animación inválida.');s.clashMode=a.mode;break;}
   case 'rubrics': {if(s.started)throw Error('El draft ya comenzó.');if(!Array.isArray(a.labels)||a.labels.length!==5||a.labels.some(x=>typeof x!=='string'||!x.trim()||x.length>30))throw Error('Escribe cinco nombres válidos.');s.rubrics=a.labels.map(x=>x.trim());break;}
   case 'controller': {
    if(s.started)throw Error('El draft ya comenzó.');
    if(!s.players.includes(a.name)||Object.hasOwn(Object.prototype,a.name)||![true,false,null].includes(a.value))throw Error('Disponibilidad de mando inválida.');
    if(a.value===null)delete s.controllers[a.name];else s.controllers[a.name]=a.value;
    break;
   }
   case 'restoreRatings': {
    if(s.started)throw Error('Solo se pueden restaurar habilidades antes del draft.');
    if(a.rev!==s.rev)throw Error('El estado cambió. Revisa el respaldo e intenta nuevamente.');
    if(!Array.isArray(a.rubrics)||a.rubrics.length!==5||!a.rubrics.every((v,i)=>v===s.rubrics[i]))throw Error('Las cinco rúbricas del respaldo deben coincidir en nombre y orden.');
    if(!a.ratings||typeof a.ratings!=='object'||Array.isArray(a.ratings))throw Error('Respaldo inválido.');
    const entries=Object.entries(a.ratings);
    if(entries.length>16||entries.some(([n,v])=>!s.players.includes(n)||Object.hasOwn(Object.prototype,n)||!Array.isArray(v)||v.length!==5||v.some(x=>!Number.isInteger(x)||x<0||x>5)||v.reduce((a,b)=>a+b,0)!==16))throw Error('El respaldo debe contener jugadores actuales y cinco valores de 0 a 5 que sumen 16 por jugador.');
    const controls=a.controllers===undefined?{}:a.controllers;
    if(!controls||typeof controls!=='object'||Array.isArray(controls))throw Error('Respaldo de mandos inválido.');
    const controlEntries=Object.entries(controls);
    if(controlEntries.length>16||controlEntries.some(([n,v])=>!s.players.includes(n)||Object.hasOwn(Object.prototype,n)||typeof v!=='boolean')||(!entries.length&&!controlEntries.length))throw Error('Respaldo de mandos inválido o vacío.');
    for(const [name,values] of entries)s.ratings[name]=values.slice();
    for(const [name,value] of controlEntries)s.controllers[name]=value;
    break;
   }
   case 'rating': {if(s.started)throw Error('El draft ya comenzó.');if(!s.players.includes(a.name)||!Array.isArray(a.values)||a.values.length!==5||a.values.some(x=>!Number.isInteger(x)||x<0||x>5)||a.values.reduce((x,y)=>x+y,0)!==16)throw Error('Se requieren cinco valores de 0 a 5 que sumen 16.');s.ratings[a.name]=a.values.slice();break;}
   case 'start': if(s.players.length!==16)throw Error('Se necesitan exactamente 16 jugadores.'); if(s.started||!s.players.includes(a.captains?.[0])||!s.players.includes(a.captains?.[1])||a.captains[0]===a.captains[1])throw Error('Elige dos capitanes diferentes.'); s.captains=a.captains.slice(0,2);s.first=a.first===1?1:0;s.started=true;s.picks=[];s.groups=null;s.clock=newClock(now);break;
   case 'rename': {if(s.started)throw Error('El draft ya comenzó.');const n=String(a.name||'').trim(),i=s.players.indexOf(a.oldName);if(i<0||!n||Object.hasOwn(Object.prototype,n)||n.length>35||s.players.some((p,j)=>j!==i&&p.toLowerCase()===n.toLowerCase()))throw Error('Nombre inválido o repetido.');s.players[i]=n;if(s.ratings[a.oldName]){s.ratings[n]=s.ratings[a.oldName];delete s.ratings[a.oldName];}if(Object.hasOwn(s.controllers,a.oldName)){s.controllers[n]=s.controllers[a.oldName];delete s.controllers[a.oldName];}break;}
   case 'add': {if(s.started)throw Error('El draft ya comenzó.');const n=String(a.name||'').trim();if(!n||Object.hasOwn(Object.prototype,n)||n.length>35||s.players.some(p=>p.toLowerCase()===n.toLowerCase())||s.players.length>=16)throw Error('Nombre inválido o repetido.');s.players.push(n);break;}
   case 'remove': if(s.started)throw Error('El draft ya comenzó.');s.players=s.players.filter(n=>n!==a.name);delete s.ratings[a.name];delete s.controllers[a.name];break;
   case 'pause': {const t=clockInfo(s,now);if(!t||t.paused||t.expired)throw Error('No se puede pausar este turno.');s.clock.elapsed+=Math.max(0,now-s.clock.startedAt);s.clock.startedAt=null;break;}
   case 'resume': {const t=clockInfo(s,now);if(!t||!t.paused)throw Error('No hay un turno en pausa.');s.clock.startedAt=now;break;}
   case 'undo': {if(draftComplete(s))throw Error('El draft finalizó.');if(!s.picks.length)throw Error('No hay picks para deshacer.');const t=clockInfo(s,now);s.picks.pop();s.clock=newClock(now,t.bank,true);break;}
   case 'groupPlayer': {if(!draftComplete(s)||!s.groups||!s.players.includes(a.name)||!Number.isInteger(a.points)||a.points<0||a.points>100000||typeof a.eliminated!=='boolean')throw Error('Datos de jugador inválidos.');s.groups.players[a.name]={points:a.points,eliminated:a.eliminated};break;}
   case 'groupRound': {if(!draftComplete(s)||!s.groups)throw Error('La fase de grupos no ha comenzado.');const title=String(a.title||'').trim();if(!title||title.length>80||!['blue','red','draw','pending'].includes(a.winner))throw Error('Nombre de ronda o resultado inválido.');const r={title,winner:a.winner};if(a.index===undefined){if(s.groups.rounds.length>=100)throw Error('Máximo 100 rondas.');s.groups.rounds.push(r);}else{if(!Number.isInteger(a.index)||a.index<0||a.index>=s.groups.rounds.length)throw Error('Ronda inválida.');s.groups.rounds[a.index]=r;}break;}
   case 'removeRound': {if(!draftComplete(s)||!s.groups||!Number.isInteger(a.index)||a.index<0||a.index>=s.groups.rounds.length)throw Error('Ronda inválida.');s.groups.rounds.splice(a.index,1);break;}
   case 'reset': s.started=false;s.picks=[];s.captains=['',''];s.clock=null;s.groups=null;break;
   default:throw Error('Acción inválida.');
  }
 }
 s.rev++;return s;
}
if(typeof module!=='undefined')module.exports={initial,current,available,teamMembers,teamStats,controllerStats,apply,clockInfo,draftComplete,upgradeState};
