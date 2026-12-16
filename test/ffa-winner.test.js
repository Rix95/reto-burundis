const assert=require('node:assert/strict');
const {initial,apply}=require('../model');
function run(short,count,manual=false){
 let s=initial(),now=1000;
 const names=s.players.slice(0,count),winner=names[0],other=names[1];
 s.later={phase:'salvation',short,teams:[],history:[],remaining:names,saved:[],ffaWins:Object.fromEntries(names.map(n=>[n,0]))};
 const act=(type,data={},role='host',actor=null)=>apply(s,{type,rev:s.rev,...data},role,now,()=>0,actor);
 for(let i=0;i<(short?5:4);i++){
  now+=60000;
  s.later.pendingRound={stage:'salvation',teams:names,game:'Test '+i,revealAt:0,size:1};
  assert.throws(()=>act('betaSave',{winner,saved:other}));
  assert.throws(()=>act('betaSave',{winner},'viewer',other));
  act('betaSave',{winner});
  s=JSON.parse(JSON.stringify(s));
  assert.throws(()=>act('betaChooseSave',{saved:names[i],manual:true}));now+=8000;
  assert.equal(s.later.ffaWins[winner],i+1);
  if(short&&count===6)continue;
  assert.throws(()=>act('betaSelectGame',{roulette:true}));
  assert.throws(()=>act('betaCancelGame'));
  assert.throws(()=>act('betaSave',{winner:other}));
  for(const [role,actor] of [['host',null],['host',other],['viewer',other],['viewer',null]])assert.throws(()=>act('betaChooseSave',{saved:names[i],winner},role,actor));
  if(i)assert.throws(()=>act('betaChooseSave',{saved:winner},'viewer',winner));
  assert.throws(()=>act('betaChooseSave',{saved:names[i],manual:true},'viewer',other));
  act('betaChooseSave',{saved:names[i],manual},manual?'host':'viewer',manual?null:winner);
  assert.equal(s.later.history.at(-1).manual,manual);
  assert.equal(s.later.history.at(-1).saved,names[i]);
  assert.throws(()=>act('betaChooseSave',{saved:names[i]},'viewer',winner));
 }
 if(short&&count>6){
  assert.equal(s.later.phase,'lastSave');
  assert.throws(()=>act('betaLastSave',{last:names[5]}));
  assert.throws(()=>act('betaLastSave',{last:names[5],manual:true},'viewer',other));
  act('betaLastSave',{last:names[5],manual},manual?'host':'viewer',manual?null:winner);
  assert.equal(s.later.lastSaveManual,manual);
 }
 assert.equal(s.later.phase,short?'pairs':'final');
 assert.equal(s.later.remaining.length,short?6:4);
}
for(const count of [6,7,8])for(const short of [true,false])for(const manual of [true,false])run(short,count,manual);
