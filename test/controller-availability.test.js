const test=require('node:test'),assert=require('node:assert/strict'),m=require('../model');
const id='hidden-in-plain-sight';
function fixture(){
 const s=m.initial();
 s.catalogRules={[id]:{review:false,explicitPhases:true,phases:['groups','survival','salvation','alliances','top4'],
  ffa:8,duel:[2],multi:[{teams:3,size:2},{teams:4,size:2}]}};
 s.gameRules[id]={controllerOnly:true,maxKeyboard:0,maxKeyboardPerTeam:0};
 return s;
}
const drawIds=s=>m.drawOptions(s,s.later).map(x=>x.game.id);
const withPads=s=>({...s,controllers:Object.fromEntries(s.players.map(n=>[n,true]))});
function assertSamePool(s){
 const all=withPads(s),ids=drawIds(s);
 assert(ids.includes(id));
 assert.deepEqual(ids,drawIds(all));
 assert.deepEqual(m.catalogAllocation(s),m.catalogAllocation(all));
}
function select(s){
 const index=drawIds(s).indexOf(id);assert(index>=0);
 const picks=[index,0];
 m.apply(s,{type:'betaSelectGame',roulette:true,rev:s.rev},'host',1000,()=>picks.shift());
 assert.equal(s.later.pendingRound.gameId,id);
 return s.later.pendingRound;
}
test('Salvación 6/7/8 and Top 4 ignore input declarations, including missing data',()=>{
 for(const n of [6,7,8,4]){
  const s=fixture(),ns=s.players.slice(0,n);
  s.later={phase:n===4?'final':'salvation',history:[],remaining:ns,teams:[],finalists:ns};
  s.controllers[ns[0]]=false;s.controllers[ns[1]]=true;
  assertSamePool(s);
  const p=select(s);assert.equal(p.size,1);assert.equal(p.representatives,undefined);
  assert(!drawIds(s).includes(id));
 }
});
test('review, physical cap, manual-only games and phase restrictions still apply',()=>{
 const s=fixture();
 s.later={phase:'salvation',remaining:s.players.slice(0,8),history:[]};
 for(const rule of [{maxPlayers:7},{roulette:false}]){
  s.gameRules[id]=rule;
  assert(!drawIds(s).includes(id));
 }
 s.gameRules[id]={};s.catalogRules[id].review=true;assert(!drawIds(s).includes(id));
 Object.assign(s.catalogRules[id],{review:false,phases:['top4']});assert(!drawIds(s).includes(id));
});
function groupFixture(teams){
 const s=fixture(),names=m.activePlayers(s);
 s.started=true;s.captains=names.slice(0,4);s.picks=names.slice(4).map((name,i)=>({name,team:i%4}));
 s.groups={players:Object.fromEntries(names.map(n=>[n,{eliminated:false}])),rounds:[],nextRoundId:1,
  schedule:[{mode:teams.length===4?'ffa':'duel',teams}],eliminatedTeams:[],matchTarget:1};
 s.catalogRules[id].phases=['groups'];
 return s;
}
test('group duels and four-team draws survive zero controllers and can be completed',()=>{
 for(const teams of [[0,1],[0,1,2,3]]){
  const s=groupFixture(teams),ids=s=>m.roulettePool(s).map(g=>g.id);
  assert.deepEqual(ids(s),ids(withPads(s)));
  const index=ids(s).indexOf(id);assert(index>=0);
  const choices=[index,0];
  m.apply(s,{type:'groupRoulette',rev:s.rev},'host',1000,()=>choices.shift());
  const r=s.groups.rounds[0];assert.equal(r.gameId,id);
  const confirm=role=>m.apply(s,{type:'groupConfirmControllers',id:r.id,rev:s.rev},role,r.lineupDeadline+1);
  assert.throws(()=>confirm('viewer'));
  m.expireLineups(s,r.lineupDeadline,()=>0);assert(!r.locked);
  confirm('host');assert.throws(()=>confirm('host'));
  m.expireLineups(s,r.lineupDeadline,()=>0);assert(r.locked);
  assert(m.gameRule(s,id).controllerOnly);assert.deepEqual(s.controllers,{});
 }
});
function teamFixture(phase){
 const s=fixture(),ns=s.players;
 s.later={phase,teams:[0,1,2].map(i=>({captain:ns[i*4],members:ns.slice(i*4,i*4+4),lives:4})),tie:[],history:[],
  pairs:[ns.slice(0,2),ns.slice(2,4),ns.slice(4,6)],bracket:{results:[],step:0,schedule:[[0,1]],direct:null}};
 return s;
}
test('Survival and Alliances keep the title while only the host can confirm extra pads after reveal',()=>{
 for(const phase of ['survival','alliances']){
  const s=teamFixture(phase);assertSamePool(s);
  const p=select(s),a={type:'betaConfirmControllers',rev:s.rev,roundId:p.id};
  assert.throws(()=>m.apply(s,a,'host',p.revealAt-1));
  assert.throws(()=>m.apply(s,a,'viewer',p.revealAt+1));
  assert.throws(()=>m.apply(s,{...a,roundId:99},'host',p.revealAt+1));
  assert.equal(p.lineupDeadline,undefined);
  assert(!m.advanceLaterLineups(s,p.revealAt+150000,()=>0));
  m.apply(s,a,'host',p.revealAt+150001);
  assert.equal(p.lineupDeadline,p.revealAt+270001);
  assert(m.advanceLaterLineups(s,p.lineupDeadline,()=>0));assert(p.lineupLocked);
  assert(m.gameRule(s,id).controllerOnly);
 }
});
test('a smaller valid lineup does not need a manual exception',()=>{
 const s=teamFixture('survival');s.catalogRules[id].ffa=0;
 for(const team of s.later.teams)s.controllers[team.captain]=true;
 const p=select(s);assert.equal(p.size,2);
 assert.throws(()=>m.apply(s,{type:'betaConfirmControllers',roundId:p.id,rev:s.rev},'host',p.revealAt+1));
 assert(m.advanceLaterLineups(s,p.lineupDeadline,()=>0));
 assert.deepEqual(p.representatives,s.later.teams.map(x=>[x.captain]));
});
test('planner retains titles even when all inputs need review',()=>{
 const s=fixture();
 for(const g of m.catalogGames(s))s.gameRules[g.id]={controllerOnly:true};
 const plan=s=>m.planTournament(s,{players:16}).rounds.map(x=>x.gameId);
 assert(plan(s).length>0);assert.deepEqual(plan(s),plan(withPads(s)));
});
test('the revealed FFA shows only a notice, team confirmation is host-only and opens the lineup',()=>{
 const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
 const html=fs.readFileSync(path.join(__dirname,'..','index.html'),'utf8');
 const model=fs.readFileSync(path.join(__dirname,'..','model.js'),'utf8').trim();
 assert(html.includes(model));
 const part=(a,b)=>html.slice(html.indexOf(a),html.indexOf(b,html.indexOf(a)));
 const panel={querySelectorAll:()=>[],insertAdjacentHTML(_,content){this.innerHTML+=content;}},button={};
 const ctx=vm.createContext({role:'host',discordUser:null,laterRevealTimer:0,clearTimeout,groupTab:'fixtures',serverOffset:0,
  $:id=>id==='later-round-panel'?panel:id==='later-controllers'?button:null,esc:String,serverNow:()=>20000,
  controllerTag:()=>'',avatar:()=>'',gameArtwork:()=>'',formatClock:String,identityHeading:()=>'',teamColor:()=>'',
  roundLabels:()=>({pending:'Pendiente'}),roundOptions:()=>'',
  rbSide:(t,i)=>({name:String(i),members:t.teams[i]?.members||[i]}),act:a=>m.apply(ctx.state,a,'host',20000,()=>0)});
 vm.runInContext([model,part('function lineupClockMarkup(','function openLineup('),part('function rbRoster(','function rbTeam('),
  part('function rbMatch(','function rbPhaseStrip('),part('function catalogDrawing(','function assignedPhaseText('),
  part('const laterRepDraft=','function drawPanel(')].join('\n'),ctx);
 const s=ctx.state=fixture();
 s.later={phase:'salvation',teams:[],history:[],remaining:s.players.slice(0,8)};
 select(s);ctx.renderLaterRound();
 assert.match(panel.innerHTML,/Revisen los mandos/);assert.match(panel.innerHTML,/Confirmar ganador/);
 assert.doesNotMatch(panel.innerHTML,/Confirmar mandos extra/);
 const team=ctx.state=teamFixture('survival');
 select(team);ctx.role='viewer';ctx.renderLaterRound();assert.doesNotMatch(panel.innerHTML,/id="later-controllers"/);
 ctx.role='host';ctx.renderLaterRound();assert.match(panel.innerHTML,/id="later-controllers"/);
 button.onclick();ctx.renderLaterRound();assert.match(panel.innerHTML,/Selección de representantes/);
 assert.doesNotMatch(panel.innerHTML,/id="later-controllers"/);
 const g=ctx.state=groupFixture([0,1]);
 m.apply(g,{type:'groupRound',gameId:id,winner:'pending',rev:g.rev},'host',1000);
 const r=g.groups.rounds[0];
 assert.match(ctx.roundCard(r,0,true),/data-confirm-controllers/);
 assert.doesNotMatch(ctx.roundCard(r,0,false),/data-confirm-controllers/);
});
