const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm'),path=require('node:path');
const source=fs.readFileSync(path.join(__dirname,'..','index.html'),'utf8');
function section(start,end){const a=source.indexOf(start),b=source.indexOf(end,a+start.length);assert(a>=0&&b>a);return source.slice(a,b);}
function context(){
 let now=0,frame=null;const elements=new Map();
 const element=id=>{if(!elements.has(id))elements.set(id,{innerHTML:'',textContent:'',style:{},classList:{add(){},remove(){},toggle(){}},showModal(){this.open=true},open:false,close(){this.open=false},querySelector(){return null}});return elements.get(id);};
 const ctx=vm.createContext({state:{captains:['Rix','THT']},teamIdentity:(_,i)=>({name:String(i)}),identityHeading:id=>id.name,gameById:id=>({name:'Juego '+id}),esc:String,serverNow:()=>now,WHEEL_COLORS:['#a','#b','#c','#d'],gameArtwork:id=>'<art>'+id+'</art>',matchTeams:()=>[0,1],$:element,window:{matchMedia:()=>({matches:false})},requestAnimationFrame:f=>{frame=f;return 1},cancelAnimationFrame:()=>{},clearTimeout:()=>{},setTimeout:()=>1,wheelAudio:()=>{},draftComplete:()=>true,selectSidePage:()=>{},syncLaterPresentation:()=>{},updateSpotlightLock:()=>{},teamName:n=>'Equipo '+n,role:'host'});
 vm.runInContext('let wheelRun=null,wheelFrame=0,wheelCloseTimer=0;'+section('function wheelPoint(', 'function wheelAudio(')+section('function closeWheel(', 'function syncWheel(')+section('function drawPanel(', 'function paintLaterTiming(')+section('function dayPanel(', 'function paintLaneWheels(')+section('function fixtureBoard(', 'function openLineup('),ctx);
 return {ctx,element,advance(t){now=t;frame?.();},setNow(t){now=t;}};
}
const ids=Array.from({length:32},(_,i)=>'g'+(i+1));
test('game roulette face displays every name exactly once, also on dense wheels',()=>{
 const {ctx}=context();
 for(const n of [1,2,4,5,15,32]){
  const pool=ids.slice(0,n),svg=ctx.wheelMarkup(pool);
  assert(!svg.includes('????'));assert.equal((svg.match(/data-wheel-label=/g)||[]).length,n);
  for(const id of pool)assert(svg.includes('>Juego '+id+'</tspan>'));
  assert(!svg.includes('data-wheel-winner'));
  const revealed=ctx.wheelMarkup(pool,n-1);
  assert.equal((revealed.match(/data-wheel-winner="true"/g)||[]).length,1);
  assert(revealed.includes('Seleccionado: Juego '+pool[n-1]));
 }
 assert.notEqual(ctx.wheelMarkup(['g1']).match(/rb-wheel-art-\d+/)[0],ctx.wheelMarkup(['g1']).match(/rb-wheel-art-\d+/)[0]);
});
test('modal displays named sectors, has no legend, and highlights only after the reveal',()=>{
 const {ctx,element,advance}=context();const pool=['alpha','bravo','charlie'];
 ctx.playWheel(pool,1,2,0,6800,false,'2 vs 2',true,'actual-art-id');
 for(const id of pool)assert(element('wheel-face').innerHTML.includes('Juego '+id));
 assert(!source.includes('id="wheel-legend"'));assert(!source.includes('wheelLegendMarkup'));
 assert.equal(element('wheel-result').innerHTML,'');
 advance(6799);assert(!element('wheel-face').innerHTML.includes('data-wheel-winner'));assert.equal(element('wheel-result').innerHTML,'');
 advance(6800);assert(element('wheel-face').innerHTML.includes('data-wheel-winner="true"'));assert(element('wheel-result').innerHTML.includes('Juego bravo'));assert(element('wheel-result').innerHTML.includes('<art>actual-art-id</art>'));
 assert(!/Juego alpha|Juego charlie/.test(element('wheel-result').innerHTML));
});
test('parallel and pre-draw panels display only a named wheel, with no redundant enumeration',()=>{
 const {ctx}=context(),pool=['alpha','bravo','charlie'];
 const options=pool.map(id=>({game:{id,name:'Juego '+id},formats:[{format:'SPOILER '+id}]}));
 const prior=ctx.drawPanel(options,true);assert(prior.includes('Girar ruleta'));assert(!prior.includes('????'));assert(!prior.includes('SPOILER'));assert(!prior.includes('<details'));
 for(const id of pool)assert(prior.includes('>Juego '+id+'</tspan>'));
 const r={id:1,winner:'pending',gameId:'bravo',title:'Juego bravo',roulette:{candidates:pool,revealAt:6800}};
 const panel=ctx.dayPanel([{slot:{teams:[0,1],lane:1,day:1},i:0,r}],true);assert(!panel.includes('????'));assert(!panel.includes('rb-wheel-names'));for(const id of pool)assert(panel.includes('>Juego '+id+'</tspan>'));
 assert(!panel.includes('data-wheel-winner'));
 assert.match(panel,/Rix[\s\S]*THT/);assert(!panel.includes('Juego bravo</h3>'));
 const card=ctx.roundCard(r,0,true);assert(card.includes('Sorteando juego'));assert(!card.includes('bravo'));
});
test('long titles are fitted, not cut, and all wheel instances have independent gradients',()=>{
 const {ctx}=context(),id='SuperLongCustomGameTitleWithNoSpaceAtAll';
 const svg=ctx.wheelMarkup([id,'other','third','fourth','fifth','sixth']);
 assert(svg.includes(id));assert(svg.includes('textLength='));
});
test('only prize wheel has mystery labels',()=>{
 const ctx=vm.createContext({});vm.runInContext(section('function rbPrizeWheel(', 'function renderPrizePhase('),ctx);
 const markup=ctx.rbPrizeWheel({slots:3,draw:null});assert.equal((markup.match(/\?\?\?\?/g)||[]).length,3);
});
