/* Ear drills: intervals, scale degrees in a key, chord quality, progressions. */
(function (root) {
  'use strict';
  const GT = root.GT;
  const T = GT.theory, A = GT.audio, FB = GT.fretboard;
  const { h, store, pick } = GT;
  const D = GT.drills;
  const randInt = (lo, hi) => lo + Math.floor(Math.random() * (hi - lo + 1));
  const name = midi => T.PC_PLAIN[T.mod(midi)];
  const DIR_TEXT = { up: 'up', down: 'down', harmonic: 'together' };
  const an = word => (/^[aeiou]/i.test(word) ? 'an ' : 'a ') + word;

  // ---------- intervals ----------
  const INTERVAL_STAGES = [[7, 4, 12, 5], [3, 2, 1], [9, 8, 6], [10, 11]];
  const DIRECTIONS = ['up', 'down', 'harmonic', 'mixed'];
  const intervalLabel = semi => semi === 12 ? '8' : semi === 6 ? '♭5' : T.intervalBySemi(semi).label;
  // Spell both notes from the lower one, so a minor 3rd always looks like a third.
  function intervalNames(q) {
    const low = Math.min(q.root, q.target);
    const lowName = name(low);
    const highName = q.semi === 0 ? lowName : T.spell(lowName, intervalLabel(q.semi));
    return q.target >= q.root ? [lowName, highName] : [highName, lowName];
  }
  function playInterval(a, b, dir, gap = 0.62) {
    if (dir === 'harmonic') { A.notes([a, b], 'together', 0, 1.4); return 0; }
    A.note(a, 0, 0.9); A.note(b, gap, 1.1);
    return gap;
  }
  // The guitar position closest to the root for the second note.
  function guitarPlace(midi, near) {
    const t = GT.openStrings();
    let best = null;
    for (let s = 0; s < t.length; s++) {
      const f = midi - t[s];
      if (f < 0 || f > 15) continue;
      const cost = near ? Math.abs(f - near.fret) * 1.2 + Math.abs(s - near.string) : f;
      if (!best || cost < best.cost) best = { string: s, fret: f, cost };
    }
    return best;
  }
  // The first notes of a question, low to high: 47 to 62 for an interval up, 55 to 69 for one down, and 55 to 62
  // for a note that stays. Name it and On the neck show the notes on the neck, so the range moves until both notes
  // are on the neck in use: a bass is lower than a guitar, and a capo takes the low notes away. Sing it keeps the
  // range of a voice on both sites.
  function rootRange(dir, kept, mode) {
    const [lo, hi, below, above] = kept ? [55, 62, 12, 12] : dir === 'down' ? [55, 69, 12, 0] : [47, 62, 0, 12];
    if (mode === 'sing') return [lo, hi];
    const t = GT.openStrings(), first = Math.min(...t) + below, last = Math.max(...t) + 15 - above;
    if (first > last) return [lo, hi];
    const width = Math.min(hi - lo, last - first), from = Math.min(Math.max(lo, first), last - width);
    return [from, from + width];
  }
  // On the neck: the places of a first note that have the second note on the same part of the neck, each with the
  // frets to show. The first note is not on the high string.
  function neckPlaces(root, target) {
    const t = GT.openStrings(), out = [];
    for (let string = 0; string < t.length - 1; string++) {
      const fret = root - t[string];
      if (fret < 0 || fret > 12) continue;
      const from = Math.max(0, fret - 5), to = Math.min(15, fret + 6);
      const fits = t.some((m, k) => target - m >= from && target - m <= to && !(k === string && target - m === fret));
      if (fits || target === root) out.push({ place: { string, fret }, from, to });
    }
    return out;
  }
  const where = p => `${FB.ordinal(GT.stringNumber(p.string))} string, ${p.fret === 0 ? (GT.capo() ? 'at the capo' : 'open') : 'fret ' + (p.fret + GT.capo())}`;
  const songFor = (semi, dir) => dir === 'harmonic' ? null : (T.INTERVAL_SONGS[semi] || {})[dir] || null;
  // After the answer, the notes of the interval light up on the answer neck while they sound. q.lit is set with
  // the answer, so no note lights while the question is open. second: the places of the second note, or none
  // for a note that the neck does not show.
  function lightInterval(q, second, dir = q.dir) {
    if (!q.lit) return;
    const at = dir === 'harmonic' ? 0 : 0.62;
    FB.light(q.lit.scope, [Object.assign({ at: 0 }, q.lit.root)].concat((second || []).map(p => Object.assign({ at }, p))), 0.45);
  }
  // Your answer, then the right one, on the same first note.
  function compareIntervals(q, chosenSemi, times = 1) {
    const other = q.dir === 'down' ? q.root - chosenSemi : q.root + chosenSemi;
    const gap = q.dir === 'harmonic' ? 1.5 : 1.8;
    A.silence();
    for (let k = 0; k < times; k++) {
      A.later(() => { playInterval(q.root, other, q.dir); lightInterval(q, null); }, 2 * gap * k * 1000);
      A.later(() => { playInterval(q.root, q.target, q.dir); lightInterval(q, q.lit && q.lit.targets); }, (2 * k + 1) * gap * 1000);
    }
    return 2 * gap * times;
  }

  D.add({
    id: 'ear-intervals', track: 'ear',
    title: 'Intervals by ear',
    blurb: 'Hear two notes and name the distance. Start with four intervals, the site adds the next ones when you are ready.',
    hint: 'Listen, then choose.',
    help: [
      `Name it: you hear two notes and choose the interval. Sing it: you see an interval, hear the first note, and sing the second before you check. On the neck: you hear the interval and tap the second note on the ${GT.instrument}.`,
      'Choose the intervals you practice in Options. Any set works as a start. With "Add intervals for me" on, the next group joins your set when you answer about 85 percent right. The order is: perfect 5th, major 3rd, octave and perfect 4th, then minor 3rd, major 2nd and minor 2nd, then the 6ths and the tritone, then the 7ths.',
      'Practice ascending first, then descending, then together. A right answer that takes more than 3 seconds still counts as not learned yet, so it comes back sooner. After a miss you hear your answer and the right one on the same note, and both intervals come back a few questions later.',
      'Hear all plays every interval of your set from the same first note, and lights each answer while it sounds. Use it when new intervals come in. After each answer, a song that starts with the interval helps you recall it.',
      'The first note changes with every question. If the intervals are hard to tell apart, set First note to Stays in Options: then every interval of a session starts on the same note, so you compare only the second notes. Go back to Changes when the answers come easily.',
      'Ten minutes a day works better than one long session.'
    ],
    defaults: { mode: 'identify', direction: 'up', root: 'each', auto: true, set: [7, 4, 12, 5] },
    stages: INTERVAL_STAGES,
    noun: 'intervals',
    nameOf: s => T.intervalBySemi(s).short,
    // The harder forms, in the order of the research notes: up first, then down, then both notes at once, then all three.
    grow(c) {
      const at = DIRECTIONS.indexOf(c.direction);
      return [['down', 'intervals downward'], ['harmonic', 'both notes together'], ['mixed', 'up, down and together in one session']]
        .map(([dir, name], i) => ({ id: 'dir:' + dir, kind: 'harder', name, done: at > i, patch: { direction: dir } }));
    },
    // Singing and playing take longer than naming. Self-graded singing has no speed limit.
    fastMs: c => ({ identify: 3000, sing: 60000, guitar: 7000 })[c.mode] || 3000,
    statsKey: c => c.mode,
    semis(c) { return c.set.slice().sort((a, b) => a - b); },
    pool(c) {
      const dirs = c.direction === 'mixed' ? ['up', 'down', 'harmonic'] : [c.direction];
      return this.semis(c).flatMap(s => dirs.map(d => `${s}:${d}`));
    },
    unlockText(added) { return `New intervals added: ${added.map(s => T.intervalBySemi(s).short).join(', ')}.`; },
    itemName(item) { const [s, d] = item.split(':'); return `${T.intervalBySemi(Number(s)).short} ${DIR_TEXT[d]}`; },
    make(item, c, session) {
      const [s, dir] = item.split(':');
      const semi = Number(s);
      // First note "Stays": one note for the whole session, from the range that fits up and down.
      const kept = c.root === 'same', onNeck = c.mode === 'guitar';
      const second = (root, d = dir, by = semi) => d === 'down' ? root - by : root + by;
      const [lo, hi] = rootRange(dir, kept, c.mode);
      const roots = Array.from({ length: hi - lo + 1 }, (_, k) => lo + k);
      if (kept && (session.count === 0 || session.rootMidi === undefined)) {
        // On the neck, the note that stays has a place for every interval in the directions of the session.
        const dirs = c.direction === 'mixed' ? ['up', 'down', 'harmonic'] : [c.direction];
        const good = onNeck ? roots.filter(r => dirs.every(d => T.INTERVALS.every(i => neckPlaces(r, second(r, d, i.semi)).length))) : roots;
        session.rootMidi = pick(good.length ? good : roots);
      }
      const q = { semi, dir, root: kept ? session.rootMidi : pick(roots), mode: c.mode };
      if (onNeck) {
        // Place the first note so that the second one is on the same part of the neck. A kept first note changes
        // only if none of its places fits, in an unusual tuning.
        const fit = roots.filter(r => neckPlaces(r, second(r)).length);
        if (!fit.includes(q.root) && fit.length) q.root = pick(fit);
        if (fit.length) Object.assign(q, pick(neckPlaces(q.root, second(q.root))));
        else {
          // No first note fits, as in an unusual tuning: both notes are on the low string then.
          const fret = dir === 'down' ? 12 : 0;
          Object.assign(q, { root: GT.openStrings()[0] + fret, place: { string: 0, fret }, from: 0, to: 15 });
        }
      }
      q.target = second(q.root);
      return q;
    },
    render(q, ui) {
      const iv = T.intervalBySemi(q.semi);
      const replay = () => ui.play();
      if (q.mode === 'sing') {
        ui.title(`Sing ${an(iv.name.toLowerCase())} ${q.dir === 'harmonic' ? 'up' : DIR_TEXT[q.dir]}`);
        ui.sub(`From ${name(q.root)}. Sing the second note, then press Check to hear it.`);
        ui.actions([['▶ First note', () => ui.play(), 'R'], ['▶ Check', () => ui.play(() => playInterval(q.root, q.target, q.dir === 'harmonic' ? 'up' : q.dir))]]);
        ui.choices([{ value: 'yes', main: 'I sang it right' }, { value: 'no', main: 'I was off' }]);
        return;
      }
      if (q.mode === 'guitar') {
        ui.title('Play the second note');
        ui.sub(`You hear the interval ${q.dir === 'harmonic' ? 'as one sound' : DIR_TEXT[q.dir]}. The first note is marked. Tap the second note.`);
        ui.actions([['▶ Replay', replay, 'R']]);
        ui.noChoices();
        ui.board.replaceChildren(ui.neck([{ string: q.place.string, fret: q.place.fret, kind: 'root', label: name(q.root) }], { from: q.from, to: q.to, onPress: (s, f, midi) => { if (!ui.canAnswer()) return; q.tapped = { string: s, fret: f }; A.note(midi, 0, 0.8); ui.submit(midi); }, label: 'Tap the second note' }));
        return;
      }
      ui.title('Which interval?');
      ui.sub(q.dir === 'harmonic' ? 'Both notes together.' : q.dir === 'down' ? 'Descending: the second note is lower.' : 'Ascending: the second note is higher.');
      const semis = this.semis(ui.config);
      // Hear all: every interval of the set from the same first note, each answer lit while it sounds.
      const tour = () => {
        if (!ui.session.answered) q.assisted = true;
        A.silence();
        const tiles = ui.answers.querySelectorAll('.answer');
        const step = q.dir === 'harmonic' ? 1.6 : 1.9;
        semis.forEach((semi, i) => A.later(() => {
          tiles.forEach((t, k) => t.classList.toggle('is-playing', k === i));
          playInterval(q.root, q.dir === 'down' ? q.root - semi : q.root + semi, q.dir);
        }, i * step * 1000));
        // The light goes out at the end, or at once when another sound cuts the tour.
        const dark = () => tiles.forEach(t => t.classList.remove('is-playing'));
        A.later(dark, semis.length * step * 1000, dark);
      };
      ui.actions([['▶ Replay', replay, 'R'], ['▶ First note', () => A.note(q.root, 0, 1)], ['▶ Hear all', tour, 'H']]);
      q.tour = tour;
      ui.choices(semis.map(s => ({ value: s, main: T.intervalBySemi(s).short, sub: T.intervalBySemi(s).name })));
    },
    onKey(e, q) { if (q && q.tour && (e.key === 'h' || e.key === 'H')) { e.preventDefault(); q.tour(); } },
    play(q, what) {
      if (!q) return 0;
      if (q.mode === 'sing') { A.note(q.root, 0, 1.2); return 0; }
      // The sound first: a new sound from a tap takes away the lights that wait.
      const gap = playInterval(q.root, q.target, q.dir);
      lightInterval(q, q.lit && q.lit.targets);
      return gap;
    },
    check(q, v) {
      if (q.mode === 'sing') return v === 'yes';
      if (q.mode === 'guitar') return Number(v) === q.target;
      return Number(v) === q.semi;
    },
    feedback(q, v, correct, ui) {
      const iv = T.intervalBySemi(q.semi);
      const [a, b] = intervalNames(q);
      if (q.mode === 'sing') return { text: `${iv.name}: ${a} to ${b}.`, actions: [['▶ Hear it', () => playInterval(q.root, q.target, q.dir === 'harmonic' ? 'up' : q.dir)]] };
      const place1 = q.place || guitarPlace(q.root);
      const place2 = q.mode === 'guitar' && correct ? null : guitarPlace(q.target, place1);
      const markers = place1 ? [{ string: place1.string, fret: place1.fret, kind: 'root', label: a }] : [];
      if (q.mode === 'guitar') {
        const t = GT.openStrings();
        if (!correct) {
          for (let s = 0; s < t.length; s++) { const f = q.target - t[s]; if (f >= q.from && f <= q.to && !(s === place1.string && f === place1.fret)) markers.push({ string: s, fret: f, kind: 'correct', label: b }); }
          const given = Number(v);
          if (q.tapped) markers.push({ string: q.tapped.string, fret: q.tapped.fret, kind: 'wrong', label: name(given) });
          ui.board.replaceChildren(ui.neck(markers, { from: q.from, to: q.to, label: 'Answer', links: markers.filter(m => m.kind === 'correct').map(m => ({ points: [place1, m], cls: 'is-answer' })) }));
          q.lit = { scope: ui.board, root: place1, targets: markers.filter(m => m.kind === 'correct') };
          const diff = Math.abs(given - q.root);
          const givenIv = diff <= 12 ? T.intervalBySemi(diff) : null;
          return {
            text: `You played ${name(given)}${givenIv ? `, ${an(givenIv.name.toLowerCase())} ${given >= q.root ? 'up' : 'down'}` : ''}. The ${iv.name.toLowerCase()} is ${b}, marked green.`,
            actions: [['▶ Replay', () => this.play(q)], ['▶ Yours', () => { const dir = q.dir === 'harmonic' ? 'up' : q.dir; playInterval(q.root, given, dir); lightInterval(q, q.tapped ? [q.tapped] : null, dir); }]]
          };
        }
        return { text: `${iv.name}: ${a} to ${b}.` };
      }
      // The two notes on the neck, joined by a line, in the result box: the answers above stay where they are.
      // A note that the neck in use does not have: the result comes without the picture.
      let visual = null;
      if (place1 && place2) {
        markers.push({ string: place2.string, fret: place2.fret, kind: FB.degreeKind(intervalLabel(q.semi)) === 'root' ? 'correct' : FB.degreeKind(intervalLabel(q.semi)), label: b });
        const lo = Math.min(place1.fret, place2.fret), hi = Math.max(place1.fret, place2.fret);
        visual = ui.neck(markers, { from: Math.max(0, lo - 1), to: Math.min(15, Math.max(hi + 1, lo + 4)), turn: false, links: [{ points: [place1, place2], cls: 'is-answer' }], label: `Where the interval is on the ${GT.instrument}` });
        q.lit = { scope: visual, root: place1, targets: [place2] };
      }
      const song = songFor(q.semi, q.dir);
      const frets = q.semi === 0 ? 'the same note' : `${q.semi} fret${q.semi > 1 ? 's' : ''} apart on one string`;
      const text = `${a} to ${b}: ${frets}.${visual ? ` On the neck: ${where(place1)} to ${where(place2)}.` : ''}${song ? ` Think of ${song}.` : ''}`;
      const actions = [['▶ Replay', () => this.play(q)]];
      if (!correct) {
        actions.unshift(['▶ Compare', () => compareIntervals(q, Number(v), 2)]);
        // After a miss you hear your answer and the right one at once.
        A.later(() => compareIntervals(q, Number(v), 1), 450);
      }
      return {
        title: correct ? iv.name : `It was ${an(iv.name.toLowerCase())}`,
        sub: correct ? null : `You chose ${T.intervalBySemi(Number(v)).name.toLowerCase()}. Hear yours, then the right one.`,
        text, visual, actions
      };
    },
    // The interval you chose in place of the right one: the runner asks it again soon and keeps the pair.
    confused: (q, v) => q.mode === 'identify' ? `${v}:${q.dir}` : null,
    options(c, set) {
      return h('div', { class: 'opts' },
        D.field('Mode', GT.segmented('Mode', [['identify', 'Name it'], ['sing', 'Sing it'], ['guitar', 'On the neck']], c.mode, v => set({ mode: v }))),
        D.field('Direction', GT.segmented('Direction', [['up', 'Up'], ['down', 'Down'], ['harmonic', 'Together'], ['mixed', 'Mixed']], c.direction, v => set({ direction: v }))),
        D.field('First note', GT.segmented('First note', [['each', 'Changes'], ['same', 'Stays']], c.root === 'same' ? 'same' : 'each', v => set({ root: v }))),
        D.pickset('Intervals', T.INTERVALS.map(i => ({ value: i.semi, main: i.short, sub: i.name })), c.set, v => set({ set: v })));
    }
  });

  // ---------- scale degrees in a key ----------
  const DEGREE_STAGES = [['1', '3', '5'], ['2', '4'], ['6', '7'], ['♭3', '♭7', '♭6', '♭2', '♯4']];
  const SOLFEGE = { '1': 'do', '2': 're', '3': 'mi', '4': 'fa', '5': 'sol', '6': 'la', '7': 'ti', '♭2': 'ra', '♭3': 'me', '♯4': 'fi', '♭6': 'le', '♭7': 'te' };
  const RESOLVE = { '1': [0], '2': [2, 0], '3': [4, 2, 0], '4': [5, 4, 2, 0], '5': [7, 9, 11, 12], '6': [9, 11, 12], '7': [11, 12], '♭2': [1, 0], '♭3': [3, 2, 0], '♯4': [6, 7, 9, 11, 12], '♭6': [8, 7, 9, 11, 12], '♭7': [10, 11, 12] };
  const KEY_NAMES = ['C', 'D♭', 'D', 'E♭', 'E', 'F', 'F♯', 'G', 'A♭', 'A', 'B♭', 'B'];
  function cadence(keyPc) {
    const chords = [[0, 4, 7], [5, 9, 0], [7, 11, 2], [0, 4, 7]];
    let v = null;
    const seq = chords.map(c => { v = T.voiceLead(c.map(x => T.mod(keyPc + x)), v, 52, 70); return [A.bass(keyPc + c[0])].concat(v); });
    A.chordSequence(seq, 132, 1);
    return seq.length * 60 / 132;
  }
  D.add({
    id: 'ear-degrees', track: 'ear',
    title: 'Scale degrees by ear',
    blurb: 'A short cadence sets the key, then one note. Name its degree in the key.',
    hint: 'Hear the note against the key, not against the last note.',
    help: [
      'The cadence I–IV–V–I tells your ear where "home" is. Then one note sounds. Name its degree: 1 is home, 5 is the fifth, and so on. After you answer, the note walks back home, so you hear how it wants to resolve.',
      'This trains the function of a note in a key, which is how you hear melodies and solos. Start with 1, 3 and 5. The 2nd and 4th come next, then the 6th and 7th, then notes outside the key.',
      'The key changes every question by default, so you learn the sound of the degree, not a fixed pitch.'
    ],
    defaults: { auto: true, set: ['1', '3', '5'], keyChange: 'each' },
    stages: DEGREE_STAGES,
    noun: 'degrees',
    fastMs: 3500,
    labels(c) {
      return c.set.slice().sort((a, b) => T.parseDegree(a).semi - T.parseDegree(b).semi);
    },
    pool(c) { return this.labels(c); },
    unlockText(added) { return `New degrees added: ${added.join(', ')}.`; },
    itemName: item => `${item} (${SOLFEGE[item]})`,
    make(item, c, session) {
      if (c.keyChange === 'each' || session.keyPc === undefined || session.count % 10 === 0) session.keyPc = randInt(0, 11);
      const keyPc = session.keyPc;
      const semi = T.parseDegree(item).semi;
      let midi = 60 + T.mod(keyPc + semi);
      if (midi > 74) midi -= 12;
      return { label: item, semi, keyPc, midi, tonic: midi - semi };
    },
    render(q, ui) {
      ui.title('Which degree?');
      ui.sub(`Key of ${KEY_NAMES[q.keyPc]} major.`);
      ui.actions([['▶ Replay', () => ui.play(), 'R'], ['▶ Note only', () => ui.play(() => { A.note(q.midi, 0, 1.2); })], ['▶ Cadence', () => cadence(q.keyPc)]]);
      ui.choices(this.labels(ui.config).map(l => ({ value: l, main: l, sub: SOLFEGE[l] })));
    },
    play(q) {
      if (!q) return 0;
      const len = cadence(q.keyPc);
      A.note(q.midi, len + 0.35, 1.4);
      return len + 0.35;
    },
    check: (q, v) => v === q.label,
    confused: (q, v) => v,
    feedback(q, v, correct) {
      const noteName = T.spell(KEY_NAMES[q.keyPc], q.label);
      const resolve = () => RESOLVE[q.label].forEach((s, i) => A.note(q.tonic + s, i * 0.42, i === RESOLVE[q.label].length - 1 ? 1.2 : 0.4));
      A.later(resolve, 350);
      return {
        hold: 0.35 + RESOLVE[q.label].length * 0.42 + 1,
        text: `${correct ? '' : `You chose ${v}. `}It was ${q.label} (${SOLFEGE[q.label]}), the note ${noteName} in ${KEY_NAMES[q.keyPc]} major. Hear it go home.`,
        actions: [['▶ Resolve', resolve], ['▶ Replay', () => this.play(q)]].concat(correct ? [] : [['▶ Yours', () => { const s = T.parseDegree(v).semi; A.note(q.midi, 0, 1); A.note(q.tonic + s + (q.midi - q.tonic - q.semi), 1.2, 1.2); }]])
      };
    },
    options(c, set) {
      return h('div', { class: 'opts' },
        D.field('New key', GT.segmented('New key', [['each', 'Every question'], ['ten', 'Every 10 questions']], c.keyChange, v => set({ keyChange: v }))),
        D.pickset('Degrees', Object.keys(SOLFEGE).sort((a, b) => T.parseDegree(a).semi - T.parseDegree(b).semi).map(l => ({ value: l, main: l, sub: SOLFEGE[l] })), c.set, v => set({ set: v })));
    }
  });

  // ---------- chord quality ----------
  const CHORD_STAGES = [['major', 'minor'], ['dim', 'aug'], ['7', 'maj7', 'm7'], ['m7b5', 'dim7']];
  D.add({
    id: 'ear-chords', track: 'ear',
    title: 'Chord quality by ear',
    blurb: 'Major or minor first, then diminished and augmented, then seventh chords.',
    hint: 'Listen for the third first, then the fifth and the seventh.',
    help: [
      'You hear one chord on a random root. Name its quality. Press Arpeggio to hear the notes one by one.',
      'With inversions on, a triad can have its third or fifth in the bass. The quality stays the same.',
      'After a miss, Compare plays your answer and the right chord on the same root.'
    ],
    defaults: { auto: true, set: ['major', 'minor'], inversions: false },
    stages: CHORD_STAGES,
    noun: 'chords',
    nameOf: id => T.chordById(id).name.toLowerCase(),
    grow: c => [{ id: 'inversions', kind: 'harder', name: 'inverted triads', done: !!c.inversions, patch: { inversions: true } }],
    fastMs: 3500,
    statsKey: c => c.inversions ? 'inv' : 'root',
    ids(c) { return CHORD_STAGES.flat().filter(id => c.set.includes(id)); },
    pool(c) { return this.ids(c); },
    unlockText(added) { return `New chords added: ${added.map(id => T.chordById(id).name.toLowerCase()).join(', ')}.`; },
    itemName: item => T.chordById(item).name,
    voicing(chordId, rootMidi, inversion) {
      const semis = T.chordById(chordId).toneList.map(t => t.semi);
      const rotated = semis.slice(inversion).concat(semis.slice(0, inversion).map(s => s + 12));
      return rotated.map(s => rootMidi + s);
    },
    make(item, c) {
      const triad = T.chordById(item).toneList.length === 3;
      const inversion = c.inversions && triad ? randInt(0, 2) : 0;
      const rootMidi = randInt(48, 58);
      return { id: item, rootMidi, inversion, midis: this.voicing(item, rootMidi, inversion) };
    },
    render(q, ui) {
      ui.title('Which chord?');
      ui.sub(ui.config.inversions ? 'Triads may be inverted.' : 'Root position.');
      ui.actions([['▶ Replay', () => ui.play(), 'R'], ['▶ Arpeggio', () => ui.play(() => { A.notes(q.midis, 'up', 0.32, 0.9); return 0.32 * (q.midis.length - 1); })]]);
      ui.choices(this.ids(ui.config).map(id => ({ value: id, main: T.chordById(id).name, sub: T.chordById(id).tones })));
    },
    // A slow strum from the low note up, as the chords of the Library: in one block of sound the notes merge.
    play(q) { if (q) A.notes(q.midis, 'strum', 0, 1.8); return 0.25; },
    check: (q, v) => v === q.id,
    confused: (q, v) => v,
    feedback(q, v, correct) {
      const c = T.chordById(q.id);
      const rootName = name(q.rootMidi);
      const notes = T.tonesOn(rootName, c).map(t => t.name).join(' ');
      return {
        text: `${correct ? '' : `You chose ${T.chordById(v).name.toLowerCase()}. `}It was ${T.chordName(rootName, c)} (${c.name.toLowerCase()}, ${c.tones}): ${notes}${q.inversion ? ', ' + T.INVERSIONS[q.inversion].toLowerCase() : ''}.`,
        actions: (correct ? [] : [['▶ Compare', () => {
          const mine = this.voicing(v, q.rootMidi, Math.min(q.inversion, T.chordById(v).toneList.length - 1));
          A.silence();
          A.notes(mine, 'strum', 0, 1.5);
          A.later(() => A.notes(q.midis, 'strum', 0, 1.5), 2000);
        }]]).concat([['▶ Arpeggio', () => A.notes(q.midis, 'up', 0.32, 0.9)]])
      };
    },
    options(c, set) {
      return h('div', { class: 'opts' },
        h('label', { class: 'row', style: 'gap:8px' }, h('input', { type: 'checkbox', checked: c.inversions, onchange: e => set({ inversions: e.target.checked }) }), 'Invert triads'),
        D.pickset('Chords', CHORD_STAGES.flat().map(id => ({ value: id, main: T.chordById(id).name, sub: T.chordById(id).tones })), c.set, v => set({ set: v })));
    }
  });

  // ---------- scales ----------
  // One scale, up and down on a random root. Major and minor first: the third tells them apart. Then the two
  // pentatonic scales, then the modes that differ from major or minor by one note.
  const SCALE_STAGES = [['major', 'minor'], ['minor-pentatonic', 'major-pentatonic'], ['dorian', 'mixolydian', 'harmonic-minor'], ['blues', 'phrygian', 'lydian']];
  const scaleName = id => T.scaleById(id).name.replace(/ \(.*\)$/, '');
  D.add({
    id: 'ear-scales', track: 'ear',
    title: 'Scale by ear',
    blurb: 'Major or minor first, then the pentatonic scales, then the modes.',
    hint: 'Listen for the third first. Then listen for the one note that sets a mode apart.',
    help: [
      'You hear one scale, up and down, on a random root. Name it.',
      'A pentatonic scale has five notes: you hear two gaps in it. A mode is a major or minor scale with one note changed.',
      'After a miss, Compare plays your answer and the right scale on the same root.'
    ],
    defaults: { auto: true, set: ['major', 'minor'] },
    stages: SCALE_STAGES,
    noun: 'scales',
    nameOf: id => scaleName(id).toLowerCase(),
    fastMs: 6000,
    ids(c) { return SCALE_STAGES.flat().filter(id => c.set.includes(id)); },
    pool(c) { return this.ids(c); },
    unlockText(added) { return `New scales added: ${added.map(id => scaleName(id).toLowerCase()).join(', ')}.`; },
    itemName: item => scaleName(item),
    notes(id, rootMidi) { const up = T.scaleById(id).toneList.map(t => rootMidi + t.semi).concat(rootMidi + 12); return up.concat(up.slice(0, -1).reverse()); },
    make(item) { const rootMidi = randInt(48, 57); return { id: item, rootMidi, midis: this.notes(item, rootMidi) }; },
    render(q, ui) {
      ui.title('Which scale?');
      ui.sub('Up and down from the root.');
      ui.actions([['▶ Replay', () => ui.play(), 'R']]);
      ui.choices(this.ids(ui.config).map(id => ({ value: id, main: scaleName(id), sub: T.scaleById(id).tones })));
    },
    // The clock starts when the scale has reached its top.
    play(q) { if (!q) return 0; A.notes(q.midis, 'up', 0.26, 0.4); return (q.midis.length + 1) / 2 * 0.26; },
    check: (q, v) => v === q.id,
    confused: (q, v) => v,
    feedback(q, v, correct) {
      const sc = T.scaleById(q.id), rootName = name(q.rootMidi);
      return {
        text: `${correct ? '' : `You chose ${scaleName(v).toLowerCase()}. `}It was ${rootName} ${scaleName(q.id).toLowerCase()} (${sc.tones}): ${T.tonesOn(rootName, sc).map(t => t.name).join(' ')}.`,
        actions: (correct ? [] : [['▶ Compare', () => {
          const mine = this.notes(v, q.rootMidi);
          A.silence();
          A.notes(mine, 'up', 0.22, 0.4);
          A.later(() => A.notes(q.midis, 'up', 0.22, 0.4), mine.length * 220 + 600);
        }]]).concat([['▶ Replay', () => this.play(q)], ['Open in Library', () => GT.go(`library/scales/${q.id}/${GT.rootSlug(rootName)}`)]])
      };
    },
    options(c, set) {
      return h('div', { class: 'opts' },
        D.pickset('Scales', SCALE_STAGES.flat().map(id => ({ value: id, main: scaleName(id), sub: T.scaleById(id).tones })), c.set, v => set({ set: v })));
    }
  });

  // ---------- progressions ----------
  const NUMERAL_STAGES = [['I', 'IV', 'V'], ['vi'], ['ii'], ['iii']];
  // The chords of the drill, by the step of the scale they stand on. Your set holds the names of the major key.
  // In a minor key each one stands for the chord in the same place of the list: i, iv and v first, then ♭VI,
  // ♭VII and ♭III. The names are those of the Keys page.
  const NUMERAL_DEGREE = { I: 0, ii: 1, iii: 2, IV: 3, V: 4, vi: 5, i: 0, '♭III': 2, iv: 3, v: 4, '♭VI': 5, '♭VII': 6 };
  const MAJOR_NUMERALS = ['I', 'ii', 'iii', 'IV', 'V', 'vi'];
  const IN_MINOR = { I: 'i', ii: '♭VII', iii: '♭III', IV: 'iv', V: 'v', vi: '♭VI' };
  const numeralIn = (n, c) => c.key === 'minor' ? IN_MINOR[n] : n;
  const modeOf = numerals => numerals[0] === 'i' ? 'minor' : 'major';
  // The name of a key: a minor key is spelled as on the circle of fifths (C♯ minor, not D♭ minor).
  const keyName = (keyPc, mode) => mode === 'minor' ? T.CIRCLE.find(e => T.pcOf(e.minor) === keyPc).minor : KEY_NAMES[keyPc];
  function progressionChords(keyPc, numerals) {
    const scale = T.scaleById(modeOf(numerals)).toneList;
    let v = null;
    return numerals.map(n => {
      const d = NUMERAL_DEGREE[n];
      const pcs = [0, 2, 4].map(k => T.mod(keyPc + scale[(d + k) % 7].semi));
      v = T.voiceLead(pcs, v, 52, 72);
      return [A.bass(pcs[0])].concat(v);
    });
  }
  const listed = k => k === 2 ? '2 and 3' : '2, 3 and 4';
  D.add({
    id: 'ear-progressions', track: 'ear',
    title: 'Progressions by ear',
    blurb: 'Three or four chords in a key. The first is the chord of the key. Name the others.',
    hint: 'Follow the bass note, and feel whether each chord moves away from home or back.',
    help: [
      'Four chords play in a key, or three if you choose that in Options. The first chord is always the chord of the key: I in a major key, i in a minor key. Name the other chords with the buttons or the number keys, in order. Backspace removes the last one.',
      'Start with I, IV and V. Then vi, ii and iii join. The key changes every question.',
      'Options have minor keys and a shorter question of three chords. A minor key starts with i, iv and v. Then ♭VI, ♭VII and ♭III join.',
      'Tip: V pulls back to I. IV sounds open, a step away from home. vi sounds like a sad relative of I.'
    ],
    defaults: { auto: true, set: ['I', 'IV', 'V'], key: 'major', count: 4 },
    stages: NUMERAL_STAGES,
    noun: 'chords',
    nameOf: (n, c) => numeralIn(n, c),
    grow: c => [{ id: 'minor', kind: 'harder', name: 'minor keys', done: c.key === 'minor', patch: { key: 'minor' } }],
    fastMs: 12000,
    advanceMs: 1600,
    numerals(c) { return MAJOR_NUMERALS.filter(n => c.set.includes(n)).map(n => numeralIn(n, c)); },
    pool(c) {
      const nums = this.numerals(c), out = [], count = c.count === 3 ? 3 : 4;
      const walk = (seq) => { if (seq.length === count) { out.push(seq.join('-')); return; } for (const n of nums) if (n !== seq[seq.length - 1]) walk(seq.concat(n)); };
      walk([numeralIn('I', c)]);
      return out;
    },
    unlockText(added, c) { return `New chords added: ${added.map(n => c ? numeralIn(n, c) : n).join(', ')}.`; },
    itemName: item => item.replace(/-/g, ' '),
    make(item) {
      const keyPc = randInt(0, 11);
      const numerals = item.split('-'), mode = modeOf(numerals);
      return { keyPc, mode, numerals, chords: progressionChords(keyPc, numerals), entered: [] };
    },
    render(q, ui) {
      const rest = q.numerals.length - 1, first = q.numerals[0];
      const inKey = T.diatonic(keyName(q.keyPc, q.mode), q.mode);
      ui.title(`Name chords ${listed(rest)}`);
      ui.sub(`Key of ${keyName(q.keyPc, q.mode)} ${q.mode}. The first chord is ${first}.`);
      ui.actions([['▶ Replay', () => ui.play(), 'R']]);
      ui.noChoices();
      const slots = h('div', { class: 'chips slots' });
      const nums = this.numerals(ui.config);
      const drawSlots = () => slots.replaceChildren(...q.numerals.map((n, i) => h('span', { class: 'chip', 'aria-current': String(i === q.entered.length + 1) }, i === 0 ? first : (q.entered[i - 1] || '?'))));
      const add = n => {
        if (!ui.canAnswer() || q.done || q.entered.length >= rest) return;
        q.entered.push(n); drawSlots();
        if (q.entered.length === rest) { q.done = true; ui.submit([first].concat(q.entered).join('-')); }
      };
      q.add = add;
      q.back = () => { if (!q.done) { q.entered.pop(); drawSlots(); } };
      drawSlots();
      const tiles = h('div', { class: 'answers' }, nums.map((n, i) => h('button', { type: 'button', class: 'answer', onclick: () => add(n) }, h('b', null, n), h('span', null, inKey[NUMERAL_DEGREE[n]].name), h('span', { class: 'kbd', 'aria-hidden': 'true' }, D.KEYS[i]))));
      ui.board.replaceChildren(slots, tiles,
        h('button', { type: 'button', class: 'btn btn-text', style: 'margin-top:10px', onclick: () => q.back() }, 'Undo', h('span', { class: 'kbd' }, '⌫')));
      ui.even(tiles);
    },
    onKey(e, q, ui) {
      if (!q || q.done) return;
      if (e.key === 'Backspace') { e.preventDefault(); q.back(); return; }
      const i = D.KEYS.indexOf(e.key), nums = this.numerals(ui.config);
      if (i >= 0 && nums[i]) { e.preventDefault(); q.add(nums[i]); }
    },
    play(q) { if (!q) return 0; return A.chordSequence(q.chords, 96, 2); },
    check: (q, v) => v === q.numerals.join('-'),
    confused: (q, v) => v,
    feedback(q, v, correct, ui) {
      const inKey = T.diatonic(keyName(q.keyPc, q.mode), q.mode);
      const chordNames = q.numerals.map(n => inKey[NUMERAL_DEGREE[n]].name);
      const given = String(v).split('-');
      ui.board.querySelectorAll('.answer').forEach(b => { b.disabled = true; });
      const slots = ui.board.querySelector('.chips');
      slots.replaceChildren(...q.numerals.map((n, i) => h('span', { class: 'chip', style: `border-color:${given[i] === n ? 'var(--ok)' : 'var(--bad)'}` }, given[i] === n ? n : `${given[i]} → ${n}`)));
      return {
        text: `It was ${q.numerals.join(' ')}: ${chordNames.join(' ')}.`,
        actions: [['▶ Replay', () => this.play(q)]].concat(correct ? [] : [['▶ Yours', () => A.chordSequence(progressionChords(q.keyPc, given), 96, 2)]])
      };
    },
    options(c, set) {
      return h('div', { class: 'opts' },
        D.field('Key', GT.segmented('Key', [['major', 'Major'], ['minor', 'Minor']], c.key === 'minor' ? 'minor' : 'major', v => set({ key: v }))),
        D.field('Length', GT.segmented('Length', [[3, '3 chords'], [4, '4 chords']], c.count === 3 ? 3 : 4, v => set({ count: v }))),
        D.pickset('Chords', MAJOR_NUMERALS.map(n => ({ value: n, main: numeralIn(n, c) })), c.set, v => set({ set: v.includes('I') ? v : ['I'].concat(v) }), 2));
    }
  });
})(window);
