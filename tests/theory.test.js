// Run with: node tests/theory.test.js
'use strict';
const assert = require('assert');
const T = require('../js/theory.js');

let checks = 0;
const eq = (a, b, msg) => { assert.deepStrictEqual(a, b, msg); checks++; };
const ok = (v, msg) => { assert.ok(v, msg); checks++; };

// Spelling
eq(T.spell('C', '♭3'), 'E♭');
eq(T.spell('F♯', '7'), 'E♯');
eq(T.spell('G♯', '7'), 'F♯♯');
eq(T.spell('E♭', '♭7'), 'D♭');
eq(T.spell('B♭', '♭♭7'), 'A♭♭');
eq(T.spell('A', '9'), 'B');
eq(T.tonesOn('A', T.scaleById('blues')).map(t => t.name), ['A', 'C', 'D', 'E♭', 'E', 'G']);
eq(T.tonesOn('D♭', T.scaleById('major')).map(t => t.name), ['D♭', 'E♭', 'F', 'G♭', 'A♭', 'B♭', 'C']);

// Each scale spells every letter once when it has seven notes.
// The altered scale keeps its usual jazz spelling (♭2 ♯2), so it repeats a letter on purpose.
for (const s of T.SCALES.filter(s => s.toneList.length === 7 && s.id !== 'altered')) {
  for (const root of T.ROOTS) {
    const letters = T.tonesOn(root, s).map(t => t.name[0]);
    eq(new Set(letters).size, 7, `${root} ${s.id} repeats a letter: ${letters}`);
  }
}

// Key signatures match the spelled major scale.
for (const k of T.CIRCLE) {
  for (const key of [k, k.alt].filter(Boolean)) {
    const names = T.tonesOn(key.major, T.scaleById('major')).map(t => t.name);
    const accidentals = names.filter(n => n.length > 1).sort();
    eq(accidentals, T.signature(key.count).slice().sort(), `${key.major} signature`);
    eq(T.pcOf(T.spell(key.major, '6')), T.pcOf(key.minor), `${key.major} relative minor`);
  }
}

// Diatonic chords of C major and A minor.
eq(T.diatonic('C').map(c => c.name), ['C', 'Dm', 'Em', 'F', 'G', 'Am', 'B°']);
eq(T.diatonic('A', 'minor').map(c => c.name), ['Am', 'B°', 'C', 'Dm', 'Em', 'F', 'G']);
eq(T.diatonic('C', 'major', true).map(c => c.name), ['Cmaj7', 'Dm7', 'Em7', 'Fmaj7', 'G7', 'Am7', 'Bm7♭5']);

// Every fretted note of a shape is a chord tone; every chord tone sounds; the lowest note is the root.
// Players leave out the 5th, and in the usual 11 and 13 shapes also the tones that clash or that the hand cannot reach.
const MAY_GO = { 11: ['3', '5'], m11: ['5', '9'], 13: ['5', '9'] };
function checkShape(rootName, chordId, frets, label) {
  const chord = T.chordById(chordId);
  const tones = T.tonesOn(rootName, chord);
  const pcs = new Set(tones.map(t => t.pc));
  const sounding = frets.map((f, s) => f === null ? null : T.STANDARD[s] + f).filter(m => m !== null);
  for (const m of sounding) ok(pcs.has(T.mod(m)), `${label}: ${T.pcName(m)} is not in ${rootName}${chord.symbol}`);
  const heard = new Set(sounding.map(m => T.mod(m)));
  for (const t of tones) if (!(MAY_GO[chordId] || ['5']).includes(t.label)) ok(heard.has(t.pc), `${label}: ${t.name} (${t.label}) is missing`);
  eq(T.mod(Math.min(...sounding)), T.pcOf(rootName), `${label}: bass is not the root`);
}
for (const c of T.OPEN_CHORDS) checkShape(c.root, c.chord, c.frets, `open ${c.root}${T.chordById(c.chord).symbol}`);
for (const root of T.ROOTS) for (const q of ['major', 'minor']) {
  const shapes = T.cagedShapes(root, q);
  eq(shapes.map(s => s.shape).join('').length, 5);
  for (const s of shapes) checkShape(root, q, s.frets, `CAGED ${s.shape} ${root} ${q}`);
  // The order up the neck is a rotation of C-A-G-E-D.
  const order = shapes.map(s => s.shape).join('');
  ok('CAGEDCAGED'.includes(order), `${root} ${q} order ${order}`);
}
// Each CAGED shape shares at least one place with the next one up the neck, also across fret 12.
for (const root of T.ROOTS) for (const q of ['major', 'minor']) {
  const shapes = T.cagedShapes(root, q);
  const next = shapes.map((s, i) => i < 4 ? shapes[i + 1] : Object.assign({}, shapes[0], { frets: shapes[0].frets.map(f => f === null ? null : f + 12) }));
  shapes.forEach((s, i) => ok(T.sharedPlaces(s, next[i]).length > 0, `${root} ${q}: ${s.shape} and ${next[i].shape} share no note`));
  const map = T.cagedMap(root, q, 24);
  ok(map.every(s => s.low >= 0 && s.high <= 24), `${root} ${q}: map leaves the neck`);
  ok(map.length >= 8, `${root} ${q}: only ${map.length} shapes on 24 frets`);
}
eq(T.cagedMap('C', 'major', 15).map(s => s.shape).join(''), 'CAGEDC');

// Movable shapes and the full shape list of every chord on every root.
for (const root of T.ROOTS) for (const chord of T.CHORDS) {
  for (const shape of T.chordShapes(root, chord.id)) {
    ok(shape.low >= 0, `${root}${chord.symbol} ${shape.name} below the nut`);
    ok(shape.high - shape.low <= 4 || shape.id.startsWith('caged') || shape.id === 'open', `${root}${chord.symbol} ${shape.name} spans ${shape.low}-${shape.high}`);
    checkShape(root, chord.id, shape.frets, `${root}${chord.symbol} ${shape.name}`);
  }
}
eq(T.chordShapes('C', 'major').map(s => s.id), ['caged-C', 'caged-A', 'caged-G', 'caged-E', 'caged-D']);
eq(T.chordShapes('C', 'maj7').map(s => s.id)[0], 'open');

// Chords of a scale and parent keys of modes.
eq(T.scaleChords('D', T.scaleById('dorian')).map(c => c.name), ['Dm', 'Em', 'F', 'G', 'Am', 'B°', 'C']);
eq(T.scaleChords('A', T.scaleById('harmonic-minor')).map(c => c.name), ['Am', 'B°', 'C+', 'Dm', 'E', 'F', 'G♯°']);
eq(T.scaleChords('C', T.scaleById('major'), true).map(c => c.name), ['Cmaj7', 'Dm7', 'Em7', 'Fmaj7', 'G7', 'Am7', 'Bm7♭5']);
eq(T.parentMajor('D', 'dorian'), 'C');
eq(T.parentMajor('F♯', 'minor'), 'A');
eq(T.parentMajor('B♭', 'lydian'), 'F');
eq(T.parentMajor('E', 'phrygian'), 'C');

// Triad voicings: three inversions, chord tones only, the right bass.
for (const root of T.ROOTS) for (const q of ['major', 'minor', 'dim', 'aug']) for (const set of T.TRIAD_SETS) {
  const v = T.triadVoicings(root, q, set.id);
  eq(v.length, 3);
  v.forEach((list, inversion) => {
    ok(list.length > 0, `${root} ${q} ${set.id} inversion ${inversion} has no shape`);
    for (const shape of list) {
      const midis = shape.frets.map((f, i) => T.STANDARD[shape.strings[i]] + f);
      ok(midis[0] < midis[1] && midis[1] < midis[2], 'close voicing ascends');
      const tones = T.tonesOn(root, T.chordById(q));
      eq(T.mod(midis[0]), tones[[0, 1, 2][inversion]].pc, `${root} ${q} ${set.id} bass`);
    }
  });
}

// Scale positions: pentatonic gives 5 boxes, major gives 7 three-note-per-string positions, all notes in the scale.
for (const root of T.ROOTS) {
  for (const [id, count, per] of [['minor-pentatonic', 5, 2], ['major-pentatonic', 5, 2], ['major', 7, 3], ['minor', 7, 3]]) {
    const scale = T.scaleById(id);
    const pos = T.positions(root, scale);
    eq(pos.length, count, `${root} ${id} positions`);
    const pcs = new Set(T.tonesOn(root, scale).map(t => t.pc));
    for (const p of pos) {
      eq(p.notes.length, 6 * per);
      for (const n of p.notes) ok(pcs.has(T.mod(n.midi)), `${root} ${id} position ${p.index}`);
      ok(p.high - p.low <= (per === 2 ? 4 : 6), `${root} ${id} position ${p.index} spans ${p.low}-${p.high}`);
    }
  }
}

// Every position number shows with 12 or 15 frets. A position that does not fit is cut, with at least 4 notes.
for (const maxFret of [12, 15]) for (const root of T.ROOTS) for (const id of ['major', 'minor', 'dorian', 'minor-pentatonic', 'major-pentatonic']) {
  const scale = T.scaleById(id), pos = T.positions(root, scale, T.STANDARD, maxFret);
  eq(pos.map(p => p.index).sort((a, b) => a - b).join(), scale.toneList.map((_, i) => i + 1).join(), `${root} ${id} with ${maxFret} frets`);
  for (const p of pos) ok(p.notes.length >= 4 && p.notes.every(n => n.fret >= 0 && n.fret <= maxFret), `${root} ${id} position ${p.index} fits`);
  if (scale.toneList.length === 7) eq(T.boxes(root, scale, T.STANDARD, maxFret).length, 5, `${root} ${id} boxes with ${maxFret} frets`);
}

