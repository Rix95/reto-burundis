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
  assert.ok(players.every(name=>m.appearances(s,name)<=m.groupLives(s,name)));
  if(n<16&&s.lifeMode==='balanced'){
   assert.ok(players.every(name=>m.appearances(s,name)===m.groupLives(s,name)));
  }
  assert.equal(m.catalogAllocation(s).covered,n===15?15:14);
  assert.throws(()=>act('groupRoulette',{},now),/Límite/);
 }
});

test('balanced mixed rosters have exactly enough lives for six full lineups per team',()=>{
 for(const n of [13,14,15]){
  const {state:s,random}=fixture(n);
  const p=m.planTournament(s,{randomIndex:random});
  assert.equal(p.total,48);
  assert.equal(p.remaining,0);
  assert.equal(p.rounds.length,9);
  assert.equal(p.rounds.filter(r=>r.teams.length===4).length,3);
  assert.ok(p.rounds.every(r=>r.size===2));
  for(const team of p.members){
   for(const name of team)assert.equal(p.limits[name],team.length===3?4:3);
  }
 }
});
