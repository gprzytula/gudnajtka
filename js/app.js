import { ECONOMY, earn, spend, canAfford, letterOffer, letterOfferUsed, translationCost, blankReward } from './economy.js';
import * as store from './store.js';
import * as lex from './lexicon.js';
import { createWheel } from './wheel.js';
import { usedLetters } from './letters.js';
import { glossSplit, glossEntry } from './gloss.js';
import * as cos from './cosmetics.js';
import * as plate from './plate.js';
import * as facts from './facts.js';
import * as kind from './kind.js';
import { STAMPS, ENVELOPE } from './stamps.js';
import * as hunt from './hunt.js';
import * as prog from './progress.js';
import { notes } from './notebook.js';
import { nextOpening } from './night.js';
import { createBack } from './back.js';
import { createWheelHint, IDLE_MS } from './wheelhint.js';

// ---------------------------------------------------------------- setup
const params = new URLSearchParams(location.search);
const devCase = /^(?!\/)(?!.*\.\.)[\w\-./]+\.json$/.test(params.get('case') || '') ? params.get('case') : null;
if (devCase) store.setKey('nightlog.dev');   // dev case never touches real progress

const $app = document.getElementById('app');
const $layer = document.getElementById('layer');
const $dimmer = document.getElementById('dimmer');
const $veil = document.getElementById('veil');
const $ = (id) => document.getElementById(id);

const reduce = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;

let S = store.defaults();
let cases = [];
let view = 'title';
let sel = null;            // chosen blank on the page screen
let wheel = null;
let wheelHint = null;      // hints for a new player who is stuck with the wheel (js/wheelhint.js)
let shownInk = 0;
let timers = [];
let cardEl = null;
let sheetEl = null, scrimEl = null;
let installEvent = null;
let lexQ = '', lexSort = 'new';
let rev = { words: [], i: 0, shown: false };
let factData = [];           // data/facts.json: the postcards (empty if it failed to load)
let kindData = [];           // data/kind.json: the goodnight notes (empty if it failed to load)
let alsoWords = new Set();   // data/also-words.txt: ordinary words answered softly (empty if it failed to load)
let cardId = null;           // the postcard on the screen
let glossOverride = null;    // the glossary of that postcard, used in place of the case's
let H = null;                // word hunt in view: { cur, page, c, night, targets, pool } (see huntScreen)
let R = null;                // closed case being reread: { c, part, from }; part is a night, or nights.length for the answer
let lastAlso = '';           // the last accepted non-target word, shown softly under the hunt slots

// ---------------------------------------------------------------- helpers
function h(tag, cls, ...kids) {
  const e = document.createElement(tag);
  if (cls) e.className = cls;
  for (const k of kids) if (k != null && k !== false) e.append(k);
  return e;
}
function btn(label, onclick, cls) {
  const b = h('button', cls || '', label);
  b.type = 'button';
  b.onclick = onclick;
  return b;
}
function paras(text, cls, seen) {
  const box = document.createDocumentFragment();
  String(text || '').split(/\n+/).filter(Boolean).forEach(t => {
    const p = h('p', cls || 'story');
    glossText(p, t, seen);
    box.append(p);
  });
  return box;
}

// ---- story glossary: hard words in story text open a small definition card when tapped.
const inRead = () => view === 'read' && !!R;
const glossary = () => glossOverride || (inRead() ? R.c.glossary : curCase() && curCase().glossary) || {};

/** Appends text to parent; the first occurrence of each glossary word (per `seen`) becomes tappable.
 *  inButton: the text sits inside a <button>, so the word is a plain span (no nested button role). */
function glossText(parent, text, seen, inButton) {
  const segs = glossSplit(text, glossary(), seen || new Set());
  for (const sg of segs) {
    if (!sg.key) { parent.append(sg.text); continue; }
    const sp = h('span', 'gloss', sg.text);
    const open = (e) => { e.stopPropagation(); e.preventDefault(); openGloss(sg.key); };
    sp.addEventListener('pointerdown', (e) => e.stopPropagation());   // do not restart the good-night veil
    sp.addEventListener('click', open);
    if (!inButton) {
      sp.setAttribute('role', 'button');
      sp.tabIndex = 0;
      sp.setAttribute('aria-label', sg.key + ', show meaning');
      sp.addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') open(e); });
    }
    parent.append(sp);
  }
}

function openGloss(key) {
  const info = glossEntry(glossary(), key);
  if (!info) return;
  const word = key.toUpperCase();
  const isNew = lex.add(S, word, info, meta(), false, glossOverride ? { card: true } : { story: true });
  save();
  showCard(word, info, isNew);
}
function later(fn, ms) { timers.push(setTimeout(fn, reduce() ? 0 : ms)); }
function save() { store.save(S); }

const curCase = () => cases.find(c => c.id === S.case) || cases[0];
const curNight = () => curCase().nights[S.night];
const curPage = () => curNight().pages[S.page];
const pk = () => `${S.case}/${S.night}/${S.page}`;
const nk = () => `${S.case}/${S.night}`;
const isLastNight = () => S.night === curCase().nights.length - 1;
const foundArr = () => S.found[pk()] || (S.found[pk()] = []);
const foundSet = () => new Set(S.found[pk()] || []);
// The Help sheet, clue strip and blanks work on a logbook page or a word hunt. In a hunt,
// the help state lives in S.hunt.cur (not under a page key), so it never mixes with pages.
const inHunt = () => view === 'hunt' && !!H;
const hintsFor = (w) => {
  if (inHunt()) return H.cur.hints[w] || (H.cur.hints[w] = {});
  return (S.hints[pk()] || (S.hints[pk()] = {}))[w] || (S.hints[pk()][w] = {});
};
const hintOf = (w) => (inHunt() ? H.cur.hints[w] : S.hints[pk()] && S.hints[pk()][w]) || {};
const boughtOf = (w) => (inHunt() ? H.cur.bought[w] : S.bought[pk()] && S.bought[pk()][w]) || [];
const boughtFor = (w) => {
  if (inHunt()) return H.cur.bought[w] || (H.cur.bought[w] = []);
  const b = S.bought[pk()] || (S.bought[pk()] = {});
  return b[w] || (b[w] = []);
};
const infoOf = (w) => (inHunt() ? H.pool[w] : curPage().words[w]) || {};
const isFoundW = (w) => (inHunt() ? H.cur.found.includes(w) : foundSet().has(w));
const givenW = (w) => inHunt() && H.cur.gaveUp && !H.cur.found.includes(w);   // filled in by "Give up"
const letterDeal = () => (inHunt() ? letterOfferUsed(S, H.cur.free) : letterOffer(S, pk()));
const redraw = (fresh) => (inHunt() ? renderHunt(fresh) : renderBody(fresh));
const blanksOf = (p) => [...p.text.matchAll(/\{(\w+)\}/g)].map(m => m[1].toUpperCase());
const openBlanks = () => {
  if (inHunt()) return H.cur.gaveUp ? [] : H.targets.filter(w => !H.cur.found.includes(w));
  const f = foundSet(); return blanksOf(curPage()).filter(w => !f.has(w));
};
const meta = () => (inRead() ? { case: R.c.id, night: Math.min(R.part, R.c.nights.length - 1) } : { case: S.case, night: S.night });

function unlocked() { return S.settings.override || !S.unlockAt || Date.now() >= S.unlockAt; }
function nightInk() {
  const k = nk();
  return Object.entries(S.earned).reduce((s, [key, v]) => s + (key === k || key.startsWith(k + '/') ? v : 0), 0);
}

// ---------------------------------------------------------------- loading
async function getJSON(path) {
  const r = await fetch(path);
  if (!r.ok) throw new Error(path + ' ' + r.status);
  return r.json();
}
async function loadAlsoWords() {
  const r = await fetch('data/also-words.txt');
  if (!r.ok) throw new Error('also-words ' + r.status);
  return new Set((await r.text()).toUpperCase().split(/\s+/).filter(Boolean));
}
let caseGroups = [];   // [{ id, title }], from the index
const groupNote = (c) => { const g = caseGroups.find(x => x.id === c.group); return g ? `${g.title} · ` : ''; };
async function loadCases() {
  if (devCase) return [await getJSON(devCase)];
  const idx = await getJSON('cases/index.json');
  caseGroups = (idx.groups || []).filter(g => g.id && g.title);
  const out = [];
  for (const e of idx.cases) {
    if (!/^[\w\-.]+\.json$/.test(e.file)) continue;
    const c = await getJSON('cases/' + e.file);
    if (e.plate && /^[\w\-.]+\.json$/.test(e.plate)) {
      try {
        const p = await getJSON('cases/' + e.plate);
        if (!plate.validatePlate(p, plate.layerCount(c)).length) c.plateData = p;   // a bad picture is simply left out
      } catch (err) { /* no picture: the case plays without the Plate page */ }
    }
    if (caseGroups.some(g => g.id === e.group)) c.group = e.group;   // a case in a group may be opened out of order
    c.teaser = e.teaser || '';
    out.push(c);
  }
  return out;
}

// ---------------------------------------------------------------- rendering core
const SCREENS = { title: titleScreen, intro: introScreen, page: pageScreen, plate: plateScreen, theory: theoryScreen,
  solution: solutionScreen, closed: closedScreen, goodnight: goodnightScreen, lexicon: lexiconScreen, settings: settingsScreen,
  shelf: shelfScreen, review: reviewScreen, postcards: postcardsScreen, postcard: postcardScreen, kind: kindScreen, hunt: huntScreen,
  choose: chooseScreen, read: readScreen };

function go(v) { view = v; render(); if (v === 'title') applyUpdate(); }

function applySettings() {
  const root = document.documentElement;
  root.classList.remove('s0', 's1', 's2');
  root.classList.add('s' + S.settings.size);
  [...root.classList].filter(x => x.startsWith('ink-')).forEach(x => root.classList.remove(x));
  root.classList.add('ink-' + cos.current(S, 'ink'));
}
function dimLevel() {
  if (view === 'page') return S.page + 1;
  if (view === 'hunt' || view === 'read') return 2;
  if (view === 'plate') return 3;
  if (view === 'theory' || view === 'solution' || view === 'closed') return 4;
  if (view === 'goodnight') return 5;
  return 0;
}

function render() {
  timers.forEach(clearTimeout); timers = [];
  glossOverride = null;
  if (view !== 'hunt') H = null;
  setZoom();
  $layer.replaceChildren();
  cardEl = sheetEl = scrimEl = null;
  if (wheel) { wheel.destroy(); wheel = null; }
  applySettings();
  $dimmer.style.opacity = String(Math.min(0.6, dimLevel() * 0.08 * S.settings.dim));
  $veil.className = '';
  $veil.style.opacity = '';
  $app.replaceChildren(SCREENS[view]());
  const cd = $app.querySelector('.candle');
  if (cd) cd.style.opacity = (Math.max(0.3, 1 - dimLevel() * 0.13)).toFixed(2);
  if (view === 'goodnight') startVeil();
  syncBack();
}

// ---- Android Back: closes the Help sheet or card first, then leads to the menu (js/back.js)
const SCREEN_DEPTH = { title: 0, postcard: 2, read: 2 };   // a postcard and a reread case sit above the screen they came from; every other screen sits above the title
const back = createBack(window, {
  depth: () => (SCREEN_DEPTH[view] ?? 1) + (cardEl ? 1 : 0) + (sheetEl ? 1 : 0),
  closeTop() {
    if (sheetEl) return closeSheet();
    if (cardEl) return dismissCard();
    if (view === 'hunt') sel = null;
    go(view === 'postcard' ? 'postcards' : view === 'read' ? R.from : 'title');
  }
});
// Waits until the current handler is done, so closing one card to open the next is not seen as a change.
function syncBack() { queueMicrotask(back.sync); }

