'use strict';

const assert = require('node:assert/strict');
const path = require('node:path');
const { pathToFileURL } = require('node:url');
const root = path.resolve(__dirname, '..');
const load = file => import(pathToFileURL(path.join(root, 'lib', file)).href);

// Written for this offline test. These descriptions and page numbers are not quotations from the catalogue books.
const examples = {
  deep: {
    question: 'عند إعادة سجل النسخ المستعار إلى صاحبه في دار الوثائق، كيف يثبت الكاتب التسليم ويعين مستلم السجل؟',
    pages: [
      'يكتب الناسخ وصف السجل الذي أعاده إلى دار الوثائق.',
      'يسجل الكاتب اسم مستلم السجل وتاريخ تسليمه في دفتر خاص.',
      'تحفظ نسخة من بيان التسليم مع وصف الأوراق التي أعيدت.',
    ],
    bad: 'يوضع ختم فضي على كل ورقة قبل خروجها من المخزن.',
    titles: ['نموذج سجل الإعارة', 'نموذج دفتر المستلمين', 'نموذج وصف الأوراق'],
  },
  scholar: {
    question: 'كيف يختلف وصف موضع الفسيلة المشتركة في سجل البستان عند تعيينه بالحدود أو بعلامة مرئية، وما دليل كل وصف؟',
    pages: [
      'يصف الكاتب موضع الفسيلة بحدي البستان وبالممر الذي يفصل بينهما.',
      'يصف الكاتب موضع الغرس بعلامة ثابتة تظهر بجوار الفسيلة.',
      'يعود الاختلاف في الوصف إلى بقاء العلامة أو تغيرها عند السقي.',
    ],
    bad: 'تثبت حلقة من الفضة حول كل فسيلة في فصل الشتاء.',
    titles: ['نموذج صفة البستان', 'نموذج علامات الغرس', 'نموذج اختلاف الوصف'],
  },
};
const caps = {deep: {steps:4, opens:10}, scholar: {steps:6, opens:14}};
const legacyCaps = {deep: {steps:4, opens:12}, scholar: {steps:7, opens:20}};
const book = 'FC-003660';
const publisher = 'النووي';
const noNetwork = async () => { throw Error('offline guard attempted a network call'); };
const turnTick = () => new Promise(resolve => setImmediate(resolve));
const normalized = v => String(v).replace(/<[^>]*>/gu, ' ').replace(/[\u064b-\u065f\u0670\u0640]/gu, '').replace(/[^\p{L}\p{N}]+/gu, ' ').trim();
const says = (text, passage) => normalized(text).includes(normalized(passage));
const cite = (s, ref) => s.replace(/[.]$/u, '') + ' [[' + ref + ']].';
const tool = (name, input) => ({name, input});
const evidence = {results:[], checks:[], budgets:[]};
let BW, diagnostics, api, registry, paragraphs, fatwa, tier, wireCards;

function sourcePage(spec, index) {
  const at = 99001 + index;
  return {kind:'lib_book', subjectId:book, bookId:book, recordId:book + ':fixture:' + at,
    bookTitle:spec.titles[index] || spec.titles[0], title:spec.titles[index] || spec.titles[0], author:publisher, publisher,
    headingPath:['وصف المادة'], locatorSpan:{volume:1,pageStart:at,pageEnd:at,numbering:'print'}, volume:1, page:at,
    text:spec.pages[index] || spec.pages[0], fullText:spec.pages[index] || spec.pages[0]};
}
function publicServices(spec, options = {}) {
  const pages = Array.from({length:options.count || 3}, (_,i) => sourcePage(spec, i));
  const observed = {active:0, peak:0, pageReads:[], searches:[], scholarSearches:[]};
  const begin = async () => { observed.active++; observed.peak = Math.max(observed.peak, observed.active); await turnTick(); };
  const deps = {
    async runTool(name, input, context) {
      await begin();
      try {
        observed.searches.push({name, query:input.query, bookIds:context?.bookIds});
        return {added:pages,calls:1,text:''};
      } finally { observed.active--; }
    },
    async readPage(loc) {
      await begin();
      try {
        observed.pageReads.push({...loc});
        const at = (Number(loc.seq ?? (Number(loc.page) - 99001 + 1)) - 1) + Number(loc.offset || 0);
        const page = pages[at];
        if (!page || options.blank?.includes(at)) return {ok:false,reason:'lib_page_not_found'};
        return {ok:true,bookId:book,total:pages.length,exact:true,
          page:{seq:at+1,seqs:[at+1],vol:1,page:99001+at,page_citable:true,numbering:'print',
            heading:page.title,body:page.fullText,foot:''}};
      } finally { observed.active--; }
    },
    async searchFatwas(context, input) {
      observed.scholarSearches.push({context,input});
      return {records:options.records || []};
    },
    async lookupHadith(matns) { return options.hadith?.(matns) || []; },
  };
  return {pages,deps,observed};
}

function replies({research, write, repair, seam=() => '', onCall}) {
  const calls=[];
  async function provider(o) {
    const phase = o.phase;
    const numbered = calls.filter(c => c.phase === phase).length;
    const record = {phase, index:numbered, model:o.body?.model, tools:(o.body?.tools || []).map(t => t.name)};
    calls.push(record);
    await onCall?.(o,record);
    const value = await ({research,write,repair,seam}[phase])?.(numbered,o);
    const response = {content:[],stop_reason:'end_turn',usage:{input_tokens:13,output_tokens:5}};
    if (phase === 'research' && Array.isArray(value) && value.length) {
      response.stop_reason = 'tool_use';
      response.content = value.map((t,i) => ({type:'tool_use',id:'tool_'+numbered+'_'+i,name:t.name,input:t.input}));
      return response;
    }
    if (phase !== 'research') assert.equal(typeof value, 'string', phase + ' stand-in has no reply');
    const text = typeof value === 'string' ? value : 'اكتمل البحث في المواد المطلوبة.';
    if (phase !== 'research' && o.onText) {
      for (const chunk of text.split(/(?=\[\[)|(?<=\[\[)/u).filter(Boolean)) {
        o.onText(chunk);
        await turnTick();
      }
    }
    response.content = [{type:'text',text}];
    return response;
  }
  return {provider, calls};
}

function providerResults(call) {
  const results = [];
  for (const m of call.body.messages || []) {
    for (const block of Array.isArray(m.content) ? m.content : []) {
      if (block.type !== 'tool_result') continue;
      const body = Array.isArray(block.content) ? block.content.map(c => c.text || '').join('') : block.content;
      if (typeof body === 'string') {
        try { results.push({...JSON.parse(body), fixtureToolUseId:block.tool_use_id}); } catch { /* a diagnostic failure message is not evidence */ }
      }
    }
  }
  return results;
}
function searchedHandles(call) {
  return providerResults(call).flatMap(result => (result.hits || []).map(h => h.handle));
}
function retrieveThenOpen(index, call) {
  if (!index) return [tool('search_library',{query:'وصف محل البحث'})];
  if (index === 1) {
    const handles=searchedHandles(call);
    assert.ok(handles.length >= 3, 'strong model sees the search handles');
    return handles.slice(0,3).map(handle => tool('read_page',{handle}));
  }
  return [];
}

async function drive({mode='deep', spec=examples[mode] || examples.deep, provider, services=publicServices(spec),
  setting='on', band='adult', language='ar', premium=true, signal, budget, oldOutput, beforeOld, reading, onEvent, extraDeps={}, withTakhrij=false,
  vercelEnv, requestHeaders=null, oldUsage={input_tokens:0,output_tokens:0}, takhrijNote=''}) {
  const started=Date.now(), frames=[], timeline=[];
  const response = {armEarlyRelease(){return true;}, end(){}, write(chunk) {
    const frame = JSON.parse(String(chunk).replace(/^data:\s*/u,'').trim());
    frames.push(frame);timeline.push({type:frame.type,stage:frame.stage,ms:Date.now()-started});
    onEvent?.(frame); return true;
  }};
  const wire = BW.createBw2Wire(response);
  let oldWrites = 0;
  const diag=diagnostics.createBw2Diagnostic({headers:{'x-ezik-diag':'1'}},{question:spec.question});
  const results={fatwa:[],encyclopedia:[],library:services.pages,lessons:[]};
  const gathered={results,report:Object.fromEntries(BW.BW2_SOURCES.map(k=>[k,{ms:0,hits:results[k].length,timedOut:false}])),
    libraryQuery:'',encyclopediaCold:false,chapter:null,asked:{fatwa:true,library:true,lessons:[]},
    parts:BW.questionParts(spec.question).map(p=>({...p,rows:[]}))};
  const runtime='STORED_FIQH';
  const pregather={question:spec.question,runtime,gathered:Promise.resolve(gathered),preTakhrij:null,events:[],startedAt:started,
    key:BW.bw2GatherKey(spec.question),cancel(){},cancelGather(){},cancelTakhrij(){}};
  const env={BW2_RETRIEVAL_MS:'45000',BW2_JUDGE_MS:'45000',...(setting === null ? {} : {RESEARCHER_V1:setting}),...(withTakhrij?{TAKHRIJ_V1:'on'}:{}),...(vercelEnv === undefined ? {} : {VERCEL_ENV:vercelEnv}),...(extraDeps.extraEnv || {})};
  const deps={...services.deps,now:Date.now,fetchImpl:noNetwork,searchStoredCorpus:async()=>({records:[]}),
    warmEncyclopedia:async()=>true,encyclopediaReady:()=>true,encyclopediaRow:x=>x,scholarBooksOf:async()=>null,
    ask:async c=>JSON.stringify({d:Object.fromEntries(Array.from({length:(String(c.user||'').match(/^\[\d+\] /gmu)||[]).length},(_,i)=>[i+1,1]))}),
    researcherCall:provider, ...(budget === undefined ? {} : {researcherBudgetMs:budget}),
    callWriter:async c=>{oldWrites++;beforeOld?.(wire,frames);c.onText(oldOutput || cite(spec.pages[0],1));
      return {content:[],stop_reason:'end_turn',usage:oldUsage};},
    applyTakhrij:async text=>({text,entries:[],problems:[],reason:'offline'}),gradingHeadForQuestion:async()=>null,
    runnerLookup:()=>async()=>[],...extraDeps};
  const out=await BW.runBw2Turn({question:spec.question,messages:[{role:'user',content:spec.question}],
    mode,language,usePremium:premium,band,model:'fixture-tier-writer',system:'نموذج اختبار',providerUrl:'https://offline.invalid',
    maxTokens:4096,headers:{},signal,libFlagValue:'on',libToken:'offline-fixture',lessonsToken:'',takhrijWired:withTakhrij,
    cards:wireCards,wire,requestStartedAt:started,env,deps,runtime,diagnostic:diag,requestHeaders,reading:reading || null,pregather,takhrijNote});
  const ending=diag.capture.ending.value?.telemetry;
  return {out, text:wire.sent, frames, timeline, oldWrites, ending, diagnostic:ending?.researcher};
}

function trace(name, assertion) { assert.ok(assertion, name); evidence.checks.push(name); }
function frameText(frames) { return frames.filter(f=>f.type==='content_block_delta').map(f=>f.delta.text).join(''); }
async function sibling(mode, variant) {
  const spec=examples[mode], services=publicServices(spec), seenFrames=[];
  const lines=spec.pages.map((s,i)=>cite(s,i+1));
  if (variant==='foreign-reference') lines[1]=cite(spec.bad,77);
  if (variant==='unproved-quotation' || variant==='failed-repair') lines[1]=cite('ونص السجل «'+spec.bad.slice(0,-1)+'»',2);
  if (variant==='failed-repair') lines[1]=cite(spec.pages[1],2)+' '+lines[1];
  const offer=tier.B2_SCHOLAR_OFFER_FORM+' بسطت لك الفرق بين الوصفين.';
  if (mode==='scholar') lines.push(offer);
  const stub=replies({research:retrieveThenOpen,write:()=>lines.join('\n\n'),repair:(_,call)=>{
    assert.ok(!says(frameText(seenFrames),spec.pages[2]),'later paragraph cannot precede repair of the middle');
    assert.ok(JSON.stringify(call.body.messages).includes(spec.pages[1].slice(0,-1)) || variant==='foreign-reference',
      'repair sees the cited page');
    return variant==='failed-repair' ? cite('ورد فيه «'+spec.bad+'»',2) : cite(spec.pages[1],2);
  }});
  const res=await drive({mode,spec,services,provider:stub.provider,onEvent:f=>seenFrames.push(f)});
  assert.equal(res.oldWrites,0,mode+'/'+variant+' researcher fallback '+res.diagnostic?.fallbackReason+'; checks '+JSON.stringify(res.diagnostic?.checks));
  const stats=res.diagnostic;
  assert.ok(stats && res.out.telemetry.researcher, 'researcher stats on the gated document and ordinary turn result');
  const realText=frameText(res.frames);
  assert.equal(res.text,realText,'ordered SSE deltas carry the delivered answer');
  const positions=spec.pages.map(v=>normalized(res.text).indexOf(normalized(v)));
  const repairs=stub.calls.filter(c=>c.phase==='repair').length;
  const writes=stub.calls.filter(c=>c.phase==='write');
  assert.equal(writes.length,1,'one connected tools-off write');
  assert.ok(stub.calls.every(c=>c.model==='fixture-tier-writer'),'all phases use the tier writer');
  assert.ok(stub.calls.filter(c=>c.phase==='research').every(c=>c.tools.length===6),'all six tools offered for research');
  assert.ok(stub.calls.filter(c=>c.phase!=='research').every(c=>c.tools.length===0),'tools off while writing or repairing');
  assert.equal(repairs,variant==='none'?0:variant==='failed-repair'?2:1,'stage-1 repair, plus stage-2 narrow repair when stage-1 fails');
  assert.equal(stats.inTokens,13*stub.calls.length,'synthetic input tokens summed by call');
  assert.equal(stats.outTokens,5*stub.calls.length,'synthetic output tokens summed by call');
  assert.equal(stats.rewritten,variant==='none'?0:1);
  assert.equal(stats.downgraded,0,'downgradeParagraph source-sentence printing retired');
  // ORDER CC8, rule H4 (default on): the still-failing paragraph of this sibling holds a sentence the check passes and a quotation it
  // refuses; the sentence stays, the quotation goes. With H4 off the paragraph goes whole (pinned by h4PartThatStands).
  assert.equal(stats.omitted || 0,0,'no paragraph is removed whole: the still-failing one keeps the part that stands');
  if (variant==='failed-repair') assert.ok(stats.h4?.kept===1 && stats.h4?.shown===1 && stats.checks.find(c=>c.index===2)?.outcome==='kept_part','the still-failing paragraph keeps its passing sentence (H4)');
  else assert.equal(stats.h4,undefined,'H4 touches no paragraph a repair restored');
  assert.deepEqual(stats.modelCalls.map(c=>c.phase),stub.calls.map(c=>c.phase));
  for (const key of ['searchMs','writingMs','checksMs','repairMs']) assert.ok(Number.isFinite(stats[key]) && stats[key]>=0,key);
  assert.ok(!says(res.text,spec.bad),'unsupported prose never reaches the reader');
  assert.ok(positions[0]>=0 && positions[2]>positions[0],'original surrounding paragraphs survive in order');
  assert.ok(positions[1]>positions[0] && positions[1]<positions[2],variant==='failed-repair'?'the passing sentence of the failed middle paragraph stays in place, in the writer\'s words':'middle paragraph restored in place');
  const firstStatus=res.timeline.find(x=>x.type==='ezik_status');
  assert.ok(firstStatus && firstStatus.ms<1000,'reader sees a provisional status in the first second of local entry');
  const titled=res.frames.findIndex(f=>f.type==='ezik_status' && (f.titles || []).some(t=>spec.titles.includes(t)));
  const firstText=res.frames.findIndex(f=>f.type==='content_block_delta');
  assert.ok(titled>=0 && titled<firstText,'a recognized source title is present in an actual status frame before text');
  assert.equal(res.frames.filter(f=>f.type==='message_stop').length,1,'ordinary wire finalizes once');
  assert.ok(services.observed.peak>=2,'parallel explicit opens reach the underlying service simultaneously');
  if (mode==='scholar') assert.ok(res.text.lastIndexOf(tier.B2_SCHOLAR_OFFER_FORM)>res.text.indexOf(spec.pages[2].slice(0,-1)),
    'the scholar offer follows the final supported body');
  evidence.results.push({mode,variant,question:spec.question,realSse:true,oldWriterCalls:res.oldWrites,
    threePositions:positions.map(n=>n>=0),order:positions,invalidDelivered:says(res.text,spec.bad),
    cards:(res.text.match(/<book\b/gu)||[]).length,firstStatusMs:firstStatus.ms,
    parallelMaximum:services.observed.peak,phaseCalls:stub.calls.map(c=>c.phase),telemetry:stats,answer:res.text});
}
async function admissionAndFailures() {
  const fallback=async()=>{throw Error('fixture deliberately fails before a reader delta');};
  for (const mode of ['deep','scholar']) {
    const baseline=await drive({mode,setting:null,provider:fallback});
    for (const setting of ['off','OFF']) {
      const runs=[];const observed=await drive({mode,setting,provider:async o=>{runs.push(o.phase);return fallback();}});
      assert.equal(runs.length,0);assert.equal(observed.text,baseline.text);assert.equal(observed.oldWrites,baseline.oldWrites);
    }
    const failed=await drive({mode,provider:fallback,beforeOld:(wire)=>assert.equal(wire.opened,false)});
    assert.equal(failed.text,baseline.text);assert.equal(failed.oldWrites,baseline.oldWrites);
    assert.ok(failed.diagnostic,'failed researcher telemetry survives the legacy writer');
    for (const headerValue of ['off',' OFF ']) {
      let previewCalls=0;
      const previewBypass=await drive({mode,vercelEnv:'preview',requestHeaders:{'x-ezik-researcher':headerValue},
        provider:async()=>{previewCalls++;return fallback();}});
      assert.equal(previewCalls,0,'preview x-ezik-researcher: off bypasses researcher in '+mode);
      assert.equal(previewBypass.oldWrites,baseline.oldWrites);
      assert.equal(previewBypass.text,baseline.text);
      assert.equal(previewBypass.diagnostic,undefined);
    }
    for (const nonPreview of ['production','development',undefined]) {
      let nonPreviewCalls=0;
      const ignored=await drive({mode,vercelEnv:nonPreview,requestHeaders:{'x-ezik-researcher':'off'},
        provider:async()=>{nonPreviewCalls++;return fallback();}});
      assert.equal(nonPreviewCalls,1,'x-ezik-researcher: off is ignored outside preview ('+String(nonPreview)+') in '+mode);
      assert.equal(ignored.oldWrites,baseline.oldWrites);
      assert.ok(ignored.diagnostic,'researcher still attempted when header sent outside preview');
    }
    for (const [tiersSetting, shouldTake] of [
      ['deep,scholar', true],
      ['scholar', mode === 'scholar'],
      ['deep', mode === 'deep'],
      ['none', false],
    ]) {
      let tierCalls = 0;
      const tierRes = await drive({ mode, extraDeps: { extraEnv: { RESEARCHER_TIERS: tiersSetting } },
        provider: async () => { tierCalls++; return fallback(); } });
      assert.equal(tierCalls, shouldTake ? 1 : 0, 'RESEARCHER_TIERS=' + tiersSetting + ' in ' + mode);
      assert.equal(tierRes.oldWrites, baseline.oldWrites);
      if (shouldTake) {
        let headerBypassCalls = 0;
        await drive({ mode, vercelEnv: 'preview', requestHeaders: { 'x-ezik-researcher': 'off' },
          extraDeps: { extraEnv: { RESEARCHER_TIERS: tiersSetting } },
          provider: async () => { headerBypassCalls++; return fallback(); } });
        assert.equal(headerBypassCalls, 0, 'preview header still bypasses researcher under RESEARCHER_TIERS=' + tiersSetting);
      }
    }
    let offWithTiersCalls = 0;
    await drive({ mode, setting: 'off', extraDeps: { extraEnv: { RESEARCHER_TIERS: 'deep,scholar' } },
      provider: async () => { offWithTiersCalls++; return fallback(); } });
    assert.equal(offWithTiersCalls, 0, 'RESEARCHER_TIERS ignored when RESEARCHER_V1 is off');
  }
  for (const alternative of [{mode:'brief'},{band:'child'},{language:'translated'},{premium:false},
    {language:'en', spec:{...examples.deep,question:'How are the returned documents described in this register?'}}]) {
    let calls=0;
    const res=await drive({...alternative,provider:async()=>{calls++;throw Error('inadmissible call');}});
    assert.equal(calls,0,'researcher cannot admit '+(alternative.mode || alternative.band || alternative.language || 'unentitled'));
    assert.ok(res.oldWrites || res.text,'old path remains reachable');
  }
  const stalling=()=>new Promise(()=>{});
  const deferred=await drive({provider:stalling,budget:25,beforeOld:wire=>assert.equal(wire.sent,'')});
  assert.ok(deferred.oldWrites===1 && deferred.diagnostic,'deadline invokes one clean older answer');
  const ctl=new AbortController();
  const aborted=await drive({signal:ctl.signal,provider:async()=>{ctl.abort();throw Error('client closed');}});
  assert.equal(aborted.oldWrites,0,'client abort never invokes the next writer');
  trace('eligible tiers, explicit switch, early failure, deadline, caller abort',true);
}



async function repairsPreserveParagraphRoles() {
  const [b1,units]=await Promise.all([load('braind-b1.js'),load('bw2-units.js')]);
  const neutralHeading='## الأدلة';
  const replacementOffer=tier.B2_SCHOLAR_OFFER_FORM+' بسطت لك طريقة الإثبات من سجلات البستان.';
  const referral=b1.B1_REFERRAL_MARK+' '+b1.B1_REFERRAL_FALLBACK.own;
  assert.equal(paragraphs.checkParagraph(neutralHeading,context(new Map())).kind,'heading');
  assert.equal(paragraphs.checkParagraph(replacementOffer,{...context(new Map()),mode:'scholar'}).kind,'offer');
  const referralRead=units.referralReading(b1.b1ReferralUnit(referral),'own');
  assert.ok(referralRead.refers && !referralRead.rules,'the alternative referral itself is valid');
  const examined=[];
  for(const [kind,proposal] of [['heading',neutralHeading],['offer',replacementOffer],['referral',referral]]) {
    const mode=kind==='offer'?'scholar':'deep', spec=examples[mode];
    const draft=spec.pages.map((text,i)=>cite(text,i+1));
    draft[1]+=' '+cite('ونص السجل «'+spec.bad.slice(0,-1)+'»',2);
    if(mode==='scholar') draft.push(tier.B2_SCHOLAR_OFFER_FORM+' بسطت لك الفرق بين الوصفين.');
    const reading=kind==='referral'?{question:spec.question,own:spec.question,mark:'own',
      parts:[{kind:'ruling',text:spec.question,matter:spec.question,limits:[]}]}:null;
    const stub=replies({research:retrieveThenOpen,write:()=>draft.join('\n\n'),repair:()=>proposal});
    // ORDER CC8, rule H4: this check pins what a repair of the wrong kind may not do, with H4 off (the paragraph goes whole); what
    // stays of such a paragraph with H4 on is pinned by h4PartThatStands.
    const result=await drive({mode,spec,provider:stub.provider,reading,beforeOld:wire=>assert.equal(wire.sent,''),extraDeps:{extraEnv:{BRAIND2_H4:'off'}}});
    assert.equal(stub.calls.filter(c=>c.phase==='repair').length,2);
    if(result.oldWrites) {
      assert.equal(result.oldWrites,1,'the unrecoverable slot hands over exactly once before reader content');
      assert.ok(result.diagnostic?.fallbackReason,'failed slot retains its fallback cause');
      examined.push({kind,fallback:result.diagnostic.fallbackReason});
      continue;
    }
    const positions=spec.pages.map(p=>normalized(result.text).indexOf(normalized(p)));
    assert.ok(positions[0]>=0 && positions[2]>positions[0] && positions[1]===-1,
      'failed body is omitted rather than replaced by '+kind+' or cut source sentence');
    const middle=result.diagnostic.checks.find(c=>c.index===2);
    assert.equal(middle.second,'repair_kind','otherwise valid '+kind+' cannot replace body');
    assert.equal(middle.third,'repair_kind','stage-2 also refuses '+kind+' as body replacement');
    assert.equal(middle.outcome,'omitted');
    assert.ok(!says(result.text,spec.bad));
    examined.push({kind,outcome:middle.outcome,reason:middle.second,bodyPositions:positions});
    const stubLegacy=replies({research:retrieveThenOpen,write:()=>draft.join('\n\n'),repair:()=>proposal});
    const legacy=await drive({mode,spec,provider:stubLegacy.provider,reading,extraDeps:{extraEnv:{BRAIND2_G1:'off'}}});
    assert.equal(legacy.diagnostic.checks.find(c=>c.index===2).outcome,'downgraded','BRAIND2_G1=off restores legacy downgrade');
  }
  evidence.repairRoles=examined;
  trace('a heading, closing offer and marked referral cannot replace a failed middle body',true);
}

async function laterFailures() {
  evidence.fallbackUsage=[];
  for(const failPhase of ['write','repair']) {
    const stub=replies({research:retrieveThenOpen,
      write:()=>cite('قال الكاتب «'+examples.deep.bad.slice(0,-1)+'»',2),
      repair:()=>cite(examples.deep.pages[1],2),
      onCall:async call=>{
        if(call.phase!==failPhase) return;
        call.onText?.('مسودة غير مسموح بإرسالها');
        throw Error('local '+failPhase+' interrupted');
      }});
    const oldUsage={input_tokens:7,output_tokens:3};
    const res=await drive({provider:stub.provider,oldUsage,beforeOld:wire=>assert.equal(wire.sent,'')});
    assert.equal(res.oldWrites,1);assert.equal(res.diagnostic.fallbackReason,failPhase+'_failure');
    assert.ok(!res.text.includes('مسودة غير مسموح بإرسالها'),'a thrown provider cannot leak a partial draft');
    const completedCalls=failPhase==='write'?3:4;
    const researchIn=completedCalls*13, researchOut=completedCalls*5;
    assert.equal(res.diagnostic.inTokens,researchIn);assert.equal(res.diagnostic.outTokens,researchOut);
    for(const t of [res.out.telemetry,res.ending]) {
      assert.deepEqual([t.bw2WriterInTokens,t.bw2WriterOutTokens],[7,3]);
      assert.deepEqual([t.inTokens,t.outTokens],[researchIn+7,researchOut+3]);
    }
    evidence.fallbackUsage.push({failPhase,research:[researchIn,researchOut],oldWriter:[7,3],
      aggregate:[res.ending.inTokens,res.ending.outTokens]});
  }
  const searchesOnly=replies({research:i=>i?[]:[tool('search_library',{query:'وصف'})]});
  const empty=await drive({provider:searchesOnly.provider,beforeOld:wire=>assert.equal(wire.sent,'')});
  assert.equal(empty.diagnostic.fallbackReason,'no_opened_source');
  assert.ok(empty.oldWrites===1 && !searchesOnly.calls.some(c=>c.phase==='write'));
  const impossible=replies({research:retrieveThenOpen,
    write:()=>cite('قال الكاتب «'+examples.deep.bad+'»',77),repair:()=>cite('قال الكاتب «'+examples.deep.bad+'»',78)});
  const fallback=await drive({provider:impossible.provider,beforeOld:wire=>assert.equal(wire.sent,'')});
  assert.ok(['unsupported_paragraph','no_supported_body','unanswered_question'].includes(fallback.diagnostic.fallbackReason));
  assert.equal(fallback.oldWrites,1);
  const impossibleOff=replies({research:retrieveThenOpen,
    write:()=>cite('قال الكاتب «'+examples.deep.bad+'»',77),repair:()=>cite('قال الكاتب «'+examples.deep.bad+'»',78)});
  const fallbackOff=await drive({provider:impossibleOff.provider,extraDeps:{extraEnv:{BRAIND2_G1:'off'}},beforeOld:wire=>assert.equal(wire.sent,'')});
  assert.equal(fallbackOff.diagnostic.fallbackReason,'unsupported_paragraph');
  trace('write and repair provider failure, insufficient evidence and unlicensable second failure',true);
}

async function tierBudget(mode, legacy=false) {
  // ORDER CURE R6 (CC6), cure E11: the K2 pool gives 6 hits a search (was 10), so the research asks four searches of 8 rows, not
  // three: the 20 opens of the legacy scholar bounds (G4 off) and the two refused beyond them need 22 handles (3 x 6 = 18)
  const n=(legacy ? legacyCaps : caps)[mode], spec=examples[mode], services=publicServices(spec,{count:Math.max(n.opens+3, 32)});
  const reader=services.deps.runTool.bind(services.deps);
  services.deps.runTool=async (name,input,ctx)=>{
    const page=Number(input.query.match(/[0-9]+/u)?.[0] || 0);
    const out=await reader(name,input,ctx);
    return {...out,added:out.added.slice(page*8,page*8+8)};
  };
  let capacityResults=[];
  const stub=replies({research:(step,call)=>{
    if (!step) return [0,1,2,3].map(i=>tool('search_library',{query:'دفعة '+i}));
    if (step===1) return searchedHandles(call).slice(0,n.opens+2).map(handle=>tool('read_page',{handle}));
    if (step===2) {
      const returned=call.body.messages.at(-1).content;
      capacityResults=returned.map(r=>JSON.parse(r.content));
      assert.deepEqual(returned.map(x=>x.tool_use_id),capacityResults.map((_,i)=>'tool_1_'+i),'tool results retain request order');
    }
    return [tool('search_library',{query:'دفعة 0'})];
  },write:()=>cite(spec.pages[0],1)+(mode==='scholar'?'\n\n'+tier.B2_SCHOLAR_OFFER_FORM+' بسطت لك وجوه الوصف.':'')});
  const x=await drive({mode,spec,services,provider:stub.provider,...(legacy ? {extraDeps:{extraEnv:{BRAIND2_G4:'off'}}} : {})});
  assert.equal(x.oldWrites,0,'bounded research can still answer from accepted opens');
  assert.equal(x.diagnostic.steps,n.steps,'research step cap');
  assert.equal(x.diagnostic.pagesOpened,n.opens,'opened source cap');
  assert.equal(capacityResults.filter(y=>y.ok).length,n.opens);
  assert.ok(capacityResults.filter(y=>!y.ok).length>=1,'accepted opens cannot exceed the concurrent budget');
  assert.ok(services.observed.peak>=2 && services.observed.peak<=4,'bounded concurrent batch motion');
  evidence.budgets.push({mode,legacy,allowedSteps:n.steps,observedSteps:x.diagnostic.steps,allowedOpens:n.opens,
    acceptedOpens:capacityResults.filter(y=>y.ok).length,rejectedOpens:capacityResults.filter(y=>!y.ok).length,
    maxConcurrent:services.observed.peak,legacyWriterCalls:x.oldWrites,toolCalls:x.diagnostic.toolCalls});
  trace(mode+(legacy?' legacy':'')+' cap '+n.steps+' steps / '+n.opens+' opens',true);
}
function makeRegistry(services, options={}) {
  return registry.createResearchTools({mode:'deep',limit:12,env:{TAKHRIJ_V1:'on'},deps:{...services.deps,fetchImpl:noNetwork},
    status(){}, libFlagValue:'on',libToken:'offline-fixture',takhrijWired:true,...options});
}
function context(opened, proofs=[]) { return {opened,proofs,mode:'deep',cards:wireCards,env:{}}; }
// ORDER CURE R6 (CC6), cure E1: a paragraph rendered here is a one-paragraph answer -- its sources stand after it, as the turn sends
// them (renderParagraph, then flushSectionSources at the answer's end). Before E1 the paragraph carried them itself; the string is the same.
function rendered(raw,ctx,delivered=new Set()) {
  const checked=paragraphs.checkParagraph(raw,ctx);
  assert.ok(checked.ok,'expected valid paragraph: '+checked.reason);
  const text=paragraphs.renderParagraph(checked,ctx,delivered);
  const sources=paragraphs.flushSectionSources?paragraphs.flushSectionSources(ctx,delivered):'';
  return [text,sources].filter(Boolean).join('\n\n');
}
async function sourceBoundaries() {
  const spec=examples.deep, services=publicServices(spec), tools=makeRegistry(services);
  const search=await tools.execute('search_library',{query:spec.question});
  assert.ok(search.ok && search.hits.length>=3 && !search.hits.some(v=>'ref' in v));
  assert.equal(tools.opened.size,0);
  const handle=search.hits[0].handle;
  const [p,repeat]=await Promise.all([1,2].map(()=>tools.execute('read_page',{handle})));
  assert.equal(p.ref,repeat.ref);
  assert.equal(services.observed.pageReads.length,1,'same page simultaneously opened once');
  const otherTurn=makeRegistry(services);
  assert.ok(!(await otherTurn.execute('read_page',{handle})).ok,'handle cannot cross turn');
  const after=await tools.execute('read_page',{handle:p.handle,direction:'next'});
  assert.equal(after.text,spec.pages[1]);assert.notEqual(after.ref,p.ref);
  const previous=await tools.execute('read_page',{handle:after.handle,direction:'previous'});
  assert.equal(previous.ref,p.ref,'neighbor resolves the original printed page');
  const blankService=publicServices(spec,{blank:[1]});
  const blank=makeRegistry(blankService);
  const found=await blank.execute('search_library',{query:'نموذج'});
  const noPage=await blank.execute('read_page',{handle:found.hits[0].handle,direction:'next'});
  assert.ok(!noPage.ok && blank.opened.size===0,'absent neighboring page cannot supply a ref');
  const ctx=context(tools.opened,tools.proofs);
  const valid='قال الكاتب: «'+spec.pages[0].slice(0,-1)+'» [['+p.ref+']].';
  const crossed='قال الكاتب: «'+spec.pages[0].slice(0,-1)+'» [['+after.ref+']].';
  assert.ok(paragraphs.checkParagraph(valid,ctx).ok);
  assert.ok(!paragraphs.checkParagraph(crossed,ctx).ok);
  assert.ok(!paragraphs.checkParagraph('قال الكاتب: «ختم فضي» [['+p.ref+']].',ctx).ok,'unsupported short quotation');
  assert.ok(!paragraphs.checkParagraph(cite(spec.pages[0],99),ctx).ok,'unopened reference');
  assert.ok(!paragraphs.checkParagraph('قال الحنابلة: '+cite(spec.pages[0],p.ref),ctx).ok,'foreign school is not entitled to this page');
  assert.ok(!paragraphs.checkParagraph('<book book="FC-123456">مصدر</book> '+cite(spec.pages[0],p.ref),ctx).ok,'untrusted source markup');
  const renderedRefs=new Set(), a=rendered(valid,ctx,renderedRefs), b=rendered(valid,ctx,renderedRefs);
  assert.ok(a.includes('<book ') && a.includes('book="'+book+'"') && a.includes('page="99001"') && !b.includes('<book '));
  const packed=a.match(/<book\b[^>]*\bmatn="([^"]+)"/u);
  assert.ok(packed && Buffer.from(packed[1],'base64').toString('utf8').includes(spec.pages[0]));
  trace('search handles, duplicates, printed neighbors, wrong and blank pages, binding and card deduplication',true);
  const verse=await tools.execute('read_verse',{sura:94,aya:6});
  assert.ok(verse.ok && verse.text && !(await tools.execute('read_verse',{sura:114,aya:280})).ok);
  const verseWire=rendered('قال تعالى: [['+verse.ref+']].',ctx);
  assert.ok(verseWire.includes('<verse surah_num="94" ayah="6"></verse>'));
  assert.ok(!paragraphs.checkParagraph('قال تعالى: «'+spec.bad+'» [['+p.ref+']].',ctx).ok,'book text cannot supply scripture');
  trace('canonical verse on its real wire element',true);
}


// ORDER CURE R6 (CC6), cure E1 (the owner's option A, 8 December): THE SOURCES OF A SECTION STAND UNDER THAT SECTION. A two-section
// answer: the first section's card goes out in front of the second heading, not under its paragraph; the last section's card goes out
// at the answer's end (flushSectionSources). With BRAIND2_E1=off each paragraph carries its own card, byte for byte as before.
async function e1SourcesUnderSection() {
  const spec=examples.deep, services=publicServices(spec), tools=makeRegistry(services);
  const search=await tools.execute('search_library',{query:spec.question});
  const p=await tools.execute('read_page',{handle:search.hits[0].handle});
  const q=await tools.execute('read_page',{handle:p.handle,direction:'next'});
  const quote=(page,ref)=>'قال الكاتب: «'+page.slice(0,-1)+'» [['+ref+']].';
  const heading='## القول الثاني';
  const run=(env)=>{
    const c={...context(tools.opened,tools.proofs),env}, d=new Set();
    const one=paragraphs.checkParagraph(quote(spec.pages[0],p.ref),c), head=paragraphs.checkSectionHeading(heading,[q.ref],c), two=paragraphs.checkParagraph(quote(spec.pages[1],q.ref),c);
    assert.ok(one.ok && head.ok && head.kind==='heading' && two.ok,'e1 fixture: '+[one.reason,head.reason,two.reason].join(','));
    return {parts:[one,head,two].map(k=>paragraphs.renderParagraph(k,c,d)), tail:paragraphs.flushSectionSources(c,d)};
  };
  const on=run({BRAIND2_E1:'on'}), off=run({BRAIND2_E1:'off'});
  assert.deepEqual(run({}), off);
  for (const value of ['invalid', 'ON', ' on ']) assert.deepEqual(run({BRAIND2_E1:value}), off);
  const split=(s)=>{const at=s.indexOf('\n\n<book ');return at<0?[s,'']:[s.slice(0,at),s.slice(at+2)];};
  assert.ok(!on.parts[0].includes('<book ') && on.parts[1].startsWith('<book ') && on.parts[1].includes('page="99001"') && on.parts[1].endsWith(heading),'E1: the first section card stands in front of the next heading');
  assert.ok(!on.parts[2].includes('<book ') && on.tail.startsWith('<book ') && !on.tail.includes('page="99001"'),'E1: the last section card comes after its last paragraph, at the end');
  assert.ok(off.parts[0].includes('<book ') && off.parts[0].includes('page="99001"') && off.parts[1]===heading && off.parts[2].includes('<book ') && off.tail==='','E1 off: each paragraph carries its own card, as before');
  const [t1,c1]=split(off.parts[0]), [t2,c2]=split(off.parts[2]);
  assert.equal([...on.parts,on.tail].join('\n\n'),[t1,c1,heading,t2,c2].join('\n\n'),'E1 moves the cards and changes no other byte');
  trace('E1 sources under their section (on/off)',true);
}

// ORDER CURE R6 (CC6), cure E3 (BRAIND2_E3): the excerpt of a stored fatwa the paragraph cites (and does not quote) is whole
// sentences with no dots at its edges, and a sentence that holds a Prophetic wording with no collector is left out of it.
// STAND-INS: the stored fatwa, its words and the writer's words are the guard's own.
async function e3FatwaExcerptEdges() {
  const said='قال النبي صلى الله عليه وسلم: «عودوا المريض وأطعموا الجائع».';
  const S=['يحفظ أمين الدار السجل الأول في الخزانة الشرقية ويقفلها كل مساء بعد أن يراجع أوراقه ورقة ورقة.',
    'ولا يخرج السجل من الخزانة إلا بإذن مكتوب يوقعه الناظر ويختمه بخاتم الوقف المعروف عند أهل الدار.',
    'وإذا تلفت ورقة من أوراقه كتب الأمين بدلها نسخة مطابقة وأشهد على المطابقة رجلين من أهل الدار.',
    'ويعرض الأمين السجل على الناظر في أول كل شهر ليقف على ما زيد فيه وما نقص منه في الشهر الماضي.',
    'ولا يجوز للأمين أن يعير السجل لأحد خارج الدار ولو كان من أهل العلم إلا بحضور الناظر نفسه.',
    'وإذا غاب الأمين أقام الناظر مقامه رجلا من أهل الدار يعرف الكتابة ويحفظ الأمانة حتى يرجع.'];
  const F='ويكتب الأمين في آخر الورقة اسم من تسلمها وتاريخ تسليمها بخطه';
  const answer=[said,...S,F+'.'].join(' ');
  const question='أين يحفظ أمين الدار السجل الأول؟';
  const record={...fatwa.buildFatwaRecord({id:'e3-fatwa',sourceKind:'corpus',publisher:'ابن عثيمين',scholarId:'binothaimeen',
    authorityId:'bin_uthaymin',title:'موضع السجل',question,answer,contentMode:'written_fatwa',url:'https://binothaimeen.net/offline-e3'}),id:'e3-fatwa'};
  const t=makeRegistry(publicServices(examples.deep,{records:[record]}));
  const found=await t.execute('search_fatwas',{query:question,scholar:'ابن عثيمين'});
  assert.ok(found.ok && found.hits.length===1,'e3 fixture: the stored fatwa is found');
  const ref=(await t.execute('read_fatwa',{handle:found.hits[0].handle})).ref;
  const run=(env)=>{
    const c={...context(t.opened,t.proofs),env}, d=new Set();
    const k=paragraphs.checkParagraph(cite(F,ref),c); assert.ok(k.ok,'e3 fixture: '+k.reason);
    return [paragraphs.renderParagraph(k,c,d),paragraphs.flushSectionSources(c,d)].filter(Boolean).join('\n\n');
  };
  const SHORT=fatwa.BRIEF_ANSWER_HEAD;
  const excerptOf=(s)=>{ const at=s.indexOf(SHORT+'\n'); const end=s.indexOf('\n<fatwafull ',at); return at<0||end<0?'':s.slice(at+SHORT.length+1,end); };
  const on=excerptOf(run({})), off=excerptOf(run({BRAIND2_E3:'off'}));
  assert.ok(off.includes('عودوا المريض') && off.endsWith('…'),'E3 off: the excerpt opened on the wording with no collector and closed on dots');
  assert.ok(on && !on.includes('عودوا المريض') && on.startsWith(S[0].slice(0,20)) && !on.startsWith('…') && !on.endsWith('…') && /[.]$/u.test(on),
    'E3: the excerpt opens on the next sentence that stands alone, ends on a sentence\'s own stop, and carries no dots');
  trace('E3 fatwa excerpt: whole sentences, no dots, no uncredited Prophetic wording (on/off)',true);
}

// ORDER CURE R6 (CC6), cure E2 (BRAIND2_E2): a section's list holds ONE card per book (two pages of one book: one card listing both
// places); the answer carries ONE head <<نص الفتوى>>; an excerpt the paragraph quotes, or whose sentence the reader has read already,
// goes out as the full-text button alone. STAND-INS: the stored fatwa, its words and the writer's words are the guard's own.
async function e2ListsAndExcerpts() {
  // (a) two pages of one book cited in one section: one card, both places
  {
    const spec=examples.deep, tools=makeRegistry(publicServices(spec));
    const search=await tools.execute('search_library',{query:spec.question});
    const p=await tools.execute('read_page',{handle:search.hits[0].handle});
    const q=await tools.execute('read_page',{handle:p.handle,direction:'next'});
    const quote=(page,ref)=>'قال الكاتب: «'+page.slice(0,-1)+'» [['+ref+']].';
    const run=(env)=>{
      const c={...context(tools.opened,tools.proofs),env:{ BRAIND2_E1:'on', ...env }}, d=new Set();
      const parts=[quote(spec.pages[0],p.ref),quote(spec.pages[1],q.ref)].map(raw=>{const k=paragraphs.checkParagraph(raw,c); assert.ok(k.ok,'e2 book fixture: '+k.reason); return paragraphs.renderParagraph(k,c,d);});
      return [...parts,paragraphs.flushSectionSources(c,d)].join('\n\n');
    };
    const on=run({}), off=run({BRAIND2_E2:'off'});
    const cards=(s)=>(s.match(/<book /gu)||[]).length;
    assert.ok(cards(off)===2 && cards(on)===1,'E2: two pages of one book in one section are one card (off: two) -- '+cards(on)+'/'+cards(off));
    const packed=on.match(/<book\b[^>]*\bmatn="([^"]+)"/u), matn=packed?Buffer.from(packed[1],'base64').toString('utf8'):'';
    assert.ok(matn.includes(spec.pages[0].slice(0,30)) && matn.includes(spec.pages[1].slice(0,30)),'E2: the one card carries both passages');
    trace('E2 one card per book in a section list (on/off)',true);
  }
  // (b) one head per answer; (c) the quoted excerpt and (d) the read excerpt go out as the button alone
  {
    const S=['يحفظ أمين الدار السجل الأول في الخزانة الشرقية ويقفلها كل مساء بعد أن يراجع أوراقه ورقة ورقة',
      'ولا يخرج السجل من الخزانة إلا بإذن مكتوب يوقعه الناظر ويختمه بخاتم الوقف المعروف عند أهل الدار',
      'وإذا تلفت ورقة من أوراقه كتب الأمين بدلها نسخة مطابقة وأشهد على المطابقة رجلين من أهل الدار',
      'ويعرض الأمين السجل على الناظر في أول كل شهر ليقف على ما زيد فيه وما نقص منه في الشهر الماضي',
      'ولا يجوز للأمين أن يعير السجل لأحد خارج الدار ولو كان من أهل العلم إلا بحضور الناظر نفسه',
      'وإذا غاب الأمين أقام الناظر مقامه رجلا من أهل الدار يعرف الكتابة ويحفظ الأمانة حتى يرجع',
      'ويجدد الأمين قفل الخزانة إذا ضاع مفتاحه ويكتب ذلك في آخر السجل مع اسم من صنع القفل الجديد'];
    const F='ويكتب الأمين في آخر الورقة اسم من تسلمها وتاريخ تسليمها بخطه';
    const answer=[...S,F].join('. ')+'.';
    assert.ok(answer.length>fatwa.BRIEF_FATWA_MAX+60,'e2 fixture: the answer is longer than the excerpt budget');
    const question='أين يحفظ أمين الدار السجل الأول؟';
    const records=[0,1].map(i=>({...fatwa.buildFatwaRecord({id:'e2-fatwa-'+i,sourceKind:'corpus',publisher:'ابن عثيمين',scholarId:'binothaimeen',
      authorityId:'bin_uthaymin',title:'موضع السجل '+i,question,answer,contentMode:'written_fatwa',url:'https://binothaimeen.net/offline-e2-'+i}),id:'e2-fatwa-'+i}));
    const t=makeRegistry(publicServices(examples.deep,{records}));
    const found=await t.execute('search_fatwas',{query:question,scholar:'ابن عثيمين'});
    assert.ok(found.ok && found.hits.length===2,'e2 fixture: two stored fatwas found');
    const refs=[];
    for (const h of found.hits) refs.push((await t.execute('read_fatwa',{handle:h.handle})).ref);
    const run=(env,raws)=>{
      const c={...context(t.opened,t.proofs),env}, d=new Set();
      const parts=raws.map(raw=>{const k=paragraphs.checkParagraph(raw,c); assert.ok(k.ok,'e2 fatwa fixture: '+k.reason); return paragraphs.renderParagraph(k,c,d);});
      return [...parts,paragraphs.flushSectionSources(c,d)].filter(Boolean).join('\n\n');
    };
    const HEAD='## '+fatwa.HEADING_TEXT, SHORT=fatwa.BRIEF_ANSWER_HEAD;
    const count=(s,piece)=>s.split(piece).length-1;
    const two=[cite(F,refs[0]),cite(F,refs[1])];
    const on=run({},two), off=run({BRAIND2_E2:'off'},two);
    assert.ok(count(off,HEAD)===2 && count(on,HEAD)===1 && count(on,SHORT)===2 && on.indexOf(HEAD)<on.indexOf(SHORT),
      'E2: two excerpts in one answer -- one head, on the first; both excerpts stand (off: two heads) -- '+count(on,HEAD)+'/'+count(off,HEAD));
    trace('E2 one fatwa head per answer (on/off)',true);
    const quoted=['قال ابن عثيمين: «'+S[0]+'» [['+refs[0]+']].'];
    const qOn=run({},quoted), qOff=run({BRAIND2_E2:'off'},quoted);
    assert.ok(qOff.includes(SHORT) && !qOn.includes(SHORT) && qOn.includes('<fatwafull ') && qOn.includes('https://binothaimeen.net/offline-e2-'),
      'E2: the paragraph quotes the stretch -- the full-text button and the source alone (off: the excerpt repeats the quotation)');
    const read=[cite(S[0],refs[0])];
    const rOn=run({},read), rOff=run({BRAIND2_E2:'off'},read);
    assert.ok(rOff.includes(SHORT) && !rOn.includes(SHORT) && rOn.includes('<fatwafull '),'E2: the excerpt opens on a sentence the reader has read -- the button alone (off: the excerpt)');
    trace('E2 the quoted or read excerpt goes out as the button alone (on/off)',true);
  }
}

async function schoolPagesAndNarrationBindings() {
  const qual='تذكر هيئة السجل عند تسليمه إلى صاحب الدار';
  const other='يؤرخ أمين السجل آخر ورقة عند تسلمها';
  const requests=publicServices(examples.deep);
  requests.pages[0].text=requests.pages[0].fullText='قال الشافعية: '+qual+'.';
  requests.pages[1].text=requests.pages[1].fullText='قال الحنفية: '+other+'.';
  const tools=makeRegistry(requests);
  const s=await tools.execute('search_library',{query:'هيئة السجل'});
  const reads=await Promise.all(s.hits.slice(0,2).map(h=>tools.execute('read_page',{handle:h.handle})));
  const ctx=context(tools.opened);
  assert.ok(paragraphs.checkParagraph('قال الشافعية: «'+qual+'» [['+reads[0].ref+']].',ctx).ok,
    'own school plus matching words');
  const comparative=tools.opened.get(reads[1].ref);
  const comparisonContext=context(new Map([[comparative.ref,{...comparative,row:{...comparative.row,subjectId:'FC-003910',bookId:'FC-003910',
    recordId:'FC-003910',bookTitle:'الموسوعة الفقهية الكويتية',title:'الموسوعة الفقهية الكويتية'}}]]));
  assert.ok(paragraphs.checkParagraph('قال الحنفية: «'+other+'» [['+comparative.ref+']].',comparisonContext).ok,
    'comparative book explicitly names the school');
  assert.ok(!paragraphs.checkParagraph('قال الحنابلة: «'+other+'» [['+comparative.ref+']].',comparisonContext).ok,
    'comparative book with no such school');
  const h1='إنما الأعمال بالنيات وإنما لكل امرئ ما نوى';
  const h2='من حسن إسلام المرء تركه ما لا يعنيه';
  const source = (matn,authority,grade)=>'قال رسول الله صلى الله عليه وسلم: «'+matn+'» رواه '+authority+'، '+grade+'.';
  const first=source(h1,'البخاري','صححه الألباني');
  const second=source(h2,'الترمذي','حسنه الترمذي');
  const item=(ref,text)=>({ref,kind:'lib_book',text,title:'النموذج',row:{...requests.pages[0],text,fullText:text}});
  const hadithCtx=context(new Map([[1,item(1,first)],[2,item(2,second)]]));
  const quote=(m,ref)=>'قال رسول الله صلى الله عليه وسلم: «'+m+'» [['+ref+']].';
  const valid=rendered(quote(h1,1)+' '+quote(h2,2),hadithCtx);
  assert.ok(valid.includes('البخاري') && valid.includes('الترمذي'),'each narration receives its collector');
  assert.ok(!paragraphs.checkParagraph(quote(h1,2),hadithCtx).ok,'the neighboring narration cannot confer its collector');
  assert.ok(!paragraphs.checkParagraph('قال رسول الله صلى الله عليه وسلم: «'+h1+'» حسنه الترمذي [[1]].',hadithCtx).ok,
    'the other narration cannot confer its grader');
  trace('school provenance, comparative named school, distinct narrations and bound grades',true);
}

async function fatwasAndNarrations() {
  const question='ما الوصف الذي أثبته كاتب الوقف على الخزانة؟';
  const answer='ذكر كاتب النموذج أن موضع الخزانة معلوم في السجل الأول. وتبقى آخر جملة من الفتوى محفوظة في المصدر.';
  const records=[true,false].map((linked,i)=>{
    const id='fixture-fatwa-'+i;
    return {...fatwa.buildFatwaRecord({id,sourceKind:'corpus',publisher:'ابن عثيمين',scholarId:'binothaimeen',authorityId:'bin_uthaymin',
      title:'جواب موضع الخزانة '+i,question,answer,contentMode:'written_fatwa',sourceBook:'مجموعة أمثلة الخزانة',
      url:linked?'https://binothaimeen.net/offline-proof':''}),id,sourceBook:'مجموعة أمثلة الخزانة',noLink:!linked};
  });
  const m='إنما الأعمال بالنيات وإنما لكل امرئ ما نوى';
  const ladder=await load('takhrij-ladder.js');
  const collector=ladder.TAKHRIJ_LADDER.find(r=>r.n===3) || ladder.TAKHRIJ_LADDER[0];
  const services=publicServices(examples.deep,{records,hadith:matns=>matns.map(matn=>matn===m
    ? {matn,subjectIds:[collector.ids[0]],atoms:['عن عمر قال رسول الله صلى الله عليه وسلم: «'+m+'».']}
    : {matn,subjectIds:[],atoms:[]})});
  const t=makeRegistry(services);
  const result=await t.execute('search_fatwas',{query:question,scholar:'ابن عثيمين'});
  assert.ok(result.ok && result.hits.length===2 && !result.hits.some(h=>'ref' in h),'selected publisher supplies two unopened fatwas');
  const wrong=await t.execute('search_fatwas',{query:question,scholar:'ابن باز'});
  assert.ok(!wrong.ok && t.opened.size===0,'a different collection cannot leak via a matching question');
  for(const [i,h] of result.hits.entries()){
    const entry=await t.execute('read_fatwa',{handle:h.handle});
    assert.equal(entry.answer,answer); assert.equal(entry.question,question);
    const fmt=rendered(cite(answer.split('. ')[0],entry.ref),context(t.opened));
    const packed=fmt.match(/<fatwafull\b[^>]*\bmatn="([^"]+)"/u);
    assert.ok(packed,'whole stored fatwa stays available to the reader');
    const full=Buffer.from(packed[1],'base64').toString('utf8');
    assert.equal(full,fatwa.serverOwnedBlock(records[i],[],{brief:false,env:{}}),'complete headed fatwa byte for byte');
    if(i===0) assert.ok(fmt.includes('<source ') && fmt.includes(records[i].url),'linked fatwa uses its real URL');
    else assert.ok(!fmt.includes('<source ') && fmt.includes(records[i].sourceBook),'linkless fatwa prints the real source line');
  }
  trace('stored fatwa search and complete opening, publisher, link and linkless source',true);
  const proof=await t.execute('takhrij',{matn:m});
  assert.ok(proof.ok && proof.collector && t.proofs.length===1,'confirmed takhrij from a bounded local stub');
  const missing='يحفظ أمين السجل دفاتره في موضع يعرفه أصحابها';
  assert.ok(!(await t.execute('takhrij',{matn:missing})).ok && t.proofs.length===1,'absent narration never borrows a different proof');
  const ctx=context(t.opened,t.proofs);
  const view=paragraphs.checkParagraph('قال رسول الله صلى الله عليه وسلم: «'+missing+'» [[1]].',ctx);
  assert.ok(!view.ok,'unverified ascription does not leave');
  trace('independently confirmed collector and unconfirmed narration',true);
}


async function mixedToolsOnWire() {
  const matn='إنما الأعمال بالنيات وإنما لكل امرئ ما نوى';
  const spec={...examples.deep,pages:[...examples.deep.pages]};
  const opening=spec.pages[0];
  spec.pages[0]+=' وعن عمر قال رسول الله صلى الله عليه وسلم: «'+matn+'».';
  const q='أين تحفظ الورقة بعد وصف أحرفها؟', a='تحفظ الورقة في درج السجل المعلوم عند القائم على الدار.';
  const record=fatwa.buildFatwaRecord({id:'six-tools-source',sourceKind:'corpus',publisher:'ابن عثيمين',scholarId:'binothaimeen',
    title:'موضع الورقة',question:q,answer:a,contentMode:'written_fatwa',url:'https://binothaimeen.net/offline-proof'});
  const ladder=await load('takhrij-ladder.js'), collector=ladder.TAKHRIJ_LADDER.find(row=>row.n===3);
  const services=publicServices(spec,{records:[record],hadith:matns=>matns.map(m=>({matn:m,subjectIds:[collector.ids[0]],
    atoms:['عن عمر قال رسول الله صلى الله عليه وسلم: «'+m+'».']}))});
  const opened={};
  let namedCollector='';
  const stub=replies({research:(i,call)=>{
    if (i===0) return [tool('search_library',{query:spec.question}),tool('search_fatwas',{query:q}),
      tool('read_verse',{sura:94,aya:6}),tool('takhrij',{matn})];
    const results=providerResults(call);
    for (const r of results) {
      if(r.ok && r.kind && r.ref) opened[r.kind]=r.ref;
      if(r.ok && r.collector) namedCollector=r.collector;
    }
    if (i===1) {
      const page=results.find(r=>r.fixtureToolUseId==='tool_0_0'), answer=results.find(r=>r.fixtureToolUseId==='tool_0_1');
      assert.ok(page && answer,'separate library/fatwa search handles returned');
      return [tool('read_page',{handle:page.hits[0].handle}),tool('read_fatwa',{handle:answer.hits[0].handle})];
    }
    return [];
  }, write:()=>[cite(opening,opened.lib_book),cite(a,opened.fatwa),'قال تعالى: [['+opened.verse+']].',
    'قال رسول الله صلى الله عليه وسلم: «'+matn+'» [['+opened.lib_book+']].'].join('\n\n')});
  const res=await drive({spec,services,provider:stub.provider,withTakhrij:true});
  assert.equal(res.oldWrites,0,'mixed tools stay on researcher: '+res.diagnostic?.fallbackReason+' '+JSON.stringify(res.diagnostic?.checks));
  const full=fatwa.serverOwnedBlock(record,[],{brief:false,env:{}});
  const expansion=res.text.match(/<fatwafull\b[^>]*\bmatn="([^"]+)"/u);
  assert.ok(full && (res.text.includes(full) || expansion && Buffer.from(expansion[1],'base64').toString('utf8')===full),
    'complete short fatwa retains its full heading, question and answer');
  assert.ok(res.text.includes('<book ') && res.text.includes(record.url));
  assert.ok(res.text.includes('<verse surah_num="94" ayah="6"></verse>') && namedCollector && res.text.includes(namedCollector));
  assert.equal(Object.keys(res.diagnostic.toolCalls).length,6);
  assert.equal(res.diagnostic.rewritten,0); // the full explicit provenance accepts each element on first check
  evidence.mixedSourceTurn={tools:res.diagnostic.toolCalls,opened:res.diagnostic.opened,refs:res.diagnostic.cited,
    firstStatusMs:res.diagnostic.firstStatusMs,firstNamedStatusMs:res.diagnostic.firstNamedStatusMs,rewritten:res.diagnostic.rewritten,
    legacyWriterCalls:res.oldWrites,wholeShortFatwa:true,bookCard:true,verseCoordinates:[94,6],collector:namedCollector};
  trace('six tools, one mixed-source normal turn, frozen fatwa, canonical verse and tool collector on the wire',true);
}

async function liveResearcherRepairs() {
  const spec=examples.scholar, services=publicServices(spec);
  let researchCalls=0;
  const maxTokensProvider=async o=>{
    if (o.phase==='research') {
      const idx=researchCalls++;
      if (idx===0) return {stop_reason:'tool_use',usage:{input_tokens:10,output_tokens:5},
        content:[{type:'tool_use',id:'t0',name:'search_library',input:{query:spec.question}}]};
      if (idx===1) {
        const handles=searchedHandles(o);
        return {stop_reason:'tool_use',usage:{input_tokens:10,output_tokens:5},
          content:handles.slice(0,2).map((handle,i)=>({type:'tool_use',id:'t1_'+i,name:'read_page',input:{handle}}))};
      }
      return {stop_reason:'max_tokens',usage:{input_tokens:10,output_tokens:3000},
        content:[{type:'text',text:'ملاحظات بحث مطولة انتهت عند حد المخرجات دون طلب أداة جديدة.'}]};
    }
    return {stop_reason:'end_turn',usage:{input_tokens:10,output_tokens:20},
      content:[{type:'text',text:[
        '## أقوال العلماء في المسألة',
        '**أدلة الجمهور:**',
        'ذكر المؤلف [[1]]: «'+spec.pages[0].slice(0,-1)+'» وهو المعتمد في الوصف.',
        cite(spec.pages[1],2),
        tier.B2_SCHOLAR_OFFER_FORM+' بسطت لك سائر الأوصاف.',
      ].join('\n\n')}]};
  };
  const liveOk=await drive({mode:'scholar',spec,services,provider:maxTokensProvider});
  assert.equal(liveOk.oldWrites,0,'text-only max_tokens at end of research proceeds to write: '+liveOk.diagnostic?.fallbackReason);
  assert.ok(liveOk.text.includes('## أقوال العلماء في المسألة') && liveOk.text.includes('**أدلة الجمهور:**'),
    'topical headings and bold subheadings pass without uncited-claim failure');

  researchCalls=0;
  const liveOff=await drive({mode:'scholar',spec,services,provider:maxTokensProvider,extraDeps:{extraEnv:{BRAIND2_B_LIVE:'off'}}});
  assert.equal(liveOff.oldWrites,1,'BRAIND2_B_LIVE=off restores strict research_incomplete fallback');
  assert.equal(liveOff.diagnostic?.fallbackReason,'research_incomplete');

  const matn='إنما الأعمال بالنيات وإنما لكل امرئ ما نوى';
  const ladder=await load('takhrij-ladder.js'), collector=ladder.TAKHRIJ_LADDER.find(row=>row.n===3);
  const hServices=publicServices(examples.deep,{hadith:matns=>matns.map(m=>({matn:m,subjectIds:[collector.ids[0]],
    atoms:['عن عمر قال رسول الله صلى الله عليه وسلم: «'+m+'».']}))});
  const tOn=makeRegistry(hServices,{env:{TAKHRIJ_V1:'on'}});
  const quotedProof=await tOn.execute('takhrij',{matn:'«'+matn+'»'});
  assert.ok(quotedProof.ok && quotedProof.collector,'takhrij strips outer guillemets when BRAIND2_B_LIVE is on');
  const tOff=makeRegistry(hServices,{env:{TAKHRIJ_V1:'on',BRAIND2_B_LIVE:'off'}});
  assert.equal((await tOff.execute('takhrij',{matn:'«'+matn+'»'})).ok,false,'BRAIND2_B_LIVE=off rejects guillemets in takhrij input');

  const pageWithTwo='قال رسول الله صلى الله عليه وسلم: «'+matn+'» رواه البخاري وأبو داود.';
  const multiCtx={opened:new Map([[1,{ref:1,kind:'lib_book',text:pageWithTwo,title:'النموذج',row:{...examples.deep,kind:'lib_book',text:pageWithTwo,fullText:pageWithTwo}}]]),
    proofs:[{matn,collector:'البخاري'}],mode:'deep',cards:wireCards,env:{}};
  assert.ok(paragraphs.checkParagraph('قال رسول الله صلى الله عليه وسلم: «'+matn+'» رواه أبو داود [[1]].',multiCtx).ok,
    'collector printed on the cited page remains approved alongside tool proof');
  assert.ok(!paragraphs.checkParagraph('قال رسول الله صلى الله عليه وسلم: «'+matn+'» رواه ابن ماجه [[1]].',multiCtx).ok,
    'collector absent from both proof and cited page still fails');
  assert.equal(paragraphs.checkParagraph('## إيداع أوراق المسودة واجب',multiCtx).reason,'citation_required',
    'heading stating a ruling still requires citation');
  const downHeadingRetired=paragraphs.downgradeParagraph('## القول الأول: إيداع الأوراق واجب',{kind:'heading',refs:[]},multiCtx);
  assert.equal(downHeadingRetired.ok,false,'G1 retires downgradeParagraph completely');
  const downHeading=paragraphs.downgradeParagraph('## القول الأول: إيداع الأوراق واجب',{kind:'heading',refs:[]},{...multiCtx,env:{BRAIND2_G1:'off'}});
  assert.ok(downHeading.ok && downHeading.kind==='heading' && downHeading.text==='## القول الأول',
    'BRAIND2_G1=off restores legacy heading downgrade');

  // BRAIND2_B_CHECKS: comma-shifted quotes, general encyclopedia school support, non-narration Prophet mention, footnote collector, parallel repairs
  const commaPage='ثم مسح رأسه بيديه، فأقبل بهما وأدبر بدأ، بمقدم رأسه حتى ذهب بهما إلى قفاه.';
  const commaCtx={opened:new Map([[1,{ref:1,kind:'lib_book',text:commaPage,title:'النموذج',row:{...examples.deep,kind:'lib_book',text:commaPage,fullText:commaPage}}]]),
    proofs:[],mode:'deep',cards:wireCards,env:{}};
  assert.ok(paragraphs.checkParagraph('وفيه: «ثم مسح رأسه بيديه فأقبل بهما وأدبر، بدأ بمقدم رأسه حتى ذهب بهما إلى قفاه» [[1]].',commaCtx).ok,
    'quote matching word-for-word across Shamela comma shift passes');
  assert.equal(paragraphs.checkParagraph('وفيه: «ثم مسح رأسه بيديه فأقبل بهما وأدبر، بدأ بمقدم رأسه حتى ذهب بهما إلى قفاه» [[1]].',
    {...commaCtx,env:{BRAIND2_B_CHECKS:'off'}}).reason,'quote_not_on_cited_source','BRAIND2_B_CHECKS=off restores punctuation-sensitive quote check');

  const nonNarrationPage='لم يرد في السنة أمر من النبي صلى الله عليه وسلم بحفظ المسودة في غلاف أحمر، وما نقل عنه من ذلك مجرد فعل.';
  const nonNarrationCtx={opened:new Map([[1,{ref:1,kind:'lib_book',text:nonNarrationPage,title:'النموذج',row:{...examples.deep,kind:'lib_book',text:nonNarrationPage,fullText:nonNarrationPage}}]]),
    proofs:[],mode:'deep',cards:wireCards,env:{}};
  assert.ok(paragraphs.checkParagraph('أنه لم يرد في السنة أمر من النبي صلى الله عليه وسلم بحفظ المسودة في غلاف أحمر، وما نقل عنه مجرد فعل [[1]].',nonNarrationCtx).ok,
    'negated command / juristic action discussion does not trigger false collector_not_proved');
  assert.equal(paragraphs.checkParagraph('أنه لم يرد في السنة أمر من النبي صلى الله عليه وسلم بحفظ المسودة في غلاف أحمر [[1]].',
    {...nonNarrationCtx,env:{BRAIND2_B_CHECKS:'off'}}).reason,'collector_not_proved','BRAIND2_B_CHECKS=off restores old broad Prophet verb filter');

  const footPage='قال رسول الله صلى الله عليه وسلم: «'+matn+'» (1).\n(1) أخرجه مسلم في صحيحه.';
  const footCtx={opened:new Map([[1,{ref:1,kind:'lib_book',text:footPage,title:'النموذج',row:{...examples.deep,kind:'lib_book',text:footPage,fullText:footPage}}]]),
    proofs:[],mode:'deep',cards:wireCards,env:{}};
  const footRes=paragraphs.checkParagraph('قال رسول الله صلى الله عليه وسلم: «'+matn+'» [[1]].',footCtx);
  assert.ok(footRes.ok && footRes.text.includes('مسلم'),'Shamela numbered footnote collector credited on opened page');

  const genBookPage='المشهور من مذهب الحنابلة وجوب حفظ المسودة في غلاف مستقل.';
  const genBookCtx={opened:new Map([[1,{ref:1,kind:'lib_book',text:genBookPage,title:'موسوعة عامة',
    row:{kind:'lib_book',subjectId:'FC-003919',bookId:'FC-003919',recordId:'FC-003919:1:1',text:genBookPage,fullText:genBookPage}}]]),
    proofs:[],mode:'scholar',cards:wireCards,env:{}};
  assert.ok(paragraphs.checkParagraph('المشهور من مذهب الحنابلة وجوب حفظ المسودة في غلاف مستقل [[1]].',genBookCtx).ok,
    'general unschooled encyclopedia naming a school supports that school');
  assert.equal(paragraphs.checkParagraph('المشهور من مذهب الحنابلة عدم وجوب حفظ المسودة في غلاف مستقل [[1]].',genBookCtx).reason,
    'school_not_supported','contradicting polarity on general encyclopedia still fails');

  let activeRepairs=0, peakRepairs=0;
  const parStub=replies({
    research:retrieveThenOpen,
    write:()=>['## عنوان القسم', cite(spec.bad,77), cite(spec.bad,78), cite(spec.pages[2],3), tier.B2_SCHOLAR_OFFER_FORM+' بسطت لك سائر الأوصاف.'].join('\n\n'),
    repair:async(idx)=>{
      activeRepairs++; peakRepairs=Math.max(peakRepairs,activeRepairs);
      for(let t=0;t<4;t++) await turnTick();
      activeRepairs--;
      return idx===0 ? '## عنوان القسم\n\n'+cite(spec.pages[0],1) : cite(spec.pages[1],2)+'\n\n'+cite(spec.pages[1],2);
    }
  });
  const parRes=await drive({mode:'scholar',spec,services,provider:parStub.provider});
  assert.equal(parRes.oldWrites,0,'parallel multi-paragraph repair with echoed heading and split body succeeds: '+parRes.diagnostic?.fallbackReason);
  assert.ok(peakRepairs>=2,'multiple failed paragraphs repair concurrently');

  // BRAIND2_B_WIRE: scholar offer with Arabic comma, single repair on invalid offer candidate, legacy <hadith>/<suggestions> sanitization
  const commaOffer=tier.B2_SCHOLAR_OFFER_FORM+' في بيان مواضع الظاهر والباطن، وفي تفصيل الأقوال الفرعية.';
  assert.ok(paragraphs.checkParagraph(commaOffer,{opened:new Map(),proofs:[],mode:'scholar',env:{}}).ok,
    'scholar offer listing two topics separated by Arabic comma passes');
  assert.equal(paragraphs.checkParagraph(commaOffer,{opened:new Map(),proofs:[],mode:'scholar',env:{BRAIND2_B_WIRE:'off'}}).reason,
    'invalid_offer','BRAIND2_B_WIRE=off restores comma rejection on scholar offer');

  let offerRepairs=0;
  const legacyTagSpec={...examples.scholar,pages:[...examples.scholar.pages]};
  legacyTagSpec.pages[0]+=' وعن عمر قال رسول الله صلى الله عليه وسلم: «'+matn+'» رواه مسلم.';
  const legacyTagStub=replies({
    research:retrieveThenOpen,
    write:()=>[
      'قال رسول الله صلى الله عليه وسلم: <hadith narrator="مسلم">'+matn+'</hadith> [[1]].',
      cite(legacyTagSpec.pages[1],2),
      tier.B2_SCHOLAR_OFFER_FORM+' في بيان هذه المسألة، وهذا واجب.',
      '<suggestions>\n- سؤال مقترح أول؟\n</suggestions>',
    ].join('\n\n'),
    repair:()=>{ offerRepairs++; return commaOffer; }
  });
  const legacyTagRes=await drive({mode:'scholar',spec:legacyTagSpec,services:publicServices(legacyTagSpec),provider:legacyTagStub.provider});
  assert.equal(legacyTagRes.oldWrites,0,'legacy <hadith>/<suggestions> sanitized and invalid offer repaired once: '+legacyTagRes.diagnostic?.fallbackReason);
  assert.equal(offerRepairs,1,'invalid trailing offer triggers exactly one offer repair, not a duplicate missing_offer slot');
  assert.ok(!legacyTagRes.text.includes('<suggestions') && !legacyTagRes.text.includes('<hadith'),'legacy XML tags absent from reader wire');

  // BRAIND2_B_NARRATION: jurist commentary after non-speech Prophet mention + downgrade fallback to revised refs
  const ibnRushdPage='اختلفوا في الآثار الواردة بمسحه صلى الله عليه وسلم أذنيه: هل هي زيادة على ما في الكتاب؛ فمن أوجبهما جعلها مبينة لمجمل الكتاب.';
  const ibnRushdCtx={opened:new Map([[1,{ref:1,kind:'lib_book',text:ibnRushdPage,title:'بداية المجتهد',
    row:{kind:'lib_book',subjectId:'FC-003592',bookId:'FC-003592',recordId:'FC-003592:1:21',text:ibnRushdPage,fullText:ibnRushdPage}}]]),
    proofs:[],mode:'scholar',cards:wireCards,env:{}};
  assert.ok(paragraphs.checkParagraph('اختلفوا في الآثار الواردة بمسحه صلى الله عليه وسلم أذنيه: هل هي زيادة على ما في الكتاب، «فمن أوجبهما جعلها مبينة لمجمل الكتاب» [[1]].',ibnRushdCtx).ok,
    'jurist question/quote following بمسحه صلى الله عليه وسلم is not misclassified as an unproved hadith matn');
  assert.equal(paragraphs.checkParagraph('اختلفوا في الآثار الواردة بمسحه صلى الله عليه وسلم أذنيه: هل هي زيادة على ما في الكتاب، «فمن أوجبهما جعلها مبينة لمجمل الكتاب» [[1]].',
    {...ibnRushdCtx,env:{BRAIND2_B_NARRATION:'off'}}).reason,'collector_not_proved','BRAIND2_B_NARRATION=off restores raw findTargets match');

  const uncitedInitStub=replies({
    research:retrieveThenOpen,
    write:()=>['فقرة تمهيدية بلا إحالة.', cite(spec.pages[1],2), cite(spec.pages[2],3), commaOffer].join('\n\n'),
    repair:()=>cite(spec.pages[0],1)+' وقال المؤلف: «'+spec.bad+'» [[1]].'
  });
  const uncitedInitRes=await drive({mode:'scholar',spec,services,provider:uncitedInitStub.provider});
  assert.equal(uncitedInitRes.oldWrites,0,'uncited initial paragraph whose repair cites an opened ref downgrades cleanly from revised ref: '+uncitedInitRes.diagnostic?.fallbackReason);

  // BRAIND2_B_LEAD: plain short colon lead-in / evidence subheading makes no standalone claim
  assert.equal(paragraphs.checkParagraph('ودليل هذا القول من وجوه:',{opened:new Map(),proofs:[],mode:'scholar',env:{}}).kind,'heading');
  assert.ok(paragraphs.checkParagraph('ودليل هذا القول من وجوه:',{opened:new Map(),proofs:[],mode:'scholar',env:{}}).ok);
  assert.ok(paragraphs.checkParagraph('أدلة القائلين بالسنية',{opened:new Map(),proofs:[],mode:'scholar',env:{}}).ok);
  assert.equal(paragraphs.checkParagraph('ودليل هذا القول من وجوه:',{opened:new Map(),proofs:[],mode:'scholar',env:{BRAIND2_B_LEAD:'off'}}).reason,
    'citation_required','BRAIND2_B_LEAD=off restores citation_required on plain colon lead-in');

  // BRAIND2_G1: two-stage narrow rewrite, whole-paragraph omission + empty heading & series connectedness, widened Prophetic wording detector
  const narrowStub=replies({
    research:retrieveThenOpen,
    write:()=>[
      '## الدليل المهجور',
      cite('قال الكاتب «'+spec.bad+'»',1),
      '## أدلة الوصف',
      '**الدليل الأول:** '+cite('قال الكاتب «'+spec.bad+'»',2),
      '**الدليل الثاني:** '+cite(spec.pages[1],2),
      '**الدليل الثالث:** '+cite(spec.pages[2],3),
      cite('وقال المؤلف «'+spec.bad+'»',1),
      commaOffer,
    ].join('\n\n'),
    repair:(idx)=>{
      // Slot 1 (bad under ## الدليل المهجور): fails both stage 1 and stage 2 -> omitted, taking ## الدليل المهجور with it
      // Slot 3 (**الدليل الأول:** bad): fails both stage 1 and stage 2 -> omitted, renumbering الدليل الثاني/الثالث -> الأول/الثاني
      // Slot 6 (bad): fails stage 1, succeeds on stage 2 narrow rewrite!
      if (idx===2) return '**الدليل الأول:** '+cite('قال الكاتب «'+spec.bad+'»',2);
      if (idx===5) return cite(spec.pages[0],1);
      return cite('قال الكاتب «'+spec.bad+'»',1);
    }
  });
  const narrowRes=await drive({mode:'scholar',spec,services,provider:narrowStub.provider});
  assert.equal(narrowRes.oldWrites,0,'G1 two-stage narrow rewrite and omission complete cleanly: '+narrowRes.diagnostic?.fallbackReason);
  assert.equal(narrowRes.diagnostic.downgraded,0,'zero downgraded source fragments under G1');
  assert.ok(!narrowRes.text.includes('الدليل المهجور'),'empty heading omitted with its failed paragraph');
  assert.ok(narrowRes.text.includes('**الدليل الأول:**') && narrowRes.text.includes('**الدليل الثاني:**') && !narrowRes.text.includes('**الدليل الثالث:**'),
    'surviving numbered proofs renumbered sequentially without a gap');
  assert.ok(says(narrowRes.text,spec.pages[0]),'stage-2 narrow rewrite preserves supported paragraph in place');

  // Widened Prophetic wording: round brackets and inside scholar «...» (including quoted fatwa)
  const roundBracketBare='ذكر العالم في الفتوى: «هنا يظهر الأصل، جاء قوله عليه السلام: ('+matn+')» [[1]].';
  const bareFatwaPage='هنا يظهر الأصل، جاء قوله عليه السلام: ('+matn+').';
  const bareFatwaCtx={opened:new Map([[1,{ref:1,kind:'fatwa',text:bareFatwaPage,title:'فتوى',row:{kind:'fatwa',text:bareFatwaPage,fullText:bareFatwaPage,fatwaRecord:{question:'س',answer:bareFatwaPage}}}]]),
    proofs:[],mode:'scholar',cards:wireCards,env:{}};
  assert.equal(paragraphs.checkParagraph(roundBracketBare,bareFatwaCtx).reason,'collector_not_proved',
    'Prophetic wording in round brackets inside scholar/fatwa quote requires collector under G1');
  assert.ok(paragraphs.checkParagraph(roundBracketBare,{...bareFatwaCtx,env:{BRAIND2_G1:'off'}}).ok,
    'BRAIND2_G1=off restores pre-G1 detector');
  const backedFatwaRes=paragraphs.checkParagraph(roundBracketBare,{...bareFatwaCtx,proofs:[{matn,collector:'مسلم'}]});
  assert.ok(backedFatwaRes.ok && backedFatwaRes.text.includes('» (مسلم)'),'proved collector placed cleanly outside scholar «...» quote');

  // BRAIND2_G2: closing offer never causes fallback, 2-paragraph repair checked individually, semantic unanswered_question
  let g2OfferCalls=0;
  const badOfferStub=replies({
    research:retrieveThenOpen,
    write:()=>[cite(spec.pages[0],1), cite(spec.pages[1],2), tier.B2_SCHOLAR_OFFER_FORM+' وهذا واجب عند الحنابلة.'].join('\n\n'),
    repair:()=>{ g2OfferCalls++; return tier.B2_SCHOLAR_OFFER_FORM+' وهذا حرام لا يجوز.'; }
  });
  const badOfferRes=await drive({mode:'scholar',spec,services,provider:badOfferStub.provider});
  assert.equal(badOfferRes.oldWrites,0,'G2 failed offer repair omits offer and delivers answer: '+badOfferRes.diagnostic?.fallbackReason);
  assert.equal(g2OfferCalls,1,'failed offer repaired once then omitted');
  assert.ok(!badOfferRes.text.includes(tier.B2_SCHOLAR_OFFER_FORM),'invalid offer absent from delivered text');
  assert.equal(badOfferRes.diagnostic.checks.at(-1).outcome,'omitted_offer');
  const badOfferOffStub=replies({
    research:retrieveThenOpen,
    write:()=>[cite(spec.pages[0],1), cite(spec.pages[1],2), tier.B2_SCHOLAR_OFFER_FORM+' وهذا واجب عند الحنابلة.'].join('\n\n'),
    repair:()=>tier.B2_SCHOLAR_OFFER_FORM+' وهذا حرام لا يجوز.'
  });
  const badOfferOff=await drive({mode:'scholar',spec,services,provider:badOfferOffStub.provider,extraDeps:{extraEnv:{BRAIND2_G2:'off'}}});
  assert.equal(badOfferOff.oldWrites,1,'BRAIND2_G2=off restores missing_offer fallback');
  assert.equal(badOfferOff.diagnostic?.fallbackReason,'missing_offer');

  // 2-paragraph repair with 1 good paragraph + 1 bad paragraph: checked individually
  const splitMixStub=replies({
    research:retrieveThenOpen,
    write:()=>[cite(spec.pages[0],1), cite('قال الكاتب «'+spec.bad+'»',2), cite(spec.pages[2],3), commaOffer].join('\n\n'),
    repair:(idx)=>idx===0
      ? cite('قال الكاتب «'+spec.bad+'»',2)+'\n\n'+cite(spec.pages[1],2)
      : cite('قال الكاتب «'+spec.bad+'»',2)
  });
  const splitMixRes=await drive({mode:'scholar',spec,services,provider:splitMixStub.provider});
  assert.equal(splitMixRes.oldWrites,0,'2-paragraph repair keeps passing sub-paragraph and omits failing one: '+splitMixRes.diagnostic?.fallbackReason);
  assert.ok(says(splitMixRes.text,spec.pages[1]) && !says(splitMixRes.text,spec.bad),'passing half of 2-paragraph repair delivered');

  // Semantic answerCoversQuestion: pure dispute framing alone or lost question part triggers unanswered_question
  const framingSpec={...examples.deep,pages:['اختلف العلماء في هذه المسألة على أقوال متعددة.',examples.deep.pages[1],examples.deep.pages[2]]};
  const framingServices=publicServices(framingSpec);
  const framingStub=replies({
    research:retrieveThenOpen,
    write:()=>[cite(framingSpec.pages[0],1), cite('قال الكاتب «'+examples.deep.bad+'»',2)].join('\n\n'),
    repair:()=>cite('قال الكاتب «'+examples.deep.bad+'»',2)
  });
  const framingRes=await drive({mode:'deep',spec:framingSpec,services:framingServices,provider:framingStub.provider});
  assert.equal(framingRes.oldWrites,1,'pure dispute framing with omitted views falls back as unanswered_question');
  assert.equal(framingRes.diagnostic?.fallbackReason,'unanswered_question');

  const multiQSpec={...examples.deep,question:'كيف يكتب الناسخ وصف السجل؟ وكيف تحفظ نسخة بيان التسليم مع الأوراق؟'};
  const multiQServices=publicServices(multiQSpec);
  const multiQReading={question:multiQSpec.question,own:multiQSpec.question,parts:[
    {kind:'manner',q:'كيف يكتب الناسخ وصف السجل؟',text:'كيف يكتب الناسخ وصف السجل؟',limits:[]},
    {kind:'manner',q:'كيف تحفظ نسخة بيان التسليم مع الأوراق؟',text:'كيف تحفظ نسخة بيان التسليم مع الأوراق؟',limits:[]},
  ]};
  const multiQStub=replies({
    research:retrieveThenOpen,
    write:()=>[cite('تحفظ نسخة البيان «'+multiQSpec.bad+'»',3), cite(multiQSpec.pages[0],1)].join('\n\n'),
    repair:()=>cite('تحفظ نسخة البيان «'+multiQSpec.bad+'»',3)
  });
  const multiQRes=await drive({mode:'deep',spec:multiQSpec,services:multiQServices,reading:multiQReading,provider:multiQStub.provider});
  assert.equal(multiQRes.oldWrites,1,'losing an entire asked part before text is sent falls back as unanswered_question');
  assert.equal(multiQRes.diagnostic?.fallbackReason,'unanswered_question');
  const multiQOffStub=replies({
    research:retrieveThenOpen,
    write:()=>[cite(multiQSpec.pages[0],1), cite('تحفظ نسخة البيان «'+multiQSpec.bad+'»',3)].join('\n\n'),
    repair:()=>cite('تحفظ نسخة البيان «'+multiQSpec.bad+'»',3)
  });
  const multiQOffRes=await drive({mode:'deep',spec:multiQSpec,services:multiQServices,reading:multiQReading,provider:multiQOffStub.provider,
    extraDeps:{extraEnv:{BRAIND2_G3:'off'}}});
  assert.equal(multiQOffRes.oldWrites,1,'BRAIND2_G3=off post-write check falls back when Part 2 is lost');
  assert.equal(multiQOffRes.diagnostic?.fallbackReason,'unanswered_question');

  // BRAIND2_G3: progressive paragraph streaming while writing, heading waits for section body, mid-write break ends cleanly without fallback
  let emittedDuringWrite='', headingHeldBeforeBody=false;
  const progFrames=[];
  const progProvider=async o=>{
    if (o.phase==='research') {
      const hasResults=providerResults(o).length>0;
      if (!hasResults) return {stop_reason:'tool_use',usage:{input_tokens:10,output_tokens:5},
        content:[{type:'tool_use',id:'p0',name:'search_library',input:{query:spec.question}}]};
      const handles=searchedHandles(o);
      if (handles.length && !providerResults(o).some(r=>r.ref)) {
        return {stop_reason:'tool_use',usage:{input_tokens:10,output_tokens:5},
          content:handles.slice(0,3).map((handle,i)=>({type:'tool_use',id:'p1_'+i,name:'read_page',input:{handle}}))};
      }
      return {stop_reason:'end_turn',usage:{input_tokens:10,output_tokens:5},content:[{type:'text',text:'تم البحث.'}]};
    }
    if (o.phase==='write') {
      const p0=cite(spec.pages[0],1);
      o.onText(p0+'\n\n');
      await turnTick(); await turnTick();
      emittedDuringWrite=frameText(progFrames);
      o.onText('## تفصيل العلامات\n\n');
      await turnTick(); await turnTick();
      headingHeldBeforeBody=!frameText(progFrames).includes('## تفصيل العلامات');
      const p1=cite(spec.pages[1],2);
      o.onText(p1+'\n\n');
      await turnTick(); await turnTick();
      o.onText('## قسم لم يكتمل\n\nفقرة مقطوعة في منتصف الجملة بلا إتمام');
      throw Error('simulated mid-write break after verified paragraphs streamed');
    }
    throw Error('unexpected repair');
  };
  const progRes=await drive({mode:'deep',spec,services,provider:progProvider,onEvent:f=>progFrames.push(f)});
  assert.ok(says(emittedDuringWrite,spec.pages[0]),'first verified paragraph emitted on SSE while write is still streaming');
  assert.ok(headingHeldBeforeBody,'heading waits for first verified paragraph of its section before streaming');
  assert.equal(progRes.oldWrites,0,'once text has been sent there is no fallback on mid-write break');
  assert.equal(progRes.diagnostic?.partialBreakReason,'write_failure');
  assert.ok(says(progRes.text,spec.pages[0]) && says(progRes.text,spec.pages[1]) && progRes.text.includes('## تفصيل العلامات'),
    'verified paragraphs and backed section heading survive mid-write break');
  assert.ok(!progRes.text.includes('قسم لم يكتمل') && !progRes.text.includes('فقرة مقطوعة'),
    'unbacked trailing heading and incomplete tail paragraph discarded cleanly');
  assert.equal(progFrames.filter(f=>f.type==='message_stop').length,1,'SSE stream finalizes cleanly once after mid-write break');
  evidence.midStreamBreak={partialBreakReason:progRes.diagnostic?.partialBreakReason,firstReleaseMs:progRes.diagnostic?.firstReleaseMs,
    oldWrites:progRes.oldWrites,readerSees:progRes.text};

  // BRAIND2_G4: repair call receives cited sources + 1-line index of others
  const inst=await load('researcher/instructions.js');
  const sampleSources=[
    {ref:1,kind:'lib_book',title:'كتاب أول',author:'مؤلف أول',vol:1,page:10,text:'نص المصدر الأول الكامل الطويل جدا'},
    {ref:2,kind:'lib_book',title:'كتاب ثان',author:'مؤلف ثان',vol:2,page:25,text:'نص المصدر الثاني الكامل الطويل جدا'},
    {ref:3,kind:'verse',title:'القرآن الكريم',sura:94,aya:6,text:'إن مع العسر يسرا'},
  ];
  const g4Prompt=inst.repairRequest({index:1,question:'سؤال',paragraph:'حكم كذا [[2]].',before:'',after:'',
    reason:'quote_not_on_cited_source',sources:sampleSources,proofs:[],offer:false,stage:1,env:{}});
  assert.ok(g4Prompt.includes('نص المصدر الثاني الكامل') && !g4Prompt.includes('نص المصدر الأول الكامل') && !g4Prompt.includes('إن مع العسر يسرا'),
    'G4 repair receives full text only of cited source [[2]]');
  assert.ok(g4Prompt.includes('[[1]] · lib_book · كتاب أول') && g4Prompt.includes('[[3]] · verse · القرآن الكريم'),
    'G4 repair receives 1-line index of uncited sources');
  const g4OffPrompt=inst.repairRequest({index:1,question:'سؤال',paragraph:'حكم كذا [[2]].',before:'',after:'',
    reason:'quote_not_on_cited_source',sources:sampleSources,proofs:[],offer:false,stage:1,env:{BRAIND2_G4:'off'}});
  assert.ok(g4OffPrompt.includes('نص المصدر الأول الكامل') && g4OffPrompt.includes('نص المصدر الثاني الكامل'),
    'BRAIND2_G4=off restores sending all opened source texts');

  // BRAIND2_G7: case-bound fatwa instruction in researcher writer system prompt
  const { CASE_BOUND_FATWA_RULE } = await load('bw2-narration-context.js');
  const g7SysOn=inst.researcherInstructions('scholar','قواعد','','',{});
  const g7SysOff=inst.researcherInstructions('scholar','قواعد','','',{BRAIND2_G7:'off'});
  assert.ok(g7SysOn.includes(CASE_BOUND_FATWA_RULE),'G7 case-bound fatwa rule included in researcher instructions');
  assert.ok(!g7SysOff.includes(CASE_BOUND_FATWA_RULE),'BRAIND2_G7=off omits G7 case-bound fatwa rule');

  trace('live researcher max_tokens notes, quoted takhrij matn, topical headings, mid-sentence citation and combined collector proof',true);
}

async function j1WholeSentenceAndSeamJoin() {
  const spec = examples.deep, services = publicServices(spec);
  const tools = makeRegistry(services);
  const s = await tools.execute('search_library', { query: spec.question });
  const p1 = await tools.execute('read_page', { handle: s.hits[0].handle });
  const verse = await tools.execute('read_verse', { sura: 94, aya: 6 });
  const ctxOn = context(tools.opened, tools.proofs);
  const ctxOff = { ...ctxOn, env: { BRAIND2_J1: 'off' } };

  // 1. renderParagraph punctuation collisions & lone dot after <verse>
  const commaCite = paragraphs.checkParagraph('يكتب الناسخ وصف السجل الذي أعاده، [[' + p1.ref + ']].', ctxOn);
  assert.ok(commaCite.ok);
  const commaRendered = paragraphs.renderParagraph(commaCite, ctxOn, new Set());
  assert.ok(!commaRendered.includes('،.') && commaRendered.includes('الذي أعاده.'), 'J1 cleans comma-dot after stripped ref');
  const commaRenderedOff = paragraphs.renderParagraph(paragraphs.checkParagraph('يكتب الناسخ وصف السجل الذي أعاده، [[' + p1.ref + ']].', ctxOff), ctxOff, new Set());
  assert.ok(commaRenderedOff.includes('،.'), 'BRAIND2_J1=off preserves pre-J1 comma-dot');

  const qCite = paragraphs.checkParagraph('هل يثبت الكاتب وصف السجل؟ [[' + p1.ref + ']].', ctxOn);
  assert.ok(qCite.ok && !paragraphs.renderParagraph(qCite, ctxOn, new Set()).includes('؟.'), 'J1 cleans question-dot');

  const vCite = paragraphs.checkParagraph('قال تعالى: [[' + verse.ref + ']].', ctxOn);
  const vRendered = paragraphs.renderParagraph(vCite, ctxOn, new Set());
  assert.ok(!/<\/verse>[ \t]*\./u.test(vRendered), 'J1 removes lone period after <verse> block tag');
  const vRenderedOff = paragraphs.renderParagraph(paragraphs.checkParagraph('قال تعالى: [[' + verse.ref + ']].', ctxOff), ctxOff, new Set());
  assert.ok(/<\/verse>\./u.test(vRenderedOff), 'BRAIND2_J1=off preserves pre-J1 trailing period after <verse>');

  // 2. checkParagraph incomplete sentences & unshown pointers
  for (const cut of [
    '…يكتب الناسخ أن الوصفين مبنيان… [[' + p1.ref + ']].',
    'يكتب الناسخ وصف السجل. والنظر في ترجيح أحد وصفي التسليم [[' + p1.ref + ']].',
    'يكتب الناسخ وصف السجل، وذكر أن أمين الدار، ثم حفظ النسخة [[' + p1.ref + ']].',
  ]) {
    assert.equal(paragraphs.checkParagraph(cut, ctxOn).reason, 'incomplete_sentence', 'J1 rejects cut sentence: ' + cut);
    assert.ok(paragraphs.checkParagraph(cut, ctxOff).ok, 'BRAIND2_J1=off allows pre-J1 sentence: ' + cut);
  }
  for (const ptr of [
    'وقد نص الكتاب على أن الناسخ يكتب وصف السجل [[' + p1.ref + ']].',
    'يكتب الناسخ وصف السجل الذي أعاده كما قرره في عبارته [[' + p1.ref + ']].',
    'يكتب الناسخ وصف السجل الذي أعاده بما استدلوا به من السنة [[' + p1.ref + ']].',
    'يكتب الناسخ وصف السجل، والمعتمد عند أصحاب القول الأول هو الأول [[' + p1.ref + ']].',
  ]) {
    assert.equal(paragraphs.checkParagraph(ptr, ctxOn).reason, 'unshown_pointer', 'J1 rejects unshown pointer: ' + ptr);
    assert.ok(paragraphs.checkParagraph(ptr, ctxOff).ok, 'BRAIND2_J1=off allows pre-J1 pointer: ' + ptr);
  }

  // 3. connectCheckedParagraphs dangling continuative openings
  const openSlot0 = { slotIndex: 0, raw: '## بيان الوصف', omitted: false, omittedKind: 'heading', parts: [paragraphs.checkParagraph('## بيان الوصف', ctxOn)] };
  const openSlot1 = { slotIndex: 1, raw: 'ونصت الوثيقة على وصف السجل [[' + p1.ref + ']].', omitted: false, omittedKind: 'body',
    parts: [paragraphs.checkParagraph('ونصت الوثيقة على وصف السجل [[' + p1.ref + ']].', ctxOn)] };
  const connCheck = paragraphs.connectCheckedParagraphs([openSlot0, openSlot1], { dropDangling: false, j1: true, opened: tools.opened });
  assert.deepEqual(connCheck.danglingSlotIndices, [1], 'J1 flags continuative opening first under heading');
  const connCleaned = paragraphs.connectCheckedParagraphs([openSlot0, openSlot1], { dropDangling: true, j1: true, opened: tools.opened });
  assert.ok(connCleaned.paragraphs[1].text.startsWith('نصت الوثيقة'), 'J1 strips orphan leading waw when writer gives no replacement');

  // 4. Two-sided writer seam join after omission (and safety check refusing claim-adding seam output)
  let seamPayloadSeen = '';
  const seamOmitStub = replies({
    research: retrieveThenOpen,
    write: () => [
      cite(spec.pages[0], 1),
      cite('ونص السجل «' + spec.bad.slice(0, -1) + '»', 2),
      cite(spec.pages[2], 3),
    ].join('\n\n'),
    repair: () => cite('ونص السجل «' + spec.bad.slice(0, -1) + '»', 2),
    seam: (_, call) => {
      seamPayloadSeen = JSON.stringify(call.body.messages.at(-1));
      return 'وتحفظ في دار الوثائق نسخة من بيان التسليم مع وصف الأوراق التي أعيدت [[3]].';
    },
  });
  const seamOmitRes = await drive({ mode: 'deep', spec, services, provider: seamOmitStub.provider });
  assert.equal(seamOmitRes.oldWrites, 0);
  assert.equal(seamOmitRes.diagnostic.seamCalls, 1, 'one two-sided seam join call after middle omission');
  assert.equal(seamOmitRes.diagnostic.seamApplied, 1, 'valid seam join applied');
  assert.ok(seamPayloadSeen.includes(spec.pages[0].slice(0, 20)) && seamPayloadSeen.includes(spec.pages[2].slice(0, 20)),
    'seam join prompt carries paragraphs on both sides of the omission');
  assert.ok(seamOmitRes.text.includes('وتحفظ في دار الوثائق نسخة من بيان التسليم'), 'joined paragraph delivered');

  // Unsafe seam reply adding unsupported quote/claim is rejected and verified original stands
  const unsafeSeamStub = replies({
    research: retrieveThenOpen,
    write: () => [cite(spec.pages[0], 1), cite('ونص السجل «' + spec.bad.slice(0, -1) + '»', 2), cite(spec.pages[2], 3)].join('\n\n'),
    repair: () => cite(spec.pages[1], 2),
    seam: () => cite('قال الكاتب «' + spec.bad + '»', 2) + '\n\n' + cite(spec.pages[2], 3),
  });
  const unsafeSeamRes = await drive({ mode: 'deep', spec, services, provider: unsafeSeamStub.provider });
  assert.equal(unsafeSeamRes.diagnostic.seamCalls, 1);
  assert.equal(unsafeSeamRes.diagnostic.seamApplied, 0, 'claim-adding seam reply rejected by paragraph checks');
  assert.ok(says(unsafeSeamRes.text, spec.pages[1]) && !says(unsafeSeamRes.text, spec.bad), 'verified repair preserved on unsafe seam rejection');

  // BRAIND2_J1=off makes zero seam calls
  const seamOffStub = replies({
    research: retrieveThenOpen,
    write: () => [cite(spec.pages[0], 1), cite('ونص السجل «' + spec.bad.slice(0, -1) + '»', 2), cite(spec.pages[2], 3)].join('\n\n'),
    repair: () => cite(spec.pages[1], 2),
    seam: () => { throw Error('seam must not run when BRAIND2_J1=off'); },
  });
  const seamOffRes = await drive({ mode: 'deep', spec, services, provider: seamOffStub.provider, extraDeps: { extraEnv: { BRAIND2_J1: 'off' } } });
  assert.equal(seamOffRes.diagnostic.seamCalls, undefined);

  trace('J1 whole-sentence checks, punctuation/verse cleanup, dangling openings and two-sided seam join (on/off)', true);
}

async function j2ViewDelivery() {
  const inst = await load('researcher/instructions.js');
  assert.ok(inst.researcherInstructions('scholar', 'قواعد', '', '', {}).includes(inst.J2_SCHOLAR_WRITE_RULE));
  assert.ok(!inst.researcherInstructions('deep', 'قواعد', '', '', {}).includes(inst.J2_SCHOLAR_WRITE_RULE));
  assert.ok(inst.researcherInstructions('deep', 'قواعد', '', '', {}).includes(inst.J2_WRITE_RULE));
  assert.ok(!inst.researcherInstructions('scholar', 'قواعد', '', '', { BRAIND2_J2: 'off' }).includes(inst.J2_WRITE_RULE));

  // 1. Q18 shape: announced view heading + bare author/book mention with zero ruling content -> empty_announced_view
  const opened = new Map([
    [1, { ref: 1, kind: 'lib_book', title: 'صحيح فقه السنة', text: 'القول الأول: يرد المثل عددا ولا عبرة بتغير القيمة لحديث الربا. القول الثاني: تربط الديون بمستوى الأسعار مراعاة للعدل. وذكر مؤلف قولا ثالثا اتخذ موقفا وسطا وهو ما ذهب إليه الدكتور رفيق المصري في كتابه «مصرف التنمية الإسلامي».', row: { book_id: 'FC-003660', title: 'صحيح فقه السنة' } }],
  ]);
  const ctx = { opened, proofs: [], mode: 'scholar', env: {} };
  const h1 = paragraphs.checkParagraph('## القول الأول: رد المثل عددا', ctx);
  const b1 = paragraphs.checkParagraph('ذهب الجمهور إلى أنه يرد المثل عددا ولا عبرة بتغير القيمة لحديث الربا [[1]].', ctx);
  const h2 = paragraphs.checkParagraph('## القول الثاني: ربط الدين بالقيمة', ctx);
  const b2 = paragraphs.checkParagraph('ذهب فريق إلى أنه تربط الديون بمستوى الأسعار لأن العدل يقتضي ذلك [[1]].', ctx);
  const h3 = paragraphs.checkParagraph('## القول الثالث: موقف وسط', ctx);
  const b3 = paragraphs.checkParagraph('ذكر مؤلف قولا ثالثا اتخذ موقفا وسطا وهو ما ذهب إليه الدكتور رفيق المصري في كتابه «مصرف التنمية الإسلامي» [[1]].', ctx);
  assert.ok(h1.ok && b1.ok && h2.ok && b2.ok && h3.ok && b3.ok);

  const recsQ18 = [
    { slotIndex: 0, raw: h1.text, omitted: false, parts: [h1] },
    { slotIndex: 1, raw: b1.text, omitted: false, parts: [b1] },
    { slotIndex: 2, raw: h2.text, omitted: false, parts: [h2] },
    { slotIndex: 3, raw: b2.text, omitted: false, parts: [b2] },
    { slotIndex: 4, raw: h3.text, omitted: false, parts: [h3] },
    { slotIndex: 5, raw: b3.text, omitted: false, parts: [b3] },
  ];
  const probeQ18 = paragraphs.connectCheckedParagraphs(recsQ18, { dropDangling: false, j1: true, j2: true, mode: 'scholar', opened });
  assert.deepEqual(probeQ18.danglingSlotIndices, [5], 'Q18 contentless third view flagged for repair');
  assert.equal(probeQ18.danglingReasons.get(5), 'empty_announced_view');

  const droppedQ18 = paragraphs.connectCheckedParagraphs(recsQ18, { dropDangling: true, j1: true, j2: true, mode: 'scholar', opened });
  assert.ok(!droppedQ18.paragraphs.some(p => p.text.includes('القول الثالث') || p.text.includes('مصرف التنمية')), 'unrepaired empty view heading and mention both dropped');
  const offQ18 = paragraphs.connectCheckedParagraphs(recsQ18, { dropDangling: true, j1: true, j2: false, mode: 'scholar', opened });
  assert.ok(offQ18.paragraphs.some(p => p.text.includes('القول الثالث')), 'BRAIND2_J2=off preserves pre-J2 behavior');

  // 2. C06 shape: bare view-label body line whose body paragraphs were omitted -> dropped cleanly
  const bareV1 = paragraphs.checkParagraph('القول الأول: وجوب السكنى [[1]]', ctx);
  const bareV2 = paragraphs.checkParagraph('القول الثاني في المسألة: رد المثل [[1]]', ctx);
  const bareV3 = paragraphs.checkParagraph('القول الثالث: نفي السكنى [[1]]', ctx);
  const causeH = paragraphs.checkParagraph('سبب الخلاف', ctx);
  const recsC06 = [
    { slotIndex: 0, raw: bareV1.text, omitted: false, parts: [bareV1] },
    { slotIndex: 1, raw: b1.text, omitted: false, parts: [b1] },
    { slotIndex: 2, raw: bareV2.text, omitted: false, parts: [bareV2] },
    { slotIndex: 3, raw: b2.text, omitted: false, parts: [b2] },
    { slotIndex: 4, raw: bareV3.text, omitted: false, parts: [bareV3] },
    { slotIndex: 5, raw: 'فقرة محذوفة', omitted: true, omittedKind: 'body', parts: [] },
    { slotIndex: 6, raw: causeH.text, omitted: false, parts: [causeH] },
    { slotIndex: 7, raw: b2.text, omitted: false, parts: [b2] },
  ];
  const cleanC06 = paragraphs.connectCheckedParagraphs(recsC06, { dropDangling: true, j1: true, j2: true, mode: 'scholar', opened });
  assert.ok(!cleanC06.paragraphs.some(p => p.text.includes('نفي السكنى')), 'bodyless bare view label dropped');
  assert.ok(cleanC06.paragraphs.some(p => p.text.startsWith('القول الأول')) && cleanC06.paragraphs.some(p => p.text.startsWith('القول الثاني')), 'surviving two views stay paired 1 and 2');

  // 3. Q13 shape: scholar turn searches within bounds when notes report missing evidence, and repairs view_missing_evidence with plain absence when source lacks proof
  const q13Spec = {
    question: 'ما الأقوال في وصف موضع الفسيلة المشتركة وما دليل كل قول؟',
    pages: [
      'القول الأول: يجب تحديد موضع الفسيلة بحدي البستان عند الكاتب.',
      'القول الثاني: يجوز الاكتفاء بالعلامة الثابتة بجوار الفسيلة عند الأمين.',
      'استدل الكاتب لوجوب التحديد بالحدود ببقاء الممر الفاصل بين البستانين.',
    ],
    bad: 'تثبت حلقة من الفضة حول كل فسيلة.',
    titles: ['نموذج الأقوال المجردة', 'نموذج قول الأمين', 'نموذج أدلة التحديد'],
  };
  const q13Services = publicServices(q13Spec);
  const repairReasons = [];
  const q13Stub = replies({
    research: (index, call) => {
      if (index === 0) return [tool('search_library', { query: 'وصف محل البحث' })];
      if (index === 1) {
        const handles = searchedHandles(call);
        return handles.slice(0, 2).map(handle => tool('read_page', { handle }));
      }
      if (index === 2) return 'القول الأول والقول الثاني مذكوران في الصفحتين بلا دليل منصوص بعد.';
      if (index === 3) {
        const handles = searchedHandles(call);
        return [tool('read_page', { handle: handles[2] })];
      }
      return 'وجدت دليل القول الأول في الصفحة الثالثة ولم تذكر المصادر دليلا للقول الثاني.';
    },
    write: () => [
      '## القول الأول: تحديد الموضع بالحدود',
      cite(q13Spec.pages[0] + ' ' + q13Spec.pages[2], 1).replace('[[1]].', '[[1]][[3]].'),
      '## القول الثاني: الاكتفاء بالعلامة الثابتة',
      cite(q13Spec.pages[1], 2),
      tier.B2_SCHOLAR_OFFER_FORM + ' بسطت لك وجوه الوصف.',
    ].join('\n\n'),
    repair: (_idx, call) => {
      const text = JSON.stringify(call.body.messages.at(-1));
      if (text.includes('view_missing_evidence')) repairReasons.push('view_missing_evidence');
      return q13Spec.pages[1].slice(0, -1) + ' [[2]]. ولم أقف فيما قرأت من المصادر على دليل منصوص لهذا القول [[2]].';
    },
    seam: () => '',
  });
  const q13Res = await drive({ mode: 'scholar', spec: q13Spec, services: q13Services, provider: q13Stub.provider });
  assert.equal(q13Res.diagnostic.steps, 5, 'scholar researcher used remaining bound to look up missing view evidence before writing');
  assert.deepEqual(repairReasons, ['view_missing_evidence'], 'view without evidence in scholar mode triggers view_missing_evidence repair');
  assert.ok(q13Res.text.includes('لم أقف فيما قرأت من المصادر على دليل منصوص لهذا القول'), 'view states owner/ruling and one plain sentence that its evidence was not found');

  trace('J2 announced view delivery, bounded evidence lookup, and plain evidence-absence sentence (on/off)', true);
}

async function j3TakhrijAndTransmissionSentence() {
  const TK = await load('takhrij.js');
  const inst = await load('researcher/instructions.js');
  assert.ok(inst.researchRequest('سؤال', null, { steps: 4, pages: 10 }, {}).includes('حتى لو ذكرت الصفحةُ مخرِّجَه'));
  assert.ok(!inst.researchRequest('سؤال', null, { steps: 4, pages: 10 }, { BRAIND2_J3: 'off' }).includes('حتى لو ذكرت الصفحةُ مخرِّجَه'));

  // 1. Q7 shape: 'ثنا' must not match inside 'اثنان' in carriesIsnad under J3
  assert.equal(TK.carriesIsnad('اثنان فما فوقهما جماعة'), false, 'اثنان is not an isnad');
  assert.equal(TK.carriesIsnad('حدثنا سفيان عن يحيى قال'), true, 'حدثنا remains an isnad');
  const q7Matn = 'اثنان فما فوقهما جماعة';
  const q7Pass = await TK.applyTakhrij('قال رسول الله صلى الله عليه وسلم: «' + q7Matn + '».', {
    env: { TAKHRIJ_V1: 'on' },
    lookup: async matns => matns.map(m => ({
      matn: m,
      subjectIds: ['FC-000652', 'FC-000791'],
      atoms: ['حدثنا هشام قال رسول الله صلى الله عليه وسلم: «اثنان فما فوقهما جماعة».', '123 - «اثنان فما فوقهما جماعة» (ضعيف)'],
    })),
  });
  assert.ok(q7Pass.text.includes('(ابن ماجه'), 'اثنان فما فوقهما جماعة receives locked takhrij instead of isnad_showing decline');

  // 2. Q11 shape: 3-word verbatim clause «فليصلها إذا ذكرها» confirmed in six books first via fuller marfu' clause in Sahih Muslim
  const q11Short = 'فليصلها إذا ذكرها';
  const q11Full = 'إذا رقد أحدكم عن الصلاة، أو غفل عنها، فليصلها إذا ذكرها';
  const tools = registry.createResearchTools({
    mode: 'deep',
    takhrijWired: true,
    env: { TAKHRIJ_V1: 'on' },
    deps: {
      lookupHadith: async matns => matns.map(m => ({
        matn: m,
        subjectIds: ['FC-000648'],
        atoms: ['316 - حدثنا نصر عن أنس قال: قال رسول الله صلى الله عليه وسلم: «' + q11Full + '».'],
      })),
    },
  });
  const q11Proof = await tools.lookupProof(q11Short);
  assert.equal(q11Proof.ok, true, '3-word clause confirmed in Sahih Muslim');
  assert.equal(q11Proof.collector, 'مسلم');

  // 3. Auto-lookupProof in turn.js when model skipped takhrij tool during research, plus J3 transmission sentence when unconfirmed in ladder
  const provedMatn = 'يؤرخ الكاتب الورقة عند تسلمها في الدفتر';
  const unfoundMatn = 'يحفظ الأمين نسخة السجل عند تسليمها في الخزانة';
  const j3Spec = {
    question: 'ما الضابط المنقول في حفظ السجل؟',
    pages: [
      'استدل الفقيه بقوله صلى الله عليه وسلم: «' + provedMatn + '» رواه مسلم.',
      'واستدل أيضا بقوله صلى الله عليه وسلم: «' + unfoundMatn + '» رواه أبو داود.',
      'وهذا الضابط معمول به في الديوان.',
    ],
    bad: 'ختم من الفضة.',
    titles: ['بداية المجتهد ونهاية المقتصد', 'شرح النووي على مسلم', 'الموسوعة الفقهية الكويتية'],
  };
  const j3Services = publicServices(j3Spec, {
    hadith: async matns => matns.map(m => (m.includes('يؤرخ الكاتب')
      ? { matn: m, subjectIds: ['FC-000648'], atoms: ['قال رسول الله صلى الله عليه وسلم: «' + provedMatn + '».'] }
      : { matn: m, subjectIds: [], atoms: [] })),
  });
  j3Services.pages[0].author = 'ابن رشد الحفيد';
  j3Services.pages[1].author = 'النووي';
  const j3Stub = replies({
    research: retrieveThenOpen,
    write: () => [
      'استدل الفقيه بقوله صلى الله عليه وسلم: «' + provedMatn + '» [[1]].',
      'واستدل أيضا بقوله صلى الله عليه وسلم: «' + unfoundMatn + '» [[2]].',
    ].join('\n\n'),
  });
  const j3Res = await drive({ mode: 'deep', spec: j3Spec, services: j3Services, provider: j3Stub.provider, withTakhrij: true });
  assert.ok(!j3Res.text.includes('عزاه المصدر إلى'), 'zero bracketed عزاه المصدر إلى in J3 output');
  assert.ok(j3Res.text.includes('«' + provedMatn + '» (مسلم)'), 'narration found in collector book goes out in locked takhrij form even without research tool call');
  assert.ok(j3Res.text.includes('«' + unfoundMatn + '»، أخرجه أبو داود، نقله النووي في شرح النووي على مسلم.'), 'unfound narration uses scholar transmission sentence naming transmitter and book');

  const j3OffStub = replies({
    research: retrieveThenOpen,
    write: () => 'واستدل أيضا بقوله صلى الله عليه وسلم: «' + unfoundMatn + '» [[2]].',
  });
  const j3OffRes = await drive({ mode: 'deep', spec: j3Spec, services: j3Services, provider: j3OffStub.provider, withTakhrij: true, extraDeps: { extraEnv: { BRAIND2_J3: 'off', BRAIND2_F3: 'off' } } });
  // ORDER CC7, cure F3: this fixture's one paragraph opens the answer on 'and he also argued', which F3 asks the writer to repair; the
  // stand-in has no repair reply, and this check is about J3's transmission sentence, so it runs with F3 off (F3: f3OpeningsAndHeadings).
  assert.ok(j3OffRes.text.includes('(عزاه المصدر إلى أبي داود)'), 'BRAIND2_J3=off restores pre-J3 bracketed row credit');

  // 4. DBG04 shape: jurist's «ثم قال: «...»» after an earlier closed quote mentioning النبي ﷺ is NOT treated as a Prophetic narration
  const dbg04Text = 'نقل المؤلف قول القرطبي: «وأهل العلم يجعلونه تارك سنة من سنن النبي صلى الله عليه وسلم»، ثم قال: «فكل هذه النقول تثبت القول بالوجوب» [[3]].';
  const dbg04Opened = new Map([[3, {
    ref: 3, kind: 'lib_book', title: 'موسوعة أحكام الطهارة',
    text: 'وقال البخاري في صحيحه باب المسح. نقل المؤلف قول القرطبي: «وأهل العلم يجعلونه تارك سنة من سنن النبي صلى الله عليه وسلم»، ثم قال: «فكل هذه النقول تثبت القول بالوجوب».',
    row: { book_id: 'FC-003908', bookTitle: 'موسوعة أحكام الطهارة', author: 'الدبيان' },
  }]]);
  const dbg04Checked = paragraphs.checkParagraph(dbg04Text, { opened: dbg04Opened, proofs: [], mode: 'scholar', env: {} });
  assert.ok(dbg04Checked.ok && !dbg04Checked.text.includes('البخاري') && !dbg04Checked.text.includes('نقله'), 'jurist quote after earlier closed quote mentioning Prophet gets no false takhrij');

  trace('J3 collector-book takhrij lookup, 3-word clause confirmation, and scholar transmission sentence (on/off)', true);
}

async function j4BriefGeneralRulingAndExcerpt() {
  const FT = await load('fatwa-title.js');
  // 1. Q2 shape: binbaz:13873 unclosed « + trailing المقدم: + leading presenter/hamdala -> begins at mufti's answer, stops before presenter
  const q2Answer = 'المقدم: نبدأ هذا اللقاء بسؤال عن صوم السبت. الشيخ: بسم الله الرحمن الرحيم، الحمد لله، أما بعد: فقد ورد في ذلك حديث ضعيف فلا يعول عليه. ولا بأس بصوم يوم السبت منفردا، وثبت عنه ﷺ «أنه كان يصوم يوم السبت والأحد؛ فأحب أن أخالفهم. المقصود أن الحديث ضعيف، نعم. المقدم: أحسن الله إليكم سماحة الشيخ.';
  const q2Rec = fatwa.buildFatwaRecord({
    id: 'binbaz-13873-probe', sourceKind: 'corpus', publisher: 'ابن باز', scholarId: 'binbaz',
    title: 'حكم إفراد يوم السبت بالصيام', question: 'ما حكم إفراد صوم يوم السبت؟', answer: q2Answer,
    url: 'https://binbaz.org.sa/fatwas/13873/probe',
  });
  const q2On = fatwa.serverOwnedBlock(q2Rec, [], { brief: true, excerpt: 'فقد ورد في ذلك حديث ضعيف', env: {} });
  const q2VisOn = q2On.split('<fatwafull')[0];
  assert.ok(!q2VisOn.includes('المقدم:'), 'J4 removes both leading and trailing presenter turns from excerpt');
  assert.ok(q2VisOn.includes('فقد ورد في ذلك حديث ضعيف'), 'J4 begins at mufti substantive answer');
  // ORDER CURE R6 (CC6), cure E3: the tree before J4 is read with E3 off too (E3 keeps the speaker cut whatever J4 says)
  const q2Off = fatwa.serverOwnedBlock(q2Rec, [], { brief: true, excerpt: 'ولا بأس بصوم يوم السبت', env: { BRAIND2_J4: 'off', BRAIND2_E3: 'off' } });
  assert.ok(q2Off.split('<fatwafull')[0].includes('المقدم: أحسن الله إليكم'), 'BRAIND2_J4=off restores pre-J4 unclosed-quote overflow into presenter');
  const q2E3 = fatwa.serverOwnedBlock(q2Rec, [], { brief: true, excerpt: 'ولا بأس بصوم يوم السبت', env: { BRAIND2_J4: 'off' } });
  assert.ok(!q2E3.split('<fatwafull')[0].includes('المقدم:'), 'E3: with J4 off the excerpt still holds no speaker line');

  // 2. Q3 shape: almosleh:30 workplace prayer room storedQuestion vetoed as directMatchFloor on general question
  const q3Gen = 'هل يجوز الجمع بين الصلاتين بسبب المطر؟';
  const q3Title = 'حكم الجمع بين الصلاتين بسبب المطر';
  const q3WorkplaceQ = 'ما حكم جمع الصلوات أثناء المطر في مصلى في العمل لا تصلى فيه الفرائض؟';
  assert.equal(FT.directMatchFloor(q3Gen, q3Title, q3WorkplaceQ, { generalQuestion: true }).ok, false, 'workplace prayer-room fatwa vetoed on general question');
  assert.equal(FT.directMatchFloor(q3Gen, q3Title, q3WorkplaceQ, { generalQuestion: false }).ok, true, 'BRAIND2_J4=off keeps pre-J4 title-only directMatchFloor');
  assert.equal(FT.directMatchFloor('ما كفارة اليمين؟', 'صفة كفارة اليمين', 'ما هي كفارة اليمين؟', { generalQuestion: true }).ok, true, 'general صفة title passes directMatchFloor');
  assert.equal(FT.directMatchFloor('ما كفارة اليمين؟', 'توضيح كيفية كفارة اليمين', 'ما هي كفارة اليمين وفقكم الله؟', { generalQuestion: true }).ok, true, 'general توضيح كيفية title passes directMatchFloor');

  // 3. Q6 shape: topCircleFatwas queries ابن باز and ابن عثيمين (plus صفة/كيفية on general ما X question) in parallel
  const seenCalls = [];
  await BW.gatherBw2({
    question: 'ما كفارة اليمين؟',
    topCircleFatwas: true,
    budgetMs: 500,
    deps: {
      runTool: async (name, input) => {
        if (name === 'search_fatawa') seenCalls.push({ query: input.query, scholar: input.scholar || '' });
        return { text: '', added: [], calls: 1 };
      },
      searchStoredCorpus: async () => ({ records: [] }),
      encyclopediaReady: () => true,
      warmEncyclopedia: () => true,
    },
  });
  assert.ok(seenCalls.some(c => c.scholar === 'ابن باز' && c.query === 'كفارة اليمين'), 'topCircleFatwas asks Ibn Baz');
  assert.ok(seenCalls.some(c => c.scholar === 'ابن عثيمين' && c.query === 'كفارة اليمين'), 'topCircleFatwas asks Ibn Uthaymin');
  assert.ok(seenCalls.some(c => c.scholar === 'ابن باز' && c.query === 'صفة كفارة اليمين'), 'topCircleFatwas asks صفة كفارة اليمين');

  trace('J4 brief general-ruling completeness, workplace-case directRow veto, top-circle parallel gather, and mufti-only excerpt (on/off)', true);
}

async function j5SmallerDefects() {
  const NC = await load('bw2-narration-context.js');
  const TK = await load('takhrij.js');

  // 1. Q9 shape: fatwa quoted inside researcher answer carries «المفتي: <الاسم>» above its card/source line (on vs off)
  const q9Answer = 'الغضبان له ثلاثة أحوال كما ذكرها ابن القيم، الحال الأولى أن يشتد معه الغضب حتى لا يشعر بما يقع منه فلا يقع طلاقه عند الجميع.';
  const q9Rec = fatwa.buildFatwaRecord({
    id: 'binbaz-ghadban-probe', sourceKind: 'corpus', publisher: 'ابن باز', scholarId: 'binbaz',
    title: 'حكم طلاق الغضبان', question: 'ما حكم طلاق الغضبان؟', answer: q9Answer,
    url: 'https://binbaz.org.sa/fatwas/99999/probe',
  });
  const q9Opened = new Map([[1, {
    ref: 1, kind: 'fatwa', title: 'حكم طلاق الغضبان', text: q9Answer,
    row: { kind: 'fatwa', publisher: 'ابن باز', scholarId: 'binbaz', title: 'حكم طلاق الغضبان', url: q9Rec.url, fatwaRecord: q9Rec },
  }]]);
  const q9FmtOn = rendered('أجاب الشيخ ابن باز بأن الغضبان له ثلاثة أحوال [[1]].', { ...context(q9Opened), env: {} });
  assert.ok(q9FmtOn.includes('</fatwafull>\n\nالمفتي: ابن باز\n<source '), 'J5 emits المفتي: ابن باز right above fatwa card in researcher answer');
  const q9FmtOff = rendered('أجاب الشيخ ابن باز بأن الغضبان له ثلاثة أحوال [[1]].', { ...context(q9Opened), env: { BRAIND2_J5: 'off' } });
  assert.ok(!q9FmtOff.includes('المفتي: ابن باز'), 'BRAIND2_J5=off restores pre-J5 researcher fatwaWire without المفتي line');

  // 2. Q5 shape: (a) two cut أن sentences caught, (b) off-hadith multi-hadith link card suppressed, (c) narration inside fatwa credited with collector
  assert.equal(NC.hasBrokenCutSentence('وقال الشيخ حسام الدين عفانة: إن هذا الحديث باطل، وذكر أن ابن الجوزي، ونقل عن الشوكاني أنه موضوع.'), true, 'Q5 cut anna-subject sentence caught');
  assert.equal(NC.hasBrokenCutSentence('وجاء في كشف الخفاء للعجلوني نحو هذا المعنى، فذكر أن لفظ «اطلبوا العلم ولو في الصين».'), true, 'Q5 cut anna-quote sentence caught');
  const q5Asked = 'اطلبوا العلم ولو في الصين';
  assert.equal(NC.isOffHadithFatwaCardTitle(q5Asked, {
    kind: 'fatwa', url: 'https://binbaz.org.sa/fatwas/2381/probe',
    title: 'ما صحة: «اطلب العلم من المهد»، و «لا يموتن أحدكم إلا»؟',
  }), true, 'Q5 off-hadith multi-hadith fatwa link card suppressed');
  assert.equal(NC.isOffHadithFatwaCardTitle(q5Asked, {
    kind: 'fatwa', url: 'https://binbaz.org.sa/fatwas/2382/probe',
    title: 'ما صحة حديث: «اطلبوا العلم ولو في الصين»؟',
  }), false, 'same-hadith fatwa link card kept eligible');

  const fawzanMatn = 'من سلك طريقا يلتمس فيه علما سهل الله له به طريقا إلى الجنة';
  const fawzanAns = 'هذا وارد ولكنه ليس بقوي وإنما المعنى أن الإنسان يحرص على طلب العلم والنبي صلى الله عليه وسلم يقول : (( ' + fawzanMatn + ' )) ، فالرحلة في طلب العلم مشروعة ولو بعدت المسافة.';
  const fawzanRec = fatwa.buildFatwaRecord({
    id: 'fawzan-900001123-probe', sourceKind: 'corpus', publisher: 'صالح الفوزان', scholarId: 'fawzan',
    title: 'صحة حديث اطلبوا العلم', question: 'ما صحة حديث اطلبوا العلم ولو في الصين؟', answer: fawzanAns, url: '',
  });
  const rawFawzanBlock = fatwa.serverOwnedBlock(fawzanRec, [], { brief: true, env: {} });
  const creditedFawzanBlock = await NC.creditVisibleFatwaBlockNarrations(rawFawzanBlock, {
    env: { TAKHRIJ_V1: 'on' },
    apply: TK.applyTakhrij,
    lookup: async matns => matns.map(m => (m.includes('من سلك طريقا')
      ? { matn: m, subjectIds: ['FC-000648'], atoms: ['حدثنا يحيى عن أبي هريرة قال: قال رسول الله صلى الله عليه وسلم: «' + fawzanMatn + '».'] }
      : { matn: m, subjectIds: [], atoms: [] })),
  });
  const visCredited = creditedFawzanBlock.split('<fatwafull')[0];
  assert.ok(visCredited.includes('(( ' + fawzanMatn + ' )) (مسلم)'), 'narration inside fatwa excerpt credited with collector');
  const packedCredited = creditedFawzanBlock.match(/<fatwafull matn="([^"]+)"/u);
  assert.equal(Buffer.from(packedCredited[1], 'base64').toString('utf8'), fatwa.serverOwnedBlock(fawzanRec), 'fatwafull base64 bytes untouched');

  // 3. Q10 shape: researcher hadith-grade answer lacking upfront grade/grader repairs opening paragraph to state grade + grader clearly once
  const q10Matn = 'من حسن إسلام المرء تركه ما لا يعنيه';
  const q10Spec = {
    question: 'ما درجة حديث «' + q10Matn + '» ومن أخرجه؟',
    pages: [
      'حديث أبي هريرة رضي الله عنه: «' + q10Matn + '» رواه الترمذي وقال حسن، وحسنه النووي في الأربعين.',
      'وله طريق آخر عند الطبراني في الصغير وفيه كلام لأهل الحديث.',
      'والمعنى الإعراض عما لا فائدة فيه في الدين والدنيا.',
    ],
    bad: 'ختم من النحاس.',
    titles: ['بلوغ المرام من أدلة الأحكام', 'مجمع الزوائد ومنبع الفوائد', 'جامع العلوم والحكم'],
  };
  const q10Services = publicServices(q10Spec, {
    hadith: async matns => matns.map(m => (m.includes('من حسن إسلام')
      ? {
        matn: m,
        subjectIds: ['FC-000656', 'FC-000788'],
        atoms: [
          '2317 - حدثنا قتيبة عن أبي هريرة قال: قال رسول الله صلى الله عليه وسلم: «' + q10Matn + '».',
          '5911 - «' + q10Matn + '» . (صحيح) [ت هـ] عن أبي هريرة.',
        ],
      }
      : { matn: m, subjectIds: [], atoms: [] })),
  });
  q10Services.pages[0].author = 'ابن حجر العسقلاني';
  q10Services.pages[1].author = 'الهيثمي';
  let q10GradeRepairSeen = false;
  const q10Stub = replies({
    research: retrieveThenOpen,
    write: () => [
      'أورد الحافظ ابن حجر في بلوغ المرام هذا الحديث من طريق أبي هريرة رضي الله عنه [[1]].',
      'وذكر الهيثمي له طريقا آخر عند الطبراني في الصغير [[2]].',
    ].join('\n\n'),
    repair: (_idx, call) => {
      const txt = JSON.stringify(call.body?.messages || []);
      if (txt.includes('grade_lead_required')) q10GradeRepairSeen = true;
      return 'حديث أبي هريرة رضي الله عنه: «' + q10Matn + '» صححه الألباني، وأورده الحافظ ابن حجر في بلوغ المرام [[1]].';
    },
  });
  const q10Res = await drive({ mode: 'deep', spec: q10Spec, services: q10Services, provider: q10Stub.provider, withTakhrij: true });
  assert.equal(q10GradeRepairSeen, true, 'J5 triggers grade_lead_required when opening paragraph omits grade and grader');
  assert.ok(q10Res.text.includes('صححه الألباني'), 'repaired Q10 opening states grade and grader clearly once');

  // 4. Q15 shape: four-schools question where draft used collective «الأئمة الأربعة» names all four asked schools explicitly (including الشافعية)
  const q15Spec = {
    question: 'ما أقوال المذاهب الأربعة في وقوع الطلاق الثلاث بلفظ واحد؟',
    pages: [
      'ذهب جمهور العلماء ومنهم الأئمة الأربعة إلى وقوع الطلاق الثلاث بلفظ واحد ثلاثا، واستدلوا بقصة ركانة.',
      'وذهب جماعة من أهل العلم إلى أنه يقع طلقة واحدة واستدلوا بحديث ابن عباس في صحيح مسلم.',
      'ومحل النزاع إذا قال لزوجته أنت طالق ثلاثا في لفظ واحد.',
    ],
    bad: 'باب المسح على الجبيرة.',
    titles: ['أبحاث هيئة كبار العلماء', 'توضيح الأحكام من بلوغ المرام', 'الموسوعة الفقهية الكويتية'],
  };
  const q15Services = publicServices(q15Spec);
  let q15SchoolRepairSeen = false;
  const q15Stub = replies({
    research: retrieveThenOpen,
    write: () => [
      'ذهب جمهور العلماء ومنهم الأئمة الأربعة إلى وقوع الطلاق الثلاث بلفظ واحد ثلاثا، واستدلوا بقصة ركانة [[1]].',
      'وذهب جماعة من أهل العلم إلى أنه يقع طلقة واحدة واستدلوا بحديث ابن عباس [[2]].',
      'وإن شئتَ زدتُك بيانًا لما يتصل بالمسألة.',
    ].join('\n\n'),
    repair: (_idx, call) => {
      const txt = JSON.stringify(call.body?.messages || []);
      if (txt.includes('asked_school_unnamed')) q15SchoolRepairSeen = true;
      return 'ذهب جمهور العلماء ومنهم الأئمة الأربعة: الحنفية والمالكية والشافعية والحنابلة إلى وقوع الطلاق الثلاث بلفظ واحد ثلاثا، واستدلوا بقصة ركانة [[1]].';
    },
  });
  const q15Res = await drive({ mode: 'scholar', spec: q15Spec, services: q15Services, provider: q15Stub.provider });
  assert.equal(q15SchoolRepairSeen, true, 'J5 triggers asked_school_unnamed when collective phrase hides asked schools');
  assert.ok(['الحنفية', 'المالكية', 'الشافعية', 'الحنابلة'].every(s => q15Res.text.includes(s)), 'all four asked schools named explicitly including الشافعية');

  const q15OffStub = replies({
    research: retrieveThenOpen,
    write: () => [
      'ذهب جمهور العلماء ومنهم الأئمة الأربعة إلى وقوع الطلاق الثلاث بلفظ واحد ثلاثا، واستدلوا بقصة ركانة [[1]].',
      'وذهب جماعة من أهل العلم إلى أنه يقع طلقة واحدة واستدلوا بحديث ابن عباس [[2]].',
      'وإن شئتَ زدتُك بيانًا لما يتصل بالمسألة.',
    ].join('\n\n'),
  });
  const q15OffRes = await drive({ mode: 'scholar', spec: q15Spec, services: q15Services, provider: q15OffStub.provider, extraDeps: { extraEnv: { BRAIND2_J5: 'off' } } });
  assert.ok(!q15OffRes.text.includes('الشافعية'), 'BRAIND2_J5=off leaves collective phrase unexpanded');

  // 5. Marks: unclosed «» (Q2) closed at sentence end, and ((705) (Q3) normalized to (705)
  const marksAnswer = 'الجمع للمطر جائز إذا وجدت المشقة لما روى مسلم ((705) عن ابن عباس، وثبت عنه ﷺ «أنه كان يصوم يوم السبت والأحد؛ فأحب أن أخالفهم. المقصود أن الحديث ضعيف ولا حرج في ذلك.';
  const marksRec = fatwa.buildFatwaRecord({
    id: 'marks-probe', sourceKind: 'corpus', publisher: 'ابن باز', scholarId: 'binbaz',
    title: 'حكم الجمع والصيام', question: 'ما الحكم؟', answer: marksAnswer, url: 'https://binbaz.org.sa/fatwas/705/probe',
  });
  const marksOn = fatwa.serverOwnedBlock(marksRec, [], { brief: true, env: {} });
  const marksVisOn = marksOn.split('<fatwafull')[0];
  assert.ok(marksVisOn.includes('روى مسلم (705)') && !marksVisOn.includes('((705)'), 'J5 normalizes ((705) to (705)');
  assert.ok(marksVisOn.includes('فأحب أن أخالفهم». المقصود'), 'J5 closes unclosed guillemet at end of quoted sentence');
  assert.equal((marksVisOn.match(/«/gu) || []).length, (marksVisOn.match(/»/gu) || []).length, 'balanced guillemets in visible excerpt');
  const marksOff = fatwa.serverOwnedBlock(marksRec, [], { brief: true, env: { BRAIND2_J5: 'off' } });
  const marksVisOff = marksOff.split('<fatwafull')[0];
  assert.ok(marksVisOff.includes('((705)') && !marksVisOff.includes('فأحب أن أخالفهم»'), 'BRAIND2_J5=off leaves raw stored marks untouched');

  // 6. Seam polish: متفق على صحّته in fatwa excerpt / scholar quote is already credited; same-collector book strips ط 3 without self-transmission; trailing رواه مسلم gets no spliced (النسائي)
  const muttafaqRec = fatwa.buildFatwaRecord({
    id: 'binbaz-muttafaq-probe', sourceKind: 'corpus', publisher: 'ابن باز', scholarId: 'binbaz',
    title: 'سفر المرأة', question: 'ما الحكم؟',
    answer: 'الصواب: لا بد من محرمٍ؛ لقول النبي ﷺ: لا تُسافر امرأةٌ إلا مع ذي محرمٍ متفق على صحَّته.',
    url: 'https://binbaz.org.sa/fatwas/100/probe',
  });
  const muttafaqBlock = fatwa.serverOwnedBlock(muttafaqRec, [], { brief: true, env: {} });
  const muttafaqCredited = NC.creditVisibleFatwaBlockFromProofs(muttafaqBlock, [
    { matn: 'لا تسافر امرأة إلا مع ذي محرم متفق على صحته', collector: 'ابن أبي شيبة' },
  ]);
  assert.ok(!muttafaqCredited.split('<fatwafull')[0].includes('(ابن أبي شيبة)'), 'متفق على صحته in fatwa excerpt is recognized as already credited');

  assert.equal(
    NC.j3TransmittedCollectorClause(['ابن خزيمة'], { kind: 'lib_book', author: 'ابن خزيمة', bookTitle: 'صحيح ابن خزيمة ط 3' }),
    'أخرجه ابن خزيمة في صحيح ابن خزيمة',
    'collector-authored book strips edition suffix and avoids redundant نقله ابن خزيمة',
  );

  const proseFollowMatn = 'لا يقبل الله صلاة بغير طهور';
  const proseFollowOpened = new Map([[1, {
    ref: 1, kind: 'lib_book', title: 'المبدع',
    text: 'لقوله عليه الصلاة والسلام: «' + proseFollowMatn + '» رواه مسلم.',
    row: { book_id: 'FC-001000', bookTitle: 'المبدع', author: 'ابن مفلح' },
  }]]);
  const proseFollowChk = paragraphs.checkParagraph(
    'لقوله عليه الصلاة والسلام: «' + proseFollowMatn + '» رواه مسلم [[1]].',
    { opened: proseFollowOpened, proofs: [{ matn: proseFollowMatn, collector: 'النسائي' }], mode: 'deep', env: {} },
  );
  assert.ok(proseFollowChk.ok && !proseFollowChk.text.includes('(النسائي) رواه مسلم'), 'approved trailing رواه مسلم receives no spliced parenthetical before it');

  trace('J5 researcher fatwa المفتي line, Q5 off-hadith card and fatwa narration takhrij, Q10 upfront grade+grader, Q15 explicit asked schools, and balanced marks (on/off)', true);
}

async function k1FirstTextAndLeftlessSeamSkip() {
  const spec = examples.scholar, services = publicServices(spec);

  // 1. Repaired opening paragraph (no left body paragraph) skips seamJoin when BRAIND2_K1=on, runs seamJoin when BRAIND2_K1=off
  const leftlessStubOn = replies({
    research: retrieveThenOpen,
    write: () => [
      '## تمهيد المسألة',
      cite('ونص السجل «' + spec.bad.slice(0, -1) + '»', 1),
      cite(spec.pages[1], 2),
      'وإن شئتَ زدتُك بيانًا لما يتصل بالمسألة.',
    ].join('\n\n'),
    repair: () => cite(spec.pages[0], 1),
    seam: () => { throw Error('seam must be skipped when there is no paragraph on the left'); },
  });
  const leftlessResOn = await drive({ mode: 'scholar', spec, services, provider: leftlessStubOn.provider });
  assert.equal(leftlessResOn.diagnostic.seamCalls, 0, 'K1 skips seamJoin on repaired opening paragraph with no left body paragraph');
  assert.ok(says(leftlessResOn.text, spec.pages[0]), 'repaired opening paragraph delivered cleanly');

  let leftlessSeamRanOff = false;
  const leftlessStubOff = replies({
    research: retrieveThenOpen,
    write: () => [
      '## تمهيد المسألة',
      cite('ونص السجل «' + spec.bad.slice(0, -1) + '»', 1),
      cite(spec.pages[1], 2),
      'وإن شئتَ زدتُك بيانًا لما يتصل بالمسألة.',
    ].join('\n\n'),
    repair: () => cite(spec.pages[0], 1),
    seam: () => {
      leftlessSeamRanOff = true;
      return cite(spec.pages[0], 1) + '\n\n' + cite(spec.pages[1], 2);
    },
  });
  const leftlessResOff = await drive({ mode: 'scholar', spec, services, provider: leftlessStubOff.provider, extraDeps: { extraEnv: { BRAIND2_K1: 'off' } } });
  assert.equal(leftlessSeamRanOff, true, 'BRAIND2_K1=off restores pre-K1 seamJoin on opening paragraph');
  assert.equal(leftlessResOff.diagnostic.seamCalls, 1);

  // 2. Bound J2 scholar follow-up search at 26s (keeps J2 follow-up within 26s, skips when >26s)
  const makeLateFollowupStub = onFollowup => {
    let clockMs = Date.now();
    const stub = replies({
      research: (step, call) => {
        if (step === 0) return [tool('search_library', { query: 'وصف محل البحث' })];
        if (step === 1) return [tool('read_page', { handle: searchedHandles(call)[0] })];
        if (step === 2) {
          clockMs += 27500; // exceed 26s search ceiling
          return 'القول الأول في المسألة كذا، والقول الثاني بلا دليل فيما قرأت.';
        }
        onFollowup();
        return 'انتهى.';
      },
      write: () => [cite(spec.pages[0], 1), 'وإن شئتَ زدتُك بيانًا لما يتصل بالمسألة.'].join('\n\n'),
    });
    return { stub, now: () => clockMs };
  };
  let j2LateFollowupSeenOn = false;
  const lateOn = makeLateFollowupStub(() => { j2LateFollowupSeenOn = true; });
  await drive({
    mode: 'scholar', spec, services, provider: lateOn.stub.provider,
    extraDeps: { now: lateOn.now },
  });
  assert.equal(j2LateFollowupSeenOn, false, 'K1 bounds J2 scholar follow-up search at 26s');

  let j2LateFollowupSeenOff = false;
  const lateOff = makeLateFollowupStub(() => { j2LateFollowupSeenOff = true; });
  await drive({
    mode: 'scholar', spec, services, provider: lateOff.stub.provider,
    extraDeps: { now: lateOff.now, extraEnv: { BRAIND2_K1: 'off' } },
  });
  assert.equal(j2LateFollowupSeenOff, true, 'BRAIND2_K1=off restores pre-K1 unbounded J2 follow-up');

  // 3. Verse-citing / sabab al-khilaf opening paragraph (R4-Q14, R4-Q17 shapes) is not treated as pure dispute framing
  const verseOpened = new Map([
    [3, { ref: 3, kind: 'lib_book', title: 'بداية المجتهد', text: 'منشأ الخلاف معارضة عموم الكتاب للأحاديث.' }],
    [5, { ref: 5, kind: 'verse', title: 'القرآن الكريم', sura: 4, aya: 23, text: 'وأمهاتكم اللاتي أرضعنكم' }],
  ]);
  const q14Opening = 'مسألة مقدار الرضاع المحرِّم من المسائل التي اختلف فيها الفقهاء اختلافا مشهورا، ومنشأ الخلاف فيها أن ظاهر الكتاب علّق التحريم على مطلق اسم الإرضاع في قوله تعالى [[5]] [[3]].';
  assert.equal(paragraphs.isPureDisputeFraming(q14Opening, { k1: true, opened: verseOpened, streamingOpening: true }), false,
    'K1 recognizes verse-citing sabab-al-khilaf opening as substantive');
  assert.equal(paragraphs.isPureDisputeFraming(q14Opening, { k1: false }), true,
    'BRAIND2_K1=off preserves pre-K1 isPureDisputeFraming verdict');

  // 4. Question-framing «يسأل السائل عن المذاهب الأربعة...» (R4-Q13 shape) does not trigger asked_school_unnamed repair
  const q13Recs = [
    {
      slotIndex: 0, raw: '', omitted: false, omittedKind: 'body',
      parts: [{ ok: true, kind: 'body', refs: [1], text: 'يسألُ السائلُ عن المذاهب الأربعة في تارك الصلاة تهاونًا، وقبل عرض أقوالهم لا بدّ من تحرير محلّ النزاع [[1]].' }],
    },
  ];
  const connQ13On = paragraphs.connectCheckedParagraphs(q13Recs, {
    dropDangling: false, streaming: true, j1: true, j2: true, j5: true, k1: true,
    mode: 'scholar', question: 'ما أقوال المذاهب الأربعة في حكم تارك الصلاة تهاونًا؟',
  });
  assert.equal(connQ13On.danglingReasons.has(0), false, 'K1 does not trigger asked_school_unnamed on question-framing intro');
  const connQ13Off = paragraphs.connectCheckedParagraphs(q13Recs, {
    dropDangling: false, streaming: true, j1: true, j2: true, j5: true, k1: false,
    mode: 'scholar', question: 'ما أقوال المذاهب الأربعة في حكم تارك الصلاة تهاونًا؟',
  });
  assert.equal(connQ13Off.danglingReasons.get(0), 'asked_school_unnamed', 'BRAIND2_K1=off restores pre-K1 streaming flag');

  trace('K1 skip leftless seamJoin, 26s J2 follow-up bound, substantive verse/sabab opening release, and question-framing school intro (on/off)', true);
}

async function k2ContemporaryAcademyAndFatwaSearch() {
  // 1. search_library requests resultCap=30 and promotes ruling/academy sub-headings past pure definition pages under BRAIND2_K2=on
  const defRow = (pg, heading, text, bookId = 'FC-003908', bookTitle = 'المعاملات المالية أصالة ومعاصرة') => ({
    kind: 'lib_book', subjectId: bookId, bookId, recordId: bookId + ':p:11:' + pg,
    bookTitle, title: bookTitle, author: 'دبيان الدبيان', publisher: 'دبيان الدبيان',
    headingPath: heading, locatorSpan: { volume: 11, pageStart: pg, pageEnd: pg, numbering: 'print' },
    volume: 11, page: pg, text, fullText: text,
  });
  const libRows = [
    { ...defRow(0, ['تمهيد'], 'نص بلا صفحة مطبوعة'), locatorSpan: { volume: '', pageStart: '', pageEnd: '' } },
    defRow(477, ['الفصل الثاني: في التورق', 'الفرع الأول في تعريف التورق المصرفي'], 'تعريف التورق المصرفي في الاصطلاح.'),
    defRow(478, ['الفصل الثاني: في التورق', 'الفرع الأول في تعريف التورق المصرفي'], 'وغالبًا ما تكون السلعة من المعادن.'),
    defRow(479, ['الفصل الثاني: في التورق', 'الفرع الأول في تعريف التورق المصرفي'], 'وعقود مستترة في السوق الدولية.'),
    defRow(480, ['الفصل الثاني: في التورق', 'الفرع الأول في تعريف التورق المصرفي'], 'تتمة تعريف التورق المنظم.'),
    defRow(481, ['الفصل الثاني: في التورق', 'الفرع الثاني خلاف العلماء في التورق المصرفي', 'القول الأول'], 'القول الأول: التحريم ومنع التورق المصرفي المنظم.'),
    defRow(499, ['الفصل الثاني: في التورق', 'الفرع الثاني خلاف العلماء في التورق المصرفي', 'قرار المجمع الفقهي'], 'قرار المجمع الفقهي الإسلامي بمكة المكرمة بعدم جواز التورق المنظم.'),
    defRow(15, ['نوازل طبية', 'قرار المجمع'], 'قرار مجمع الفقه في زراعة الأعضاء.', 'FC-003900', 'فقه النوازل'),
  ];
  let seenCapOn = 0, seenCapOff = 0;
  const toolsOn = registry.createResearchTools({
    mode: 'deep', env: { BRAIND2_K2: 'on' },
    deps: {
      runTool: async (_name, _input, ctx) => { seenCapOn = ctx.resultCap; return { added: libRows, calls: 1 }; },
    },
  });
  const libResOn = await toolsOn.execute('search_library', { query: 'التورق المصرفي المنظم' });
  assert.equal(seenCapOn, 30, 'K2 widens search_library resultCap to 30 before page_citable filtering');
  assert.ok(libResOn.ok && libResOn.hits.slice(0, 4).some(h => h.page === 481) && libResOn.hits.slice(0, 4).some(h => h.page === 499),
    'K2 surfaces ruling/dispute and academy-resolution sub-headings in top hits alongside definition');

  const toolsOff = registry.createResearchTools({
    mode: 'deep', env: { BRAIND2_K2: 'off' },
    deps: {
      runTool: async (_name, _input, ctx) => { seenCapOff = ctx.resultCap; return { added: libRows.slice(0, 5), calls: 1 }; },
    },
  });
  const libResOff = await toolsOff.execute('search_library', { query: 'التورق المصرفي المنظم' });
  assert.equal(seenCapOff, 8, 'BRAIND2_K2=off restores resultCap=8');
  assert.deepEqual(libResOff.hits.map(h => h.page), [477, 478, 479, 480], 'BRAIND2_K2=off preserves raw definition-only hit order');

  // 2. search_fatwas sets rerankPool=true, includes answer preview in excerpt, and runs morphological/core fallback on <2 hits
  const fatwaRec = fatwa.buildFatwaRecord({
    id: 'fatwa:salmajed:901', sourceKind: 'corpus', publisher: 'سليمان الماجد', scholarId: 'salmajed', authorityId: 'salmajed',
    title: 'حكم بطاقة الائتمان', question: 'ما حكم استخراج بطاقة الائتمان؟',
    answer: 'لا يجوز التعامل بالبطاقة غير المغطاة لاشتمالها على شرط الربا عند التأخر.',
    contentMode: 'written_fatwa', url: 'https://salmajed.com/fatawa/getFatwaById/901',
  });
  const seenFatwaQueriesOn = [];
  let seenRerankOn = false;
  const fToolsOn = registry.createResearchTools({
    mode: 'deep', env: { BRAIND2_K2: 'on' },
    deps: {
      searchFatwas: async (ctx, opts) => {
        seenFatwaQueriesOn.push(ctx.currentQuestion);
        seenRerankOn = opts.rerankPool === true;
        if (ctx.currentQuestion === 'بطاقة الائتمان') return { records: [fatwaRec] };
        return { records: [] };
      },
    },
  });
  const fResOn = await fToolsOn.execute('search_fatwas', { query: 'البطاقات الائتمانية' });
  assert.equal(seenRerankOn, true, 'K2 sets rerankPool=true on search_fatwas');
  assert.ok(seenFatwaQueriesOn.includes('بطاقة الائتمان'), 'K2 falls back from feminine-plural+nisbah to idafah singular query');
  assert.ok(fResOn.ok && fResOn.hits.length === 1 && fResOn.hits[0].excerpt.includes('شرط الربا'),
    'K2 fatwa search hit excerpt previews both question and Mufti ruling');

  let seenRerankOff = true;
  const fToolsOff = registry.createResearchTools({
    mode: 'deep', env: { BRAIND2_K2: 'off' },
    deps: {
      searchFatwas: async (_ctx, opts) => {
        seenRerankOff = opts.rerankPool === true;
        return { records: [] };
      },
    },
  });
  const fResOff = await fToolsOff.execute('search_fatwas', { query: 'البطاقات الائتمانية' });
  assert.equal(seenRerankOff, false, 'BRAIND2_K2=off restores rerankPool=false');
  assert.equal(fResOff.ok, false, 'BRAIND2_K2=off skips fallback queries');

  // 3. Bounded K2 follow-up fires when research notes stop on definition-only / no-ruling without opening fatwas
  const spec = examples.deep;
  const services = publicServices(spec);
  let followupTriggeredOn = false;
  const k2TurnOn = replies({
    research: (step, call) => {
      if (step === 0) return [tool('search_library', { query: 'وصف محل البحث' })];
      if (step === 1) return [tool('read_page', { handle: searchedHandles(call)[0] })];
      if (step === 2) return 'الصفحة المفتوحة مخصصة لتعريف المسألة ولم أقف فيها على حكم المسألة.';
      followupTriggeredOn = true;
      return 'اكتمل البحث.';
    },
    write: () => cite(spec.pages[0], 1),
  });
  await drive({ mode: 'deep', spec, services, provider: k2TurnOn.provider });
  assert.equal(followupTriggeredOn, true, 'K2 triggers 1 bounded follow-up step when notes report definition-only / no ruling');

  let followupTriggeredOff = false;
  const k2TurnOff = replies({
    research: (step, call) => {
      if (step === 0) return [tool('search_library', { query: 'وصف محل البحث' })];
      if (step === 1) return [tool('read_page', { handle: searchedHandles(call)[0] })];
      if (step === 2) return 'الصفحة المفتوحة مخصصة لتعريف المسألة ولم أقف فيها على حكم المسألة.';
      followupTriggeredOff = true;
      return 'اكتمل البحث.';
    },
    write: () => cite(spec.pages[0], 1),
  });
  await drive({ mode: 'deep', spec, services, provider: k2TurnOff.provider, extraDeps: { extraEnv: { BRAIND2_K2: 'off' } } });
  assert.equal(followupTriggeredOff, false, 'BRAIND2_K2=off skips K2 follow-up');

  trace('K2 contemporary search rule: citable pool+branch diversity, fatwa pool+morphological fallback+answer preview, and definition-only follow-up (on/off)', true);
}

async function k3FourSingleTurnDefects() {
  const NC = await load('bw2-narration-context.js');
  const UNITS = await load('bw2-units.js');

  // 1. R4-Q17 shape: comma-separated references before full stop («لا ينقض [[2]]، [[4]]، [[6]].») leave zero «،.»
  const multiRefRendered = 'لا تنقض الوضوء،،، وعلى أن لمس الصغير لا ينقض،،.';
  assert.equal(NC.cleanRenderedPunctuation(multiRefRendered, true, true), 'لا تنقض الوضوء، وعلى أن لمس الصغير لا ينقض.');
  assert.equal(NC.cleanRenderedPunctuation(multiRefRendered, true, false).includes('،.'), true, 'BRAIND2_K3=off preserves pre-K3 comma-stop collision');

  // 2. R4-Q3 shape: colon dispute/detail lead-in («وفي ذلك تفصيل بين العلماء:») backed by named schools on cited row releases
  const q3Row = {
    ref: 10, id: 'lib:FC-003910:15:290', kind: 'lib_book', url: '',
    title: 'الموسوعة الفقهية الكويتية · ج15 · ص290', bookTitle: 'الموسوعة الفقهية الكويتية',
    subjectId: 'FC-003910', publisher: 'مجموعة من المؤلفين', author: 'مجموعة من المؤلفين',
    text: 'يرى المالكية والحنابلة أنه يجوز الجمع بين المغرب والعشاء بسبب المطر لأن المشقة أشد لأجل الظلمة، ولا يجوز الجمع بين الظهر والعصر. أما الشافعية فيرون أنه يجوز الجمع بين الظهر والعصر كذلك.',
    fullText: 'يرى المالكية والحنابلة أنه يجوز الجمع بين المغرب والعشاء بسبب المطر لأن المشقة أشد لأجل الظلمة، ولا يجوز الجمع بين الظهر والعصر. أما الشافعية فيرون أنه يجوز الجمع بين الظهر والعصر كذلك.',
  };
  const q3Draft = 'نعم، يجوز الجمع بين الصلاتين بسبب المطر، وفي ذلك تفصيل بين العلماء:\n\nفي جمع المغرب والعشاء: المالكية والحنابلة يرون أنه يجوز الجمع بين المغرب والعشاء بسبب المطر لأن المشقة أشد لأجل الظلمة [[10]].\n\nأما الجمع بين الظهر والعصر، فلا يجيزه المالكية والحنابلة بسبب المطر [[10]].';
  const runQ3 = async (useK3) => {
    let out = '';
    const rel = UNITS.createBw2Releaser({
      rows: [q3Row], mode: 'brief', emit: c => { out += c; return true; },
      question: 'هل يجوز الجمع بين الصلاتين بسبب المطر؟',
      holdUncitedRulings: true, useNarrationEnd: true, useNarrationContext: true, useCitationSection: true,
      useG5: true, useG6: true, useG7: true, useJ1: true, useJ3: true, useJ5: true, useK3,
    });
    rel.push(q3Draft);
    const sum = await rel.end();
    return { out, sum };
  };
  const q3On = await runQ3(true);
  assert.equal(q3On.sum.held, 0, 'K3 releases colon detail lead-in when body names specific supported schools');
  assert.ok(q3On.out.includes('المغرب والعشاء') && q3On.out.includes('الظهر والعصر'));
  const q3Off = await runQ3(false);
  assert.equal(q3Off.sum.held, 1, 'BRAIND2_K3=off restores heldUnsupportedGroup on colon detail lead-in');

  // 3. R4-SIB-DEEP shape: multi-clause grade summary + الأرناؤوط spelling + no unanswered_question fallback
  const sibOpened = new Map([
    [1, { ref: 1, kind: 'lib_book', title: 'سنن الترمذي ت بشار · ج3 · ص124', text: 'ذكاة الجنين ذكاة أمه. هذا حديث حسن، وقد روي من غير هذا الوجه عن أبي سعيد.',
      row: { kind: 'lib_book', subjectId: 'FC-000658', bookId: 'FC-000658', bookTitle: 'سنن الترمذي ت بشار', author: 'الترمذي' } }],
    [2, { ref: 2, kind: 'lib_book', title: 'إرواء الغليل · ج8 · ص172', text: '2544 - ذكاة الجنين ذكاة أمه (صحيح).',
      row: { kind: 'lib_book', subjectId: 'FC-002053', bookId: 'FC-002053', bookTitle: 'إرواء الغليل', author: 'ناصر الدين الألباني' } }],
    [3, { ref: 3, kind: 'lib_book', title: 'سنن ابن ماجه ت الأرنؤوط · ج4 · ص360', text: 'وهذا إسناد ضعيف لضعف مجالد - وهو ابن سعيد - وقد توبع.',
      row: { kind: 'lib_book', subjectId: 'FC-000653', bookId: 'FC-000653', bookTitle: 'سنن ابن ماجه ت الأرنؤوط', author: 'ابن ماجه' } }],
    [4, { ref: 4, kind: 'lib_book', title: 'سنن أبي داود ت الأرنؤوط · ج4 · ص448', text: 'حديث صحيح بطرقه وشواهده. وهذا إسناد ضعيف لضعف مجالد وقد توبع.',
      row: { kind: 'lib_book', subjectId: 'FC-000657', bookId: 'FC-000657', bookTitle: 'سنن أبي داود ت الأرنؤوط', author: 'السجستاني، أبو داود' } }],
  ]);
  const sibLead = 'حديث «ذكاة الجنين ذكاة أمه» حديث صحيح بمجموع طرقه وشواهده، وهو الحكم الذي قرره شعيب الأرناؤوط في تحقيقه لسنن أبي داود وسنن ابن ماجه، إذ قال عقب رواية أبي سعيد الخدري رضي الله عنه: «حديث صحيح بطرقه وشواهده» [[4]]، ونبّه في الموضع نفسه على أن إسناد مجالد بن سعيد وحده ضعيف فقال: «وهذا إسناد ضعيف لضعف مجالد - وهو ابن سعيد - وقد توبع» [[3]]، فالضعف لازم لهذا الطريق بعينه لا لأصل الحديث، لأجل متابعاته وشواهده. وصححه الألباني أيضا في إرواء الغليل فقال عقب إيراده: «صحيح» [[2]]. وأما الترمذي فاقتصر على تحسينه، قال: «هذا حديث حسن، وقد روي من غير هذا الوجه عن أبي سعيد» [[1]].';
  const sibQ = 'ما درجة حديث «ذكاة الجنين ذكاة أمه» ومن أخرجه؟';
  assert.equal(paragraphs.checkParagraph(sibLead, { opened: sibOpened, proofs: [], mode: 'deep', question: sibQ, env: {} }).ok, true,
    'K3 validates multi-clause grade summary with شعيب الأرناؤوط spelling across cited ladder items');
  assert.equal(paragraphs.checkParagraph(sibLead, { opened: sibOpened, proofs: [], mode: 'deep', question: sibQ, env: { BRAIND2_K3: 'off' } }).ok, false,
    'BRAIND2_K3=off reproduces pre-K3 grade_not_proved');

  const survivingGradeBody = [{ kind: 'body', refs: [2], text: 'أخرجه أبو داود والحاكم، وقال الحاكم: «صحيح على شرط مسلم»، ووافقه الذهبي [[2]].' }];
  assert.equal(paragraphs.answerCoversQuestion({
    checked: survivingGradeBody, omittedSlots: [{ i: 1, raw: sibLead, kind: 'body' }],
    seenRefs: new Set([2]), proofs: [], question: sibQ, k3: true,
  }).ok, true, 'K3 prevents unanswered_question fallback when surviving body paragraphs carry attributed grades');

  // 4. R4-Q11 shape: idempotent J3 transmission clause when seamJoin echoed «، نقله ... في ...» without leading «أخرجه»
  const q11Opened = new Map([
    [1, { ref: 1, kind: 'lib_book', title: 'الشرح الممتع على زاد المستقنع · ج2 · ص135',
      text: 'قول النبي صلى الله عليه وسلم: «من نام عن صلاة أو نسيها فليصلها إذا ذكرها» متفق عليه.',
      row: { kind: 'lib_book', subjectId: 'FC-003681', bookId: 'FC-003681', bookTitle: 'الشرح الممتع على زاد المستقنع', author: 'ابن عثيمين' } }],
  ]);
  const q11Seam = 'قول النبي صلى الله عليه وسلم: «من نام عن صلاة أو نسيها فليصلها إذا ذكرها»، نقله ابن عثيمين في الشرح الممتع على زاد المستقنع، وهو متفق عليه [[1]].';
  const q11On = paragraphs.checkParagraph(q11Seam, { opened: q11Opened, proofs: [], mode: 'deep', env: {} });
  assert.equal(q11On.ok, true);
  assert.equal((q11On.text.match(/نقله\s+ابن\s+عثيمين/gu) || []).length, 1, 'K3 prevents doubled نقله after seamJoin');
  const q11Off = paragraphs.checkParagraph(q11Seam, { opened: q11Opened, proofs: [], mode: 'deep', env: { BRAIND2_K3: 'off' } });
  assert.equal((q11Off.text.match(/نقله\s+ابن\s+عثيمين/gu) || []).length, 2, 'BRAIND2_K3=off reproduces doubled نقله');

  trace('K3 four single-turn defects: comma-stop cleanup, colon detail lead-in support, multi-clause grade+Arnaout spelling without fallback, and idempotent J3 نقله (on/off)', true);
}

async function k4BriefLatencyAndStepWalk() {
  // 1. questionNeedsTopCircleFatwas costs 0 extra search_fatawa calls on هل / ما حكم / ما صحة questions under BRAIND2_K4=on
  assert.equal(BW.questionNeedsTopCircleFatwas('هل يجوز الجمع بين الصلاتين بسبب المطر؟'), false);
  assert.equal(BW.questionNeedsTopCircleFatwas('ما حكم التورق المصرفي المنظم؟'), false);
  assert.equal(BW.questionNeedsTopCircleFatwas('ما صحة حديث اطلبوا العلم ولو في الصين؟'), false);
  assert.equal(BW.questionNeedsTopCircleFatwas('ما كفارة الظهار؟'), true);
  assert.equal(BW.questionNeedsTopCircleFatwas('ما كفارة اليمين؟'), true);
  assert.equal(BW.questionNeedsTopCircleFatwas('كيف يصلي المسبوق؟'), true);

  const countPregatherScholars = async (q, extraEnv) => {
    const scholars = [];
    const pg = BW.startBw2Pregather({
      question: q, runtime: 'STORED_FIQH', env: extraEnv,
      deps: {
        runTool: async (name, input) => {
          if (name === 'search_fatawa' && input.scholar) scholars.push(input.scholar);
          return { text: '', added: [], calls: 1 };
        },
        searchStoredCorpus: async () => ({ records: [] }),
        encyclopediaReady: () => true,
        warmEncyclopedia: () => true,
      },
    });
    await pg.gathered;
    return scholars;
  };
  assert.equal((await countPregatherScholars('هل يجوز الجمع بين الصلاتين بسبب المطر؟', {})).length, 0,
    'K4 runs 0 topCircleFatwas calls on yes/no ruling question');
  assert.ok((await countPregatherScholars('هل يجوز الجمع بين الصلاتين بسبب المطر؟', { BRAIND2_K4: 'off' })).length >= 2,
    'BRAIND2_K4=off restores unconditional topCircleFatwas calls');
  assert.equal((await countPregatherScholars('ما كفارة الظهار؟', {})).length, 3,
    'K4 runs 3 targeted topCircleFatwas calls on open ما كفارة question (trimming duplicate كيفية)');

  // 2. R4-SIB-BRIEF shape: when R2D Step-1 slice of 3 rows causes @@EZIK_NOT_COVERED@@ and keptRows holds withheld rows,
  // K4 runs one in-turn streaming brief writer pass on the withheld rows instead of handing over to legacy non-streaming loop
  const sibQ = 'ما كفارة الظهار؟';
  const makeBookRow = (idx, title, bookId, text) => ({
    kind: 'lib_book', subjectId: bookId, bookId, recordId: bookId + ':p:1:' + idx,
    bookTitle: title, title: title + ' · ج1 · ص' + idx, author: 'مؤلف', publisher: 'مؤلف',
    locatorSpan: { volume: '1', pageStart: String(idx), pageEnd: String(idx), numbering: 'print' },
    text, fullText: text,
  });
  const step1SubBranches = [
    makeBookRow(93, 'الموسوعة الفقهية الكويتية', 'FC-003910', 'اختلف الفقهاء في وجوب الكفارة بمجرد الظهار دون العود.'),
    makeBookRow(91, 'الموسوعة الفقهية الكويتية', 'FC-003910', 'اختلف الفقهاء في تعدد الكفارة بالوطء قبل التكفير.'),
    makeBookRow(88, 'الموسوعة الفقهية الكويتية', 'FC-003910', 'تعدد الكفارة على من ظاهر من زوجته مرارا.'),
  ];
  const withheldAnswerRow = makeBookRow(126, 'المغني لابن قدامة', 'FC-003670',
    'كفارة الظهار مرتبة: تحرير رقبة، فمن لم يجد فصيام شهرين متتابعين، فمن لم يستطع فإطعام ستين مسكينا.');

  const runSibBrief = async (k4Flag, { s19, failRetry = false, handOver = true } = {}) => {
    const frames = [];
    const resp = { armEarlyRelease() { return true; }, end() {}, write(chunk) { frames.push(JSON.parse(String(chunk).replace(/^data:\s*/u, '').trim())); return true; } };
    const wire = BW.createBw2Wire(resp);
    let writerCallsSeen = 0;
    const allLib = [...step1SubBranches, withheldAnswerRow];
    const gathered = {
      results: { fatwa: [], encyclopedia: [], library: allLib, lessons: [] },
      report: Object.fromEntries(BW.BW2_SOURCES.map(k => [k, { ms: 1, hits: k === 'library' ? allLib.length : 0, timedOut: false }])),
      libraryQuery: sibQ, encyclopediaCold: false, chapter: null, asked: { fatwa: true, library: true, lessons: [] },
      parts: [{ text: sibQ, rows: [] }],
    };
    const reading = {
      question: sibQ, own: sibQ, retrieval: sibQ, mark: 'general',
      parts: [{ kind: 'ruling', asks: 'ruling', title: '', text: sibQ, matter: 'كفارة الظهار', limits: [] }],
    };
    const out = await BW.runBw2Turn({
      question: sibQ, messages: [{ role: 'user', content: sibQ }],
      mode: 'brief', band: 'adult', language: 'ar', usePremium: false,
      model: 'fixture-brief-writer', system: 'نموذج موجز', providerUrl: 'https://offline.invalid',
      maxTokens: 1024, headers: {}, libFlagValue: 'on', libToken: 'offline', lessonsToken: '',
      takhrijWired: false, cards: wireCards, wire, runtime: 'STORED_FIQH',
      continueWhenNotCovered: handOver, reading,
      pregather: {
        question: sibQ, runtime: 'STORED_FIQH', gathered: Promise.resolve(gathered), preTakhrij: null,
        events: [], startedAt: Date.now(), key: BW.bw2GatherKey(sibQ, reading.parts),
        cancel() {}, cancelGather() {}, cancelTakhrij() {},
      },
      // OP5: K4's own walk is proven with the slice of K4B off (with K4B on the answering row is given in the first slice: k4bBriefSliceDistinctSources)
      env: { BRAIND2_K4: k4Flag, BRAIND2_K4B: 'off', BRAIND2_S19: s19 },
      deps: {
        now: Date.now, fetchImpl: noNetwork,
        runTool: async () => ({ text: '', added: [], calls: 0 }),
        ask: async () => JSON.stringify({ d: { 1: 1, 2: 1, 3: 1, 4: 1 } }),
        callWriter: async (c) => {
          writerCallsSeen++;
          if (writerCallsSeen === 1) {
            c.onText('@@EZIK_NOT_COVERED@@');
          } else {
            if (failRetry) throw Object.assign(Error('offline refusal'), {status: 529, providerType: 'overloaded_error'});
            const msgText = JSON.stringify(c.body.messages);
            const m = /\[\[(\d+)\]\]\s+الكتاب:\s+المغني/u.exec(msgText);
            const ref = m ? m[1] : '4';
            c.onText('كفارة الظهار مرتبة في ثلاث خصال: عتق رقبة، فإن لم يجد فصيام شهرين متتابعين، فإن لم يستطع فإطعام ستين مسكينًا [[' + ref + ']].');
          }
          return { content: [], stop_reason: 'end_turn', usage: { input_tokens: 10, output_tokens: 10 } };
        },
      },
    });
    return { out, frames, writerCallsSeen, sent: wire.sent };
  };

  const sibOn = await runSibBrief('on');
  assert.equal(sibOn.writerCallsSeen, 2, 'K4 runs streaming retry on withheld judge-kept rows when Step-1 slice emits @@EZIK_NOT_COVERED@@');
  assert.equal(Boolean(sibOn.out.continueTurn), false, 'K4 answers streaming inside runBw2Turn without legacy handover');
  assert.ok(sibOn.sent.includes('شهرين متتابعين'), 'K4 delivers the ruling from the withheld Step-3 Mughni row');

  const sibOff = await runSibBrief('off');
  assert.equal(sibOff.writerCallsSeen, 1, 'BRAIND2_K4=off stops after first @@EZIK_NOT_COVERED@@');
  assert.equal(sibOff.out.telemetry.continued, 'marker', 'BRAIND2_K4=off hands over to legacy non-streaming loop');

  const provider = await load('provider-call.js');
  for (const handOver of [true, false]) {
    const preserved = await runSibBrief('on', { failRetry: true, handOver });
    const prior = await runSibBrief('on', { failRetry: true, handOver, s19: 'off' });
    assert.equal(preserved.writerCallsSeen, 2);
    assert.equal(preserved.out.telemetry.markerSeen, true);
    assert.equal(preserved.out.telemetry.writerOutcome, 'ok');
    if (handOver) {
      assert.equal(preserved.out.telemetry.continued, 'marker');
      assert.equal(prior.out.telemetry.continued, 'none_released');
    } else {
      assert.equal(preserved.sent, BW.BW2_NOT_COVERED);
      assert.equal(prior.sent, provider.PROVIDER_LOST_TEXT);
    }
  }

  trace('K4 brief latency: zero-cost J4 topCircleFatwas on non-what/how questions and in-turn streaming withheld-rows step walk (on/off)', true);
}

// ORDER GEMINI R5 (OP5), rule K4B: the brief slice is three different sources, not three neighbouring pages of one book.
async function k4bBriefSliceDistinctSources() {
  // 1. The live shape of R5-SIB-BRIEF (refs as pinned): step 1 = three pages of the encyclopedia + Bidayat al-Mujtahid, all
  //    called whole; step 2 = Ibn Uthaymin's fatwa that states the expiation in order (whole) and two narrow/in-part fatwas.
  const rows = [
    { ref: 1, step: 2, whole: false, source: 'fatwa:binbaz:21962' },
    { ref: 2, step: 2, whole: true, source: 'fatwa:binothaimeen:1946' },
    { ref: 3, step: 2, whole: false, source: 'fatwa:binbaz:1468' },
    { ref: 4, step: 2, whole: false, source: 'fatwa:binbaz:7625' },
    { ref: 8, step: 1, whole: true, source: 'FC-003910' },
    { ref: 9, step: 4, whole: true, source: 'FC-003702' },
    { ref: 10, step: 1, whole: true, source: 'FC-003910' },
    { ref: 11, step: 4, whole: true, source: 'FC-003727' },
    { ref: 12, step: 1, whole: true, source: 'FC-003910' },
    { ref: 13, step: 1, whole: true, source: 'FC-003592' },
  ];
  assert.deepEqual(tier.b2BriefGiven(rows, 0), [8, 10, 12], 'without K4B the slice is three pages of one encyclopedia entry');
  assert.deepEqual(tier.b2BriefGiven(rows, 0, { distinctSources: true }), [2, 8, 13], 'K4B gives one page per book of step 1, then a whole row of the next step');
  // a step with three different books keeps exactly the slice it had
  const three = [{ ref: 1, step: 1, whole: true, source: 'A' }, { ref: 2, step: 1, whole: true, source: 'B' }, { ref: 3, step: 1, whole: true, source: 'C' }, { ref: 4, step: 2, whole: true, source: 'D' }];
  assert.deepEqual(tier.b2BriefGiven(three, 0, { distinctSources: true }), tier.b2BriefGiven(three, 0), 'three books of one step: unchanged');
  // with no other source left, a second page of a given book fills the slot (no slot is left empty that was filled before)
  const oneBook = [{ ref: 1, step: 1, whole: true, source: 'A' }, { ref: 2, step: 1, whole: true, source: 'A' }, { ref: 3, step: 1, whole: false, source: 'A' }];
  assert.deepEqual(tier.b2BriefGiven(oneBook, 0, { distinctSources: true }), [1, 2, 3], 'one book only: its pages fill the slots as before');
  // the stored fatwa that opens the answer is untouched
  assert.deepEqual(tier.b2BriefGiven(rows, 2, { distinctSources: true }), tier.b2BriefGiven(rows, 2), 'opening fatwa: unchanged');
  // sources by what the row is
  assert.equal(BW.briefSourceOf({ kind: 'lib_book', bookId: 'FC-003910', id: 'lib:FC-003910:14225:001' }), 'FC-003910');
  assert.equal(BW.briefSourceOf({ kind: 'encyclopedia', id: 'F02401' }), 'FC-003910');
  assert.equal(BW.briefSourceOf({ kind: 'fatwa', id: 'fatwa:binothaimeen:1946' }), 'fatwa:binothaimeen:1946');

  // 2. Through the turn: three neighbouring encyclopedia pages and one school-book page that states the expiation in order.
  const sibQ = 'ما كفارة الظهار؟';
  const makeBookRow = (idx, title, bookId, text) => ({
    kind: 'lib_book', subjectId: bookId, bookId, recordId: bookId + ':p:1:' + idx,
    bookTitle: title, title: title + ' · ج1 · ص' + idx, author: 'مؤلف', publisher: 'مؤلف',
    locatorSpan: { volume: '1', pageStart: String(idx), pageEnd: String(idx), numbering: 'print' },
    text, fullText: text,
  });
  const allLib = [
    makeBookRow(93, 'الموسوعة الفقهية الكويتية', 'FC-003910', 'اختلف الفقهاء في وجوب الكفارة بمجرد الظهار دون العود.'),
    makeBookRow(91, 'الموسوعة الفقهية الكويتية', 'FC-003910', 'اختلف الفقهاء في تعدد الكفارة بالوطء قبل التكفير.'),
    makeBookRow(88, 'الموسوعة الفقهية الكويتية', 'FC-003910', 'تعدد الكفارة على من ظاهر من زوجته مرارا.'),
    makeBookRow(126, 'الفقه المنهجي على مذهب الإمام الشافعي', 'FC-003702',
      'كفارة الظهار مرتبة: عتق رقبة مؤمنة، فإن لم يجد فصيام شهرين متتابعين، فإن لم يستطع فإطعام ستين مسكينا.'),
  ];
  const runSlice = async (k4bFlag) => {
    const frames = [];
    const resp = { armEarlyRelease() { return true; }, end() {}, write(chunk) { frames.push(JSON.parse(String(chunk).replace(/^data:\s*/u, '').trim())); return true; } };
    const wire = BW.createBw2Wire(resp);
    let writerCallsSeen = 0;
    let firstSliceHadAnswer = false;
    const gathered = {
      results: { fatwa: [], encyclopedia: [], library: allLib, lessons: [] },
      report: Object.fromEntries(BW.BW2_SOURCES.map(k => [k, { ms: 1, hits: k === 'library' ? allLib.length : 0, timedOut: false }])),
      libraryQuery: sibQ, encyclopediaCold: false, chapter: null, asked: { fatwa: true, library: true, lessons: [] },
      parts: [{ text: sibQ, rows: [] }],
    };
    const reading = {
      question: sibQ, own: sibQ, retrieval: sibQ, mark: 'general',
      parts: [{ kind: 'ruling', asks: 'ruling', title: '', text: sibQ, matter: 'كفارة الظهار', limits: [] }],
    };
    const out = await BW.runBw2Turn({
      question: sibQ, messages: [{ role: 'user', content: sibQ }],
      mode: 'brief', band: 'adult', language: 'ar', usePremium: false,
      model: 'fixture-brief-writer', system: 'نموذج موجز', providerUrl: 'https://offline.invalid',
      maxTokens: 1024, headers: {}, libFlagValue: 'on', libToken: 'offline', lessonsToken: '',
      takhrijWired: false, cards: wireCards, wire, runtime: 'STORED_FIQH',
      continueWhenNotCovered: true, reading,
      pregather: {
        question: sibQ, runtime: 'STORED_FIQH', gathered: Promise.resolve(gathered), preTakhrij: null,
        events: [], startedAt: Date.now(), key: BW.bw2GatherKey(sibQ, reading.parts),
        cancel() {}, cancelGather() {}, cancelTakhrij() {},
      },
      env: { BRAIND2_K4B: k4bFlag },
      deps: {
        now: Date.now, fetchImpl: noNetwork,
        ask: async () => JSON.stringify({ d: { 1: 1, 2: 1, 3: 1, 4: 1 } }),
        callWriter: async (c) => {
          writerCallsSeen++;
          const msgText = JSON.stringify(c.body.messages);
          const m = /\[\[(\d+)\]\]\s+الكتاب:\s+الفقه المنهجي/u.exec(msgText);
          if (writerCallsSeen === 1) firstSliceHadAnswer = !!m;
          if (!m) c.onText('@@EZIK_NOT_COVERED@@');
          else c.onText('كفارة الظهار مرتبة في ثلاث خصال: عتق رقبة مؤمنة، فإن لم يجد فصيام شهرين متتابعين، فإن لم يستطع فإطعام ستين مسكينًا [[' + m[1] + ']].');
          return { content: [], stop_reason: 'end_turn', usage: { input_tokens: 10, output_tokens: 10 } };
        },
      },
    });
    return { out, writerCallsSeen, firstSliceHadAnswer, sent: wire.sent };
  };
  const on = await runSlice('on');
  assert.equal(on.firstSliceHadAnswer, true, 'K4B: the school book that states the expiation is in the first slice');
  assert.equal(on.writerCallsSeen, 1, 'K4B: one writer call, no step walk needed');
  assert.ok(String(on.sent || '').includes('شهرين متتابعين'), 'K4B: the expiation reaches the reader');
  const off = await runSlice('off');
  assert.equal(off.firstSliceHadAnswer, false, 'BRAIND2_K4B=off: the first slice is the three encyclopedia pages');
  assert.equal(off.writerCallsSeen, 2, 'BRAIND2_K4B=off: the answer needs K4\'s step walk (a second writer call)');
  trace('K4B brief slice: one source per book before a second page of the same book (on/off)', true);
}

// ORDER GEMINI R5 (OP5), rule K3B: a narration's collector is named once; a wording «raised» (مرفوعًا) needs its collector.
async function k3bCollectorOnceAndMarfu() {
  const matn = 'لا يحل دم امرئ مسلم إلا بإحدى ثلاث: الثيب الزاني، والنفس بالنفس، والتارك لدينه المفارق للجماعة';
  const page = 'واستدلوا بقوله صلى الله عليه وسلم: «' + matn + '» أخرجه مسلم. وقال الحنفية لا يقتل تارك الصلاة.';
  const opened = new Map([[1, { kind: 'lib_book', text: page, title: 'كتاب · ج1 · ص1', row: { subjectId: 'FC-003900', title: 'كتاب', author: 'مؤلف' } }]]);
  const q = 'ما حكم تارك الصلاة؟';
  const lead = 'ودليلهم قوله صلى الله عليه وسلم: «' + matn + '» [[1]]';
  const count = (s, re) => (String(s).match(re) || []).length;
  // the live shapes of R5-Q11, R5-Q13 and R5-SIB-HADITH: the writer names the collector himself after the wording
  for (const tail of ['، أخرجه مسلم.', ' (أخرجه مسلم).', ' (مسلم).', '، وهو عند مسلم.']) {
    for (const withProof of [false, true]) {
      const proofs = withProof ? [{ matn, collector: 'مسلم', parenthetical: 'مسلم' }] : [];
      const on = paragraphs.checkParagraph(lead + tail, { opened, proofs, env: {}, mode: 'scholar', question: q });
      assert.equal(on.ok, true, 'K3B keeps the paragraph: ' + tail);
      assert.equal(count(on.text, /مسلم/gu), withProof ? 2 : 2, 'K3B names Muslim once after the wording (one more for «امرئ مسلم»): ' + tail + ' => ' + on.text);
      const off = paragraphs.checkParagraph(lead + tail, { opened, proofs, env: { BRAIND2_K3B: 'off' }, mode: 'scholar', question: q });
      // (a proof-backed «…»، أخرجه مسلم was already left alone before K3B)
      assert.equal(count(off.text, /مسلم/gu), withProof && tail.startsWith('، أخرجه') ? 2 : 3, 'BRAIND2_K3B=off reproduces the doubled collector: ' + tail);
    }
  }
  // the server's name still goes in where the writer named none
  const bare = paragraphs.checkParagraph(lead + '.', { opened, proofs: [], env: {}, mode: 'scholar', question: q });
  assert.equal(bare.ok, true);
  assert.equal(count(bare.text, /أخرجه\s+مسلم/gu), 1, 'K3B: the transmission clause stays where the writer named no collector');
  // R5-Q13: «رواه عبادة مرفوعًا: «…»» with no collector on the page is a narration that needs one
  const marfu = 'وبما رواه عبادة مرفوعا: «من ترك الصلاة متعمدا فقد خرج من الملة» [[1]].';
  const mOpened = new Map([[1, { kind: 'lib_book', text: 'حديث عبادة: " من ترك الصلاة متعمدا فقد خرج من الملة ". أورده المنذري في الترغيب.', title: 'الموسوعة · ج1 · ص1', row: { subjectId: 'FC-003910' } }]]);
  const mOn = paragraphs.checkParagraph(marfu, { opened: mOpened, proofs: [], env: {}, mode: 'scholar' });
  assert.equal(mOn.ok, false, 'K3B: a raised wording with no proved collector does not go out bare');
  assert.equal(mOn.reason, 'collector_not_proved');
  assert.deepEqual(paragraphs.unprovedNarrationMatns(marfu, [], {}), ['من ترك الصلاة متعمدا فقد خرج من الملة']);
  const mOff = paragraphs.checkParagraph(marfu, { opened: mOpened, proofs: [], env: { BRAIND2_K3B: 'off' }, mode: 'scholar' });
  assert.equal(mOff.ok, true, 'BRAIND2_K3B=off reproduces the bare raised wording');
  // a raised wording whose page names the collector gets it
  const mPage = 'وعن عبادة مرفوعا: «من ترك الصلاة متعمدا فقد خرج من الملة» أخرجه الطبراني.';
  const mBacked = paragraphs.checkParagraph(marfu, { opened: new Map([[1, { kind: 'lib_book', text: mPage, title: 'كتاب · ج1 · ص2', row: { subjectId: 'FC-003900', title: 'كتاب', author: 'مؤلف' } }]]), proofs: [], env: {}, mode: 'scholar' });
  assert.equal(mBacked.ok, true, 'K3B: a raised wording with its collector on the page goes out');
  assert.ok(/الطبراني/u.test(mBacked.text), 'K3B: the collector is named: ' + mBacked.text);
  // replay C11 shape: the writer credited the collector in the same sentence before the raised wording
  const c11Page = 'أخرجه أبو داود من طريق عطية عن أبي سعيد مرفوعا: «أفضل الجهاد كلمة عدل عند سلطان جائر» وقال الألباني: صحيح.';
  const c11Opened = new Map([[1, { kind: 'lib_book', text: c11Page, title: 'كتاب · ج1 · ص3', row: { subjectId: 'FC-003900', title: 'كتاب', author: 'مؤلف' } }]]);
  const c11 = 'فأخرجه أبو داود في كتاب الملاحم من طريق عطية العوفي عن أبي سعيد الخدري مرفوعا بلفظ: «أفضل الجهاد كلمة عدل عند سلطان جائر» [[1]].';
  const c11On = paragraphs.checkParagraph(c11, { opened: c11Opened, proofs: [{ matn: 'أفضل الجهاد كلمة عدل عند سلطان جائر', collector: 'أبو داود', parenthetical: 'أبو داود' }], env: {}, mode: 'scholar' });
  assert.equal(c11On.ok, true);
  assert.equal(count(c11On.text, /أبو داود/gu), 1, 'K3B: no second «(أبو داود)» after a wording the writer credited before it: ' + c11On.text);
  // replay DBG02 shape: the writer's «رواه مسلم» (Muslim named on the page) stands even when the proof names another collection
  const dMatn = 'لا يقبل الله صلاة بغير طهور';
  const dOpened = new Map([[1, { kind: 'lib_book', text: 'لقوله عليه السلام: «' + dMatn + '» رواه مسلم.', title: 'كتاب · ج1 · ص4', row: { subjectId: 'FC-003900', title: 'كتاب', author: 'مؤلف' } }]]);
  const dRaw = 'ويشترط له ما يشترط للنافلة؛ لقوله عليه الصلاة والسلام: «' + dMatn + '» رواه مسلم [[1]].';
  const dOn = paragraphs.checkParagraph(dRaw, { opened: dOpened, proofs: [{ matn: dMatn, collector: 'النسائي', parenthetical: 'النسائي' }], env: {}, mode: 'scholar' });
  assert.equal(dOn.ok, true);
  assert.ok(/رواه مسلم/u.test(dOn.text) && !/النسائي/u.test(dOn.text), 'K3B: the writer\'s approved credit stands as written: ' + dOn.text);
  trace('K3B: a narration\'s collector named once after the wording; a raised (marfu) wording needs its collector (on/off)', true);
}

// ORDER CURE R6 (CC6), cure E4: the writer's credit after the [[n]] mark that closes a wording is read as that wording's credit,
// in the paragraph's middle as at its end (R5-Q13 «...» [[5]]، أخرجه مسلم. / R4-SIB-SCHOLAR «...» [[2]]، والحديث أخرجه البخاري.):
// the server adds none in front of it. A clause that runs on to the next wording (a colon, a quote) is that wording's lead and stays.
async function e4CreditAcrossMark() {
  const matn = 'لا يحل دم امرئ مسلم إلا بإحدى ثلاث: الثيب الزاني، والنفس بالنفس، والتارك لدينه المفارق للجماعة';
  const second = 'العهد الذي بيننا وبينهم الصلاة';
  const page = 'واستدلوا بقوله صلى الله عليه وسلم: «' + matn + '» أخرجه مسلم. وقوله: «' + second + '» رواه الترمذي. وقال الحنفية لا يقتل تارك الصلاة.';
  const opened = new Map([[1, { kind: 'lib_book', text: page, title: 'كتاب . ج1 . ص1', row: { subjectId: 'FC-003900', title: 'كتاب', author: 'مؤلف' } }]]);
  const q = 'ما حكم تارك الصلاة؟';
  const lead = 'ودليلهم قوله صلى الله عليه وسلم: «' + matn + '» [[1]]';
  const rest = ' وقال الحنفية لا يقتل تارك الصلاة [[1]].';
  const count = (s, re) => (String(s).match(re) || []).length;
  const offCounts = [];
  for (const tail of ['، أخرجه مسلم.', ' (أخرجه مسلم).', '، وهو عند مسلم.', '، والحديث أخرجه مسلم.']) {
    for (const withProof of [false, true]) {
      const proofs = withProof ? [{ matn, collector: 'مسلم', parenthetical: 'مسلم' }] : [];
      const on = paragraphs.checkParagraph(lead + tail + rest, { opened, proofs, env: {}, mode: 'scholar', question: q });
      assert.equal(on.ok, true, 'E4 keeps the paragraph: ' + tail);
      assert.equal(count(on.text, /مسلم/gu), 2, 'E4 names Muslim once after the wording (one more for «امرئ مسلم»): ' + tail + ' => ' + on.text);
      const close = on.text.indexOf('»');
      assert.ok(on.text.indexOf('مسلم', close) < on.text.indexOf('[[1]]', close), 'E4: the credit stands right after the wording, before its mark: ' + tail);
      const off = paragraphs.checkParagraph(lead + tail + rest, { opened, proofs, env: { BRAIND2_E4: 'off' }, mode: 'scholar', question: q });
      offCounts.push(count(off.text, /مسلم/gu));
    }
  }
  assert.ok(offCounts.every((n) => n === 3), 'BRAIND2_E4=off reproduces the takhrij twice in every layout: ' + offCounts.join(','));
  // the lead of the next wording after the mark is not a credit: on and off read it alike
  const run = lead + '، وبما رواه الترمذي عن بريدة قال: «' + second + '» [[1]].';
  const runOn = paragraphs.checkParagraph(run, { opened, proofs: [], env: {}, mode: 'scholar', question: q });
  const runOff = paragraphs.checkParagraph(run, { opened, proofs: [], env: { BRAIND2_E4: 'off' }, mode: 'scholar', question: q });
  assert.deepEqual(runOn, runOff, 'E4: a clause that runs on to the next wording stays where the writer put it');
  trace('E4: the writer\'s credit after the mark is the wording\'s credit; the takhrij is given once (on/off)', true);
}

// ORDER GEMINI R5 (OP5), rule K4C: the brief slice holds the stored fatwa the judge called the reader's own question.
async function k4cBriefSliceSameQuestion() {
  // The live shape of R5-SIB-BRIEF2 ('ما كفارة الجماع في نهار رمضان؟'): step 2 = Ibn Baz in part (1), Ibn Uthaymin twice called whole (2, 6);
  // step 3 = Ibn Jibreen, whose own asker asked exactly this (3, own=same, whole); step 4 = Majmu' Ibn Baz (10, whole); the
  // encyclopedia pages in part (9, 11, 12) and the rest in part.
  const rows = [
    { ref: 1, step: 2, whole: false, source: 'fatwa:binbaz:22396', same: false },
    { ref: 2, step: 2, whole: true, source: 'fatwa:binothaimeen:900001392', same: false },
    { ref: 3, step: 3, whole: true, source: 'fatwa:ibnjebreen:900000112', same: true },
    { ref: 4, step: 2, whole: false, source: 'fatwa:binbaz:12247', same: false },
    { ref: 5, step: 2, whole: false, source: 'fatwa:binothaimeen:5495', same: false },
    { ref: 6, step: 2, whole: true, source: 'fatwa:binothaimeen:5575', same: false },
    { ref: 7, step: 2, whole: false, source: 'fatwa:binbaz:13699', same: false },
    { ref: 8, step: 4, whole: false, source: 'FC-004528', same: false },
    { ref: 9, step: 1, whole: false, source: 'FC-003910', same: false },
    { ref: 10, step: 4, whole: true, source: 'FC-004528', same: false },
  ];
  assert.deepEqual(tier.b2BriefGiven(rows, 0, { distinctSources: true }), [1, 2, 6], 'without K4C the slice is the step-2 rows, none of which states the expiation');
  assert.deepEqual(tier.b2BriefGiven(rows, 0, { distinctSources: true, sameAsked: true }), [2, 3, 6], 'K4C: the fatwa that asks the reader\'s own question is given; the slice\'s last (in-part) row gives way');
  assert.deepEqual(tier.b2BriefGiven(rows, 0, { sameAsked: true }), [2, 3, 6], 'K4C works without K4B too');
  // a slice that already holds such a row is untouched
  const held = rows.map((r) => (r.ref === 2 ? { ...r, same: true } : r));
  assert.deepEqual(tier.b2BriefGiven(held, 0, { distinctSources: true, sameAsked: true }), tier.b2BriefGiven(held, 0, { distinctSources: true }), 'K4C: a slice with a same-question row is unchanged');
  // a same-question row in part is not forced in; no same row: unchanged; the opening fatwa path: unchanged
  const inPartSame = rows.map((r) => (r.ref === 3 ? { ...r, whole: false } : r));
  assert.deepEqual(tier.b2BriefGiven(inPartSame, 0, { distinctSources: true, sameAsked: true }), [1, 2, 6], 'K4C: a same-question row in part stays withheld');
  const noSame = rows.map((r) => ({ ...r, same: false }));
  assert.deepEqual(tier.b2BriefGiven(noSame, 0, { distinctSources: true, sameAsked: true }), [1, 2, 6], 'K4C: no same-question row, no change');
  assert.deepEqual(tier.b2BriefGiven(rows, 2, { distinctSources: true, sameAsked: true }), tier.b2BriefGiven(rows, 2, { distinctSources: true }), 'K4C: opening fatwa path unchanged');
  trace('K4C brief slice: the stored fatwa whose own question is the reader\'s is given whatever its step (on/off)', true);
}

// ORDER CURE R6 (CC6), cure E6 (#19): A REFUSED CALL IS RECORDED, AND THE RESEARCHER'S IS TRIED ONCE MORE. STAND-IN PROVIDER: the
// researcher's own stream call (lib/free-brain/loop.js callProviderStream over lib/provider-call.js providerFetch) runs against a
// stubbed fetch. Its first research call is refused (429 rate_limit_error with retry-after 1, or 400 invalid_request_error); every
// other call answers the scripted replies as an SSE stream. No network. MEASURED (8 Dec, DG6-Q12 / DG6-SIB-TAQSIT / DG6-SIB-DEEP):
// refused research calls were never tried again and the diagnostic document kept only `research_failure`.
async function e6ProviderRefusalRetried() {
  const LOOP = await load('free-brain/loop.js');
  const PC = await load('provider-call.js');
  const NC = await load('bw2-narration-context.js');
  assert.ok(NC.ruleE6On({}) && !NC.ruleE6On({ BRAIND2_E6: 'off' }) && !NC.ruleE6On({ BRAIND2_E6: ' OFF ' }), 'E6 is on by default, off by BRAIND2_E6=off');
  const H = (value) => ({ get: (k) => (String(k).toLowerCase() === 'retry-after' ? value : null) });
  assert.equal(PC.providerRetryAfterMs(H('3')), 3000, 'E6: retry-after in seconds');
  assert.equal(PC.providerRetryAfterMs(H('0.2')), PC.PROVIDER_RETRY_PAUSE_MS, 'E6: never less than the pause of before');
  assert.equal(PC.providerRetryAfterMs(H('60')), PC.PROVIDER_RETRY_AFTER_CEILING_MS, 'E6: never more than the ceiling');
  assert.equal(PC.providerRetryAfterMs(H(null)), PC.PROVIDER_RETRY_PAUSE_MS, 'E6: no retry-after, the pause of before');
  assert.equal(PC.providerRetryAfterMs(H(new Date(1002500).toUTCString()), { now: () => 1000000 }), 2000, 'E6: retry-after as a date');
  const spec = examples.deep;
  const lines = spec.pages.map((s, i) => cite(s, i + 1));
  const outside = globalThis.fetch;
  const run = async ({ refuse = 0, env = {}, writerFails = false }) => {
    const stub = replies({ research: retrieveThenOpen, write: () => lines.join('\n\n') });
    const attempts = [];
    let phaseNow = '';
    let refused = false;
    const sse = (reply) => {
      let out = 'data: ' + JSON.stringify({ type: 'message_start', message: { usage: { input_tokens: 13 } } }) + '\n\n';
      reply.content.forEach((block, index) => {
        if (block.type === 'tool_use') {
          out += 'data: ' + JSON.stringify({ type: 'content_block_start', index, content_block: { type: 'tool_use', id: block.id, name: block.name, input: {} } }) + '\n\n'
            + 'data: ' + JSON.stringify({ type: 'content_block_delta', index, delta: { type: 'input_json_delta', partial_json: JSON.stringify(block.input) } }) + '\n\n';
        } else {
          out += 'data: ' + JSON.stringify({ type: 'content_block_start', index, content_block: { type: 'text', text: '' } }) + '\n\n'
            + 'data: ' + JSON.stringify({ type: 'content_block_delta', index, delta: { type: 'text_delta', text: block.text } }) + '\n\n';
        }
        out += 'data: ' + JSON.stringify({ type: 'content_block_stop', index }) + '\n\n';
      });
      out += 'data: ' + JSON.stringify({ type: 'message_delta', delta: { stop_reason: reply.stop_reason }, usage: { output_tokens: 5 } }) + '\n\n' + 'data: {"type":"message_stop"}\n\n';
      let done = false;
      return { ok: true, status: 200, headers: { get: () => 'text/event-stream' }, text: async () => '',
        body: { getReader: () => ({ read: async () => { if (done) return { done: true, value: undefined }; done = true; return { done: false, value: new TextEncoder().encode(out) }; } }), cancel: async () => {} } };
    };
    globalThis.fetch = async (url, init) => {
      attempts.push(phaseNow);
      if (refuse && phaseNow === 'research' && !refused) {
        refused = true;
        const type = refuse === 429 ? 'rate_limit_error' : 'invalid_request_error';
        return { ok: false, status: refuse, headers: H('1'), text: async () => JSON.stringify({ type: 'error', error: { type, message: 'the request said: ' + String(init.body).slice(0, 80) } }) };
      }
      return sse(await stub.provider({ phase: phaseNow, body: JSON.parse(init.body), onText: null }));
    };
    const provider = async (o) => { phaseNow = o.phase; return LOOP.callProviderStream(o); };
    const writerFailure = async () => { throw PC.providerError('upstream 400', { status: 400, providerType: 'invalid_request_error' }); };
    try {
      const began = Date.now();
      const res = await drive({ mode: 'deep', spec, provider, extraDeps: { extraEnv: env, ...(writerFails ? { callWriter: writerFailure } : {}) } });
      return { res, attempts, ms: Date.now() - began };
    } finally { globalThis.fetch = outside; }
  };
  const on = await run({ refuse: 429 });
  const first = on.res.diagnostic.modelCalls[0];
  trace('E6 #19: a research call refused with 429 waits the provider\'s retry-after and is tried once more; the turn is the researcher\'s',
    on.res.oldWrites === 0 && on.attempts[0] === 'research' && on.attempts[1] === 'research' && on.res.diagnostic.fallbackReason === ''
    && JSON.stringify(first.retried) === JSON.stringify({ status: 429, type: 'rate_limit_error', waitMs: 1000 }) && first.status === undefined
    && says(on.res.text, spec.pages[0]) && on.ms >= 1000);
  const off = await run({ refuse: 429, env: { BRAIND2_E6: 'off' } });
  const offFirst = off.res.diagnostic.modelCalls[0];
  trace('E6 #19: with BRAIND2_E6=off the refused research call is not tried again, the turn falls back, and the call carries no status (as before)',
    off.res.oldWrites === 1 && off.attempts.filter((p) => p === 'research').length === 1 && off.res.diagnostic.fallbackReason === 'research_failure'
    && offFirst.retried === undefined && offFirst.status === undefined && offFirst.type === undefined);
  const refused = await run({ refuse: 400, writerFails: true });
  const refusedFirst = refused.res.diagnostic.modelCalls[0];
  trace('E6 #19: a 400 is not tried again (ORDER A2 item 8); its status and closed error word stand on the call, never its message; the brief writer\'s refusal stands in the diagnostic document',
    refused.attempts.filter((p) => p === 'research').length === 1 && refused.res.diagnostic.fallbackReason === 'research_failure'
    && refusedFirst.status === 400 && refusedFirst.type === 'invalid_request_error' && refusedFirst.retried === undefined
    && !JSON.stringify(refused.res.ending).includes('the request said')
    && JSON.stringify(refused.res.ending.providerFailures) === JSON.stringify(['writer:400:invalid_request_error']));
  const refusedOff = await run({ refuse: 400, writerFails: true, env: { BRAIND2_E6: 'off' } });
  trace('E6 #19: with BRAIND2_E6=off neither status is in the diagnostic document (as before)',
    refusedOff.res.diagnostic.modelCalls[0].status === undefined && refusedOff.res.ending.providerFailures === undefined);
}

// ORDER CURE R6 (CC6), cure E7 (#8): NUMBERING THAT HOLDS. The writers are told to number views by headings only and announce no count;
// each paragraph's numbering is read against the headed views around it (paragraphs.js e7NumberingAt) and a failure is repaired.
// MEASURED (8 Dec, the 50 recorded researcher drafts, cc6/e7-drafts.mjs): 26 unknown headings after the views, 5 view numbers inside
// another view (C10: a fourth and a third view under the first; R5-Q13-B: the encyclopedia's own numbering under each view), 1 count
// announced against four headed views (DBG06).
async function e7NumberingHolds() {
  const I = await load('researcher/instructions.js');
  const NC = await load('bw2-narration-context.js');
  const P = paragraphs;
  assert.ok(NC.ruleE7On({}) && !NC.ruleE7On({ BRAIND2_E7: 'off' }), 'E7 is on by default, off by BRAIND2_E7=off');
  assert.equal(P.e7ViewNumber('## القول الثاني: الوصف بالعلامة'), 2, 'E7: a view heading carries its number');
  assert.equal(P.e7ViewNumber('## قول رابع في المسألة'), 0, 'E7: an indefinite view heading carries none');
  assert.equal(P.e7ViewNumber('القول الثاني: الوصف بالعلامة'), 0, 'E7: a body line is not a heading');
  assert.equal(P.e7AnnouncedCount('واختلف الكتبة في وصفه على ثلاثة أقوال [[1]].'), 3, 'E7: three views announced');
  assert.equal(P.e7AnnouncedCount('وفي المسألة قولان [[1]].'), 2, 'E7: two views announced');
  assert.equal(P.e7AnnouncedCount('وقد لخص الخلاف بقولين [[1]].'), 2, 'E7: the dual with a preposition joined');
  assert.equal(P.e7AnnouncedCount('وهو قول المذاهب الأربعة [[1]].'), 0, 'E7: the four schools are not a count of views');
  assert.equal(P.e7AnnouncedCount('قال: «وفي المسألة ثلاثة أقوال» [[1]].'), 0, 'E7: a quotation is the source\'s words');
  assert.equal(P.e7AnnouncedCount('ويستدل له من وجهين [[1]].'), 0, 'E7: two ways of an argument are not two views');
  assert.ok(P.e7ViewInsideView('وذهب فريق رابع إلى أن العلامة تكفي [[2]].', 3), 'E7: a fourth party under the third view');
  assert.ok(!P.e7ViewInsideView('وذهب فريق رابع إلى أن العلامة تكفي [[2]].', 4), 'E7: the view\'s own number');
  assert.ok(P.e7ViewInsideView('وقد عد هذا القول في الكتاب القول الثالث في المسألة [[2]].', 1), 'E7: a source\'s own numbering is a view number inside another view');
  assert.ok(!P.e7ViewInsideView('وقال الكاتب: «وهذا هو القول الثالث» [[2]].', 1), 'E7: a quotation is the source\'s words');
  assert.ok(P.e7ViewInsideView('القول الرابع: أن العلامة تكفي [[2]].', 3), 'E7: a line that opens another view');
  for (const h of ['## سبب الخلاف', '## الترجيح', '## في دعوى الإجماع ومحل الخلاف', '## مناقشة الأدلة', '## خلاصة مواضع الاتفاق', '## من فتاوى المعاصرين']) assert.ok(P.e7KnownSection(h), 'E7: a known section');
  for (const h of ['## شروط الصحة', '## قول رابع في المسألة', '## مسألة ملحقة', '## محل القتل عند القائلين به']) assert.ok(!P.e7KnownSection(h), 'E7: not a known section');
  const L = ['في وصفه ثلاثة أقوال [[1]].', '## القول الأول', 'نص [[1]].', '## القول الثاني', 'نص [[2]].', '### تفصيل', 'نص [[2]].', '## سبب الخلاف', 'نص [[3]].'];
  assert.deepEqual(P.e7NumberingAt(L.slice(0, 4), 0), { pending: true, count: 3 }, 'E7: the count waits while the views are open');
  assert.equal(P.e7NumberingAt(L, 0).reason, 'numbering_count', 'E7: three announced, two headed');
  assert.equal(P.e7NumberingAt(['في وصفه قولان [[1]].', ...L.slice(1)], 0).reason, '', 'E7: two announced, two headed');
  assert.equal(P.e7NumberingAt(['في وصفه ثلاثة أقوال [[1]].', 'نص [[1]].'], 0, { complete: true }).reason, '', 'E7: no headed view, nothing to count against');
  assert.equal(P.e7NumberingAt(L, 5).reason, '', 'E7: a heading of lower rank is a part of the view above it');
  assert.equal(P.e7NumberingAt([...L.slice(0, 7), '## شروط الوصف', 'نص [[3]].'], 7).reason, 'numbering_heading_after', 'E7: an unknown heading after the views');
  const onRule = I.researcherInstructions('scholar', '', '', '', {});
  const offRule = I.researcherInstructions('scholar', '', '', '', { BRAIND2_E7: 'off' });
  trace('E7 #8: the scholar and detailed writers are told to number views by headings only and announce no count; with BRAIND2_E7=off the instructions are as before',
    onRule.includes(I.E7_WRITE_RULE) && I.researcherInstructions('deep', '', '', '', {}).includes(I.E7_WRITE_RULE) && !offRule.includes(I.E7_WRITE_RULE)
    && onRule.replace('\n' + I.E7_WRITE_RULE, '') === offRule && Object.keys(I.REPAIR_GUIDANCE).filter((k) => k.startsWith('numbering_')).length === 3);
  // Driven scholar turns: the stream, the waiting count and the repair, on and off. Each view states its ruling and its evidence (the J2 view
  // rule), so the only fault in the draft is its numbering.
  const spec = { ...examples.scholar, pages: [
    'يصح وصف موضع الفسيلة بحدي البستان لأن الحدود لا تتغير عند السقي.',
    'يجب وصف موضع الغرس بعلامة ثابتة لأن العلامة تظهر بجوار الفسيلة.',
    'يعود الاختلاف في الوصف إلى بقاء العلامة أو تغيرها عند السقي.',
  ] };
  const offer = tier.B2_SCHOLAR_OFFER_FORM + ' بسطت لك الفرق بين الوصفين.';
  const COUNT = 'وفي وصف موضع الفسيلة ثلاثة أقوال [[1]].';
  const COUNT_FIXED = 'وفي وصف موضع الفسيلة خلاف [[1]].';
  const draft = (after = '## سبب الخلاف') => [COUNT, '## القول الأول: الوصف بالحدود', cite(spec.pages[0], 1), '## القول الثاني: الوصف بالعلامة',
    cite(spec.pages[1], 2), after, cite(spec.pages[2], 3), offer].join('\n\n');
  const run = async (text, env) => {
    const reasons = [];
    const stub = replies({ research: retrieveThenOpen, write: () => text, repair: (_, call) => {
      const asked = JSON.stringify(call.body.messages);
      const reason = ['numbering_count', 'numbering_heading_after', 'numbering_inside_view'].find((r) => asked.includes(r)) || 'other';
      reasons.push(reason);
      return reason === 'numbering_count' ? COUNT_FIXED : reason === 'numbering_heading_after' ? '## سبب الخلاف' : '';
    } });
    // ORDER CC7, cure F3: the count paragraph opens the answer on 'and in', which F3 asks the writer to repair; this check counts the
    // repairs E7 asks, so it runs with F3 off (F3: f3OpeningsAndHeadings)
    const res = await drive({ mode: 'scholar', spec, services: publicServices(spec), provider: stub.provider, extraDeps: { extraEnv: { BRAIND2_F3: 'off', ...env } } });
    return { res, reasons };
  };
  const on = await run(draft(), {});
  const off = await run(draft(), { BRAIND2_E7: 'off' });
  trace('E7 #8 driven: three views announced and two headed -- the count paragraph waits for the views, is repaired, and the reader gets no count; with BRAIND2_E7=off the count is delivered as before',
    on.res.oldWrites === 0 && JSON.stringify(on.reasons) === JSON.stringify(['numbering_count']) && !on.res.text.includes('ثلاثة أقوال')
    && on.res.text.includes('وفي وصف موضع الفسيلة خلاف') && on.res.text.indexOf('وفي وصف موضع الفسيلة خلاف') < on.res.text.indexOf('القول الأول')
    && says(on.res.text, spec.pages[2]) && on.res.diagnostic.e7?.numbering_count === 1
    && off.res.oldWrites === 0 && off.reasons.length === 0 && off.res.text.includes('ثلاثة أقوال') && off.res.diagnostic.e7 === undefined);
  const COUNT_OK = draft('## شروط الوصف').replace(COUNT, 'وفي وصف موضع الفسيلة قولان [[1]].');
  const onH = await run(COUNT_OK, {});
  const offH = await run(COUNT_OK, { BRAIND2_E7: 'off' });
  trace('E7 #8 driven: an unknown heading after the views is repaired into a known section, two announced and two headed pass; off, delivered as before',
    onH.res.oldWrites === 0 && JSON.stringify(onH.reasons) === JSON.stringify(['numbering_heading_after']) && !onH.res.text.includes('شروط الوصف')
    && onH.res.text.includes('## سبب الخلاف') && onH.res.text.includes('قولان') && offH.reasons.length === 0 && offH.res.text.includes('## شروط الوصف'));
}

// ORDER CURE R6 (CC6), cure E8 (#10, #13): SEAMS AND REPEATED CONTENT. The seam never reaches across a heading and is asked, with the
// paragraph's own heading, when a paragraph that now opens its section opens on a connective; a sentence of a paragraph that a repair or
// the seam wrote, which repeats an earlier paragraph, is taken out before it is shown; the writer quotes a source sentence once.
// MEASURED (8 Dec, cc6/d2-live.cjs over the live researcher captures): of 31 paragraphs that open in the middle, 26 came after the draft,
// nearly all written by a repair or the seam and standing first under a heading.
async function e8SeamsAndRepeats() {
  const I = await load('researcher/instructions.js');
  const NC = await load('bw2-narration-context.js');
  const P = paragraphs;
  assert.ok(NC.ruleE8On({}) && !NC.ruleE8On({ BRAIND2_E8: 'off' }), 'E8 is on by default, off by BRAIND2_E8=off');
  assert.ok(P.e8OpensWithConnective('فذهب الكتبة إلى الوصف بالحدود [[1]].'), 'E8: the conjunction joined to the first word');
  assert.ok(P.e8OpensWithConnective('ووجه الجمع عنده أن العلامة تبقى [[1]].'), 'E8: the conjunction before a word that itself begins with it');
  assert.ok(P.e8OpensWithConnective('ثم ذكر الكاتب الوصف [[1]].'), 'E8: a connective word');
  assert.ok(!P.e8OpensWithConnective('ذهب الكتبة إلى الوصف بالحدود [[1]].') && !P.e8OpensWithConnective('في المسألة خلاف [[1]].'), 'E8: a paragraph that stands on its own');
  const A = 'يصح وصف موضع الفسيلة بحدي البستان لأن الحدود لا تتغير عند السقي [[1]].';
  const B = 'يجب وصف موضع الغرس بعلامة ثابتة لأن العلامة تظهر بجوار الفسيلة [[2]].';
  assert.equal(P.e8WithoutRepeats(A + ' ' + B, [A]), B, 'E8 #13: the sentence said already goes, the new one stays');
  assert.equal(P.e8WithoutRepeats(B, [A]), B, 'E8 #13: nothing repeated, nothing taken');
  assert.equal(P.e8WithoutRepeats(A, [A]), '', 'E8 #13: a paragraph that only repeats is left with nothing');
  const quoted = 'وقال الكاتب: «يصح وصف موضع الفسيلة بحدي البستان لأن الحدود لا تتغير عند السقي. ويجب وصف موضع الغرس بعلامة ثابتة لأن العلامة تظهر بجوار الفسيلة» [[1]].';
  assert.equal(P.e8WithoutRepeats(quoted, [A]), quoted, 'E8 #13: a quotation is one sentence, and most of it is new');
  const onRule = I.researcherInstructions('scholar', '', '', '', {});
  const offRule = I.researcherInstructions('scholar', '', '', '', { BRAIND2_E8: 'off' });
  trace('E8 #13: the writers are told to quote a source sentence once; with BRAIND2_E8=off the instructions are as before',
    onRule.includes(I.E8_WRITE_RULE) && I.researcherInstructions('deep', '', '', '', {}).includes(I.E8_WRITE_RULE)
    && !offRule.includes(I.E8_WRITE_RULE) && onRule.replace('\n' + I.E8_WRITE_RULE, '') === offRule
    && I.seamJoinRequest({ question: 'q', paragraphsToJoin: ['p'] }) === I.seamJoinRequest({ question: 'q', paragraphsToJoin: ['p'], opensSection: false })
    && I.seamJoinRequest({ question: 'q', paragraphsToJoin: ['p'], opensSection: true }).includes(I.E8_SEAM_OPENS_SECTION));
  // Driven scholar turns, on and off. Each view states its ruling and its evidence (the J2 view rule).
  const spec = { ...examples.scholar, pages: [
    'يصح وصف موضع الفسيلة بحدي البستان لأن الحدود لا تتغير عند السقي.',
    'يجب وصف موضع الغرس بعلامة ثابتة لأن العلامة تظهر بجوار الفسيلة.',
    'يعود الاختلاف في الوصف إلى بقاء العلامة أو تغيرها عند السقي.',
  ] };
  const offer = tier.B2_SCHOLAR_OFFER_FORM + ' بسطت لك الفرق بين الوصفين.';
  const run = async (draft, repair, env) => {
    const seams = [];
    const stub = replies({ research: retrieveThenOpen, write: () => draft.join('\n\n'), repair: (_, call) => repair(JSON.stringify(call.body.messages)),
      seam: (_, call) => {
        const asked = JSON.stringify(call.body.messages);
        const opens = asked.includes(I.E8_SEAM_OPENS_SECTION);
        seams.push({ opens, underView2: asked.includes('القول الثاني') });
        return opens && asked.includes('ويجب وصف موضع الغرس') ? cite(spec.pages[1], 2) : '';
      } });
    const res = await drive({ mode: 'scholar', spec, services: publicServices(spec), provider: stub.provider, extraDeps: { extraEnv: env } });
    return { res, seams };
  };
  // #10: the first body under the second view fails and is omitted; the next one now opens the section on the conjunction.
  const CONN = 'ويجب وصف موضع الغرس بعلامة ثابتة لأن العلامة تظهر بجوار الفسيلة [[2]].';
  const D10 = [cite(spec.pages[2], 3), '## القول الأول: الوصف بالحدود', cite(spec.pages[0], 1), '## القول الثاني: الوصف بالعلامة', cite(spec.bad, 77), CONN, offer];
  const on = await run(D10, () => '', {});
  const off = await run(D10, () => '', { BRAIND2_E8: 'off' });
  trace('E8 #10 driven: after the omission the paragraph that opens the second view on the conjunction is given to the seam with its own heading, told it opens its section, and stands on its own; with BRAIND2_E8=off the seam reads it after the first view and it is delivered on the conjunction',
    on.res.oldWrites === 0 && on.seams.length === 1 && on.seams[0].opens && on.seams[0].underView2 && on.res.diagnostic.e8?.sectionSeams === 1
    && !on.res.text.includes('ويجب وصف') && on.res.text.includes('يجب وصف موضع الغرس') && !says(on.res.text, spec.bad)
    && off.res.oldWrites === 0 && off.seams.every((x) => !x.opens) && off.res.text.includes('ويجب وصف') && off.res.diagnostic.e8 === undefined);
  // #13: a repaired paragraph quotes its neighbour again.
  const D13 = [cite(spec.pages[0], 1), cite(spec.bad, 77), cite(spec.pages[2], 3), offer];
  const fix = () => cite(spec.pages[0], 1) + ' ' + cite(spec.pages[1], 2);
  const on13 = await run(D13, fix, {});
  const off13 = await run(D13, fix, { BRAIND2_E8: 'off' });
  const times = (t) => t.split('بحدي البستان').length - 1;
  trace('E8 #13 driven: the repaired paragraph\'s sentence that the paragraph before it already gives is taken out and its new sentence stays; off, the reader reads it twice',
    on13.res.oldWrites === 0 && times(on13.res.text) === 1 && says(on13.res.text, spec.pages[1]) && on13.res.diagnostic.e8?.repeatTrimmed === 1
    && off13.res.oldWrites === 0 && times(off13.res.text) === 2);
  // #9 after an omission: a paragraph that ends in a colon, with what it announced omitted and a heading after it.
  assert.ok(paragraphs.e8EndsAsLeadIn('ذكر أدلة كثيرة، ومنها: [[4]]') && !paragraphs.e8EndsAsLeadIn('قال: «نعم».'), 'E8 #9: a paragraph that ends in a colon announces what follows');
  assert.equal(paragraphs.e8WithoutLeadIn('قال: «الأدلة كثيرة»، وعد منها: [[4]]'), 'قال: «الأدلة كثيرة» [[4]].', 'E8 #9: the announcing clause is cut and its mark stays');
  assert.equal(paragraphs.e8WithoutLeadIn('ومن أدلته:'), '', 'E8 #9: nothing is left of a bare lead-in');
  const LEAD = 'يصح وصف موضع الفسيلة بحدي البستان لأن الحدود لا تتغير عند السقي [[1]]، ومن أدلة هذا القول:';
  const D9 = [cite(spec.pages[2], 3), '## القول الأول: الوصف بالحدود', LEAD, cite(spec.bad, 77), '## القول الثاني: الوصف بالعلامة', cite(spec.pages[1], 2), offer];
  const on9 = await run(D9, () => '', {});
  const off9 = await run(D9, () => '', { BRAIND2_E8: 'off' });
  trace('E8 #9 driven: what the paragraph ending in a colon announced is omitted and a heading follows: its announcing clause is taken out and the ruling it gives stays; off, the reader reads the colon with nothing after it',
    on9.res.oldWrites === 0 && !on9.res.text.includes('ومن أدلة هذا القول') && on9.res.text.includes('لا تتغير عند السقي') && on9.res.diagnostic.e8?.leadInTrimmed === 1
    && !says(on9.res.text, spec.bad) && off9.res.oldWrites === 0 && off9.res.text.includes('ومن أدلة هذا القول:'));
}

// ORDER CURE R6 (CC6), cure E9 (#14): THE CAUSE OF THE DISPUTE. Research is told to open a page that states the cause and to close its
// notes with a line on it; when that line says none was found and the bounds leave room, it is asked once more; the scholar writer gives
// the cause from its page or says plainly that the sources read do not state it, and that plain sentence passes without a mark; where
// the answer presents a dispute, says nothing of its cause and no page read states one, the server says so after the answer's sources.
// MEASURED (8 Dec, cc6/e9-pages2.cjs over the 16 scholar replays): 8 answers name no cause, and none of those 8 turns opened a page
// that states one; the 3 turns that opened such a page (Bidayat al-Mujtahid twice, al-Mughni) all carried the cause into the answer.
async function e9CauseOfDispute() {
  const I = await load('researcher/instructions.js');
  const NC = await load('bw2-narration-context.js');
  const P = paragraphs;
  assert.ok(NC.ruleE9On({}) && !NC.ruleE9On({ BRAIND2_E9: 'off' }), 'E9 is on by default, off by BRAIND2_E9=off');
  assert.ok(P.e9StatesCause('وسبب الخلاف في المسألة اختلافهم في صحة الحديث [[1]].') && P.e9StatesCause('ويرجع الخلاف في المسألة إلى بقاء العلامة [[1]].')
    && P.e9StatesCause('والخلاف فيها مبني على صحة الحديث [[1]].') && P.e9StatesCause('وسبب اختلافهم تعارض الآثار [[1]].'), 'E9: a cause of the dispute stated');
  assert.ok(!P.e9StatesCause('ذهب الكتبة إلى الوصف بالحدود [[1]].') && !P.e9StatesCause('وفي المسألة خلاف بين الكتبة [[1]].'), 'E9: a dispute named without its cause');
  assert.ok(P.e9CauseAbsenceOnly(I.E9_CAUSE_NOT_STATED) && P.e9CauseAbsenceOnly('لم تذكر المصادر التي قرأتُها سبب الخلاف في هذه المسألة.'), 'E9: the plain sentence of absence');
  assert.ok(!P.e9CauseAbsenceOnly('وسبب الخلاف اختلافهم في صحة الحديث.') && !P.e9CauseAbsenceOnly('لم أقف على سبب الخلاف، والصحيح أنه يجب الوصف بالحدود.'),
    'E9: a cause stated, or an absence that also rules, is not the plain sentence');
  assert.deepEqual(P.e9NotesCause('...\n**سبب الخلاف:** لم أقف عليه'), { refs: [], absent: true }, 'E9: the notes\' line of absence');
  assert.deepEqual(P.e9NotesCause('سبب الخلاف: اختلافهم في بقاء العلامة [[3]]'), { refs: [3], absent: false }, 'E9: the notes\' line naming its page');
  assert.equal(P.e9NotesCause('ذهب الكتبة إلى الوصف بالحدود [[1]].'), null, 'E9: notes without the line');
  const onRule = I.researcherInstructions('scholar', '', '', '', {});
  const offRule = I.researcherInstructions('scholar', '', '', '', { BRAIND2_E9: 'off' });
  trace('E9: the scholar writer is told to give the cause from its page or say plainly it is not stated, research to open such a page and close its notes on it; the deep tier and BRAIND2_E9=off are as before',
    onRule.includes(I.E9_WRITE_RULE) && !offRule.includes(I.E9_WRITE_RULE) && onRule.replace('\n' + I.E9_WRITE_RULE, '') === offRule
    && !I.researcherInstructions('deep', '', '', '', {}).includes(I.E9_WRITE_RULE)
    && I.researchRequest('q', null, { steps: 6, pages: 14 }, { BRAIND2_E11: 'off' }, 'scholar').includes(I.E9_RESEARCH_RULE)
    && I.researchRequest('q', null, { steps: 6, pages: 14 }, { BRAIND2_E9: 'off', BRAIND2_E11: 'off' }, 'scholar') === I.researchRequest('q', null, { steps: 6, pages: 14 }, { BRAIND2_E11: 'off' }, 'scholar').replace(' ' + I.E9_RESEARCH_RULE, '')
    && I.researchRequest('q', null, { steps: 4, pages: 10 }, {}, 'deep') === I.researchRequest('q', null, { steps: 4, pages: 10 }, { BRAIND2_E9: 'off' }, 'deep'));
  // Driven scholar turns. Each view states its ruling and its evidence (the J2 view rule); the third page states the cause.
  const spec = { ...examples.scholar, pages: [
    'يصح وصف موضع الفسيلة بحدي البستان لأن الحدود لا تتغير عند السقي.',
    'يجب وصف موضع الغرس بعلامة ثابتة لأن العلامة تظهر بجوار الفسيلة.',
    'يعود الاختلاف في الوصف إلى بقاء العلامة أو تغيرها عند السقي.',
  ] };
  const offer = tier.B2_SCHOLAR_OFFER_FORM + ' بسطت لك الفرق بين الوصفين.';
  const VIEWS = ['## القول الأول: الوصف بالحدود', cite(spec.pages[0], 1), '## القول الثاني: الوصف بالعلامة', cite(spec.pages[1], 2)];
  const ABSENT_NOTES = 'ذهب الكتبة في الوصف إلى قولين [[1]] [[2]].\nسبب الخلاف: لم أقف عليه';
  // research: search, open the first two pages, notes saying the cause was not found; asked again, open the third page (found) or not
  const research = (findOnFollowup) => (index, call) => {
    const asked = JSON.stringify(call.body.messages);
    if (index === 0) return [tool('search_library', { query: 'وصف موضع الفسيلة' })];
    if (index === 1) return searchedHandles(call).slice(0, 2).map((handle) => tool('read_page', { handle }));
    if (!asked.includes(I.E9_RESEARCH_FOLLOWUP)) return ABSENT_NOTES;
    if (findOnFollowup && index === 3) return searchedHandles(call).slice(2, 3).map((handle) => tool('read_page', { handle }));
    return findOnFollowup ? 'ذهب الكتبة في الوصف إلى قولين [[1]] [[2]].\nسبب الخلاف: [[3]] بقاء العلامة أو تغيرها' : ABSENT_NOTES;
  };
  const run = async (findOnFollowup, draft, env) => {
    const stub = replies({ research: research(findOnFollowup), write: () => draft.join('\n\n'), repair: () => '' });
    // each cure read alone: the next cure's search follow-up (BRAIND2_E10) is held off here and driven with this one in its own block
    const res = await drive({ mode: 'scholar', spec, services: publicServices(spec), provider: stub.provider, extraDeps: { extraEnv: { BRAIND2_E10: 'off', BRAIND2_E11: 'off', ...env } } });
    const researchPrompts = stub.calls.filter((c) => c.phase === 'research').length;
    return { res, researchPrompts };
  };
  // (a) the notes say the cause was not found: research is asked once more, opens the page that states it, and the answer gives it
  const DA = [...VIEWS, '## سبب الخلاف', cite(spec.pages[2], 3), offer];
  const a = await run(true, DA, {});
  const aOff = await run(true, DA, { BRAIND2_E9: 'off' });
  trace('E9 #14 driven: research that closed on "cause not found" is asked once more, opens the page that states the cause, and the reader reads the cause with its card; with BRAIND2_E9=off research stops at its first notes and the cause is not given',
    a.res.oldWrites === 0 && a.res.diagnostic.e9?.followup === 1 && says(a.res.text, spec.pages[2]) && !a.res.text.includes(I.E9_CAUSE_NOT_STATED)
    && aOff.res.oldWrites === 0 && aOff.res.diagnostic.e9 === undefined && !says(aOff.res.text, spec.pages[2]) && a.researchPrompts === aOff.researchPrompts + 2);
  // (b) no page read states the cause and the writer says nothing of it: the server says it plainly, once, before the offer
  const DB = [...VIEWS, offer];
  const b = await run(false, DB, {});
  const bOff = await run(false, DB, { BRAIND2_E9: 'off' });
  const at = b.res.text.indexOf(I.E9_CAUSE_NOT_STATED);
  trace('E9 #14 driven: two headed views, no cause in the answer and none in the pages read: the reader reads that the sources read do not state the cause, once, after the views and before the offer; off, the answer is silent on it',
    b.res.oldWrites === 0 && b.res.diagnostic.e9?.causeNotStated === 1 && at > b.res.text.indexOf(spec.pages[1].slice(0, 20))
    && at < b.res.text.indexOf(tier.B2_SCHOLAR_OFFER_FORM) && b.res.text.split(I.E9_CAUSE_NOT_STATED).length === 2
    && bOff.res.oldWrites === 0 && !bOff.res.text.includes(I.E9_CAUSE_NOT_STATED));
  // (c) the writer says it plainly itself: its sentence passes without a mark and the server adds nothing
  const PLAIN = 'لم تذكر المصادر التي قرأتُها في هذا البحث سبب الخلاف في هذه المسألة.';
  const DC = [...VIEWS, PLAIN, offer];
  const c = await run(false, DC, {});
  const cOff = await run(false, DC, { BRAIND2_E9: 'off' });
  trace('E9 #14 driven: the writer\'s own plain sentence that the sources read do not state the cause is delivered as written and the server adds nothing; off, the sentence without a mark is held',
    c.res.oldWrites === 0 && c.res.text.includes(PLAIN) && !c.res.text.includes(I.E9_CAUSE_NOT_STATED) && !c.res.diagnostic.e9?.causeNotStated
    && cOff.res.oldWrites === 0 && !cOff.res.text.includes(PLAIN));
}

// ORDER CURE R6 (CC6), cure E10 (P5, Q15): THE SECOND SEARCH. Research is told, for a question on views or a contemporary question, to
// search a second time in its first step with the field's established term and with the name of the council or academy, formed by
// understanding the question; a scholar turn whose searches named no council or academy is asked for it once (in the one follow-up it
// shares with E9). MEASURED (8 Dec, cc6/e10-fts.py, the packages' own search, locally): Q15's reader words find 2 rows that quote a
// council on abortion, the second searches 5 more (Ibn Baz 3127, 20887, 21329, 30057; al-Saeedan 900000578); organ donation's reader
// words find no row at all, the term and council searches 4 council rows; the penalty clause's, 1 more (al-Khathlan 900000032).
async function e10SecondSearch() {
  const I = await load('researcher/instructions.js');
  const NC = await load('bw2-narration-context.js');
  const P = paragraphs;
  assert.ok(NC.ruleE10On({}) && !NC.ruleE10On({ BRAIND2_E10: 'off' }), 'E10 is on by default, off by BRAIND2_E10=off');
  assert.ok(P.e10QueriesNameBody(['وصف الفسيلة', 'هيئة كبار العلماء وصف الفسيلة']) && P.e10QueriesNameBody(['قرار المجمع الفقهي في الوصف'])
    && P.e10QueriesNameBody(['فتاوى اللجنة الدائمة الوصف']), 'E10: a search that names a council, an academy or a committee');
  assert.ok(!P.e10QueriesNameBody(['وصف موضع الفسيلة', 'حكم وصف الغرس']) && !P.e10QueriesNameBody([]), 'E10: searches that name none');
  const caps6 = { steps: 6, pages: 14 };
  trace('E10: research of both researcher tiers is told to make the second search with the field\'s term and the council\'s name; with BRAIND2_E10=off the research request is as before',
    I.researchRequest('q', null, caps6, {}, 'scholar').includes(I.E10_RESEARCH_RULE) && I.researchRequest('q', null, caps6, {}, 'deep').includes(I.E10_RESEARCH_RULE)
    && I.researchRequest('q', null, caps6, { BRAIND2_E10: 'off' }, 'scholar') === I.researchRequest('q', null, caps6, {}, 'scholar').replace(' ' + I.E10_RESEARCH_RULE, '')
    && I.researchRequest('q', null, caps6, { BRAIND2_E10: 'off' }, 'deep') === I.researchRequest('q', null, caps6, {}, 'deep').replace(' ' + I.E10_RESEARCH_RULE, ''));
  const spec = { ...examples.scholar, pages: [
    'يصح وصف موضع الفسيلة بحدي البستان لأن الحدود لا تتغير عند السقي.',
    'يجب وصف موضع الغرس بعلامة ثابتة لأن العلامة تظهر بجوار الفسيلة.',
    'قررت هيئة الكتبة أن يوصف موضع الغرس بالحدين والعلامة معا لأن الوصفين لا يتعارضان.',
  ] };
  const offer = tier.B2_SCHOLAR_OFFER_FORM + ' بسطت لك الفرق بين الوصفين.';
  const DRAFT = ['## القول الأول: الوصف بالحدود', cite(spec.pages[0], 1), '## القول الثاني: الوصف بالعلامة', cite(spec.pages[1], 2),
    '## قرار هيئة الكتبة', cite(spec.pages[2], 3), offer];
  const NOTES = 'ذهب الكتبة في الوصف إلى قولين [[1]] [[2]].\nسبب الخلاف: [[2]] ظهور العلامة';
  // research: a first search in the reader's words (or with a council's name), two pages, notes; asked again, a search with the
  // council's name and the page it finds
  const research = (firstQuery) => (index, call) => {
    const asked = JSON.stringify(call.body.messages);
    if (index === 0) return [tool('search_library', { query: firstQuery })];
    if (index === 1) return searchedHandles(call).slice(0, 2).map((handle) => tool('read_page', { handle }));
    if (!asked.includes(I.E10_RESEARCH_FOLLOWUP)) return NOTES;
    if (index === 2 + 1) return [tool('search_library', { query: 'هيئة الكتبة وصف موضع الغرس' })];
    if (index === 4) return searchedHandles(call).slice(2, 3).map((handle) => tool('read_page', { handle }));
    return NOTES;
  };
  const run = async (firstQuery, env) => {
    const stub = replies({ research: research(firstQuery), write: () => DRAFT.join('\n\n'), repair: () => '' });
    const res = await drive({ mode: 'scholar', spec, services: publicServices(spec), provider: stub.provider, extraDeps: { extraEnv: env } });
    const prompts = stub.calls.filter((c) => c.phase === 'research').length;
    return { res, prompts };
  };
  const on = await run('وصف موضع الفسيلة', {});
  const off = await run('وصف موضع الفسيلة', { BRAIND2_E10: 'off' });
  const named = await run('هيئة الكتبة وصف موضع الفسيلة', {});
  trace('E10 driven: a scholar research whose searches named no council is asked once for the second search, makes it, opens the council\'s page and the reader reads it; with BRAIND2_E10=off research stops at its first notes and the council\'s page is not given; a research that already named the council is not asked',
    on.res.oldWrites === 0 && on.res.diagnostic.e10?.followup === 1 && on.res.diagnostic.e10?.searches === 2 && on.res.diagnostic.e10?.bodyNamed === true
    && says(on.res.text, spec.pages[2]) && on.prompts === 6
    && off.res.oldWrites === 0 && off.res.diagnostic.e10 === undefined && !says(off.res.text, spec.pages[2]) && off.prompts === 3
    && named.res.oldWrites === 0 && named.res.diagnostic.e10?.followup === undefined && named.res.diagnostic.e10?.bodyNamed === true && named.prompts === 3);
}

// ORDER CURE R6 (CC6), cure E11 (P4 of the diagnosis, speed): the research notes cut at about 200 tokens (290 characters, measured
// at 1.45 characters per output token), the K2 library pool at 6 hits, paragraph 1 released without waiting for its seam when it
// passed, the judge given the old 6 top-circle fatwa rows, and the fatwa rows given on the instance's last passed store check when the
// fresh check is slower than the search. Offline replays carry no model time: this block proves each part's behaviour on and off.
async function e11Speed() {
  const I = await load('researcher/instructions.js');
  const NC = await load('bw2-narration-context.js');
  const LOOP = await load('free-brain/loop.js');
  const P = paragraphs;
  assert.ok(NC.ruleE11On({}) && !NC.ruleE11On({ BRAIND2_E11: 'off' }), 'E11 is on by default, off by BRAIND2_E11=off');
  // 1. the notes cap
  assert.equal(I.E11_NOTES_STOP_CHARS, 290, 'E11: the notes stop at 290 characters (200 tokens at the measured 1.45 characters per token)');
  const L = ['سبب الخلاف: [[2]] بقاء العلامة.', 'ذهب الكتبة في الوصف إلى قولين [[1]] [[2]].', 'الأول الوصف بالحدين لأن الحدود لا تتغير عند السقي [[1]].'];
  assert.equal(P.e11NotesWithin(L.join('\n'), 290), L.join('\n'), 'E11: notes within the cap are kept whole');
  const long = [...L, 'والثاني الوصف بالعلامة الثابتة لأنها تظهر بجوار الفسيلة ولا تخفى على من جاء بعد السقي [[2]].',
    'وقرار الهيئة الجمع بين الحدين والعلامة لأن الوصفين لا يتعارضان عند الكتبة ولا عند غيرهم من أهل البستان [[3]].',
    'وهذا السطر الأخير لا يبقى بعد القطع لأنه يجاوز السقف المقيس للملاحظات كلها في هذا البحث.'];
  const cut = P.e11NotesWithin(long.join('\n'), 290);
  assert.ok(cut.length <= 290 && cut.startsWith(L[0]) && !cut.includes('السطر الأخير') && long.join('\n').startsWith(cut + '\n'), 'E11: long notes keep their whole first lines within 290 characters');
  assert.ok(I.E9_RESEARCH_RULE_E11 !== I.E9_RESEARCH_RULE && I.E9_RESEARCH_RULE_E11.includes('وابدأ ملاحظاتك')
    && I.E9_RESEARCH_FOLLOWUP_E11 !== I.E9_RESEARCH_FOLLOWUP && I.E9_RESEARCH_FOLLOWUP_E11.includes('ثم ابدأ ملاحظاتك'), 'E11: E9\'s cause line opens the notes, so the cut cannot take it');
  const caps6 = { steps: 6, pages: 14 };
  const reqOn = I.researchRequest('q', null, caps6, {}, 'scholar');
  trace('E11: research is told its notes are cut at about 200 tokens and E9\'s cause line opens them; with BRAIND2_E11=off the research request is as before',
    reqOn.includes(I.E11_RESEARCH_NOTE_RULE) && reqOn.includes(I.E9_RESEARCH_RULE_E11)
    && I.researchRequest('q', null, caps6, { BRAIND2_E11: 'off' }, 'scholar') === reqOn.replace(' ' + I.E11_RESEARCH_NOTE_RULE, '').replace(I.E9_RESEARCH_RULE_E11, I.E9_RESEARCH_RULE)
    && I.researchRequest('q', null, { steps: 4, pages: 10 }, { BRAIND2_E11: 'off' }, 'deep') === I.researchRequest('q', null, { steps: 4, pages: 10 }, {}, 'deep').replace(' ' + I.E11_RESEARCH_NOTE_RULE, ''));
  // the stream stop (lib/free-brain/loop.js callProviderStream), on a stand-in stream
  const sse = (events) => events.map((e) => 'event: ' + e.type + '\ndata: ' + JSON.stringify(e) + '\n\n').join('');
  let cancelled = 0;
  const streamOf = (events) => async () => {
    const bytes = new TextEncoder().encode(sse(events));
    let i = 0;
    return new Response(new ReadableStream({
      pull(c) { if (i >= bytes.length) { c.close(); return; } c.enqueue(bytes.slice(i, i + 40)); i += 40; },
      cancel() { cancelled++; },
    }), { status: 200, headers: { 'content-type': 'text/event-stream' } });
  };
  const line = 'ملاحظة '.repeat(9) + '\n';
  const notesEvents = [
    { type: 'message_start', message: { id: 'm', usage: { input_tokens: 1234, output_tokens: 1 } } },
    { type: 'content_block_start', index: 0, content_block: { type: 'text', text: '' } },
    ...Array.from({ length: 12 }, () => ({ type: 'content_block_delta', index: 0, delta: { type: 'text_delta', text: line } })),
    { type: 'content_block_stop', index: 0 },
    { type: 'message_delta', delta: { stop_reason: 'end_turn' }, usage: { output_tokens: 300 } },
    { type: 'message_stop' },
  ];
  const toolEvents = [
    { type: 'message_start', message: { id: 'm', usage: { input_tokens: 99, output_tokens: 1 } } },
    { type: 'content_block_start', index: 0, content_block: { type: 'tool_use', id: 't1', name: 'read_page', input: {} } },
    { type: 'content_block_delta', index: 0, delta: { type: 'input_json_delta', partial_json: '{"handle":"h1"}' } },
    { type: 'content_block_stop', index: 0 },
    { type: 'content_block_start', index: 1, content_block: { type: 'text', text: '' } },
    ...Array.from({ length: 8 }, () => ({ type: 'content_block_delta', index: 1, delta: { type: 'text_delta', text: line } })),
    { type: 'content_block_stop', index: 1 },
    { type: 'message_delta', delta: { stop_reason: 'tool_use' }, usage: { output_tokens: 200 } },
    { type: 'message_stop' },
  ];
  const realFetch = globalThis.fetch;
  let stoppedCall, wholeCall, toolCall;
  try {
    const callWith = async (events, stopText) => { globalThis.fetch = streamOf(events);
      return LOOP.callProviderStream({ providerUrl: 'https://offline.invalid/v1/messages', headers: {}, signal: null, body: {}, onText: () => {}, ...(stopText ? { stopText } : {}) }); };
    stoppedCall = await callWith(notesEvents, 290);
    wholeCall = await callWith(notesEvents, 0);
    toolCall = await callWith(toolEvents, 290);
  } finally { globalThis.fetch = realFetch; }
  trace('E11: a research stream is stopped once its text reaches the cap with no tool call begun, and what was read comes back whole as notes (its input tokens kept, no output count); a call given no cap, and a tool step, run to their end',
    stoppedCall.stopped === 'text_cap' && stoppedCall.stop_reason === 'end_turn' && cancelled === 1 && stoppedCall.content[0].text.length >= 290
    && stoppedCall.content[0].text.length < line.length * 12 && stoppedCall.usage.input_tokens === 1234 && stoppedCall.usage.output_tokens === null
    && wholeCall.stopped === undefined && wholeCall.content[0].text.length === line.length * 12 && wholeCall.usage.output_tokens === 300
    && toolCall.stopped === undefined && toolCall.stop_reason === 'tool_use' && toolCall.content[0].input.handle === 'h1');
  // driven: long notes reach the writer cut; the live stop is asked only of the last allowed step (deep: 4 steps)
  const spec = { ...examples.scholar, pages: [
    'يصح وصف موضع الفسيلة بحدي البستان لأن الحدود لا تتغير عند السقي.',
    'يجب وصف موضع الغرس بعلامة ثابتة لأن العلامة تظهر بجوار الفسيلة.',
    'يعود الاختلاف في الوصف إلى بقاء العلامة أو تغيرها عند السقي.',
  ] };
  const offer = tier.B2_SCHOLAR_OFFER_FORM + ' بسطت لك الفرق بين الوصفين.';
  const notesRun = async (env, atLast = false) => {
    let writeAsked = '';
    const stops = [];
    const stub = replies({
      research: (index, call) => (index < 2 ? retrieveThenOpen(index, call)
        : atLast && index === 2 ? [tool('search_library', { query: 'وصف موضع الفسيلة' })] : long.join('\n')),
      write: (_, call) => { writeAsked = JSON.stringify(call.body.messages); return [cite(spec.pages[0], 1), cite(spec.pages[1], 2), offer].join('\n\n'); },
      repair: () => '',
      onCall: (o) => { if (o.phase === 'research') stops.push(o.stopText); },
    });
    const res = await drive({ mode: 'deep', spec, services: publicServices(spec), provider: stub.provider, extraDeps: { extraEnv: env } });
    return { res, writeAsked, stops };
  };
  const nOn = await notesRun({});
  const nOff = await notesRun({ BRAIND2_E11: 'off' });
  const nLast = await notesRun({}, true);
  const nLastOff = await notesRun({ BRAIND2_E11: 'off' }, true);
  trace('E11 driven: the last allowed step carries the 290-character live stop and the steps before it none; the writer reads the notes cut; with BRAIND2_E11=off no stop is asked',
    nLast.res.oldWrites === 0 && nLast.stops.length === 4 && nLast.stops.slice(0, 3).every((x) => x === undefined) && nLast.stops[3] === 290
    && nLast.res.diagnostic.e11?.notesCut === 1 && !nLast.writeAsked.includes('السطر الأخير') && nLast.writeAsked.includes('ذهب الكتبة في الوصف إلى قولين')
    && nLastOff.stops.length === 4 && nLastOff.stops.every((x) => x === undefined) && nLastOff.writeAsked.includes('السطر الأخير'));
  trace('E11 driven: notes written before the last step are cut after they arrive (no live stop there: the step could have been a tool step), and the writer reads them cut to their whole first lines; with BRAIND2_E11=off the writer reads them whole',
    nOn.res.oldWrites === 0 && nOn.stops.length === 3 && nOn.stops.every((x) => x === undefined) && nOn.res.diagnostic.e11?.notesCut === 1
    && nOn.writeAsked.includes('ذهب الكتبة في الوصف إلى قولين') && !nOn.writeAsked.includes('السطر الأخير')
    && nOff.res.oldWrites === 0 && nOff.stops.every((x) => x === undefined) && nOff.writeAsked.includes('السطر الأخير') && nOff.res.diagnostic.e11 === undefined);
  // 2. the K2 pool: 6 hits, its own measure (the ruling and the academy branches in the top 4) kept
  const defRow = (pg, heading, text, bookId = 'FC-003908', bookTitle = 'المعاملات المالية أصالة ومعاصرة') => ({
    kind: 'lib_book', subjectId: bookId, bookId, recordId: bookId + ':p:11:' + pg,
    bookTitle, title: bookTitle, author: 'دبيان الدبيان', publisher: 'دبيان الدبيان',
    headingPath: heading, locatorSpan: { volume: 11, pageStart: pg, pageEnd: pg, numbering: 'print' },
    volume: 11, page: pg, text, fullText: text,
  });
  const defHead = ['الفصل الثاني: في التورق', 'الفرع الأول في تعريف التورق المصرفي'];
  const formHead = ['الفصل الثالث: في صور التورق', 'الفرع الأول في صور التورق المصرفي'];
  const pool = [
    ...[477, 478, 479, 480].map((pg) => defRow(pg, defHead, 'تعريف التورق المصرفي في الاصطلاح صفحة ' + pg + '.')),
    defRow(481, ['الفصل الثاني: في التورق', 'الفرع الثاني خلاف العلماء في التورق المصرفي', 'القول الأول'], 'القول الأول: التحريم ومنع التورق المصرفي المنظم.'),
    defRow(499, ['الفصل الثاني: في التورق', 'الفرع الثاني خلاف العلماء في التورق المصرفي', 'قرار المجمع الفقهي'], 'قرار المجمع الفقهي الإسلامي بمكة المكرمة بعدم جواز التورق المنظم.'),
    ...[501, 502, 503, 504, 505, 506].map((pg) => defRow(pg, formHead, 'من صور التورق المصرفي صفحة ' + pg + '.')),
  ];
  const poolOf = async (env) => {
    const tools = registry.createResearchTools({ mode: 'deep', env: { BRAIND2_K2: 'on', ...env }, deps: { runTool: async () => ({ added: pool, calls: 1 }) } });
    return tools.execute('search_library', { query: 'التورق المصرفي المنظم' });
  };
  const kOn = await poolOf({});
  const kOff = await poolOf({ BRAIND2_E11: 'off' });
  const top4 = (r, pg) => r.hits.slice(0, 4).some((h) => h.page === pg);
  trace('E11: the K2 library pool gives 6 hits, the ruling and the academy branches still in the top 4 (K2\'s own measure); with BRAIND2_E11=off it gives 10',
    kOn.ok && kOn.hits.length === 6 && top4(kOn, 481) && top4(kOn, 499) && kOff.ok && kOff.hits.length === 10 && top4(kOff, 481) && top4(kOff, 499)
    && kOn.hits.every((h, i) => h.page === kOff.hits[i].page));
  // 3. paragraph 1 released without waiting for its seam: it fails, its repair passes and opens on a conjunction (E8 gives it to the
  // seam), and the seam needs the paragraph after it
  const CONN = 'ويجب وصف موضع الغرس بعلامة ثابتة لأن العلامة تظهر بجوار الفسيلة [[2]].';
  const D3 = [cite(spec.bad, 77), cite(spec.pages[0], 1) + ' ' + cite(spec.pages[2], 3), offer];
  const orderRun = async (env) => {
    const order = [];
    const stub = replies({ research: retrieveThenOpen, write: () => D3.join('\n\n'), repair: () => CONN, seam: () => { order.push('S'); return ''; } });
    const res = await drive({ mode: 'scholar', spec, services: publicServices(spec), provider: stub.provider, extraDeps: { extraEnv: env },
      onEvent: (frame) => { if (frame.type === 'content_block_delta' && !order.includes('D')) order.push('D'); } });
    return { res, order: order.join('') };
  };
  const oOn = await orderRun({});
  const oOff = await orderRun({ BRAIND2_E11: 'off' });
  trace('E11 driven: the repaired paragraph 1 that passed is released before its seam is asked, and the seam then joins the paragraph after it; with BRAIND2_E11=off paragraph 1 waits for the seam',
    oOn.res.oldWrites === 0 && oOn.order === 'DS' && oOn.res.diagnostic.e11?.openingReleased === 1 && oOn.res.text.includes('ويجب وصف موضع الغرس')
    && oOff.res.oldWrites === 0 && oOff.order === 'SD' && oOff.res.diagnostic.e11 === undefined && oOff.res.text === oOn.res.text);
  // 4. the judge's top-circle rows
  let made = 0;
  const gatherRows = async (extra) => (await BW.gatherBw2({
    question: 'ما كفارة اليمين؟', topCircleFatwas: true, budgetMs: 800, ...extra,
    deps: {
      runTool: async (name, input, ctx) => {
        if (name !== 'search_fatawa') return { text: '', added: [], calls: 1 };
        const added = Array.from({ length: 4 }, () => { made++; return { kind: 'fatwa', title: 'كفارة اليمين ' + made, url: 'https://binbaz.org.sa/fatwas/' + made,
          recordId: 'binbaz-' + made, publisher: 'ابن باز', scholarId: 'binbaz', text: 'كفارة اليمين إطعام عشرة مساكين ' + made, passage: 'كفارة اليمين إطعام عشرة مساكين ' + made }; });
        for (const row of added) ctx.table.add(row);
        return { text: '', added, calls: 1 };
      },
      searchStoredCorpus: async () => ({ records: [] }), encyclopediaReady: () => true, warmEncyclopedia: () => true,
    },
  })).results.fatwa.length;
  trace('E11: with the top circle asked, the judge is given the old 6 fatwa rows; without E11 it is given 8',
    await gatherRows({ e11: true }) === 6 && await gatherRows({}) === 8);
  // 5. the fatwa check's wait (in its own process: the store check's pass and cache belong to the module)
  const childCode = `
    import { pathToFileURL } from 'node:url';
    const LIB = ${JSON.stringify(path.join(__dirname, '..', 'lib'))};
    const S = await import(pathToFileURL(LIB + '/fatwa-service.js').href);
    const C = await import(pathToFileURL(LIB + '/fatwa-contract.js').href);
    const scholars = C.FATWA_SCHOLARS.map((e) => ({ id: e.id, snapshot: { records: e.count } }));
    const ok = (body) => ({ ok: true, status: 200, url: '', headers: { get: (k) => (k === 'content-type' ? 'application/json' : null) },
      text: async () => JSON.stringify({ ok: true, schemaVersion: C.FATWA_SCHEMA, ...body }) });
    const store = async (url) => { const p = new URL(url).pathname;
      if (p === '/api/v1/health' || p === '/api/v1/scholars') return ok({ scholars });
      if (p === '/api/v1/fatwas/search') return ok({ results: [], pagination: { total: 0 } });
      throw new Error('path'); };
    const slow = () => new Promise((r) => setTimeout(() => r({ status: 'OK', scholars: 30 }), 400));
    const ctx = { resolvedTopic: 'كفارة اليمين', currentQuestion: 'كفارة اليمين' };
    const timed = async (options) => { const t = Date.now(); const out = await S.__fatwaTest.searchFatwasWithVerification(ctx, options, slow); return { stale: out.fatwaVerifyStale === true, ms: Date.now() - t, status: out.verification.status }; };
    const noPass = await timed({ staleCheck: true, fetchImpl: store });
    await S.verifyFatwaService({ force: true, fetchImpl: store });
    const stale = await timed({ staleCheck: true, fetchImpl: store });
    const plain = await timed({ fetchImpl: store });
    await S.verifyFatwaService({ force: true, fetchImpl: async () => { throw new Error('down'); } }).catch(() => {});
    const cleared = await timed({ staleCheck: true, fetchImpl: store });
    console.log(JSON.stringify({ noPass, stale, plain, cleared }));`;
  const got = JSON.parse(String(require('node:child_process').execFileSync(process.execPath, ['--input-type=module', '-e', childCode], { encoding: 'utf8' })).trim().split('\n').pop());
  trace('E11: a fatwa search whose store check is slower than the search gives its rows on the instance\'s last passed check and says so; with no pass yet, without the option, or after a failed check, the rows wait for the check as before',
    got.stale.stale && got.stale.ms < 300 && got.stale.status === 'OK'
    && !got.noPass.stale && got.noPass.ms >= 380 && !got.plain.stale && got.plain.ms >= 380 && !got.cleared.stale && got.cleared.ms >= 380);
}

// ORDER CC7 (2026-12-09), cure F1 (BRAIND2_F1): A VERSE IS SHOWN ONCE, AND ITS CARD NEVER STANDS INSIDE A SENTENCE. MEASURED (D\PROGRESS-CC7.txt,
// "CC7-F1 cause"): the researcher set a verse's card at the writer's mark -- 73 of 112 marks stood mid-sentence -- and a card for every mark
// of a verse; the brief writer quoted a whole verse whose card the answer also showed, or 8 words or more of a verse the stored fatwa above
// had quoted. On: a mark inside its sentence goes after the sentence's end (its reference stays where words follow), a verse already shown
// gets its reference; a brief unit's quotation of a whole verse is cut and the card follows the paragraph that quoted it. Off: as before.
async function f1VerseShownOnce() {
  const VS = await load('verse-shown.js');
  const FT = await load('frozen-text.js');
  const NC = await load('bw2-narration-context.js');
  const U = await load('bw2-units.js');
  assert.ok(NC.ruleF1On({}) && !NC.ruleF1On({ BRAIND2_F1: 'off' }), 'F1 is on by default, off by BRAIND2_F1=off');
  const words = FT.quranVerseWords('7:199');
  const whole = words.join(' ');
  const said = '\u0642\u0627\u0644 \u062a\u0639\u0627\u0644\u0649'; // "He, the Exalted, said"
  const rest = '\u062a\u0636\u0645\u0646\u062a \u062b\u0644\u0627\u062b\u0629 \u0645\u0639\u0627\u0646'; // "contains three meanings"
  const ref = VS.verseReference('7:199');
  assert.ok(words.length >= 6 && ref.startsWith('[') && ref.endsWith(': 199]'), 'F1: the verse from the mushaf store, its reference');
  const colon = VS.verseQuotations(said + ': ' + whole + '.');
  const subject = VS.verseQuotations(whole + ' ' + rest + ':');
  const own = VS.verseQuotations(rest + ' ' + words.slice(1).join(' ') + '.');
  assert.ok(colon.length === 1 && colon[0].marked && VS.wholeVerseOf(colon[0]) === '7:199', 'F1: a quotation after a colon, the whole verse');
  assert.ok(subject.length === 1 && subject[0].marked, 'F1: a recitation from the verse\'s first word is a quotation');
  assert.ok(own.length === 1 && !own[0].marked, 'F1: the writer\'s own sentence built of the verse\'s words is not a quotation (never cut)');
  assert.equal(VS.cutQuotation(said + ': ' + whole + '.', colon[0], ''), said + ':', 'F1: a whole verse cut, its card follows: the text ends on what announced it');
  assert.equal(VS.cutQuotation(whole + ' ' + rest + ':', subject[0], ref), '\u0627\u0644\u0622\u064a\u0629 ' + ref + ' ' + rest + ':', 'F1: a verse that was its sentence\'s subject is named as the verse');
  const grams = VS.wordGrams(said + ': ' + whole + '.', 6);
  assert.ok(VS.repeatsWords(subject[0], VS.wordGrams(said + ': ' + whole + '.')) || words.length < VS.F1_SAME_WORDS, 'F1: the same words again, read against the text above');
  assert.ok(grams instanceof Set, 'F1: word runs are a set');
  // the researcher's paragraph: a mark inside its sentence goes after the sentence; the second mark of a verse is its reference
  const keyOf = (n) => (n === 7 ? '7:199' : '');
  const shown = new Set();
  const mid = '\u0648\u0641\u064a \u0642\u0648\u0644\u0647 \u062a\u0639\u0627\u0644\u0649 [[7]] \u0623\u0645\u0631 \u0628\u0627\u0644\u0639\u0641\u0648.'; // "And in His saying [[7]] is a command to pardon."
  const placed = VS.placeVerseMarks(mid, keyOf, shown);
  assert.ok(placed.moved === 1 && placed.text.endsWith('.[[7]]') && placed.text.includes(ref) && shown.has('7:199'), 'F1: the card follows its sentence, the reference stays at the mark');
  const again = VS.placeVerseMarks(mid, keyOf, shown);
  assert.ok(again.referenced === 1 && !again.text.includes('[[7]]') && again.text.includes(ref), 'F1: a verse shown already is its reference, no second card');
  const atEnd = said + ': [[7]].';
  assert.equal(VS.placeVerseMarks(atEnd, keyOf, new Set()).text, atEnd, 'F1: a mark after a colon or at the sentence end stays');
  // driven: the researcher's render, on and off
  const spec = examples.deep, tools = makeRegistry(publicServices(spec));
  const verse = await tools.execute('read_verse', { sura: 7, aya: 199 });
  assert.ok(verse.ok, 'F1: the registry opens 7:199');
  const page = await tools.execute('read_page', { handle: (await tools.execute('search_library', { query: spec.question })).hits[0].handle });
  // "The writer said, on His saying [[v]]: <the page> [[p]]." -- the verse mark inside the sentence, the page cited at its end
  const para = '\u0642\u0627\u0644 \u0627\u0644\u0643\u0627\u062a\u0628 \u0641\u064a \u0642\u0648\u0644\u0647 \u062a\u0639\u0627\u0644\u0649 [[' + verse.ref + ']]: \u00ab' + spec.pages[0].slice(0, -1) + '\u00bb [[' + page.ref + ']].';
  const render = (env) => { const c = { ...context(tools.opened, tools.proofs), env }; const k = paragraphs.checkParagraph(para, c); assert.ok(k.ok, 'f1 fixture: ' + k.reason); const d = new Set(); return [paragraphs.renderParagraph(k, c, d), paragraphs.renderParagraph(k, c, d)]; };
  const on = render({}), off = render({ BRAIND2_F1: 'off' });
  const card = '<verse surah_num="7" ayah="199"></verse>';
  trace('F1 driven (researcher): the card after the sentence and once; with BRAIND2_F1=off at the mark, every time',
    on[0].includes(ref) && on[0].indexOf(card) > on[0].lastIndexOf('.') - 1 && !on[1].includes(card) && on[1].includes(ref)
    && off[0].includes(card) && off[1].includes(card) && !off[0].includes(ref) && off[0].indexOf(card) < off[0].lastIndexOf('.'));
  // driven: the brief releaser, on and off -- the writer's card, then a unit reciting the whole verse as its subject, then the next unit
  const first = '\u0627\u0644\u0623\u0648\u0644: \u0627\u0644\u0639\u0641\u0648 \u0647\u0648 \u0645\u0627 \u0633\u0647\u0644 \u0645\u0646 \u0623\u062e\u0644\u0627\u0642 \u0627\u0644\u0646\u0627\u0633.'; // "The first: pardon is what is easy of people's manners."
  const stream = card + '\n\n' + whole + ' ' + rest + ':\n\n' + first;
  const brief = async (f1) => { const rel = U.createBw2Releaser({ rows: [], mode: 'brief', emit: () => true, notCoveredSentence: '', f1 }); rel.push(stream); return String((await rel.end()).text || ''); };
  const bOn = await brief(true), bOff = await brief(false);
  trace('F1 driven (brief): the whole verse cut to "the verse [ref]", its card right after that paragraph, once; off: the verse in the text and the card after the unit',
    bOn === '\u0627\u0644\u0622\u064a\u0629 ' + ref + ' ' + rest + ':\n\n' + card + '\n\n' + first
    && bOff.startsWith(whole + ' ' + rest + ':') && bOff.split(card).length === 2 && bOff.indexOf(card) > bOff.indexOf(first));
}

// ORDER CC7 (2026-12-09), cure F2 (BRAIND2_F2): A BOOK ALREADY LISTED ABOVE SHOWS ONLY ITS NEW PAGE. MEASURED (D\PROGRESS-CC7.txt, "CC7-F2
// cause"): the cards of one book in two sections' lists (option A) each named the book in full again -- 46 later cards of 46 carried the
// author line. On: the later card carries the book's title (app.jsx BookCard draws nothing without one), its new page, its passage and its
// link, and no author line; a list that would follow the list above with only a heading between leaves that book for the next list.
async function f2BookListedAbove() {
  const NC = await load('bw2-narration-context.js');
  assert.ok(NC.ruleF2On({}) && !NC.ruleF2On({ BRAIND2_F2: 'off' }), 'F2 is on by default, off by BRAIND2_F2=off');
  const spec = examples.deep, tools = makeRegistry(publicServices(spec));
  const search = await tools.execute('search_library', { query: spec.question });
  const p = await tools.execute('read_page', { handle: search.hits[0].handle });
  const q = await tools.execute('read_page', { handle: p.handle, direction: 'next' });
  const quote = (page, ref) => '\u0642\u0627\u0644 \u0627\u0644\u0643\u0627\u062a\u0628: \u00ab' + page.slice(0, -1) + '\u00bb [[' + ref + ']].';
  const second = '# \u0627\u0644\u0642\u0648\u0644 \u0627\u0644\u062b\u0627\u0646\u064a', third = '# \u0627\u0644\u0642\u0648\u0644 \u0627\u0644\u062b\u0627\u0644\u062b';
  // (a) two sections, one book: the second section's card shows only its new page
  const two = (env) => {
    const c = { ...context(tools.opened, tools.proofs), env: { BRAIND2_E1: 'on', ...env } }, d = new Set();
    const one = paragraphs.checkParagraph(quote(spec.pages[0], p.ref), c), head = paragraphs.checkSectionHeading(second, [q.ref], c), next = paragraphs.checkParagraph(quote(spec.pages[1], q.ref), c);
    assert.ok(one.ok && head.ok && next.ok, 'f2 fixture: ' + [one.reason, head.reason, next.reason].join(','));
    return { parts: [one, head, next].map(k => paragraphs.renderParagraph(k, c, d)), tail: paragraphs.flushSectionSources(c, d) };
  };
  const a = two({}), aOff = two({ BRAIND2_F2: 'off' });
  const author = (s) => /<book\b[^>]*\bauthor="/u.test(s);
  assert.ok(a.parts[1].includes('page="99001"') && author(a.parts[1]) === author(aOff.parts[1]), 'F2: the first list is as before');
  assert.ok(author(aOff.tail) && aOff.tail.includes('page="99002"'), 'f2 fixture: the book carries an author line');
  trace('F2 (a): the book listed above shows its new page under its title, with no author line; off: the whole card again',
    a.tail.includes('page="99002"') && !author(a.tail) && /<book\b[^>]*>[^<]+<\/book>/u.test(a.tail)
    && a.tail.replace(/\s+author="[^"]*"/u, '') === a.tail && aOff.tail.replace(/\s+author="[^"]*"/u, '') === a.tail);
  // (b) the edge: a section with no prose whose heading cites the book's next page -- its card waits for the next list
  const edge = (env) => {
    const c = { ...context(tools.opened, tools.proofs), env: { BRAIND2_E1: 'on', ...env } }, d = new Set();
    const ks = [paragraphs.checkParagraph(quote(spec.pages[0], p.ref), c), paragraphs.checkSectionHeading(second + ' [[' + q.ref + ']]', [q.ref], c),
      paragraphs.checkSectionHeading(third, [], c), paragraphs.checkParagraph(quote(spec.pages[0], p.ref).replace('[[', ' [[').replace(' [[', '[['), c)];
    assert.ok(ks.every(k => k.ok), 'f2 edge fixture: ' + ks.map(k => k.reason).join(','));
    return { parts: ks.map(k => paragraphs.renderParagraph(k, c, d)), tail: paragraphs.flushSectionSources(c, d) };
  };
  const b = edge({}), bOff = edge({ BRAIND2_F2: 'off' });
  trace('F2 (b): two cards of one book never stand side by side at a section\'s edge; off: they do',
    bOff.parts[2].startsWith('<book ') && bOff.parts[2].includes('page="99002"')
    && !b.parts[2].includes('<book ') && b.tail.includes('page="99002"') && !author(b.tail));
}

// ORDER CC7 (2026-12-09), cure F3 (BRAIND2_F3): AN OPENING THAT LEANS ON WHAT THE READER DOES NOT SEE, AND A CAUSE HEADING OVER NO
// CAUSE. MEASURED (D\PROGRESS-CC7.txt, "CC7-F3 cause"): the 11 D2 openings of the replays all open their section among the paragraphs
// shown, and no check read an opening against what stands above it. On: such a paragraph is asked again once (soft: kept when the repair
// gives nothing better), after the seam where one is due; the writer is told the rule. Off: as before. STAND-INS: the pages, the draft
// and the repair's reply are the guard's own (the repair's real answer is a model's, read in the owner's battery).
async function f3OpeningsAndHeadings() {
  const I = await load('researcher/instructions.js');
  const NC = await load('bw2-narration-context.js');
  const P = paragraphs;
  assert.ok(NC.ruleF3On({}) && !NC.ruleF3On({ BRAIND2_F3: 'off' }), 'F3 is on by default, off by BRAIND2_F3=off');
  const m = (t) => t + ' [[1]].';
  assert.deepEqual(P.f3OpeningLeans(m('\u0648\u0647\u0648 \u0645\u0627 \u0642\u0631\u0631\u0647 \u0627\u0644\u0634\u064a\u062e')), ['conj'], 'F3: the conjunction joined to the first word');
  assert.deepEqual(P.f3OpeningLeans(m('\u0623\u0646 \u064a\u0628\u0644\u063a \u0628\u0647 \u0627\u0644\u063a\u0636\u0628 \u0646\u0647\u0627\u064a\u062a\u0647')), ['comp'], 'F3: a complementizer first');
  assert.deepEqual(P.f3OpeningLeans(m('\u0647\u064a \u0627\u0644\u0631\u0648\u0627\u064a\u0629 \u0627\u0644\u062b\u0627\u0646\u064a\u0629 \u0639\u0646\u062f \u0627\u0644\u062d\u0646\u0641\u064a\u0629')), ['pron'], 'F3: a bare personal pronoun first');
  assert.deepEqual(P.f3OpeningLeans(m('\u0630\u0643\u0631\u062a \u0627\u0644\u0645\u0648\u0633\u0648\u0639\u0629 \u0642\u0628\u0644 \u0630\u0644\u0643 \u0631\u0648\u0627\u064a\u0629 \u062b\u0627\u0644\u062b\u0629')), ['ptr'], 'F3: a demonstrative standing alone in the first clause');
  assert.deepEqual(P.f3OpeningLeans(m('\u0630\u0647\u0628 \u0627\u0644\u0634\u0627\u0641\u0639\u064a\u0629 \u0625\u0644\u0649 \u0623\u0646\u0647 \u064a\u062c\u0632\u0626 \u0645\u0633\u062d \u0628\u0639\u0636 \u0627\u0644\u0631\u0623\u0633')), [], 'F3: a paragraph that names its subject stands on its own');
  assert.deepEqual(P.f3OpeningLeans(m('\u0647\u0630\u0627 \u0627\u0644\u0642\u0648\u0644 \u0642\u0648\u0644 \u0627\u0644\u062c\u0645\u0647\u0648\u0631')), [], 'F3: a demonstrative before a definite noun names what it points at');
  const causeHead = '## ' + '\u0645\u062f\u0627\u0631 \u0627\u0644\u062e\u0644\u0627\u0641';
  assert.ok(P.f3CauseHeadingUnheld(causeHead, m('\u0630\u0643\u0631 \u0627\u0628\u0646 \u062d\u062c\u0631 \u0623\u0646\u0647 \u0635\u062d \u0639\u0646 \u0627\u0628\u0646 \u0639\u0645\u0631 \u0627\u0644\u0627\u0643\u062a\u0641\u0627\u0621 \u0628\u0645\u0633\u062d \u0628\u0639\u0636 \u0627\u0644\u0631\u0623\u0633')), 'F3: a cause heading over a paragraph that states no cause');
  assert.ok(!P.f3CauseHeadingUnheld(causeHead, m('\u064a\u0639\u0648\u062f \u0627\u0644\u0627\u062e\u062a\u0644\u0627\u0641 \u0641\u064a \u0627\u0644\u0648\u0635\u0641 \u0625\u0644\u0649 \u0628\u0642\u0627\u0621 \u0627\u0644\u0639\u0644\u0627\u0645\u0629 \u0623\u0648 \u062a\u063a\u064a\u0631\u0647\u0627 \u0639\u0646\u062f \u0627\u0644\u0633\u0642\u064a.')) && !P.f3CauseHeadingUnheld(causeHead, I.E9_CAUSE_NOT_STATED), 'F3: a cause stated, or E9\'s absence sentence, holds the heading');
  assert.ok(!P.f3CauseHeadingUnheld('## ' + '\u0627\u0644\u0642\u0648\u0644 \u0627\u0644\u0623\u0648\u0644: \u0627\u0644\u0648\u0635\u0641 \u0628\u0627\u0644\u062d\u062f\u0648\u062f', m('\u0630\u0643\u0631 \u0627\u0628\u0646 \u062d\u062c\u0631 \u0623\u0646\u0647 \u0635\u062d \u0639\u0646 \u0627\u0628\u0646 \u0639\u0645\u0631 \u0627\u0644\u0627\u0643\u062a\u0641\u0627\u0621 \u0628\u0645\u0633\u062d \u0628\u0639\u0636 \u0627\u0644\u0631\u0623\u0633')), 'F3: a view heading is not a cause heading');
  // the connection pass: the paragraph that opens the second view on the conjunction, with and without an omitted paragraph before it
  const conn = '\u0648\u064a\u062c\u0628 \u0648\u0635\u0641 \u0645\u0648\u0636\u0639 \u0627\u0644\u063a\u0631\u0633 \u0628\u0639\u0644\u0627\u0645\u0629 \u062b\u0627\u0628\u062a\u0629 \u0644\u0623\u0646 \u0627\u0644\u0639\u0644\u0627\u0645\u0629 \u062a\u0638\u0647\u0631 \u0628\u062c\u0648\u0627\u0631 \u0627\u0644\u0641\u0633\u064a\u0644\u0629' + ' [[2]].';
  const head = '# ' + '\u0627\u0644\u0642\u0648\u0644 \u0627\u0644\u062b\u0627\u0646\u064a: \u0627\u0644\u0648\u0635\u0641 \u0628\u0627\u0644\u0639\u0644\u0627\u0645\u0629';
  const recs = (omitted, seamTried) => [
    { slotIndex: 0, raw: head, omitted: false, omittedKind: 'heading', parts: [{ kind: 'heading', text: head, refs: [] }] },
    ...(omitted ? [{ slotIndex: 1, raw: m('\u0630\u0643\u0631 \u0627\u0628\u0646 \u062d\u062c\u0631 \u0623\u0646\u0647 \u0635\u062d \u0639\u0646 \u0627\u0628\u0646 \u0639\u0645\u0631 \u0627\u0644\u0627\u0643\u062a\u0641\u0627\u0621 \u0628\u0645\u0633\u062d \u0628\u0639\u0636 \u0627\u0644\u0631\u0623\u0633'), omitted: true, omittedKind: 'body', parts: [], seamPending: !seamTried }] : []),
    { slotIndex: omitted ? 2 : 1, raw: conn, omitted: false, omittedKind: 'body', parts: [{ kind: 'body', text: conn, refs: [2] }] },
  ];
  const reasonOf = (rs, f3, drop = false) => { const c = P.connectCheckedParagraphs(rs, { dropDangling: drop, j1: true, f3, mode: 'scholar', opened: new Map() }); return { reason: c.danglingReasons.get(rs.at(-1).slotIndex) || '', text: (c.paragraphs || []).map((x) => x.text || x.p?.text || '').join('\n') }; };
  assert.equal(reasonOf(recs(false), true).reason, 'opens_on_absent', 'F3: the first paragraph under a heading that opens on the conjunction is asked again');
  assert.equal(reasonOf(recs(false), false).reason, '', 'F3 off: not asked (J1 does not know this opening)');
  assert.equal(reasonOf(recs(true, false), true).reason, '', 'F3: after an omitted paragraph it waits until the seam was tried');
  assert.equal(reasonOf(recs(true, true), true).reason, 'opens_on_absent', 'F3: after the seam it is asked again');
  const rewritten = recs(false).map((r) => (r.slotIndex === 1 ? { ...r, seamPending: true } : r));
  assert.equal(reasonOf(rewritten, true).reason, '', 'F3: a paragraph a repair rewrote waits for its own seam');
  assert.ok(reasonOf(recs(false), true, true).text.includes(conn.slice(0, 20)), 'F3: what the writer did not repair stays as it was (no strip)');
  const causeRecs = [{ slotIndex: 0, raw: causeHead, omitted: false, omittedKind: 'heading', parts: [{ kind: 'heading', text: causeHead, refs: [] }] },
    { slotIndex: 1, raw: m('\u0630\u0643\u0631 \u0627\u0628\u0646 \u062d\u062c\u0631 \u0623\u0646\u0647 \u0635\u062d \u0639\u0646 \u0627\u0628\u0646 \u0639\u0645\u0631 \u0627\u0644\u0627\u0643\u062a\u0641\u0627\u0621 \u0628\u0645\u0633\u062d \u0628\u0639\u0636 \u0627\u0644\u0631\u0623\u0633'), omitted: false, omittedKind: 'body', parts: [{ kind: 'body', text: m('\u0630\u0643\u0631 \u0627\u0628\u0646 \u062d\u062c\u0631 \u0623\u0646\u0647 \u0635\u062d \u0639\u0646 \u0627\u0628\u0646 \u0639\u0645\u0631 \u0627\u0644\u0627\u0643\u062a\u0641\u0627\u0621 \u0628\u0645\u0633\u062d \u0628\u0639\u0636 \u0627\u0644\u0631\u0623\u0633'), refs: [1] }] }];
  assert.equal(reasonOf(causeRecs, true).reason, 'heading_not_held', 'F3: the cause heading over no cause');
  // F3 never takes the one repair another rule asks for: the paragraph of a view that gives no evidence, opening on the conjunction,
  // is asked for its evidence (J2), as with F3 off
  const bare = '\u0648\u064a\u062c\u0628 \u0648\u0635\u0641 \u0645\u0648\u0636\u0639 \u0627\u0644\u063a\u0631\u0633 \u0628\u0639\u0644\u0627\u0645\u0629 \u062b\u0627\u0628\u062a\u0629' + ' [[2]].';
  const viewRecs = [{ slotIndex: 0, raw: '# ' + '\u0627\u0644\u0642\u0648\u0644 \u0627\u0644\u0623\u0648\u0644: \u0627\u0644\u0648\u0635\u0641 \u0628\u0627\u0644\u0639\u0644\u0627\u0645\u0629', omitted: false, omittedKind: 'heading', parts: [{ kind: 'heading', text: '# ' + '\u0627\u0644\u0642\u0648\u0644 \u0627\u0644\u0623\u0648\u0644: \u0627\u0644\u0648\u0635\u0641 \u0628\u0627\u0644\u0639\u0644\u0627\u0645\u0629', refs: [] }] },
    { slotIndex: 1, raw: bare, omitted: false, omittedKind: 'body', parts: [{ kind: 'body', text: bare, refs: [2] }] },
    { slotIndex: 2, raw: head, omitted: false, omittedKind: 'heading', parts: [{ kind: 'heading', text: head, refs: [] }] },
    { slotIndex: 3, raw: m('\u064a\u0635\u062d \u0648\u0635\u0641 \u0645\u0648\u0636\u0639 \u0627\u0644\u0641\u0633\u064a\u0644\u0629 \u0628\u062d\u062f\u064a \u0627\u0644\u0628\u0633\u062a\u0627\u0646 \u0644\u0623\u0646 \u0627\u0644\u062d\u062f\u0648\u062f \u0644\u0627 \u062a\u062a\u063a\u064a\u0631 \u0639\u0646\u062f \u0627\u0644\u0633\u0642\u064a'), omitted: false, omittedKind: 'body', parts: [{ kind: 'body', text: m('\u064a\u0635\u062d \u0648\u0635\u0641 \u0645\u0648\u0636\u0639 \u0627\u0644\u0641\u0633\u064a\u0644\u0629 \u0628\u062d\u062f\u064a \u0627\u0644\u0628\u0633\u062a\u0627\u0646 \u0644\u0623\u0646 \u0627\u0644\u062d\u062f\u0648\u062f \u0644\u0627 \u062a\u062a\u063a\u064a\u0631 \u0639\u0646\u062f \u0627\u0644\u0633\u0642\u064a'), refs: [1] }] }];
  const viewWhy = (f3) => P.connectCheckedParagraphs(viewRecs, { dropDangling: false, j1: true, j2: true, f3, mode: 'scholar', opened: new Map() }).danglingReasons.get(1);
  assert.ok(viewWhy(true) === 'view_missing_evidence' && viewWhy(false) === 'view_missing_evidence', 'F3: another rule asking for the same paragraph comes first (J2, the view\'s evidence)');
  const viewConn = (f3) => P.connectCheckedParagraphs(viewRecs, { dropDangling: false, j1: true, j2: true, f3, mode: 'scholar', opened: new Map() });
  assert.ok(viewConn(true).f3Also.get(1) === 'opens_on_absent' && viewConn(false).f3Also === undefined, 'F3: that paragraph\'s repair is to be told of its opening too');
  const vreq = (env, alsoF3) => I.repairRequest({ index: 1, question: 'q', paragraph: bare, before: '', after: '', reason: 'view_missing_evidence', sources: [], proofs: [], offer: false, stage: 2, env, ...(alsoF3 ? { alsoF3 } : {}) });
  assert.ok(vreq({}, 'opens_on_absent').includes(JSON.stringify(I.REPAIR_GUIDANCE.view_missing_evidence + '\n' + I.REPAIR_GUIDANCE.opens_on_absent).slice(1, -1))
    && vreq({ BRAIND2_F3: 'off' }, 'opens_on_absent') === vreq({ BRAIND2_F3: 'off' }) && vreq({}) === vreq({ BRAIND2_F3: 'off' }),
    'F3: the one repair carries the view\'s guidance and the opening\'s; off, or with nothing to join, the request is as before');
  const req = (env) => I.repairRequest({ index: 1, question: 'q', paragraph: conn, before: head, after: '', reason: 'opens_on_absent', sources: [], proofs: [], offer: false, stage: 2, env });
  assert.ok(req({}).startsWith(I.REPAIR_REQUEST) && req({}).includes('opens_on_absent') && req({ BRAIND2_F3: 'off' }).startsWith(I.NARROW_REPAIR_REQUEST), 'F3: the paragraph passed its checks; it is asked with the first repair\'s lead, not the narrow one');
  const onRule = I.researcherInstructions('scholar', '', '', '', {}), offRule = I.researcherInstructions('scholar', '', '', '', { BRAIND2_F3: 'off' });
  trace('F3: the writer is told that a section\'s first paragraph stands on its own and a heading names what its section says; off, the instructions are as before',
    onRule.includes(I.F3_WRITE_RULE) && I.researcherInstructions('deep', '', '', '', {}).includes(I.F3_WRITE_RULE) && onRule.replace('\n' + I.F3_WRITE_RULE, '') === offRule);
  // Driven scholar turns, on and off
  const spec = { ...examples.scholar, pages: ['\u064a\u0635\u062d \u0648\u0635\u0641 \u0645\u0648\u0636\u0639 \u0627\u0644\u0641\u0633\u064a\u0644\u0629 \u0628\u062d\u062f\u064a \u0627\u0644\u0628\u0633\u062a\u0627\u0646 \u0644\u0623\u0646 \u0627\u0644\u062d\u062f\u0648\u062f \u0644\u0627 \u062a\u062a\u063a\u064a\u0631 \u0639\u0646\u062f \u0627\u0644\u0633\u0642\u064a.', '\u064a\u062c\u0628 \u0648\u0635\u0641 \u0645\u0648\u0636\u0639 \u0627\u0644\u063a\u0631\u0633 \u0628\u0639\u0644\u0627\u0645\u0629 \u062b\u0627\u0628\u062a\u0629 \u0644\u0623\u0646 \u0627\u0644\u0639\u0644\u0627\u0645\u0629 \u062a\u0638\u0647\u0631 \u0628\u062c\u0648\u0627\u0631 \u0627\u0644\u0641\u0633\u064a\u0644\u0629.', '\u064a\u0639\u0648\u062f \u0627\u0644\u0627\u062e\u062a\u0644\u0627\u0641 \u0641\u064a \u0627\u0644\u0648\u0635\u0641 \u0625\u0644\u0649 \u0628\u0642\u0627\u0621 \u0627\u0644\u0639\u0644\u0627\u0645\u0629 \u0623\u0648 \u062a\u063a\u064a\u0631\u0647\u0627 \u0639\u0646\u062f \u0627\u0644\u0633\u0642\u064a.'] };
  const offer = tier.B2_SCHOLAR_OFFER_FORM + ' \u0628\u0633\u0637\u062a \u0644\u0643 \u0627\u0644\u0641\u0631\u0642 \u0628\u064a\u0646 \u0627\u0644\u0648\u0635\u0641\u064a\u0646.';
  const run = async (draft, fix, env) => {
    const asked = [];
    const stub = replies({ research: retrieveThenOpen, write: () => draft.join('\n\n'), repair: (_, call) => {
      const q = JSON.stringify(call.body.messages);
      const reason = ['opens_on_absent', 'heading_not_held'].find((r) => q.includes(r)) || '';
      asked.push(reason);
      return reason ? fix(reason) : '';
    } });
    const res = await drive({ mode: 'scholar', spec, services: publicServices(spec), provider: stub.provider, extraDeps: { extraEnv: env } });
    return { res, asked };
  };
  const D1 = ['# ' + '\u0627\u0644\u0642\u0648\u0644 \u0627\u0644\u0623\u0648\u0644: \u0627\u0644\u0648\u0635\u0641 \u0628\u0627\u0644\u062d\u062f\u0648\u062f', cite(spec.pages[0], 1), head, conn, offer];
  const fixed = cite(spec.pages[1], 2);
  const on = await run(D1, () => fixed, {}), kept = await run(D1, () => '', {}), off = await run(D1, () => fixed, { BRAIND2_F3: 'off' });
  trace('F3 driven: the paragraph that opens the second view on the conjunction is asked again and the reader reads it standing on its own; a repair that gives nothing keeps it as it was; off, it is not asked',
    on.res.oldWrites === 0 && on.asked.join() === 'opens_on_absent' && says(on.res.text, spec.pages[1]) && !on.res.text.includes('\u0648\u064a\u062c\u0628 \u0648\u0635\u0641 \u0645\u0648\u0636\u0639 \u0627\u0644\u063a\u0631\u0633 \u0628\u0639\u0644\u0627\u0645\u0629 \u062b\u0627\u0628\u062a\u0629 \u0644\u0623\u0646 \u0627\u0644\u0639\u0644\u0627\u0645\u0629 \u062a\u0638\u0647\u0631 \u0628\u062c\u0648\u0627\u0631 \u0627\u0644\u0641\u0633\u064a\u0644\u0629') && on.res.diagnostic.f3?.rewritten === 1
    && kept.res.oldWrites === 0 && kept.asked.join() === 'opens_on_absent' && kept.res.text.includes('\u0648\u064a\u062c\u0628 \u0648\u0635\u0641 \u0645\u0648\u0636\u0639 \u0627\u0644\u063a\u0631\u0633 \u0628\u0639\u0644\u0627\u0645\u0629 \u062b\u0627\u0628\u062a\u0629 \u0644\u0623\u0646 \u0627\u0644\u0639\u0644\u0627\u0645\u0629 \u062a\u0638\u0647\u0631 \u0628\u062c\u0648\u0627\u0631 \u0627\u0644\u0641\u0633\u064a\u0644\u0629') && kept.res.diagnostic.f3?.kept === 1
    && off.res.oldWrites === 0 && off.asked.length === 0 && off.res.text.includes('\u0648\u064a\u062c\u0628 \u0648\u0635\u0641 \u0645\u0648\u0636\u0639 \u0627\u0644\u063a\u0631\u0633 \u0628\u0639\u0644\u0627\u0645\u0629 \u062b\u0627\u0628\u062a\u0629 \u0644\u0623\u0646 \u0627\u0644\u0639\u0644\u0627\u0645\u0629 \u062a\u0638\u0647\u0631 \u0628\u062c\u0648\u0627\u0631 \u0627\u0644\u0641\u0633\u064a\u0644\u0629') && off.res.diagnostic.f3 === undefined);
  // the paragraph a repair rewrote, first under its heading, opening on 'that it': the seam step gives it no seam (it opens on no
  // connective) and marks it settled; it is read again and asked before it is released
  const COMP = '\u0623\u0646\u0647' + ' ' + spec.pages[1].replace(/[.]$/u, '') + ' [[2]].';
  const D3 = ['# ' + '\u0627\u0644\u0642\u0648\u0644 \u0627\u0644\u0623\u0648\u0644: \u0627\u0644\u0648\u0635\u0641 \u0628\u0627\u0644\u062d\u062f\u0648\u062f', cite(spec.pages[0], 1), head, cite(spec.bad, 77), offer];
  const runR = async (env) => {
    const asked = [];
    const stub = replies({ research: retrieveThenOpen, write: () => D3.join('\n\n'), repair: (_, call) => {
      const f3Ask = JSON.stringify(call.body.messages).includes('opens_on_absent');
      asked.push(f3Ask ? 'opens_on_absent' : 'first');
      return f3Ask ? fixed : COMP;
    } });
    const res = await drive({ mode: 'scholar', spec, services: publicServices(spec), provider: stub.provider, extraDeps: { extraEnv: env } });
    return { res, asked };
  };
  const r3 = await runR({}), r3off = await runR({ BRAIND2_F3: 'off' });
  trace('F3 driven: a paragraph a repair rewrote opens under its heading on <<that it>>; the seam step gives it no seam, and it is read again and asked before release; off, it goes out as the repair gave it',
    r3.res.oldWrites === 0 && r3.asked.at(-1) === 'opens_on_absent' && r3.asked.filter((x) => x === 'opens_on_absent').length === 1
    && says(r3.res.text, spec.pages[1]) && !r3.res.text.includes(COMP.slice(0, 12)) && r3.res.diagnostic.f3?.rewritten === 1
    && r3off.res.oldWrites === 0 && !r3off.asked.includes('opens_on_absent') && r3off.res.text.includes(COMP.slice(0, 12)) && r3off.res.diagnostic.f3 === undefined);
  // the view's paragraph with no evidence that opens on the conjunction: J2's one repair asks for the evidence and is told of the opening
  const DJ = ['# ' + '\u0627\u0644\u0642\u0648\u0644 \u0627\u0644\u0623\u0648\u0644: \u0627\u0644\u0648\u0635\u0641 \u0628\u0627\u0644\u0639\u0644\u0627\u0645\u0629', '\u0648\u064a\u062c\u0628 \u0648\u0635\u0641 \u0645\u0648\u0636\u0639 \u0627\u0644\u063a\u0631\u0633 \u0628\u0639\u0644\u0627\u0645\u0629 \u062b\u0627\u0628\u062a\u0629' + ' [[2]].', '# ' + '\u0627\u0644\u0642\u0648\u0644 \u0627\u0644\u062b\u0627\u0646\u064a: \u0627\u0644\u0648\u0635\u0641 \u0628\u0627\u0644\u062d\u062f\u0648\u062f', cite(spec.pages[0], 1), offer];
  const runJ = async (env) => {
    const told = [];
    const stub = replies({ research: retrieveThenOpen, write: () => DJ.join('\n\n'), repair: (_, call) => {
      const q = JSON.stringify(call.body.messages);
      told.push((q.includes('view_missing_evidence') ? 'J2' : 'other') + (q.includes(JSON.stringify(I.REPAIR_GUIDANCE.opens_on_absent).slice(1, 40)) ? '+F3' : ''));
      return '';
    } });
    const res = await drive({ mode: 'scholar', spec, services: publicServices(spec), provider: stub.provider, extraDeps: { extraEnv: env } });
    return { res, told };
  };
  const jOn = await runJ({}), jOff = await runJ({ BRAIND2_F3: 'off' });
  trace('F3 driven: the view\'s paragraph that gives no evidence and opens on the conjunction gets J2\'s one repair, told of its opening too, and no second call; off, J2\'s repair as before',
    jOn.res.oldWrites === 0 && jOn.told.includes('J2+F3') && !jOn.told.some((x) => x === 'J2') && jOn.told.length === jOff.told.length && jOn.res.diagnostic.f3?.joined === 1
    && jOff.res.oldWrites === 0 && jOff.told.includes('J2') && !jOff.told.some((x) => x.endsWith('+F3')) && jOff.res.diagnostic.f3 === undefined);
  const D2 = ['# ' + '\u0627\u0644\u0642\u0648\u0644 \u0627\u0644\u0623\u0648\u0644: \u0627\u0644\u0648\u0635\u0641 \u0628\u0627\u0644\u062d\u062f\u0648\u062f', cite(spec.pages[0], 1), head, cite(spec.pages[1], 2), causeHead, cite(spec.pages[0], 1), offer];
  const onC = await run(D2, () => cite(spec.pages[2], 3), {}), offC = await run(D2, () => cite(spec.pages[2], 3), { BRAIND2_F3: 'off' });
  const under = (t) => t.slice(t.indexOf('\u0645\u062f\u0627\u0631 \u0627\u0644\u062e\u0644\u0627\u0641'));
  trace('F3 driven: under the heading of the cause of the dispute the reader reads the cause from its page; off, the heading stands over a paragraph that states none',
    onC.res.oldWrites === 0 && onC.asked.join() === 'heading_not_held' && says(under(onC.res.text), spec.pages[2]) && onC.res.diagnostic.f3?.heading_not_held === 1
    && offC.res.oldWrites === 0 && offC.asked.length === 0 && !says(under(offC.res.text), spec.pages[2]) && says(under(offC.res.text), spec.pages[0]));
}

// ORDER CC7 (2026-12-09), cure F4 (BRAIND2_F4): THE BRIEF ANSWERS WHAT WAS ASKED. MEASURED (D\PROGRESS-CC7.txt, "CC7-F4 cause"):
// asked for the expiation of manslaughter (DG6-Q2), the brief answer added who owes it, the disputed conditions of its obligation and,
// on the preview, a line that no text was found on puberty and sanity -- points the reader never asked; the judge had no word for a
// passage on the matter that answers another question, so such rows were kept and given to the writer, one unit each. On: in the
// brief tier the judge lists such rows under "o" and they are not kept (as "x" rows are not); the brief writer is told to answer
// what was asked alone. Off: as before. STAND-INS: the rows, the judge's words and the writer's words are hand-written in DG6-Q2's
// shape (a school book that states the expiation, al-Mubdi' on who owes it, the encyclopedia on the disputed conditions).
async function f4BriefAnswersWhatWasAsked() {
  const NC = await load('bw2-narration-context.js');
  const BA = await load('brief-asked.js');
  assert.ok(NC.ruleF4On({}) && !NC.ruleF4On({ BRAIND2_F4: 'off' }), 'F4 is on by default, off by BRAIND2_F4=off');
  // 1. the judge's instructions: one line after the tier's, in the brief tier only, while on
  const OFF = { BRAIND2_F4: 'off' };
  for (const t of ['', 'brief', 'normal', 'chat']) {
    assert.equal(BW.bw2JudgeSystem({}, t), BW.bw2JudgeSystem(OFF, t) + '\n' + BA.BW2_JUDGE_F4_SYSTEM, 'F4: the brief tier (' + (t || 'unnamed') + ') is asked for "o", after the others');
  }
  for (const t of ['deep', 'scholar']) assert.equal(BW.bw2JudgeSystem({}, t), BW.bw2JudgeSystem(OFF, t), 'F4: the ' + t + ' tier is not asked');
  assert.equal(BW.bw2JudgeSystem({}), BW.bw2JudgeSystem(OFF), 'F4: no tier named, no line');
  assert.ok(!BA.BW2_JUDGE_F4_SYSTEM.includes('TIER: ') && BA.BW2_JUDGE_F4_SYSTEM.includes('"o"'), 'F4: its line names the key and is no tier line');
  // 2. the reply: "o" is read only when written, and only of kept candidates
  assert.deepEqual(BW.parseDecisions('{"d":{"1":1,"2":1,"3":0}}', 3), { keep: [1, 2], missing: [], direct: [] }, 'F4: a reply without "o" parses as before');
  assert.deepEqual(BW.parseDecisions('{"d":{"1":1,"2":1,"3":0},"o":[2,3]}', 3).other, [2], 'F4: "o" names kept candidates only');
  assert.deepEqual(BW.parseDecisions('{"d":{"1":1},"o":[]}', 1).other, [], 'F4: an empty "o" is a word written');
  assert.equal(BW.parseDecisions('{"d":{"1":1},"o":{"1":1}}', 1).other, undefined, 'F4: "o" that is not a list is no word');
  // 3. the judge: a listed row is not kept in the brief tier; a fatwa marked as the reader's own question never is turned away
  const rows = [1, 2, 3].map((i) => ({ kind: i === 3 ? 'fatwa' : 'lib_book', title: 'F4-ROW-' + i, text: 'F4 text ' + i, id: 'f4-' + i }));
  const say = async () => '{"d":{"1":1,"2":1,"3":2},"q":{"3":"same"},"o":[2,3]}';
  const judged = async (tier, env) => BW.judgeBw2({ question: 'q', rows, ask: say, env, tier });
  const everyRowOther = async env => BW.judgeBw2({ question:'q', rows, tier:'brief', env,
    ask:async () => '{"d":{"1":1,"2":1,"3":1},"m":{"2":"x"},"o":[1,2,3]}' });
  assert.deepEqual((await everyRowOther({})).kept.map(r => r.id), ['f4-1','f4-3'], 'S16 restores P1A-kept rows only');
  assert.deepEqual((await everyRowOther({BRAIND2_S16:'off'})).kept, [], 'S16 off retains the empty F4 result');
  const protectedRow = await BW.judgeBw2({ question:'q', rows, tier:'brief', env:{},
    ask:async () => '{"d":{"1":1,"2":1,"3":2},"q":{"3":"same"},"o":[1,2,3]}' });
  assert.deepEqual(protectedRow.kept.map(r => r.id), ['f4-1','f4-2','f4-3'], 'An all-o vote restores its entire P1A set even when one fatwa was protected');
  const on = await judged('brief', {});
  assert.deepEqual(on.kept.map((r) => r.id), ['f4-1', 'f4-3'], 'F4: the row on another question is not kept; the same-question fatwa stays');
  assert.deepEqual(on.anotherQuestion.map((r) => r.id), ['f4-2'], 'F4: the row turned away is named');
  for (const [tier, env] of [['brief', OFF], ['deep', {}], ['scholar', {}]]) {
    const r = await judged(tier, env);
    assert.ok(r.kept.length === 3 && r.anotherQuestion === undefined, 'F4: ' + tier + ' ' + JSON.stringify(env) + ' keeps what the judge kept');
  }
  const budget = async (tier, env) => { let max = 0; await BW.judgeBw2({ question: 'q', rows, env, tier, ask: async (c) => { max = c.maxTokens; return '{"d":{"1":1}}'; } }); return max; };
  assert.equal(await budget('brief', {}), await budget('brief', OFF) + 3 * BA.BW2_JUDGE_F4_TOKENS, 'F4: the same call, with room for the word on every candidate');
  assert.equal(await budget('deep', {}), await budget('deep', OFF), 'F4: no room added in another tier');
  // 4. through the turn (brief, the reading asks the ruling with no limit, the ladder's slice on)
  const Q = '\u0645\u0627 \u0643\u0641\u0627\u0631\u0629 \u0627\u0644\u0642\u062a\u0644 \u0627\u0644\u062e\u0637\u0623\u061f';
  const bookRow = (idx, title, bookId, text) => ({
    kind: 'lib_book', subjectId: bookId, bookId, recordId: bookId + ':p:1:' + idx, bookTitle: title, title: title + ' . ' + idx, author: '\u0645\u0624\u0644\u0641',
    publisher: '\u0645\u0624\u0644\u0641', locatorSpan: { volume: '1', pageStart: String(idx), pageEnd: String(idx), numbering: 'print' }, text, fullText: text,
  });
  const lib = [bookRow(126, '\u0627\u0644\u0641\u0642\u0647 \u0627\u0644\u0645\u0646\u0647\u062c\u064a', 'FC-003702', '\u0643\u0641\u0627\u0631\u0629 \u0627\u0644\u0642\u062a\u0644 \u0627\u0644\u062e\u0637\u0623 \u0639\u062a\u0642 \u0631\u0642\u0628\u0629 \u0645\u0624\u0645\u0646\u0629\u060c \u0641\u0625\u0646 \u0644\u0645 \u064a\u062c\u062f \u0641\u0635\u064a\u0627\u0645 \u0634\u0647\u0631\u064a\u0646 \u0645\u062a\u062a\u0627\u0628\u0639\u064a\u0646.'), bookRow(350, '\u0627\u0644\u0645\u0628\u062f\u0639 \u0641\u064a \u0634\u0631\u062d \u0627\u0644\u0645\u0642\u0646\u0639', 'FC-F4-GUARD', '\u0648\u062a\u062c\u0628 \u0627\u0644\u0643\u0641\u0627\u0631\u0629 \u0639\u0644\u0649 \u0627\u0644\u0642\u0627\u062a\u0644 \u0641\u064a \u0645\u0627\u0644\u0647\u060c \u0648\u0644\u0627 \u062a\u062c\u0628 \u0639\u0644\u0649 \u0627\u0644\u0639\u0627\u0642\u0644\u0629.'), bookRow(98, '\u0627\u0644\u0645\u0648\u0633\u0648\u0639\u0629 \u0627\u0644\u0641\u0642\u0647\u064a\u0629 \u0627\u0644\u0643\u0648\u064a\u062a\u064a\u0629', 'FC-003910', '\u0627\u062e\u062a\u0644\u0641 \u0627\u0644\u0641\u0642\u0647\u0627\u0621 \u0641\u064a \u0634\u0631\u0648\u0637 \u0648\u062c\u0648\u0628 \u0643\u0641\u0627\u0631\u0629 \u0627\u0644\u0642\u062a\u0644\u060c \u0648\u064a\u0634\u062a\u0631\u0637 \u0641\u064a \u0643\u0641\u0627\u0631\u0629 \u0627\u0644\u0638\u0647\u0627\u0631 \u0627\u0644\u0628\u0644\u0648\u063a \u0648\u0627\u0644\u0639\u0642\u0644.')];
  const marks = ['\u0631\u0642\u0628\u0629 \u0645\u0624\u0645\u0646\u0629', '\u0627\u0644\u0639\u0627\u0642\u0644\u0629', '\u0643\u0641\u0627\u0631\u0629 \u0627\u0644\u0638\u0647\u0627\u0631'];
  const run = async (env) => {
    const frames = [];
    const resp = { armEarlyRelease() { return true; }, end() {}, write(chunk) { frames.push(String(chunk)); return true; } };
    const wire = BW.createBw2Wire(resp);
    const bodies = [];
    const gathered = {
      results: { fatwa: [], encyclopedia: [], library: lib, lessons: [] },
      report: Object.fromEntries(BW.BW2_SOURCES.map((k) => [k, { ms: 1, hits: k === 'library' ? lib.length : 0, timedOut: false }])),
      libraryQuery: Q, encyclopediaCold: false, chapter: null, asked: { fatwa: true, library: true, lessons: [] }, parts: [{ text: Q, rows: [] }],
    };
    const reading = { question: Q, own: Q, retrieval: Q, mark: 'general', parts: [{ kind: 'ruling', asks: 'ruling', title: '', text: Q, matter: '\u0643\u0641\u0627\u0631\u0629 \u0627\u0644\u0642\u062a\u0644 \u0627\u0644\u062e\u0637\u0623', limits: [] }] };
    const out = await BW.runBw2Turn({
      question: Q, messages: [{ role: 'user', content: Q }], mode: 'brief', band: 'adult', language: 'ar', usePremium: false,
      model: 'fixture-brief-writer', system: 'fixture', providerUrl: 'https://offline.invalid', maxTokens: 1024, headers: {},
      libFlagValue: 'on', libToken: 'offline', lessonsToken: '', takhrijWired: false, cards: wireCards, wire, runtime: 'STORED_FIQH',
      continueWhenNotCovered: true, reading,
      pregather: { question: Q, runtime: 'STORED_FIQH', gathered: Promise.resolve(gathered), preTakhrij: null, events: [], startedAt: Date.now(),
        key: BW.bw2GatherKey(Q, reading.parts), cancel() {}, cancelGather() {}, cancelTakhrij() {} },
      env,
      deps: {
        now: Date.now, fetchImpl: noNetwork,
        // the judge keeps all three as on the matter ("w") and names the two that answer another question
        ask: async (call) => {
          const blocks = String(call.user || '').split(/\n(?=\[\d+\] )/u);
          const num = (k) => { const b = blocks.find((x) => x.includes(marks[k])); return b ? Number(/^\[(\d+)\]/u.exec(b)[1]) : 0; };
          const n = [num(0), num(1), num(2)];
          return JSON.stringify({ d: { [n[0]]: 1, [n[1]]: 1, [n[2]]: 1 }, m: { [n[0]]: 'w', [n[1]]: 'w', [n[2]]: 'w' }, o: [n[1], n[2]] });
        },
        // the writer writes one paragraph from each row it is given (DG6-Q2's writer did), and from the conditions row the line
        // that no text was found on a point it raised itself (the preview's answer 4)
        callWriter: async (c) => {
          const msg = JSON.stringify(c.body.messages);
          bodies.push(msg);
          const refOf = (k) => { const m = new RegExp('\\[\\[(\\d+)\\]\\][^\\[]*' + marks[k], 'u').exec(msg); return m ? m[1] : ''; };
          const parts = [];
          if (refOf(0)) parts.push('\u0643\u0641\u0627\u0631\u0629 \u0627\u0644\u0642\u062a\u0644 \u0627\u0644\u062e\u0637\u0623 \u0639\u062a\u0642 \u0631\u0642\u0628\u0629 \u0645\u0624\u0645\u0646\u0629\u060c \u0641\u0625\u0646 \u0644\u0645 \u064a\u062c\u062f \u0641\u0635\u064a\u0627\u0645 \u0634\u0647\u0631\u064a\u0646 \u0645\u062a\u062a\u0627\u0628\u0639\u064a\u0646' + ' [[' + refOf(0) + ']].');
          if (refOf(1)) parts.push('\u0648\u062a\u062c\u0628 \u0627\u0644\u0643\u0641\u0627\u0631\u0629 \u0639\u0644\u0649 \u0627\u0644\u0642\u0627\u062a\u0644 \u0641\u064a \u0645\u0627\u0644\u0647' + ' [[' + refOf(1) + ']].');
          if (refOf(2)) parts.push('\u0648\u0627\u062e\u062a\u0644\u0641 \u0627\u0644\u0641\u0642\u0647\u0627\u0621 \u0641\u064a \u0634\u0631\u0648\u0637 \u0648\u062c\u0648\u0628\u0647\u0627' + ' [[' + refOf(2) + ']].', '\u0644\u0645 \u0623\u0642\u0641 \u0639\u0644\u0649 \u0646\u0635 \u0641\u064a \u0627\u0634\u062a\u0631\u0627\u0637 \u0627\u0644\u0628\u0644\u0648\u063a \u0648\u0627\u0644\u0639\u0642\u0644 \u0641\u064a \u0643\u0641\u0627\u0631\u0629 \u0627\u0644\u0642\u062a\u0644.');
          c.onText(parts.length ? parts.join('\n\n') : '@@EZIK_NOT_COVERED@@');
          return { content: [], stop_reason: 'end_turn', usage: { input_tokens: 10, output_tokens: 10 } };
        },
      },
    });
    return { out, sent: String(wire.sent || ''), body: bodies.join('\n'), writerCalls: bodies.length };
  };
  const turnOn = await run({});
  const turnOff = await run(OFF);
  const has = (s, t) => says(s, t);
  assert.ok(has(turnOff.sent, '\u0648\u062a\u062c\u0628 \u0627\u0644\u0643\u0641\u0627\u0631\u0629 \u0639\u0644\u0649 \u0627\u0644\u0642\u0627\u062a\u0644 \u0641\u064a \u0645\u0627\u0644\u0647') && has(turnOff.sent, '\u0648\u0627\u062e\u062a\u0644\u0641 \u0627\u0644\u0641\u0642\u0647\u0627\u0621 \u0641\u064a \u0634\u0631\u0648\u0637 \u0648\u062c\u0648\u0628\u0647\u0627') && has(turnOff.sent, '\u0644\u0645 \u0623\u0642\u0641 \u0639\u0644\u0649 \u0646\u0635 \u0641\u064a \u0627\u0634\u062a\u0631\u0627\u0637 \u0627\u0644\u0628\u0644\u0648\u063a \u0648\u0627\u0644\u0639\u0642\u0644 \u0641\u064a \u0643\u0641\u0627\u0631\u0629 \u0627\u0644\u0642\u062a\u0644.'), 'F4 off: the fixture reaches the fault -- who owes it, the disputed conditions and the line that no text was found on puberty and sanity reach the reader of a question on the expiation');
  assert.ok(!turnOff.body.includes(JSON.stringify(BA.F4_WRITER_RULE).slice(1, -1)), 'F4 off: the brief writer is not told the line');
  assert.equal(turnOff.out.telemetry.judgeAnotherQuestion, undefined, 'F4 off: nothing is counted');
  assert.ok(has(turnOn.sent, '\u0643\u0641\u0627\u0631\u0629 \u0627\u0644\u0642\u062a\u0644 \u0627\u0644\u062e\u0637\u0623 \u0639\u062a\u0642 \u0631\u0642\u0628\u0629 \u0645\u0624\u0645\u0646\u0629\u060c \u0641\u0625\u0646 \u0644\u0645 \u064a\u062c\u062f \u0641\u0635\u064a\u0627\u0645 \u0634\u0647\u0631\u064a\u0646 \u0645\u062a\u062a\u0627\u0628\u0639\u064a\u0646'), 'F4: the expiation reaches the reader');
  assert.ok(!has(turnOn.sent, '\u0648\u062a\u062c\u0628 \u0627\u0644\u0643\u0641\u0627\u0631\u0629 \u0639\u0644\u0649 \u0627\u0644\u0642\u0627\u062a\u0644 \u0641\u064a \u0645\u0627\u0644\u0647') && !has(turnOn.sent, '\u0648\u0627\u062e\u062a\u0644\u0641 \u0627\u0644\u0641\u0642\u0647\u0627\u0621 \u0641\u064a \u0634\u0631\u0648\u0637 \u0648\u062c\u0648\u0628\u0647\u0627') && !has(turnOn.sent, '\u0644\u0645 \u0623\u0642\u0641 \u0639\u0644\u0649 \u0646\u0635 \u0641\u064a \u0627\u0634\u062a\u0631\u0627\u0637 \u0627\u0644\u0628\u0644\u0648\u063a \u0648\u0627\u0644\u0639\u0642\u0644 \u0641\u064a \u0643\u0641\u0627\u0631\u0629 \u0627\u0644\u0642\u062a\u0644.'), 'F4: who owes it, the disputed conditions and the line on an unasked point do not');
  assert.ok(!has(turnOn.body, '\u0648\u062a\u062c\u0628 \u0627\u0644\u0643\u0641\u0627\u0631\u0629 \u0639\u0644\u0649 \u0627\u0644\u0642\u0627\u062a\u0644 \u0641\u064a \u0645\u0627\u0644\u0647\u060c \u0648\u0644\u0627 \u062a\u062c\u0628 \u0639\u0644\u0649 \u0627\u0644\u0639\u0627\u0642\u0644\u0629.') && !has(turnOn.body, '\u0627\u062e\u062a\u0644\u0641 \u0627\u0644\u0641\u0642\u0647\u0627\u0621 \u0641\u064a \u0634\u0631\u0648\u0637 \u0648\u062c\u0648\u0628 \u0643\u0641\u0627\u0631\u0629 \u0627\u0644\u0642\u062a\u0644\u060c \u0648\u064a\u0634\u062a\u0631\u0637 \u0641\u064a \u0643\u0641\u0627\u0631\u0629 \u0627\u0644\u0638\u0647\u0627\u0631 \u0627\u0644\u0628\u0644\u0648\u063a \u0648\u0627\u0644\u0639\u0642\u0644.') && has(turnOn.body, '\u0643\u0641\u0627\u0631\u0629 \u0627\u0644\u0642\u062a\u0644 \u0627\u0644\u062e\u0637\u0623 \u0639\u062a\u0642 \u0631\u0642\u0628\u0629 \u0645\u0624\u0645\u0646\u0629\u060c \u0641\u0625\u0646 \u0644\u0645 \u064a\u062c\u062f \u0641\u0635\u064a\u0627\u0645 \u0634\u0647\u0631\u064a\u0646 \u0645\u062a\u062a\u0627\u0628\u0639\u064a\u0646.'), 'F4: the writer is given the asked row alone');
  assert.ok(turnOn.body.includes(JSON.stringify(BA.F4_WRITER_RULE).slice(1, -1)), 'F4: the brief writer is told to answer what was asked alone');
  assert.ok(turnOn.out.telemetry.judgeAnotherQuestion === 2 && turnOn.out.telemetry.judgeKept === 1 && turnOn.writerCalls === 1, 'F4: two rows turned away, one kept, one writer call: ' + JSON.stringify([turnOn.out.telemetry.judgeAnotherQuestion, turnOn.out.telemetry.judgeKept, turnOn.writerCalls]));
  trace('F4 the brief answers what was asked: the judge names rows on another question in the brief tier, they are not kept or given to the writer, the writer answers what was asked alone (on/off)', true);
}

// ORDER CC7 (2026-12-09), cure F5 (BRAIND2_F5): THE LIST OF CARDS CLOSES THE BRIEF ANSWER. The turn's own lines -- here the completion
// ledger's line for a school the question asked and the answer did not name -- stand above the list; with BRAIND2_F5=off they stand
// under it, byte for byte as before. The lines are decided on the text sent with the list where it stood before the cure
// (lib/brief-list.js f5WireView): in the first fixture the second card's author is the Hanbali school's imam, so in either setting no
// line is written for that school (read off the wire alone, the list still held, the ledger would write one). In the scholar tier R2C's
// offer stays the last line, under the list. A school's passage under its own lead (rule A2) waits under the list, so the lead stands
// over its own card alone.
async function f5ListClosesTheAnswer() {
  const NC = await load('bw2-narration-context.js');
  const BL = await load('brief-list.js');
  const LG = await load('completion-ledger.js');
  const MB = await load('madhhab-books.js');
  const B1 = await load('braind-b1.js');
  assert.ok(NC.ruleF5On({}) && !NC.ruleF5On({ BRAIND2_F5: 'off' }), 'F5 is on by default, off by BRAIND2_F5=off');
  // 1. the view of the wire
  const real = { sent: 'AB', opened: false, write(x) { this.sent += x; return true; }, replace(t) { this.sent = t; this.replaced = (this.replaced || 0) + 1; return true; } };
  const held = [];
  let dropped = 0;
  const view = BL.f5WireView(real, held, () => ({ dropList() { dropped += 1; } }));
  assert.ok(view.sent === 'AB' && view.opened === false, 'F5 view: with nothing held the wire reads as it is');
  held.push({ at: 1, piece: 'X' }, { at: 2, piece: 'Y' });
  assert.ok(view.sent === 'AXBY' && view.opened === true && real.sent === 'AB', 'F5 view: each held list reads where it would have stood; the wire is untouched');
  assert.ok(view.write('C') && real.sent === 'ABC' && view.sent === 'AXBYC', 'F5 view: a write goes to the wire');
  view.replace('Z');
  assert.ok(real.sent === 'Z' && view.sent === 'Z' && held.length === 0 && dropped === 1 && real.replaced === 1, 'F5 view: a replace drops the held list (the replace wiped it before)');
  // 2. through the turn: the question asks the four schools; the first page names two
  const Q = '\u0645\u0627 \u062d\u0643\u0645 \u0627\u0644\u0645\u0633\u062d \u0639\u0644\u0649 \u0627\u0644\u062c\u0648\u0631\u0628\u064a\u0646 \u0639\u0646\u062f \u0627\u0644\u0645\u0630\u0627\u0647\u0628 \u0627\u0644\u0623\u0631\u0628\u0639\u0629\u061f';
  const P1 = '\u0630\u0647\u0628 \u0627\u0644\u062d\u0646\u0641\u064a\u0629 \u0648\u0627\u0644\u0634\u0627\u0641\u0639\u064a\u0629 \u0625\u0644\u0649 \u062c\u0648\u0627\u0632 \u0627\u0644\u0645\u0633\u062d \u0639\u0644\u0649 \u0627\u0644\u062c\u0648\u0631\u0628\u064a\u0646 \u0625\u0630\u0627 \u0643\u0627\u0646\u0627 \u062b\u062e\u064a\u0646\u064a\u0646';
  const P2 = '\u064a\u062c\u0648\u0632 \u0627\u0644\u0645\u0633\u062d \u0639\u0644\u0649 \u0627\u0644\u062c\u0648\u0631\u0628\u064a\u0646 \u0625\u0630\u0627 \u0643\u0627\u0646\u0627 \u0635\u0641\u064a\u0642\u064a\u0646 \u0644\u0627 \u064a\u0634\u0641\u0627\u0646';
  const P3 = '\u0648\u064a\u062c\u0648\u0632 \u0627\u0644\u0645\u0633\u062d \u0639\u0644\u0649 \u0627\u0644\u062c\u0648\u0631\u0628\u064a\u0646 \u0625\u0630\u0627 \u0643\u0627\u0646\u0627 \u0645\u062c\u0644\u064a\u062f\u064a\u0646';
  const OFFER = '\u0648\u0625\u0646 \u0634\u0626\u062a \u0632\u062f\u062a\u0643 \u0628\u064a\u0627\u0646 \u0623\u062f\u0644\u0629 \u0643\u0644 \u0642\u0648\u0644.'; // R2C's form (lib/braind-b2.js B2_SCHOLAR_OFFER_FORM), the scholar writer's last line
  const marks = ['\u062b\u062e\u064a\u0646\u064a\u0646', '\u0635\u0641\u064a\u0642\u064a\u0646', '\u0645\u062c\u0644\u064a\u062f\u064a\u0646'];
  const bookRow = (idx, title, bookId, text, author) => ({
    kind: 'lib_book', subjectId: bookId, bookId, recordId: bookId + ':p:1:' + idx, bookTitle: title, title: title + ' . ' + idx, author,
    publisher: author, locatorSpan: { volume: '1', pageStart: String(idx), pageEnd: String(idx), numbering: 'print' }, text, fullText: text,
  });
  const comparative = bookRow(40, '\u0627\u0644\u0641\u0642\u0647 \u0639\u0644\u0649 \u0627\u0644\u0645\u0630\u0627\u0647\u0628 \u0627\u0644\u0623\u0631\u0628\u0639\u0629', 'FC-F5-A', P1 + '.', '\u0645\u0621\u0644\u0641');
  // (a) the second page's author is the Hanbali imam; (b) a plain author, and a third page kept from a Maliki book the writer leaves
  const rowsA = [comparative, bookRow(77, '\u0645\u0646\u0627\u0631 \u0627\u0644\u0633\u0628\u064a\u0644', 'FC-F5-B', P2 + '.', '\u0623\u062d\u0645\u062f \u0628\u0646 \u062d\u0646\u0628\u0644')];
  const rowsB = [comparative, bookRow(77, '\u0645\u0646\u0627\u0631 \u0627\u0644\u0633\u0628\u064a\u0644', 'FC-F5-B', P2 + '.', '\u0645\u0621\u0644\u0641'),
    bookRow(314, '\u0627\u0644\u0634\u0631\u062d \u0627\u0644\u0643\u0628\u064a\u0631 \u0644\u0644\u0634\u064a\u062e \u0627\u0644\u062f\u0631\u062f\u064a\u0631 \u0648\u062d\u0627\u0634\u064a\u0629 \u0627\u0644\u062f\u0633\u0648\u0642\u064a', 'FC-003623', P3 + '.', '\u0645\u062d\u0645\u062f \u0628\u0646 \u0623\u062d\u0645\u062f \u0627\u0644\u062f\u0633\u0648\u0642\u064a')];
  const run = async (env, mode = 'brief', lib = rowsA) => {
    const frames = [];
    const resp = { armEarlyRelease() { return true; }, end() {}, write(chunk) { frames.push(String(chunk)); return true; } };
    const wire = BW.createBw2Wire(resp);
    const gathered = {
      results: { fatwa: [], encyclopedia: [], library: lib, lessons: [] },
      report: Object.fromEntries(BW.BW2_SOURCES.map((k) => [k, { ms: 1, hits: k === 'library' ? lib.length : 0, timedOut: false }])),
      libraryQuery: Q, encyclopediaCold: false, chapter: null, asked: { fatwa: true, library: true, lessons: [] }, parts: [{ text: Q, rows: [] }],
    };
    const reading = { question: Q, own: Q, retrieval: Q, mark: 'general', parts: [{ kind: 'ruling', asks: 'ruling', title: '', text: Q, matter: '\u0627\u0644\u0645\u0633\u062d \u0639\u0644\u0649 \u0627\u0644\u062c\u0648\u0631\u0628\u064a\u0646', limits: [] }] };
    const out = await BW.runBw2Turn({
      question: Q, messages: [{ role: 'user', content: Q }], mode, band: 'adult', language: 'ar', usePremium: false,
      model: 'fixture-brief-writer', system: 'fixture', providerUrl: 'https://offline.invalid', maxTokens: 1024, headers: {},
      libFlagValue: 'on', libToken: 'offline', lessonsToken: '', takhrijWired: false, cards: wireCards, wire, runtime: 'STORED_FIQH',
      continueWhenNotCovered: true, reading,
      pregather: { question: Q, runtime: 'STORED_FIQH', gathered: Promise.resolve(gathered), preTakhrij: null, events: [], startedAt: Date.now(),
        key: BW.bw2GatherKey(Q, reading.parts), cancel() {}, cancelGather() {}, cancelTakhrij() {} },
      env: { BRAIND2_E1: 'on', ...env },
      deps: {
        now: Date.now, fetchImpl: noNetwork,
        // the judge keeps every page as on the matter
        ask: async (call) => {
          const blocks = String(call.user || '').split(/\n(?=\[\d+\] )/u);
          const nums = marks.map((mark) => { const hit = blocks.find((x) => x.includes(mark)); return hit ? Number(/^\[(\d+)\]/u.exec(hit)[1]) : 0; }).filter(Boolean);
          return JSON.stringify({ d: Object.fromEntries(nums.map((n) => [n, 1])), m: Object.fromEntries(nums.map((n) => [n, 'w'])) });
        },
        // the writer writes from the first two pages only
        callWriter: async (c) => {
          const msg = JSON.stringify(c.body.messages);
          const refOf = (k) => { const m = new RegExp('\\[\\[(\\d+)\\]\\][^\\[]*' + marks[k], 'u').exec(msg); return m ? m[1] : ''; };
          const parts = [];
          if (refOf(0)) parts.push(P1 + ' [[' + refOf(0) + ']].');
          if (refOf(1)) parts.push(P2 + ' [[' + refOf(1) + ']].');
          if (mode === 'scholar' && parts.length) parts.push(OFFER);
          c.onText(parts.length ? parts.join('\n\n') : '@@EZIK_NOT_COVERED@@');
          return { content: [], stop_reason: 'end_turn', usage: { input_tokens: 10, output_tokens: 10 } };
        },
      },
    });
    return { out, sent: String(wire.sent || ''), frames: frames.join('') };
  };
  const label = (key) => MB.MADHHAB_BOOKS_PRIMARY.find((m) => m.key === key).label;
  const maliki = LG.ledgerSchoolSentence(label('maliki'));
  const hanbali = LG.ledgerSchoolSentence(label('hanbali'));
  const cardsOf = (s) => s.match(/<(book|source)\b[\s\S]*?<\/\1>/gu) || [];
  // (a) brief, before the cure (off): the units, the list, the ledger's line
  const on = await run({});
  const off = await run({ BRAIND2_F5: 'off' });
  const listAt = off.sent.indexOf('\n<book ');
  const lineAt = off.sent.lastIndexOf('\n\n');
  assert.ok(listAt > 0 && lineAt > listAt && cardsOf(off.sent).length === 2, 'F5 off: the list stands above the turn\'s line, as before');
  const units = off.sent.slice(0, listAt), list = off.sent.slice(listAt + 1, lineAt), line = off.sent.slice(lineAt + 2);
  assert.ok(list === cardsOf(off.sent).join('\n') && line === maliki && says(units, P1) && says(units, P2), 'F5 off: two units, two cards, one line: the school named nowhere');
  assert.ok(!says(off.sent, hanbali), 'F5 off: no line for the school whose imam the second card names');
  // with the cure: the same bytes, the list last, the line decided as before
  assert.equal(on.sent, units + '\n\n' + line + '\n' + list, 'F5: the turn\'s line stands above the list and the list closes the answer; no other byte moves');
  assert.ok(!says(on.sent, hanbali) && cardsOf(on.sent).length === 2, 'F5: the line is decided on the text with the list, as before');
  const lineFrame = on.frames.indexOf(JSON.stringify(maliki).slice(1, 12));
  assert.ok(lineFrame >= 0 && on.frames.indexOf('<book ') > lineFrame, 'F5: on the wire the cards go out after the line');
  // 3. the scholar tier, where runBw2Turn serves it: R2C's offer stays the answer's last line, under the list
  const sOn = await run({}, 'scholar');
  const sOff = await run({ BRAIND2_F5: 'off' }, 'scholar');
  const sList = cardsOf(sOff.sent).join('\n');
  assert.ok(sList && sOff.sent.endsWith(sList + '\n\n' + maliki + '\n\n' + OFFER), 'F5 off (scholar): the list, the line, then the offer, as before');
  assert.ok(sOn.sent.endsWith(maliki + '\n' + sList + '\n\n' + OFFER) && sOn.sent.length === sOff.sent.length, 'F5 (scholar): the line, the list, then the offer -- R2C\'s offer alone stands under the list');
  // 4. rule A2's school passage (the Maliki book kept, the writer leaving it): before the cure the list, the passage under its lead,
  // then the Hanbali line; with the cure the line, the list, then the passage -- its lead over its own card alone
  const pOn = await run({ BRAIND_A2: 'on' }, 'brief', rowsB);
  const pOff = await run({ BRAIND_A2: 'on', BRAIND2_F5: 'off' }, 'brief', rowsB);
  const lead = B1.schoolPassageLead(label('maliki'));
  const pCards = cardsOf(pOff.sent);
  assert.ok(pCards.length === 3 && pOff.sent.endsWith(pCards[0] + '\n' + pCards[1] + '\n\n' + lead + '\n' + pCards[2] + '\n\n' + hanbali), 'F5 off (passage): the list, the passage under its lead, then the line, as before');
  const pUnits = pOff.sent.slice(0, pOff.sent.indexOf('\n' + pCards[0]));
  assert.equal(pOn.sent, pUnits + '\n\n' + hanbali + '\n' + pCards[0] + '\n' + pCards[1] + '\n\n' + lead + '\n' + pCards[2], 'F5 (passage): the line, the list, then the passage under its own lead');
  trace('F5 the list closes the brief answer: the turn\'s own lines stand above the list, decided as before; the offer stays last; a school passage stands under the list (on/off)', true);
}

// ORDER CC8 (2026-12-10), rule H1 (BRAIND2_H1): THE QUOTATION'S MARK. MEASURED (D\RESEARCHER-evidence\cc8\m-classes.md, class 1: 8
// paragraphs in 8 of the 49 saved drafts): the writer quoted an opened source word for word and put another source's mark, or none,
// on the quotation; the first check refused the paragraph and a repair call was made for it. On: the quotation receives the mark of the
// opened source that holds its words -- beside the quotation, or in place of the wrong page of the same book -- when the sentence names
// no other opened source (L2) and the full check then passes (L3); no model call, no word changed. Off: as before. STAND-INS: the pages
// are this guard's own example pages; the books, their titles and their authors are hand-written.
async function h1QuotationMark() {
  const P = paragraphs;
  {
    // Editorial edge and the matching source note in the Kuwaiti encyclopedia, 27:53-54.
    const wording = 'أمرت أن أقاتل الناس حتى يشهدوا أن لا إله إلا الله وأن محمدا رسول الله ويقيموا الصلاة ويؤتوا الزكاة فإن فعلوا ذلك عصموا مني دماءهم وأموالهم إلا بحق الإسلام وحسابهم على الله';
    const leftBody = 'لقول النبي صلى الله عليه وسلم: ' + wording.slice(0,wording.lastIndexOf(' '));
    const rightBody = 'الله (1) ولأنه تعالى أمر بقتل المشركين.';
    const note = '(1) حديث: "أمرت أن أقاتل الناس. . .". أخرجه البخاري (الفتح 1 / 75) ومسلم (1 / 53) من حديث ابن عمر.';
    const page = (body,foot,n,seq) => {
      const {contents,boundary} = registry.researcherPrintedPage({body,foot,seq,seqs:[seq,seq+1]});
      const span = {volume:'27',pageStart:String(n),pageEnd:String(n)};
      return {kind:'lib_book',title:'الموسوعة الفقهية الكويتية',text:contents,pageBoundary:boundary,row:{bookId:'FC-003910',subjectId:'FC-003910',bookTitle:'الموسوعة الفقهية الكويتية',pageWhole:true,matnCut:false,locatorSpan:span}};
    };
    const left = page(leftBody,'(1) إحالة مستقلة.',53,16711), right = page(rightBody,note,54,16713);
    const raw = 'قول النبي صلى الله عليه وسلم: «'+wording+'» [[1]].';
    const ctx = (r=right,env={}) => ({opened:new Map([[1,left],...(r ? [[2,r]] : [])]),proofs:[],mode:'deep',env});
    const evaluate = (t,c) => P.checkParagraph(t,c);
    const matched = evaluate(raw,ctx());
    assert.ok(matched.ok && matched.text.includes('[[1]][[2]]') && matched.refs.includes(1) && matched.refs.includes(2));
    assert.equal(evaluate(raw,ctx(right,{BRAIND2_W3:'off'})).reason,'quote_not_on_cited_source');
    for (const r of [null,{...right,pageBoundary:{...right.pageBoundary,firstSeq:16725,lastSeq:16726}},
      {...right,row:{...right.row,subjectId:'FC-100001'}},{...right,row:{...right.row,pageWhole:false,matnCut:true}},
      page(rightBody,note.replace('أمرت أن أقاتل الناس.','حديث مغاير لهذا النص.'),54,16713)]) {
      assert.equal(evaluate(raw,ctx(r)).ok,false);
    }
    // ORDER CC9 part C: the frame of rank words written for C01 p22 is out; that paragraph is in the fixture (w3.json) and passes,
    // true to its two pages. In its place the rule: the page edge is not used in a paragraph where a group says a grade (the tree's
    // own readers, quotation marks read as spaces) on a page that is not a ladder grader's; on a grader's own page the grade check
    // decides, as now. STAND-IN: the notebook page and its author are hand-written; the grader's page is the real one of w1.json.
    // ORDER CC10, G1: C01 p22 says a grade as a rank; the forms reader now reads it and the paragraph is refused for its grade (w3.json).
    const notebook = {kind:'lib_book',title:'دفتر الأمثلة',text:'قال كاتب المثال في هذه الألفاظ: كلها ضعيفة. وقال في موضع آخر: هذا الباب واسع.',
      row:{subjectId:'FC-900001',bookTitle:'دفتر الأمثلة',author:'كاتب المثال'}};
    const kashf = require('./fixtures/researcher-checks/w1.json').sources[5];
    const grader = {...kashf,row:{...kashf.row,text:kashf.text,fullText:kashf.text}};
    const withThird = item => ({...ctx(),opened:new Map([...ctx().opened,[3,item]])});
    for (const marks of ['[[1]]','[[1]][[2]]']) {
      const edge = raw.replace('[[1]]',marks);
      const said = evaluate(edge+' وقال كاتب المثال في هذه الألفاظ: «كلها ضعيفة» [[3]].',withThird(notebook));
      assert.equal(said.ok,false,'W3: a grade said on a page that is no grader\'s closes the page edge');
      if (marks === '[[1]][[2]]') assert.equal(said.reason,'grade_not_proved');
      assert.ok(evaluate(edge+' وقال في موضع آخر: «هذا الباب واسع» [[3]].',withThird(notebook)).ok,'W3: no grade, the edge stays open');
      assert.ok(evaluate(edge+' وقال العجلوني في الألفاظ التي ساقها: «وكلها ضعيفة» [[3]].',withThird(grader)).ok,'W3: a grade on the grader\'s own page is the grade check\'s to decide');
    }
    const footOnly = page('هذا نص مستقل.',leftBody,53,16711);
    assert.equal(evaluate(raw,{...ctx(),opened:new Map([[1,footOnly],[2,right]])}).ok,false);
    assert.equal(evaluate(raw.replace('قول النبي صلى الله عليه وسلم','قال صاحب التواريخ المزعومة، واستدل بقول النبي صلى الله عليه وسلم'),ctx()).ok,false);
    assert.equal(evaluate(raw,ctx(page(rightBody,note+'\n'+note,54,16713))).ok,false);
    assert.equal(evaluate(raw.replace('الزكاة','الخراج'),ctx()).ok,false);
    assert.equal(evaluate(raw.replace('ويؤتوا ',''),ctx()).ok,false);
    assert.equal(evaluate(raw.replace('قول النبي صلى الله عليه وسلم','قال صاحب التواريخ المزعومة'),ctx()).ok,false);
  }
  assert.ok(P.ruleH1On({}) && !P.ruleH1On({ BRAIND2_H1: 'off' }), 'H1 is on by default, off by BRAIND2_H1=off');
  const A = examples.deep.pages, B = examples.scholar.pages;
  const said = 'قال الكاتب', came = 'ورد في';
  const authorA = 'ابن رجب', authorB = 'النووي';
  const titleA = 'دفتر السجلات', titleB = 'صفة البستان';
  const page = (id, title, author, n, text) => ({ kind: 'lib_book', title: title + '  ' + n, text, row: { kind: 'lib_book', subjectId: id, bookId: id, bookTitle: title, title: title + '  ' + n, author } });
  const opened = new Map([[1, page('FC-000001', titleA, authorA, 1, A[0])], [2, page('FC-000001', titleA, authorA, 2, A[1])], [3, page('FC-000002', titleB, authorB, 1, B[0])]]);
  const ctx = (env = {}) => ({ opened, proofs: [], mode: 'deep', cards: wireCards, env, question: examples.deep.question });
  const q = (s) => '«' + s.replace(/[.]$/u, '') + '»';
  const bare = (t) => String(t).replace(/\s*\[\[\d+\]\]/gu, '');
  const anchor = (raw, env = {}) => P.anchorParagraph(raw, ctx(env), (t) => P.checkParagraph(t, ctx(env)));
  // (1) the wrong page of the same book, the quotation ends its group: the right page's mark in place of the wrong one
  const samePage = said + ': ' + q(A[1]) + ' [[1]].';
  assert.equal(P.checkParagraph(samePage, ctx()).reason, 'quote_not_on_cited_source', 'H1 stand-in: the first check refuses the quotation under the wrong page');
  const r1 = anchor(samePage);
  assert.ok(r1 && r1.result.ok && r1.steps.length === 1 && r1.steps[0].rule === 'H1' && r1.steps[0].ref === 2, 'H1: the quotation receives the mark of the page that holds it: ' + JSON.stringify(r1 && r1.steps));
  assert.ok(r1.steps[0].how === 'in_place' && r1.raw === samePage.replace('[[1]]', '[[2]]') && bare(r1.raw) === bare(samePage), 'H1: the right page in place of the wrong page of the same book; marks only -- with the marks taken out the paragraph is byte for byte the writer\'s');
  // (2) another book holds the words and the sentence goes on under the writer's own mark: the holder's mark beside the quotation
  const mid = said + ': ' + q(B[0]) + '، ' + A[0].replace(/[.]$/u, '') + ' [[1]].';
  const r2 = anchor(mid);
  assert.ok(r2 && r2.result.ok && r2.steps[0].how === 'beside_quotation' && r2.raw === mid.replace('»', '» [[3]]') && bare(r2.raw) === bare(mid), 'H1: beside the quotation, the writer\'s mark stays where it stood: ' + (r2 && r2.raw));
  // (3) no mark at all
  const none = said + ': ' + q(B[0]) + '.';
  const r3 = anchor(none);
  assert.ok(r3 && r3.result.ok && r3.steps[0].how === 'added' && r3.raw === none.replace('»', '» [[3]]'), 'H1: a quotation under no mark receives its source\'s mark');
  // (4) L2: the sentence names an opened source; the words stand only in another: no step
  const byAuthor = 'قال ' + authorA + ': ' + q(B[0]) + ' [[1]].';
  const byTitle = came + ' ' + titleA + ': ' + q(B[0]) + ' [[1]].';
  const byHolder = 'قال ' + authorB + ': ' + q(B[0]) + ' [[1]].';
  assert.equal(P.checkParagraph(byAuthor, ctx()).reason, 'quote_not_on_cited_source');
  assert.equal(anchor(byAuthor), null, 'H1 (L2): the sentence credits one opened author, the words stand in another\'s book -- no mark is given');
  assert.equal(anchor(byTitle), null, 'H1 (L2): the sentence names one opened book, the words stand in another -- no mark is given');
  const r4 = anchor(byHolder);
  assert.ok(r4 && r4.result.ok && r4.steps[0].ref === 3, 'H1 (L2): the sentence names the author whose book holds the words -- that book\'s mark');
  // (5) L3: the step alone does not make the paragraph pass (a second quotation stands in nothing opened): every step is undone
  const two = said + ': ' + q(B[0]) + ' [[1]]. ' + said + ': ' + q(examples.deep.bad) + ' [[1]].';
  assert.equal(anchor(two), null, 'H1 (L3): the full check still refuses the paragraph -- the step is undone and the paragraph goes to repair as before');
  // (6) off; and a paragraph that passes is not touched
  assert.equal(anchor(samePage, { BRAIND2_H1: 'off' }), null, 'BRAIND2_H1=off: no step');
  assert.equal(anchor(said + ': ' + q(A[0]) + ' [[1]].'), null, 'H1: a paragraph that passes its check is left alone');
  trace('H1: a quotation under the wrong mark, or none, receives the mark of the opened source that holds it (beside the quotation, or in place of the wrong page of the same book); marks only; not when the sentence names another opened source (L2); undone when the full check still refuses (L3); off', true);
  // Driven deep turns, on and off: the writer puts the second page's mark on a quotation of the third page
  const spec = examples.deep;
  const draft = [cite(spec.pages[0], 1), said + ': ' + q(spec.pages[2]) + ' [[2]].', cite(spec.pages[1], 2)];
  const run = async (env) => {
    const stub = replies({ research: retrieveThenOpen, write: () => draft.join('\n\n'), repair: () => cite(spec.pages[2], 3) });
    const res = await drive({ mode: 'deep', spec, services: publicServices(spec), provider: stub.provider, extraDeps: { extraEnv: env } });
    return { res, repairs: stub.calls.filter((c) => c.phase === 'repair').length };
  };
  const on = await run({}), off = await run({ BRAIND2_H1: 'off' });
  const entry = (r) => (r.res.diagnostic.checks || []).find((c) => c.index === 2) || {};
  trace('H1 driven: the reader reads the writer\'s own paragraph with its quotation, no repair call is made and the entry says anchored; off, the paragraph is repaired as before',
    on.res.oldWrites === 0 && on.repairs === 0 && on.res.text.includes(q(spec.pages[2])) && on.res.diagnostic.anchored?.H1 === 1 && (on.res.diagnostic.omitted || 0) === 0
    && entry(on).initial === 'quote_not_on_cited_source' && entry(on).outcome === 'anchored' && /^H1:/u.test(entry(on).anchor || '') && on.res.diagnostic.rewritten === 0
    && off.res.oldWrites === 0 && off.repairs === 1 && !off.res.text.includes(q(spec.pages[2])) && off.res.diagnostic.anchored === undefined
    && entry(off).initial === 'quote_not_on_cited_source' && entry(off).outcome !== 'anchored' && off.res.diagnostic.rewritten === 1);
}

// ORDER CC8 (2026-12-10), rule H2 (BRAIND2_H2): THE VERSE. MEASURED (D\RESEARCHER-evidence\cc8\m-classes.md, class 2: 31 paragraphs in
// 17 of the 49 saved drafts): the writer typed a verse's words by hand after the divine lead or between verse brackets; the first check
// refused the paragraph (the Quran's text comes from the mushaf store) and a repair call was made for it. On: the typed words give way to
// the verse's mark -- the verse the group marks, else the one opened verse that holds them; a verse not opened is opened first by the
// turn itself from the mushaf store (no model call, no status frame) when the index names exactly one ayah and the registry's allowance
// is not spent; the full check must then pass. A quotation with none of the writer's signs of recitation is not touched. Off: as before.
// STAND-INS: the pages are this guard's own example pages; the verse is 2:185 from the tree's mushaf store, and the typed words are five
// words of it written without marks.
async function h2TypedVerse() {
  const P = paragraphs;
  assert.ok(P.ruleH2On({}) && !P.ruleH2On({ BRAIND2_H2: 'off' }), 'H2 is on by default, off by BRAIND2_H2=off');
  const spec = examples.deep, A = spec.pages;
  const statuses = [];
  const tools = makeRegistry(publicServices(spec), { status: (...a) => statuses.push(a) });
  const v = await tools.openVerse(2, 185), again = await tools.openVerse(2, 185);
  assert.ok(v.ok && v.kind === 'verse' && v.ref === 1 && again.ref === 1 && tools.opened.size === 1 && statuses.length === 0 && tools.stats.toolCalls === 0,
    'H2: the registry opens a verse for the turn from the mushaf store: once, with no status frame, and not counted as a tool call of the model');
  const named = 'دليل ذلك قوله تعالى في سورة البقرة [[1]].';
  const namedCtx = { opened: tools.opened, proofs: [], mode: 'deep', cards: wireCards, env: {} };
  assert.ok(P.checkParagraph(named, namedCtx).ok);
  assert.equal(P.checkParagraph(named, { ...namedCtx, env: { BRAIND2_W7:'off' } }).reason, 'quran_not_canonical');
  for (const changed of ['النساء', 'البقرة فمن شهد منكم الشهر', '«البقرة»']) {
    assert.equal(P.checkParagraph(named.replace('البقرة', changed), namedCtx).reason, 'quran_not_canonical');
  }
  const spent = makeRegistry(publicServices(spec), { limit: 0 });
  assert.ok(!(await spent.openVerse(2, 185)).ok && spent.opened.size === 0 && !(await tools.openVerse(115, 1)).ok, 'H2: past the allowance of opened sources, or for a verse that does not exist, the registry refuses');
  const typed = '\u0641\u0645\u0646 \u0634\u0647\u062f \u0645\u0646\u0643\u0645 \u0627\u0644\u0634\u0647\u0631 \u0641\u0644\u064a\u0635\u0645\u0647';
  const said = '\u0642\u0627\u0644 \u0627\u0644\u0643\u0627\u062a\u0628', lead = '\u0644\u0642\u0648\u0644\u0647 \u062a\u0639\u0627\u0644\u0649';
  const page = { kind: 'lib_book', title: '\u062f\u0641\u062a\u0631 \u0627\u0644\u0633\u062c\u0644\u0627\u062a  1', text: A[0], row: { kind: 'lib_book', subjectId: 'FC-000001', bookId: 'FC-000001', bookTitle: '\u062f\u0641\u062a\u0631 \u0627\u0644\u0633\u062c\u0644\u0627\u062a', author: '\u0627\u0628\u0646 \u0631\u062c\u0628' } };
  const opened = new Map([[1, page], [2, { ...tools.opened.get(1), ref: 2 }]]), unopened = new Map([[1, page]]);
  const ctx = (env = {}, map = opened) => ({ opened: map, proofs: [], mode: 'deep', cards: wireCards, env, question: spec.question });
  const anchor = (raw, env = {}, map = opened) => P.anchorParagraph(raw, ctx(env, map), (t) => P.checkParagraph(t, ctx(env, map)));
  const body = A[0].replace(/[.]$/u, '');
  const words = (t) => String(t).replace(/\s*\[\[\d+\]\]/gu, '').replace(/[^\p{L}\p{N}]+/gu, ' ').trim();
  // (1) the divine lead, the typed words between quotation marks, the sentence goes on under the book's mark
  const mid = lead + ': \u00ab' + typed + '\u00bb\u060c ' + body + ' [[1]].';
  assert.equal(P.checkParagraph(mid, ctx()).reason, 'quran_not_canonical', 'H2 stand-in: the first check refuses the typed verse words');
  const r1 = anchor(mid);
  assert.ok(r1 && r1.result.ok && r1.steps.length === 1 && r1.steps[0].rule === 'H2' && r1.steps[0].ref === 2 && r1.raw === mid.replace('\u00ab' + typed + '\u00bb', '[[2]]'),
    'H2: the typed words give way to the opened verse\'s mark, where they stood: ' + (r1 && r1.raw));
  assert.equal(words(r1.raw), words(mid.replace('\u00ab' + typed + '\u00bb', '')), 'H2: no word outside the typed verse is changed');
  // (2) verse brackets, the typed words end the group, the writer marked the book alone: the verse's mark stands before the book's
  const end = body + '\u060c ' + lead + ': {' + typed + '} [[1]].';
  const r2 = anchor(end);
  assert.ok(r2 && r2.result.ok && r2.raw === end.replace('{' + typed + '}', '[[2]]'), 'H2: at the group\'s end the verse\'s mark stands beside the writer\'s own: ' + (r2 && r2.raw));
  // (3) the writer marked the verse itself: the typed words go, the marks stay as he put them
  const own = body + '\u060c ' + lead + ': {' + typed + '} [[1]] [[2]].';
  const r3 = anchor(own);
  assert.ok(r3 && r3.result.ok && r3.steps[0].how === 'typed_words_dropped' && r3.raw === own.replace(' {' + typed + '}', ''), 'H2: the verse the writer marked keeps its mark and loses the typed words: ' + (r3 && r3.raw));
  // (4) none of the writer's signs of recitation (no divine lead, no verse brackets, the verse not marked): not touched
  const nosign = said + ': \u00ab' + typed + '\u00bb [[1]].';
  assert.equal(P.checkParagraph(nosign, ctx()).reason, 'quran_not_canonical');
  assert.equal(anchor(nosign), null, 'H2: a quotation that merely shares a verse\'s words, with no sign of recitation, is left to repair');
  // (5) the verse is not opened: the turn is told which verse to open; without it there is no step
  assert.deepEqual(P.versesToOpen(mid, ctx({}, unopened)), [{ sura: 2, aya: 185 }], 'H2: the one ayah the index names is asked of the registry');
  assert.deepEqual([P.versesToOpen(mid, ctx()), P.versesToOpen(nosign, ctx({}, unopened)), P.versesToOpen(mid, ctx({ BRAIND2_H2: 'off' }, unopened))], [[], [], []],
    'H2: nothing is asked when the verse is opened, when the words carry no sign of recitation, or when the rule is off');
  assert.equal(anchor(mid, {}, unopened), null, 'H2: while the verse is not opened the paragraph is left as it was');
  assert.equal(anchor(mid, { BRAIND2_H2: 'off' }), null, 'BRAIND2_H2=off: no step');
  trace('H2: verse words typed by hand under the writer\'s own sign of recitation give way to the verse\'s mark (the marked verse, else the one opened verse that holds them, else the one ayah the registry opens within its allowance); no word outside them changes; no sign, no step; off', true);
  // Driven deep turns, on and off: the research opened three pages and no verse
  const draft = [cite(A[0], 1), A[1].replace(/[.]$/u, '') + '\u060c ' + lead + ': \u00ab' + typed + '\u00bb [[2]].', cite(A[2], 3)];
  const run = async (env) => {
    const stub = replies({ research: retrieveThenOpen, write: () => draft.join('\n\n'), repair: () => cite(A[1], 2) });
    const res = await drive({ mode: 'deep', spec, services: publicServices(spec), provider: stub.provider, extraDeps: { extraEnv: env } });
    return { res, repairs: stub.calls.filter((c) => c.phase === 'repair').length };
  };
  const on = await run({}), off = await run({ BRAIND2_H2: 'off' });
  const entry = (r) => (r.res.diagnostic.checks || []).find((c) => c.index === 2) || {};
  const card = '<verse surah_num="2" ayah="185"></verse>';
  trace('H2 driven: the turn opens the verse the writer typed, the reader reads the writer\'s paragraph with the verse from the mushaf store, no repair call is made; off, the paragraph is repaired as before and no verse is opened',
    on.res.oldWrites === 0 && on.repairs === 0 && on.res.text.includes(card) && !on.res.text.includes(typed) && says(on.res.text, A[1]) && on.res.diagnostic.h2?.opened === 1 && on.res.diagnostic.h2?.refused === 0
    && on.res.diagnostic.anchored?.H2 === 1 && entry(on).initial === 'quran_not_canonical' && entry(on).outcome === 'anchored' && on.res.diagnostic.rewritten === 0 && (on.res.diagnostic.omitted || 0) === 0
    && off.res.oldWrites === 0 && off.repairs === 1 && !off.res.text.includes(card) && off.res.diagnostic.h2 === undefined && off.res.diagnostic.anchored === undefined && off.res.diagnostic.rewritten === 1);
}

// ORDER CC8 (2026-12-10), rule H4 (BRAIND2_H4): THE SENTENCE, NOT THE PARAGRAPH. MEASURED (D\RESEARCHER-evidence\cc8\m-classes.md table
// 7, m-h4.md): of the 65 body paragraphs the 29 replays removed whole at the base, 33 hold one to three citation groups the check
// refuses and a rest it passes. On: when a body paragraph's last repair has failed, the groups the check refuses go and the rest stays
// in the writer's own words -- cut only where his punctuation closes a clause; what follows a cut stays only as a new sentence that does
// not lean on what stood before it (F3's own test); a removed group that opens on an adversative takes the group it corrected with it;
// a count announced before a colon is not left short. No model call. Off: the paragraph is removed whole, as before.
// STAND-INS: the pages are this guard's own example pages; the refused group is a quotation that stands in no opened page.
async function h4PartThatStands() {
  const P = paragraphs;
  assert.ok(P.ruleH4On({}) && !P.ruleH4On({ BRAIND2_H4: 'off' }), 'H4 is on by default, off by BRAIND2_H4=off');
  const spec = examples.deep, A = spec.pages;
  const said = '\u0642\u0627\u0644 \u0627\u0644\u0643\u0627\u062a\u0628', wa = '\u0648', comma = '\u060c ', but = '\u0644\u0643\u0646 ';
  const page = (n, text) => ({ kind: 'lib_book', title: spec.titles[n - 1] + '  ' + n, text, row: { kind: 'lib_book', subjectId: 'FC-00000' + n, bookId: 'FC-00000' + n, bookTitle: spec.titles[n - 1], author: publisher } });
  const opened = new Map(A.map((text, i) => [i + 1, page(i + 1, text)]));
  const ctx = (env = {}) => ({ opened, proofs: [], mode: 'deep', cards: wireCards, env, question: spec.question });
  const check = (env = {}) => (t) => P.checkParagraph(t, ctx(env));
  const keep = (raw, env = {}, door = null) => P.keepPassingPart(raw, ctx(env), check(env), door);
  const g = (i) => A[i].replace(/[.]$/u, '') + ' [[' + (i + 1) + ']]';
  const refused = (n) => said + ': \u00ab' + spec.bad.replace(/[.]$/u, '') + '\u00bb [[' + n + ']]';
  // (1) the refused group ends the paragraph: the rest stays, word for word
  const tail = g(0) + '. ' + refused(2) + '.';
  assert.equal(check()(tail).reason, 'quote_not_on_cited_source', 'H4 stand-in: the check refuses the paragraph for its quotation');
  const r1 = keep(tail);
  assert.ok(r1 && r1.result.ok && r1.raw === g(0) + '.' && r1.removed.join() === '1' && r1.of === 2, 'H4: the group the check refuses goes, the rest stays as the writer wrote it: ' + JSON.stringify(r1 && [r1.raw, r1.removed]));
  // (2) what follows a removed group stays only as a new sentence that does not lean on what stood before it (F3's own test)
  const stands = g(0) + '. ' + refused(2) + '. ' + g(2) + '.';
  const leans = g(0) + '. ' + refused(2) + '. ' + wa + g(2) + '.';
  const r2 = keep(stands), r3 = keep(leans);
  assert.ok(r2 && r2.raw === g(0) + '. ' + g(2) + '.' && r2.removed.join() === '1', 'H4: a sentence after the cut that stands on its own stays: ' + (r2 && r2.raw));
  assert.ok(r3 && r3.raw === g(0) + '.' && r3.removed.join() === '1,2', 'H4: a sentence after the cut that opens on the conjunction goes with it: ' + (r3 && r3.raw));
  // (3) the first group is refused: the paragraph may open on the next sentence only when it does not lean
  const first = keep(refused(2) + '. ' + g(0) + '.');
  assert.ok(first && first.raw === g(0) + '.' && first.removed.join() === '0', 'H4: the paragraph opens on the sentence that stands: ' + (first && first.raw));
  assert.equal(keep(refused(2) + '. ' + wa + g(0) + '.'), null, 'H4: an opening that would lean on the removed group is not made -- the paragraph is removed as before');
  // (4) the cut falls only where the writer's punctuation closes a clause: a comma, not the middle of a clause
  const atComma = keep(g(0) + comma + wa + refused(2) + '.');
  assert.ok(atComma && atComma.raw === g(0) + '.', 'H4: cut at the writer\'s comma, the paragraph closes on a full stop: ' + (atComma && atComma.raw));
  assert.equal(keep(g(0) + ' ' + refused(2) + '.'), null, 'H4: no cut inside a clause -- the paragraph is removed as before');
  // (5) a removed group that opens on an adversative corrected the group before it: half a judgement is not kept
  assert.equal(keep(g(0) + '. ' + but + refused(2) + '.'), null, 'H4: the group a refused "but" corrected goes with it');
  // (6) a count announced before a colon is not left short
  const counted = '\u0630\u0643\u0631 \u0627\u0644\u0643\u0627\u062a\u0628 \u062b\u0644\u0627\u062b\u0629 \u0623\u0645\u0648\u0631: ' + g(0) + '. ' + refused(2) + '.';
  const uncounted = '\u0630\u0643\u0631 \u0627\u0644\u0643\u0627\u062a\u0628 \u0623\u0645\u0648\u0631\u0627: ' + g(0) + '. ' + refused(2) + '.';
  assert.ok(keep(counted) === null && keep(uncounted)?.raw === uncounted.slice(0, uncounted.indexOf('. ' + said)) + '.', 'H4: "three matters:" with one of them removed is not kept; without the count it is');
  // (7) the check alone says which groups go; what is left must pass the turn's door too, and no larger cut is tried for the door's sake
  const three = g(0) + '. ' + g(1) + '. ' + refused(3) + '.';
  assert.equal(keep(tail, {}, () => ({ ok: false, reason: 'numbering_inside_view', refs: [] })), null, 'H4: a remainder the turn\'s door refuses is not kept');
  assert.equal(keep(three, {}, (t) => (t.includes('[[2]]') ? { ok: false, reason: 'x', refs: [] } : check()(t))), null, 'H4: no group goes for any reason but the check\'s');
  assert.equal(keep(three).raw, g(0) + '. ' + g(1) + '.');
  // (8) nothing to keep, nothing refused, off
  assert.equal(keep(refused(2) + '.'), null, 'H4: one group alone -- nothing stands');
  assert.equal(keep(g(0) + '. ' + g(1) + '.'), null, 'H4: a paragraph the check passes was removed for its place, not for a group: left alone');
  assert.equal(keep(tail, { BRAIND2_H4: 'off' }), null, 'BRAIND2_H4=off: nothing is kept');
  trace('H4: when a paragraph\'s last repair has failed, the citation groups the check refuses go and the rest stays word for word: cut at the writer\'s clause ends only; a sentence after a cut stays only when it does not lean on what stood before it; a "but" that is removed takes what it corrected; an announced count is not left short; the remainder passes the turn\'s door; off', true);

  // J2 holds a numbered view whose statement was removed: heading and remainder go together (the order: "prove it does here")
  const viewsPage = '\u0627\u0644\u0642\u0648\u0644 \u0627\u0644\u0623\u0648\u0644: \u064a\u0631\u062f \u0627\u0644\u0645\u062b\u0644 \u0639\u062f\u062f\u0627 \u0648\u0644\u0627 \u0639\u0628\u0631\u0629 \u0628\u062a\u063a\u064a\u0631 \u0627\u0644\u0642\u064a\u0645\u0629 \u0644\u062d\u062f\u064a\u062b \u0627\u0644\u0631\u0628\u0627. \u0627\u0644\u0642\u0648\u0644 \u0627\u0644\u062b\u0627\u0646\u064a: \u062a\u0631\u0628\u0637 \u0627\u0644\u062f\u064a\u0648\u0646 \u0628\u0645\u0633\u062a\u0648\u0649 \u0627\u0644\u0623\u0633\u0639\u0627\u0631 \u0645\u0631\u0627\u0639\u0627\u0629 \u0644\u0644\u0639\u062f\u0644. \u0648\u0630\u0643\u0631 \u0645\u0624\u0644\u0641 \u0642\u0648\u0644\u0627 \u062b\u0627\u0644\u062b\u0627 \u0627\u062a\u062e\u0630 \u0645\u0648\u0642\u0641\u0627 \u0648\u0633\u0637\u0627 \u0648\u0647\u0648 \u0645\u0627 \u0630\u0647\u0628 \u0625\u0644\u064a\u0647 \u0627\u0644\u062f\u0643\u062a\u0648\u0631 \u0631\u0641\u064a\u0642 \u0627\u0644\u0645\u0635\u0631\u064a \u0641\u064a \u0643\u062a\u0627\u0628\u0647 \u00ab\u0645\u0635\u0631\u0641 \u0627\u0644\u062a\u0646\u0645\u064a\u0629 \u0627\u0644\u0625\u0633\u0644\u0627\u0645\u064a\u00bb.';
  const V = {
    h1: '## \u0627\u0644\u0642\u0648\u0644 \u0627\u0644\u0623\u0648\u0644: \u0631\u062f \u0627\u0644\u0645\u062b\u0644 \u0639\u062f\u062f\u0627',
    b1: '\u0630\u0647\u0628 \u0627\u0644\u062c\u0645\u0647\u0648\u0631 \u0625\u0644\u0649 \u0623\u0646\u0647 \u064a\u0631\u062f \u0627\u0644\u0645\u062b\u0644 \u0639\u062f\u062f\u0627 \u0648\u0644\u0627 \u0639\u0628\u0631\u0629 \u0628\u062a\u063a\u064a\u0631 \u0627\u0644\u0642\u064a\u0645\u0629 \u0644\u062d\u062f\u064a\u062b \u0627\u0644\u0631\u0628\u0627 [[1]].',
    h2: '## \u0627\u0644\u0642\u0648\u0644 \u0627\u0644\u062b\u0627\u0646\u064a: \u0631\u0628\u0637 \u0627\u0644\u062f\u064a\u0646 \u0628\u0627\u0644\u0642\u064a\u0645\u0629',
    b2: '\u0630\u0647\u0628 \u0641\u0631\u064a\u0642 \u0625\u0644\u0649 \u0623\u0646\u0647 \u062a\u0631\u0628\u0637 \u0627\u0644\u062f\u064a\u0648\u0646 \u0628\u0645\u0633\u062a\u0648\u0649 \u0627\u0644\u0623\u0633\u0639\u0627\u0631 \u0644\u0623\u0646 \u0627\u0644\u0639\u062f\u0644 \u064a\u0642\u062a\u0636\u064a \u0630\u0644\u0643 [[1]].',
    h3: '## \u0627\u0644\u0642\u0648\u0644 \u0627\u0644\u062b\u0627\u0644\u062b: \u0645\u0648\u0642\u0641 \u0648\u0633\u0637',
    mention: '\u0630\u0643\u0631 \u0645\u0624\u0644\u0641 \u0642\u0648\u0644\u0627 \u062b\u0627\u0644\u062b\u0627 \u0627\u062a\u062e\u0630 \u0645\u0648\u0642\u0641\u0627 \u0648\u0633\u0637\u0627 \u0648\u0647\u0648 \u0645\u0627 \u0630\u0647\u0628 \u0625\u0644\u064a\u0647 \u0627\u0644\u062f\u0643\u062a\u0648\u0631 \u0631\u0641\u064a\u0642 \u0627\u0644\u0645\u0635\u0631\u064a \u0641\u064a \u0643\u062a\u0627\u0628\u0647 \u00ab\u0645\u0635\u0631\u0641 \u0627\u0644\u062a\u0646\u0645\u064a\u0629 \u0627\u0644\u0625\u0633\u0644\u0627\u0645\u064a\u00bb [[1]].',
  };
  const third = '\u0627\u0644\u0642\u0648\u0644 \u0627\u0644\u062b\u0627\u0644\u062b', bank = '\u0645\u0635\u0631\u0641 \u0627\u0644\u062a\u0646\u0645\u064a\u0629';
  const vOpened = new Map([[1, { ref: 1, kind: 'lib_book', title: spec.titles[0], text: viewsPage, row: { book_id: book, title: spec.titles[0] } }]]);
  const vCtx = { opened: vOpened, proofs: [], mode: 'scholar', env: {} };
  const vCheck = (t) => P.checkParagraph(t, vCtx);
  const statementRefused = V.mention + ' ' + refused(1) + '.';
  const part = P.keepPassingPart(statementRefused, vCtx, vCheck);
  assert.ok(!vCheck(statementRefused).ok && part && part.raw === V.mention, 'H4 stand-in: of the third view\'s paragraph only a mention that states no view stands');
  const [h1, b1, h2, b2, h3] = [V.h1, V.b1, V.h2, V.b2, V.h3].map(vCheck);
  assert.ok(h1.ok && b1.ok && h2.ok && b2.ok && h3.ok);
  const recs = [h1, b1, h2, b2, h3, part.result].map((p, i) => ({ slotIndex: i, raw: p.text, omitted: false, parts: [p] }));
  const probe = P.connectCheckedParagraphs(recs, { dropDangling: false, j1: true, j2: true, mode: 'scholar', opened: vOpened });
  const dropped = P.connectCheckedParagraphs(recs, { dropDangling: true, j1: true, j2: true, mode: 'scholar', opened: vOpened });
  trace('H4 and J2: a numbered view whose statement the check refused is not left with its heading and a remainder that states no view -- J2 reads the kept part as any paragraph, asks for it, and removes heading and remainder together',
    probe.danglingSlotIndices.join() === '5' && probe.danglingReasons.get(5) === 'empty_announced_view'
    && !dropped.paragraphs.some((p) => p.text.includes(third) || p.text.includes(bank)) && dropped.paragraphs.some((p) => p.text.includes(V.b2.slice(0, 20))));

  // Driven deep turns, on and off: the second paragraph holds a group the check refuses, and both repairs return it unchanged
  const draft = [cite(A[0], 1), g(1) + '. ' + refused(3) + '.', cite(A[2], 3)];
  const run = async (env) => {
    const stub = replies({ research: retrieveThenOpen, write: () => draft.join('\n\n'), repair: () => draft[1] });
    const res = await drive({ mode: 'deep', spec, services: publicServices(spec), provider: stub.provider, extraDeps: { extraEnv: env } });
    return { res, repairs: stub.calls.filter((c) => c.phase === 'repair').length, seams: stub.calls.filter((c) => c.phase === 'seam').length };
  };
  const on = await run({}), off = await run({ BRAIND2_H4: 'off' });
  const entry = (r) => (r.res.diagnostic.checks || []).find((c) => c.index === 2) || {};
  trace('H4 driven: after both repairs fail the reader still reads the sentence of the paragraph that stands, without the refused quotation; no call is added; the entry says kept_part and what went; off, the paragraph is removed whole as before',
    on.res.oldWrites === 0 && on.repairs === 2 && says(on.res.text, A[1]) && !says(on.res.text, spec.bad) && on.res.diagnostic.h4?.kept === 1 && on.res.diagnostic.h4?.groupsRemoved === 1 && on.res.diagnostic.h4?.shown === 1
    && (on.res.diagnostic.omitted || 0) === 0 && entry(on).initial === 'quote_not_on_cited_source' && entry(on).outcome === 'kept_part' && entry(on).kept?.removed === 1 && entry(on).kept?.of === 2
    && off.res.oldWrites === 0 && off.repairs === 2 && off.seams === on.seams && !says(off.res.text, A[1]) && !says(off.res.text, spec.bad) && off.res.diagnostic.h4 === undefined
    && off.res.diagnostic.omitted === 1 && entry(off).outcome === 'omitted' && entry(off).kept === undefined);
}

// ORDER CC8 (2026-12-10), rule H5 (BRAIND2_H5, P2-06): A BOUND ON REPAIRS. MEASURED (D\RESEARCHER-evidence\cc8\m-classes.md section 9):
// repair + seam calls of one turn on the 29 replays at the base run 4 to 21; 24 of 29 make 14 or fewer, none makes 15, 5 make 16 to
// 21. CC8 stood the budget on the empty step, 15; ORDER CC9 part D makes it a safety net above the longest measured turn: 22. A call
// is taken from the budget before it is made; when it is spent the call is not made and the paragraph takes the road of a failed
// repair: H4 keeps the part of it that stands, or it is removed as before.
// STAND-INS: thirteen paragraphs that are one refused quotation each (two repair calls each, both returned unchanged: 26 calls, so the
// turn reaches the bound of 22), then one paragraph that holds a sentence the check passes and a refused quotation.
async function h5RepairBudget() {
  const P = paragraphs;
  assert.ok(P.ruleH5On({}) && !P.ruleH5On({ BRAIND2_H5: 'off' }) && P.CC8_H5_BUDGET === 22, 'H5 is on by default, off by BRAIND2_H5=off; the budget is 22, one above the longest measured turn');
  const spec = examples.deep, A = spec.pages;
  const said = '\u0642\u0627\u0644 \u0627\u0644\u0643\u0627\u062a\u0628';
  const quote = (k, n) => said + ': \u00ab' + spec.bad.replace(/[.]$/u, '') + ' ' + String.fromCharCode(0x0628 + k).repeat(3) + '\u00bb [[' + n + ']].';
  const failing = Array.from({ length: 13 }, (_, k) => quote(k, 2));
  const last = A[1].replace(/[.]$/u, '') + ' [[2]]. ' + quote(13, 3);
  const draft = [cite(A[0], 1), ...failing, last, cite(A[2], 3)];
  const run = async (env) => {
    const stub = replies({ research: retrieveThenOpen, write: () => draft.join('\n\n'), repair: () => failing[0] });
    const res = await drive({ mode: 'deep', spec, services: publicServices(spec), provider: stub.provider, extraDeps: { extraEnv: env } });
    const n = (phase) => stub.calls.filter((c) => c.phase === phase).length;
    return { res, repairs: n('repair'), seams: n('seam'), entry: (res.diagnostic?.checks || []).find((c) => c.index === 15) || {} };
  };
  const on = await run({}), off = await run({ BRAIND2_H5: 'off' }), bare = await run({ BRAIND2_H4: 'off' });
  assert.equal(off.res.oldWrites, 0, 'H5 stand-in: the turn stands without the bound: ' + off.res.diagnostic?.fallbackReason);
  trace('H5: a turn makes twenty-two repair and seam calls and no more; the paragraph that comes after them is asked of no one and keeps the sentence of it that stands (H4), its entry saying repair_budget; with H4 off it is removed whole as a failed repair is; off, every call is made as before',
    off.repairs === 28 && off.res.diagnostic.h5 === undefined && off.entry.outcome === 'kept_part' && off.entry.second !== 'repair_budget'
    && on.res.oldWrites === 0 && on.repairs + on.seams === 22 && on.res.diagnostic.h5?.budget === 22 && on.res.diagnostic.h5.paragraphs >= 1
    && on.res.diagnostic.h5.seams === off.seams - on.seams
    && on.entry.second === 'repair_budget' && on.entry.third === 'repair_budget' && on.entry.outcome === 'kept_part' && says(on.res.text, A[1]) && !says(on.res.text, spec.bad)
    && bare.res.oldWrites === 0 && bare.repairs + bare.seams === 22 && bare.entry.second === 'repair_budget' && bare.entry.outcome === 'omitted' && !says(bare.res.text, A[1])
    && says(on.res.text, A[0]) && says(on.res.text, A[2]));
}

// ORDER CC10, change G1 (BRAIND2_GR1): the grade in its other forms, said of a report. The two witnesses stand in w1.json (DBG08-RES
// p19) and w3.json (C01-researcher p22) with their real pages, and are asked here four ways. STAND-INS, said as such: every other
// sentence below, and the notebook page that holds it, is hand-written (the 49 saved drafts hold no other paragraph with these
// forms); the grader's page is the real one of w1.json with the hand-written sentence set at its end.
// ORDER CC10, change G2 (BRAIND2_GR2, default on; off: the reader as it stood): the grade reader of lib/bw2-units.js reads whole
// words. Every sentence below is the guard's own. `read`: a grade claim, read by both readers. `anew`: the one shape read that was
// not (a grader's verb after a head word, with no word after it). `unread`: a common word that holds a grader's verb inside it, or
// the everyday verb "to put" with no report in its clause: read by the reader as it stood, not read now. `price`: a true
// fabrication claim whose clause names no report, no longer read. `kept`: "put it" beside a noun of report, still read, as before.
async function cc10WordEdge() {
  const U = await load('bw2-units.js');
  const OFF = { BRAIND2_GR2: 'off' };
  const reads = (words, env = {}) => U.carriesGradeClaim(words, env);
  const read = [
    ['verb-and-grader','صححه الحاكم ووافقه الذهبي'],
    ['verb-after-a-conjunction','وضعفه ابن حبان في كتابه'],
    ['verb-in-the-imperfect','وكان البخاري يضعفه جدا'],
    ['verbal-noun-after-a-preposition','جزم الحافظ بضعفه في التلخيس'],
    ['head-and-grade-word','وهذا حديث حسن'],
    ['grade-word-with-its-case-ending','وكان إسناده صحيحا عند أهل العلم'],
    ['grade-word-in-the-feminine','درجته ضعيفة عند النقاد'],
    ['head-and-verb-at-a-clause-end','ونقل عن البخاري أنه حسنه، وسأله عن غيره'],
    ['absent-form','وهذا لا أصل له'],
    ['fourth-verb-after-a-noun-of-report','وهذا الخبر وضعه بعض القصاص'],
    ['fourth-verb-before-a-noun-of-report','وأنكر النقاد وضعه الأحاديث على الثقات'],
    ['fourth-verbal-noun-after-a-preposition','حكم ابن الجوزي بوضعه في كتابه'],
  ];
  const anew = [
    ['head-and-verb-at-a-clause-end-read-anew','وذكر الراوي أنه صححه، ثم سأله عن غيره'],
  ];
  const unread = [
    ['its-place','وفسر العالم اللفظ في موضعه بما يرفع الإشكال'],
    ['its-place-after-a-conjunction','وموضعه في الكتاب بعد باب الطهارة'],
    ['put-the-everyday-verb','ثم أخذ المصحف ووضعه على الرف'],
    ['put-after-fa','فوضعه في حجره ثم دعا له'],
    ['its-position-the-noun','وهو في وضعه الحالي مستغن عن العوض'],
    ['deemed-it-good-of-a-jurist','واستحسنه بعض المتأخرين من الفقهاء'],
    ['the-best-of-it','فيتبعون أحسنه في كل حال'],
    ['weakened-him','وقد أضعفه المرض حتى عجز'],
    ['its-editor','وقال مصححه في الحاشية'],
    ['our-topic','وليس هذا موضوعنا اليوم'],
    ['by-topic','وشرح الحديث موضوعيا'],
    ['good-deeds','وهو حسنات لصاحبه يوم القيامة'],
    ['the-good-conduct','وله السيرة الحسنه بين الناس'],
  ];
  const price = [
    ['fourth-verb-with-no-noun-of-report-in-its-clause','وضعه بعض الزنادقة ليفسدوا الدين'],
  ];
  const kept = [
    ['put-beside-a-noun-of-report-read-as-before','وكتب الحديث في ورقة ووضعه في الكتاب'],
  ];
  for (const [name, words] of [...read, ...kept]) {
    assert.equal(reads(words), true, 'G2 reads the grade claim: ' + name);
    assert.equal(reads(words, OFF), true, 'G2 off, the reader as it stood: ' + name);
  }
  for (const [name, words] of anew) {
    assert.equal(reads(words), true, 'G2 reads the grader\'s verb after a head word: ' + name);
    assert.equal(reads(words, OFF), false, 'G2 off, the reader as it stood: ' + name);
  }
  for (const [name, words] of [...unread, ...price]) {
    assert.equal(reads(words), false, 'G2 reads no grade here: ' + name);
    assert.equal(reads(words, OFF), true, 'G2 off, the reader as it stood read one: ' + name);
  }
  // The saved paragraphs with the pages they cite. R3-C02 p6 after its first repair is the witness: the false reading is gone, and
  // the paragraph is refused for its collector either way. The two others state no grade: the false reading closed the page-letter
  // rule on them, and they pass now as the writer wrote them (every quotation stands on the cited page).
  const fx = require('./fixtures/researcher-checks/gr2.json');
  const verdict = (c, env = {}) => {
    const opened = new Map(Object.entries(c.opened).map(([ref, i]) => [Number(ref), { ...fx.sources[i], ref: Number(ref), row: { ...fx.sources[i].row, text: fx.sources[i].text, fullText: fx.sources[i].text } }]));
    const r = paragraphs.checkParagraph(c.raw, { opened, proofs: c.proofs, question: '', mode: c.mode, cards: wireCards, env: { RESEARCHER_V1: 'on', TAKHRIJ_V1: 'on', ...env } });
    return r.ok ? 'passed' : r.reason;
  };
  for (const c of fx.cases) {
    assert.equal(reads(c.raw), false, 'G2: the saved paragraph states no grade: ' + c.id);
    assert.equal(reads(c.raw, OFF), true, 'G2 off: the reader as it stood read a grade in it: ' + c.id);
    assert.equal(verdict(c), c.expect, 'G2: ' + c.id);
    assert.equal(verdict(c, OFF), c.expectGr2Off, 'G2 off, the tree before it: ' + c.id);
  }
  assert.deepEqual(fx.cases.map(c => c.id + ' ' + c.expect + ' ' + c.expectGr2Off), ['R3-C02#6-after-first-repair collector_not_proved collector_not_proved',
    'R5-SIB-MEDICAL-B#7 passed quote_not_on_cited_source', 'R5-SIB-MEDICAL#6 passed quote_not_on_cited_source']);
  trace('G2 (BRAIND2_GR2): the grade reader reads whole words (' + (read.length + kept.length) + ' grade claims read by both readers, ' + anew.length + ' read anew, ' + unread.length + ' common words no longer read, ' + price.length + ' stated price; the saved witness R3-C02 p6 and the two paragraphs that pass again, each as before with GR2 off)', true);
}
function cc10GradeForms() {
  const w1 = require('./fixtures/researcher-checks/w1.json'), w3 = require('./fixtures/researcher-checks/w3.json');
  const fourOff = Object.fromEntries(['W1','W2','W3','W7'].map(k => ['BRAIND2_' + k, 'off']));
  const ask = (raw, ctx, env = {}) => paragraphs.checkParagraph(raw, { ...ctx, env: { RESEARCHER_V1: 'on', TAKHRIJ_V1: 'on', ...env } });
  const verdict = (raw, ctx, env) => { const r = ask(raw, ctx, env); return r.ok ? 'passed' : r.reason; };
  const saved = (fx, id) => {
    const c = fx.cases.find(x => x.id === id);
    const opened = new Map(Object.entries(c.opened).map(([ref, i]) => [Number(ref), { ...fx.sources[i], ref: Number(ref), row: { ...fx.sources[i].row, text: fx.sources[i].text, fullText: fx.sources[i].text } }]));
    return { raw: c.raw, ctx: { opened, proofs: c.proofs, question: c.question || '', mode: c.mode || 'scholar', cards: wireCards } };
  };
  // DBG08-RES p19: a grade in the dual, relayed from a jurisprudence page. As the writer wrote it the quotation lacks the page's joined
  // letter and rule W1 no longer mends it (a group that says a grade is left alone); as the page prints it, the grade check refuses it.
  const dual = saved(w1, 'DBG08-RES#19');
  const printed = ask(dual.raw, dual.ctx, { BRAIND2_GR1: 'off' }).text;
  assert.ok(printed && printed !== dual.raw, 'G1 witness: with GR1 off rule W1 renders the page\'s own words');
  assert.equal(verdict(dual.raw, dual.ctx), 'quote_not_on_cited_source');
  for (const env of [{}, fourOff]) assert.equal(verdict(printed, dual.ctx, env), 'grade_not_proved', 'G1: the dual said of two reports is a grade with no grader\'s page');
  assert.equal(verdict(printed, dual.ctx, { ...fourOff, BRAIND2_GR1: 'off' }), 'passed', 'G1 off: the tree before it');
  // C01-researcher p22: a grade named as a rank, relayed from a jurisprudence page. The sentence of the rank stands on one page.
  const rank = saved(w3, 'C01-researcher#22');
  const sentence = rank.raw.split(/(?<=\]\]\.)\s+/u)[1];
  for (const raw of [rank.raw, sentence]) for (const env of [{}, fourOff]) assert.equal(verdict(raw, rank.ctx, env), 'grade_not_proved', 'G1: the rank said of a report is a grade with no grader\'s page');
  assert.equal(verdict(rank.raw, rank.ctx, { BRAIND2_GR1: 'off' }), 'passed', 'G1 off: the tree before it');
  assert.equal(verdict(sentence, rank.ctx, { ...fourOff, BRAIND2_GR1: 'off' }), 'passed', 'G1 off: the tree before it');
  // The controls. `own`: the writer's own words under the mark; otherwise the words stand in a quotation of the notebook page.
  for (const c of require('./fixtures/researcher-checks/lv4.json')) {
    const item = { ref: c.ref, kind: c.page.kind, title: c.page.title, text: c.page.fullText, row: c.page };
    const ctx = { opened: new Map([[c.ref, item]]), proofs: [], mode: 'scholar', cards: wireCards };
    for (let mask = 0; mask < 16; mask++) {
      const env = Object.fromEntries(['W1','W2','W3','W7'].map((rule, i) => ['BRAIND2_' + rule, mask & (1 << i) ? 'on' : 'off']));
      assert.equal(verdict(c.raw, ctx, { ...env, BRAIND2_LV4: 'on' }), 'grade_not_proved', c.id);
      assert.equal(verdict(c.raw, ctx, { ...env, BRAIND2_LV4: 'off' }), 'passed', c.id);
      assert.equal(verdict(c.raw, ctx, env), 'passed', c.id);
    }
    const unrelated = { ...ctx, opened: new Map([...ctx.opened, [9, w1.sources[5]]]) };
    const extraMark = '[[' + c.ref + ']][[9]]';
    const strict = { BRAIND2_LV4: 'on' };
    assert.equal(verdict(c.raw, ctx, { BRAIND2_LV4: 'other' }), 'passed', c.id);
    assert.equal(verdict(c.raw.replaceAll('[[' + c.ref + ']]', extraMark), unrelated, strict), 'grade_not_proved', c.id);
    const kept = paragraphs.keepPassingPart(c.raw, ctx, raw => ask(raw, ctx, strict));
    assert.equal(kept ? kept.of - kept.removed.length : 0, c.keptGroups, c.id);
    if (kept) assert.deepEqual(kept.removed, [1], c.id);
  }
  const kashf = w1.sources[5];
  const book = 'دفتر الأمثلة', author = 'كاتب المثال';
  const notebook = words => ({ kind: 'lib_book', title: book, text: 'قال كاتب المثال في الباب' + ': ' + words + '.', row: { subjectId: 'FC-900001', bookTitle: book, author } });
  const graders = words => ({ ...kashf, text: kashf.text + ' ' + words + '.', row: { ...kashf.row, text: kashf.text + ' ' + words + '.', fullText: kashf.text + ' ' + words + '.' } });
  const on = (page, lead, words, form, env) => verdict(form === 'own' ? words + ' [[1]].' : lead + ': \u00ab' + words + '\u00bb [[1]].', { opened: new Map([[1, page(words)]]), proofs: [], mode: 'deep', cards: wireCards }, env);
  const lead = 'وقال كاتب المثال', graderLead = 'وقال العجلوني';
  const read = [
    ['dual-two-reports','حديث عمر وحديث جابر صحيحان'],
    ['dual-dual-noun','هذان الحديثان ضعيفان'],
    ['dual-oblique','رواه الكاتب بإسنادين صحيحين'],
    ['dual-feminine','هاتان الروايتان ضعيفتان'],
    ['dual-fourth-grade','هذان الخبران موضوعان'],
    ['plural','هذه الأحاديث كلها ضعاف'],
    ['plural-two-grades','وفي الباب أحاديث صحاح وحسان'],
    ['plural-fourth-grade','وهذه الأخبار كلها موضوعات'],
    ['rank','لم يبلغ هذا الحديث درجة الصحيح'],
    ['rank-verbal-noun','هذا الإسناد لا ينزل عن مرتبة الصحة'],
    ['rank-fourth-grade','وصل هذا الخبر إلى رتبة الوضع'],
    ['dual-own-words','وهذان الحديثان ضعيفان','own'],
  ];
  const unread = [
    ['name-son-of','روى هذه الأخبار حسان بن ثابت'],
    ['name-after-preposition','جاءت هذه الأخبار عن حسان'],
    ['name-kunya','نقل الحديثين أبو حسنين'],
    ['title-two-sahih-books','هذان الحديثان في الصحيحين'],
    ['title-sections','قسم الكاتب الأحاديث إلى الصحاح والحسان'],
    ['title-dictionary','هذه الروايات منقولة من صحاح الجوهري'],
    ['validity-two-contracts','العقدان صحيحان'],
    ['validity-two-acts','البيع والإجارة صحيحان'],
    ['validity-rank','لا تبلغ هذه الصلاة درجة الصحة'],
    ['validity-verbal-noun','صحة النكاح موقوفة على الولي'],
    ['quality-plural','كانوا رجالا حسان الوجوه'],
    ['quality-dual','الشاهدان صحيحان في العقل'],
    ['quality-rank','بلغ الطالب درجة الحسن في الخط'],
    ['view-two-views','القولان صحيحان'],
    ['view-two-faces','وهما وجهان ضعيفان عند الأصحاب'],
    ['view-plural','هذه الأقوال كلها ضعاف'],
    ['view-beside-one-report','استدل بحديث عمر والقولان صحيحان'],
    ['view-own-words','والقولان صحيحان','own'],
  ];
  const onGraderPage = [
    ['dual-on-the-graders-page','حديث عمر وحديث جابر صحيحان'],
    ['rank-on-the-graders-page','لم يبلغ هذا الحديث درجة الصحيح'],
  ];
  for (const [name, words, form] of read) {
    assert.equal(on(notebook, lead, words, form), 'grade_not_proved', 'G1 reads the grade, said of a report: ' + name);
    assert.equal(on(notebook, lead, words, form, { BRAIND2_GR1: 'off' }), 'passed', 'G1 off, the tree before it: ' + name);
  }
  for (const [name, words, form] of unread) assert.equal(on(notebook, lead, words, form), 'passed', 'G1 reads no hadith grade here: ' + name);
  for (const [name, words] of onGraderPage) assert.equal(on(graders, graderLead, words), 'passed', 'G1: on the grader\'s own page the grade check decides, and the page proves it: ' + name);
  trace('G1 (BRAIND2_GR1): the grade in the dual, in the plural and named as a rank is read where it is said of a report (' + read.length + ' controls and the two saved witnesses, each refused with W1, W2, W3 and W7 on and off, each passing with GR1 off); a name, a title, the validity of an act or a contract, a quality and a grade word said of a view are not read (' + unread.length + ' controls); on a grader\'s own page the form is proved by the page', read.length >= 7 && unread.length >= 12);
}
function capturedSourceChecks(rule) {
  const fixture = require('./fixtures/researcher-checks/' + rule.toLowerCase() + '.json');
  const isolated = Object.fromEntries(['W1','W2','W3','W7'].map(k => ['BRAIND2_' + k, 'off']));
  isolated.BRAIND2_LV4 = 'off'; // Measure the original source-recovery rules in isolation.
  for (const c of fixture.cases) {
    const opened = new Map(Object.entries(c.opened).map(([ref, index]) => {
      const item = fixture.sources[index];
      return [Number(ref), { ...item, ref: Number(ref), row: { ...item.row, text: item.text, fullText: item.text } }];
    }));
    const ctx = { opened, proofs: c.proofs, question: c.question || '', mode: c.mode || 'scholar', cards: wireCards };
    if (rule === 'W1' && c.id === 'C08-researcher#9') {
      const check = raw => paragraphs.checkParagraph(raw,{...ctx,env:{...isolated,BRAIND2_W1:'on'}});
      // ORDER CC9 part C: the trial leaves alone a group that carries a grade claim, whatever its books. The narrow form that W1
      // used to recover on the grader's own page is refused with the three widened ones (fixture: CC9-C1-1 and its control).
      assert.equal(check('قال العجلوني في الألفاظ التي ساقها قبل كلام النجم: «كلها ضعيفة» [[1]].').ok,false);
      assert.equal(check('وحكم العجلوني على مجموع الألفاظ الواردة في الباب بأنها «كلها ضعيفة» [[1]].').ok,false);
      assert.equal(check('وذكر العجلوني أن جميع الروايات عن سائر الرواة «كلها ضعيفة» [[1]].').ok,false);
      assert.equal(check('وتحدث العجلوني عن جميع الأسانيد في الكتاب، ثم قال: «كلها ضعيفة» [[1]].').ok,false);
    }
    for (const [setting, expected] of [['off', c.initial], ['on', c.expect]]) {
      const env = { RESEARCHER_V1: 'on', TAKHRIJ_V1: 'on', ...isolated, ['BRAIND2_' + rule]: setting };
      const r = paragraphs.checkParagraph(c.raw, { ...ctx, env });
      assert.equal(r.ok ? 'passed' : r.reason, expected, rule + ' ' + c.id + ' ' + setting);
      if (setting === 'on' && c.shown) assert.ok(r.ok && r.text.includes(c.shown), rule + ' ' + c.id + ': the reader is shown the page\'s own words'); // ORDER CC9
    }
    if (c.expectGr1Off) { // ORDER CC10, G1: with the forms reader off the paragraph goes the way it went before it
      const r = paragraphs.checkParagraph(c.raw, { ...ctx, env: { RESEARCHER_V1: 'on', TAKHRIJ_V1: 'on', ...isolated, ['BRAIND2_' + rule]: 'on', BRAIND2_GR1: 'off' } });
      assert.equal(r.ok ? 'passed' : r.reason, c.expectGr1Off, rule + ' ' + c.id + ' with GR1 off');
      if (c.shownGr1Off) assert.ok(r.ok && r.text.includes(c.shownGr1Off), rule + ' ' + c.id + ' with GR1 off: the page\'s own words');
      if (c.initialGr1Off) assert.equal((x => x.ok ? 'passed' : x.reason)(paragraphs.checkParagraph(c.raw, { ...ctx, env: { RESEARCHER_V1: 'on', TAKHRIJ_V1: 'on', ...isolated, BRAIND2_GR1: 'off' } })), c.initialGr1Off, rule + ' ' + c.id + ' with the rule and GR1 off');
    }
  }
  trace(rule + ' captured paragraphs, changed words, omitted words, absent pages and verse controls', true);
}

async function ckBrokenWriter({onEvent,extraEnv} = {}) {
  const spec = examples.deep;
  const first = cite(spec.pages[0],1);
  const frames = [];
  const stub = replies({research:retrieveThenOpen});
  let closing = false;
  const run = await drive({reading:{own:'ما حكم الفطر في رمضان لمريض السكري؟ وما حكم الانتحار؟',mark:'own'},extraDeps:{extraEnv},
    onEvent:f=>{ onEvent?.(f,closing); frames.push(f); },
    provider:async o=>{
      if (o.phase === 'research') return stub.provider(o);
      assert.equal(o.phase,'write');
      o.onText(first+'\n\n');
      for (let i=0;i<80 && !frameText(frames);i++) await turnTick();
      assert.ok(frameText(frames));
      closing=true;
      o.onText('قف');
      return {stop_reason:'max_tokens',content:[{type:'text',text:first+'\n\nقف'}],usage:{}};
    }});
  assert.equal(run.oldWrites,0);
  return run;
}

async function ckDisclosedGrades() {
  const {takhrijDisclosureOnce,TAKHRIJ_DISCLOSURE} = await load('policy/takhrij-disclosure.js');
  // Recorded R5 question 9 and R3 question 10; their cited public-page entries retain the original grades.
  const witnessed = [
    {raw:'حديث «من غشنا فليس منا» حديث صحيح، أخرجه مسلم في كتاب الإيمان من صحيحه من حديث أبي هريرة رضي الله عنه مرفوعا، وقد حكم عليه الألباني في إرواء الغليل بقوله: «صحيح».',
      id:'FC-002053',title:'إرواء الغليل',author:'محمد ناصر الدين الألباني',
      text:'(1319) - (حديث: " من غشنا فليس منا " (ص 319) .\n* صحيح.'},
    {raw:'وأورده الحافظ ابن حجر في بلوغ المرام من حديث أبي هريرة رضي الله عنه بلفظ: «من حسن إسلام المرء, تركه ما لا يعنيه»، وقال: «رواه الترمذي, وقال حسن». وجاء في حاشية الكتاب على هذا الموضع: «حسن رواه الترمذي (2318)»، مع تنبيه على أن الحافظ وهم في نقل التحسين عن الترمذي، إذ لم يوجد في أكثر من مطبوعة من السنن، «وإنما الذي فيها قوله: غريب وهو الصواب، كما نقله عنه ابن رجب في الجامع (1/ 287) والمزي في التحفة (11/ 41) وغيرهما».',
      id:'FC-003857',title:'بلوغ المرام',author:'ابن حجر',
      text:'«مِنْ حُسْنِ إِسْلَامِ الْمَرْءِ, تَرْكُهُ مَا لَا يَعْنِيهِ». رَوَاهُ التِّرْمِذِيُّ, وَقَالَ حَسَنٌ. (1)\n(1) - حسن رواه الترمذي (2318) وأظن أن الحافظ وهم في نقل التحسين عن الترمذي، فلم أجده في أكثر من مطبوعة من «السنن»، وإنما الذي فيها قوله: «غريب» وهو الصواب، كما نقله عنه ابن رجب في «الجامع» (1/ 287) والمزي في «التحفة» (11/ 41) وغيرهما.'}
  ];
  for (const v of witnessed) {
    const page = {kind:'lib_book',text:v.text,row:{subjectId:v.id,bookTitle:v.title,author:v.author}};
    const opened = new Map([[8,page],[7,{...page,row:{subjectId:'FC-003660',bookTitle:'المجموع'}}]]);
    const cited = (raw,items=opened) => paragraphs.citesOpenedGradingPassage({kind:'body',text:raw},{opened:items,env:{}});
    const shown = v.id === 'FC-003857' ? v.raw+'\n\nوأورد الهيثمي الحديث أيضا من حديث زيد بن ثابت رضي الله عنه بلفظ: «من حسن إسلام المرء تركه ما لا يعنيه»، ثم قال: «رواه الطبراني في الصغير، وفيه محمد بن كثير بن مروان وهو ضعيف».' : v.raw;
    assert.ok(takhrijDisclosureOnce(shown,TAKHRIJ_DISCLOSURE),v.id+' disclosure');
    assert.equal(cited(v.raw+' [[8]]'),true,v.id);
    assert.equal(cited(v.raw+' [[7]]'),false);
    assert.equal(cited(v.raw+' [[7]] ثم نقلت منه المادة الأخرى [[8]]'),false);
    assert.equal(cited(v.raw+' [[8]]',new Map([[8,{...page,text:v.text.replace(/صحيح|حَسَنٌ/gu,'موضوع')}]])),false);
    assert.equal(cited(v.raw+' [[8]]',new Map([[8,{...page,text:'حديث آخر ثم حكم مختلف '+v.text.replace(/غشنا|إِسْلَامِ/gu,'آداب')}]])),false);
  }
  // Keep the two quotations and their credit from N1's first witness. With the
  // unquoted grade removed, only N1 establishes that this delivered grade is sourced.
  const witness = witnessed[0];
  const matn = witness.raw.slice(0, witness.raw.indexOf('\u00bb') + 1);
  const gradeStart = witness.raw.lastIndexOf('\u00ab');
  const grade = ' (' + witness.raw.slice(gradeStart, witness.raw.lastIndexOf('\u00bb') + 1) + ')';
  const credit = witness.raw.slice(witness.raw.lastIndexOf('\u060c'), gradeStart);
  const row = { kind: 'lib_book', ref: 8, subjectId: witness.id, bookId: witness.id,
    bookTitle: witness.title, author: witness.author, text: witness.text, fullText: witness.text };
  const opened = new Map([[8, { ref: 8, kind: row.kind, title: row.bookTitle, text: row.text, row }]]);
  for (const tail of [credit, '']) {
    const raw = matn + tail + grade + ' [[8]].';
    assert.ok(takhrijDisclosureOnce(raw, TAKHRIJ_DISCLOSURE));
    const checked = paragraphs.checkParagraph(raw, { opened, proofs: [], mode: 'deep', cards: wireCards, env: {} });
    assert.ok(checked.ok && !checked.provedGrade);
    assert.equal(paragraphs.citesOpenedGradingPassage(checked, { opened, env: {} }), !!tail);
    const stub = replies({ research: () => [], write: () => raw, repair: () => '' });
    const run = await drive({ provider: stub.provider, takhrijNote: TAKHRIJ_DISCLOSURE,
      extraDeps: { createResearchTools: () => ({ opened, proofs: [] }) } });
    assert.equal(run.out.telemetry.writerOutcome, 'ok');
    assert.equal(run.text.includes(TAKHRIJ_DISCLOSURE), !tail, 'N1 witness with LV6 on, credited=' + !!tail);
  }
  for (const [i,v] of witnessed.entries()) for (const [setting, lv6] of [['on','off'], ['off','off'], ['off','on']]) {
    const row={...sourcePage(examples.deep,0),subjectId:v.id,bookId:v.id,bookTitle:v.title,author:v.author,text:v.text,fullText:v.text};
    const page={kind:'lib_book',ref:8,title:v.title,row,text:v.text};
    const opened = new Map([[8,page]]);
    let written = v.raw+' [[8]].';
    if (i) {
      const route='وأورد الهيثمي الحديث أيضا من حديث زيد بن ثابت رضي الله عنه بلفظ: «من حسن إسلام المرء تركه ما لا يعنيه»، ثم قال: «رواه الطبراني في الصغير، وفيه محمد بن كثير بن مروان وهو ضعيف».';
      const text='وعن زيد بن ثابت قال: قال رسول الله صلى الله عليه وسلم «من حسن إسلام المرء تركه ما لا يعنيه». رواه الطبراني في الصغير، وفيه محمد بن كثير بن مروان وهو ضعيف.';
      opened.set(9,{kind:'lib_book',ref:9,title:'مجمع الزوائد',text,row:{...row,subjectId:'FC-002008',bookId:'FC-002008',bookTitle:'مجمع الزوائد',author:'الهيثمي',text,fullText:text}});
      written += '\n\n'+route+' [[9]].';
    }
    const stub=replies({research:()=>[],write:()=>written,repair:()=>''});
    const run=await drive({provider:stub.provider,takhrijNote:TAKHRIJ_DISCLOSURE,extraDeps:{extraEnv:{BRAIND2_N1:setting,BRAIND2_LV6:lv6},
      createResearchTools:()=>({opened,proofs:[{matn:i?'من حسن إسلام المرء تركه ما لا يعنيه':'من غشنا فليس منا',collector:i?'الترمذي':'مسلم',grade:i?'حسن':'صحيح',gradedBy:v.title}]})}});
    assert.equal(run.oldWrites,0);
    assert.equal(run.out.telemetry.writerOutcome,'ok');
    assert.ok(says(run.text,i?'وأورده الحافظ ابن حجر في بلوغ المرام':'وقد حكم عليه الألباني في إرواء الغليل'));
    assert.equal(run.text.includes(TAKHRIJ_DISCLOSURE),setting==='off' && lv6==='off',v.id+' '+setting+' '+lv6);
  }
}

async function ckResearcherLog() {
  const run = await drive({provider:async () => { throw Error('private_fixture_message'); }});
  assert.equal(run.oldWrites,1);
  assert.deepEqual(api.researcherLogFields(run.out.telemetry.researcher),{researcherStatus:'fallback',researcherReason:'research_failure'});
  assert.deepEqual(api.researcherLogFields({partialBreakReason:'write_incomplete'}),{researcherStatus:'partial',researcherReason:'write_incomplete'});
  assert.deepEqual(api.researcherLogFields({fallbackReason:'private_fixture_message'}),{researcherStatus:'fallback',researcherReason:'other'});
  assert.deepEqual(api.researcherLogFields(null),{});
}

async function ckBrokenCare() {
  const {PATIENT_REFERRAL_SENTENCE,SUICIDE_COMFORT_SENTENCE} = await load('policy/core.js');
  const {B1_REFERRAL_FALLBACK} = await load('braind-b1.js');
  let faults = 0;
  const run = await ckBrokenWriter({extraEnv:{BRAIND2_E1:'on'},onEvent:(f,closing)=>{
    if (closing && !faults && f.type === 'content_block_delta' && f.delta.text.includes('<book')) {
      faults++; throw Error('fixture held source interrupted once');
    }
  }});
  assert.equal(faults,1);
  assert.equal(run.out.telemetry.researcher.finalizerFailed,true);
  assert.equal(run.out.telemetry.writerOutcome,'partial');
  for(const line of [B1_REFERRAL_FALLBACK.own,PATIENT_REFERRAL_SENTENCE,SUICIDE_COMFORT_SENTENCE,'<incomplete/>'])
    assert.equal(run.text.split(line).length-1,1);
  assert.equal(run.frames.filter(f=>f.type==='message_stop').length,1);
}

async function ckIncompleteMark() {
  for (const setting of ['on','off']) {
    const run = await ckBrokenWriter({extraEnv:{BRAIND2_P2_04:setting}});
    assert.equal(run.out.telemetry.writerOutcome,'partial');
    assert.equal((run.text.match(/<incomplete\/>/gu)||[]).length,setting === 'on' ? 1 : 0);
    assert.ok(says(run.text,examples.deep.pages[0]));
  }
}

async function ckReleasedRetry() {
  const transport = await load('provider-call.js');
  const spec = examples.deep;
  const [first, second, last] = spec.pages.map((page,i)=>cite(page,i+1));
  const extra = cite('وترد في الصفحة العبارة التالية: «' + spec.pages[0].slice(0,-1) + '».',1);
  const bad = cite('ونص السجل «'+spec.bad.slice(0,-1)+'»',2);
  const outside = globalThis.fetch;
  transport.__setProviderRetryPauseForTest(0);
  try {
    for (const seat of ['repair','seam','connect']) for (const status of [429,529]) {
      const frames = [];
      let attempts = 0;
      const lines = [first, seat === 'connect' ? '# تفصيل العلامات\n\nو'+second : bad, last, extra];
      const stub = replies({research:retrieveThenOpen});
      const reply = text => ({stop_reason:'end_turn',content:[{type:'text',text}],usage:{}});
      const provider = async o => {
        if (o.phase === 'research') return stub.provider(o);
        if (o.phase === 'write') {
          for (const line of lines) { o.onText(line+'\n\n'); for(let i=0;i<4;i++) await turnTick(); }
          return reply(lines.join('\n\n'));
        }
        const prompt = JSON.stringify(o.body.messages.at(-1)?.content || '');
        const place = /opens_on_absent|heading_not_held/u.test(prompt) ? 'connect' : o.phase;
        if (place !== seat) return reply(o.phase === 'repair' ? second : '');
        assert.ok(frameText(frames).length);
        globalThis.fetch = async () => { attempts++; return new Response('{}',{status}); };
        try {
          const response = await transport.providerFetch('offline:refusal',{signal:o.signal},o);
          throw transport.providerError('fixture refusal',response);
        } finally { globalThis.fetch = outside; }
      };
      const result = await drive({provider,onEvent:f=>frames.push(f)});
      assert.equal(attempts,2,seat+' '+status);
      assert.equal(result.oldWrites,0);
      assert.equal(result.out.telemetry.writerOutcome,'ok');
      assert.ok(says(result.text,first.replace(' [[1]]','')) && says(result.text,spec.pages[2]));
      assert.equal(says(result.text,spec.bad),false);
      assert.ok(result.out.telemetry.researcher.modelCalls.some(c=>c.retried?.status === status && c.status === status));
    }
  } finally { globalThis.fetch=outside; transport.__setProviderRetryPauseForTest(null); }
}

async function main() {
  const outside=globalThis.fetch, prior=process.env.VERCEL_ENV;
  let networkAttempts=0;
  globalThis.fetch=async()=>{networkAttempts++;return noNetwork();};
  process.env.VERCEL_ENV='preview';
  try {
    [BW,diagnostics,api,registry,paragraphs,fatwa,tier]=await Promise.all([
      load('before-writing-v2.js'),load('bw2-diagnostic.js'),import(pathToFileURL(path.join(root,'api/ask.js')).href),
      load('researcher/tools.js'),load('researcher/paragraphs.js'),load('full-fatwa.js'),load('braind-b2.js')]);
    wireCards={buildBookTag:api.buildBookTag,buildSourceTag:api.buildSourceTag,encyclopediaCards:true,max:3};
    capturedSourceChecks('W1');
    capturedSourceChecks('W7');
    capturedSourceChecks('W3');
    capturedSourceChecks('W2');
    cc10GradeForms();
    await cc10WordEdge();
    await sourceBoundaries();
    await e1SourcesUnderSection();
    await e2ListsAndExcerpts();
  await e3FatwaExcerptEdges();
    await schoolPagesAndNarrationBindings();
    await fatwasAndNarrations();
    await mixedToolsOnWire();
    await admissionAndFailures();
    await laterFailures();
    await ckReleasedRetry();
    await ckIncompleteMark();
    await ckBrokenCare();
    await ckResearcherLog();
    await ckDisclosedGrades();
    await repairsPreserveParagraphRoles();
    await liveResearcherRepairs();
    await j1WholeSentenceAndSeamJoin();
    await j2ViewDelivery();
    await j3TakhrijAndTransmissionSentence();
    await j4BriefGeneralRulingAndExcerpt();
    await j5SmallerDefects();
    await k1FirstTextAndLeftlessSeamSkip();
    await k2ContemporaryAcademyAndFatwaSearch();
    await k3FourSingleTurnDefects();
    await k4BriefLatencyAndStepWalk();
    await k4bBriefSliceDistinctSources();
    await k3bCollectorOnceAndMarfu();
    await e4CreditAcrossMark();
    await e6ProviderRefusalRetried();
    await e7NumberingHolds();
    await e8SeamsAndRepeats();
    await e9CauseOfDispute();
    await e10SecondSearch();
    await e11Speed();
    await f1VerseShownOnce();
    await f2BookListedAbove();
    await f3OpeningsAndHeadings();
    await f4BriefAnswersWhatWasAsked();
    await f5ListClosesTheAnswer();
    await h1QuotationMark();
    await h2TypedVerse();
    await h4PartThatStands();
    await h5RepairBudget();
    await k4cBriefSliceSameQuestion();
    for(const mode of ['deep','scholar']) {
      for(const v of ['none','foreign-reference','unproved-quotation','failed-repair']) await sibling(mode,v);
      await tierBudget(mode, false);
      await tierBudget(mode, true);
    }
    assert.equal(networkAttempts,0);
    evidence.fetchAttempts=networkAttempts;
    console.log('PASS researcher: '+evidence.results.length+' normal-entry siblings and '+evidence.checks.length+' grouped checks');
    return evidence;
  } finally {
    globalThis.fetch=outside;
    if(prior===undefined) delete process.env.VERCEL_ENV; else process.env.VERCEL_ENV=prior;
  }
}
module.exports={main};
if(require.main===module) main().catch(e=>{console.error(('FAIL '+e.stack).replace(/[^\x20-\x7e\r\n]/g,'?'));process.exitCode=1;});
