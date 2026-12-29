/* Baraem Ezik (KIDS2) - the parents' corner, behind a sum only a grown-up answers quickly, and the screen a child sees
   when the day's time is up. Quiet and plain: no companion voice in the corner. The child's name, age, time, progress
   and the recorded message stay on this device: nothing here sends anything anywhere. No Arabic literal in this file. */
(function () {
  'use strict';
  var B = window.BRM, h = B.h, t = B.t, icon = B.icon;
  // The corner stays open across a visit to a screen it opened itself (the child's own form, the sources page), and across
  // nothing else: it remembers that screen's name, and comes back open only when that screen is the one being left.
  var keepOpen = null;

  function plate() { return h('div', { class: 'plate', style: 'background-image:' + B.url('entry') }); }
  function PR() { return B.content.parents || {}; }

  // ---------- the recorded message: one recording in the section's own database, heard once after the next greeting ----------
  var VKEY = B.KEY.voice, noteAudio = null, noteUrl = null;
  function canRecord() { try { return !!(window.indexedDB && window.MediaRecorder && navigator.mediaDevices && navigator.mediaDevices.getUserMedia); } catch (e) { return false; } }
  function db() { return new Promise(function (res, rej) { var r; try { r = indexedDB.open(B.DB, 1); } catch (e) { rej(e); return; } r.onupgradeneeded = function () { r.result.createObjectStore('note'); }; r.onsuccess = function () { res(r.result); }; r.onerror = function () { rej(r.error); }; }); }
  function tx(mode, fn) {
    return db().then(function (d) { return new Promise(function (res, rej) { var x, out; try { x = d.transaction('note', mode); out = fn(x.objectStore('note')); } catch (e) { d.close(); rej(e); return; } x.oncomplete = function () { d.close(); res(out && out.result); }; x.onerror = x.onabort = function () { d.close(); rej(x.error); }; }); });
  }
  function noteStop() { if (noteAudio) { try { noteAudio.pause(); } catch (e) {} noteAudio.onended = noteAudio.onerror = null; noteAudio = null; } if (noteUrl) { try { URL.revokeObjectURL(noteUrl); } catch (e) {} noteUrl = null; } }
  function notePlay(end) {
    noteStop(); var done = false, fin = function () { if (done) return; done = true; noteStop(); if (end) end(); };
    tx('readonly', function (s) { return s.get('msg'); }).then(function (v) {
      if (!v || !v.blob) return fin();
      B.stopVoice(); noteUrl = URL.createObjectURL(v.blob); noteAudio = new Audio(noteUrl); noteAudio.muted = !!B.muted; noteAudio.onended = fin; noteAudio.onerror = fin;
      var p = noteAudio.play(); if (p && p.catch) p.catch(fin);
    }).catch(fin);
    return { stop: fin };
  }
  B.voiceNote = {
    has: function () { var f = B.LS.get(VKEY, null); return !!(f && f.at); },
    pending: function () { var f = B.LS.get(VKEY, null); return !!(f && f.at && f.pending); },
    playOnce: function (then) { var f = B.LS.get(VKEY, null); if (!f || !f.pending) { if (then) then(); return; } f.pending = false; B.LS.set(VKEY, f); notePlay(then); },
    stop: noteStop
  };

  // ---------- the gate ----------
  function gate(el, body, open) {
    var a = 0, b = 0, ask = h('p', { class: 'read pr-ask' }), input = h('input', { class: 'f-input pr-in', type: 'text', inputmode: 'numeric', maxlength: '3', autocomplete: 'off', 'aria-label': t('parents.gate.title') });
    var bad = h('p', { class: 'read small pr-bad', role: 'alert', hidden: true, text: t('parents.gate.wrong') });
    function roll() { a = 6 + Math.floor(Math.random() * 4); b = 6 + Math.floor(Math.random() * 4); ask.textContent = B.fill(t('parents.gate.ask'), { a: B.num(a), b: B.num(b) }); el.setAttribute('data-gate', a + 'x' + b); input.value = ''; }
    function enter() {
      var v = Number(B.digits(input.value));
      if (input.value && v === a * b) { open(); return; }
      bad.hidden = false; card.classList.remove('nope'); void card.offsetWidth; card.classList.add('nope'); roll();
    }
    input.addEventListener('input', function () { var d = B.digits(input.value).slice(0, 3); input.value = d ? B.num(d) : ''; });
    var card = h('form', { class: 'panel orn pr-gate', novalidate: true, onsubmit: function (e) { e.preventDefault(); enter(); } },
      h('div', { class: 'pr-gate-ic' }, icon('shield')), h('h2', { text: t('parents.gate.title') }), ask, input, bad,
      h('button', { class: 'btn', type: 'submit', 'data-act': 'gate-enter', text: t('parents.gate.enter') }));
    body.textContent = ''; body.appendChild(card); roll();
  }

  // ---------- the corner ----------
  B.screens.parents = function () {
    var body = h('div', { class: 'body pr-body' }), el = h('section', null, plate(), B.bar(t('parents.title'), { end: h('span', { style: 'width:calc(46 * var(--u))' }) }), body), gone = false, rec = null, recTm = null;
    var opened = !!keepOpen && B.current() === keepOpen; keepOpen = null;
    function card(title, cls) { var c = h('div', { class: 'panel pr-card ' + (cls || '') }, h('h2', { text: title })); body.appendChild(c); return c; }
    function minutes(n) { return n === 60 ? t('parents.time.hour') : B.plural('minute', n); }

    function childCard() {
      var c = B.child(); if (!c) return;
      var box = card(t('parents.child.title'), 'pr-child');
      box.appendChild(h('div', { class: 'pr-row' }, B.img('face-' + B.companion(), 'pr-face'), h('span', { class: 'pr-who' }, h('b', { text: c.name }), h('small', null, h('span', { text: t(c.gender === 'girl' ? 'entry.gender.girl' : 'entry.gender.boy') }), h('i', { class: 'pr-age', text: B.num(c.age) }))),
        h('button', { class: 'btn s quiet', type: 'button', 'data-act': 'child-edit', onclick: function () { keepOpen = 'entry'; B.go('entry', { change: true, to: 'parents' }); } }, icon('pencil'), h('span', { text: t('parents.child.edit') }))));
    }
    function timeCard() {
      var box = card(t('parents.time.title'), 'pr-time'), row = h('div', { class: 'pr-chips', role: 'group', 'aria-label': t('parents.time.title') }), s = B.settings();
      (PR().timeOptions || []).forEach(function (m) {
        row.appendChild(h('button', { class: 'pr-chip', type: 'button', 'data-min': String(m), 'aria-pressed': String((s.limit || 0) === m), text: m ? minutes(m) : t('parents.time.none'),
          onclick: function () { var x = B.settings(); x.limit = m; B.setSettings(x); var b = row.children, i; for (i = 0; i < b.length; i++) b[i].setAttribute('aria-pressed', String(Number(b[i].getAttribute('data-min')) === m)); el.setAttribute('data-limit', String(m)); } }));
      });
      box.appendChild(row); el.setAttribute('data-limit', String(s.limit || 0));
    }
    // ORDER KIDS18, N1: story after story, the same switch as on a last card, with the line that says what it does
    function chainCard() {
      var box = h('div', { class: 'panel pr-card pr-chain' }), sw = h('button', { class: 'pr-line pr-swrow', type: 'button', role: 'switch', 'data-act': 'chain-switch', onclick: function () { B.setChain(!B.chainOn()); paint(); } }, h('b', { text: t('chain.title') }), h('span', { class: 'pr-sw', 'aria-hidden': 'true' }, h('i')));
      function paint() { sw.setAttribute('aria-checked', String(B.chainOn())); }
      box.appendChild(sw); box.appendChild(h('p', { class: 'read small pr-chl', text: t('chain.line') })); body.appendChild(box); paint();
    }
    // The apples of the tree, each with its switch; under the prayer's apple the four lessons of its door, each by its card's
    // title; the lessons' apple has no switch of its own (it hangs while one of its lessons is shown), its lessons stand under
    // its name; the dress lesson is on for a girl and off for a boy until the parents say otherwise; last, the deed of the day.
    function sectionsCard() {
      var keys = (B.sectionKeys || []).filter(function (k) { return B.has(k); }); if (keys.length < 2) return;
      var box = card(t('parents.sections.title'), 'pr-secs'), list = h('div', { class: 'pr-list' }), sw = {}, lsw = {}, ysw = null;
      function paint() {
        var hid = B.settings().hidden, shown = B.sections().map(function (f) { return f.k; });
        Object.keys(sw).forEach(function (k) { var on = !hid[k]; sw[k].setAttribute('aria-checked', String(on)); sw[k].disabled = on && shown.length <= 1; });   // one apple always stays
        Object.keys(lsw).forEach(function (k) { var on = B.lessonShown(k); lsw[k].setAttribute('aria-checked', String(on)); lsw[k].disabled = on && B.DOOR_OF[k] === 'durus' && shown.length <= 1 && B.doorCards('durus').length <= 1; });
        if (ysw) ysw.setAttribute('aria-checked', String(!hid.yawmi));
        el.setAttribute('data-shown', shown.join(','));
        el.setAttribute('data-lessons', (B.LESSON_KEYS || []).filter(function (k) { return B.lessonShown(k); }).join(','));
      }
      function row(sec, label, flip, sub) { return h('button', { class: 'pr-line pr-swrow' + (sub ? ' sub' : ''), type: 'button', role: 'switch', 'data-sec': sec, onclick: function () { flip(); paint(); } }, h('span', { text: label }), h('span', { class: 'pr-sw', 'aria-hidden': 'true' }, h('i'))); }
      function flipKey(k) { return function () { var x = B.settings(); if (x.hidden[k]) delete x.hidden[k]; else x.hidden[k] = 1; B.setSettings(x); }; }
      function lessonRow(k) { lsw[k] = row('l.' + k, t(B.DOOR_OF[k] + '.' + k), function () { var x = B.settings(); x.hidden['l.' + k] = B.lessonShown(k) ? 1 : 0; B.setSettings(x); }, true); list.appendChild(lsw[k]); }
      keys.forEach(function (k) {
        if (k === 'durus') { list.appendChild(h('div', { class: 'pr-line pr-subh', 'data-group': 'durus' }, h('span', { text: t('durus.title') }))); (B.DOORS.durus || []).forEach(lessonRow); return; }
        sw[k] = row(k, t('home.' + k), flipKey(k)); list.appendChild(sw[k]);
        if (k === 'prayer') (B.DOORS.salah || []).forEach(function (c) { if (c !== 'sifa') lessonRow(c); });
      });
      if (B.has('yawmi')) { ysw = row('yawmi', t('home.yawmi'), flipKey('yawmi')); list.appendChild(ysw); }
      box.appendChild(list); paint();
    }
    // the way to the sources page (the page itself is built from the lead's sources file)
    function sourcesCard() {
      var box = card(t('sources.title'), 'pr-src');
      box.appendChild(h('button', { class: 'btn s quiet', type: 'button', 'data-act': 'sources', onclick: function () { keepOpen = 'sources'; B.go('sources'); } }, icon('book'), h('span', { text: t('sources.open') })));
    }
    // KIDS11: the way to the sheet of what is kept on this device (the sheet itself is in offline.js, fetched when it is opened)
    function offlineCard() {
      var box = card(t('parents.offline.title'), 'pr-off');
      box.appendChild(h('button', { class: 'btn s quiet', type: 'button', 'data-act': 'offline', onclick: function () { keepOpen = 'offline'; B.offOpen = true; B.go('offline'); } }, icon('keep'), h('span', { text: t('parents.offline.title') })));
    }
    function reportCard() {
      var box = card(t('parents.report.title'), 'pr-report'), days = B.days(), sum = { time: 0, surahs: 0, adhkar: 0, stories: 0, prayer: 0, games: 0 }, d = new Date(), i, key, r, any = false;
      B.clock.flush(); days = B.days();
      for (i = 0; i < 7; i++) {
        key = d.getFullYear() + '-' + ('0' + (d.getMonth() + 1)).slice(-2) + '-' + ('0' + d.getDate()).slice(-2); r = days[key];
        if (r) { sum.time += Number(r.sec) || 0; ['surahs', 'adhkar', 'stories', 'prayer', 'games'].forEach(function (k) { sum[k] += Number(r[k]) || 0; }); }
        d.setDate(d.getDate() - 1);
      }
      var list = h('div', { class: 'pr-list' });
      (PR().report || []).forEach(function (k) {
        var v = k === 'time' ? Math.round(sum.time / 60) : sum[k]; if (v) any = true;
        list.appendChild(h('div', { class: 'pr-line', 'data-row': k, 'data-v': String(v) }, h('span', { text: t('parents.report.' + k) }), h('b', { text: k === 'time' ? B.plural('minute', v) : B.num(v) })));
      });
      if (any) box.appendChild(list); else box.appendChild(h('p', { class: 'read small pr-none', text: t('parents.report.empty') }));
      el.setAttribute('data-report', any ? '1' : '0');
    }
    function voiceCard() {
      if (!canRecord()) return;
      var box = card(t('parents.voice.title'), 'pr-voice'), row = h('div', { class: 'pr-acts' }), time = h('span', { class: 'label pr-rec-t', hidden: true }), play = null;
      box.appendChild(h('p', { class: 'read small', text: t('parents.voice.body') })); box.appendChild(row);
      function btn(act, ic, label, cls, fn) { return h('button', { class: 'btn s ' + (cls || 'quiet'), type: 'button', 'data-act': act, onclick: fn }, icon(ic), h('span', { text: label })); }
      function stopRec() { clearInterval(recTm); if (rec) { var r = rec; rec = null; try { if (r.mr.state !== 'inactive') r.mr.stop(); } catch (e) {} } }
      function paint() {
        row.textContent = ''; el.setAttribute('data-voice', rec ? 'recording' : B.voiceNote.has() ? 'kept' : 'none');
        if (rec) { time.hidden = false; row.appendChild(btn('voice-stop', 'stop', t('parents.voice.stop'), '', stopRec)); row.appendChild(time); return; }
        time.hidden = true;
        row.appendChild(btn('voice-record', 'mic', t('parents.voice.record'), B.voiceNote.has() ? 'quiet' : 'leaf', start));
        if (B.voiceNote.has()) {
          row.appendChild(btn('voice-play', 'sound', t('parents.voice.play'), 'quiet', function () { if (play) { play.stop(); play = null; return; } play = notePlay(function () { play = null; }); }));
          row.appendChild(btn('voice-delete', 'trash', t('parents.voice.delete'), 'quiet', function () { noteStop(); tx('readwrite', function (s) { return s.delete('msg'); }).catch(function () {}).then(function () { B.LS.del(VKEY); if (!gone) paint(); }); }));
        }
      }
      function start() {
        if (rec) return; noteStop(); B.stopVoice();
        navigator.mediaDevices.getUserMedia({ audio: true }).then(function (stream) {
          if (gone) { stream.getTracks().forEach(function (x) { x.stop(); }); return; }
          var chunks = [], mr = new MediaRecorder(stream), t0 = Date.now(); rec = { mr: mr };
          mr.ondataavailable = function (e) { if (e.data && e.data.size) chunks.push(e.data); };
          mr.onstop = function () {
            stream.getTracks().forEach(function (x) { x.stop(); }); clearInterval(recTm); rec = null;
            var blob = new Blob(chunks, { type: mr.mimeType || 'audio/webm' });
            if (!blob.size) { if (!gone) paint(); return; }
            tx('readwrite', function (s) { return s.put({ blob: blob, at: Date.now() }, 'msg'); }).then(function () { B.LS.set(VKEY, { at: Date.now(), pending: true }); }).catch(function () {}).then(function () { if (!gone) paint(); });
          };
          mr.start(); time.textContent = B.num(0); paint();
          recTm = setInterval(function () { var s = Math.floor((Date.now() - t0) / 1000); time.textContent = B.num(s); if (s >= 60) stopRec(); }, 250);   // a message is a minute at most
        }).catch(function () { rec = null; if (!gone) paint(); });
      }
      paint(); box._stop = stopRec;
      return box;
    }
    function resetCard() {
      var box = card(t('parents.reset.title'), 'pr-reset');
      box.appendChild(h('button', { class: 'btn s coral', type: 'button', 'data-act': 'reset', onclick: function () {
        B.sheet({ name: 'reset', icon: 'trash', title: t('parents.reset.title'), body: t('parents.reset.body'),
          actions: [{ label: t('parents.reset.do'), cls: 'coral', act: 'reset-do', run: function () { noteStop(); B.eraseAll().then(function () { location.replace(B.BASE); }); } }, { label: t('common.cancel'), cls: 'quiet', act: 'reset-cancel' }] });
      } }, icon('trash'), h('span', { text: t('parents.reset.do') })));
    }
    var vbox = null;
    function open() {
      opened = true; el.setAttribute('data-open', '1'); body.textContent = '';
      childCard(); timeCard(); chainCard(); sectionsCard(); offlineCard(); reportCard(); vbox = voiceCard() || null; sourcesCard(); resetCard();
      body.appendChild(h('p', { class: 'src-line pr-privacy' }, icon('shield'), h('span', { text: t('parents.privacy') })));
    }
    if (opened) open(); else gate(el, body, open);
    return { el: el, leave: function () { gone = true; if (vbox && vbox._stop) vbox._stop(); noteStop(); }, hide: function () { if (vbox && vbox._stop) vbox._stop(); noteStop(); } };
  };

  // ---------- the day's time is up ----------
  B.screens.timeup = function () {
    var el = h('section', null, plate(),
      h('div', { class: 'body tu-body' },
        h('div', { class: 'panel orn tu-card' }, h('div', { class: 'tu-pic' }, B.img('timeup')), h('h1', { text: t('time.up.title') }), h('p', { class: 'read', text: t('time.up.body') }),
          h('div', { class: 'tu-acts' },
            h('button', { class: 'btn', type: 'button', 'data-act': 'exit', onclick: function () { B.backToEzik(); } }, h('span', { text: t('home.exit') }), icon('door')),
            h('button', { class: 'btn quiet', type: 'button', 'data-go': 'parents', onclick: function () { B.go('parents'); } }, icon('shield'), h('span', { text: t('home.parents') }))))));
    return { el: el, enter: function () { if (!B.clock.over()) { B.go('home', null, { replace: true }); return; }   // the limit was lifted in the parents' corner
      var id = PR().timeUpLine; if (id) B.line(id); } };
  };
})();
