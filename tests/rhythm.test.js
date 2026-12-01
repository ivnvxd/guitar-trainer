// Run with: node tests/rhythm.test.js
'use strict';
const assert = require('assert');
const R = require('../js/rhythm.js');
let checks = 0;
const eq = (a, b, msg) => { assert.deepStrictEqual(a, b, msg); checks++; };
const ok = (v, msg) => { assert.ok(v, msg); checks++; };
const near = (a, b, msg) => ok(Math.abs(a - b) < 1e-9, `${msg}: ${a} is not ${b}`);

// Every bar of the drills and of the lessons fills its time signature exactly.
for (const stage of R.STAGES) for (const bar of stage.bars) eq(R.length(R.parse(bar)), 48, `${stage.id}: ${bar}`);
for (const lesson of R.LESSONS) for (const [label, sig, bar] of lesson.examples) eq(R.length(R.parse(bar)), R.barTicks(sig), `${lesson.id}: ${label}`);
eq(new Set(R.ALL_BARS).size, R.ALL_BARS.length, 'no bar repeats across stages');
// No two bars sound the same: where each sound starts and how long it rings (a tie joins two notes into one).
const soundOf = bar => { const ev = R.parse(bar), out = []; let at = 0, tied = false; for (const e of ev) { if (e.rest) tied = false; else if (tied) out[out.length - 1][1] += e.d; else out.push([at, e.d]); if (!e.rest) tied = e.tie; at += e.d; } return JSON.stringify(out); };
eq(new Set(R.ALL_BARS.map(soundOf)).size, R.ALL_BARS.length, 'every drill bar has its own sound');
// The other time signatures of the drills: every bar fills its bar, and no two bars of one signature sound the same.
eq(R.METERS.map(m => m.id), ['4/4', '3/4', '6/8'], 'the time signatures of the drills'); eq(R.METERS[0].stages, R.STAGES);
for (const m of R.METERS) {
  const bars = m.stages.flatMap(s => s.bars);
  for (const stage of m.stages) for (const bar of stage.bars) eq(R.length(R.parse(bar)), R.barTicks(m.sig), `${m.id} ${stage.id}: ${bar}`);
  eq(new Set(bars.map(soundOf)).size, bars.length, `every bar of ${m.id} has its own sound`);
  ok(m.stages[0].bars.length >= 4, `the first group of ${m.id} gives four bars to choose from`);
}
{ const ids = R.METERS.flatMap(m => m.stages.map(s => s.id)); eq(new Set(ids).size, ids.length, 'every group has its own id'); }
// Syncopation: a note between two beats rings through the next beat.
eq(R.STAGES.slice(-2).map(s => s.id), ['syncopation', 'syncopation-16']);
eq(R.onsets(R.parse('q e e~ q e e')), [0, 12, 18, 36, 42], 'a tied eighth starts no new sound');
eq(R.onsets(R.parse('sr s s s q q q')), [3, 6, 9, 12, 24, 36], 'a sixteenth rest on the beat');
ok(R.LESSONS.some(l => l.id === 'syncopation'), 'the lesson on syncopation');
// Your timing over the days: the place of a note in its beat, and the log.
eq([0, 3, 4, 6, 8, 9, 12].map(t => R.timingClass(t, [4, 4])), ['beat', 'sixteenth', 'triplet', 'and', 'triplet', 'sixteenth', 'beat']);
eq([0, 3, 6, 12, 18].map(t => R.timingClass(t, [6, 8])), ['beat', 'sixteenth', 'and', 'and', 'beat'], 'the beat of 6/8 is three eighths');
{ let log = R.timingAdd({}, '2026-11-29', 'tap', [['beat', 10], ['beat', 20], ['and', -30]]);
  log = R.timingAdd(log, '2026-11-30', 'tap', [['beat', 30]]);
  log = R.timingAdd(log, '2026-11-30', 'play', [['sixteenth', 8]]);
  eq(log['2026-11-29'].tap.beat, [2, 30, 500]);
  const all = R.timingSummary(log, 'tap');
  eq([all.n, all.mean, all.spread], [4, 8, 23], 'four taps: 8 ms late on average');
  eq(all.parts.map(x => [x.id, x.n, x.mean]), [['beat', 3, 20], ['and', 1, -30]]);
  eq(R.timingSummary(log, 'tap', '2026-11-30').n, 1, 'from a day on');
  eq(R.timingSummary(log, 'play').parts[0].name, 'Sixteenths'); eq(R.timingSummary({}, 'tap'), null);
  eq(Object.keys(R.timingAdd(log, '2026-12-01', 'tap', [['beat', 0]], 2)), ['2026-11-30', '2026-12-01'], 'the log keeps the newest days');
  eq(log['2026-11-30'].tap.beat, [1, 30, 900], 'the log given is not changed'); }

