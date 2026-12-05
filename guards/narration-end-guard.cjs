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
  const side = await driveTurn({question:'ما أثر حسن الخلق في حفظ اللسان؟',env:{TAKHRIJ_V1:'on'},rows:[{kind:'fatwa',title:'أثر حفظ اللسان',url:'https://offline.invalid/matn',publisher:'ابن باز',scholarId:'binbaz',text:cited}],
    writer:'يذكر المؤلف فضل الحرص على ما ينفع [[1]]. '+sentence+' [[1]].',takhrij:async text=>({text,entries:[],problems:[]})});
  const rowCredit = side.text.indexOf('('+B2_ROW_COLLECTOR_LEAD);
  const continuation = side.text.indexOf(rest);
  assert.ok(continuation>=0 && rowCredit>=continuation+rest.length && side.net.fetch===0,
    'cited-row completion '+JSON.stringify({rowCredit,continuation,held:side.held.map(u=>u.statusReason)}));
  console.log('PASS narration endpoints in library and cited-row release, two claims, stored block, markup, memo and rollback');
}
main().catch(error=>{console.error('FAIL '+String(error.message).replace(/[^\x20-\x7e]/g,'?').slice(0,500));process.exitCode=1;});
