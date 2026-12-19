const test=require('node:test'),assert=require('node:assert/strict');
const {initial,apply,catalogGames,catalogPhase,catalogAllocation,gameRule}=require('../model');
const id='hidden-in-plain-sight',name='Hidden in Plain Sight';
const matches=s=>catalogGames(s).filter(g=>g.name.toLowerCase()===name.toLowerCase());

test('Hidden in Plain Sight awaits host configuration without consuming reservations',()=>{
 const s=initial(),[game]=matches(s);
 assert.equal(game.id,id);
 assert(game.review);
 assert.deepEqual(game.phases,[]);
 assert.deepEqual(game.duel,[]);
 assert.deepEqual(game.multi,[]);
 assert.equal(game.ffa,0);
 assert.equal(gameRule(s,id).controllerOnly,true);
 assert.equal(gameRule(s,id).maxPlayers,8);
 assert.deepEqual(catalogAllocation(s),catalogAllocation({...s,removedGames:[id]}));
 assert.throws(()=>apply(s,{type:'catalogAdd',name,rev:s.rev},'host'));
});

test('organizer can enable selected phases and lower the player cap',()=>{
 const s=initial();
 const action={type:'catalogSave',rev:s.rev,gameId:id,phases:['groups','top4'],duel:[],multi:[],ffa:8,review:false,roulette:true,controllerOnly:true,maxKeyboard:0,maxKeyboardPerTeam:0};
 assert.throws(()=>apply(s,{...action,maxPlayers:9},'host'));
 apply(s,{...action,maxPlayers:4},'host');
 const [game]=matches(s);
 assert(catalogPhase(game,'top4'));
 assert(catalogPhase(game,'groups'));
 assert(!catalogPhase(game,'survival'));
 assert.equal(gameRule(s,id).maxPlayers,4);
 assert.equal(gameRule(s,id).controllerOnly,true);
});

test('saved custom Hidden in Plain Sight wins over the new default',()=>{
 const s=initial(),custom={id:'custom-92',name:name.toUpperCase(),size:1,duel:[],multi:[],ffa:4,phases:['top4'],explicitPhases:true,review:false};
 s.customCatalog=[custom];
 assert.deepEqual(matches(s),[custom]);
});
