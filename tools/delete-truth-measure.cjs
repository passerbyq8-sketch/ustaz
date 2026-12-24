// delete-truth-measure.cjs -- "delete all my data" measured against what the page promises.
//
// WHAT THIS MEASURES AND WHY IT CAN. delete.html tells the reader, in both languages, exactly what
// the Settings button erases: the profile, every conversation, the AI-consent decision and its
// version number, and the position saved for the qibla and the prayer times. It also tells the
// reader, in the very next sentence, what does NOT go: the digest of the parental lock code and
// the device identifier it is tied to. Both halves are promises, and a button can break either one
// -- by erasing less than the page says, or by erasing more. resetAll needs no DOM, no device and
// no network to be judged against them: it needs a localStorage, a window, a document and a
// confirm(). So this tool builds those as fakes it fully controls, lifts the REAL resetAll out of
// app.jsx, seeds a storage with every key the application knows, presses the button, and reads
// back what is left.
//
// IT DOES NOT RE-TYPE THE CODE IT IS CHECKING. resetAll and every top-level name it closes over
// are extracted from app.jsx by @babel/parser -- the same parser the babel gate and
// tools/build-app.cjs use -- and evaluated verbatim. The closure is resolved by walking the
// function's free identifiers and pulling their top-level declarations, so a helper renamed or a
// constant moved makes extraction throw rather than quietly measure an older idea of the code.
//
// IT DOES RE-TYPE THE EXPECTATIONS, DELIBERATELY. The roster of keys that must go and the roster
// that must stay are written out by name below. Deriving them from resetAll would make this tool
// circular -- it would agree with any resetAll, including a resetAll that erased nothing. An
// expectation is only worth having when the code under test is able to contradict it.
//
// THE SEED IS DERIVED, NOT LISTED. Every `X_KEY = '...'` constant and every string literal handed
// to localStorage anywhere in app.jsx is collected and seeded. The classification of that roster
// into "must go" and "must stay" is then asserted TOTAL: a key added to app.jsx tomorrow and left
// out of both lists fails this tool and asks for a decision, rather than being silently untested.
//
// THE HIJRI OFFSET IS THE CONTROL. delete.html promises it in neither language, so resetAll
// leaving it alone is the correct behaviour and is asserted as such. It is the case that proves
// this tool measures the promise rather than measuring "erase everything".
//
// Usage:  node tools/delete-truth-measure.cjs
// Exit:   0 when every case holds; 1 with the failing cases named.
'use strict';

const fs = require('fs');
const path = require('path');

const REPO = path.join(__dirname, '..');
const SRC = path.join(REPO, 'app.jsx');
const PAGE = path.join(REPO, 'delete.html');
const parser = require(path.join(REPO, 'node_modules', '@babel', 'parser'));

const source = fs.readFileSync(SRC, 'utf8');
const page = fs.readFileSync(PAGE, 'utf8');
const ast = parser.parse(source, { sourceType: 'script', plugins: ['jsx'] });

// ---------------------------------------------------------------------------
// EXTRACTION -- by name, from the parsed file, verbatim.
// ---------------------------------------------------------------------------
const text = (node) => source.slice(node.start, node.end);
const startLine = (node) => node.loc.start.line;
const endLine = (node) => node.loc.end.line;

function walk(node, visit, parent) {
  if (!node || typeof node.type !== 'string') return;
  visit(node, parent);
  for (const key of Object.keys(node)) {
    if (key === 'loc' || key === 'leadingComments' || key === 'trailingComments'
      || key === 'innerComments') continue;
    const v = node[key];
    if (Array.isArray(v)) {
      for (const c of v) { if (c && typeof c.type === 'string') walk(c, visit, node); }
    } else if (v && typeof v.type === 'string') {
      walk(v, visit, node);
    }
  }
}

/** The top-level `function NAME(...)`, or throw. */
function topFunction(name) {
  for (const n of ast.program.body) {
    if (n.type === 'FunctionDeclaration' && n.id && n.id.name === name) return n;
  }
  throw new Error('app.jsx no longer declares function ' + name + '() at the top level');
}

/** A `const NAME = ...` declarator sitting inside the body of function OWNER, or throw. */
function innerConst(ownerName, name) {
  const owner = topFunction(ownerName);
  let found = null;
  walk(owner, (n) => {
    if (n.type !== 'VariableDeclarator') return;
    if (n.id.type === 'Identifier' && n.id.name === name) found = n;
  });
  if (!found) throw new Error(ownerName + '() no longer declares ' + name);
  return found;
}

/** Every top-level declaration, by the name it binds. */
const TOP = new Map();
for (const n of ast.program.body) {
  if (n.type === 'FunctionDeclaration' && n.id) TOP.set(n.id.name, { node: n, emit: text(n) });
  if (n.type === 'VariableDeclaration') {
    for (const d of n.declarations) {
      if (d.id.type === 'Identifier') TOP.set(d.id.name, { node: d, emit: n.kind + ' ' + text(d) + ';' });
    }
  }
}

/** Names a node BINDS for itself -- params, inner declarations, catch clauses. Not free variables. */
function boundNames(root) {
  const bound = new Set();
  const takePattern = (p) => {
    if (!p || typeof p.type !== 'string') return;
    if (p.type === 'Identifier') { bound.add(p.name); return; }
    walk(p, (n) => { if (n.type === 'Identifier') bound.add(n.name); });
  };
  walk(root, (n) => {
    if (n.type === 'VariableDeclarator') takePattern(n.id);
    else if (n.type === 'FunctionDeclaration' || n.type === 'FunctionExpression') {
      if (n.id) bound.add(n.id.name);
      n.params.forEach(takePattern);
    } else if (n.type === 'ArrowFunctionExpression') n.params.forEach(takePattern);
    else if (n.type === 'CatchClause') takePattern(n.param);
    else if (n.type === 'ClassDeclaration' && n.id) bound.add(n.id.name);
  });
  return bound;
}

/** The free variables of a node: identifiers read, minus what the node binds for itself. */
function freeNames(root) {
  const bound = boundNames(root);
  const free = new Set();
  walk(root, (n, p) => {
    if (n.type !== 'Identifier') return;
    if (p && (p.type === 'MemberExpression' || p.type === 'OptionalMemberExpression') && p.property === n && !p.computed) return;   // .foo
    if (p && p.type === 'ObjectProperty' && p.key === n && !p.computed) return;          // { foo: }
    if (p && p.type === 'ObjectMethod' && p.key === n && !p.computed) return;
    if (p && (p.type === 'VariableDeclarator' || p.type === 'FunctionDeclaration'
      || p.type === 'ClassDeclaration') && p.id === n) return;                           // its own name
    if (bound.has(n.name)) return;
    free.add(n.name);
  });
  return free;
}

// Things the language itself provides. Anything free that is neither one of these nor a top-level
// declaration must be supplied by the harness below -- and is asserted to be, in both directions.
const LANGUAGE = new Set(['Array', 'Object', 'JSON', 'String', 'Number', 'Boolean', 'Math', 'Date',
  'RegExp', 'Error', 'Map', 'Set', 'Promise', 'parseInt', 'parseFloat', 'isNaN', 'isFinite',
  'undefined', 'NaN', 'Infinity', 'console', 'encodeURIComponent', 'decodeURIComponent']);

// What the harness stands in for -- the browser and the React bindings resetAll closes over.
const ENV_NAMES = ['window', 'document', 'localStorage', 'confirm', 'CustomEvent',
  'setDirectConvoLocked', 'setProfile', 'setMessages', 'setChatId', 'setChatList', 'setScreen',
  'chatIdRef', 'EZIK_ENABLED_LANGS', 'location',
  // ITEMS 24 + 58 and ITEM 142: the server half of the erase (a fetch, only for an account the
  // sync switch is open for), its retry timer, the device id it signs with, and the mushaf
  // downloads store the button now deletes for everybody.
  'fetch', 'navigator', 'crypto',
  // SYNC FIX 3 (10 October): the press waits for the server's wipe; a refusal is shown in an alert,
  // and a pending gathered sync is cancelled before the wipe goes out. The fire-and-forget retry
  // timer (setTimeout) went with the old unawaited wipe.
  'alert', 'clearTimeout'];

const V_RESET = innerConst('App', 'resetAll');

/** Pull resetAll's whole top-level closure, in source order, and name what is left over. */
function resolveClosure(root) {
  const picked = new Map();
  const outside = new Set();
  const queue = [root];
  while (queue.length) {
    const node = queue.shift();
    for (const name of freeNames(node)) {
      if (picked.has(name)) continue;
      const decl = TOP.get(name);
      if (decl) { picked.set(name, decl); queue.push(decl.node); }
      else if (!LANGUAGE.has(name)) outside.add(name);
    }
  }
  const order = Array.from(picked.entries()).sort((a, b) => a[1].node.start - b[1].node.start);
  return { order: order, outside: outside };
}

const CLOSURE = resolveClosure(V_RESET.init);
// SYNC FIX 3: resetAll hands ITSELF to the server gate, which calls it again once the server has
// wiped. Its own name is therefore free inside its body -- and the harness declares it below.
CLOSURE.outside.delete('resetAll');

// THE HARNESS IS HELD TO THE CODE IN BOTH DIRECTIONS. A name resetAll starts using that nothing
// here supplies is a tool measuring a function that cannot run; a name this harness fakes that
// resetAll stopped using is a tool carrying scenery for a scene that has been struck. Both throw.
{
  const missing = ENV_NAMES.filter((n) => !CLOSURE.outside.has(n));
  const extra = Array.from(CLOSURE.outside).filter((n) => ENV_NAMES.indexOf(n) === -1);
  if (extra.length) {
    throw new Error('resetAll now closes over ' + extra.join(', ') + ' -- names this harness does '
      + 'not supply. Add them to ENV_NAMES and give each one a fake.');
  }
  if (missing.length) {
    throw new Error('resetAll no longer uses ' + missing.join(', ') + ' -- the harness is faking '
      + 'something the code stopped asking for, which is how a stale test starts.');
  }
}

const HARNESS = ['"use strict";']
  .concat(ENV_NAMES.map((n) => 'const ' + n + ' = env.' + n + ';'))
  .concat(CLOSURE.order.map((e) => e[1].emit))
  .concat([
    'const ' + text(V_RESET) + ';',
    'return { resetAll: resetAll, openSync: (sess) => { ezikSyncOpenCache = { session: sess, open: true, at: Date.now() }; } };',
  ]).join('\n');

const makeHarness = new Function('env', HARNESS);

// ---------------------------------------------------------------------------
// THE SEED -- every key the application knows, read out of app.jsx.
// ---------------------------------------------------------------------------
const KEY_CONST = /_(KEY|PREFIX)(_[A-Z0-9]+)?$/;

