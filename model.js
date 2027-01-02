const names=['Sailant','Rix','THT','Tatch','Dreiniac','Exait','Fake Saint','Xibalba','Marmota Hawaiana','Siner','CameliaGamer','Futter','Jova','Joker','Xaerlan','Johnzx','Geris','Boo'];

const CATALOG_PHASES=['groups','survival','salvation','top4','final'];
const CATALOG_DEFAULTS=Object.freeze([
 {id:'fall-guys',name:'Fall Guys',size:4,duel:[],ffa:16,phases:[],seed:true},
 {id:'duck-game',name:'Duck Game',size:4,duel:[2,3,4],ffa:8,phases:['groups','survival','alliances']},
 {id:'shellshock-live',name:'ShellShock Live',size:4,duel:[2,3,4],ffa:8,phases:['groups','survival','alliances']},
 {id:'jackbox-spin-the-wheel',name:'Jackbox · The Wheel of Enormous Proportions',categories:['Trivia','Azar'],size:2,duel:[],ffa:8,phases:['groups','survival']},
 {id:'trivia-murder-party-2',name:'Trivia Murder Party 2',size:2,duel:[],ffa:8,phases:['groups','survival']},
 {id:'age-of-empires-ii',name:'Age of Empires II',size:4,duel:[1,2,3,4],ffa:0,phases:['groups','survival','alliances']},
 {id:'wargroove',name:'Wargroove',categories:['Estrategia','Táctica por turnos'],size:2,duel:[1,2],ffa:4,multi:[],phases:['groups','survival','alliances','top4'],explicitPhases:true,salvationConfigured:true},
 {id:'quixort',name:'Quixort',size:4,duel:[2,3,4],ffa:0,phases:['groups','survival']},
 {id:'brawlhalla',name:'Brawlhalla',size:2,duel:[1,2],ffa:4,phases:['groups','survival','alliances']},
 {id:'towerfall-ascension',name:'TowerFall Ascension',size:2,duel:[2],ffa:4,phases:['alliances']},
 {id:'ultimate-chicken-horse',name:'Ultimate Chicken Horse',size:1,duel:[],ffa:4,phases:['groups','survival']},
 {id:'speedrunners',name:'SpeedRunners',size:1,duel:[],ffa:4,phases:['groups','survival']},
 {id:'osu',name:'osu!',size:4,duel:[],ffa:16,phases:['groups','survival']},
 {id:'bombparty',name:'BombParty',size:4,duel:[],ffa:16,phases:['groups','survival']},
 {id:'skribbl-io',name:'skribbl.io',size:4,duel:[],ffa:20,phases:['groups','survival']},
 {id:'pico-park',name:'PICO PARK 2',size:2,duel:[],ffa:8,phases:['groups','survival']},
 {id:'serpientes-y-escaleras',name:'Serpientes y Escaleras',size:1,duel:[],ffa:4,phases:['groups','survival']},
 {id:'meccha-chameleon',name:'MECCHA CHAMELEON',size:2,duel:[2,3,4],ffa:10,phases:['groups','survival']},
 {id:'overcooked',name:'Overcooked',size:2,duel:[2],ffa:0,phases:['groups']},
 {id:'tetris-online',name:'Tetris Online',size:4,duel:[2,3,4],ffa:0,phases:['groups','survival'],review:true},
 {id:'liars-dice',name:"Liar's Dice",size:2,duel:[],ffa:0,phases:['groups','survival'],review:true},
 {id:'overthrow',name:'Overthrow (Dota 2)',size:2,duel:[],ffa:0,phases:['groups','survival'],review:true},
 {id:'move-or-die',name:'Move or Die',size:1,duel:[],ffa:0,phases:['groups','survival','alliances'],review:true},
 {id:'hidden-in-plain-sight',name:'Hidden in Plain Sight',size:2,duel:[],ffa:0,multi:[],phases:[],review:true,controllerOnly:true},
 {id:'pummel-party',name:'Pummel Party',size:2,duel:[],ffa:0,multi:[],phases:[],review:true},
 {id:'pubg',name:'PUBG',size:4,duel:[],multi:[1,2,3,4].map(size=>({teams:4,size})),ffa:16,phases:['groups','salvation'],explicitPhases:true,salvationConfigured:true},
 {id:'cs2',name:'Counter-Strike 2',size:4,duel:[1],ffa:0,phases:['top4'],review:false},
 {id:'final-chess',name:'Ajedrez',categories:['Estrategia','Mesa'],size:1,duel:[1],ffa:0,multi:[],phases:['final'],review:false,explicitPhases:true},
 {id:'final-billar',name:'Billar',categories:['Mesa'],size:1,duel:[1],ffa:0,multi:[],phases:['final'],review:false,explicitPhases:true},
 {id:'final-backgammon',name:'Backgammon',categories:['Estrategia','Mesa'],size:1,duel:[1],ffa:0,multi:[],phases:['final'],review:false,explicitPhases:true},
 {id:'final-english-checkers',name:'Damas inglesas',categories:['Estrategia','Mesa'],size:1,duel:[1],ffa:0,multi:[],phases:['final'],review:false,explicitPhases:true},
 {id:'final-chinese-checkers',name:'Damas chinas',categories:['Estrategia','Mesa'],size:1,duel:[1],ffa:0,multi:[],phases:['final'],review:false,explicitPhases:true},
 {id:'final-smash-melee',name:'Super Smash Bros. Melee',categories:['Lucha'],size:1,duel:[1],ffa:0,multi:[],phases:['final'],review:false,explicitPhases:true},
 {id:'final-mortal-kombat',name:'Mortal Kombat',categories:['Lucha'],size:1,duel:[1],ffa:0,multi:[],phases:['final'],review:false,explicitPhases:true}
]);
const GAME_CATALOG=CATALOG_DEFAULTS;
const FINAL_EXCLUSIVE_NAMES=new Set(['ajedrez','billar','backgammon','damas inglesas','damas chinas','super smash bros. melee','mortal kombat']);
function finalExclusiveKey(name){const key=betaKey(name);if(key==='backgamon')return 'backgammon';if(/^(super )?smash bros\.? melee$/.test(key))return 'super smash bros. melee';return key;}
// A saved schedule remains authoritative once the first draw has been made.
function threeFFAFormat(s){
 const n=s?.players?activePlayers(s).length:0;
 return teamCount(s)===4&&n>=13&&n<=16;
}
function threeGroupFFAs(s){
 if(!threeFFAFormat(s))return false;
 return !s.groups||s.groups.schedule?.filter(x=>x.mode==='ffa'&&!x.tie).length===3;
}
const GROUP_FFA_CAPS={'tetris-online':8,'liars-dice':8,'move-or-die':4,overthrow:8,'pummel-party':8,'hidden-in-plain-sight':4};
function catalogGames(s){
 const full=threeGroupFFAs(s);
 const custom=Array.isArray(s?.customCatalog)?s.customCatalog:[];
 const customNames=new Set(custom.filter(g=>!s?.removedGames?.includes(g.id)).map(g=>finalExclusiveKey(g.name)));
 // Keep an organizer's existing copy when a game joins the built-in catalog.
 const useCustom=g=>customNames.has(finalExclusiveKey(g.name))&&
  (g.id==='pummel-party'||g.id==='hidden-in-plain-sight'||FINAL_EXCLUSIVE_NAMES.has(finalExclusiveKey(g.name)));
 return [...CATALOG_DEFAULTS.filter(g=>!useCustom(g)),...custom].filter(g=>!s?.removedGames?.includes(g.id)).map(base=>{
  const game={...base,...s?.catalogRules?.[base.id]};
  // Use the tested formats only for unconfigured defaults. Keep explicit room rules.
  if(full&&!s.catalogRules?.[base.id]&&base.review&&Object.hasOwn(GROUP_FFA_CAPS,base.id)){
   Object.assign(game,{review:false,ffa:GROUP_FFA_CAPS[base.id],phases:['groups','survival','top4']});
  }
  if(full&&base.id==='quixort')game.duel=game.duel.filter(k=>k===2||k===3);
  if(FINAL_EXCLUSIVE_NAMES.has(finalExclusiveKey(base.name)))return {...game,phases:['final'],duel:[1],ffa:0,multi:[],size:1,review:false,explicitPhases:true,reserve:null};
  // Preserve effective eligibility for older catalogs, including implicit Top 4 access.
  if(game.reserve)game.phases=[game.reserve];
  else if(!game.explicitPhases&&!game.seed&&game.ffa>=4&&!game.phases.includes('final')){
   game.phases=[...game.phases,'top4'];
  }
  if(!game.reserve&&game.ffa>=6&&game.phases.includes('survival')&&!s?.catalogRules?.[base.id]?.salvationConfigured)game.phases=[...new Set([...game.phases,'salvation'])];
  return game;
 });
}
function gameById(id,s){return catalogGames(s).find(g=>g.id===id);}
// Verified PC player limits. A catalog override can restrict these titles, but cannot create more player slots.
const VERIFIED_GAME_CAPS=Object.freeze({'speedrunners':4,'duck-game':8,'shellshock-live':8,'hidden-in-plain-sight':8});
function hardGameCap(id){return VERIFIED_GAME_CAPS[id]??16;}
function inferredGameMax(g){
 if(g?.id==='hidden-in-plain-sight'&&!g.ffa&&!g.duel?.length&&!g.multi?.length)return hardGameCap(g.id);
 return Math.min(hardGameCap(g?.id),Math.max(2,g?.ffa||0,...(g?.duel||[]).map(size=>2*size),...(g?.multi||[]).map(x=>x.teams*x.size)));}
// An explicitly configured total is a hard ceiling, not a minimum implied by checked formats.
function gameRule(s,id,g=gameById(id,s)){const rule=s.gameRules?.[id];return {roulette:rule?.roulette!==false,once:true,maxPlayers:Math.min(hardGameCap(id),rule?.maxPlayers??inferredGameMax(g)),maxKeyboard:rule?.maxKeyboard??16,maxKeyboardPerTeam:rule?.maxKeyboardPerTeam??16,controllerOnly:(rule?.controllerOnly??g?.controllerOnly)===true};}
function withoutInputLimits(rule){
 return {...rule,controllerOnly:false,maxKeyboard:16,maxKeyboardPerTeam:16};
}
function inputsFit(s,rule,rosters,size){
 let total=0;
 for(const roster of rosters){
  const pads=roster.filter(n=>s.controllers[n]===true).length;
  const keys=Math.max(0,size-pads);
  if((keys&&rule.controllerOnly)||keys>rule.maxKeyboardPerTeam)return false;
  total+=keys;
 }
 return total<=rule.maxKeyboard;
}
function perTeamGameCap(rule,count){return count>0?Math.floor(rule.maxPlayers/count):0;}
function gameDrawKey(name){return finalTitleKey(name);}
function recordGameDraw(s,g){if(!g?.id&&!g?.name)return;const seen=s.drawnGames||(s.drawnGames=[]);if(!seen.some(x=>x.id===g.id||gameDrawKey(x.name)&&gameDrawKey(x.name)===gameDrawKey(g.name)))seen.push({id:g.id||null,name:g.name||''});}
function catalogUsed(s,g){const key=betaKey(g.name);return g.seed||(s.drawnGames||[]).some(x=>x.id===g.id||gameDrawKey(x.name)&&gameDrawKey(x.name)===gameDrawKey(g.name))||[...(s.later?.finale?.rounds||[]),...(s.later?.finale?.ties||[]),...(s.later?.finale?.picks||[])].some(r=>r.id===g.id)||(s.groups?.rounds||[]).some(r=>!r.cancelled&&(r.gameId===g.id||betaKey(r.title)===key))||(s.later?.history||[]).some(r=>r.gameId===g.id||betaKey(r.game)===key)||s.later?.pendingRound?.gameId===g.id||betaKey(s.later?.pendingRound?.game)===key;}
function gameUsed(s,id){const g=gameById(id,s);return !!g&&catalogUsed(s,g);}
function catalogPhase(g,phase){return !g.seed&&!g.review&&(g.phases.includes(phase)||phase==='shortPairs'&&(g.phases.includes('groups')||g.phases.includes('alliances'))&&g.duel.includes(2));}
function catalogMode(g,mode,count,size){return mode==='duel'?count===2&&g.duel.includes(size):mode==='multi'?(g.multi||[]).some(x=>x.teams===count&&x.size===size):mode==='ffa'&&count*size>=2&&count*size<=g.ffa;}
function salvationCapacity(count){
 if(count===12)return 6;
 if(count===13)return 7;
 return Math.min(8,Math.max(6,count-2));
}
function reserveRequirements(s){
 const phase=s.later?.phase;if(teamCount(s)!==4||phase==='alliances'&&!s.later.short)return [];
 if(phase==='final'){
  const t=s.later,f=finalState(t),remaining=Math.max(0,topFourRounds(t)-f.rounds.length),tied=remaining?null:finalTable(t,f).tied;
  if(!remaining&&!tied)return [];
  const duel=tied?.length===2;
  return [{key:'top4',label:duel?'Desempate 1 vs 1':'Top 4',phase:'top4',mode:duel?null:'ffa',teams:tied?.length||4,size:1,count:remaining||1}];
 }
 const n=activePlayers(s).length;
 if(n>=8&&n<=10){
  const pending=Math.max(0,5-(s.later?.history||[]).filter(r=>r.stage==='salvation').length);
  return [{key:'salvation',label:'FFA de salvación',phase:'salvation',mode:'ffa',teams:s.later?.remaining?.length||salvationCapacity(n),size:1,count:pending},
   {key:'alliances',label:'Alianzas 2v2',phase:'shortPairs',mode:'duel',teams:2,size:2,count:Math.max(0,4-(s.later?.history||[]).filter(r=>r.stage==='alliances').length)},
   {key:'top4',label:'Top 4',phase:'top4',mode:'ffa',teams:4,size:1,count:TOP_FOUR_ROUNDS}];
 }
 if(phase==='salvation'&&!s.later.short)return [
  {key:'salvation',label:'FFA de salvación',phase:'salvation',mode:'ffa',teams:s.later.remaining.length,size:1,count:4-salvationPlayed(s.later)},
  {key:'top4',label:'Top 4',phase:'top4',mode:'ffa',teams:4,size:1,count:TOP_FOUR_ROUNDS}
 ];
 const cfg=s.catalogReserve||{},live=phase==='survival',t=s.later;
 const rescue=n===15&&(!phase&&(activeTeams(s).length===4||!!s.groups?.rescue)||phase==='rescue'&&!t.pendingRound);
 // Each normal match consumes two lives. Play stops at the first elimination.
 const count=live?(t.tie?.length?0:Math.min(...t.teams.map((x,i)=>t.teams.reduce((a,y,j)=>a+(i===j?0:y.lives),0)-1),Math.floor(t.teams.reduce((sum,x)=>sum+x.lives-1,0)/2)+1)):Math.max(0,(cfg.survival??6)-1);
 const ffa=live?0:Math.min(count,cfg.survivalFFA??0);
 const cap=live?Math.max(...t.teams.map((x,i)=>t.teams.reduce((a,y,j)=>a+(i===j?0:y.members.length),0))):salvationCapacity(n);
 return [
  {key:'salvation',label:'FFA de salvación',phase:'salvation',mode:'ffa',teams:cap,size:1,count:Math.max(4,cfg.pairs??4)},
  {key:'top4',label:'Top 4',phase:'top4',mode:'ffa',teams:4,size:1,count:TOP_FOUR_ROUNDS},
  {key:'rescue',label:'FFA de rescate',phase:'groups',mode:'ffa',teams:4,size:1,count:rescue?1:0},
  {key:'survivalFFA',label:'Supervivencia · FFA',phase:'survival',mode:'ffa',teams:3,size:cfg.ffaSize??1,count:ffa},
  {key:'survival',label:'Supervivencia · tres equipos',phase:'survival',count:count-ffa},
  {key:'survivalTie',label:'Muerte súbita',phase:'survival',teams:2,count:live&&!t.tie.length&&count===1&&t.teams.filter(x=>x.lives===1).length<2?0:live||cfg.survival!==0?1:0}
 ].filter(x=>x.count>0);
}
function reserveFits(s,g,slot){
 if(slot.phase==='top4'&&slot.teams===2)return !topFourExclusion(s,g,2);
 // Rescue and tie-break rounds are not regular four-team group slots.
 if(g.id==='pubg'&&!(slot.phase==='groups'&&slot.key==='next-ffa'&&slot.teams===4||slot.phase==='salvation'&&[6,7,8].includes(slot.teams)))return false;
 // A controller declaration never changes how many games a phase can cover.
 const rule=gameRule(s,g.id,g);
 if(!catalogPhase(g,slot.phase)||!rule.roulette)return false;
 const fits=(mode,n,k)=>catalogMode(g,mode,n,k)&&n*k<=rule.maxPlayers;
 if(slot.key!=='rescue'&&slot.phase==='groups'&&slot.mode==='ffa'&&slot.teams===4)return fits('ffa',4,slot.size)||fits('multi',4,slot.size);
 if(slot.mode)return fits(slot.mode,slot.teams,slot.size);
 if(slot.key==='survival'&&s.later?.phase==='survival')return rouletteSpecs(s.later).some(spec=>betaGameFits(s,g,spec));
 const n=slot.key==='survivalTie'?2:3;
 return [1,2,3,4].some(k=>fits('ffa',n,k)||fits(n===2?'duel':'multi',n,k));}
function catalogAllocation(s,exclude=null,consume=null,future=[]){
 const games=catalogGames(s).filter(g=>!catalogUsed(s,g)&&g.id!==exclude);
 const requirements=reserveRequirements(s).concat(future).map(r=>r.key===consume?{...r,count:Math.max(0,r.count-1)}:r);
 // A conditional rescue must not lock every group draw when the catalog is short.
 // Match the group schedule and its rescue first, then maximize later coverage.
 if(future.length&&requirements.some(r=>r.key==='rescue'))requirements.sort((a,b)=>Number(b.phase==='groups')-Number(a.phase==='groups'));
 const slots=requirements.flatMap(r=>Array.from({length:r.count},(_,i)=>({...r,slot:r.key+':'+i}))),owners=new Map();
 const compatible=new Map();
 function place(slot,seen){
  if(!compatible.has(slot.key))compatible.set(slot.key,games.filter(g=>reserveFits(s,g,slot)));
  for(const g of compatible.get(slot.key)){if(seen.has(g.id))continue;seen.add(g.id);const prev=owners.get(g.id);if(!prev||place(prev,seen)){owners.set(g.id,slot);return true;}}return false;}
 for(const slot of slots)place(slot,new Set());
 const rows=requirements.map(r=>({...r,covered:[...owners.values()].filter(x=>x.key===r.key).length}));
 return {needed:slots.length,covered:owners.size,rows,assigned:Object.fromEntries([...owners].map(([id,slot])=>[id,slot.key]))};
}
function catalogProtected(s,g,phase){
 if(!['groups','survival'].includes(phase))return false;
 const future=[];
 const slot=phase==='groups'&&scheduledSlot(s);
 // Include the current slot in the comparison for the 15-player route. Drawing
 // a game may consume this slot, but must leave every other covered slot intact.
 const current=slot&&activePlayers(s).length===15&&activeTeams(s).length===4?'next-'+slot.mode:null;
 if(slot){
  const remaining=s.groups.schedule.slice(s.groups.rounds.filter(r=>!r.cancelled).length+(current?0:1));
  for(const mode of ['duel','ffa']){
   const count=remaining.filter(x=>x.mode===mode).length;
   if(count)future.push({key:'next-'+mode,phase:'groups',mode,teams:mode==='duel'?2:4,size:mode==='duel'||threeGroupFFAs(s)?2:1,count,roulette:true});
  }
 }
 const base=catalogAllocation(s,null,null,future),after=catalogAllocation(s,g.id,current,future);
 return base.rows.some((row,i)=>row.covered>after.rows[i].covered+Number(row.key===current));
}
function freshGroupGame(s,id){const g=gameById(id,s);return !!g&&catalogPhase(g,'groups')&&!catalogUsed(s,g)&&(!s.groups?.schedule||!!scheduledSlot(s)&&groupSizes(s,scheduledSlot(s).teams,g).length>0)&&!catalogProtected(s,g,'groups');}
function gameAvailable(s,id){return freshGroupGame(s,id);}
function roulettePool(s){return catalogGames(s).filter(g=>gameRule(s,g.id).roulette&&gameAvailable(s,g.id));}
function spareLineup(s,r,team){
 const slot=scheduledSlot(s,r.id);
 if(threeGroupFFAs(s)||!balancedGroups(s)||!slot||slot.tie||r.size<2||teamMembers(s,team).length>=4)return r.size;
 const left=teamMembers(s,team).filter(n=>!s.groups.players[n]?.eliminated).reduce((sum,n)=>sum+Math.max(0,groupLives(s,n)-appearances(s,n,r.id)),0);
 const later=s.groups.schedule.slice(s.groups.schedule.indexOf(slot)+1).filter(x=>x.teams.includes(team)).reduce((sum,x)=>sum+(x.mode==='duel'?2:1),0);
 return Math.max(1,Math.min(r.size,left-later-1));
}
// Keep two distinct eligible players available per remaining fixture. A player
// with three lives can still only fill one place in each of the next two games.
function protectsGroupPlaces(s,r,team,selected){
 if(r.freeTie||!threeGroupFFAs(s))return true;
 const slot=scheduledSlot(s,r.id);
 if(!slot||slot.tie)return true;
 const remaining=s.groups.schedule.slice(s.groups.schedule.indexOf(slot)+1).filter(x=>!x.tie&&x.teams.includes(team)).length;
 const {left,reserve}=groupLifeBudget(s,team,r.id);
 return canCoverGroups(left,reserve,selected,remaining);
}
// Group slots allow both individual FFA and four real teams.
function groupSlotModes(slot){
 if(!slot)return ['duel','multi','ffa'];
 return slot.mode==='ffa'&&!slot.tie&&slot.teams.length===4?['multi','ffa']:[slot.mode];
}
function flexibleGroupSquads(s,teams,exceptId=null){const slot=scheduledSlot(s,exceptId);return teams.length===4&&(!slot||!slot.tie&&['ffa','multi'].includes(slot.mode));}
function groupSquadCaps(s,teams,rule,exceptId=null){
 if(!flexibleGroupSquads(s,teams,exceptId))return teams.map(()=>0);
 const slot=scheduledSlot(s,exceptId);
 const future=slot?s.groups.schedule.slice(s.groups.schedule.indexOf(slot)+1):[];
 const pools=teams.map(i=>eligiblePlayers(s,i,rule,exceptId));
 const minKeys=pools.map(p=>p.some(n=>s.controllers[n]===true)?0:1);
 if(pools.some((p,i)=>!p.length||minKeys[i]>rule.maxKeyboardPerTeam)||minKeys.reduce((a,b)=>a+b,0)>rule.maxKeyboard)return teams.map(()=>0);
 const caps=teams.map((i,k)=>{
  const pads=pools[k].filter(n=>s.controllers[n]===true).length;
  const quota=groupLifeBudget(s,i,exceptId).total-future.filter(x=>x.teams.includes(i)).reduce((sum,x)=>sum+(threeGroupFFAs(s)||balancedGroups(s)&&x.mode==='duel'?2:1),0);
  const keys=Math.max(0,Math.min(rule.maxKeyboardPerTeam,rule.maxKeyboard-minKeys.reduce((a,b)=>a+b,0)+minKeys[k]));
  return Math.max(0,Math.min(4,perTeamGameCap(rule,4),pools[k].length,pads+keys,quota));
 });
 return caps.some(n=>n<1)?teams.map(()=>0):caps;
}
function pubgSquadCaps(s,teams,rule,exceptId=null){const slot=scheduledSlot(s,exceptId);return slot&&(slot.tie||slot.mode!=='ffa')?teams.map(()=>0):groupSquadCaps(s,teams,rule,exceptId);}
// A duel uses the smaller active roster, even if the saved game permits more.
// Voluntarily sending fewer players does not change the other captain's limit.
function groupRosterCap(s,teams,size){
 return teams.length===2?Math.min(size,matchCapacity(s,teams)):size;
}
function groupLineupCap(s,r,team){
 const teams=matchTeams(s,r);
 if(!flexibleGroupSquads(s,teams,r.id))return groupRosterCap(s,teams,r.size);
 return Math.min(r.size,groupSquadCaps(s,teams,roundRules(s,r),r.id)[teams.indexOf(team)]||0);
}
function groupSizes(s,teams,g,exceptId=null,mode=null){
 if(!g||teams.length<2)return [];
 const r=exceptId===null?null:s.groups?.rounds.find(r=>r.id===exceptId);
 const rule=r?roundRules(s,r):gameRule(s,g.id);
 const sizesFor=limits=>groupSizesForRule(s,teams,g,exceptId,limits).filter(n=>!mode||catalogMode(g,mode,teams.length,n));
 // Prefer playable sizes. A missing controller must never remove the last format.
 const preferred=sizesFor(rule);
 return preferred.length?preferred:sizesFor(withoutInputLimits(rule));
}
function groupSizesForRule(s,teams,g,exceptId,rule){
 const cap=groupRosterCap(s,teams,maxGameSize(s,teams,rule,exceptId)),slot=scheduledSlot(s,exceptId);
 if(g.id==='pubg'&&(teams.length!==4||slot?.tie||slot&&slot.mode!=='ffa'))return [];
 if(flexibleGroupSquads(s,teams,exceptId)){
  const caps=groupSquadCaps(s,teams,rule,exceptId);
  if(threeGroupFFAs(s))return Math.min(...caps)>=2&&cap>=2&&groupSlotModes(slot).some(mode=>catalogMode(g,mode,4,2))?[2]:[];
  const max=Math.max(...caps);
  return Array.from({length:max},(_,i)=>i+1).filter(n=>g.id==='pubg'?catalogMode(g,'multi',4,n):groupSlotModes(slot).some(mode=>catalogMode(g,mode,teams.length,n)));
 }
 if(slot){
  const future=s.groups.schedule.slice(s.groups.schedule.indexOf(slot)+1);
  const quota=teams.map(i=>groupLifeBudget(s,i,exceptId).total-future.filter(x=>x.teams.includes(i)).reduce((total,x)=>total+(threeGroupFFAs(s)||balancedGroups(s)&&x.mode==='duel'?2:1),0));
  const max=Math.min(cap,...(slot.tie?[]:quota),4);
  return Array.from({length:Math.max(0,max)},(_,i)=>i+1).filter(n=>(slot.tie||!threeGroupFFAs(s)||n>=2)&&groupSlotModes(slot).some(mode=>catalogMode(g,mode,teams.length,n)));
 }
 return Array.from({length:cap},(_,i)=>i+1).filter(n=>catalogMode(g,'duel',teams.length,n)||catalogMode(g,'multi',teams.length,n)||catalogMode(g,'ffa',teams.length,n));}
