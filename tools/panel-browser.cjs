// Local Chromium test of the owner's control panel at phone width. Every figure below is test data
// that exists only in this file. Screenshots go to PANEL_SHOTS when it is set.
'use strict';
const fs = require('node:fs');
const http = require('node:http');
const path = require('node:path');
const assert = require('node:assert/strict');
const root = path.resolve(__dirname, '..');
const shots = process.env.PANEL_SHOTS || '';
function playwright() {
  for (const candidate of [process.env.EZIK_PLAYWRIGHT, 'playwright',
    'C:/Users/passe/projects/ustaz-check88/check88/node_modules/playwright'].filter(Boolean)) {
    try { return require(candidate); } catch {}
  }
  throw Error('Set EZIK_PLAYWRIGHT to an installed Playwright module');
}
const types = ['complaint', 'suggestion', 'bug'];
const feedback = Array.from({ length: 24 }, (_, i) => ({ id: 'f' + i, state: i < 3 ? 'new' : i < 6 ? 'read' : 'answered', hasSender: i !== 5,
  type: types[i % 3], reason: '', text: 'TEST message ' + i + ' '.repeat(2) + 'x'.repeat(i * 20), contact: '', ts: '2026-11-02T08:00:00Z', appv: 'ezik-v132', source: '' }));
const reports = Array.from({ length: 4 }, (_, i) => ({ id: 'r' + i, state: i < 2 ? 'new' : 'read', hasSender: false, type: '',
  reason: ['wrong_info', 'wrong_ruling', 'inappropriate', 'other'][i], text: i === 3 ? '' : 'TEST note', contact: '', ts: '2026-11-02T08:00:00Z', appv: 'ezik-v132',
  source: i === 2 ? 'ghaws-question' : 'chat', userHead: 'TEST question ' + i, aiHead: i === 2 ? '' : 'TEST answer '.repeat(30), band: 'adult', mode: 'chat' }));
const answers = Array.from({ length: 30 }, (_, i) => ({ trace: 't' + i, at: Date.UTC(2026, 10, 2, 20, 60 - i), route: i % 3 ? 'DEEN' : 'GEN', path: ['bw2', 'free-brain', 'stored'][i % 3],
  depth: i % 2 ? 'deep' : 'brief', status: i === 4 ? 'open' : 'ended', flags: i % 7 === 0 ? ['refusal_fallback'] : [], cited: i % 4, first_byte_ms: 900 + i * 40, q_words: 5 + i, out_chars: 300, outcome: i % 7 === 0 ? 'nofind' : i === 4 ? 'fault' : 'done' }));
// The real section names, so the pictures show the words the owner reads; the figures are invented.
const labels = require('../config/usage-sections.json');
const ago = (n) => new Date(Date.now() - n * 86400000).toISOString().slice(0, 10).replace(/-/g, '');
const SINCE = { path: ago(4), zad: ago(4), baraem: ago(4) };
const sections = Object.keys(labels).map((section, i) => [section, labels[section], Math.max(3, 260 - i * i), Math.max(2, 90 - i * 3)])
  .map((r) => (r[0] === 'calc' ? [r[0], r[1], 0, 0] : r));
const row = ([section, label, opens, devices], i) => ({ section, label, opens, devices,
  opensBefore: SINCE[section] ? 0 : Math.round(opens * (i % 3 ? 0.8 : 1.3)), since: SINCE[section] || null });
const board = { since: '20261101', today: ago(0), iosGap: null, active: 142, activeBefore: 220, opens: 300, opensBefore: 480, d1: { cohort: 80, returned: 30 }, d1Before: { cohort: 70, returned: 25 }, d7: { cohort: 36, returned: 18 }, d7Before: null,
  trend: Array.from({ length: 30 }, (_, i) => ({ day: ago(29 - i), devices: i === 29 ? 142 : 140 + ((i * 37) % 90) })),
  paths: Array.from({ length: 7 }, (_, i) => ({ from: Object.values(labels)[i], to: Object.values(labels)[i + 3], n: 50 - i })),
  hours: Array.from({ length: 24 }, (_, h) => (h * 7) % 20), stays: [{ label: labels.chat, n: 20, mean: 200, median: 120 }],
  platforms: { a: 62, i: 31, w: 7 }, versions: [{ v: 'ezik-v132', n: 80 }], notif: { on: 58, of: 100 }, taps: { n: 12, since: ago(4) } };
