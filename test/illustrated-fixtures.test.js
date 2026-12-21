const test=require('node:test'),assert=require('node:assert/strict');
const vm=require('node:vm'),fs=require('node:fs'),path=require('node:path');
const dir=path.join(__dirname,'..'),html=fs.readFileSync(path.join(dir,'index.html'),'utf8');
const model=require('../model');
function part(a,b){
 const start=html.indexOf(a),end=html.indexOf(b,start);
 assert(start>=0&&end>start,a);
 return html.slice(start,end);
}
function arena(){
 const state=model.initial(),players=model.activePlayers(state);
 state.started=true;state.captains=players.slice(0,4);
 state.picks=players.slice(4).map((name,i)=>({name,team:i%4}));
 delete state.groups;model.upgradeState(state);
 // The second lane spun first. The schedule and round indices must stay in sync.
 state.groups.schedule.splice(0,2,{teams:[2,3],mode:'duel',lane:2,day:1},{teams:[0,1],mode:'duel',lane:1,day:1});
 const ctx=vm.createContext({state,role:'viewer',teamArtworkAvailable:true,groupTab:'fixtures',serverNow:()=>1000,
  serverOffset:0,formatClock:String,controllerTag:()=>'',esc:String});
 vm.runInContext([
  fs.readFileSync(path.join(dir,'model.js'),'utf8'),
  part('const portraits=','const $=id=>'),part('const avatar=n=>','let teamArtworkAvailable='),
  part('const formatSize=','function applyTeamTheme('),part('function roundLabels(','function balancedLifeLabel('),
  part('function arenaLayout(','let roundAnnouncementKey='),part('function dayPanel(','function paintLaneWheels('),
  part('function schedulePanel(','function updateSpotlightLock('),part('const picturedGames=','const WHEEL_COLORS='),
  part('function lineupClockMarkup(','function openLineup('),part('const rbColors=','let rbSceneKey=')
 ].join('\n'),ctx);
 return ctx;
}
function round(teams,id=1){
 return {id,teams,gameId:'duck-game',title:'Duck Game',winner:'pending',size:4,mode:'duel',lineups:[[],[],[],[]],locked:false,lineupDeadline:125000};
}
test('both lanes show the correct crests before a draw and mark only the captain’s own team',()=>{
 const ctx=arena(),s=ctx.state;
 ctx.role='2';
 const day=ctx.dayPanel(model.currentDay(s),false),lanes=day.split('<section class="lane-card').slice(1);
 assert.equal(lanes.length,2);
 assert.match(lanes[0],/Cruce 1[\s\S]*sailant.webp[\s\S]*rix.webp/);
 assert.doesNotMatch(lanes[0],/fx-mine|data-lane-spin|Tu equipo/);
 assert.match(lanes[1],/fx-mine[\s\S]*tht.webp[\s\S]*Tu equipo[\s\S]*tatch.webp[\s\S]*data-lane-spin="2"/);
 assert.equal((day.match(/>VS</g)||[]).length,2);
 assert.equal((ctx.schedulePanel().match(/aria-current="step"/g)||[]).length,2);
 ctx.teamArtworkAvailable=false;
 assert.match(ctx.fixtureBoard([0,1]),/teams\/scales.svg[\s\S]*teams\/crown.svg/);
});
test('one game can be live while its neighbor accepts replies, without mixing players or actions',()=>{
 const ctx=arena(),s=ctx.state,live=round([2,3]),open=round([0,1],2);
 live.locked=true;live.lineups[2]=['THT'];live.lineups[3]=['Tatch','Xibalba'];
 open.lineups[0]=['Sailant'];open.lineups[1]=['Rix','Exait'];open.lineupReply=0;
 s.groups.rounds=[live,open];ctx.role='0';
 const lanes=ctx.dayPanel(model.currentDay(s),false).split('<section class="lane-card').slice(1);
 assert.match(lanes[0],/data-round="1"[\s\S]*alt="Sailant"[\s\S]*data-keep-lineup="2"[\s\S]*alt="Rix"/);
 assert.match(lanes[1],/data-round="0"[\s\S]*1 vs 2[\s\S]*alt="THT"[\s\S]*alt="Xibalba"/);
 assert.doesNotMatch(lanes[1],/Sailant|data-keep-lineup/);
 assert.equal((lanes[1].match(/class="game-artwork"/g)||[]).length,1);
 assert.match(ctx.dayPanel(model.currentDay(s),true),/data-winner[\s\S]*Concluir ronda/);
 live.winner='green';
 assert.match(ctx.schedulePanel(),/J1 · Cruce 2[\s\S]*🏆 THT/);
 const result=ctx.roundCard(live,0,true);
 assert.match(result,/fx-side won[\s\S]*tht.webp/);assert.doesNotMatch(result,/data-lineup=|arena animada/);
});
test('a four-way FFA shows all four teams and a single winner without pairing them',()=>{
 const ctx=arena(),s=ctx.state,r=round([0,1,2,3]);
 s.groups.schedule=[{teams:r.teams,mode:'ffa'}];
 assert.match(ctx.groupSpotlight(false),/fx-many/);
 Object.assign(r,{mode:'ffa',locked:true,winner:'red',lineups:s.captains.map(n=>[n])});
 s.groups.rounds=[r];
 const card=ctx.roundCard(r,0,false);
 assert.equal((card.match(/data-fixture-team=/g)||[]).length,4);
 assert.equal((card.match(/fx-side won/g)||[]).length,1);
 assert.match(card,/FFA individual[\s\S]*🏆 Rix · \+2|🏆 Rix · \+2[\s\S]*FFA individual/);
 assert.doesNotMatch(card,/fx-versus/);
});
test('alliance bracket and history show the players in each pair, including sudden death',()=>{
 const ctx=arena(),t={phase:'alliances',pairs:[['Rix','Joker'],['THT','Exait'],['Futter','Siner']],
  history:[],bracket:{schedule:[[1,0],[1,2],[2,0]],step:0,direct:null,cycle:1,annulled:[]}};
 const first=ctx.rbBracket(t);
 assert.match(first,/Partida 1 · Ahora[\s\S]*alt="THT"[\s\S]*Exait[\s\S]*>VS<[\s\S]*alt="Rix"/);
 assert.match(first,/Muerte súbita[\s\S]*Por definir/);
 t.bracket.direct=1;
 const last=ctx.rbBracket(t).split('Muerte súbita · Ahora')[1];
 assert.match(last,/Rix \+ Joker[\s\S]*Futter \+ Siner/);assert(!last.includes('alt="THT"'));
 t.history.push({stage:'alliances',label:'Ronda',cycle:1,teams:[1,0],winner:1,game:'Duck Game'});
 assert.match(ctx.rbHistory(t),/THT \+ Exait[\s\S]*>VS<[\s\S]*Rix \+ Joker/);
});
