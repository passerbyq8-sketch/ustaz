/* Additive room presentation. Existing account/sign-in and reconnect owners remain in charge. */
(function (global) {
  'use strict';
  const NativeSocket = global.WebSocket;
  const nativeFetch = global.fetch.bind(global);
  global.fetch = function (input, init) {
    const url = typeof input === 'string' ? input : input?.url;
    if (init?.method?.toUpperCase() === 'POST' && /\/api\/(?:rooms|war\/rooms)$/.test(String(url))) {
      try {
        const body = JSON.parse(init.body);
        const difficulty = global.KunuzJourney?.state.settings.difficulty;
        if (body.config && ['easy', 'medium', 'hard', 'mixed'].includes(difficulty)) init = { ...init, body: JSON.stringify({ ...body, config: { ...body.config, difficulty } }) };
      } catch (_) {}
    }
    return nativeFetch(input, init);
  };
  // Lang-rest 3 (2026-12-03): the admin card, its two questions and the removed player's notice in the reader's language.
  // The card is built here (no room-server text); each word goes through the page's display translator (KunuzUIText,
  // quest-i18n/<lang>.js; an Arabic reader loads no table and keeps the word as written) before a player's or a team's
  // name is joined to it, so a name is never translated. Hanna's card sits outside the translator's roots, hence here.
  const say = (text) => { try { return typeof global.KunuzUIText === 'function' ? global.KunuzUIText(text) : text; } catch (_) { return text; } };
  let current = null, visualKey = '', visualNode = null, loading = null, controls = null, scores = null, activeSocket = null, features = null, nothingToManage = false;
  function mount(node) {
    const journey = document.querySelector('.journey-app');
    // S8 (owner decision 6, 2026-11-30): in the Hanna room the room code and its start button come right under the
    // header, so the score and admin cards go after the room (#root), outside React's tree. The War room keeps them above.
    if (document.body.classList.contains('journey-room') && journey?.dataset.game === 'hanna' && document.getElementById('root')) { document.body.append(node); return; }
    (document.body.classList.contains('journey-room') ? journey || document.body : journey?.querySelector('main') || document.getElementById('root')?.parentNode || document.body).append(node);
  }
  // Lang-rest2 1 (2026-12-03, the owner's decision on Claude's advice): in the War room (Island War) the admin card stays
  // on top and is FOLDED by default: only its title shows, in the reader's language, and a tap on the title opens the card
  // and folds it again. Folded it is a compact bar (4px under the header, 5px inside) that ends above the War page's map
  // (the map starts 53px under the header at 390 and 64px at 1366; the bar is 41px), so it covers no part of the map.
  // Opened it is the card as it was (same margins, same buttons: kick and deduct unchanged). The open state is kept across
  // the card's repaints. Hanna's and the board's rooms keep their card as it was (the fold applies to the War room only).
  let foldOpen = false;
  // each room's card starts folded: the room socket's URL holds the room's code
  let foldRoom = '';
  const warRoom = () => document.body.classList.contains('journey-room') && document.querySelector('.journey-app')?.dataset.game === 'harb';
  function foldStyle() {
    if (document.getElementById('kfx-fold-style')) return;
    const css = document.createElement('style'); css.id = 'kfx-fold-style';
    const card = '.ezik-treasure-theme .journey-app section[data-kfx-controls][data-kfx-fold]';
    css.textContent = card + ' h2::after{content:none}' +
      card + ' .kfx-fold-toggle{flex:1;display:flex;align-items:center;gap:12px;margin:0;padding:0;border:0;background:none;color:inherit;font:inherit;text-align:start;cursor:pointer}' +
      card + ' .kfx-fold-toggle::after{content:"";flex:1;height:1px;background:rgba(30,86,160,.25)}' +
      card + ' .kfx-fold-mark{flex:none;order:2;width:9px;height:9px;border:solid currentColor;border-width:0 2px 2px 0;transform:translateY(-3px) rotate(45deg)}' +
      card + '[data-kfx-fold=open] .kfx-fold-mark{transform:translateY(2px) rotate(-135deg)}' +
      card + ' .kfx-fold-toggle:focus-visible{outline:2px solid #1e56a0;outline-offset:2px}' +
      card + '[data-kfx-fold=closed]{margin-top:4px;padding-top:5px;padding-bottom:5px}' +
      card + '[data-kfx-fold=closed] h2{margin-bottom:0}' +
      card + '[data-kfx-fold=closed] .kfx-fold-toggle{min-height:30px}' +
      card + '[data-kfx-fold=closed]>.j-secondary{display:none}';
    document.head.append(css);
  }
  function fold(card, title) {
    foldStyle();
    const toggle = document.createElement('button'); toggle.type = 'button'; toggle.className = 'kfx-fold-toggle';
    const label = document.createElement('span'); label.textContent = title.textContent;
    const mark = document.createElement('span'); mark.className = 'kfx-fold-mark'; mark.setAttribute('aria-hidden', 'true');
    toggle.append(label, mark); title.textContent = ''; title.append(toggle);
    card.id = 'kfx-admin-card'; toggle.setAttribute('aria-controls', card.id);
    const set = (open) => {
      foldOpen = open; card.dataset.kfxFold = open ? 'open' : 'closed'; toggle.setAttribute('aria-expanded', String(open));
      for (const b of Array.from(card.children)) if (b.classList.contains('j-secondary')) b.hidden = !open;
    };
    toggle.onclick = () => set(!foldOpen);
    set(foldOpen);
  }
  function paintControls() {
    if (controls) controls.remove(); controls = null;
    if (scores) scores.remove(); scores = null;
    if (!features || activeSocket?.readyState !== 1) return;
    if (current?.teams?.some(team => typeof team.score === 'number')) {
      scores = document.createElement('section'); scores.className = 'j-form-card'; scores.dataset.kfxScores = 'true';
      scores.setAttribute('aria-label', say('النقاط')); scores.setAttribute('aria-live', 'polite');
      // Owner decision 11 (2026-12-01): 0-9 for every reader (a translated reader had ar-KW digits here).
      for (const team of current.teams) { const row = document.createElement('p'); row.textContent = (team.name || team.n || '') + ' · ' + String(Number(team.score || 0)); scores.append(row); }
      mount(scores);
    }
    if (!features.host) return;
    controls = document.createElement('section'); controls.className = 'j-form-card'; controls.dataset.kfxControls = 'true';
    controls.setAttribute('aria-label', say('إدارة الغرفة'));
    const title = document.createElement('h2'); title.textContent = say('إدارة الغرفة'); controls.append(title);
    const add = (label, action) => { const b = document.createElement('button'); b.type = 'button'; b.className = 'j-secondary'; b.textContent = label; b.onclick = action; controls.append(b); };
    for (const member of features.members || []) add(say('طرد') + ' — ' + (member.name || say('مشاهد')), () => {
      if (global.confirm(say('تطرد هذا اللاعب؟'))) activeSocket.send(JSON.stringify({ t: 'kfxKick', target: member.id }));
    });
    if (features.deduct) for (const [slot, team] of (current?.teams || []).entries()) add(say('خصم نقاط') + ' — ' + (team.name || team.n || ''), () => {
      const input = global.prompt(say('كم نقطة تخصم؟')); if (input === null) return;
      const amount = Number(input.replace(/[٠-٩]/g, d => String('٠١٢٣٤٥٦٧٨٩'.indexOf(d))).replace(/[۰-۹]/g, d => String(d.charCodeAt(0) - 0x6f0))); // Arabic-Indic and Persian digits typed
      if (Number.isSafeInteger(amount) && amount > 0 && amount <= 1000000) activeSocket.send(JSON.stringify({ t: 'kfxDeduct', slot, amount }));
    });
    // F8: no member and nothing to deduct yet: mount no card that holds only its title. The flag keeps
    // the body observer below from repainting for a card that is absent on purpose.
    nothingToManage = controls.childElementCount === 1;
    if (nothingToManage) { controls = null; return; }
    if (warRoom()) fold(controls, title);
    // Native Hanna/Harb hide Journey's main area while keeping its header visible.
    mount(controls);
  }
  function kicked() {
    try { sessionStorage.setItem('kunuz_kicked_notice', say('أخرجك صاحب الغرفة')); } catch (_) {}
    location.replace('/quest.html');
  }
  function script(src) { return new Promise((resolve, reject) => { const el = document.createElement('script'); el.src = src; el.onload = resolve; el.onerror = reject; document.head.append(el); }); }
  async function renderer() {
    if (global.KZV) return global.KZV;
    if (!loading) loading = (async () => {
      // Direct Hanna join routes have no local Journey bank. Initialize only the shared visual renderer.
      if (!global.DATA) global.DATA = { cats: [], qs: [] };
      await script('/quest-theme/history.js?v=20261113-kfx-1');
      await script('/quest-visual.js?v=20261202-kr-1');
      const css = document.createElement('link'); css.rel = 'stylesheet'; css.href = '/quest-visual.css?v=20261202-kr-1'; document.head.append(css);
      return global.KZV;
    })();
    return loading;
  }
  // 45-3 (2026-12-01): a pattern question's options are drawn cells in both rooms. Each shown option is matched by
  // its text to the question's own cells (KZV.cellName). War: the engine's #ops .opt .tx through KZV.choice. Hanna:
  // a non-React cell inside each option and React's .bank-text span hidden (way (a)). Each option is named by its
  // cell; the buttons and their answers (pos) are untouched. Idempotent, so the body observer cannot loop.
  function paintOptions(q) {
    const v = q?.visual?.kind === 'pattern' && Array.isArray(q.visual.opts) ? q.visual : null;
    if (!v) {
      document.querySelectorAll('#root [data-kfx-cell]').forEach(cell => { const text = cell.previousElementSibling; if (text?.classList.contains('bank-text')) text.hidden = false; cell.remove(); });
      return;
    }
    const KZV = global.KZV;
    if (!KZV) { renderer().then(kzv => { if (kzv) paintOptions(current?.question || current?.game?.fight?.q); }).catch(() => {}); return; }
    const shim = { kzPack: { vis: v } }, cellOf = text => v.opts.findIndex(c => KZV.cellName(c) === text.trim());
    document.querySelectorAll('#ops .opt .tx').forEach(tx => {
      if (tx.classList.contains('kzv-choice')) return;
      const j = cellOf(tx.textContent);
      if (j < 0 || !KZV.choice(tx, shim, j)) return;
      tx.closest('.opt')?.setAttribute('aria-label', KZV.cellName(v.opts[j]));
    });
    document.querySelectorAll('#root [class*=_option_] > .bank-text').forEach(text => {
      const option = text.parentElement, j = cellOf(text.textContent);
      let cell = text.nextElementSibling?.matches('[data-kfx-cell]') ? text.nextElementSibling : null;
      if (j < 0) { if (cell) cell.remove(); text.hidden = false; return; }
      const name = KZV.cellName(v.opts[j]);
      if (!cell || cell.dataset.kfxCell !== String(j)) {
        if (cell) cell.remove();
        cell = document.createElement('span'); cell.dataset.kfxCell = String(j);
        if (!KZV.choice(cell, shim, j)) return;
        text.after(cell);
      }
      if (!text.hidden) text.hidden = true;
      if (option.getAttribute('aria-label') !== name) option.setAttribute('aria-label', name);
    });
  }
  function paintVisual() {
    const q = current?.question || current?.game?.fight?.q;
    paintOptions(q);
    const anchor = document.querySelector('[data-testid="question-prompt"]') || document.getElementById('qtext');
    if (!q?.visual || !anchor || anchor.closest('[hidden],.hidden')) { if (visualNode) visualNode.remove(); visualNode = null; visualKey = ''; return; }
    const key = JSON.stringify(q.visual);
    const revealed = ['beat2', 'reveal', 'result', 'end'].includes(current?.phase) || ['revealed', 'closed'].includes(q.stage);
    if (visualNode) visualNode.classList.toggle('kzv-revealed', revealed);
    if (visualKey === key && visualNode?.isConnected) return;
    visualKey = key;
    if (visualNode) visualNode.remove();
    visualNode = document.createElement('div'); visualNode.dataset.kfxVisual = 'true'; anchor.after(visualNode);
    const node = visualNode;
    renderer().then(v => { if (!node.isConnected) return; const row = [0, 0, 1, q.prompt || q.text || '', q.options || q.opts || [], 0, '', '', 'room-visual']; row.kzPack = { vis: q.visual }; v.show(row, undefined, undefined, node); node.classList.toggle('kzv-revealed', revealed); }).catch(() => { node.textContent = 'تعذّر عرض الصورة؛ أعد الاتصال.'; });
  }
  class RoomSocket extends NativeSocket {
    send(data) {
      try { const message = JSON.parse(data); if (message.t === 'hello') data = JSON.stringify({ ...message, kfx: 1 }); } catch (_) {}
      return super.send(data);
    }
    constructor(url, protocols) {
      super(url, protocols);
      if (!/\/ws\//.test(String(url))) return;
      this.addEventListener('message', event => {
        try {
          const message = JSON.parse(event.data);
          if (message.t === 'kfxKicked') { event.stopImmediatePropagation(); kicked(); return; }
          if (message.t === 'kfxState') { event.stopImmediatePropagation(); if (foldRoom !== this.url) { foldRoom = this.url; foldOpen = false; } activeSocket = this; features = message; paintControls(); return; }
          if (message.t === 'kfxAck' || message.t === 'kfxError') { event.stopImmediatePropagation(); return; }
          if (message.snapshot) { current = message.snapshot; setTimeout(() => { paintVisual(); paintControls(); }, 0); }
        } catch (_) {}
      });
      this.addEventListener('close', event => { if (event.code === 4003) kicked(); if (activeSocket === this) { features = null; paintControls(); } });
    }
  }
  global.WebSocket = RoomSocket;
  // characterData too (45-3): React can change an option's text in place, which adds no node.
  function observe() { new MutationObserver(() => { paintVisual(); if (features?.host && !nothingToManage && !controls?.isConnected || scores && !scores.isConnected) paintControls(); }).observe(document.body, { childList: true, subtree: true, characterData: true }); }
  if (document.body) observe(); else document.addEventListener('DOMContentLoaded', observe, { once: true });
})(window);
