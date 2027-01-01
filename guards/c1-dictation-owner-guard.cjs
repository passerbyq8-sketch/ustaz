'use strict';
// D27 kept the dictation for the owner alone. VOICE3-M6 (29 Dec 2026, the owner's order) opens the microphone button to every adult by the
// call's own rights -- the consent, and no child's profile -- and this guard was cut again with it: what refused a reader without the
// token now refuses a reader without the consent and a child, at every seat, and the token is asked for at none. With it stand the rows of
// VOICE3-M1 (every end of a recording gives the text or a line) and M2 (the text is added to what stands in the box at that moment).
// EXECUTED: the client's own startListening, stopListening, the dictation's functions and its effect, against a microphone, a recorder and
// a service that are all made here, on a clock of its own.
const fs=require('fs'),path=require('path'),assert=require('assert/strict');
const FILE=process.env.C1_CLIENT||path.join(__dirname,'../app.jsx');
const source=fs.readFileSync(FILE,'utf8');
const ast=require('@babel/parser').parse(source,{sourceType:'script',plugins:['jsx']}),fns={},consts={};
let effect='';
function walk(n){if(!n||typeof n!=='object')return;if(n.type==='VariableDeclarator'&&n.id.type==='Identifier'&&n.init){if(n.init.type==='ArrowFunctionExpression')fns[n.id.name]=source.slice(n.init.start,n.init.end);else consts[n.id.name]=source.slice(n.init.start,n.init.end);}
 if(n.type==='CallExpression'&&n.callee.name==='useEffect'&&n.arguments[0]){const t=source.slice(n.arguments[0].start,n.arguments[0].end);if(t.length<700&&t.includes('stopDictAll()')&&t.includes('dictLineRef'))effect=t;}
 for(const [k,v]of Object.entries(n))if(!['loc','start','end','extra'].includes(k)){if(Array.isArray(v))v.forEach(walk);else if(v&&typeof v.type==='string')walk(v);}}