// Pinch zoom works on the reading screens. The wheel screens lock it, so a drag never moves the page.
// Every change of screen starts at normal size: a short lock makes the browser zoom back out.
const VIEWPORT = 'width=device-width, initial-scale=1, viewport-fit=cover';
let zoomView = null;
function setZoom() {
  if (zoomView === view) return;
  zoomView = view;
  const m = document.querySelector('meta[name="viewport"]');
  m.content = VIEWPORT + ', maximum-scale=1, user-scalable=no';
  if (view === 'page' || view === 'hunt') return;
  const v = view;
  setTimeout(() => { if (view === v) m.content = VIEWPORT; }, 150);
}

function screen(cls) { return h('main', 'screen ' + (cls || '')); }

function inkEl() {
  shownInk = S.ink;
  const d = h('div', 'ink', h('span', 'halo'), h('span', 'gem', '◆'), h('span', 'num', String(S.ink)));
  d.id = 'ink';
  d.setAttribute('aria-label', 'Ink');
  return d;
}
function setInkShown(glow) {
  shownInk = S.ink;
  const n = $('ink');
  if (!n) return;
  n.querySelector('.num').textContent = String(S.ink);
  if (glow && !reduce()) { n.classList.remove('glow'); void n.offsetWidth; n.classList.add('glow'); }
}

function owlSvg() {
  const NS = 'http://www.w3.org/2000/svg';
  const mk = (tag, attrs) => { const e = document.createElementNS(NS, tag); for (const k in attrs) e.setAttribute(k, attrs[k]); return e; };
  const svg = mk('svg', { viewBox: '60 60 400 410', width: '132', height: '135', 'aria-hidden': 'true', class: 'lamp owl' });
  const body = mk('g', { class: 'owl-body' });
  const eye = (cx) => {
    const g = mk('g', { class: 'owl-eye' });
    g.append(mk('ellipse', { cx, cy: '272', rx: '15', ry: '13', fill: '#3a2a1a' }));
    return g;
  };
  body.append(
    mk('path', { d: 'M122 205 L108 150 L168 178 Z', fill: '#b07a3c' }),
    mk('path', { d: 'M390 205 L404 150 L344 178 Z', fill: '#b07a3c' }),
    mk('ellipse', { cx: '256', cy: '300', rx: '152', ry: '150', fill: '#d9a35c' }),
    mk('ellipse', { cx: '256', cy: '345', rx: '100', ry: '85', fill: '#e8c48a' }),
    mk('circle', { cx: '203', cy: '265', r: '47', fill: '#e8c48a' }),
    mk('circle', { cx: '309', cy: '265', r: '47', fill: '#e8c48a' }),
    eye('203'), eye('309'),
    mk('path', { d: 'M172 262 Q203 292 234 262', fill: 'none', stroke: '#3a2a1a', 'stroke-width': '11', 'stroke-linecap': 'round', class: 'owl-lid' }),
    mk('path', { d: 'M278 262 Q309 292 340 262', fill: 'none', stroke: '#3a2a1a', 'stroke-width': '11', 'stroke-linecap': 'round', class: 'owl-lid' }),
    mk('path', { d: 'M243 290 Q256 286 269 290 Q265 312 256 318 Q247 312 243 290 Z', fill: '#b07a3c' }),
    mk('path', { d: 'M112 214 C120 120 200 80 285 92 C352 102 398 140 424 214 C370 178 320 184 256 192 C196 200 150 206 112 214 Z', fill: '#b07a3c' }),
    mk('path', { d: 'M108 218 Q256 180 428 218', fill: 'none', stroke: '#e8c48a', 'stroke-width': '26', 'stroke-linecap': 'round' }),
    mk('circle', { cx: '438', cy: '236', r: '27', fill: '#f5e6c8' }),
    mk('path', { d: 'M140 384 Q198 366 256 388 L256 456 Q198 436 140 452 Z', fill: '#f5e6c8' }),
    mk('path', { d: 'M372 384 Q314 366 256 388 L256 456 Q314 436 372 452 Z', fill: '#f5e6c8' }),
    mk('path', { d: 'M256 388 L256 456', stroke: '#b07a3c', 'stroke-width': '5' }),
    mk('ellipse', { cx: '128', cy: '395', rx: '30', ry: '58', fill: '#b07a3c', transform: 'rotate(14 128 395)' }),
    mk('ellipse', { cx: '384', cy: '395', rx: '30', ry: '58', fill: '#b07a3c', transform: 'rotate(-14 384 395)' }));
  svg.append(body);
  return svg;
}

// ---------------------------------------------------------------- title
function caseStatus() {
  const c = curCase();
  const total = c.nights.length;
  if (S.done.includes(c.id)) {
    if (!anyCaseLeft()) return { note: 'Every case is closed', sub: 'More cases are being written. Until then, the Lexicon keeps your words.' };
    return { note: 'Case closed', sub: 'Every page is read. The Lexicon keeps its words.' };
  }
  if (S.screen === 'new') return { note: `Night 1 of ${total}`, btn: 'Begin', act: () => { S.screen = 'intro'; save(); go('intro'); } };
  if (S.screen === 'goodnight') {
    if (unlocked()) {
      return { note: `Night ${S.night + 2} of ${total}`, btn: 'Begin the next night', act: advanceNight };
    }
    return { note: `Night ${S.night + 1} of ${total} is closed`, sub: 'The next chapter opens at 5 in the morning.' };
  }
  return { note: `Night ${S.night + 1} of ${total}`, btn: 'Continue', act: () => go(S.screen) };
}
const anyCaseLeft = () => cases.some(c => !S.done.includes(c.id));
/** Opens a new case, or goes on with one already begun. The case left behind keeps its place (js/progress.js). */
function openCase(c) {
  prog.switchTo(S, c);
  sel = null; save();
  go(S.screen === 'goodnight' ? 'title' : S.screen);   // a night already closed: the title says when the next one opens
}
function advanceNight() {
  S.night += 1; S.page = 0; S.screen = 'intro'; S.unlockAt = null; sel = null;
  save(); go('intro');
}

function titleScreen() {
  const s = screen('center title');
  s.append(h('div', 'glow'));
  const top = h('div', 'topright', inkEl());
  s.append(top, owlSvg(), h('h1', '', 'Gudnajtka'), h('p', 'tagline', 'A quiet mystery for the end of the day.'));

  const c = curCase();
  const st = caseStatus();
  const box = h('section', 'casebox', h('h2', '', c.title), h('p', 'kicker', st.note));
  if (st.sub) box.append(h('p', 'sub', st.sub));
  if (st.btn) box.append(btn(st.btn, st.act, 'primary'));
  s.append(box);

  // next case, once this one is closed
  if (S.done.includes(c.id)) {
    if (anyCaseLeft()) s.append(btn('Choose the next case', () => go('choose'), 'primary choosebtn'));
  }

  const row = h('div', 'rowlinks',
    btn(`Lexicon (${lex.count(S)})`, () => go('lexicon')),
    lex.dueCount(S) > 0 && btn('Review words', startReview),
    huntButton(),
    cases.length > 1 && btn('Cases', () => go('shelf')),
    factData.length > 0 && btn('Postcards', () => go('postcards')),
    kindData.length > 0 && (S.kind.tonight || S.kind.got.length > 0) && btn('Kind words', () => go('kind')),
    btn('Settings', () => go('settings')));
  s.append(row);
  if (!huntKeys().length) s.append(h('p', 'sub huntnote', 'Finish your first night to open the word hunt.'));
  if (installEvent) {
    s.append(btn('Install app', async () => {
      const ev = installEvent; installEvent = null;
      try { await ev.prompt(); } catch (e) { /* user dismissed */ }
      render();
    }, 'link'));
  }
  return s;
}

// ---------------------------------------------------------------- intro
function introScreen() {
  const s = screen('center');
  const n = curNight();
  s.append(h('p', 'kicker', `${curCase().title}, night ${S.night + 1} of ${curCase().nights.length}`));
  s.append(paras(n.intro, 'story', new Set()));
  s.append(btn('Open the logbook', () => { S.screen = 'page'; S.page = 0; sel = null; save(); go('page'); }, 'primary'));
  s.append(btn('Menu', () => go('title'), 'link'));
  return s;
}

// ---------------------------------------------------------------- page screen
let turning = false;
function pageScreen() {
  const p = curPage();
  const s = screen('pagescreen' + (turning ? ' turn' : ''));
  turning = false;
  s.append(h('div', 'candle', h('i', '')));
  const head = h('header', 'bar', btn('‹ Menu', () => go('title'), 'link menu'));
  if (S.page > 0) head.append(btn('Previous page', prevPage, 'link'));
  head.append(btn('Notes', openNotes, 'link'));
  head.append(inkEl());
  s.append(head);

  const box = h('div', 'pagebox');
  box.id = 'pagebox';
  const no = h('div', 'pageno', `Logbook page ${S.page + 1} of ${curNight().pages.length}`);
  const body = h('div', 'pagebody');
  body.id = 'pagebody';
  box.append(no, body);
  s.append(box);

  wheelControls(s, p.wheel, () => renderBody({}));
  return s;
}

/** Clue strip, word being built, wheel and Clear / Shuffle / Enter / Help: shared by the page and the word hunt. */
function wheelControls(s, letters, ready) {
  // clue strip: the meaning of the chosen blank, always in view (no scrolling, no menu)
  const clue = h('div', 'clue');
  clue.id = 'clue';
  clue.setAttribute('aria-live', 'polite');
  s.append(clue);

  const c = h('div', 'controls');
  const building = h('div', 'building');
  building.id = 'building';
  building.setAttribute('aria-live', 'polite');
  const host = h('div', 'wheelwrap');
  if (!wheelHint) wheelHint = createWheelHint(Object.values(S.found).some(a => a.length > 0));
  const hintEl = h('p', 'wheelhint');
  hintEl.id = 'wheelhint';
  hintEl.hidden = true;
  hintEl.setAttribute('role', 'status');
  let idleTimer = 0;
  const rb = h('div', 'rowbtns',
    btn('Clear', () => { if (wheel) { showWheelHint(wheelHint.cleared(wheel.word().length)); wheel.clear(); } }),
    btn('Shuffle', () => wheel && wheel.shuffle()),
    btn('Enter', () => wheel && submitWord(wheel.word())),
    btn('Help', openHelp));
  rb.lastChild.id = 'helpbtn';
  c.append(building, hintEl, host, rb);
  s.append(c);

  // the wheel needs to be in the document before it measures anything
  queueMicrotask(() => {
    if (!host.isConnected) return;
    wheel = createWheel(host, {
      letters,
      onChange: (w) => {
        building.classList.remove('also');
        building.textContent = w;
        clearTimeout(idleTimer);
        if (w && !wheelHint.known) {
          idleTimer = setTimeout(() => showWheelHint(wheelHint.idle(w.length)), IDLE_MS);
          timers.push(idleTimer);   // a new screen cancels it
        }
      },
      onSubmit: submitWord
    });
    ready();
  });
}

function showWheelHint(text) {
  const e = $('wheelhint');
  if (!e) return;
  if (e.textContent !== (text || '')) e.textContent = text || '';
  e.hidden = !text;
}

