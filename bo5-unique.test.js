const test=require('node:test');
const assert=require('node:assert/strict');
const {initial,apply,finalGames,TOP_FOUR_ROUNDS,finalTitleKey}=require('./model');

function setup(){
 const s=initial(),finalists=s.players.slice(0,4);
 s.catalogRules={cs2:{phases:['top4','final']}};
 s.customCatalog=[{id:'alias',name:'CS2',phases:['final'],duel:[1],ffa:0,size:1}];
 s.drawnGames=[{id:'cs2',name:'Counter-Strike 2'}];
 const f={rounds:Array.from({length:TOP_FOUR_ROUNDS},()=>({order:finalists})),ties:[],picks:[],ballots:[],wins:[]};
 s.later={phase:'final',finalists,finale:f,teams:[],history:[]};
 const send=(type,data,actor)=>apply(s,{type,rev:s.rev,...data},actor?'player':'host',Date.now(),()=>0,actor);
 return {s,f,send,pick:id=>send('betaFinalPick',{id})};
}

for(const override of [false,true])test('BO5 único con '+(override?'selección manual':'voto comunitario'),()=>{
 const {s,f,send,pick}=setup();
 pick('cs2');
 assert.throws(()=>pick('cs2'));
 assert.throws(()=>pick('alias'));
 pick('final-chess');
 assert.throws(()=>pick('final-chess'));
 pick('final-backgammon');
 const vote=id=>send('betaFinalVote',{voteId:f.voteId,ids:[id]},'viewer');
 assert.throws(()=>vote('cs2'));
 assert.throws(()=>send('betaFinalClose',{override:true,ids:['final-chess']}));
 const fourth=finalGames(s,f,true)[0].id;
 if(!override)vote(fourth);
 send('betaFinalClose',override?{override,ids:[fourth]}:{});
 assert.equal(f.picks[3].id,fourth);
 assert.equal(new Set(f.picks.map(g=>finalTitleKey(g.name))).size,5);
 assert.equal(f.started,true);
});
test('Se requieren cinco títulos distintos',()=>{
 const {s,f,pick}=setup();
 s.removedGames=finalGames(s,f,true).slice(4).map(g=>g.id);
 assert.throws(()=>pick('cs2'),/cinco juegos/);
 assert.equal(f.picks.length,0);
});
