// Run with: node tests/progress.test.js
// The memory of the drills (js/progress.js) and the steps that each drill adds by itself.
'use strict';
const assert = require('assert');
const fs = require('fs'), path = require('path'), vm = require('vm');
let checks = 0;
// A value from the page comes from another script context: a copy makes it a plain value of this one.
const plain = v => v === undefined ? v : JSON.parse(JSON.stringify(v));
const eq = (a, b, msg) => { assert.deepStrictEqual(plain(a), b, msg); checks++; };
const ok = (v, msg) => { assert.ok(v, msg); checks++; };
const DAY = 86400000;

// A page without a screen: the store, the theory and the list of drills. The drills only register themselves.
function site(instrument = 'guitar') {
  const data = {};
  const store = { get: (k, v) => k in data ? JSON.parse(JSON.stringify(data[k])) : v, set: (k, v) => { data[k] = JSON.parse(JSON.stringify(v)); }, keys: () => Object.keys(data) };
  const T = require('../js/theory.js'), R = require('../js/rhythm.js');
  const open = instrument === 'bass' ? [28, 33, 38, 43] : T.STANDARD;
  const list = [];
  const GT = {
    store, theory: T, rhythm: R, instrument, settings: {}, audio: {}, h: () => ({}), pick: l => l[0], shuffle: l => l.slice(),
    fretboard: { ordinal: n => n + (['th', 'st', 'nd', 'rd'][n] || 'th'), sideways: () => false }, stringNumber: s => open.length - s, capo: () => 0,
    openStrings: () => open, tuning: () => open, standard: () => open, stringNames: () => open.map(String), extraStrings: () => 0,
    progressId: id => id, drills: { add: d => { if (!d.only || d.only === instrument) list.push(d); }, KEYS: [] }
  };
  const window = { GT, setInterval: () => 0, document: { visibilityState: 'hidden', addEventListener: () => {} }, location: { hash: '' }, addEventListener: () => {} };
  window.window = window;
  const context = vm.createContext(window);
  for (const f of ['js/progress.js', 'js/drills-ear.js', 'js/drills-neck.js', 'js/drills-keys.js', 'js/drills-rhythm.js']) vm.runInContext(fs.readFileSync(path.join(__dirname, '..', f), 'utf8'), context, { filename: f });
  return { GT, P: GT.progress, list, data };
}

const { P, list } = site();

