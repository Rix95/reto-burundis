const test=require('node:test'),assert=require('node:assert/strict');
const m=require('../model');
const rng=()=>0,now=1000000,ns=['Rix','Sailant','THT','Joker','Tatch','Futter','Jova','Xaerlan'];
function setup(n=6){
 const s=m.initial(),remaining=ns.slice(0,n);s.later={short:n===6,phase:'pairs',remaining,teams:[],history:[],pairs:[],ffaWins:Object.fromEntries(remaining.map(n=>[n,0]))};return s;
}
const act=(s,type,data={},actor=null,role='viewer',at=now+1,rev=s.rev)=>m.apply(s,{type,rev,negotiationId:s.later?.pairNegotiation?.id,...data},role,at,rng,actor);
function start(s,at=now){
 assert.equal(m.advancePairNegotiation(s,at,rng),true);
 assert.equal(s.later.pairNegotiation.deadline,at+m.ALLIANCE_NEGOTIATION_MS);
 assert.equal(m.ALLIANCE_NEGOTIATION_MS,180000);
}
function offer(s,from,to,at=now+1,rev=s.rev){act(s,'betaPairOffer',{to},from,'viewer',at,rev);return s.later.pairNegotiation.offers.find(o=>o.from===from).id;}
const respond=(s,id,who,accept=true)=>act(s,'betaPairRespond',{offerId:id,accept},who);
function pair(s,a,b){respond(s,offer(s,a,b),b);}
function completed(s,n){
 assert.equal(s.later.phase,'alliances');
 assert.equal(s.later.pairs.length,n/2);
 assert.equal(new Set(s.later.pairs.flat()).size,n);
 assert.deepEqual(s.later.pairNegotiation.offers,[]);
 assert.ok(s.later.presentation.scenes.some(z=>z.title==='Alianzas Burundis'));
 assert.equal(m.advancePairNegotiation(s,now+180001,rng),false);
}
test('three-minute negotiation waits for the full presentation or ceremony and never restarts',()=>{
 const a=setup();a.later.presentation={id:1,at:now,scenes:[{ms:5000}],transition:false};
 assert.equal(m.advancePairNegotiation(a,now+4999,rng),false);start(a,now+5000);
 assert.equal(m.advancePairNegotiation(a,now+5001,rng),false);
 const b=setup();b.later.presentation={id:1,at:null,scenes:[{ms:5000}],transition:true,manual:true};
 assert.equal(m.advancePairNegotiation(b,now,rng),false);b.later.presentation.at=now;
 assert.equal(m.advancePairNegotiation(b,now+4999,rng),false);
 assert.equal(m.advancePairNegotiation(b,now+5000,rng),false);b.later.presentation.released=true;start(b,now+5000);
});
test('only the intended authenticated recipient can accept; reject, replace and withdraw are safe',()=>{
 const s=setup();start(s);
 assert.throws(()=>act(s,'betaPairOffer',{to:ns[1]},null));
 assert.throws(()=>offer(s,'NotQualified',ns[1]));
 assert.throws(()=>offer(s,ns[0],ns[0]));
 assert.throws(()=>act(s,'betaPairOffer',{to:ns[1],negotiationId:999},ns[0]));
 const id=offer(s,ns[0],ns[1]);
 assert.throws(()=>respond(s,id,ns[2]));
 assert.throws(()=>act(s,'betaPairCancel',{offerId:id},ns[1]));
 respond(s,id,ns[1],false);assert.equal(s.later.pairNegotiation.offers.length,0);
 const old=offer(s,ns[0],ns[1]),fresh=offer(s,ns[0],ns[2]);
 assert.notEqual(old,fresh);assert.throws(()=>respond(s,old,ns[1]));
 act(s,'betaPairCancel',{offerId:fresh},ns[0]);assert.equal(s.later.pairNegotiation.offers.length,0);
 assert.throws(()=>act(s,'betaPairCancel',{offerId:fresh},ns[0]));
});
test('mutual acceptance locks both players, clears related requests and pairs the final two automatically',()=>{
 const s=setup();start(s);
 const id=offer(s,ns[0],ns[1]);offer(s,ns[2],ns[0]);offer(s,ns[1],ns[3]);
 act(s,'betaPairRespond',{offerId:id,accept:true,from:ns[4]},ns[1]);
 assert.deepEqual(s.later.pairNegotiation.locked[0].members,ns.slice(0,2));
 assert.equal(s.later.pairNegotiation.offers.length,0);
 assert.throws(()=>offer(s,ns[0],ns[3]));assert.throws(()=>offer(s,ns[2],ns[1]));assert.throws(()=>respond(s,id,ns[1]));
 pair(s,ns[2],ns[3]);completed(s,6);
 assert.deepEqual(s.later.pairNegotiation.locked.map(x=>x.source),['mutual','mutual','lastTwo']);
 assert.deepEqual(s.later.pairs[2],ns.slice(4,6));
});
test('same-session simultaneous offers work without stale-revision failures, stale offers still cannot be accepted',()=>{
 const s=setup();start(s);const rev=s.rev;
 const id=offer(s,ns[0],ns[1],now+1,rev),second=offer(s,ns[2],ns[3],now+1,rev);
 assert.equal(s.later.pairNegotiation.offers.length,2);
 act(s,'betaPairRespond',{offerId:id,accept:true},ns[1],'viewer',now+5,rev);
 assert.throws(()=>act(s,'betaPairRespond',{offerId:id,accept:true},ns[1],'viewer',now+5,rev));
 act(s,'betaPairRespond',{offerId:second,accept:true},ns[3],'viewer',now+5,rev);completed(s,6);
});
test('timeout is authoritative, persists through restart, and only randomizes unpaired players',()=>{
 let s=setup();start(s);pair(s,ns[0],ns[1]);offer(s,ns[2],ns[3]);s=JSON.parse(JSON.stringify(s));
 assert.equal(m.advancePairNegotiation(s,now+179999,rng),false);
 assert.throws(()=>offer(s,ns[2],ns[4],now+180000));
 assert.equal(m.advancePairNegotiation(s,now+180000,rng),true);completed(s,6);
 assert.deepEqual(s.later.pairs[0],ns.slice(0,2));
 assert.deepEqual(s.later.pairNegotiation.locked.map(x=>x.source),['mutual','timeout','timeout']);
});
test('admin can lock individual pairs and randomly pair the rest without touching established alliances',()=>{
 const s=setup();start(s);
 assert.throws(()=>act(s,'betaPairAdminLock',{first:ns[0],second:ns[1]},ns[0]));
 assert.throws(()=>act(s,'betaPairAdminLock',{first:ns[0],second:ns[0]},null,'host'));
 act(s,'betaPairAdminLock',{first:ns[0],second:ns[1]},null,'host');
 assert.equal(s.later.pairNegotiation.locked[0].source,'manual');
 act(s,'betaPairs',{random:true},null,'host');completed(s,6);assert.deepEqual(s.later.pairs[0],ns.slice(0,2));
});
test('manual override of mutual alliances requires explicit host authorization',()=>{
 const s=setup();start(s);pair(s,ns[0],ns[1]);
 const pairs=[[ns[0],ns[2]],[ns[1],ns[3]],ns.slice(4,6)];
 assert.throws(()=>act(s,'betaPairs',{pairs,override:true},ns[0]));
 assert.throws(()=>act(s,'betaPairs',{pairs},null,'host'));
 act(s,'betaPairs',{pairs,override:true},null,'host');completed(s,6);assert.deepEqual(s.later.pairs,pairs);
});
test('legacy eight-player brackets use the same negotiation safely',()=>{
 const s=setup(8);start(s);pair(s,ns[0],ns[1]);pair(s,ns[2],ns[3]);pair(s,ns[4],ns[5]);completed(s,8);
 assert.equal(s.later.pairNegotiation.locked[3].source,'lastTwo');assert.equal(s.later.bracket.schedule.length,2);
});
