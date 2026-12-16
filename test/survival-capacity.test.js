const test=require('node:test'),assert=require('node:assert/strict'),m=require('../model');
const id='tetris-online';
function fixture(){
 const s=m.initial(),names=m.activePlayers(s).slice(0,12);
 s.later={phase:'survival',teams:[0,1,2].map(i=>({captain:names[i*4],members:names.slice(i*4,i*4+4),lives:4})),tie:[],history:[],pendingRound:null};
 s.customCatalog=Array.from({length:12},(_,i)=>({id:'survival-fixture-'+i,name:'Survival '+i,phases:['survival'],explicitPhases:true,duel:[2],multi:[{teams:3,size:2}],ffa:0,size:2}));
 s.catalogRules={[id]:{phases:['survival'],explicitPhases:true,review:false,duel:[],multi:[{teams:3,size:2},{teams:3,size:3}],ffa:3}};
 s.gameRules={[id]:{roulette:true,maxPlayers:3,maxKeyboard:16,maxKeyboardPerTeam:16}};
 return s;
}
function select(s,mode,size){
 const options=m.drawOptions(s,s.later),i=options.findIndex(x=>x.game.id===id);assert(i>=0);
 const j=options[i].formats.findIndex(f=>f.mode===mode&&f.size===size);assert(j>=0);
 const indices=[i,j];m.apply(s,{type:'betaSelectGame',roulette:true,rev:s.rev},'host',1000,max=>indices.shift()??0);
 return s.later.pendingRound;
}
test('Tetris admits three-team formats even with the old three-player maximum',()=>{
 const s=fixture();assert.equal(m.gameRule(s,id).maxPlayers,9);
 assert.deepEqual(m.drawOptions(s,s.later).find(x=>x.game.id===id).formats.map(f=>[f.mode,f.size]),[['ffa',1],['multi',2],['multi',3]]);
 assert(m.upgradeState(s));assert.equal(s.gameRules[id].maxPlayers,9);
 const p=select(s,'multi',2);assert.equal(p.size,2);assert.equal(p.requirements.maxPlayers,9);assert.equal(p.formatCandidates.length,3);
 for(let i=0;i<3;i++){
  const team=s.later.teams[i];m.apply(s,{type:'betaLaterLineup',roundId:p.id,team:i,names:team.members.slice(0,2),rev:s.rev},'viewer',p.revealAt+1,()=>0,team.captain);
 }
 assert(p.lineupLocked);assert.deepEqual(p.representatives.map(x=>x.length),[2,2,2]);
});
test('survival remains random; a legitimate one-player FFA and larger real-team formats are all eligible',()=>{
 for(const [mode,size] of [['ffa',1],['multi',2],['multi',3]]){
  const s=fixture(),p=select(s,mode,size);assert.equal(p.size,size);assert.equal(p.mode,mode);assert.deepEqual(p.formatCandidates.map(f=>[f.mode,f.size]),[['ffa',1],['multi',2],['multi',3]]);
 }
});
test('catalog save automatically reconciles exact three-team and duel formats',()=>{
 const s=fixture();s.later=null;
 m.apply(s,{type:'catalogSave',rev:s.rev,gameId:id,phases:['survival'],duel:[4],multi:[{teams:3,size:3}],ffa:3,review:false,roulette:true,maxPlayers:3,maxKeyboard:16,maxKeyboardPerTeam:16,controllerOnly:false},'host',1000,()=>0);
 assert.equal(s.gameRules[id].maxPlayers,9);
 s.catalogRules[id].multi=[];s.gameRules[id].maxPlayers=3;assert.equal(m.gameRule(s,id).maxPlayers,8);
});
test('controller and FFA-only hard limits are still enforced',()=>{
 const s=fixture();s.gameRules[id].maxKeyboardPerTeam=1;
 assert.deepEqual(m.drawOptions(s,s.later).find(x=>x.game.id===id).formats.map(f=>[f.mode,f.size]),[['ffa',1]]);
 const t=fixture();t.catalogRules[id].multi=[];t.catalogRules[id].ffa=8;
 assert.equal(m.gameRule(t,id).maxPlayers,3);
 assert.deepEqual(m.drawOptions(t,t.later).find(x=>x.game.id===id).formats.map(f=>f.size),[1]);
});
