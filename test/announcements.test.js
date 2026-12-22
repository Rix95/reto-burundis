const test=require('node:test'),assert=require('node:assert/strict');
const m=require('../model'),{createFeed}=require('../announcements');
const rng=()=>0;
function room(later){
 const s=m.initial(),messages=[],feed=createFeed(x=>messages.push(x));
 s.prizes.enabled=false; // Baseline announcement tests run without a prize break.
 if(later)s.later={history:[],teams:[],...later};
 function action(type,now,data={},actor=null){
  const before=structuredClone(s);
  m.apply(s,{type,rev:s.rev,...data},actor?'viewer':'host',now,rng,actor);
  feed.update(before,s,type,now);
 }
 function auto(fn,now){
  const before=structuredClone(s);
  assert(fn(s,now,rng));
  feed.update(before,s,undefined,now);
 }
 return {s,action,auto,messages,tick:feed.tick,all:()=>messages.join('\n')};
}
const players=['Rix','THT','Joker','Sailant','Futter','Johnzx'];
test('Fall Guys, privilege, assembly close and second draft include clock-driven events, never individual votes',()=>{
 const f=room();
 f.action('seedStart',1000,{tournament:true});f.action('seedWin',1100,{name:'Rix'});
 assert.match(f.all(),/Corona 1\/4.*Rix/);
 const {s,action,auto,messages,all}=room({phase:'privilege',leader:'Rix',votes:[],survivors:[
  {captain:'Rix',members:players.slice(0,2)},{captain:'Joker',members:players.slice(2,4)},{captain:'Futter',members:players.slice(4)}
 ]});
 action('betaPrivilege',1000,{keep:false});
 assert.match(all(),/Asamblea/);
 action('betaVote',1001,{from:'Rix',to:'Joker'});
 assert.equal(messages.length,1);
 auto(m.expireAssembly,s.later.assemblyDeadline);
 assert.match(all(),/Segundo draft.*Joker/);
 while(s.later.phase==='draft2')auto(m.advanceDraft2,s.later.draft2Deadline);
 assert.equal(messages.filter(x=>x.includes('selección automática')).length,3);
 assert.match(all(),/Supervivencia.*4 vidas/);
});
test('survival draw waits for the wheel, automatic lineups, lives and transition into FFA',()=>{
 const teams=Array.from({length:3},(_,i)=>{const members=m.initial().players.slice(i*4,i*4+4);return {members,captain:members[0],lives:4};});
 const {s,action,auto,tick,messages,all}=room({phase:'survival',teams,startingLives:4,tie:[]});
 action('betaSelectGame',1000,{roulette:true});
 const p=s.later.pendingRound;
 tick(p.revealAt-1);assert.equal(messages.length,0);
 tick(p.revealAt);tick(p.revealAt+1);assert.equal(messages.length,1);assert(messages[0].includes(p.game));
 auto(m.advanceLaterLineups,p.lineupDeadline);assert.match(messages.at(-1),/🎮/);
 action('betaSurvival',p.matchReadyAt+1,{winner:0});
 assert.match(messages.at(-1),/Gana/);
 tick(p.matchReadyAt+9000);assert.match(messages.at(-1),/3\/4 vidas/);
 teams[2].lives=1;
 const t=s.later;
 t.pendingRound={teams:[0,1,2],stage:'survival',game:'Game',revealAt:0};
 action('betaSurvival',400000,{winner:0});assert.equal(t.phase,'salvation');
 assert.doesNotMatch(all(),/FFA de Salvación/);
 tick(500000);assert.match(all(),/Fin de la participación/);assert.match(all(),/FFA de Salvación/);
});
test('short path announces five games, private offers stay private, timeout forms pairs and leads to Top 4',()=>{
 const {s,action,auto,tick,messages,all}=room({phase:'salvation',short:true,remaining:players,pairs:[],ffaWins:Object.fromEntries(players.map(n=>[n,0]))});
 const t=s.later;
 for(let i=0;i<5;i++){
  t.pendingRound={stage:'salvation',teams:players,game:'Test'+i,revealAt:0};
  action('betaSave',i*20000+1,{winner:players[i]});
 }
 assert.equal(t.phase,'pairs');assert.equal(messages.length,5);
 auto(m.advancePairNegotiation,100000);assert.match(messages.at(-1),/3 minutos/);
 action('betaPairOffer',100100,{to:'THT',negotiationId:t.pairNegotiation.id},'Rix');assert.equal(messages.length,6);
 auto(m.advancePairNegotiation,t.pairNegotiation.deadline);
 assert.match(messages.at(-1),/Alianzas confirmadas/);
 for(let i=0;i<4;i++){
  const {teams}=m.betaMatch(t);
  t.pendingRound={teams,game:'Duel '+i,stage:'alliances',revealAt:0};
  action('betaAlliance',400000+i*100000,{winner:Math.min(...teams)});
 }
 tick(800000);assert.equal(t.phase,'final');
 assert.match(all(),/Gana Pareja/);assert.match(all(),/Primera pareja clasificada/);assert.match(all(),/Top 4.*4 juegos/);
});
test('winner and save are distinct and the manual ceremony gates the Top 4',()=>{
 const {s,action,tick,messages,all}=room({phase:'salvation',short:false,remaining:players,saved:[],ffaWins:Object.fromEntries(players.map(n=>[n,0]))});
 for(let i=0;i<4;i++){
  s.later.pendingRound={stage:'salvation',teams:players,game:'Test'+i,revealAt:0};
  action('betaSave',1000+i*30000,{winner:'Rix'});
  action('betaChooseSave',12000+i*30000,{saved:players[i]},'Rix');
 }
 tick(200000);assert.equal(messages.filter(x=>x.includes('Gana Rix')).length,4);
 assert.doesNotMatch(all(),/Top 4/);
 action('betaCinemaStart',201000);tick(301000);assert.match(all(),/Top 4/);
 assert.equal(messages.filter(x=>x.includes('A salvo')).length,4);
});
test('Top 4 records shared positions, totals and playoffs without duplicate messages on replay',()=>{
 const {s,action,tick,all,messages}=room({phase:'final',finalists:players.slice(0,4)});
 for(let i=0;i<4;i++){
  const now=100000*i+1;
  action('betaSelectGame',now,{roulette:true});
  const p=s.later.pendingRound;
  action('betaFinalRank',now+20000,{id:p.gameId,order:p.teams,places:[1,2,2,4]});
 }
 assert.match(all(),/2.º THT .*2.º Joker/);assert.match(all(),/Rix 16/);
 assert.match(all(),/Desempate pendiente · THT, Joker/);
 action('betaSelectGame',400000,{roulette:true});
 const p=s.later.pendingRound;action('betaFinalRank',420000,{id:p.gameId,order:p.teams});
 assert.doesNotMatch(all(),/Gran Final BO5/);
 tick(480000);assert.match(all(),/Gran Final BO5.*Rix vs THT/);
 const count=messages.length;action('betaCinemaReplay',490000);tick(600000);
 assert.equal(messages.length,count);
});
function finalRoom(){
 const finalists=players.slice(0,4),f={rounds:[0,1,2,3].map(i=>({id:'g'+i,order:finalists})),ties:[],picks:[],ballots:[],wins:[],started:false};
 const r=room({phase:'final',finalists,finale:f});
 const games=m.finalGames(r.s,f,true);
 for(const g of games.slice(0,3))r.action('betaFinalPick',1000,{id:g.id});
 return {...r,f,games};
}
test('anonymous vote, delayed fifth title, BO5 scoreboard and coronation, with no replay duplicates',()=>{
 const {action,messages,all,tick,f,games}=finalRoom();
 assert.match(all(),/Votación abierta/);
 const before=all();
 action('betaFinalVote',2000,{voteId:f.voteId,ids:[games[3].id]},'community-private-id');
 assert.equal(all(),before);
 action('betaFinalClose',3000);assert(all().includes(games[3].name));assert(!all().includes('quinto juego'));
 tick(12000);assert(messages.at(-1).includes(games[0].name));assert.match(messages.at(-1),/quinto juego/);
 for(let i=0;i<3;i++)action('betaFinalWin',100000*(i+1),{winner:'Rix'});
 assert.match(messages.at(-1),/Segundo lugar.*THT/);assert.doesNotMatch(messages.at(-1),/Rix/);assert.doesNotMatch(all(),/es campeón/);
 tick(400000);assert.match(all(),/Rix · 3 a 0/);assert.match(all(),/Rix es campeón.*Burundis/);
 assert.doesNotMatch(all(),/community-private-id/);
 action('betaCinemaReplay',410000);action('betaCinemaSkip',410001);tick(500000);
 assert.equal(messages.filter(x=>x.includes('es campeón')).length,1);
});
test('a reset cancels future reveals and a skip delivers the rest just once',()=>{
 const {action,tick,games,all,messages}=finalRoom();
 action('betaFinalClose',2000,{override:true,ids:[games[3].id]});
 action('betaCinemaSkip',2001);
 assert.equal(messages.filter(x=>x.includes('quinto juego')).length,1);
 action('betaFinalWin',50000,{winner:'THT'});
 action('reset',50001);
 const end=all();tick(90000);assert.equal(all(),end);
});
test('group wheels reveal both matches independently',()=>{
 const {s,action,messages,tick}=room(),names=m.activePlayers(s);
 s.started=true;s.captains=names.slice(0,4);
 s.picks=names.slice(4).map((name,i)=>({name,team:i%4}));
 delete s.groups;m.upgradeState(s);
 s.groups.schedule=s.groups.schedule.slice(0,2);s.groups.matchTarget=2;
 s.catalogRules=Object.fromEntries(['hidden-in-plain-sight','duck-game'].map(id=>[id,{review:false,explicitPhases:true,phases:['groups'],duel:[2],ffa:0,multi:[]}]));
 action('groupRoulette',1000,{teams:s.groups.schedule[0].teams});
 action('groupRoulette',1100,{teams:s.groups.schedule[1].teams});
 const [a,b]=s.groups.rounds;
 tick(a.roulette.revealAt-1);assert.equal(messages.length,0);
 tick(a.roulette.revealAt);assert.equal(messages.length,1);assert(messages[0].includes(a.title));
 tick(b.roulette.revealAt);assert.equal(messages.length,2);assert(messages[1].includes(b.title));
});
test('coronation waits for the prize break and keeps the gift private',()=>{
 const {action,auto,s,all,tick,games}=finalRoom();
 action('prizeToggle',1100,{enabled:true});
 action('prizeRename',1200,{changes:[{id:s.prizes.inventory.find(x=>x.category==='final').id,name:'SecretGift'}]});
 action('betaFinalClose',2000,{override:true,ids:[games[3].id]});
 for(let i=1;i<=3;i++)action('betaFinalWin',100000*i,{winner:'Rix'});
 tick(400000);assert.doesNotMatch(all(),/es campeón/);
 const turn={batchId:s.prizes.batches[0].id,cursor:0};
 action('prizeReveal',400001,turn);
 action('prizeConfirm',410001,{...turn,choice:'original'});
 action('prizeNext',410002,turn);
 assert.match(all(),/Rix es campeón/);assert.doesNotMatch(all(),/SecretGift/);
});