function blankEl(w, fresh) {
  const given = givenW(w);
  const isFound = isFoundW(w) || given;
  const bought = new Set(given ? [...w].map((_, i) => i) : boughtOf(w));
  const isFresh = fresh.word === w;
  const sp = h('span', 'blank' + (isFound ? ' found' : '') + (isFresh ? ' fresh' : '') + (!isFound && w === helpTarget() ? ' sel' : ''));
  if (isFound) {
    sp.setAttribute('aria-label', w.toLowerCase());
  } else {
    sp.tabIndex = 0;
    sp.setAttribute('role', 'button');
    sp.setAttribute('aria-label', `Blank word, ${w.length} letters. Choose for help.`);
    const pick = () => { sel = w; redraw({}); };
    sp.onclick = pick;
    sp.onkeydown = (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); pick(); } };
  }
  for (let i = 0; i < w.length; i++) {
    const c = h('i', 'c');
    if (isFound || bought.has(i)) {
      c.textContent = w[i].toLowerCase();
      c.classList.add('got');
      if (bought.has(i)) c.classList.add('bt');
      const writeWord = isFresh && !bought.has(i);
      const writeCell = fresh.cell && fresh.cell.w === w && fresh.cell.i === i;
      if (writeWord || writeCell) {
        c.classList.add('write');
        c.style.animationDelay = (writeWord ? i * ECONOMY_LETTER_MS : 0) + 'ms';
      }
    } else {
      c.textContent = ' ';
    }
    sp.append(c);
  }
  return sp;
}
const ECONOMY_LETTER_MS = 70;

function renderBody(fresh) {
  const body = $('pagebody');
  const box = $('pagebox');
  if (!body) return;
  body.replaceChildren();
  const p = curPage(), key = pk(), f = foundSet();
  const hasOpen = openBlanks().length > 0;
  if (!sel || f.has(sel) || !blanksOf(p).includes(sel)) sel = null;

  const seen = new Set();   // glossary words already marked on this page
  const txt = h('p', 'pagetext');
  p.text.split(/(\{\w+\})/).forEach(part => {
    const m = /^\{(\w+)\}$/.exec(part);
    if (m) txt.append(blankEl(m[1].toUpperCase(), fresh));
    else if (part) glossText(txt, part, seen);
  });
  body.append(txt);

  // meaning (and Polish if bought) of the other open words; tap a line to choose that word
  const target = helpTarget();
  blanksOf(p).filter(w => !f.has(w) && w !== target).forEach(w => {
    const hh = (S.hints[key] && S.hints[key][w]) || {};
    const info = p.words[w] || {};
    const line = h('div', 'hintline' + (fresh.hint === w ? ' fresh' : ''));
    line.append(`${w.length} letters, ${info.type || 'word'}. ${info.def || ''}`);
    if (hh.pl && info.pl) line.append(h('span', 'plhint', 'Polish: ' + info.pl));
    line.tabIndex = 0;
    line.setAttribute('role', 'button');
    line.onclick = () => { sel = w; redraw({}); };
    line.onkeydown = (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); sel = w; redraw({}); } };
    body.append(line);
  });

  // bonus
  const bonusFound = f.has(p.bonus.word);
  if (bonusFound) {
    const bl = h('div', 'bonusline' + (fresh.bonus ? ' fresh' : ''));
    glossText(bl, p.bonus.line, seen);
    body.append(bl);
  }
  else body.append(h('div', 'bonushint', 'A hidden word lingers in the letters.'));
  const oldStamp = box.querySelector('.stamp');
  if (oldStamp) oldStamp.remove();
  if (bonusFound) {
    const st = h('div', 'stamp' + (fresh.bonus ? ' fresh' : ''), h('span', '', 'found'));
    box.append(st);
  }

  // optional: light the wheel letters the chosen blank uses
  if (wheel) wheel.mark(S.settings.letters && sel ? usedLetters(p.wheel, sel) : null);

  // completion
  box.classList.toggle('done', !!S.pageDone[key]);
  if (S.pageDone[key]) {
    const last = S.page >= curNight().pages.length - 1;
    const done = h('div', 'complete' + (fresh.complete ? ' fresh' : ''),
      h('p', 'sum', `Page complete · +${S.earned[key] || 0} ◆`),
      btn(last ? 'Consider the suspects' : 'Turn the page', nextPage, 'primary'));
    body.append(done);
    if (fresh.complete) later(() => box.scrollTo({ top: box.scrollHeight, behavior: reduce() ? 'auto' : 'smooth' }), 600);
  }
  const hb = $('helpbtn');
  if (hb) hb.disabled = !hasOpen;
  renderClue(fresh);
}

function renderClue(fresh) {
  const clue = $('clue');
  if (!clue) return;
  clue.replaceChildren();
  clue.classList.toggle('taught', Object.keys(S.pageDone).length > 0);   // small screens then drop the note below
  const w = helpTarget();
  clue.hidden = !w;
  if (!w) return;
  const info = infoOf(w);
  const hh = hintOf(w);
  const t = h('div', 'cluetext' + (fresh.hint === w ? ' fresh' : ''));
  t.append(h('span', 'cluehead', `${w.length} letters · ${info.type || 'word'}`), ' ', info.def || '');
  if (hh.pl && info.pl) t.append(h('span', 'plhint', 'Polish: ' + info.pl));
  clue.append(t);
  if (openBlanks().length > 1) clue.append(h('p', 'cluenote', inHunt() ? 'Tap a slot to choose another word.' : 'Tap a blank in the page to choose another word.'));
}

// Reread: go back to an earlier page. Finished pages render read-only (their words are filled in);
// progress and rewards are keyed per page, so nothing is granted twice.
function prevPage() {
  if (S.page <= 0) return;
  sel = null; S.page -= 1; S.screen = 'page'; save(); go('page');
}

function nextPage() {
  sel = null;
  if (S.page < curNight().pages.length - 1) { S.page += 1; S.screen = 'page'; save(); turning = true; go('page'); }
  else if (curCase().plateData) { S.screen = 'plate'; save(); go('plate'); }
  else { S.screen = 'theory'; save(); go('theory'); }
}

// ---------------------------------------------------------------- word entry
function miss() {
  const b = $('building');
  if (!b) return;
  b.classList.remove('miss'); void b.offsetWidth; b.classList.add('miss');
  later(() => { if (wheel) wheel.clear(); b.classList.remove('miss'); }, 600);
}

function submitWord(raw, dragged) {
  const word = (raw || '').toUpperCase();
  showWheelHint(wheelHint.submitted(word.length, !!dragged));
  if (word.length < 3) { if (word.length) miss(); else if (wheel) wheel.clear(); return; }
  if (inHunt()) return submitHunt(word);
  const p = curPage(), f = foundSet();
  if (blanksOf(p).includes(word)) {
    if (f.has(word)) return miss();
    pulseWheel();
    if (wheel) wheel.clear();
    return foundBlank(word, false);
  }
  if (word === p.bonus.word.toUpperCase()) {
    if (f.has(word)) return miss();
    pulseWheel();
    if (wheel) wheel.clear();
    return foundBonus();
  }
  const ex = p.extras && p.extras[word];
  if (ex) {
    if (wheel) wheel.clear();
    return foundExtra(word, ex);
  }
  // no exact match: a typed variation counts as the listed word
  const rel = hunt.pageRelative(word, p, f);
  if (rel.kind === 'blank') { pulseWheel(); if (wheel) wheel.clear(); return foundBlank(rel.word, false); }
  if (rel.kind === 'bonus') { pulseWheel(); if (wheel) wheel.clear(); return foundBonus(); }
  if (rel.kind === 'extra') { if (wheel) wheel.clear(); return foundExtra(rel.word, p.extras[rel.word]); }
  if (alsoWords.has(word)) return alsoNote(word);
  miss();
}

/** An ordinary word this page does not list: a soft answer in place of the typed letters. No ink, no Lexicon. */
function alsoNote(word) {
  if (wheel) wheel.clear();
  const b = $('building');
  if (!b) return;
  b.classList.add('also');
  b.textContent = `Also a word: ${word}`;
}

function pulseWheel() {
  if (!wheel || reduce()) return;
  const p = h('div', 'pulse');
  wheel.el.append(p);
  later(() => p.remove(), 1600);
}

function wasHelped(w) {
  const hh = hintOf(w);
  return !!(hh.pl || hh.l);
}

function foundBlank(word, revealed) {
  const p = curPage(), key = pk();
  foundArr().push(word);
  const helped = revealed || wasHelped(word);
  const gain = revealed ? 0 : blankReward(helped);
  earn(S, gain, key);
  const isNew = lex.add(S, word, p.words[word], meta(), !helped);
  sel = null;
  save();
  renderBody({ word });
  const from = document.querySelector('.blank.fresh');
  if (gain) later(() => flyDrop(from), 420);
  later(() => showCard(word, p.words[word] || {}, isNew), 760);
  checkPageDone();
}

function foundBonus() {
  const p = curPage(), key = pk(), b = p.bonus, w = b.word.toUpperCase();
  foundArr().push(w);
  earn(S, ECONOMY.earn.bonus, key);
  const isNew = lex.add(S, w, b, meta(), true);
  save();
  renderBody({ bonus: true });
  const from = document.querySelector('.bonusline');
  later(() => flyDrop(from), 900);
  later(() => showCard(w, b, isNew), 1300);
  checkPageDone();
}

function foundExtra(word, ex) {
  const key = pk();
  let gained = false, isNew = false;
  if (!S.extras.includes(word)) {
    S.extras.push(word);
    earn(S, ECONOMY.earn.extra, key);
    gained = true;
  }
  isNew = lex.add(S, word, ex, meta(), true, { extra: true });
  save();
  const from = $('building');
  if (gained) later(() => flyDrop(from), 150);
  renderBody({});
  extraNote(word, ex, isNew);
}

/** An extra word gets one small line above the wheel, not a card. Tap it for the full card. */
function extraNote(word, ex, isNew) {
  const b = $('building');
  if (!b) return;
  const line = h('button', 'extranote', h('span', 'xword', word), ex.pl ? h('span', '', ` · ${ex.pl}`) : null, isNew ? ' ★' : null);
  line.type = 'button';
  line.setAttribute('aria-label', `${word}${ex.pl ? ', ' + ex.pl : ''}${isNew ? ', new in your Lexicon' : ''}. Show the card.`);
  line.onclick = () => showCard(word, ex, false);
  b.classList.add('also');
  b.replaceChildren(line);
}

function checkPageDone() {
  const key = pk();
  if (S.pageDone[key] || openBlanks().length) return;
  S.pageDone[key] = true;
  earn(S, ECONOMY.earn.page, key);
  save();
  later(() => {
    renderBody({ complete: true });
    flyDrop(document.querySelector('.complete .sum'));
  }, 1500);
}

// ---------------------------------------------------------------- reward visuals
function flyDrop(from) {
  const target = $('ink');
  if (!from || !target || reduce()) { setInkShown(true); return; }
  const a = from.getBoundingClientRect();
  const b = target.querySelector('.gem').getBoundingClientRect();
  const x0 = a.left + Math.min(a.width / 2, 60), y0 = a.top + a.height / 2;
  const d = h('div', 'drop');
  d.style.left = x0 + 'px';
  d.style.top = y0 + 'px';
  $layer.append(d);
  void d.offsetWidth;
  d.classList.add('go');
  d.style.transform = `translateX(${b.left + b.width / 2 - x0}px)`;
  d.style.translate = `0 ${b.top + b.height / 2 - y0}px`;
  later(() => { d.remove(); setInkShown(true); }, 1150);
}

