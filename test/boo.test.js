const assert=require('node:assert/strict');
const test=require('node:test');
const fs=require('node:fs');
const path=require('node:path');
const m=require('../model.js');

test('Boo starts inactive and can take an open slot in Fall Guys',()=>{
 const s=m.initial();
 const toggle=(name,active)=>m.apply(s,{type:'playerActive',name,active,rev:s.rev},'host');
 assert.ok(s.players.includes('Boo'));
 assert.ok(!m.activePlayers(s).includes('Boo'));
 assert.ok(!m.seedingEligible(s).includes('Boo'));
 assert.throws(()=>toggle('Boo',true),/Máximo 16/);
 toggle('Rix',false);
 toggle('Boo',true);
 assert.equal(m.activePlayers(s).length,16);
 assert.ok(m.seedingEligible(s).includes('Boo'));
 assert.ok(m.available(s).includes('Boo'));
 assert.equal(m.captainIdentity('Boo',0).emblem,'ghost');
});

test('older rooms gain one inactive Boo and preserve all existing selections',()=>{
 for(const version of [0,1]){
  const s=m.initial();
  s.rosterVersion=version;
  s.players=s.players.filter(n=>n!=='Boo');
  s.inactivePlayers=['Rix','THT'];
  s.ratings.Geris=[4,3,3,3,3];
  s.controllers.Geris=true;
  const active=m.activePlayers(s);
  assert.ok(m.upgradeState(s));
  assert.deepEqual(m.activePlayers(s),active);
  assert.equal(s.players.filter(n=>n==='Boo').length,1);
  assert.equal(s.controllers.Geris,true);
  assert.deepEqual(s.ratings.Geris,[4,3,3,3,3]);
  assert.ok(!m.upgradeState(s));
  m.apply(s,{type:'remove',name:'Boo',rev:s.rev},'host');
  m.upgradeState(s);
  assert.ok(!s.players.includes('Boo'));
 }
});

test('an existing custom Boo remains active without a duplicate',()=>{
 const s=m.initial();
 s.rosterVersion=1;
 s.players=s.players.filter(n=>n!=='Boo').map(n=>n==='Rix'?'BOO':n);
 s.inactivePlayers=['Geris'];
 const active=m.activePlayers(s);
 m.upgradeState(s);
 assert.deepEqual(m.activePlayers(s),active);
 assert.equal(s.players.filter(n=>n.toLowerCase()==='boo').length,1);
});

test('the guest has a WebP portrait and the same model on client and server',()=>{
 const read=name=>fs.readFileSync(path.resolve(__dirname,'..',name),'utf8');
 const html=read('index.html');
 assert.ok(html.includes(read('model.js')));
 const portraits=JSON.parse(html.match(/const portraits=(.*);/)[1]);
 assert.match(portraits.Boo,/^data:image\/webp;base64,/);
 const image=Buffer.from(portraits.Boo.split(',')[1],'base64');
 assert.equal(image.toString('ascii',8,12),'WEBP');
 assert.ok(image.length>1000);
});
