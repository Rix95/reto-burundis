const test=require('node:test');
const assert=require('node:assert/strict');
const {initial,apply,publicTournamentState}=require('../model');
const save=(s,first,second)=>apply(s,{type:'savePodiumLabels',rev:s.rev,first,second},'host');
test('Podio privado: roles, validación y revisiones',()=>{
 const s=initial(),a={type:'savePodiumLabels',rev:s.rev,first:'A',second:'B'};
 for(const role of ['viewer','captain','participant'])assert.throws(()=>apply(s,a,role));
 assert.throws(()=>save(s,'x'.repeat(101),''));
 save(s,' A ','B');
 assert.throws(()=>apply(s,a,'host'));
 assert.equal(publicTournamentState(s,true).podiumLabels.first,'A');
 assert.equal(publicTournamentState(s,false).podiumLabels,undefined);
});
test('Dos finales y reinicios conservan la plantilla y los nombres originales',()=>{
 const s=initial(),order=['Rix','THT','Jova','Futter'];
 for(const first of ['Premio A','Premio B']){
  save(s,first,'Segundo');
  s.later={phase:'final',history:[],teams:[],finalists:order,finale:{rounds:Array.from({length:4},()=>({order})),ties:[],picks:Array.from({length:5},()=>({name:'Ajedrez'})),wins:['Rix','Rix'],started:true}};
  apply(s,{type:'betaFinalWin',winner:'Rix',rev:s.rev},'host');
  apply(s,{type:'reset',rev:s.rev},'host');
  assert.equal(s.podiumLabels.first,first);
  assert.equal(s.later,null);
 }
 const state=JSON.parse(JSON.stringify(s));
 assert.deepEqual(state.champions.map(row=>state.podiumEditions[row.id].first),['Premio A','Premio B']);
 assert.equal(publicTournamentState(state,false).podiumEditions,undefined);
});
test('Panel de podio: conserva borradores, guarda y oculta los datos al salir',async()=>{
 const fs=require('node:fs'),vm=require('node:vm');
 const html=fs.readFileSync(require('node:path').join(__dirname,'../index.html'),'utf8');
 const src=html.slice(html.indexOf('function renderPodiumPanel('),html.indexOf('function isAdminPage('));
 const dom={},state=initial();
 const $=id=>dom[id]??=( {dataset:{},classList:{toggle(){}},replaceChildren(){this.lines=[]},append(e){this.lines.push(e)},get childElementCount(){return this.lines.length},removeAttribute(){},reset(){ $('podium-first').value=$('podium-second').value=''; }});
 const ctx=vm.createContext({$,state,role:'host',document:{createElement:()=>({})},act:async a=>{apply(state,a,'host');ctx.renderPodiumPanel(true);return true;}});
 vm.runInContext(src,ctx);ctx.renderPodiumPanel(true);
 $('podium-first').value='A';$('podium-second').value='B';$('podium-form').oninput();
 ctx.renderPodiumPanel(true);
 await $('podium-form').onsubmit({preventDefault(){}});
 assert.deepEqual(state.podiumLabels,{first:'A',second:'B'});
 ctx.role='viewer';ctx.renderPodiumPanel(false);
 assert.equal($('podium-first').value,'');
});