// Tunings: the standard family (a capo, half step down, drop D) gets the standard shapes moved to it,
// and every fretted note is a chord tone. Other tunings get no shapes and no CAGED map.
{
  const family = [T.STANDARD, T.TUNINGS[1].midi, T.TUNINGS[2].midi, T.STANDARD.map(m => m + 2), T.TUNINGS[1].midi.map(m => m + 3)];
  for (const tuning of family) {
    ok(T.standardShift(tuning) !== null, `${tuning} is in the standard family`);
    for (const root of T.ROOTS) for (const chord of T.CHORDS) {
      const pcs = T.tonesOn(root, chord).map(t => t.pc);
      const shapes = T.chordShapes(root, chord.id, tuning);
      if (T.CAGED[chord.id]) eq(shapes.filter(s => s.id.startsWith('caged-')).length, 5, `${root} ${chord.id} has five CAGED shapes in ${tuning}`);
      const check = (frets, what) => ok(frets.every((f, i) => f === null || (f >= 0 && pcs.includes(T.mod(tuning[i] + f)))), `${root} ${chord.id} ${what} in ${tuning}`);
      for (const s of shapes) check(s.frets, s.id);
      if (T.CAGED[chord.id]) for (const s of T.cagedMap(root, chord.id, 15, tuning)) check(s.frets, 'CAGED map ' + s.shape);
    }
  }
  for (const t of T.TUNINGS.filter(t => ['dadgad', 'open-g', 'open-d'].includes(t.id))) {
    eq(T.standardShift(t.midi), null);
    eq(T.cagedMap('C', 'major', 15, t.midi).length, 0, `${t.id} has no CAGED map`);
  }
}

// Vertical boxes: 5 for every seven-note scale, 4 or 5 frets each, 1 to 4 notes on each string, all in the scale.
// Four notes on a string come from scales with two half steps close together, such as phrygian dominant.
for (const root of T.ROOTS) for (const scale of T.SCALES.filter(s => s.toneList.length === 7)) {
  const list = T.boxes(root, scale);
  eq(list.length, 5, `${root} ${scale.id} boxes`);
  const pcs = new Set(T.tonesOn(root, scale).map(t => t.pc));
  for (const b of list) {
    ok(b.high - b.low <= 4, `${root} ${scale.id} box ${b.index} spans ${b.low}-${b.high}`);
    for (const n of b.notes) ok(pcs.has(T.mod(n.midi)), `${root} ${scale.id} box ${b.index} note`);
    for (let s = 0; s < 6; s++) {
      const n = b.notes.filter(x => x.string === s).length;
      ok(n >= 1 && n <= 4, `${root} ${scale.id} box ${b.index} has ${n} notes on string ${s}`);
    }
  }
}
// Every box is one run of the scale (or chord) from its lowest note to its highest: no note missing, none twice.
// C minor box 5 needs the ♭6 one fret above the box on the B string (frets 5-9), as in the A-shape major box.
for (const maxFret of [24, 15, 12]) for (const root of T.ROOTS) {
  const lists = T.SCALES.filter(s => s.toneList.length === 7 || ['blues', 'major-blues'].includes(s.id)).map(s => [s.id, s.toneList, T.boxes(root, s, T.STANDARD, maxFret)])
    .concat(T.CHORDS.map(c => ['arpeggio ' + c.id, c.toneList, T.arpeggioBoxes(root, c.id, T.STANDARD, maxFret)]));
  for (const [what, tones, list] of lists) {
    const pcs = new Set(tones.map(t => T.mod(T.pcOf(root) + t.semi)));
    for (const b of list) {
      const m = b.notes.map(n => n.midi).sort((x, y) => x - y);
      ok(m.every((x, i) => !i || x !== m[i - 1]), `${root} ${what} box ${b.index} has a note twice`);
      ok(b.high - b.low <= 4, `${root} ${what} box ${b.index} spans ${b.low}-${b.high}`);
      if (b.partial) continue;
      for (let x = m[0]; x <= m[m.length - 1]; x++) ok(!pcs.has(T.mod(x)) || m.includes(x), `${root} ${what} box ${b.index} misses ${x} with ${maxFret} frets`);
    }
  }
}
{
  const c5 = T.boxes('C', T.scaleById('minor')).find(b => b.index === 5);
  eq(`${c5.low}-${c5.high}`, '5-9');
  ok(c5.notes.some(n => n.string === 4 && n.fret === 9 && n.label === '♭6'), 'C minor box 5 has the ♭6 on the B string');
}
// Other tunings: the boxes still come out, each with notes, and every note in the scale.
for (const t of T.TUNINGS) for (const root of ['C', 'E', 'F♯', 'B♭']) for (const id of ['major', 'minor', 'blues', 'harmonic-minor']) {
  const scale = T.scaleById(id), pcs = new Set(T.tonesOn(root, scale).map(x => x.pc));
  const list = T.boxes(root, scale, t.midi, 15);
  ok(list.length > 0 && list.every(b => b.notes.length && b.notes.every(n => pcs.has(T.mod(n.midi)) && n.fret >= 0 && n.fret <= 15)), `${root} ${id} boxes in ${t.id}`);
  ok(T.arpeggioBoxes(root, 'maj7', t.midi, 15).every(b => b.notes.length), `${root} maj7 arpeggios in ${t.id}`);
}
// G major box 1 is the usual shape around the E-shape G chord: frets 2 to 5.
const g1 = T.boxes('G', T.scaleById('major')).find(b => b.index === 1);
eq(`${g1.low}-${g1.high}`, '2-5');
eq(g1.notes.map(n => `${n.string}/${n.fret}`).join(' '), '0/2 0/3 0/5 1/2 1/3 1/5 2/2 2/4 2/5 3/2 3/4 3/5 4/3 4/5 5/2 5/3 5/5');
eq(T.boxes('A', T.scaleById('minor-pentatonic')).length, 5, 'a pentatonic scale is its own boxes');

// The chords of every key fill one block on the circle: three major chords side by side, and four minor-ring cells
// (three minor chords, then the diminished chord in the cell with its root, one step clockwise), spelled as in the key.
for (const k of T.CIRCLE.flatMap(k => [k, k.alt].filter(Boolean))) {
  for (const mode of ['major', 'minor']) {
    const key = mode === 'major' ? k.major : k.minor;
    const home = T.CIRCLE.findIndex(e => e === k || e.alt === k);
    const cells = T.keyCells(key, mode);
    const names = T.diatonic(key, mode).map(c => c.name);
    eq(cells.map(c => c.name), names, `${key} ${mode} names`);
    eq(cells.filter(c => c.ring === 'major').length, 3, `${key} ${mode} majors`);
    eq(cells.filter(c => c.ring === 'minor').length, 4, `${key} ${mode} minor ring`);
    const dim = cells.filter(c => c.chord.id === 'dim');
    eq(dim.map(c => [c.ring, T.mod(c.pos - home)]), [['minor', 2]], `${key} ${mode} diminished`);
    eq(cells.filter(c => c.ring === 'major').map(c => T.mod(c.pos - home + 1)).sort(), [0, 1, 2], `${key} ${mode} major block`);
    eq(cells.filter(c => c.ring === 'minor' && c.chord.id !== 'dim').map(c => T.mod(c.pos - home + 1)).sort(), [0, 1, 2], `${key} ${mode} minor block`);
    // The diminished cell is the one of the minor key with the same root.
    for (const c of dim) eq(T.pcOf(T.CIRCLE[c.pos].minor), c.pc, `${key} ${mode} diminished root`);
    const tonic = cells[0];
    eq([tonic.ring, tonic.pos], [mode, home], `${key} ${mode} tonic cell`);
  }
}
eq(T.keyCells('G♭').map(c => c.name), ['G♭', 'A♭m', 'B♭m', 'C♭', 'D♭', 'E♭m', 'F°']);
eq(T.keyCells('A', 'minor').map(c => c.roman), ['i', 'ii°', '♭III', 'iv', 'v', '♭VI', '♭VII']);

// Reverse lookup: notes to chord names. The root in the bass comes first.
const pcs = names => names.split(' ').map(T.pcOf);
const chordNames = (names, n = 0) => T.chordsFrom(pcs(names), pcs(names)[0], n).map(c => c.name);
eq(chordNames('C E G'), ['C']);
eq(chordNames('E G C'), ['C/E']);
eq(chordNames('G C E'), ['C/G']);
eq(T.chordsFrom(pcs('E G C'), T.pcOf('E'))[0].inversion, 1);
// The same four notes are two chords: the bass decides which comes first.
eq(chordNames('A C E G'), ['Am7', 'C6/A']);
eq(chordNames('C E G A'), ['C6', 'Am7/C']);
eq(chordNames('C D G'), ['Csus2', 'Gsus4/C']);
eq(chordNames('G C D'), ['Gsus4', 'Csus2/G']);
eq(chordNames('A C E♭ G'), ['Am7♭5', 'Cm6/A']);
eq(chordNames('C E♭ G A'), ['Cm6', 'Am7♭5/C']);
// Symmetric chords have a name on every note.
eq(chordNames('C E♭ F♯ A').length, 4);
eq(chordNames('C E♭ F♯ A')[0], 'C°7');
eq(chordNames('C E A♭').length, 3);
eq(chordNames('C E A♭')[0], 'C+');
eq(chordNames('C G'), ['C5']);
eq(chordNames('E♭ G B♭ D'), ['E♭maj7']);
eq(chordNames('C C♯ D'), []);
// One note short of a chord.
ok(chordNames('C E', 1).includes('C'), 'C and E are part of C');
eq(T.chordsFrom(pcs('C E'), 0, 1).find(c => c.name === 'C').missing, ['G']);
// Every chord of the list is found again from its own notes, on every root.
for (const root of T.PC_PLAIN) for (const chord of T.CHORDS) {
  const tones = T.tonesOn(root, chord).map(t => t.pc);
  ok(T.chordsFrom(tones, tones[0]).some(c => c.root === root && c.chord.id === chord.id && !c.inversion), `${root} ${chord.id} is found from its notes`);
}
// Notes to scales. A scale that starts on the lowest note comes first.
const scaleNames = names => T.scalesWith(pcs(names), pcs(names)[0]).map(s => `${s.root} ${s.scale.id}`);
eq(scaleNames('C D E F G A B')[0], 'C major');
eq(scaleNames('D E F G A B C')[0], 'D dorian');
eq(scaleNames('A C D E G')[0], 'A minor-pentatonic');
ok(scaleNames('A C D E G').includes('C major-pentatonic'), 'A minor pentatonic has the notes of C major pentatonic');
ok(T.scalesWith(pcs('A C D E G'), 9)[0].exact, 'five notes are the whole pentatonic scale');
ok(!scaleNames('C E G').some(n => n.endsWith('chromatic')), 'the chromatic scale is not an answer');
for (const s of T.scalesWith(pcs('C E♭ G♭ A'), 0)) ok(pcs('C E♭ G♭ A').every(pc => T.tonesOn(s.root, s.scale).some(t => t.pc === pc)), `${s.root} ${s.scale.id} holds the notes`);

