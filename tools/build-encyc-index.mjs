// CC30 E1: writes the encyclopedia's prebuilt index (lib/data/fiqh-search.index.json.gz) from its records (lib/data/fiqh-search.json.gz).
// The index is the one lib/encyclopedia.js builds at run time, written once as MiniSearch's own JSON behind a head line that names the
// records file by its SHA-256. Run it whenever the records file or the index options change; guards/speed-pipes-guard.cjs (CC30-E1a)
// is red while the committed file is not this records file's.
//   node tools/build-encyc-index.mjs            writes the file
//   node tools/build-encyc-index.mjs --check    exit 0 when the file on disk holds exactly this text, 1 when not
import { readFileSync, writeFileSync, existsSync } from 'node:fs';
import { gunzipSync } from 'node:zlib';
import { encycIndexText, encycIndexFile } from '../lib/encyclopedia.js';

const records = new URL('../lib/data/fiqh-search.json.gz', import.meta.url);
const out = new URL('../lib/data/fiqh-search.index.json.gz', import.meta.url);
const recordsGz = readFileSync(records);
if (process.argv.includes('--check')) {
  const same = existsSync(out) && gunzipSync(readFileSync(out)).toString('utf8') === await encycIndexText(recordsGz);
  console.log(same ? 'the prebuilt index is this records file\'s' : 'the prebuilt index is NOT this records file\'s');
  process.exit(same ? 0 : 1);
}
const bytes = await encycIndexFile(recordsGz);
writeFileSync(out, bytes);
console.log('written ' + bytes.length + ' bytes');
