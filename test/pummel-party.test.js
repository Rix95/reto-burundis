const test=require('node:test'),assert=require('node:assert/strict');
const {initial,apply,catalogGames,catalogPhase,catalogAllocation,gameRule}=require('../model');
const matches=s=>catalogGames(s).filter(g=>g.name.toLowerCase()==='pummel party');

test('Pummel Party starts unconfigured and does not affect the draw or reserves',()=>{
 const s=initial();s.teamCount=4;
 const [game]=matches(s);
 assert.equal(game.id,'pummel-party');
 assert(game.review);
 assert.deepEqual(game.phases,[]);
 assert.deepEqual(game.duel,[]);
 assert.deepEqual(game.multi,[]);
 assert.equal(game.ffa,0);
 assert(catalogGames(s).some(g=>g.id==='move-or-die'));
 assert.deepEqual(catalogAllocation(s),catalogAllocation({...s,removedGames:[game.id]}));
 assert.throws(()=>apply(s,{type:'catalogAdd',name:'Pummel Party',rev:s.rev},'host'));
 const config={type:'catalogSave',rev:s.rev,gameId:game.id,phases:['top4'],duel:[],multi:[],ffa:4,review:false};
 apply(s,config,'host');
 const [saved]=matches(s);
 assert(catalogPhase(saved,'top4'));
 assert(!catalogPhase(saved,'groups'));
 assert.equal(gameRule(s,saved.id).maxPlayers,4);
});

test('a previously configured Pummel Party keeps its original ID and rules',()=>{
 const s=initial(),custom={id:'custom-42',name:'PUMMEL PARTY',size:1,duel:[],multi:[],ffa:4,phases:['top4'],explicitPhases:true,review:false};
 s.customCatalog=[custom];
 assert.deepEqual(matches(s),[custom]);
});
