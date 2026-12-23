const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm'),m=require('../model');
const html=fs.readFileSync(require.resolve('../index.html'),'utf8');
const code=html.slice(html.indexOf(' function setPhase(){'),html.indexOf(" window.addEventListener('rb-audio-sync'"));
test('prize music starts while the next cinematic is ready, and stops afterwards',()=>{
 const state={prizes:{batches:[{}]},later:{phase:'survival',presentation:{transition:true,manual:true,at:0,scenes:[]}}};
 const log=[],audio={src:'survival',getAttribute(){return this.src;},load(){},pause(){log.push('pause');}};
 const ctx=vm.createContext({...m,state,serverNow:()=>1e9,audio,phaseSource:id=>id,el:()=>({}),labels:{prizes:'Premios',survival:'Supervivencia'},status:{},apply(){},start(){log.push('start '+audio.src);},held:false,rbSceneHold:false,rbSceneAudio:null,activeFallenClose:null,phase:'survival',wantsPlayback:true});
 assert.equal(m.transitionStatus(state.later,1e9),'ready');
 vm.runInContext(code,ctx);
 ctx.setPhase();assert.deepEqual(log,['pause','start prizes']);
 state.prizes.batches=[];ctx.setPhase();assert.equal(log.at(-1),'pause');
});

test('a later prize round restarts the music although the pending cinematic holds it',()=>{
 const state={prizes:{batches:[{}]},later:{phase:'survival',presentation:{transition:true,manual:true,at:0,scenes:[]}}};
 const log=[],audio={src:'prizes',paused:true,getAttribute(){return this.src;},load(){},pause(){log.push('pause');}};
 const ctx=vm.createContext({...m,state,serverNow:()=>1e9,audio,phaseSource:id=>id,el:()=>({}),labels:{prizes:'Premios'},status:{},apply(){},start(){log.push('start');},held:false,rbSceneHold:true,rbSceneAudio:null,activeFallenClose:null,phase:'prizes',wantsPlayback:true});
 vm.runInContext(code,ctx);
 ctx.setPhase();assert.deepEqual(log,['start']);
});