const items = sections.map(row);
const usage = { ok: true, kind: 'usage', approximate: true, board, games: items.filter(r => ['ghaws', 'harb', 'test', 'board', 'hanna'].includes(r.section)), items };
const week = { ok: true, kind: 'usage', items };
const chat = { ok: true, kind: 'usage-chat', read: 100, total: 184, noFind: 9, noSource: 11, faults: 2, firstMs: 7900, slowMs: 21000, top: [{ k: 'DEEN', n: 60 }, { k: 'GEN', n: 31 }] };
const versions = { ok: true, kind: 'version-devices', active: 286, known: 270, unknown: 16, current: 40, old: 230, other: 0, stuck: 21, baseline: 'ezik-v158', currentVersion: 'ezik-v190',
  versions: Array.from({ length: 12 }, (_, i) => ({ v: 'ezik-v' + (190 - i), n: 40 - i * 3 })) };
const reads = [], saves = [];
let settings = { schema: 1, revision: 0, sections: {}, campaign: null };
const server = http.createServer((req, res) => {
  const url = new URL(req.url, 'http://localhost');
  if (url.pathname === '/api/inbox') {
    let body = '';
    req.on('data', chunk => { body += chunk; });
    req.on('end', () => {
      const d = JSON.parse(body || '{}');
      reads.push(d);
      res.setHeader('Content-Type', 'application/json');
      const send = (o) => res.end(JSON.stringify(Object.assign({ ok: true }, o)));
      if (d.action === 'mine') return send({ unseen: 0, items: [] });
      if (d.action === 'read') {
        const row = feedback.concat(reports).find(r => r.id === d.id);
        row.state = row.state === 'new' ? 'read' : row.state;
        return send({ item: { ...row, from: 'test@example.invalid', user: 'TEST full question', ai: 'TEST full answer' }, reply: null });
      }
      if (d.action === 'reply') return send({ id: d.id, reply: { text: d.text, at: '' }, state: 'answered' });
      if (d.action === 'delete') {
        const list = d.kind === 'reports' ? reports : feedback;
        const n = d.all ? list.length : d.ids.length;
        if (d.all) list.length = 0; else d.ids.forEach(id => list.splice(list.findIndex(r => r.id === id), 1));
        return send({ kind: d.kind, deleted: n, unread: 0 });
      }
      if (d.kind === 'overview') return send({ kind: 'overview', day: ago(0), usage, week, chat, chatBefore: { ...chat, noFind: 5 }, unread: { feedback: 3, reports: 2 } });
      if (d.kind === 'usage') return send(usage);
      if (d.kind === 'usage-chat') return send(chat);
      if (d.kind === 'version-devices') return send(versions);
      if (d.kind === 'answers') return send({ kind: 'answers', window: 200, total: answers.length, items: answers });
      const list = d.kind === 'reports' ? reports : feedback;
      return send({ kind: d.kind, window: 200, unread: list.filter(r => r.state === 'new').length, total: list.length, stored: list.length, items: list.slice(0, d.limit === undefined ? 200 : d.limit) });
    });
    return;
  }
  if (url.pathname === '/api/panel-health' || url.pathname === '/api/panel-settings') {
    let body = '';
    req.on('data', chunk => { body += chunk; });
    req.on('end', () => {
      const d = JSON.parse(body || '{}');
      res.setHeader('Content-Type', 'application/json');
      if (req.method === 'GET') { res.end(JSON.stringify(settings)); return; }
      if (url.pathname === '/api/panel-health') { res.end(JSON.stringify({ ok: true, limitUsd: 10, alerts: [] })); return; }
      if (d.action === 'save' && d.document) settings = d.document;
      saves.push(d);
      res.end(JSON.stringify({ ok: true, document: settings }));
    });
    return;
  }
  if (url.pathname.startsWith('/api/') || url.pathname === '/sw.js') { res.writeHead(404); res.end(); return; }
  let file = path.resolve(root, '.' + decodeURIComponent(url.pathname));
  if (file !== root && !file.startsWith(root + path.sep)) { res.writeHead(404); res.end(); return; }
  if (fs.existsSync(file) && fs.statSync(file).isDirectory()) file = path.join(file, 'index.html');
  fs.readFile(file, (err, data) => {
    if (err) { res.writeHead(404); res.end(); return; }
    res.setHeader('Content-Type', { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css', '.json': 'application/json', '.svg': 'image/svg+xml' }[path.extname(file)] || 'application/octet-stream');
    res.end(data);
  });
});

(async () => {
  await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
  const origin = 'http://127.0.0.1:' + server.address().port;
  const browser = await playwright().chromium.launch({ headless: true, args: ['--mute-audio'] });
  try {
    const context = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, hasTouch: true, serviceWorkers: 'block', reducedMotion: process.env.PANEL_REDUCED ? 'reduce' : 'no-preference' });
    await context.route('**/*', route => route.request().url().startsWith(origin) ? route.continue() : route.abort());
    await context.addInitScript(() => {
      localStorage.setItem('child_profile', JSON.stringify({ name: 'TEST', age: 30, birthYear: 1996, pid: 'panel-test', gender: 'female' }));
      localStorage.setItem('ezik_ai_consent_v1', JSON.stringify({ status: 'granted', version: '2026-11-02-1', pid: 'panel-test' }));
      localStorage.setItem('ezik_auth_session_v1', JSON.stringify({ session: 'OWNER_TEST_ONLY', email: 'test@example.invalid' }));
      localStorage.setItem('ezik.tour.v1.seen', '1');
      if (location.pathname === '/') sessionStorage.setItem('ezik_resume_section_v1', 'home');
    });
    const page = await context.newPage();
    const errors = [];
    page.on('pageerror', e => errors.push(e.message));
    const shot = async (name) => { if (shots) await page.screenshot({ path: path.join(shots, name + '.png'), fullPage: false }); };
    // The whole page, not only the screen: the scroller is stretched for one picture.
    const longShot = async (name) => {
      if (!shots) return;
      const h = await page.evaluate(() => document.querySelector('.ezcp-scroll').scrollHeight + 200);
      await page.setViewportSize({ width: 390, height: Math.min(h, 3600) });
      await page.waitForTimeout(150);
      await shot(name);
      await page.setViewportSize({ width: 390, height: 844 });
    };
    const fit = async (where) => {
      const bad = await page.evaluate(() => {
        const out = [];
        if (document.documentElement.scrollWidth > innerWidth) out.push('page wider than screen ' + document.documentElement.scrollWidth);
        for (const el of document.querySelectorAll('.ezcp button, .ezcp a, .ezcp input, .ezcp select, .ezcp summary')) {
          const r = el.getBoundingClientRect();
          if (r.width === 0 || getComputedStyle(el).position === 'fixed') continue;
          const small = el.type === 'checkbox' ? false : (r.height < 44 || r.width < 44);
          if (small) out.push((el.className || el.tagName) + ' ' + Math.round(r.width) + 'x' + Math.round(r.height));
          if (el.tagName === 'BUTTON' && !(el.textContent.trim() || el.getAttribute('aria-label'))) out.push('unnamed button');
        }
        return out;
      });
      assert.deepEqual(bad, [], where);
    };
    const nav = (n) => page.locator('.ezcp-nav button').nth(n);
    await page.goto(origin + '/', { waitUntil: 'domcontentloaded' });
    await page.waitForFunction(() => !!document.querySelector('[data-ez110-tile], [data-ezik-home-module], .ezw-tab'));
    await page.evaluate(() => window.dispatchEvent(new CustomEvent(SHELL_SCHED_CHANNEL, {
      detail: { channel: SHELL_SCHED_CHANNEL, v: SHELL_SCHED_VERSION, op: 'open', route: 'chat' } })));
    await page.locator('.ezc-rail button.ezc-icon').first().click();
    // The drawer keeps the old row in the page, hidden, beside the one a finger meets.
    const door = page.locator('.ezc-drawer button:visible', { hasText: 'لوحة التحكم' });
    await door.click();

    await page.locator('.ezcp-hero .ezcp-num').waitFor();
    assert.equal(await page.locator('.ezcp-hero .ezcp-num').textContent(), '142');
    assert.equal(reads.filter(r => r.kind === 'overview').length, 1);
    assert.equal(await page.locator('.ezcp').getByText(labels['ayah-tafsir'], { exact: true }).count(), 0);
    assert.ok(await page.evaluate(() => getComputedStyle(document.querySelector('.ezcp')).backgroundColor === 'rgb(12, 24, 27)'));
    assert.equal(await page.locator('.ezcp-row').count(), 3, 'three rows need attention');
    await fit('overview'); await longShot('1-overview');
    console.log('PASS: overview opens on one read, with real rows only');

    // The controls come after the figures. A lock without a reason is stopped here, by name, and not by the server.
    const controls = page.locator('[data-panel-settings]');
    await controls.locator('.ezcp-act').first().click();
    await controls.locator('[data-panel-section]').first().waitFor();
    assert.equal(await controls.locator('[data-panel-section]').count(), 17);
    await controls.locator('[data-panel-section="path"] select').selectOption('locked');
    await controls.locator('.ezcp-gold').click();
    assert.match(await controls.locator('[role="alert"]').textContent(), new RegExp(labels.path));
    assert.equal(saves.filter(d => d.action === 'save').length, 0);
    await controls.locator('[data-panel-section="path"] input').fill('TEST reason');
    assert.equal(await controls.locator('[data-panel-section="baraem"] option').count(), 2, 'the children door is shown or hidden, never locked');
    await controls.locator('[data-panel-section="baraem"] select').selectOption('hidden');
    await fit('controls'); await longShot('1b-controls');
    await controls.locator('.ezcp-gold').click();
    await controls.locator('[role="status"]').waitFor();
    assert.equal(settings.sections.path.state, 'locked');
    assert.equal(settings.sections.baraem.state, 'hidden');
    await controls.locator('.ezcp-act').first().click();
    console.log('PASS: controls: a lock asks for its reason, the new sections are in the list, saved once');

    await nav(1).click();
    await page.locator('.ezcp-msg').first().waitFor();
    assert.equal(await page.locator('.ezcp-msg').count(), 20, 'the first page');
    await page.locator('.ezcp-more').click();
    assert.equal(await page.locator('.ezcp-msg').count(), 24);
    await page.locator('.ezcp-chip-btn').nth(3).click();
    assert.equal(await page.locator('.ezcp-msg').count(), 8, 'faults only');
    await page.locator('.ezcp-chip-btn').nth(0).click();
    await fit('messages'); await longShot('2-messages');
    console.log('PASS: messages, paging and filters');

    await page.locator('.ezcp-msg-main').first().click();
    await page.locator('.ezcp-gold').waitFor();
    await page.locator('.ezcp-quick button').first().click();
    assert.ok((await page.locator('.ezcp textarea').inputValue()).length > 0);
    await fit('thread'); await longShot('3-thread');
    await page.locator('.ezcp-gold').click();
    await page.waitForFunction(() => !document.querySelector('.ezcp textarea') || document.querySelector('.ezcp textarea').value === '');
    assert.equal(reads.filter(r => r.action === 'reply').length, 1);
    await page.locator('.ezcp-btn.is-danger').click();
    await page.locator('[role="alertdialog"]').waitFor();
    assert.equal(reads.filter(r => r.action === 'delete').length, 0, 'nothing is erased before the question');
    await page.locator('[role="alertdialog"] button').nth(1).click();
    await page.locator('.ezcp-head .ezcp-icon').first().click();
    await page.locator('.ezcp-msg').first().waitFor();
    console.log('PASS: a message opens, is answered, and asks before erasing');

    await page.locator('.ezcp-act').first().click();
    await page.locator('.ezcp-msg input').first().check();
    await page.locator('.ezcp-wrap .ezcp-act.is-danger').click();
    await page.locator('[role="alertdialog"]').waitFor();
    await page.locator('[role="alertdialog"] button').first().click();
    await page.waitForFunction(() => document.querySelectorAll('.ezcp-msg').length > 0 && !document.querySelector('[role="alertdialog"]'));
    assert.deepEqual(reads.filter(r => r.action === 'delete').map(r => r.ids && r.ids.length), [1]);
    await page.locator('.ezcp-head .ezcp-act.is-danger').click();
    await page.locator('[role="alertdialog"]').waitFor();
    assert.match(await page.locator('[role="alertdialog"]').textContent(), /23/);
    await page.locator('[role="alertdialog"] button').nth(1).click();
    console.log('PASS: select and erase, and erase-all names its number first');

    await nav(2).click();
    await page.locator('.ezcp-rep').first().waitFor();
    assert.equal(await page.locator('.ezcp-fade').count(), 3);
    await fit('reports'); await longShot('4-reports');
    const readsBefore = reads.filter(r => r.action === 'read').length;
    await page.locator('.ezcp-rep .ezcp-btn').first().click();
    await page.waitForFunction((n) => document.querySelectorAll('.ezcp-tag.is-new').length === n, 1);
    assert.equal(reads.filter(r => r.action === 'read').length, readsBefore + 1);
    await page.locator('.ezcp-chip-btn').nth(2).click();
    assert.equal(await page.locator('.ezcp-rep').count(), 1);
    await page.locator('.ezcp-chip-btn').nth(0).click();
    await page.locator('.ezcp-rep').first().locator('.ezcp-btn').last().click();
    await page.getByText('TEST full answer').waitFor();
    assert.equal(await page.locator('.ezcp textarea').count(), 0, 'a report has no reply box');
    await fit('report opened');
    await nav(3).click();
    console.log('PASS: reports: excerpt, review mark, source filter, opened report without a reply box');

    await page.locator('.ezub-big').first().waitFor();
    assert.equal(reads.filter(r => r.kind === 'usage').length, 0, 'today comes from the overview read');
    assert.equal(await page.locator('.ezcp').getByText(labels['ayah-tafsir'], { exact: true }).count(), 0, 'hidden from the section lists');
    await fit('usage'); await longShot('5-usage');
    const period = async (n, days) => {
      await Promise.all([page.waitForResponse(r => r.url().endsWith('/api/inbox') && r.request().postDataJSON().days === days),
        page.locator('.ezub-bar button').nth(n).click()]);
      await page.locator('.ezub-big').first().waitFor();
      assert.ok(await page.locator('.ezub-kpis').isVisible(), 'the page is not cleared');
    };
    await period(1, 7);
    await period(2, 30);
    await page.locator('details.ezub-card summary').click();
    await page.getByRole('rowheader', { name: labels.wirdi, exact: true }).waitFor();
    assert.equal(await page.getByRole('columnheader').count(), 4);
    assert.ok((await page.locator('details.ezub-card').textContent()).includes(labels.calc), 'a section nobody opened is named');
    await fit('usage month'); await longShot('5b-usage-30');
    assert.equal(await page.getByRole('rowheader', { name: labels.qibla, exact: true }).count(), 0);
    await page.locator('details.ezub-card summary').click();
    console.log('PASS: usage: period key, collapsed table, tafsir hidden');

    await nav(4).click();
    await page.locator('.ezcp-ans').first().waitFor();
    assert.equal(await page.locator('.ezcp-ans').count(), 20, 'the first page of answers');
    assert.equal(await page.locator('.ezcp-ans .ezcp-tag.is-done').count(), 16, 'complete answers');
    assert.equal(await page.locator('.ezcp-ans .ezcp-tag.t-complaint').count(), 3, 'not-found answers');
    assert.equal(await page.locator('.ezcp-ans .ezcp-tag.t-bug').count(), 1, 'incomplete answers');
    await page.locator('.ezcp-ans-more summary').first().click();
    await page.getByText('t0', { exact: true }).waitFor();
    await page.locator('.ezcp-ans-more summary').first().click();
    await page.locator('.ezcp .ezcp-more').click();
    assert.equal(await page.locator('.ezcp-ans').count(), 30, 'show more reaches the rest');
    await fit('answers'); await longShot('6-answers');
    await page.locator('.ezcp-chip-btn').nth(1).click();
    assert.equal(await page.locator('.ezcp-ans').count(), 5, 'not-found answers only');
    await page.locator('.ezcp-chip-btn').nth(4).click();
    assert.equal(await page.locator('.ezcp-ans').count(), 1, 'the answer that did not finish');
    await nav(0).click();
    await page.locator('.ezcp-hero .ezcp-num').waitFor();
    assert.equal(reads.filter(r => r.kind === 'overview').length, 1, 'coming back does not read again');
    // A page opens at its top, wherever the one before it was left.
    await page.evaluate(() => { document.querySelector('.ezcp-scroll').scrollTop = 700; });
    await page.locator('.ezcp-link').first().click();
    await page.locator('.ezub-big').first().waitFor();
    assert.equal(await page.evaluate(() => document.querySelector('.ezcp-scroll').scrollTop), 0);
    assert.deepEqual(errors, []);
    console.log('PASS: answers, and the five tabs walked with no page error');
    await context.close();
  } finally { await browser.close(); server.close(); }
})().catch(err => { console.error(err); server.close(); process.exitCode = 1; });