// Tokens, onsets and ties.
eq(R.parse('q. e').map(e => e.d), [18, 6], 'a dotted quarter is 18 ticks');
eq(R.onsets(R.parse('q qr q q')), [0, 24, 36], 'a rest makes no sound');
eq(R.onsets(R.parse('q e e~ e e q')), [0, 12, 18, 30, 36], 'a tied note does not sound again');
assert.throws(() => R.parse('q x'), /Not a rhythm token/); checks++;

// Seconds, swing and counting.
near(R.seconds(6, 60, [4, 4]), 0.5, 'a straight & at 60 bpm');
near(R.seconds(6, 60, [4, 4], 2 / 3), 2 / 3, 'a swung & comes two thirds into the beat');
near(R.seconds(12, 60, [4, 4], 2 / 3), 1, 'swing does not move the beat');
near(R.seconds(18, 60, [6, 8]), 1, 'in 6/8 a beat is a dotted quarter');
near(R.barSeconds(120, [4, 4]), 2, 'a 4/4 bar at 120 bpm');
eq([0, 3, 6, 9].map(t => R.count(t, [4, 4])), ['1', 'e', '&', 'a'], '1 e & a');
eq([12, 16, 20].map(t => R.count(t, [4, 4])), ['2', 'trip', 'let'], '2 trip let');
eq([0, 6, 12, 18, 24, 30].map(t => R.count(t, [6, 8])), ['1', '2', '3', '4', '5', '6'], 'six eighths in 6/8');

// Strumming patterns: the slots fill the bar, the hand goes down on each beat, and up on the & of an eighth pattern.
for (const p of R.PATTERNS) {
  eq(p.slots.length, R.beatsIn(p.sig) * p.sub, `${p.id}: slots fill the bar`);
  ok(/^[xXmMb.]+$/.test(p.slots), `${p.id}: slot letters`);
  if (p.strokes) eq(p.strokes.length, p.slots.length, `${p.id}: one stroke for each slot`);
  const st = R.strokes(p);
  st.forEach((s, i) => { if (i % p.sub === 0) eq(s.dir, 'D', `${p.id}: down on beat ${i / p.sub + 1}`); });
  if (p.sub === 2 || p.sub === 4) st.forEach((s, i) => eq(s.dir, i % 2 ? 'U' : 'D', `${p.id}: slot ${i}`));
  eq(st[st.length - 1].tick + R.beatTicks(p.sig) / p.sub, R.barTicks(p.sig), `${p.id}: the last slot ends the bar`);
}
eq(R.strokes(R.patternById('d-du-udu')).map(s => s.kind === 'ghost' ? '-' : s.dir).join(''), 'D-DU-UDU', 'D – D U – U D U');
eq(R.strokes(R.patternById('chucks')).filter(s => s.kind === 'chuck').map(s => s.label), ['2', '4'], 'chucks on 2 and 4');

// Metronome plans: gaps, the backbeat and random muted beats from a seeded random function.
const sounding = (bar, o, rand) => R.clickPlan(bar, o, rand).filter(c => c.sub === 0).map(c => c.sound ? 1 : 0).join('');
eq([0, 1, 2, 3, 4].map(b => sounding(b, { beats: 4, gap: [3, 1] })), ['1111', '1111', '1111', '0000', '1111'], 'three bars on, one off');
eq(sounding(0, { beats: 4, backbeat: true }), '0101', 'only 2 and 4');
eq(sounding(0, { beats: 4, mute: 1 }, () => 0), '1111', 'the first bar always clicks');
eq(sounding(1, { beats: 4, mute: 1 }, () => 0), '0000', 'every beat muted');
eq(sounding(1, { beats: 4, mute: 0.5 }, (() => { const r = [0.1, 0.9, 0.4, 0.6]; let i = 0; return () => r[i++]; })()), '0101', 'seeded mutes');
eq(R.clickPlan(0, { beats: 3, sub: 2 }).length, 6, 'eighths: two clicks a beat');
eq(R.clickPlan(0, { beats: 4 }).filter(c => c.accent).length, 1, 'one accent');
eq([0, 3, 4, 8, 100].map(b => R.rampBpm(80, b, { step: 5, every: 4, max: 100 })), [80, 80, 85, 90, 100], 'tempo ramp');

