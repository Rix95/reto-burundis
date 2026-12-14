const assert = require('node:assert/strict');
const {initial,apply,drawOptions}=require('../model');
const setup=()=>{
 const s=initial();
 const teams=[0,1,2].map(i=>({members:s.players.slice(i*4,i*4+4),lives:3,captain:s.players[i*4]}));
 s.later={phase:'survival',teams,tie:[],history:[],pendingRound:null};
 s.customCatalog=Array.from({length:7},(_,i)=>({name:'Test '+i,id:'test-'+i,size:2,phases:['survival'],explicitPhases:true,duel:[],ffa:0,multi:[{teams:3,size:2},{teams:3,size:3}]}));
 s.customCatalog.push({name:'Only duel',id:'only-duel',size:2,phases:['survival'],explicitPhases:true,duel:[2],ffa:0,multi:[]});
 return s;
};
const s=setup(),options=drawOptions(s,s.later);
assert(options.length>=7);
assert(!options.some(x=>x.game.id==='only-duel'));
for(const [i,{game,formats}] of options.entries()){
 for(const [j,spec] of formats.entries()){
  const state=setup(),indices=[i,j];
  apply(state,{type:'betaSelectGame',roulette:true,teams:[0,1],mode:'duel',size:99,rev:state.rev},'host',100,()=>indices.shift()??0);
  const p=state.later.pendingRound;
  assert.equal(p.candidates.length,options.length);
  assert.equal(p.gameId,game.id);
  assert.deepEqual(p.teams,[0,1,2]);
  assert.equal(p.mode,spec.mode);
  assert.equal(p.size,spec.size);
  assert(['multi','ffa'].includes(p.mode));
 }
}
s.later.tie=[0,1];
assert(drawOptions(s,s.later).every(x=>x.formats.every(f=>f.teams.length===2)));
