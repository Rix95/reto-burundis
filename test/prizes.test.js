const test=require('node:test'),assert=require('node:assert/strict'),m=require('../model');
function send(s,type,args={},now=1000,role='host',actor=null){return m.apply(s,{type,rev:s.rev,...args},role,now,()=>0,actor);}
function enable(s,category,items){if(s.prizes.inventory.every(x=>x.placeholder))s.prizes.inventory=[];for(const name of items)send(s,'prizeAdd',{category,name});if(!s.prizes.enabled)send(s,'prizeToggle',{enabled:true});}
function current(s){const b=s.prizes.batches[0];return {batchId:b.id,cursor:b.cursor};}
function turn(s,type,args={},now=1000,role='host',actor=null){return send(s,type,{...current(s),...args},now,role,actor);}
test('group ceremony precedes gifts; viewers cannot act for other participants',()=>{
 const s=m.initial();enable(s,'groups',['Game A','Game B']);s.groups={ceremony:{id:1,at:1000,pending:true,names:['Rix','THT']}};
 m.queuePrizes(s,'groups',['Rix','THT']);assert.throws(()=>turn(s,'prizeSpin'));assert.throws(()=>send(s,'betaStart'));
 send(s,'groupCinemaStart',{},2000);const end=m.groupCeremonyUntil(s);assert(!m.prizeReady(s,end-1));assert(m.prizeReady(s,end));
 assert.throws(()=>turn(s,'prizeSpin',{},end,'viewer','THT'));turn(s,'prizeSpin',{},end,'viewer','Rix');
 assert.equal(m.publicTournamentState(s).prizes.inventory,undefined);assert(!JSON.stringify(m.publicTournamentState(s).prizes).includes('Game A'));
 assert(!m.advancePrizeReveal(s,end+m.PRIZE_SPIN_MS-1));assert(m.advancePrizeReveal(s,end+m.PRIZE_SPIN_MS));
 assert.equal(m.publicTournamentState(s).prizes.batches[0].draw.original,'Game A');
 assert.throws(()=>turn(s,'prizeSpin',{},end+m.PRIZE_SPIN_MS));
 turn(s,'prizeConfirm',{choice:'original'},end+m.PRIZE_SPIN_MS,'viewer','Rix');
 assert.equal(s.prizes.awards[0].name,'Game A');assert.equal(s.prizes.inventory.length,1);
 assert.throws(()=>turn(s,'prizeConfirm',{choice:'original'},end+m.PRIZE_SPIN_MS));
 turn(s,'prizeNext',{},end+m.PRIZE_SPIN_MS,'viewer','Rix');assert.equal(s.prizes.batches[0].cursor,1);
 turn(s,'prizeSpin',{},end+6000,'viewer','THT');m.advancePrizeReveal(s,end+6000+m.PRIZE_SPIN_MS);
 turn(s,'prizeConfirm',{choice:'original'},end+12000,'viewer','THT');turn(s,'prizeNext',{},end+12001,'viewer','THT');
 assert(!m.prizePending(s));assert.deepEqual(s.prizes.awards.map(x=>x.name),['Game A','Game B']);
});
test('Catafixia is shared and both revealed gifts are permanently retired at confirmation',()=>{
 const s=m.initial();enable(s,'groups',['Group gift']);enable(s,'survival',['Survival gift']);enable(s,'catafixia',['Shared gift','Shared gift 2']);
 m.queuePrizes(s,'groups',['Rix']);m.queuePrizes(s,'survival',['THT']);
 turn(s,'prizeSpin');m.advancePrizeReveal(s,6500);turn(s,'prizeCata',{},6500);
 assert(!JSON.stringify(m.publicTournamentState(s).prizes).includes('Shared gift'));assert.throws(()=>turn(s,'prizeConfirm',{choice:'catafixia'},6501));
 m.advancePrizeReveal(s,8300);assert.equal(m.publicTournamentState(s).prizes.batches[0].draw.alternative,'Shared gift');
 turn(s,'prizeConfirm',{choice:'catafixia'},8300);assert(!s.prizes.inventory.some(x=>x.name==='Group gift'));assert(s.prizes.retired.some(x=>x.name==='Group gift'&&!x.awarded));assert(!s.prizes.inventory.some(x=>x.name==='Shared gift'));turn(s,'prizeNext',{},8301);
 turn(s,'prizeSpin',{},9000);m.advancePrizeReveal(s,14500);turn(s,'prizeCata',{},14500);m.advancePrizeReveal(s,16300);
 assert.equal(m.publicTournamentState(s).prizes.batches[0].draw.alternative,'Shared gift 2');turn(s,'prizeConfirm',{choice:'original'},16300);assert(!s.prizes.inventory.some(x=>x.name==='Shared gift 2'));assert(s.prizes.retired.some(x=>x.name==='Shared gift 2'&&!x.awarded));
 turn(s,'prizeNext',{},16301);assert(!m.prizePending(s));assert(!m.queuePrizes(s,'groups',['Rix']));
 assert.throws(()=>send(s,'prizeAdd',{category:'catafixia',name:'GROUP GIFT'}),/reveló/);assert.equal(m.publicTournamentState(s).prizes.retired,undefined);
});
test('survival elimination pauses next phase and defers its introductory cinematic until all gifts are confirmed',()=>{
 const s=m.initial(),ns=s.players.slice(0,12);enable(s,'survival',['A','B','C','D']);
 const t=s.later={phase:'survival',history:[],teams:[0,1,2].map(i=>({captain:ns[i*4],members:ns.slice(i*4,i*4+4),lives:i===2?1:3})),tie:[],remaining:[],pairs:[],finalists:[],pendingRound:{stage:'survival',teams:[0,1,2],game:'Test',revealAt:0,size:1}};
 send(s,'betaSurvival',{winner:0});assert.deepEqual(s.prizes.batches[0].players,ns.slice(8));assert.equal(t.presentation.scenes.at(-1).kind,'out');assert.equal(t.presentation.prizeTail[0].kind,'match');
 assert(!m.prizeReady(s,1000));send(s,'betaCinemaSkip',{},2000);assert(m.prizeReady(s,2001));assert.throws(()=>send(s,'betaSelectGame',{roulette:true},100000));
 let now=3000;
 for(let i=0;i<4;i++){turn(s,'prizeSpin',{},now);now+=m.PRIZE_SPIN_MS;m.advancePrizeReveal(s,now);turn(s,'prizeConfirm',{choice:'original'},now);turn(s,'prizeNext',{},++now);}
 assert(!m.prizePending(s));assert.equal(t.presentation.scenes[0].kind,'match');assert.equal(m.transitionStatus(t,now),'running');
});
test('host can turn prizes off; no unearned or duplicate awards',()=>{
 const s=m.initial();send(s,'prizeToggle',{enabled:false});assert(!m.queuePrizes(s,'groups',['Rix']));assert.throws(()=>send(s,'prizeToggle',{enabled:true},1000,'viewer','Rix'));
 enable(s,'groups',['A']);assert(m.queuePrizes(s,'groups',['Rix','Rix']));assert.deepEqual(s.prizes.batches[0].players,['Rix']);assert(!m.queuePrizes(s,'groups',['Rix']));
 assert.throws(()=>send(s,'prizeToggle',{enabled:false}));assert.throws(()=>turn(s,'prizeConfirm',{choice:'original'}));
});