// The scale around a chord holds every note of the chord, on every root.
for (const [quality, scaleId] of Object.entries(T.CHORD_SCALE)) for (const root of T.ROOTS) {
  const scale = T.tonesOn(root, T.scaleById(scaleId)).map(t => t.pc);
  ok(T.tonesOn(root, T.chordById(quality)).every(t => scale.includes(t.pc)), `${root} ${quality} is inside ${scaleId}`);
}

// Slash chords: the bass note is the lowest, and every other note is a chord tone.
for (const r of T.ROOTS) for (const c of T.CHORDS) for (const b of T.PC_PLAIN) {
  if (T.pcOf(b) === T.pcOf(r)) continue;
  const pcs = T.tonesOn(r, c).map(t => t.pc);
  for (const s of T.slashShapes(r, c.id, b)) {
    const midis = s.frets.map((f, i) => f === null ? null : T.STANDARD[i] + f).filter(m => m !== null);
    eq(T.mod(Math.min(...midis)), T.pcOf(b), `${r}${c.symbol}/${b} ${s.frets} has ${b} in the bass`);
    ok(midis.every(m => pcs.includes(T.mod(m)) || T.mod(m) === T.pcOf(b)), `${r}${c.symbol}/${b} ${s.frets} notes`);
  }
}
// Drop voicings: the four chord tones, one on each string, rising.
for (const c of T.CHORDS.filter(c => c.toneList.length === 4)) for (const kind of ['drop2', 'drop3']) for (const set of T.DROP_SETS[kind]) {
  const lists = T.dropVoicings('C', c.id, kind, set.id);
  if (c.toneList.some(t => t.semi >= 12)) { eq(lists.length, 0, `${c.id} has no close voicing`); continue; }
  for (const list of lists) for (const v of list) {
    const m = v.frets.map((f, i) => T.STANDARD[v.strings[i]] + f), pcs = T.tonesOn('C', c).map(t => t.pc);
    ok(m.every((x, i) => !i || x > m[i - 1]) && new Set(m.map(x => T.mod(x))).size === 4 && m.every(x => pcs.includes(T.mod(x))), `C${c.symbol} ${kind} ${set.id} ${v.frets}`);
  }
}
eq(T.dropVoicings('C', 'maj7', 'drop2', '5432')[0][0].frets.join(), '3,5,4,5', 'Cmaj7 drop 2 on strings 5 to 2');
// Finger numbers are 1 to 4, and the open chords get the usual fingers.
for (const r of T.ROOTS) for (const c of T.CHORDS) for (const s of T.chordShapes(r, c.id)) ok(T.fingers(s.frets).every(f => f === null || (f >= 1 && f <= 4)), `${r}${c.symbol} fingers`);
eq(T.fingers([null, 3, 2, 0, 1, 0]).join(), ',3,2,,1,', 'open C');
eq(T.fingers([1, 3, 3, 2, 1, 1]).join(), '1,3,4,2,1,1', 'F barre');
eq(T.fingers([null, null, 0, 2, 3, 2]).join(), ',,,1,3,2', 'open D');

// Sequences on a position: thirds step two notes, groups go two up and one back, and each runs up then down.
{
  const box = T.boxes('A', T.scaleById('minor-pentatonic')).find(b => b.index === 1);
  const names = groups => groups.map(g => g.map(n => T.PC_PLAIN[T.mod(n.midi)]).join('')).join(' ');
  eq(names(T.sequence(box.notes, 'thirds')).split(' ').slice(0, 3).join(' '), 'AD CE DG', 'thirds of A minor pentatonic box 1');
  eq(names(T.sequence(box.notes, 'threes')).split(' ').slice(0, 2).join(' '), 'ACD CDE', 'groups of 3');
  eq(names(T.sequence(box.notes, 'fours')).split(' ')[0], 'ACDE', 'groups of 4');
  for (const id of ['thirds', 'threes', 'fours', 'updown']) {
    const g = T.sequence(box.notes, id), flat = g.flat();
    ok(flat.every(n => box.notes.includes(n)), `${id} uses the notes of the box`);
    eq(g[0][0].midi, Math.min(...box.notes.map(n => n.midi)), `${id} starts on the lowest note`);
  }
  eq(T.sequence(box.notes, 'updown').flat().length, box.notes.length * 2 - 1, 'up and down');
}

// The key of a list of chords: the tonic first wins a tie of relative keys, a blues reads as a blues,
// and every chord gets a numeral.
{
  const C = (r, id) => ({ root: r, chord: T.chordById(id) });
  const top = list => { const k = T.keyOf(list)[0]; return `${k.key} ${k.mode} ${k.numerals.join(' ')}`; };
  eq(top([C('A', 'minor'), C('F', 'major'), C('C', 'major'), C('G', 'major')]), 'A minor i ♭VI ♭III ♭VII');
  eq(top([C('C', 'major'), C('G', 'major'), C('A', 'minor'), C('F', 'major')]), 'C major I V vi IV');
  eq(top([C('D', 'm7'), C('G', '7'), C('C', 'maj7')]), 'C major ii7 V7 Imaj7');
  eq(top([C('A', '7'), C('D', '7'), C('E', '7')]), 'A blues I7 IV7 V7');
  eq(top([C('A', 'minor'), C('D', 'minor'), C('E', 'major'), C('A', 'minor')]), 'A minor i iv V i');
  eq(top([C('G', 'major'), C('C', 'add9'), C('D', 'sus4')]), 'G major I IV V');
  eq(T.keyOf([C('A', 'minor'), C('F', 'major'), C('C', 'major'), C('G', 'major')])[1].key, 'C', 'the relative major comes next');
  // The mode over each chord of a key has only the notes of the key.
  const modeIn = (r, id, key, mode) => { const s = T.modeInKey(r, T.chordById(id), key, mode); return s ? s.id : null; };
  eq(['A minor', 'F major', 'C major', 'G major', 'D minor', 'E minor', 'B dim'].map(x => modeIn(...x.split(' '), 'A', 'minor')).join(' '),
    'minor lydian major mixolydian dorian phrygian locrian', 'modes over the chords of A minor');
  eq(['C maj7', 'D m7', 'G 7', 'B m7b5'].map(x => modeIn(...x.split(' '), 'C', 'major')).join(' '), 'major dorian mixolydian locrian', 'modes over the seventh chords of C major');
  eq(modeIn('E', 'major', 'A', 'minor'), null, 'E major is outside A minor');
  eq(modeIn('B♭', 'major', 'F', 'major'), 'lydian', 'B♭ in F major is Lydian');
  for (const k of T.ROOTS) for (const mode of ['major', 'minor']) {
    const keyPc = T.pcOf(k), scale = T.scaleById(mode);
    for (const t of scale.toneList) {
      const rootPc = T.mod(keyPc + t.semi);
      for (const c of [T.chordById('major'), T.chordById('minor'), T.chordById('dim')]) {
        const s = T.modeInKey(T.PC_PLAIN[rootPc], c, k, mode);
        if (!s) continue;
        const keyNotes = scale.toneList.map(x => T.mod(keyPc + x.semi)).sort((a, b) => a - b).join();
        ok(s.toneList.map(x => T.mod(rootPc + x.semi)).sort((a, b) => a - b).join() === keyNotes, `${T.PC_PLAIN[rootPc]} ${s.id} has the notes of ${k} ${mode}`);
      }
    }
  }
  eq(T.keyOf([C('G', 'major'), C('C', 'add9'), C('D', 'sus4')])[0].fits.map(f => f.name).join(' '), 'Am Bm Em F♯°', 'chords that fit');
  for (const r of T.ROOTS) for (const c of T.CHORDS) { const k = T.keyOf([C(r, c.id)]); ok(k.length >= 12 && k[0].numerals.length === 1, `key of ${r}${c.symbol}`); }
}

// The note guess of the player: one note with its overtones is that note alone, and a chord gives its notes.
{
  const rate = 22050, n = 16384;
  const tone = (buf, midi) => { const f = 440 * Math.pow(2, (midi - 69) / 12); for (let i = 0; i < n; i++) { let v = 0; [1, 0.7, 0.5, 0.35, 0.25, 0.18].forEach((a, k) => { v += a * Math.sin(2 * Math.PI * f * (k + 1) * i / rate + k); }); buf[i] += 0.3 * v * Math.exp(-i / rate * 1.5); } };
  const heard = midis => { const b = new Float32Array(n); midis.forEach(m => tone(b, m)); return T.notesAt(b, rate); };
  eq(heard([48]).map(x => x.midi), [48], 'C3 with its overtones is C alone');
  eq(heard([40]).map(x => x.midi), [40], 'low E alone');
  eq(heard([48, 52, 55, 60]).map(x => x.pc).sort((a, b) => a - b), [0, 4, 7], 'C major gives C E G');
  eq(T.chordsFrom(heard([45, 52, 57, 60, 64]).map(x => x.pc), 9)[0].name, 'Am', 'open A minor reads as Am');
  eq(T.notesAt(new Float32Array(n), rate), [], 'silence has no notes');
  // Pure tones of A C♯ E: a lower A would collect their sound as its overtones, but it has no fundamental.
  const pure = new Float32Array(n);
  for (const f of [220, 277.18, 329.63]) for (let i = 0; i < n; i++) pure[i] += 0.3 * Math.sin(2 * Math.PI * f * i / rate);
  eq(T.notesAt(pure, rate).map(x => x.pc).sort((a, b) => a - b), [1, 4, 9], 'pure A C♯ E');
}