// Tap scoring, calibration and the pulse.
const exact = R.scoreTaps([0, 0.5, 1], [0, 0.5, 1]);
ok(exact.ok && exact.hits.length === 3, 'exact taps');
const early = R.scoreTaps([0, 0.5, 1], [0, 0.45, 1]);
ok(early.ok, 'a tap 50 ms early is inside the window');
near(early.hits[1].offset, -0.05, 'its offset');
const off = R.scoreTaps([0, 0.5, 1], [0, 0.75, 1, 1.4]);
eq([off.missed, off.extra, off.ok], [[0.5], [0.75, 1.4], false], 'a missed time and two extra taps');
eq(off.each.map(x => x.offset), [0, null, 0], 'one result for each expected time, in order');
// Fast notes: sixteenths at 100 beats per minute are 150 ms apart, less than two windows. Taps that are all early
// or all late stay with their own notes, also when the tap of the next note is nearer.
{ const ms = s => s.each.map(e => e.offset === null ? null : Math.round(e.offset * 1000));
  const bar = R.onsets(R.parse('s s s s q q q')).map(t => R.seconds(t, 100, [4, 4]));
  const shifted = by => R.scoreTaps(bar, bar.map(t => t + by));
  eq([ms(shifted(-0.08)), shifted(-0.08).ok], [Array(7).fill(-80), true], 'every tap 80 ms early is every note 80 ms early');
  eq([ms(shifted(0.08)), shifted(0.08).ok], [Array(7).fill(80), true], 'and the same for 80 ms late');
  eq([ms(shifted(-0.11)), ms(shifted(0.11))], [Array(7).fill(-110), Array(7).fill(110)], 'up to the edge of the window');
  eq(shifted(-0.13).hits.length < 7, true, 'outside the window a tap does not count for its note');
  // One tap between two notes goes to the nearer one. Before, the first note took it.
  const one = R.scoreTaps([0, 0.15], [0.1]);
  eq([ms(one), one.missed, one.extra], [[null, -50], [0], []], 'a lone tap answers the nearer note');
  // The pairs keep the order of time: a later note never takes an earlier tap.
  const two = R.scoreTaps([0, 0.15], [0.06, 0.1]);
  eq(ms(two), [60, -50], 'two taps, two notes, in order');
  // A missed note in the middle, and an extra tap far from every note.
  const gap = R.scoreStarts([0, 0.15, 0.3, 0.45], [0.01, 0.31, 0.44, 0.9].map(t => ({ t, level: 1 })));
  eq([ms(gap), gap.missed, gap.extra, gap.ok], [[10, null, 10, -10], [0.15], [0.9], false], 'a miss in the middle moves no other note');
  eq(R.scoreTaps([], [0.2]).extra, [0.2], 'no note to tap'); eq(R.scoreTaps([1, 2], []).missed, [1, 2], 'no tap at all'); }
eq(R.calibrate([10, 20, 30, 40, 500]), 30, 'the lowest and highest drop out');
eq(R.pulse([0, 0.5, 1, 1.5], 0.5), { drift: 0, spread: 0 }, 'an even pulse');
ok(R.pulse([0, 0.55, 1.1, 1.65], 0.5).drift < 0, 'slower taps drift below the click');
eq(R.pulse([0.1, 0.6, 1.1, 1.6], 0.5).drift, 0, 'a fixed delay does not count as drift');

// Your pattern: every grid fills its bar, and a tap puts a stroke in or takes it out.
for (const g of R.GRIDS) {
  const p = R.customPattern(g.id, 'xXmb');
  eq(p.slots.length, R.beatsIn(g.sig) * g.sub, `${g.id} slots`);
  eq(R.strokes(p).filter((s, i) => i % g.sub === 0).every(s => s.dir === 'D'), true, `${g.id} beats start down`);
}
eq(R.customPattern('6-8', 'x.x').slots, 'x.x...', 'short slots are filled with ghost strokes');
eq(R.customPattern('3-8', 'xxxxxxxxxx').slots, 'xxxxxx', 'long slots are cut');
eq(R.customPattern('4-8', 'x', true).swing, true); eq(R.customPattern('6-8', 'x', true).swing, false, '6/8 does not swing');
eq(R.paint('.', 'strum'), 'x'); eq(R.paint('x', 'strum'), '.'); eq(R.paint('x', 'chuck'), 'm'); eq(R.paint('M', 'chuck'), 'm');
eq(R.gridOf(R.patternById('six-eight')).id, '6-8'); eq(R.gridOf(R.patternById('funk')).id, '4-16');

