const test=require('node:test'),assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const m=require('../model');
function fixture(winners=[0,2,0,1,0,1,3,3]){
 const s=m.initial(),players=m.activePlayers(s);
 s.prizes.enabled=false; // Test standings independently of prize distribution.
 s.started=true;s.captains=players.slice(0,4);
 s.picks=players.slice(4).map((name,i)=>({name,team:i%4}));
 // Let the model generate a real schedule, then put the six fixtures in a known order.
 delete s.groups;m.upgradeState(s);
 const g=s.groups;
 g.schedule.slice(0,6).forEach((slot,i)=>slot.teams=[[0,1],[2,3],[0,2],[1,3],[0,3],[1,2]][i]);
 g.rounds=g.schedule.map((slot,i)=>({id:i+1,teams:slot.teams,mode:i===7?'multi':slot.mode,title:'Game '+i,
  winner:m.teamId(winners[i]),locked:true,freeTie:false}));
 g.nextRoundId=9;
 return s;
}
const points=s=>m.standings(s).sort((a,b)=>a.team-b.team).map(r=>r.points);
function act(s,type,args={},now=1000){m.apply(s,{type,rev:s.rev,...args},'host',now,()=>0);}
test('every regular outcome gives ten points, seven maximum, and each team plays five times',()=>{
 const s=fixture(),rounds=s.groups.rounds;
 let max=0,ties=0,playoffs=0;
 for(let i=0;i<1024;i++){
  rounds.forEach((r,j)=>r.winner=m.teamId(r.teams[j<6?(i>>j)&1:(i>>(6+2*(j-6)))&3]));
  const rows=m.standings(s);
  assert.equal(rows.reduce((a,r)=>a+r.points,0),10);
  assert.equal(rows.reduce((a,r)=>a+r.wins,0),8);
  assert(rows.every(r=>r.played===5));
  if(rows[2].points===rows[3].points)ties++;
  if(rows[2].rank===rows[3].rank)playoffs++;
  assert.notEqual(rows[0].rank,rows[1].rank);
  max=Math.max(max,rows[0].points);
 }
 assert.equal(max,7);assert.equal(ties,328);assert.equal(playoffs,16);
});
test('two FFA wins beat three duels for the privilege, including a real four-squad round',()=>{
 const s=fixture();
 assert.deepEqual(points(s),[3,2,1,4]);
 assert.equal(m.standings(s)[0].wins,2);
 assert.throws(()=>act(s,'groupEliminate',{team:3}),/último equipo/);
 act(s,'groupEliminate',{team:2});
 act(s,'groupCinemaStart',{},2000);
 act(s,'betaStart',{},90000);
 assert.equal(s.later.leader,s.captains[3]);
 assert.equal(s.later.phase,'privilege');
 assert.deepEqual(points(s),[3,2,1,4]);
});
test('correcting a result recalculates the table and the announcement, even after a draw',()=>{
 const s=fixture(),g=s.groups;
 const update=(winner,now)=>act(s,'groupRound',{id:8,index:7,title:'PUBG',winner},now);
 update('draw',1000);assert.deepEqual(points(s),[3,2,1,2]);
 assert.equal(g.resultPresentation.rounds[0].points,0);
 update(m.teamId(1),30000);assert.deepEqual(points(s),[3,4,1,2]);
 assert.equal(g.resultPresentation.rounds[0].points,2);
 g.rounds[6].cancelled=true;g.rounds[7].winner='pending';
 assert.deepEqual(points(s),[3,2,1,0]);
});
test('last-place playoff awards one point even when three teams play FFA',()=>{
 const s=fixture([0,2,2,1,0,1,3,3]),g=s.groups;
 assert.deepEqual(points(s),[2,2,2,4]);
 act(s,'groupTie');
 const slot=g.schedule.at(-1);
 assert.deepEqual(slot.teams,[0,1,2]);assert.equal(slot.mode,'ffa');
 g.rounds.push({...slot,freeTie:true,id:9,winner:m.teamId(0)});
 assert.deepEqual(points(s),[3,2,2,4]);
 // Team 1 beat team 2 in the regular schedule, so no second playoff.
 assert.throws(()=>act(s,'groupTie'),/No hay empate/);
 act(s,'groupEliminate',{team:2});
 assert.deepEqual(g.eliminatedTeams,[2]);
});
test('legacy open groups adopt 1/2 while closed groups and existing playoffs keep original scores',()=>{
 for(const phase of ['open','closed','playoff']){
  const s=fixture();delete s.groups.ffaPoints;
  if(phase==='closed')s.groups.firstPhaseClosed=true;
  if(phase==='playoff')s.groups.schedule.push({tie:true,teams:[1,2],mode:'duel'});
  assert(m.upgradeState(s));
  assert.deepEqual(points(s),[3,2,1,phase==='open'?4:2]);
  assert(!m.upgradeState(s));
 }
});
test('standings, guide and recap show the same group scoring as the server',()=>{
 const dir=path.join(__dirname,'..'),html=fs.readFileSync(path.join(dir,'index.html'),'utf8');
 const model=fs.readFileSync(path.join(dir,'model.js'),'utf8').trim();
 assert(html.includes(model));
 const part=(a,b)=>html.slice(html.indexOf(a),html.indexOf(b,html.indexOf(a)));
 const state=fixture(),ctx=vm.createContext({state,identityMark:()=>'',esc:String,teamName:String,
  roundLabels:()=>({gold:'D'}),fallenMuted:false,fallenVolume:20,sideGroupPages:['groups']});
 vm.runInContext([model,part('function groupScoringLabel(','let fallenVolume='),part('function groupArenaRecap(','function renderGroups('),part('function rbGuideData(','function rbSyncGuide(')].join('\n'),ctx);
 assert.match(ctx.championshipTable(false),/Cruce \+1 · FFA \+2 · Desempate \+1/);
 assert.match(ctx.rbGuideData('groups',state).join(' '),/FFA \+2/);
 assert.match(ctx.groupArenaRecap(state.groups),/D · \+2/);
 ctx.state=fixture([1,3,0,1,0,2,1,0]);
 const htmlTable=ctx.championshipTable(true);
 assert.match(htmlTable,/Primer lugar por cruces directos · 1/);
 assert.match(htmlTable,/Último lugar por cruces directos · 2/);
 assert.match(htmlTable,/id="eliminate-last" data-team="2"/);
 assert.doesNotMatch(htmlTable,/id="rb-tie"/);
 ctx.state=fixture([0,2,2,1,0,1,3,3]);
 assert.match(ctx.championshipTable(true),/id="rb-tie"/);
});
test('the 4-4-1-1 table uses both direct results without a draw or another game',()=>{
 // Team 1 beat team 0, and team 3 beat team 2. Both beat the default index order.
 const s=fixture([1,3,0,1,0,2,1,0]);
 assert.deepEqual(m.standings(s).map(x=>[x.team,x.points,x.rank]),[[1,4,1],[0,4,2],[3,1,3],[2,1,4]]);
 assert.throws(()=>act(s,'groupTie'),/No hay empate/);
 assert.throws(()=>act(s,'groupEliminate',{team:3}),/último equipo/);
 act(s,'groupEliminate',{team:2});
 act(s,'groupCinemaStart',{},2000);
 m.apply(s,{type:'betaStart',rev:s.rev},'host',90000,()=>assert.fail('unexpected random selection'));
 assert.equal(s.later.leader,s.captains[1]);
 assert.equal(s.later.topTie,false);
 assert.equal(s.later.topByCross,true);
});
test('three-way ties count only wins among the tied teams',()=>{
 const s=fixture([1,2,0,1,3,1,0,3]);
 assert.deepEqual(m.standings(s).map(x=>[x.team,x.points]),[[1,3],[3,3],[0,3],[2,1]]);
 const t=fixture([0,3,0,1,3,1,1,2]);
 assert.deepEqual(m.standings(t).map(x=>[x.team,x.points]),[[1,4],[3,2],[0,2],[2,2]]);
 assert.throws(()=>act(t,'groupTie'),/No hay empate/);
 act(t,'groupEliminate',{team:2});
});
test('drawn head-to-head results trigger the remaining last-place game and first-place lottery',()=>{
 const s=fixture([1,3,0,1,0,2,1,0]),g=s.groups;
 g.rounds[0].winner=g.rounds[1].winner='draw';
 assert.deepEqual(points(s),[4,3,1,0]);
 // Team 3 wins against team 0, leaving 3-3-1-1.
 g.rounds[4].winner=m.teamId(3);
 assert.deepEqual(points(s),[3,3,1,1]);
 assert.throws(()=>act(s,'groupEliminate',{team:2}),/Empate/);
 act(s,'groupTie');
 assert.deepEqual(g.schedule.at(-1).teams,[2,3]);
 g.rounds.push({...g.schedule.at(-1),freeTie:true,id:9,winner:m.teamId(2)});
 act(s,'groupEliminate',{team:3});
 act(s,'groupCinemaStart',{},2000);
 m.apply(s,{type:'betaStart',rev:s.rev},'host',90000,max=>{assert.equal(max,2);return 1;});
 assert.equal(s.later.leader,s.captains[1]);
 assert.equal(s.later.topTie,true);
 assert.equal(s.later.topByCross,false);
});