// The tuner hears the pitch of a plucked string: a tone with overtones, at 48 and 44.1 kHz, within 3 cents.
for (const rate of [48000, 44100]) for (const hz of [82.41, 110, 146.83, 196, 246.94, 329.63, 440, 87.3, 123.47]) {
  const buf = new Float32Array(4096);
  for (let i = 0; i < buf.length; i++) { const t = i / rate; buf[i] = 0.5 * Math.sin(2 * Math.PI * hz * t) + 0.3 * Math.sin(4 * Math.PI * hz * t + 1) + 0.15 * Math.sin(6 * Math.PI * hz * t + 2); }
  const got = T.pitchOf(buf, rate);
  ok(got && Math.abs(1200 * Math.log2(got / hz)) < 3, `pitch of ${hz} Hz at ${rate} read as ${got && got.toFixed(2)}`);
}
eq(T.pitchOf(new Float32Array(4096), 48000), null, 'silence has no pitch');
// A note counts by how clear it is, not by how loud: a quiet string reads, and noise does not.
{
  let seed = 4;
  const rnd = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; }, noise = () => Math.sqrt(-2 * Math.log(rnd() + 1e-12)) * Math.cos(2 * Math.PI * rnd());
  // A string with five overtones at a loudness (root mean square), in the noise of a room.
  const string = (hz, level, room) => { const x = new Float32Array(4096); let sq = 0; for (let i = 0; i < x.length; i++) { for (let k = 1; k <= 6; k++) x[i] += Math.sin(2 * Math.PI * hz * k * i / 48000) / k; sq += x[i] * x[i]; } const g = level / Math.sqrt(sq / x.length); return x.map(v => v * g + noise() * room); };
  for (const hz of [82.41, 110, 196, 329.63]) {
    const got = T.pitchOf(string(hz, 0.002, 0.0005), 48000);
    ok(got && Math.abs(1200 * Math.log2(got / hz)) < 20, `a quiet string at ${hz} Hz reads as ${got && got.toFixed(1)} Hz`);
  }
  for (const level of [0.001, 0.01, 0.1]) eq(T.pitchOf(string(110, 0, level), 48000), null, `noise at ${level} is no note`);
  eq(T.pitchOf(string(110, 0.0002, 0), 48000), null, 'a sound under the noise of a microphone is no note');
}

// Fingers of a scale position
{
  const row = (map, notes) => [0, 1, 2, 3, 4, 5].map(s => notes.filter(n => n.string === s).sort((a, b) => a.fret - b.fret).map(n => map.get(`${n.string}:${n.fret}`) || 0).join('')).join(' ');
  const box = (root, id, low) => T.boxes(root, T.scaleById(id), T.STANDARD, 15).find(p => p.low === low);
  let p = box('A', 'minor-pentatonic', 5);
  eq(row(T.scaleFingers(p.notes), p.notes), '14 13 13 13 14 14', 'A minor pentatonic, frets 5 to 8: one finger for each fret');
  p = box('A', 'minor-pentatonic', 0);
  eq(row(T.scaleFingers(p.notes), p.notes), '03 03 02 02 13 03', 'open position: the finger has the number of the fret, an open string has none');
  p = box('A', 'blues', 5);
  eq(row(T.scaleFingers(p.notes), p.notes), '14 123 13 134 14 14', 'A blues, frets 5 to 8');
  // Three notes on a string: 1 and 4 at the ends, the middle finger by the gap.
  const nps = [{ string: 0, fret: 3 }, { string: 0, fret: 5 }, { string: 0, fret: 7 }, { string: 1, fret: 3 }, { string: 1, fret: 5 }, { string: 1, fret: 7 }, { string: 2, fret: 4 }, { string: 2, fret: 5 }, { string: 2, fret: 7 }, { string: 3, fret: 4 }, { string: 3, fret: 6 }, { string: 3, fret: 7 }];
  eq(row(T.scaleFingers(nps, true), nps), '124 124 124 134  ', 'three notes on a string');
  // Every box of every scale: a finger for each fretted note, 1 to 4, never the same finger twice on one string, or no numbers at all.
  let sure = 0, unsure = 0;
  for (const sc of T.SCALES) for (const r of T.ROOTS) for (const three of [false, true]) {
    if (three && sc.toneList.length !== 7) continue;
    for (const pos of (three ? T.positions : T.boxes)(r, sc, T.STANDARD, 15)) {
      const map = T.scaleFingers(pos.notes, three);
      if (!map) { unsure++; continue; }
      sure++;
      for (const n of pos.notes) {
        const f = map.get(`${n.string}:${n.fret}`);
        if (n.fret === 0) ok(f === undefined, 'an open string has no finger'); else ok(f >= 1 && f <= 4, `${r} ${sc.id} position ${pos.index}: finger ${f} at fret ${n.fret}`);
      }
      for (let s = 0; s < 6; s++) { const used = pos.notes.filter(n => n.string === s && n.fret > 0).map(n => map.get(`${n.string}:${n.fret}`)); eq(new Set(used).size, used.length, `${r} ${sc.id} position ${pos.index}: one finger for each note of string ${s}`); }
    }
  }
  ok(sure > unsure * 3, `most positions have fingers (${sure} with, ${unsure} without)`);
}

// The chord guess along a song: the pitch classes of a stretch of sound, and the triad that fits them best.
{
  const rate = 22050, tone = (midis, extra = []) => { const x = new Float32Array(8192); for (let i = 0; i < x.length; i++) { let v = 0; for (const m of midis) for (let k = 1; k <= 3; k++) v += Math.sin(2 * Math.PI * 440 * Math.pow(2, (m - 69) / 12) * k * i / rate) / (k * k); for (const [m, amp] of extra) v += amp * Math.sin(2 * Math.PI * 440 * Math.pow(2, (m - 69) / 12) * i / rate); x[i] = v * 0.1; } return x; };
  const guess = x => { const c = T.triadFrom(T.chroma(x, rate)); return c && T.PC_PLAIN[c.root] + (c.minor ? 'm' : ''); };
  assert.strictEqual(guess(tone([40, 47, 52, 56, 59, 64])), 'E', 'an open E chord reads as E'); checks++;
  assert.strictEqual(guess(tone([45, 52, 57, 60, 64])), 'Am', 'an open A minor chord reads as Am'); checks++;
  assert.strictEqual(guess(tone([43, 47, 50, 55, 59, 67], [[31, 3]])), 'G', 'a loud bass note under a G chord still reads as G'); checks++;
  assert.strictEqual(T.triadFrom(T.chroma(new Float32Array(8192), rate)), null, 'silence has no chord'); checks++;
}

// The reading of a song: how far it is from 440, its chords along the time, its key and its note names.
{
  const rate = 22050;
  // Some seconds of chords, each chord for a time, moved off pitch by some cents.
  const song = (chords, each, cents = 0) => {
    const x = new Float32Array(Math.floor(rate * each * chords.length));
    chords.forEach((midis, c) => { for (const m of midis) for (let k = 1; k <= 3; k++) { const f = 440 * Math.pow(2, (m - 69 + cents / 100) / 12) * k; for (let i = Math.floor(c * each * rate), end = Math.floor((c + 1) * each * rate); i < end; i++) x[i] += Math.sin(2 * Math.PI * f * i / rate) / k; } });
    return x;
  };
  const C = [48, 52, 55, 60, 64], G = [43, 47, 50, 55, 59, 67], Am = [45, 52, 57, 60, 64], F = [41, 48, 53, 57, 60, 65], E = [40, 47, 52, 56, 59, 64], A = [45, 52, 57, 61, 64], B = [47, 54, 59, 63, 66];
  const read = (x, tune = 0) => {
    const r = rate / Math.pow(2, tune / 12), steps = Math.floor(x.length / rate / 0.25), chromas = [], sum = new Float64Array(12);
    for (let i = 0; i < steps; i++) { const c = T.chroma(x.subarray(Math.floor(i * 0.25 * rate), Math.floor(i * 0.25 * rate) + 8192), r); chromas.push(c); for (let k = 0; k < 12; k++) sum[k] += c[k]; }
    return { chords: T.chordsAlong(chromas, 0.25), key: T.keyFromChroma(sum) };
  };
  const names = chords => chords.map(c => T.PC_PLAIN[c.root] + (c.minor ? 'm' : '')).join(' ');
  for (const cents of [-40, -15, 0, 30]) {
    const found = T.tuning(song([C, G, Am, F], 2, cents), rate);
    ok(Math.abs(found.tune * 100 - cents) <= 3, `a song ${cents} cents off reads as ${Math.round(found.tune * 100)} cents`);
    ok(found.sure > 0.5, `the measure of ${cents} cents is sure`);
  }
  let seed = 9;
  const noise = new Float32Array(rate * 10).map(() => { seed = (seed * 16807) % 2147483647; return seed / 2147483647 - 0.5; });
  ok(T.tuning(noise, rate).sure < 0.08, 'noise gives no sure measure');
  eq(T.tuning(new Float32Array(rate * 3), rate), { tune: 0, sure: 0 }, 'silence has no measure');
  const plain = read(song([C, G, Am, F], 2));
  eq(names(plain.chords), 'C G Am F', 'four chords read in their order');
  ok(plain.chords.every((c, i) => Math.abs(c.t - i * 2) <= 0.5), 'each chord starts near its time');
  eq(plain.key, { root: 0, minor: false }, 'C G Am F stands in C major');
  // 40 cents sharp: without the correction the chords read wrong, with it they read right.
  const sharp = song([C, G, Am, F], 2, 40);
  eq(names(read(sharp, T.tuning(sharp, rate).tune).chords), 'C G Am F', 'a song 40 cents sharp reads right with the correction');
  ok(names(read(sharp).chords) !== 'C G Am F', 'and wrong without it');
  eq(read(song([E, A, B, E], 2)).key, { root: 4, minor: false }, 'E A B E stands in E major');
  // A chord that flips its third is one chord.
  const flip = [0, 0, 0, 1, 1, 0, 0, 0].map(m => { const c = new Float64Array(12); c[4] = 1; c[11] = 1; c[m ? 7 : 8] = 1; return c; });
  eq(names(T.chordsAlong(flip, 0.25)), 'E', 'E with a short E minor in it is E');
  eq(T.chordsAlong([null, null, null], 0.25), [], 'quiet steps have no chords');
  eq(T.namesIn({ root: 4, minor: false })[8], 'G♯', 'E major writes G♯');
  eq(T.namesIn({ root: 3, minor: false })[8], 'A♭', 'E♭ major writes A♭');
  eq(T.namesIn({ root: 1, minor: true })[8], 'G♯', 'C♯ minor writes G♯, as E major does');
  eq(T.namesIn({ root: 7, minor: true })[10], 'B♭', 'G minor writes B♭');
  eq(T.namesIn(null), T.PC_PLAIN, 'no key: the common names');
  eq(T.plainShare([{ t: 0, end: 3, root: 9 }, { t: 3, end: 4, root: 8 }]), 0.75, 'three of four seconds stand on plain notes');
  eq(T.plainShare([]), 0, 'no chords, no share');
}

