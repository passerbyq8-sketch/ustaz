// The build supplies EZIK_USAGE_SECTIONS from config/usage-sections.json before this file.
(function (root) {
  'use strict';
  var anon = '';
  var lastSection = '';
  var lastAt = 0;
  var storageKey = 'ezik_usage_anon_v1';
  var repeatKey = 'ezik_usage_last_v1';
  var pathSection = '';
  var pathAt = 0;
  var pathCap = 30 * 60 * 1000;
  var notifKey = 'ezik_usage_notif_v1';
  var tapKey = 'ezik_usage_tap_v1';
  try {
    var previous = JSON.parse(root.sessionStorage.getItem(repeatKey) || 'null');
    if (previous && Object.prototype.hasOwnProperty.call(EZIK_USAGE_SECTIONS, previous.section)
      && Number.isFinite(previous.at)) { lastSection = previous.section; lastAt = previous.at; }
    if (previous && Object.prototype.hasOwnProperty.call(EZIK_USAGE_SECTIONS, previous.path)
      && Number.isFinite(previous.pathAt)) { pathSection = previous.path; pathAt = previous.pathAt; }
  } catch (_) {}

  // The shell hands over a press on a notification or a widget; the next section logged carries it as one count.
  // It waits in this tab's storage because a game or library page sends the reader home before anything is logged.
  try {
    root.addEventListener('ezik-scheduler', function (ev) {
      var d = ev && ev.detail;
      if (!d || d.channel !== 'ezik-scheduler' || d.v !== 1 || d.op !== 'open') return;
      try { root.sessionStorage.setItem(tapKey, '1'); } catch (_) {}
    });
  } catch (_) {}

  // side: a companion of the open just logged (the qibla panel inside prayer), not a move.
  function logSection(name, side) {
    try {
      if (typeof name !== 'string' || !Object.prototype.hasOwnProperty.call(EZIK_USAGE_SECTIONS, name)) return;
      var now = Date.now();
      // Only consecutive repeats are suppressed. A -> B -> A is three real opens.
      if (lastSection === name && now >= lastAt && now - lastAt < 5000) return;
      lastSection = name;
      lastAt = now;
      var event = { section: name };
      if (side === true) event.side = 1;
      else {
        // A gap above the cap is a new visit: no move, no stay, and one app open.
        if (pathSection && now >= pathAt && now - pathAt <= pathCap) {
          event.from = pathSection;
          event.gap = now - pathAt;
        } else {
          event.boot = 1;
          var shell = !!(root.ReactNativeWebView && root.ReactNativeWebView.postMessage);
          var agent = String(root.navigator && root.navigator.userAgent || '');
          // An iPad asks for desktop pages, so inside the shell its agent says Macintosh.
          event.plat = !shell ? 'w' : /iPhone|iPad|iPod|Macintosh/.test(agent) ? 'i' : 'a';
          if (typeof EZIK_APP_VERSION === 'string') event.appv = EZIK_APP_VERSION;
          try { if (root.localStorage.getItem(notifKey) === '1') event.notif = 1; } catch (_) {}
        }
        try {
          if (root.sessionStorage.getItem(tapKey) === '1') { root.sessionStorage.removeItem(tapKey); event.tap = 1; }
        } catch (_) {}
        pathSection = name;
        pathAt = now;
      }
      try { root.sessionStorage.setItem(repeatKey, JSON.stringify({ section: name, at: now, path: pathSection, pathAt: pathAt })); } catch (_) {}
      if (!anon) {
        try {
          var stored = root.localStorage.getItem(storageKey);
          if (/^[a-f0-9]{32}$/.test(stored || '')) anon = stored;
        } catch (_) {}
        if (!anon) {
          var bytes = new Uint8Array(16);
          root.crypto.getRandomValues(bytes);
          anon = Array.from(bytes, function (b) { return b.toString(16).padStart(2, '0'); }).join('');
          try { root.localStorage.setItem(storageKey, anon); } catch (_) {}
        }
      }
      event.anon = anon;
      var body = JSON.stringify(event);
      // text/plain avoids a preflight for Beacon. The route parses this tiny JSON string itself.
      if (root.navigator && typeof root.navigator.sendBeacon === 'function') {
        try { if (root.navigator.sendBeacon('/api/usage', body)) return; } catch (_) {}
      }
      if (typeof root.fetch === 'function') {
        root.fetch('/api/usage', { method: 'POST', body: body, keepalive: true,
          credentials: 'omit', referrerPolicy: 'no-referrer', headers: { 'Content-Type': 'text/plain;charset=UTF-8' } })
          .catch(function () {});
      }
    } catch (_) {}
  }

  root.logSection = logSection;
  // Direct visits and reloads of standalone pages count, as do links from outside Ezik.
  var pages = {
    '/quest.html': 'treasure', '/library.html': 'library',
    '/quest-ghaws.html': 'ghaws', '/quest-harb.html': 'harb',
    '/quest-test.html': 'test', '/quest-board.html': 'board',
    '/hanna-laha/': 'hanna', '/hanna-laha/index.html': 'hanna'
  };
  try { if (root.location) logSection(pages[root.location.pathname]); } catch (_) {}
  // Device check J5: the shell's press lands on whatever page is open. These pages are not the app, so they carry it home.
  try {
    var here = root.location && root.location.pathname;
    if (Object.prototype.hasOwnProperty.call(pages, here)) {
      root.addEventListener('ezik-scheduler', function (ev) {
        var d = ev && ev.detail;
        if (!d || d.channel !== 'ezik-scheduler' || d.v !== 1 || d.op !== 'open' || typeof d.route !== 'string') return;
        if (pages[here] === d.route) return;
        try { root.sessionStorage.setItem('ezik_open_after_v1', d.route); } catch (_) {}
        root.location.replace('/');
      });
    }
  } catch (_) {}
})(window);
