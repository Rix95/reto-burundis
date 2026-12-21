const test=require('node:test'),assert=require('node:assert/strict');
const m=require('../model');
function setup(){
 const s=m.initial(),players=m.activePlayers(s);
 s.started=true;s.captains=players.slice(0,4);
 s.picks=players.slice(4).map((name,i)=>({name,team:i%4}));
 delete s.groups;m.upgradeState(s);
 s.groups.schedule[0].teams=[0,1];s.groups.schedule[1].teams=[2,3];
 s.groups.rounds=s.groups.schedule.slice(0,2).map(({teams},i)=>({
  id:i+1,teams,gameId:i?'duck-game':'age-of-empires-ii',size:4,mode:'duel',title:'Cruce',
  winner:'pending',lineups:[[],[],[],[]],lineupDeadline:121000,locked:false
 }));
 s.groups.nextRoundId=3;
 return s;
}
function pick(s,team,count,now=2000,extra={},role=String(team)){
 const r=s.groups.rounds.find(x=>x.teams.includes(team));
 m.apply(s,{type:'groupLineup',id:r.id,rev:s.rev,team,names:m.teamMembers(s,team).slice(0,count),...extra},role,now,()=>0);
 return r;
}
test('equal sizes start immediately and a second captain can choose fewer',()=>{
 for(const [a,b] of [[3,3],[4,3],[1,1]]){
  const s=setup(),r=pick(s,0,a);
  assert(!r.locked);
  assert.throws(()=>pick(s,0,4),/confirmada/);
  pick(s,1,b,4000);
  assert(r.locked);assert.equal(r.startedAt,4000);
  assert.deepEqual(r.rosterSnapshot.map(x=>x.players.length),[a,b]);
 }
});
test('3 then 4 gives the first captain a fresh window to match, even near expiry',()=>{
 const s=setup(),r=pick(s,0,3);
 pick(s,1,4,120999);
 assert.equal(r.lineupReply,0);assert.equal(r.lineupDeadline,120999+m.LINEUP_REPLY_MS);
 assert(!r.locked);assert(!r.rosterSnapshot);assert.deepEqual(m.lineupPending(s,r),[0]);
 assert(!m.expireLineups(s,121000-1,()=>0));
 pick(s,0,4,121001);
 assert(r.locked);assert.equal(r.startedAt,121001);assert.equal(r.lineupReply,undefined);
 assert.deepEqual(r.rosterSnapshot.map(x=>x.players.length),[4,4]);
 for(const n of r.lineups.flat())assert.equal(m.appearances(s,n),1);
});
test('a new lead hands the turn back, with independent clocks in parallel games',()=>{
 const s=setup(),r=pick(s,1,1);
 pick(s,0,2,4000);assert.equal(r.lineupReply,1);
 const other=pick(s,2,3,4200);pick(s,3,4,5000);
 assert.equal(other.lineupReply,2);
 pick(s,1,3,6000);assert.equal(r.lineupReply,0);
 pick(s,0,4,7000);assert.equal(r.lineupReply,1);
 assert.equal(r.lineupDeadline,7000+m.LINEUP_REPLY_MS);
 assert.equal(other.lineupDeadline,5000+m.LINEUP_REPLY_MS);
 pick(s,1,3,8000);assert(r.locked);assert(!other.locked);
 assert.deepEqual(r.rosterSnapshot.map(x=>x.players.length),[4,3]);
 pick(s,2,4,9000);assert(other.locked);
});
test('only additions by the responding captain or host are accepted',()=>{
 const s=setup(),r=pick(s,0,2);pick(s,1,3);
 const snapshot=JSON.stringify(s),members=m.teamMembers(s,0);
 assert.throws(()=>pick(s,0,3,3000,{names:members.slice(1)}),/Conserva/);
 assert.throws(()=>pick(s,0,1),/Conserva/);
 assert.throws(()=>pick(s,0,3,3000,{},'1'),/propio equipo/);
 assert.throws(()=>pick(s,1,4),/confirmada/);
 assert.throws(()=>pick(s,0,3,3000,{rev:s.rev-1}),/ronda cambió/);
 for(const type of ['groupLock','groupReopenLineup','groupClearLineup']){
  assert.throws(()=>m.apply(s,{type,id:r.id,rev:s.rev,team:1},'host',3000));
 }
 assert.equal(JSON.stringify(s),snapshot);
 pick(s,0,4,4000,{},'host');assert.equal(r.lineupReply,1);
 pick(s,1,4,5000,{},'host');assert(r.locked);
});
test('reply timeout keeps confirmed players across a reload and spends no extra lives',()=>{
 const s=setup();pick(s,0,2);pick(s,1,4);
 const restored=JSON.parse(JSON.stringify(s));m.upgradeState(restored);
 const r=restored.groups.rounds[0],until=r.lineupDeadline;
 assert(!m.expireLineups(restored,until-1,()=>0));
 assert.throws(()=>pick(restored,0,4,until),/no está abierta/);
 assert(m.expireLineups(restored,until,()=>assert.fail('no random additions')));
 assert(r.locked);assert.deepEqual(r.rosterSnapshot.map(x=>x.players.length),[2,4]);
 assert.equal(m.appearances(restored,m.teamMembers(restored,0)[2]),0);
 assert(!m.expireLineups(restored,until+1,()=>0));
});
test('a larger automatic second lineup gives the manual captain a chance to react',()=>{
 const s=setup(),r=pick(s,0,3);
 assert(m.expireLineups(s,121000,()=>0));
 assert.equal(r.lineupReply,0);assert(!r.lineupResolved);assert.deepEqual(r.automaticLineups,[1]);
 assert(s.groups.rounds[1].locked);
 assert(m.expireLineups(s,r.lineupDeadline,()=>0));assert(r.locked);
 assert.deepEqual(r.automaticLineups,[1]);
});
test('no reply if there are no eligible additions and no reply in four-team rounds',()=>{
 const s=setup(),r=pick(s,0,3);
 s.groups.players[m.teamMembers(s,0)[3]].eliminated=true;
 pick(s,1,4);assert(r.locked);
 for(const mode of ['multi','ffa']){
  const f=setup(),round=f.groups.rounds[0];
  f.groups.rounds.length=1;round.mode=mode;round.teams=[0,1,2,3];round.size=2;
  f.groups.schedule=[{mode:'ffa',teams:round.teams}];
  for(const team of round.teams)pick(f,team,team===3?2:1);
  assert(round.locked);assert.equal(round.lineupReply,undefined);
 }
});
function lineupUI(state){
 const vm=require('node:vm'),path=require('node:path'),fs=require('node:fs');
 const dir=path.join(__dirname,'..'),html=fs.readFileSync(path.join(dir,'index.html'),'utf8');
 const model=fs.readFileSync(path.join(dir,'model.js'),'utf8').trim();
 assert(html.includes(model));
 const nodes={},$=id=>nodes[id]??={addEventListener(){},showModal(){assert(!this.open);this.open=true},close(){this.open=false},querySelectorAll:()=>[]};
 const clock={dataset:{lineupClock:'1'},querySelector:q=>nodes[q]??={style:{}}};
 const ctx=vm.createContext({state,$,role:'0',lineupEdit:null,serverNow:()=>3000,serverOffset:0,
  document:{querySelectorAll:q=>q==='[data-lineup-clock]'?[clock]:[]},
  esc:String,controllerTag:()=>'',teamColor:()=>'',teamName:String,identityHeading:()=>'',groupTab:'fixtures',
  avatar:()=>'',gameArtwork:()=>'',roundLabels:()=>({pending:'Pendiente'}),roundOptions:()=>'',formatClock:String,
  act:async a=>{m.apply(state,a,ctx.role,ctx.serverNow(),()=>0);return true;}});
 vm.runInContext([model,html.slice(html.indexOf('function lineupClockMarkup('),html.indexOf('function groupScoringLabel('))].join('\n'),ctx);
 return {ctx,$,nodes};
}
test('the captain sees the reply clock, a keep action and only additions in the picker',async()=>{
 const state=setup(),r=pick(state,0,3);pick(state,1,4);
 const {ctx,$,nodes}=lineupUI(state);
 assert.match(ctx.lineupClockMarkup(r),/Tu turno para ajustar/);
 ctx.paintLineupClocks();
 assert.equal(nodes['[data-lineup-time]'].textContent,String(m.LINEUP_REPLY_MS-1000));
 assert.match(nodes['[data-lineup-status]'].textContent,/3 vs 4/);
 assert.match(ctx.roundCard(r,0,false),/Agregar jugadores[\s\S]*Jugar con 3/);
 assert.doesNotMatch(ctx.roundCard(r,0,true),/data-lock-round|data-reopen-lineup|data-clear-lineup/);
 ctx.role='1';assert.doesNotMatch(ctx.roundCard(r,0,false),/Agregar jugadores|Jugar con 3/);
 ctx.role='0';ctx.openLineup(r.id,0);
 assert.equal(($('lineup-choices').innerHTML.match(/checked disabled/g)||[]).length,3);
 ctx.lineupEdit.selected.push(m.teamMembers(state,0)[3]);ctx.paintLineup();
 assert.equal($('lineup-save').textContent,'Confirmar 4');
 await $('lineup-save').onclick();assert(r.locked);assert.equal(r.lineups[0].length,4);
});
test('only the trailing captain gets the prompt, can review additions or play short',async()=>{
 const state=setup(),r=pick(state,0,3),{ctx,$}=lineupUI(state);
 const dlg=$('reply-prompt');
 ctx.syncReplyPrompt();assert(!dlg.open);
 pick(state,1,4);
 for(const role of ['viewer','host','1','2','3']){
  ctx.role=role;ctx.syncReplyPrompt();assert(!dlg.open);
 }
 ctx.role='0';$('welcome').open=true;
 ctx.syncReplyPrompt();assert(!dlg.open);
 $('welcome').close();ctx.syncReplyPrompt();assert(dlg.open);
 assert($('reply-message').textContent.includes(state.captains[1]));
 assert.match($('reply-message').textContent,/un jugador más/);
 assert.equal($('reply-own').textContent,3);assert.equal($('reply-rival').textContent,4);
 assert.equal($('reply-keep').textContent,'Jugar con 3');
 ctx.syncReplyPrompt();assert.equal($('reply-time').textContent,String(r.lineupDeadline-3000));
 $('reply-add').onclick();assert(!dlg.open);assert($('lineup-dialog').open);
 assert.equal(ctx.lineupEdit.team,0);assert.equal(ctx.lineupEdit.selected.length,3);
 $('lineup-cancel').onclick();ctx.syncReplyPrompt();assert(!dlg.open);assert(!r.locked);
 // A reload during the same window must still allow the captain to keep three.
 const next=lineupUI(state);next.ctx.syncReplyPrompt();
 await next.$('reply-keep').onclick();
 assert(r.locked);assert.deepEqual(r.rosterSnapshot.map(x=>x.players.length),[3,4]);
 assert(!next.$('reply-prompt').open);
});
test('reply popup follows a new lead, ignores the other lane and expires without submitting',()=>{
 const state=setup(),r=pick(state,0,1),{ctx,$}=lineupUI(state);
 const dlg=$('reply-prompt');
 pick(state,1,2);ctx.syncReplyPrompt();assert(dlg.open);dlg.close();
 pick(state,2,1);pick(state,3,4);ctx.syncReplyPrompt();assert(!dlg.open);
 pick(state,0,3,3100);pick(state,1,4,3200);
 ctx.serverNow=()=>3300;ctx.syncReplyPrompt();assert(dlg.open);
 assert.equal($('reply-keep').textContent,'Jugar con 3');
 ctx.serverNow=()=>r.lineupDeadline;ctx.syncReplyPrompt();assert(!dlg.open);
 assert(!r.locked);assert.equal(r.lineups[0].length,3);
 ctx.role='2';ctx.serverNow=()=>4000;ctx.syncReplyPrompt();
 assert.match($('reply-message').textContent,/3 jugadores más/);
 ctx.role='viewer';ctx.syncReplyPrompt();assert(!dlg.open);
});