// Chords from a typed line
{
  const read = text => T.parseChords(text).chords.map(c => T.chordName(c.root, c.chord)).join(' ');
  eq(read('Dm7 G7 Cmaj7'), 'Dm7 G7 Cmaj7');
  eq(read('C | Am | F | G'), 'C Am F G', 'bar lines are no chords');
  eq(read('C-G-Am-F'), 'C G Am F', 'dashes between chords');
  eq(read('f#m7b5, b7, em'), 'F♯m7♭5 B7 Em', 'small letters, # and b');
  eq(read('Bb Eb bb7 bbm'), 'B♭ E♭ B♭7 B♭m', 'a b after the root is a flat');
  eq(read('CM7 Cmin7 C-7 CΔ Cø Co7 C+ Csus C5'), 'Cmaj7 Cm7 Cm7 Cmaj7 Cm7♭5 C°7 C+ Csus4 C5', 'other ways to write a chord');
  eq(read('C/E Am7/G D6/9'), 'C Am7 D6/9', 'a slash bass is left out, 6/9 stays');
  eq(read('Am(maj7) C7#9 C7b9 Cadd9 C13'), 'Am(maj7) C7♯9 C7♭9 Cadd9 C13');
  eq(read('|: A7 x4 D7 x2 N.C. :|'), 'A7 D7', 'repeat signs need no remark');
  eq(T.parseChords('C hello Gxyz Am').unread, ['hello', 'Gxyz'], 'words that are no chord come back');
  eq(read('E# Cb'), 'F B', 'a rare root takes its plain name');
  for (const r of T.ROOTS) for (const c of T.CHORDS) eq(read(T.chordName(r, c)), T.chordName(r, c), `${T.chordName(r, c)} reads as written`);
}

// A scale in thirds and sixths along two strings
{
  const major = T.scaleById('major');
  const thirds = T.pairs('C', major, 'thirds', 3, T.STANDARD, 12);
  // C major on the G string from the open G: G-B, A-C, B-D, C-E, D-F, E-G, F-A, G-B.
  eq(thirds.map(p => `${p.low.fret}:${p.high.fret}`), ['0:0', '2:1', '4:3', '5:5', '7:6', '9:8', '10:10', '12:12'], 'thirds of C major on strings G and B');
  eq(thirds.map(p => p.semis), [4, 3, 3, 4, 3, 3, 4, 4], 'major and minor thirds in the order of the key');
  const sixths = T.pairs('C', major, 'sixths', 3, T.STANDARD, 12);
  ok(sixths.every(p => p.high.string === 5 && [8, 9].includes(p.semis) && Math.abs(p.high.fret - p.low.fret) <= 1), 'sixths on strings G and e stay within one fret');
  for (const r of T.ROOTS) for (const id of ['major', 'minor', 'dorian', 'harmonic-minor']) for (const kind of ['thirds', 'sixths']) for (let s = 0; s < (kind === 'thirds' ? 5 : 4); s++) {
    const list = T.pairs(r, T.scaleById(id), kind, s, T.STANDARD, 15), pcs = new Set(T.scaleById(id).toneList.map(t => T.mod(T.pcOf(r) + t.semi)));
    ok(list.length >= 7 && list.every(p => pcs.has(T.mod(p.low.midi)) && pcs.has(T.mod(p.high.midi)) && Math.abs(p.high.fret - p.low.fret) <= 3), `${r} ${id} in ${kind} from string ${s}`);
  }
  eq(T.pairs('C', T.scaleById('minor-pentatonic')), [], 'only for scales of seven notes');
  eq(T.pairs('C', major, 'sixths', 4), [], 'no string two above the B string');
}

// From one triad to the nearest shape of the next
{
  const path = T.triadPath([{ root: 'C', quality: 'major' }, { root: 'F', quality: 'major' }, { root: 'G', quality: 'major' }], '123', 0);
  // C as 0 1 0 (G C E), then F keeps the C: 2 1 1 (A C F), then G two frets up: 4 3 3 (B D G).
  eq(path[0].frets, [0, 1, 0], 'the first shape of C on strings G B e');
  eq(path[1].frets, [2, 1, 1], 'F keeps the C on the B string');
  eq(path[1].moves, [2, 0, 1]);
  ok(path.every((v, i) => !i || v.moves.reduce((a, m) => a + Math.abs(m), 0) <= 6), 'each step is short');
  for (const set of T.TRIAD_SETS) for (const r of T.ROOTS) for (let start = 0; start < 3; start++) {
    const key = T.diatonic(r, 'major'), list = [1, 5, 6, 4].map(d => ({ root: key[d - 1].root, quality: key[d - 1].chord.id }));
    const p = T.triadPath(list, set.id, start), far = (a, b) => a.frets.reduce((sum, f, k) => sum + Math.abs(f - b.frets[k]), 0);
    // No other shape of a chord is nearer to the shape before it.
    ok(p.length === 4 && p.every((v, i) => !i || T.triadVoicings(v.root, v.quality, set.id).flat().every(o => far(o, p[i - 1]) >= far(v, p[i - 1]))), `I–V–vi–IV in ${r} on ${set.id} from shape ${start}`);
  }
}

// With every string set, the hand stays in the place of the first chord
{
  const key = T.diatonic('C', 'major'), list = [1, 5, 6, 4].map(d => ({ root: key[d - 1].root, quality: key[d - 1].chord.id }));
  const p = T.triadPath(list, 'all', 1);
  eq(p.map(v => `${v.set}:${v.frets.join(' ')}`), ['345:7 5 5', '456:7 5 5', '234:7 5 5', '234:7 5 6'], 'C G Am F in the middle of the neck, across three string sets');
  eq(p[1].moves, null, 'a change of string set has no moves by string');
  eq(p[3].moves, [0, 0, 1], 'Am to F on one string set: one finger moves');
  for (const r of T.ROOTS) for (const mode of ['major', 'minor']) for (let start = 0; start < 3; start++) {
    const k = T.diatonic(r, mode), chords = [1, 4, 5, 1].map(d => ({ root: k[d - 1].root, quality: k[d - 1].chord.id }));
    const all = T.triadPath(chords, 'all', start), one = T.triadPath(chords, '234', start), span = path => { const f = path.flatMap(v => v.frets); return Math.max(...f) - Math.min(...f); };
    ok(all.length === 4 && span(all) <= 5 && span(all) <= span(one) + 1, `i-iv-v-i in ${r} ${mode} from place ${start}: the hand stays within ${span(all)} frets`);
  }
}

