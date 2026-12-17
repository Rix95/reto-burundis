const test=require('node:test'),assert=require('node:assert/strict');const {initial,apply,catalogGames,transitionUntil,transitionStatus,betaPresentationFrame}=require('../model');
const rng=()=>0;
function action(s,type,extra={},role='host',actor=null,now=100000){return apply(s,{type,rev:s.rev,...extra},role,now,rng,actor);}
function setup(){const s=initial();s.later={phase:'final',teams:[],history:[],finalists:['Rix','THT','Sailant','Joker'],finale:{roundTarget:4,rounds:[0,1,2,3].map(i=>({id:'top-'+i,order:['Rix','THT','Sailant','Joker']})),ties:[],picks:[],ballots:[],wins:[],started:false}};return s;}
function pick(s){const games=catalogGames(s).filter(g=>g.phases.includes('final'));for(let i=0;i<3;i++)action(s,'betaFinalPick',{id:games[i].id});action(s,'betaFinalVote',{ids:[games[3].id],voteId:s.later.finale.voteId},'viewer','Joker');action(s,'betaFinalClose');return games;}
test('dedicated final games do not enter other phases',()=>{const s=setup();const games=catalogGames(s).filter(g=>g.phases.includes('final'));assert.equal(games.length,6);assert.ok(games.every(g=>g.phases.length===1&&g.duel[0]===1&&g.ffa===0&&!g.review));});
test('BO5 auto reveals every game, match point, showdown and champion',()=>{const s=setup();pick(s);const t=s.later;let now=100000;assert.equal(t.presentation.scenes[0].kind,'qualify');assert.equal(t.presentation.scenes[1].kind,'finalRandom');assert.equal(t.presentation.scenes[1].title,'EL RETO BURUNDIS HA HABLADO');assert.equal(t.presentation.scenes[2].kind,'finalClash');assert.equal(t.finale.started,true);for(const winner of ['Rix','Rix','THT','THT','Rix']){assert.equal(transitionStatus(t,now),'running');assert.throws(()=>action(s,'betaFinalWin',{winner},'host',null,now+1));const end=transitionUntil(t);assert.equal(transitionStatus(t,end),null);assert.throws(()=>action(s,'betaFinalWin',{winner},'viewer',winner,end));now=end;action(s,'betaFinalWin',{winner},'host',null,now);const kinds=t.presentation.scenes.map(x=>x.kind);assert.equal(t.presentation.scenes[0].ms,8000);if(t.finale.wins.length===2)assert.ok(kinds.includes('finalPoint'));if(t.finale.wins.length===4){assert.deepEqual(kinds,['win','finalBlack','finalText','finalText','finalText','finalShowdown','finalClash']);assert.equal(betaPresentationFrame(t.presentation,now+8000).scene.kind,'finalBlack');assert.equal(betaPresentationFrame(t.presentation,now+11000).scene.kind,'finalText');assert.equal(betaPresentationFrame(t.presentation,now+17000).scene.kind,'finalShowdown');}if(!t.finale.champion){assert.equal(kinds.at(-1),'finalClash');assert.equal(t.finale.started,true);}else assert.equal(kinds.at(-1),'champion');}assert.equal(t.finale.champion,'Rix');assert.deepEqual(s.champions[0].score,[3,2]);assert.throws(()=>action(s,'betaFinalStart'));assert.equal(transitionStatus(t,transitionUntil(t)),null);});
test('auto cinematics remain host-skippable and replayable without changing scores',()=>{const s=setup();pick(s);const t=s.later,old=t.presentation.id;assert.throws(()=>action(s,'betaCinemaReplay',{},'viewer'));action(s,'betaCinemaReplay',{},'host',null,200000);assert.notEqual(t.presentation.id,old);assert.equal(t.presentation.at,200000);action(s,'betaCinemaSkip',{},'host',null,210000);assert.equal(transitionStatus(t,210000),null);assert.equal(t.finale.wins.length,0);action(s,'betaCinemaReplay',{},'host',null,211000);assert.equal(transitionStatus(t,211000),'running');assert.equal(t.finale.wins.length,0);});

