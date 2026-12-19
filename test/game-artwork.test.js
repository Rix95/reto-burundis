const test=require('node:test'),assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const read=file=>fs.readFileSync(path.join(__dirname,'..',file));
const html=read('index.html').toString();
const ctx=vm.createContext({});
vm.runInContext(read('model.js').toString()+'\nconst state=initial();\n'+
 html.slice(html.indexOf('const picturedGames='),html.indexOf('const WHEEL_COLORS=')),ctx);
const games=vm.runInContext("CATALOG_DEFAULTS.filter(g=>g.phases.includes('final')||['pummel-party','hidden-in-plain-sight'].includes(g.id))",ctx);

test('the two party games and six BO5 titles have distinct local WebP covers',()=>{
 assert.equal(games.length,8);
 const images=new Set();
 for(const {id} of games){
  const file='assets/games/'+id+'.webp',bytes=read(file);
  assert(ctx.gameArtwork(id).includes('src="/'+file+'"'));
  assert.equal(bytes.toString('ascii',0,4),'RIFF');
  assert.equal(bytes.toString('ascii',8,12),'WEBP');
  assert.equal(bytes.readUInt32LE(4)+8,bytes.length);
  images.add(bytes.toString('base64'));
 }
 assert.equal(images.size,8);
});
test('custom entries with equivalent names reuse the cover without changing saved IDs',()=>{
 const state=vm.runInContext('state',ctx);
 state.customCatalog=games.map(({name},i)=>({id:'custom-'+i,name:name.toUpperCase()}));
 games.forEach((game,i)=>assert.equal(ctx.gameArtwork('custom-'+i),ctx.gameArtwork(game.id)));
 state.customCatalog.push({id:'other',name:'Otro juego'},{id:'smash',name:'Smash Bros Melee'});
 assert.equal(ctx.gameArtwork('smash'),ctx.gameArtwork('final-smash-melee'));
 assert.equal(ctx.gameArtwork('other'),'');
 assert.equal(ctx.gameArtwork(undefined),'');
});
