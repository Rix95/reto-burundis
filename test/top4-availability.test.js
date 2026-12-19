const test=require('node:test'),assert=require('node:assert/strict');
const fs=require('node:fs'),vm=require('node:vm'),path=require('node:path');
const m=require('../model');
const remaining=['shellshock-live','skribbl-io','serpientes-y-escaleras'];
function secondRound(){
 const s=m.initial(),order=s.players.slice(0,4);
 const groups=['move-or-die','osu','tetris-online','speedrunners','duck-game','overcooked','pummel-party','brawlhalla','meccha-chameleon'];
 const survival=['overthrow','ultimate-chicken-horse','bombparty','trivia-murder-party-2'];
 const salvation=['pico-park','jackbox-spin-the-wheel','pubg','liars-dice'];
 s.groups={rounds:groups.map(gameId=>({gameId,winner:'team0'}))};
 s.later={phase:'final',teams:[],finalists:order,
  history:[...survival,...salvation].map(gameId=>({gameId,stage:survival.includes(gameId)?'survival':'salvation'})),
  finale:{roundTarget:4,rounds:[{id:'towerfall-ascension',name:'TowerFall Ascension',order}],ties:[],picks:[],ballots:[],wins:[]}};
 return s;
}
const ids=s=>m.drawOptions(s,s.later).map(x=>x.game.id);
function action(s,type,now,extra={}){
 m.apply(s,{type,rev:s.rev,...extra},'host',now,()=>0);
}
function spin(s,now){
 action(s,'betaSelectGame',now,{roulette:true});
 return s.later.pendingRound;
}
function rank(s,p){
 action(s,'betaFinalRank',p.revealAt+1,{id:p.gameId,order:s.later.finalists});
}
test('game 2 of 4 keeps every fresh title with three, two, one or zero games left',()=>{
 const s=secondRound();
 for(let n=3;n>=0;n--){
  assert.deepEqual(ids(s),remaining.slice(0,n));
  assert.equal(m.catalogAllocation(s).covered,n);
  assert.equal(m.catalogAllocation(s).needed,3);
  if(n)s.gameRules[remaining[n-1]]={roulette:false};
 }
 assert.throws(()=>spin(s,1000),/Top 4/);
});
test('cancelled reveal stays consumed, remaining titles play, a newly enabled FFA finishes Top 4',()=>{
 const s=secondRound();
 const cancelled=spin(s,1000);
 action(s,'betaCancelGame',cancelled.revealAt+1);
 assert.equal(s.later.finale.rounds.length,1);
 assert.deepEqual(ids(s),remaining.slice(1));
 rank(s,spin(s,100000));assert.deepEqual(ids(s),remaining.slice(2));
 rank(s,spin(s,200000));assert.deepEqual(ids(s),[]);
 action(s,'catalogSave',300000,{gameId:'hidden-in-plain-sight',phases:['top4'],ffa:8,review:false,duel:[],multi:[]});
 assert.deepEqual(ids(s),['hidden-in-plain-sight']);
 rank(s,spin(s,301000));
 assert.equal(s.later.finale.rounds.length,4);
 assert.deepEqual(ids(s),[]);
 assert.equal(m.finalGames(s,s.later.finale,true).length,6);
 assert.equal(new Set(s.later.finale.rounds.map(x=>x.id)).size,4);
});
test('four-player limits, phases, pending verification and keyboard rules remain distinct',()=>{
 const s=secondRound();
 s.gameRules['shellshock-live']={maxPlayers:3};
 s.catalogRules={'skribbl-io':{explicitPhases:true,phases:['groups']},
  'hidden-in-plain-sight':{review:true,phases:['top4'],ffa:8},
  pubg:{phases:['top4'],ffa:8}};
 s.later.history=s.later.history.filter(r=>r.gameId!=='pubg');
 s.gameRules['serpientes-y-escaleras']={controllerOnly:true,maxKeyboard:0};
 assert.deepEqual(ids(s),['serpientes-y-escaleras']);
 s.drawnGames=[{id:'legacy',name:'Serpientes y Escaleras'}];
 assert.deepEqual(ids(s),[]);
});
test('tie uses the tied players only and does not unlock BO5 titles',()=>{
 const s=secondRound(),f=s.later.finale,order=s.later.finalists;
 const reverse=[order[1],order[0],order[2],order[3]];
 f.rounds.push({id:'test-a',order:reverse},{id:'test-b',order},{id:'test-c',order:reverse});
 s.gameRules['shellshock-live']={maxPlayers:2};
 s.gameRules['skribbl-io']={roulette:false};
 s.gameRules['serpientes-y-escaleras']={roulette:false};
 assert.deepEqual(ids(s),['shellshock-live','age-of-empires-ii','quixort','cs2']);
 const p=spin(s,1000);
 assert.deepEqual(p.teams,order.slice(0,2));
 action(s,'betaFinalRank',p.revealAt+1,{id:p.gameId,order:p.teams});
 assert.equal(f.ties.length,1);assert.deepEqual(ids(s),[]);
});
test('Salvación still protects the last four Top 4 games',()=>{
 const s=secondRound();
 s.later={phase:'salvation',teams:[],remaining:s.players.slice(0,8),history:s.later.history.slice(0,-1)};
 s.drawnGames=[{id:'towerfall-ascension',name:'TowerFall Ascension'}];
 s.catalogRules={'hidden-in-plain-sight':{review:false,phases:['top4'],ffa:8},
  'liars-dice':{review:false,phases:['salvation'],explicitPhases:true,ffa:8}};
 assert.deepEqual(ids(s),['liars-dice']);
});
test('only organizers see the shortage and the reasons, while the wheel remains usable',()=>{
 const root=path.join(__dirname,'..'),html=fs.readFileSync(path.join(root,'index.html'),'utf8');
 const model=fs.readFileSync(path.join(root,'model.js'),'utf8').trim();
 assert(html.includes(model));
 const section=(a,b)=>html.slice(html.indexOf(a),html.indexOf(b,html.indexOf(a)));
 const ctx=vm.createContext({esc:s=>s.replaceAll('<','&lt;'),wheelMarkup:ids=>ids.join(',')});
 vm.runInContext([model,section('function drawPanel(','function paintLaterTiming('),section('function topFourDrawPanel(','function renderLater(')].join('\n'),ctx);
 const s=secondRound(),panel=(host=true)=>ctx.topFourDrawPanel(s,s.later,host,4,3);
 assert.doesNotMatch(panel(),/Falta habilitar|excluidos/);
 s.gameRules['shellshock-live']={roulette:false};
 s.customCatalog=[{id:'x',name:'<img>',phases:[],duel:[],ffa:0,review:true}];
 assert.match(panel(),/Falta habilitar 1 juego/);assert.match(panel(),/Girar ruleta/);
 assert.match(panel(),/Fuera de la ruleta/);assert.match(panel(),/Hidden in Plain Sight/);
 assert.match(panel(),/&lt;img>/);assert.doesNotMatch(panel(false),/excluidos|Hidden in Plain Sight|Girar ruleta/);
 s.drawnGames=remaining.map(id=>({id}));
 assert.doesNotMatch(panel(),/Girar ruleta|revisa las reservas/);
 assert.match(panel(),/Falta habilitar 3 juegos/);
 assert.match(panel(false),/Esperando que el organizador/);
});

