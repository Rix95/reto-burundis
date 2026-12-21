const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const m=require('../model');

function draft(n){
 const s=m.initial();
 s.inactivePlayers=s.players.slice(n);
 const players=m.activePlayers(s);
 s.started=true;
 s.captains=players.slice(0,4);
 s.picks=players.slice(4).map((name,i)=>({name,team:i%4}));
 delete s.groups;
 m.upgradeState(s);
 return s;
}

for(const n of [13,14,15]){
 test('balanced groups: '+n+' players get 12 appearances per team including captains',()=>{
  const s=draft(n),plan=m.planTournament(m.initial(),{players:n});
  assert.equal(plan.total,48);
  for(const team of m.teamIndices(s)){
   const members=m.teamMembers(s,team);
   assert.equal(members.length,team<n-12?4:3);
   for(const name of members){
    assert.equal(m.groupLives(s,name),12/members.length);
    assert.equal(plan.limits[name],m.groupLives(s,name));
   }
  }
  assert.deepEqual(plan.rounds.filter(r=>r.teams.length===4).map(r=>r.size),[2,2]);
 });
}

test('the fourth appearance is available only to trios, and a fifth is blocked',()=>{
 const s=draft(15),names=s.captains;
 const round=id=>({id,lineups:names.map(name=>[name])});
 s.groups.rounds=[1,2,3].map(round);
 const remaining=name=>m.groupLives(s,name)-m.appearances(s,name);
 assert.deepEqual(names.map(remaining),[0,0,0,1]);
 const rule=m.gameRule(s,'tetris-online');
 assert.equal(m.maxGameSize(s,[0,3],rule),3);
 s.groups.rounds.push({id:4,lineups:[[],[],[],[names[3]]]});
 assert.equal(remaining(names[3]),0);
 assert.equal(m.maxGameSize(s,[0,3],rule),2);
});

test('fixed limits, smaller rosters and full drafts keep their existing budgets',()=>{
 for(const n of [8,9,10,11,12,13,14,15,16]){
  const s=draft(n);
  if(n<=12||n===16)for(const i of m.teamIndices(s)){
   const team=m.teamMembers(s,i);
   for(const name of team)assert.equal(m.groupLives(s,name),team.length===2?4:3);
  }
  s.lifeMode='fixed';s.appearanceLimit=5;
  for(const name of m.activePlayers(s))assert.equal(m.groupLives(s,name),5);
 }
});

test('the browser embeds the same group rules as the server',()=>{
 const html=fs.readFileSync(path.join(__dirname,'../index.html'),'utf8');
 const source=fs.readFileSync(path.join(__dirname,'../model.js'),'utf8');
 assert.ok(html.includes(source.trim()));
});

test('live planning keeps both FFAs possible after three full trio lineups',()=>{
 const s=draft(15);
 s.groups.rounds=s.groups.schedule.slice(0,6).map(({teams},i)=>({
  id:i+1,teams,mode:'duel',lineups:m.teamIndices(s).map(j=>teams.includes(j)?m.teamMembers(s,j).slice(0,3):[])
 }));
 const plan=m.planTournament(s);
 assert.ok(plan.live);
 assert.deepEqual(plan.rounds.map(r=>r.size),[1,1]);
});