function showCard(word, info, isNew) {
  dismissCard(true);
  const c = h('div', 'card');
  c.setAttribute('role', 'status');
  c.append(h('div', 'cardhead', h('b', '', word), info.type ? h('span', 'pos', info.type) : null));
  if (info.def) c.append(h('p', 'def', info.def));
  if (info.ex) c.append(h('p', 'ex', '“' + info.ex + '”'));
  if (info.pl) c.append(h('p', 'pl', h('span', 'tag', 'PL'), info.pl));
  if (isNew) c.append(h('p', 'new', '★ new in your Lexicon'));
  // The card stays until the player closes it, so there is time to read the meaning and the Polish.
  const row = h('div', 'cardbtns', btn('Got it', () => dismissCard(), 'link'));
  row.append(practiseBtn(word) || '');
  if (S.lexicon[word] && !S.lexicon[word].hidden) {
    row.append(btn('Too simple, skip Lexicon', () => { lex.hide(S, word); save(); dismissCard(); }, 'link'));
  }
  c.append(row);
  $layer.append(c);
  cardEl = c;
  syncBack();
}
/** Extra words are reviewed only if the player asks: a switch on the card and in the Lexicon. Null for other words. */
function practiseBtn(word, cls) {
  const e = S.lexicon[word];
  if (!e || !e.extra || e.hidden || e.learned) return null;
  const b = btn('', () => { lex.setPractise(S, word, !e.practise); save(); draw(); }, 'link ' + (cls || ''));
  const draw = () => {
    b.textContent = e.practise ? '✓ In review' : 'Add to review';
    b.setAttribute('aria-pressed', String(!!e.practise));
  };
  draw();
  return b;
}
function dismissCard(instant) {
  const c = cardEl;
  if (!c) return;
  cardEl = null;
  syncBack();
  if (instant || reduce()) { c.remove(); return; }
  c.classList.add('out');
  setTimeout(() => c.remove(), 520);
}

// ---------------------------------------------------------------- help sheet
function helpTarget() {
  const open = openBlanks();
  return sel && open.includes(sel) ? sel : open[0];
}

function openHelp() {
  if (!openBlanks().length || (inHunt() && huntFinished())) return;
  openSheet('Help', fillHelp);
}
function openSheet(label, fill) {
  closeSheet(true);
  scrimEl = h('div', 'scrim');
  scrimEl.onclick = () => closeSheet();
  sheetEl = h('div', 'sheet');
  sheetEl.setAttribute('role', 'dialog');
  sheetEl.setAttribute('aria-modal', 'true');
  sheetEl.setAttribute('aria-label', label);
  sheetEl.addEventListener('keydown', trapTab);
  $layer.append(scrimEl, sheetEl);
  syncBack();
  fill();
  void sheetEl.offsetWidth;
  scrimEl.classList.add('in');
  sheetEl.classList.add('in');
  const first = sheetEl.querySelector('button');
  if (first) first.focus({ preventScroll: true });
}
// ---- the case notebook: clues found, earlier suspicions, suspects (plain text, nothing to solve)
function openNotes() {
  dismissCard(true);
  openSheet('Notes', () => {
    const n = notes(S, curCase(), S.night);
    const item = (head, text) => h('div', 'note', h('p', 'notehead', head), h('p', '', text));
    const part = (title, rows) => h('section', '', h('h4', 'lexgroup', title), ...rows);
    const list = h('div', 'notes',
      part('Clues you found', n.clues.length ? n.clues.map(x => item(`Night ${x.night + 1}, page ${x.page + 1}`, x.line))
        : [h('p', 'snote', 'None yet. The hidden word of each page brings one.')]),
      n.suspicions.length > 0 && part('Who you suspected', n.suspicions.map(x => item(`Night ${x.night + 1}`, x.name))),
      part('The suspects', n.suspects.map(x => item(x.name, x.line))));
    list.tabIndex = 0;
    sheetEl.append(h('div', 'shead', h('h3', '', 'Notes')), list, btn('Close', () => closeSheet(), 'link'));
  });
}
// keep keyboard focus inside the open sheet
function trapTab(e) {
  if (e.key !== 'Tab' || !sheetEl) return;
  const f = [...sheetEl.querySelectorAll('button:not([aria-disabled])')];
  if (!f.length) return;
  const first = f[0], last = f[f.length - 1];
  if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
  else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
}
function closeSheet(instant) {
  const sh = sheetEl, sc = scrimEl;
  sheetEl = scrimEl = null;
  if (!sh) return;
  syncBack();
  const hb = $('helpbtn');
  if (hb && !hb.disabled && sh.contains(document.activeElement)) hb.focus({ preventScroll: true });
  if (instant || reduce()) { sh.remove(); if (sc) sc.remove(); return; }
  sh.classList.remove('in'); if (sc) sc.classList.remove('in');
  setTimeout(() => { sh.remove(); if (sc) sc.remove(); }, 520);
}

function miniCells(w) {
  const bought = new Set(boughtOf(w));
  const row = h('div', 'minicells');
  for (let i = 0; i < w.length; i++) {
    row.append(h('span', 'mc' + (bought.has(i) ? ' bt' : ''), bought.has(i) ? w[i].toLowerCase() : ' '));
  }
  return row;
}

function option(title, desc, price, enabled, onclick) {
  const b = h('button', 'opt' + (enabled ? '' : ' off'),
    h('span', 'otext', h('span', 'otitle', title), h('span', 'odesc', desc)),
    h('span', 'oprice', price));
  b.type = 'button';
  if (enabled) b.onclick = onclick; else b.setAttribute('aria-disabled', 'true');
  return b;
}

function fillHelp() {
  const sh = sheetEl;
  if (!sh) return;
  const w = helpTarget();
  if (!w) return closeSheet();
  const hh = hintOf(w);
  const plCost = translationCost(S);
  const lo = letterDeal();
  const bought = boughtOf(w);
  const hasEmpty = bought.length < w.length;
  const hasPl = !!infoOf(w).pl;

  sh.replaceChildren(...[
    h('div', 'shead', h('h3', '', 'Help'), h('span', 'sbal', `You have ${S.ink} ◆`)),
    h('div', 'target', miniCells(w), h('span', 'tlen', `${w.length} letters`)),
    openBlanks().length > 1 ? h('p', 'snote', inHunt() ? 'Tap another slot to help with a different word.' : 'Tap another blank in the page to help with a different word.') : null,
    option('Polish translation', hh.pl ? 'Already shown' : 'The word in Polish',
      hh.pl ? 'shown' : (plCost ? `${plCost} ◆` : 'free'),
      !hh.pl && hasPl && canAfford(S, plCost), () => {
        if (!spend(S, plCost)) return;
        hintsFor(w).pl = 1; save(); setInkShown(false); closeSheet(); sel = w; redraw({ hint: w });
      }),
    option('Reveal a letter', 'You choose which cell to fill',
      lo.free ? 'free now' : `${lo.cost} ◆`,
      hasEmpty && (lo.free || canAfford(S, lo.cost)), () => fillChooser(w)),
    option('Reveal the word', 'Fills it in. No ink for this word.', `${ECONOMY.cost.word} ◆`,
      canAfford(S, ECONOMY.cost.word), () => {
        if (!spend(S, ECONOMY.cost.word)) return;
        const arr = boughtFor(w);
        arr.length = 0;
        arr.push(...[...w].map((_, i) => i));
        hintsFor(w).l = 1;
        setInkShown(false);
        closeSheet();
        foundWord(w, true);
      }),
    inHunt() ? null : h('p', 'snote', 'The hidden word cannot be bought.'),
    btn('Close', () => closeSheet(), 'link')].filter(Boolean));
}

function fillChooser(w) {
  const sh = sheetEl;
  if (!sh) return;
  const bought = new Set(boughtOf(w));
  const lo = letterDeal();
  const row = h('div', 'pickcells');
  for (let i = 0; i < w.length; i++) {
    if (bought.has(i)) {
      row.append(h('span', 'pc taken', w[i].toLowerCase()));
    } else {
      const b = h('button', 'pc', ' ');
      b.type = 'button';
      b.setAttribute('aria-label', `Cell ${i + 1} of ${w.length}`);
      b.onclick = () => buyLetter(w, i);
      row.append(b);
    }
  }
  sh.replaceChildren(
    h('div', 'shead', h('h3', '', 'Which cell?'), h('span', 'sbal', lo.free ? 'free now' : `${lo.cost} ◆`)),
    h('p', 'snote', 'Tap an empty cell. That letter is written in.'),
    row,
    btn('Back', () => fillHelp(), 'link'));
}

function buyLetter(w, i) {
  const lo = letterDeal();
  if (lo.free) { if (inHunt()) H.cur.free = true; else S.freeUsed[pk()] = true; }
  else if (!spend(S, lo.cost)) return;
  const arr = boughtFor(w);
  if (!arr.includes(i)) arr.push(i);
  hintsFor(w).l = 1;
  setInkShown(false);
  closeSheet();
  if (arr.length >= w.length) { save(); return foundWord(w, true); }
  sel = w;
  save();
  redraw({ cell: { w, i } });
}

// a word found on a page, or a target found in a word hunt
function foundWord(w, revealed) { return inHunt() ? foundTarget(w, revealed) : foundBlank(w, revealed); }

// ---------------------------------------------------------------- word hunt (DESIGN.md, "Word hunt")
// One logbook page's wheel, with the page's words as empty slots. It reuses the page's wheel, clue strip,
// Help sheet, blanks, word card and ink drop; the hunt's own state lives in S.hunt.cur.
let holdFin = false;   // the finished line waits a moment after the last word, like "Page complete"

function huntKeys() { return hunt.eligible(cases, S); }
function huntButton() {
  const b = btn('Word hunt', openHunt);
  if (!huntKeys().length) b.disabled = true;
  return b;
}
/** Where a hunt's page lives, with its targets and pool; null if that page is no longer in the case files. */
function huntLoad(cur) {
  if (!cur) return null;
  const [id, n, p] = cur.key.split('/');
  const c = cases.find(x => x.id === id);
  const pg = c && c.nights[+n] && c.nights[+n].pages[+p];
  if (!pg) return null;
  const targets = hunt.targets(pg);
  cur.found = cur.found.filter(w => targets.includes(w));
  return { cur, page: pg, c, night: +n, targets, pool: hunt.pool(pg) };
}
function huntFinished() { return H.cur.gaveUp || H.targets.every(w => H.cur.found.includes(w)); }
function huntMarkDone() {
  if (!S.hunt.done.includes(H.cur.key)) S.hunt.done = [...S.hunt.done, H.cur.key].slice(-600);
}
function openHunt() {
  const L = huntLoad(S.hunt.cur);
  if (L && !(L.cur.gaveUp || L.targets.every(w => L.cur.found.includes(w)))) { sel = null; lastAlso = ''; return go('hunt'); }
  newHunt();
}
function newHunt() {
  const keys = huntKeys();
  const key = hunt.pickNext(keys, S);
  if (!key) return go('title');
  if (keys.every(k => S.hunt.done.includes(k))) S.hunt.done = S.hunt.done.filter(k => !keys.includes(k));   // all hunted: start over
  S.hunt.cur = { key, found: [], bought: {}, hints: {}, free: false, gaveUp: false, paid: false };
  sel = null; lastAlso = '';
  save(); go('hunt');
}

function huntScreen() {
  H = huntLoad(S.hunt.cur);
  holdFin = false;
  if (!H) { S.hunt.cur = null; save(); view = 'title'; return titleScreen(); }
  const s = screen('pagescreen huntscreen');
  s.append(h('div', 'candle', h('i', '')));
  s.append(h('header', 'bar', btn('‹ Back', () => { sel = null; go('title'); }, 'link menu'), inkEl()));
  const box = h('div', 'pagebox huntbox');
  const count = h('div', 'pageno');
  count.id = 'huntcount';
  count.setAttribute('aria-live', 'polite');
  const body = h('div', 'pagebody');
  body.id = 'huntbody';
  box.append(count, body);
  s.append(box);
  wheelControls(s, H.page.wheel, () => renderHunt({}));
  return s;
}