function groupResizeOptions(s,r,now=Date.now()){
 if(r.legacy||r.locked||r.winner!=='pending'||r.roulette?.revealAt>now)return [];
 const teams=matchTeams(s,r),sizes=groupSizes(s,teams,gameById(r.gameId,s),r.id);
 const empty=r.lineups.every(l=>!l.length),canChange=empty&&(!r.roulette||r.gameId==='pubg');
 return canChange?sizes:flexibleGroupSquads(s,teams,r.id)?sizes.filter(n=>n>=r.size):[];
}
function randomGroupMode(game,teams,size,rng){
 if(teams.length===4&&catalogMode(game,'multi',teams.length,size))return 'multi';
 const modes=['duel','multi','ffa'].filter(mode=>catalogMode(game,mode,teams.length,size));
 return modes[chooseIndex(rng,modes.length)];
}
function groupMode(g,teams,size,requested){if(g.id==='pubg'&&catalogMode(g,'multi',teams.length,size))return 'multi';if(requested){if(!catalogMode(g,requested,teams.length,size))throw Error('Modalidad no compatible.');return requested;}return catalogMode(g,'duel',teams.length,size)?'duel':catalogMode(g,'multi',teams.length,size)?'multi':'ffa';}

function planTournament(source,opts={}){
 const roster=activePlayers(source),n=Number(opts.players??roster.length),limit=source.appearanceLimit||4;
 if(!Number.isInteger(n)||n<8||n>16||n>roster.length)throw Error('Selecciona entre 8 y 16 jugadores activos.');
 const names=roster.slice(0,n);
 const live=!!(teamCount(source)===4&&draftComplete(source)&&source.groups&&!source.later&&n===roster.length&&activeTeams(source).length===4);
 const s={...source,teamCount:4,players:names,inactivePlayers:[],later:null};
 if(!live){
  s.captains=names.slice(0,4);
  s.picks=names.slice(4).map((name,i)=>({name,team:i%4}));
  s.groups={players:{},rounds:[],eliminatedTeams:[],...groupCalendar({...s,groups:null},opts.randomIndex||(()=>0))};
 }
 const members=teamIndices(s).map(i=>teamMembers(s,i).filter(name=>!s.groups.players[name]?.eliminated));
 const ffaCount=threeGroupFFAs(s)?3:2;
 const limits=Object.fromEntries(members.flat().map(name=>[name,groupLives(s,name)]));
 const left=Object.fromEntries(members.flat().map(name=>[name,Math.max(0,limits[name]-appearances(s,name))]));
 const reserveLimit=groupReserveLimit(s),reserveLeft=members.map((_,i)=>groupLifeBudget(s,i).reserve);
 const total=Object.values(left).reduce((a,b)=>a+b,0)+reserveLeft.reduce((a,b)=>a+b,0);
 const routes=[...new Set(members.map(team=>team.length))].sort().map(out=>{
  const remaining=n-out,rescue=remaining===11,qualified=remaining+Number(rescue);
  const survival=qualified>8;
  const ffa=qualified===12?[8]:qualified===10?[6,7]:qualified===9?[6]:[qualified];
  const unique=1+6+ffaCount+Number(rescue)+(survival?6:0)+(n<=10?9:4)+TOP_FOUR_ROUNDS;
  return {out,remaining,rescue,qualified,survival,ffa,unique,matches:unique+3};
 });
 const longest=routes.reduce((a,b)=>a.unique>=b.unique?a:b);
 const capacity=Math.max(...routes.flatMap(r=>r.ffa));
 const games=catalogGames(s).filter(g=>!g.seed&&!g.review&&!catalogUsed(s,g));
 const warnings=[],slots=[],rounds=[],reserves=[];
 const fixtures=s.groups.schedule?.slice(0,6)??groupCalendar(s,opts.randomIndex||(()=>0)).schedule.slice(0,6);
 const pending=fixtures.map(x=>x.teams);
 let ffas=ffaCount;
 for(const r of s.groups.rounds.filter(r=>!r.cancelled)){
  const ids=matchTeams(s,r);
  const index=pending.findIndex(pair=>ids.length===2&&pair.every(i=>ids.includes(i)));
  if(index>=0)pending.splice(index,1);
  else if(ids.length===4&&['multi','ffa'].includes(r.mode)&&ffas)ffas--;
  else warnings.push('Hay una ronda adicional fuera del calendario estándar.');
 }
  function lineup(g,ids,size,left,seed,rule=gameRule(s,g.id)){if(ids.length*size>rule.maxPlayers)return null;const rows=ids.map(i=>{const sort=(a,b)=>left[b]-left[a]||names.indexOf(a)-names.indexOf(b),pool=members[i].filter(n=>left[n]>0||reserveLeft[i]>0),pads=pool.filter(n=>s.controllers[n]===true).sort(sort),keys=rule.controllerOnly?[]:pool.filter(n=>s.controllers[n]!==true).sort(sort);return {i,pads,keys,min:Math.max(0,size-pads.length),max:Math.min(size,keys.length,rule.maxKeyboardPerTeam)};});if(rows.some(r=>r.min>r.max)||rows.reduce((a,r)=>a+r.min,0)>rule.maxKeyboard)return null;let spare=rule.maxKeyboard-rows.reduce((a,r)=>a+r.min,0);for(const r of rows){r.k=r.min;while(r.k<r.max&&spare>0){const key=r.keys[r.k],pad=r.pads[size-r.k-1];if(!key||!pad||left[key]<left[pad]||seed%3===0&&left[key]===left[pad])break;r.k++;spare--;}}const lines=rows.map(r=>({team:r.i,names:r.pads.slice(0,size-r.k).concat(r.keys.slice(0,r.k))}));
  return lines.some(row=>reserveCost(left,row.names)>reserveLeft[row.team])?null:lines;
 }
 function slot(label,phase,mode,count,sizes,teams){
  const options=[];
  const survival=ffaCount===3&&phase==='survival';
  for(const game of opts.randomIndex?betaShuffle(games,opts.randomIndex):games){
   if(!catalogPhase(game,phase))continue;
   const rule=gameRule(s,game.id);
   if((teams||ffaCount===3)&&!rule.roulette)continue;
   const valid=sizes.filter(size=>survival?
    (catalogMode(game,mode,count,size)||catalogMode(game,'ffa',count,size))&&size*count<=rule.maxPlayers:
    teams?
    (catalogMode(game,mode,count,size)||mode==='ffa'&&count===4&&catalogMode(game,'multi',4,size))&&lineup(game,teams,size,left,1,withoutInputLimits(rule)):
    reserveFits(s,game,{key:phase==='groups'?'rescue':undefined,phase,mode,teams:count,size}));
   if(valid.length)options.push({game,sizes:valid});
  }
  options.sort((a,b)=>b.sizes[0]-a.sizes[0]);
  slots.push({label,phase,mode,count,teams,options});
 }
 for(const ids of pending){
  const sizes=[4,3,2].filter(k=>ids.every(i=>members[i].length>=k));
  const fixture=fixtures.find(x=>x.teams===ids);
  slot((fixture?.day?'J'+fixture.day+' · ':'')+ids.map(i=>String.fromCharCode(65+i)).join(' vs. '),'groups','duel',2,sizes,ids);
 }
 // Compensated trios can send two to each FFA if the remaining duels still fit.
 const smallFFA=ffaCount!==3&&members.some((team,i)=>{
  if(team.length===2)return true;
  if(!balancedGroups(s)||team.length!==3)return false;
  const duels=pending.filter(pair=>pair.includes(i)).length;
  return !compensateGroupTrios(s)||team.reduce((sum,name)=>sum+left[name],0)<2*(duels+ffas);
 });
 const ffaSize=smallFFA?1:2;
 for(let i=0;i<ffas;i++)slot('FFA de grupos '+(ffaCount-ffas+i+1),'groups','ffa',4,[ffaSize],[0,1,2,3]);
 if(longest.rescue)slot('FFA de rescate · 1 plaza','groups','ffa',longest.out,[1]);
 if(longest.survival){
  const maxSize=routes.every(r=>r.qualified===12)?4:3;
  for(let i=1;i<=5;i++)slot('Supervivencia '+i,'survival','multi',3,maxSize===4?[4,3,2,1]:[3,2,1]);
  slot('Muerte súbita','survival','duel',2,ffaCount===3?[4,3,2,1]:[2,3,1]);
 }
 for(let i=1;i<=(n<=10?5:4);i++)slot('Salvación '+i,'salvation','ffa',capacity,[1]);
 if(n<=10)for(let i=1;i<=4;i++)slot('Alianzas '+i,'shortPairs','duel',2,[2]);
 for(let i=1;i<=TOP_FOUR_ROUNDS;i++)slot('Top 4 · '+i,'top4','ffa',4,[1]);
 // Reassign earlier choices when another phase needs the same title.
 const owners=new Map();
 function assign(target,seen){
  for(const option of target.options){
   const id=option.game.id;
   if(seen.has(id))continue;
   seen.add(id);
   if(!owners.has(id)||assign(owners.get(id),seen)){
    owners.set(id,target);
    target.choice=option;
    return true;
   }
  }
  return false;
 }
 for(const target of slots.slice().sort((a,b)=>a.options.length-b.options.length))assign(target,new Set());
 // Allocate fixed-size group FFAs before flexible duels consume appearances.
 const fixedFFA=x=>x.teams&&x.mode==='ffa'?1:0;
 const duelsLeft=members.map((_,i)=>pending.filter(pair=>pair.includes(i)).length);
 for(const target of slots.slice().sort((a,b)=>fixedFFA(b)-fixedFFA(a))){
  const {teams,mode,choice,label,count}=target;
  if(!choice){warnings.push(label+' · Falta un título compatible sin repetir.');continue;}
  const game=choice.game;
  if(!teams){
   const size=choice.sizes[0],ffa=mode==='ffa'||!catalogMode(game,mode,count,size);
   reserves.push({label,gameId:game.id,game:game.name,format:ffa?'FFA de '+count*size:Array(count).fill(size).join('v')});
   continue;
  }
  let lines,size;
  if(mode==='duel')for(const i of teams)duelsLeft[i]--;
  for(size of choice.sizes){
   if((ffaCount===3||balancedGroups(s))&&mode==='duel'&&teams.some(i=>members[i].reduce((sum,name)=>sum+left[name],reserveLeft[i])<size+2*duelsLeft[i]))continue;
   lines=lineup(game,teams,size,left,1);
   if(!lines){
    lines=lineup(game,teams,size,left,1,withoutInputLimits(gameRule(s,game.id)));
    if(lines)warnings.push(label+' · '+game.name+' requiere revisar los mandos de la alineación sugerida.');
   }
   if(lines)break;
  }
  if(!lines){warnings.push(label+' · Faltan participaciones para esta alineación.');continue;}
  for(const row of lines)for(const name of row.names){
   if(left[name])left[name]--;
   else reserveLeft[row.team]--;
  }
  const actualMode=mode==='ffa'&&catalogMode(game,'multi',teams.length,size)?'multi':mode;
  rounds.push({label,gameId:game.id,game:game.name,teams,mode:actualMode,size,lineups:lines});
 }
 rounds.sort((a,b)=>a.teams.length-b.teams.length);
 const remaining=Object.values(left).reduce((a,b)=>a+b,0)+reserveLeft.reduce((a,b)=>a+b,0);
 const finalPool=finalGames(s,{picks:[]},true).length;
 if(finalPool<5)warnings.push('Gran Final · Habilita cinco juegos 1 vs 1 distintos.');
 return {live,n,ffaCount,limit,limits,members,total,remaining,left,reserveLimit,reserveLeft,rounds,reserves,routes,warnings,capacity,needed:slots.length,planned:rounds.length+reserves.length};
}
function catalogSave(s,a){
 if(a.rev!==s.rev)throw Error('El catálogo cambió.');if(s.later?.pendingRound||s.groups?.rounds.some(r=>r.winner==='pending'))throw Error('Termina la ronda en curso antes de modificar el catálogo.');
 if(a.type==='catalogReserve'){if(!Number.isInteger(a.pairs)||a.pairs<0||a.pairs>12||!Number.isInteger(a.survival)||a.survival<0||a.survival>14)throw Error('Reserva inválida.');const ffa=a.survivalFFA??Math.min(a.survival,s.catalogReserve?.survivalFFA??0),duel=a.survivalDuel??Math.min(a.survival-ffa,s.catalogReserve?.survivalDuel??0),fs=a.ffaSize??s.catalogReserve?.ffaSize??2,ds=a.duelSize??s.catalogReserve?.duelSize??2;if(!Number.isInteger(ffa)||!Number.isInteger(duel)||ffa<0||duel<0||ffa+duel>a.survival||![1,2,3].includes(fs)||![1,2,3].includes(ds))throw Error('Distribución inválida.');s.catalogReserve={pairs:a.pairs,survival:a.survival,survivalFFA:ffa,survivalDuel:duel,ffaSize:fs,duelSize:ds};return;}
 const g=gameById(a.gameId,s);if(!g||g.seed)throw Error('Juego no editable.');
 const f=s.later?.finale;if(f?.picks.some(p=>p.id===g.id)||f?.ballots.some(b=>b.ids.includes(g.id)))throw Error('Juego reservado por una selección o votación de la final.');
 if(g.id==='pubg'&&(a.phases?.some(p=>!['groups','salvation'].includes(p))||a.duel?.length||a.multi?.some(x=>x.teams!==4)))throw Error('PUBG solo admite Grupos de cuatro equipos y Salvación de 6 a 8.');
 if(!Array.isArray(a.phases)||new Set(a.phases).size!==a.phases.length||a.phases.some(x=>!CATALOG_PHASES.includes(x))||!Array.isArray(a.duel)||a.duel.some(x=>!Number.isInteger(x)||x<1||x>4)||!Number.isInteger(a.ffa)||a.ffa<0||a.ffa>20||a.ffa===1||!Array.isArray(a.multi)||a.multi.some(x=>![3,4].includes(x.teams)||!Number.isInteger(x.size)||x.size<1||x.size>4)||typeof a.review!=='boolean'||a.reserve&&(!a.phases.includes(a.reserve)))throw Error('Modalidades o fases inválidas.');
 if(a.phases.includes('final')&&!a.duel.includes(1))throw Error('Marca 1v1 para incluir el juego en la Gran Final.');
 if(a.phases.includes('salvation')&&a.ffa<6)throw Error('El FFA de salvación requiere al menos 6 jugadores.');
 if(a.phases.includes('top4')&&a.ffa<4&&!a.duel.length)throw Error('El Top 4 requiere FFA para 4 jugadores o dos equipos para un desempate 1 vs 1.');
 if(!a.review&&!a.duel.length&&!a.ffa&&!a.multi.length)throw Error('Confirma al menos una modalidad.');

 if(a.roulette!==undefined){if(typeof a.roulette!=='boolean'||typeof a.controllerOnly!=='boolean'||(a.maxPlayers!==null&&(!Number.isInteger(a.maxPlayers)||a.maxPlayers<2||a.maxPlayers>hardGameCap(g.id)))||['maxKeyboard','maxKeyboardPerTeam'].some(k=>!Number.isInteger(a[k])||a[k]<0||a[k]>16))throw Error('Requisitos de controles inválidos.');s.gameRules={...s.gameRules,[g.id]:{roulette:a.roulette,once:true,controllerOnly:a.controllerOnly,maxPlayers:a.maxPlayers,maxKeyboard:a.maxKeyboard,maxKeyboardPerTeam:a.maxKeyboardPerTeam}};}
 const categories=a.categories??g.categories??[];
 if(!Array.isArray(categories)||categories.length>12||categories.some(x=>typeof x!=='string'||!x.trim()||x.length>40))throw Error('Categorías inválidas.');
 s.catalogRules={...s.catalogRules,[g.id]:{categories:[...new Set(categories.map(x=>x.trim()))],phases:g.phases.includes('alliances')?[...a.phases,'alliances']:a.phases.slice(),duel:[...new Set(a.duel)],ffa:a.ffa,multi:a.multi.map(x=>({...x})),review:a.review,salvationConfigured:true,explicitPhases:true,reserve:a.reserve||null}};
}

