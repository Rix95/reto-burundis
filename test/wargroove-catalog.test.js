const test=require('node:test'),assert=require('node:assert/strict');
const {initial,gameById,gameRule,catalogGames,catalogPhase,catalogMode,reserveFits}=require('../model');
test('Wargroove is catalogued as a four-player turn-based strategy game',()=>{
 const s=initial(),g=gameById('wargroove',s);
 assert.equal(catalogGames(s).filter(x=>x.id==='wargroove').length,1);
 assert.deepEqual(g.duel,[1,2]);
 assert.equal(g.ffa,4);
 assert.equal(gameRule(s,g.id).maxPlayers,4);
 for(const phase of ['groups','survival','alliances','shortPairs','top4'])assert.ok(catalogPhase(g,phase));
 for(const phase of ['salvation','final'])assert.ok(!catalogPhase(g,phase));
 assert.ok(reserveFits(s,g,{phase:'shortPairs',mode:'duel',teams:2,size:2}));
 assert.ok(reserveFits(s,g,{phase:'top4',mode:'ffa',teams:4,size:1}));
 assert.ok(!reserveFits(s,g,{phase:'salvation',mode:'ffa',teams:6,size:1}));
 for(const count of [2,3,4,5,6,7,8])for(const size of [1,2,3,4]){
  assert.equal(catalogMode(g,'duel',count,size),count===2&&size<=2);
  assert.equal(catalogMode(g,'ffa',count,size),count*size<=4);
  assert.equal(catalogMode(g,'multi',count,size),false);
 }
});
