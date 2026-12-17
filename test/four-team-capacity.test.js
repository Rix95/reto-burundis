const test=require('node:test'),assert=require('node:assert/strict'),m=require('../model');
const teams=[0,1,2,3],id='overthrow';
function fixture(){
 const s=m.initial(),players=m.activePlayers(s);s.started=true;s.captains=players.slice(0,4);s.picks=players.slice(4).map((name,i)=>({name,team:i%4}));
 s.lifeMode='fixed';s.appearanceLimit=4;s.groups={players:Object.fromEntries(players.map(n=>[n,{eliminated:false}])),rounds:[],eliminatedTeams:[],nextRoundId:1,schedule:[{mode:'ffa',teams}],matchTarget:1};
 s.catalogRules={[id]:{phases:['groups'],explicitPhases:true,review:false,duel:[],ffa:4,multi:[{teams:4,size:2}]}};
 s.gameRules={[id]:{roulette:true,maxPlayers:8,maxKeyboard:16,maxKeyboardPerTeam:16}};return s;
}
function act(s,type,extra={},now=10000,role='host',rng=()=>0){return m.apply(s,{type,rev:s.rev,...extra},role,now,rng);}
function draw(s){const pool=m.roulettePool(s),i=pool.findIndex(g=>g.id===id);assert(i>=0);act(s,'groupRoulette',{},1000,'host',max=>i<max?i:0);return s.groups.rounds.at(-1);}
test('enabled 2v2v2v2 with an eight-player maximum draws two per team',()=>{
 const s=fixture();assert.equal(m.gameRule(s,id).maxPlayers,8);assert.deepEqual(m.groupSizes(s,teams,m.gameById(id,s)),[1,2]);
 m.upgradeState(s);assert.equal(s.gameRules[id].maxPlayers,8);
 const r=draw(s);assert.equal(r.size,2);assert.equal(r.mode,'multi');assert.equal(r.requirements.maxPlayers,8);
});
test('catalog save preserves a hard maximum and permits automatic capacity when explicitly cleared',()=>{
 const s=fixture();delete s.catalogRules[id];
 act(s,'catalogSave',{gameId:id,phases:['groups'],duel:[],multi:[{teams:4,size:2}],ffa:4,review:false,roulette:true,maxPlayers:4,maxKeyboard:16,maxKeyboardPerTeam:16,controllerOnly:false});
 assert.equal(s.gameRules[id].maxPlayers,4);assert.deepEqual(m.groupSizes(s,teams,m.gameById(id,s)),[1]);
 act(s,'catalogSave',{gameId:id,phases:['groups'],duel:[],multi:[{teams:4,size:2}],ffa:4,review:false,roulette:true,maxPlayers:null,maxKeyboard:16,maxKeyboardPerTeam:16,controllerOnly:false});
 assert.equal(s.gameRules[id].maxPlayers,null);assert.equal(m.gameRule(s,id).maxPlayers,8);assert.equal(draw(s).size,2);
});
test('one short team does not force the other three to one; manual and timeout respect each cap',()=>{
 const s=fixture();for(const n of m.teamMembers(s,0).slice(1))s.groups.players[n].eliminated=true;
 assert.deepEqual(m.groupSquadCaps(s,teams,m.gameRule(s,id)),[1,2,2,2]);const r=draw(s);
 assert.equal(r.size,2);assert.equal(r.mode,'multi');assert.deepEqual(teams.map(i=>m.groupLineupCap(s,r,i)),[1,2,2,2]);
 assert.throws(()=>act(s,'groupLineup',{id:r.id,team:0,names:m.teamMembers(s,0).slice(0,2)}));
 act(s,'groupLineup',{id:r.id,team:1,names:m.teamMembers(s,1).slice(0,2)});
 act(s,'groupLineup',{id:r.id,team:2,names:m.teamMembers(s,2).slice(0,1)}); // captains may send fewer
 m.expireLineups(s,r.lineupDeadline,()=>0);assert(r.locked);assert.deepEqual(r.lineups.map(x=>x.length),[1,2,1,2]);
});
test('controls and reserved appearances can still legitimately cap all teams at one',()=>{
 const s=fixture();s.gameRules[id].maxKeyboard=4;assert.deepEqual(m.groupSquadCaps(s,teams,m.gameRule(s,id)),[1,1,1,1]);assert.equal(draw(s).size,1);
 const t=fixture();t.appearanceLimit=1;t.groups.schedule.push({mode:'ffa',teams});for(const i of teams)for(const n of m.teamMembers(t,i).slice(2))t.groups.players[n].eliminated=true;
 assert.deepEqual(m.groupSquadCaps(t,teams,m.gameRule(t,id)),[1,1,1,1]);assert.equal(draw(t).size,1);
});
test('host can expand an unlocked legacy one-person draw without losing selected players or drawing again',()=>{
 const s=fixture(),r=draw(s);r.size=1;r.mode='ffa';r.requirements.maxPlayers=4;
 const first=m.teamMembers(s,0)[0];act(s,'groupLineup',{id:r.id,team:0,names:[first]});
 assert.deepEqual(m.groupResizeOptions(s,r,10000),[1,2]);const deadline=r.lineupDeadline;
 assert.throws(()=>act(s,'groupRound',{index:0,id:r.id,title:r.title,winner:'pending',size:2},11000,'0'));
 act(s,'groupRound',{index:0,id:r.id,title:r.title,winner:'pending',size:2},11000);
 assert.equal(r.size,2);assert.equal(r.mode,'multi');assert.equal(r.requirements.maxPlayers,8);assert.deepEqual(r.lineups[0],[first]);assert.equal(r.lineupDeadline,11000+m.LINEUP_MS);assert.notEqual(r.lineupDeadline,deadline);
 act(s,'groupLineup',{id:r.id,team:0,names:m.teamMembers(s,0).slice(0,2)},12000);
 m.expireLineups(s,r.lineupDeadline,()=>0);assert(r.locked);assert.deepEqual(m.groupResizeOptions(s,r,r.lineupDeadline+1),[]);assert.throws(()=>act(s,'groupRound',{index:0,id:r.id,title:r.title,winner:'pending',size:1},r.lineupDeadline+1));
});
test('PUBG retains its explicit max-player cap; a pure FFA hard max is not silently raised',()=>{
 const s=fixture();s.gameRules.pubg={maxPlayers:8,maxKeyboard:16,maxKeyboardPerTeam:16};assert.equal(m.gameRule(s,'pubg').maxPlayers,8);
 s.catalogRules[id].multi=[];s.catalogRules[id].ffa=8;s.gameRules[id].maxPlayers=4;assert.equal(m.gameRule(s,id).maxPlayers,4);assert.deepEqual(m.groupSizes(s,teams,m.gameById(id,s)),[1]);
});