walk(ast);
const num=n=>Number(consts[n])||undefined;
const HEARD='heard',SILENT='لم أسمعك، حاول مرّةً أخرى.';
function make(o){
 const c={mic:0,recorders:0,sends:0,token:0,lines:[],bytes:[],listening:[],wait:[]};let box=o.box||'',now=0,n=0,consent=o.consent!==false;const timers=[];
 const setT=(fn,ms,every)=>{timers.push({id:++n,t:now+(ms||0),fn,every});return n;},clearT=id=>{const i=timers.findIndex(x=>x.id===id);if(i>=0)timers.splice(i,1);};
 const target=()=>{const subs={};return{addEventListener:(e,f)=>{(subs[e]=subs[e]||[]).push(f);},removeEventListener:()=>{},fire(e,x){(subs[e]||[]).forEach(f=>f(x||{type:e}));if(typeof this['on'+e]==='function')this['on'+e](x||{type:e});}};};
 const streams=[],recs=[];
 const openStream=()=>{const track=Object.assign(target(),{readyState:'live',muted:false,stop(){this.readyState='ended';}});const s={track,getTracks:()=>[track],getAudioTracks:()=>[track]};streams.push(s);return s;};
 function Recorder(s){c.recorders++;const r=Object.assign(target(),{state:'inactive',mimeType:'audio/webm',stream:s,start(){r.state='recording';const piece=()=>{if(r.state==='recording'){r.fire('dataavailable',{data:new Blob([new Uint8Array(1000)])});setT(piece,250);}};setT(piece,250);},
  stop(){if(r.state==='inactive')return;r.state='inactive';setT(()=>{r.fire('dataavailable',{data:new Blob([new Uint8Array(500)])});r.fire('stop');},0);}});recs.push(r);return r;}
 const refs={},base={
  hasFounderToken:()=>{c.token++;return !!o.token||process.env.C1_TOKEN==='1';},hasValidAIConsent:()=>consent,childVoiceBlocked:()=>!!o.child,showChildVoiceNotice:()=>{c.lines.push('child');},EZ_SPEECH_NO_CONSENT:'consent',
  setVoiceError:v=>{const t=typeof v==='function'?v(''):v;if(t)c.lines.push(t);},showCallError:v=>{c.lines.push(v);},setAiConsent:()=>{c.lines.push('the consent screen');},aiConsentStatus:()=>'',
  setIsListening:v=>{c.listening.push(v);},setDictWait:v=>{base.dictWait=v;c.wait.push(v);},dictWait:false,isSpeaking:false,isLoading:false,stopSpeaking:()=>{},
  get input(){return o.stale?(o.box||''):box;},setInput:v=>{box=typeof v==='function'?v(box):v;},joinSpeech:(a,b)=>[a,b].filter(x=>x&&String(x).trim()).join(' '),
  inputElRef:{current:{}},profileRef:{current:{age:30}},deriveCaps:()=>({band:'adult'}),
  navigator:{mediaDevices:{getUserMedia:async()=>{c.mic++;if(o.permission)await new Promise(r=>setT(r,o.permission));return openStream();}}},MediaRecorder:Recorder,pickRecMime:()=>({}),Blob,AbortController,Date:{now:()=>now},
  setTimeout:(f,ms)=>setT(f,ms),clearTimeout:clearT,setInterval:(f,ms)=>setT(f,ms,ms||1),clearInterval:clearT,console:{error:()=>{},warn:()=>{},log:()=>{}},
  blobToBase64:async b=>{c.bytes.push(b.size);if(o.consentGoes==='encode')consent=false;return 'x';},
  aiFetch:async(url,q)=>{c.sends++;if(o.reply)await new Promise((r,no)=>{setT(r,o.reply);if(q&&q.signal)q.signal.addEventListener('abort',()=>no(new Error('aborted')));});return {ok:true,status:200,json:async()=>({text:HEARD}),text:async()=>''};},
  sttErrorMessage:s=>'stt '+s,micErrorMessage:e=>'mic (رمز: '+(e&&e.name)+')',ezX:t=>t,EZ_LANG:'ar',EZ_LANG_FALLBACK:'ar',EZIK_BANNER_MS:6000,
  VOICE3_DICTATE:consts.VOICE3_DICTATE==='true',VOICE3_CALL:true,STT_DICT_MS:num('STT_DICT_MS'),DICT_MOST_MS:num('DICT_MOST_MS'),DICT_LEAST_BYTES:num('DICT_LEAST_BYTES'),DICTATE_CLOUD:true,
 };
 const names=['startListening','stopListening','startCloudDictation','stopCloudDictation','endDictation','stopDictAll','mayDictate','sayNoRight','dictMicLine','callWriteDown'].filter(k=>fns[k]);
 const scope=new Proxy(base,{has:(t,k)=>typeof k==='string'&&!names.includes(k)&&k!=='run',get:(t,k)=>{if(k===Symbol.unscopables)return undefined;if(k in t)return t[k];if(/Ref$/.test(String(k)))return refs[k]||(refs[k]={current:k==='dictChunksRef'?[]:null});if(k in globalThis)return globalThis[k];return ()=>{};},set:(t,k,v)=>{t[k]=v;return true;}});
 const run=new Function('scope','with(scope){'+names.map(k=>'const '+k+'='+fns[k]+';').join('\n')+'\nreturn {'+names.join(',')+',effect:'+(effect||'()=>{}')+'};}')(scope);
 const drain=async()=>{for(let i=0;i<12;i++)await new Promise(r=>setImmediate(r));};
 const until=async t=>{await drain();for(let g=0;g<20000;g++){timers.sort((a,b)=>a.t-b.t||a.id-b.id);if(!timers.length||timers[0].t>t)break;const x=timers.shift();now=x.t;if(x.every)timers.push({...x,t:now+x.every});x.fn();await drain();}now=t;};
 return {c,run,until,streams,recs,base,now:()=>now,box:()=>box,type:t=>{box=t;},withdraw:()=>{consent=false;},live:()=>streams.filter(s=>s.track.readyState==='live').length};
}
const rows=[];const row=(name,fn)=>rows.push([name,fn]);
row('M6 an adult without a token: the button records, and his words come to the box',async()=>{const f=make({});f.run.startListening();await f.until(2000);assert.equal(f.c.mic,1);assert.equal(f.c.recorders,1);f.run.stopListening();await f.until(4000);assert.equal(f.box(),HEARD);assert.equal(f.c.sends,1);assert.equal(f.live(),0);});
row('M6 ...and the token is asked for nowhere on the way',async()=>{const f=make({});f.run.startListening();await f.until(2000);f.run.stopListening();await f.until(4000);assert.equal(f.box(),HEARD);assert.equal(f.c.token,0);assert(source.includes('recognition.ezikFounderOnly = !VOICE3_DICTATE;'),'the device engine\'s mark follows the constant');});
row('M6 without the consent, and for a child with a token or without: no microphone, no recorder, nothing sent, at either seat',async()=>{for(const o of [{consent:false},{child:true},{child:true,token:true},{consent:false,token:true}])for(const seat of ['startListening','startCloudDictation']){const f=make(o);await f.run[seat]();await f.until(3000);assert.deepEqual([f.c.mic,f.c.recorders,f.c.sends],[0,0,0],JSON.stringify(o)+seat);assert(f.c.lines.length>0,'with a word');}});
row('M6 the consent that goes while the permission is waited for refuses the recording, and one that goes while it records sends nothing: each with a word',async()=>{const f=make({permission:1000});f.run.startListening();await f.until(500);f.withdraw();await f.until(3000);assert.equal(f.c.recorders,0);assert.equal(f.live(),0);assert(f.c.lines.length>0);const g=make({});g.run.startListening();await g.until(2000);g.withdraw();await g.until(5000);assert.equal(g.c.sends,0);assert.equal(g.live(),0);assert(g.c.lines.length>0);});
row('M1 the track ends while it records and nobody taps: the text comes',async()=>{const f=make({});f.run.startListening();await f.until(2000);f.streams[0].track.readyState='ended';f.recs[0].stop();f.streams[0].track.fire('ended');await f.until(5000);assert.equal(f.box(),HEARD);assert(f.c.bytes[0]>=6000);assert.equal(f.c.listening.at(-1),false);});
row('M1 the recorder raises its own error and nobody taps: the text comes and the microphone is let go of',async()=>{const f=make({});f.run.startListening();await f.until(2000);f.recs[0].fire('error');await f.until(5000);assert.equal(f.box(),HEARD);assert.equal(f.live(),0);assert.equal(f.c.sends,1);});
row('M1 a tap at once, under 1,500 bytes, says that nothing was heard',async()=>{const f=make({});f.run.startListening();await f.until(100);f.run.stopListening();await f.until(3000);assert.deepEqual(f.c.lines,[SILENT]);assert.equal(f.c.sends,0);});
row('M1 a tap while the permission is waited for opens no second microphone',async()=>{const f=make({permission:1000});f.run.startListening();await f.until(300);f.run.startListening();await f.until(2500);assert.equal(f.c.mic,1);assert.equal(f.c.recorders,1);});
row('M1 no answer in 25 seconds ends with a line',async()=>{const f=make({reply:9e6});f.run.startListening();await f.until(2000);f.run.stopListening();await f.until(2000+24000);assert.equal(f.c.lines.length,0);await f.until(2000+26000);assert.equal(f.c.lines.length,1);assert.equal(f.box(),'');assert.equal(f.c.wait.at(-1),false);});
row('M1 the reader leaves the chat, or his question goes: the recording ends and the microphone is let go of; the text is in the box when he is back',async()=>{assert(effect,'the effect');for(const go of [b=>{b.inputElRef.current=null;},b=>{b.isLoading=true;}]){const f=make({});f.run.startListening();await f.until(2000);go(f.base);f.run.effect();await f.until(5000);assert.equal(f.live(),0);assert.equal(f.box(),HEARD);}});
row('M4 two minutes end it by themselves, with the text',async()=>{const f=make({});f.run.startListening();await f.until(119000);assert.equal(f.c.sends,0);await f.until(125000);assert.equal(f.c.sends,1);assert.equal(f.box(),HEARD);});
row('M2 what he types while the text is on its way stays, and the text is added after it',async()=>{const f=make({box:'before',reply:3000});f.run.startListening();await f.until(2000);f.run.stopListening();await f.until(3000);f.type('before and typed');await f.until(8000);assert.equal(f.box(),'before and typed '+HEARD);});
row('M2 the text never goes to a question already sent: it comes to the emptied box',async()=>{const f=make({box:'asked',reply:3000});f.run.startListening();await f.until(2000);f.run.stopListening();await f.until(3000);f.type('');await f.until(8000);assert.equal(f.box(),HEARD);});
// VOICE7-S3 (2027-01-01): two repairs of VOICE3 that no row saw when they were undone in a copy (VOICE6, A3: M1-ended, M2-box).
row('S3 M1-ended the track ends and the recorder says nothing: the recording ends at once by the track\'s own event, and without the event by the watch; the text comes',async()=>{
 const f=make({});f.run.startListening();await f.until(2100);f.streams[0].track.readyState='ended';f.streams[0].track.fire('ended');await f.until(2200);assert.equal(f.c.listening.at(-1),false,'the event ends it at once');await f.until(6000);assert.equal(f.box(),HEARD);assert.equal(f.c.sends,1);
 const g=make({});g.run.startListening();await g.until(2100);g.streams[0].track.readyState='ended';await g.until(2400);assert.equal(g.c.listening.at(-1),true,'no event: the watch has not looked yet');await g.until(2600);assert.equal(g.c.listening.at(-1),false,'the watch ends it');await g.until(6000);assert.equal(g.box(),HEARD);});
