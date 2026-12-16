const test=require('node:test'),assert=require('node:assert/strict');
const {initial,apply,upgradeState,drawOptions,ROULETTE_MS,transitionUntil,transitionStatus}=require('./model');
function fixture(n){
 const s=initial();s.started=true;
 const names=s.players.slice(0,n);
 s.customCatalog=Array.from({length:8},(_,i)=>({id:'ffa-'+i,name:'FFA '+i,ffa:8,duel:[],multi:[],size:1,phases:['salvation','top4'],explicitPhases:true}));
 s.later={phase:'survival',history:[],teams:[names.slice(0,Math.ceil(n/2)),names.slice(Math.ceil(n/2)),s.players.slice(n,n+4)].map((members,i)=>({members,captain:members[0],lives:i===2?1:3})),tie:[],remaining:[],pairs:[],finalists:[],pendingRound:{stage:'survival',teams:[0,1,2],revealAt:0,game:'Survival',size:1}};
 return s;
}
let now=100000;
function release(s){if(transitionStatus(s.later,now)==='running')now=transitionUntil(s.later)+1;if(transitionStatus(s.later,now)==='waiting'){apply(s,{type:'betaCinemaStart',rev:s.rev},'host',++now,()=>0);now=transitionUntil(s.later)+1;}if(transitionStatus(s.later,now)==='ready')apply(s,{type:'betaCinemaContinue',rev:s.rev},'host',++now,()=>0);}
function send(s,type,args={},role='host',actor=null){release(s);now=Math.max(now+ROULETTE_MS+10000,transitionUntil(s.later)+1);apply(s,{type,rev:s.rev,...args},role,now,()=>0,actor);}
function draw(s,id){release(s);const options=drawOptions(s,s.later),index=options.findIndex(x=>x.game.id===id);assert(index>=0,'Expected compatible game '+id);now=Math.max(now+ROULETTE_MS+10000,transitionUntil(s.later)+1);const picks=[index,0];apply(s,{type:'betaSelectGame',roulette:true,rev:s.rev},'host',now,()=>picks.shift()??0);}
for(const n of [6,7,8])test('Long tournament retains all '+n+' survivors until the fourth save',()=>{
 const s=fixture(n),t=s.later;
 send(s,'betaSurvival',{winner:0});
 assert.equal(t.phase,'salvation');
 const names=t.remaining.slice();
 for(let i=0;i<4;i++){
  draw(s,'ffa-'+i);
  assert.deepEqual(t.pendingRound.teams,names);
  if(i)assert.throws(()=>send(s,'betaSave',{winner:names[0],saved:names[0]}));
  send(s,'betaSave',{winner:names[0]});send(s,'betaChooseSave',{saved:names[i]},'viewer',names[0]);
 }
 assert.equal(t.phase,'final');assert.deepEqual(t.finalists,names.slice(0,4));assert.deepEqual(t.out,names.slice(4));
 for(let i=4;i<8;i++){draw(s,'ffa-'+i);send(s,'betaFinalRank',{id:'ffa-'+i,order:t.finalists});}
 assert.equal(t.finale.rounds.length,4);
});
test('An untouched legacy pair screen is migrated only once',()=>{
 const s=fixture(8),t=s.later;
 send(s,'betaSurvival',{winner:0});t.phase='pairs';
 const history=structuredClone(t.history);
 assert(upgradeState(s));assert.equal(t.phase,'salvation');assert.deepEqual(t.history,history);assert(!upgradeState(s));
});
test('Small tournament still uses pairs after five rounds',()=>{
 const s=fixture(6),t=s.later;
 send(s,'betaSurvival',{winner:0});t.short=true;t.history=[];
 for(let i=0;i<5;i++){draw(s,'ffa-'+i);send(s,'betaSave',{winner:t.remaining[0]});}
 assert.equal(t.phase,'pairs');send(s,'betaPairs',{random:true});assert.equal(t.phase,'alliances');
});