// A _KEY THAT IS NOT A PLACE IN THE STORE, each with the reason it is not one. This is the third
// column item 115-ب established for sw.js's prose, in the one place this tool needed it: the
// suffix rule above is a heuristic, and app.jsx is free to name a key of some OTHER dictionary
// the same way. There is no silent third option -- a name that ends in _KEY is a storage key, or
// it is excused HERE in writing, and an excuse that is wrong fails immediately below.
const NOT_A_STORAGE_KEY = {
  ADHAN_BODY_KEY: 'a key into the interface dictionary, not into the store -- it names the'
    + ' sentence the notification body is written from, and nothing ever hands it to localStorage',
  // ITEM 8. IT IS A KEY INTO A STORE, JUST NOT THIS ONE -- and the case below is what holds that
  // sentence to account: it fails the moment this literal is handed to localStorage anywhere in
  // app.jsx. What it names is sessionStorage, which is scoped to ONE BROWSER TAB and is gone when
  // that tab closes; it is not on the device in the sense delete.html speaks about, and it is not
  // something one reader could hand to the next.
  //
  // WHAT IT HOLDS FOR THE FEW SECONDS IT EXISTS: 32 hex characters of randomness minted for one
  // press, carried to the provider and back so the answer can be matched to the press that is
  // waiting. It names nobody, it is not a credential, and it is deleted by the return leg itself
  // -- read and removed in the same breath -- so the ordinary end of a sign-in leaves nothing.
  // resetAll() sweeps it anyway, from sessionStorage, so a reader who presses the button in the
  // middle of a press does not leave an abandoned one behind for the rest of that tab.
  WEB_AUTH_CS_KEY: 'a key into sessionStorage -- one browser tab, gone when the tab closes -- and'
    + ' never handed to localStorage. It holds one press\u2019s own random state for the length of'
    + ' one redirect, the return leg deletes it, and resetAll() sweeps it from sessionStorage too',
  // ITEM 92-\u062c. THE SAME STORE, CHOSEN FOR THE SAME REASON, AND THE CASE BELOW HOLDS THIS SENTENCE
  // TO ACCOUNT EXACTLY AS IT HOLDS THE ONE ABOVE IT: it fails the moment this literal is handed to
  // localStorage anywhere in app.jsx.
  //
  // WHAT IT HOLDS. A complaint a reader had typed when he pressed send WITHOUT AN ACCOUNT -- the
  // kind, the text and the optional contact line -- kept across the one navigation that takes him
  // to the sign-in panel and back, so that decision \u062c\u0665 (\u00abhis text is kept as he wrote it\u00bb) is true
  // on the browser's sign-in path, where the page itself is destroyed and rebuilt.
  //
  // WHY NOT localStorage, AND IT IS A PRIVACY DECISION RATHER THAN A CONVENIENCE. A half-written
  // complaint is one person's words about something that upset them, and localStorage would leave
  // it on the device for the rest of its life, readable by anything on this origin, long after
  // they had given up on sending it. sessionStorage is scoped to ONE TAB and dies when that tab
  // closes, which is the lifetime of "he is in the middle of sending something" and not a byte
  // longer. It is deleted the moment the message is actually sent, and resetAll() sweeps it from
  // sessionStorage beside the key above -- so "delete all my data" pressed mid-complaint takes it.
  // ITEM 88, DEFECT 14. THE THIRD KEY IN THIS STORE, EXCUSED ON THE SAME TERMS AS THE TWO ABOVE
  // IT, AND THE CASE BELOW HOLDS THIS SENTENCE TO ACCOUNT THE SAME WAY: it fails the moment
  // this literal is handed to localStorage anywhere in app.jsx.
  //
  // WHAT IT HOLDS. One shelf id -- 'fatwa', 'adhkar', 'articles' and nine others -- so that a
  // reader who refreshes the page in the middle of a section comes back to that section
  // instead of being thrown into the chat. Nothing about the reader is in it, nothing about
  // what he read there, and no position inside it.
  //
  // WHY sessionStorage IS NOT A CONVENIENCE HERE BUT THE WHOLE MECHANISM. The owner's ruling
  // has two halves: a refresh restores the place, and the FIRST opening of the app still lands
  // on the chat. Those are exactly the two properties of a session store -- it survives a
  // reload of the same tab and does not exist in a new one -- so the browser tells the two
  // cases apart and app.jsx never has to set, clear and get right a flag of its own. In
  // localStorage the second half of the ruling would be silently false.
  //
  // AND resetAll() SWEEPS IT, beside the two above: a device whose data has been deleted must
  // not walk whoever has it next into the section the last reader was in.
  EZIK_RESUME_KEY: 'a key into sessionStorage -- one browser tab, gone when the tab closes --'
    + ' and never handed to localStorage. It holds one shelf id so that a refresh comes back to'
    + ' the section, the store\u2019s own lifetime is what keeps a FIRST opening on the chat, and'
    + ' resetAll() sweeps it from sessionStorage too',
  EZIK_FB_DRAFT_KEY: 'a key into sessionStorage -- one browser tab, gone when the tab closes -- and'
    + ' never handed to localStorage. It holds the reader\u2019s own unsent complaint for the length'
    + ' of one sign-in redirect, the send deletes it, and resetAll() sweeps it from sessionStorage too',
  // ORDER WORLDS (G3b, 9 Dec 2026) -- THE FOURTH KEY IN THIS STORE, EXCUSED ON THE SAME TERMS AS THE THREE ABOVE IT, AND
  // THE CASE BELOW HOLDS IT TO ACCOUNT THE SAME WAY. It holds one world id ('day', 'path' or 'lib'): the world a reader
  // left for the library page or for Kunuz, so that the way back lands on that world's root. The press that leaves the
  // app writes it, the next boot of the same tab takes it (read and removed), and resetAll() sweeps it from
  // sessionStorage beside the keys above. Nothing about the reader is in it.
  EZW_BACK_KEY: 'a key into sessionStorage -- one browser tab, gone when the tab closes -- and never handed to'
    + ' localStorage. It holds one world id for the way back from the library page or Kunuz, the next boot of the'
    + ' same tab takes it, and resetAll() sweeps it from sessionStorage too',
};

/** `const X_KEY = 'literal'` at the top level -> the literal. */
const namedKeys = new Map();
for (const [name, decl] of TOP) {
  if (!KEY_CONST.test(name)) continue;
  if (Object.prototype.hasOwnProperty.call(NOT_A_STORAGE_KEY, name)) continue;
  const init = decl.node.init;
  if (init && init.type === 'StringLiteral') namedKeys.set(name, init.value);
}

/** Every string handed straight to localStorage anywhere in the file. */
const literalKeys = new Set();
walk(ast.program, (n) => {
  if (n.type !== 'CallExpression') return;
  const c = n.callee;
  if (c.type !== 'MemberExpression' || c.computed) return;
  if (!(c.object.type === 'Identifier' && c.object.name === 'localStorage')) return;
  if (['getItem', 'setItem', 'removeItem'].indexOf(c.property.name) === -1) return;
  const a = n.arguments[0];
  if (a && a.type === 'StringLiteral') literalKeys.add(a.value);
});

/** Every identifier handed straight to localStorage anywhere in the file. */
const byConstant = new Set();
walk(ast.program, (n) => {
  if (n.type !== 'CallExpression') return;
  const c = n.callee;
  if (c.type !== 'MemberExpression' || c.computed) return;
  if (!(c.object.type === 'Identifier' && c.object.name === 'localStorage')) return;
  if (['getItem', 'setItem', 'removeItem'].indexOf(c.property.name) === -1) return;
  const a = n.arguments[0];
  if (a && a.type === 'Identifier') byConstant.add(a.name);
});

const PREFIXES = new Set();
for (const [name, value] of namedKeys) { if (/_PREFIX$/.test(name)) PREFIXES.add(value); }

// KEYS ARE NAMED THE WAY app.jsx NAMES THEM. Every roster entry below identifies its key by the
// CONSTANT app.jsx binds it to, and the literal is read back out of that declaration here. Two
// reasons, and the second one is not theoretical. First: a second copy of a storage key in a
// second file is exactly the drift this repository spends its guards preventing, and a tool that
// re-typed twenty of them would be the drift it is meant to detect. Second: guards/i18n-ui-guard
// .cjs holds the interface-language key to an EXACT set of four files, in both directions -- this
// tool naming that string would have been a fifth, and would have failed a gate that is right.
// A renamed constant now throws here instead of being quietly missed.
function keyOf(name) {
  const decl = TOP.get(name);
  if (!decl) {
    throw new Error('app.jsx no longer declares the constant ' + name + ' -- this tool identifies '
      + 'every storage key by the name app.jsx gives it, never by a second copy of the string, so '
      + 'a rename has to be seen here rather than silently measured as a key nobody writes.');
  }
  const init = decl.node.init;
  if (!init || init.type !== 'StringLiteral') {
    throw new Error(name + ' is no longer a plain string constant in app.jsx');
  }
  return init.value;
}

/** A roster entry -> the key string it stands for. */
function keyFor(e) {
  if (e.c) return keyOf(e.c);
  if (e.chat) return keyOf('EZIK_CHAT_PREFIX') + e.chat;
  if (e.lab) return keyOf('MUSHAF_LAB_STORE_PREFIX') + e.lab;
  if (!literalKeys.has(e.lit)) {
    throw new Error('this tool expects the bare literal "' + e.lit + '" to be a storage key, but '
      + 'app.jsx hands no such string to localStorage any more');
  }
  return e.lit;
}

/** The whole roster: plain keys, and separately the prefixes that stand for a family of them. */
const ALL_KEYS = new Set();
for (const [, v] of namedKeys) { if (!PREFIXES.has(v)) ALL_KEYS.add(v); }
for (const v of literalKeys) ALL_KEYS.add(v);

// Two saved conversations, so "every stored body" is a claim with bodies behind it.
const CHAT_IDS = ['c_alpha', 'c_beta'];

// THE NEW MUSHAF'S OWN STORE (mushaf-lab/, 2026-09-26). The embedded reader writes the reader's own
// content on this origin under MUSHAF_LAB_STORE_PREFIX, through its store.get/store.set, and those
// names are the reader's, not app.jsx's -- so they cannot be read out of app.jsx like the rest of
// the seed. They are written out here and held to the reader's source in BOTH directions by the
// case below: a name the reader starts writing that is not on this list fails, and so does a name
// on this list the reader no longer writes.
const LAB_SRC = path.join(REPO, 'mushaf-lab', 'app.js');
const LAB_NAMES = ['settings', 'bm', 'tags', 'fav', 'notes', 'refl', 'recent', 'last', 'hintSeen'];

// ---------------------------------------------------------------------------
// THE EXPECTATIONS -- written out, not derived. See the header.
// ---------------------------------------------------------------------------

// WHAT THIS BUTTON ERASES, AND MUST GO ON ERASING. If a name drops out of this set the tool goes
// red, which is the whole point: no silent regression behind a new repair.
//
// It opened as "what it already erased yesterday", and every entry but the last two was that. A
// key born on the same day as the erasure that takes it belongs here too: the list below MUST_GO
// is the one that maps an erasure to a CLAUSE OF delete.html, and a key that page has never
// mentioned would be a false citation there. What makes an entry lawful here is that the button
// erases it and is asserted to keep erasing it -- not the date it was added.
const MUST_GO_ALREADY = [
  // ORDER T1: companion data is erased with profile, Dima and memorizer progress.
  { lit: 'ezik_mem_retired_v1' },
  { lit: 'ezik_mem_runs_v1' },
  { lit: 'ezik_profile_conflict_v1' },
  { lit: 'ezik_dima_v2' },              // active pack progress and frozen selections
  { lit: 'child_profile' },              // the name, birth year and gender
  { c: 'EZIK_CHATS_KEY' },               // the index of saved conversations
  { chat: 'c_alpha' },                   // and every stored body that index lists
  { chat: 'c_beta' },
  { c: 'EZIK_LEGACY_MSGS_KEY' },         // the single legacy thread
  { c: 'EZIK_FAVS_KEY' },                // saved replies, which outlive a deleted conversation
  { c: 'EZIK_A11Y_KEY' },                // reading preferences
  { lit: 'directConvoLocked' },
  { c: 'MUSHAF_BOOKMARK_KEY' },
  { lit: 'mushaf_pos_v1' },              // the pre-bookmark name, swept
  { c: 'MUSHAF_LAST_PAGE_KEY' },
  { c: 'KHATMAH_KEY' },
  { c: 'WIRD_TARGET_KEY' },
  { c: 'WIRD_DAY_KEY' },
  { c: 'ADHKAR_PROGRESS_KEY' },
  { c: 'ADHKAR_FAVORITES_KEY' },
  { c: 'ADHKAR_USAGE_KEY' },
  { c: 'EZIK_USAGE_NOTIF_KEY' },
  { c: 'ADHKAR_PLACE_KEY' },             // where a reader stopped inside a group
  { c: 'EZIK_UI_STYLE_KEY_DEAD' },       // the obsolete layout key
  { c: 'EZIK_VISUAL_THEME_KEY' },
  { c: 'EZIK_VISUAL_THEME_KEY_V1' },
  // ITEMS 43-b / 47-b -- THE HOURS THE READER CHOSE TO BE INTERRUPTED AT.
  //
  // 🔴 AND IT IS THE OPPOSITE DECISION FROM PRAYER_NOTIFY_KEY BELOW, DELIBERATELY, BY THE OWNER'S
  // OWN RULE FOR THIS ROUND: "any new device key is entered on the delete-my-data roster and is
  // wiped with it -- as was done with adhkar_place_v1; a key that is not wiped is a deletetruth
  // gate that is red with justification."
  //
  // THE TWO CASES ARE NOT THE SAME CASE, WHICH IS WHY BOTH READINGS ARE RIGHT. PRAYER_NOTIFY_KEY
  // is a PERMISSION the reader granted the system; erasing it would leave that permission granted
  // and the switch silently off, with no sentence anywhere warning them. This record is not a
  // permission. It is four hours of somebody's day -- when they rise, when they read, when they
  // sit with their wird -- and that is a record of a person, of exactly the kind the page's own
  // promise is about. Leaving it behind would hand the next owner of the device a phone that
  // rings at six in the morning for somebody who has gone.
  //
  // ONE REMOVAL TAKES ALL FOUR, because all four live in one record. And the switches come back
  // as they ship -- off -- which is the right outcome of "delete all my data", not a regression.
  { c: 'REMINDERS_KEY' },
  // ITEM 8 (side round, 15 September) -- THE FOUR PRAYER-ANCHORED ALERTS, CLASSIFIED THE SAME WAY
  // AND FOR THE SAME REASON. The record holds which of the four this reader silenced and by how
  // many minutes he shifted each one from its prayer. It is not a permission the system granted --
  // that is still PRAYER_NOTIFY_KEY below, and it is still allowed to stand for the reason written
  // there -- it is a record of one person's day, of exactly the kind the page's own promise is
  // about. One removal takes all four, because all four live in one record, and the four come back
  // as they ship -- open, at zero -- which is the right outcome of "delete all my data".
  //
  // AND THE READER'S OWN WIRD ALERTS NEED NO ENTRY HERE AT ALL. They live ON the wird rows, inside
  // WIRD_LIST_KEY, which is already on this roster further down -- which is the whole reason the
  // order put them there rather than in a key of their own.
  { c: 'WIRD_ALERTS_KEY' },
  // Dima progress and reminder choices stay on this device and are cleared with its other reading records.
  { c: 'DIMA_KEY' },
  // ITEM 7 -- the per-section record of what this reader has already been shown. Classified by
  // the same owner's rule the reminder hours are classified by: any new device key is entered
  // here and is wiped with the button. It is not a permission and it is not an answer the page
  // promises to keep -- it is a reading record, and "delete all my data" must not hand one
  // reader's to the next. Nothing on delete.html is edited to make room for it: the page's
  // promise is that everything goes, and this goes.
  { c: 'EZIK_ART_SEEN_KEY' },
  // ITEM 9 -- the reader's own decision to hide the women's section from the shelf. Same rule,
  // same reading: it is a preference of one person on one device, not a permission the system
  // granted and not an answer delete.html promises to keep.
  //
  // IT IS CITED AS A LITERAL NOW, AND THAT IS THE POINT OF THE ENTRY. Item 20 §3 (8 September)
  // reversed the rule this key served: the form of address decides who sees that section, the
  // switch is gone, and the key's constant left app.jsx with its reader and its writer. So the
  // erasure cannot cite a constant that no longer exists -- and the value did NOT stop existing
  // on the devices of everyone who ever pressed that switch. An abandoned value is still one
  // person's record sitting in one person's browser, and "delete all my data" promises it goes.
  // A `lit` entry is what this list already uses for exactly that case (mushaf_pos_v1, the
  // pre-bookmark name), and it keeps the sweep asserted after the feature behind it is gone.
  { lit: 'ezik_hide_women_v1' },
  // ITEM 93 -- THE TASBIH'S TWO KEYS. They are entered HERE and not in MUST_GO_NEW by that list's
  // own rule: MUST_GO_NEW maps an erasure to a CLAUSE of delete.html, and that page names neither
  // of these in either language, so a citation would have been a sentence invented for this file.
  // What makes an entry lawful in THIS list is stated in its own header -- that the button erases
  // the key and is asserted to keep erasing it, "not the date it was added" -- and it is what
  // REMINDERS_KEY and EZIK_ART_SEEN_KEY above were entered on.
  //
  // AND THEY ARE A RECORD OF ONE READER. The first holds the dhikr that reader chose, the target
  // they set and how far they have counted toward it; the second is the bare list of days this
  // device was used for tasbih. Neither is a permission the system granted, and neither is an
  // answer delete.html promises to keep -- so both go, on the owner's standing rule that every
  // device key is wiped by "delete all my data".
  { c: 'TASBIH_SESSION_KEY' },
  { c: 'TASBIH_LOG_KEY' },
  // SECTIONS FIX 09-1 (28 Nov 2026) -- the tasbih's kept count, target and target switch, on the pair's own reasoning:
  // a record of one reader, named by delete.html in neither language, erased by the button and asserted to stay erased.
  { c: 'TASBIH_COUNT_KEY' },
  // SECTIONS FIX 14-1 -- the last fetched articles kept on the device for reading without a network. Public pieces, but
  // the copy is this device's, and every device key is wiped by "delete all my data" (the owner's standing rule).
  { c: 'EZIK_ART_CACHE_KEY' },
  // ORDER WORLDS (G3, 9 Dec 2026) -- the path's record (sessions, study time, the certificate's name, the study-time
  // choice) and the library's reading position and section list, which the library world now reads. Records of one
  // reader, named by delete.html in neither language, wiped by the button on the owner's standing rule.
  { c: 'EZW_PATH_KEY' },
  { c: 'EZW_ZAD_KEY' },
  { lit: 'ezlib_pos_v1' },
  { lit: 'ezlib_cats_v1' },
  // ITEM 96 -- THE DAY'S GOLD PRICE. It is entered HERE, beside the tasbih pair and on their
  // reasoning: delete.html names it in neither language, so a MUST_GO_NEW entry would have had
  // to cite a clause that does not exist, and what makes an entry lawful in this list is that
  // the button erases the key and is asserted to keep erasing it.
  //
  // AND IT IS THE WEAKEST CASE ON THIS LIST, WHICH IS WHY IT IS ARGUED RATHER THAN ASSUMED. What
  // it holds is a calendar day, four prices a government published that morning, and the date
  // line the ministry printed beside them. None of that is a record of the reader: the same four
  // numbers sat on every device in the country that day. It goes anyway, on the owner's standing
  // rule of 2026-09-10 that every device key this app writes is wiped by "delete all my data" --
  // and on one thing that IS about the reader: the key's presence says this device opened the
  // zakat calculator on that day, and a device handed on to somebody else should not say so.
  { c: 'EZC_GOLD_PRICE_KEY' },
  // ITEMS 24 + 58 -- the sync engine's cursor and its per-record hashes. A device that was erased
  // starts its next sync from nothing, so this goes with everything else.
  { c: 'EZIK_SYNC_STATE_KEY' },
  // YAHIMMAK (26 October) -- the lessons this reader finished, the last one opened, today's
  // challenge and today's ticks. A reading record of one person, wiped on the owner's standing rule.
  { c: 'YAHIMMAK_KEY' },
  // PRAYER REBUILD (29 October 2026) -- the prayer log: which prayers this reader prayed, on time or late, day by day.
  // A record of one person, synced to the account as a counter, and wiped on the owner's standing rule.
  { c: 'PRAYER_LOG_KEY' },
];