row('S3 M2-box the text is added to the box as it stands when the text arrives, not as it stood when the recording began',async()=>{const f=make({box:'before',reply:3000,stale:true});f.run.startListening();await f.until(2000);f.run.stopListening();await f.until(3000);f.type('before and typed');await f.until(8000);assert.equal(f.box(),'before and typed '+HEARD);});
row('M3 while the text is on its way a press starts nothing',async()=>{const f=make({reply:3000});f.run.startListening();await f.until(2000);f.run.stopListening();await f.until(3000);assert.equal(f.c.wait.at(-1),true);f.run.startListening();await f.until(8000);assert.equal(f.c.mic,1);assert.equal(f.c.wait.at(-1),false);});
row('M5 no line of a diagnosis is left in the client',async()=>{assert(!/DBG [A-F] /.test(source));});
(async()=>{let bad=0;for(const [name,fn]of rows){try{await fn();console.log('  [PASS] '+name);}catch(e){bad++;console.log('  [FAIL] '+name+' -- '+String(e.message).split('\n')[0].slice(0,160));}}
 // two deliberate breaks, which the rows must see: a seat without its right, and a recorder nobody listens to
 if(!process.env.C1_CLIENT){const keep={...fns};const caught=async(k,a,b,r)=>{if(!keep[k]||!keep[k].includes(a)){bad++;console.log('  [FAIL] the break in '+k+' has nothing to break');return;}fns[k]=keep[k].replaceAll(a,b);let red=false;try{await rows.find(x=>x[0].startsWith(r))[1]();}catch(e){red=true;}fns[k]=keep[k];if(red)console.log('  [PASS] the break in '+k+' is caught');else{bad++;console.log('  [FAIL] the break in '+k+' is not caught');}};
  await caught('startCloudDictation','|| childVoiceBlocked()','','M6 without the consent, and for a child');
  await caught('mayDictate','&& hasValidAIConsent()','','M6 the consent that goes while');
  await caught('startCloudDictation',"mr.addEventListener('error', end);",'','M1 the recorder raises');
  await caught('startCloudDictation',"stream.getTracks().forEach((t) => t.addEventListener('ended', end));",'','S3 M1-ended');
  await caught('startCloudDictation',"|| stream.getTracks().some((t) => t.readyState === 'ended')) end();",') end();','S3 M1-ended');
  await caught('endDictation','setInput((cur) => joinSpeech(cur, wrote.text))','setInput(joinSpeech(input, wrote.text))','S3 M2-box');}
 console.log(bad?'FAIL '+bad:'C1 dictation: every adult by the call\'s own rights, every end with the text or a line PASS');process.exitCode=bad?1:0;})();
