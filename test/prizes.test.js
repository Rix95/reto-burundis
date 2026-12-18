const test=require('node:test'),assert=require('node:assert/strict'),m=require('../model');
function send(s,type,args={},now=1000,role='host',actor=null){return m.apply(s,{type,rev:s.rev,...args},role,now,()=>0,actor);}
function enable(s,category,items){for(const name of items)send(s,'prizeAdd',{category,name});if(!s.prizes.enabled)send(s,'prizeToggle',{enabled:true});}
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
test('feature stays off until configured; no unearned or duplicate awards',()=>{
 const s=m.initial();assert(!m.queuePrizes(s,'groups',['Rix']));assert.throws(()=>send(s,'prizeToggle',{enabled:true},1000,'viewer','Rix'));
 enable(s,'groups',['A']);assert(m.queuePrizes(s,'groups',['Rix','Rix']));assert.deepEqual(s.prizes.batches[0].players,['Rix']);assert(!m.queuePrizes(s,'groups',['Rix']));
 assert.throws(()=>send(s,'prizeToggle',{enabled:false}));assert.throws(()=>turn(s,'prizeConfirm',{choice:'original'}));
});