function playoff(count=2){
 const s=secondRound(),f=s.later.finale,[a,b,c,d]=s.later.finalists;
 const reversed={2:[a,c,b,d],3:[c,b,a,d],4:[d,c,b,a]}[count];
 f.rounds.push({id:'test-2',order:reversed},{id:'test-3',order:[a,b,c,d]},{id:'test-4',order:reversed});
 return s;
}
test('CS2 alone covers a two-player playoff and settles the second finalist',()=>{
 const s=playoff(),t=s.later,[first,left,right]=t.finalists;
 for(const id of ids(s))if(id!=='cs2')s.gameRules[id]={roulette:false};
 s.gameRules.cs2={controllerOnly:true,maxPlayers:2};
 assert.deepEqual(ids(s),['cs2']);
 assert.equal(m.catalogAllocation(s).assigned.cs2,'top4');
 const p=spin(s,1000);
 assert.equal(p.gameId,'cs2');
 assert.equal(p.mode,'duel');
 assert.equal(p.format,'1 vs 1');
 assert.equal(p.size,1);
 assert.deepEqual(p.teams,[left,right]);
 action(s,'betaFinalRank',p.revealAt+1,{id:p.gameId,order:[right,left]});
 assert.deepEqual(t.finale.ties[0].order,[right,left]);
 assert.deepEqual(t.presentation.scenes.at(-1).groups.map(g=>g.members[0]),[first,right]);
 assert.deepEqual(ids(s),[]);
 assert.equal(m.finalGames(s,t.finale,true).length,6);
});
test('two-team modes join FFA only for two tied players, with one sector per game',()=>{
 const s=playoff(),t=s.later;
 action(s,'catalogSave',1000,{gameId:'cs2',phases:['groups'],duel:[2,3,4],ffa:0,multi:[],review:false});
 const options=m.drawOptions(s,t);
 assert.equal(new Set(ids(s)).size,options.length);
 for(const id of ['cs2','quixort','shellshock-live','age-of-empires-ii']){
  const option=options.find(x=>x.game.id===id);
  assert.deepEqual(option.formats.map(x=>x.mode),['duel']);
 }
 assert.deepEqual(options.find(x=>x.game.id==='skribbl-io').formats.map(x=>x.mode),['ffa']);
 assert(!ids(s).some(id=>id.startsWith('final-')));
 for(const state of [secondRound(),playoff(3),playoff(4)]){
  assert.deepEqual(ids(state),remaining);
  assert(m.drawOptions(state,state.later).every(x=>x.formats.every(f=>f.mode==='ffa')));
 }
});
test('two-player playoffs honor drawn games, phase reservations and review flags',()=>{
 const s=playoff();
 s.drawnGames=[{id:'old-id',name:'Counter-Strike 2'}];
 s.catalogRules={'age-of-empires-ii':{reserve:'groups'},quixort:{review:true}};
 s.gameRules['shellshock-live']={roulette:false};
 assert.deepEqual(ids(s),['skribbl-io','serpientes-y-escaleras']);
 s.drawnGames=[];
 action(s,'catalogSave',1000,{gameId:'cs2',phases:['top4'],duel:[1],ffa:0,multi:[],review:false});
 assert(ids(s).includes('cs2'));
 const p=spin(s,2000);
 action(s,'betaCancelGame',p.revealAt+1);
 assert(!ids(s).includes(p.gameId));
});