// What delete.html:94 and :138 promise and the code did not keep of its own accord. Each is
// mapped to the clause of the page that asks for it. The list is not frozen at the four it opened
// with: a key added to app.jsx later that this page already promises belongs HERE, beside the
// sentence that promises it, rather than in the roster above -- which is a record of what this
// button was already doing and would be a lie about anything new.
const MUST_GO_NEW = [
  { c: 'EZ_AI_CONSENT_KEY',
    clause: 'the AI-consent decision and its version number' },
  { c: 'QIBLA_LOC_KEY',
    clause: 'the position saved for the qibla and the prayer times -- the position' },
  { c: 'PRAYER_PREFS_KEY',
    clause: 'the position saved for the qibla and the prayer times -- the prayer settings' },
  { c: 'PRAYER_SCHEDULE_KEY',
    clause: 'the position saved for the qibla and the prayer times -- the table derived from both' },
  // ITEM 124-1: the place the reader chose by name (its name and time zone) is the saved position's own label.
  { c: 'PRAYER_PLACE_KEY',
    clause: 'the position saved for the qibla and the prayer times -- the place chosen by name' },
  // THE SIGN-IN SESSION, ADDED WITH THE SEAM THAT WRITES IT. delete.html:94 / :138 say everything
  // is wiped immediately -- and then :95 / :139 name exactly ONE thing that remains afterwards,
  // the digest of the parental lock code. A session key left standing would quietly have made
  // that one thing two, and it would have done it in the worst direction available: a reader who
  // pressed "delete all my data" and handed the device on would have handed their signed-in
  // address on with it. So "delete all my data" means SIGNED OUT ON THIS DEVICE, and the page
  // keeps its promise without a letter of it being edited.
  { c: 'AUTH_SESSION_KEY',
    clause: 'everything is wiped immediately -- and exactly ONE thing is named as remaining' },
  // THE ENTRY DECISION -- the key that remembers this device answered the first screen, by
  // signing in or by taking the guest door. It sits HERE, and it sits here by this list's own
  // rule rather than in spite of it: MUST_GO_NEW maps an erasure to a CLAUSE of delete.html, and
  // delete.html:94 / :139 now name this answer in both languages, in the same ' · ' sentence and
  // the same shape as the four items that were always beside it. The citation below is a sentence
  // a reader can find on the page, and the last case in this file reads it there, in both halves.
  //
  // AND IT IS ERASED RATHER THAN KEPT, WHICH IS THE OPPOSITE CALL FROM PRAYER_NOTIFY_KEY. That
  // one is a PERMISSION, and erasing it would leave the permission granted with the switch
  // silently off. This one is the answer to a question, and a device whose data has been deleted
  // must ASK that question again rather than hand the next reader a decision somebody else made.
  // Left behind, "delete all my data" would return the device to half a first open: no profile,
  // no session, and a screen that never asks.
  { c: 'ENTRY_CHOICE_KEY',
    clause: 'your answer on the entry screen' },
  // ITEM 75 RIDER 1 -- THE FOUR THE OWNER RULED ON, 2026-09-10.
  //
  // These four sat in MUST_STAY under a note that asked him to confirm. He has: every device key
  // is wiped by "delete all my data", and these four go TOGETHER so that no feature is left half
  // erased -- a wird card still drawing yesterday's choice beside an emptied list, or a shelf
  // still in the order somebody arranged with the widgets they arranged, is worse than either
  // consistent answer. resetAll removes all four by their named constants in the same commit.
  //
  // WHAT EACH ONE CITES, AND IT IS NOT THE SAME SENTENCE FOR ALL FOUR. The two wird keys fall
  // inside a clause delete.html really makes, in both languages, and which already takes
  // WIRD_TARGET_KEY and WIRD_DAY_KEY beside them. The two shelf keys are named by that page in
  // NEITHER language, and their clause says exactly that instead of inventing a promise: case 1
  // prints «delete.html promises it goes: <clause>», so a citation that is not on the page would
  // be a false sentence written into this file -- the very thing the header above MUST_GO_ALREADY
  // warns about. Those two are entered on the ruling, and the entry says so out loud.
  { c: 'DAILY_WIRD_KEY',
    clause: 'your place in the Mushaf, your memorisation progress and the adhkar you have read -- the daily wird chosen on that card' },
  { c: 'WIRD_LIST_KEY',
    clause: 'your place in the Mushaf, your memorisation progress and the adhkar you have read -- the list built beside that choice' },
  { c: 'EZWID_KEY',
    clause: 'NOT a sentence of delete.html -- the page names the shelf in neither language. Entered on the owner ruling of 2026-09-10 that every device key is wiped' },
  { c: 'HOME_ORDER_KEY',
    clause: 'NOT a sentence of delete.html -- the page names the shelf in neither language. Entered on the owner ruling of 2026-09-10 that every device key is wiped' },
  // ITEM 110 -- the three device keys of the redesign: the owner's unlock code, the chosen identity
  // and the digits choice. None is synced; each goes with everything else.
  { c: 'EZ110_UNLOCK_KEY',
    clause: 'NOT a sentence of delete.html -- ITEM 110 device key. Entered on the owner ruling of 2026-09-10 that every device key is wiped, and on order 110 section 1-14 -- the owner preview code' },
  { c: 'EZ110_IDENTITY_KEY',
    clause: 'NOT a sentence of delete.html -- ITEM 110 device key. Entered on the owner ruling of 2026-09-10 that every device key is wiped, and on order 110 section 1-14 -- the chosen identity' },
  { c: 'EZ110_DIGITS_KEY',
    clause: 'NOT a sentence of delete.html -- ITEM 110 device key. Entered on the owner ruling of 2026-09-10 that every device key is wiped, and on order 110 section 1-14 -- the digits choice' },
  { c: 'EZ110_BAR_KEY',
    clause: 'NOT a sentence of delete.html -- ITEM 110 device key. Entered on the owner ruling of 2026-09-10 that every device key is wiped, and on order 110 section 1-14 and round 3 rule 2-2 -- the two chosen slots of the bottom bar' },
  { c: 'EZ110_GENDER_ASKED_KEY',
    clause: 'NOT a sentence of delete.html -- ITEM 110 device key. Entered on the owner ruling of 2026-09-10 that every device key is wiped, and on order 110 round 3 rule 2-2 -- the gender card of the empty chat was answered' },
  { c: 'EZ110_ADHAN_ASKED_KEY',
    clause: 'NOT a sentence of delete.html -- ITEM 110 device key. Entered on the owner ruling of 2026-09-10 that every device key is wiped, and on order 110 round 3 rule 2-2 -- the call-to-prayer card of the empty chat was answered' },
  { c: 'EZ110_FONT_KEY',
    clause: 'NOT a sentence of delete.html -- ITEM 110 device key. Entered on the owner ruling of 2026-09-10 that every device key is wiped, and on order 110 round 3 rule 2-2 -- the interface font chosen in Settings' },
  // THE NEW MUSHAF'S OWN STORE, 2026-09-26. Swept by prefix in resetAll (ezikClearMushafLab), and
  // each name is entered here beside the sentence that asks for it. The marks, the last page and
  // the recent pages are "your place in the Mushaf" (delete.html:107 / :180); the rest are the
  // reader's own notes and settings, which that page covers in its line "Everything is wiped
  // immediately" / «يُمحى كلُّ شيءٍ في الحال» in section 2 -- and names no further.
  { lab: 'bm', clause: 'your place in the Mushaf -- the marks the reader placed in the new reader' },
  { lab: 'last', clause: 'your place in the Mushaf -- the last page of the new reader' },
  { lab: 'recent', clause: 'your place in the Mushaf -- the pages the new reader opened recently' },
  { lab: 'notes', clause: 'Everything is wiped immediately -- the notes the reader wrote' },
  { lab: 'refl', clause: 'Everything is wiped immediately -- the reflections the reader wrote' },
  { lab: 'tags', clause: 'Everything is wiped immediately -- the tags the reader placed' },
  { lab: 'fav', clause: 'Everything is wiped immediately -- the favourites the reader kept' },
  { lab: 'settings', clause: 'Everything is wiped immediately -- the settings of the new reader' },
  { lab: 'hintSeen', clause: 'Everything is wiped immediately -- the hint the new reader has seen' },
  // Item 86 (memorizer) -- the eight device keys of the memorisation record, each wiped by its constant.
  { c: 'MEM86_HELD_KEY',
    clause: 'your place in the Mushaf, your memorisation progress and the adhkar you have read -- the ayat marked memorised' },
  { c: 'MEM86_RANGES_KEY',
    clause: 'your place in the Mushaf, your memorisation progress and the adhkar you have read -- the ranges the reader saved' },
  { c: 'MEM86_WORDS_KEY',
    clause: 'your place in the Mushaf, your memorisation progress and the adhkar you have read -- the word log of tests and hints' },
  { c: 'MEM86_TESTS_KEY',
    clause: 'your place in the Mushaf, your memorisation progress and the adhkar you have read -- the finished test results' },
  { c: 'MEM86_RUN_KEY',
    clause: 'your place in the Mushaf, your memorisation progress and the adhkar you have read -- the paused test' },
  { c: 'MEM86_PLANS_KEY',
    clause: 'your place in the Mushaf, your memorisation progress and the adhkar you have read -- the plans and their sessions' },
  { c: 'MEM86_DAYS_KEY',
    clause: 'your place in the Mushaf, your memorisation progress and the adhkar you have read -- the activity days and the streak' },
  { c: 'MEM86_PREFS_KEY',
    clause: 'your place in the Mushaf, your memorisation progress and the adhkar you have read -- the memorizer switches' },
];