test('46 private editable placeholders are seeded once, enabled, and existing catalogs are preserved',()=>{
 const s=m.initial(),p=s.prizes;
 assert(p.enabled);assert.equal(p.inventory.length,46);
 assert.equal(new Set(p.inventory.map(i=>i.id)).size,46);
 assert.equal(new Set(p.inventory.map(i=>i.name)).size,46);
 assert(p.inventory.every(i=>i.placeholder));
 assert.deepEqual(p.inventory.reduce((counts,x)=>{counts[x.category]=(counts[x.category]||0)+1;return counts;},{}),
  {groups:8,survival:8,salvation:8,top4:4,final:1,champion:1,catafixia:16});
 assert.equal(m.publicTournamentState(s).prizes.inventory,undefined);
 assert.equal(m.publicTournamentState(s,true).prizes.inventory.length,46);
 delete s.prizes;assert(m.upgradeState(s));assert.deepEqual(s.prizes,p);
 s.prizes.inventory=[];m.upgradeState(s);assert.deepEqual(s.prizes.inventory,[]);
 send(s,'prizeAdd',{category:'groups',name:'Custom gift'});
 m.upgradeState(s);assert.deepEqual(s.prizes.inventory.map(x=>x.name),['Custom gift']);
});
test('private bulk edits validate all names and preserve identifiers and category assignments',()=>{
 const s=m.initial(),p=s.prizes,[a,b]=p.inventory,orig=structuredClone(p.inventory);
 const rename=changes=>send(s,'prizeRename',{changes});
 const changes=[{id:a.id,name:'Game A'},{id:b.id,name:'Game B'}];
 assert.throws(()=>send(s,'prizeRename',{changes},100,'viewer','Rix'));
 for(const bad of [{id:9999,name:'X'},{id:b.id,name:'  game a '},{id:b.id,name:'  '},{id:b.id,name:p.inventory.at(-1).name},{id:a.id,name:'Other'}])
  assert.throws(()=>rename([changes[0],bad]));
 assert.deepEqual(p.inventory,orig);
 rename(changes);
 assert.equal(a.name,'Game A');assert.equal(b.name,'Game B');assert(!a.placeholder);
 assert.equal(a.category,'groups');assert.equal(a.id,orig[0].id);
 assert(!JSON.stringify(m.publicTournamentState(s)).includes('Game A'));
 assert.throws(()=>send(s,'prizeAdd',{category:'champion',name:'Other'}));
 send(s,'prizeToggle',{enabled:true});m.queuePrizes(s,'groups',['Rix']);
 assert.throws(()=>rename(changes));
});
test('16 players can all use the same Catafixia including both fixed rewards in order',()=>{
 const s=m.initial(),names=m.activePlayers(s),p=s.prizes;
 assert(p.enabled);
 let now=10000,idx=0;
 function deliver(category,player){
  const b=p.batches[0],fixed=m.fixedPrize(category);
  assert.equal(b.category,category);assert.equal(b.players[b.cursor],player);
  assert(m.prizeReady(s,now));
  assert.throws(()=>turn(s,fixed?'prizeSpin':'prizeReveal',{},now));
  if(fixed)assert.throws(()=>turn(s,'prizeReveal',{},now,'viewer',names[0]));
  turn(s,fixed?'prizeReveal':'prizeSpin',{},now,'viewer',player);
  if(!fixed){now+=m.PRIZE_SPIN_MS;assert(m.advancePrizeReveal(s,now));}
  assert.equal(p.inventory.find(x=>x.id===b.draw.original).category,category);
  turn(s,'prizeCata',{},now,'viewer',player);
  assert.equal(m.publicPrizeState(s).batches[0].draw.alternative,undefined);
  now+=m.PRIZE_CATA_MS;assert(m.advancePrizeReveal(s,now));
  assert.throws(()=>turn(s,'prizeCata',{},now,'viewer',player));
  const alt=p.inventory.find(x=>x.id===b.draw.alternative);
  assert.equal(alt.category,'catafixia');
  assert.equal(p.inventory.filter(x=>x.category==='catafixia').length,16-idx);
  turn(s,'prizeConfirm',{choice:idx%2?'catafixia':'original'},now,'viewer',player);
  turn(s,'prizeNext',{},++now,'viewer',player);idx++;
 }
 for(const [category,count] of [['groups',4],['survival',4],['salvation',4],['top4',2]]){
  const batch=names.slice(idx,idx+count);
  assert(m.queuePrizes(s,category,batch));
  for(const n of batch)deliver(category,n);
 }
 const [winner,second]=names.slice(-2),finalists=[winner,second,...names.slice(12,14)];
 const t=s.later={phase:'final',history:[],teams:[],finalists,finale:{rounds:[0,1,2,3].map(i=>({id:'top-'+i,order:finalists})),ties:[],picks:[],wins:[],ballots:[],started:false}};
 for(let i=0;i<3;i++)send(s,'betaFinalPick',{id:'final-chess'},now);
 send(s,'betaFinalClose',{override:true,ids:['final-chess']},now);
 for(let i=0;i<3;i++){now=m.transitionUntil(t);send(s,'betaFinalWin',{winner},now);}
 assert.deepEqual(t.presentation.scenes.map(x=>x.kind),['out']);
 now=m.transitionUntil(t);deliver('final',second);
 assert.deepEqual(t.presentation.scenes.map(x=>x.kind),['champion']);
 assert(!m.prizeReady(s,now));assert.throws(()=>turn(s,'prizeReveal',{},now));
 now=m.transitionUntil(t);deliver('champion',winner);
 assert(!m.prizePending(s));assert.equal(p.awards.length,16);
 assert.equal(new Set(p.awards.map(x=>x.player)).size,16);
 assert.equal(p.retired.length,32);assert.equal(p.inventory.length,14);
 assert.equal(p.awards.at(-1).source,'catafixia');
 assert(!m.queuePrizes(s,'champion',[winner]));
});

test('one-time activation does not replay past eliminations or override later host decisions',()=>{
 const s=m.initial();
 delete s.prizes.activationVersion;s.prizes.enabled=false;
 s.prizes.inventory[0].name='Saved gift';
 s.later={phase:'assembly',teams:[],history:[],votes:[],assemblyDeadline:999999};
 const inventory=structuredClone(s.prizes.inventory);
 assert(m.upgradeState(s,1000));
 assert(s.prizes.enabled);assert.deepEqual(s.prizes.inventory,inventory);
 assert(!m.prizePending(s));assert.equal(s.later.phase,'assembly');assert.equal(s.later.assemblyDeadline,999999);
 send(s,'prizeToggle',{enabled:false});
 const reload=structuredClone(s);m.upgradeState(reload,1000);assert(!reload.prizes.enabled);
 send(reload,'reset');assert(reload.prizes.enabled);assert.deepEqual(reload.prizes.inventory,inventory);
});
