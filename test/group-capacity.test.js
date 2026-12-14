const assert=require('node:assert/strict');
const m=require('../model');
for(const id of ['pubg','tetris-online']){
 const s=m.initial(),players=m.activePlayers(s);
 s.catalogVersion=2;
 s.catalogRules={[id]:{phases:['groups'],review:false,duel:[],ffa:id==='pubg'?16:8,multi:[1,2,3,4].map(size=>({teams:4,size}))}};
 s.gameRules={[id]:{roulette:true,maxPlayers:16,maxKeyboard:16,maxKeyboardPerTeam:16}};
 m.upgradeState(s);
 s.started=true;s.captains=players.slice(0,4);s.picks=players.slice(4).map((name,i)=>({name,team:i%4}));
 const teams=[0,1,2,3];
 s.groups={players:Object.fromEntries(players.map(n=>[n,{eliminated:false}])),eliminatedTeams:[],rounds:[],schedule:[{mode:'duel',teams:[0,1]}],nextRoundId:1};
 const game=m.gameById(id,s);
 assert.deepEqual(m.groupSizes(s,[0,1],game),id==='pubg'?[]:[2,3,4]);
 s.groups.schedule=[{mode:'ffa',teams}];
 assert.deepEqual(m.groupSizes(s,teams,game),[1,2,3,4]);
 const index=m.roulettePool(s).findIndex(g=>g.id===id);
 assert(index>=0);
 const choices=[index,0];
 m.apply(s,{type:'groupRoulette',teams,rev:s.rev},'host',100,()=>choices.shift()??0);
 const r=s.groups.rounds[0];
 assert.equal(r.size,4);
 if(id==='tetris-online')assert.equal(r.mode,'multi');
 if(id==='pubg')continue;
 s.catalogRules[id].duel=[2];m.upgradeState(s);
 assert.deepEqual(m.gameById(id,s).duel,[2]);
}
for(const count of [5,6,7,8,9]){
 const s=m.initial(),g=m.gameById('pubg',s);
 const t=s.later={phase:'salvation',remaining:s.players.slice(0,count),history:[],short:false};
 const allowed= count>=6&&count<=8;
 assert.equal(m.drawOptions(s,t).some(x=>x.game.id==='pubg'),allowed);
 assert.equal(m.reserveFits(s,g,{phase:'salvation',teams:count,mode:'ffa',size:1}),allowed);
 for(const phase of ['survival','shortPairs','alliances','top4','final'])assert(!m.catalogPhase(g,phase));
 s.groups={rounds:[{gameId:'pubg',title:'PUBG'}]};
 assert(!m.drawOptions(s,t).some(x=>x.game.id==='pubg'));
}
