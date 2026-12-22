// CC30 E2: writes the encyclopedia's sections index (lib/data/fiqh-sections.index.json.gz) from its records (lib/data/fiqh-search.json.gz:
// each entry's title and volume) and its articles (lib/data/fiqh-articles.bin: every article whole, cut by lib/encyclopedia-sections.js).
// Run it whenever either file, the cutter or the index options change; guards/speed-pipes-guard.cjs (CC30-E2a) is red while the committed
// file is not these files'.
//   node tools/build-encyc-sections.mjs            writes the file
//   node tools/build-encyc-sections.mjs --check    exit 0 when the file on disk holds exactly this text, 1 when not
import { readFileSync, writeFileSync, existsSync } from 'node:fs';
import { gunzipSync } from 'node:zlib';
import { encycSectionsText, encycSectionsFile } from '../lib/encyclopedia.js';

const records = readFileSync(new URL('../lib/data/fiqh-search.json.gz', import.meta.url));
const articles = readFileSync(new URL('../lib/data/fiqh-articles.bin', import.meta.url));
const out = new URL('../lib/data/fiqh-sections.index.json.gz', import.meta.url);
if (process.argv.includes('--check')) {
  const same = existsSync(out) && gunzipSync(readFileSync(out)).toString('utf8') === await encycSectionsText(records, articles);
  console.log(same ? 'the sections index is these files\'' : 'the sections index is NOT these files\'');
  process.exit(same ? 0 : 1);
}
const bytes = await encycSectionsFile(records, articles);
writeFileSync(out, bytes);
console.log('written ' + bytes.length + ' bytes');
