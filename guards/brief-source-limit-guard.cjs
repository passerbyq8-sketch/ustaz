'use strict';
const assert = require('node:assert/strict');
const { driveTurn, esm } = require('./helpers/braind-b1-turn.cjs');

async function main() {
  const { briefSourceLimit, BRIEF_LIMIT_UNPROVED } = await esm('lib/brief-source-limit.js');
  const { namedScholarsIn } = await esm('lib/before-writing-v2.js');
  const { scholarBooksOf } = await esm('lib/bw2-scholar.js');
  const { buildFatwaRecord } = await esm('lib/full-fatwa.js');
  const { LIB_CATALOG } = await esm('lib/data/lib-catalog.js');
  const plan = (text, kind = 'school') => ({ parts: [{text, matter: text, kind: 'ruling', asks:'ruling', limits:[{kind,text}]}] });
  const scope = (limit, mode = 'brief', env = {}) => briefSourceLimit(limit, mode, env, namedScholarsIn, scholarBooksOf);
  const bits = plan('عند الشافعية وحدهم');
  const a = await scope(bits);
  const right = 'قال الشافعية بوضع اليدين تحت الصدر وفوق السرة.';
  const wrong = 'وقال الحنفية بوضع اليدين تحت السرة في القيام.';
  const row = {kind:'encyclopedia',title:'صفة القيام',text:right+' '+wrong,part:1,recordId:'ENC-SIB-11'};
  const foreign = {kind:'fatwa',title:'صفة القيام',publisher:'ابن باز', text:wrong, url:'https://offline.invalid/other'};
  foreign.fatwaRecord = buildFatwaRecord({sourceKind:'corpus',scholarId:'binbaz',publisher:foreign.publisher,question:'أين توضع اليدان في القيام؟',answer:wrong});
  assert.equal(a.source(foreign),null,'outside-school fatwa');
  const filtered = a.source(row);
  assert.ok(filtered.text.includes(right) && !filtered.fullText.includes(wrong),'mixed page selection');
  assert.equal(row.text,right+' '+wrong,'original library evidence');
  assert.ok(a.rejects(wrong) && !a.rejects(right),'scope check for a writer that ignores its instruction');
  assert.ok(a.rejects('<suggestions>\n- كيف يفسر الحنفية هذا الموضع؟\n</suggestions>'),'outside follow-up');
  assert.equal(await scope(bits,'brief',{BRAIND2_D1:'off'}),null,'disabled');
  assert.equal(await scope(bits,'deep'),null,'detailed unaffected');
  assert.equal(await scope(plan('المذاهب الأربعة','four')),null,'four-school request unaffected');
  const ownBook={kind:'lib_book',subjectId:'FC-003660',title:'المجموع',author:'النووي',text:right+' '+wrong};
  assert.equal(a.source(ownBook),ownBook,'own book remains usable when it discusses another authority');
  const scholar = await scope(plan('ابن عثيمين'));
  assert.equal(scholar.source(foreign),null,'another identified publisher');
  assert.equal(scholar.source({...foreign, publisher:'ابن عثيمين',fatwaRecord:{...foreign.fatwaRecord,scholarId:'binothaimeen',publisher:'ابن عثيمين'},text:'يذكر الشيخ هنا صفة قيام المصلي.'})?.kind,'fatwa','own identified publisher');
  const classical = await scope(plan('عند النووي وحده'));
  const found = await scholarBooksOf('قول النووي');
  const record = LIB_CATALOG.find(r => found.bookIds.includes(r[0]) && r[2] === 'النووي');
  assert.ok(record,'classical author in the local catalogue');
  assert.ok(classical.source({kind:'lib_book',subjectId:record[0],author:'يحيى بن شرف النووي',title:record[1],text:'هذا نقل من نص المؤلف الذي عينه السائل.'}),'short reader name resolves to own catalogue book with longer printed author name');
  const q = 'ما قول الشافعية وحدهم في موضع وضع اليدين في القيام للصلاة؟';
  const options={question:q,reading:{...bits,question:q,retrieval:q},mode:'brief',handOver:true};
  const noRows=await driveTurn({...options,rows:[foreign],writer:'كلام لا مصدر له.'});
  assert.ok(!noRows.continued && noRows.text===BRIEF_LIMIT_UNPROVED && noRows.writerCalls===0,'no rows stays scoped');
  const held=await driveTurn({...options,rows:[row],writer:wrong+' [[1]].\n\n<suggestions>\n- ما قول الحنفية هنا؟\n</suggestions>'});
  assert.ok(!held.continued && held.text===BRIEF_LIMIT_UNPROVED && !held.text.includes('<book'),'wholly rejected writer stays scoped');
  assert.ok(held.telemetry.heldOutsideReaderLimit>=1 && held.net.fetch===0,'scope hold instrumented');
  const mixed=await driveTurn({...options,rows:[row,foreign],writer:right.slice(0,-1)+' [[1]].\n\n'+wrong.slice(0,-1)+' [[1]].\n\n<suggestions>\n- ما قول الحنفية في هذا؟\n</suggestions>'});
  assert.ok(mixed.text.includes('تحت الصدر')&&!mixed.text.includes('الحنفية')&&!mixed.text.includes('offline.invalid/other'),'delivered answer and cards remain scoped');
  // ORDER CURE R6 (CC6): the release decision before D1 is read with E5 off too -- E5 (#17) cuts another school's clause in a one-school
  // brief whatever D1 says, so with E5 on the old release of that clause cannot be seen
  const off = await driveTurn({...options,env:{BRAIND2_D1:'off',BRAIND2_E5:'off'},rows:[row],writer:wrong.slice(0,-1)+' [[1]].'});
  assert.ok(off.text.includes('الحنفية') && off.rows[0].text.includes(right),'disabled rule preserves mixed evidence and the old release decision');
  console.log('PASS brief source limit: source provenance, scopes, release, suggestions, fallback, flag and tiers');
}
main().catch(error=>{ console.error('FAIL '+String(error.message).replace(/[^\x20-\x7e]/g,'?').slice(0,350));process.exitCode=1; });