// A pattern as notes: the bar fills its meter, its notes start where the strokes sound, and a tie never starts
// a sound. Random patterns in every grid too.
eq(R.patternBar(R.patternById('d-du-udu')).bar, 'q e e~ e e e e', 'D – D U – U D U as notes');
eq(R.patternBar(R.patternById('offbeats')).bar, 'er e er e er e er e', 'short chords leave rests');
let seed = 7;
const rand = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
const randomPatterns = R.GRIDS.flatMap(g => Array.from({ length: 200 }, () => R.customPattern(g.id, Array.from({ length: 16 }, () => 'x.mb.X'[Math.floor(rand() * 6)]).join(''))));
for (const p of R.PATTERNS.concat(randomPatterns)) {
  const { bar, at } = R.patternBar(p), ev = R.parse(bar);
  eq(R.length(ev), R.barTicks(p.sig), `${p.id} ${p.slots} fills the bar: ${bar}`);
  const step = R.beatTicks(p.sig) / p.sub, sounding = [...p.slots].map((c, i) => c === '.' ? -1 : i * step).filter(t => t >= 0);
  eq(R.onsets(ev), sounding, `${p.id} ${p.slots} starts where it sounds: ${bar}`);
  for (const [slot, k] of Object.entries(at)) eq(R.onsets(ev.slice(0, k + 1)).pop(), slot * step, `${p.id} ${p.slots} lights slot ${slot}`);
}

// Drums: the kick on beat 1, a hi-hat on every beat, and every hit inside the bar.
for (const g of R.GRIDS) {
  const d = R.drumBeat(g.sig, g.sub);
  eq(d.find(x => x.tick === 0 && x.kind === 'kick') !== undefined, true, `${g.id} kick on 1`);
  for (let b = 0; b < R.beatsIn(g.sig); b++) eq(d.some(x => x.kind === 'hat' && x.tick === b * R.beatTicks(g.sig)), true, `${g.id} hat on beat ${b + 1}`);
  eq(d.every(x => x.tick >= 0 && x.tick < R.barTicks(g.sig)), true, `${g.id} drums inside the bar`);
}
eq(R.drumBeat([4, 4], 2).filter(x => x.kind === 'snare').map(x => x.tick), [12, 36], 'snare on 2 and 4');
eq(R.drumBeat([6, 8], 3).filter(x => x.kind === 'snare').map(x => x.tick), [18], '6/8: snare on 4');

// The patterns of the bass site: single notes, and no strum.
{
  eq(new Set(R.PATTERNS.concat(R.BASS_PATTERNS).map(p => p.id)).size, R.PATTERNS.length + R.BASS_PATTERNS.length, 'every pattern has its own id');
  for (const p of R.BASS_PATTERNS) {
    eq(p.slots.length, R.beatsIn(p.sig) * p.sub, `${p.id} fills its bar`);
    ok([...p.slots].every(c => 'xXfotsvm.'.includes(c)), `${p.id} has only bass notes`);
    eq(p.slots[0] === '.' ? p.id : 'x', p.slots[0] === '.' ? 'bass-offbeats' : p.slots[0].toLowerCase(), `${p.id} starts on the root, but for the notes on the &s`);
    eq(R.patternById(p.id), p); ok(p.line.length > 20 && !/strum|chord shape|down stroke|up stroke/i.test(p.line + p.name), `${p.id} has a text without strums`);
    const st = R.strokes(p);
    eq(st.length, p.slots.length); ok(st.every(x => ['hit', 'fifth', 'octave', 'third', 'sixth', 'seventh', 'chuck', 'ghost'].includes(x.kind)), `${p.id}: the kinds of its notes`);
    ok(R.parse(R.patternBar(p).bar).length > 0, `${p.id} has a bar of notes`);
    eq(R.gridOf(p).sig, p.sig);
  }
  eq(R.strokes(R.patternById('bass-root-fifth')).filter(x => x.kind !== 'ghost').map(x => `${x.label} ${x.kind}`), ['1 hit', '3 fifth'], 'the root on 1 and the fifth on 3');
  eq(R.strokes(R.patternById('bass-octaves')).map(x => x.kind === 'octave' ? '8' : 'R').join(''), 'R8R8R8R8', 'octaves on the &s');
  const degrees = id => R.strokes(R.patternById(id)).map(x => ({ hit: 'R', fifth: '5', octave: '8', third: '3', sixth: '6', seventh: '7', ghost: '-' })[x.kind]).join(' ');
  eq(degrees('bass-boogie'), 'R - 3 - 5 - 6 -', 'the boogie: R 3 5 6 on the beats (StudyBass)');
  eq(degrees('bass-sixth-shuffle'), 'R 5 R 6 R 5 R 6', 'the shuffle with the sixth');
  eq(degrees('bass-bounce'), 'R - - 8 R - - -', 'the pop octave bounce');
  eq(degrees('bass-bossa'), 'R - - 5 5 - - R', 'bossa nova');
  ok(R.patternById('bass-sixth-shuffle').swing && R.patternById('bass-octave-shuffle').swing && !R.patternById('bass-bossa').swing, 'the shuffles swing, the bossa is straight');
  eq(R.customPattern('4-8', 'x.t.s.v.').slots, 'x.t.s.v.', 'your pattern keeps a third, a sixth and a seventh');
  eq(R.patternBar(R.patternById('bass-dotted')).bar, 'q~ e e q~ e e', 'a quarter tied to an eighth (a dotted quarter) and an eighth, two times');
  eq(R.customPattern('4-8', 'x.f.o.m.').slots, 'x.f.o.m.', 'your pattern keeps a fifth, an octave and a dead note');
  eq(R.paint('.', 'fifth'), 'f'); eq(R.paint('f', 'fifth'), '.'); eq(R.paint('x', 'octave'), 'o');
}