test('Overthrow cannot draw 4x3 with maximum 8 even if enabled; disabled 4x2 cannot be inferred',()=>{
 const s=fixture();s.catalogRules[id].multi.push({teams:4,size:3});m.upgradeState(s);
 assert.equal(s.gameRules[id].maxPlayers,8);assert.deepEqual(m.groupSizes(s,teams,m.gameById(id,s)),[1,2]);
 const r=draw(s);assert.equal(r.size,2);assert.equal(r.mode,'multi');assert.equal(r.requirements.maxPlayers,8);
 const t=fixture();t.catalogRules[id].multi=[{teams:4,size:3}];assert.deepEqual(m.groupSizes(t,teams,m.gameById(id,t)),[1]);
 t.catalogRules[id].ffa=0;assert.deepEqual(m.groupSizes(t,teams,m.gameById(id,t)),[]);
});
test('legacy gameRule updates and manual rounds cannot bypass an explicit total',()=>{
 const s=fixture();s.catalogRules[id].multi.push({teams:4,size:3});
 act(s,'gameRule',{gameId:id,roulette:true,once:true,maxPlayers:8});assert.equal(m.gameRule(s,id).maxPlayers,8);
 assert.throws(()=>act(s,'groupRound',{gameId:id,winner:'pending',size:3}),/Formato fuera del cupo/);
});