function renderHunt(fresh) {
  const body = $('huntbody');
  if (!body || !H) return;
  const cur = H.cur, n = H.targets.length;
  const open = openBlanks();
  if (!sel || !open.includes(sel)) sel = null;
  const fin = huntFinished() && !holdFin;
  $('huntcount').textContent = `Word hunt · ${cur.found.length} of ${n} found`;

  body.replaceChildren();
  const slots = h('div', 'slots');
  H.targets.forEach(w => slots.append(blankEl(w, fresh)));
  body.append(slots);
  if (lastAlso) body.append(h('p', 'alsoword', `Also a word: ${lastAlso}`));

  if (fin) {
    const done = h('div', 'complete' + (fresh.complete ? ' fresh' : ''),
      h('p', 'sum', `${cur.gaveUp ? 'Hunt closed' : `All ${n} found`} · +${hunt.inkEarned(cur)} ◆`),
      h('div', 'huntbtns', btn('Another hunt', newHunt, 'primary'), btn('Back to the logbook', () => { sel = null; go('title'); })));
    body.append(done);
    if (fresh.complete) later(() => done.scrollIntoView({ block: 'nearest', behavior: reduce() ? 'auto' : 'smooth' }), 600);
  } else if (!huntFinished()) {
    let armed = false, armTimer = 0;
    const giveUp = btn('Give up', () => {
      if (!armed) {
        armed = true; giveUp.textContent = 'Tap again to show the words';
        armTimer = setTimeout(() => { armed = false; giveUp.textContent = 'Give up'; }, 4000);
        return;
      }
      clearTimeout(armTimer);
      cur.gaveUp = true; huntMarkDone(); sel = null; save(); redraw({ complete: true });
    }, 'link giveup');
    body.append(giveUp);
  }
  if (wheel) wheel.mark(S.settings.letters && sel ? usedLetters(H.page.wheel, sel) : null);
  const hb = $('helpbtn');
  if (hb) hb.disabled = huntFinished();
  renderClue(fresh);
}

function submitHunt(word) {
  if (huntFinished()) { if (wheel) wheel.clear(); return; }
  const r = hunt.check(word, H.cur, H.page);
  let rel = r === 'miss' ? hunt.huntRelative(word, H.cur, H.page) : { kind: r, word };
  if (rel.kind === 'miss' && alsoWords.has(word) && !H.cur.found.includes(word)) rel = { kind: 'also', word };
  if (rel.kind === 'target') {
    pulseWheel();
    if (wheel) wheel.clear();
    lastAlso = '';
    return foundTarget(rel.word, false);
  }
  if (rel.kind === 'also') {   // a real word that earns nothing here
    if (wheel) wheel.clear();
    lastAlso = rel.word;
    return renderHunt({});
  }
  miss();
  if (lastAlso) { lastAlso = ''; renderHunt({}); }
}

function foundTarget(word, revealed) {
  const cur = H.cur;
  cur.found.push(word);
  const helped = revealed || wasHelped(word);
  const gain = revealed ? 0 : hunt.reward(helped);
  earn(S, gain, null);
  const isNew = lex.add(S, word, H.pool[word], { case: H.c.id, night: H.night }, !helped,
    { hunt: true, extra: !!(H.page.extras && H.page.extras[word]) });
  sel = null;
  const finishing = huntFinished();
  if (finishing) {
    huntMarkDone();
    if (!cur.paid) { cur.paid = true; earn(S, ECONOMY.hunt.finish, null); }
    holdFin = true;
  }
  save();
  renderHunt({ word });
  const from = document.querySelector('.blank.fresh');
  if (gain) later(() => flyDrop(from), 420);
  later(() => showCard(word, H.pool[word] || {}, isNew), 760);
  if (finishing) later(() => {
    holdFin = false;
    renderHunt({ complete: true });
    flyDrop(document.querySelector('.complete .sum'));
  }, 1500);
}

// ---------------------------------------------------------------- plate (the case picture)
const SVG_NS = 'http://www.w3.org/2000/svg';
const SHAPE_ATTRS = { circle: ['cx', 'cy', 'r'], ellipse: ['cx', 'cy', 'rx', 'ry'], rect: ['x', 'y', 'w', 'h'],
  line: ['x1', 'y1', 'x2', 'y2'], path: ['d'], polyline: ['points'], polygon: ['points'] };
function drawShapes(parent, shapes) {
  for (const sh of shapes) {
    const el = document.createElementNS(SVG_NS, sh.t);
    const attr = (k) => (sh.t === 'rect' ? { w: 'width', h: 'height' }[k] || k : k);
    for (const k of SHAPE_ATTRS[sh.t]) el.setAttribute(attr(k), String(sh[k]));
    el.setAttribute('class', sh.c);
    if (sh.c === 'ink') el.setAttribute('stroke-width', String(sh.sw || 1.8));
    parent.append(el);
  }
}
/** A small drawing from js/stamps.js. Decoration only: the text next to it says the same. */
function smallSvg(shapes, cls) {
  const svg = document.createElementNS(SVG_NS, 'svg');
  svg.setAttribute('viewBox', '0 0 64 64');
  svg.setAttribute('class', 'plate ' + cls);
  svg.setAttribute('aria-hidden', 'true');
  drawShapes(svg, shapes);
  return svg;
}
/** Draws layers [0, count) of a plate. Layers from `from` on start hidden (class "fresh") so they can fade in. */
function plateSvg(p, count, from, cls) {
  const svg = document.createElementNS(SVG_NS, 'svg');
  svg.setAttribute('viewBox', p.viewBox);
  svg.setAttribute('class', 'plate ' + (cls || ''));
  svg.setAttribute('role', 'img');
  svg.setAttribute('aria-label', 'The picture of the case');
  const fresh = [];
  p.layers.slice(0, count).forEach((layer, i) => {
    const g = document.createElementNS(SVG_NS, 'g');
    g.setAttribute('class', 'layer' + (i >= from ? ' fresh' : ''));
    drawShapes(g, layer);
    svg.append(g);
    if (i >= from) fresh.push(g);
  });
  return { svg, fresh };
}

function plateScreen() {
  const c = curCase();
  if (!c.plateData) { S.screen = 'theory'; view = 'theory'; save(); return theoryScreen(); }
  const s = screen('center platescreen');
  const night = curNight();
  const pr = plate.newPieces(S, c.id, c);
  const { svg, fresh } = plateSvg(c.plateData, pr.to, pr.from);
  s.append(h('p', 'kicker', `${c.title}, night ${S.night + 1}`), h('div', 'platebox', svg));
  const cap = h('div', 'platecap reveal');
  if (night.plate) cap.append(h('h2', '', night.plate.title), paras(night.plate.text, 'story small', new Set()));
  else cap.append(h('p', 'sub', 'Tonight the picture grew a little.'));
  s.append(cap);
  fresh.forEach((g, i) => later(() => g.classList.add('in'), 500 + i * 1100));
  later(() => cap.classList.add('shown'), 500 + fresh.length * 1100);
  s.append(btn('Turn the page', () => {
    plate.markShown(S, c.id, pr.to);
    S.screen = 'theory'; save(); go('theory');
  }, 'primary'));
  return s;
}

// ---------------------------------------------------------------- postcards (true facts about six countries)
let country = null;          // the chosen tile
function postcardsScreen() {
  const s = screen('listscreen');
  s.append(h('header', 'bar', btn('‹ Menu', () => go('title'), 'link menu'), h('h2', 'ltitle', 'Postcards')));
  const box = h('div', 'setbox postbox');
  const price = ECONOMY.postcard;
  box.append(h('p', 'shopbal', `You have ${S.ink} ◆`),
    h('p', 'odesc', `True stories from six countries, good to tell at dinner. Opening one costs ${price} ◆. The puzzles never need them.`));
  if (S.facts.gift) box.append(h('p', 'odesc giftnote', `The haiku shelf is closed. Your haiku were turned back into ink: +${S.facts.gift} ◆.`));
  const tiles = h('div', 'tiles');
  const info = h('div', 'shopinfo');
  const list = h('div', 'postlist');
  const draw = () => {
    const rows = facts.table(S, factData);
    tiles.replaceChildren(...rows.map(t => {
      const b = h('button', 'tile' + (country === t.id ? ' on' : ''), h('span', 'poststamp', smallSvg(STAMPS[t.id], '')), h('span', 'tilename', t.name), h('span', 'tilecount', `${t.open} of ${t.total}`));
      b.type = 'button';
      b.setAttribute('aria-pressed', String(country === t.id));
      b.setAttribute('aria-label', `${t.name}, ${t.open} of ${t.total} postcards open`);
      b.onclick = () => { country = country === t.id ? null : t.id; draw(); };
      return b;
    }));
    const t = rows.find(x => x.id === country);
    info.replaceChildren();
    if (!t) info.append(h('p', 'odesc', 'Choose a country.'));
    else if (!t.next) info.append(h('p', 'odesc', `Every postcard from ${t.name} is open.`));
    else {
      info.append(h('p', 'odesc', `The next postcard from ${t.name}: ${facts.TOPICS[t.next.topic]}.`));
      if (S.ink >= price) {
        info.append(btn(`Open it for ${price} ◆`, () => {
          if (facts.buy(S, factData, t.next.id).ok) { S.facts.gift = 0; save(); openPostcard(t.next.id); }
        }, 'primary'));
      } else info.append(h('p', 'odesc', `You need ${price - S.ink} more ◆. Ink comes with every word you find.`));
    }
    const mine = facts.mine(S, factData, country);
    list.replaceChildren();
    if (mine.length) list.append(h('h3', 'lexgroup', t ? `Your postcards from ${t.name} (${mine.length})` : `Your postcards (${mine.length})`));
    mine.forEach(x => {
      const b = h('button', 'mine', h('span', 'minetitle', x.en.title), h('span', 'minesub', `${facts.countryName(x.country)}, ${facts.TOPICS[x.topic]}`));
      b.type = 'button';
      b.onclick = () => openPostcard(x.id);
      list.append(b);
    });
  };
  draw();
  box.append(tiles, info, list);
  s.append(box);
  return s;
}
function openPostcard(id) { cardId = id; go('postcard'); }

function postcardScreen() {
  const x = facts.owns(S, cardId) ? facts.byId(factData, cardId) : null;
  if (!x) { view = 'postcards'; return postcardsScreen(); }
  glossOverride = x.glossary || {};
  const seen = new Set();
  const line = (tag, cls, text) => { const p = h(tag, cls); glossText(p, text, seen); return p; };
  const pl = h('div', 'postpl', h('h3', '', x.pl.title), h('p', '', x.pl.text), h('p', 'postask', x.pl.ask));
  pl.lang = 'pl';
  const s = screen('center postscreen');
  s.append(h('article', 'postcard',
    h('div', 'posthead', h('p', 'kicker', facts.countryName(x.country), h('br'), facts.TOPICS[x.topic]), h('span', 'poststamp', smallSvg(STAMPS[x.country], ''))),
    h('h2', '', x.en.title), line('p', 'posttext', x.en.text),
    h('p', 'kicker askhead', 'Ask at the table'), line('p', 'postask', x.en.ask),
    pl,
    h('p', 'postsource', 'Source: ' + x.source.name)),
    btn('Back to the postcards', () => go('postcards'), 'primary'));
  return s;
}