// ---------- other string counts: a guitar with 7 strings, a bass with 4 or 5 ----------
{
  const every = Object.values(T.INSTRUMENTS).flatMap(inst => inst.counts.flatMap(n => inst.tunings[n].map(t => ({ inst: inst.id, n, t }))));
  for (const { n, t } of every) eq(t.midi.length, n, `${t.id} has ${n} strings`);
  eq(new Set(every.map(x => x.t.id)).size, every.length, 'every tuning has its own id');
  eq(T.INSTRUMENTS.guitar.tunings[6], T.TUNINGS, 'the six-string list is the list of before');
  const others = every.filter(x => x.n !== 6);
  // Scale positions, boxes and arpeggio boxes: every note is on a string of the tuning and belongs to the scale or chord.
  for (const { t } of others) for (const root of ['C', 'E', 'F♯', 'B♭']) {
    for (const id of ['major', 'minor', 'minor-pentatonic', 'blues', 'harmonic-minor']) {
      const scale = T.scaleById(id), pcs = new Set(scale.toneList.map(x => T.mod(T.pcOf(root) + x.semi)));
      for (const [kind, list] of [['positions', T.positions(root, scale, t.midi, 15)], ['boxes', T.boxes(root, scale, t.midi, 15)]]) {
        if (kind === 'boxes' || scale.toneList.length !== 6) ok(list.length > 0, `${t.id}: ${root} ${id} has ${kind}`);
        for (const p of list) for (const note of p.notes) {
          ok(note.string >= 0 && note.string < t.midi.length && note.fret >= 0 && note.fret <= 15, `${t.id}: ${root} ${id} ${kind} stays on the neck`);
          eq(note.midi, t.midi[note.string] + note.fret, `${t.id}: ${root} ${id} ${kind} midi`);
          ok(pcs.has(T.mod(note.midi)), `${t.id}: ${root} ${id} ${kind} holds only scale notes`);
        }
      }
    }
    for (const c of ['major', 'm7', '7', 'maj7', 'dim7']) {
      const pcs = new Set(T.chordById(c).toneList.map(x => T.mod(T.pcOf(root) + x.semi))), list = T.arpeggioBoxes(root, c, t.midi, 15);
      ok(list.length > 0, `${t.id}: ${root}${c} has arpeggio boxes`);
      for (const p of list) for (const note of p.notes) ok(pcs.has(T.mod(note.midi)) && note.string < t.midi.length, `${t.id}: ${root}${c} arpeggio holds only chord notes`);
    }
  }
  // A full position uses every string.
  for (const { t } of others) eq(new Set(T.positions('A', T.scaleById('minor-pentatonic'), t.midi, 24).find(p => !p.partial).notes.map(x => x.string)).size, t.midi.length, `${t.id}: a pentatonic position uses every string`);
  // Chord shapes on seven strings: the six-string shapes, with the low string empty.
  const seven = T.INSTRUMENTS.guitar.tunings[7][0].midi, dropA = T.INSTRUMENTS.guitar.tunings[7][1].midi, half7 = T.INSTRUMENTS.guitar.tunings[7][2].midi;
  eq(T.extraStrings(seven), 1); eq(T.extraStrings(T.STANDARD), 0); eq(T.extraStrings(T.INSTRUMENTS.bass.tunings[4][0].midi), 0);
  eq(T.standardShift(seven), 0); eq(T.standardShift(dropA), 0); eq(T.standardShift(half7), -1);
  for (const root of T.ROOTS) for (const c of T.CHORDS) {
    const six = T.chordShapes(root, c.id), on7 = T.chordShapes(root, c.id, seven), onA = T.chordShapes(root, c.id, dropA);
    eq(on7.map(x => x.frets), six.map(x => [null].concat(x.frets)), `${root}${c.id} on seven strings`);
    eq(onA.map(x => x.frets), on7.map(x => x.frets), `${root}${c.id} in drop A: the low string is not part of a shape`);
    eq(on7.map(x => [x.low, x.high]), six.map(x => [x.low, x.high]), `${root}${c.id} frets on seven strings`);
    eq(T.chordShapes(root, c.id, half7).map(x => x.frets), T.chordShapes(root, c.id, T.TUNINGS[2].midi).map(x => [null].concat(x.frets)), `${root}${c.id} half a step down on seven strings`);
  }
  for (const root of ['C', 'A', 'F♯']) for (const q of ['major', 'minor']) eq(T.cagedMap(root, q, 15, seven).map(x => x.frets), T.cagedMap(root, q, 15).map(x => [null].concat(x.frets)), `CAGED of ${root} ${q} on seven strings`);
  for (const kind of ['drop2', 'drop3']) for (const set of T.DROP_SETS[kind]) {
    const six = T.dropVoicings('C', 'maj7', kind, set.id).flat(), on7 = T.dropVoicings('C', 'maj7', kind, set.id, seven).flat();
    eq(on7.map(v => v.frets), six.map(v => v.frets), `${kind} ${set.id} on seven strings: the same frets`);
    eq(on7.map(v => v.strings), six.map(v => v.strings.map(x => x + 1)), `${kind} ${set.id} on seven strings: one string higher in the count`);
  }
  // A bass has no chord shapes.
  for (const n of [4, 5]) for (const t of T.INSTRUMENTS.bass.tunings[n]) {
    eq(T.standardShift(t.midi), null, `${t.id} is no guitar tuning`);
    eq(T.chordShapes('C', 'major', t.midi), []); eq(T.cagedMap('C', 'major', 15, t.midi), []);
    eq(T.dropVoicings('C', 'maj7', 'drop2', '4321', t.midi), []); eq(T.slashShapes('C', 'major', 'E', t.midi), []);
  }
  // The bass note of a slash chord can use the low string of a seven-string guitar.
  ok(T.slashShapes('C', 'major', 'B', seven).some(x => x.frets[0] === 0), 'C/B with the open low B string');
  for (const x of T.slashShapes('C', 'major', 'G', seven)) eq(x.frets.length, 7, 'a slash shape on seven strings has seven places');
  // String sets, string pairs and string names come from the tuning.
  eq(T.triadSets(T.STANDARD), T.TRIAD_SETS);
  eq(T.TRIAD_SETS.map(x => [x.id, x.name, x.strings]), [['123', 'Strings 3–2–1 (G B e)', [3, 4, 5]], ['234', 'Strings 4–3–2 (D G B)', [2, 3, 4]], ['345', 'Strings 5–4–3 (A D G)', [1, 2, 3]], ['456', 'Strings 6–5–4 (E A D)', [0, 1, 2]]]);
  eq(T.triadSets(seven).map(x => x.id), ['123', '234', '345', '456', '567']);
  eq(T.triadSets(seven)[4], { id: '567', name: 'Strings 7–6–5 (B E A)', strings: [0, 1, 2] });
  eq(T.triadSets(T.INSTRUMENTS.bass.tunings[4][0].midi).map(x => [x.id, x.name]), [['123', 'Strings 3–2–1 (A D G)'], ['234', 'Strings 4–3–2 (E A D)']]);
  eq(T.triadSets(T.INSTRUMENTS.bass.tunings[5][0].midi).length, 3);
  eq(T.pairSets(T.STANDARD, 'thirds'), ['12', '23', '34', '45', '56']); eq(T.pairSets(T.STANDARD, 'sixths'), ['13', '24', '35', '46']);
  eq(T.pairSets(seven, 'thirds').length, 6); eq(T.pairSets(seven, 'sixths')[4], '57');
  eq(T.pairSets(T.INSTRUMENTS.bass.tunings[4][0].midi, 'sixths'), ['13', '24']);
  eq(T.stringNames(T.STANDARD), T.STRING_NAMES);
  eq(T.stringNames(seven), ['B', 'E', 'A', 'D', 'G', 'B', 'e']);
  eq(T.stringNames(T.INSTRUMENTS.bass.tunings[5][0].midi), ['B', 'E', 'A', 'D', 'G']);
  eq(T.stringNames(T.TUNINGS[3].midi), ['D', 'A', 'D', 'G', 'A', 'D']);
  eq(T.stringNames(T.TUNINGS[2].midi), ['E♭', 'A♭', 'C♯', 'F♯', 'B♭', 'E♭']);
  // Triads on every string set of every tuning: three notes of the chord, on the strings of the set.
  for (const { t } of others) for (const set of T.triadSets(t.midi)) for (const root of ['C', 'F♯']) for (const q of ['major', 'minor', 'dim', 'aug']) {
    const pcs = T.tonesOn(root, T.chordById(q)).map(x => x.pc);
    for (const v of T.triadVoicings(root, q, set.id, t.midi).flat()) eq(v.frets.map((f, i) => T.mod(t.midi[v.strings[i]] + f)).sort(), pcs.slice().sort(), `${t.id}: ${root} ${q} triad on ${set.id}`);
  }
  eq(T.triadVoicings('C', 'major', '567', T.STANDARD), [[], [], []], 'a string set that the tuning does not have gives no shapes');
  ok(T.triadPath([{ root: 'C', quality: 'major' }, { root: 'F', quality: 'major' }, { root: 'G', quality: 'major' }], 'all', 0, seven).length === 3, 'a way through triads on seven strings');
  // Each string count remembers its own tuning.
  const s = { strings: 6, tuning: 'dadgad', customTuning: [38, 45, 50, 55, 59, 62] };
  eq(T.stringCount('guitar', s), 6); eq(T.stringCount('guitar', { strings: 7 }), 7); eq(T.stringCount('guitar', {}), 6); eq(T.stringCount('guitar', { strings: 4 }), 6);
  eq(T.stringCount('bass', {}), 4); eq(T.stringCount('bass', { strings: 5 }), 5); eq(T.stringCount('bass', { strings: 6 }), 4);
  eq(T.tuningFor('guitar', 6, s), T.TUNINGS[3].midi, 'DADGAD on six strings');
  eq(T.tuningFor('guitar', 7, s), seven, 'seven strings start in their standard tuning');
  eq(T.tuningKeys('guitar', 6), ['tuning', 'customTuning']); eq(T.tuningKeys('guitar', 7), ['tuning7', 'customTuning7']);
  eq(T.tuningKeys('bass', 4), ['tuning', 'customTuning']); eq(T.tuningKeys('bass', 5), ['tuning5', 'customTuning5']);
  const s7 = Object.assign({}, s, { strings: 7, tuning7: 'custom', customTuning7: [33, 38, 45, 50, 55, 59, 64] });
  eq(T.tuningFor('guitar', 7, s7), [33, 38, 45, 50, 55, 59, 64], 'your own tuning on seven strings');
  eq(T.tuningFor('guitar', 6, s7), T.TUNINGS[3].midi, 'six strings keep DADGAD after a visit to seven');
  eq(T.tuningFor('guitar', 6, Object.assign({}, s7, { tuning: 'custom' })), [38, 45, 50, 55, 59, 62], 'and their own tuning');
  eq(T.tuningFor('guitar', 7, { tuning7: 'custom', customTuning7: [38, 45, 50, 55, 59, 62] }), seven, 'a tuning with the wrong string count is not used');
  eq(T.tuningFor('guitar', 6, { tuning: 'drop-a-7' }), T.STANDARD, 'a tuning of another string count is not used');
  eq(T.tuningFor('bass', 4, { tuning: 'standard' }), [28, 33, 38, 43], 'the bass starts in E A D G');
  eq(T.tuningFor('bass', 5, {}), [23, 28, 33, 38, 43]);
  // Saved data of the neck drills, for each string count.
  eq(T.progressId('neck-notes', 'guitar', 6), 'neck-notes'); eq(T.progressId('neck-play:any', 'guitar', 6), 'neck-play:any');
  eq(T.progressId('neck-notes', 'guitar', 7), 'neck-notes@7'); eq(T.progressId('neck-play:any', 'guitar', 7), 'neck-play@7:any');
  eq(T.progressId('ear-intervals:identify', 'guitar', 7), 'ear-intervals:identify', 'only the neck drills name strings');
  eq(T.progressId('neck-notes', 'bass', 4), 'neck-notes'); eq(T.progressId('neck-find', 'bass', 5), 'neck-find@5');
  for (const id of ['neck-notes', 'neck-notes@7', 'neck-play@7:any', 'neck-play:any', 'ear-intervals:identify']) eq(T.drillOf(id), id.replace(/[@:].*/, ''), `the drill of ${id}`);
}
// A bass line through chords: four beats in a bar, in one place of the hand.
{
  const bass4 = T.INSTRUMENTS.bass.tunings[4][0].midi, bass5 = T.INSTRUMENTS.bass.tunings[5][0].midi;
  const ch = names => T.parseChords(names).chords;
  const show = line => line.map(b => b.notes.map(n => `${n.string}:${n.fret}`).join(' ')).join(' | ');
  const labels = line => line.map(b => b.notes.map(n => n.label).join(' '));
  // C, F and G from the low place: the C is on the A string at fret 3, and the hand stays at frets 2 to 6.
  eq(show(T.bassLine(ch('C F G'), 'roots', bass4, 15, 0)), '1:3 1:3 1:3 1:3 | 2:3 2:3 2:3 2:3 | 0:3 0:3 0:3 0:3', 'roots');
  eq(show(T.bassLine(ch('C F G'), 'fifth', bass4, 15, 0)), '1:3 0:3 1:3 0:3 | 2:3 1:3 2:3 1:3 | 0:3 1:5 0:3 1:5', 'root and fifth');
  eq(show(T.bassLine(ch('C F G'), 'walking', bass4, 15, 0)), '1:3 2:2 2:5 2:4 | 2:3 2:5 3:2 0:4 | 0:3 1:5 1:2 1:4', 'a walking line: G♭ leads down into F, A♭ down into G, D♭ into C');
  eq(labels(T.bassLine(ch('C F G'), 'walking', bass4, 15, 0)), ['1 3 5 →', '1 2 3 →', '1 5 3 →'], 'each bar of a walking line takes the next shape');
  // Bars of one chord: four shapes in turn, and only the bar before another root leads on.
  eq(labels(T.bassLine(ch('A7 A7 A7 A7 D7 D7 A7 A7 E7 D7 A7 A7'), 'walking', bass4, 15, 0)).slice(0, 6), ['1 3 5 6', '1 2 3 5', '1 5 3 2', '1 8 ♭7 →', '1 3 5 6', '1 2 3 →'], 'a walking line over a blues');
  eq(labels(T.bassLine(ch('C'), 'walking', bass4, 15, 0)), ['1 3 5 6'], 'one chord alone: no note leads on');
  // The names: a chord note from its chord, a note that leads on from the root it leads into.
  eq(T.bassLine(ch('A D'), 'walking', bass4, 15, 0).map(b => b.notes.map(n => n.name).join(' ')), ['A C♯ E E♭', 'D E F♯ G♯'], 'E♭ comes down into D, G♯ goes up into A');
  eq(T.bassLine(ch('F B♭'), 'walking', bass4, 15, 0)[0].notes[3].name, 'B', 'no C♭: the plain name');
  eq(labels(T.bassLine(ch('Am7 D7 Gmaj7'), 'chord', bass4, 15, 1)), ['1 ♭3 5 ♭7', '1 3 5 ♭7', '1 3 5 7'], 'chord notes with the seventh');
  // The two-beat: the root for two beats, then the fifth under it.
  const two = T.bassLine(ch('C F'), 'two', bass4, 15, 0);
  eq(two.map(b => b.notes.map(n => `${n.label}x${n.len}@${n.beat}`).join(' ')), ['1x2@0 5x2@2', '1x2@0 5x2@2'], 'two long notes in a bar');
  ok(two.every(b => b.notes[1].midi === b.notes[0].midi - 5), 'the fifth is the one under the root');
  // The boogie: 1 3 5 6, and flat 7 6 5 3 in a second bar of the same chord. The box: 1 5 flat 7 8.
  eq(labels(T.bassLine(ch('A7 A7 D7 A7'), 'boogie', bass4, 15, 1)), ['1 3 5 6', '♭7 6 5 3', '1 3 5 6', '1 3 5 6'], 'the boogie over two bars of A7');
  eq(labels(T.bassLine(ch('Am'), 'boogie', bass4, 15, 1)), ['1 ♭3 5 6'], 'a minor chord takes its own third');
  eq(labels(T.bassLine(ch('A7 Am C Cmaj7'), 'box', bass4, 15, 1)), ['1 5 ♭7 8', '1 5 ♭7 8', '1 5 6 8', '1 5 7 8'], 'the box: the 6 over a plain major chord');
  // Two chords in one bar.
  const half = ch('C Am F G').map((c, i) => Object.assign(c, { beats: i < 2 ? 2 : 4 })), halfLine = T.bassLine(half, 'walking', bass4, 15, 0);
  eq(halfLine.length, 3, 'two half-bar chords share one bar');
  eq(halfLine[0].parts.map(p => `${p.root}@${p.beat}`), ['C@0', 'A@2']); eq(labels(halfLine)[0], '1 → 1 →', 'each half: its root, and a note into the next root');
  eq(T.bassLine([Object.assign(ch('C')[0], { beats: 2 })], 'roots', bass4).map(b => b.notes.length), [4], 'a half-bar chord alone has the whole bar');
  // Three ways into the next root.
  const cMajor = [0, 2, 4, 5, 7, 9, 11], into = a => T.bassLine(ch('C F G'), 'walking', bass4, 15, 0, { approach: a, scale: cMajor }).map(b => b.notes[3].name).join(' ');
  eq(into('fret'), 'G♭ A♭ D♭', 'one fret above F, G and C, because the line comes down to them'); eq(into('fifth'), 'C D G', 'the fifth of F, G and C'); eq(into('key'), 'E F B', 'the note of C major under F, G and C');
  // Another variant is another line through the same chords, with the same roots.
  const plain = T.bassLine(ch('C F G Am'), 'walking', bass4, 15, 0), other = T.bassLine(ch('C F G Am'), 'walking', bass4, 15, 0, { variant: 1 });
  ok(show(plain) !== show(other), 'a new line differs'); eq(other.map(b => b.notes[0].midi), plain.map(b => b.notes[0].midi), 'and keeps the roots');
  eq(T.bassLine([], 'roots', bass4), [], 'no chords, no line');
  eq(show(T.bassLine(ch('C F'), 'no such kind', bass4)), show(T.bassLine(ch('C F'), 'roots', bass4)), 'an unknown kind is the roots');
  const lines = ['C G Am F', 'Dm7 G7 Cmaj7', 'A7 D7 E7', 'Em C G D', 'F♯m7♭5 B7 Em', 'B♭ E♭ F', 'Csus4 C', 'Cdim7 D♭maj7', 'E5 A5 B5', 'C', 'A7 A7 A7 A7 D7 D7 A7 A7 E7 D7 A7 E7'];
  for (const tuning of [bass4, bass5]) for (const text of lines) for (const kind of T.LINE_KINDS) for (const start of [0, 1, 2]) for (const variant of [0, 1, 2, 5]) for (const approach of kind === 'walking' ? T.LINE_APPROACHES : ['fret']) for (const halves of [false, true]) {
    const chords = ch(text).map(c => halves ? Object.assign(c, { beats: 2 }) : c), keyOf = T.keyOf(chords)[0];
    const scale = keyOf ? T.scaleById(keyOf.mode === 'minor' ? 'minor' : 'major').toneList.map(t => T.mod(T.pcOf(keyOf.key) + t.semi)) : null;
    const line = T.bassLine(chords, kind, tuning, 15, start, { variant, approach, scale }), what = `${text}, ${kind}, start ${start}, variant ${variant}, ${approach}, ${halves ? 'half bars' : 'bars'}, ${tuning.length} strings`;
    eq(line.length, halves ? Math.ceil(chords.length / 2) : chords.length, `${what}: the number of bars`);
    const all = line.flatMap(b => b.notes), frets = all.map(n => n.fret);
    ok(all.every(n => n.string >= 0 && n.string < tuning.length && n.fret >= 0 && n.fret <= 15 && n.midi === tuning[n.string] + n.fret), `${what}: every note is on the neck`);
    // The hand: five frets for the notes of the chords. A note that leads into a root can be one or two frets under them.
    const hand = all.filter(n => n.label !== '→').map(n => n.fret);
    ok(Math.max(...hand) - Math.min(...hand) <= 4, `${what}: the chord notes stay in five frets`);
    ok(Math.max(...frets) - Math.min(...frets) <= 6, `${what}: no jump`);
    const parts = line.flatMap(b => b.parts.map(p => Object.assign({ bar: b }, p)));
    line.forEach(b => {
      eq(b.notes.reduce((sum, n) => sum + n.len, 0), 4, `${what}: four beats in a bar`);
      ok(b.notes.every((n, k) => n.beat === b.notes.slice(0, k).reduce((sum, x) => sum + x.len, 0)), `${what}: the notes follow each other`);
      b.parts.forEach((p, k) => {
        const end = b.parts[k + 1] ? b.parts[k + 1].beat : 4, mine = b.notes.filter(n => n.beat >= p.beat && n.beat < end);
        // A walking line also takes the 2, the 6 and the flat 7 of the scale between the notes of the chord.
        const rootPc = T.pcOf(p.root), pcs = new Set(p.chord.toneList.map(t => T.mod(rootPc + t.semi)).concat(kind === 'boogie' || kind === 'box' ? [T.mod(rootPc + 9), T.mod(rootPc + 10)] : kind === 'walking' ? [T.mod(rootPc + 2), T.mod(rootPc + 9), T.mod(rootPc + 10)] : []));
        const first = k === 0 && kind === 'boogie' && mine[0].label !== '1' ? null : mine[0];
        if (first) { eq(T.mod(first.midi), rootPc, `${what}: the first note of a chord is its root`); eq(first.label, '1', `${what}: its label`); }
        for (const n of mine) ok(n.label === '→' || pcs.has(T.mod(n.midi)), `${what}: ${n.label} belongs to the chord`);
        if (kind === 'roots' && !variant) ok(mine.every(n => n.midi === mine[0].midi), `${what}: the root on each beat`);
        if (kind === 'walking') {
          const lead = mine[mine.length - 1], next = parts[(parts.findIndex(x => x.bar === b && x.beat === p.beat) + 1) % parts.length], target = next.bar.notes.find(n => n.beat === next.beat);
          const same = T.pcOf(next.root) === rootPc;
          eq(lead.label === '→', !same, `${what}: the last beat leads on, but not into the same root`);
          ok(all.every(n => typeof n.name === 'string' && /^[A-G][♯♭]?$/.test(n.name) && T.pcOf(n.name) === T.mod(n.midi)), `${what}: every note has a plain name of its pitch`);
          if (same) return;
          if (approach === 'fret') { eq(lead.string, target.string, `${what}: the last beat is on the string of the next root`); eq(Math.abs(lead.fret - target.fret), 1, `${what}: and one fret from it`); }
          if (approach === 'fifth') eq(T.mod(lead.midi), T.mod(T.pcOf(next.root) + 7), `${what}: the fifth of the next root`);
          if (approach === 'key') ok(lead.string === target.string && Math.abs(lead.fret - target.fret) <= 2 && lead.fret !== target.fret, `${what}: a note beside the next root`);
        }
      });
    });
  }
}
// A scale in octaves and in tenths, the pairs of a bass.
{
  const bass4 = T.INSTRUMENTS.bass.tunings[4][0].midi, bass5 = T.INSTRUMENTS.bass.tunings[5][0].midi, major = T.scaleById('major');
  eq(T.pairSets(bass4, 'octaves'), ['13', '24']); eq(T.pairSets(bass4, 'tenths'), ['14']); eq(T.pairSets(bass5, 'tenths'), ['14', '25']);
  // C major in tenths from the E string: C (fret 8) with E on the G string (fret 9), D with F, and so on.
  eq(T.pairs('C', major, 'tenths', 0, bass4, 12).map(p => [p.low.fret, p.high.fret, p.semis]), [[0, 0, 15], [1, 2, 16], [3, 4, 16], [5, 5, 15], [7, 7, 15], [8, 9, 16], [10, 10, 15], [12, 12, 15]]);
  for (const tuning of [bass4, bass5]) for (const r of T.ROOTS) for (const id of ['major', 'minor', 'dorian', 'harmonic-minor']) for (const kind of ['octaves', 'tenths']) for (const set of T.pairSets(tuning, kind)) {
    const low = tuning.length - Number(set[1]), list = T.pairs(r, T.scaleById(id), kind, low, tuning, 15), pcs = new Set(T.scaleById(id).toneList.map(t => T.mod(T.pcOf(r) + t.semi)));
    ok(list.length >= 7, `${r} ${id} in ${kind} on ${set} has every degree`);
    for (const p of list) {
      ok(pcs.has(T.mod(p.low.midi)) && pcs.has(T.mod(p.high.midi)), `${r} ${id} in ${kind}: both notes are in the scale`);
      ok(kind === 'octaves' ? p.semis === 12 : p.semis === 15 || p.semis === 16, `${r} ${id}: ${kind === 'octaves' ? 'an octave is 12 semitones' : 'a tenth is 15 or 16 semitones'}, on every degree`);
      eq(p.high.midi - p.low.midi, p.semis); eq(p.high.string - p.low.string, kind === 'octaves' ? 2 : 3);
      eq(p.high.midi, tuning[p.high.string] + p.high.fret);
    }
  }
  eq(T.pairs('C', major, 'tenths', 2, bass4), [], 'no string three above the D string');
}
// One-octave shapes of a scale or a chord, by the finger on the root.
{
  const bass4 = T.INSTRUMENTS.bass.tunings[4][0].midi, bass5 = T.INSTRUMENTS.bass.tunings[5][0].midi;
  const frets = sh => sh.notes.map(n => `${n.string}:${n.fret}`).join(' ');
  // C major from the A string, with the middle finger on the root: the shape every bass method starts with.
  const c = T.octaveShapes('C', T.scaleById('major').toneList, bass4, 12);
  eq(frets(c.find(x => x.string === 1 && x.fret === 3 && x.finger === 2)), '1:3 1:5 2:2 2:3 2:5 3:2 3:4 3:5');
  eq(frets(c.find(x => x.string === 0 && x.fret === 8 && x.finger === 1)), '0:8 0:10 0:12 1:8 1:10 1:12 2:9 2:10', 'the index finger on the root: a stretch on each string');
  eq(frets(c.find(x => x.string === 0 && x.fret === 8 && x.finger === 4)), '0:8 1:5 1:7 1:8 2:5 2:7 3:4 3:5', 'the little finger on the root');
  eq(frets(T.octaveShapes('A', T.scaleById('minor').toneList, bass4, 12).find(x => x.string === 0 && x.fret === 5 && x.finger === 1)), '0:5 0:7 0:8 1:5 1:7 1:8 2:5 2:7', 'A minor from the index finger: all under the hand');
  eq([...c.find(x => x.string === 1 && x.fret === 3 && x.finger === 2).fingers.values()], [2, 4, 1, 2, 4, 1, 3, 4], 'one finger for each fret');
  eq(frets(T.octaveShapes('A', T.chordById('m7').toneList, bass4, 12).find(x => x.string === 0 && x.fret === 5 && x.finger === 1)), '0:5 0:8 1:7 2:5 2:7', 'the notes of Am7 in one octave');
  ok(new Set(c.filter(x => x.string === 0 && x.fret === 8).map(frets)).size === 3, 'three fingers give three shapes');
  const lists = T.SCALES.map(x => x.toneList).concat(T.CHORDS.map(x => x.toneList));
  for (const tuning of [bass4, bass5, T.INSTRUMENTS.bass.tunings[4][1].midi, T.STANDARD]) for (const root of T.ROOTS) for (const tones of lists) {
    const pcs = new Set(tones.map(t => T.mod(T.pcOf(root) + t.semi))), size = new Set(tones.map(t => T.mod(t.semi))).size + 1;
    for (const sh of T.octaveShapes(root, tones, tuning, 15)) {
      const first = sh.notes[0], last = sh.notes[sh.notes.length - 1];
      ok(first.string === sh.string && first.fret === sh.fret && T.mod(first.midi) === T.pcOf(root), 'a shape starts on its root');
      eq(last.midi, first.midi + 12, 'and ends on the octave');
      eq(sh.notes.length, size, 'with every note of the scale or chord between them');
      ok(sh.notes.every((n, i) => n.midi === tuning[n.string] + n.fret && pcs.has(T.mod(n.midi)) && n.fret >= 0 && n.fret <= 15 && (!i || (n.midi > sh.notes[i - 1].midi && n.string >= sh.notes[i - 1].string))), 'the notes go up, on strings that go up');
      ok(sh.high - sh.low <= 4 && [1, 2, 4].includes(sh.finger), 'the hand covers five frets at most');
      ok([...sh.fingers.values()].every(f => f >= 1 && f <= 4), 'fingers 1 to 4');
      eq(sh.fingers.get(`${sh.string}:${sh.fret}`), sh.fret ? sh.finger : undefined, 'the finger on the root is the one of the shape');
    }
  }
  // Every root has a shape for each finger on a bass with four strings, for the scales and chords that a line uses.
  for (const root of T.ROOTS) for (const id of ['major', 'minor', 'dorian', 'mixolydian', 'minor-pentatonic', 'major-pentatonic']) for (const finger of [1, 2, 4])
    ok(T.octaveShapes(root, T.scaleById(id).toneList, bass4, 15).some(x => x.finger === finger), `${root} ${id} has a shape for finger ${finger}`);
  eq(T.octaveShapes('C', [], bass4), []);
}
// The tuner hears the low strings of a bass and of a guitar with seven strings: a longer piece of sound, and a lower limit.
{
  const tone = (hz, rate, parts) => { const buf = new Float32Array(16384); for (let i = 0; i < buf.length; i++) parts.forEach((a, k) => { buf[i] += a * Math.sin(2 * Math.PI * hz * (k + 1) * i / rate + k); }); return buf; };
  const opens = [...new Set(Object.values(T.INSTRUMENTS).flatMap(inst => inst.counts.flatMap(n => inst.tunings[n].flatMap(t => t.midi))))].filter(m => m < 52);
  for (const rate of [48000, 44100]) for (const m of opens) for (const cents of [0, 7, -13, 31]) for (const [name, parts] of [['a string', [0.5, 0.3, 0.15]], ['a string with a weak first partial', [0.05, 0.5, 0.3, 0.2]], ['a plain tone', [1]]]) {
    const hz = T.freq(m) * Math.pow(2, cents / 1200), got = T.pitchOf(tone(hz, rate, parts), rate, 25);
    ok(got && Math.abs(1200 * Math.log2(got / hz)) < 3, `${name} at ${hz.toFixed(2)} Hz and ${rate} reads as ${got && got.toFixed(2)}`);
  }
  eq(T.pitchOf(tone(41.2, 48000, [0.5, 0.3]), 48000), null, 'without the low limit a bass E is no note');
  // Only a tuning with a string under 70 Hz listens in the long way: the six-string tunings stay as they were.
  for (const t of T.TUNINGS) eq(T.hearing(t.midi), Math.min(...t.midi) < 38 ? { lowest: 25, samples: 16384 } : { lowest: 60, samples: 4096 }, `${t.id}: only a string under the D of drop D listens in the long way`);
  eq(T.TUNINGS.slice(0, 6).map(t => T.hearing(t.midi).samples), [4096, 4096, 4096, 4096, 4096, 4096], 'the six tunings of before listen as before');
  // More tunings. The lower guitar tunings keep the chord shapes, the open ones have none.
  const byId = id => T.TUNINGS.find(t => t.id === id).midi;
  eq(T.standardShift(byId('d-standard')), -2); eq(T.standardShift(byId('drop-c')), -2); eq(T.standardShift(byId('double-drop-d')), null); eq(T.standardShift(byId('open-e')), null);
  eq(T.chordShapes('C', 'major', byId('d-standard')).length, T.chordShapes('D', 'major').length, 'C in D standard has the shapes of D');
  eq(T.stringNames(byId('open-a')), ['E', 'A', 'E', 'A', 'C♯', 'e']); eq(T.stringNames(byId('open-c')), ['C', 'G', 'C', 'G', 'C', 'e']);
  eq(T.standardShift(T.INSTRUMENTS.guitar.tunings[7].find(t => t.id === 'a-standard-7').midi), -2, 'A standard on seven strings: the six high strings are D standard');
  ok(T.TUNINGS.every(t => t.group), 'every six-string tuning has its group in the list');
  eq(T.INSTRUMENTS.bass.tunings[5].find(t => t.id === 'bass-5-high-c').midi.slice(0, 4), T.INSTRUMENTS.bass.tunings[4][0].midi, 'a high C on five strings: the four low strings are the bass of four');
  for (const t of [...T.INSTRUMENTS.guitar.tunings[7], ...T.INSTRUMENTS.bass.tunings[4], ...T.INSTRUMENTS.bass.tunings[5]]) eq(T.hearing(t.midi), { lowest: 25, samples: 16384 }, `${t.id} listens for low strings`);
  let seed = 9;
  const rnd = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; }, noise = new Float32Array(16384).map(() => 0.05 * Math.sqrt(-2 * Math.log(rnd() + 1e-12)) * Math.cos(2 * Math.PI * rnd()));
  eq(T.pitchOf(noise, 48000, 25), null, 'noise is no note with the low limit');
  eq(T.pitchOf(new Float32Array(16384), 48000, 25), null, 'silence is no note with the low limit');
}
// A backing has a voicing for every chord on every root: all the notes of the chord, inside the range, low to high.
{
  for (const c of T.CHORDS) for (const r of T.ROOTS) for (const [prev, high] of [[null, 72], [[60, 64, 67], 72], [[55, 59, 62, 65], 70]]) {
    const pcs = c.toneList.map(t => T.mod(T.pcOf(r) + t.semi)), v = T.voiceLead(pcs, prev, 52, high), name = `${r}${c.symbol}`;
    ok(Array.isArray(v) && v.length === new Set(pcs).size, `${name} has a voicing`);
    eq([...new Set(v.map(m => T.mod(m)))].sort((a, b) => a - b), [...new Set(pcs)].sort((a, b) => a - b), `the voicing of ${name} has the notes of the chord`);
    ok(v.every((m, i) => m >= 52 && m <= high && (!i || m > v[i - 1])), `the voicing of ${name} goes up inside the range: ${v}`);
    ok(v[v.length - 1] - v[0] < 12, `the voicing of ${name} is inside one octave`);
  }
  // A chord inside one octave is voiced as before.
  eq(T.voiceLead([0, 4, 7], null), [60, 64, 67]);
  eq(T.voiceLead([5, 9, 0], [60, 64, 67], 52, 70), [60, 65, 69]);
  eq(T.voiceLead([7, 11, 2, 5], [60, 64, 67]), [59, 62, 65, 67]);
  // The 9 of C9 sits beside the root.
  eq(T.voiceLead([0, 4, 7, 10, 2], null), [60, 62, 64, 67, 70]);
}

console.log(`theory: ${checks} checks passed`);