// ---------- playing: the starts of notes in sound ----------
{
  const RATE = 48000;
  let seed = 7;
  const rnd = () => { seed = (seed * 1103515245 + 12345) & 0x7fffffff; return seed / 0x7fffffff * 2 - 1; };
  // Sound with the noise of a quiet room.
  const room = (sec, noise = 0.001) => { const b = new Float32Array(Math.round(sec * RATE)); for (let i = 0; i < b.length; i++) b[i] = rnd() * noise; return b; };
  // A plucked string: harmonics that die away, the high ones faster. until: the next note damps it then.
  const pluck = (b, t0, hz, amp, { attack = 0.002, until = 99, decay = 1.5 } = {}) => {
    const i0 = Math.round(t0 * RATE), i1 = Math.min(b.length, Math.round(until * RATE));
    for (let i = i0; i < i1; i++) {
      const t = (i - i0) / RATE;
      let v = 0;
      for (let k = 1; k <= 10 && hz * k < 8000; k++) v += Math.sin(2 * Math.PI * hz * k * t + k) / k * Math.exp(-t * decay * (0.6 + 0.4 * k));
      b[i] += v * amp * 0.6 * Math.min(1, t / attack) * Math.min(1, (i1 - i) / (0.004 * RATE));
    }
  };
  // The high click of a round that listens, as a microphone hears it from a speaker.
  const click = (b, t0, amp) => { const i0 = Math.round(t0 * RATE), n = Math.round(0.022 * RATE), rise = n * 9 / 63; for (let i = 0; i < n && i0 + i < b.length; i++) b[i0 + i] += amp * Math.sin(2 * Math.PI * 5200 * i / RATE) * (i < rise ? (1 - Math.cos(Math.PI * i / rise)) / 2 : ((1 + Math.cos(Math.PI * (i - rise) / (n - 1 - rise))) / 2) ** 2); };
  const hear = (b, lowest = 60, block = 1024) => { const reader = R.noteStarts(RATE, lowest), out = []; for (let i = 0; i < b.length; i += block) out.push(...reader.push(b.subarray(i, Math.min(b.length, i + block)))); return out; };
  // Every wanted time has one start not earlier than it and at most `late` seconds after it, and there is no other start.
  const found = (got, want, late, msg) => { eq(got.length, want.length, `${msg}: the number of starts`); want.forEach((t, i) => ok(got[i] && got[i].t - t > -0.001 && got[i].t - t <= late, `${msg}: start ${i + 1} at ${got[i] && got[i].t.toFixed(4)}, wanted ${t}`)); };

  { const b = room(4), want = [0.5, 1.333, 2.167, 3]; want.forEach((t, i) => pluck(b, t, 110, 0.3, { until: want[i + 1] })); found(hear(b), want, 0.006, 'quarter notes on one string'); }
  { const b = room(4), want = [0.5, 1.333, 2.167, 3]; want.forEach((t, i) => pluck(b, t, [110, 147, 196, 247][i], 0.3)); found(hear(b), want, 0.006, 'notes on four strings that all ring'); }
  { const b = room(2.2), want = Array.from({ length: 8 }, (_, k) => 0.5 + k * 0.15); want.forEach((t, i) => pluck(b, t, 110, 0.3, { until: want[i + 1] })); found(hear(b), want, 0.01, 'sixteenth notes at 100'); }
  { const b = room(4), want = [0.5, 1.1, 1.7, 2.3, 2.9]; want.forEach((t, i) => pluck(b, t, 41.2, 0.3, { attack: 0.012, until: want[i + 1] })); found(hear(b, 25), want, 0.025, 'the low E of a bass, with a soft attack'); }
  { const b = room(2.5, 0.0005), want = [0.5, 1, 1.5, 2]; want.forEach((t, i) => pluck(b, t, 196, 0.012, { until: want[i + 1] })); found(hear(b), want, 0.006, 'a quiet guitar far from the phone'); }
  // The six strings of a strum are one start.
  { const b = room(3), want = [0.5, 1.5]; want.forEach(t => [82.4, 110, 147, 196, 247, 330].forEach((hz, s) => pluck(b, t + s * 0.005, hz, 0.15))); found(hear(b), want, 0.015, 'two strums'); }
  // The click of the page is no note, alone or between notes.
  { const b = room(4); for (let k = 0; k < 6; k++) click(b, 0.5 + k * 0.5, 0.3); eq(hear(b).length, 0, 'high clicks are no notes'); }
  { const b = room(3), want = [0.52, 1.03, 1.49, 2.02]; for (let k = 0; k < 5; k++) click(b, 0.5 + k * 0.5, 0.3); want.forEach((t, i) => pluck(b, t, 110, 0.2, { until: want[i + 1] })); found(hear(b), want, 0.01, 'notes near clicks'); }
  // A note that rings and the noise of a room start nothing.
  { const b = room(6, 0.002); pluck(b, 0.5, 82.4, 0.3, { decay: 0.3 }); found(hear(b), [0.5], 0.006, 'one long note'); }
  eq(hear(room(6, 0.01)).length, 0, 'room noise is no note');
  // The size of the blocks changes nothing, and a frame number sets the clock.
  { const b = room(2), want = [0.5, 1.2]; want.forEach((t, i) => pluck(b, t, 110, 0.3, { until: want[i + 1] })); const a = hear(b);
    eq(hear(b, 60, 128), a, 'blocks of 128'); eq(hear(b, 60, RATE * 2), a, 'one block');
    const reader = R.noteStarts(RATE), later = []; for (let i = 0; i < b.length; i += 1024) later.push(...reader.push(b.subarray(i, i + 1024), 10 * RATE + i));
    eq(later.map(s => Math.round((s.t - 10) * 1e6)), a.map(s => Math.round(s.t * 1e6)), 'a frame number moves the clock'); ok(a.every(s => s.level > 0.05), 'a start has a level'); }

  // The score of note starts: as for taps, and a quiet extra start is no mistake.
  { const s = R.scoreStarts([1, 2], [{ t: 1.01, level: 1 }, { t: 1.5, level: 0.1 }, { t: 2.02, level: 0.8 }]);
    eq(s.ok, true, 'a quiet extra start is forgiven'); eq(s.quiet, 1); eq(s.extra, []); near(s.each[1].offset, 0.02, 'the offset of the second note'); }
  { const s = R.scoreStarts([1, 2], [{ t: 1.01, level: 1 }, { t: 1.5, level: 0.6 }, { t: 2.02, level: 0.8 }]); eq(s.ok, false, 'a loud extra start is a mistake'); eq(s.extra, [1.5]); }
  { const s = R.scoreStarts([1, 2, 3], [{ t: 1, level: 1 }, { t: 3.05, level: 1 }]); eq(s.missed, [2], 'a note without a start'); eq(s.each.map(e => e.offset === null), [false, true, false]); eq(s.ok, false); }
  { const taps = [0.98, 2.03, 2.5], a = R.scoreTaps([1, 2], taps), b = R.scoreStarts([1, 2], taps.map(t => ({ t, level: 1 }))); eq([b.hits, b.missed, b.extra, b.ok], [a.hits, a.missed, a.extra, a.ok], 'taps score the same in both'); }
}

console.log(`rhythm: ${checks} checks passed`);
