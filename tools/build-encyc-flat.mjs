// CC52 E: writes the encyclopedia's sections index in the form that opens without a parse (lib/data/fiqh-sections.flat.bin) from the sections file
// that is there today (lib/data/fiqh-sections.index.json.gz). Run it after tools/build-encyc-sections.mjs; guards/speed-pipes-guard.cjs (CC52-Ea)
// is red while the committed file is not that file's.
//   node tools/build-encyc-flat.mjs            writes the file
//   node tools/build-encyc-flat.mjs --check    exit 0 when the file on disk holds exactly these bytes, 1 when not
import { readFileSync, writeFileSync, existsSync } from 'node:fs';
import { encycFlatFile } from '../lib/encyclopedia.js';

const sections = readFileSync(new URL('../lib/data/fiqh-sections.index.json.gz', import.meta.url));
const out = new URL('../lib/data/fiqh-sections.flat.bin', import.meta.url);
const bytes = await encycFlatFile(sections);
if (process.argv.includes('--check')) {
  const same = existsSync(out) && readFileSync(out).equals(bytes);
  console.log(same ? 'the flat index is the sections file\'s' : 'the flat index is NOT the sections file\'s');
  process.exit(same ? 0 : 1);
}
writeFileSync(out, bytes);
console.log('written ' + bytes.length + ' bytes');
