// guards/brain-line-e1-guard.cjs -- ITEM E1 (32) -- 2026-10-15 brain-line
//
// THE SCHOLAR MODE IS SHORTER THAN THE DETAILED ONE, AND THE DEPTH WAS LOCKED TO THE FOUNDER. Measured on 7ba44481
// (side-brain-line-2026-10-15/items/32.md): WP03 (scholar) 3815 characters against WP02 (detailed) 4756 on the same
// question -- the scholar instruction (api/ask.js:279) carries none of the detailed mode's «وسّع»: no branching, no
// reasoning from each proof, no scholars' statement of the ruling, nothing for practice; and the instruction reached a
// reader only with the founder's token or DEPTH_FREE_TRIAL (api/ask.js:916-918).
//
// What this guard holds (the order, E1; the owner's decision (d)):
//   (1) the scholar instruction carries the four elements of the detailed one, for the non-khilafi question above all,
//       and keeps «هل تريد أن أزيدك من الأقوال؟» and the cap of four opinions;
//   (2) the instruction follows the mode the reader chose, with no founder token and no DEPTH_FREE_TRIAL (the choice in
//       the client is unchanged); the premium model and the deep budgets keep their lock (pricing is not this order's).
'use strict';
const fs = require('fs');
const path = require('path');

const REPO = path.join(__dirname, '..');
const esm = (rel) => import('file://' + path.join(REPO, rel).replace(/\\/g, '/'));
let failures = 0;
let checks = 0;
function ok(name, cond, detail) {
  checks += 1;
  if (cond) { console.log('  PASS  ' + name); return true; }
  failures += 1;
  console.log('  FAIL  ' + name + (detail ? '\n        ' + detail : ''));
  return false;
}

(async () => {
  const ASK = await esm('api/ask.js');
  const s = ASK.buildDepthInstruction('scholar');
  console.log('-- 1. the scholar instruction');
  ok('the branching connected to the question', s.includes('تفريعاتِه المتّصلةَ بالسؤال'));
  ok('the reasoning from each proof', s.includes('وجهَ دلالةِ كلِّ دليلٍ'));
  ok('the scholars\' statement of the ruling', s.includes('قولَ أهلِ العلمِ في تقريرِه'));
  ok('what helps the reader act', s.includes('ما يُعينُ الطالبَ على العمل'));
  ok('...in the non-khilafi question above all', s.includes('وفي المسألةِ غيرِ الخلافيّةِ خاصّةً'));
  ok('«هل تريد أن أزيدك من الأقوال؟» stays', s.includes('هل تريد أن أزيدك من الأقوال؟'));
  ok('the cap of four stays', s.includes('حتّى أربعةَ أقوالٍ'));
  // CC45 G: the scholar text an adult's written turn receives: every distinct view the sources hold, no question to the student about more, the elements above kept
  const D45 = await esm('lib/cc45-depth.js'); const s45 = D45.cc45DepthText('scholar', s, { written: true, env: {} });
  ok('CC45-G the new scholar text has no cap of four and does not ask the student about more views; it sets out every distinct view the sources hold', s45 !== s && s45.includes(D45.CC45_GSA_NEW) && !s45.includes(D45.CC45_GSA_OLD) && !s45.includes(D45.CC45_GSB) && !s45.includes(D45.CC45_GSC_OLD) && s45.includes(D45.CC45_GSC_NEW));
  ok('CC45-G the bodies and the senior muftis stand first with no order among them, the encyclopedia after them', s45.includes(D45.CC45_GSD_NEW) && !s45.includes(D45.CC45_GSD_OLD));
  ok('CC45-G every other line of the old scholar text stands in the new one', s.split('\n').filter((l) => ![D45.CC45_GSA_OLD, D45.CC45_GSB, D45.CC45_GSC_OLD, D45.CC45_GSD_OLD].some((w) => l.includes(w))).every((l) => s45.split('\n').includes(l)) && s45.split('\n').length === s.split('\n').length);
  console.log('-- 2. the instruction follows the chosen mode');
  const src = fs.readFileSync(path.join(REPO, 'api/ask.js'), 'utf8');
  ok('instructionDepth is read from the request alone (the closed list), with no founder or trial condition',
    /const instructionDepth = readRequestedDepth\(body\.depth\);/.test(src));
  // (CC45 G, 2026-12-27: the built text passes through the owner's addendum -- an adult's WRITTEN turn receives the setting's new text, a turn in the call the old one)
  ok('the instruction is built from it, and an adult\'s written turn alone is given the owner\'s new text of it', /const depthInstruction = band === 'adult' \? cc45DepthText\(instructionDepth, buildDepthInstruction\(instructionDepth\), \{ written: readerMode !== 'call' \}\) : '';/.test(src)
    && src.split('buildDepthInstruction(instructionDepth)').length === 2 && src.split('cc45DepthText(').length === 2);
  ok('the premium model keeps its lock', /const usePremium = band === 'adult' && \(effectiveDepth === 'deep' \|\| effectiveDepth === 'scholar'\);/.test(src)
    && /const effectiveDepth = mayRequestDepth \? readRequestedDepth\(body\.depth\) : undefined;/.test(src));
  console.log('');
  console.log((failures ? 'FAIL' : 'PASS') + ' brain-line-e1: ' + (checks - failures) + '/' + checks);
  process.exit(failures ? 1 : 0);
})().catch((e) => { console.error('CRASH ' + (e && e.stack || e)); process.exit(1); });