// What must be standing afterwards, and the reason each one is allowed to stand.
const MUST_STAY = [
  { lit: 'ezik_dima_epoch_v1', why: 'ORDER T2 F5: deletion boundary advances; no user progress remains' },
  { c: 'HIJRI_OFFSET_KEY',
    why: 'delete.html promises it in neither language; erasing it would widen the button' },
  // ITEM 67. THE SAME RULE AS THE HIJRI OFFSET, BY THE SAME OWNER'S REASONING. delete.html
  // names four things it erases and two it keeps, and the reminder switch is in neither list.
  // Erasing it would widen the button beyond its own page -- and it would do it in the most
  // expensive direction available: a reader who had granted the system permission and turned
  // the reminder on would find it silently off, with the permission still granted, and no
  // sentence anywhere that had warned them. The page is not touched to make room for it.
  { c: 'PRAYER_NOTIFY_KEY',
    why: 'delete.html promises it in neither language; erasing it would widen the button' },
  { c: 'LEGACY_PIN_HASH_KEY',
    why: 'delete.html:95 / :139 -- the digest of the parental lock code is named as remaining' },
  { c: 'DEVICE_ID_KEY',
    why: 'delete.html:95 / :139 -- the device identifier that digest is tied to' },
  { c: 'EZ_LANG_KEY', why: 'not promised -- the interface language' },
  { c: 'SPEND_GATE_KEY', why: 'not promised' },
  { c: 'EZIK_WM_KEY', why: 'not promised' },
  { c: 'EZIK_ENTER_KEY', why: 'not promised' },
  { c: 'EZIK_WM_HIDE_KEY', why: 'not promised' },
  { c: 'THEME_KEY', why: 'not promised' },
  { c: 'FOUNDER_TOKEN_KEY', why: 'not promised' },
  { c: 'EZIK_DHIKR_CYCLE_KEY', why: 'not promised' },
  { c: 'EZIK_FATWA_SCHOLARS_KEY', why: 'not promised' },
  { c: 'ADHKAR_UI_V2_KEY', why: 'not promised' },
  { c: 'ADHKAR_STREAK_KEY', why: 'not promised' },
  { c: 'MUSHAF_SVG_KEY', why: 'not promised' },
  { c: 'MADINA_IMG_KEY', why: 'not promised' },
  // 2026-09-26 -- the new mushaf's rollback flag, a device renderer switch of exactly the kind of
  // the two above. It holds no reading and no content; the reader's own store is swept by prefix.
  { c: 'MUSHAF_LAB_KEY', why: 'not promised' },
  // ITEM 75 RIDER 1 -- WHERE FOUR OF THESE WENT, 2026-09-10. WIRD_LIST_KEY, DAILY_WIRD_KEY,
  // HOME_ORDER_KEY and EZWID_KEY stood here, the last two under a note asking the owner to
  // confirm. He ruled: every device key is wiped by "delete all my data", and the four move
  // together so that each feature is erased whole rather than half. They are in MUST_GO_NEW
  // above now, and resetAll removes all four by their named constants.
  { lit: 'tashkeel_v1', why: 'not promised' },
  // ITEM 38 C (2026-11-28) -- the Forty reader's text size, set by a pinch: a display preference of exactly the
  // kind of THEME_KEY and tashkeel_v1 above, holding no reading and no content. Erasing it would need resetAll,
  // which that order did not open; if the owner wants it erased, it moves to MUST_GO_NEW with one line in resetAll.
  { c: 'ARB_TEXT_SCALE_KEY', why: 'not promised -- the Forty reader\u2019s text size, a display preference' },
];

// Resolved once, here, so every case below compares real keys and a rename fails loudly above.
const GONE_ALREADY = MUST_GO_ALREADY.map(keyFor);
const GONE_NEW = MUST_GO_NEW.map((e) => ({ key: keyFor(e), clause: e.clause, family: !!e.lab }));
const STAYS = MUST_STAY.map((e) => ({ key: keyFor(e), why: e.why }));

const GO = new Set(GONE_ALREADY.concat(GONE_NEW.map((x) => x.key)));
const STAY = new Set(STAYS.map((x) => x.key));

// ---------------------------------------------------------------------------
// THE FAKES.
// ---------------------------------------------------------------------------

/** localStorage, in a Map, with the one thing a stub usually forgets: the ability to list keys. */
function fakeStorage() {
  const m = new Map();
  return {
    getItem: (k) => (m.has(k) ? m.get(k) : null),
    setItem: (k, v) => { m.set(k, String(v)); },
    removeItem: (k) => { m.delete(k); },
    // The two a prefix sweep walks the store with, as the real Storage has them.
    get length() { return m.size; },
    key: (i) => { const a = Array.from(m.keys()); return i >= 0 && i < a.length ? a[i] : null; },
    has: (k) => m.has(k),
    keys: () => Array.from(m.keys()),
    size: () => m.size,
  };
}

function fakeWindow(events) {
  return {
    dispatchEvent: (e) => { events.push(e); return true; },
    addEventListener: () => {},
    removeEventListener: () => {},
  };
}

function fakeDocument(painted) {
  return {
    documentElement: {
      setAttribute: (k, v) => { painted.push([k, v]); },
      getAttribute: () => null,
    },
  };
}

function FakeCustomEvent(type, init) {
  this.type = type;
  this.detail = init && init.detail;
}

/** One press-ready harness, its storage seeded with the whole roster, plus what the press did. */
function scene(opts) {
  const o = opts || {};
  const asked = [];
  const events = [];
  const painted = [];
  const setters = [];
  const storage = fakeStorage();
  const fetched = [];
  const bodies = [];
  const alerted = [];
  const alertSawSession = [];
  const timers = [];
  const cacheDeleted = [];

  // Every key the application knows, each with a value that is plainly this tool's, so a survivor
  // read back later cannot be mistaken for a default the code invented for itself.
  for (const k of ALL_KEYS) storage.setItem(k, 'SEED:' + k);
  // The conversation index is real JSON, because ezikClearAllChats parses it to find the bodies.
  storage.setItem(keyOf('EZIK_CHATS_KEY'), JSON.stringify(CHAT_IDS.map((id) => ({ id: id, pk: 'p1', at: 1 }))));
  for (const id of CHAT_IDS) storage.setItem(keyOf('EZIK_CHAT_PREFIX') + id, JSON.stringify([{ role: 'user', text: 'x' }]));
  // The new mushaf's own store, every name its reader writes.
  for (const n of LAB_NAMES) storage.setItem(keyOf('MUSHAF_LAB_STORE_PREFIX') + n, JSON.stringify('SEED:' + n));

  const env = {
    window: fakeWindow(events),
    // item 74 E1: the language filter reads a baked list and the host; a preview-shaped host offers every language
    EZIK_ENABLED_LANGS: ['ar', 'en'],
    location: { hostname: 'localhost' },
    document: fakeDocument(painted),
    localStorage: storage,
    confirm: (q) => { asked.push(q); return o.answer !== false; },
    CustomEvent: FakeCustomEvent,
    setDirectConvoLocked: (v) => { setters.push(['setDirectConvoLocked', v]); },
    setProfile: (v) => { setters.push(['setProfile', v]); },
    setMessages: (v) => { setters.push(['setMessages', v]); },
    setChatId: (v) => { setters.push(['setChatId', v]); },
    setChatList: (v) => { setters.push(['setChatList', v]); },
    setScreen: (v) => { setters.push(['setScreen', v]); },
    chatIdRef: { current: 'c_alpha' },
    fetch: (u, i) => {
      fetched.push(String(u)); bodies.push(i && i.body ? JSON.parse(i.body) : null);
      const st = o.fetchStatus || 200;
      return Promise.resolve({ ok: st === 200, status: st, json: async () => (st === 200 ? { ok: true } : { ok: false, error: st === 401 ? 'sync-session-invalid' : 'sync-unavailable' }) });
    },
    alert: (m) => { alerted.push(String(m)); alertSawSession.push(storage.getItem(keyOf('AUTH_SESSION_KEY')) !== null); },
    clearTimeout: () => {},
    navigator: { serviceWorker: { controller: { postMessage: (m) => { cacheDeleted.push(m); } } } },
    crypto: { getRandomValues: (a) => a, randomUUID: () => 'uuid-fixture-0001' },
  };
  return {
    fetched: fetched, bodies: bodies, alerted: alerted, alertSawSession: alertSawSession, timers: timers, cacheDeleted: cacheDeleted,
    h: makeHarness(env), env: env, storage: storage,
    asked: asked, events: events, painted: painted, setters: setters,
    seeded: storage.keys().slice(),
  };
}

/** Press the button and report what went and what stayed. */
function press(opts) {
  const s = scene(opts);
  const before = new Set(s.seeded);
  s.h.resetAll();
  const after = new Set(s.storage.keys());
  const gone = Array.from(before).filter((k) => !after.has(k)).sort();
  const left = Array.from(after).sort();
  return { s: s, before: before, after: after, gone: gone, left: left };
}

// ---------------------------------------------------------------------------
// THE CASES.
// ---------------------------------------------------------------------------
const results = [];
function run(name, fn) {
  try { results.push({ name: name, ok: true, detail: fn() || '' }); }
  catch (e) { results.push({ name: name, ok: false, detail: e.message }); }
}

/** The same, for a case that has to await a store. Same array, same counting, same report. */
async function runAsync(name, fn) {
  try { results.push({ name: name, ok: true, detail: (await fn()) || '' }); }
  catch (e) { results.push({ name: name, ok: false, detail: e.message }); }
}
function eq(actual, expected, what) {
  const a = JSON.stringify(actual);
  const b = JSON.stringify(expected);
  if (a !== b) throw new Error(what + ': got ' + a + ', wanted ' + b);
}
function is(cond, what) { if (!cond) throw new Error(what); }

// ---- 0. The roster this tool seeds is the roster it has an opinion about. -------------------
run('every key app.jsx knows is classified -- must go, or must stay, and never neither', () => {
  const unclassified = Array.from(ALL_KEYS).filter((k) => !GO.has(k) && !STAY.has(k)).sort();
  is(unclassified.length === 0,
    'app.jsx knows ' + unclassified.length + ' key(s) this tool has no opinion about: '
    + unclassified.join(', ') + ' -- decide whether "delete all my data" promises each one, '
    + 'then add it to MUST_GO_ALREADY or to MUST_STAY.');
  const both = Array.from(GO).filter((k) => STAY.has(k));
  is(both.length === 0, 'classified as both go and stay: ' + both.join(', '));
  const phantom = Array.from(STAY).filter((k) => !ALL_KEYS.has(k)).sort();
  is(phantom.length === 0,
    'this tool expects ' + phantom.join(', ') + ' to survive, but app.jsx no longer knows that '
    + 'name -- an expectation about a key nobody writes proves nothing');
  return ALL_KEYS.size + ' keys read out of app.jsx; ' + GO.size + ' must go, ' + STAY.size
    + ' must stay, 0 unclassified';
});

run('...and every name excused from that roster really is a key into something else', () => {
  const names = Object.keys(NOT_A_STORAGE_KEY);
  is(names.length > 0, 'the excuse roster is empty -- delete this case with it');
  for (const name of names) {
    const decl = TOP.get(name);
    is(!!decl, 'app.jsx no longer declares ' + name + ', so the excuse for it is scenery');
    const init = decl.node.init;
    is(!!init && init.type === 'StringLiteral',
      name + ' is no longer a plain string constant, and the excuse for it no longer describes it');
    // THE EXCUSE IS CHECKED, NOT TAKEN. A name excused from the storage roster must never be
    // handed to the store -- by its own constant or by its literal. The moment it is, it IS a
    // storage key, the excuse is false, and this case is the thing that says so.
    is(!literalKeys.has(init.value),
      name + ' is excused as "not a storage key", but its literal "' + init.value + '" is handed'
      + ' straight to localStorage somewhere in app.jsx');
    is(!byConstant.has(name),
      name + ' is excused as "not a storage key", but app.jsx hands it to localStorage by name');
    is(String(NOT_A_STORAGE_KEY[name]).trim().length > 20,
      name + ' is excused with no reason worth reading');
  }
  return names.length + ' excused name(s), each still declared, each with a reason, none of them'
    + ' reaching the store';
});

// ---- 1. The four the page already promised. -------------------------------------------------
run('the keys the page promises and the code did not keep are gone, each by name', () => {
  const r = press();
  const lines = [];
  for (const item of GONE_NEW) {
    is(r.before.has(item.key), item.key + ' was never seeded -- this case is measuring nothing');
    is(!r.after.has(item.key),
      item.key + ' SURVIVED "delete all my data", and delete.html promises it goes: "'
      + item.clause + '"');
    lines.push(item.key);
  }
  return lines.join(' · ') + ' -- all ' + lines.length + ' gone';
});

