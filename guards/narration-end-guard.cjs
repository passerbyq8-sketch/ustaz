'use strict';
const assert = require('node:assert/strict');
const { driveTurn, esm } = require('./helpers/braind-b1-turn.cjs');

async function main() {
  const T = await esm('lib/takhrij.js');
  const L = await esm('lib/takhrij-ladder.js');
  const F = await esm('lib/full-fatwa.js');
  const { B2_ROW_COLLECTOR_LEAD } = await esm('lib/braind-b2.js');
  const prefix = 'قال النبي صلى الله عليه وسلم: ';
  const head = 'احرص على ما ينفعك';
  const rest = 'واستعن بالله ولا تعجز';
  const comment = 'ويشرح المؤلف بعد ذلك محل الاستدلال';
  const second = 'الدين النصيحة لأئمة المسلمين';
  const full = head+'، '+rest;
  const book = L.TAKHRIJ_LADDER.find(r=>r.n===6);
  const other = L.TAKHRIJ_LADDER.find(r=>r.n===10);
  function lookup(matns, options) {
    return matns.map(matn => {
      const row = matn===second ? other : book;
      const text = matn===head ? full : matn;
      const hit = [head, full, second].includes(matn) && options.bookIds.includes(row.ids[0]);
      return {matn,subjectIds:hit?[row.ids[0]]:[],atoms:hit?['حدثنا خالد عن أنس عن أبيه: '+prefix+'«'+text+'».']:[]};
    });
  }
  const run = (body,options={}) => T.applyTakhrij(body,{env:{TAKHRIJ_V1:'on'},lookup,...options});
  const closed = prefix+'«'+head+'»';
  const sentence = closed+'، '+rest;
  for (const text of [sentence+'.', prefix+full+'.', prefix+'«'+full+'».', sentence+'، '+comment+'.']) {
    const result = await run(text);
    assert.ok(result.text.indexOf('(') >= result.text.indexOf(rest)+rest.length, 'credit follows continuation');
    assert.ok(!result.text.includes(comment) || result.text.indexOf(')') < result.text.indexOf(comment),'before commentary');
  }
  const anExplanation = (await run(closed+'، '+comment+'.')).text;
  assert.ok(anExplanation.indexOf(')') < anExplanation.indexOf(comment),'no continuation inferred from punctuation alone');
  const doubtful = await run(closed+'، واستعن برجل آخر في أمر البيت.');
  assert.ok(!doubtful.text.includes('(') && doubtful.entries.some(e=>e.declined==='no_safe_slot'),'one shared word cannot prove a different continuing clause');
  const sourceTitle = 'شرح الآداب';
  const citedAside = closed+'، المنقول في كتاب '+sourceTitle+' [[6]].';
  const target = T.findTargets(citedAside, {unquoted:true}).targets[0];
  assert.equal(T.parentheticalSlot(citedAside,target,-1,[],[sourceTitle])?.at,target.end,'a bibliographic clause names a genuinely cited work');
  assert.equal(T.parentheticalSlot(citedAside,target,-1,[],['مصنف مختلف']),null,'an invented title cannot license a boundary');
  assert.equal(T.parentheticalSlot(closed+'، وقرأ في كتاب '+sourceTitle+'.',target,-1,[],[sourceTitle]),null,'a book mentioned inside narrative is not a bibliographic aside');
  const wrapped = (await run(closed+'،\n'+rest+'.')).text;
  assert.ok(wrapped.indexOf('(')>=wrapped.indexOf(rest)+rest.length,'one source-confirmed continuation across a line wrap');
  const pending = await run(closed+'،');
  assert.ok(!pending.text.includes('('),'a trailing comma is not the end of the attested longer narration');
  const tags = '\n<source url="https://offline.invalid/test">اسم المصدر</source>';
  assert.ok((await run(sentence+'.'+tags)).text.endsWith(tags));
  const emphasized = (await run(closed+'، **'+rest+'**.')).text;
  assert.ok(emphasized.includes('**'+rest+'** ('),'inline emphasis closes before the credit');
  const sourceTails = T.sourceNarrationTails(prefix+full+'، '+comment+'.',head);
  assert.deepEqual(sourceTails,[T.foldArabic(rest)],'unquoted source excludes an editorial clause');
  const both = (await run(sentence+'. '+prefix+'«'+second+'».')).text;
  assert.equal((both.match(/\(/gu)||[]).length,2);
  assert.ok(both.indexOf(rest)<both.indexOf('(') && both.indexOf(')')<both.indexOf(second) && both.indexOf(second)<both.lastIndexOf('('));
  const rollback = (await run(sentence+'.',{env:{TAKHRIJ_V1:'on',BRAIND2_D3:'off'}})).text;
  assert.ok(rollback.indexOf(')') < rollback.indexOf(rest),'off restores the prior placement');
  const memo = T.createTakhrijMemo();
  await run(sentence+'.',{memo});
  const hit = await run(sentence+'.',{memo,lookup:()=>assert.fail('a populated memo should need no lookup')});
  assert.ok(hit.text.indexOf(rest)<hit.text.indexOf('('));
  const stored = F.buildFatwaRecord({id:'guard-quote',sourceKind:'corpus',scholarId:'binbaz',publisher:'ابن باز',question:'ما معنى الحرص على ما ينفع؟',
    answer:'ويكرر المعلم هذا الحديث في كلامه في شرح ما ثبت. '+sentence+'.',url:'https://binbaz.org.sa/fatwas/offline-guard'});
  const storedBlock = F.serverOwnedBlock(stored,[],{brief:true,env:{}});
  const afterStored = await run(storedBlock+'\n\n'+prefix+full+'.');
  assert.ok(afterStored.text.startsWith(storedBlock+'\n\n'),'stored quote and expansion stay byte-identical');
  assert.ok(afterStored.text.slice(storedBlock.length).indexOf('(')>afterStored.text.slice(storedBlock.length).indexOf(rest),'writer prose resumes after stored expansion');
  const cited = 'يذكر المؤلف فضل الحرص على ما ينفع. '+prefix+'«'+full+'» رواه مسلم، وهذا ما ذكره المؤلف.';
  const side = await driveTurn({question:'ما أثر حسن الخلق في حفظ اللسان؟',env:{TAKHRIJ_V1:'on',BRAIND2_P0A:'on'},rows:[{kind:'fatwa',title:'أثر حفظ اللسان',url:'https://offline.invalid/matn',publisher:'ابن باز',scholarId:'binbaz',text:cited}],
    writer:'يذكر المؤلف فضل الحرص على ما ينفع [[1]]. '+sentence+' [[1]].',takhrij:async text=>({text,entries:[],problems:[]})});
  const j3Credit = side.text.indexOf('أخرجه مسلم، نقله ابن باز');
  const continuation = side.text.indexOf(rest);
  assert.ok(continuation>=0 && !side.text.includes(B2_ROW_COLLECTOR_LEAD) && j3Credit>=continuation+rest.length && side.net.fetch===0,
    'cited-row completion (J3 on) '+JSON.stringify({j3Credit,continuation,held:side.held.map(u=>u.statusReason)}));
  const sideOff = await driveTurn({question:'ما أثر حسن الخلق في حفظ اللسان؟',env:{TAKHRIJ_V1:'on',BRAIND2_P0A:'on',BRAIND2_J3:'off'},rows:[{kind:'fatwa',title:'أثر حفظ اللسان',url:'https://offline.invalid/matn',publisher:'ابن باز',scholarId:'binbaz',text:cited}],
    writer:'يذكر المؤلف فضل الحرص على ما ينفع [[1]]. '+sentence+' [[1]].',takhrij:async text=>({text,entries:[],problems:[]})});
  const rowCredit = sideOff.text.indexOf('('+B2_ROW_COLLECTOR_LEAD);
  const continuationOff = sideOff.text.indexOf(rest);
  assert.ok(continuationOff>=0 && rowCredit>=continuationOff+rest.length && sideOff.net.fetch===0,
    'cited-row completion (J3 off) '+JSON.stringify({rowCredit,continuationOff,held:sideOff.held.map(u=>u.statusReason)}));

  // BRAIND2_G7: two narrations in one unit (T19-D5 u5 shape: بحديث النبي ﷺ ... وبحديث ابن عباس ... مرفوعا: «... . قال: ...»)
  const LOCK = await esm('lib/takhrij-lock.js');
  const m1 = 'لا يحل لامرأة تؤمن بالله واليوم الآخر أن تسافر مسيرة يوم وليلة ليس معها حرمة';
  const m2 = 'لا تسافر المرأة إلا مع ذي محرم، ولا يدخل عليها رجل إلا ومعها محرم، فقال رجل: يا رسول الله إني أريد أن أخرج في جيش كذا وكذا، وامرأتي تريد الحج. قال: اخرج معها';
  const bukhariId = L.TAKHRIJ_LADDER.find(r=>r.display==='البخاري').ids[0];
  const muslimId = L.TAKHRIJ_LADDER.find(r=>r.display==='مسلم').ids[0];
  const fillerIds = ['أبو داود','الترمذي','ابن ماجه','ابن حبان','البيهقي','ابن خزيمة'].map(d=>L.TAKHRIJ_LADDER.find(r=>r.display===d)?.ids[0]).filter(Boolean);
  const twoLookup = (matns, options) => {
    const bIds = options.bookIds || [];
    return matns.map(m => {
      if (m === m1) {
        if (bIds.length === 1 && bIds[0] === muslimId) return { matn:m, subjectIds:[muslimId], atoms:['عن أبي هريرة عن النبي ﷺ قال: «'+m1+'».'] };
        if (bIds.includes(bukhariId) && bIds.length > 2) {
          const ids = [bukhariId, ...fillerIds];
          return { matn:m, subjectIds:ids, atoms:ids.map((_,idx)=>(idx%2===0?'عن أبي هريرة':'عن ابن عمر')+' عن النبي ﷺ قال: «'+m1+'».') };
        }
        return { matn:m, subjectIds:[], atoms:[] };
      }
      if (m === m2 && bIds.includes(bukhariId)) {
        return { matn:m, subjectIds:['FC-000709',bukhariId], atoms:['عن ابن عباس رضي الله عنهما عن النبي ﷺ قال: «'+m2+'».','عن ابن عباس عن النبي ﷺ قال: «'+m2+'».'] };
      }
      return { matn:m, subjectIds:[], atoms:[] };
    });
  };
  const twoUnit = 'واستدل لذلك بحديث النبي صلى الله عليه وسلم: «'+m1+'»، وبحديث ابن عباس رضي الله عنهما مرفوعا: «'+m2+'».';
  const g7Pass = await T.applyTakhrij(twoUnit, { env:{ TAKHRIJ_V1:'on' }, lookup:twoLookup });
  assert.ok(g7Pass.text.includes('«'+m1+'» (متفق عليه)، وبحديث ابن عباس رضي الله عنهما مرفوعا: «'+m2+'» (البخاري).'),
    'G7 preserves وبحديث <companion> مرفوعا lead-in and places each takhrij note after its complete narration');
  const g7Proofs = g7Pass.entries.flatMap(e => (e.sealProof || []).map(b => ({ title:b, passage:b+' '+e.matn })));
  const g7Locked = LOCK.lockTakhrij(g7Pass.text, g7Proofs, { citedPages:[] });
  assert.equal(g7Locked.outcome, 'CLEAN', 'adjacent Shaykhayn sealProof keeps (متفق عليه) CLEAN through lockTakhrij without cutting second narration');
  assert.ok(g7Locked.text.includes('«'+m1+'» (متفق عليه)') && g7Locked.text.includes('«'+m2+'» (البخاري)'));
  const g7OffPass = await T.applyTakhrij(twoUnit, { env:{ TAKHRIJ_V1:'on', BRAIND2_G7:'off' }, lookup:twoLookup });
  const g7OffProofs = g7OffPass.entries.flatMap(e => (e.sealProof || []).map(b => ({ title:b, passage:b+' '+e.matn })));
  const g7OffLocked = LOCK.lockTakhrij(g7OffPass.text, g7OffProofs, { citedPages:[] });
  assert.ok(g7OffLocked.outcome === 'REBUILT' && !g7OffLocked.text.includes('(متفق عليه)'), 'BRAIND2_G7=off restores pre-G7 un-ordered sealProof cut');

  console.log('PASS narration endpoints in library and cited-row release, two claims, stored block, markup, memo and rollback');
}
main().catch(error=>{console.error('FAIL '+String(error.message).replace(/[^\x20-\x7e]/g,'?').slice(0,500));process.exitCode=1;});
