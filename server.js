const http=require('node:http'),fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto');
const {initial,apply}=require('./model');
const rooms=new Map(),html=fs.readFileSync(path.join(__dirname,'index.html'));
const token=()=>crypto.randomBytes(24).toString('hex');
function send(res,status,data){res.writeHead(status,{'Content-Type':'application/json; charset=utf-8','Cache-Control':'no-store'});res.end(JSON.stringify(data));}
function role(r,t){return t&&t===r.keys.host?'host':t&&t===r.keys.blue?'0':t&&t===r.keys.red?'1':'viewer';}
async function read(req){let str='';for await(const c of req){str+=c;if(str.length>10000)throw Error('Solicitud demasiado grande.');}return JSON.parse(str||'{}');}
http.createServer(async(req,res)=>{try{
 const u=new URL(req.url,'http://localhost');
 if(req.method==='GET'&&u.pathname==='/health')return send(res,200,{ok:true});
 if(req.method==='GET'&&(u.pathname==='/'||u.pathname==='/index.html')){res.writeHead(200,{'Content-Type':'text/html; charset=utf-8','Cache-Control':'no-store','Referrer-Policy':'no-referrer'});return res.end(html);}
 if((req.method==='GET'||req.method==='HEAD')&&u.pathname==='/assets/soundtrack.mp3'){
  const file=path.join(__dirname,'assets','soundtrack.mp3');let size;try{size=fs.statSync(file).size;if(!size)throw Error();}catch{return send(res,404,{error:'Soundtrack pendiente'});}
  let start=0,end=size-1,status=200;const headers={'Content-Type':'audio/mpeg','Accept-Ranges':'bytes'};
  if(req.headers.range){const m=/^bytes=(\d*)-(\d*)$/.exec(req.headers.range);if(!m||(!m[1]&&!m[2])){res.writeHead(416,{'Content-Range':'bytes */'+size});return res.end();}if(m[1]){start=Number(m[1]);if(m[2])end=Math.min(Number(m[2]),end);}else start=Math.max(0,size-Number(m[2]));if(start>=size||start>end){res.writeHead(416,{'Content-Range':'bytes */'+size});return res.end();}status=206;headers['Content-Range']=`bytes ${start}-${end}/${size}`;}
  headers['Content-Length']=end-start+1;res.writeHead(status,headers);if(req.method==='HEAD')return res.end();const stream=fs.createReadStream(file,{start,end});stream.on('error',()=>res.destroy());res.on('close',()=>stream.destroy());return stream.pipe(res);
 }
 if(req.method==='POST'&&u.pathname==='/api/rooms'){
  if(rooms.size>=100)return send(res,503,{error:'Demasiadas salas activas.'});let code;do{code=crypto.randomBytes(3).toString('hex').toUpperCase();}while(rooms.has(code));const r={state:initial(),keys:{host:token(),blue:token(),red:token()}};rooms.set(code,r);return send(res,201,{code,keys:r.keys,state:r.state});
 }
 const m=u.pathname.match(/^\/api\/rooms\/([A-F0-9]{6})$/);if(!m)return send(res,404,{error:'No encontrado.'});const r=rooms.get(m[1]);if(!r)return send(res,404,{error:'La sala no existe o se reinició el servidor.'});const who=role(r,req.headers.authorization?.replace(/^Bearer /,''));
 if(req.method==='GET')return send(res,200,{state:r.state,role:who,...(who==='host'?{keys:r.keys}:{})});
 if(req.method==='POST'){if(who==='viewer')return send(res,403,{error:'Solo los capitanes u organizador pueden elegir.'});const a=await read(req);apply(r.state,a,who);return send(res,200,{state:r.state,role:who});}return send(res,405,{error:'Método inválido.'});
 }catch(e){return send(res,400,{error:e.message});}}).listen(process.env.PORT||3000,'0.0.0.0',()=>console.log('Burundis Draft en puerto '+(process.env.PORT||3000)));