// ---- 1b. The new mushaf's names are the names its reader really writes. ---------------------
run('the new mushaf store names on this roster are exactly the ones its reader writes', () => {
  const lab = fs.readFileSync(LAB_SRC, 'utf8');
  is(lab.indexOf("localStorage.getItem('" + keyOf('MUSHAF_LAB_STORE_PREFIX') + "' + k)") !== -1
    && lab.indexOf("localStorage.setItem('" + keyOf('MUSHAF_LAB_STORE_PREFIX') + "' + k,") !== -1,
    'mushaf-lab/app.js no longer keeps its store under ' + keyOf('MUSHAF_LAB_STORE_PREFIX'));
  const used = new Set();
  const re = /store\.(?:get|set)\('([A-Za-z0-9_]+)'/g;
  let m;
  while ((m = re.exec(lab))) used.add(m[1]);
  is(used.size > 0, 'no store names found in mushaf-lab/app.js -- this case is measuring nothing');
  const unlisted = Array.from(used).filter((n) => LAB_NAMES.indexOf(n) === -1).sort();
  is(unlisted.length === 0, 'the reader writes ' + unlisted.join(', ') + ' and this roster does not seed it');
  const stale = LAB_NAMES.filter((n) => !used.has(n)).sort();
  is(stale.length === 0, 'this roster seeds ' + stale.join(', ') + ' and the reader no longer writes it');
  const onRoster = GONE_NEW.filter((x) => x.family).length;
  eq(onRoster, LAB_NAMES.length, 'store names entered in MUST_GO_NEW');
  return used.size + ' names, each seeded and each on the roster';
});

// ---- 1c. ORDER KIDS2 (PART X): the children's section's own store goes with everything else. ----
// The section is its own page of this origin. Its keys are named in ITS core file (B.KEY, B.OLD_KEYS, B.DB), so this
// case reads them out of that file, holds each one to the prefix app.jsx sweeps, seeds them, presses, and counts.
run("KIDS2: the press sweeps the children's section -- every key under its prefix, and its one database", () => {
  const sec = fs.readFileSync(path.join(REPO, 'baraem', 'baraem.js'), 'utf8');
  const prefix = keyOf('BARAEM_STORE_PREFIX');
  const dbDecl = TOP.get('BARAEM_VOICE_DB');
  is(!!dbDecl && !!dbDecl.node.init && dbDecl.node.init.type === 'StringLiteral', 'app.jsx no longer declares BARAEM_VOICE_DB as a plain string');
  const db = dbDecl.node.init.value;
  const keyLine = /B\.KEY = \{([^}]*)\};/.exec(sec);
  is(!!keyLine, 'baraem/baraem.js no longer declares B.KEY on one line -- this case is measuring nothing');
  const names = [];
  const re = /'([A-Za-z0-9_.-]+)'/g;
  let m;
  while ((m = re.exec(keyLine[1]))) names.push(m[1]);
  const oldLine = /B\.OLD_KEYS = \[([^\]]*)\];/.exec(sec);
  if (oldLine) { while ((m = re.exec(oldLine[1]))) names.push(m[1]); }
  is(names.length >= 7, 'only ' + names.length + ' section keys found -- this case is measuring nothing');
  const stray = names.filter((n) => n.indexOf(prefix) !== 0);
  is(stray.length === 0, 'the section keeps ' + stray.join(', ') + ' outside the prefix the button sweeps');
  const dbLine = /B\.DB = '([^']+)';/.exec(sec);
  is(!!dbLine && dbLine[1] === db, "the section's database is not the one the button deletes");
  const s = scene();
  for (const n of names) s.storage.setItem(n, 'SEED:' + n);
  s.storage.setItem(prefix + 'a_key_of_a_later_build', 'SEED');
  const tab = fakeStorage();
  tab.setItem(prefix + 'tab', 'SEED'); tab.setItem('not_the_sections', 'SEED');
  const dropped = [];
  s.env.window.sessionStorage = tab;
  s.env.window.indexedDB = { deleteDatabase: (n) => { dropped.push(n); return {}; } };
  s.h.resetAll();
  const left = s.storage.keys().filter((k) => k.indexOf(prefix) === 0);
  eq(left, [], 'section keys still on the device after the press');
  eq(tab.keys(), ['not_the_sections'], "what the press left in this tab's session store");
  is(dropped.indexOf(db) !== -1, 'the press did not delete the database ' + db);
  return names.length + ' named keys and 1 unnamed under ' + prefix + ' gone; database ' + db + ' deleted';
});

// ---- 2. The control: what was not promised is not touched. ----------------------------------
run('ezik_hijri_offset_v1 is still there -- the page promises it in neither language', () => {
  const r = press();
  const hijri = keyOf('HIJRI_OFFSET_KEY');
  is(r.before.has(hijri), 'the hijri offset was never seeded');
  is(r.after.has(hijri),
    hijri + ' was erased. Nothing on delete.html asks for that, so the button now erases more '
    + 'than it says -- the page made false in the other direction.');
  eq(r.s.storage.getItem(hijri), 'SEED:' + hijri, 'the hijri offset value after the press');
  return 'standing, and holding the exact value it was seeded with';
});

// ---- 3. The other half of the promise: what delete.html says REMAINS. -----------------------
run('the parental digest and the device identifier remain -- delete.html:95 / :139 say so', () => {
  const r = press();
  for (const k of [keyOf('LEGACY_PIN_HASH_KEY'), keyOf('DEVICE_ID_KEY')]) {
    is(r.before.has(k), k + ' was never seeded');
    is(r.after.has(k),
      k + ' was erased. delete.html:95 and :139 tell the reader it remains and that they must '
      + 'email to have it removed -- erasing it here makes those two sentences false.');
  }
  // And the page still carries the sentences this case is holding the code to.
  is(page.indexOf('بصمةُ رمزِ قفلِ الوالدين') !== -1, 'delete.html no longer carries the Arabic sentence');
  is(page.indexOf('the digest of the parental lock code') !== -1,
    'delete.html no longer carries the English sentence');
  return keyOf('LEGACY_PIN_HASH_KEY') + ' · ' + keyOf('DEVICE_ID_KEY')
    + ' both standing; both page sentences still on the page';
});

// ---- 4. No silent regression: everything erased before is still erased. ---------------------
run('every erasure this button already performed still happens, one by one', () => {
  const r = press();
  const survivors = [];
  for (const k of GONE_ALREADY) {
    is(r.before.has(k), k + ' was never seeded -- this case is measuring nothing');
    if (r.after.has(k)) survivors.push(k);
  }
  is(survivors.length === 0,
    survivors.length + ' erasure(s) this button used to perform no longer happen: '
    + survivors.join(', '));
  return GONE_ALREADY.length + '/' + GONE_ALREADY.length + ' pre-existing erasures intact';
});

run('the press erases the roster and nothing beyond it', () => {
  const r = press();
  const expected = Array.from(GO).sort();
  eq(r.gone, expected, 'the exact set of keys the press removed');
  return r.gone.length + ' keys removed, exactly the ' + expected.length + ' expected';
});

run('trialfix-t2-f5 local reset advances a durable deletion boundary', () => {
  const s = scene();
  s.storage.setItem('ezik_dima_epoch_v1','9000000000000');
  s.h.resetAll();
  eq(s.storage.getItem('ezik_dima_epoch_v1'),'9000000000001','generation must advance beyond a fast-clock imported boundary');
  is(s.storage.getItem('ezik_dima_v2') === null, 'Dima progress remains');
  is(s.storage.getItem('ezik_mem_retired_v1') === null, 'run retirement data remains');
});

// ---- 5. The survivors, printed by name for the owner to read. -------------------------------
run('what is still on the device after the button, by name', () => {
  const r = press();
  const unexpected = r.left.filter((k) => !STAY.has(k));
  is(unexpected.length === 0, 'unexpected survivors: ' + unexpected.join(', '));
  const missing = Array.from(STAY).filter((k) => !r.after.has(k)).sort();
  is(missing.length === 0, 'expected survivors that did not survive: ' + missing.join(', '));
  return r.left.length + ' survivors (listed in full below the cases)';
});

// ---- The button is still a button: the dialog, and the answer "no". -------------------------
run('answering no to the dialog erases nothing at all', () => {
  const r = press({ answer: false });
  eq(r.gone, [], 'keys removed after the reader answered no');
  eq(r.s.storage.size(), r.before.size, 'storage size after the reader answered no');
  eq(r.s.setters, [], 'React state changes after the reader answered no');
  eq(r.s.asked.length, 1, 'confirm() calls');
  return '0 removals, 0 state changes, 1 dialog';
});

run('answering yes still does the rest of what it did: state, screen, repaint', () => {
  const r = press();
  eq(r.s.asked.length, 1, 'confirm() calls');
  eq(r.s.setters, [['setDirectConvoLocked', false], ['setProfile', null], ['setMessages', []],
    ['setChatId', null], ['setChatList', []], ['setScreen', 'onboarding']],
    'the React state changes the press makes, in order');
  eq(r.s.env.chatIdRef.current, null, 'chatIdRef after the press');
  const attr = keyOf('EZIK_VISUAL_THEME_ATTR');
  const istana = keyOf('EZIK_VISUAL_THEME_ISTANA');
  const evt = keyOf('EZIK_VISUAL_THEME_EVENT');
  eq(r.s.painted, [[attr, istana]], 'the visual theme repaint');
  // C3 refreshes native widget data after the existing removals; the deletion roster is unchanged.
  const widgetEvent = keyOf('EZIK_WIDGET_DATA_EVENT');
  eq(r.s.events.map((e) => [e.type, e.detail]), [[evt, istana], [widgetEvent, null]], 'the events dispatched');
  return '1 dialog, 6 state changes in order, repainted to ' + istana + ', theme + widget refresh events';
});

// ---- The lines themselves: named constants, not a second literal. ---------------------------
run('the new removals use the named constant, never a second string literal', () => {
  const wanted = ['EZ_AI_CONSENT_KEY', 'QIBLA_LOC_KEY', 'PRAYER_PREFS_KEY', 'PRAYER_SCHEDULE_KEY',
    'AUTH_SESSION_KEY'];
  const removed = [];
  walk(V_RESET.init, (n) => {
    if (n.type !== 'CallExpression') return;
    const c = n.callee;
    if (c.type !== 'MemberExpression' || c.computed) return;
    if (!(c.object.type === 'Identifier' && c.object.name === 'localStorage')) return;
    if (c.property.name !== 'removeItem') return;
    const a = n.arguments[0];
    if (a.type === 'Identifier') removed.push(a.name);
    else if (a.type === 'StringLiteral') removed.push('"' + a.value + '"');
  });
  for (const name of wanted) {
    is(removed.indexOf(name) !== -1,
      'resetAll does not remove ' + name + ' by its named constant');
  }
  // And each new key's literal still appears exactly once in the whole file: at its declaration.
  for (const item of GONE_NEW) {
    if (item.family) continue;   // named by the reader, not by app.jsx: its prefix is checked below
    const hits = source.split("'" + item.key + "'").length - 1;
    eq(hits, 1, "occurrences of the literal '" + item.key + "' in app.jsx");
  }
  const labPrefix = keyOf('MUSHAF_LAB_STORE_PREFIX');
  eq(source.split("'" + labPrefix + "'").length - 1, 1,
    "occurrences of the literal '" + labPrefix + "' in app.jsx");
  return wanted.length + ' by constant; each literal still appears exactly once in app.jsx';
});

run('clearQiblaLoc is untouched and is still its own button', () => {
  const fn = TOP.get('clearQiblaLoc');
  is(!!fn, 'app.jsx no longer declares clearQiblaLoc');
  const body = text(fn.node);
  is(body.indexOf('QIBLA_LOC_KEY') !== -1, 'clearQiblaLoc no longer clears the qibla key');
  is(body.indexOf('PRAYER_PREFS_KEY') === -1 && body.indexOf('EZ_AI_CONSENT_KEY') === -1,
    'clearQiblaLoc has grown into a second "delete all my data"');
  return 'clearQiblaLoc@app.jsx:' + startLine(fn.node) + ' clears the qibla key and nothing else';
});

// ---- The page still says what the code is being held to. ------------------------------------
run('ITEM 142: the press deletes the mushaf downloads store, for everybody', () => {
  const sc = scene({});
  sc.h.resetAll();
  eq(sc.cacheDeleted, [{ ezik: 'downloads-clear' }], 'messages the press posts to the worker');
  const sw = fs.readFileSync(path.join(REPO, 'sw.js'), 'utf8');
  is(sw.indexOf("event.data.ezik === 'downloads-clear') event.waitUntil(caches.delete(DOWNLOADS_CACHE)") !== -1, 'sw.js does not drop DOWNLOADS_CACHE on that message');
  return 'the press asks the worker; the worker deletes ezik-mushaf-downloads-v1 (DOWNLOADS_CACHE) and not the page-scan store';
});

run('ITEMS 24 + 58: with the sync switch closed the press sends NOTHING anywhere', () => {
  const sc = scene({});
  sc.h.resetAll();
  eq(sc.fetched, [], 'requests made by the press');
  return 'zero requests: the server half is only for an account the switch is open for';
});

