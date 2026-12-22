'use strict';
const {captainIdentity,teamIndices,teamLabel,teamCount,topFourRounds,finalTable,topFourPlace,topFourPoints}=require('./model');

// Format only public game data. Never forward the action, state, ballots or offers.
const list=names=>names.join(', ');
const side=g=>g.members.length===1&&g.members[0]===g.name?g.name:g.name+' ('+list(g.members)+')';
const stages={rescue:'FFA de rescate',salvation:'FFA de Salvación',survival:'Supervivencia',survivalTie:'Muerte súbita',alliances:'Alianzas',top4:'Top 4',odd:'Clasificación individual'};
function drawMessage(t,p){
 const names=p.teams.map(i=>typeof i==='string'?i:p.stage==='alliances'?t.pairs[i].join(' + '):captainIdentity(t.teams[i].captain,i).name);
 const title=p.stage==='top4'&&t.finale?.rounds.length>=topFourRounds(t)?'Desempate del Top 4':stages[p.stage];
 return '🎲 **'+title+' · '+p.game+'** · '+p.format+'\n'+names.join(p.mode==='ffa'?' · ':' vs ');
}
function topResult(t){
 const f=t.finale,tie=f.ties.length>0,r=tie?f.ties.at(-1):f.rounds.at(-1);
 const {table,scores,tied}=finalTable(t,f);
 const places=r.order.map((n,i)=>topFourPlace(r,i)+'.º '+n+(tie?'':' (+'+topFourPoints(r,i)+')'));
 const lines=['🏅 **Top 4 · '+(tie?'Desempate':f.rounds.length+'/'+topFourRounds(t))+' · '+r.name+'**',places.join(' · ')];
 if(!tie)lines.push('Puntos acumulados · '+table.map(n=>n+' '+scores.get(n)).join(' · '));
 if(tied)lines.push('Desempate pendiente · '+list(tied));
 return lines.join('\n');
}
function sceneMessage(t,p,scene,index){
 const {kind,title,subtitle,groups}=scene;
 const names=()=>groups.map(side).join(' · ');
 const f=t.finale;
 switch(kind){
  case 'privilege':return '👑 **Privilegio del Vencedor** · '+t.leader+' decide si conserva a '+subtitle+'.';
  case 'assembly':return '🗳️ **Asamblea Burundis** · '+(t.protected?t.leader+' conserva su equipo.':'Se disuelven los tres equipos.')+' Se eligen '+(t.protected?2:3)+' capitanes. Tienen 5 minutos para votar.';
  case 'captains':return '🛡️ **Segundo draft** · Nuevos capitanes · '+list(groups.map(g=>g.captain))+(t.protected?'\nEquipo protegido · '+t.protected.captain:'');
  case 'teams':return '🔥 **Supervivencia** · '+subtitle+'\n'+groups.map(side).join('\n');
  case 'pairs':return t.phase==='alliances'?'🤝 **Alianzas confirmadas**\n'+groups.map(side).join('\n'):null;
  case 'match':
   if(!t.pendingRound&&t.phase==='rescue')return '🛟 **FFA de rescate** · Una partida por la última plaza\n'+list(t.remaining);
   if(!t.pendingRound&&t.phase==='salvation')return '🛟 **FFA de Salvación** · '+subtitle+'\n'+list(t.remaining);
   if(t.pendingRound?.lineupLocked)return '🎮 **'+title+'** · '+names();
   return null; // The wheel already announced individual games.
  case 'win':{
   if(p.bo5){
    const finalists=finalTable(t,f).table.slice(0,2);
    const score=finalists.map(n=>n+' '+f.wins.filter(x=>x===n).length).join(' — ');
    return '🏆 **BO5 · '+subtitle+'** · Gana '+f.wins.at(-1)+'\n'+score;
   }
   if(t.history.at(-1)?.stage==='rescue'&&t.phase==='privilege')return '🛟 **'+names()+' vuelve al reto** · '+subtitle+' · 12 clasificados.';
   const stage=t.pendingRound?.winner?'salvation':t.history.at(-1)?.stage;
   return '🏆 **'+stages[stage]+' · '+subtitle+'** · Gana '+names()+(t.pendingRound?.winner?'\n'+t.pendingRound.winner+' elige a quién salvar.':'');
  }
  case 'lives':return '❤️ **Vidas restantes** · '+groups.map(g=>g.name+' '+g.detail).join(' · ');
  case 'tie':return '⚔️ **'+title+'** · '+names();
  case 'qualify':
   if(p.bo5)return '🎮 **'+title+'** · '+groups[0].name;
   if(t.history.at(-1)?.stage==='salvation')return '🛟 **A salvo** · '+title+' · '+subtitle+(t.phase==='lastSave'?'\n'+t.lastChooser+' elige la sexta plaza.':'');
   return '✅ **'+title+'** · '+names();
  case 'out':{
   // A team ceremony contains an overview and one scene per member.
   if(p.bo5)return '🥈 **Segundo lugar** · '+names()+' termina su participación.';
   if(p.scenes[index+1]?.kind==='out')return null;
   const out=new Set(p.scenes.filter(x=>x.kind==='out').flatMap(x=>x.groups.flatMap(g=>g.members)));
   return '👋 **Fin de la participación** · '+list([...out]);
  }
  case 'final':return '⭐ **Top 4** · '+subtitle+'\n'+names();
  case 'rank':return topResult(t);
  case 'finalIntro':return '⚔️ **Gran Final BO5** · '+groups.map(g=>g.name).join(' vs ')+'\n'+groups[0].name+' elige dos juegos y '+groups[1].name+' elige uno.';
  case 'finalRandom':return '🎲 **El Reto Burundis ha hablado** · '+groups[0].name+' será el quinto juego.';
  case 'finalClash':return '🎮 **Gran Final · Juego '+(f.wins.length+1)+'** · '+subtitle;
  case 'champion':return '👑 **¡'+f.champion+' es campeón del Reto Burundis!**\n'+subtitle+' · Subcampeón · '+finalTable(t,f).table.slice(0,2).find(n=>n!==f.champion);
  default:return null;
 }
}

