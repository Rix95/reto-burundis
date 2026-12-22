const test=require('node:test'),assert=require('node:assert/strict');
const m=require('../model');
function fixture(count=15,trioLast=false){
 const s=m.initial();
 s.inactivePlayers=s.players.slice(count);
 const players=m.activePlayers(s);
 s.started=true;s.captains=players.slice(0,4);
 s.picks=players.slice(4).map((name,i)=>({name,team:i%4}));
 delete s.groups;m.upgradeState(s);
 const g=s.groups,winners=trioLast?[0,2,0,1,0,1,0,0]:[1,3,2,3,3,1,3,3];
 g.schedule.slice(0,6).forEach((slot,i)=>slot.teams=[[0,1],[2,3],[0,2],[1,3],[0,3],[1,2]][i]);
 g.rounds=g.schedule.map((slot,i)=>({id:i+1,teams:slot.teams,mode:slot.mode,title:'Game '+i,
  winner:m.teamId(winners[i]),locked:true,freeTie:false}));
 g.nextRoundId=9;
 return s;
}
function send(s,type,data={},now=100000,role='host'){
 return m.apply(s,{type,rev:s.rev,...data},role,now,()=>0);
}
for(const keep of [true,false])test('15 players rescue one of four before privilege, keep team = '+keep,()=>{
 let s=fixture();
 send(s,'prizeToggle',{enabled:false}); // Exercise the optional direct transition.
 const four=m.teamMembers(s,0),winner=four[keep?0:2],leader=s.captains[3],draft=structuredClone(s.picks);
 assert.equal(m.catalogAllocation(s).rows.find(r=>r.key==='rescue').covered,1);
 send(s,'groupEliminate',{team:0});
 assert.deepEqual(s.groups.rescue.players,four);
 assert(!s.groups.ceremony?.pending);
 assert.throws(()=>send(s,'groupEliminate',{team:2,manual:true}));
 send(s,'betaStart');
 assert.equal(s.later.phase,'rescue');
 assert.deepEqual(s.later.remaining,four);
 assert.throws(()=>send(s,'betaPrivilege',{keep}));
 assert.throws(()=>send(s,'betaSelectGame',{roulette:true},110000,'viewer'));
 const options=m.drawOptions(s,s.later);
 assert(options.length>0);
 assert(options.every(x=>x.game.id!=='pubg'&&x.formats.every(f=>f.mode==='ffa'&&f.size===1)));
 send(s,'betaSelectGame',{roulette:true},110000);
 s=JSON.parse(JSON.stringify(s));m.upgradeState(s);
 const t=s.later,p=t.pendingRound,id=p.id,data={roundId:id,winner};
 assert.deepEqual(p.teams,four);
 assert.throws(()=>send(s,'betaRescue',data,p.revealAt-1));
 assert.throws(()=>send(s,'betaRescue',{winner},130000));
 assert.throws(()=>send(s,'betaRescue',{roundId:id,winner:leader},130000));
 assert.throws(()=>send(s,'betaRescue',data,130000,'viewer'));
 send(s,'betaRescue',data,130000);
 assert.equal(t.history[0].stage,'rescue');assert.equal(t.phase,'privilege');
 assert.equal(t.leader,leader);assert.equal(s.groups.rescue.winner,winner);
 assert.deepEqual(t.survivors.map(x=>x.members.length),[4,4,4]);
 assert(t.survivors.find(x=>x.captain===leader).members.includes(winner));
 assert.deepEqual(s.picks,draft);assert.equal(s.groups.rounds.length,8);
 assert.deepEqual(four.filter(n=>!s.groups.players[n].eliminated),[winner]);
 send(s,'betaCinemaContinue',{},200000);
 assert.throws(()=>send(s,'betaRescue',data,200000));
 send(s,'betaPrivilege',{keep},200000);
 assert.equal(t.pool.length,keep?8:12);
 if(keep)assert(t.protected.members.includes(winner));
 assert(m.expireAssembly(s,t.assemblyDeadline,()=>0));
 for(let i=0;i<12&&t.phase==='draft2';i++)assert(m.advanceDraft2(s,t.draft2Deadline,()=>0));
 assert.equal(t.phase,'survival');
 assert.deepEqual(t.teams.map(x=>x.members.length),[4,4,4]);
 const survivors=new Set(t.teams.flatMap(x=>x.members));
 assert.equal(survivors.size,12);assert(survivors.has(winner));
});
test('manual elimination holds prizes until only the three rescue losers remain',()=>{
 const s=fixture(),[winner,...losers]=m.teamMembers(s,1);
 assert(s.prizes.enabled);
 send(s,'groupEliminate',{team:1,manual:true});
 assert(!m.prizePending(s));
 send(s,'betaStart');
 send(s,'betaSelectGame',{roulette:true},110000);
 send(s,'betaRescue',{winner,roundId:s.later.pendingRound.id},130000);
 const [batch]=s.prizes.batches;
 assert.equal(batch.category,'groups');assert.deepEqual(batch.players,losers);
 assert.equal(s.later.presentation.prizeTail[0].kind,'privilege');
});
test('a trio exiting at 15 or other player counts keep the ordinary elimination ceremony',()=>{
 for(const [count,team] of [[15,3],[16,0],[14,0]]){
  const s=fixture(count,team===3);
  send(s,'groupEliminate',{team});
  assert(!s.groups.rescue);
  assert.deepEqual(s.groups.ceremony.names,m.teamMembers(s,team));
 }
});
test('the default group wheel can draw all eight games and a distinct individual rescue',()=>{
 const s=fixture(),g=s.groups,rounds=g.rounds;
 g.rounds=[];g.nextRoundId=1;
 const drawn=new Set();
 for(const round of rounds){
  send(s,'groupRoulette',{},round.id*10000);
  const actual=g.rounds.at(-1);
  assert(!drawn.has(actual.gameId));drawn.add(actual.gameId);
  // Simulate settled results, keeping the actual drawn games and calendar.
  Object.assign(actual,{winner:round.winner,locked:true});
 }
 send(s,'groupEliminate',{team:0});
 send(s,'betaStart');
 send(s,'betaSelectGame',{roulette:true},120000);
 assert(!drawn.has(s.later.pendingRound.gameId));
 assert.equal(s.later.pendingRound.mode,'ffa');
});
test('16 players get the group wheel automatically after the ceremony, including after a reload',()=>{
 const s=fixture(16),players=m.teamMembers(s,0);
 send(s,'groupEliminate',{team:0});
 assert(m.prizePending(s));assert(!m.prizeReady(s,100000));
 send(s,'groupCinemaStart',{},105000);
 const end=m.groupCeremonyUntil(s);
 assert(!m.prizeReady(s,end-1));assert(m.prizeReady(s,end));
 assert.throws(()=>send(s,'betaStart',{},end));
 const state=structuredClone(s);m.upgradeState(state,end);
 assert.equal(state.prizes.batches.length,1);
 const batch=state.prizes.batches[0];assert.deepEqual(batch.players,players);
 assert.equal(m.publicPrizeState(state).batches[0].slots,8);
 let now=end;
 for(let cursor=0;cursor<4;cursor++){
  const turn={batchId:batch.id,cursor};
  send(state,'prizeSpin',turn,now);
  now+=m.PRIZE_SPIN_MS;assert(m.advancePrizeReveal(state,now));
  send(state,'prizeConfirm',{...turn,choice:'original'},now);
  send(state,'prizeNext',turn,++now);
 }
 assert.deepEqual(state.prizes.awards.map(x=>x.player),players);
 send(state,'betaStart',{},now);
 assert.equal(state.later.phase,'privilege');
});