// ---------------------------------------------------------------- a kind word for good night
const FOR = { wife: 'For her', husband: 'For him' };
function noteEl(n, plain) {
  const pl = h('p', 'notepl', n.pl);
  pl.lang = 'pl';
  return h('article', 'kindnote', !plain && h('p', 'kicker', FOR[n.to]), h('p', 'noteen', n.en), pl);
}
/** Tonight's notes: a sealed envelope for each reader, or the note once it is open. */
function tonightNotes(who) {
  const box = h('section', 'kindbox', h('h3', 'kindhead', 'A kind word for good night'));
  const row = h('div', 'envelopes');
  const notes = h('div', 'kindnotes');
  notes.setAttribute('aria-live', 'polite');
  for (const w of who) {
    if (kind.isOpen(S, w)) { notes.append(noteEl(kind.open(S, kindData, w))); continue; }
    const b = h('button', 'envelope', smallSvg(ENVELOPE, ''), h('span', '', FOR[w]));
    b.type = 'button';
    b.setAttribute('aria-label', FOR[w] + ', open the note');
    b.onclick = () => {
      const n = kind.open(S, kindData, w);
      if (!n) return;
      save();
      const el = noteEl(n);
      b.remove();
      if (!row.children.length) row.remove();
      notes.append(el);
      el.scrollIntoView({ block: 'nearest', behavior: reduce() ? 'auto' : 'smooth' });
    };
    row.append(b);
  }
  if (row.children.length) box.append(row);
  box.append(notes);
  return box;
}
function kindScreen() {
  const s = screen('listscreen');
  s.append(h('header', 'bar', btn('‹ Menu', () => go('title'), 'link menu'), h('h2', 'ltitle', 'Kind words')));
  const box = h('div', 'setbox postbox');
  box.append(h('p', 'odesc', 'Every finished night brings a new note for her and one for him. The ones you opened stay here.'));
  const who = kind.readers(S);
  const waiting = S.kind.tonight ? who.filter(w => !kind.isOpen(S, w) && kind.byId(kindData, S.kind.tonight[w])) : [];
  if (waiting.length) box.append(tonightNotes(waiting));
  for (const w of kind.WHO) {
    const notes = kind.kept(S, kindData, w);
    if (notes.length) box.append(h('h3', 'lexgroup', `${FOR[w]} (${notes.length})`), ...notes.map(n => noteEl(n, true)));
  }
  s.append(box);
  return s;
}

// ---------------------------------------------------------------- theory + solution
function theoryScreen() {
  const s = screen('center');
  const c = curCase();
  const last = isLastNight();
  const key = nk();
  s.append(h('p', 'kicker', last ? 'The final accusation' : 'The case so far'));
  // on the last night the hook comes before the answer, as the final clue
  if (last) s.append(paras(curNight().cliffhanger, 'story cliff', new Set()));
  s.append(h('h2', '', last ? 'Who did it?' : 'Who do you suspect?'));
  s.append(h('p', 'story small', last
    ? 'Name the person you believe is responsible. You cannot change it afterwards.'
    : 'Trust your instinct. There is no wrong answer yet.'));
  s.append(h('div', 'rowlinks', btn('Reread the pages', () => { sel = null; S.page = 0; S.screen = 'page'; save(); go('page'); }, 'link'), btn('Notes', openNotes, 'link')));
  const list = h('div', 'suspects');
  const seen = new Set();
  const opts = c.suspects.map(x => ({ id: x.id, name: x.name, line: x.line }));
  if (!last) opts.push({ id: 'unsure', name: 'Not sure yet', line: '' });
  const go2 = btn(last ? 'Accuse' : 'Close the logbook', () => {
    if (last) { S.screen = 'solution'; save(); go('solution'); } else finishNight();
  }, 'primary reveal');
  go2.classList.toggle('shown', !!S.suspects[key]);
  opts.forEach(o => {
    const sl = o.line ? h('span', 'sline') : null;
    if (sl) glossText(sl, o.line, seen, true);
    const b = h('button', 'suspect' + (S.suspects[key] === o.id ? ' sel' : ''), h('span', 'sname', o.name), sl);
    b.type = 'button';
    b.onclick = () => {
      S.suspects[key] = o.id; save();
      list.querySelectorAll('.suspect').forEach(x => x.classList.remove('sel'));
      b.classList.add('sel');
      go2.classList.add('shown');
    };
    list.append(b);
  });
  s.append(list, go2);
  return s;
}

function solutionScreen() {
  const s = screen('center');
  const c = curCase();
  const guess = S.suspects[nk()];
  const right = guess === c.solution.suspect;
  const who = c.suspects.find(x => x.id === c.solution.suspect);
  s.append(h('p', 'kicker', right ? 'You were right' : 'Not this time'));
  s.append(h('h2', '', who ? `It was ${who.name}` : 'The truth'));
  const seen = new Set();
  if (who && who.line) { const sl = h('p', 'sub'); glossText(sl, who.line, seen); s.append(sl); }
  s.append(paras(c.solution.text, 'story', seen));
  s.append(btn('Close the logbook', finishNight, 'primary'));
  return s;
}

function finishNight() {
  const key = nk();
  let stamp = false;
  if (!S.nightClosed[key]) {
    S.nightClosed[key] = true;
    earn(S, ECONOMY.earn.night, key);
    if (isLastNight()) {
      if (!S.done.includes(S.case)) S.done.push(S.case);
      S.unlockAt = null;
      S.closed[S.case] = cos.caseSummary(S, curCase(), S.suspects[key]);
      stamp = true;
    } else S.unlockAt = nextOpening();
  }
  S.screen = stamp ? 'closed' : 'goodnight';
  save();
  go(S.screen);
}

// ---------------------------------------------------------------- case closed (the stamp)
const stampEl = (extra, label, date) => {
  const st = h('div', 'casestamp ' + cos.current(S, 'stamp') + (extra ? ' ' + extra : ''), h('span', '', label));
  if (date) st.append(h('small', '', date));
  return st;
};
function closedScreen() {
  const s = screen('center closedscreen');
  const c = curCase();
  const info = S.closed[c.id] || (S.closed[c.id] = cos.caseSummary(S, c, S.suspects[nk()]));
  const date = new Date(info.at).toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' });
  const ledger = h('div', 'ledger',
    h('p', '', `${info.nights} ${info.nights === 1 ? 'night' : 'nights'} in the logbook`),
    info.words > 0 && h('p', '', `${info.words} new ${info.words === 1 ? 'word' : 'words'} in your Lexicon`),
    info.ink > 0 && h('p', '', `Ink earned on this case: ${info.ink} ◆`),
    info.named && h('p', '', `You named ${info.named}. ${info.right ? 'You were right.' : 'Not this time.'}`));
  const page = h('section', 'casepage',
    h('p', 'kicker', 'Case file'), h('h2', '', c.title),
    c.plateData && h('div', 'platebox small', plateSvg(c.plateData, plate.piecesEarned(S, c.id, c), 99).svg), ledger, stampEl('', 'Case closed', date),
    h('p', 'sub closedline', info.right ? 'Well read, detective.' : 'The clues pointed the other way this time. The whole truth is in the logbook.'));
  s.append(page, btn('Put it on the shelf', () => { S.screen = 'goodnight'; save(); go('goodnight'); }, 'primary'),
    btn('Reread the logbook', () => openRead(c, 'closed'), 'link'));
  return s;
}

// ---------------------------------------------------------------- good night
// A solved case ends quietly: its last hook was already shown before the accusation.
const CLOSING_LINE = 'The logbook is closed, and every question has its answer. There is nothing left to solve tonight.';
function goodnightScreen() {
  const s = screen('center goodnight');
  const n = curNight();
  const closed = S.done.includes(S.case);
  s.append(closed ? h('p', 'story cliff', CLOSING_LINE) : paras(n.cliffhanger, 'story cliff', new Set()));
  s.append(h('h2', '', 'Good night.'));
  s.append(h('p', 'ink-tonight', `Ink earned tonight: +${nightInk()} ◆`));
  s.append(h('p', 'kicker', closed ? 'The case is closed.' : 'Next chapter tomorrow.'));
  if (closed) {
    s.append(h('p', 'sub', anyCaseLeft() ? 'Another case is waiting on the shelf, whenever you are ready.' : 'That was the last case for now. More are being written.'));
  }
  const who = kind.readers(S);
  if (kindData.length && who.length) {
    kind.prepare(S, kindData, nk());
    if (who.length === 1) kind.open(S, kindData, who[0]);   // one reader: no envelope to open first
    save();
    s.append(tonightNotes(who));
  }
  s.append(btn('Menu', () => go('title'), 'link'));
  s.addEventListener('pointerdown', () => { if (view === 'goodnight') startVeil(true); });
  return s;
}
function startVeil(restart) {
  if (reduce()) { $veil.className = ''; $dimmer.style.opacity = '0.6'; return; }
  if (restart) { $veil.classList.remove('go'); $veil.style.opacity = '0'; }
  void $veil.offsetWidth;
  $veil.style.opacity = '';
  $veil.classList.toggle('slow', !!$app.querySelector('.kindbox'));   // time to read the note
  $veil.classList.add('go');
}

// ---------------------------------------------------------------- choosing a case
const placeNote = (c, p) => (p.screen === 'goodnight' ? `Night ${p.night + 1} of ${c.nights.length} is closed` : `Night ${p.night + 1} of ${c.nights.length}`);
/** The teaser and the button of a case that can be opened; `place` is set if it was begun before. */
function openParts(c, place) {
  return [c.teaser && h('p', 'teaser', c.teaser),
    btn(place ? 'Go on with this case' : 'Open this case', () => openCase(c), 'primary')].filter(Boolean);
}
function chooseScreen() {
  const s = screen('listscreen');
  s.append(h('header', 'bar', btn('‹ Menu', () => go('title'), 'link menu'), h('h2', 'ltitle', 'The next case')));
  const list = h('div', 'shelf');
  const card = (c, place) => h('section', 'shelfcase', h('h3', '', c.title),
    h('p', 'kicker', place ? placeNote(c, place) : `${groupNote(c)}${c.nights.length} ${c.nights.length === 1 ? 'night' : 'nights'}`), ...openParts(c, place));
  const begun = cases.filter(c => prog.isWaiting(S, c));
  const fresh = prog.choices(S, cases);
  if (begun.length) list.append(h('h3', 'lexgroup', 'Already begun'), ...begun.map(c => card(c, prog.placeOf(S, c))));
  if (fresh.length) list.append(h('h3', 'lexgroup', fresh.length > 1 ? 'Choose the one you like' : 'A new case'), ...fresh.map(c => card(c, null)));
  if (fresh.length > 1) list.append(h('p', 'sub', 'The others stay on the shelf for later.'));
  list.append(btn('See all cases', () => { shelfGroup = null; go('shelf'); }, 'link'));
  s.append(list);
  return s;
}

// ---------------------------------------------------------------- rereading a closed case
// Read-only: no ink, no puzzle, and the place is not saved. Only the player's closed cases open.
function openRead(c, from) { R = { c, part: 0, from }; go('read'); }
function readScreen() {
  const { c, part } = R;
  const end = c.nights.length;
  const s = screen('listscreen');
  s.append(h('header', 'bar', btn('‹ Back', () => go(R.from), 'link menu'), h('h2', 'ltitle', 'The logbook')));
  const label = (i) => (i === end ? 'The answer' : `Night ${i + 1}`);
  const open = (i) => { R.part = i; render(); };
  const chips = h('div', 'sorts');
  for (let i = 0; i <= end; i++) {
    const b = btn(label(i), () => open(i), 'chip' + (i === part ? ' on' : ''));
    b.setAttribute('aria-pressed', String(i === part));
    chips.append(b);
  }
  const box = h('div', 'reader');
  box.append(h('h2', '', c.title));
  const seen = new Set();
  if (part === end) {
    const who = c.suspects.find(x => x.id === c.solution.suspect);
    box.append(h('p', 'kicker', who ? `It was ${who.name}` : 'The truth'), paras(c.solution.text, 'story', seen));
  } else {
    const n = c.nights[part];
    box.append(h('p', 'kicker', label(part)), paras(n.intro, 'story', seen));
    n.pages.forEach((p, pi) => {
      const txt = h('p', 'pagetext');
      p.text.split(/(\{\w+\})/).forEach(t => {
        const m = /^\{(\w+)\}$/.exec(t);
        if (m) txt.append(h('b', 'filled', m[1].toLowerCase()));
        else if (t) glossText(txt, t, seen);
      });
      const found = (S.found[`${c.id}/${part}/${pi}`] || []).includes(p.bonus.word.toUpperCase());
      const clue = h('p', 'bonusline', found ? null : h('span', 'missed', 'A clue you missed: '));
      glossText(clue, p.bonus.line, seen);
      box.append(h('section', 'readpage', h('p', 'pageno', `Logbook page ${pi + 1}`), txt, clue));
    });
    box.append(paras(n.cliffhanger, 'story cliff', seen));
  }
  box.append(part < end ? btn(label(part + 1), () => open(part + 1), 'primary') : btn('Close the logbook', () => go(R.from), 'primary'));
  s.append(chips, box);
  return s;
}