// The existing server clock drives the feed. Keep only pending announcements,
// so polls, votes, replayed ceremonies and unrelated edits cannot resend them.
function createFeed(send){
 let draw=null,scenes=[];
 const groupDraws=[];
 function tick(now){
  while(groupDraws.length&&groupDraws[0].at<=now)send(groupDraws.shift().text);
  if(draw&&draw.at<=now){const item=draw;draw=null;send(item.text);}
  while(scenes.length&&scenes[0].at<=now)send(scenes.shift().text);
 }
 function update(before,after,type,now){
  if(type==='reset'){groupDraws.length=0;draw=null;scenes=[];return;}
  tick(now);
  const old=before.later,t=after.later;
  if(type==='seedStart')send('👑 **Fall Guys** · Comienza la selección de '+teamCount(after)+' capitanes.');
  if(type==='seedWin')send('🏅 **Fall Guys · Corona '+after.seeding.winners.length+'/'+teamCount(after)+'** · '+after.seeding.winners.at(-1)+' será capitán.');
  if(type==='seedUndo'||type==='seedReset')send(type==='seedReset'?'↩️ Se reinició Fall Guys.':'↩️ Se retiró la última corona de Fall Guys.');
  if(type==='groupRoulette'){
   const r=after.groups.rounds.at(-1),teams=r.teams||teamIndices(after);
   const mode=r.mode==='ffa'?'FFA':teams.map(()=>r.size).join(' vs ');
   const text='🎲 **SORTEO DE JUEGO** — '+r.title+' · '+teams.map(i=>teamLabel(after,i)).join(' vs. ')+' · '+mode;
   groupDraws.push({at:r.roulette.revealAt,text});
  }
  if(!t)return;
  if(old?.phase==='draft2'&&t.cursor>old.cursor){
   const i=old.order[old.cursor],team=t.teams[i];
   send('🛡️ **Segundo draft** · '+team.captain+' suma a '+team.members.at(-1)+(type==='betaPick'?'':' (selección automática)'));
  }
  if(t.phase==='pairs'&&t.pairNegotiation&&!old?.pairNegotiation){
   send('🤝 **Formación de alianzas** · Tienen 3 minutos para formar parejas.\n'+list(t.remaining));
  }
  if(type==='betaLastSave')send('🛟 **Última salvación** · '+t.lastChooser+' eligió a '+t.saved.at(-1)+'.');
  if(type==='betaRecoverSalvation')send('🛟 **Se reanuda el FFA de Salvación** · '+list(t.remaining));
  if(type==='betaSelectGame'){
   const p=t.pendingRound;
   draw={at:p.revealAt,text:drawMessage(t,p)};
  }
  if(type==='betaCancelGame'){draw=null;send('↩️ Se canceló la ronda de '+old.pendingRound.game+'.');}
  if(type==='betaSurvivalMax'||type==='betaSurvivalOverride')send('⚙️ **Formato actualizado** · '+t.pendingRound.game+' · '+t.pendingRound.format);
  if(type==='betaFinalPick'){
   const picks=t.finale.picks,g=picks.at(-1);
   send('🎮 **BO5 · Juego '+picks.length+'** · '+g.owner+' eligió '+g.name+'.'+(picks.length===3?'\n🗳️ Votación abierta para el cuarto juego. Un voto por persona.':''));
  }
  const p=t.presentation;
  if(type==='betaCinemaReplay'||p?.id===old?.presentation?.id)return;
  if(type==='betaCinemaSkip'&&old?.presentation?.at!==null){while(scenes.length)send(scenes.shift().text);return;}
  scenes=[];
  if(!Number.isFinite(p?.at))return; // Wait for the host to start a manual ceremony.
  let at=p.at;
  p.scenes.forEach((scene,i)=>{
   const text=sceneMessage(t,p,scene,i);
   if(text)scenes.push({at,text});
   at+=scene.ms;
  });
  tick(now);
 }
 return {update,tick};
}
module.exports={createFeed};