// ---------- levels fade ----------
{
  const now = Date.now(), at = (box, days) => P.level({ box, last: now - days * DAY }, now);
  eq(at(5, 0), 5); eq(at(5, 31), 5, 'level 5 holds 32 days'); eq(at(5, 32), 4);
  eq(at(5, 47), 4, 'then level 4 holds 16 days'); eq(at(5, 48), 3); eq(at(5, 56), 2); eq(at(5, 60), 1);
  eq(at(5, 4000), 1, 'a level never fades to 0: that is for a miss');
  eq(at(3, 7), 3); eq(at(3, 8), 2, 'a solid item is not solid after 8 days'); eq(at(2, 4), 1); eq(at(1, 400), 1); eq(at(0, 400), 0);
  eq(P.level({ box: 4 }, now), 4, 'an item without a date does not fade');
  eq(P.level(undefined), 0);
}
// A right answer builds on the faded level, and the choice of the next item uses it.
{
  const s = site(), P2 = s.P;
  s.data['stats.d'] = { old: { n: 9, ok: 9, box: 5, times: [], recent: [1], last: Date.now() - 60 * DAY }, fresh: { n: 9, ok: 9, box: 5, times: [], recent: [1], last: Date.now() } };
  eq(P2.summary('d', ['old', 'fresh']).mastered, 1, 'only the fresh item counts as solid');
  let old = 0; for (let i = 0; i < 4000; i++) if (P2.choose('d', ['old', 'fresh']) === 'old') old++;
  ok(old > 3200, `the faded item comes far more often: ${old} of 4000`);
  eq(P2.record('d', 'old', true, 100, 1000).box, 2, 'a fast right answer adds one level to the faded level 1');
  eq(P2.record('d', 'fresh', true, 9000, 1000).box, 5, 'a slow right answer keeps a level that did not fade');
}
// ---------- the last misses ----------
{
  const s = site(), P2 = s.P;
  for (const item of ['a', 'b', 'c']) P2.record('d', item, item === 'b', 100, 1000);
  eq(P2.missed('d', ['a', 'b', 'c']).sort(), ['a', 'c']); eq(P2.missed('d', ['b']), []); eq(P2.missed('d', ['a', 'c'], 1).length, 1, 'at most the number asked for');
  P2.record('d', 'a', true, 100, 1000);
  eq(P2.missed('d', ['a', 'b', 'c']), ['c'], 'a right answer takes the item off the list');
}
// ---------- what you mix up ----------
{
  const s = site(), P2 = s.P, pool = ['m3', 'M3', 'P5'];
  P2.record('d', 'm3', false, 100, 1000, 'M3');
  eq(P2.pairs('d', pool), [], 'one miss is not a pair yet');
  ok(!P2.mixedUp(P2.stats('d').m3, 'M3'));
  P2.record('d', 'm3', true, 100, 1000);
  const kept = P2.record('d', 'm3', false, 100, 1000, 'M3');
  ok(P2.mixedUp(kept, 'M3'), 'two misses with the same wrong answer make a pair');
  eq(P2.pairs('d', pool), [{ item: 'm3', chosen: 'M3', n: 3 }]);
  eq(P2.partner('d', 'm3', pool), 'M3'); eq(P2.partner('d', 'M3', pool), 'm3', 'the pair works from both sides'); eq(P2.partner('d', 'P5', pool), null);
  eq(P2.pairs('d', ['m3', 'P5']), [], 'a pair needs both items in the set');
  for (let i = 0; i < 3; i++) P2.record('d', 'm3', true, 100, 1000);
  eq(P2.pairs('d', pool), [], 'three right answers in a row end the pair'); eq(P2.stats('d').m3.mix, undefined);
  P2.record('d', 'P5', false, 100, 1000, 'P5'); eq(P2.stats('d').P5.mix, undefined, 'an item is not mixed up with itself');
  P2.record('d', 'P5', false, 100, 1000); eq(P2.stats('d').P5.mix, undefined, 'a miss without a named wrong item keeps no pair');
}
// ---------- the weakest items ----------
{
  const s = site(), P2 = s.P;
  for (let i = 0; i < 4; i++) P2.record('d', 'solid', true, 100, 1000);
  P2.record('d', 'slow', true, 9000, 1000); P2.record('d', 'missed', false, 100, 1000);
  eq(P2.weakest('d', ['solid', 'slow', 'missed', 'new']), ['missed', 'slow'], 'the missed item first, no solid item, no item you never saw');
}
// ---------- how far the next step is ----------
{
  const s = site(), P2 = s.P, pool = ['a', 'b'];
  eq(P2.toward('d', pool).pct, 0); ok(!P2.ready('d', pool));
  for (let i = 0; i < 6; i++) P2.record('d', 'a', true, 100, 1000);
  for (let i = 0; i < 3; i++) P2.record('d', 'b', true, 100, 1000);
  const t = P2.toward('d', pool);
  eq([t.pct, t.short, t.item, t.more], [75, 1, 'b', 3]);
  for (let i = 0; i < 3; i++) P2.record('d', 'b', true, 100, 1000);
  ok(P2.ready('d', pool)); eq(P2.toward('d', pool).pct, 100);
  for (let i = 0; i < 3; i++) P2.record('d', 'b', false, 100, 1000);
  ok(!P2.ready('d', pool), 'under 85 percent right is not ready'); ok(P2.toward('d', pool).pct < 100); eq(P2.toward('d', pool).short, 0);
  // A large set needs three answers for each item.
  const big = Array.from({ length: 30 }, (_, i) => 'i' + i);
  for (const item of big) for (let i = 0; i < 3; i++) P2.record('big', item, true, 100, 1000);
  ok(P2.ready('big', big)); eq(P2.toward('big', big).need, 3);
}

