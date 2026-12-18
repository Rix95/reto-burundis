const test=require('node:test'),assert=require('node:assert/strict'),m=require('../model');
const send=(s,type,extra={},now=1000,role='host',actor=null)=>m.apply(s,{type,rev:s.rev,...extra},role,now,()=>0,actor);
test('second draft gives 60 seconds per turn, times out once, and moves to survival',()=>{
 const s=m.initial(),n=s.players.slice(0,6),t=s.later={phase:'draft2',teams:n.slice(0,3).map(captain=>({captain,members:[captain]})),history:[],draftPool:n.slice(3),order:[0,1,2],cursor:0};
 assert(m.advanceDraft2(s,1000,()=>0));assert.equal(t.draft2Deadline,61000);assert(!m.advanceDraft2(s,60999,()=>0));
 assert.throws(()=>send(s,'betaPick',{name:n[3]},61000));
 assert(m.advanceDraft2(s,61000,()=>0));assert.equal(t.cursor,1);assert.equal(t.automaticDraft2Picks[0].name,n[3]);assert.equal(t.draft2Deadline,121000);
 assert.throws(()=>send(s,'betaPick',{name:n[4]},61001,'viewer',n[0]));
 send(s,'betaPick',{name:n[4]},62000,'viewer',n[1]);assert.equal(t.draft2Deadline,122000);
 assert(m.advanceDraft2(s,122000,()=>0));assert.equal(t.phase,'survival');assert.deepEqual(t.teams.map(x=>x.members.length),[2,2,2]);assert(!m.advanceDraft2(s,999999,()=>0));
});
function lineupFixture(stage='survival'){
 const s=m.initial(),n=s.players.slice(0,9),teams=[0,1,2].map(i=>({captain:n[i*3],members:n.slice(i*3,i*3+3),lives:4}));
 const t=s.later={phase:'survival',history:[],teams,tie:[],remaining:[],pairs:[],finalists:[],pendingRound:{id:42,stage,teams:[0,1,2],game:'Test',gameId:'fixture',format:'2v2v2',revealAt:1000,size:2,representatives:[[],[],[]],requirements:{controllerOnly:false,maxKeyboardPerTeam:2,maxKeyboard:6},lineupDeadline:121000,lineupLocked:false}};
 return {s,t,p:t.pendingRound};
}
test('captains select up to the maximum, independent submissions and expiry lock the match',()=>{
 const {s,t,p}=lineupFixture(),rev=s.rev;
 const choice=(team,names,actor,now=2000,revision=s.rev)=>send(s,'betaLaterLineup',{roundId:p.id,team,names,original:'[]',rev:revision},now,'viewer',actor);
 assert.throws(()=>choice(0,t.teams[0].members.slice(0,2),t.teams[1].captain));
 assert.throws(()=>choice(0,[t.teams[0].captain,t.teams[0].captain],t.teams[0].captain));
 assert.throws(()=>choice(0,[],t.teams[0].captain));
 assert.throws(()=>choice(0,t.teams[0].members,t.teams[0].captain));
 assert.throws(()=>choice(0,[t.teams[1].captain],t.teams[0].captain));
 assert.throws(()=>send(s,'betaSurvival',{winner:0},2000));
 const selected=t.teams[0].members.slice(1,2);
 choice(0,selected,t.teams[0].captain);
 choice(1,t.teams[1].members.slice(1),t.teams[1].captain,2000,rev);
 assert.throws(()=>choice(0,t.teams[0].members.slice(0,2),t.teams[0].captain,2000,rev));
 assert(!m.advanceLaterLineups(s,120999,()=>0));assert(m.advanceLaterLineups(s,121000,()=>0));
 assert(p.lineupLocked);assert.deepEqual(p.automaticRepresentatives,[2]);assert.deepEqual(p.representatives[0],selected);
 assert.throws(()=>send(s,'betaSurvival',{winner:0},125999));send(s,'betaSurvival',{winner:0},126000);
 assert.deepEqual(t.history.at(-1).representatives[0],selected);assert.deepEqual(t.teams.map(x=>x.lives),[4,3,3]);assert.equal(t.presentation.scenes[0].ms,8000);assert.equal(m.transitionStatus(t,133999),'running');
});
test('alliance partners may confirm their pair but cannot confirm another pair',()=>{
 const {s,t,p}=lineupFixture('alliances');t.phase='alliances';t.pairs=t.teams.map(x=>x.members.slice(0,2));p.teams=[0,1];p.representatives=[[],[]];const n=t.pairs[0];
 assert.throws(()=>send(s,'betaLaterLineup',{roundId:p.id,team:0,names:[n[0]]},2000,'viewer',n[1]));
 assert.throws(()=>send(s,'betaLaterLineup',{roundId:p.id,team:1,names:t.pairs[1]},2000,'viewer',n[1]));
 send(s,'betaLaterLineup',{roundId:p.id,team:0,names:n},2000,'viewer',n[1]);assert.deepEqual(p.representatives[0],n);
 send(s,'betaLaterLineup',{roundId:p.id,team:1,names:t.pairs[1]},2000,'viewer',t.pairs[1][0]);assert(p.lineupLocked);
});
function finalFixture(){
 const s=m.initial(),n=s.players.slice(0,4);for(let i=0;i<1;i++)send(s,'catalogAdd',{name:'Duel '+i,finalOnly:true});
 s.later={phase:'final',history:[],teams:[],finalists:n,finale:{roundTarget:4,rounds:Array.from({length:4},(_,i)=>({id:'rank-'+i,order:n})),ties:[],picks:[],ballots:[],wins:[],started:false}};
 const games=m.catalogGames(s).filter(g=>g.phases.includes('final'));
 assert.throws(()=>send(s,'betaFinalVote',{ids:[games[3].id,games[4].id]},1000,'viewer',n[2]));
 for(let i=0;i<3;i++)send(s,'betaFinalPick',{id:games[i].id});
 return {s,n,games,f:s.later.finale};
}
test('final voting is immutable, private and concurrent; reveals only on close',()=>{
 const {s,n,games,f}=finalFixture(),rev=s.rev,ids=[games[3].id];
 assert.throws(()=>send(s,'betaFinalVote',{ids,voteId:f.voteId},1000,'viewer',n[0]));
 assert.throws(()=>send(s,'betaFinalVote',{ids:[games[3].id,games[4].id],voteId:f.voteId},1000,'viewer',n[2]));
 assert.throws(()=>send(s,'betaFinalVote',{ids},1000,'viewer',n[2]));
 send(s,'betaFinalVote',{ids,voteId:f.voteId},1000,'viewer',n[2]);
 assert.deepEqual(m.publicTournamentState(s).later.finale.ballots,[]);assert.equal(m.publicTournamentState(s).later.finale.voteResult,undefined);
 assert.throws(()=>send(s,'betaFinalVote',{ids:[games[5].id],voteId:f.voteId},1000,'viewer',n[2]));
 send(s,'betaFinalVote',{ids,voteId:f.voteId,rev},1000,'viewer','community-test');assert.equal(f.ballots.length,2);
 assert.throws(()=>send(s,'catalogRemove',{gameId:games[5].id}));
 send(s,'betaFinalClose');assert.deepEqual(f.voteResult.ids.slice().sort(),ids.slice().sort());assert.equal(f.started,true);assert.notEqual(f.voteResult.randomId,ids[0]);assert.deepEqual(m.publicTournamentState(s).later.finale.ballots,[]);
 assert.throws(()=>send(s,'betaFinalVote',{ids,voteId:f.voteId},20000,'viewer','community-new'));
});
test('administrator override can choose only the community game; fifth is still random',()=>{
 const {s,games,f}=finalFixture(),ids=[games[5].id];assert.throws(()=>send(s,'betaFinalClose'));
 assert.throws(()=>send(s,'betaFinalClose',{override:true,ids:[games[5].id,games[6].id]}));
 send(s,'betaFinalClose',{override:true,ids,randomId:games[6].id});assert.deepEqual(f.voteResult.ids,ids);assert.equal(f.voteResult.manual,true);assert.equal(f.started,true);
 assert.equal(f.picks[3].owner,'Organizador');assert.equal(f.picks[4].owner,'Sorteo Burundis');assert.equal(f.picks[4].id,games[3].id);
});
test('upgrade reopens only legacy in-progress two-vote polls without guessing preferences',()=>{
 const {s,n,games,f}=finalFixture(),oldVote=f.voteId;
 delete f.voteFormat;f.ballots=[{actor:n[2],ids:[games[3].id,games[4].id]}];assert(m.upgradeState(s));
 assert.equal(f.voteFormat,'single-random-v1');assert(f.voteReset);assert.deepEqual(f.ballots,[]);assert.notEqual(f.voteId,oldVote);assert(!m.upgradeState(s));
 assert.throws(()=>send(s,'betaFinalVote',{ids:[games[3].id],voteId:oldVote},1000,'viewer',n[2]));
 send(s,'betaFinalVote',{ids:[games[4].id],voteId:f.voteId},1000,'viewer',n[2]);assert.equal(f.ballots.length,1);
});
test('upgrade preserves a Gran Final already closed under the old two-choice format',()=>{
 const {s,games,f}=finalFixture();delete f.voteFormat;f.ballots=[{actor:'community-legacy',ids:[games[3].id,games[4].id]}];f.picks.push(...games.slice(3,5).map(g=>({id:g.id,name:g.name,owner:'Comunidad'})));f.voteResult={manual:false,ids:games.slice(3,5).map(g=>g.id)};f.started=true;
 const prior=JSON.stringify(f);m.upgradeState(s);assert.equal(JSON.stringify(f),prior);
});
