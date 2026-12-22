/* Baraem Ezik (KIDS2) - "complete the verse": the one engine of the memorizer's test and of the free practice game.
   It never types a letter of the Quran: every piece it shows is a contiguous slice of a verse of the app's own Quran
   file (text.slice(a, b)), cut only at a space.
   The rules: a verse is used only when it has four words or more and its text is not repeated in the part; the ending
   left out is the verse's last word or its last two words; the two wrong choices are the endings of two other verses of
   the same part, different from the true one and from each other once the marks are taken off, and near it in length;
   the place of the true choice is random; no verse comes twice in one attempt.
   Runs in the page (BRM.Quiz) and in node (module.exports) so a script can prove it. No Arabic literal in this file. */
(function (root) {
  'use strict';
  // letters only: marks, pause signs, tatweel and spaces off; the alef forms folded (for comparing two endings)
  function bare(s) { return String(s).replace(/[^\u0621-\u063A\u0641-\u064A\u0671-\u06D3]/g, '').replace(/[\u0622\u0623\u0625\u0671]/g, '\u0627'); }
  // the words of a verse: [start, end) of every token that carries a letter (a pause sign standing alone is not a word)
  function words(text) {
    var out = [], re = /\S+/g, m;
    while ((m = re.exec(text))) if (bare(m[0]).length) out.push([m.index, m.index + m[0].length]);
    return out;
  }
  // verses: [{ s, a, text }] of one part. The verses a question may be made of.
  function eligible(verses) {
    var seen = {}, i, k;
    for (i = 0; i < verses.length; i++) { k = bare(verses[i].text); seen[k] = (seen[k] || 0) + 1; }
    return verses.filter(function (v) { return words(v.text).length >= 4 && seen[bare(v.text)] === 1; });
  }
  // a verse cut before its last k words: the piece shown, and the ending left out (both slices of the verse)
  function cut(v, k) {
    var w = words(v.text), at = w[w.length - k][0];
    return { s: v.s, a: v.a, text: v.text, k: k, at: at, prompt: v.text.slice(0, at - 1), ending: v.text.slice(at) };
  }
  function shuffle(list, rnd) { var a = list.slice(), i, j, x; for (i = a.length - 1; i > 0; i--) { j = Math.floor(rnd() * (i + 1)); x = a[i]; a[i] = a[j]; a[j] = x; } return a; }
  // one question on verse v, with two wrong endings from the pool (the part's other eligible verses); null when none fits
  function question(v, pool, rnd) {
    var w = words(v.text), last = bare(v.text.slice(w[w.length - 1][0])), k = (last.length <= 3 || rnd() < 0.35) ? 2 : 1, tries;
    for (tries = 0; tries < 2; tries++) {
      var q = cut(v, k), tb = bare(q.ending), pb = bare(q.prompt), cands = [], i;
      for (i = 0; i < pool.length; i++) {
        var o = pool[i]; if (o === v || (o.s === v.s && o.a === v.a)) continue;
        var c = cut(o, k), cbr = bare(c.ending);
        if (cbr === tb || bare(c.prompt) === pb) continue;   // not the same ending, and not a verse that begins the same way
        cands.push({ s: o.s, a: o.a, text: c.ending, bare: cbr, d: Math.abs(cbr.length - tb.length) });
      }
      cands = shuffle(cands, rnd).sort(function (x, y) { return x.d - y.d; });
      var near = shuffle(cands.slice(0, 14), rnd), picked = [];
      for (i = 0; i < near.length && picked.length < 2; i++) if (!picked.length || picked[0].bare !== near[i].bare) picked.push(near[i]);
      if (picked.length === 2) {
        var choices = shuffle([{ text: q.ending, right: true, s: v.s, a: v.a }, { text: picked[0].text, right: false, s: picked[0].s, a: picked[0].a }, { text: picked[1].text, right: false, s: picked[1].s, a: picked[1].a }], rnd);
        return { s: v.s, a: v.a, text: v.text, k: k, prompt: q.prompt, ending: q.ending, choices: choices };
      }
      k = k === 1 ? 2 : 1;   // the other cut, once
    }
    return null;
  }
  // an attempt: n questions on the part's verses, random, no verse twice
  function attempt(verses, n, rnd) {
    rnd = rnd || Math.random;
    var pool = eligible(verses), order = shuffle(pool, rnd), out = [], i;
    for (i = 0; i < order.length && out.length < n; i++) { var q = question(order[i], pool, rnd); if (q) out.push(q); }
    return out;
  }
  var Quiz = { bare: bare, words: words, eligible: eligible, cut: cut, question: question, attempt: attempt };
  if (typeof module !== 'undefined' && module.exports) module.exports = Quiz;
  if (root && root.BRM) root.BRM.Quiz = Quiz;
})(typeof window !== 'undefined' ? window : null);