// ---- SYNC FIX 3 (10 October): an open account's press waits for the server. --------------------
// The scene is the same seeded device, signed in, with the switch answered OPEN for its session.
function openScene(status) {
  const sc = scene({ fetchStatus: status });
  sc.storage.setItem(keyOf('AUTH_SESSION_KEY'), JSON.stringify({ session: 'session-fixture-0123456789', email: '', provider: 'google' }));
  sc.h.openSync('session-fixture-0123456789');
  sc.seededNow = sc.storage.keys().slice().sort();
  sc.seededValues = {};
  for (const k of sc.seededNow) sc.seededValues[k] = sc.storage.getItem(k);
  return sc;
}
const flushAll = async () => { for (let i = 0; i < 20; i++) await Promise.resolve(); await new Promise((r) => setImmediate(r)); };
async function syncFix3Cases() {
  await runAsync('SYNC FIX 3: open account, server REFUSES: nothing on the device is erased, the message is shown', async () => {
    const sc = openScene(503);
    sc.h.resetAll();
    await flushAll();
    const wipes = sc.bodies.filter((b) => b && b.action === 'wipe').length;
    eq(sc.storage.keys().slice().sort(), sc.seededNow, 'the device after a refused wipe');
    is(wipes >= 1, 'no wipe was sent');
    eq(sc.alerted.length, 1, 'alerts shown');
    is(/sync\.wipeFailed|تعذّر حذفُ بياناتك/.test(sc.alerted[0]), 'the alert is not the wipe-failed message: ' + sc.alerted[0]);
    eq(sc.cacheDeleted, [], 'worker messages (the downloads store is not dropped either)');
    return 'refused: ' + wipes + ' wipe request(s), the device byte for byte as seeded, one message';
  });
  await runAsync('SYNC FIX 3: ...pressing again with the server accepting: the device is erased', async () => {
    const sc = openScene(200);
    sc.h.resetAll();
    await flushAll();
    const gone = sc.seededNow.filter((k) => sc.storage.keys().indexOf(k) === -1);
    is(sc.bodies.some((b) => b && b.action === 'wipe'), 'no wipe was sent');
    is(gone.indexOf(keyOf('EZIK_CHATS_KEY')) !== -1 && gone.indexOf(keyOf('AUTH_SESSION_KEY')) !== -1, 'the device was not erased after the server said yes');
    eq(sc.asked.length, 1, 'confirm questions (the second pass skips it)');
    eq(sc.alerted, [], 'alerts shown');
    eq(sc.cacheDeleted, [{ ezik: 'downloads-clear' }], 'item 142 still goes, after the server');
    return 'accepted: one confirm, the wipe, then ' + gone.length + ' keys erased';
  });
  await runAsync('SYNC FIX 3B: open account, DEAD SESSION (401): nothing erased, the message says sign in again then repeat', async () => {
    const sc = openScene(401);
    sc.h.resetAll();
    await flushAll();
    // THIRD ROUND: after the message the dead session leaves the device quietly -- the session key and
    // nothing else; every other key keeps the very value it was seeded with.
    const AUTH = keyOf('AUTH_SESSION_KEY');
    eq(sc.storage.keys().slice().sort(), sc.seededNow.filter((k) => k !== AUTH), 'the device after a 401 wipe (the session alone gone)');
    // (The device id is the one exception: the seed is not a well-formed id, so the request that
    // carried the wipe minted a real one in its place -- a key written, not a key erased.)
    const DEV = keyOf('DEVICE_ID_KEY');
    const moved = sc.seededNow.filter((k) => k !== AUTH && k !== DEV && sc.storage.getItem(k) !== sc.seededValues[k]);
    is(moved.length === 0, 'a key other than the session changed value: ' + moved.join(','));
    eq(sc.alertSawSession, [true], 'the session was still there when the message showed (the quiet sign-out comes after it)');
    eq(sc.bodies.filter((b) => b && b.action === 'wipe').length, 1, 'wipe requests (a 401 is not retried)');
    eq(sc.alerted.length, 1, 'alerts shown');
    is(/sync\.wipeSession|انتهى دخولُك/.test(sc.alerted[0]), 'the alert is not the sign-in-again message: ' + sc.alerted[0]);
    is(!/sync\.wipeFailed|تأكّد من الاتصال/.test(sc.alerted[0]), 'the alert is the generic connection message');
    eq(sc.cacheDeleted, [], 'worker messages');
    return '401: one wipe request, the message, then the quiet sign-out -- every other key as seeded';
  });
  await runAsync('SYNC FIX 3: the device is NOT erased before the server answers', async () => {
    const sc = openScene(200);
    sc.h.resetAll();
    eq(sc.storage.keys().slice().sort(), sc.seededNow, 'the device in the instant after the press');
    await flushAll();
    return 'synchronously after the press the device is untouched; the erase waits for the answer';
  });
}

run('delete.html still carries both promises this tool measures against', () => {
  const arabic = 'قرارُ موافقة الذكاء الاصطناعيّ ورقمُ نسخته';
  const english = 'the AI-consent decision and its version number';
  const arabicLoc = 'الموضعُ المحفوظُ للقبلةِ ومواقيتِ الصلاة';
  const englishLoc = 'the position saved for the qibla and the prayer times';
  // AND THE ENTRY DECISION, WHICH IS WHY ENTRY_CHOICE_KEY MAY BE CITED IN MUST_GO_NEW AT ALL. A
  // clause quoted there that the page does not carry is a false citation, and these two lines are
  // what would catch one -- in EITHER language, because that promise is made in both or it is not
  // made. They are written out beside the four above, in the same shape, for the same reason the
  // header gives for every expectation in this file: a promise read back out of the page it is
  // measuring would agree with any page, including a page that promised nothing.
  const arabicEntry = 'جوابُك على شاشةِ الدخول';
  const englishEntry = 'your answer on the entry screen';
  // ORDER-108D D3 -- AND THE LIBRARY'S NOTES. «delete all my data» erases what /library.html keeps
  // on the device (ezikClearLibrary: the ezlib_ keys and the database ezik-library-v1), and the page
  // now says so in both languages, in the same ' · ' sentence as the lines above. The Arabic is the
  // owner's own sentence, copied by its bytes; both are written out here for the reason given above.
  const arabicLibrary = 'ملاحظاتك في المكتبة: التظليل والتعليقات والعلامات وموضع القراءة';
  const englishLibrary = 'your library notes: highlights, comments, bookmarks and reading position';
  for (const s of [arabic, english, arabicLoc, englishLoc, arabicEntry, englishEntry, arabicLibrary, englishLibrary]) {
    is(page.indexOf(s) !== -1,
      'delete.html no longer says "' + s + '" -- either the page was weakened to fit the code, '
      + 'which is the wrong repair, or this tool measures against a sentence nobody makes.');
  }
  const lineOf = (s) => page.slice(0, page.indexOf(s)).split('\n').length;
  return 'Arabic promise at delete.html:' + lineOf(arabic)
    + ', English promise at delete.html:' + lineOf(english);
});

// ---------------------------------------------------------------------------
// THE CONTROL ITSELF -- drawn only for a live session, and never a one-press delete.
// ---------------------------------------------------------------------------
// These read the real EzikSignInRow out of app.jsx through the same parser the rest of this file
// uses. They are STRUCTURAL, and that is stated rather than glossed: the row is a React component
// with hooks, and mounting one needs the React harness tools/auth-bridge-measure.cjs already
// builds -- which is where "what the row draws after a sign-in" is pinned, totally, including the
// negative that the control which actually deletes is NOT on screen until the reader arms it.
// What is measured HERE is the shape those two presses have in the source: which branch each
// control lives in, that `armed` opens false, that the first press reaches no network, and that
// the device key is cleared only after the server said the account is gone.

const FN_ROW = topFunction('EzikSignInRow');

/** Every `X ? ... : ...` inside the row whose test is the bare identifier NAME. */
function branchOn(name) {
  const found = [];
  walk(FN_ROW, (n) => {
    if (n.type !== 'ConditionalExpression') return;
    if (n.test.type === 'Identifier' && n.test.name === name) found.push(n);
  });
  return found;
}

run('the delete control is drawn ONLY where a live session already is', () => {
  const on = branchOn('session');
  eq(on.length, 1, 'the number of `session ? ... : ...` branches in the row');
  const yes = text(on[0].consequent);
  const no = text(on[0].alternate);
  is(yes.indexOf("'auth.delete'") !== -1, 'the delete control is not inside the signed-in branch');
  is(no.indexOf('auth.delete') === -1,
    'a reader with NO session is offered a control for deleting an account they do not have');
  return 'inside the session branch at app.jsx:' + startLine(on[0]) + ', absent from the other';
});

run('deleting takes TWO presses -- the control that deletes lives behind `armed`', () => {
  let init = null;
  walk(FN_ROW, (n) => {
    if (n.type !== 'VariableDeclarator' || n.id.type !== 'ArrayPattern') return;
    const first = n.id.elements[0];
    if (first && first.type === 'Identifier' && first.name === 'armed') init = n.init;
  });
  is(!!init, 'EzikSignInRow no longer holds an `armed` state');
  eq(text(init), 'useState(false)',
    'the initial value of `armed` -- anything else opens the row already armed');

  const on = branchOn('armed');
  eq(on.length, 1, 'the number of `armed ? ... : ...` branches in the row');
  const yes = text(on[0].consequent);
  const no = text(on[0].alternate);
  is(yes.indexOf('auth.deleteConfirm') !== -1, 'the confirm control is not behind `armed`');
  is(no.indexOf('auth.deleteConfirm') === -1,
    'the control that ACTUALLY deletes is drawn before the reader armed it -- a one-press delete');
  is(yes.indexOf('auth.deleteTitle') !== -1 && yes.indexOf('auth.deleteBody') !== -1,
    'the second step does not show the sentence that says what is about to be lost');

  // And the FIRST press is only a press. It reaches nothing.
  const ask = text(innerConst('EzikSignInRow', 'askDelete').init);
  is(ask.indexOf('ezikAuthDelete') === -1 && ask.indexOf('fetch') === -1,
    'the first press already calls the server, so the confirmation is decoration');
  return '`armed` opens false; step one draws the sentence, step two draws the delete';
});

// The controller owns transport; the row owns the sole deletion entry point.
run('exactly one account-deletion call path, inside confirmDelete', () => {
  const confirm = innerConst('EzikSignInRow', 'confirmDelete').init;
  const factory = topFunction('createEzikAuthProofClient');
  const legacy = topFunction('ezikAuthDelete');
  const entries = [], endpoints = [], legacyUses = [];
  walk(ast.program, (n, parent) => {
    if (n.type === 'CallExpression' && n.callee.type === 'MemberExpression'
      && ((n.callee.property.name || n.callee.property.value) === 'action')
      && n.arguments[0] && n.arguments[0].value === 'account-delete') entries.push(n);
    if (n.type === 'StringLiteral' && n.value === '/api/auth-delete') endpoints.push(n);
    if (n.type === 'Identifier' && n.name === 'ezikAuthDelete'
      && !(parent === legacy && parent.id === n)) legacyUses.push(n);
  });
  eq(entries.length, 1, 'account-delete action call sites');
  is(entries[0].start >= confirm.start && entries[0].end <= confirm.end,
    'the deletion entry point must be inside confirmDelete');
  eq(legacyUses.length, 0, 'the retired deletion helper must have no callers or aliases');
  eq(endpoints.length, 2, 'deletion endpoint literals: controller and retired constant only');
  eq(endpoints.filter(n => n.start >= factory.start && n.end <= factory.end).length, 1,
    'one deletion transport inside the proof controller');
  const constantUses = [];
  walk(ast.program, (n, parent) => {
    if (n.type === 'Identifier' && n.name === 'SHELL_AUTH_DELETE_PATH'
      && !(parent.type === 'VariableDeclarator' && parent.id === n)) constantUses.push(n);
  });
  eq(constantUses.length, 1, 'retired endpoint constant uses');
  is(constantUses[0].start >= legacy.start && constantUses[0].end <= legacy.end,
    'retired endpoint is used only in the uncalled helper');
  return 'one confirmDelete action, one controller transport, retired helper uncalled';
});

