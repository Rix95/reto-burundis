const test=require('node:test'),assert=require('node:assert/strict'),m=require('../model');
const now=1000,rng=()=>0;
function groups(){
 const s=m.initial(),players=m.activePlayers(s);s.started=true;s.captains=players.slice(0,4);s.picks=players.slice(4).map((name,i)=>({name,team:i%4}));
 s.lifeMode='fixed';s.appearanceLimit=4;s.catalogReserve={survival:0,pairs:0};
 s.customCatalog=Array.from({length:10},(_,i)=>({id:'fixture-'+i,name:'Group fixture '+i,phases:['groups'],explicitPhases:true,duel:[1,2,3,4],ffa:16,size:4}));
 const teams=[0,1,2,3];s.groups={players:Object.fromEntries(players.map(n=>[n,{eliminated:false}])),rounds:[],eliminatedTeams:[],nextRoundId:1,schedule:[{teams:[0,1],mode:'duel',lane:1,day:1},{teams:[2,3],mode:'duel',lane:2,day:1},{teams,mode:'ffa'}],matchTarget:3};
 return s;
}
function act(s,type,extra={},role='host',actor=null,at=now){return m.apply(s,{type,rev:s.rev,...extra},role,at,rng,actor);}
test('captains spin only their own lane; different lanes accept simultaneous requests with the same revision',()=>{
 const s=groups(),rev=s.rev;
 assert(m.canSpinGroup(s,'0',[0,1]));assert(!m.canSpinGroup(s,'0',[2,3]));assert(!m.canSpinGroup(s,'viewer',[0,1]));
 for(const [role,props] of [['viewer',{day:1,lane:1}],['2',{day:1,lane:1}],['0',{day:1,lane:1,teams:[0,2]}],['0',{day:1,lane:1,mode:'ffa'}]]){
  const before=JSON.stringify(s);assert.throws(()=>act(s,'groupRoulette',props,role));assert.equal(JSON.stringify(s),before);
 }
 act(s,'groupRoulette',{day:1,lane:1,rev},'0');
 const first=structuredClone(s.groups.rounds[0]);assert.throws(()=>act(s,'groupRoulette',{day:1,lane:1,rev},'1'));assert.throws(()=>act(s,'groupRoulette',{day:1,lane:2,rev},'0'));
 act(s,'groupRoulette',{day:1,lane:2,rev},'2');
 assert.deepEqual(s.groups.rounds[0],first);assert.equal(s.groups.rounds.length,2);assert.notEqual(s.groups.rounds[0].gameId,s.groups.rounds[1].gameId);
 assert.throws(()=>act(s,'groupRoulette',{day:1,lane:2},'3'));
 assert.throws(()=>act(s,'groupRound',{index:0,id:first.id,title:first.title,winner:'blue'},'0'));
 assert.throws(()=>act(s,'removeRound',{index:1,id:s.groups.rounds[1].id},'2'));
});
test('all participating captains can start a scheduled four-team FFA without choosing its modality',()=>{
 const s=groups();s.groups.schedule=[{teams:[0,1,2,3],mode:'ffa'}];s.groups.matchTarget=1;
 assert.throws(()=>act(s,'groupRoulette',{teams:[0,1]},'0'));
 assert.throws(()=>act(s,'groupRoulette',{mode:'ffa'},'0'));
 act(s,'groupRoulette',{},'3');const p=s.groups.rounds[0];assert.deepEqual(p.teams,[0,1,2,3]);assert(['ffa','multi'].includes(p.mode));
 assert.throws(()=>act(s,'groupRoulette',{},'1'));
});
test('unscheduled groups permit the default all-active-team draw, but only the host can choose opponents',()=>{
 const s=groups();delete s.groups.schedule;s.groups.matchTarget=null;s.groups.eliminatedTeams=[3];
 assert.throws(()=>act(s,'groupRoulette',{},'3'));assert.throws(()=>act(s,'groupRoulette',{teams:[0,1]},'0'));assert.throws(()=>act(s,'groupRoulette',{mode:'ffa'},'0'));
 // Give the manual three-team fixture enough games.
 s.customCatalog.forEach(g=>g.multi=[{teams:3,size:2}]);act(s,'groupRoulette',{},'1');assert.deepEqual(s.groups.rounds[0].teams,[0,1,2]);
 const t=groups();delete t.groups.schedule;t.groups.matchTarget=null;act(t,'groupRoulette',{teams:[0,2],mode:'duel'},'host');assert.deepEqual(t.groups.rounds[0].teams,[0,2]);
});
function survival(){
 const s=m.initial(),n=m.activePlayers(s).slice(0,12);s.captains=[n[1],n[4],n[8],n[11]];
 s.later={phase:'survival',teams:[0,1,2].map(i=>({captain:n[i*4],members:n.slice(i*4,i*4+4),lives:4})),tie:[],history:[],pendingRound:null};
 s.customCatalog=Array.from({length:12},(_,i)=>({id:'survival-'+i,name:'Survival '+i,phases:['survival'],explicitPhases:true,duel:[2],multi:[{teams:3,size:2}],ffa:0,size:2}));return s;
}
test('only current Survival captains may draw, including a new captain authenticated through Discord',()=>{
 const s=survival(),t=s.later,newCaptain=t.teams[0].captain,member=t.teams[0].members[1];
 assert(m.canSpinLater(s,'viewer',newCaptain,now));assert(!m.canSpinLater(s,'0',null,now));assert(!m.canSpinLater(s,'viewer',member,now));
 for(const [role,actor] of [['viewer',null],['viewer',member],['0',null]])assert.throws(()=>act(s,'betaSelectGame',{roulette:true,actor:newCaptain},role,actor));
 act(s,'betaSelectGame',{roulette:true,gameId:'forced',size:99},'viewer',newCaptain);
 assert.notEqual(t.pendingRound.gameId,'forced');assert(t.pendingRound.size<99);assert(!m.canSpinLater(s,'viewer',newCaptain,now));
 assert.throws(()=>act(s,'betaSelectGame',{roulette:true},'viewer',t.teams[1].captain));
 assert.throws(()=>act(s,'betaCancelGame',{},'viewer',newCaptain,10000));
});
test('Survival tie allows only the two participating captains and respects cinematic gates',()=>{
 const s=survival(),t=s.later;t.tie=[1,2];
 assert(!m.canSpinLater(s,'viewer',t.teams[0].captain,now));assert(m.canSpinLater(s,'1',null,now));assert(m.canSpinLater(s,'viewer',t.teams[2].captain,now));
 t.presentation={transition:true,at:now,scenes:[{ms:8000}]};
 assert.throws(()=>act(s,'betaSelectGame',{roulette:true},'viewer',t.teams[1].captain));
 t.presentation.released=true;act(s,'betaSelectGame',{roulette:true},'1');assert.deepEqual(t.pendingRound.teams,[1,2]);
});
test('both alliance partners in the current matchup may spin; spectators and waiting pairs may not',()=>{
 const s=m.initial(),n=m.activePlayers(s).slice(0,8);s.later={phase:'alliances',pairs:[0,1,2,3].map(i=>n.slice(i*2,i*2+2)),teams:[],history:[],bracket:{cycle:1,schedule:[[0,1],[2,3]],results:[],eliminated:[]},remaining:n};
 s.customCatalog=[{id:'duel',name:'Alliance fixture',phases:['alliances'],explicitPhases:true,duel:[2],ffa:0,size:2}];
 for(const who of n.slice(0,4))assert(m.canSpinLater(s,'viewer',who,now));
 for(const who of [...n.slice(4),null])assert(!m.canSpinLater(s,'viewer',who,now));
 assert.throws(()=>act(s,'betaSelectGame',{roulette:true},'viewer',n[4]));
 act(s,'betaSelectGame',{roulette:true},'viewer',n[1]);assert.deepEqual(s.later.pendingRound.teams,[0,1]);
 assert.throws(()=>act(s,'betaSelectGame',{roulette:true},'viewer',n[2]));
});
test('individual stages keep the draw with the host',()=>{
 const s=m.initial(),n=m.activePlayers(s).slice(0,6);s.later={phase:'salvation',remaining:n,saved:[],teams:[],history:[],ffaWins:Object.fromEntries(n.map(x=>[x,0]))};s.captains=n.slice(0,4);
 assert(!m.canSpinLater(s,'0',n[0],now));assert(m.canSpinLater(s,'host',null,now));assert.throws(()=>act(s,'betaSelectGame',{roulette:true},'0',n[0]));
});