const ROULETTE_MS=6800;
function rouletteActive(s,now=Date.now()){return (s.groups?.rounds||[]).some(r=>Number.isFinite(r.roulette?.revealAt)&&now<r.roulette.revealAt);}
function chooseIndex(randomIndex,max){if(typeof randomIndex!=='function')throw Error('Sorteo no disponible.');const i=randomIndex(max);if(!Number.isInteger(i)||i<0||i>=max)throw Error('Índice de sorteo inválido.');return i;}
const TEAM_IDS=['blue','red','green','gold'],TEAM_NAMES=['Azul','Rojo','Verde','Dorado'];
function teamCount(s){return [2,3,4].includes(s.teamCount)?s.teamCount:2;}
function teamIndices(s){return Array.from({length:teamCount(s)},(_,i)=>i);}
function teamId(i){return TEAM_IDS[i];}
function teamCapacity(s,i){const n=teamCount(s),offset=(i-(s.first||0)+n)%n;return Math.floor(activePlayers(s).length/n)+(offset<activePlayers(s).length%n?1:0);}
function maxRoundSize(s){return Math.floor(activePlayers(s).length/teamCount(s));}
function suggestedSize(s,g){if(!g)return 1;return Math.max(1,Math.min(g.size,maxRoundSize(s)));}
function roundFormat(s,size){return teamIndices(s).map(()=>size).join(' vs ');}
function activeTeams(s){return teamIndices(s).filter(i=>!s.groups?.eliminatedTeams?.includes(i));}
function matchTeams(s,r){return Array.isArray(r.teams)?r.teams:teamIndices(s);}
function selectedTeams(s,a){const t=a.teams===undefined?activeTeams(s):a.teams;if(!Array.isArray(t)||t.length<2||new Set(t).size!==t.length||t.some(i=>!activeTeams(s).includes(i)))throw Error('Selecciona al menos dos equipos activos distintos.');return t.slice().sort((a,b)=>a-b);}
function matchCapacity(s,t){return Math.min(...t.map(i=>teamMembers(s,i).filter(n=>!s.groups?.players[n]?.eliminated).length));}
const GROUP_FFA_POINTS=2;
function groupWinPoints(s,r){
 // Four-team slots can be stored as individual FFA or real squads (e.g. PUBG).
 if(r.freeTie||r.mode==='duel')return 1;
 return r.mode==='ffa'||r.teams?.length===4?(s.groups?.ffaPoints??GROUP_FFA_POINTS):1;
}
// Split equal scores by regular head-to-head wins only. A direct comparison
// in a sort callback would be inconsistent for cycles like A > B > C > A.
function groupDirectBands(tied,duels){
 if(tied.length<2)return [tied];
 const ids=tied.map(row=>row.team);
 const games=duels.filter(r=>r.teams.every(id=>ids.includes(id)));
 // A partial schedule cannot resolve a tie fairly.
 if(ids.some((a,i)=>ids.slice(i+1).some(b=>!games.some(r=>r.teams.includes(a)&&r.teams.includes(b)))))return [tied];
 const byWins=new Map();
 for(const row of tied){
  const wins=games.filter(r=>r.winner===teamId(row.team)).length;
  if(!byWins.has(wins))byWins.set(wins,[]);
  byWins.get(wins).push(row);
 }
 if(byWins.size===1)return [tied];
 // If only a subset remains tied, compare their own meetings again.
 return [...byWins.keys()].sort((a,b)=>b-a).flatMap(n=>groupDirectBands(byWins.get(n),games));
}
function standings(s){
 const completed=(s.groups?.rounds||[]).filter(r=>!r.cancelled&&r.winner!=='pending'&&r.winner!=='cancelled');
 const duels=completed.filter(r=>!r.freeTie&&r.teams?.length===2&&(!r.mode||r.mode==='duel'));
 const rows=teamIndices(s).map(i=>{
  const matches=completed.filter(r=>matchTeams(s,r).includes(i));
  const won=matches.filter(r=>r.winner===teamId(i)),draws=matches.filter(r=>r.winner==='draw').length;
  const points=won.reduce((sum,r)=>sum+groupWinPoints(s,r),0);
  return {team:i,played:matches.length,wins:won.length,draws,losses:matches.length-won.length-draws,points,eliminated:!activeTeams(s).includes(i)};
 }).sort((a,b)=>a.eliminated-b.eliminated||b.points-a.points||a.team-b.team);
 const ranked=[];
 for(let i=0;i<rows.length;){
  let end=i+1;
  while(end<rows.length&&rows[end].points===rows[i].points&&rows[end].eliminated===rows[i].eliminated)end++;
  for(const band of groupDirectBands(rows.slice(i,end),duels)){
   const rank=ranked.length+1;
   for(const row of band)ranked.push({...row,rank});
  }
  i=end;
 }
 return ranked;
}
function groupPlaces(s){
 const rows=standings(s),live=rows.filter(r=>!r.eliminated);
 const top=live.filter(r=>r.rank===live[0].rank),last=live.filter(r=>r.rank===live.at(-1).rank);
 const byCross=group=>group.length===1&&live.some(r=>r!==group[0]&&r.points===group[0].points);
 return {rows,live,top,last,topByCross:byCross(top),lastByCross:byCross(last)};
}
function phaseFull(s){return !!s.groups?.matchTarget&&s.groups.rounds.filter(r=>!r.cancelled).length>=s.groups.matchTarget;}
// A 4/4/4/3 draft can leave one vacancy. Keep the original standings and
// draft intact. Only the three players who lose the FFA leave the event.
function needsGroupRescue(s,team){
 if(teamCount(s)!==4||activePlayers(s).length!==15||teamMembers(s,team).length!==4||s.groups.eliminatedTeams.length>1)return false;
 const rosters=teamIndices(s).map(i=>teamMembers(s,i));
 return rosters.map(x=>x.length).sort().join() === '3,4,4,4'&&rosters.flat().every(n=>!s.groups.players[n]?.eliminated);
}
function finishGroupExit(s,team,names,now){
 if(names.length===4&&needsGroupRescue(s,team)){
  s.groups.rescue={team,players:names.slice(),winner:null};
  return;
 }
 for(const n of names)s.groups.players[n].eliminated=true;
 recordElimination(s,names,now);
}
function recordElimination(s,names,now){queuePrizes(s,'groups',names);const prev=s.groups.ceremony,queued=prev?.pending?prev.names:[];s.groups.ceremony={id:s.rev+1,at:now,pending:true,names:[...new Set([...queued,...names])]};}
function normalizeRubrics(labels){return labels.map(n=>n==='Carisma'?'Teamplay':n==='Skill Individual'?'Habilidad':n);}
function initial(){return {prizes:defaultPrizes(),players:names.slice(),rosterVersion:2,inactivePlayers:['Geris','Boo'],seeding:{active:false,winners:[]},teamCount:4,captains:['','','',''],picks:[],started:false,first:0,rev:0,rubrics:['Versatilidad','Estrategia','Teamplay','Habilidad','Conocimiento General'],ratings:{},controllers:{},clock:null,groups:null,clashMode:'A',lifeMode:'balanced',appearanceLimit:4,championshipVersion:2,catalogVersion:4,survivalFourVersion:1,drawnGames:[],gameRules:{}};}
function seedingWinners(s){return Array.isArray(s.seeding?.winners)?s.seeding.winners:[];}
const SEED_CELEBRATION_MS=6000;
function seedingCelebrating(s,now=Date.now()){return !s.started&&Number.isFinite(s.seeding?.celebrationUntil)&&s.seeding.celebrationUntil>now&&seedingWinners(s).length>0;}
function seedingComplete(s){return seedingWinners(s).length===teamCount(s);}
function seedingEligible(s){return activePlayers(s).filter(n=>!seedingWinners(s).includes(n));}
function activePlayers(s){return s.players.filter(n=>!s.inactivePlayers?.includes(n));}
function current(s){return (s.first+s.picks.length)%teamCount(s);}
function available(s){return activePlayers(s).filter(n=>!s.captains.includes(n)&&!s.picks.some(p=>p.name===n));}
const TEAM_IDENTITIES=Object.freeze(Object.fromEntries([
 ["rix",Object.freeze({"name":"Los Reales de Rix","color":"#D4AF37","emblem":"crown"})],
 ["tht",Object.freeze({"name":"Los Cangreburguitos","color":"#FF6666","emblem":"crab"})],
 ["boo",Object.freeze({"name":"Los Fantasmitas de Boo","color":"#69EAEF","emblem":"ghost"})],
 ["geris",Object.freeze({"name":"Team Pekora","color":"#77C8FF","emblem":"rabbit"})],
 ["johnzx",Object.freeze({"name":"Los Verdes","color":"#22C55E","emblem":"aura"})],
 ["exait",Object.freeze({"name":"Los Payasos de Exait","color":"#A855F7","emblem":"clown"})],
 ["sailant",Object.freeze({"name":"Las Jurisprudencias de Sailant","color":"#6091FF","emblem":"scales"})],
 ["futter",Object.freeze({"name":"Fuerza GeForce","color":"#A3E635","emblem":"chip"})],
 ["tatch",Object.freeze({"name":"Los Chalanes del Tatch","color":"#F59E0B","emblem":"helmet"})],
 ["cameliagamer",Object.freeze({"name":"Los Chicos del TikTok","color":"#EC4899","emblem":"music"})],
 ["jova",Object.freeze({"name":"Los Paqueteros del Jova","color":"#FFE600","emblem":"parcel"})],
 ["siner",Object.freeze({"name":"Las Cenizas del Phoenix","color":"#FF8844","emblem":"phoenix"})],
 ["marmota hawaiana",Object.freeze({"name":"Los Inazuna Hawaianos","color":"#06B6D4","emblem":"soccer"})],
 ["fake saint",Object.freeze({"name":"Los PrimoHermanos","color":"#94A3B8","emblem":"plug"})],
 ["joker",Object.freeze({"name":"Team Bukele","color":"#38BDF8","emblem":"monogram"})],
 ["xibalba",Object.freeze({"name":"Team Targaryen","color":"#D84A5B","emblem":"dragon"})],
 ["dreiniac",Object.freeze({"name":"Team Canada","color":"#E23850","emblem":"maple"})],
 ["xaerlan",Object.freeze({"name":"Los Enfermitos del Hollow Knight","color":"#D4D9FF","emblem":"mask"})]
]));
function captainIdentity(captain,i=0){
 const key=typeof captain==='string'?captain.trim().toLowerCase():'';
 if(Object.hasOwn(TEAM_IDENTITIES,key))return TEAM_IDENTITIES[key];
 return {name:'Equipo '+(captain||(TEAM_NAMES[i]||'Equipo')),color:['#65b6ff','#ff7c92','#64dba0','#f8d14a'][i]||'#65b6ff',emblem:'shield'};
}
function teamIdentity(s,i){return captainIdentity(s.captains?.[i],i);}
function teamLabel(s,i){return teamIdentity(s,i).name;}
function teamMembers(s,i){return [s.captains[i],...s.picks.filter(p=>p.team===i).map(p=>p.name)].filter(Boolean);}
function controllerStats(s,members){const yes=members.filter(n=>s.controllers?.[n]===true).length;return {yes,no:members.length-yes};}
function teamStats(s,i){const members=teamMembers(s,i),rated=members.filter(n=>Array.isArray(s.ratings[n])&&s.ratings[n].length===5&&s.ratings[n].every(v=>Number.isFinite(v)&&v>=0&&v<=5)),totals=Array.from({length:5},(_,j)=>rated.reduce((sum,n)=>sum+s.ratings[n][j],0));return {count:members.length,rated:rated.length,controllers:controllerStats(s,members),totals,average:rated.length?totals.map(x=>x/rated.length):null};}
const PICK_MS=60000, RESERVE_MS=90000;
function draftComplete(s){return s.started&&available(s).length===0;}
function newClock(now,bank=[RESERVE_MS,RESERVE_MS],paused=false){return {bank:bank.slice(),startedAt:paused?null:now,elapsed:0};}
function clockInfo(s,now=Date.now()){
 const c=s.clock;if(!s.started||draftComplete(s)||!c)return null;
 const team=current(s),elapsed=Math.max(0,c.elapsed+(c.startedAt===null?0:Math.max(0,now-c.startedAt)));
 const bank=c.bank.slice();bank[team]-=Math.min(bank[team],Math.max(0,elapsed-PICK_MS));
 return {team,normal:Math.max(0,PICK_MS-elapsed),bank,paused:c.startedAt===null,expired:elapsed>=PICK_MS+c.bank[team]};
}
function groupCalendar(s,rng){
 if(teamCount(s)!==4||activePlayers(s).length<8)return {};
 const random=rng||((max)=>Math.floor(Math.random()*max));
 const days=betaShuffle([[[0,1],[2,3]],[[0,2],[1,3]],[[0,3],[1,2]]],random);
 const schedule=days.flatMap((day,i)=>betaShuffle(day,random).map((teams,j)=>({teams,mode:'duel',day:i+1,lane:j+1})));
 const count=threeFFAFormat(s)?3:2;
 for(let i=0;i<count;i++)schedule.push({teams:[0,1,2,3],mode:'ffa'});
 return {matchTarget:schedule.length,schedule};
}
function upgradeGroupDays(s){
 const g=s.groups;
 if(!g?.schedule||g.firstPhaseClosed||s.later||g.schedule.some(x=>x.day)||g.rounds.length>=6||g.schedule.length<8||g.schedule.slice(0,6).some(x=>x.mode!=='duel'))return false;
 // Preserve every started fixture. Pair only complementary, unplayed matchups.
 const first=g.rounds.length,rest=g.schedule.slice(first,6),ordered=g.schedule.slice(0,first);
 let day=first;
 while(rest.length){
  const a=rest.shift(),j=rest.findIndex(b=>b.teams.every(i=>!a.teams.includes(i)));
  day++;
  if(j<0){ordered.push(a);continue;}
  ordered.push({...a,day,lane:1},{...rest.splice(j,1)[0],day,lane:2});
 }
 if(!ordered.some(x=>x.day))return false;
 g.schedule=ordered.concat(g.schedule.slice(6));return true;
}
function currentDay(s){
 const g=s.groups;if(!g?.schedule||g.firstPhaseClosed||s.later)return null;
 const pending=g.rounds.findIndex(r=>r.winner==='pending'),index=pending<0?g.rounds.length:pending;
 const day=g.schedule[index]?.day;
 if(!day)return null;
 return g.schedule.map((slot,i)=>({slot,i,r:g.rounds[i]})).filter(x=>x.slot.day===day).sort((a,b)=>a.slot.lane-b.slot.lane);
}
// A captain can trigger the draw, never choose the opposing teams or the game.
function canSpinGroup(s,role,teams){
 if(role==='host')return true;
 const team=teamIndices(s).find(n=>String(n)===role);
 return team!==undefined&&!!s.captains[team]&&!!s.groups&&!s.groups.firstPhaseClosed&&!s.later&&activeTeams(s).includes(team)&&Array.isArray(teams)&&teams.includes(team);
}
function groupDrawEntry(s,a){return a.lane===undefined?null:currentDay(s)?.find(x=>x.slot.lane===a.lane&&x.slot.day===a.day);}
function canSpinLater(s,role,actor,now=Date.now()){
 const t=s.later;if(!t||t.pendingRound||transitionStatus(t,now))return false;
 if(role==='host')return ['rescue','survival','alliances','salvation','odd','final'].includes(t.phase);
 const oldTeam=teamIndices(s).find(n=>String(n)===role),name=actor||(oldTeam===undefined?null:s.captains[oldTeam]);
 if(!name)return false;
 if(t.phase==='survival'){
  const ids=t.tie?.length?t.tie:t.teams.map((_,n)=>n);
  return ids.some(n=>!t.teams[n]?.eliminated&&t.teams[n]?.captain===name&&t.teams[n]?.members.includes(name));
 }
 // An alliance has no separate captain; either member of either playing pair can spin.
 if(t.phase==='alliances')return !!betaMatch(t)?.teams.some(n=>t.pairs[n]?.includes(name));
 return false; // Individual rounds remain with the organizer.
}
function canOpenGroupRound(s){
 const g=s.groups;
 if(!g?.rounds.some(r=>r.winner==='pending'))return true;
 const day=currentDay(s),next=scheduledSlot(s);
 return !!day&&day.some(x=>!x.r&&x.slot===next)&&g.rounds.every(r=>r.winner!=='pending'||r.teams.every(i=>!next.teams.includes(i)));
}
const ROUND_VICTORY_MS=8000;
function groupResultUntil(s){return s.groups?.resultPresentation?.until||0;}
function recordGroupResult(s,r,now){
 const g=s.groups,index=g.rounds.indexOf(r),day=g.schedule?.[index]?.day;
 const batch=day?g.schedule.map((slot,i)=>({slot,r:g.rounds[i]})).filter(x=>x.slot.day===day).map(x=>x.r):[r];
 if(batch.some(x=>!x||x.winner==='pending'||x.cancelled))return;
 g.resultPresentation={id:s.rev+1,at:now,until:now+ROUND_VICTORY_MS,day:day||null,rounds:batch.map(x=>({id:x.id,title:x.title,winner:x.winner,points:x.winner==='draw'?0:groupWinPoints(s,x),winnerTeamName:x.winnerTeamName,winningPlayers:x.winningPlayers||[],rosterSnapshot:x.rosterSnapshot||[]}))};
}
function prepareGroupLane(s,a,now){
 if(groupResultUntil(s)>now)throw Error('Espera el anuncio de los ganadores.');
 if(!canOpenGroupRound(s)||(!currentDay(s)&&rouletteActive(s,now)))throw Error('Termina ambas partidas de la jornada antes de continuar.');
 if(a.lane===undefined)return;
 const g=s.groups,entry=currentDay(s)?.find(x=>x.slot.lane===a.lane&&x.slot.day===a.day);
 if(!entry||entry.r)throw Error('Este cruce ya empezó o cambió la jornada.');
 const i=g.rounds.length;
 if(i!==entry.i)[g.schedule[i],g.schedule[entry.i]]=[entry.slot,g.schedule[i]];
}
function scheduledSlot(s,exceptId=null){
 const g=s.groups;
 if(!g?.schedule||g.firstPhaseClosed)return null;
 const rounds=g.rounds.filter(r=>!r.cancelled);
 return g.schedule[exceptId===null?rounds.length:rounds.findIndex(r=>r.id===exceptId)]||null;
}
function scheduledAction(s,a){
 if(!s.groups?.schedule)return a;
 const slot=scheduledSlot(s);
 if(!slot)throw Error('Grupos completados. Revisa la clasificación.');
 if(a.mode&&!groupSlotModes(slot).includes(a.mode)||a.teams&&(!Array.isArray(a.teams)||a.teams.length!==slot.teams.length||!slot.teams.every(i=>a.teams.includes(i))))throw Error('El enfrentamiento no coincide con el calendario.');
 return {...a,teams:slot.teams.slice(),mode:groupSlotModes(slot).length===1?slot.mode:(a.type==='groupRoulette'?undefined:a.mode)};
}
function newGroups(s,rng){return {ffaPoints:GROUP_FFA_POINTS,players:Object.fromEntries(activePlayers(s).map(n=>[n,{points:0,eliminated:false}])),rounds:[],nextRoundId:1,matchTarget:null,eliminatedTeams:[],ceremony:null,firstPhaseClosed:false,...groupCalendar(s,rng)};}
function balancedGroups(s){return s.lifeMode==='balanced'&&teamCount(s)===4&&activePlayers(s).length>=8;}
function compensateGroupTrios(s){
 const count=activePlayers(s).length;
 return balancedGroups(s)&&count>=13&&count<=15;
}
function groupLives(s,name){
 // Personal lives only. The team reserve is counted separately.
 if(threeGroupFFAs(s)&&(!balancedGroups(s)||activePlayers(s).length===16))return 4;
 if(!balancedGroups(s))return s.appearanceLimit||4;
 const i=s.captains.indexOf(name),team=i>=0?i:s.picks.find(p=>p.name===name)?.team;
 const size=team===undefined?0:teamMembers(s,team).length;
 return size===2||(size===3&&compensateGroupTrios(s))?4:3;
}
function freeTie(s,id=null){return !!scheduledSlot(s,id)?.tie;}
function appearances(s,name,exceptId=null){return (s.groups?.rounds||[]).reduce((sum,r)=>sum+(r.id!==exceptId&&!r.freeTie&&Array.isArray(r.lineups)&&r.lineups.some(team=>Array.isArray(team)&&team.includes(name))?1:0),0);}
function groupReserveLimit(s){
 return compensateGroupTrios(s)&&threeGroupFFAs(s)?2:0;
}
// Derive usage from the lineups, including pending picks. Clearing or replacing
// one releases its charge. Free tiebreaks are already excluded by appearances().
function groupLifeBudget(s,team,exceptId=null){
 const left={},limit=groupReserveLimit(s);
 let reserve=limit,total=0;
 for(const name of teamMembers(s,team)){
  const balance=groupLives(s,name)-appearances(s,name,exceptId);
  reserve+=Math.min(0,balance);
  if(s.groups?.players[name]?.eliminated)continue;
  left[name]=Math.max(0,balance);
  total+=left[name];
 }
 reserve=Math.max(0,reserve);
 return {left,reserve,limit,total:total+reserve};
}
function reserveCost(left,names){return names.filter(n=>left[n]===0).length;}
function canCoverGroups(left,reserve,selected,remaining){
 const spare=reserve-reserveCost(left,selected);
 if(spare<0)return false;
 if(!remaining)return true;
 const players=Object.keys(left);
 if(players.length<2)return false;
 // Each future match needs distinct players. Count the shared reserve once.
 const personal=players.reduce((sum,n)=>sum+Math.min(remaining,Math.max(0,left[n]-Number(selected.includes(n)))),0);
 return personal+spare>=2*remaining;
}
function requireGroups(s){if(!draftComplete(s)||!s.groups)throw Error('La fase de grupos no ha comenzado.');}
function managedRound(s,id){requireGroups(s);const r=s.groups.rounds.find(r=>r.id===id);if(!r||!Number.isInteger(r.size))throw Error('Ronda no disponible para alineaciones.');return r;}
function roundRules(s,r){const rule=r.requirements||gameRule(s,r.gameId);return !r.locked&&r.winner==='pending'&&gameById(r.gameId,s)?{...rule,maxPlayers:gameRule(s,r.gameId).maxPlayers}:rule;}
function needsRoundControllers(s,r){
 if(!r||r.locked||r.lineupLocked||r.controllersConfirmed)return false;
 if(r.stage){
  const teams=Array.isArray(r.representatives)?r.teams.map(i=>laterTeamRoster(s.later,r,i)):r.teams.map(n=>[n]);
  return !inputsFit(s,r.requirements||gameRule(s,r.gameId),teams,flexibleLineup(r)?1:r.size);
 }
 if(r.legacy||r.cancelled||r.winner!=='pending')return false;
 const rule=roundRules(s,r);
 if(usesReservePairs(s,r))return matchTeams(s,r).reduce((sum,i)=>sum+minimumKeyboard(s,r,i),0)>rule.maxKeyboard;
 const rosters=matchTeams(s,r).map(i=>eligiblePlayers(s,i,withoutInputLimits(rule),r.id));
 const min=threeGroupFFAs(s)&&!r.freeTie&&matchTeams(s,r).length===4?2:1;
 return !inputsFit(s,rule,rosters,min);
}
function confirmRoundControllers(s,r,now){
 if(!needsRoundControllers(s,r)||now<(r.revealAt??r.roulette?.revealAt??0))throw Error('No hay mandos pendientes de confirmar.');
 r.controllersConfirmed=true;
 r.requirements=withoutInputLimits(r.requirements||gameRule(s,r.gameId));
 r.lineupDeadline=now+LINEUP_MS;
 if(!r.stage){r.lineupResolved=false;r.lineupFailures=[];}
}
function eligiblePlayers(s,team,rule,exceptId=null){
 const {left,reserve}=groupLifeBudget(s,team,exceptId),free=freeTie(s,exceptId);
 return Object.keys(left).filter(n=>(free||left[n]>0||reserve>0)&&(!rule.controllerOnly||s.controllers[n]===true));
}
function maxGameSize(s,teams,rule,exceptId=null){if(teams.length<2)return 0;const counts=teams.map(i=>{const pool=eligiblePlayers(s,i,rule,exceptId),pads=pool.filter(n=>s.controllers[n]===true).length;return {pads,total:Math.min(pool.length,pads+rule.maxKeyboardPerTeam)};});let size=Math.min(perTeamGameCap(rule,teams.length),...counts.map(c=>c.total));while(size>0&&counts.reduce((sum,c)=>sum+Math.max(0,size-c.pads),0)>rule.maxKeyboard)size--;return size;}
const LINEUP_MS=120000,LINEUP_REPLY_MS=30000;
function lineupDuel(s,r){
 return Number.isFinite(r.lineupDeadline)&&r.mode==='duel'&&matchTeams(s,r).length===2;
}
function lineupTurn(s,r,team){
 if(r.lineupReply!=null)return r.lineupReply===team;
 return !lineupDuel(s,r)||!r.lineups[team]?.length;
}
function canAddPlayer(s,r,team,name,list=r.lineups[team]){
 if(list.includes(name)||list.length>=r.size)return false;
 try{validLineup(s,r,team,[...list,name]);return true;}catch{return false;}
}
// A reply can only grow a confirmed lineup. Passing, matching or staying
// behind ends the exchange. Each new lead is bounded by the round cap.
function finishLineupTurn(s,r,team,now){
 delete r.lineupReply;
 if(lineupPending(s,r).length)return;
 if(lineupDuel(s,r)&&team!=null){
  const other=matchTeams(s,r).find(i=>i!==team);
  if(r.lineups[team].length>r.lineups[other].length&&teamMembers(s,other).some(n=>canAddPlayer(s,r,other,n))){
   r.lineupReply=other;
   r.lineupDeadline=now+LINEUP_REPLY_MS;
   r.lineupResolved=false;
   return;
  }
 }
 startRoundIfReady(s,r,now);
}
function lineupOpen(r,now=Date.now()){return !r.locked&&r.winner==='pending'&&(!Number.isFinite(r.lineupDeadline)||(now>=(r.roulette?.revealAt||0)&&now<r.lineupDeadline));}
function lineupPending(s,r){return r.lineupReply!=null?[r.lineupReply]:matchTeams(s,r).filter(i=>!r.lineups[i]?.length);}
function lineupBusy(s){return (s.groups?.rounds||[]).some(r=>r.winner==='pending'&&!r.locked&&Number.isFinite(r.lineupDeadline)&&!r.lineupResolved&&lineupPending(s,r).length);}
function reservePairs(s,r,team){
 const rule=roundRules(s,r),pool=eligiblePlayers(s,team,rule,r.id),pairs=[];
 const {left}=groupLifeBudget(s,team,r.id);
 for(let i=0;i<pool.length;i++)for(const other of pool.slice(i+1)){
  const names=[pool[i],other],keys=names.filter(n=>s.controllers[n]!==true).length;
  if(keys<=rule.maxKeyboardPerTeam&&protectsGroupPlaces(s,r,team,names))pairs.push({names,keys,cost:reserveCost(left,names)});
 }
 return pairs;
}
function usesReservePairs(s,r){
 return !r.freeTie&&r.size===2&&matchTeams(s,r).length===4&&groupReserveLimit(s)>0;
}
function minimumKeyboard(s,r,team){
 if(usesReservePairs(s,r))return Math.min(...reservePairs(s,r,team).map(x=>x.keys));
 const rule=roundRules(s,r),pool=eligiblePlayers(s,team,rule,r.id),need=threeGroupFFAs(s)&&!r.freeTie&&matchTeams(s,r).length===4?2:1,pads=pool.filter(n=>s.controllers[n]===true).length,keys=Math.max(0,need-pads);return pool.length>=need&&keys<=rule.maxKeyboardPerTeam?keys:Infinity;}
