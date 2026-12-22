const http=require('node:http'),fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto');
const {advancePrizeReveal,initial,apply,activePlayers,upgradeState,draftComplete,clockInfo,expirePick,expireLineups,expireAssembly,advancePairNegotiation,advanceDraft2,advanceLaterLineups,publicTournamentState,advanceFinalAutostart,current,teamLabel,teamIndices,teamId,roundFormat,TEAM_IDENTITIES}=require('./model');
const {createFeed}=require('./announcements');
const html=fs.readFileSync(path.join(__dirname,'index.html'));
let teamArtwork=null;try{const data=fs.readFileSync(path.join(__dirname,'assets','teams','team-artwork.webp'));if(data.length>12&&data.toString('ascii',0,4)==='RIFF'&&data.toString('ascii',8,12)==='WEBP')teamArtwork=data;}catch(e){if(e.code!=='ENOENT')console.warn('Team artwork unavailable');}
const individualTeamLogos=new Set(Object.keys(TEAM_IDENTITIES).map(name=>name.replace(/\s+/g,'-')+'.webp'));
const individualTeamLogosAvailable=[...individualTeamLogos].every(name=>fs.existsSync(path.join(__dirname,'assets',name)));
const teamLogoFiles=new Set([...Object.values(TEAM_IDENTITIES).map(i=>i.emblem+'.svg'),'shield-blue.svg','shield-red.svg']);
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
function keys(){return Object.fromEntries(teamIndices(record.state).map(i=>[teamId(i),crypto.createHmac('sha256',admin).update(record.epoch+':'+teamId(i)).digest('hex')]));}
function role(t){if(!configured)return 'viewer';if(equal(t,admin))return 'host';const k=keys();const i=teamIndices(record.state).find(i=>equal(t,k[teamId(i)]));return i===undefined?'viewer':String(i);}
// Discord identity is verified server-side. No Discord tokens are stored.
const discordClient=process.env.DISCORD_CLIENT_ID||'',discordSecret=process.env.DISCORD_CLIENT_SECRET||'';
const discordRedirect=process.env.DISCORD_REDIRECT_URI||'';
const snowflake=x=>typeof x==='string'&&/^\d{17,20}$/.test(x);
const discordAdmins=new Set((process.env.DISCORD_ADMIN_IDS||'').split(',').map(x=>x.trim()).filter(snowflake));
const discordPlayers=Object.create(null);
try{const mapping=JSON.parse(process.env.DISCORD_PLAYER_IDS||'{}');for(const [name,id] of Object.entries(mapping)){if(!snowflake(id)||Object.values(discordPlayers).includes(id))throw Error();discordPlayers[name]=id;}}catch{throw Error('DISCORD_PLAYER_IDS must map unique player names to Discord ID strings');}
let redirectURL=null;try{const u=new URL(discordRedirect);if((u.protocol==='https:'||(u.protocol==='http:'&&u.hostname==='localhost'))&&u.pathname==='/auth/discord/callback'&&!u.search&&!u.hash&&!u.username&&!u.password)redirectURL=u;}catch{}
const discordEnabled=!!(snowflake(discordClient)&&discordSecret&&redirectURL);
const secureCookie=redirectURL?.protocol==='https:';
const pending=new Map();
const SESSION_MS=30*24*60*60*1000;
const sessionFile=path.join(dir,'discord-sessions.json');
const sessionKey=sid=>crypto.createHash('sha256').update(discordClient+':'+sid).digest('hex');
let sessions=new Map();
if(discordEnabled&&fs.existsSync(sessionFile)){
 const entries=JSON.parse(fs.readFileSync(sessionFile,'utf8'));
 sessions=new Map(entries.filter(([key,user])=>/^[a-f0-9]{64}$/.test(key)&&snowflake(user?.id)&&typeof user.username==='string'&&user.expires>Date.now()));
}
function saveSession(req,sid,user){
 const next=new Map(sessions);
 prune(next);
 next.delete(sessionKey(cookie(req,'burundis_session')));
 if(sid){
  if(next.size>=2000)throw Error('capacity');
  next.set(sessionKey(sid),{id:user.id,username:user.username,expires:Date.now()+SESSION_MS});
 }
 const temp=sessionFile+'.tmp';
 fs.writeFileSync(temp,JSON.stringify([...next]),{mode:0o600});
 fs.renameSync(temp,sessionFile);
 sessions=next;
}
function prune(map){const now=Date.now();for(const [key,value] of map)if(value.expires<=now)map.delete(key);}
function cookie(req,name){return (req.headers.cookie||'').split(';').map(x=>x.trim()).find(x=>x.startsWith(name+'='))?.slice(name.length+1)||'';}
function setCookie(name,value,age){return name+'='+value+'; Path=/; HttpOnly; SameSite=Lax; Max-Age='+age+(secureCookie?'; Secure':'');}
function redirect(res,to,cookies=[]){res.writeHead(303,{'Location':to,'Set-Cookie':cookies,'Cache-Control':'no-store','Referrer-Policy':'no-referrer'});res.end();}
function identity(req){const id=sessionKey(cookie(req,'burundis_session'));const session=sessions.get(id);if(!session||session.expires<=Date.now()){sessions.delete(id);return null;}return session;}
if(!discordPlayers.Johnzx&&discordPlayers['Jugador #16'])discordPlayers.Johnzx=discordPlayers['Jugador #16'];
function identityRole(user){if(!user)return 'viewer';if(discordAdmins.has(user.id))return 'host';if(record.state.started){const i=record.state.captains.findIndex(n=>discordPlayers[n]===user.id);if(i>=0)return String(i);}return 'viewer';}
function bearerToken(req){return /^Bearer\s+(\S+)$/i.exec(req.headers.authorization||'')?.[1]||'';}
function requestRole(req){const bearer=bearerToken(req);return bearer?role(bearer):identityRole(identity(req));}
const musicKeys=new Set(["lobby","fallguys","draft","groups","privilege","assembly","draft2","survival","odd","salvation","alliances","final","bo5","champion","out","prizes"]);
const musicVersions={};
const musicPath=id=>path.join(dir,'phase-'+id+'.mp3');
for(const id of musicKeys)if(fs.existsSync(musicPath(id)))musicVersions[id]=fs.statSync(musicPath(id)).mtimeMs;
async function updateMusic(req,res,id){
 const host=()=>requestRole(req)==='host'&&(bearerToken(req)||(req.headers['x-burundis-action']==='draft'&&(!req.headers.origin||req.headers.origin===redirectURL?.origin)));
 if(!host())return send(res,403,{error:'Solo el organizador puede cambiar música.'});
 const file=musicPath(id);
 if(req.method==='DELETE'){
  fs.rmSync(file,{force:true});delete musicVersions[id];return send(res,200,{ok:true});
 }
 const size=Number(req.headers['content-length']);
 if(req.headers['content-type']!=='audio/mpeg'||!Number.isInteger(size)||size<4||size>20*1024*1024)return send(res,400,{error:'Selecciona un MP3 de hasta 20 MB.'});
 const tmp=file+'.'+crypto.randomBytes(10).toString('hex');
 try{
  const handle=await fs.promises.open(tmp,'wx');
  let count=0,header=Buffer.alloc(0);
  try{
   for await(const chunk of req){
    count+=chunk.length;
    if(count>size)throw Error('Tamaño inválido.');
    if(header.length<4)header=Buffer.concat([header,chunk.subarray(0,4)]);
    await handle.writeFile(chunk);
   }
  }finally{await handle.close();}
  if(count!==size||!(header.toString('latin1',0,3)==='ID3'||(header[0]===255&&(header[1]&224)===224)))return send(res,400,{error:'Archivo MP3 inválido.'});
  if(!host())return send(res,403,{error:'Sesión vencida.'});
  fs.renameSync(tmp,file);musicVersions[id]=fs.statSync(file).mtimeMs;
  return send(res,200,{ok:true});
 }finally{fs.rmSync(tmp,{force:true});}
}
function participantName(user){return user?record.state.players.find(n=>discordPlayers[n]===user.id)||null:null;}
function communityActor(user){return user?(participantName(user)||'community-'+crypto.createHash('sha256').update(user.id).digest('hex')):null;}
function snapshot(req,who){const user=identity(req),actor=communityActor(user);return {musicVersions,state:publicTournamentState(record.state,who==='host'),serverNow:Date.now(),role:who,discordEnabled,discordUser:user?{username:user.username,participant:participantName(user),finalVoteCast:!!record.state.later?.finale?.ballots.some(b=>b.actor===actor)}:null,announcementsEnabled:!!webhookURL,teamArtworkAvailable:individualTeamLogosAvailable,...(who==='host'&&configured?{keys:keys()}:{})};}
async function discordAuth(req,res,u){
 if(u.pathname==='/auth/discord/logout'&&req.method==='POST'){
  if(req.headers['x-burundis-action']!=='logout'||(req.headers.origin&&req.headers.origin!==redirectURL?.origin))return send(res,403,{error:'Solicitud inválida.'});
  saveSession(req);res.setHeader('Set-Cookie',setCookie('burundis_session','',0));return send(res,200,{ok:true});
 }
 if(!discordEnabled)return send(res,503,{error:'Discord aún no está configurado.'});
 if(req.method!=='GET')return send(res,405,{error:'Método inválido.'});
 if(u.pathname==='/auth/discord'){
  prune(pending);prune(sessions);if(pending.size>=1000)return send(res,429,{error:'Intenta más tarde.'});
  const state=token(),verifier=crypto.randomBytes(32).toString('base64url'),challenge=crypto.createHash('sha256').update(verifier).digest('base64url');
  pending.set(state,{expires:Date.now()+600000,verifier});
  const url=new URL('https://discord.com/oauth2/authorize');url.search=new URLSearchParams({client_id:discordClient,response_type:'code',redirect_uri:discordRedirect,scope:'identify',state,code_challenge:challenge,code_challenge_method:'S256'}).toString();
  return redirect(res,url.toString(),[setCookie('burundis_oauth',state,600)]);
 }
 if(u.pathname==='/auth/discord/callback'){
  const state=u.searchParams.get('state')||'',entry=pending.get(state),clear=setCookie('burundis_oauth','',0);
  if(!entry||entry.expires<=Date.now()||!equal(state,cookie(req,'burundis_oauth')))return redirect(res,'/?discord=error',[clear]);
  pending.delete(state);if(!u.searchParams.get('code'))return redirect(res,'/?discord=cancelled',[clear]);
  try{
   const exchange=await fetch('https://discord.com/api/oauth2/token',{method:'POST',headers:{'Content-Type':'application/x-www-form-urlencoded'},body:new URLSearchParams({client_id:discordClient,client_secret:discordSecret,grant_type:'authorization_code',code:u.searchParams.get('code'),redirect_uri:discordRedirect,code_verifier:entry.verifier}),signal:AbortSignal.timeout(10000)});
   if(!exchange.ok)throw Error('exchange');const credentials=await exchange.json();
   const response=await fetch('https://discord.com/api/v10/users/@me',{headers:{Authorization:'Bearer '+credentials.access_token},signal:AbortSignal.timeout(10000)});
   if(!response.ok)throw Error('identity');const user=await response.json();if(!snowflake(user.id)||typeof user.username!=='string')throw Error('identity');
   const sid=token();saveSession(req,sid,user);
   return redirect(res,'/?discord=ok',[clear,setCookie('burundis_session',sid,SESSION_MS/1000)]);
  }catch{return redirect(res,'/?discord=error',[clear]);}
 }
 return send(res,404,{error:'No encontrado.'});
}
// Optional announcements: only public event data, never credentials or account IDs.
let webhookURL=null;try{const u=new URL(process.env.DISCORD_WEBHOOK_URL||'');if(u.origin==='https://discord.com'&&/^\/api\/(?:v10\/)?webhooks\/\d{17,20}\/[\w.-]+$/.test(u.pathname)&&!u.username&&!u.password){u.search='wait=true';u.hash='';webhookURL=u.toString();}}catch{}
let announcementQueue=Promise.resolve(),queued=0;
function announcement(text){if(!webhookURL||!text||queued>=100)return;queued++;announcementQueue=announcementQueue.then(async()=>{try{const payload={username:'Burundis Bot',content:text,allowed_mentions:{parse:[]}};const response=await fetch(webhookURL,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(payload),signal:AbortSignal.timeout(5000)});if(!response.ok)console.warn('Discord announcement failed:',response.status);}catch{console.warn('Discord announcement unavailable');}finally{queued--;}});}
const tournamentFeed=webhookURL?createFeed(announcement):null;
function commitEvent(next,a={}){
 const before=record.state;
 persist(next);
 if(!tournamentFeed)return;
 // A notification failure must never turn a saved action into a failed request.
 try{
  announceAction(before,next.state,a);
  tournamentFeed.update(before,next.state,a.type,Date.now());
 }catch{console.warn('Discord event unavailable');}
}
function announceAction(before,after,a){
 const team=i=>teamLabel(after,i),winner={...Object.fromEntries(teamIndices(after).map(i=>[teamId(i),team(i)])),draw:'Empate',pending:'Pendiente'};
 if(a.type==='start')announcement('👑 **DRAFT INICIADO** — '+teamIndices(after).map(team).join(' vs. '));
 if(a.type==='pick'){const p=after.picks.at(-1);announcement('**'+(p.automatic?'🎲 PICK AL AZAR ':'PICK ')+after.picks.length+'/'+(activePlayers(after).length-teamIndices(after).length)+'** · '+team(p.team)+' — '+p.name+(p.automatic?' (tiempo agotado)':''));if(draftComplete(after))announcement('🏆 **FASE DE GRUPOS** — Equipos definidos. Comienza la competencia.');}
 if(a.type==='undo')announcement('↩️ Se deshizo el último pick. El draft está en pausa.');
 if(a.type==='reset')announcement('El organizador reinició la competencia.');
 if(a.type==='groupEliminate'){
  const name=teamLabel(after,a.team);
  announcement(after.groups?.rescue?'🛟 **'+name+'** queda último. Sus cuatro integrantes jugarán un FFA por la última plaza de Supervivencia.':'**EQUIPO ELIMINADO** — '+name);
 }
 if(a.type==='groupPlayer'){const old=before.groups?.players[a.name],next=after.groups?.players[a.name];if(old&&next&&old.eliminated!==next.eliminated)announcement(next.eliminated?'**ELIMINADO** — '+a.name:'**REACTIVADO** — '+a.name);}
 if(a.type==='groupRound'){const r=after.groups.rounds[a.index??after.groups.rounds.length-1],old=a.index===undefined?null:before.groups.rounds[a.index],p=after.groups.resultPresentation;if(p&&p.id!==before.groups?.resultPresentation?.id)announcement('🏆 **'+(p.day?'RESULTADOS DE JORNADA '+p.day:'RESULTADO')+'** — '+p.rounds.map(x=>x.title+' · '+winner[x.winner]).join(' | '));else if(old&&old.winner!=='pending'&&r.winner==='pending')announcement('Resultado retirado: '+r.title);}
 if(a.type==='removeRound')announcement('Ronda retirada: '+before.groups.rounds[a.index].title);
}
// One authoritative timer per process. Check deadlines again before API actions.
function advanceExpiredPick(now=Date.now()){
 const t=clockInfo(record.state,now);if(!t||t.paused||!t.expired)return false;
 const next=structuredClone(record);
 if(!expirePick(next.state,now,max=>crypto.randomInt(max)))return false;
 commitEvent(next,{type:'pick'});return true;
}
function advanceExpiredLineups(now=Date.now()){if(!record.state.groups?.rounds.some(r=>r.winner==='pending'&&!r.locked&&!r.lineupResolved&&Number.isFinite(r.lineupDeadline)&&now>=r.lineupDeadline))return false;const next=structuredClone(record);if(!expireLineups(next.state,now,max=>crypto.randomInt(max)))return false;persist(next);return true;}
function advanceExpiredAssembly(now=Date.now()){const t=record.state.later;if(t?.phase!=='assembly'||!Number.isFinite(t.assemblyDeadline)||now<t.assemblyDeadline)return false;const next=structuredClone(record);if(!expireAssembly(next.state,now,max=>crypto.randomInt(max)))return false;commitEvent(next);return true;}
function advanceAllianceNegotiation(now=Date.now()){const t=record.state.later;if(t?.phase!=='pairs'||t.pairNegotiation&&now<t.pairNegotiation.deadline)return false;const next=structuredClone(record);if(!advancePairNegotiation(next.state,now,max=>crypto.randomInt(max)))return false;commitEvent(next);return true;}
function advanceFeedbackTimers(now=Date.now()){let t=record.state.later;if(t?.phase==='draft2'&&(!Number.isFinite(t.draft2Deadline)||now>=t.draft2Deadline)){const next=structuredClone(record);if(advanceDraft2(next.state,now,max=>crypto.randomInt(max)))commitEvent(next);}
 t=record.state.later;const p=t?.pendingRound;if(p?.representatives&&!p.lineupLocked&&now>=p.lineupDeadline){const next=structuredClone(record);if(advanceLaterLineups(next.state,now,max=>crypto.randomInt(max)))commitEvent(next);}
 t=record.state.later;if(t?.phase==='final'&&t.finale?.picks.length===5&&!t.finale.started&&!t.finale.champion){const next=structuredClone(record);if(advanceFinalAutostart(next.state,now,max=>crypto.randomInt(max)))commitEvent(next);}}
