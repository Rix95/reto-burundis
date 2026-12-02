const http=require('node:http'),fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto');
const {initial,apply,upgradeState}=require('./model');
const html=fs.readFileSync(path.join(__dirname,'index.html'));
const admin=process.env.ADMIN_TOKEN||'';
const configured=admin.length>=32;
const dir=process.env.DATA_DIR||path.join(__dirname,'data');
fs.mkdirSync(dir,{recursive:true});
const db=path.join(dir,'draft.json');
const token=()=>crypto.randomBytes(24).toString('hex');
let record;
try{record=JSON.parse(fs.readFileSync(db,'utf8'));}catch(e){if(e.code!=='ENOENT')throw e;record={state:initial(),epoch:token()};}
if(!record.state||typeof record.epoch!=='string')throw Error('Invalid draft storage');
function persist(next){const temp=db+'.tmp';fs.writeFileSync(temp,JSON.stringify(next),{mode:0o600});fs.renameSync(temp,db);record=next;}
// Upgrade only the original placeholder labels; keep scores, picks and custom labels.
const legacyRubrics=['Habilidad A','Habilidad B','Habilidad C','Habilidad D','Habilidad E'];
const migrateRubrics=Array.isArray(record.state.rubrics)&&record.state.rubrics.length===legacyRubrics.length&&legacyRubrics.every((label,i)=>record.state.rubrics[i]===label);
if(migrateRubrics){const next=structuredClone(record);next.state.rubrics=initial().rubrics;next.state.rev++;persist(next);}
else if(!fs.existsSync(db))persist(record);
if(upgradeState(record.state)){record.state.rev++;persist(record);}
function send(res,status,data){res.writeHead(status,{'Content-Type':'application/json; charset=utf-8','Cache-Control':'no-store','X-Content-Type-Options':'nosniff','Referrer-Policy':'no-referrer'});res.end(JSON.stringify(data));}
function equal(a,b){if(!a||!b)return false;const x=Buffer.from(a),y=Buffer.from(b);return x.length===y.length&&crypto.timingSafeEqual(x,y);}
function keys(){return {blue:crypto.createHmac('sha256',admin).update(record.epoch+':blue').digest('hex'),red:crypto.createHmac('sha256',admin).update(record.epoch+':red').digest('hex')};}
function role(t){if(!configured)return 'viewer';if(equal(t,admin))return 'host';const k=keys();return equal(t,k.blue)?'0':equal(t,k.red)?'1':'viewer';}
async function read(req){let str='';for await(const c of req){str+=c;if(str.length>10000)throw Error('Solicitud demasiado grande.');}return JSON.parse(str||'{}');}
http.createServer(async(req,res)=>{try{
 const u=new URL(req.url,'http://localhost');
 if(req.method==='GET'&&u.pathname==='/health')return send(res,200,{ok:true});
 if(req.method==='GET'&&(u.pathname==='/'||u.pathname==='/index.html'||u.pathname==='/groups')){res.writeHead(200,{'Content-Type':'text/html; charset=utf-8','Cache-Control':'no-store','Referrer-Policy':'no-referrer','X-Content-Type-Options':'nosniff','X-Frame-Options':'DENY'});return res.end(html);}
 if((req.method==='GET'||req.method==='HEAD')&&u.pathname==='/assets/soundtrack.mp3'){
  const file=path.join(__dirname,'assets','soundtrack.mp3');let size;try{size=fs.statSync(file).size;if(!size)throw Error();}catch{return send(res,404,{error:'Soundtrack pendiente'});}
  let start=0,end=size-1,status=200;const headers={'Content-Type':'audio/mpeg','Accept-Ranges':'bytes'};
  if(req.headers.range){const m=/^bytes=(\d*)-(\d*)$/.exec(req.headers.range);if(!m||(!m[1]&&!m[2])){res.writeHead(416,{'Content-Range':'bytes */'+size});return res.end();}if(m[1]){start=Number(m[1]);if(m[2])end=Math.min(Number(m[2]),end);}else start=Math.max(0,size-Number(m[2]));if(start>=size||start>end){res.writeHead(416,{'Content-Range':'bytes */'+size});return res.end();}status=206;headers['Content-Range']=`bytes ${start}-${end}/${size}`;}
  headers['Content-Length']=end-start+1;res.writeHead(status,headers);if(req.method==='HEAD')return res.end();const stream=fs.createReadStream(file,{start,end});stream.on('error',()=>res.destroy());res.on('close',()=>stream.destroy());return stream.pipe(res);
 }
 if(u.pathname!=='/api/draft')return send(res,404,{error:'No encontrado.'});
 const who=role(req.headers.authorization?.replace(/^Bearer /,'')||'');
 if(req.method==='GET')return send(res,200,{state:record.state,serverNow:Date.now(),role:who,...(who==='host'?{keys:keys()}:{})});
 if(req.method==='POST'){
  if(who==='viewer')return send(res,403,{error:'Acceso de solo lectura.'});
  const a=await read(req); // Recheck credentials after awaiting the request body.
  const currentRole=role(req.headers.authorization?.replace(/^Bearer /,'')||'');
  if(currentRole!==who)return send(res,403,{error:'Credencial revocada.'});
  if(who!=='host'&&a.type!=='pick')return send(res,403,{error:'Solo el organizador puede hacer esto.'});
  if(a.type==='pick'&&who!=='host'&&String((record.state.first+record.state.picks.length)%2)!==who)return send(res,403,{error:'No es tu turno.'});
  const next=structuredClone(record);
  if(a.type==='rotate'&&who==='host'){next.epoch=token();next.state.rev++;}
  else {apply(next.state,a,who);if(a.type==='reset')next.epoch=token();}
  persist(next);return send(res,200,{state:record.state,serverNow:Date.now(),role:who,...(who==='host'?{keys:keys()}:{})});
 }
 return send(res,405,{error:'Método inválido.'});
 }catch(e){return send(res,400,{error:e.message});}}).listen(process.env.PORT||3000,'0.0.0.0',()=>console.log('Burundis Draft en puerto '+(process.env.PORT||3000)));
