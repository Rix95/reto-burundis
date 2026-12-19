const test=require('node:test'),assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const m=require('../model');
const names=['Johnzx','Rix','THT','Exait'];
function fixture(){
 const s=m.initial();
 s.later={phase:'final',teams:[],history:[],finalists:names.slice()};
 return s;
}
const table=s=>m.finalTable(s.later,s.later.finale);
function spin(s,now){
 m.apply(s,{type:'betaSelectGame',roulette:true,rev:s.rev},'host',now,()=>0);
 return s.later.pendingRound;
}
function rank(s,p,order,places,role='host'){
 m.apply(s,{type:'betaFinalRank',id:p.gameId,order,places,rev:s.rev},role,p.revealAt+1,()=>0);
}
function play(s,now,order,places){rank(s,spin(s,now),order,places);}
test('1,2,2,4 gives both runners-up three points and shows shared places in the reveal',()=>{
 const s=fixture();
 play(s,1000,names,[1,2,2,4]);
 const t=s.later,f=t.finale,standings=table(s);
 assert.deepEqual([...standings.scores.values()],[4,3,3,1]);
 assert.deepEqual([...standings.places.values()],[1,2,2,4]);
 assert.deepEqual(f.rounds[0].places,[1,2,2,4]);
 assert.deepEqual(t.presentation.scenes[0].groups.map(x=>x.detail),['1.º lugar · 4 pts acumulados','2.º lugar · 3 pts acumulados','2.º lugar · 3 pts acumulados','4.º lugar · 1 punto acumulado']);
 assert.equal(standings.tied,null);
 const restored=JSON.parse(JSON.stringify(s));
 assert.deepEqual(table(restored),standings);
 play(restored,100000,names,undefined);
 assert.deepEqual([...table(restored).scores.values()],[8,6,5,2]);
});
test('all eight legal four-player competition rankings work, including winner-only games',()=>{
 for(const places of [[1,2,3,4],[1,2,3,3],[1,2,2,4],[1,2,2,2],[1,1,3,4],[1,1,3,3],[1,1,1,4],[1,1,1,1]]){
  const s=fixture();play(s,1000,names,places);
  assert.deepEqual([...table(s).places.values()],places);
  assert.deepEqual([...table(s).scores.values()],places.map(x=>5-x));
 }
});
test('only the organizer can submit a complete, valid result, rejected attempts preserve the draw',()=>{
 const s=fixture(),p=spin(s,1000),original=JSON.stringify(s);
 for(const places of [null,{},[1,2],[1,2,2,3],[1,1,2,4],[2,2,3,4],[1,2,1,4],[1,2,3,5],[1,2,'2',4],[1,2,2.5,4]]){
  assert.throws(()=>rank(s,p,names,places));
 }
 for(const order of [names.slice(1),[...names.slice(0,3),'Other'],[...names.slice(0,3),'Rix']]){
  assert.throws(()=>rank(s,p,order,[1,2,2,4]));
 }
 assert.throws(()=>rank(s,p,names,[1,2,2,4],'viewer'));
 assert.equal(JSON.stringify(s),original);
 rank(s,p,names,[1,2,2,4]);
});
test('legacy results without places retain their original scores',()=>{
 const s=fixture();play(s,1000,names);
 delete s.later.finale.rounds[0].places;
 assert.deepEqual([...table(s).scores.values()],[4,3,2,1]);
 play(s,100000,names,[1,2,2,4]);
 assert.deepEqual([...table(s).scores.values()],[8,6,5,2]);
});
test('tied second after four games needs a playoff, a tie in that playoff gives no free qualification',()=>{
 const s=fixture();
 for(let i=0;i<4;i++)play(s,1000+i*100000,names,[1,2,2,4]);
 assert.deepEqual(table(s).tied,['Rix','THT']);
 assert.equal(s.later.presentation.scenes.length,1);
 const p=spin(s,401000);
 assert.deepEqual(p.teams,['Rix','THT']);
 rank(s,p,p.teams,[1,1]);
 assert.deepEqual(table(s).tied,['Rix','THT']);
 play(s,501000,['THT','Rix'],[1,2]);
 assert.deepEqual(table(s).table,['Johnzx','THT','Rix','Exait']);
 assert.deepEqual([...table(s).scores.values()],[16,12,12,4]);
 assert(!table(s).tied);assert.equal(s.later.presentation.scenes.at(-1).kind,'finalIntro');
 assert.equal(m.drawOptions(s,s.later).length,0);
});
test('a four-way tie can narrow to two players, without a playoff for shared third',()=>{
 const s=fixture();
 for(let i=0;i<4;i++)play(s,1000+i*100000,names,[1,1,1,1]);
 play(s,401000,names,[1,1,3,3]);
 assert.deepEqual(table(s).tied,['Johnzx','Rix']);
 play(s,501000,['Rix','Johnzx'],[1,2]);
 assert.deepEqual(table(s).table,['Rix','Johnzx','THT','Exait']);
 assert.deepEqual([...table(s).places.values()],[1,2,3,3]);
 assert(!table(s).tied);assert.equal(s.later.presentation.scenes.at(-1).kind,'finalIntro');
});
test('host panel sends a sorted shared result from the player rows and renders actual places',()=>{
 const dir=path.join(__dirname,'..'),html=fs.readFileSync(path.join(dir,'index.html'),'utf8');
 const model=fs.readFileSync(path.join(dir,'model.js'),'utf8').trim();
 const part=(start,end)=>html.slice(html.indexOf(start),html.indexOf(end,html.indexOf(start)));
 assert(html.includes(model));
 const s=fixture(),players=['THT','Exait','Johnzx','Rix'],pending=spin(s,1000);
 const save={},feedback={},inputs=players.map(()=>({value:''}));
 const el={querySelector:q=>inputs[Number(q.match(/rb-place-(\d)/)[1])],querySelectorAll:()=>inputs};
 let message;
 const ctx=vm.createContext({esc:String,GROUP_ARENA_ART:'',rbRoster:ns=>ns[0],$:id=>id==='rank-save'?save:feedback,confirm:str=>{message=str;return true;}});
 vm.runInContext([model,part('function topFourEntry(','function topFourDrawPanel('),part('function topFourPointsLabel(','function rbPairSource(')].join('\n'),ctx);
 const markup=ctx.topFourEntry(players,false);
 assert.equal(markup.match(/role="radiogroup"/g).length,4);
 assert.equal(markup.match(/type="radio"/g).length,16);
 ctx.bindTopFourEntry(el,players,pending,false,(type,data)=>m.apply(s,{type,...JSON.parse(JSON.stringify(data)),rev:s.rev},'host',pending.revealAt+1));
 assert(save.disabled);
 [2,3,1,2].forEach((x,i)=>{inputs[i].value=String(x);inputs[i].onchange();});
 assert(save.disabled);assert.match(feedback.textContent,/4.º/);
 inputs[1].value='4';inputs[1].onchange();assert(!save.disabled);save.onclick();
 assert.match(message,/2.º THT  \(\+3 pts\)/);assert.match(message,/2.º Rix  \(\+3 pts\)/);
 const {table:order,scores,tied,places}=table(s),cards=ctx.rbTopFour(s.later,s.later.finale,order,scores,tied,places);
 assert.match(cards,/2.º THT<\/span><b>\+3 pts/);assert.match(cards,/2.º Rix<\/span><b>\+3 pts/);
 assert.match(cards,/4.º Exait<\/span><b>\+1 pt</);
});
