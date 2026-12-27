const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const m=require('../model.js');

function fixture(n=16,seed=27){
 const state=m.initial();
 const random=max=>Math.floor(((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296)*max);
 const players=state.players.slice(0,n);
 state.inactivePlayers=state.players.slice(n);
 state.controllers=Object.fromEntries(players.map(name=>[name,true]));
 state.started=true;
 state.captains=players.slice(0,4);
 state.clock={startedAt:1000,elapsed:0,bank:[90000,90000,90000,90000]};
 function act(type,args={},now=2000){
  m.apply(state,{type,rev:state.rev,...args},'host',now,random);
 }
 for(const name of players.slice(4))act('pick',{name});
 return {state,players,random,act};
}

test('shared web model, life limits and calendar for 8 through 16',()=>{
 const read=file=>fs.readFileSync(path.join(__dirname,'..',file),'utf8');
 assert.ok(read('index.html').includes(read('model.js')));
 for(let n=8;n<=16;n++){
  const {state:s,players}=fixture(n);
  assert.equal(s.groups.matchTarget,n>=13?9:8);
  assert.equal(s.groups.schedule.filter(x=>x.mode==='ffa').length,n>=13?3:2);
  assert.equal(m.planTournament(s).ffaCount,n>=13?3:2);
  assert.equal(m.groupReserveLimit(s),n>=13&&n<=15?2:0);
  if(n===16)assert.ok(players.every(name=>m.groupLives(s,name)===4));
  if(n>=13&&n<16){
   for(const team of m.planTournament(s).members){
    assert.equal(team.reduce((sum,name)=>sum+m.groupLives(s,name),0),12);
   }
  }
 }
});

test('only untouched calendars upgrade and custom exclusions stay in effect',()=>{
 for(const n of [13,14,15,16])for(const played of [true,false]){
  const {state:s,players}=fixture(n);
  s.groups.schedule.pop();s.groups.matchTarget=8;
  if(played)s.groups.rounds.push({id:1,teams:[0,1],gameId:'duck-game',title:'Duck Game',winner:'blue',lineups:[[],[],[],[]]});
  m.upgradeState(s);m.upgradeState(s);
  assert.equal(s.groups.schedule.length,played?8:9);
  assert.equal(s.groups.matchTarget,played?8:9);
  assert.equal(m.groupLives(s,players[0]),n===16&&!played?4:3);
 }
 const {state:s}=fixture();
 s.catalogRules={'pummel-party':{review:true}};
 assert.equal(m.gameById('pummel-party',s).review,true);
});

test('planner allocates three eight-player games and 14 distinct later titles',()=>{
 const {state:s,random}=fixture();
 const p=m.planTournament(s,{players:16,randomIndex:random});
 assert.equal(p.total,64);
 assert.equal(p.needed,23);
 assert.equal(p.planned,23);
 assert.equal(p.routes[0].unique,24); // includes Fall Guys
 assert.equal(new Set([...p.rounds,...p.reserves].map(r=>r.gameId)).size,23);
 assert.equal(p.rounds.filter(r=>r.teams.length===4&&r.size===2).length,3);
});

test('all nine matches can run, including parallel draws and expired selections',()=>{
 for(const n of [13,14,15,16])for(let seed=1;seed<=Number(process.env.GROUP_RUNS||3);seed++){
  const {state:s,players,random,act}=fixture(n,seed);
  if(seed%2===0)s.lifeMode='fixed';
  let now=100000;
  for(const count of [2,2,2,1,1,1]){
   const start=s.groups.rounds.length;
   for(let j=0;j<count;j++)act('groupRoulette',{},now);
   const batch=s.groups.rounds.slice(start);
   now+=180000;
   m.expireLineups(s,now,random);
   for(const [j,r] of batch.entries()){
    assert.ok(r.locked);
    if(start>=6){
     assert.equal(r.size,2);
     assert.deepEqual(r.lineups.map(xs=>xs.length),[2,2,2,2]);
     assert.ok(r.roulette.candidates.every(id=>m.gameRule(s,id).maxPlayers>=8));
    }
    act('groupRound',{id:r.id,title:r.title,index:start+j,winner:m.teamId(r.teams[0])},now);
   }
   now+=15000;
  }
  assert.equal(new Set(s.groups.rounds.map(r=>r.gameId)).size,9);
  for(const i of [0,1,2,3]){
   const budget=m.groupLifeBudget(s,i);
   const used=m.teamMembers(s,i).reduce((sum,n)=>sum+Math.max(0,m.appearances(s,n)-m.groupLives(s,n)),0);
   assert.equal(budget.reserve,budget.limit-used);
   assert.equal(budget.limit,n<16&&s.lifeMode==='balanced'?2:0);
   if(budget.limit){
    const plays=m.teamMembers(s,i).reduce((sum,n)=>sum+m.appearances(s,n),0);
    assert.equal(budget.total,14-plays);
   }
  }
  assert.equal(m.catalogAllocation(s).covered,n===15?15:14);
  assert.throws(()=>act('groupRoulette',{},now),/Límite/);
 }
});

test('planner counts two shared lives once per team and keeps all three FFAs',()=>{
 for(const n of [13,14,15]){
  const {state:s,random}=fixture(n);
  const p=m.planTournament(s,{randomIndex:random});
  assert.equal(p.total,56);
  assert.equal(p.remaining,56-p.rounds.reduce((sum,r)=>sum+r.size*r.teams.length,0));
  assert.equal(p.rounds.length,9);
  assert.equal(p.rounds.filter(r=>r.teams.length===4).length,3);
  assert.ok(p.rounds.filter(r=>r.teams.length===4).every(r=>r.size===2));
  for(const [i,team] of p.members.entries()){
   const picks=p.rounds.flatMap(r=>r.lineups.find(l=>l.team===i)?.names||[]);
   assert.ok(picks.length<=14);
   const extra=team.reduce((sum,n)=>sum+Math.max(0,picks.filter(v=>v===n).length-p.limits[n]),0);
   assert.equal(p.reserveLeft[i],2-extra);
   assert.ok(p.reserveLeft[i]>=0);
  }
  for(const team of p.members){
   for(const name of team)assert.equal(p.limits[name],team.length===3?4:3);
  }
 }
});

function openDuel(n,teams){
 const f=fixture(n),{state:s,act}=f;
 // Both sides sent one player in each earlier duel, saving two lives.
 const schedule=s.groups.schedule;
 const target=schedule.find(x=>x.mode==='duel'&&teams.every(i=>x.teams.includes(i)));
 const other=schedule.find(x=>x.day===target.day&&x!==target);
 const prior=schedule.filter(x=>x.mode==='duel'&&x.day!==target.day);
 s.groups.schedule=[...prior,target,other,...schedule.slice(6)];
 for(const slot of prior){
  const lineups=[[],[],[],[]];
  for(const i of slot.teams)lineups[i]=[s.captains[i]];
  s.groups.rounds.push({id:s.groups.nextRoundId++,teams:slot.teams,mode:'duel',lineups,locked:true,winner:'draw'});
 }
 const request={gameId:'duck-game',teams,mode:'duel',winner:'pending'};
 act('groupRound',request);
 return {...f,r:s.groups.rounds.at(-1)};
}

test('a trio caps both sides at three, including host resize and automatic lineups',()=>{
 for(const n of [13,14,15]){
  const {state:s,act,r,random}=openDuel(n,[0,3]);
  assert.equal(r.size,3);
  assert.deepEqual(m.groupResizeOptions(s,r),[2,3]);
  assert.throws(()=>act('groupRound',{id:r.id,index:s.groups.rounds.indexOf(r),title:r.title,winner:'pending',size:4}),/Formato inválido/);
  // Simulate a stale round that still carries the catalog maximum.
  r.size=4;
  for(const i of r.teams)assert.equal(m.groupLineupCap(s,r,i),3);
  assert.throws(()=>act('groupLineup',{id:r.id,team:0,names:m.teamMembers(s,0)}),/equipo más pequeño/);
  m.expireLineups(s,200000,random);
  assert.ok(r.locked);
  assert.deepEqual(r.teams.map(i=>r.lineups[i].length),[3,3]);
 }
});

test('two full rosters can play 4v4 even with a trio in a different matchup',()=>{
 for(const n of [14,15,16]){
  const {state:s,act,r}=openDuel(n,[0,1]);
  assert.equal(r.size,4);
  const send=(team,count)=>act('groupLineup',{id:r.id,team,names:m.teamMembers(s,team).slice(0,count)});
  send(0,3);
  assert.equal(m.groupLineupCap(s,r,1),4);
  send(1,4);
  assert.equal(r.lineupReply,0);
  send(0,4);
  assert.ok(r.locked);
  assert.deepEqual(r.teams.map(i=>r.lineups[i].length),[4,4]);
 }
});

// Simulate an FFA after the chosen team's duels and any earlier FFAs.
function reserveFixture(n,team,history){
 const f=fixture(n),s=f.state,roster=m.teamMembers(s,team);
 const teams=[0,1,2,3];
 let plays=0;
 for(const slot of s.groups.schedule.slice(0,history.length+3)){
  const lineups=teams.map(()=>[]);
  if(slot.teams.includes(team))lineups[team]=history[plays++].map(k=>roster[k]);
  s.groups.rounds.push({id:s.groups.nextRoundId++,teams:slot.teams,mode:slot.mode,locked:true,winner:'draw',lineups});
 }
 function open(){
  const r={id:s.groups.nextRoundId++,gameId:'tetris-online',title:'Tetris',teams,mode:'ffa',size:2,locked:false,winner:'pending',lineupDeadline:100000,lineups:teams.map(()=>[])};
  s.groups.rounds.push(r);
  return r;
 }
 const send=(...ids)=>f.act('groupLineup',{team,id:s.groups.rounds.at(-1).id,names:ids.map(k=>roster[k])});
 return {...f,open,send,r:open(),budget:()=>m.groupLifeBudget(s,team)};
}

test('the same exhausted player can use both lives across rounds, never a third',()=>{
 for(const n of [13,14,15]){
  const {state:s,r,send,open,budget,act}=reserveFixture(n,0,[[0,1],[0,1],[0,1]]);
  assert.equal(budget().reserve,2);
  send(2,3);
  assert.equal(budget().reserve,2);
  act('groupClearLineup',{team:0,id:r.id});
  send(0,1);
  assert.equal(budget().reserve,0);
  assert.equal(m.groupLifeBudget(s,1).reserve,2);
  act('groupClearLineup',{team:0,id:r.id});
  assert.equal(budget().reserve,2);
  send(0,2);
  assert.equal(budget().reserve,1);
  r.locked=true;r.winner='draw';
  const next=open();
  assert.throws(()=>send(0,1),/reserva/);
  send(0,3);
  assert.equal(budget().reserve,0);
  next.locked=true;next.winner='draw';
  open();
  assert.throws(()=>send(0,2),/reserva/);
  send(2,3);
  const restored=structuredClone(s);
  m.upgradeState(restored);
  assert.deepEqual(m.groupLifeBudget(restored,0),budget());
 }
});

test('trios use personal lives first and must leave two distinct players for the last FFA',()=>{
 const {state:s,r,open,send,budget}=reserveFixture(13,3,[[0,1],[0,1],[0,1],[0,1]]);
 assert.throws(()=>send(0,1),/dos representantes/);
 send(0,2);
 assert.equal(budget().reserve,1);
 r.locked=true;r.winner='draw';
 const last=open();
 send(0,2);
 assert.equal(budget().reserve,0);
 last.locked=true;last.winner='draw';
 const tie=open();
 tie.freeTie=true;
 tie.teams=[0,3];tie.mode='duel';
 s.groups.schedule.push({teams:tie.teams,mode:'duel',tie:true});
 send(0,1);
 assert.equal(budget().reserve,0);
});

test('a balanced 4v4 can use the extra capacity without reducing the three FFAs',()=>{
 const {state:s}=fixture(14);
 const g=m.gameById('duck-game',s);
 for(const teams of [[0,1],[0,3]]){
  const schedule=s.groups.schedule;
  const idx=schedule.findIndex(x=>x.mode==='duel'&&teams.every(t=>x.teams.includes(t)));
  schedule.unshift(...schedule.splice(idx,1));
  assert.deepEqual(m.groupSizes(s,teams,g),teams.includes(1)?[2,3,4]:[2,3]);
 }
});
