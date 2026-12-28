const test=require('node:test');
const assert=require('node:assert/strict');
const m=require('../model.js');
function session(tie=[]){
 const s=m.initial();s.started=true;
 s.later={phase:'survival',tie,history:[],teams:[0,1,2].map(i=>({captain:s.players[i*4],members:s.players.slice(i*4,i*4+4),lives:4}))};
 return s;
}
function choose(s,changes={},role='host'){
 m.apply(s,{type:'betaSelectGame',rev:s.rev,manual:true,gameId:'duck-game',mode:'ffa',size:1,...changes},role,10000,()=>0,s.players[0]);
 return s.later.pendingRound;
}
test('manual selection accepts a smaller compatible size without starting a wheel',()=>{
 const s=session(),p=choose(s);
 assert.equal(p.gameId,'duck-game');assert.equal(p.size,1);assert.equal(p.revealAt,10000);
 assert.deepEqual(p.candidates,[]);assert.equal(p.representatives.length,3);
 assert.throws(()=>choose(s));s.later.pendingRound=null;
 assert.throws(()=>choose(s),/disponible/);
});
test('manual survival checks permission, capacity, phase and eligibility',()=>{
 for(const role of ['viewer','0'])assert.throws(()=>choose(session(),{},role));
 for(const changes of [{size:99},{mode:'duel'},{gameId:'pubg'},{roulette:true},{rev:-1}])assert.throws(()=>choose(session(),changes));
 const s=session();s.later.phase='salvation';s.later.remaining=s.players.slice(0,8);
 assert.throws(()=>choose(s),/exclusiva/);
});
test('sudden death uses only tied teams',()=>{
 const s=session([0,2]),{game,formats:[f]}=m.drawOptions(s,s.later)[0];
 const p=choose(s,{gameId:game.id,mode:f.mode,size:f.size});
 assert.deepEqual(p.teams,[0,2]);assert.equal(p.stage,'survivalTie');
});
test('captains keep the normal wheel and maximum capacity',()=>{
 const s=session(),first=m.drawOptions(s,s.later)[0];
 const p=choose(s,{manual:false,roulette:true},'0');
 assert.equal(p.size,first.formats[0].size);assert.ok(p.candidates.length);assert.ok(p.revealAt>10000);
});