function preservePending(s,r,team,names){if(!Number.isFinite(r.lineupDeadline))return;const rule=roundRules(s,r);const used=matchTeams(s,r).filter(i=>i!==team).flatMap(i=>r.lineups[i]||[]).concat(names).filter(n=>s.controllers[n]!==true).length;const need=lineupPending(s,r).filter(i=>i!==team).reduce((sum,i)=>sum+minimumKeyboard(s,r,i),0);if(used+need>rule.maxKeyboard)throw Error('Reserva cupo de teclado para los equipos pendientes.');}
function startRoundIfReady(s,r,now){if(r.locked||r.winner!=='pending'||lineupPending(s,r).length)return false;for(const i of matchTeams(s,r))validLineup(s,r,i,r.lineups[i]);r.locked=true;r.lineupResolved=true;r.startedAt=now;r.presentationUntil=now+9000;r.rosterSnapshot=matchTeams(s,r).map(i=>({team:i,name:teamLabel(s,i),color:teamIdentity(s,i).color,players:r.lineups[i].slice()}));return true;}
function expireLineups(s,now,randomIndex){
 if(prizePending(s))return false;
 let changed=false;for(const r of s.groups?.rounds||[]){
 if(r.locked||r.winner!=='pending'||r.lineupResolved||!Number.isFinite(r.lineupDeadline)||now<r.lineupDeadline)continue;
 if(needsRoundControllers(s,r)){r.lineupResolved=true;changed=true;continue;}
 // Expiring a reply keeps every confirmed name and never fills extra slots.
 if(r.lineupReply!=null){finishLineupTurn(s,r,null,now);changed=true;continue;}
 const pending=lineupPending(s,r),rule=roundRules(s,r);r.automaticLineups=[];r.lineupFailures=[];
 // Randomize team order and candidates; reserve a minimum keyboard slot for remaining teams.
 while(pending.length){const team=pending.splice(chooseIndex(randomIndex,pending.length),1)[0],pool=eligiblePlayers(s,team,rule,r.id).slice(),selected=[];
 const otherKeys=matchTeams(s,r).filter(i=>i!==team).flatMap(i=>r.lineups[i]||[]).filter(n=>s.controllers[n]!==true).length;
 const reserve=pending.reduce((sum,i)=>sum+minimumKeyboard(s,r,i),0);
 const keyboardCap=Math.max(0,Math.min(rule.maxKeyboardPerTeam,rule.maxKeyboard-otherKeys-reserve));
 const teamCap=groupLineupCap(s,r,team);
 if(usesReservePairs(s,r)&&teamCap===2){
  const options=reservePairs(s,r,team).filter(x=>x.keys<=keyboardCap);
  const cost=Math.min(...options.map(x=>x.cost)),best=options.filter(x=>x.cost===cost);
  if(best.length)selected.push(...best[chooseIndex(randomIndex,best.length)].names);
 }
 while(pool.length&&selected.length<teamCap){const n=pool.splice(chooseIndex(randomIndex,pool.length),1)[0];if(s.controllers[n]!==true&&selected.filter(v=>s.controllers[v]!==true).length>=keyboardCap)continue;if(!protectsGroupPlaces(s,r,team,selected.concat(n)))continue;selected.push(n);}
 if(selected.length){validLineup(s,r,team,selected);r.lineups[team]=selected;r.automaticLineups.push(team);}else r.lineupFailures.push(team);
 }
 r.lineupResolved=true;
 finishLineupTurn(s,r,r.automaticLineups.length===1?r.automaticLineups[0]:null,now);changed=true;
 }if(changed)s.rev++;return changed;
}
function validLineup(s,r,team,names){
 if(!Array.isArray(names)||names.length<1||names.length>r.size||new Set(names).size!==names.length)throw Error('Selecciona entre 1 y '+r.size+' jugadores diferentes.');
 const teams=matchTeams(s,r);
 if(!teams.includes(team))throw Error('Este equipo no participa.');
 if(names.length>groupRosterCap(s,teams,r.size))throw Error('El equipo más pequeño marca el máximo de jugadores por lado.');
 if(!r.freeTie){
  const {left,reserve,limit}=groupLifeBudget(s,team,r.id);
  if(reserveCost(left,names)>reserve)throw Error(limit?'No quedan suficientes vidas de reserva para esta alineación.':'Un jugador agotó sus participaciones.');
 }
 if(!protectsGroupPlaces(s,r,team,names))throw Error('Cambia la alineación para dejar dos representantes disponibles por ronda pendiente.');
 const members=teamMembers(s,team),rule=roundRules(s,r);
 if(!r.locked&&names.length>groupLineupCap(s,r,team))throw Error('Este equipo no tiene suficientes participaciones o controles disponibles para ese cupo.');
 const keyboards=names.filter(n=>s.controllers[n]!==true).length;if(rule.controllerOnly&&keyboards)throw Error('Este juego requiere mando.');if(keyboards>rule.maxKeyboardPerTeam)throw Error('Límite de teclado por equipo.');const others=matchTeams(s,r).filter(i=>i!==team).flatMap(i=>r.lineups[i]||[]).filter(n=>s.controllers[n]!==true).length;if(keyboards+others>rule.maxKeyboard)throw Error('Límite de teclado de la partida.');
 for(const n of names){if(!members.includes(n)||s.groups.players[n]?.eliminated)throw Error('Jugador fuera del equipo o eliminado: '+String(n));}
}
function upgradeState(s,now=Date.now()){
 let changed=false;
 if(!Array.isArray(s.drawnGames)){
  s.drawnGames=[];const t=s.later,f=t?.finale;
  for(const r of s.groups?.rounds||[])if(!r.cancelled||r.roulette)recordGameDraw(s,{id:r.gameId,name:r.title});
  for(const r of [...(t?.history||[]),...(t?.archivedPairs?.history||[]),...(t?.pendingRound?[t.pendingRound]:[])])recordGameDraw(s,{id:r.gameId,name:r.game});
  for(const r of [...(f?.rounds||[]),...(f?.ties||[]),...(f?.picks||[])])recordGameDraw(s,r);
  changed=true;
 }
 // Seed only unconfigured tournaments. An edited or emptied inventory stays as saved.
 if(!s.prizes){s.prizes=defaultPrizes();changed=true;}
 if(s.prizes&&!Array.isArray(s.prizes.retired)){
  const p=s.prizes;p.retired=[];
  for(const b of p.batches||[]){const d=b.draw;if(d?.stage==='confirmed'){
   const exposed=p.inventory.filter(x=>x.id===d.original||x.id===d.alternative);
   p.retired.push(...exposed.map(x=>({...x,awarded:false})));
   const keys=new Set(exposed.map(x=>betaKey(x.name)));p.inventory=p.inventory.filter(x=>!keys.has(betaKey(x.name)));
  }}changed=true;
 }
 for(const [id,limit] of Object.entries(VERIFIED_GAME_CAPS)){const rule=s.gameRules?.[id];if(rule?.maxPlayers>limit){rule.maxPlayers=limit;changed=true;}}
 if(!s.survivalFourVersion){if(s.catalogReserve?.survival===5)s.catalogReserve.survival=6;s.survivalFourVersion=1;changed=true;}
 if(!s.rosterVersion){
  const has=name=>s.players.some(p=>p.toLowerCase()===name.toLowerCase());
  if(s.players.includes('Jugador #16')&&!has('Johnzx')){
   // Keep player references in historical rounds and keyed profiles consistent.
   for(const key of ['players','inactivePlayers','ratings','controllers','seeding','captains','picks','groups','later']){
    if(s[key])s[key]=JSON.parse(JSON.stringify(s[key]).replaceAll('"Jugador #16"','"Johnzx"'));
   }
  }
  if(!has('Geris')){
   s.players.push('Geris');
   s.inactivePlayers=[...new Set([...(s.inactivePlayers||[]),'Geris'])];
  }
  s.rosterVersion=1;
  changed=true;
 }
 if(s.rosterVersion===1){
  // Introduce Boo as an alternate without changing the active lineup or a custom entry.
  if(!s.players.some(name=>name.trim().toLowerCase()==='boo')){
   s.players.push('Boo');
   s.inactivePlayers=[...new Set([...(s.inactivePlayers||[]),'Boo'])];
  }
  s.rosterVersion=2;
  changed=true;
 }
 if(!s.lifeMode){
  s.lifeMode=!s.started&&!s.seeding?.active&&s.appearanceLimit===4?'balanced':'fixed';
  s.defaultNextLifeMode=s.started||s.seeding?.active;
  changed=true;
 }
 if(!s.catalogVersion){
  const rule=s.catalogRules?.overcooked;
  if(rule?.review&&rule.phases?.includes('groups')&&rule.duel?.includes(2))rule.review=false;
  s.catalogVersion=1;
  changed=true;
 }
 if(s.catalogVersion<2){
  for(const id of ['quixort','meccha-chameleon']){
   const rule=s.catalogRules?.[id];
   if(rule?.duel?.length===1&&rule.duel[0]===4)rule.duel=[2,3,4];
  }
  s.catalogVersion=2;
  changed=true;
 }
 if(s.catalogVersion<3){
  for(const id of ['pubg','tetris-online']){
   const rule=s.catalogRules?.[id];
   if(rule?.phases?.includes('groups')&&Array.isArray(rule.duel)&&!rule.duel.length)rule.duel=[2,3,4];
  }
  s.catalogVersion=3;
  changed=true;
 }
 if(s.catalogVersion<4){
  const rule=s.catalogRules?.pubg;
  if(rule)Object.assign(rule,{phases:['groups','salvation'],explicitPhases:true,salvationConfigured:true,reserve:null,review:false,duel:[],ffa:16,multi:[1,2,3,4].map(size=>({teams:4,size}))});
  s.catalogVersion=4;
  changed=true;
 }
 if(!Object.hasOwn(s,'seeding')){s.seeding={active:false,winners:[]};changed=true;}if(Array.isArray(s.rubrics)){const next=normalizeRubrics(s.rubrics);if(next.some((n,i)=>n!==s.rubrics[i])){s.rubrics=next;changed=true;}}if((s.championshipVersion||0)<2){
  const previousDefault=s.appearanceLimit===5||(!s.championshipVersion&&s.appearanceLimit===3);
  if(previousDefault||!Number.isInteger(s.appearanceLimit))s.appearanceLimit=4;
  s.championshipVersion=2;changed=true;
 }if(s.groups&&!Array.isArray(s.groups.eliminatedTeams)){Object.assign(s.groups,{eliminatedTeams:[],matchTarget:null,ceremony:null,firstPhaseClosed:false});changed=true;}if(![2,3,4].includes(s.teamCount)){s.teamCount=s.started?2:4;if(!s.started)s.captains=Array(4).fill('');changed=true;}if(!Number.isInteger(s.appearanceLimit)||s.appearanceLimit<1||s.appearanceLimit>30){s.appearanceLimit=4;changed=true;}if(!s.controllers||typeof s.controllers!=='object'||Array.isArray(s.controllers)){s.controllers={};changed=true;}if(!['A','B','both','off'].includes(s.clashMode)){s.clashMode='A';changed=true;}if(!Object.hasOwn(s,'clock')){s.clock=s.started&&!draftComplete(s)?newClock(now,teamIndices(s).map(()=>RESERVE_MS),true):null;changed=true;}
 if(!Object.hasOwn(s,'groups')){s.groups=draftComplete(s)?newGroups(s):null;changed=true;}if(s.groups&&!Number.isSafeInteger(s.groups.nextRoundId)){s.groups.nextRoundId=1;for(const r of s.groups.rounds){r.id=s.groups.nextRoundId++;r.legacy=true;}changed=true;}if(upgradeGroupDays(s))changed=true;
 const groups=s.groups;
 if(threeFFAFormat(s)&&!s.later&&groups?.schedule?.length===8&&
    !groups.rounds.length&&!groups.firstPhaseClosed&&!groups.eliminatedTeams?.length&&
    groups.schedule.every((slot,i)=>!slot.tie&&slot.mode===(i<6?'duel':'ffa'))){
  groups.schedule.push({teams:[0,1,2,3],mode:'ffa'});
  groups.matchTarget=groups.schedule.length;
  changed=true;
 }
 if(s.groups&&s.groups.ffaPoints==null){
  // Keep the original standings if a previous version already used them to
  // select playoff participants or eliminate a team.
  const decided=s.later||s.groups.firstPhaseClosed||s.groups.eliminatedTeams?.length||s.groups.schedule?.some(slot=>slot.tie);
  s.groups.ffaPoints=decided?1:GROUP_FFA_POINTS;
  changed=true;
 }
 const t=s.later;
 if(t?.finale&&!t.finale.roundTarget){t.finale.roundTarget=t.finale.rounds?.length===3?3:TOP_FOUR_ROUNDS;changed=true;}
 if(t?.phase==='assembly'&&!Number.isFinite(t.assemblyDeadline)){t.assemblyDeadline=now+ASSEMBLY_MS;changed=true;}
 if(t?.phase==='final'&&t.finale?.picks.length===3){const f=t.finale;
  const eligible=new Set(finalGames(s,f,true).map(g=>g.id));
  if(f.voteFormat!=='single-random-v1'||f.ballots?.some(b=>!eligible.has(b.ids[0]))){if(f.ballots?.length)f.voteReset=true;f.ballots=[];f.voteFormat='single-random-v1';f.voteId=s.rev+1;changed=true;}else if(!Number.isSafeInteger(f.voteId)){f.voteId=s.rev+1;changed=true;}}
 if(t?.phase==='final'&&t.presentation?.manual&&(t.presentation.bo5||t.presentation.scenes?.some(x=>['finalIntro','finalClash','finalPoint','finalShowdown','champion'].includes(x.kind)))){if(!Number.isFinite(t.presentation.at))t.presentation.at=now;t.presentation.manual=false;changed=true;}
 if(t&&!t.short&&activePlayers(s).length>10&&['odd','pairs'].includes(t.phase)&&!t.pendingRound&&!t.pairs?.length&&t.remaining?.length>=6&&t.remaining.length<=8&&new Set(t.remaining).size===t.remaining.length&&t.history.some(r=>r.stage==='survival')&&!t.history.some(r=>['alliances','salvation','odd'].includes(r.stage))){
  startIndividualSalvation(t,t.remaining);changed=true;
 }
 return changed;
}
function commitPick(s,name,t,now,automatic=false,randomIndex){
 const pick={name,team:current(s)};if(automatic)pick.automatic=true;
 s.picks.push(pick);s.clock=draftComplete(s)?null:newClock(now,t.bank);
 if(draftComplete(s))s.groups=newGroups(s,randomIndex);
}
function expirePick(s,now,randomIndex){
 const t=clockInfo(s,now);if(!t||t.paused||!t.expired)return false;
 const pool=available(s);if(!pool.length)return false;
 const index=randomIndex(pool.length);
 if(!Number.isInteger(index)||index<0||index>=pool.length)throw Error('Invalid random pick index');
 commitPick(s,pool[index],t,now,true,randomIndex);s.rev++;return true;
}

const BETA_PHASES={rescue:'FFA de rescate',lastSave:'Última salvación',salvation:'FFA de Salvación',privilege:'El Privilegio del Vencedor',assembly:'Asamblea Burundis',draft2:'Segundo Draft',survival:'Supervivencia Burundis',odd:'Clasificación individual',pairs:'Formación de parejas',alliances:'Alianzas Burundis',final:'Gran Final Burundis'};
function betaShuffle(list,rng){let a=list.slice();for(let i=a.length-1;i>0;i--){let j=chooseIndex(rng,i+1);[a[i],a[j]]=[a[j],a[i]];}return a;}
function betaCanStart(s){return !s.later&&draftComplete(s)&&teamCount(s)===4&&activeTeams(s).length===3&&!s.groups.rounds.some(r=>r.winner==='pending');}
function betaTurn(t){return t.order[t.cursor];}
function betaSurvival(t){t.phase='survival';t.startingLives=4;t.teams.forEach(x=>{x.lives=t.startingLives;x.eliminated=false;});t.tie=[];}
function canRecoverSalvation(s){
 const t=s.later;
 return !!t&&!t.short&&activePlayers(s).length>10&&['alliances','pairs','odd'].includes(t.phase)&&!t.pendingRound&&t.history.some(r=>r.stage==='survival')&&!t.history.some(r=>r.stage==='salvation')&&!t.archivedPairs;
}
function salvationPlayed(t){return t.history.filter(r=>r.stage==='salvation').length;}
function startIndividualSalvation(t,names){
 if(names.length<6||names.length>8||new Set(names).size!==names.length)throw Error('Se requieren 6–8 supervivientes.');
 Object.assign(t,{short:false,phase:'salvation',remaining:names.slice(),saved:[],ffaWins:Object.fromEntries(names.map(n=>[n,0])),pairs:[],finalists:[],presentation:null});
}
function afterSurvival(t){startIndividualSalvation(t,t.teams.filter(x=>!x.eliminated).flatMap(x=>x.members));}
function betaMatch(t){const r=t.bracket;if(!r||t.phase!=='alliances')return null;if(t.pairs.length===3)return r.direct!==null?{label:'Muerte súbita',teams:[0,1,2].filter(i=>i!==r.direct)}:{label:'Partida '+(r.step+1)+' de 4',teams:r.schedule[r.step]};const w=r.results;return [{label:'Upper · Semifinal 1',teams:r.schedule[0]},{label:'Upper · Semifinal 2',teams:r.schedule[1]},{label:'Upper · Clasificación',teams:[w[0]?.winner,w[1]?.winner]},{label:'Lower · Eliminación',teams:[w[0]?.loser,w[1]?.loser]},{label:'Lower · Clasificación',teams:[w[2]?.loser,w[3]?.winner]}][w.length];}
function betaKey(x){return String(x||'').trim().normalize('NFKC').toLowerCase().replace(/\s+/g,' ').replace(/[’‘]/g,"'");}

// Later-phase game pool. Only explicitly supported tournament modes enter the roulette.
// The organizer can confirm another game's compatibility manually.
const BETA_GAMES=CATALOG_DEFAULTS;
function survivalFormat(counts,mode){return counts.join(' vs ')+(mode==='ffa'?' · FFA individual':' · Equipos');}
function betaRoundSpec(t,teams,size,mode){
 if(!t)throw Error('Fase no disponible.');
 if(t.phase==='survival'){
  const ids=t.tie.length?t.tie:teams;
  if(!t.tie.length&&(!Array.isArray(ids)||ids.length!==3))throw Error('Supervivencia requiere tres equipos.');
  if(!Array.isArray(ids)||ids.length<2||ids.length>3||new Set(ids).size!==ids.length||ids.some(i=>!Number.isInteger(i)||!t.teams[i]||t.teams[i].eliminated))throw Error('Enfrentamiento inválido.');
  const members=ids.map(i=>t.teams[i].members),max=Math.min(...members.map(x=>x.length));if(!Number.isInteger(size)||size<1||size>max)throw Error('Cupo no disponible.');
  mode=mode||(ids.length===3?'ffa':'duel');if(!['ffa',ids.length===2?'duel':'multi'].includes(mode))throw Error('Modalidad inválida.');return {stage:t.tie.length?'survivalTie':'survival',teams:ids.slice(),size,mode,members,format:survivalFormat(ids.map(()=>size),mode)};
 }
 if(t.phase==='salvation'||t.phase==='rescue')return {stage:t.phase,teams:t.remaining.slice(),size:1,mode:'ffa',members:t.remaining.map(n=>[n]),format:t.remaining.length+' jugadores · FFA'};
 if(t.phase==='odd')return {stage:'odd',teams:t.remaining.slice(),size:1,mode:'ffa',members:t.remaining.map(n=>[n]),format:t.remaining.length+' jugadores · FFA'};
 if(t.phase==='alliances'){const r=betaMatch(t);if(!r)throw Error('Partida no disponible.');return {stage:'alliances',teams:r.teams.slice(),size:2,mode:'duel',members:r.teams.map(i=>t.pairs[i]),format:'2 vs 2'};}
 throw Error('No hay ronda para esta fase.');
}
function betaUsed(s,t,title){const key=betaKey(title);const g=catalogGames(s).find(x=>betaKey(x.name)===key);return g?catalogUsed(s,g):key==='fall guys'||(s.groups?.rounds||[]).some(r=>!r.cancelled&&betaKey(r.title)===key)||t.history.some(r=>betaKey(r.game)===key);}
function betaGameFits(s,g,spec){
 const count=spec.members.length;
 return catalogMode(g,spec.mode,count,spec.size)&&spec.size<=perTeamGameCap(gameRule(s,g.id),count);
}
function preferredFormats(s,g,specs){
 const rule=gameRule(s,g.id),fits=specs.filter(spec=>betaGameFits(s,g,spec));
 const preferred=fits.filter(spec=>inputsFit(s,rule,spec.members,spec.size));
 return preferred.length?preferred:fits;
}
function betaGamePool(s,t,spec,reuse=false){
 return drawOptions(s,t).filter(({game,formats})=>(reuse||!catalogUsed(s,game))&&formats.some(f=>f.stage===spec.stage&&f.size===spec.size&&f.mode===spec.mode)).map(x=>x.game);
}
function rouletteSpecs(t){
 if(t.phase==='final'){
  const f=finalState(t),{tied}=finalTable(t,f);
  if(!tied&&f.rounds.length>=topFourRounds(t))return [];
  const teams=tied||t.finalists;
  const ffa={stage:'top4',teams:teams.slice(),size:1,mode:'ffa',members:teams.map(n=>[n]),format:teams.length+' jugadores · FFA'};
  return tied?.length===2?[{...ffa,mode:'duel',format:'1 vs 1'},ffa]:[ffa];
 }
 if(t.phase!=='survival')return [betaRoundSpec(t)];
 const ids=t.tie.length?t.tie:t.teams.map((_,i)=>i);
 const specs=[],max=Math.min(...ids.map(i=>t.teams[i].members.length));
 for(let size=1;size<=max;size++)for(const mode of [t.tie.length?'duel':'multi','ffa'])specs.push(betaRoundSpec(t,ids,size,mode));
 return specs;
}
// In Supervivencia (including its tie-break), choose the greatest equal
// representative count, preferring sizes supported by the declared controllers.
// Only modalities tied at that maximum remain eligible for random selection.
function maximalSurvivalFormats(s,g,specs){
 const fits=preferredFormats(s,g,specs);
 const max=Math.max(0,...fits.map(f=>f.size));
 return fits.filter(f=>f.size===max);
}
function survivalOverrideOptions(s,now=Date.now()){
 const t=s.later,p=t?.pendingRound;
 if(t?.phase!=='survival'||!p||!['survival','survivalTie'].includes(p.stage)||!Array.isArray(p.representatives)||now<p.revealAt||prizePending(s)||transitionStatus(t,now))return [];
 const game=gameById(p.gameId,s);if(!game)return [];
 return preferredFormats(s,game,rouletteSpecs(t).filter(f=>f.stage===p.stage&&f.teams.length===p.teams.length&&f.teams.every((id,i)=>id===p.teams[i])));
}
function survivalRoundAdjustment(s,now=Date.now()){
 const p=s.later?.pendingRound;if(!p||p.lineupLocked)return null;
 const options=survivalOverrideOptions(s,now),max=Math.max(0,...options.map(f=>f.size)),formats=options.filter(f=>f.size===max);
 if(!formats.length||formats.some(f=>f.size===p.size&&f.mode===p.mode))return null;
 return {formats,spec:formats.find(f=>f.mode===p.mode)||formats[0]};
}
function applySurvivalOverride(s,p,spec,formats,now,policy){
 Object.assign(p,{id:s.rev+1,size:spec.size,mode:spec.mode,format:spec.format,formatPolicy:policy,formatCandidates:formats.map(f=>({size:f.size,mode:f.mode,format:f.format})),representatives:p.teams.map(()=>[]),requirements:gameRule(s,p.gameId),lineupDeadline:now+LINEUP_MS,lineupLocked:false});
 delete p.controllersConfirmed;
 if(needsRoundControllers(s,p))delete p.lineupDeadline;
 delete p.lineupClosedAt;delete p.matchReadyAt;delete p.automaticRepresentatives;
 if(!s.later.presentation?.transition)delete s.later.presentation;
}
function drawOptions(s,t){
 const specs=rouletteSpecs(t);
 if(!specs.length)return [];
 const stage=specs[0].stage,phase=stage==='rescue'?'groups':stage==='alliances'&&t.short?'shortPairs':['odd','survivalTie'].includes(stage)?'survival':stage;
 // Keep one sector per title. In a two-player playoff prefer the head-to-head
 // format for games that also support FFA.
 if(stage==='top4'){
  const count=specs[0].teams.length;
  return finalGames(s,finalState(t),false,count).map(game=>{
   const mode=count===2&&topFourDuel(game)?'duel':'ffa';
   return {game,formats:specs.filter(spec=>spec.mode===mode)};
  });
 }
 const base=catalogAllocation(s,null,stage),fresh=[],fallback=[];
 for(const game of catalogGames(s)){
  if(!catalogPhase(game,phase)||!gameRule(s,game.id).roulette)continue;
  if(game.id==='pubg'&&(stage!=='salvation'||![6,7,8].includes(t.remaining.length)))continue;
  const formats=t.phase==='survival'?maximalSurvivalFormats(s,game,specs):specs.filter(spec=>betaGameFits(s,game,spec));
  if(!formats.length)continue;
  if(catalogUsed(s,game))continue;
  const after=catalogAllocation(s,game.id,stage);
  if(base.rows.some((r,i)=>after.rows[i].covered<r.covered)){
   // A short catalog must still offer an unused, explicitly eligible rescue game.
   if(stage==='rescue')fallback.push({game,formats,covered:after.covered});
   continue;
  }
  fresh.push({game,formats});
 }
 if(!fresh.length&&fallback.length){
  const best=Math.max(...fallback.map(x=>x.covered));
  return fallback.filter(x=>x.covered===best).map(({game,formats})=>({game,formats}));
 }
 return fresh;
}

