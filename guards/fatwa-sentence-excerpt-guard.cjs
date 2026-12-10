'use strict';
const assert = require('node:assert/strict');
const { driveTurn, esm } = require('./helpers/braind-b1-turn.cjs');

async function main() {
  const { buildFatwaRecord, serverOwnedBlock } = await esm('lib/full-fatwa.js');
  const question = 'متى تكون الزيارة مستحبة بعد عودة المسافر؟';
  const intro = 'سئل المفتي عن أحوال الناس عند عودة المسافر.';
  const core = 'وتكون الزيارة في هذا الوقت إذا كان المريض محتاجا إليها وكان الزائر قادرا على ذلك.';
  const ending = 'وهذا من هدي الناس في حسن معاملتهم في الزيارة.';
  const anchor = 'كان المريض محتاجا إليها';
  const record = answer => buildFatwaRecord({id:'sentence-visit',sourceKind:'corpus',publisher:'ابن باز',scholarId:'binbaz',question,
    answer, title:question, url:'https://binbaz.org.sa/fatwas/offline-visit'});
  const visible = block => block.split('<fatwafull')[0].trim().split('\n').slice(3).join('\n').trim();
  function check(answer, excerpt, expected) {
    const source = record(answer);
    // Pin BRAIND2_D2's raw sentence-boundary contract; BRAIND2_J4 presenter-turn & unclosed-quote trimming is tested in researcher-guard.
    // ORDER CURE R6 (CC6), cure E3: these pins read the tree before the rule (BRAIND2_E3 off); the rule's own checks follow below
    const block = serverOwnedBlock(source, [], {brief:true, excerpt, env:{BRAIND2_J4:'off', BRAIND2_E3:'off'}});
    assert.equal(visible(block), expected);
    const packed = block.match(/<fatwafull matn="([^"]+)"/u);
    assert.equal(Buffer.from(packed[1], 'base64').toString('utf8'), serverOwnedBlock(source));
    return source;
  }
  const answer = [intro, core, ending].join(' ');
  const source = check(answer, anchor, '… '+core+'…');
  check(core+' '+ending, anchor, core+'…');
  check(intro+' '+core, anchor, '… '+core);
  check(answer, '', answer);
  check('الحمد لله، '+core, '', 'الحمد لله، '+core);
  check('الحمد لله. '+core, '', '… '+core);
  const studentTurn = core + ' القارئ : وهل تجب زيارة المسافر؟ الشيخ : لا.';
  const lesson = record(studentTurn);
  const readerBlock = env => serverOwnedBlock(lesson, [], {brief: true, env});
  assert.equal(visible(readerBlock({})), core, 'S20 stops before the next speaker');
  assert.equal(visible(readerBlock({BRAIND2_S20: 'off'})), studentTurn, 'S20 off keeps the exchange');
  const packedLesson = /<fatwafull matn="([^"]+)"/u.exec(readerBlock({}))[1];
  assert.equal(Buffer.from(packedLesson, 'base64').toString('utf8'), serverOwnedBlock(lesson));
  assert.equal(briefBody('أجاب القارئ عن السؤال.'), 'أجاب القارئ عن السؤال.');
  function briefBody(words) { return visible(serverOwnedBlock(record(core + ' ' + words), [], {brief:true, env:{}})).slice(core.length + 1); }
  const radio = core.slice(0,-1)+' المقدم: بارك الله فيكم.';
  check(radio+' '+ending, '', radio+'…');
  const quoted = 'وقال المفتي في جوابه: «هذا معلوم. وأثره باق» في هذه المسألة.';
  check([intro,quoted,ending].join(' '),'وأثره باق','… '+quoted+'…');
  const marked = 'وذكر العالم [1] حكم الزيارة عند عودة المسافر.';
  check([intro,marked,ending].join(' '),'حكم الزيارة','… '+marked+'…');
  const long = core.slice(0,-1)+' '+'ثم يتبين حال المريض عند زيارته في ذلك الوقت '.repeat(25).trim()+'.';
  check([intro,long,ending].join(' '), anchor, '… '+long+'…');
  check([long,ending].join(' '), '', long+'…');
  check(long.slice(0,-1), '', long.slice(0,-1));
  assert.equal(visible(serverOwnedBlock(source,[],{brief:true,excerpt:anchor,env:{BRAIND2_D2:'off'}})), '… '+anchor+'…');
  for (const mode of ['brief','deep','scholar']) {
    const run = await driveTurn({question, mode, direct:0, env:{BRAIND2_J4:'off', BRAIND2_E3:'off'}, rows:[{kind:'fatwa',title:question,scholarId:'binbaz',publisher:source.publisher,
      url:source.url,text:source.answer,fatwaRecord:source}], writer:'تكون الزيارة على الوجه المذكور في الجواب المنشور [[1]].',
      ask: async call => String(call.system).includes('ONE stored fatwa or lesson')
        ? JSON.stringify({from:'في هذا الوقت',to:'محتاجا إليها'}) : JSON.stringify({d:{1:2},m:{1:'w'},q:{1:'same'}})});
    assert.equal(run.telemetry.directFatwa, true, mode);
    assert.equal(visible(run.text), '… '+core+'…', mode);
    assert.equal(run.net.fetch, 0, mode);
  }
  // ORDER CURE R6 (CC6), cure E3 (BRAIND2_E3): THE EXCERPT IS WHOLE SENTENCES THAT STAND ALONE, WITH NO DOTS AT ITS EDGES, AND HOLDS
  // NO PROPHETIC WORDING WITHOUT ITS COLLECTOR. The checks above pin the tree before the rule (BRAIND2_E3 off). STAND-INS: the
  // stored answers and their words are the guard's own.
  const U = await esm('lib/bw2-units.js');
  const e3Block = (text, excerpt) => serverOwnedBlock(record(text), [], {brief:true, excerpt, env:{BRAIND2_J4:'off'}});
  const e3 = (text, excerpt, expected, label) => assert.equal(visible(e3Block(text, excerpt)), expected, 'E3 ' + label);
  e3(answer, anchor, core, 'a sentence in the middle: no dots before or after it');
  e3(core+' '+ending, anchor, core, 'the first sentence');
  e3(intro+' '+core, anchor, core, 'the last sentence');
  e3(answer, '', answer, 'the whole answer');
  e3('الحمد لله. '+core, '', core, 'after a sentence of praise');
  e3(radio+' '+ending, '', core.slice(0,-1), 'never a speaker line, J4 off as well');
  e3([intro,quoted,ending].join(' '), 'وأثره باق', quoted, 'a quotation stays whole');
  e3([intro,long,ending].join(' '), anchor, long, 'a first sentence over the budget stays whole');
  const linked = 'كذلك تكون الزيارة مستحبة إذا طال غياب المسافر عن أهله وجيرانه.';
  e3([intro,linked,ending].join(' '), 'تكون الزيارة مستحبة', intro+' '+linked, 'an opening that links back opens one sentence earlier');
  e3([linked,core].join(' '), '', core, 'an opening that links back at the answer\'s start: the next sentence');
  const pointing = 'هذه الزيارة مستحبة إذا كان المريض محتاجا إليها والزائر قادرا عليها.';
  e3([pointing,ending].join(' '), 'هذه الزيارة مستحبة', pointing, 'a demonstrative opening the answer refers to the question and stands');
  e3([intro,pointing].join(' '), 'هذه الزيارة مستحبة', intro+' '+pointing, 'further in, it opens on the sentence it points back to');
  const paused = 'وتكون الزيارة مستحبة .. إذا كان المريض محتاجا إليها وكان الزائر قادرا على ذلك.';
  e3([intro,paused].join(' '), 'إذا كان المريض محتاجا', paused, 'two dots are a pause, not a sentence\'s end');
  assert.ok(visible(serverOwnedBlock(record([intro,paused].join(' ')), [], {brief:true, excerpt:'إذا كان المريض محتاجا', env:{BRAIND2_J4:'off', BRAIND2_E3:'off'}})).startsWith('…'),
    'E3 off: the excerpt opened after the pause, behind dots');
  // the Prophetic wording: credited for itself, or left out
  const said = 'قال النبي صلى الله عليه وسلم: «عودوا المريض وأطعموا الجائع»';
  const count = (text) => U.uncreditedProphetWordings(text).length;
  assert.equal(count(said+'.'), 1, 'E3 a wording with no collector');
  assert.equal(count(said+' (رواه البخاري).'), 0, 'E3 the collector in a parenthesis after it');
  assert.equal(count(said+'، رواه البخاري.'), 0, 'E3 the collector named after it');
  assert.equal(count('روى البخاري أن النبي صلى الله عليه وسلم قال: «عودوا المريض وأطعموا الجائع».'), 0, 'E3 the collector named before it, looking ahead');
  assert.equal(count('حديث آخر رواه الترمذي، لكنه ضعيف، والصحيح '+said+'.'), 1, 'E3 a credit before it that points back is the other wording\'s');
  const withSaying = [intro, said+'.', core].join(' ');
  const keep = U.e3WithoutUncredited(e3Block(withSaying, ''), { rebuild: (avoid) => serverOwnedBlock(record(withSaying), [], {brief:true, excerpt:'', env:{BRAIND2_J4:'off'}, avoid}), credit: (b) => b });
  assert.ok(keep.outcome === 'without' && visible(keep.block) === intro, 'E3 the sentence that holds the wording is left out -- ' + keep.outcome);
  const onlySaying = said+'، وهذا الحديث في عيادة المريض وإطعام الجائع وفك العاني.';
  const none = U.e3WithoutUncredited(e3Block(onlySaying, ''), { rebuild: (avoid) => serverOwnedBlock(record(onlySaying), [], {brief:true, excerpt:'', env:{BRAIND2_J4:'off'}, avoid}), credit: (b) => b });
  assert.ok(none.outcome === 'button' && none.block.startsWith('<fatwafull ') && !none.block.includes('## '), 'E3 no sentence without it: the full-text button alone -- ' + none.outcome);
  const second = 'قال رسول الله صلى الله عليه وسلم: «من سلك طريقا يطلب فيه علما سلك الله به طريقا من طرق الجنة».';
  const two = record([intro, said + '.', second].join(' '));
  async function creditRun(env, takhrij, deps = {}) {
    return driveTurn({question, mode:'brief', direct:0, env, takhrij, deps, writer:'',
      rows:[{kind:'fatwa', title:question, scholarId:'binbaz', publisher:two.publisher, url:two.url, text:two.answer, fatwaRecord:two}],
      ask: async call => String(call.system).includes('ONE stored fatwa or lesson') ? JSON.stringify({from:intro, to:'من طرق الجنة'}) : JSON.stringify({d:{1:2},m:{1:'w'},q:{1:'same'}})});
  }
  for (const [flag, expected] of [['on',2], ['off',4]]) {
    const calls = [];
    const out = await creditRun({BRAIND2_S12:flag}, async text => { calls.push(text); return {entries:[]}; });
    assert.equal(calls.length, expected, 'S12 shares lookup misses between J5 and E3');
    assert.equal(new Set(calls).size, 2);
    assert.equal(out.telemetry.directFatwa, true);
    assert.equal(out.net.fetch, 0);
  }
  let calls = 0, completed = 0, guardTimer, lookupSignal;
  const stalled = await creditRun({BW2_LEAD_SPAN_MS:'30'}, () => {
    calls++;
    return new Promise(resolve => { guardTimer = setTimeout(() => { completed++; resolve({entries:[]}); }, 750); });
  }, {runnerLookup: (_runner, context) => { lookupSignal = context.signal; return async () => []; }});
  clearTimeout(guardTimer);
  assert.equal(calls, 1, 'S12 starts no second probe after the shared deadline');
  assert.equal(completed, 0, 'S12 releases the excerpt despite an uncooperative lookup');
  assert.equal(lookupSignal.aborted, true, 'the library runner receives the cancellation');
  assert.ok(stalled.telemetry.directFatwa && !visible(stalled.text).includes('«'), 'S12 omits the uncredited speech');
  const credited = U.e3WithoutUncredited(e3Block([intro, said+' (رواه البخاري).', core].join(' '), ''));
  assert.equal(credited.outcome, 'clean', 'E3 a credited wording stays');
  for (const mode of ['brief','deep','scholar']) {
    const run = await driveTurn({question, mode, direct:0, env:{BRAIND2_J4:'off'}, rows:[{kind:'fatwa',title:question,scholarId:'binbaz',publisher:source.publisher,
      url:source.url,text:source.answer,fatwaRecord:source}], writer:'تكون الزيارة على الوجه المذكور في الجواب المنشور [[1]].',
      ask: async call => String(call.system).includes('ONE stored fatwa or lesson')
        ? JSON.stringify({from:'في هذا الوقت',to:'محتاجا إليها'}) : JSON.stringify({d:{1:2},m:{1:'w'},q:{1:'same'}})});
    assert.equal(visible(run.text), core, 'E3 ' + mode);
    assert.equal(run.telemetry.e3Excerpt, 'clean', 'E3 telemetry ' + mode);
    assert.equal(run.net.fetch, 0, mode);
  }
  console.log('PASS complete stored sentences, true omissions, packed source, rollback and all three BW2 tiers; cure E3: whole sentences that stand alone, no dots, no uncredited Prophetic wording (on/off)');
}
main().catch(error => { console.error('FAIL '+String(error.message).replace(/[^\x20-\x7e]/g,'?').slice(0,500)); process.exitCode=1; });