// Execute the shipped action controller AND its adapter cleanup, with a held
// response. The storage-erasure inventory above remains independent and total.
async function accountDeletionCases() {
  await runAsync('the device is signed out only AFTER the server confirms the exact account deletion', async () => {
    const adapter = text(topFunction('ezikAuthProofClient'));
    const factory = text(topFunction('createEzikAuthProofClient'));
    const confirm = text(innerConst('EzikSignInRow', 'confirmDelete').init);
    const failureLine = text(topFunction('ezikAuthProofLine'));
    const row = text(topFunction('EzikSignInRow'));
    is(/\{line\s*\?\s*<div[^>]*>\{line\}<\/div>\s*:\s*null\}/.test(row),
      'the account row must render its nonempty failure line');
    for (const outcome of ['accepted', 'refused', 'lost', 'session-changed']) {
      let held = { session: 'delete-fixture', provider: 'google' }, answer;
      const calls = [], events = [], display = [], handlers = new Map();
      const win = { location: { href: 'https://delete.fixture.invalid/' }, btoa: value => Buffer.from(value, 'binary').toString('base64'),
        sessionStorage: { length: 0, key() { return null; }, removeItem() {} },
        addEventListener: (name, fn) => handlers.set(name, fn),
        dispatchEvent: event => events.push(event.type) };
      const response = (url, body, status = 200) => ({ url, status, redirected: false,
        headers: { get: () => 'application/json' }, json: async () => body });
      const env = { window: win, crypto: require('node:crypto').webcrypto,
        readAuthSession: () => held, getDeviceId: () => 'delete-device', capHeaders: () => ({ 'x-murabbi-device': 'delete-device' }),
        ezikAuthBridge: () => null, ezikAuthProofLegacy: () => { throw Error('unexpected sign-in'); }, EZIK_NATIVE_AUTH_SUBS: new Set(),
        writeAuthSession: () => { throw Error('unexpected session write'); },
        clearAuthSession: () => { events.push('clear'); held = null; }, CustomEvent: class { constructor(type) { this.type = type; } },
        busy: false, proofStatus: { busy: false }, setBusy: value => display.push(['busy', value]),
        setLine: value => display.push(['line', value]), setSession: value => display.push(['session', value]),
        setArmed: value => display.push(['armed', value]), setDone: value => display.push(['done', value]),
        ezT: key => {
          const values = [];
          walk(ast.program, n => {
            if (n.type === 'ObjectProperty' && n.key.value === key && n.value.type === 'StringLiteral') values.push(n.value.value);
          });
          eq(values.length, 2, 'failure translation entries for ' + key);
          is(values.every(value => value.trim().length > 0), 'nonempty failure translations for ' + key);
          return values[0];
        },
        fetch: async (url, init) => {
          calls.push({ url, init });
          if (url.endsWith('/api/auth-capabilities')) return response(url, { ok: true, proofVersion: 0 });
          eq(url, 'https://delete.fixture.invalid/api/auth-delete', 'exact deletion endpoint');
          eq(JSON.parse(init.body), { session: 'delete-fixture' }, 'exact original account');
          eq(init.headers['x-murabbi-device'], 'delete-device', 'device binding');
          return new Promise((resolve, reject) => { answer = () => outcome === 'lost' ? reject(Error('lost response')) : resolve(response(url, outcome === 'refused' ? { ok: false, error: 'auth-reauth-required' } : { ok: true }, outcome === 'refused' ? 428 : 200)); });
        } };
      const names = Object.keys(env);
      const make = new Function(...names, 'let EZIK_AUTH_PROOF_CLIENT = null; let EZIK_AUTH_PROOF_OBSERVED_ON = false; let EZIK_AUTH_PROOF_LIFECYCLE_BOUND = false;\n' + factory + '\n' + failureLine + '\n' + adapter + '\nreturn { client: ezikAuthProofClient(), confirm: ' + confirm + ' };');
      const h = make(...names.map(name => env[name]));
      h.confirm();
      for (let i = 0; i < 50 && !answer; i++) await new Promise(resolve => setImmediate(resolve));
      is(!!answer, 'controller did not submit deletion');
      eq(events, [], 'no local cleanup before the server answers');
      is(!display.some(row => row[0] === 'done' || row[0] === 'session'), 'UI completed before confirmation');
      if (outcome === 'session-changed') held = { session: 'replacement-fixture', provider: 'google' };
      answer();
      for (let i = 0; i < 50 && h.client.state().busy; i++) await new Promise(resolve => setImmediate(resolve));
      await new Promise(resolve => setImmediate(resolve));
      eq(events, outcome === 'accepted' ? ['clear', 'ezik:auth:signedout'] : [], outcome + ' cleanup');
      eq(display.some(row => row[0] === 'session' && row[1] === null), outcome === 'accepted', outcome + ' row session');
      eq(display.some(row => row[0] === 'done' && row[1] === true), outcome === 'accepted', outcome + ' completion UI');
      if (outcome !== 'accepted') is(!!held, outcome + ' retained the live session');
      if (outcome === 'refused' || outcome === 'lost') {
        const lines = display.filter(row => row[0] === 'line');
        const last = lines.length ? lines[lines.length - 1][1] : null;
        is(typeof last === 'string' && last.trim().length > 0,
          outcome + ' deletion must show a nonempty failure line');
      }
      h.client.dispose();
    }
    return 'real confirmDelete, controller and adapter: held, accepted, refused, lost and replacement-session outcomes';
  });
}

run('the six sentences exist in BOTH languages, none empty, none untranslated', () => {
  const keys = ['auth.delete', 'auth.deleteTitle', 'auth.deleteBody', 'auth.deleteConfirm',
    'auth.deleteDone', 'auth.deleteFailed'];
  const lens = [];
  for (const k of keys) {
    const re = new RegExp("'" + k.replace(/\./g, '\\.') + "': '([^']*)'", 'g');
    const vals = [];
    let m;
    while ((m = re.exec(source)) !== null) vals.push(m[1]);
    eq(vals.length, 2, 'dictionary entries for ' + k + ' (one per language)');
    is(vals[0].trim() !== '' && vals[1].trim() !== '', k + ' is empty in one half');
    is(vals[0] !== vals[1], k + ' was never translated');
    lens.push(k + ':' + vals[0].length);
  }
  // The consequence sentence is the one that has to carry three facts -- what goes, what does
  // NOT go, and what remains. A placeholder cannot be that sentence.
  const body = source.match(/'auth\.deleteBody': '([^']*)'/)[1];
  is(body.length > 100, 'the Arabic consequence sentence is ' + body.length
    + ' characters -- too short to say what is erased, what is kept and what remains');
  return lens.join(' · ');
});

// ===========================================================================
// THE SECOND HALF: "DELETE MY ACCOUNT" -- the server erasure, measured the same way.
// ===========================================================================
// WHY IT LIVES IN THIS FILE. The button above is a LOCAL erasure: it clears this device and
// touches no server. api/auth-delete.js is the other one -- it erases the account, the
// verified-email index and the session from the store, and touches nothing on the device. The
// two are the whole truth of "what is deleted when a reader asks to be deleted", they are read
// by the same person off the same page, and a tool that measured one and not the other would be
// answering half of the only question that matters. Registering a second gate for the other
// half would have cost six files and split that answer across two reports.
//
// IT DRIVES THE REAL ROUTE, NOT A DESCRIPTION OF IT. api/auth-delete.js is read from disk, its
// import statements -- and only those -- are rewritten so an ES module can be evaluated here,
// and every other byte is the shipped byte. lib/auth/account.js, lib/auth/store.js,
// lib/daycap.js and lib/attempts.js are imported FOR REAL. The single fake is lib/ratelimit.js,
// which builds an Upstash client at module scope and, being the one family that fails CLOSED,
// would answer 429 to every request on a machine with no credentials -- so the throttle is
// stood in for, and the case that it refuses when it cannot count is asserted against the stub.
//
// THE STORE IS A MAP THIS TOOL FULLY CONTROLS, reached through __setAuthStoreForTest -- the seam
// lib/auth/store.js already publishes for exactly this. So "the three keys are gone" is a fact
// read back out of the store, not a line of source that says it deletes them.

const nodeUrl = require('url');

/** A Redis the tool owns: enough of the surface lib/auth/store.js actually uses, and no more. */
function fakeRedis(opts) {
  const o = opts || {};
  const map = new Map();
  const touched = [];
  return {
    map: map,
    touched: touched,
    async get(k) {
      touched.push(k);
      if (o.failGet && o.failGet(k)) throw new Error('the store cannot be read');
      return map.has(k) ? map.get(k) : null;
    },
    async set(k, v, so) {
      touched.push(k);
      if (o.failSet && o.failSet(k)) throw new Error('the store cannot be written');
      if (so && so.nx && map.has(k)) return null;
      map.set(k, String(v));
      return 'OK';
    },
    async del(k) {
      touched.push(k);
      if (o.failDel && o.failDel(k)) throw new Error('the store refuses to delete');
      map.delete(k);
      return 1;
    },
    async expire(k) { touched.push(k); return 1; },
    async eval(script, keys, argv) {
      return require('../tests/auth-lua-fixture.cjs').runAuthLua(script, keys, argv, {
        get(k) { touched.push(k); if (o.failGet && o.failGet(k)) throw Error('read failure'); return map.has(k) ? map.get(k) : null; },
        set(k, v) { touched.push(k); if (o.failSet && o.failSet(k)) throw Error('write failure'); map.set(k, v); return 'OK'; },
        del(k) { touched.push(k); if (o.failDel && o.failDel(k)) throw Error('delete failure'); return map.delete(k) ? 1 : 0; },
      });
    },
  };
}

/** The response object a Vercel handler is handed, recorded rather than sent. */
function fakeRes() {
  const r = {
    statusCode: 0, body: null, ended: false, headers: {},
    setHeader(k, v) { r.headers[String(k).toLowerCase()] = v; },
    status(c) { r.statusCode = c; return r; },
    json(b) { r.body = b; r.ended = true; return r; },
    end() { r.ended = true; return r; },
  };
  return r;
}

/**
 * The route, lifted. Imports become `__dep()` lookups and the default export becomes a return;
 * a form this does not know THROWS rather than being skipped, because an unhandled statement
 * would leave a name undefined and the failure would surface far from its cause.
 */
function liftRoute(rel, dep) {
  const src = fs.readFileSync(path.join(REPO, rel), 'utf8');
  const tree = parser.parse(src, { sourceType: 'module' });
  const edits = [];
  let defaultName = null;
  for (const node of tree.program.body) {
    if (node.type === 'ImportDeclaration') {
      const names = node.specifiers.map((sp) => {
        if (sp.type !== 'ImportSpecifier') {
          throw new Error(rel + ': a default or namespace import is not handled by this tool');
        }
        return sp.imported.name === sp.local.name
          ? sp.local.name : sp.imported.name + ': ' + sp.local.name;
      });
      edits.push({ start: node.start, end: node.end,
        text: 'const { ' + names.join(', ') + ' } = __dep(' + JSON.stringify(node.source.value) + ');' });
    } else if (node.type === 'ExportDefaultDeclaration') {
      if (!node.declaration.id) throw new Error(rel + ': the default export has no name');
      defaultName = node.declaration.id.name;
      edits.push({ start: node.start, end: node.declaration.start, text: '' });
    } else if (node.type.indexOf('Export') === 0) {
      throw new Error(rel + ': ' + node.type + ' is not handled by this tool');
    }
  }
  if (!defaultName) throw new Error(rel + ' has no default export');
  let out = src;
  edits.sort((a, b) => b.start - a.start);
  for (const e of edits) out = out.slice(0, e.start) + e.text + out.slice(e.end);
  return new Function('__dep', '"use strict";' + out + ';return ' + defaultName + ';')(dep);
}

const ROUTE = 'api/auth-delete.js';
const ROUTE_SRC = fs.readFileSync(path.join(REPO, ROUTE), 'utf8');

let STORE = null, ACCOUNT = null, DAYCAP = null, ATTEMPTS = null, SYNC = null, REAUTH = null, PROOF = null;

const FX = {
  provider: 'a-provider',
  sub: '1234567890',
  email: 'Reader@Example.com',
  device: 'device-abcdefgh',
  parentKey: 'pc:v1:rec:device-abcdefgh',
};

/** A store holding one account, its index entry, its session -- and a parental record beside them. */
async function seed(opts) {
  const o = opts || {};
  const redis = fakeRedis(o);
  STORE.__setAuthStoreForTest(redis);

  const key = STORE.accountKey(FX.provider, FX.sub);
  const sessionId = 'session-fixture';
  const idxKey = STORE.emailIndexKey(ACCOUNT.emailDigest(FX.email));

  redis.map.set(key, JSON.stringify({
    v: 1, provider: FX.provider, sub: FX.sub, email: FX.email, emailVerified: true,
    createdAt: 1, lastSeenAt: 2,
  }));
  redis.map.set(idxKey, JSON.stringify({
    v: 1, accountKey: o.indexPointsAt || key, createdAt: 1,
  }));
  if (!o.noSession) {
    redis.map.set(STORE.sessionKey(sessionId), JSON.stringify({
      accountKey: key, createdAt: 1, expiresAt: o.expiredAt || (Date.now() + 60000),
    }));
  }
  redis.map.set(FX.parentKey, 'the digest of the parental lock code');

  redis.touched.length = 0;              // the seeding is not part of what the route touched
  return { redis: redis, key: key, idxKey: idxKey, sessionId: sessionId };
}

/** One call of the real route over that store. */
async function callRoute(scene, opts) {
  const o = opts || {};
  const cors = [];
  const dep = (spec) => {
    if (spec === '../lib/ratelimit.js') {
      return {
        applyCorsOrigin: () => { cors.push(1); },
        checkAuthLimit: async () => ({ ok: o.throttleOk !== false }),
      };
    }
    if (spec === '../lib/attempts.js') return ATTEMPTS;
    if (spec === '../lib/daycap.js') return DAYCAP;
    if (spec === '../lib/auth/account.js') return ACCOUNT;
    if (spec === '../lib/auth/reauth.js') return REAUTH;
    if (spec === '../lib/auth/proof.js') return PROOF;
    // ITEM 24: the sync erasure the route runs before the account delete. The real module is
    // supplied; with no KV on this machine it erases nothing (no space can exist), and a case
    // below swaps in one that refuses, to prove a refused sync erasure stops the delete.
    if (spec === '../lib/sync/service.js') return o.sync || SYNC;
    throw new Error(ROUTE + ' now imports ' + spec + ' -- this tool supplies no such module, so '
      + 'it would have been evaluated as undefined and failed somewhere else entirely.');
  };
  const handler = liftRoute(ROUTE, dep);
  const headers = Object.prototype.hasOwnProperty.call(o, 'headers')
    ? o.headers : { 'x-murabbi-device': FX.device };
  const req = {
    method: o.method || 'POST',
    headers: headers,
    body: Object.prototype.hasOwnProperty.call(o, 'body')
      ? o.body : { session: scene ? scene.sessionId : 'nothing' },
  };
  const res = fakeRes();
  await handler(req, res);
  return { res: res, cors: cors.length };
}

const gone = (scene, k) => !scene.redis.map.has(k);

