const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm'),path=require('node:path');
const source=fs.readFileSync(path.join(__dirname,'..','index.html'),'utf8');
function section(start,end){const a=source.indexOf(start),b=source.indexOf(end,a+start.length);assert(a>=0&&b>a);return source.slice(a,b);}
function context(){
 let now=0,frame=null;const elements=new Map();
 const element=id=>{if(!elements.has(id))elements.set(id,{innerHTML:'',textContent:'',style:{},classList:{add(){},remove(){},toggle(){}},showModal(){this.open=true},open:false,close(){this.open=false},querySelector(){return null}});return elements.get(id);};
 const ctx=vm.createContext({state:{},gameById:id=>({name:'Juego '+id}),esc:String,serverNow:()=>now,WHEEL_COLORS:['#a','#b','#c','#d'],gameArtwork:id=>'<art>'+id+'</art>',matchTeams:()=>[0,1],$:element,window:{matchMedia:()=>({matches:false})},requestAnimationFrame:f=>{frame=f;return 1},cancelAnimationFrame:()=>{},clearTimeout:()=>{},setTimeout:()=>1,wheelAudio:()=>{},draftComplete:()=>true,selectSidePage:()=>{},syncLaterPresentation:()=>{},updateSpotlightLock:()=>{},teamName:n=>'Equipo '+n,role:'host'});
 vm.runInContext('let wheelRun=null,wheelFrame=0,wheelCloseTimer=0;'+section('function wheelPoint(', 'function wheelAudio(')+section('function closeWheel(', 'function syncWheel(')+section('function rouletteResult(', 'const WHEEL_COLORS=')+section('function drawPanel(', 'function paintLaterTiming(')+section('function dayPanel(', 'function paintLaneWheels(')+section('function roundCard(', 'function openLineup('),ctx);
 return {ctx,element,advance(t){now=t;frame?.();},setNow(t){now=t;}};
}
const ids=Array.from({length:15},(_,i)=>'secret-'+(i+1));
test('all roulette sectors and legend rows remain mysterious at any candidate count',()=>{
 const {ctx}=context();
 for(const n of [1,2,4,5,15]){
  const pool=ids.slice(0,n),svg=ctx.wheelMarkup(pool),legend=ctx.wheelLegendMarkup(pool);
  assert.equal((svg.match(/\?\?\?\?/g)||[]).length,n);assert.equal((legend.match(/\?\?\?\?/g)||[]).length,n);
  for(const id of pool){assert(!svg.includes(id));assert(!legend.includes(id));}
  const revealed=ctx.wheelMarkup(pool,n-1)+ctx.wheelLegendMarkup(pool,n-1);
  assert(revealed.includes('Juego '+pool[n-1]));assert.equal((revealed.match(/\?\?\?\?/g)||[]).length,2*(n-1));
  for(const id of pool.slice(0,-1))assert(!revealed.includes('Juego '+id+'<'));
 }
});
test('modal starts hidden and reveals only the selected title and artwork at the end',()=>{
 const {ctx,element,advance}=context();const pool=['alpha','bravo','charlie'];
 ctx.playWheel(pool,1,2,0,6800,false,'2 vs 2',true,'actual-art-id');
 for(const id of ['wheel-face','wheel-legend','wheel-result'])assert(!element(id).innerHTML.includes('Juego bravo'));
 advance(6799);assert(!element('wheel-legend').innerHTML.includes('Juego bravo'));
 advance(6800);assert(element('wheel-face').innerHTML.includes('Juego bravo'));assert(element('wheel-legend').innerHTML.includes('Juego bravo'));assert(element('wheel-result').innerHTML.includes('Juego bravo'));assert(element('wheel-result').innerHTML.includes('<art>actual-art-id</art>'));
 for(const id of ['wheel-face','wheel-legend','wheel-result'])assert(!/Juego alpha|Juego charlie/.test(element(id).innerHTML));
});
test('parallel draw and pre-draw panels hide candidate names and format-based spoilers',()=>{
 const {ctx}=context(),pool=['alpha','bravo','charlie'];
 const options=pool.map(id=>({game:{name:'Juego '+id},formats:[{format:'SPOILER '+id}]}));
 const prior=ctx.drawPanel(options,true);assert(prior.includes('3 juegos'));assert.equal((prior.match(/\?\?\?\?/g)||[]).length,3);assert(!prior.includes('alpha'));assert(!prior.includes('SPOILER'));
 const r={id:1,winner:'pending',gameId:'bravo',title:'Juego bravo',roulette:{candidates:pool,revealAt:6800}};
 const panel=ctx.dayPanel([{slot:{teams:[0,1],lane:1,day:1},i:0,r}],true);assert.equal((panel.match(/\?\?\?\?/g)||[]).length,6);assert(!/alpha|bravo|charlie/.test(panel));
 const card=ctx.roundCard(r,0,true);assert(card.includes('????'));assert(!card.includes('bravo'));
});
test('roulette result lists only the chosen title after the reveal timestamp',()=>{
 const {ctx,setNow}=context();const r={gameId:'bravo',roulette:{candidates:['alpha','bravo','charlie'],revealAt:6800}};
 assert(!ctx.rouletteResult(r).includes('Juego bravo'));
 setNow(6800);const result=ctx.rouletteResult(r);assert(result.includes('Juego bravo'));assert(!/Juego alpha|Juego charlie/.test(result));assert.equal((result.match(/\?\?\?\?/g)||[]).length,2);
});