test('UI offers buttons only to the authorized lane, and preserves admin-only tools',()=>{
 const {readFileSync}=require('node:fs'),{join}=require('node:path'),vm=require('node:vm'),source=readFileSync(join(__dirname,'..','index.html'),'utf8');
 const part=(a,b)=>source.slice(source.indexOf(a),source.indexOf(b,source.indexOf(a)+a.length));
 const s=groups(),ctx=vm.createContext({state:s,role:'0',canSpinGroup:m.canSpinGroup,activeTeams:m.activeTeams,currentDay:m.currentDay,roulettePool:()=>[{}],rouletteActive:()=>false,scheduledSlot:x=>x.groups.schedule[0],serverNow:()=>now,teamName:i=>'Team '+i,esc:String,schedulePanel:()=>''});
 vm.runInContext(part('function dayPanel(','function paintLaneWheels(')+part('function groupSpotlight(','function updateSpotlightLock('),ctx);
 const lanes=m.currentDay(s);
 assert(ctx.dayPanel(lanes,false).includes('data-lane-spin="1"'));assert(!ctx.dayPanel(lanes,false).includes('data-lane-spin="2"'));
 ctx.role='viewer';assert(!ctx.dayPanel(lanes,false).includes('data-lane-spin='));
 ctx.role='host';assert(ctx.dayPanel(lanes,true).includes('data-lane-spin="1"'));assert(ctx.dayPanel(lanes,true).includes('data-lane-spin="2"'));
 s.groups.schedule=[{teams:[0,1,2,3],mode:'ffa'}];ctx.role='3';
 const cap=ctx.groupSpotlight(false);assert(cap.includes('id="spin-games"'));assert(!cap.includes('id="preview-wheel"'));assert(!cap.includes('id="spotlight-manual"'));
 ctx.role='viewer';assert(!ctx.groupSpotlight(false).includes('id="spin-games"'));
 ctx.role='host';assert(ctx.groupSpotlight(true).includes('id="preview-wheel"'));
});