test('six confirmed titles are exclusive to BO5',()=>{const s=initial(),games=catalogGames(s).filter(g=>g.phases.includes('final'));assert.equal(games.length,6);assert.deepEqual(games.map(g=>g.name),['Ajedrez','Backgammon','Damas inglesas','Damas chinas','Super Smash Bros. Melee','Mortal Kombat']);for(const g of games){assert.deepEqual(g.phases,['final']);assert.deepEqual(g.duel,[1]);assert.equal(g.ffa,0);assert.equal(g.review,false);}const board=games[0];s.customCatalog=[{...board,id:'custom-existing'}];assert.equal(catalogGames(s).filter(g=>g.name==='Ajedrez').length,1);assert.equal(catalogGames(s).find(g=>g.name==='Ajedrez').id,'custom-existing');});

test('legacy board catalog entries retain their IDs and cannot enter other phases',()=>{const s=initial();s.customCatalog=[{id:'legacy-board',name:'Backgamon',phases:['groups','survival'],duel:[2],ffa:8,size:2,review:true}];s.catalogRules={'legacy-board':{phases:['groups'],duel:[3],ffa:16,reserve:'groups'}};const games=catalogGames(s),boards=games.filter(g=>['Backgamon','Backgammon'].includes(g.name));assert.equal(boards.length,1);assert.equal(boards[0].id,'legacy-board');assert.deepEqual(boards[0].phases,['final']);assert.deepEqual(boards[0].duel,[1]);assert.equal(boards[0].ffa,0);assert.equal(boards[0].reserve,null);});

test('two finalist picks, one runner-up pick, one community winner and one fair random game',()=>{
 const s=setup(),games=catalogGames(s).filter(g=>g.phases.includes('final')),f=s.later.finale;
 assert.throws(()=>action(s,'betaFinalPick',{id:games[0].id},'viewer','THT'));
 action(s,'betaFinalPick',{id:games[0].id},'viewer','Rix');assert.throws(()=>action(s,'betaFinalPick',{id:games[0].id},'viewer','Rix'));
 action(s,'betaFinalPick',{id:games[1].id},'viewer','Rix');assert.throws(()=>action(s,'betaFinalPick',{id:games[2].id},'viewer','Rix'));
 action(s,'betaFinalPick',{id:games[2].id},'viewer','THT');assert.equal(f.voteFormat,'single-random-v1');
 const vote=(id,actor)=>action(s,'betaFinalVote',{ids:[id],voteId:f.voteId},'viewer',actor);
 vote('final-smash-melee','Joker');vote('final-smash-melee','Sailant');vote('final-mortal-kombat','community-one');
 const sizes=[];apply(s,{type:'betaFinalClose',rev:s.rev},'host',100000,max=>{sizes.push(max);return max-1;});
 assert.deepEqual(sizes,[2]);assert.equal(f.picks.length,5);assert.equal(new Set(f.picks.map(p=>p.id)).size,5);assert.deepEqual(f.picks.map(p=>p.owner),['Rix','Rix','THT','Comunidad','Sorteo Burundis']);
 assert.deepEqual(f.voteResult.ids,['final-smash-melee']);assert.equal(f.voteResult.randomId,'final-mortal-kombat');
 assert(!f.picks.some(g=>g.id==='final-chinese-checkers'));assert.deepEqual(s.later.presentation.scenes.map(x=>x.kind),['qualify','finalRandom','finalClash']);
});
test('ties for the community game use RNG and the final draw excludes already chosen games',()=>{
 const s=setup(),games=catalogGames(s).filter(g=>g.phases.includes('final')),f=s.later.finale;
 for(let i=0;i<3;i++)action(s,'betaFinalPick',{id:games[i].id});
 for(let i=3;i<5;i++)action(s,'betaFinalVote',{ids:[games[i].id],voteId:f.voteId},'viewer','community-'+i);
 const calls=[];apply(s,{type:'betaFinalClose',rev:s.rev},'host',100000,max=>{calls.push(max);return max-1;});
 assert.deepEqual(calls,[2,2]);assert.equal(f.picks[3].id,games[4].id);assert.equal(f.picks[4].id,games[5].id);assert.equal(new Set(f.picks.map(p=>p.id)).size,5);
});
test('legacy Smash aliases and Mortal Kombat preserve their custom IDs without adding duplicate titles',()=>{const s=initial();s.customCatalog=[{id:'old-smash',name:'Smash Bros Melee',phases:['groups'],size:2,duel:[2],ffa:4},{id:'old-mk',name:'Mortal Kombat',phases:['survival'],size:2,duel:[2],ffa:4}];const games=catalogGames(s);assert.equal(games.filter(g=>g.phases.includes('final')).length,6);for(const id of ['old-smash','old-mk']){const g=games.find(g=>g.id===id);assert.deepEqual(g.phases,['final']);assert.deepEqual(g.duel,[1]);assert.equal(g.ffa,0);}assert(!games.some(g=>['final-smash-melee','final-mortal-kombat'].includes(g.id)));});