// ---------------------------------------------------------------------------
// THE CASES -- the server half.
// ---------------------------------------------------------------------------
async function serverCases() {
  const load = (...bits) => import(nodeUrl.pathToFileURL(path.join(REPO, ...bits)).href);
  STORE = await load('lib', 'auth', 'store.js');
  ACCOUNT = await load('lib', 'auth', 'account.js');
  REAUTH = await load('lib', 'auth', 'reauth.js');
  PROOF = await load('lib', 'auth', 'proof.js');
  DAYCAP = await load('lib', 'daycap.js');
  ATTEMPTS = await load('lib', 'attempts.js');
  SYNC = await load('lib', 'sync', 'service.js');

  // ---- THE ERASURE ITSELF: three keys, each named, each read back out of the store. --------
  await runAsync('the account, the email index and the session are ALL THREE erased, by name', async () => {
    const s = await seed({});
    const r = await callRoute(s, {});
    eq(r.res.statusCode, 200, 'the status of a good delete');
    eq(r.res.body, { ok: true }, 'the body of a good delete');
    is(gone(s, s.key), 'the ACCOUNT RECORD survived the delete: ' + s.key);
    is(gone(s, s.idxKey), 'the EMAIL INDEX survived the delete: ' + s.idxKey
      + ' -- an index entry left behind is an arrow to a dead account, and the next sign-in that '
      + 'proves the same address welds a live reader onto a ghost.');
    is(gone(s, STORE.sessionKey(s.sessionId)),
      'the SESSION survived the delete -- an erased account with four hundred days of live session is '
      + 'the contradiction ruling 3 exists to prevent.');
    return 'account + index + session, all three gone';
  });

  await runAsync('the parental lock digest is NOT touched -- it is the parent record, not the account', async () => {
    const s = await seed({});
    await callRoute(s, {});
    is(s.redis.map.has(FX.parentKey), 'pc: was erased by an account delete');
    const pc = s.redis.touched.filter((k) => String(k).indexOf('pc:') === 0);
    eq(pc, [], 'pc: keys this route touched at all');
    return FX.parentKey + ' standing; 0 pc: keys read or written';
  });

  await runAsync('the deletion families are exact: account, index, session, grant, persistent generation', async () => {
    const s = await seed({});
    await callRoute(s, {});
    const allowed = [STORE.ACCOUNT_PREFIX, STORE.EMAIL_INDEX_PREFIX, STORE.SESSION_PREFIX, 'role:v1:', 'auth:generation:v1:'];
    const strays = s.redis.touched.filter((k) => !allowed.some((p) => String(k).indexOf(p) === 0));
    eq(Array.from(new Set(strays)), [], 'keys outside the three declared families');
    is(!/process\.env/.test(ROUTE_SRC), ROUTE + ' reads an environment variable');
    return s.redis.touched.length + ' key touches, all inside ' + allowed.join(' / ')
      + '; 0 environment variables';
  });

  // ---- THE DIGEST COMES FROM THE RECORD, NEVER FROM THE CALLER. ---------------------------
  await runAsync('the index is found through the record OWN address, not through the body', async () => {
    const s = await seed({});
    // A body carrying an address, a provider and a subject that all name someone else. Not one
    // of them is read, so the delete still lands on the account the SESSION names.
    const r = await callRoute(s, {
      body: { session: s.sessionId, email: 'someone-else@example.com',
        provider: 'another-provider', sub: '999', accountKey: 'acct:v1:x:y' },
    });
    eq(r.res.statusCode, 200, 'the status');
    is(gone(s, s.idxKey), 'the index derived from the RECORD address was not removed');
    for (const word of ['body.email', 'body.provider', 'body.sub', 'body.accountKey']) {
      is(ROUTE_SRC.indexOf(word) === -1, ROUTE + ' reads ' + word + ' out of the request body');
    }
    return 'a body naming another account changed nothing; 0 identity fields read from it';
  });

  await runAsync('an index entry pointing at ANOTHER LIVE account is left exactly where it is', async () => {
    // The index is written NX and keeps naming the FIRST account that proved an address, so a
    // second account can carry the same address while the entry names the first. Tearing it out
    // would be a delete that took a living reader's seam with it.
    const other = 'acct:v1:another-provider:5555';
    const s = await seed({ indexPointsAt: other });
    const r = await callRoute(s, {});
    eq(r.res.statusCode, 200, 'the status');
    is(gone(s, s.key), 'the account record survived');
    is(s.redis.map.has(s.idxKey),
      'the index entry was removed even though it names ' + other + ' -- a live account just lost '
      + 'the seam it signs in through');
    eq(JSON.parse(s.redis.map.get(s.idxKey)).accountKey, other, 'what the entry still points at');
    return 'record gone, session gone, the other account entry untouched';
  });

  // ---- NO ORACLE: every non-delete answers identically. -----------------------------------
  await runAsync('a dead session and an already-deleted account give the IDENTICAL answer', async () => {
    const dead = await seed({ noSession: true });
    const a = await callRoute(dead, {});

    const ghost = await seed({});
    ghost.redis.map.delete(ghost.key);            // the account is already gone
    const b = await callRoute(ghost, {});

    const expired = await seed({ expiredAt: Date.now() - 1000 });
    const c = await callRoute(expired, {});

    eq(a.res.statusCode, 401, 'the status for a session that never existed');
    eq([b.res.statusCode, c.res.statusCode], [401, 401], 'the statuses for the ghost and the expired');
    eq([b.res.body, c.res.body], [a.res.body, a.res.body],
      'the bodies -- any difference is an oracle for "is there an account behind this key"');
    is(a.res.body.ok !== true, 'a refusal was dressed as a success');
    return 'three different truths, one answer: ' + a.res.statusCode + ' ' + JSON.stringify(a.res.body);
  });

  // ---- FAIL CLOSED: a store that refuses is never reported as a delete. --------------------
  await runAsync('a store that refuses a delete is a NAMED 503, never { ok: true }', async () => {
    const lines = [];
    for (const target of ['index', 'account']) {
      const prefix = target === 'index' ? STORE.EMAIL_INDEX_PREFIX : STORE.ACCOUNT_PREFIX;
      const s = await seed({ failDel: (k) => String(k).indexOf(prefix) === 0 });
      const r = await callRoute(s, {});
      is(r.res.body.ok !== true, 'the route claimed a delete the store refused (' + target + ')');
      eq(r.res.statusCode, 503, 'the status when the store refuses the ' + target + ' delete');
      lines.push(target + ' -> 503 ' + r.res.body.error);
    }
    // And when the index refuses, the RECORD IS STILL THERE -- which is what makes a retry able
    // to derive the address again. This is the whole reason the index goes first.
    const s = await seed({ failDel: (k) => String(k).indexOf(STORE.EMAIL_INDEX_PREFIX) === 0 });
    await callRoute(s, {});
    is(s.redis.map.has(s.key),
      'the account record was deleted even though its index could not be -- the address is now '
      + 'unrecoverable and the arrow is stranded');
    return lines.join(' · ') + ' · record retained for the retry';
  });

  await runAsync('a store that cannot be READ refuses, and erases nothing', async () => {
    const s = await seed({ failGet: () => true });
    const r = await callRoute(s, {});
    is(r.res.body.ok !== true, 'an unreadable store was reported as a delete');
    eq(r.res.statusCode, 503, 'the status when the session cannot be read');
    is(s.redis.map.has(s.key) && s.redis.map.has(s.idxKey), 'keys went missing on an unreadable store');
    return '503, and every seeded key still standing';
  });

  await runAsync('the throttle refuses when it cannot count, and the route stops there', async () => {
    const s = await seed({});
    const r = await callRoute(s, { throttleOk: false });
    eq(r.res.statusCode, 429, 'the status when the throttle refuses');
    eq(s.redis.touched, [], 'store keys touched after the throttle refused');
    is(s.redis.map.has(s.key), 'the account was deleted despite the throttle refusing');
    return '429, 0 store reads, 0 erasures';
  });

  // ---- THE SHAPE OF THE DOOR. -------------------------------------------------------------
  await runAsync('only POST, the device header is required, and a missing session is a 400', async () => {
    const s = await seed({});
    const get = await callRoute(s, { method: 'GET' });
    eq(get.res.statusCode, 405, 'the status for GET');
    const options = await callRoute(s, { method: 'OPTIONS' });
    eq(options.res.statusCode, 204, 'the status for the preflight');
    is(String(options.res.headers['access-control-allow-headers'] || '').indexOf(DAYCAP.DEVICE_HEADER) !== -1,
      'the preflight does not advertise the device header');
    const noSession = await callRoute(s, { body: {} });
    eq(noSession.res.statusCode, 400, 'the status with no session in the body');
    const noDevice = await callRoute(s, { headers: {} });
    eq(noDevice.res.statusCode, 400, 'the status with no device header');
    const badDevice = await callRoute(s, { headers: { 'x-murabbi-device': 'a:b' } });
    eq(badDevice.res.statusCode, 400, 'the status with a malformed device header');
    is(s.redis.map.has(s.key), 'a refused request still erased the account');
    return '405 / 204 / 400 / 400 / 400, and nothing erased by any of them';
  });

  await runAsync('ITEM 24: a sync erasure the store refuses is a NAMED 503, and the account still stands', async () => {
    const s = await seed({});
    const r = await callRoute(s, { sync: { eraseForAccountDelete: async () => { throw new Error('refused'); } } });
    eq(r.res.statusCode, 503, 'status when the sync erasure is refused');
    eq(r.res.body && r.res.body.error, 'auth-delete-sync', 'the named code');
    is(s.redis.map.has(s.key), 'the account was erased although its synced data was not');
    let called = 0;
    const s2 = await seed({});
    const r2 = await callRoute(s2, { sync: { eraseForAccountDelete: async (k) => { called++; eq(k, s2.key, 'the key erased'); return { ok: true }; } } });
    eq(r2.res.statusCode, 200, 'status when the sync erasure holds');
    eq(called, 1, 'the sync erasure runs once, for the session own account');
    return 'refused -> 503 auth-delete-sync, account kept; held -> erased first, then the account';
  });

  await runAsync('compound deletion revokes every session through a persistent generation', async () => {
    const account = fs.readFileSync(path.join(REPO, 'lib', 'auth', 'account.js'), 'utf8');
    const compound = account.slice(account.indexOf('export async function deleteAccount'));
    is(compound.length > 100, 'lib/auth/account.js no longer declares deleteAccount');
    is(typeof ACCOUNT.deleteAccount === 'function', 'lib/auth/account.js exports no deleteAccount');
    // The compound delete refuses a call with no session rather than half-deleting.
    const s = await seed({});
    const second = await ACCOUNT.mintSession(s.key);
    is(second.ok, 'second session minted');
    const bad = await ACCOUNT.deleteAccount(s.key, '');
    eq(bad.ok, false, 'deleteAccount with no session id');
    is(s.redis.map.has(s.key), 'deleteAccount erased the record before it checked its arguments');
    eq((await ACCOUNT.deleteAccount(s.key, s.sessionId)).ok, true, 'compound delete');
    is(s.redis.map.has(STORE.generationKey(s.key)), 'persistent generation missing');
    eq((await ACCOUNT.sessionState(second.session)).state, 'dead', 'second session invalidated');
    return 'all sessions revoked; a session-less call erases nothing';
  });
}

// ---------------------------------------------------------------------------
// REPORT.
// ---------------------------------------------------------------------------
async function report() {
console.log('=== "delete all my data" -- measured against delete.html ===');
console.log('source:  app.jsx  ' + Buffer.byteLength(source, 'utf8') + ' bytes, '
  + source.split('\n').length + ' lines');
console.log('lifted:  resetAll@' + startLine(V_RESET) + '-' + endLine(V_RESET)
  + '  + ' + CLOSURE.order.length + ' top-level names it closes over');
console.log('faked:   ' + ENV_NAMES.length + ' -- ' + ENV_NAMES.join(', '));
console.log('seeded:  ' + ALL_KEYS.size + ' keys read out of app.jsx, plus '
  + CHAT_IDS.length + ' conversation bodies and ' + LAB_NAMES.length + ' new-mushaf store keys');
console.log('');

let failed = 0;
for (const r of results) {
  if (!r.ok) failed++;
  console.log((r.ok ? '[PASS] ' : '[FAIL] ') + r.name);
  if (r.detail) console.log('        ' + r.detail);
}
console.log('');

// THE LIST THE OWNER READS. Not an assertion -- the assertions are above. This is the answer to
// "what is actually left on my child's device after I press that button", written out by name.
{
  const r = press();
  const why = new Map(STAYS.map((x) => [x.key, x.why]));
  console.log('=== what "delete all my data" ERASES (' + r.gone.length + ') ===');
  for (const k of r.gone) console.log('   - ' + k);
  console.log('');
  console.log('=== what SURVIVES it, and why (' + r.left.length + ') ===');
  for (const k of r.left) console.log('   + ' + k + '  --  ' + (why.get(k) || '(unclassified)'));
  console.log('');
}

console.log('=== ' + (results.length - failed) + '/' + results.length + ' cases hold ===');
if (failed) {
  console.log('-- FAILURES --');
  for (const r of results) { if (!r.ok) console.log('   * ' + r.name + ': ' + r.detail); }
}
process.exit(failed ? 1 : 0);
}

syncFix3Cases()
  .then(accountDeletionCases)
  .then(serverCases)
  .then(report)
  .catch((e) => { console.log('[FAIL] the server half could not run: ' + (e && e.stack || e)); process.exit(1); });
