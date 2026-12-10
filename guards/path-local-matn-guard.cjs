'use strict';

const assert = require('node:assert/strict');
const crypto = require('node:crypto');
const fs = require('node:fs');
const path = require('node:path');

// Page and card digests come from the three verified EPUBs in reading order.
// Pin both independently of the checksum stored alongside each shipped book.
const expected = {
  T09: {
    count: 192,
    pages: 'a6f220ce1323b86e589be60e1b1881bb9823a2b1ecea5b89be2a48b687e5d77e',
    source: '08666a29dd7f1556eb812814d494019f3bb819f89c5e1dc14058448ba4e06eef',
  },
  T11: {
    count: 6,
    pages: '3f3e79b35d9231fb811446bc5dfe2c0708bec196a30780824f2c92e31462ef03',
    source: 'a86f24db13462531c437ba83be7e2189dabccb78bc9b48dead659e8523c36587',
  },
  T17: {
    count: 31,
    pages: 'b705a4c678a985f5536ed238b6a2c81c1ce3ac96ba26d417629fbd98d8bd8967',
    source: '7426dc8b7731a6bff59a190af8ca34577ca51e8f7cfa697998ee468bacde3b3a',
  },
};

function hashJson(value) {
  return crypto.createHash('sha256').update(JSON.stringify(value), 'utf8').digest('hex');
}

function verifyBook(t, book) {
  const pinned = expected[t];
  assert.equal(book.schema, 'path-matn/1');
  assert.equal(book.t, t);
  assert.equal(book.book_id, 'local:' + t);
  assert.equal(book.title, book.source.title);
  assert.equal(book.author, book.source.author);
  assert.equal(hashJson(book.source), pinned.source, t + ' source card');
  assert.equal(book.pages.length, pinned.count, t + ' page count');
  assert.equal(book.pages_sha256, pinned.pages, t + ' declared page checksum');
  assert.equal(hashJson(book.pages), pinned.pages, t + ' page text, notes and boundaries');
}

function verifyLocalMatn(root = path.resolve(__dirname, '..')) {
  for (const t of Object.keys(expected)) {
    const file = path.join(root, 'path-data', 'matn', t + '.json');
    verifyBook(t, JSON.parse(fs.readFileSync(file, 'utf8')));
  }
}

module.exports = { verifyBook, verifyLocalMatn };

if (require.main === module) {
  verifyLocalMatn();
  console.log('PASS: three local source cards and 229 original EPUB pages verified.');
}
