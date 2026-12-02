'use strict';
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const root=path.resolve(__dirname,'..');
const keys=['inbox.tabUsage','usage.section','usage.opens','usage.devices','usage.day','usage.week','usage.month','usage.note'];
const scripts={bn:/\p{Script=Bengali}/u,ru:/\p{Script=Cyrillic}/u,ku:/\p{Script=Arabic}/u,ta:/\p{Script=Tamil}/u,pt:/[A-Za-z]/};
for(const [lang,script] of Object.entries(scripts)){
 const file=fs.readFileSync(path.join(root,'lang',lang+'.json'));
 assert.ok(file.equals(Buffer.from(file.toString('utf8'),'utf8')),lang+' UTF-8 round trip');
 assert.ok(!file.toString('utf8').startsWith('\uFEFF'),lang+' no BOM');
 const d=JSON.parse(file);
 const repaired = lang === 'pt' ? ['inbox.tabUsage','usage.section','usage.note'] : keys;
 for(const key of repaired){assert.ok(typeof d[key]==='string'&&d[key].trim()&&!/[?\uFFFD]/.test(d[key]),lang+' '+key+' is intact');assert.ok(script.test(d[key]),lang+' '+key+' uses its script');}
 assert.ok(d['usage.note'].includes('UTC'),lang+' retains UTC');
}
// lang-voice item 5 (2026-12-02): every Kurdish value is Sorani in Arabic script. Latin stays only in the names every
// Arabic-script dictionary keeps as written (as fa does); no Arabic-only k, y or ta marbuta (U+0643 U+064A U+0629).
const KEEP=/App Store|Google Play|Google|ISNA|PDF|UTF-8|Ezik|Apple Inc\.|Brave Search|CC BY 4\.0|ElevenLabs|GeoNames|Anthropic|Claude|Cohere|Chrome|Safari|Shift\+Enter|Enter|Word|Apple|ezik\.app|USD|UTC|\.docx|\.doc|\{[A-Za-z0-9_]+\}|\(\{url\}\)/g;
const notSorani=(v)=>/[A-Za-z]/.test(String(v).replace(KEEP,''))||/[\u0643\u064a\u0629]/.test(v);
const kuDict=JSON.parse(fs.readFileSync(path.join(root,'lang/ku.json'),'utf8'));
const notSoraniKeys=Object.keys(kuDict).filter((k)=>typeof kuDict[k]==='string'&&notSorani(kuDict[k]));
assert.deepEqual(notSoraniKeys,[],'Kurdish values not Sorani in Arabic script: '+notSoraniKeys.slice(0,8).join(' '));
for(const m of ['Kurdi','\u0632\u06cc\u0631\u06d5\u06a9\u06cc AI','\u0643\u062a\u06ce\u0628','N'])assert.ok(notSorani(m),'the Sorani check misses a mutant');
console.log('PASS item 5: '+Object.keys(kuDict).length+' Kurdish values, all Sorani in Arabic script; 4 mutants caught');
assert.ok(!JSON.parse(fs.readFileSync(path.join(root,'config/enabled-languages.json'),'utf8')).enabled.includes('ku'),'Sorani remains closed pending review');
console.log('PASS item 5-a: usage labels in five dictionaries are intact; Kurdish remains closed');
