const test=require('node:test'),assert=require('node:assert/strict'),m=require('../model');
function fixture(tie=[]){
 const s=m.initial(),names=m.activePlayers(s).slice(0,12);
 s.later={phase:'survival',teams:[0,1,2].map(i=>({captain:names[i*4],members:names.slice(i*4,i*4+4),lives:4})),tie,history:[],pendingRound:null};
 s.customCatalog=Array.from({length:12},(_,i)=>({id:'survival-regression-'+i,name:'Survival '+i,phases:['survival'],explicitPhases:true,duel:[1,2,3,4],multi:[{teams:3,size:2}],ffa:0,size:2}));
 return s;
}
function formats(s,id){return m.drawOptions(s,s.later).find(x=>x.game.id===id)?.formats;}
function draw(s,id,mode){
 const opts=m.drawOptions(s,s.later),i=opts.findIndex(x=>x.game.id===id);assert(i>=0,id);
 const formats=opts[i].formats,j=mode?formats.findIndex(x=>x.mode===mode):0;assert(j>=0);
 const indices=[i,j];m.apply(s,{type:'betaSelectGame',roulette:true,rev:s.rev},'host',1000,max=>indices.shift()??0);return s.later.pendingRound;
}
test('ShellShock distributes its eight-player FFA capacity across three squads, with two reps each',()=>{
 const s=fixture(),p=draw(s,'shellshock-live');assert.equal(p.size,2);assert.equal(p.mode,'ffa');assert.equal(p.format,'2 vs 2 vs 2 · FFA individual');assert.equal(p.formatCandidates.length,1);
 for(let i=0;i<3;i++){const team=s.later.teams[i];m.apply(s,{type:'betaLaterLineup',roundId:p.id,team:i,names:team.members.slice(0,2),rev:s.rev},'viewer',p.revealAt+1,()=>0,team.captain);}
 assert(p.lineupLocked);assert.deepEqual(p.representatives.map(x=>x.length),[2,2,2]);
 const custom=fixture();custom.catalogRules={'shellshock-live':{multi:[{teams:3,size:2}]}};
 assert.deepEqual(formats(custom,'shellshock-live').map(x=>[x.mode,x.size]),[['multi',2],['ffa',2]]);
});
test('Duck Game tie break reaches 4v4, with all four members from both teams',()=>{
 for(const mode of ['duel','ffa']){
  const s=fixture([0,1]),p=draw(s,'duck-game',mode);assert.equal(p.size,4);assert.deepEqual(p.teams,[0,1]);assert(p.format.startsWith('4 vs 4'));
  assert.deepEqual(p.formatCandidates.map(x=>[x.mode,x.size]),[['duel',4],['ffa',4]]);
 }
});
test('SpeedRunners physical cap applies even to legacy inflated catalogue and rules',()=>{
 for(const tie of [[],[0,1]]){
  const s=fixture(tie);s.catalogRules={speedrunners:{ffa:12,duel:[1,2,3,4],multi:[{teams:3,size:2},{teams:3,size:3}]}};s.gameRules.speedrunners={maxPlayers:12};
  assert.equal(m.gameRule(s,'speedrunners').maxPlayers,4);
  const eligible=formats(s,'speedrunners');assert(eligible.length);assert(eligible.every(f=>f.size===(tie.length?2:1)&&f.size*f.teams.length<=4));
  assert(m.upgradeState(s));assert.equal(s.gameRules.speedrunners.maxPlayers,4);assert(!m.upgradeState(s));
 }
 const s=fixture();s.catalogRules={speedrunners:{ffa:12}};assert.equal(m.gameRule(s,'speedrunners').maxPlayers,4);
 s.gameRules.speedrunners={maxPlayers:3};assert.equal(m.gameRule(s,'speedrunners').maxPlayers,3);
});
test('prefer playable sizes without losing the only enabled mode to a keyboard limit',()=>{
 const s=fixture([0,1]);s.later.teams[1].members.pop();assert(formats(s,'duck-game').every(f=>f.size===3));
 s.gameRules['duck-game']={maxPlayers:4};assert(formats(s,'duck-game').every(f=>f.size===2));
 s.gameRules['duck-game'].maxKeyboardPerTeam=1;assert.deepEqual(formats(s,'duck-game').map(x=>[x.mode,x.size]),[['ffa',1]]);
 s.catalogRules={'duck-game':{ffa:0,duel:[2,4]}};assert.deepEqual(formats(s,'duck-game').map(x=>[x.mode,x.size]),[['duel',2]]);
 s.gameRules['duck-game'].maxPlayers=3;assert.equal(formats(s,'duck-game'),undefined);
});
test('administrator can adjust existing revealed unlocked round in place; not locked or stale rounds',()=>{
 const s=fixture([0,1]),p=draw(s,'duck-game','duel'),rev=s.rev,oldId=p.id,now=p.revealAt+100;
 p.size=1;p.mode='duel';p.format='1 vs 1 · Equipos';p.representatives[0]=[s.later.teams[0].members[0]];delete p.formatPolicy;
 const adjust=m.survivalRoundAdjustment(s,now);assert.equal(adjust.spec.size,4);
 assert.throws(()=>m.apply(s,{type:'betaSurvivalMax',roundId:p.id,rev:s.rev},'viewer',now,()=>0,s.later.teams[0].captain));
 m.apply(s,{type:'betaSurvivalMax',roundId:p.id,rev:s.rev},'host',now,()=>0);
 assert.equal(p.gameId,'duck-game');assert.equal(p.size,4);assert.equal(p.mode,'duel');assert.deepEqual(p.representatives,[[],[]]);assert.equal(p.lineupDeadline,now+m.LINEUP_MS);assert.notEqual(p.id,oldId);assert.equal(s.later.history.length,0);
 assert.throws(()=>m.apply(s,{type:'betaLaterLineup',roundId:oldId,team:0,names:s.later.teams[0].members,original:'[]',rev},'viewer',now+1,()=>0,s.later.teams[0].captain));
 assert.equal(m.survivalRoundAdjustment(s,now),null);
 p.size=1;p.lineupLocked=true;assert.equal(m.survivalRoundAdjustment(s,now),null);assert.throws(()=>m.apply(s,{type:'betaSurvivalMax',roundId:p.id,rev:s.rev},'host',now,()=>0));
});
test('live administrator override works before result even after lineups lock, and preserves game and lives',()=>{
 const s=fixture([0,1]),p=draw(s,'duck-game','duel'),oldId=p.id,now=p.revealAt+100;
 const live=(args,role='host',at=now)=>m.apply(s,{type:'betaSurvivalOverride',rev:s.rev,roundId:p.id,...args},role,at,()=>0,s.later.teams[0].captain);
 assert.equal(m.survivalOverrideOptions(s,p.revealAt-1).length,0);
 assert.throws(()=>live({mode:'duel',size:2},'viewer'));
 assert.throws(()=>live({mode:'duel',size:5}));
 for(const team of p.teams)m.apply(s,{type:'betaLaterLineup',roundId:p.id,team,names:s.later.teams[team].members,rev:s.rev},'host',now,()=>0);
 assert(p.lineupLocked);assert(s.later.presentation);
 const before=s.later.teams.map(t=>t.lives);
 live({mode:'duel',size:2},'host',now+1);
 assert.equal(p.gameId,'duck-game');assert.equal(p.size,2);assert.equal(p.formatPolicy,'host-override');assert(!p.lineupLocked);assert.notEqual(oldId,p.id);assert.equal(p.lineupDeadline,now+1+m.LINEUP_MS);assert.deepEqual(p.representatives,[[],[]]);assert.deepEqual(s.later.teams.map(t=>t.lives),before);assert.equal(s.later.history.length,0);assert.equal(s.later.presentation,undefined);
 assert.throws(()=>live({roundId:oldId,mode:'duel',size:4}));
 for(const team of p.teams)m.apply(s,{type:'betaLaterLineup',roundId:p.id,team,names:s.later.teams[team].members.slice(0,2),rev:s.rev},'host',now+2,()=>0);
 m.apply(s,{type:'betaSurvival',winner:0,rev:s.rev},'host',now+10000,()=>0);
 assert.equal(s.later.history.length,1);assert.throws(()=>live({mode:'duel',size:4},'host',now+20000));
});
test('cancelling a revealed game does not make it eligible again, even for a tie break',()=>{
 const s=fixture([0,1]),p=draw(s,'duck-game','duel'),now=p.revealAt+100;
 m.apply(s,{type:'betaCancelGame',rev:s.rev},'host',now,()=>0);
 assert(!m.drawOptions(s,s.later).some(x=>x.game.id==='duck-game'));
 assert(m.catalogUsed(s,m.gameById('duck-game',s)));
 assert(s.drawnGames.some(x=>x.id==='duck-game'));
 const options=m.drawOptions(s,s.later);for(const {game} of options)s.drawnGames.push({id:game.id,name:game.name});
 assert.equal(m.drawOptions(s,s.later).length,0);
 assert.throws(()=>m.apply(s,{type:'betaSelectGame',roulette:true,rev:s.rev},'host',now+1,()=>0));
});
test('osu! accepts 3 of 4 without changing the other teams or padding at timeout',()=>{
 const s=fixture(),p=draw(s,'osu','ffa'),t=s.later;
 assert.equal(p.size,4);
 const submit=(i,n)=>m.apply(s,{type:'betaLaterLineup',roundId:p.id,team:i,names:t.teams[i].members.slice(0,n),rev:s.rev},'viewer',p.revealAt+1,()=>0,t.teams[i].captain);
 submit(0,4);submit(0,3);submit(1,4);
 assert(!p.lineupLocked);
 assert(m.advanceLaterLineups(s,p.lineupDeadline,()=>0));
 assert.deepEqual(p.automaticRepresentatives,[2]);
 assert.deepEqual(p.representatives.map(ns=>ns.length),[3,4,4]);
 assert.equal(p.size,4);assert.equal(p.format,'3 vs 4 vs 4 · FFA individual');
 m.apply(s,{type:'betaSurvival',winner:0,rev:s.rev},'host',p.matchReadyAt,()=>0);
 assert.equal(t.history[0].format,p.format);
 assert.deepEqual(t.history[0].representatives[0],t.teams[0].members.slice(0,3));
});
test('4v4 tie break locks immediately with three players against four',()=>{
 const s=fixture([0,1]),p=draw(s,'duck-game','duel');
 assert.equal(p.size,4);
 for(const team of p.teams){
  const {members,captain}=s.later.teams[team];
  m.apply(s,{type:'betaLaterLineup',roundId:p.id,team,names:members.slice(0,3+team),rev:s.rev},'viewer',p.revealAt+1,()=>0,captain);
 }
 assert(p.lineupLocked);assert.equal(p.format,'3 vs 4 · Equipos');
 assert(!m.advanceLaterLineups(s,p.lineupDeadline,()=>0));
});
test('the captain can deselect a fourth player and confirm three from the round panel',async()=>{
 const fs=require('node:fs'),vm=require('node:vm'),path=require('node:path');
 const source=fs.readFileSync(path.join(__dirname,'..','index.html'),'utf8');
 const model=fs.readFileSync(path.join(__dirname,'..','model.js'),'utf8').trim();
 assert(source.includes(model));
 const section=(a,b)=>source.slice(source.indexOf(a),source.indexOf(b,source.indexOf(a)));
 const state=fixture(),p=draw(state,'osu','ffa'),team=state.later.teams[0],now=p.revealAt+1;
 const inputs=team.members.map(value=>({value,checked:true})),button={};
 const card={dataset:{rbRepTeam:'0'},querySelector:()=>button,querySelectorAll:()=>inputs};
 const panel={querySelectorAll:selector=>selector==='[data-rb-rep-team]'?[card]:[]};
 const ctx=vm.createContext({state,role:'viewer',discordUser:{participant:team.captain},laterRevealTimer:0,clearTimeout,
  $:()=>panel,esc:String,serverNow:()=>now,avatar:()=>'',controllerTag:()=>'',gameArtwork:()=>'',formatClock:String,
  rbSide:(t,i)=>({name:String(i),members:t.teams[i].members}),act:a=>{m.apply(state,a,'viewer',now,()=>0,team.captain);return true;}});
 vm.runInContext([model,section('function rbRoster(','function rbTeam('),section('function rbMatch(','function rbPhaseStrip('),
  section('function catalogDrawing(','function assignedPhaseText('),section('const laterRepDraft=','function drawPanel(')].join('\n'),ctx);
 ctx.renderLaterRound();
 assert.match(panel.innerHTML,/Máximo 4 por equipo/);
 assert.doesNotMatch(panel.innerHTML,/<details|Confirma exactamente|modalidades con ese cupo/);
 inputs.forEach(x=>x.checked=false);inputs[0].onchange();assert(button.disabled);
 inputs.slice(0,3).forEach(x=>x.checked=true);inputs[2].onchange();assert(!button.disabled);
 await button.onclick();ctx.renderLaterRound();
 assert.deepEqual([...p.representatives[0]],team.members.slice(0,3));
 assert.match(panel.innerHTML,/✓ 3 \/ 4/);
 assert.match(panel.innerHTML,/FFA de 11 jugadores/);
});