function laterTeamRoster(t,p,team){return (p.stage==='alliances'?t.pairs[team]:t.teams[team]?.members)||[];}
function canChooseLaterLineup(t,p,team,actor,host){return p.teams.includes(team)&&(host||(p.stage==='alliances'?t.pairs[team]?.includes(actor):t.teams[team]?.captain===actor));}
function laterLineupOpen(p,now){return Array.isArray(p?.representatives)&&!p.lineupLocked&&now>=p.revealAt&&now<p.lineupDeadline;}
function flexibleLineup(p){return p.stage==='survival'||p.stage==='survivalTie';}
function validLaterCount(p,count){return count>=1&&count<=p.size&&(flexibleLineup(p)||count===p.size);}
function laterMinKeys(s,t,p,team){const members=laterTeamRoster(t,p,team),pads=members.filter(n=>s.controllers[n]===true).length;return Math.max(0,(flexibleLineup(p)?1:p.size)-pads);}
function otherKeyboardSlots(s,t,p,index){
 return p.teams.reduce((sum,team,i)=>{
  if(i===index)return sum;
  const ready=p.representatives[i];
  return sum+(ready.length?ready.filter(n=>s.controllers[n]!==true).length:laterMinKeys(s,t,p,team));
 },0);
}
function validateLaterLineup(s,t,p,team,names){
 const i=p.teams.indexOf(team),rule=p.requirements||gameRule(s,p.gameId),members=laterTeamRoster(t,p,team);
 if(i<0||!Array.isArray(names)||!validLaterCount(p,names.length)||new Set(names).size!==names.length||names.some(n=>!members.includes(n)))throw Error(flexibleLineup(p)?'Elige de 1 a '+p.size+' jugadores distintos de tu equipo.':'Confirma la pareja completa.');
 const keys=names.filter(n=>s.controllers[n]!==true).length;
 if(rule.controllerOnly&&keys||keys>rule.maxKeyboardPerTeam)throw Error('La selección no cumple los requisitos de controles.');
 const others=otherKeyboardSlots(s,t,p,i);
 if(keys+others>rule.maxKeyboard)throw Error('Reserva suficientes controles para los otros equipos.');
}
function lockLaterLineups(s,t,p,now){
 if(p.representatives.some(x=>!x.length))return false;
 p.teams.forEach((team,i)=>validateLaterLineup(s,t,p,team,p.representatives[i]));
 if(flexibleLineup(p))p.format=survivalFormat(p.representatives.map(ns=>ns.length),p.mode);
 p.lineupLocked=true;p.lineupClosedAt=now;p.matchReadyAt=now+5000;return true;
}
function applyLaterLineup(s,t,a,role,actor,now){
 const p=t.pendingRound,team=a.team,i=p?.teams.indexOf(team);
 if(!p||a.roundId!==p.id||needsRoundControllers(s,p)||!laterLineupOpen(p,now)||!canChooseLaterLineup(t,p,team,actor,role==='host'))throw Error('Alineación no disponible o acceso inválido.');
 validateLaterLineup(s,t,p,team,a.names);p.representatives[i]=a.names.slice();lockLaterLineups(s,t,p,now);
}
function advanceLaterLineups(s,now=Date.now(),rng){if(prizePending(s))return false;
 const t=s.later,p=t?.pendingRound;if(!Array.isArray(p?.representatives)||p.lineupLocked||now<p.lineupDeadline)return false;
 if(needsRoundControllers(s,p))return false;
 const before=betaPresentationBefore(t);
 p.automaticRepresentatives=[];
 p.teams.forEach((team,i)=>{if(p.representatives[i].length)return;
  const pool=betaShuffle(laterTeamRoster(t,p,team),rng),pads=pool.filter(n=>s.controllers[n]===true),keys=pool.filter(n=>s.controllers[n]!==true);
  const rule=p.requirements||gameRule(s,p.gameId);
  const reserved=otherKeyboardSlots(s,t,p,i);
  const allowed=rule.controllerOnly?0:Math.max(0,Math.min(rule.maxKeyboardPerTeam,rule.maxKeyboard-reserved));
  const chosen=pads.concat(keys.slice(0,allowed)).slice(0,p.size);
  validateLaterLineup(s,t,p,team,chosen);p.representatives[i]=chosen;p.automaticRepresentatives.push(team);
 });
 if(!lockLaterLineups(s,t,p,now))throw Error('No fue posible completar representantes.');
 betaPresentation(s,{type:'betaLineupReady'},before,now);s.rev++;return true;
}
function manualSurvivalFormats(s,t,game){
 return preferredFormats(s,game,rouletteSpecs(t)).sort((a,b)=>b.size-a.size);
}
function betaSelectRound(s,t,a,now,rng,host){
 const manual=a.manual===true;
 if(manual&&(!host||t.phase!=='survival'||a.roulette))throw Error('Selección manual exclusiva del organizador en Supervivencia.');
 if(t.pendingRound)throw Error('Primero termina o cancela la ronda actual.');
 if(!manual&&!a.roulette)throw Error('Usa la ruleta para sortear la partida.');
 const options=drawOptions(s,t);
 if(!options.length)throw Error(t.phase==='final'?'No quedan juegos nuevos habilitados para esta ronda del Top 4.':'No quedan juegos compatibles sin afectar las reservas.');
 // One equal sector per title, then a uniform draw among eligible modalities (maximal capacity in Supervivencia).
 const entry=manual?options.find(x=>x.game.id===a.gameId):options[chooseIndex(rng,options.length)];
 if(!entry)throw Error('Este juego ya no está disponible para esta ronda.');
 const game=entry.game,formats=manual?manualSurvivalFormats(s,t,game):entry.formats;
 const spec=manual?formats.find(f=>f.mode===a.mode&&f.size===a.size):formats[chooseIndex(rng,formats.length)];
 if(!spec)throw Error('Modalidad o cupo incompatible con esta ronda.');
 const revealAt=manual?now:now+ROULETTE_MS;
 t.pendingRound={id:s.rev+1,stage:spec.stage,teams:spec.teams,size:spec.size,mode:spec.mode,format:spec.format,game:game.name,gameId:game.id,reuse:catalogUsed(s,game),selectedAt:now,revealAt,candidates:manual?[]:options.map(x=>x.game.name)};
 if(['survival','survivalTie'].includes(spec.stage))Object.assign(t.pendingRound,{formatPolicy:manual?'host-manual':'max-capacity',formatCandidates:formats.map(f=>({size:f.size,mode:f.mode,format:f.format}))});
 if(['survival','survivalTie','alliances'].includes(spec.stage))Object.assign(t.pendingRound,{representatives:spec.teams.map(()=>[]),requirements:gameRule(s,game.id),lineupLocked:false,lineupDeadline:revealAt+LINEUP_MS});
 if(t.pendingRound.representatives&&needsRoundControllers(s,t.pendingRound))delete t.pendingRound.lineupDeadline;
 recordGameDraw(s,game);
}

function betaGame(s,t,a,stage,teams,winner,now,extra={}){
 const p=t.pendingRound;if(!p||p.stage!==stage||p.teams.length!==teams.length||p.teams.some((x,i)=>x!==teams[i]))throw Error('Primero elige un juego para este enfrentamiento.');
 if(p.revealAt>now)throw Error('Espera a que termine la ruleta.');
 if(Array.isArray(p.representatives)&&(!p.lineupLocked||now<p.matchReadyAt))throw Error('Espera a que se confirmen y presenten los representantes.');
 recordGameDraw(s,{id:p.gameId,name:p.game});t.history.push({stage,game:p.game,teams:teams.slice(),winner,at:now,format:p.format,size:p.size,gameId:p.gameId,...(p.representatives?{representatives:p.representatives.map(ns=>ns.slice())}:{}),...extra});t.pendingRound=null;
}
function betaFinish(t,ids){t.qualified=ids;t.finalists=ids.flatMap(i=>t.pairs[i]);t.finalFormat={bestOf:5,winsToAdvance:3,mode:'duel',size:1};t.phase='final';}

const TOP_FOUR_ROUNDS=4;
function topFourRounds(t){return t?.finale?.roundTarget===3?3:TOP_FOUR_ROUNDS;}
function finalState(t){
 return t.finale||{roundTarget:TOP_FOUR_ROUNDS,rounds:[],ties:[],picks:[],ballots:[],wins:[],started:false};
}
function advanceFinalAutostart(s,now=Date.now(),rng){if(prizePending(s))return false;const t=s.later,f=t?.finale;if(t?.phase!=='final'||!f||f.picks.length!==5||f.champion||f.started||transitionStatus(t,now))return false;const before=betaPresentationBefore(t);applyFinal(s,{type:'betaFinalStart'},true,null,rng,now);betaPresentation(s,{type:'betaFinalStart'},before,now);s.rev++;return true;}
const PODIUM_LIMIT=100;
function savePodiumLabels(s,a,role){
 if(role!=='host')throw Error('Solo la organización puede editar el podio.');
 if(a.rev!==s.rev)throw Error('El torneo cambió. Revisa el podio antes de guardar.');
 const fields=[a.first,a.second];
 if(fields.some(v=>typeof v!=='string'||v.length>PODIUM_LIMIT||/[\u0000-\u001F\u007F]/.test(v)))throw Error('Usa nombres de hasta 100 caracteres.');
 const [first,second]=fields.map(v=>v.trim());
 s.podiumLabels={first,second};
 s.rev++;
 return s;
}
function recordPodiumLabels(s,id){
 if(!s.podiumLabels)return;
 s.podiumEditions={...s.podiumEditions,[id]:{...s.podiumLabels}};
}
function publicTournamentState(s,host=false){
 if(!host){s={...s};delete s.podiumLabels;delete s.podiumEditions;}
 const f=s.later?.finale,p=publicPrizeState(s,host);return {...s,...(p?{prizes:p}:{}),...(f?{later:{...s.later,finale:{...f,ballots:[]}}}:{})};}
// Earlier results only stored an ordered list. Their positions remain 1, 2, 3, 4.
function topFourPlace(result,i){return result.places?.[i]??i+1;}
function topFourPoints(result,i){return 5-topFourPlace(result,i);}
function topFourPlaceError(places,count){
 if(!Array.isArray(places)||places.length!==count)return 'Asigna un puesto a cada jugador.';
 for(let i=0;i<count;i++){
  const place=places[i];
  if(!Number.isInteger(place)||place<1||place>count)return 'Asigna un puesto válido a cada jugador.';
  // Competition ranking: each group starts after everyone who placed ahead.
  if(place!==i+1&&(!i||place!==places[i-1])){
   if(!i)return 'Falta el 1.º lugar.';
   return 'Después del '+places[i-1]+'.º lugar corresponde el '+(i+1)+'.º, salvo que compartan puesto.';
  }
 }
 return '';
}
function finalTable(t,f){
 const scores=new Map(t.finalists.map(n=>[n,0]));
 for(const r of f.rounds)r.order.forEach((n,i)=>scores.set(n,scores.get(n)+topFourPoints(r,i)));
 // Tiebreaks refine an equal score without awarding points. A shared place
 // can leave a smaller group still tied for a finalist slot.
 function compare(a,b){
  const diff=scores.get(b)-scores.get(a);
  if(diff)return diff;
  for(const r of f.ties){
   const i=r.order.indexOf(a),j=r.order.indexOf(b);
   if(i<0||j<0)continue;
   const delta=topFourPlace(r,i)-topFourPlace(r,j);
   if(delta)return delta;
  }
  return 0;
 }
 const table=t.finalists.slice().sort(compare),places=new Map();
 table.forEach((n,i)=>places.set(n,i&&compare(n,table[i-1])===0?places.get(table[i-1]):i+1));
 const tied=table.slice(0,2).map(n=>table.filter(x=>places.get(n)===places.get(x))).find(group=>group.length>1);
 return {table,scores,places,tied:f.rounds.length>=topFourRounds(t)?tied:null};
}
// Compare titles as well as IDs: old/custom entries can name the same game differently.
function finalTitleKey(name){
 const key=finalExclusiveKey(betaKey(name).normalize('NFKD').replace(/\p{M}/gu,'').replace(/[._-]+/g,' ').replace(/\s+/g,' ').trim());
 const aliases=new Map([['cs2','counter strike 2'],['chess','ajedrez'],['english checkers','damas inglesas'],['english draughts','damas inglesas'],['checkers','damas inglesas'],['chinese checkers','damas chinas'],['super smash brothers melee','super smash bros. melee']]);return aliases.get(key)||key;
}
// A Top 4 playoff uses one player on each side, independently of the
// team sizes configured for earlier phases. Never borrow BO5-only titles.
function topFourDuel(g){
 return !!g.duel?.length&&g.phases.some(p=>p!=='final')&&(!g.reserve||g.reserve==='top4');
}
function topFourExclusion(s,g,size){
 if(g.seed)return 'Clasificación de capitanes';
 if(catalogUsed(s,g))return 'Ya sorteado o jugado';
 if(g.review)return 'Modalidad pendiente de confirmar';
 if(g.id==='pubg')return 'Exclusivo de Grupos y Salvación';
 const duel=topFourDuel(g);
 const rule=gameRule(s,g.id);
 if(!rule.roulette)return 'Fuera de la ruleta';
 if(size===2&&duel)return rule.maxPlayers>=2?'':'Cupo insuficiente para 2 jugadores';
 if(duel&&(!catalogPhase(g,'top4')||!g.ffa))return 'Solo desempate 1 vs 1';
 if(!catalogPhase(g,'top4'))return g.phases.length===1&&g.phases[0]==='final'?'Exclusivo de la Gran Final':'Top 4 desactivado';
 if(!g.ffa)return 'FFA desactivado';
 if(!catalogMode(g,'ffa',size,1)||rule.maxPlayers<size)return 'Cupo insuficiente para '+size+' jugadores';
 return '';
}
function finalGames(s,f,duel,size=4){
 const catalog=catalogGames(s);
 if(duel){
  // Only this series consumes titles. Earlier phases do not affect the BO5.
  const picks=f?.picks||[];
  const ids=new Set(picks.map(g=>g.id)),titles=new Set(picks.map(g=>finalTitleKey(g.name)));
  return catalog.filter(g=>{
   const title=finalTitleKey(g.name);
   if(!catalogPhase(g,'final')||!g.duel.includes(1)||ids.has(g.id)||titles.has(title))return false;
   ids.add(g.id);titles.add(title);return true;
  });
 }
 const used=new Set([...f.rounds,...f.ties].map(r=>r.id));
 return catalog.filter(g=>!used.has(g.id)&&!topFourExclusion(s,g,size));
}
function applyFinal(s,a,host,actor,rng,now){
 const t=s.later,f=finalState(t),{table,tied}=finalTable(t,f);
 const requireRule=(ok,msg)=>{if(!ok)throw Error(msg);};
 if(f.rounds.length<topFourRounds(t)||tied){
  const players=tied||t.finalists;
  requireRule(host&&a.type==='betaFinalRank','El organizador registra las posiciones.');
  const pending=t.pendingRound;
  requireRule(pending?.stage==='top4'&&pending.gameId===a.id&&pending.revealAt<=now,'Espera el resultado de la ruleta.');
  const game=gameById(a.id,s);
  requireRule(game&&Array.isArray(a.order)&&a.order.length===players.length&&new Set(a.order).size===players.length&&a.order.every(n=>players.includes(n)),'Incluye a cada participante una sola vez.');
  const places=a.places===undefined?players.map((_,i)=>i+1):a.places;
  const error=topFourPlaceError(places,players.length);
  requireRule(!error,error);
  recordGameDraw(s,game);t.pendingRound=null;
  (tied?f.ties:f.rounds).push({id:game.id,name:game.name,order:a.order.slice(),places:places.slice()});
 }else if(f.picks.length<3){
  const games=finalGames(s,f,true);
  requireRule(games.length>=5-f.picks.length,'Habilita cinco juegos 1 vs 1 distintos para el BO5.');
  const owner=table[f.picks.length===2?1:0],g=games.find(g=>g.id===a.id);
  requireRule(a.type==='betaFinalPick'&&(host||actor===owner)&&g,'Selección de finalista inválida.');
  f.picks.push({id:g.id,name:g.name,owner});recordGameDraw(s,g);if(f.picks.length===3){f.voteId=s.rev+1;f.voteFormat='single-random-v1';}
 }else if(f.picks.length<5){
  const games=finalGames(s,f,true),eligible=new Set(games.map(g=>g.id));
  requireRule(f.picks.length===3&&games.length>=2,'Se necesitan dos juegos 1 vs 1 distintos para cerrar la votación.');
  if(a.type==='betaFinalVote'){
   requireRule(actor&&!table.slice(0,2).includes(actor)&&Array.isArray(a.ids)&&a.ids.length===1&&eligible.has(a.ids[0]),'Elige un solo juego como miembro de la comunidad.');
   requireRule(Number.isSafeInteger(a.voteId)&&a.voteId===f.voteId,'La votación cambió.');
   requireRule(!f.ballots.some(b=>b.actor===actor),'Tu voto ya fue registrado y no se puede modificar.');
   f.ballots.push({actor,ids:a.ids.slice()});
  }else{
   requireRule(host&&a.type==='betaFinalClose','Solo el organizador puede cerrar la votación.');
   const manual=a.override===true;
   let community;
   if(manual){requireRule(Array.isArray(a.ids)&&a.ids.length===1&&eligible.has(a.ids[0]),'Selecciona un juego disponible para sustituir el resultado de la comunidad.');community=games.find(g=>g.id===a.ids[0]);}
   else{
    requireRule(f.ballots.length>0,'No hay votos; puedes elegir manualmente el juego de la comunidad.');
    const counts=games.map(g=>({game:g,votes:f.ballots.filter(b=>b.ids.includes(g.id)).length})),max=Math.max(...counts.map(x=>x.votes)),leaders=counts.filter(x=>x.votes===max);
    community=leaders[leaders.length===1?0:chooseIndex(rng,leaders.length)].game;
   }
   const remaining=games.filter(g=>g.id!==community.id);
   const random=remaining[chooseIndex(rng,remaining.length)];
   f.picks.push({id:community.id,name:community.name,owner:manual?'Organizador':'Comunidad'},
    {id:random.id,name:random.name,owner:'Sorteo Burundis'});
   recordGameDraw(s,community);recordGameDraw(s,random);
   f.voteFormat='single-random-v1';f.voteResult={manual,closedAt:now,ids:[community.id],randomId:random.id};f.started=true;
  }
 }else{
  requireRule(host&&!f.champion,'Serie cerrada o acceso inválido.');
  if(!f.started){requireRule(a.type==='betaFinalStart','Inicia la partida.');f.started=true;}
  else{requireRule(a.type==='betaFinalWin'&&table.slice(0,2).includes(a.winner),'Ganador inválido.');
   f.wins.push(a.winner);f.started=true;if(f.wins.filter(n=>n===a.winner).length===3){f.started=false;f.champion=a.winner;const runnerUp=table.slice(0,2).find(n=>n!==a.winner);recordPodiumLabels(s,s.rev+1);s.champions=[...(s.champions||[]),{id:s.rev+1,at:now,champion:a.winner,runnerUp,score:[3,f.wins.filter(n=>n===runnerUp).length],games:f.picks.slice(0,f.wins.length).map((g,i)=>({name:g.name,winner:f.wins[i]}))}];}}
 }
 t.finale=f;
}

const ASSEMBLY_MS=300000,DRAFT2_PICK_MS=60000;
function startDraft2Clock(t,now,delay=0){t.draft2StartsAt=now+delay;t.draft2Deadline=t.draft2StartsAt+DRAFT2_PICK_MS;}
function commitDraft2Pick(t,name,now,automatic=false){const i=betaTurn(t);t.teams[i].members.push(name);t.draftPool=t.draftPool.filter(n=>n!==name);t.cursor++;if(automatic)t.automaticDraft2Picks=[...(t.automaticDraft2Picks||[]),{name,team:i}];if(!t.draftPool.length){delete t.draft2StartsAt;delete t.draft2Deadline;betaSurvival(t);}else startDraft2Clock(t,now);}
function advanceDraft2(s,now=Date.now(),rng){if(prizePending(s))return false;const t=s.later;if(t?.phase!=='draft2'||!t.draftPool?.length)return false;if(!Number.isFinite(t.draft2Deadline)){startDraft2Clock(t,now);s.rev++;return true;}if(now<t.draft2Deadline)return false;const before=betaPresentationBefore(t),name=t.draftPool[chooseIndex(rng,t.draftPool.length)];commitDraft2Pick(t,name,now,true);betaPresentation(s,{type:'betaPick'},before,now);s.rev++;return true;}
function closeAssembly(t,now,rng){
 const counts=Object.fromEntries(t.pool.map(n=>[n,t.votes.filter(v=>v.to===n).length]));
 t.nullVotes=t.pool.filter(n=>!t.votes.some(v=>v.from===n));t.assemblyClosedAt=now;
 t.ranking=[...new Set(Object.values(counts))].sort((a,b)=>b-a).flatMap(v=>betaShuffle(t.pool.filter(n=>counts[n]===v),rng).map(name=>({name,votes:v})));
 const need=t.protected?2:3,cs=t.ranking.slice(0,need).map(x=>x.name);
 t.teams=t.protected?[{...t.protected,members:t.protected.members.slice()}]:[];
 t.teams.push(...cs.map(captain=>({captain,members:[captain]})));
 t.draftPool=t.pool.filter(n=>!cs.includes(n));t.order=t.draftPool.map((_,i)=>(t.protected?1:0)+i%need);t.cursor=0;t.phase='draft2';startDraft2Clock(t,now,6800);
}
function expireAssembly(s,now=Date.now(),rng){if(prizePending(s))return false;
 const t=s.later;if(t?.phase!=='assembly'||!Number.isFinite(t.assemblyDeadline)||now<t.assemblyDeadline)return false;
 const before=betaPresentationBefore(t);closeAssembly(t,now,rng);betaPresentation(s,{type:'betaAssemblyTimeout'},before,now);s.rev++;return true;
}

const ALLIANCE_NEGOTIATION_MS=180000;
function pairNegotiationFree(t){
 const locked=new Set((t.pairNegotiation?.locked||[]).flatMap(x=>x.members));
 return t.remaining.filter(n=>!locked.has(n));
}
function pairNegotiationOpen(t,now){
 return t?.phase==='pairs'&&Number.isFinite(t.pairNegotiation?.deadline)&&now<t.pairNegotiation.deadline;
}
function newPairNegotiation(t,now,id=null){
 if(![6,8].includes(t.remaining?.length)||new Set(t.remaining).size!==t.remaining.length)throw Error('Se requieren seis u ocho jugadores distintos para formar alianzas.');
 return {id,startedAt:now,deadline:now+ALLIANCE_NEGOTIATION_MS,locked:[],offers:[],nextOfferId:1};
}
function samePair(a,b){return a.length===2&&b.length===2&&a.every(n=>b.includes(n));}
function commitAlliancePairs(t,entries,now,rng,ffaWins,reason){
 const p=entries.map(x=>x.members);
 if(![6,8].includes(t.remaining.length)||p.length!==t.remaining.length/2||p.some(x=>!Array.isArray(x)||x.length!==2)||new Set(p.flat()).size!==t.remaining.length||p.flat().some(n=>!t.remaining.includes(n)))throw Error('Cada jugador debe estar en exactamente una pareja.');
 if(p.length===3){
  const wins=t.short?t.remaining.map(n=>t.ffaWins?.[n]):ffaWins??t.remaining.map(n=>t.ffaWins?.[n]??0);
  if(!Array.isArray(wins)||wins.length!==6||wins.some(x=>!Number.isInteger(x)||x<0)||wins.reduce((sum,x)=>sum+x,0)>5)throw Error('Revisa las victorias de los cinco juegos FFA.');
  t.ffaWins=Object.fromEntries(t.remaining.map((name,i)=>[name,wins[i]]));
 }
 const n=betaShuffle([0,1,2,3],rng);
 t.pairs=p.map(x=>x.slice());
 t.bracket={cycle:1,step:0,wins:p.map(()=>0),direct:null,schedule:p.length===3?betaShuffle([[0,1],[1,2],[0,2]],rng):[n.slice(0,2),n.slice(2)],results:[],annulled:[],eliminated:[]};
 t.pairNegotiation={...(t.pairNegotiation||newPairNegotiation(t,now)),locked:entries.map(x=>({members:x.members.slice(),source:x.source})),offers:[],closedAt:now,reason};
 t.phase='alliances';
}
function finishAllianceNegotiation(t,now,rng,reason,ffaWins){
 const locked=t.pairNegotiation?.locked||[],free=betaShuffle(pairNegotiationFree(t),rng),entries=locked.concat(Array.from({length:free.length/2},(_,i)=>({members:free.slice(i*2,i*2+2),source:reason==='timeout'?'timeout':'random'})));
 commitAlliancePairs(t,entries,now,rng,ffaWins,reason);
}
function lockAlliancePair(t,a,b,source,now,rng){
 const q=t.pairNegotiation,free=pairNegotiationFree(t);
 if(a===b||!free.includes(a)||!free.includes(b))throw Error('Uno de los jugadores ya no está disponible.');
 q.locked.push({members:[a,b],source});
 q.offers=q.offers.filter(o=>![a,b].includes(o.from)&&![a,b].includes(o.to));
 const rest=pairNegotiationFree(t);
 if(rest.length===2){
  q.locked.push({members:rest,source:'lastTwo'});
  q.offers=[];
 }
 if(pairNegotiationFree(t).length===0)commitAlliancePairs(t,q.locked,now,rng,undefined,'completed');
}
// Start only after the previous ceremony/cinematic is over; expire against persisted server time.
function advancePairNegotiation(s,now=Date.now(),rng){if(prizePending(s))return false;
 const t=s.later;
 if(t?.phase!=='pairs')return false;
 if(!t.pairNegotiation){
  if(transitionStatus(t,now)||betaPresentationFrame(t.presentation,now))return false;
  t.pairNegotiation=newPairNegotiation(t,now,s.rev+1);s.rev++;return true;
 }
 if(!Number.isFinite(t.pairNegotiation.deadline)||now<t.pairNegotiation.deadline)return false;
 const before=betaPresentationBefore(t);
 finishAllianceNegotiation(t,now,rng,'timeout');
 betaPresentation(s,{type:'betaPairTimeout'},before,now);s.rev++;return true;
}
function applyPairNegotiation(t,a,host,actor,now,rng){
 if(!pairNegotiationOpen(t,now))throw Error('La negociación no está abierta o el tiempo se ha agotado.');
 const q=t.pairNegotiation,free=pairNegotiationFree(t);
 if(a.type==='betaPairAdminLock'){
  if(!host)throw Error('Solo el organizador puede asignar una pareja.');
  lockAlliancePair(t,a.first,a.second,'manual',now,rng);return;
 }
 if(!Number.isSafeInteger(a.negotiationId)||a.negotiationId!==q.id)throw Error('La negociación cambió. Actualiza la pantalla.');
 if(!actor||!free.includes(actor))throw Error('Solo un jugador disponible puede negociar su propia alianza.');
 if(a.type==='betaPairOffer'){
  if(a.to===actor||!free.includes(a.to))throw Error('El jugador elegido no está disponible.');
  if(q.offers.some(o=>o.from===actor&&o.to===a.to))throw Error('Ya tienes una propuesta pendiente para ese jugador.');
  q.offers=q.offers.filter(o=>o.from!==actor);
  q.offers.push({id:q.nextOfferId++,from:actor,to:a.to});
  return;
 }
 if(a.type==='betaPairCancel'){
  const o=q.offers.find(o=>o.id===a.offerId&&o.from===actor);
  if(!o)throw Error('La propuesta ya no está disponible.');
  q.offers=q.offers.filter(x=>x.id!==o.id);return;
 }
 if(a.type==='betaPairRespond'){
  const o=q.offers.find(o=>o.id===a.offerId&&o.to===actor);
  if(!o||!free.includes(o.from)||typeof a.accept!=='boolean')throw Error('La propuesta ya no está disponible.');
  if(a.accept)lockAlliancePair(t,o.from,actor,'mutual',now,rng);
  else q.offers=q.offers.filter(x=>x.id!==o.id);
  return;
 }
 throw Error('Acción de alianza inválida.');
}
function groupCeremonyUntil(s){const c=s.groups?.ceremony;return !c?.pending&&!c?.skippedAt&&Number.isFinite(c?.at)&&Array.isArray(c.names)&&c.names.length?c.at+(c.names.length+1)*6500:0;}
function transitionUntil(t){const p=t?.presentation;return p?.transition&&!p.released&&Number.isFinite(p.at)&&Array.isArray(p.scenes)?p.at+p.scenes.reduce((sum,x)=>sum+x.ms,0):0;}
function transitionStatus(t,now){const p=t?.presentation;if(!p?.transition||p.released)return null;if(p.manual&&p.at===null)return 'waiting';if(transitionUntil(t)>now)return 'running';return p.manual?'ready':null;}
function groupCeremonyBlocked(s,now){return !!s.groups?.ceremony?.pending||groupCeremonyUntil(s)>now;}