function duplicateTitle(id,name){return {id,name,phases:['final'],duel:[1],ffa:0,size:1,review:false,explicitPhases:true};}
test('legacy duplicate IDs and equivalent names cannot be selected twice, voted for or drawn',()=>{
 const s=setup(),f=s.later.finale,{finalGames,finalTitleKey}=require('../model');
 s.customCatalog=[duplicateTitle('old-smash','Smash Bros Melee'),duplicateTitle('new-smash','SUPER SMASH BROS. MELEE'),duplicateTitle('chess-copy','Chess'),duplicateTitle('mk-copy','Mortal Kombat'),duplicateTitle('mk-copy-2','MORTAL-KOMBAT')];
 const available=()=>finalGames(s,f,true);
 assert.equal(available().length,6);
 const smash=available().find(g=>finalTitleKey(g.name)==='super smash bros. melee');
 action(s,'betaFinalPick',{id:smash.id},'viewer','Rix');
 assert.throws(()=>action(s,'betaFinalPick',{id:'new-smash'},'viewer','Rix'));
 action(s,'betaFinalPick',{id:'final-chess'},'viewer','Rix');
 assert.throws(()=>action(s,'betaFinalPick',{id:'chess-copy'},'viewer','THT'));
 action(s,'betaFinalPick',{id:'final-backgammon'},'viewer','THT');
 assert.throws(()=>action(s,'betaFinalVote',{ids:['chess-copy'],voteId:f.voteId},'viewer','Joker'));
 assert.throws(()=>action(s,'betaFinalClose',{override:true,ids:['new-smash']}));
 const mk=available().find(g=>finalTitleKey(g.name)==='mortal kombat');
 action(s,'betaFinalVote',{ids:[mk.id],voteId:f.voteId},'viewer','Joker');
 const sizes=[];apply(s,{type:'betaFinalClose',rev:s.rev},'host',100000,n=>{sizes.push(n);return n-1;});
 assert.deepEqual(sizes,[2]);assert.equal(new Set(f.picks.map(g=>finalTitleKey(g.name))).size,5);
 assert.notEqual(finalTitleKey(f.picks[4].name),finalTitleKey(mk.name));
});
test('five entries are not sufficient when fewer than five unique titles are enabled',()=>{
 const s=setup(),{finalGames}=require('../model');s.removedGames=['final-smash-melee','final-mortal-kombat'];s.customCatalog=[duplicateTitle('legacy-chess-copy','Chess')];
 assert.equal(catalogGames(s).filter(g=>g.phases.includes('final')).length,5);assert.equal(finalGames(s,s.later.finale,true).length,4);
 assert.throws(()=>action(s,'betaFinalPick',{id:'final-chess'}),/cinco juegos distintos/);
 assert.throws(()=>action(s,'catalogAdd',{name:'CHESS',finalOnly:true}),/repetido/);
 action(s,'catalogAdd',{name:'Unique duel',finalOnly:true});action(s,'betaFinalPick',{id:'final-chess'});
});
test('migration repairs a duplicate in an unfinished finalist draft without changing completed finals',()=>{
 const s=setup(),{upgradeState}=require('../model'),f=s.later.finale;
 f.picks=[{id:'final-chess',name:'Ajedrez',owner:'Rix'},{id:'duplicate',name:'Chess',owner:'Rix'},{id:'final-backgammon',name:'Backgammon',owner:'THT'}];f.ballots=[{actor:'Joker',ids:['final-smash-melee']}];f.voteId=10;
 assert(upgradeState(s));assert.deepEqual(f.picks.map(x=>x.id),['final-chess']);assert.equal(f.voteId,undefined);assert.deepEqual(f.ballots,[]);
 action(s,'betaFinalPick',{id:'final-backgammon'},'viewer','Rix');
 action(s,'betaFinalPick',{id:'final-english-checkers'},'viewer','THT');
 assert.equal(f.picks.length,3);
 const t=setup();t.later.finale.picks=[...f.picks,{id:'final-chess',name:'Ajedrez',owner:'Comunidad'},{id:'final-mortal-kombat',name:'Mortal Kombat',owner:'Comunidad'}];t.later.finale.started=true;t.later.finale.wins=['Rix'];const prior=JSON.stringify(t.later.finale);upgradeState(t);assert.equal(JSON.stringify(t.later.finale),prior);
});
