const {test}=require('node:test');
const assert=require('node:assert/strict');
const {initial,apply,activePlayers,teamId,teamMembers,expireLineups,currentDay,upgradeState}=require('./model');

function setup(){
 const s=initial();
 s.customCatalog=Array.from({length:10},(_,i)=>({id:'test-'+i,name:'Fixture '+i,phases:['groups'],explicitPhases:true,duel:[2,3,4],size:2,ffa:8,multi:[]}));
 s.catalogReserve={survival:0,pairs:0};
 let now=1000;
 function act(type,props={},role='host'){
  apply(s,{type,rev:s.rev,...props},role,now,()=>0);
 }
 act('seedStart');
 const captains=activePlayers(s).slice(0,4);
 for(const name of captains){act('seedWin',{name});act('seedContinue');}
 act('start',{captains,first:0});
 for(const name of activePlayers(s).slice(4))act('pick',{name});
 return {s,act,advance(ms){now+=ms;expireLineups(s,now,()=>0)}};
}

test('Three disjoint pairs of fixtures with independent draws and a results barrier',()=>{
 const {s,act,advance}=setup(),g=s.groups;
 assert.equal(g.matchTarget,8);
 assert.equal(new Set(g.schedule.slice(0,6).map(x=>x.teams.join())).size,6);
 for(let day=1;day<=3;day++){
  assert.equal(currentDay(s)[0].slot.day,day);
  act('groupRoulette',{day,lane:2});
  assert.throws(()=>act('groupRoulette',{day,lane:2}));
  advance(1000);
  act('groupRoulette',{day,lane:1});
  const [a,b]=g.rounds.slice(-2);
  assert.notEqual(a.gameId,b.gameId);
  assert.equal(new Set([...a.teams,...b.teams]).size,4);
  assert.equal(b.lineupDeadline-a.lineupDeadline,1000);
  advance(200000);
  for(const r of [b,a]){
   assert(r.locked);
   assert.throws(()=>act('groupRoulette'));
   act('groupRound',{index:g.rounds.indexOf(r),id:r.id,title:r.title,winner:teamId(r.teams[0])});
   if(r===b)assert.notEqual(g.resultPresentation?.day,day);
  }
  assert.equal(g.resultPresentation.day,day);assert.equal(g.resultPresentation.rounds.length,2);assert.throws(()=>act('groupRoulette'));advance(8000);
 }
 for(let i=6;i<8;i++){
  assert.equal(currentDay(s),null);
  act('groupRoulette');
  const r=g.rounds[i];
  assert(['ffa','multi'].includes(r.mode));
  assert.throws(()=>act('groupRoulette'));
  advance(200000);
  act('groupRound',{index:i,id:r.id,title:r.title,winner:teamId(0)});assert.equal(g.resultPresentation.rounds.length,1);assert.throws(()=>act('groupRoulette'));advance(8000);
 }
 assert.throws(()=>act('groupRoulette'));
});

test('Concurrent captain submissions do not overwrite a changed lineup',()=>{
 const {s,act,advance}=setup();
 act('groupRoulette',{day:1,lane:1});
 act('groupRoulette',{day:1,lane:2});
 advance(30000);
 const rev=s.rev;
 for(const r of s.groups.rounds){
  const team=r.teams[0],a={id:r.id,team,rev,names:teamMembers(s,team).slice(0,1),expectedGame:r.gameId,expectedDeadline:r.lineupDeadline,expectedSize:r.size,original:'[]'};
  act('groupLineup',a,String(team));
  assert.throws(()=>act('groupLineup',a,String(team)));
 }
});

test('An already started match stays in place during calendar migration',()=>{
 const {s,act}=setup();
 act('groupRoulette');
 const before=structuredClone(s.groups.rounds);
 for(const slot of s.groups.schedule){delete slot.day;delete slot.lane;}
 upgradeState(s);
 assert.deepEqual(s.groups.rounds,before);
 assert.deepEqual(s.groups.schedule[0].teams,before[0].teams);
 assert.equal(currentDay(s),null);
 assert.throws(()=>act('groupRoulette'));
});

test('a revealed game remains retired after deleting an unlocked group fixture',()=>{
 const {s,act,advance}=setup();
 act('groupRoulette',{day:1,lane:1});
 const r=s.groups.rounds.at(-1),chosen=r.gameId;advance(9000);
 act('removeRound',{index:s.groups.rounds.length-1,id:r.id});
 assert(s.drawnGames.some(g=>g.id===chosen));
 act('groupRoulette',{day:1,lane:1});
 assert.notEqual(s.groups.rounds.at(-1).gameId,chosen);
 assert(!s.groups.rounds.at(-1).roulette.candidates.includes(chosen));
});