// ---------- the steps of every drill ----------
const config = d => Object.assign({}, typeof d.defaults === 'function' ? d.defaults() : d.defaults, d.start ? d.start() : {}, { auto: true, harder: true, skip: [] });
for (const instrument of ['guitar', 'bass']) {
  const s = site(instrument), ids = s.list.map(d => d.id);
  eq(ids.length, instrument === 'guitar' ? 17 : 16, `the drills of the ${instrument} site`);
  for (const d of s.list) {
    const c = config(d), where = `${instrument} ${d.id}`;
    ok(d.pool(c).length > 0, `${where}: a new user has items to practice`);
    const all = s.P.ladder(d, c);
    eq(new Set(all.map(x => x.id)).size, all.length, `${where}: every step has its own id`);
    for (const step of all) { ok(['more', 'harder'].includes(step.kind), `${where}: ${step.id} has a kind`); ok(step.done || step.name, `${where}: ${step.id} has a name`); }
    // Walk the whole path: each step changes the options, keeps items to practice, and is done after it.
    let seen = 0, kind = 'more';
    for (let step = s.P.nextStep(d, c); step; step = s.P.nextStep(d, c)) {
      ok(!(kind === 'harder' && step.kind === 'more'), `${where}: the "more" steps come before the "harder" steps`); kind = step.kind;
      const before = JSON.stringify(c);
      Object.assign(c, step.patch);
      ok(JSON.stringify(c) !== before, `${where}: ${step.id} changes the options`);
      ok(d.pool(c).length > 0, `${where}: ${step.id} leaves items to practice`);
      ok(s.P.ladder(d, c).find(x => x.id === step.id).done, `${where}: ${step.id} is done after it`);
      ok(++seen < 30, `${where}: the path ends`);
    }
    ok(s.P.ladder(d, c).every(x => x.done), `${where}: the end of the path has every step done`);
    // A switch that is off, and a step you skipped, leave their steps out.
    const c2 = config(d), first = s.P.nextStep(d, c2);
    eq(s.P.nextStep(d, Object.assign({}, c2, { auto: false, harder: false })), null, `${where}: no step with both switches off`);
    if (first) { const after = s.P.nextStep(d, Object.assign({}, c2, { skip: [first.id] })); ok(!after || after.id !== first.id, `${where}: a skipped step does not come`); }
    for (const k of s.P.kindsOf(d, c2)) ok(s.P.ladder(d, c2).some(x => x.kind === k));
  }
}
// The paths that the user agreed to, by their steps in order.
{
  const s = site(), by = Object.fromEntries(s.list.map(d => [d.id, d]));
  const path = id => { const d = by[id], c = config(d), out = []; for (let step = s.P.nextStep(d, c); step; step = s.P.nextStep(d, c)) { out.push(step.kind[0] + ' ' + step.name); Object.assign(c, step.patch); } return out; };
  eq(path('ear-intervals'), ['m m3, M2, m2', 'm M6, m6, TT', 'm m7, M7', 'h intervals downward', 'h both notes together', 'h up, down and together in one session']);
  eq(path('ear-chords').slice(-1), ['h inverted triads']); eq(path('ear-degrees').every(x => x[0] === 'm'), true); eq(path('ear-scales').length, 3);
  eq(path('ear-progressions'), ['m vi', 'm ii', 'm iii', 'h minor keys']);
  eq(path('rhythm-name').slice(-2), ['h tempo 90', 'h tempo 100']);
  eq(path('neck-notes'), ['m the 4th string', 'm the 3rd string', 'm the 2nd string', 'm the 1st string', 'h sharps and flats', 'h frets 0–15']);
  eq(path('neck-find'), ['h sharps and flats', 'h frets 0–15']); eq(path('neck-staff'), ['m frets 0–7', 'm frets 0–12', 'h sharps and flats']); eq(path('neck-play'), ['h sharps and flats']);
  eq(path('neck-degrees'), ['m ♭3', 'm ♭7, 7', 'm 2, 4, 6', 'm ♭2, ♭5, ♭6']);
  eq(path('neck-triads'), ['m strings 5–4–3', 'm strings 6–5–4', 'h first inversion', 'h second inversion', 'h diminished triads', 'h augmented triads']);
  eq(path('neck-caged'), ['h minor chords']);
  eq(path('keys-facts'), ['m the keys with 3 or 4 sharps or flats', 'm the keys with 5 or 6 sharps or flats', 'h the relative minor', 'h the key from its signature']);
  eq(path('keys-chords'), ['m vi and ii', 'm iii and vii°', 'm the keys with 3 or 4 sharps or flats', 'm the keys with 5 or 6 sharps or flats', 'h minor keys']);
  eq(path('keys-numbers').length, 2);
  // A new user of the key drills starts with the five keys that have up to two sharps or flats.
  eq(config(by['keys-facts']).keys.slice().sort(), ['B♭', 'C', 'D', 'F', 'G']); eq(by['keys-facts'].pool(config(by['keys-facts'])).length, 15);
  eq(by['keys-chords'].pool(config(by['keys-chords'])).length, 15); eq(by['neck-triads'].pool(config(by['neck-triads'])).length, 4);
  // A step for more frets is for the usual range only: a range you chose yourself stays.
  const notes = by['neck-notes'], own = Object.assign(config(notes), { frets: '0-4', strings: [0, 1, 2, 3, 4, 5], naturals: false });
  eq(s.P.nextStep(notes, own), null);
  // Keeping the pulse has no steps.
  eq(s.P.ladder(by['rhythm-tap'], Object.assign(config(by['rhythm-tap']), { mode: 'pulse' })), []);
}
// ---------- the wrong answer as an item ----------
{
  const s = site(), by = Object.fromEntries(s.list.map(d => [d.id, d]));
  eq(by['ear-intervals'].confused({ mode: 'identify', dir: 'down' }, 4), '4:down'); eq(by['ear-intervals'].confused({ mode: 'guitar', dir: 'up' }, 60), null);
  eq(by['ear-chords'].confused({}, 'minor'), 'minor'); eq(by['neck-caged'].confused({ mode: 'roots' }, 'A,C'), null); eq(by['neck-caged'].confused({ mode: 'name' }, 'A'), 'A');
  // Root C on the 5th string, fret 3 (48). A tap on E♭ (4th string, fret 1) is the ♭3, on C an octave up the 8.
  eq(by['neck-degrees'].confused({ root: 48 }, '2:1'), '♭3'); eq(by['neck-degrees'].confused({ root: 48 }, '3:5'), '8'); eq(by['neck-degrees'].confused({ root: 48 }, '2:2'), '3');
  eq(by['keys-chords'].confused({ key: 'C', mode: 'major' }, 9), 'major:C:6'); eq(by['keys-chords'].confused({ key: 'C', mode: 'major' }, 1), null);
  for (const id of ['neck-notes', 'neck-find', 'neck-triads', 'keys-facts', 'keys-numbers', 'rhythm-tap']) eq(by[id].confused, undefined, `${id} has no item for a wrong answer`);
}
console.log(`progress: ${checks} checks passed`);