function advancePrizeTimer(now=Date.now()){const d=record.state.prizes?.batches?.[0]?.draw;if(!d||!['spinning','cataIntro'].includes(d.stage)||now<d.revealAt)return false;const next=structuredClone(record);if(!advancePrizeReveal(next.state,now))return false;persist(next);return true;}
let lastClockError=0;
const draftTicker=setInterval(()=>{try{advanceExpiredPick();advanceExpiredLineups();advanceExpiredAssembly();advanceAllianceNegotiation();advanceFeedbackTimers();advancePrizeTimer();tournamentFeed?.tick(Date.now());}catch(e){const now=Date.now();if(now-lastClockError>=10000){lastClockError=now;console.error('Automatic pick could not be persisted:',e.message);}}},200);
draftTicker.unref();
async function read(req){let str='';for await(const c of req){str+=c;if(str.length>10000)throw Error('Solicitud demasiado grande.');}return JSON.parse(str||'{}');}
http.createServer(async(req,res)=>{try{
 const u=new URL(req.url,'http://localhost');
 if(u.pathname.startsWith('/auth/discord'))return await discordAuth(req,res,u);
 if(req.method==='GET'&&u.pathname==='/health')return send(res,200,{ok:true});
 if(req.method==='GET'&&(u.pathname==='/'||u.pathname==='/index.html'||u.pathname==='/groups')){res.writeHead(200,{'Content-Type':'text/html; charset=utf-8','Cache-Control':'no-store','Referrer-Policy':'no-referrer','X-Content-Type-Options':'nosniff','X-Frame-Options':'DENY'});return res.end(html);}
 if((req.method==='GET'||req.method==='HEAD')&&/^\/assets\/burundis\/(9|10|11|12|13)\.jpg$/.test(u.pathname)){
  const number=u.pathname.match(/(9|10|11|12|13)\.jpg$/)[1];
  let data;try{data=fs.readFileSync(path.join(__dirname,'images ('+number+').jpg'));}catch{return send(res,404,{error:'Imagen no disponible.'});}
  res.writeHead(200,{'Content-Type':'image/jpeg','Content-Length':data.length,'Cache-Control':'public, max-age=3600','X-Content-Type-Options':'nosniff'});
  return res.end(req.method==='HEAD'?undefined:data);
 }
 if((req.method==='GET'||req.method==='HEAD')&&u.pathname==='/assets/catafixia.webp'){
  let data;try{data=fs.readFileSync(path.join(__dirname,'assets','catafixia.webp'));}catch{return send(res,404,{error:'Imagen no disponible.'});}
  res.writeHead(200,{'Content-Type':'image/webp','Content-Length':data.length,'Cache-Control':'public, max-age=300','X-Content-Type-Options':'nosniff'});return res.end(req.method==='HEAD'?undefined:data);
 }
 if((req.method==='GET'||req.method==='HEAD')&&/^\/assets\/games\/[a-z0-9-]+\.webp$/.test(u.pathname)){
  const file=path.join(__dirname,'assets','games',path.basename(u.pathname));
  let data;try{data=fs.readFileSync(file);}catch{return send(res,404,{error:'Imagen no disponible.'});}
  res.writeHead(200,{'Content-Type':'image/webp','Content-Length':data.length,'Cache-Control':'public, max-age=86400'});
  return res.end(req.method==='HEAD'?undefined:data);
 }
 if((req.method==='GET'||req.method==='HEAD')&&u.pathname.startsWith('/assets/')&&individualTeamLogos.has(u.pathname.slice('/assets/'.length))){
  const name=u.pathname.slice('/assets/'.length);let data;try{data=fs.readFileSync(path.join(__dirname,'assets',name));}catch{return send(res,404,{error:'Logo no disponible.'});}
  res.writeHead(200,{'Content-Type':'image/webp','Content-Length':data.length,'Cache-Control':'public, max-age=300','X-Content-Type-Options':'nosniff'});
  return res.end(req.method==='HEAD'?undefined:data);
 }
 if((req.method==='GET'||req.method==='HEAD')&&u.pathname==='/assets/teams/team-artwork.webp'){
  if(!teamArtwork)return send(res,404,{error:'Ilustraciones de equipos pendientes.'});
  res.writeHead(200,{'Content-Type':'image/webp','Content-Length':teamArtwork.length,'Cache-Control':'public, max-age=300','X-Content-Type-Options':'nosniff'});
  return res.end(req.method==='HEAD'?undefined:teamArtwork);
 }
 if((req.method==='GET'||req.method==='HEAD')&&u.pathname.startsWith('/assets/teams/')){
  const name=u.pathname.slice('/assets/teams/'.length);if(!teamLogoFiles.has(name))return send(res,404,{error:'No encontrado.'});
  let data;try{data=fs.readFileSync(path.join(__dirname,'assets','teams',name));}catch{return send(res,404,{error:'Escudo no disponible.'});}
  res.writeHead(200,{'Content-Type':'image/svg+xml; charset=utf-8','Content-Length':data.length,'Cache-Control':'public, max-age=300','X-Content-Type-Options':'nosniff','Content-Security-Policy':"default-src 'none'; style-src 'none'; sandbox"});
  return res.end(req.method==='HEAD'?undefined:data);
 }
 const musicId=/^\/api\/music\/([a-z0-9]+)$/.exec(u.pathname)?.[1];
 const customMusic=musicKeys.has(musicId);
 if(customMusic&&['PUT','DELETE'].includes(req.method))return await updateMusic(req,res,musicId);
 if((req.method==='GET'||req.method==='HEAD')&&(customMusic||['/assets/privilege.mp3','/assets/survival.mp3','/assets/assembly.mp3','/assets/draft2.mp3','/assets/bo5.mp3','/assets/champion.mp3','/assets/alliances.mp3','/assets/salvation.mp3','/assets/sudden-death.mp3','/assets/top4.mp3','/assets/lobby.mp3','/assets/fallguys.mp3','/assets/soundtrack.mp3','/assets/groups-soundtrack.mp3','/assets/elimination-soundtrack.mp3','/assets/catafixia-offer.mp3','/assets/catafixia-go.mp3','/assets/prizes.mp3'].includes(u.pathname))){
  const file=customMusic?musicPath(musicId):path.join(__dirname,'assets',path.basename(u.pathname));let size;try{size=fs.statSync(file).size;if(!size)throw Error();}catch{return send(res,404,{error:'Soundtrack pendiente'});}
  let start=0,end=size-1,status=200;const headers={'Content-Type':'audio/mpeg','Accept-Ranges':'bytes'};
  if(req.headers.range){const m=/^bytes=(\d*)-(\d*)$/.exec(req.headers.range);if(!m||(!m[1]&&!m[2])){res.writeHead(416,{'Content-Range':'bytes */'+size});return res.end();}if(m[1]){start=Number(m[1]);if(m[2])end=Math.min(Number(m[2]),end);}else start=Math.max(0,size-Number(m[2]));if(start>=size||start>end){res.writeHead(416,{'Content-Range':'bytes */'+size});return res.end();}status=206;headers['Content-Range']=`bytes ${start}-${end}/${size}`;}
  headers['Content-Length']=end-start+1;res.writeHead(status,headers);if(req.method==='HEAD')return res.end();const stream=fs.createReadStream(file,{start,end});stream.on('error',()=>res.destroy());res.on('close',()=>stream.destroy());return stream.pipe(res);
 }
 if(u.pathname!=='/api/draft')return send(res,404,{error:'No encontrado.'});
 advanceExpiredPick();advanceExpiredLineups();advanceExpiredAssembly();advanceAllianceNegotiation();advanceFeedbackTimers();advancePrizeTimer();
 const who=requestRole(req);
 if(req.method==='GET')return send(res,200,snapshot(req,who));
 if(req.method==='POST'){
  if(!bearerToken(req)&&(req.headers['x-burundis-action']!=='draft'||(req.headers.origin&&req.headers.origin!==redirectURL?.origin)))return send(res,403,{error:'Origen inválido.'});
  const a=await read(req); // Recheck credentials and deadline after awaiting the request body.
  const now=Date.now();advanceExpiredPick(now);advanceExpiredLineups(now);advanceExpiredAssembly(now);advanceAllianceNegotiation(now);advanceFeedbackTimers(now);advancePrizeTimer(now);
  const currentRole=requestRole(req);
  if(currentRole!==who)return send(res,403,{error:'Credencial revocada.'});
  const user=identity(req),actor=a.type==='betaFinalVote'?communityActor(user):participantName(user);
  const participantAction=['betaChooseSave','betaLastSave','betaVote','betaPrivilege','betaPick','betaFinalVote','betaFinalPick','betaPairOffer','betaPairRespond','betaPairCancel','betaLaterLineup','betaSelectGame','prizeSpin','prizeReveal','prizeCata','prizeConfirm','prizeNext'].includes(a.type)&&!!actor;
  if(who==='viewer'&&!participantAction)return send(res,403,{error:'Acceso de solo lectura.'});
  if(who!=='host'&&!['pick','groupLineup','groupRoulette','betaSelectGame'].includes(a.type)&&!participantAction)return send(res,403,{error:'Solo el organizador puede hacer esto.'});
  if(a.type==='pick'&&who!=='host'&&String(current(record.state))!==who)return send(res,403,{error:'No es tu turno.'});
  const next=structuredClone(record);
  if(a.type==='rotate'&&who==='host'){next.epoch=token();next.state.rev++;}
  else {apply(next.state,a,who,now,max=>crypto.randomInt(max),actor);if(a.type==='reset')next.epoch=token();}
  commitEvent(next,a);return send(res,200,snapshot(req,requestRole(req)));
 }
 return send(res,405,{error:'Método inválido.'});
 }catch(e){return send(res,400,{error:e.message});}}).listen(process.env.PORT||3000,'0.0.0.0',()=>console.log('Burundis Draft en puerto '+(process.env.PORT||3000)));
