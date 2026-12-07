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
    const block = serverOwnedBlock(source, [], {brief:true, excerpt, env:{BRAIND2_J4:'off'}});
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
    const run = await driveTurn({question, mode, direct:0, env:{BRAIND2_J4:'off'}, rows:[{kind:'fatwa',title:question,scholarId:'binbaz',publisher:source.publisher,
      url:source.url,text:source.answer,fatwaRecord:source}], writer:'تكون الزيارة على الوجه المذكور في الجواب المنشور [[1]].',
      ask: async call => String(call.system).includes('ONE stored fatwa or lesson')
        ? JSON.stringify({from:'في هذا الوقت',to:'محتاجا إليها'}) : JSON.stringify({d:{1:2},m:{1:'w'},q:{1:'same'}})});
    assert.equal(run.telemetry.directFatwa, true, mode);
    assert.equal(visible(run.text), '… '+core+'…', mode);
    assert.equal(run.net.fetch, 0, mode);
  }
  console.log('PASS complete stored sentences, true omissions, packed source, rollback and all three BW2 tiers');
}
main().catch(error => { console.error('FAIL '+String(error.message).replace(/[^\x20-\x7e]/g,'?').slice(0,500)); process.exitCode=1; });