function betaApply(s,a,role,now,rng,actor){
 const simultaneousPairAction=['betaPairOffer','betaPairRespond','betaPairCancel'].includes(a.type),simultaneousVote=a.type==='betaFinalVote'&&Number.isSafeInteger(a.voteId)&&a.voteId===s.later?.finale?.voteId,pending=s.later?.pendingRound,independentLineup=a.type==='betaLaterLineup'&&a.roundId===pending?.id&&Array.isArray(pending?.representatives)&&a.original===JSON.stringify(pending.representatives[pending.teams.indexOf(a.team)]);
 // Independent offers may arrive concurrently; the negotiation ID and live offer/free-player checks protect them from stale actions.
 if(a.rev!==s.rev&&!(Number.isSafeInteger(a.rev)&&a.rev>=0&&a.rev<s.rev&&(independentLineup||simultaneousVote||(simultaneousPairAction&&Number.isSafeInteger(a.negotiationId)&&a.negotiationId===s.later?.pairNegotiation?.id))))throw Error('Estado desactualizado.');const host=role==='host';
 if(a.type==='betaStart'){if(groupResultUntil(s)>now)throw Error('Espera el anuncio de los ganadores.');if(groupCeremonyBlocked(s,now))throw Error('Inicia y completa la ceremonia de Grupos antes de continuar.');if(!host||!betaCanStart(s))throw Error('Primero elimina un equipo de la fase de grupos.');const {top,topByCross}=groupPlaces(s),leader=s.captains[top[top.length===1?0:chooseIndex(rng,top.length)].team],survivors=activeTeams(s).map(i=>({captain:s.captains[i],members:teamMembers(s,i).filter(n=>!s.groups.players[n]?.eliminated)}));if(activePlayers(s).length>10&&survivors.flatMap(x=>x.members).length===8){
  s.later={leader,survivors,teams:[],history:[]};startIndividualSalvation(s.later,survivors.flatMap(x=>x.members));return;
 }
 if(activePlayers(s).length>=8&&activePlayers(s).length<=10){
  const remaining=survivors.flatMap(x=>x.members);
  if(remaining.length<6||remaining.length>8)throw Error('Se requieren de 6 a 8 clasificados.');
  s.later={short:true,phase:'salvation',leader,survivors,teams:[],history:[],remaining,pairs:[],finalists:[],saved:[],ffaWins:Object.fromEntries(remaining.map(n=>[n,0]))};
  return;
 }if(survivors.some(x=>x.members.length<3||x.members.length>4||!x.members.includes(x.captain)))throw Error('Se requieren tres equipos completos de 3–4 integrantes.');const rescue=s.groups.rescue;
 s.later={phase:rescue?'rescue':'privilege',leader,topTie:top.length>1,topByCross,survivors,protected:null,pool:[],votes:[],ranking:[],teams:[],history:[],remaining:rescue?rescue.players.slice():[],pairs:[],finalists:[]};return;}
 const t=s.later;if(!t)throw Error('Activa las fases nuevas.');if(transitionStatus(t,now))throw Error(t.presentation?.manual?'Espera a que termine la ceremonia y el organizador confirme la siguiente fase.':'Espera a que termine la presentación automática.');const phase=t.phase;
 if(phase==='final'&&a.type.startsWith('betaFinal'))return applyFinal(s,a,host,actor,rng,now);
 if(a.type==='betaPrivilege'){if(phase!=='privilege'||(!host&&actor!==t.leader)||typeof a.keep!=='boolean')throw Error('Decisión reservada al vencedor.');t.protected=a.keep?t.survivors.find(x=>x.captain===t.leader):null;t.pool=t.survivors.filter(x=>x!==t.protected).flatMap(x=>x.members);t.phase='assembly';t.assemblyDeadline=now+ASSEMBLY_MS;return;}
 if(a.type==='betaVote'){const from=host&&a.from?a.from:actor;if(phase!=='assembly'||!Number.isFinite(t.assemblyDeadline)||now>=t.assemblyDeadline||!t.pool.includes(from)||!t.pool.includes(a.to)||t.votes.some(v=>v.from===from))throw Error('Voto inválido, duplicado o fuera de tiempo.');t.votes.push({from,to:a.to,manual:host&&from!==actor});if(t.votes.length===t.pool.length)closeAssembly(t,now,rng);return;}
 if(a.type==='betaPick'){const i=betaTurn(t);if(phase!=='draft2'||!t.teams[i]||(!host&&actor!==t.teams[i].captain)||!t.draftPool.includes(a.name))throw Error('Pick inválido.');if(Number.isFinite(t.draft2Deadline)&&(now<t.draft2StartsAt||now>=t.draft2Deadline))throw Error('La selección no está abierta o se agotó el tiempo.');commitDraft2Pick(t,a.name,now);return;}
 if(phase==='salvation'&&a.type==='betaSave'){
  const p=t.pendingRound;
  if(!host||!p||p.stage!=='salvation'||p.revealAt>now||p.winner||!t.remaining.includes(a.winner)||!p.teams.includes(a.winner)||Object.hasOwn(a,'saved'))throw Error('Confirma únicamente al ganador de la ronda actual.');
  t.ffaWins[a.winner]++;
  if(t.short&&t.remaining.length===6){
   betaGame(s,t,a,'salvation',t.remaining,a.winner,now,{saved:null});
   if(salvationPlayed(t)===5)t.phase='pairs';
  }else p.winner=a.winner;
  return;
 }
 if(phase==='salvation'&&t.pendingRound?.winner){
  const winner=t.pendingRound.winner,names=t.remaining;
  const manual=host&&a.manual===true;
  if(a.type!=='betaChooseSave'||(!manual&&actor!==winner))throw Error('Es el turno del ganador.');
  if(!names.includes(a.saved)||t.saved.includes(a.saved))throw Error('Elige a alguien que aún no esté a salvo.');
  betaGame(s,t,a,'salvation',names,winner,now,{saved:a.saved,manual});
  t.saved.push(a.saved);
  if(!t.short&&salvationPlayed(t)===4){
   t.out=names.filter(n=>!t.saved.includes(n));t.remaining=t.saved.slice();t.finalists=t.saved.slice();
   t.finalFormat={bestOf:5,winsToAdvance:3,mode:'duel',size:1};t.phase='final';
  }else if(t.short&&salvationPlayed(t)===5){
   const max=Math.max(...Object.values(t.ffaWins)),leaders=names.filter(n=>t.ffaWins[n]===max);
   t.lastChooser=leaders[chooseIndex(rng,leaders.length)];
   t.phase='lastSave';
  }
  return;
 }
 if(phase==='lastSave'&&a.type==='betaLastSave'){
  const manual=host&&a.manual===true;
  if(!manual&&(!actor||actor!==t.lastChooser))throw Error('Es el turno del líder designado.');
  if(!t.remaining.includes(a.last)||t.saved.includes(a.last))throw Error('Selecciona al sexto clasificado.');
  t.lastSaveManual=manual;
  t.saved.push(a.last);
  t.out=t.remaining.filter(n=>!t.saved.includes(n));
  t.remaining=t.remaining.filter(n=>t.saved.includes(n));
  t.phase='pairs';
  return;
 }
 if(a.type==='betaConfirmControllers'){
  if(!host||!Array.isArray(pending?.representatives)||pending.id!==a.roundId)throw Error('Solo el organizador puede confirmar los mandos de esta ronda.');
  confirmRoundControllers(s,pending,now);return;
 }
 if(a.type==='betaLaterLineup'){applyLaterLineup(s,t,a,role,actor,now);return;}
 if(['betaPairOffer','betaPairRespond','betaPairCancel','betaPairAdminLock'].includes(a.type)){applyPairNegotiation(t,a,host,actor,now,rng);return;}
 if(a.type==='betaSelectGame'){if(!canSpinLater(s,role,actor,now))throw Error('Solo el organizador o un capitán del enfrentamiento actual puede girar la ruleta.');betaSelectRound(s,t,a,now,rng,host);return;}
 if(!host)throw Error('Solo el organizador puede registrar resultados.');
 if(a.type==='betaRescue'){
  const rescue=s.groups?.rescue,trio=t.survivors?.find(x=>x.members.length===3);
  if(phase!=='rescue'||!trio||!rescue||rescue.winner||!rescue.players.includes(a.winner)||a.roundId!==t.pendingRound?.id)throw Error('Ganador o ronda de rescate inválidos.');
  betaGame(s,t,a,'rescue',rescue.players,a.winner,now);
  rescue.winner=a.winner;
  rescue.captain=trio.captain;
  trio.members.push(a.winner);
  for(const n of rescue.players)s.groups.players[n].eliminated=n!==a.winner;
  t.remaining=[];
  t.phase='privilege';
  return;
 }
 if(a.type==='betaRecoverSalvation'){
  if(!canRecoverSalvation(s))throw Error('Recuperación no disponible.');
  const archive={pairs:t.pairs,bracket:t.bracket,history:t.history.filter(r=>['alliances','odd'].includes(r.stage))};
  afterSurvival(t);
  t.archivedPairs=archive;t.history=t.history.filter(r=>!['alliances','odd'].includes(r.stage));
  delete t.bracket;delete t.qualified;
  return;
 }
 if(a.type==='betaSurvivalMax'){
  const p=t.pendingRound,adjust=survivalRoundAdjustment(s,now);
  if(!adjust||a.roundId!==p.id)throw Error('No se puede ajustar el cupo de esta ronda.');
  applySurvivalOverride(s,p,adjust.spec,adjust.formats,now,'max-capacity');return;
 }
 if(a.type==='betaSurvivalOverride'){
  const p=t.pendingRound,formats=survivalOverrideOptions(s,now);
  const spec=formats.find(f=>f.size===a.size&&f.mode===a.mode);
  if(!p||a.roundId!==p.id||!spec)throw Error('Formato no compatible o ronda modificada.');
  applySurvivalOverride(s,p,spec,formats,now,'host-override');return;
 }
 if(a.type==='betaCancelGame'){if(!t.pendingRound||t.pendingRound.revealAt>now)throw Error('No hay una ronda disponible para cancelar.');recordGameDraw(s,{id:t.pendingRound.gameId,name:t.pendingRound.game});t.pendingRound=null;return;}
 if(a.type==='betaSurvival'){if(phase!=='survival')throw Error('Fase incorrecta.');const tie=t.tie.length>0,ids=tie?t.tie:t.pendingRound?.teams;if(!Array.isArray(ids)||ids.length<2||ids.length>3||new Set(ids).size!==ids.length||ids.some(i=>!Number.isInteger(i)||!t.teams[i]||t.teams[i].eliminated)||!ids.includes(a.winner))throw Error('Enfrentamiento inválido.');betaGame(s,t,a,tie?'survivalTie':'survival',ids,a.winner,now);if(tie){for(const i of ids){t.teams[i].lives=i===a.winner?1:0;t.teams[i].eliminated=i!==a.winner;}t.tie=[];afterSurvival(t);return;}ids.filter(i=>i!==a.winner).forEach(i=>t.teams[i].lives--);const zero=ids.filter(i=>t.teams[i].lives===0);if(zero.length===2)t.tie=zero;else if(zero.length===1){t.teams[zero[0]].eliminated=true;afterSurvival(t);}return;}
 if(a.type==='betaOdd'){if(phase!=='odd'||!t.remaining.includes(a.loser))throw Error('Eliminación inválida.');betaGame(s,t,a,'odd',t.remaining,a.loser,now,{eliminated:a.loser});t.remaining=t.remaining.filter(n=>n!==a.loser);t.phase='pairs';return;}
 if(a.type==='betaPairs'){
  if(phase!=='pairs')throw Error('Fase incorrecta.');
  if(t.pairNegotiation&&now>=t.pairNegotiation.deadline)throw Error('El tiempo de negociación se ha agotado.');
  if(a.random===true){finishAllianceNegotiation(t,now,rng,'manualRandom',a.ffaWins);return;}
  const p=a.pairs;
  if(!Array.isArray(p)||p.length!==t.remaining.length/2||p.some(x=>!Array.isArray(x)||x.length!==2)||new Set(p.flat()).size!==t.remaining.length||p.flat().some(n=>!t.remaining.includes(n)))throw Error('Cada jugador debe estar en exactamente una pareja.');
  const locked=t.pairNegotiation?.locked||[];
  if(a.override!==true&&locked.some(x=>!p.some(pair=>samePair(pair,x.members))))throw Error('Hay alianzas confirmadas. Confirma explícitamente la sustitución manual.');
  const entries=p.map(members=>({members,source:locked.find(x=>samePair(x.members,members))?.source||'manual'}));
  commitAlliancePairs(t,entries,now,rng,a.ffaWins,'manual');return;
 }
 if(a.type==='betaAlliance'){const next=betaMatch(t),r=t.bracket;if(phase!=='alliances'||!next||!next.teams.includes(a.winner))throw Error('Ganador inválido.');const loser=next.teams.find(i=>i!==a.winner);betaGame(s,t,a,'alliances',next.teams,a.winner,now,{cycle:r.cycle,label:next.label,loser});if(t.pairs.length===4){r.results.push({winner:a.winner,loser});if(r.results.length===4||r.results.length===5)r.eliminated.push(loser);if(r.results.length===5)betaFinish(t,[r.results[2].winner,a.winner]);return;}if(r.direct!==null){r.eliminated.push(loser);betaFinish(t,[r.direct,a.winner]);return;}r.wins[a.winner]++;r.step++;if(r.step===3){
  r.direct=r.wins.indexOf(2);
  if(r.direct===-1){
   const scores=t.pairs.map(pair=>pair.reduce((sum,n)=>sum+(t.ffaWins?.[n]??0),0));
   const leaders=[0,1,2].filter(i=>scores[i]===Math.max(...scores));
   r.direct=leaders.length===1?leaders[0]:leaders[chooseIndex(rng,leaders.length)];
   r.tieReason=leaders.length===1?'Victorias en el FFA de salvación':'Sorteo entre las parejas igualadas en victorias FFA';
  }
 }return;}
 throw Error('Acción inválida.');
}


// Presentation metadata is derived from committed actions, never from client choices.
function betaPresentationBefore(t){
 return t?{phase:t.phase,history:t.history.length,eliminatedTeams:t.teams.map((x,i)=>x.eliminated?i:-1).filter(i=>i>=0),eliminatedPairs:(t.bracket?.eliminated||[]).slice(),cycle:t.bracket?.cycle||0,direct:t.bracket?.direct??null,qualifiedUpper:t.bracket?.results[2]?.winner??null}:null;
}
function betaPresentation(s,a,before,now){
 const t=s.later;if(!t)return;
 const sides=[],team=i=>{const x=t.teams[i],id=captainIdentity(x.captain,i);return {name:id.name,captain:x.captain,color:id.color,members:x.members.slice()};},pair=i=>({name:'Pareja '+String.fromCharCode(65+i),color:['#65b6ff','#ff7c92','#64dba0','#f8d14a'][i],members:t.pairs[i].slice()}),player=n=>({name:n,members:[n],color:'#c9b5fa'});
 const scene=(kind,title,subtitle,groups,ms=5500)=>sides.push({kind,title,subtitle,groups,ms});
 let at=now;
 const privilege=()=>{const x=t.survivors.find(x=>x.captain===t.leader),id=captainIdentity(x.captain,t.survivors.indexOf(x));scene('privilege','El Privilegio del Vencedor',id.name,[{name:id.name,captain:x.captain,color:id.color,members:x.members.slice()}]);};
 if(a.type==='betaStart'&&t.phase==='rescue')scene('match','FFA de rescate','Cuatro jugadores · Una plaza',t.remaining.map(player));
 else if(a.type==='betaStart'&&t.phase==='salvation'&&!t.short)scene('match','FFA de Salvación','Cuatro partidas · Cuatro plazas',t.remaining.map(player));
 else if(a.type==='betaStart'&&t.short)scene('match','FFA de Salvación','Cinco partidas · Tres parejas',t.remaining.map(player));
 else if(a.type==='betaStart')privilege();
 if(a.type==='betaPrivilege')scene('assembly','La Asamblea Burundis',t.protected?'Dos nuevos capitanes':'Tres nuevos capitanes',[],4200);
 if(['betaVote','betaAssemblyTimeout'].includes(a.type)&&t.phase==='draft2'){const n=t.protected?2:3;scene('captains','Nuevos capitanes','Resultados de la Asamblea · '+(t.nullVotes?.length||0)+' votos nulos',t.ranking.slice(0,n).map(x=>({...player(x.name),captain:x.name,detail:x.votes+' votos'})),6800);}
 if(a.type==='betaPick'&&t.phase==='survival')scene('teams','Supervivencia Burundis',t.startingLives+' vidas por equipo',t.teams.map((_,i)=>({...team(i),detail:Array(t.startingLives).fill('♥').join(' ')})),6500);
 if(a.type==='betaLastSave'&&t.out.length)scene('out','Fin de la participación','FFA de Salvación',t.out.map(player),6500);
 if(a.type==='betaLastSave')scene('pairs','Siguiente fase','Formación de parejas',t.remaining.map(player),5000);
 if(before?.phase==='pairs'&&t.phase==='alliances')scene('pairs','Alianzas Burundis',t.pairs.length===4?'Doble eliminación':'Dos victorias · Muerte súbita',t.pairs.map((_,i)=>pair(i)),6500);
 if(a.type==='betaSelectGame'&&t.pendingRound&&!Array.isArray(t.pendingRound.representatives)){const p=t.pendingRound;at=p.candidates?.length?p.revealAt+4200:now;scene('match',p.game,p.format,p.teams.map(i=>typeof i==='string'?player(i):p.stage==='alliances'?pair(i):team(i)),5000);}
 if(['betaLaterLineup','betaLineupReady'].includes(a.type)&&t.pendingRound?.lineupLocked){const p=t.pendingRound;scene('match',p.game,p.format,p.teams.map((i,k)=>({...p.stage==='alliances'?pair(i):team(i),members:p.representatives[k]})),5000);}
 if(a.type==='betaSave'&&t.pendingRound?.winner)scene('win',t.pendingRound.winner,t.pendingRound.game,[player(t.pendingRound.winner)],ROUND_VICTORY_MS);
 if(before&&t.history.length>before.history){
  const r=t.history.at(-1);
  if(r.stage==='rescue'){
   scene('win','¡'+r.winner+' vuelve al reto!',r.game,[player(r.winner)],ROUND_VICTORY_MS);
   scene('out','Fin de la participación','FFA de rescate',r.teams.filter(n=>n!==r.winner).map(player),6500);
   privilege();
  }else if(r.stage==='salvation'){
   if(a.type==='betaChooseSave'&&r.saved)scene('qualify',r.saved,'Salvado por '+r.winner,[player(r.saved)],5000);else scene('win',r.winner,r.game,[player(r.winner)],ROUND_VICTORY_MS);
   
  }else if(r.stage==='odd')scene('out','Fin de la participación',r.game,[player(r.eliminated)],6000);
  else{
   const isPair=r.stage==='alliances',win=isPair?pair(r.winner):team(r.winner);if(r.representatives)win.members=r.representatives[r.teams.indexOf(r.winner)].slice();
   scene('win','¡Victoria!',r.game,[win],ROUND_VICTORY_MS);
   if(!isPair){
    const out=t.teams.map((x,i)=>x.eliminated&&!before.eliminatedTeams.includes(i)?i:-1).filter(i=>i>=0);
    if(out.length)scene('out','Equipo eliminado','Fin de su participación',out.map(team),6500);
    else if(t.tie.length)scene('tie','Desempate de Supervivencia','Dos equipos sin vidas',t.tie.map(team),5000);
    else scene('lives','Vidas restantes','Supervivencia Burundis',t.teams.map((x,i)=>({...team(i),detail:x.lives+'/'+(t.startingLives??3)+' vidas'})),3600);
   }else{
    const out=t.bracket.eliminated.filter(i=>!before.eliminatedPairs.includes(i));
    if(out.length)scene('out','Pareja eliminada','Alianzas Burundis',out.map(pair),6000);
    if(t.bracket.cycle>before.cycle)scene('tie','Triple empate','Ciclo '+before.cycle+' anulado · Marcadores a cero',t.pairs.map((_,i)=>({...pair(i),detail:'0/2 victorias'})),5000);
    const direct=t.pairs.length===3?t.bracket.direct:t.bracket.results[2]?.winner;
    if(Number.isInteger(direct)&&direct!==(t.pairs.length===3?before.direct:before.qualifiedUpper))scene('qualify','Primera pareja clasificada','Plaza en el Top 4',[pair(direct)],5500);
   }
  }
  if(t.phase==='salvation'&&before.phase==='survival')scene('match','FFA de Salvación','Cuatro partidas · Cuatro plazas',t.remaining.map(player));
  if(r.stage==='salvation'&&!t.short&&t.phase==='final')scene('out','Fin de la participación','FFA de Salvación',t.out.map(player),6500);
  if(t.phase==='final'&&before.phase!=='final')scene('final','Top 4 individual',topFourRounds(t)+' juegos por dos plazas',t.finalists.map(player),6500);
  if(r.stage==='odd'&&t.phase==='pairs')scene('pairs','Siguiente fase','Formación de parejas',t.remaining.map(player),5000);
 }
 if(t.phase==='final'&&t.finale){
  const f=t.finale,{table,tied,scores,places}=finalTable(t,f);
  if(a.type==='betaFinalRank'){const r=[...f.rounds,...f.ties].find(x=>x.id===a.id);if(r)scene('rank','Resultados del Top 4',r.name,r.order.map((n,i)=>({...player(n),detail:topFourPlace(r,i)+'.º lugar · '+scores.get(n)+(scores.get(n)===1?' punto acumulado':' pts acumulados')})),ROUND_VICTORY_MS);}
  if(a.type==='betaFinalRank'&&f.rounds.length>=topFourRounds(t)&&!tied){
   const shared=places.get(table[2])===places.get(table[3]);
   for(const i of [3,2])scene('out',table[i],shared?'3.º lugar compartido · Top 4':(i+1)+'.º lugar · Top 4',[player(table[i])],5500);
   scene('finalIntro','THE GRAND FINAL','Dos finalistas · Una corona',table.slice(0,2).map((n,i)=>({...player(n),color:i?'#ff758b':'#69b4ff',detail:'Clasificado #'+(i+1)})),9000);
  }
  const leaders=table.slice(0,2),points=n=>f.wins.filter(x=>x===n).length;
  const finalists=leaders.map((n,i)=>({...player(n),color:i?'#ff758b':'#69b4ff',detail:points(n)+' / 3 victorias'}));
  if(a.type==='betaFinalClose'){
   const community=f.picks[3],random=f.picks[4];
   scene('qualify',f.voteResult?.manual?'Selección del organizador':'Selección de la comunidad','Cuarto juego de la Gran Final',[{name:community.name,members:[],color:'#e9c878'}],ROUND_VICTORY_MS);
   scene('finalRandom','EL RETO BURUNDIS HA HABLADO','Quinto juego · Sorteo de la Gran Final',[{name:random.name,members:[],color:'#d4b0ff'}],ROUND_VICTORY_MS);
   scene('finalClash','ROUND 1',f.picks[0].name,finalists,5000);
  }
  if(a.type==='betaFinalStart')scene('finalClash','ROUND '+(f.wins.length+1),f.picks[f.wins.length].name,finalists,5000);
  if(a.type==='betaFinalWin'&&!f.champion){
   scene('win','Victoria de '+a.winner,f.picks[f.wins.length-1].name,[player(a.winner)],ROUND_VICTORY_MS);
   if(leaders.every(n=>points(n)===2)){
    scene('finalBlack','','',[],3000);
    scene('finalText',activePlayers(s).length+' jugadores','',[],2000);
    scene('finalText','2 finalistas','',[],2000);
    scene('finalText','1 última partida','',[],2000);
    scene('finalShowdown','THE FINAL SHOWDOWN',f.picks[4].name,finalists,3000);
   }else if(leaders.some(n=>points(n)===2))scene('finalPoint','CHAMPIONSHIP POINT',leaders.find(n=>points(n)===2)+' está a una victoria del título',finalists,6500);
   scene('finalClash','ROUND '+(f.wins.length+1),f.picks[f.wins.length].name,finalists,5000);
  }
  if(a.type==='betaFinalWin'&&f.champion){
   const second=table.slice(0,2).find(n=>n!==f.champion);
   scene('out','Subcampeón',second+' · 2.º lugar',[player(second)],ROUND_VICTORY_MS);
   scene('champion','Campeón del Reto Burundis',f.champion+' · 3 a '+f.wins.filter(n=>n===second).length,[{...player(f.champion),detail:'Clasificación Top 4: '+scores.get(f.champion)+' pts · 3 victorias BO5'}],12000);
  }
 }
 if(sides.length){
  const elimination=sides.some(x=>x.kind==='out');
  const bo5=['betaFinalStart','betaFinalWin','betaFinalClose'].includes(a.type),autoFinal=bo5||a.type==='betaFinalRank';
  const winnerReveal=sides.some(x=>['win','rank'].includes(x.kind));
  const manual=elimination&&!autoFinal,transition=elimination||bo5||winnerReveal;
  const scenes=sides.flatMap(x=>{
   if(x.kind!=='out')return [x];
   const members=[...new Set(x.groups.flatMap(g=>g.members))];
   if(!members.length)return [];
   if(members.length===1)return [{...x,ms:Math.max(6500,x.ms),subtitle:x.subtitle+' · Fin de su participación'}];
   return [{...x,title:'Ceremonia de eliminación',subtitle:x.title+' · '+members.length+' participantes',ms:4000},...members.map(n=>({kind:'out',title:n,subtitle:'Fin de su participación · '+(BETA_PHASES[before?.phase]||'Reto Burundis'),groups:[player(n)],ms:5000}))];
  });
  const outMembers=sides.filter(x=>x.kind==='out').flatMap(x=>x.groups.flatMap(g=>g.members)),category=before?.phase==='rescue'?'groups':before?.phase==='final'?(a.type==='betaFinalWin'?'final':'top4'):before?.phase==='lastSave'?'salvation':before?.phase;
  const hasPrizes=queuePrizes(s,category,outMembers);
  const lastOut=scenes.map(x=>x.kind).lastIndexOf('out'),prizeTail=hasPrizes?scenes.splice(lastOut+1):[];
  t.presentation={id:s.rev+1,at:manual&&!winnerReveal?null:at,scenes,transition,...(transition?{manual,fromPhase:before?.phase||null}: {}),...(bo5?{bo5:true}: {}),...(prizeTail.length?{prizeTail}: {})};
 }
 else if(a.type==='betaSave'||a.type==='betaCancelGame'||a.type==='betaPick'||a.type==='betaVote')t.presentation=null;
}
function betaPresentationFrame(p,now){if(!p||!Number.isFinite(p.at)||!Array.isArray(p.scenes)||now<p.at)return null;let start=p.at;for(let i=0;i<p.scenes.length;i++){const scene=p.scenes[i],end=start+scene.ms;if(now<end)return {scene,index:i,start,end,key:p.id+':'+p.at+':'+i};start=end;}return null;}