// ---------------------------------------------------------------- case shelf
let shelfGroup = null;   // the open group; null = the one of the current case
function shelfScreen() {
  const s = screen('listscreen');
  s.append(h('header', 'bar', btn('‹ Menu', () => go('title'), 'link menu'), h('h2', 'ltitle', 'Cases')));
  const list = h('div', 'shelf');
  const closedNow = S.done.includes(S.case);
  const shelves = prog.shelves(caseGroups, cases);
  if (shelfGroup === null) shelfGroup = (cases.find(c => c.id === S.case) || {}).group || '';
  const open = shelves.find(g => g.id === shelfGroup) || shelves[0];
  if (shelves.length > 1) {
    const chips = h('div', 'sorts');
    chips.setAttribute('role', 'group');
    chips.setAttribute('aria-label', 'Groups of cases');
    for (const g of shelves) {
      const b = btn(g.title, () => { shelfGroup = g.id; go('shelf'); }, 'chip' + (g === open ? ' on' : ''));
      b.setAttribute('aria-pressed', String(g === open));
      chips.append(b);
    }
    s.append(chips);
    const shut = open.cases.filter(c => S.done.includes(c.id)).length;
    list.append(h('p', 'sub', `${open.cases.length} ${open.cases.length === 1 ? 'case' : 'cases'}, ${shut} closed.${open.id ? ' Open them in any order.' : ''}`));
  }
  for (const c of open.cases) {
    const done = S.done.includes(c.id);
    const cur = c.id === S.case && !done;
    const place = !done && !cur && prog.placeOf(S, c);
    const note = done ? 'Closed' : cur ? (S.screen === 'new' ? 'Not yet begun' : `Night ${S.night + 1} of ${c.nights.length}`) : place ? placeNote(c, place) : 'Waiting';
    const row = h('section', 'shelfcase' + (done ? ' closed' : '') + (cur ? ' current' : ''),
      h('h3', '', c.title), h('p', 'kicker', `${c.nights.length} ${c.nights.length === 1 ? 'night' : 'nights'} · ${note}`));
    if (c.plateData && (done || cur || place)) {
      const n = plate.piecesEarned(S, c.id, c);
      if (n > 0) row.append(h('div', 'platebox thumb', plateSvg(c.plateData, n, 99).svg));
    }
    if (done) row.append(stampEl('mini shelfstamp', 'Case closed'), btn('Reread the logbook', () => openRead(c, 'shelf'), 'link'));
    if (!done && !cur) {
      if (!prog.canOpen(S, cases, c)) row.append(h('p', 'sub', closedNow ? 'Opens a little later.' : 'Opens once the current case is closed.'));
      else row.append(...openParts(c, place));
    }
    list.append(row);
  }
  list.append(h('p', 'sub', 'More cases are being written.'));
  s.append(list);
  return s;
}

// ---------------------------------------------------------------- lexicon
function lexItem(r, redraw) {
  const cs = cases.find(c => c.id === r.case);
  const learned = !!r.learned;
  const mark = btn(learned ? '✓ Learned' : 'Mark as learned', () => { lex.setLearned(S, r.word, !learned); save(); redraw(); }, 'link lmark');
  mark.setAttribute('aria-pressed', String(learned));
  return h('article', 'lexitem' + (learned ? ' learned' : '') + (r.story || r.card ? ' story' : ''),
    h('div', 'lhead', h('b', '', r.word), r.type ? h('span', 'pos', r.type) : null),
    r.def ? h('p', 'def', r.def) : null,
    r.ex ? h('p', 'ex', '“' + r.ex + '”') : null,
    r.pl ? h('p', 'pl', h('span', 'tag', 'PL'), r.pl) : null,
    h('p', 'from', `${cs ? cs.title : r.case}, night ${r.night + 1}. ${r.story ? 'From the story' : r.card ? 'From a postcard' : r.hunt ? 'From a word hunt' : r.self ? 'Found yourself' : 'Helped'}.`),
    h('div', 'lexbtns', mark, practiseBtn(r.word, 'lmark'),
      btn('Too simple, hide', () => { lex.hide(S, r.word); save(); redraw(); }, 'link lmark')));
}

function lexiconScreen() {
  const s = screen('listscreen');
  s.append(h('header', 'bar', btn('‹ Menu', () => go('title'), 'link menu'), h('h2', 'ltitle', `Lexicon (${lex.count(S)})`)));
  const q = h('input', 'search');
  q.type = 'search'; q.placeholder = 'Search words, meanings, Polish'; q.value = lexQ;
  q.setAttribute('aria-label', 'Search the Lexicon');
  q.autocomplete = 'off';
  const sorts = h('div', 'sorts');
  const list = h('div', 'lexlist');
  // words marked too simple: kept apart, and can be brought back
  const hid = h('div', 'hiddenwords');
  let hidOpen = false;
  const drawHidden = () => {
    const rows = lex.hiddenList(S);
    hid.replaceChildren();
    if (!rows.length) return;
    const box = h('div', 'hidlist');
    box.hidden = !hidOpen;
    const toggle = btn(`Hidden simple words (${rows.length})`, () => { hidOpen = !hidOpen; box.hidden = !hidOpen; }, 'link');
    rows.forEach(r => box.append(h('p', 'hidrow', h('b', '', r.word), btn('Bring back', () => { lex.unhide(S, r.word); save(); draw(); }, 'link'))));
    hid.append(toggle, box);
  };
  const draw = () => {
    drawHidden();
    sorts.replaceChildren(
      ...[['new', 'Newest'], ['az', 'A to Z'], ['case', 'By night']].map(([id, label]) => {
        const b = btn(label, () => { lexSort = id; draw(); }, 'chip' + (lexSort === id ? ' on' : ''));
        b.setAttribute('aria-pressed', String(lexSort === id));
        return b;
      }));
    const rows = lex.list(S, { q: lexQ, sort: lexSort === 'case' ? 'new' : lexSort });
    list.replaceChildren();
    if (!rows.length) {
      list.append(h('p', 'empty', lex.count(S) ? 'No word matches that search.' : 'No words yet. Solve a wheel and your words collect here.'));
      return;
    }
    if (lexSort === 'case') {
      lex.groups(rows, cases.map(c => c.id)).forEach(g => {
        const cs = cases.find(c => c.id === g.caseId);
        list.append(h('h3', 'lexgroup', `${cs ? cs.title : g.caseId}, night ${g.night + 1}`));
        g.rows.sort((x, y) => x.word.localeCompare(y.word)).forEach(r => list.append(lexItem(r, draw)));
      });
    } else rows.forEach(r => list.append(lexItem(r, draw)));
  };
  q.oninput = () => { lexQ = q.value; draw(); };
  s.append(q, sorts, list, hid);
  draw();
  return s;
}

// ---------------------------------------------------------------- review
// A short, optional warm-up. No score, no streak: a word you miss simply returns sooner.
function startReview() {
  rev = { words: lex.due(S).map(r => r.word), i: 0, shown: false };
  go('review');
}
function reviewScreen() {
  const s = screen('center review');
  const w = rev.words[rev.i];
  const e = w && S.lexicon[w];
  if (!e) {
    s.append(h('h2', '', 'That is enough for now.'),
      h('p', 'sub', 'Your words will come back when it is time.'),
      btn('Menu', () => go('title'), 'primary'));
    return s;
  }
  const ask = lex.prompt(w, e);
  const show = (label) => btn(label, () => { rev.shown = true; render(); }, 'primary');
  s.append(h('p', 'kicker', 'A quiet look back'));
  if (rev.shown || ask.kind === 'word') s.append(h('h2', 'revword', w));
  if (!rev.shown && ask.kind === 'word') {
    s.append(h('p', 'sub', 'Think of what it means.'), show('Show the meaning'));
  } else if (!rev.shown) {
    const q = h('p', 'revask');
    if (ask.kind === 'pl') { q.lang = 'pl'; q.append(e.pl); }
    else ask.parts.forEach((t, i) => {
      if (i) {
        const gap = h('span', 'revgap');
        gap.setAttribute('role', 'img');
        gap.setAttribute('aria-label', 'missing word');
        q.append(gap);
      }
      q.append(t);
    });
    s.append(q,
      h('p', 'sub', `${ask.kind === 'pl' ? 'Think of the English word.' : 'Think of the missing word.'} It starts with ${w[0]}.`),
      show('Show the word'));
  } else {
    const card = h('div', 'revcard',
      e.type ? h('p', 'pos', e.type) : null,
      e.def ? h('p', 'def', e.def) : null,
      e.pl ? h('p', 'pl', h('span', 'tag', 'PL'), e.pl) : null,
      e.ex ? h('p', 'ex', '“' + e.ex + '”') : null);
    const next = (knew) => { lex.review(S, w, knew); save(); rev.i += 1; rev.shown = false; render(); };
    s.append(card, h('div', 'bkbtns', btn('I remembered', () => next(true), 'primary'), btn('Not yet', () => next(false))));
  }
  s.append(btn('Stop', () => go('title'), 'link'));
  return s;
}

