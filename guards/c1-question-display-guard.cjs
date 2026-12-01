'use strict';
// D3: both shipped renderers; all declared numeral systems and exact answer text.
const fs=require('fs'),path=require('path'),vm=require('vm'),assert=require('assert/strict'),{parseHTML}=require('linkedom'),parser=require('@babel/parser');
const root=path.join(__dirname,'..'),read=f=>fs.readFileSync(path.join(root,f),'utf8'),journey=read('quest-theme/journey.js'),legacy=read('quest-test.html'),app=read('app.jsx');
const decl=parser.parse(app,{sourceType:'script',plugins:['jsx']}).program.body.flatMap(n=>n.type==='VariableDeclaration'?n.declarations:[]).find(d=>d.id.name==='EZ_LANGUAGE_TABLE');
const langs=vm.runInNewContext('('+app.slice(decl.init.start,decl.init.end)+')');
function helpers(src){const a=src.indexOf('// D3 QUESTION DISPLAY START'),b=src.indexOf('// D3 QUESTION DISPLAY END',a);assert(a>=0&&b>a,'question helpers exist');return src.slice(a,b);}
// A full script supplies exact function ranges without confusing braces in strings/templates.
const statements=parser.parse(journey,{sourceType:'script'}).program.body[0].expression.callee.body.body;
const jfn=name=>{const n=statements.find(n=>n.type==='FunctionDeclaration'&&n.id.name===name);assert(n,name);return journey.slice(n.start,n.end);};
const legacyScript=Array.from(legacy.matchAll(/<script(?:\s[^>]*)?>([\s\S]*?)<\/script>/g)).map(m=>m[1]).find(s=>s.includes('function paintQ()'));assert(legacyScript);
const lbody=parser.parse(legacyScript,{sourceType:'script'}).program.body;
const lfn=name=>{const n=lbody.find(n=>n.type==='FunctionDeclaration'&&n.id.name===name);assert(n,name);return legacyScript.slice(n.start,n.end);};
function verify(jhelpers){
 for(const lang of langs){
  const appBase=lang.digits==='arab-indic'?0x660:lang.digits==='arab-ext'?0x6f0:lang.digits==='beng'?0x9e6:0x30;
  for(const [kind,code]of [['journey',jhelpers],['legacy',helpers(legacy)]]){
   // Album decision 1 (owner, 2026-11-28): digits 123 for the Arabic reader of the Journey. Owner decision 11
   // (2026-12-01): for every reader of the Journey; the legacy renderer (quest-test.html) keeps the app's declared numerals.
   const base=kind==='journey'?0x30:appBase;
   const expected=n=>String(n).replace(/[0-9]/g,d=>String.fromCharCode(base+Number(d)));
   const {document}=parseHTML('<html><body><div id="opts"></div><div id="act"></div><p id="prog"></p></body></html>');
   const values=['Choice one','Choice two','Choice three','Choice four','Choice five','Choice six'],data=[0,0,0,'Question?',values,2],q={index:0,slotIndex:6,showTeams:new Set(),selected:null,answerRevealed:false,burned:new Set()};
   const scope={document,window:{KunuzUIText:t=>t},localStorage:{getItem:()=>lang.code},M:{settings:{options:'shown'},question:q,slots:Array.from({length:12})},global:{DATA:{qs:[data]}},game:'test',played:()=>6,esc:s=>String(s),catName:()=>'',button:(text,act,cls,attrs)=>'<button '+attrs+'>'+text+'</button>',
    $:id=>document.getElementById(id),P:{revealed:true,picked:null},cur:()=>data,tooSoon:()=>false,confirmA:()=>{},el:(tag,cls,text)=>{const e=document.createElement(tag);e.className=cls;if(text!==undefined)e.textContent=text;return e;}};
   vm.runInNewContext(code,scope);
   assert.equal(vm.runInNewContext('kzQuestionDigits(712)',scope),expected(712),lang.code+' '+kind+' numeral set');
   if(kind==='journey'){
    vm.runInNewContext(['shownOptions','questionText','answers','quizQuestion'].map(jfn).join('\n')+'\nglobalThis.rendered=quizQuestion();',scope);
    const dom=parseHTML(scope.rendered).document;const counter=dom.querySelector('.j-quiz-position');assert(counter.textContent.includes(expected(7)+' ')&&counter.textContent.endsWith(expected(12)));assert.equal(counter.getAttribute('translate'),'no');
    const labels=Array.from(dom.querySelectorAll('.j-letter'),el=>el.textContent);assert.deepEqual(labels,['ar','fa'].includes(lang.code)?['\u0623','\u0628','\u062c','\u062f','\u0647\u0640','\u0648']:['A','B','C','D','E','F']);
    assert.deepEqual(Array.from(dom.querySelectorAll('[data-choice]'),el=>el.textContent),values);
   }else{
    vm.runInNewContext(lfn('paintQ')+'\npaintQ();',scope);const labels=Array.from(document.querySelectorAll('.kz-choice-letter'),el=>el.textContent.trim());assert.deepEqual(labels,['ar','fa'].includes(lang.code)?[]:['A','B','C','D','E','F']);
    for(const line of legacyScript.split('\n').filter(l=>l.includes('$("prog").textContent='))) {scope.G={asked:6,total:12};vm.runInNewContext(line,scope);assert(document.getElementById('prog').textContent.endsWith(expected(12)));}
   }
   assert.deepEqual(data[4],values,'bank choices unchanged');
  }
 }
}
// Owner decision 11 (2026-12-01): Journey's room converter (latinChrome*, the Hanna room's chrome and screen-reader names,
// and the purchase dialogs) runs for every reader. An English and a Persian reader get 0-9 in labels (Arabic-Indic and
// Persian digits); an Arabic reader is unchanged; bank text, names and text outside the room's containers are kept.
function roomDigits(src,lang,persian){
 const body=journeyStatements(src);
 const decl=['arabicReader','toLatinDigits'].map(n=>{const s=body.find(s=>s.type==='VariableDeclaration'&&s.declarations.some(d=>d.id.name===n));assert(s,n+' declared');return src.slice(s.start,s.end);}).join('\n');
 const a=src.indexOf('  // Part C (owner item 2'),b=src.indexOf('  global.KunuzJourney = Object.freeze',a);assert(a>0&&b>a,'room converter block');
 const I=s=>s.replace(/[0-9]/g,d=>String.fromCharCode(0x660+Number(d))),F=s=>s.replace(/[0-9]/g,d=>String.fromCharCode(0x6f0+Number(d)));
 const bank='سورة '+I('3'),room='الغرفة ';
 const {document,window}=parseHTML('<html><body><div id="root"><header class="h_topBar_1"><span id="t">'+room+I('1234')+'</span></header>'+
  '<button id="l" aria-label="'+room+I('1234')+'"></button><button id="o" aria-label="X: '+bank+'"><span class="bank-text">'+bank+'</span></button>'+
  '<div class="s_score_1" id="s"><span class="n_name_1">'+I('3')+'</span> '+I('5')+'</div><p id="f">'+I('7')+'</p><p data-testid="setup-summary" id="u">'+I('6')+' · '+room+I('60')+'</p>'+
  '<div class="h_intro_1"><div class="h_stack_1"><p class="h_kicker_1" id="ik">'+bank+'</p><p class="h_big_1" id="ib">'+room+I('2')+'</p><p class="h_sub_1" id="io">'+room+(persian?F:I)('6')+'</p></div></div>'+
  '<div class="h_intro_1"><div class="h_stack_1"><p class="h_kicker_1">!</p><p class="h_big_1">'+room+'</p><p class="h_sub_1" id="in">'+room+I('3')+'</p><p class="h_sub_1">'+room+'</p></div></div>'+
  '<div class="h_intro_1 h_double_1"><div class="h_stack_1"><p class="h_kicker_1">'+bank+'</p><p class="h_big_1">'+room+'</p><p class="h_sub_1">'+room+'</p><div class="h_pills_1"><span class="b_badge_1" id="ip">'+room+'\u2066+'+I('2')+'\u2069</span></div></div></div>'+
  '<div data-testid="phone-game" data-phase="intro"><section class="x_big_1"><p class="x_bigTitle_1" id="pt">'+room+I('2')+'</p><p class="x_sub_1" id="ps">'+room+(persian?F:I)('6')+'\u060c '+bank+'</p></section></div>'+
  (persian?'<button id="p" aria-label="QR '+F('1234')+'"></button><div class="c_codeCard_2" id="c">'+F('48')+'</div>':'')+'</div></body></html>');
 const scope={document,global:lang==='ar'?{}:{KunuzQuestLang:lang},NodeFilter:{SHOW_TEXT:4},MutationObserver:window.MutationObserver,queueMicrotask,String};
 vm.runInNewContext(decl+'\n'+src.slice(a,b),scope);
 return new Promise(r=>setImmediate(r)).then(()=>{const $=id=>document.getElementById(id);return {cls:document.body.classList.contains('j-latn-digits'),t:$('t').textContent,l:$('l').getAttribute('aria-label'),o:$('o').getAttribute('aria-label'),s:$('s').textContent,f:$('f').textContent,u:$('u').textContent,
  ik:$('ik').textContent,ib:$('ib').textContent,io:$('io').textContent,in:$('in').textContent,ip:$('ip').textContent,pt:$('pt').textContent,ps:$('ps').textContent,
  p:persian?$('p').getAttribute('aria-label'):null,c:persian?$('c').textContent:null,want:{t:room+'1234',l:room+'1234',o:'X: '+bank,s:I('3')+' 5',f:I('7'),u:'6 · '+room+'60',p:'QR 1234',c:'48',ik:bank,ib:room+'2',io:room+'6',in:room+I('3'),ip:room+'\u2066+2\u2069',pt:room+'2',ps:room+'6\u060c '+bank}};});
}
function journeyStatements(src){return parser.parse(src,{sourceType:'script'}).program.body[0].expression.callee.body.body;}
async function verifyRooms(src){
 for(const [lang,persian] of [['ar',false],['en',true],['fa',true]]){
  const r=await roomDigits(src,lang,persian);
  assert.ok(r.cls,lang+' list markers 1 2 3');assert.equal(r.t,r.want.t,lang+' room chrome text');assert.equal(r.l,r.want.l,lang+' room label');
  assert.equal(r.o,r.want.o,lang+' a label quoting bank text keeps it');assert.equal(r.s,r.want.s,lang+' a score converts, a name inside it is kept');assert.equal(r.f,r.want.f,lang+' text outside the room containers is kept');assert.equal(r.u,r.want.u,lang+' the setup summary line');
  assert.equal(r.ib,r.want.ib,lang+' the host round intro: the round number');assert.equal(r.io,r.want.io,lang+' the host round intro line (of N)');assert.equal(r.ip,r.want.ip,lang+' a double-points pill');
  assert.equal(r.ik,r.want.ik,lang+' the intro category name is kept');assert.equal(r.in,r.want.in,lang+' the tie-break names line is kept');
  assert.equal(r.pt,r.want.pt,lang+' the phone intro: the round number');assert.equal(r.ps,r.want.ps,lang+' the phone intro sub line: of N in 0-9, the category name kept');
  if(persian){assert.equal(r.p,r.want.p,lang+' Persian digits in a label');assert.equal(r.c,r.want.c,lang+' Persian digits in the code card');}
 }
}
const code=helpers(journey),mutant=code.replace("var set = KZ_QUESTION_NUMERALS[kzQuestionLanguage()];","var set = 'arab';");
if(process.argv.includes('--mutant'))verify(mutant);
else{verify(code);assert.notEqual(mutant,code);assert.throws(()=>verify(mutant));const letters=code.replace("lang === 'ar' || lang === 'fa' ?",'true ?');assert.notEqual(letters,code);assert.throws(()=>verify(letters));
 const narrow=journey.replace("if (arabicReader || document.readyState !== 'loading') startLatinChrome();","if (arabicReader) startLatinChrome();");assert.notEqual(narrow,journey);
 const whole=journey.replace('parent.closest(LATIN_HEAD_ONLY) ? latinHead(node.nodeValue) : latinDigits(node.nodeValue)','latinDigits(node.nodeValue)');assert.notEqual(whole,journey);
 const names=journey.replace("'#root [class*=_intro_] [class*=_sub_]:last-child'","'#root [class*=_intro_] [class*=_sub_]'");assert.notEqual(names,journey);
 const rejects=(m,what)=>verifyRooms(m).then(()=>{throw new Error(what+' mutant survived');},e=>{if(/mutant survived/.test(e.message))throw e;});
 verifyRooms(journey).then(()=>rejects(narrow,'the Arabic-reader-only room converter')).then(()=>rejects(whole,'the whole phone intro line')).then(()=>rejects(names,'the tie-break names line')).then(()=>{
  console.log('PASS D3: both actual question/answer renderers in 24 languages; the Journey writes 0-9 for every reader, the legacy renderer the app numeral systems; A-F except unchanged Arabic/Persian; bank text preserved; forced-Arabic numeral/letter mutations rejected. Room digits (decision 11): English and Persian readers get 0-9 in labels, Arabic unchanged, bank text kept; the Hanna round intro (host and phone) and the double-points pills in 0-9 for every reader, the category name and team names kept (part D); the Arabic-only, whole-intro-line and names-line mutants rejected.');
 }).catch(e=>{console.error('FAIL '+e.message);process.exitCode=1;});}