const PRIZE_CATEGORIES={groups:'Grupos',survival:'Supervivencia',salvation:'FFA de Salvación',odd:'Muerte súbita',alliances:'Alianzas',top4:'Top 4',final:'2.º lugar · Premio fijo',champion:'1.er lugar · Premio fijo',catafixia:'Catafixia · compartida'};
const PRIZE_SPIN_MS=5500,PRIZE_CATA_MS=1800;
const PRIZE_TEMPLATE={groups:8,survival:8,salvation:8,top4:4,final:1,champion:1,catafixia:16};
function fixedPrize(category){return category==='final'||category==='champion';}
function defaultPrizes(){
 const p={enabled:false,inventory:[],batches:[],awards:[],retired:[],nextId:1};
 for(const [category,count] of Object.entries(PRIZE_TEMPLATE)){
  const label={champion:'Campeón',final:'Subcampeón',catafixia:'Catafixia',salvation:'Salvación'}[category]||PRIZE_CATEGORIES[category];
  for(let i=1;i<=count;i++){
   const name=label+(count>1?' · '+String(i).padStart(2,'0'):' · Demo');
   p.inventory.push({id:p.nextId++,category,name,placeholder:true});
  }
 }
 return p;
}
function prizeData(s){return s.prizes||(s.prizes=defaultPrizes());}
function prizePending(s){return !!s.prizes?.batches?.length;}
function prizeReady(s,now=Date.now()){
 if(!prizePending(s))return false;
 if(!s.later)return !groupCeremonyBlocked(s,now);
 return !['waiting','running'].includes(transitionStatus(s.later,now));
}
function prizePool(p,category,excludeName=null){const retired=new Set((p.retired||[]).map(x=>betaKey(x.name)).concat(p.awards.map(x=>betaKey(x.name))));if(excludeName)retired.add(betaKey(excludeName));return p.inventory.filter(x=>x.category===category&&!retired.has(betaKey(x.name)));}
function queuePrizes(s,category,members){
 category=category==='alliances'?'survival':category==='odd'?'salvation':category;
 if(!s.prizes?.enabled||!Object.hasOwn(PRIZE_CATEGORIES,category)||category==='catafixia')return false;
 const p=s.prizes,already=new Set(p.awards.map(x=>x.player).concat(p.batches.flatMap(b=>b.players)));
 const players=[...new Set(members)].filter(n=>s.players.includes(n)&&!already.has(n));
 if(!players.length)return false;
 p.batches.push({id:p.nextId++,category,players,cursor:0,draw:null});return true;
}
function advancePrizeReveal(s,now=Date.now()){
 const d=s.prizes?.batches?.[0]?.draw;
 if(!d||!['spinning','cataIntro'].includes(d.stage)||now<d.revealAt)return false;
 d.stage=d.stage==='spinning'?'revealed':'choice';s.rev++;return true;
}
function publicPrizeState(s,host=false){
 const p=s.prizes;if(!p)return undefined;
 const b=p.batches[0],d=b?.draw,original=d&&p.inventory.find(x=>x.id===d.original),alternative=d&&p.inventory.find(x=>x.id===d.alternative);
 return {enabled:p.enabled,awards:p.awards,batches:b?[{id:b.id,category:b.category,players:b.players,cursor:b.cursor,slots:d?.slots??prizePool(p,b.category).length,cataAvailable:prizePool(p,'catafixia',original?.name).length>0,draw:d?{stage:d.stage,slots:d.slots,index:d.index,startedAt:d.startedAt,revealAt:d.revealAt,...(!['spinning'].includes(d.stage)?{original:original?.name??d.originalName??d.confirmedName}:{}),...(d.stage==='choice'?{alternative:alternative?.name}:{}),...(d.stage==='confirmed'?{confirmedName:d.confirmedName}: {})}:null}]:[],...(host?{inventory:p.inventory.map(x=>({...x}))}:{})};
}
function prizeApply(s,a,role,actor,now,rng){
 if(a.rev!==s.rev)throw Error('La fase de premios cambió. Revisa el estado.');
 const p=prizeData(s),host=role==='host',b=p.batches[0],d=b?.draw;
 if(a.type==='prizeRename'){
  if(!host||prizePending(s)||!Array.isArray(a.changes)||!a.changes.length||a.changes.length>p.inventory.length)throw Error('No se pueden editar premios en este momento.');
  const edits=new Map();
  for(const change of a.changes){
   const name=typeof change?.name==='string'?change.name.trim():'';
   if(!name||name.length>120||edits.has(change.id)||!p.inventory.some(x=>x.id===change.id))throw Error('Verifica los nombres de los premios.');
   edits.set(change.id,name);
  }
  // Validate the complete result before applying any change, including name swaps.
  const used=new Set([...(p.retired||[]),...p.awards].map(x=>betaKey(x.name)));
  for(const item of p.inventory){
   const key=betaKey(edits.get(item.id)??item.name);
   if(used.has(key))throw Error('Hay un nombre repetido o un premio que ya se reveló.');
   used.add(key);
  }
  for(const item of p.inventory)if(edits.has(item.id)&&item.name!==edits.get(item.id)){
   item.name=edits.get(item.id);delete item.placeholder;
  }
  return;
 }
 if(a.type==='prizeToggle'){if(!host||prizePending(s)||typeof a.enabled!=='boolean')throw Error('Configuración no disponible durante una entrega.');p.enabled=a.enabled;return;}
 if(a.type==='prizeAdd'){
  if(host&&fixedPrize(a.category)&&p.inventory.some(x=>x.category===a.category))throw Error('Ya existe un premio fijo para ese lugar. Edita su nombre.');
  if(!host||!Object.hasOwn(PRIZE_CATEGORIES,a.category)||typeof a.name!=='string'||!a.name.trim()||a.name.trim().length>120||p.inventory.length>=500||['spinning','cataIntro','choice','revealed'].includes(d?.stage))throw Error('Regalo inválido o entrega en curso.');if([...p.inventory,...(p.retired||[]),...p.awards].some(x=>betaKey(x.name)===betaKey(a.name)))throw Error('Este regalo ya existe o ya se reveló en el torneo.');p.inventory.push({id:p.nextId++,category:a.category,name:a.name.trim()});return;}
 if(a.type==='prizeRemove'){if(!host||prizePending(s)||!p.inventory.some(x=>x.id===a.id))throw Error('Regalo no disponible.');p.inventory=p.inventory.filter(x=>x.id!==a.id);return;}
 if(!b||!prizeReady(s,now)||a.batchId!==b.id||a.cursor!==b.cursor||(!host&&actor!==b.players[b.cursor]))throw Error('No es tu turno de premios.');
 if(a.type==='prizeReveal'){
  if(d||!fixedPrize(b.category))throw Error('Premio fijo no disponible.');
  const item=prizePool(p,b.category)[0];
  if(!item)throw Error('El organizador debe agregar el premio fijo.');
  b.draw={stage:'revealed',original:item.id,index:0,slots:1,startedAt:now,revealAt:now};return;
 }
 if(a.type==='prizeSpin'){
  if(fixedPrize(b.category))throw Error('Este premio es fijo. Usa Revelar premio.');
  if(d)throw Error('Ya se reveló un regalo para este turno.');
  const pool=prizePool(p,b.category);if(!pool.length)throw Error('El organizador debe agregar regalos a esta categoría.');
  const index=chooseIndex(rng,pool.length);b.draw={stage:'spinning',original:pool[index].id,index,slots:pool.length,startedAt:now,revealAt:now+PRIZE_SPIN_MS};return;
 }
 if(a.type==='prizeCata'){
  if(d?.stage!=='revealed')throw Error('La alternativa solo puede consultarse una vez.');
  const pool=prizePool(p,'catafixia',p.inventory.find(x=>x.id===d.original)?.name);if(!pool.length)throw Error('No quedan alternativas de Catafixia.');
  d.alternative=pool[chooseIndex(rng,pool.length)].id;d.stage='cataIntro';d.startedAt=now;d.revealAt=now+PRIZE_CATA_MS;return;
 }
 if(a.type==='prizeConfirm'){
  if(!['revealed','choice'].includes(d?.stage)||!['original','catafixia'].includes(a.choice)||a.choice!==(d.stage==='choice'?'catafixia':'original'))throw Error('Confirma uno de los regalos revelados.');
  const original=p.inventory.find(x=>x.id===d.original),alternative=d.alternative?p.inventory.find(x=>x.id===d.alternative):null;const chosen=a.choice==='catafixia'?alternative:original;if(!chosen)throw Error('Regalo ya entregado.');
  p.awards.push({player:b.players[b.cursor],category:b.category,name:chosen.name,source:chosen.category,at:now,id:chosen.id});
  const exposed=[original,alternative].filter(Boolean),keys=new Set(exposed.map(x=>betaKey(x.name)));
  p.retired=[...(p.retired||[]),...exposed.map(x=>({...x,awarded:x.id===chosen.id}))];
  p.inventory=p.inventory.filter(x=>!keys.has(betaKey(x.name)));
  d.originalName=original?.name;d.confirmedName=chosen.name;d.stage='confirmed';return;
 }
 if(a.type==='prizeNext'){
  if(d?.stage!=='confirmed')throw Error('Primero confirma el regalo.');
  b.cursor++;b.draw=null;if(b.cursor>=b.players.length)p.batches.shift();
  if(!prizePending(s)&&s.later?.presentation){
   const t=s.later,tail=t.presentation.prizeTail;
   if(tail?.length)t.presentation={id:s.rev+1,at:now,scenes:tail,transition:true,manual:false,fromPhase:t.presentation.fromPhase,...(t.presentation.bo5?{bo5:true}:{})};
   else if(transitionStatus(t,now)==='ready')t.presentation={...t.presentation,released:true};
   // The champion gets a separate turn. prizeReady waits for the coronation.
   if(b.category==='final'&&t.finale?.champion)queuePrizes(s,'champion',[t.finale.champion]);
  }return;
 }
 throw Error('Acción de premios inválida.');
}