// ---------------------------------------------------------------- settings
// "Your progress": save / copy / restore a backup (no network, all local)
function backupSection() {
  const msg = h('p', 'odesc bkmsg');
  msg.setAttribute('role', 'status');
  const area = h('div', 'bkarea');
  const say = (t) => { msg.textContent = t; };
  const clear = () => { area.replaceChildren(); say(''); };

  const saveFile = btn('Save a backup file', () => {
    clear();
    try {
      const day = new Date().toISOString().slice(0, 10);
      const url = URL.createObjectURL(new Blob([store.makeBackup(S)], { type: 'application/json' }));
      const a = document.createElement('a');
      a.href = url; a.download = `gudnajtka-backup-${day}.json`;
      document.body.append(a); a.click(); a.remove();
      setTimeout(() => URL.revokeObjectURL(url), 4000);
      say('Backup file saved. Keep it somewhere safe.');
    } catch (e) { say('The file could not be saved. Try the backup code instead.'); }
  });

  const copy = btn('Copy backup code', async () => {
    clear();
    const code = store.toCode(store.makeBackup(S));
    try {
      await navigator.clipboard.writeText(code);
      say('Backup code copied. Paste it somewhere safe, such as a note to yourself.');
    } catch (e) {
      const ta = h('textarea', 'bkta');
      ta.readOnly = true; ta.value = code; ta.rows = 5;
      ta.setAttribute('aria-label', 'Backup code');
      ta.onfocus = () => ta.select();
      area.replaceChildren(ta);
      say('Copying is not available here. Select the code below and copy it by hand.');
      ta.focus();
    }
  });

  const confirmRestore = (r) => {
    const cs = cases.find(c => c.id === r.summary.caseId);
    const when = r.summary.savedAt ? new Date(r.summary.savedAt).toLocaleDateString() : 'an unknown day';
    const n = r.summary.words;
    const card = h('div', 'bkconfirm',
      h('p', 'story', `Backup from ${when}: ${n} Lexicon word${n === 1 ? '' : 's'}, ${r.summary.ink} ◆, case ${cs ? cs.title : 'none'}.`),
      h('p', 'story', 'Replace current progress?'),
      h('div', 'bkbtns',
        btn('Restore', () => {
          S = r.state;
          if (!cases.some(c => c.id === S.case)) { S.case = cases[0].id; S.night = 0; S.page = 0; S.screen = 'new'; S.unlockAt = null; }
          const c = curCase();
          S.night = Math.max(0, Math.min(S.night, c.nights.length - 1));
          S.page = Math.max(0, Math.min(S.page, c.nights[S.night].pages.length - 1));
          save(); sel = null; applySettings(); go('title');
        }, 'primary'),
        btn('Cancel', clear)));
    area.replaceChildren(card);
    say('');
  };
  const tryRestore = (text) => {
    const r = store.parseBackup(text);
    if (r.ok) confirmRestore(r);
    else { if (!area.querySelector('textarea')) area.replaceChildren(); say(r.reason + ' Your progress was not changed.'); }
  };

  const file = h('input');
  file.type = 'file'; file.accept = '.json,application/json'; file.className = 'bkfile';
  file.setAttribute('aria-label', 'Choose a backup file');
  file.onchange = () => {
    const f = file.files && file.files[0];
    file.value = '';
    if (!f) return;
    if (f.size > 2 * 1024 * 1024) { area.replaceChildren(); say('That file is too large to be a backup. Your progress was not changed.'); return; }
    f.text().then(tryRestore, () => say('That file could not be read. Your progress was not changed.'));
  };
  const chooseFile = btn('Restore from a file', () => file.click());

  const pasteBtn = btn('Restore from a code', () => {
    clear();
    const ta = h('textarea', 'bkta');
    ta.rows = 5; ta.placeholder = 'Paste your backup code here';
    ta.setAttribute('aria-label', 'Backup code to restore');
    area.replaceChildren(ta, h('div', 'bkbtns', btn('Check code', () => tryRestore(ta.value), 'primary'), btn('Cancel', clear)));
    ta.focus();
  });

  return h('div', 'setrow col bkbox',
    h('div', 'settext', h('span', 'otitle', 'Your progress'),
      h('span', 'odesc', 'Keep a copy before reinstalling the app or changing phone. Nothing leaves this phone unless you share it.')),
    h('div', 'bkbtns', saveFile, copy),
    h('div', 'bkbtns', chooseFile, pasteBtn),
    file, area, msg);
}

function inkShop() {
  const row = h('div', 'setrow col inkshop', h('div', 'settext', h('span', 'otitle', 'Ink shop'),
    h('span', 'odesc', 'Spend spare ink on how your logbook looks. It never changes the puzzles.')));
  const bal = h('p', 'shopbal');
  const parts = [['ink', 'Ink colour'], ['stamp', 'Stamp style']].map(([type, label]) => {
    let picked = null;
    const box = h('div', 'shoptype', h('p', 'shoplabel', label));
    const chips = h('div', 'sorts');
    const info = h('div', 'shopinfo');
    const draw = () => {
      bal.textContent = `You have ${S.ink} ◆`;
      chips.replaceChildren(...cos.CATALOG[type].map(it => {
        const own = cos.owns(S, type, it.id);
        const on = own && cos.current(S, type) === it.id;
        const b = btn(own ? it.name : `${it.name} · ${it.cost} ◆`, () => {
          if (own) { cos.equip(S, type, it.id); picked = null; save(); applySettings(); } else picked = it;
          draw();
        }, 'chip' + (on || (picked && picked.id === it.id) ? ' on' : ''));
        b.setAttribute('aria-pressed', String(on));
        return b;
      }));
      info.replaceChildren();
      if (picked) {
        const prev = type === 'ink' ? h('p', 'inksample ink-' + picked.id, 'The night is quiet.')
          : h('div', 'stampprev', h('div', 'casestamp mini ' + picked.id, h('span', '', 'Case closed')));
        const can = S.ink >= picked.cost;
        const buyBtn = btn(`Buy ${picked.name} for ${picked.cost} ◆`, () => {
          if (cos.buy(S, type, picked.id).ok) { cos.equip(S, type, picked.id); picked = null; save(); applySettings(); }
          redrawAll();
        }, 'primary');
        buyBtn.disabled = !can;
        info.append(prev, can ? buyBtn : h('p', 'odesc', `You need ${picked.cost - S.ink} more ◆. Ink comes with every word you find.`));
      }
    };
    box.append(chips, info);
    return { box, draw };
  });
  const redrawAll = () => parts.forEach(x => x.draw());
  redrawAll();
  row.append(bal, ...parts.map(p => p.box));
  return row;
}

function settingsScreen() {
  const s = screen('listscreen');
  s.append(h('header', 'bar', btn('‹ Menu', () => go('title'), 'link menu'), h('h2', 'ltitle', 'Settings')));
  const box = h('div', 'setbox');

  const toggle = (label, desc, key) => {
    const b = h('button', 'switch' + (S.settings[key] ? ' on' : ''), h('span', 'knob'));
    b.type = 'button';
    b.setAttribute('role', 'switch');
    b.setAttribute('aria-checked', String(!!S.settings[key]));
    b.setAttribute('aria-label', label);
    b.onclick = () => { S.settings[key] = !S.settings[key]; save(); b.classList.toggle('on', S.settings[key]); b.setAttribute('aria-checked', String(!!S.settings[key])); };
    return h('div', 'setrow', h('div', 'settext', h('span', 'otitle', label), h('span', 'odesc', desc)), b);
  };
  const choice = (label, desc, key, opts) => {
    const row = h('div', 'setrow col', h('div', 'settext', h('span', 'otitle', label), h('span', 'odesc', desc)));
    const chips = h('div', 'sorts');
    const draw = () => {
      chips.replaceChildren(...opts.map(([val, text]) => {
        const b = btn(text, () => { S.settings[key] = val; save(); applySettings(); draw(); }, 'chip' + (S.settings[key] === val ? ' on' : ''));
        b.setAttribute('aria-pressed', String(S.settings[key] === val));
        return b;
      }));
    };
    draw();
    row.append(chips);
    return row;
  };

  box.append(
    toggle('Show Polish while solving', 'The Polish translation is free in the Help sheet.', 'pl'),
    choice('Text size', 'Larger text if you read in the dark.', 'size', [[0, 'Small'], [1, 'Medium'], [2, 'Large']]),
    choice('Dimming', 'How much each page dims as the night goes on.', 'dim', [[0, 'Off'], [0.5, 'Gentle'], [1, 'Normal']]),
    toggle('Light the letters of a word', 'Tap a blank and the wheel lights the letters it uses. Other letters fade.', 'letters'),
    kindData.length > 0 && choice('A kind word for good night', 'Miłe słowo na dobranoc: a short warm note on the last screen of the night. Who is it for?', 'kind', [['both', 'Wife and husband'], ['wife', 'Wife'], ['husband', 'Husband'], ['off', 'Off']]),
    toggle('I am not sleeping, play next', 'Opens the next night right away.', 'override'));

  box.append(inkShop());
  box.append(backupSection());

  let armed = false, armTimer = 0;
  const reset = btn('Reset progress', () => {
    if (!armed) {
      armed = true; reset.textContent = 'Tap again to erase everything';
      reset.classList.add('danger');
      armTimer = setTimeout(() => { armed = false; reset.textContent = 'Reset progress'; reset.classList.remove('danger'); }, 4000);
      return;
    }
    clearTimeout(armTimer);
    S = store.reset(); S.case = cases[0].id; save();
    wheelHint = null;
    sel = null; go('title');
  });
  box.append(h('div', 'setrow col', h('div', 'settext', h('span', 'otitle', 'Reset'), h('span', 'odesc', 'Erases ink, words and the saved night on this phone.')), reset));
  const ver = h('p', 'odesc', 'Version: not installed for offline use yet');
  ver.id = 'appver';
  box.append(ver);
  const ctl = navigator.serviceWorker && navigator.serviceWorker.controller;
  if (ctl) ctl.postMessage('version');
  s.append(box);
  return s;
}

// ---------------------------------------------------------------- start
function showError() {
  const s = screen('center');
  s.append(h('h2', '', 'The logbook could not open'),
    h('p', 'story', 'The case files did not load. Check your connection and try again.'),
    btn('Try again', () => location.reload(), 'primary'));
  $app.replaceChildren(s);
}

async function init() {
  S = store.load();
  try { cases = await loadCases(); } catch (e) { showError(); return; }
  if (!cases.length) { showError(); return; }
  if (!cases.some(c => c.id === S.case)) {
    S.case = cases[0].id; S.night = 0; S.page = 0; S.screen = 'new'; S.unlockAt = null;
  }
  const c = curCase();
  S.night = Math.max(0, Math.min(S.night, c.nights.length - 1));
  S.page = Math.max(0, Math.min(S.page, c.nights[S.night].pages.length - 1));
  try { alsoWords = await loadAlsoWords(); } catch (e) { /* unlisted words then count as a miss */ }
  // A broken entry is left out; without the file the feature stays hidden.
  try { factData = (await getJSON('data/facts.json')).facts.filter(x => !facts.validate(x).length); } catch (e) { factData = []; }
  try { kindData = (await getJSON('data/kind.json')).notes.filter(x => !kind.validate(x).length); } catch (e) { kindData = []; }
  save();
  view = ['intro', 'page', 'plate', 'theory', 'solution', 'closed'].includes(S.screen) ? S.screen : 'title';
  render();
}

window.addEventListener('beforeinstallprompt', (e) => {
  e.preventDefault();
  installEvent = e;
  if (view === 'title' && cases.length) render();
});
// A tap outside the word card closes it. The tap still counts, so the player can go straight on to the wheel.
document.addEventListener('pointerdown', (e) => { if (cardEl && !sheetEl && !cardEl.contains(e.target)) dismissCard(); }, true);
document.addEventListener('keydown', (e) => { if (e.key === 'Escape') { closeSheet(); dismissCard(); } });

// ---------------------------------------------------------------- updates
// A new version downloads in the background. It is switched on only while the
// title screen shows, so a page in progress is never reloaded.
let swReg = null, swReloading = false;
function applyUpdate() {
  if (swReg && swReg.waiting && view === 'title') swReg.waiting.postMessage('skipWaiting');
}
if ('serviceWorker' in navigator) {
  const hadController = !!navigator.serviceWorker.controller;
  navigator.serviceWorker.addEventListener('controllerchange', () => {
    if (!hadController || swReloading) return;
    swReloading = true; location.reload();
  });
  navigator.serviceWorker.addEventListener('message', (e) => {
    const el = document.getElementById('appver');
    if (el && e.data && e.data.version) el.textContent = 'Version ' + e.data.version;
  });
  window.addEventListener('load', async () => {
    try {
      swReg = await navigator.serviceWorker.register('sw.js', { updateViaCache: 'none' });
      swReg.addEventListener('updatefound', () => {
        const w = swReg.installing;
        if (w) w.addEventListener('statechange', () => { if (w.state === 'installed') applyUpdate(); });
      });
      applyUpdate();
      swReg.update().catch(() => {});
    } catch (e) { /* offline or unsupported: the app still works */ }
  });
  // an installed app often stays open in the background: check again when it returns
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'visible' && swReg) swReg.update().catch(() => {});
  });
}
init();