function apply(s,a,role,now=Date.now(),randomIndex,actor=null){
 if(!a||typeof a.type!=='string')throw Error('Acción inválida.');
 if(a.type==='savePodiumLabels')return savePodiumLabels(s,a,role);
 if(a.type.startsWith('prize')){prizeApply(s,a,role,actor,now,randomIndex);s.rev++;return s;}
 if(prizePending(s)&&(/^(beta|group)/.test(a.type)||a.type==='removeRound')&&!['groupCinemaStart','groupCinemaSkip','betaCinemaStart','betaCinemaSkip','betaCinemaContinue'].includes(a.type))throw Error('Completa la fase de premios antes de continuar.');
 if(['catalogRemove','catalogSave','catalogReserve','catalogAdd'].includes(a.type)&&s.later?.phase==='final'&&s.later.finale?.picks.length===3&&finalGames(s,s.later.finale,true).length>=2)throw Error('El catálogo está bloqueado hasta cerrar la votación de la Gran Final.');
 if(a.type==='catalogRemove'){
  const g=gameById(a.gameId,s),f=s.later?.finale;
  if(role!=='host'||a.rev!==s.rev||!g||g.seed||catalogUsed(s,g)||[...(f?.rounds||[]),...(f?.ties||[]),...(f?.picks||[])].some(x=>x.id===g.id)||f?.ballots.some(b=>b.ids.includes(g.id)))throw Error('Juego utilizado, protegido o catálogo desactualizado.');
  s.removedGames=[...(s.removedGames||[]),g.id];s.rev++;return s;
 }
 if(['catalogSave','catalogReserve','catalogAdd'].includes(a.type)){if(role!=='host')throw Error('Solo el organizador.');if(a.type==='catalogAdd'){if(a.rev!==s.rev)throw Error('El catálogo cambió.');const name=String(a.name||'').trim();if(!name||name.length>80||catalogGames(s).some(g=>betaKey(g.name)===betaKey(name)||a.finalOnly&&finalTitleKey(g.name)===finalTitleKey(name)))throw Error('Nombre inválido o repetido.');const id='custom-'+(s.rev+1);if(a.finalOnly!==undefined&&typeof a.finalOnly!=='boolean')throw Error('Categoría inválida.');s.customCatalog=[...(s.customCatalog||[]),a.finalOnly?{id,name,size:1,duel:[1],ffa:0,multi:[],phases:['final'],review:false,explicitPhases:true}:{id,name,size:2,duel:[],ffa:0,multi:[],phases:[],review:true}];}else catalogSave(s,a);s.rev++;return s;}
 if(['groupCinemaStart','groupCinemaSkip'].includes(a.type)){const c=s.groups?.ceremony;if(role!=='host'||a.rev!==s.rev||s.later||!c||!groupCeremonyBlocked(s,now))throw Error('Ceremonia de Grupos no disponible.');if(a.type==='groupCinemaStart'){if(!c.pending)throw Error('La ceremonia ya comenzó.');c.pending=false;c.at=now;}else{c.pending=false;c.skippedAt=now;}s.rev++;return s;}
 if(['betaCinemaStart','betaCinemaContinue','betaCinemaReplay','betaCinemaSkip'].includes(a.type)){
  if(role!=='host'||a.rev!==s.rev||!s.later?.presentation)throw Error('Cinemática no disponible.');const t=s.later,p=t.presentation,status=transitionStatus(t,now),duration=p.scenes.reduce((sum,x)=>sum+x.ms,0);
  if(a.type==='betaCinemaStart'){if(status!=='waiting')throw Error('La ceremonia ya comenzó.');t.presentation={...p,id:s.rev+1,at:now};}
  else if(a.type==='betaCinemaContinue'){if(status!=='ready')throw Error('Primero termina la ceremonia.');t.presentation={...p,released:true};}
  else if(a.type==='betaCinemaSkip'){t.presentation={...p,id:s.rev+1,at:now-duration,...(!p.manual?{released:true}:{})};}
  else {t.presentation={...p,id:s.rev+1,at:now,...(p.transition?{released:false}: {})};}
  s.rev++;return s;
 }
 if(a.type.startsWith('beta')){const before=betaPresentationBefore(s.later);betaApply(s,a,role,now,randomIndex,actor);betaPresentation(s,a,before,now);s.rev++;return s;}
 if(s.groups?.rescue&&!s.later&&(['groupEliminate','groupPlayer','groupTie','groupRoulette','groupTarget','removeRound'].includes(a.type)||a.type==='groupRound'&&a.index===undefined))throw Error('Completa el FFA de rescate antes de continuar.');
 if(s.later&&(a.type.startsWith('group')||a.type==='pick'||a.type==='appearanceLimit'))throw Error('Primera fase archivada.');
 if(a.type==='pick'){
  if(!s.started||!available(s).includes(a.name))throw Error('Jugador no disponible.');
  if(role!=='host'&&role!==String(current(s)))throw Error('No es tu turno.');
  if(a.rev!==s.rev)throw Error('El draft cambió. Selecciona de nuevo.');
  const t=clockInfo(s,now);if(!t)throw Error('Temporizador no disponible.');
  if(t.paused)throw Error('El draft está en pausa.');
  if(t.expired)throw Error('Tiempo agotado. Se realizará un pick al azar.');
  commitPick(s,a.name,t,now,false,randomIndex);
 }else if(a.type==='groupLineup'){
  const r=managedRound(s,a.id);
  if(needsRoundControllers(s,r)||!lineupOpen(r,now))throw Error('La selección de alineaciones no está abierta.');
  if(!teamIndices(s).includes(a.team)||(role!=='host'&&role!==String(a.team)))throw Error('Solo puedes elegir tu propio equipo.');
  if(a.rev!==s.rev&&!(currentDay(s)?.some(x=>x.r===r)&&a.expectedDeadline===r.lineupDeadline&&a.expectedSize===r.size&&a.expectedGame===r.gameId&&a.original===JSON.stringify(r.lineups[a.team])))throw Error('La ronda cambió. Revisa la selección e inténtalo de nuevo.');
  if(!lineupTurn(s,r,a.team))throw Error('Alineación confirmada. Espera al otro equipo.');
  validLineup(s,r,a.team,a.names);
  if(r.lineupReply!=null&&!r.lineups[a.team].every(n=>a.names.includes(n)))throw Error('Conserva a los jugadores confirmados. Solo puedes agregar jugadores.');
  preservePending(s,r,a.team,a.names);
  r.lineups[a.team]=a.names.slice();
  if(Number.isFinite(r.lineupDeadline))finishLineupTurn(s,r,a.team,now);
 }else{
  if(role!=='host'&&a.type!=='groupRoulette')throw Error('Solo el organizador puede hacer esto.');
  if(!s.started&&s.seeding?.active&&['teamCount','playerActive','rename','add','remove'].includes(a.type))throw Error('Reinicia Fall Guys antes de modificar los participantes o equipos.');
  switch(a.type){
   case 'seedStart': {
    if(a.tournament===true&&(teamCount(s)!==4||activePlayers(s).length<8||activePlayers(s).length>16))throw Error('Selecciona 8–16 participantes y cuatro equipos.');
    if(s.started||s.seeding?.active||activePlayers(s).length<teamCount(s))throw Error('No se puede iniciar Fall Guys.');
    if(a.rev!==s.rev)throw Error('La fase cambió. Actualiza e inténtalo otra vez.');
    s.seeding={active:true,winners:[]};break;
   }
   case 'seedWin': {
    if(s.started||!s.seeding?.active||seedingComplete(s)||!seedingEligible(s).includes(a.name))throw Error('Ganador no disponible.');
    if(a.rev!==s.rev)throw Error('La ronda cambió. Actualiza e inténtalo otra vez.');
    if(seedingCelebrating(s,now))throw Error('Espera a que termine la celebración.');
    s.seeding.winners.push(a.name);s.seeding.celebrationUntil=now+SEED_CELEBRATION_MS;break;
   }
   case 'seedContinue': {
    if(s.started||!s.seeding?.active||!seedingWinners(s).length||a.rev!==s.rev)throw Error('No se puede continuar.');
    s.seeding.celebrationUntil=0;break;
   }
   case 'seedUndo': {
    if(s.started||!s.seeding?.active||!seedingWinners(s).length||a.rev!==s.rev)throw Error('No se puede deshacer el resultado.');
    s.seeding.winners.pop();s.seeding.celebrationUntil=0;break;
   }
   case 'seedReset': {
    if(s.started||a.rev!==s.rev)throw Error('No se puede reiniciar Fall Guys.');
    s.seeding={active:false,winners:[]};break;
   }
   case 'clashMode': {if(!['A','B','both','off'].includes(a.mode))throw Error('Animación inválida.');s.clashMode=a.mode;break;}
   case 'rubrics': {if(s.started)throw Error('El draft ya comenzó.');if(!Array.isArray(a.labels)||a.labels.length!==5||a.labels.some(x=>typeof x!=='string'||!x.trim()||x.length>30))throw Error('Escribe cinco nombres válidos.');s.rubrics=normalizeRubrics(a.labels.map(x=>x.trim()));break;}
   case 'controller': {
    if(s.started)throw Error('El draft ya comenzó.');
    if(!s.players.includes(a.name)||Object.hasOwn(Object.prototype,a.name)||![true,false,null].includes(a.value))throw Error('Disponibilidad de mando inválida.');
    s.controllers[a.name]=a.value===true;
    break;
   }
   case 'restoreRatings': {
    if(s.started)throw Error('Solo se pueden restaurar habilidades antes del draft.');
    if(a.rev!==s.rev)throw Error('El estado cambió. Revisa el respaldo e intenta nuevamente.');
    if(!Array.isArray(a.rubrics)||a.rubrics.length!==5||!normalizeRubrics(a.rubrics).every((v,i)=>v===s.rubrics[i]))throw Error('Las cinco rúbricas del respaldo deben coincidir en nombre y orden.');
    if(!a.ratings||typeof a.ratings!=='object'||Array.isArray(a.ratings))throw Error('Respaldo inválido.');
    const entries=Object.entries(a.ratings);
    if(entries.length>s.players.length||entries.some(([n,v])=>!s.players.includes(n)||Object.hasOwn(Object.prototype,n)||!Array.isArray(v)||v.length!==5||v.some(x=>!Number.isInteger(x)||x<0||x>5)||v.reduce((a,b)=>a+b,0)!==16))throw Error('El respaldo debe contener jugadores actuales y cinco valores de 0 a 5 que sumen 16 por jugador.');
    const controls=a.controllers===undefined?{}:a.controllers;
    if(!controls||typeof controls!=='object'||Array.isArray(controls))throw Error('Respaldo de mandos inválido.');
    const controlEntries=Object.entries(controls);
    if(controlEntries.length>s.players.length||controlEntries.some(([n,v])=>!s.players.includes(n)||Object.hasOwn(Object.prototype,n)||typeof v!=='boolean')||(!entries.length&&!controlEntries.length))throw Error('Respaldo de mandos inválido o vacío.');
    for(const [name,values] of entries)s.ratings[name]=values.slice();
    for(const [name,value] of controlEntries)s.controllers[name]=value;
    break;
   }
   case 'rating': {if(s.started)throw Error('El draft ya comenzó.');if(!s.players.includes(a.name)||!Array.isArray(a.values)||a.values.length!==5||a.values.some(x=>!Number.isInteger(x)||x<0||x>5)||a.values.reduce((x,y)=>x+y,0)!==16)throw Error('Se requieren cinco valores de 0 a 5 que sumen 16.');s.ratings[a.name]=a.values.slice();break;}
   case 'teamCount': {
    if(s.started||![2,3,4].includes(a.count))throw Error('Elige 2, 3 o 4 equipos antes del draft.');
    s.teamCount=a.count;s.captains=teamIndices(s).map(()=>'');s.first=0;break;
   }
   case 'playerActive': {if(s.started)throw Error('El draft ya comenzó.');if(!s.players.includes(a.name)||typeof a.active!=='boolean')throw Error('Participante inválido.');if(a.active&&!activePlayers(s).includes(a.name)&&activePlayers(s).length>=16)throw Error('Desmarca a un participante antes de activar a otro. Máximo 16 activos.');s.inactivePlayers=(s.inactivePlayers||[]).filter(n=>n!==a.name);if(!a.active)s.inactivePlayers.push(a.name);break;}
   case 'start': {
    if(seedingCelebrating(s,now))throw Error('Espera a que termine la celebración.');
    if(activePlayers(s).length<teamCount(s))throw Error('No hay suficientes participantes activos.');
    const n=teamCount(s);
    if(!seedingComplete(s)||!Array.isArray(a.captains)||a.captains.some((p,i)=>p!==seedingWinners(s)[i])||a.first!==0)throw Error('Completa Fall Guys para definir los capitanes y su orden.');
    if(s.started||!Array.isArray(a.captains)||a.captains.length!==n||new Set(a.captains).size!==n||a.captains.some(p=>!activePlayers(s).includes(p)))throw Error('Elige '+n+' capitanes diferentes.');
    if(!Number.isInteger(a.first)||a.first<0||a.first>=n)throw Error('Primer turno inválido.');
    s.captains=a.captains.slice();s.first=a.first;s.started=true;s.picks=[];s.groups=null;s.clock=draftComplete(s)?null:newClock(now,teamIndices(s).map(()=>RESERVE_MS));if(draftComplete(s))s.groups=newGroups(s,randomIndex);break;
   }
   case 'rename': {if(s.started)throw Error('El draft ya comenzó.');const n=String(a.name||'').trim(),i=s.players.indexOf(a.oldName);if(i<0||!n||Object.hasOwn(Object.prototype,n)||n.length>35||s.players.some((p,j)=>j!==i&&p.toLowerCase()===n.toLowerCase()))throw Error('Nombre inválido o repetido.');s.players[i]=n;s.inactivePlayers=(s.inactivePlayers||[]).map(p=>p===a.oldName?n:p);if(s.ratings[a.oldName]){s.ratings[n]=s.ratings[a.oldName];delete s.ratings[a.oldName];}if(Object.hasOwn(s.controllers,a.oldName)){s.controllers[n]=s.controllers[a.oldName];delete s.controllers[a.oldName];}break;}
   case 'add': {if(s.started)throw Error('El draft ya comenzó.');const n=String(a.name||'').trim();if(!n||Object.hasOwn(Object.prototype,n)||n.length>35||s.players.some(p=>p.toLowerCase()===n.toLowerCase())||s.players.length>=names.length)throw Error('Nombre inválido o repetido.');if(activePlayers(s).length>=16)(s.inactivePlayers??=[]).push(n);s.players.push(n);break;}
   case 'remove': if(s.started)throw Error('El draft ya comenzó.');s.players=s.players.filter(n=>n!==a.name);s.inactivePlayers=(s.inactivePlayers||[]).filter(n=>n!==a.name);delete s.ratings[a.name];delete s.controllers[a.name];break;
   case 'pause': {const t=clockInfo(s,now);if(!t||t.paused||t.expired)throw Error('No se puede pausar este turno.');s.clock.elapsed+=Math.max(0,now-s.clock.startedAt);s.clock.startedAt=null;break;}
   case 'resume': {const t=clockInfo(s,now);if(!t||!t.paused)throw Error('No hay un turno en pausa.');s.clock.startedAt=now;break;}
   case 'undo': {if(draftComplete(s))throw Error('El draft finalizó.');if(!s.picks.length)throw Error('No hay picks para deshacer.');const t=clockInfo(s,now);s.picks.pop();s.clock=newClock(now,t.bank,true);break;}
   case 'groupTie': {if(groupResultUntil(s)>now)throw Error('Espera el anuncio de los ganadores.');
    requireGroups(s);
    const g=s.groups;
    if(!g.schedule||g.firstPhaseClosed||!phaseFull(s)||g.rounds.some(r=>r.winner==='pending')||a.rev!==s.rev)throw Error('Desempate no disponible.');
    const teams=groupPlaces(s).last.map(x=>x.team);
    if(teams.length<2)throw Error('No hay empate en último lugar.');
    g.schedule.push({teams,mode:teams.length===2?'duel':'ffa',tie:true});g.matchTarget=g.schedule.length;break;
   }
   case 'groupTarget': {requireGroups(s);if(s.groups.schedule)throw Error('El calendario fija la duración de Grupos.');if(s.groups.firstPhaseClosed)throw Error('Fase cerrada.');if(a.target!==null&&(!Number.isInteger(a.target)||a.target<Math.max(1,s.groups.rounds.filter(r=>!r.cancelled).length)||a.target>100))throw Error('Cantidad de partidas inválida.');s.groups.matchTarget=a.target;break;}
   case 'groupEliminate': {requireGroups(s);if(groupResultUntil(s)>now)throw Error('Espera el anuncio de los ganadores.');const g=s.groups;if(!activeTeams(s).includes(a.team)||activeTeams(s).length<=1)throw Error('Equipo no disponible.');if(a.manual===true){if(g.schedule){delete g.schedule;g.matchTarget=null;}const names=teamMembers(s,a.team).filter(n=>!g.players[n]?.eliminated);g.eliminatedTeams.push(a.team);const cancelled=g.rounds.filter(r=>r.winner==='pending'&&matchTeams(s,r).includes(a.team));for(const r of cancelled){recordGameDraw(s,{id:r.gameId,name:r.title});r.cancelled=true;r.winner='cancelled';if(!r.locked)r.lineups=teamIndices(s).map(()=>[]);}if(g.matchTarget)g.matchTarget=Math.max(g.rounds.filter(r=>!r.cancelled).length,g.matchTarget);finishGroupExit(s,a.team,names,now);break;}if(g.firstPhaseClosed||!g.matchTarget||g.rounds.filter(r=>!r.cancelled).length<g.matchTarget||g.rounds.some(r=>r.winner==='pending'))throw Error('Completa todas las partidas de la fase.');const {last}=groupPlaces(s);if(last.length!==1)throw Error('Empate en último lugar: amplía la fase y juega un desempate.');if(a.team!==last[0].team)throw Error('Solo puede eliminarse el último equipo.');const names=teamMembers(s,a.team).filter(n=>!g.players[n]?.eliminated);g.eliminatedTeams.push(a.team);g.firstPhaseClosed=true;g.closedRoundIds=g.rounds.map(r=>r.id);finishGroupExit(s,a.team,names,now);break;}
   case 'groupPlayer': {if(!draftComplete(s)||!s.groups||!s.players.includes(a.name)||!Number.isInteger(a.points)||a.points<0||a.points>100000||typeof a.eliminated!=='boolean')throw Error('Datos de jugador inválidos.');if(!a.eliminated&&s.groups.eliminatedTeams.includes(teamIndices(s).find(i=>teamMembers(s,i).includes(a.name))))throw Error('Equipo eliminado.');const was=s.groups.players[a.name]?.eliminated;s.groups.players[a.name]={points:0,eliminated:a.eliminated};if(a.eliminated&&!was)recordElimination(s,[a.name],now);break;}
   case 'lifeMode': {
    if(s.started||s.seeding?.active||a.rev!==s.rev||!['balanced','fixed'].includes(a.mode))throw Error('Configura las vidas antes de iniciar el reto.');
    s.lifeMode=a.mode;s.appearanceLimit=4;delete s.defaultNextLifeMode;break;
   }
   case 'appearanceLimit': {if(threeGroupFFAs(s)&&a.limit!==4)throw Error('Con tres FFA el límite fijo es de 4 vidas por jugador.');if(!Number.isInteger(a.limit)||a.limit<1||a.limit>30)throw Error('El límite debe ser de 1 a 30 participaciones.');if(s.players.some(n=>appearances(s,n)>a.limit))throw Error('No puedes reducir el límite por debajo de las participaciones ya reservadas o jugadas.');s.appearanceLimit=a.limit;s.lifeMode='fixed';break;}
   case 'gameRule': {
    requireGroups(s);if(a.rev!==s.rev)throw Error('El catálogo cambió.');
    if(!gameById(a.gameId,s)||typeof a.roulette!=='boolean'||typeof a.once!=='boolean')throw Error('Regla de juego inválida.');
    if(a.once&&(s.groups.rounds.filter(r=>r.gameId===a.gameId||(!r.gameId&&r.title?.trim().toLowerCase()===gameById(a.gameId,s).name.toLowerCase())).length>1))throw Error('Este juego ya tiene más de una ronda.');
    const old=gameRule(s,a.gameId),rules={...old,roulette:a.roulette,once:a.once};for(const k of ['maxPlayers','maxKeyboard','maxKeyboardPerTeam'])if(a[k]!==undefined){if(!Number.isInteger(a[k])||a[k]<(k==='maxPlayers'?2:0)||a[k]>(k==='maxPlayers'?hardGameCap(a.gameId):16))throw Error('Requisito de juego inválido.');rules[k]=a[k];}if(a.controllerOnly!==undefined){if(typeof a.controllerOnly!=='boolean')throw Error('Requisito de mando inválido.');rules.controllerOnly=a.controllerOnly;}if(a.maxPlayers===undefined&&s.gameRules?.[a.gameId]?.maxPlayers==null)delete rules.maxPlayers;if(!s.gameRules)s.gameRules={};s.gameRules[a.gameId]=rules;break;
   }
   case 'groupRoulette': {
    requireGroups(s);
    const entry=groupDrawEntry(s,a),other=currentDay(s)?.find(x=>x.r&&x.slot.lane!==a.lane&&x.r.roulette?.openedRev===s.rev);
    const concurrent=!!entry&&!entry.r&&!!other&&Number.isSafeInteger(a.rev)&&a.rev===s.rev-1;
    if(a.rev!==s.rev&&!concurrent)throw Error('El estado cambió; vuelve a intentar.');
    if(role!=='host'){
     const slot=a.lane===undefined?scheduledSlot(s):entry?.slot,expected=slot?.teams??(!s.groups.schedule?activeTeams(s):[]);
     if(!canSpinGroup(s,role,expected)||expected.length<2||a.lane!==undefined&&(!entry||entry.r)||a.teams!==undefined&&(!Array.isArray(a.teams)||a.teams.length!==expected.length||!expected.every(n=>a.teams.includes(n)))||a.mode!==undefined&&(!slot||groupSlotModes(slot).length!==1||a.mode!==slot.mode))throw Error('Solo puedes girar la ruleta del enfrentamiento de tu equipo.');
     a={...a,teams:expected.slice(),mode:slot&&groupSlotModes(slot).length===1?slot.mode:undefined};
    }
    prepareGroupLane(s,a,now);
    if(s.groups.rounds.length>=100||(!s.groups.firstPhaseClosed&&phaseFull(s)))throw Error('Límite de partidas alcanzado.');
    a=scheduledAction(s,a);const teams=selectedTeams(s,a),pool=roulettePool(s).filter(g=>groupSizes(s,teams,g,null,a.mode).length),candidates=[];
    if(!pool.length)throw Error('No hay juegos disponibles para el sorteo.');
    candidates.push(...pool);
    const game=candidates[chooseIndex(randomIndex,candidates.length)],requirements=gameRule(s,game.id),sizes=groupSizes(s,teams,game,null,a.mode),size=sizes.at(-1);if(size<1)throw Error('No hay jugadores disponibles.');
    s.groups.rounds.push({freeTie:freeTie(s),id:s.groups.nextRoundId++,gameId:game.id,title:game.name,winner:'pending',size,teams,mode:game.id==='pubg'?'multi':a.mode||randomGroupMode(game,teams,size,randomIndex),requirements,lineups:teamIndices(s).map(()=>[]),locked:false,lineupDeadline:now+ROULETTE_MS+LINEUP_MS,roulette:{candidates:candidates.map(g=>g.id),selectedAt:now,revealAt:now+ROULETTE_MS,openedRev:s.rev+1}});recordGameDraw(s,game);
    break;
   }
   case 'groupRound': {
    requireGroups(s);if(a.rev!==s.rev)throw Error('El estado cambió; vuelve a revisar la ronda.');
    const game=a.index===undefined?gameById(a.gameId,s):null;
    const title=String(a.title||game?.name||'').trim();if(!title||title.length>80||![...teamIndices(s).map(teamId),'draw','pending'].includes(a.winner))throw Error('Nombre de ronda o resultado inválido.');
    if(a.index===undefined){
     prepareGroupLane(s,a,now);
     if(s.groups.rounds.length>=100||(!s.groups.firstPhaseClosed&&phaseFull(s)))throw Error('Límite de partidas alcanzado.');
     a=scheduledAction(s,a);if(!game)throw Error('Selecciona un juego del catálogo.');
     if(!gameAvailable(s,game.id))throw Error('Este juego solo puede aparecer una vez.');
     const teams=selectedTeams(s,a),requirements=gameRule(s,game.id),sizes=groupSizes(s,teams,game,null,a.mode),size=a.size===undefined?sizes.at(-1):a.size;
     if(!Number.isInteger(size)||!sizes.includes(size)||a.winner!=='pending')throw Error('Formato fuera del cupo de los equipos.');
     s.groups.rounds.push({freeTie:freeTie(s),id:s.groups.nextRoundId++,gameId:game.id,title,winner:'pending',size,teams,mode:groupMode(game,teams,size,a.mode),requirements,lineups:teamIndices(s).map(()=>[]),locked:false,lineupDeadline:now+LINEUP_MS});recordGameDraw(s,game);
    }else{
     if(!Number.isInteger(a.index)||a.index<0||a.index>=s.groups.rounds.length)throw Error('Ronda inválida.');
     const r=s.groups.rounds[a.index];if(r.id!==a.id||r.cancelled)throw Error('La ronda cambió o fue cancelada.');if(s.groups.firstPhaseClosed&&(s.groups.closedRoundIds||[]).includes(r.id))throw Error('Resultado de fase cerrada.');if(!['pending','draw',...matchTeams(s,r).map(teamId)].includes(a.winner))throw Error('El ganador debe participar.');
     if(r.winner!=='pending'&&a.winner==='pending'&&s.groups.schedule?.some(x=>x.day)&&s.groups.rounds.slice(a.index+1).some((_,k)=>!s.groups.schedule[a.index]?.day||s.groups.schedule[a.index+1+k]?.day!==s.groups.schedule[a.index].day))throw Error('Ya empezó una jornada posterior.');
     if(!r.legacy&&!r.locked&&a.winner!=='pending')throw Error('Bloquea todas las alineaciones antes de registrar el resultado.');
     if(a.size!==undefined&&a.size!==r.size){
      if(!groupResizeOptions(s,r,now).includes(a.size))throw Error('Formato inválido, ronda cerrada o alineaciones ya bloqueadas.');
      r.requirements=roundRules(s,r);r.size=a.size;r.mode=groupMode(gameById(r.gameId,s),matchTeams(s,r),a.size,groupSlotModes(scheduledSlot(s,r.id)).length===1?scheduledSlot(s,r.id).mode:undefined);
      if(Number.isFinite(r.lineupDeadline)){r.lineupDeadline=now+LINEUP_MS;r.lineupResolved=false;r.lineupFailures=[];}
     }
     const changedWinner=r.winner!==a.winner;if(changedWinner){r.finishedAt=a.winner==='pending'?null:now;r.winningPlayers=matchTeams(s,r).filter(i=>teamId(i)===a.winner).flatMap(i=>r.lineups?.[i]||[]);r.winnerTeamName=matchTeams(s,r).map(i=>({i,name:teamLabel(s,i)})).find(t=>teamId(t.i)===a.winner)?.name||null;}r.title=title;r.winner=a.winner;if(changedWinner&&a.winner!=='pending')recordGroupResult(s,r,now);else if(changedWinner&&s.groups.resultPresentation?.rounds.some(x=>x.id===r.id))delete s.groups.resultPresentation;
    }break;
   }
   case 'groupLock': {
    const r=managedRound(s,a.id);if(a.rev!==s.rev||r.locked||r.winner!=='pending')throw Error('La ronda cambió o ya está bloqueada.');
    if(r.lineupReply!=null)throw Error('Espera la respuesta del equipo.');
    if(r.roulette?.revealAt>now)throw Error('Espera la revelación del juego.');startRoundIfReady(s,r,now);if(!r.locked)throw Error('Faltan alineaciones.');break;
   }
   case 'groupConfirmControllers': {
    if(a.rev!==s.rev)throw Error('La ronda cambió.');
    confirmRoundControllers(s,managedRound(s,a.id),now);break;
   }
   case 'groupReopenLineup': {const r=managedRound(s,a.id);if(a.rev!==s.rev||r.locked||r.winner!=='pending'||r.lineupReply!=null||r.roulette?.revealAt>now)throw Error('No se puede reabrir la selección.');r.lineupDeadline=now+LINEUP_MS;r.lineupResolved=false;r.lineupFailures=[];break;}
   case 'groupClearLineup': {
    const r=managedRound(s,a.id);if(a.rev!==s.rev||r.locked||r.winner!=='pending'||r.lineupReply!=null||!matchTeams(s,r).includes(a.team))throw Error('No se puede liberar esta alineación.');r.lineups[a.team]=[];if(Number.isFinite(r.lineupDeadline)){r.lineupDeadline=now+LINEUP_MS;r.lineupResolved=false;r.automaticLineups=(r.automaticLineups||[]).filter(i=>i!==a.team);r.lineupFailures=[];}break;
   }
   case 'removeRound': {requireGroups(s);if(a.rev!==s.rev||!Number.isInteger(a.index)||a.index<0||a.index>=s.groups.rounds.length||s.groups.rounds[a.index].id!==a.id)throw Error('Ronda inválida o modificada.');if(s.groups.rounds[a.index].roulette?.revealAt>now)throw Error('Espera a que termine la ruleta.');if(s.groups.schedule&&a.index!==s.groups.rounds.length-1)throw Error('Solo puedes quitar la ronda actual.');if(s.groups.rounds[a.index].locked)throw Error('No se puede borrar una ronda con participaciones bloqueadas.');{const r=s.groups.rounds[a.index];recordGameDraw(s,{id:r.gameId,name:r.title});}s.groups.rounds.splice(a.index,1);break;}
   case 'reset': s.drawnGames=[];if(s.prizes){s.prizes.batches=[];s.prizes.awards=[];s.prizes.retired=[];}if(s.defaultNextLifeMode){s.lifeMode='balanced';s.appearanceLimit=4;delete s.defaultNextLifeMode;}s.later=null;s.seeding={active:false,winners:[]};s.started=false;s.picks=[];s.captains=teamIndices(s).map(()=> '');s.clock=null;s.groups=null;break;
   default:throw Error('Acción inválida.');
  }
 }
 s.rev++;return s;
}
if(typeof module!=='undefined')module.exports={groupLifeBudget,groupReserveLimit,threeGroupFFAs,PRIZE_TEMPLATE,fixedPrize,hardGameCap,maximalSurvivalFormats,survivalRoundAdjustment,survivalOverrideOptions,PRIZE_CATEGORIES,PRIZE_SPIN_MS,PRIZE_CATA_MS,queuePrizes,prizePending,prizeReady,advancePrizeReveal,publicPrizeState,TOP_FOUR_ROUNDS,topFourRounds,finalTable,topFourPlace,topFourPoints,currentDay,canSpinGroup,canSpinLater,canOpenGroupRound,groupLives,balancedGroups,betaPresentationFrame,transitionUntil,transitionStatus,groupCeremonyBlocked,groupCeremonyUntil,groupResultUntil,ROUND_VICTORY_MS,expireAssembly,ASSEMBLY_MS,advanceDraft2,DRAFT2_PICK_MS,advanceLaterLineups,laterLineupOpen,laterTeamRoster,canChooseLaterLineup,publicTournamentState,finalGames,finalTitleKey,advanceFinalAutostart,advancePairNegotiation,ALLIANCE_NEGOTIATION_MS,pairNegotiationFree,pairNegotiationOpen,drawOptions,planTournament,reserveRequirements,reserveFits,CATALOG_PHASES,catalogGames,catalogUsed,catalogPhase,catalogMode,catalogAllocation,catalogProtected,groupSizes,pubgSquadCaps,groupSquadCaps,groupLineupCap,flexibleGroupSquads,groupResizeOptions,inferredGameMax,perTeamGameCap,groupMode,BETA_GAMES,betaRoundSpec,betaGamePool,BETA_PHASES,needsGroupRescue,betaCanStart,betaMatch,betaTurn,SEED_CELEBRATION_MS,seedingCelebrating,seedingWinners,seedingComplete,seedingEligible,LINEUP_MS,LINEUP_REPLY_MS,lineupOpen,lineupPending,lineupBusy,expireLineups,activePlayers,maxGameSize,roundRules,activeTeams,matchTeams,standings,initial,current,available,teamCount,teamIndices,teamId,teamCapacity,maxRoundSize,suggestedSize,roundFormat,teamLabel,teamIdentity,captainIdentity,TEAM_IDENTITIES,teamMembers,teamStats,controllerStats,appearances,GAME_CATALOG,gameById,gameRule,gameUsed,gameAvailable,roulettePool,ROULETTE_MS,rouletteActive,apply,expirePick,clockInfo,draftComplete,upgradeState};
