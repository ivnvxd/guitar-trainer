/* Music theory core: note spelling, scales, chords, keys, guitar shapes.
   Plain script: it defines window.GT.theory, and module.exports under Node for the tests. */
(function (root) {
  'use strict';

  const LETTERS = ['C', 'D', 'E', 'F', 'G', 'A', 'B'];
  const LETTER_PC = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };
  const MAJOR_STEPS = [0, 2, 4, 5, 7, 9, 11];
  const SHARP = '♯', FLAT = '♭';
  const mod = (n, m = 12) => ((n % m) + m) % m;

  // Root names offered in pickers. Enharmonic pairs stay separate, so the spelling follows the choice.
  const ROOTS = ['C', 'C♯', 'D♭', 'D', 'D♯', 'E♭', 'E', 'F', 'F♯', 'G♭', 'G', 'G♯', 'A♭', 'A', 'A♯', 'B♭', 'B'];
  const PC_SHARP = ['C', 'C♯', 'D', 'D♯', 'E', 'F', 'F♯', 'G', 'G♯', 'A', 'A♯', 'B'];
  const PC_FLAT = ['C', 'D♭', 'D', 'E♭', 'E', 'F', 'G♭', 'G', 'A♭', 'A', 'B♭', 'B'];
  // One name per pitch class for places with no key context (ear training, the note map).
  const PC_PLAIN = ['C', 'C♯', 'D', 'E♭', 'E', 'F', 'F♯', 'G', 'A♭', 'A', 'B♭', 'B'];

  function accidentalText(n) {
    return n > 0 ? SHARP.repeat(n) : FLAT.repeat(-n);
  }
  function parseNote(name) {
    const letter = name[0].toUpperCase();
    let acc = 0;
    for (const ch of name.slice(1)) { if (ch === SHARP || ch === '#') acc++; else if (ch === FLAT || ch === 'b') acc--; }
    return { letter, acc, pc: mod(LETTER_PC[letter] + acc) };
  }
  const pcOf = name => parseNote(name).pc;
  const pcName = (pc, flats = false) => (flats ? PC_FLAT : PC_SHARP)[mod(pc)];

  // A degree label such as "1", "♭3", "♯11" or "♭♭7".
  function parseDegree(label) {
    let i = 0, acc = 0;
    while (label[i] === FLAT || label[i] === SHARP) { acc += label[i] === SHARP ? 1 : -1; i++; }
    const num = Number(label.slice(i));
    const step = mod(num - 1, 7);
    const semi = MAJOR_STEPS[step] + 12 * Math.floor((num - 1) / 7) + acc;
    return { label, num, step, acc, semi };
  }
  // The note name of a degree above a root, spelled from the root letter.
  function spell(rootName, degreeLabel) {
    const r = parseNote(rootName), d = parseDegree(degreeLabel);
    const letter = LETTERS[mod(LETTERS.indexOf(r.letter) + d.step, 7)];
    const pc = mod(r.pc + d.semi);
    const acc = mod(pc - LETTER_PC[letter] + 6) - 6;
    return letter + accidentalText(acc);
  }

  const INTERVALS = [
    { id: 'P1', semi: 0, label: '1', name: 'Unison', short: 'P1' },
    { id: 'm2', semi: 1, label: '♭2', name: 'Minor 2nd', short: 'm2' },
    { id: 'M2', semi: 2, label: '2', name: 'Major 2nd', short: 'M2' },
    { id: 'm3', semi: 3, label: '♭3', name: 'Minor 3rd', short: 'm3' },
    { id: 'M3', semi: 4, label: '3', name: 'Major 3rd', short: 'M3' },
    { id: 'P4', semi: 5, label: '4', name: 'Perfect 4th', short: 'P4' },
    { id: 'TT', semi: 6, label: '♭5', name: 'Tritone', short: 'TT' },
    { id: 'P5', semi: 7, label: '5', name: 'Perfect 5th', short: 'P5' },
    { id: 'm6', semi: 8, label: '♭6', name: 'Minor 6th', short: 'm6' },
    { id: 'M6', semi: 9, label: '6', name: 'Major 6th', short: 'M6' },
    { id: 'm7', semi: 10, label: '♭7', name: 'Minor 7th', short: 'm7' },
    { id: 'M7', semi: 11, label: '7', name: 'Major 7th', short: 'M7' },
    { id: 'P8', semi: 12, label: '8', name: 'Octave', short: 'P8' }
  ];
  const intervalBySemi = semi => INTERVALS.find(i => i.semi === semi);
  // Songs that open with an interval, by semitones. They help you recall the sound of a melodic interval.
  const INTERVAL_SONGS = {
    1: { up: 'Jaws (the theme)', down: 'Joy to the World' },
    2: { up: 'Happy Birthday, on “-py birth-”', down: 'Mary Had a Little Lamb' },
    3: { up: 'Smoke on the Water (the riff)', down: 'Hey Jude' },
    4: { up: 'When the Saints Go Marching In', down: 'Swing Low, Sweet Chariot' },
    5: { up: 'Here Comes the Bride', down: 'Eine kleine Nachtmusik' },
    6: { up: 'The Simpsons theme', down: 'Black Sabbath (the riff)' },
    7: { up: 'Star Wars (the main theme)', down: 'The Flintstones' },
    8: { up: 'The Entertainer, on the third and fourth notes' },
    9: { up: 'My Bonnie Lies over the Ocean', down: 'Nobody Knows the Trouble I’ve Seen' },
    10: { up: 'Star Trek (the original theme)' },
    11: { up: 'Take On Me (the chorus)' },
    12: { up: 'Somewhere Over the Rainbow' }
  };

  const SCALE_GROUPS = [
    { id: 'major-modes', name: 'Major scale and its modes', items: [
      { id: 'major', name: 'Major (Ionian)', tones: '1 2 3 4 5 6 7' },
      { id: 'dorian', name: 'Dorian', tones: '1 2 ♭3 4 5 6 ♭7' },
      { id: 'phrygian', name: 'Phrygian', tones: '1 ♭2 ♭3 4 5 ♭6 ♭7' },
      { id: 'lydian', name: 'Lydian', tones: '1 2 3 ♯4 5 6 7' },
      { id: 'mixolydian', name: 'Mixolydian', tones: '1 2 3 4 5 6 ♭7' },
      { id: 'minor', name: 'Natural minor (Aeolian)', tones: '1 2 ♭3 4 5 ♭6 ♭7' },
      { id: 'locrian', name: 'Locrian', tones: '1 ♭2 ♭3 4 ♭5 ♭6 ♭7' }
    ] },
    { id: 'pentatonic', name: 'Pentatonic and blues', items: [
      { id: 'minor-pentatonic', name: 'Minor pentatonic', tones: '1 ♭3 4 5 ♭7' },
      { id: 'major-pentatonic', name: 'Major pentatonic', tones: '1 2 3 5 6' },
      { id: 'blues', name: 'Blues', tones: '1 ♭3 4 ♭5 5 ♭7' },
      { id: 'major-blues', name: 'Major blues', tones: '1 2 ♭3 3 5 6' }
    ] },
    { id: 'minor-family', name: 'Harmonic and melodic', items: [
      { id: 'harmonic-minor', name: 'Harmonic minor', tones: '1 2 ♭3 4 5 ♭6 7' },
      { id: 'melodic-minor', name: 'Melodic minor', tones: '1 2 ♭3 4 5 6 7' },
      { id: 'phrygian-dominant', name: 'Phrygian dominant', tones: '1 ♭2 3 4 5 ♭6 ♭7' },
      { id: 'lydian-dominant', name: 'Lydian dominant', tones: '1 2 3 ♯4 5 6 ♭7' },
      { id: 'altered', name: 'Altered', tones: '1 ♭2 ♯2 3 ♭5 ♭6 ♭7' },
      { id: 'harmonic-major', name: 'Harmonic major', tones: '1 2 3 4 5 ♭6 7' }
    ] },
    { id: 'symmetric', name: 'Symmetric and other', items: [
      { id: 'whole-tone', name: 'Whole tone', tones: '1 2 3 ♯4 ♯5 ♭7' },
      { id: 'diminished-hw', name: 'Diminished, half-whole', tones: '1 ♭2 ♯2 3 ♯4 5 6 ♭7' },
      { id: 'diminished-wh', name: 'Diminished, whole-half', tones: '1 2 ♭3 4 ♭5 ♭6 6 7' },
      { id: 'double-harmonic', name: 'Double harmonic', tones: '1 ♭2 3 4 5 ♭6 7' },
      { id: 'hungarian-minor', name: 'Hungarian minor', tones: '1 2 ♭3 ♯4 5 ♭6 7' },
      { id: 'chromatic', name: 'Chromatic', tones: '1 ♭2 2 ♭3 3 4 ♭5 5 ♭6 6 ♭7 7' }
    ] }
  ];
  const CHORD_GROUPS = [
    { id: 'triads', name: 'Triads', items: [
      { id: 'major', name: 'Major', symbol: '', tones: '1 3 5' },
      { id: 'minor', name: 'Minor', symbol: 'm', tones: '1 ♭3 5' },
      { id: 'dim', name: 'Diminished', symbol: '°', tones: '1 ♭3 ♭5' },
      { id: 'aug', name: 'Augmented', symbol: '+', tones: '1 3 ♯5' },
      { id: 'sus2', name: 'Suspended 2nd', symbol: 'sus2', tones: '1 2 5' },
      { id: 'sus4', name: 'Suspended 4th', symbol: 'sus4', tones: '1 4 5' },
      { id: 'power', name: 'Power chord', symbol: '5', tones: '1 5' }
    ] },
    { id: 'sevenths', name: 'Seventh chords', items: [
      { id: 'maj7', name: 'Major 7th', symbol: 'maj7', tones: '1 3 5 7' },
      { id: '7', name: 'Dominant 7th', symbol: '7', tones: '1 3 5 ♭7' },
      { id: 'm7', name: 'Minor 7th', symbol: 'm7', tones: '1 ♭3 5 ♭7' },
      { id: 'm7b5', name: 'Half-diminished', symbol: 'm7♭5', tones: '1 ♭3 ♭5 ♭7' },
      { id: 'dim7', name: 'Diminished 7th', symbol: '°7', tones: '1 ♭3 ♭5 ♭♭7' },
      { id: 'mmaj7', name: 'Minor-major 7th', symbol: 'm(maj7)', tones: '1 ♭3 5 7' },
      { id: '7sus4', name: 'Dominant 7th sus4', symbol: '7sus4', tones: '1 4 5 ♭7' }
    ] },
    { id: 'altered', name: 'Altered', items: [
      { id: 'b5', name: 'Major flat 5', symbol: '(♭5)', tones: '1 3 ♭5' },
      { id: '7b5', name: 'Dominant 7th flat 5', symbol: '7♭5', tones: '1 3 ♭5 ♭7' },
      { id: 'augmaj7', name: 'Augmented major 7th', symbol: '+maj7', tones: '1 3 ♯5 7' },
      { id: '7sharp5', name: 'Dominant 7th sharp 5', symbol: '7♯5', tones: '1 3 ♯5 ♭7' },
      { id: '7b9', name: 'Dominant 7th flat 9', symbol: '7♭9', tones: '1 3 5 ♭7 ♭9' },
      { id: '7sharp9', name: 'Dominant 7th sharp 9', symbol: '7♯9', tones: '1 3 5 ♭7 ♯9' }
    ] },
    { id: 'sixths-ext', name: 'Sixths and extensions', items: [
      { id: '6', name: 'Major 6th', symbol: '6', tones: '1 3 5 6' },
      { id: 'm6', name: 'Minor 6th', symbol: 'm6', tones: '1 ♭3 5 6' },
      { id: 'add9', name: 'Add 9', symbol: 'add9', tones: '1 3 5 9' },
      { id: '9', name: 'Dominant 9th', symbol: '9', tones: '1 3 5 ♭7 9' },
      { id: 'maj9', name: 'Major 9th', symbol: 'maj9', tones: '1 3 5 7 9' },
      { id: 'm9', name: 'Minor 9th', symbol: 'm9', tones: '1 ♭3 5 ♭7 9' },
      { id: '69', name: 'Six nine', symbol: '6/9', tones: '1 3 5 6 9' },
      { id: '11', name: 'Dominant 11th', symbol: '11', tones: '1 3 5 ♭7 9 11' },
      { id: 'm11', name: 'Minor 11th', symbol: 'm11', tones: '1 ♭3 5 ♭7 9 11' },
      { id: '13', name: 'Dominant 13th', symbol: '13', tones: '1 3 5 ♭7 9 13' }
    ] }
  ];

  function withTones(item) {
    const tones = item.tones.split(' ').map(parseDegree);
    return Object.assign({}, item, { toneList: tones });
  }
  const SCALES = [], CHORDS = [];
  for (const g of SCALE_GROUPS) g.items = g.items.map(i => { const s = withTones(Object.assign({ group: g.id }, i)); SCALES.push(s); return s; });
  for (const g of CHORD_GROUPS) g.items = g.items.map(i => { const c = withTones(Object.assign({ group: g.id }, i)); CHORDS.push(c); return c; });
  const scaleById = id => SCALES.find(s => s.id === id);
  const chordById = id => CHORDS.find(c => c.id === id);

  // Pitch classes of a scale or chord on a root, with labels and spelled names.
  function tonesOn(rootName, item) {
    const rootPc = pcOf(rootName);
    return item.toneList.map(t => ({ label: t.label, num: t.num, semi: t.semi, pc: mod(rootPc + t.semi), name: spell(rootName, t.label) }));
  }
  const chordName = (rootName, chord) => rootName + chord.symbol;

  // Tunings, low string first. MIDI numbers: E2 = 40.
  const TUNINGS = [
    { id: 'standard', name: 'Standard E A D G B E', midi: [40, 45, 50, 55, 59, 64] },
    { id: 'drop-d', name: 'Drop D', midi: [38, 45, 50, 55, 59, 64] },
    { id: 'half-down', name: 'Half step down', midi: [39, 44, 49, 54, 58, 63] },
    { id: 'dadgad', name: 'DADGAD', midi: [38, 45, 50, 55, 57, 62] },
    { id: 'open-g', name: 'Open G', midi: [38, 43, 50, 55, 59, 62] },
    { id: 'open-d', name: 'Open D', midi: [38, 45, 50, 54, 57, 62] },
    // More tunings that players use often. group: the part of the list in Settings.
    { id: 'd-standard', name: 'D standard (whole step down)', midi: [38, 43, 48, 53, 57, 62], group: 'Lower' },
    { id: 'drop-c', name: 'Drop C', midi: [36, 43, 48, 53, 57, 62], group: 'Lower' },
    { id: 'double-drop-d', name: 'Double drop D', midi: [38, 45, 50, 55, 59, 62], group: 'Open' },
    { id: 'open-e', name: 'Open E', midi: [40, 47, 52, 56, 59, 64], group: 'Open' },
    { id: 'open-a', name: 'Open A', midi: [40, 45, 52, 57, 61, 64], group: 'Open' },
    { id: 'open-c', name: 'Open C', midi: [36, 43, 48, 55, 60, 64], group: 'Open' }
  ];
  // The groups of the six tunings from before.
  for (const [id, group] of [['standard', 'Standard'], ['drop-d', 'Lower'], ['half-down', 'Lower'], ['dadgad', 'Open'], ['open-g', 'Open'], ['open-d', 'Open']]) TUNINGS.find(t => t.id === id).group = group;
  const STANDARD = TUNINGS[0].midi;
  const STRING_NAMES = ['E', 'A', 'D', 'G', 'B', 'e'];
  // The site is for two instruments, each with two string counts. An extra string is a low one: the 7th string of
  // a guitar and the 5th string of a bass sit below the strings of the usual instrument. The first tuning of a
  // string count is its standard tuning. A bass sounds an octave below the four low strings of a guitar.
  const INSTRUMENTS = {
    guitar: { id: 'guitar', name: 'Guitar', counts: [6, 7], tunings: { 6: TUNINGS, 7: [
      { id: 'standard-7', name: 'Standard B E A D G B E', midi: [35, 40, 45, 50, 55, 59, 64] },
      { id: 'drop-a-7', name: 'Drop A', midi: [33, 40, 45, 50, 55, 59, 64] },
      { id: 'half-down-7', name: 'Half step down', midi: [34, 39, 44, 49, 54, 58, 63] },
      { id: 'a-standard-7', name: 'A standard (whole step down)', midi: [33, 38, 43, 48, 53, 57, 62] },
      { id: 'drop-g-7', name: 'Drop G', midi: [31, 38, 43, 48, 53, 57, 62] }
    ] } },
    bass: { id: 'bass', name: 'Bass', counts: [4, 5], tunings: { 4: [
      { id: 'bass-4', name: 'Standard E A D G', midi: [28, 33, 38, 43] },
      { id: 'bass-drop-d', name: 'Drop D', midi: [26, 33, 38, 43] },
      { id: 'bass-half-down', name: 'Half step down', midi: [27, 32, 37, 42] },
      { id: 'bass-d-standard', name: 'D standard (whole step down)', midi: [26, 31, 36, 41] },
      { id: 'bass-drop-c', name: 'Drop C', midi: [24, 31, 36, 41] },
      { id: 'bass-bead', name: 'B E A D (low B on four strings)', midi: [23, 28, 33, 38] }
    ], 5: [
      { id: 'bass-5', name: 'Standard B E A D G', midi: [23, 28, 33, 38, 43] },
      { id: 'bass-5-half-down', name: 'Half step down', midi: [22, 27, 32, 37, 42] },
      { id: 'bass-5-drop-a', name: 'Drop A', midi: [21, 28, 33, 38, 43] },
      { id: 'bass-5-high-c', name: 'E A D G C (high C)', midi: [28, 33, 38, 43, 48] }
    ] } }
  };
  // The names of the open strings of a tuning, low string first, as the neck prints them. A high E is small, as on a tab.
  const stringNames = tuning => tuning.map((m, s) => s === tuning.length - 1 && mod(m) === 4 ? 'e' : PC_PLAIN[mod(m)]);
  // The string count in use: the saved one when the instrument has it, else the first one (6 strings, or 4 on a bass).
  const stringCount = (instrument, settings) => INSTRUMENTS[instrument].counts.includes(settings.strings) ? settings.strings : INSTRUMENTS[instrument].counts[0];
  // Each string count remembers its own tuning. The first count keeps the two setting names from before there was a
  // choice (tuning, customTuning). Another count has the count in the names: tuning7, customTuning7.
  const tuningKeys = (instrument, count) => count === INSTRUMENTS[instrument].counts[0] ? ['tuning', 'customTuning'] : ['tuning' + count, 'customTuning' + count];
  // The tuning in use: a named one of this string count, or your own one when it has this many strings, else the
  // standard one.
  function tuningFor(instrument, count, settings) {
    const list = INSTRUMENTS[instrument].tunings[count], [id, custom] = tuningKeys(instrument, count);
    const own = settings[custom];
    if (settings[id] === 'custom' && Array.isArray(own) && own.length === count) return own;
    return (list.find(t => t.id === settings[id]) || list[0]).midi;
  }
  // Saved data of a neck drill names the strings by their number from the low side. One more low string gives each
  // number another string, so that string count keeps its own data: "neck-notes@7", "neck-play@7:any". The first
  // count keeps the names from before. drillOf gives the id of the drill back.
  function progressId(id, instrument, count) {
    if (count === INSTRUMENTS[instrument].counts[0] || !id.startsWith('neck-')) return id;
    const at = id.indexOf(':');
    return at < 0 ? `${id}@${count}` : `${id.slice(0, at)}@${count}${id.slice(at)}`;
  }
  const drillOf = id => id.split(':')[0].split('@')[0];
  // Two strings for a scale in thirds (side by side), in sixths or octaves (one string between them) or in tenths
  // (two strings between them), as their numbers:
  // "12" is the two highest strings.
  function pairSets(tuning = STANDARD, kind = 'thirds') {
    const gap = (PAIR_KINDS[kind] || PAIR_KINDS.thirds).across, out = [];
    for (let high = 1; high + gap <= tuning.length; high++) out.push(`${high}${high + gap}`);
    return out;
  }

  // Circle of fifths, clockwise from C. Key names are the usual spellings.
  const CIRCLE = [
    { major: 'C', minor: 'A', count: 0 }, { major: 'G', minor: 'E', count: 1 }, { major: 'D', minor: 'B', count: 2 },
    { major: 'A', minor: 'F♯', count: 3 }, { major: 'E', minor: 'C♯', count: 4 }, { major: 'B', minor: 'G♯', count: 5 },
    { major: 'F♯', minor: 'D♯', count: 6, alt: { major: 'G♭', minor: 'E♭', count: -6 } },
    { major: 'D♭', minor: 'B♭', count: -5, alt: { major: 'C♯', minor: 'A♯', count: 7 } },
    { major: 'A♭', minor: 'F', count: -4 }, { major: 'E♭', minor: 'C', count: -3 },
    { major: 'B♭', minor: 'G', count: -2 }, { major: 'F', minor: 'D', count: -1 }
  ];
  const SHARP_ORDER = ['F♯', 'C♯', 'G♯', 'D♯', 'A♯', 'E♯', 'B♯'];
  const FLAT_ORDER = ['B♭', 'E♭', 'A♭', 'D♭', 'G♭', 'C♭', 'F♭'];
  const signature = count => count >= 0 ? SHARP_ORDER.slice(0, count) : FLAT_ORDER.slice(0, -count);

  const ROMAN_MAJOR = ['I', 'ii', 'iii', 'IV', 'V', 'vi', 'vii°'];
  const ROMAN_MINOR = ['i', 'ii°', '♭III', 'iv', 'v', '♭VI', '♭VII'];
  const QUALITY_MAJOR = ['major', 'minor', 'minor', 'major', 'major', 'minor', 'dim'];
  const QUALITY_MINOR = ['minor', 'dim', 'major', 'minor', 'minor', 'major', 'major'];
  const SEVENTH_MAJOR = ['maj7', 'm7', 'm7', 'maj7', '7', 'm7', 'm7b5'];
  // Diatonic chords of a major or natural minor key.
  function diatonic(keyName, mode = 'major', sevenths = false) {
    const scale = scaleById(mode === 'major' ? 'major' : 'minor');
    const quality = mode === 'major' ? QUALITY_MAJOR : QUALITY_MINOR;
    const roman = mode === 'major' ? ROMAN_MAJOR : ROMAN_MINOR;
    const seventh = mode === 'major' ? SEVENTH_MAJOR : SEVENTH_MAJOR.map((_, i) => SEVENTH_MAJOR[(i + 5) % 7]);
    return scale.toneList.map((t, i) => {
      const rootName = spell(keyName, t.label);
      const chord = chordById(sevenths ? seventh[i] : quality[i]);
      return { degree: i + 1, roman: roman[i], root: rootName, chord, name: chordName(rootName, chord), pc: mod(pcOf(keyName) + t.semi) };
    });
  }

  // Chords from outside the key that songs use often, each with its numeral and group:
  // secondary dominants (the V7 of another chord of the key) and chords borrowed from a near scale.
  // A minor key takes V and V7 from harmonic minor: the major V that most minor-key songs use.
  function outsideChords(keyName, mode = 'major') {
    const out = [];
    const add = (group, roman, label, chordId) => {
      const root = spell(keyName, label), chord = chordById(chordId);
      out.push({ group, roman, root, chord, name: chordName(root, chord), pc: mod(pcOf(keyName) + parseDegree(label).semi) });
    };
    // The V7 of a chord: a dominant seventh chord a fifth above its root.
    const dominantOf = (label, roman) => {
      const target = spell(keyName, label), root = spell(target, '5'), chord = chordById('7');
      out.push({ group: mode === 'major' ? 'Secondary dominants' : 'Borrowed and secondary dominants', roman: `V7/${roman}`, root, chord, name: chordName(root, chord), pc: mod(pcOf(target) + 7) });
    };
    if (mode === 'major') {
      [['2', 'ii'], ['3', 'iii'], ['4', 'IV'], ['5', 'V'], ['6', 'vi']].forEach(([l, r]) => dominantOf(l, r));
      add('Borrowed from the minor key', 'iv', '4', 'minor');
      add('Borrowed from the minor key', '♭III', '♭3', 'major');
      add('Borrowed from the minor key', '♭VI', '♭6', 'major');
      add('Borrowed from the minor key', '♭VII', '♭7', 'major');
    } else {
      add('From harmonic minor', 'V', '5', 'major');
      add('From harmonic minor', 'V7', '5', '7');
      add('From harmonic minor', 'vii°7', '7', 'dim7');
      add('Borrowed and secondary dominants', 'IV', '4', 'major');
      dominantOf('4', 'iv');
      dominantOf('5', 'V');
    }
    return out;
  }
  // Where the chords of a key sit on the circle of fifths. Ring 'major' holds the major keys and 'minor' their
  // relative minors. Position 0 is C at the top; each step clockwise is a fifth up.
  // The diminished chord of the key takes the minor cell with the same root: the cell after iii, clockwise.
  function keyCells(keyName, mode = 'major') {
    return diatonic(keyName, mode).map(c => {
      const ring = c.chord.id === 'major' ? 'major' : 'minor';
      return Object.assign({}, c, { ring, pos: mod((c.pc + (ring === 'major' ? 0 : 3)) * 7) });
    });
  }

  // Open chord shapes, low E string first; null means the string is muted.
  const OPEN_CHORDS = [
    { root: 'C', chord: 'major', frets: [null, 3, 2, 0, 1, 0] },
    { root: 'A', chord: 'major', frets: [null, 0, 2, 2, 2, 0] },
    { root: 'G', chord: 'major', frets: [3, 2, 0, 0, 0, 3] },
    { root: 'E', chord: 'major', frets: [0, 2, 2, 1, 0, 0] },
    { root: 'D', chord: 'major', frets: [null, null, 0, 2, 3, 2] },
    { root: 'F', chord: 'major', frets: [1, 3, 3, 2, 1, 1], barre: 1 },
    { root: 'A', chord: 'minor', frets: [null, 0, 2, 2, 1, 0] },
    { root: 'E', chord: 'minor', frets: [0, 2, 2, 0, 0, 0] },
    { root: 'D', chord: 'minor', frets: [null, null, 0, 2, 3, 1] },
    { root: 'C', chord: '7', frets: [null, 3, 2, 3, 1, 0] },
    { root: 'A', chord: '7', frets: [null, 0, 2, 0, 2, 0] },
    { root: 'G', chord: '7', frets: [3, 2, 0, 0, 0, 1] },
    { root: 'E', chord: '7', frets: [0, 2, 0, 1, 0, 0] },
    { root: 'D', chord: '7', frets: [null, null, 0, 2, 1, 2] },
    { root: 'B', chord: '7', frets: [null, 2, 1, 2, 0, 2] },
    { root: 'A', chord: 'm7', frets: [null, 0, 2, 0, 1, 0] },
    { root: 'E', chord: 'm7', frets: [0, 2, 0, 0, 0, 0] },
    { root: 'D', chord: 'm7', frets: [null, null, 0, 2, 1, 1] },
    { root: 'C', chord: 'maj7', frets: [null, 3, 2, 0, 0, 0] },
    { root: 'F', chord: 'maj7', frets: [null, null, 3, 2, 1, 0] },
    { root: 'A', chord: 'maj7', frets: [null, 0, 2, 1, 2, 0] },
    { root: 'D', chord: 'maj7', frets: [null, null, 0, 2, 2, 2] },
    { root: 'D', chord: 'sus2', frets: [null, null, 0, 2, 3, 0] },
    { root: 'D', chord: 'sus4', frets: [null, null, 0, 2, 3, 3] },
    { root: 'A', chord: 'sus2', frets: [null, 0, 2, 2, 0, 0] },
    { root: 'A', chord: 'sus4', frets: [null, 0, 2, 2, 3, 0] },
    { root: 'E', chord: 'sus4', frets: [0, 2, 2, 2, 0, 0] },
    { root: 'C', chord: 'add9', frets: [null, 3, 2, 0, 3, 0] },
    { root: 'E', chord: 'power', frets: [0, 2, null, null, null, null] },
    { root: 'A', chord: 'power', frets: [null, 0, 2, null, null, null] }
  ];

  // Movable CAGED shapes, written as the open chord they come from.
  const CAGED = {
    major: [
      { shape: 'C', root: 'C', frets: [null, 3, 2, 0, 1, 0] },
      { shape: 'A', root: 'A', frets: [null, 0, 2, 2, 2, 0] },
      { shape: 'G', root: 'G', frets: [3, 2, 0, 0, 0, 3] },
      { shape: 'E', root: 'E', frets: [0, 2, 2, 1, 0, 0] },
      { shape: 'D', root: 'D', frets: [null, null, 0, 2, 3, 2] }
    ],
    minor: [
      { shape: 'C', root: 'C', frets: [null, 3, 1, 0, 1, null] },
      { shape: 'A', root: 'A', frets: [null, 0, 2, 2, 1, 0] },
      { shape: 'G', root: 'G', frets: [3, 1, 0, 0, 3, 3] },
      { shape: 'E', root: 'E', frets: [0, 2, 2, 0, 0, 0] },
      { shape: 'D', root: 'D', frets: [null, null, 0, 2, 3, 1] }
    ]
  };
  // The five CAGED shapes of a major or minor chord, moved to a root, in order up the neck.
  function cagedShapes(rootName, quality = 'major') {
    const rootPc = pcOf(rootName);
    const shapes = CAGED[quality].map(s => {
      const shift = mod(rootPc - pcOf(s.root));
      const frets = s.frets.map(f => f === null ? null : f + shift);
      return { shape: s.shape, frets, low: Math.min(...frets.filter(f => f !== null)), high: Math.max(...frets.filter(f => f !== null)) };
    });
    return shapes.sort((a, b) => a.low - b.low);
  }

  // How far a tuning sits from standard: the same number of semitones on every string, as with a capo or
  // half step down. The low string may sit two semitones lower still, as in drop D. null for other tunings.
  // The chord shapes of the site are written for six strings. A guitar with seven strings has them on its six high
  // strings, and its extra low string is not part of a shape. A bass has no chord shapes.
  const extraStrings = tuning => Math.max(0, tuning.length - 6);
  function standardShift(tuning) {
    if (!tuning || tuning.length < 6) return null;
    const d = tuning.slice(-6).map((m, s) => m - STANDARD[s]);
    return d.slice(2).every(x => x === d[1]) && (d[0] === d[1] || d[0] === d[1] - 2) ? d[1] : null;
  }
  // Shapes written for standard tuning, for a tuning of the standard family: the shapes of the root moved
  // back by the shift, on the same frets, and two frets higher on the low string in a drop tuning.
  // null for other tunings.
  function familyShapes(rootName, tuning, make) {
    const k = standardShift(tuning);
    if (k === null) return null;
    const extra = extraStrings(tuning), drop = tuning[extra] - k !== STANDARD[0];
    return make(PC_SHARP[mod(pcOf(rootName) - k)]).map(s => drop || extra
      ? Object.assign(s, { frets: Array(extra).fill(null).concat(s.frets.map((f, i) => drop && i === 0 && f !== null ? f + 2 : f)) }) : s);
  }

  // Every CAGED shape that fits between the nut and maxFret, also the copies 12 frets up or down,
  // in order up the neck. Neighbours share notes: that is how the five shapes join.
  // Tunings outside the standard family have no CAGED shapes.
  function cagedMap(rootName, quality = 'major', maxFret = 15, tuning = STANDARD) {
    const out = [];
    const shapes = familyShapes(rootName, tuning, name => cagedShapes(name, quality)) || [];
    for (const s of shapes) for (const k of [-12, 0, 12]) {
      const frets = s.frets.map(f => f === null ? null : f + k);
      const used = frets.filter(f => f !== null);
      const low = Math.min(...used), high = Math.max(...used);
      if (low >= 0 && high <= maxFret) out.push({ shape: s.shape, frets, low, high });
    }
    return out.sort((a, b) => a.low - b.low || a.high - b.high);
  }
  // The places that two shapes both use, as "string:fret".
  function sharedPlaces(a, b) {
    return a.frets.map((f, s) => f !== null && b.frets[s] === f ? `${s}:${f}` : null).filter(Boolean);
  }

  // Movable shapes as fret offsets from the root fret on the root string (0 = 6th string, 1 = 5th, 2 = 4th).
  const MOVABLE = {
    '7': [{ rootString: 0, offsets: [0, 2, 0, 1, 0, 0] }, { rootString: 1, offsets: [null, 0, 2, 0, 2, 0] }, { rootString: 2, offsets: [null, null, 0, 2, 1, 2] }],
    'm7': [{ rootString: 0, offsets: [0, 2, 0, 0, 0, 0] }, { rootString: 1, offsets: [null, 0, 2, 0, 1, 0] }, { rootString: 2, offsets: [null, null, 0, 2, 1, 1] }],
    'maj7': [{ rootString: 0, offsets: [0, null, 1, 1, 0, null] }, { rootString: 1, offsets: [null, 0, 2, 1, 2, 0] }, { rootString: 2, offsets: [null, null, 0, 2, 2, 2] }],
    'm7b5': [{ rootString: 0, offsets: [0, null, 0, 0, -1, null] }, { rootString: 1, offsets: [null, 0, 1, 0, 1, null] }, { rootString: 2, offsets: [null, null, 0, 1, 1, 1] }],
    'dim7': [{ rootString: 0, offsets: [0, null, -1, 0, -1, null] }, { rootString: 1, offsets: [null, 0, 1, -1, 1, null] }],
    'mmaj7': [{ rootString: 0, offsets: [0, null, 1, 0, 0, null] }, { rootString: 1, offsets: [null, 0, 2, 1, 1, 0] }],
    '7sus4': [{ rootString: 0, offsets: [0, 2, 0, 2, 0, 0] }, { rootString: 1, offsets: [null, 0, 2, 0, 3, 0] }],
    'dim': [{ rootString: 1, offsets: [null, 0, 1, 2, 1, null] }, { rootString: 0, offsets: [0, 1, 2, 0, null, null] }],
    'aug': [{ rootString: 1, offsets: [null, 0, 3, 2, 2, 1] }, { rootString: 0, offsets: [0, null, 2, 1, 1, 0] }],
    'sus2': [{ rootString: 1, offsets: [null, 0, 2, 2, 0, 0] }, { rootString: 2, offsets: [null, null, 0, 2, 3, 0] }],
    'sus4': [{ rootString: 0, offsets: [0, 2, 2, 2, 0, 0] }, { rootString: 1, offsets: [null, 0, 2, 2, 3, 0] }, { rootString: 2, offsets: [null, null, 0, 2, 3, 3] }],
    'power': [{ rootString: 0, offsets: [0, 2, 2, null, null, null] }, { rootString: 1, offsets: [null, 0, 2, 2, null, null] }],
    '6': [{ rootString: 1, offsets: [null, 0, 2, 2, 2, 2] }, { rootString: 0, offsets: [0, null, -1, 1, 0, null] }],
    'm6': [{ rootString: 1, offsets: [null, 0, 2, 2, 1, 2] }, { rootString: 0, offsets: [0, null, -1, 0, 0, null] }],
    'add9': [{ rootString: 1, offsets: [null, 0, -1, -3, 0, null] }, { rootString: 0, offsets: [0, null, 2, 1, 0, 2] }],
    '9': [{ rootString: 1, offsets: [null, 0, -1, 0, 0, 0] }, { rootString: 0, offsets: [0, null, 0, 1, 0, 2] }],
    'maj9': [{ rootString: 1, offsets: [null, 0, -1, 1, 0, null] }],
    'm9': [{ rootString: 1, offsets: [null, 0, -2, 0, 0, null] }, { rootString: 0, offsets: [0, null, 0, 0, 0, 2] }],
    '7sharp5': [{ rootString: 0, offsets: [0, null, 0, 1, 1, null] }, { rootString: 1, offsets: [null, 0, null, 0, 2, 1] }],
    '7b9': [{ rootString: 0, offsets: [0, null, 0, 1, 0, 1] }, { rootString: 1, offsets: [null, 0, -1, 0, -1, null] }],
    '7sharp9': [{ rootString: 1, offsets: [null, 0, -1, 0, 1, null] }],
    '69': [{ rootString: 0, offsets: [0, -1, -1, -1, 0, 0] }, { rootString: 1, offsets: [null, 0, -1, -1, 0, 0] }],
    // The usual 11 chord leaves out the 3rd and the 5th: a 9sus4 sound.
    '11': [{ rootString: 0, offsets: [0, null, 0, -1, -2, null] }, { rootString: 1, offsets: [null, 0, 0, 0, 0, null] }],
    'm11': [{ rootString: 0, offsets: [0, null, 0, 0, -2, null] }, { rootString: 1, offsets: [null, 0, -2, 0, 0, -2] }],
    '13': [{ rootString: 0, offsets: [0, null, 0, 1, 2, null] }, { rootString: 1, offsets: [null, 0, -1, 0, 2, 2] }]
  };
  // A movable shape placed on a root: the lowest place where every fret is 0 or higher.
  function placeShape(rootName, shape, tuning = STANDARD) {
    const rootFret = mod(pcOf(rootName) - tuning[shape.rootString]);
    const minOffset = Math.min(...shape.offsets.filter(f => f !== null));
    const r = rootFret + minOffset < 0 ? rootFret + 12 : rootFret;
    return shape.offsets.map(f => f === null ? null : r + f);
  }
  // All shapes for a chord on a root: CAGED for major and minor, movable forms for the rest,
  // plus the open shape when one exists for this root.
  // The shapes of a chord. Tunings of the standard family (a capo, half step down, drop D) use the standard
  // shapes moved to them. Other tunings get none.
  function chordShapes(rootName, chordId, tuning = STANDARD) {
    return (familyShapes(rootName, tuning, name => standardChordShapes(name, chordId)) || []).map(s => {
      const fretted = s.frets.filter(f => f !== null);
      return Object.assign(s, { low: Math.min(...fretted), high: Math.max(...fretted) });
    });
  }
  function standardChordShapes(rootName, chordId) {
    const tuning = STANDARD;
    const list = [];
    const open = OPEN_CHORDS.find(c => c.chord === chordId && pcOf(c.root) === pcOf(rootName));
    const same = (a, b) => a.length === b.length && a.every((f, i) => f === b[i]);
    let caged = [];
    if (CAGED[chordId] && tuning === STANDARD) caged = cagedShapes(rootName, chordId);
    // An open chord that is also a CAGED shape (open C is the C shape) appears once, as the CAGED shape.
    if (open && tuning === STANDARD && !caged.some(s => same(s.frets, open.frets))) list.push({ id: 'open', name: 'Open', frets: open.frets });
    if (caged.length) {
      for (const s of caged) list.push({ id: 'caged-' + s.shape, name: s.shape + ' shape', frets: s.frets });
    } else if (MOVABLE[chordId] && tuning === STANDARD) {
      const names = ['Root on the 6th string', 'Root on the 5th string', 'Root on the 4th string'];
      for (const s of MOVABLE[chordId]) list.push({ id: 'root-' + (6 - s.rootString), name: names[s.rootString], frets: placeShape(rootName, s, tuning) });
    }
    return list;
  }

  const intervalLabelOf = semi => ['1', '♭2', '2', '♭3', '3', '4', '♭5', '5', '♯5', '6', '♭7', '7'][mod(semi)];
  // Chords built by stacking thirds on each degree of a seven-note scale.
  function identifyChord(semis) {
    const key = semis.map(x => mod(x)).join(',');
    return CHORDS.find(c => c.toneList.map(t => mod(t.semi)).join(',') === key) || null;
  }
  // A Roman numeral for a chord on a scale degree: "♭VII", "ii", "vii°", "V7", "iiø7", "Imaj7".
  // Minor and diminished chords are small letters.
  function romanOf(label, chord) {
    const d = parseDegree(label), n = ['I', 'II', 'III', 'IV', 'V', 'VI', 'VII'][d.step];
    if (!chord) return label.replace(/\d+/, '') + n;
    const labels = chord.toneList.map(t => t.label), small = labels.includes('♭3') && !labels.includes('3');
    const tail = { dim: '°', aug: '+', m7b5: 'ø7', dim7: '°7', maj7: 'maj7', 7: '7', m7: '7', mmaj7: '(maj7)', augmaj7: '+maj7' }[chord.id] || '';
    return label.replace(/\d+/, '') + (small ? n.toLowerCase() : n) + tail;
  }
  function scaleChords(rootName, scale, sevenths = false) {
    const tones = scale.toneList;
    if (tones.length !== 7) return [];
    return tones.map((t, i) => {
      const picks = (sevenths ? [0, 2, 4, 6] : [0, 2, 4]).map(k => tones[(i + k) % 7].semi + (i + k >= 7 ? 12 : 0));
      const chord = identifyChord(picks.map(x => x - picks[0]));
      const chordRoot = spell(rootName, t.label);
      // A stack with no common chord name shows its formula, for example "D♭ (1 2 ♭5)".
      const formula = picks.map(x => intervalLabelOf(x - picks[0])).join(' ');
      return { degree: i + 1, label: t.label, roman: romanOf(t.label, chord), root: chordRoot, chord, name: chord ? chordRoot + chord.symbol : `${chordRoot} (${formula})` };
    });
  }
  // The likely key of a list of chords ([{ root, chord }]), best first. Each chord of the key scores 3, a chord whose
  // notes are all in the key 2 (sus, add9, power chords), a common chord from outside the key 1.5 (a secondary
  // dominant, a borrowed chord, the major V of a minor key). The tonic chord first adds 2, last adds 1, so Am F C G
  // reads as A minor before C major. Only dominant chords on I, IV and V read as a blues on the first root.
  // numerals: one for each chord, in the order given. fits: the chords of the key on roots that are not in the list yet.
  const DEGREE_LABELS = ['1', '♭2', '2', '♭3', '3', '4', '♭5', '5', '♭6', '6', '♭7', '7'];
  const DOMINANT = ['7', '9', '13', '11', '7sharp9', '7b9', '7sus4'];
  function keyOf(chords) {
    if (!chords.length) return [];
    const pcsOf = c => c.chord.toneList.map(t => mod(pcOf(c.root) + t.semi));
    const firstPc = pcOf(chords[0].root);
    const blues = chords.length > 1 && chords.every(c => DOMINANT.includes(c.chord.id) && [0, 5, 7].includes(mod(pcOf(c.root) - firstPc)));
    const out = [];
    if (blues) out.push({ key: chords[0].root, mode: 'blues', score: 99, numerals: chords.map(c => romanOf(DEGREE_LABELS[mod(pcOf(c.root) - firstPc)], c.chord)), fits: [] });
    for (const k of CIRCLE.flatMap(e => [e, e.alt].filter(Boolean))) for (const mode of ['major', 'minor']) {
      const key = mode === 'major' ? k.major : k.minor, keyPc = pcOf(key);
      const scale = scaleById(mode === 'major' ? 'major' : 'minor');
      const inKey = new Set(scale.toneList.map(t => mod(keyPc + t.semi)));
      const tri = diatonic(key, mode), sev = diatonic(key, mode, true), outs = outsideChords(key, mode);
      let score = 0;
      const numerals = chords.map(c => {
        const pc = pcOf(c.root), label = DEGREE_LABELS[mod(pc - keyPc)];
        const own = tri.concat(sev).find(x => x.pc === pc && x.chord.id === c.chord.id);
        if (own) { score += 3 + (own.root === c.root ? 0.1 : 0); return romanOf(scale.toneList[own.degree - 1].label, c.chord); }
        if (inKey.has(pc) && pcsOf(c).every(x => inKey.has(x))) { score += 2; return romanOf(scale.toneList.find(t => mod(keyPc + t.semi) === pc).label, c.chord); }
        const near = outs.find(x => x.pc === pc && x.chord.id === c.chord.id);
        if (near) { score += 1.5; return near.roman; }
        return romanOf(label, c.chord);
      });
      const tonic = c => pcOf(c.root) === keyPc && c.chord.toneList.some(t => t.label === (mode === 'major' ? '3' : '♭3'));
      if (tonic(chords[0])) score += 2;
      if (chords.length > 1 && tonic(chords[chords.length - 1])) score += 1;
      const have = new Set(chords.map(c => pcOf(c.root)));
      const fits = tri.filter(x => !have.has(x.pc)).map(x => ({ root: x.root, chord: x.chord, name: x.name, roman: x.roman }));
      out.push({ key, mode, score, numerals, fits });
    }
    // The same key under two names (F♯ and G♭): keep the better spelled one.
    const seen = new Set();
    return out.sort((a, b) => b.score - a.score).filter(r => { const id = `${pcOf(r.key)}:${r.mode}`; if (seen.has(id)) return false; seen.add(id); return true; });
  }

  // Reverse lookup: the chords that a set of notes spells. pcs are pitch classes in any order,
  // bass is the pitch class of the lowest note. A chord whose root is in the bass comes first,
  // then the common chords before the rare ones. "missing" asks for chords that need that many more notes.
  function chordsFrom(pcs, bass, missing = 0) {
    const set = [...new Set(pcs.map(x => mod(x)))];
    const out = [];
    for (const rootPc of set) {
      const have = new Set(set.map(pc => mod(pc - rootPc)));
      CHORDS.forEach((chord, rank) => {
        const want = [...new Set(chord.toneList.map(t => mod(t.semi)))];
        if (want.length !== have.size + missing || ![...have].every(x => want.includes(x))) return;
        const rootName = PC_PLAIN[rootPc];
        const tones = tonesOn(rootName, chord);
        const bassTone = tones.find(t => t.pc === mod(bass));
        const inversion = bassTone ? tones.indexOf(bassTone) : 0;
        out.push({
          root: rootName, chord, rank, inversion,
          // The bass under its plain name: "E+/C", not "E+/B♯".
          name: chordName(rootName, chord) + (inversion ? '/' + PC_PLAIN[bassTone.pc] : ''),
          missing: tones.filter(t => !set.includes(t.pc)).map(t => t.name)
        });
      });
    }
    return out.sort((a, b) => (a.inversion ? 1 : 0) - (b.inversion ? 1 : 0) || a.rank - b.rank);
  }
  // The scales that hold every one of the notes. A scale that starts on the lowest note comes first,
  // then a scale that starts on any of the notes, then the common scales before the rare ones.
  function scalesWith(pcs, bass) {
    const set = [...new Set(pcs.map(x => mod(x)))];
    const out = [];
    for (let rootPc = 0; rootPc < 12; rootPc++) {
      SCALES.forEach((scale, rank) => {
        if (scale.id === 'chromatic') return;
        const want = scale.toneList.map(t => mod(rootPc + t.semi));
        if (!set.every(pc => want.includes(pc))) return;
        out.push({ root: PC_PLAIN[rootPc], scale, rank, exact: want.length === set.length, onBass: rootPc === mod(bass), onNote: set.includes(rootPc) });
      });
    }
    const order = x => (x.onBass ? 0 : x.onNote ? 1 : 2);
    return out.sort((a, b) => order(a) - order(b) || (a.exact ? 0 : 1) - (b.exact ? 0 : 1) || a.rank - b.rank);
  }
  // The major key whose notes a mode shares: D Dorian shares C major.
  const MODE_INDEX = { major: 0, dorian: 1, phrygian: 2, lydian: 3, mixolydian: 4, minor: 5, locrian: 6 };
  function parentMajor(rootName, scaleId) {
    const idx = MODE_INDEX[scaleId];
    if (idx === undefined) return null;
    const r = parseNote(rootName);
    const letter = LETTERS[mod(LETTERS.indexOf(r.letter) - idx, 7)];
    const pc = mod(r.pc - MAJOR_STEPS[idx]);
    return letter + accidentalText(mod(pc - LETTER_PC[letter] + 6) - 6);
  }

  // The scale over a chord in a major or minor key: the mode of the key that starts on the chord's root, so it has
  // only the notes of the key (F in A minor: F Lydian). null when a note of the chord is outside the key.
  function modeInKey(root, chord, key, mode) {
    const base = mod(pcOf(key) + (mode === 'minor' ? 3 : 0)), pc = pcOf(root);
    const inKey = scaleById('major').toneList.map(t => mod(base + t.semi));
    if (!chord.toneList.every(t => inKey.includes(mod(pc + t.semi)))) return null;
    const degree = inKey.indexOf(pc);
    return scaleById(Object.keys(MODE_INDEX).find(id => MODE_INDEX[id] === degree));
  }

  // The usual scale over a chord, for the notes around it: a diminished triad is the first chord of Locrian,
  // an augmented triad of the whole-tone scale, a dominant seventh of Mixolydian. A chord with no usual scale is left out.
  const CHORD_SCALE = {
    major: 'major', minor: 'minor', dim: 'locrian', aug: 'whole-tone', sus2: 'major', sus4: 'mixolydian', power: 'minor-pentatonic',
    maj7: 'major', 7: 'mixolydian', m7: 'dorian', m7b5: 'locrian', dim7: 'diminished-wh', mmaj7: 'melodic-minor', '7sus4': 'mixolydian',
    b5: 'whole-tone', '7b5': 'whole-tone', 6: 'major', m6: 'dorian', add9: 'major', 9: 'mixolydian', maj9: 'major', m9: 'dorian',
    '7sharp5': 'whole-tone', '7b9': 'diminished-hw', '7sharp9': 'diminished-hw', 69: 'major-pentatonic', 11: 'mixolydian', m11: 'dorian', 13: 'mixolydian'
  };
  // Close triad voicings on three adjacent strings. Sets are named by their lowest string index.
  // Strings have their usual numbers in the ids and the names: 1 is the highest string.
  function triadSets(tuning = STANDARD) {
    const n = tuning.length, names = stringNames(tuning), out = [];
    for (let low = n - 3; low >= 0; low--) {
      const strings = [low, low + 1, low + 2], numbers = strings.map(s => n - s);
      out.push({ id: numbers.slice().reverse().join(''), name: `Strings ${numbers.join('–')} (${strings.map(s => names[s]).join(' ')})`, strings });
    }
    return out;
  }
  // The sets of a guitar with six strings: 123 (G B e), 234, 345 and 456 (E A D).
  const TRIAD_SETS = triadSets(STANDARD);
  const INVERSIONS = ['Root position', 'First inversion', 'Second inversion'];
  function triadVoicings(rootName, chordId, setId, tuning = STANDARD, maxFret = 15) {
    const chord = chordById(chordId);
    const [r, third, fifth] = chord.toneList.map(t => t.semi);
    const set = (triadSets(tuning).find(s => s.id === setId) || {}).strings;
    const rootPc = pcOf(rootName);
    const result = [];
    if (!set) return [[], [], []];
    for (let inversion = 0; inversion < 3; inversion++) {
      const offsets = inversion === 0 ? [r, third, fifth] : inversion === 1 ? [third, fifth, 12] : [fifth, 12, 12 + third];
      const labels = inversion === 0 ? [0, 1, 2] : inversion === 1 ? [1, 2, 0] : [2, 0, 1];
      const found = [];
      for (let bass = 0; bass <= maxFret; bass++) {
        const bassMidi = tuning[set[0]] + bass;
        if (mod(bassMidi - rootPc) !== mod(offsets[0])) continue;
        const frets = offsets.map((o, i) => bassMidi + o - offsets[0] - tuning[set[i]]);
        if (frets.some(f => f < 0 || f > maxFret)) continue;
        if (Math.max(...frets) - Math.min(...frets) > 4) continue;
        found.push({ inversion, strings: set, frets, tones: labels.map(i => chord.toneList[i].label) });
      }
      result.push(found);
    }
    return result;
  }

  // A way through some triads: each chord takes the shape that is nearest to the one before it. chords:
  // [{ root, quality }]. On one string set, "near" counts the frets that the three fingers move, and start picks the
  // shape of the first chord, counted up the neck. With setId "all" a chord can take any string set: the hand stays
  // in the frets of the first chord, and start picks that place: low, middle or high on the neck.
  // set: the string set of a shape. moves: how many frets each string moves from the chord before, low string
  // first, or null when the string set changes.
  function triadPath(chords, setId, start = 0, tuning = STANDARD, maxFret = 15) {
    const any = setId === 'all', every = triadSets(tuning), sets = every.filter(s => any || s.id === setId);
    const at = v => every.findIndex(s => s.id === v.set), sorted = v => v.frets.slice().sort((x, y) => x - y);
    const mean = v => v.frets.reduce((x, y) => x + y, 0) / 3;
    const out = [];
    let zone = null;
    for (const c of chords) {
      const list = sets.flatMap(s => triadVoicings(c.root, c.quality, s.id, tuning, maxFret).flat().map(v => Object.assign(v, { set: s.id }))).sort((x, y) => x.frets[0] - y.frets[0] || at(x) - at(y));
      if (!list.length) return [];
      const prev = out[out.length - 1];
      // The frets a shape leaves the place of the first chord by, one fret of room on each side.
      const outside = v => v.frets.reduce((sum, f) => sum + Math.max(0, zone[0] - 1 - f, f - zone[1] - 1), 0);
      const far = v => v.set === prev.set ? v.frets.reduce((sum, f, k) => sum + Math.abs(f - prev.frets[k]), 0)
        : sorted(v).reduce((sum, f, k) => sum + Math.abs(f - sorted(prev)[k]), 0) + Math.abs(at(v) - at(prev));
      const cost = v => far(v) + (any ? 3 * outside(v) : 0);
      const pick = prev ? list.reduce((best, v) => cost(v) < cost(best) ? v : best)
        : any ? list.reduce((best, v) => Math.abs(mean(v) - [2, 6, 10][start]) < Math.abs(mean(best) - [2, 6, 10][start]) ? v : best)
        : list[Math.min(start, list.length - 1)];
      if (!prev) zone = [Math.min(...pick.frets), Math.max(...pick.frets)];
      out.push(Object.assign({}, pick, { root: c.root, quality: c.quality, moves: prev && prev.set === pick.set ? pick.frets.map((f, k) => f - prev.frets[k]) : null }));
    }
    return out;
  }

  // A bass line through some chords. chords: [{ root, chord, beats }], chord with its tone list. A chord takes one bar
  // of four beats, or half a bar with beats: 2. Two half-bar chords side by side share a bar.
  // kind, the way the notes of a bar are chosen:
  //   roots    the root on each beat
  //   fifth    root and fifth in turn
  //   two      the two-beat: the root for two beats, then the fifth under it for two beats
  //   chord    root, third, fifth, then the seventh, or the third again when the chord has none
  //   boogie   root, 3, 5, 6, and in a second bar of the same chord flat 7, 6, 5, 3
  //   box      root, 5, flat 7 and octave: the box of blues and rock. A major chord with no seventh takes the 6
  //   walking  root, two notes of the chord or of the scale, and on the last beat a note that leads into the next
  //            root. Each bar takes the next of four shapes, so the line does not repeat itself: up the chord, up
  //            the scale, down from the fifth, and down from the octave. When the next bar has the same root, the
  //            last beat does not lead on: it is one more note of the chord or the scale.
  // more.approach, for a walking line: "fret": the note one fret from the next root, from above when the line
  // comes down to it and from under it when the line goes up. "fifth": the fifth of the next root. "key": the note
  // of the key (more.scale, pitch classes) just under the next root.
  // more.variant: 0 is the plain line. Another number takes other orders of the same notes, bar by bar, so one
  // set of chords gives several lines. A walking line changes from bar to bar in every variant.
  // Each note has a name, spelled from its chord. A note that leads on is spelled from the root it leads into: the
  // note one fret under A is G♯, and the note one fret above it is B♭.
  // The hand stays in one place: five frets, from one fret under the first root. Every note is on a string there, so
  // a line never jumps. start picks the place of the first root: low, middle or high on the neck (0, 1, 2).
  // The line is a loop: the last bar leads back into the first root.
  // Each bar: { parts: [{ root, chord, beat }], root, chord, notes: [{ string, fret, midi, label, name, beat, len }] }.
  // beat counts from 0, len is in beats. The label is the degree in the chord, and "→" for a note that leads on.
  const LINE_KINDS = ['roots', 'fifth', 'two', 'chord', 'boogie', 'box', 'walking'];
  const LINE_APPROACHES = ['fret', 'fifth', 'key'];
  // The notes of a bar as degrees, one for each beat. "-": the note before rings on. "v5": the fifth under the root.
  // "A": the note that leads into the next root. The first pattern is the plain line, the others are its variants.
  const LINE_PATTERNS = {
    roots: ['R R R R', 'R R 8 R'], fifth: ['R 5 R 5', 'R R 5 5', 'R 5 8 5'], two: ['R - v5 -', 'R - 8 -'],
    chord: ['R 3 5 7', 'R 5 3 5', 'R 3 5 3'], boogie: ['R 3 5 6'], box: ['R 5 b7 8', 'R 8 b7 5'],
    walking: ['R 3 5 A', 'R 2 3 A', 'R 5 3 A', 'R 8 b7 A']
  };
  // A bar of a walking line before a bar with the same root: its last beat stays in the chord and the scale.
  const LINE_STAY = { 'R 3 5 A': 'R 3 5 6', 'R 2 3 A': 'R 2 3 5', 'R 5 3 A': 'R 5 3 2', 'R 8 b7 A': 'R 8 b7 5' };
  // A name that players read with ease: no double sharp or flat, and no C♭, F♭, E♯ or B♯.
  const plainName = (name, midi) => /^(C♭|F♭|E♯|B♯)$/.test(name) || name.length > 2 ? PC_PLAIN[mod(midi)] : name;
  function bassLine(chords, kind = 'roots', tuning = INSTRUMENTS.bass.tunings[4][0].midi, maxFret = 15, start = 0, more = {}) {
    if (!chords.length) return [];
    if (!LINE_PATTERNS[kind]) kind = 'roots';
    const approach = LINE_APPROACHES.includes(more.approach) ? more.approach : 'fret', variant = more.variant || 0;
    const places = (pc, lo, hi) => { const out = []; for (let s = 0; s < tuning.length; s++) for (let f = Math.max(0, lo); f <= Math.min(maxFret, hi); f++) if (mod(tuning[s] + f) === mod(pc)) out.push({ string: s, fret: f, midi: tuning[s] + f }); return out; };
    const near = (list, prev) => list.reduce((best, p) => !best || Math.abs(p.midi - prev.midi) < Math.abs(best.midi - prev.midi) ? p : best, null);
    const lowest = list => list.slice().sort((x, y) => x.midi - y.midi)[0];
    // The first root: the place nearest to fret 2, 6 or 10, on the lowest string that has it there.
    const centre = [2, 6, 10][start] || 2, firstPc = pcOf(chords[0].root);
    const first = places(firstPc, 0, maxFret).reduce((best, p) => !best || Math.abs(p.fret - centre) < Math.abs(best.fret - centre) ? p : best, null);
    const lo = Math.max(0, Math.min(first.fret - 1, maxFret - 4)), hi = lo + 4;
    const rootOf = (c, i) => i === 0 ? first : lowest(places(pcOf(c.root), lo, hi));
    // Bars: a half-bar chord shares its bar with a half-bar chord after it, and has the whole bar when it stands alone.
    const bars = [];
    for (let i = 0; i < chords.length; i++) {
      const half = chords[i].beats === 2 && chords[i + 1] && chords[i + 1].beats === 2;
      bars.push(half ? [{ c: chords[i], at: i, beat: 0, len: 2 }, { c: chords[i + 1], at: i + 1, beat: 2, len: 2 }] : [{ c: chords[i], at: i, beat: 0, len: 4 }]);
      if (half) i++;
    }
    const parts = bars.flat();
    const out = [];
    let prev = first, boogieHalf = null;
    bars.forEach((bar, b) => {
      const notes = [];
      for (const part of bar) {
        const c = part.c, rootPc = pcOf(c.root), root = rootOf(c, part.at), tones = c.chord.toneList;
        const tone = test => tones.find(t => t.semi > 0 && t.semi < 12 && test(t.label));
        const third = tone(l => /3$/.test(l)) || tone(l => l === '4' || l === '2'), fifth = tone(l => /5$/.test(l)), seventh = tone(l => /7$/.test(l));
        const sixth = tone(l => l === '6') || { semi: 9, label: '6' };
        // The seventh of the box and of the boogie: the one of the chord, else the 6 over a major chord with a plain 3, else a flat 7.
        const blue = seventh || ((kind === 'box' || kind === 'walking') && third && third.label === '3' ? sixth : { semi: 10, label: '♭7' });
        // The 6 of a walking line. A chord with a flat fifth takes its seventh there.
        const walk6 = fifth && fifth.label === '♭5' ? seventh || third : sixth;
        const next = parts[(parts.indexOf(part) + 1) % parts.length], target = rootOf(next.c, next.at);
        const at = (t, from) => t ? Object.assign({ label: t.label }, near(places(rootPc + t.semi, lo, hi), from)) : null;
        const one = Object.assign({ label: '1' }, root);
        // A second bar of the same chord goes on with the second half of the boogie.
        const again = kind === 'boogie' && part.len === 4 && boogieHalf === `${c.root}:${c.chord.id}`;
        boogieHalf = kind === 'boogie' && part.len === 4 && !again ? `${c.root}:${c.chord.id}` : null;
        const list = LINE_PATTERNS[kind], pick = list[variant || kind === 'walking' ? (variant + b) % list.length : 0];
        const stay = kind === 'walking' && pcOf(next.c.root) === rootPc;
        const full = again ? 'b7 6 5 3' : stay ? LINE_STAY[pick] : pick;
        const steps = full.split(' '), plan = part.len === 4 ? steps : [steps[0], steps.includes('A') ? 'A' : steps[0] === 'R' && steps[1] === '-' ? '-' : steps[1]];
        let last = root;
        plan.forEach((step, k) => {
          if (step === '-') { notes[notes.length - 1].len += 1; return; }
          let note;
          if (step === 'R') note = one;
          else if (step === '8') { const octave = places(rootPc, lo, hi).filter(p => p.midi !== root.midi).sort((x, y) => x.midi - y.midi)[0]; note = octave ? Object.assign({ label: '8' }, octave) : one; }
          else if (step === 'v5') { const under = fifth && places(rootPc + fifth.semi, lo, hi).filter(p => p.midi < root.midi).sort((x, y) => y.midi - x.midi)[0]; note = under ? Object.assign({ label: fifth.label }, under) : at(fifth, root) || one; }
          else if (step === 'A') {
            let fret;
            if (approach === 'fifth') { const p = near(places(pcOf(next.c.root) + 7, lo, hi), target); note = { label: '→', string: p.string, fret: p.fret, midi: p.midi, name: spell(next.c.root, '5') }; }
            else {
              // One fret from the root: from above when the line comes down to it, else from under it. The note
              // of the key under it is one or two frets down.
              const down = approach === 'key' && more.scale && !more.scale.includes(mod(target.midi - 1)) && more.scale.includes(mod(target.midi - 2)) ? 2 : 1;
              const above = approach === 'fret' && last.midi > target.midi && target.fret < maxFret;
              fret = above ? target.fret + 1 : target.fret - down >= 0 ? target.fret - down : target.fret + 1;
              // Not the note before again: the other side of the root.
              if (approach === 'fret' && tuning[target.string] + fret === last.midi) fret = fret > target.fret && target.fret > 0 ? target.fret - 1 : target.fret < maxFret ? target.fret + 1 : fret;
              note = { label: '→', string: target.string, fret, midi: tuning[target.string] + fret, name: spell(next.c.root, fret > target.fret ? '♭2' : target.fret - fret === 2 ? '♭7' : '7') };
            }
          } else note = at(step === '3' ? third : step === '5' ? fifth : step === '7' ? seventh || third : step === '6' ? (kind === 'walking' ? walk6 : sixth) : step === '2' ? { semi: 2, label: '2' } : blue, last) || one;
          notes.push({ string: note.string, fret: note.fret, midi: note.midi, label: note.label, name: plainName(note.name || spell(c.root, note.label === '8' ? '1' : note.label), note.midi), beat: part.beat + k, len: 1 });
          last = note;
        });
        prev = last;
      }
      out.push({ parts: bar.map(p => ({ root: p.c.root, chord: p.c.chord, beat: p.beat })), root: bar[0].c.root, chord: bar[0].c.chord, notes });
    });
    return out;
  }

  // A scale in thirds or sixths along two strings: each note of the scale on the low string, with the note a third
  // (two scale steps) above it on the next string, or a sixth (five steps) above it on the string after that.
  // semis: 3 or 4 for a third, 8 or 9 for a sixth. Only for scales of seven notes.
  // A bass plays two notes further apart, where they sound clear: the octave, two strings up, and the tenth (a third
  // and an octave), three strings up. PAIR_KINDS: the scale steps between the two notes, and the strings between them.
  const PAIR_KINDS = { thirds: { step: 2, across: 1 }, sixths: { step: 5, across: 2 }, octaves: { step: 7, across: 2 }, tenths: { step: 9, across: 3 } };
  function pairs(rootName, scale, kind = 'thirds', lowString = 3, tuning = STANDARD, maxFret = 15) {
    const tones = scale.toneList, rootPc = pcOf(rootName);
    const { step, across } = PAIR_KINDS[kind] || PAIR_KINDS.thirds, highString = lowString + across;
    if (tones.length !== 7 || highString >= tuning.length) return [];
    const out = [];
    for (let f = 0; f <= maxFret; f++) {
      const midi = tuning[lowString] + f, i = tones.findIndex(t => mod(rootPc + t.semi) === mod(midi));
      if (i < 0) continue;
      const up = tones[(i + step) % 7], semis = up.semi + 12 * Math.floor((i + step) / 7) - tones[i].semi, fret = midi + semis - tuning[highString];
      if (fret < 0 || fret > maxFret) continue;
      out.push({ degree: i + 1, semis, low: { string: lowString, fret: f, midi, label: tones[i].label }, high: { string: highString, fret, midi: midi + semis, label: up.label } });
    }
    return out;
  }

  // The chords of a typed or pasted line: "Dm7 G7 Cmaj7", "C | Am | F | G", "F#m7b5, B7", "C-G-Am-F".
  // The ways guitarists write a chord are read: Cmin7, C-7, CM7, CΔ, Cø, Co7, C+. The bass of a slash chord is left
  // out: C/E counts as C. unread: the words that are no chord.
  const CHORD_ALIAS = { maj: 'major', M: 'major', min: 'minor', mi: 'minor', '-': 'minor', dim: 'dim', o: 'dim', aug: 'aug', sus: 'sus4',
    M7: 'maj7', ma7: 'maj7', 'Δ': 'maj7', 'Δ7': 'maj7', min7: 'm7', mi7: 'm7', '-7': 'm7', dom7: '7', 'ø': 'm7b5', 'ø7': 'm7b5', 'min7♭5': 'm7b5', '-7♭5': 'm7b5',
    dim7: 'dim7', o7: 'dim7', mM7: 'mmaj7', 'minmaj7': 'mmaj7', mmaj7: 'mmaj7', '7sus': '7sus4', aug7: '7sharp5', '7+': '7sharp5', '+7': '7sharp5', M9: 'maj9', min9: 'm9', '-9': 'm9',
    min6: 'm6', '-6': 'm6', 69: '69', min11: 'm11', '-11': 'm11', 2: 'sus2', 4: 'sus4', add2: 'add9', 'maj7♯5': 'augmaj7', 'M7♯5': 'augmaj7' };
  function parseChords(text) {
    const chords = [], unread = [];
    const words = String(text).replace(/[,;|→>–—]/g, ' ').replace(/-(?=[A-G])/g, ' ').split(/\s+/).filter(Boolean);
    for (const word of words) {
      // Repeat signs, bar numbers and "N.C." are not chords and need no remark.
      if (/^[\d.:%x×()[\]]+$/i.test(word) || /^n\.?c\.?$/i.test(word)) continue;
      const m = /^([A-Ga-g])([#b♯♭]?)(.*)$/.exec(word.replace(/\/[A-Ga-g][#b♯♭]?$/, ''));
      const name = m && m[1].toUpperCase() + (m[2] === '#' || m[2] === '♯' ? '♯' : m[2] ? '♭' : '');
      const sym = m ? m[3].replace(/[()]/g, '').replace(/#/g, '♯').replace(/b(?=\d)/g, '♭') : '';
      const chord = m && (sym === '' ? chordById('major') : chordById(CHORD_ALIAS[sym]) || CHORDS.find(c => c.symbol.replace(/[()]/g, '') === sym) || chordById(CHORD_ALIAS[sym.toLowerCase()]) || CHORDS.find(c => c.symbol.replace(/[()]/g, '').toLowerCase() === sym.toLowerCase()));
      if (chord) chords.push({ root: ROOTS.includes(name) ? name : PC_PLAIN[pcOf(name)], chord }); else unread.push(word);
    }
    return { chords, unread };
  }

  // Scale positions. Pentatonic: two notes per string. Seven-note scales: three notes per string.
  // Position k starts on the k-th scale tone found on the low string. Each position takes the lowest place where it
  // fits between the nut and maxFret. A position that fits nowhere is cut at the nut or the last fret (partial: true),
  // so the numbers never skip.
  function positions(rootName, scale, tuning = STANDARD, maxFret = 24) {
    const perString = scale.toneList.length === 5 ? 2 : scale.toneList.length === 7 ? 3 : 0;
    if (!perString) return [];
    const rootPc = pcOf(rootName);
    const pcs = new Set(scale.toneList.map(t => mod(rootPc + t.semi)));
    const scaleMidis = [];
    const strings = tuning.length;
    for (let m = tuning[0] - 12; m <= tuning[strings - 1] + maxFret + 12; m++) if (pcs.has(mod(m))) scaleMidis.push(m);
    const size = scale.toneList.length;
    const best = new Map();
    for (let startIndex = 0; startIndex + strings * perString <= scaleMidis.length; startIndex++) {
      const notes = [];
      for (let s = 0; s < strings; s++) for (let n = 0; n < perString; n++) {
        const midi = scaleMidis[startIndex + s * perString + n];
        notes.push({ string: s, fret: midi - tuning[s], midi });
      }
      const inside = notes.filter(n => n.fret >= 0 && n.fret <= maxFret);
      const degreeIndex = scale.toneList.findIndex(t => mod(t.semi) === mod(notes[0].midi - rootPc));
      const had = best.get(degreeIndex);
      const full = inside.length === notes.length;
      if (had && (had.full || (!full && had.notes.length >= inside.length))) continue;
      if (inside.length < 4) continue;
      best.set(degreeIndex, { full, notes: inside });
    }
    const result = [];
    for (const [degreeIndex, { full, notes }] of best) {
      const frets = notes.map(n => n.fret);
      result.push({ index: degreeIndex + 1, startLabel: scale.toneList[degreeIndex].label, notes, low: Math.min(...frets), high: Math.max(...frets), partial: !full });
    }
    return result.sort((a, b) => a.low - b.low);
  }

  // The notes of some tones (a scale or a chord) in one pentatonic box p, as one run from low to high: each pitch once.
  // A pitch between the frets of the box goes there. A pitch that the box frets miss (a one-fret stretch) goes on the
  // string where the hand spans fewer frets: the A-shape C major box plays 3 5 6 on the B string, the G-shape 4 5 7
  // on the G string. Below the lowest box note and above the highest one, only the frets of the box count.
  function fillBox(p, tones, rootPc, tuning, maxFret) {
    const toneOf = midi => tones.find(t => mod(rootPc + t.semi) === mod(midi));
    const midis = p.notes.map(n => n.midi), bottom = Math.min(...midis), top = Math.max(...midis);
    // A box cut at the nut or the last fret takes the frets up to that end.
    const low = p.partial && p.low <= 2 ? 0 : p.low, high = p.partial && p.high >= maxFret - 2 ? maxFret : p.high;
    const notes = [];
    for (let s = 0; s < tuning.length; s++) for (let f = low; f <= high; f++) {
      const midi = tuning[s] + f, t = toneOf(midi);
      if (!t || notes.some(n => n.midi === midi)) continue;
      // A pitch inside the box on two strings: keep the place of the pentatonic note, else the first string.
      const own = p.notes.find(n => n.midi === midi);
      if (own && own.string !== s) continue;
      if ((midi < bottom && s !== 0) || (midi > top && s !== tuning.length - 1)) continue;
      notes.push({ string: s, fret: f, midi, label: t.label });
    }
    for (let midi = bottom + 1; midi < top; midi++) {
      const t = toneOf(midi);
      if (!t || notes.some(n => n.midi === midi)) continue;
      // The best place is inside the box, then the one that keeps the box narrow, then the one with the hand narrow on its string.
      let best = null;
      const all = notes.map(n => n.fret);
      for (let s = 0; s < tuning.length; s++) {
        const f = midi - tuning[s];
        if (f < 0 || f > maxFret) continue;
        const out = Math.max(0, low - f, f - high);
        if (out > 2) continue;
        const frets = p.notes.filter(n => n.string === s).map(n => n.fret).concat(f);
        const score = out * 100 + (Math.max(f, ...all) - Math.min(f, ...all)) * 10 + Math.max(...frets) - Math.min(...frets);
        if (!best || score < best.score) best = { score, note: { string: s, fret: f, midi, label: t.label } };
      }
      if (best) notes.push(best.note);
    }
    notes.sort((a, b) => a.string - b.string || a.fret - b.fret);
    const frets = notes.map(n => n.fret);
    return { index: p.index, partial: p.partial, notes, low: Math.min(...frets), high: Math.max(...frets) };
  }

  // Vertical boxes of 4 or 5 frets. A pentatonic scale is its own five boxes. A seven-note scale takes the five boxes
  // of the pentatonic on its root (major with a 3, else minor) and fills each with the other scale notes, one or two
  // of them a fret outside the box. A blues scale is its pentatonic boxes with the added note.
  const BLUES_BASE = { blues: 'minor-pentatonic', 'major-blues': 'major-pentatonic' };
  function boxes(rootName, scale, tuning = STANDARD, maxFret = 24) {
    const size = scale.toneList.length;
    if (size === 5) return positions(rootName, scale, tuning, maxFret);
    if (size !== 7 && !BLUES_BASE[scale.id]) return [];
    const rootPc = pcOf(rootName);
    const pent = scaleById(BLUES_BASE[scale.id] || (scale.toneList.some(t => t.label === '3') ? 'major-pentatonic' : 'minor-pentatonic'));
    return positions(rootName, pent, tuning, maxFret).map(p => {
      const box = fillBox(p, scale.toneList, rootPc, tuning, maxFret);
      return Object.assign(box, { startLabel: box.notes[0].label, partial: p.partial });
    });
  }

  // Sequences to practise a position: the notes in the order you play them, up and then down.
  // Thirds pair each note with the one two steps up. Groups of 3 go two up and one back (1 2 3, 2 3 4 ...),
  // groups of 4 the same with four notes. Each group is a list of notes, so a page can mark where a group starts.
  const SEQUENCES = [
    { id: 'updown', name: 'Up and down', short: 'Scale' }, { id: 'thirds', name: 'Thirds', short: 'Thirds' },
    { id: 'threes', name: 'Groups of 3', short: 'Threes' }, { id: 'fours', name: 'Groups of 4', short: 'Fours' }
  ];
  function sequence(notes, id) {
    const up = notes.slice().sort((a, b) => a.midi - b.midi || a.string - b.string), n = up.length, down = up.slice().reverse();
    if (id === 'updown') return [up, down.slice(1)].filter(g => g.length);
    const out = [];
    if (id === 'thirds') {
      for (let i = 0; i + 2 < n; i++) out.push([up[i], up[i + 2]]);
      for (let i = 0; i + 2 < n; i++) out.push([down[i], down[i + 2]]);
      return out;
    }
    const k = id === 'fours' ? 4 : 3;
    for (let i = 0; i + k <= n; i++) out.push(up.slice(i, i + k));
    for (let i = 0; i + k <= n; i++) out.push(down.slice(i, i + k));
    return out;
  }

  // Slash chords: the shapes of a chord with another note in the bass, for example C/E or C/B♭.
  // The bass note goes on a string under the shape, within reach of the hand (C/G: 3 3 2 0 1 0). When no string
  // under it fits, a string of the shape that plays the bass note becomes the lowest one (C/E: x x 2 0 1 0).
  function slashShapes(rootName, chordId, bassName, tuning = STANDARD) {
    const bass = pcOf(bassName), rootPc = pcOf(rootName);
    const out = [], seen = new Set();
    for (const sh of chordShapes(rootName, chordId, tuning)) {
      const used = sh.frets.map((f, s) => f === null ? null : s).filter(s => s !== null);
      const low = used[0];
      const fretted = sh.frets.filter(f => f !== null && f > 0);
      const lo = fretted.length ? Math.min(...fretted) : 0, hi = fretted.length ? Math.max(...fretted) : 0;
      let frets = null;
      for (let s = low - 1; s >= 0 && !frets; s--) for (let f = Math.max(0, lo - 2); f <= hi + 1 && !frets; f++) {
        if (mod(tuning[s] + f) === bass) frets = sh.frets.map((x, k) => k === s ? f : k < low ? null : x);
      }
      const onBass = used.find(s => mod(tuning[s] + sh.frets[s]) === bass);
      if (!frets && onBass !== undefined) frets = sh.frets.map((f, s) => s < onBass ? null : f);
      if (!frets) continue;
      const sounding = frets.map((f, s) => f === null ? null : mod(tuning[s] + f)).filter(x => x !== null);
      const span = frets.filter(f => f !== null && f > 0);
      if (sounding.length < 3 || !sounding.includes(rootPc) || (span.length && Math.max(...span) - Math.min(...span) > 4)) continue;
      const key = frets.join();
      if (seen.has(key)) continue;
      seen.add(key);
      const used2 = frets.filter(f => f !== null);
      out.push({ id: sh.id, name: sh.name, frets, low: Math.min(...used2), high: Math.max(...used2) });
    }
    return out;
  }

  // Drop 2 and drop 3 voicings of four-note chords on a set of strings, as on the Triads page.
  // A close voicing (the four notes inside one octave) drops its second note from the top (drop 2)
  // or its third (drop 3) by an octave. Drop 3 skips a string. The result groups the shapes by the tone in the bass.
  const DROP_SETS = {
    drop2: [{ id: '6543', strings: [0, 1, 2, 3] }, { id: '5432', strings: [1, 2, 3, 4] }, { id: '4321', strings: [2, 3, 4, 5] }],
    drop3: [{ id: '6432', strings: [0, 2, 3, 4] }, { id: '5321', strings: [1, 3, 4, 5] }]
  };
  function dropVoicings(rootName, chordId, kind, setId, tuning = STANDARD, maxFret = 15) {
    // The sets are written for six strings. On seven strings they sit on the six high ones.
    const chord = chordById(chordId), six = tuning.length >= 6 && (DROP_SETS[kind].find(s => s.id === setId) || {}).strings;
    const set = six ? six.map(s => s + extraStrings(tuning)) : null;
    // Only chords inside one octave have a close voicing to drop from: add9 has its 9 above the octave.
    if (!chord || chord.toneList.length !== 4 || chord.toneList.some(t => t.semi >= 12) || !set) return [];
    const semis = chord.toneList.map(t => t.semi), rootPc = pcOf(rootName);
    const result = [[], [], [], []];
    for (let inv = 0; inv < 4; inv++) {
      const idx = [0, 1, 2, 3].map(k => (inv + k) % 4);
      const close = idx.map((i, k) => semis[i] + (inv + k >= 4 ? 12 : 0));
      const pick = kind === 'drop2' ? [2, 0, 1, 3] : [1, 0, 2, 3];
      const voiced = pick.map((k, j) => close[k] - (j === 0 ? 12 : 0)), order = pick.map(k => idx[k]);
      for (let bassFret = 0; bassFret <= maxFret; bassFret++) {
        const bassMidi = tuning[set[0]] + bassFret;
        if (mod(bassMidi - rootPc) !== mod(voiced[0])) continue;
        const frets = voiced.map((v, j) => bassMidi + v - voiced[0] - tuning[set[j]]);
        if (frets.some(f => f < 0 || f > maxFret) || Math.max(...frets) - Math.min(...frets) > 4) continue;
        result[order[0]].push({ kind, strings: set, frets, tones: order.map(i => chord.toneList[i].label) });
      }
    }
    return result;
  }

  // Fingers for a shape: 1 is the index finger. A shape with more than four fretted notes takes a barre with finger 1
  // on its lowest fret. The other notes get the finger of their distance from the lowest fret, or the next free one.
  // Where this rule is not sure (two notes side by side on the lowest fret without a barre, or a fifth finger),
  // every finger is null: no number is better than a wrong one.
  // Fingers for the notes of one position of a scale: a Map from "string:fret" to a finger, 1 (index) to 4 (little).
  // An open string, or a string at the capo, has no finger. null: this rule is not sure, and no number is better than
  // a wrong one.
  // A box: the hand has a place, four frets wide, with one finger for each fret. The place is the four frets that
  // hold the most notes, the higher one when two hold as many. A string whose notes do not fit there moves the hand
  // one fret, as the B string does in many boxes. A string with open notes is played in the first position, where
  // the finger has the number of the fret.
  // Notes five frets apart on one string are a stretch: 1 and 4 at the ends. A note between them is 3 when it sits
  // one fret under the highest, else 2. Shapes of three notes on each string (threePerString) use this on every string.
  function scaleFingers(notes, threePerString = false) {
    const out = new Map(), fretted = notes.filter(n => n.fret > 0);
    if (!fretted.length) return out;
    const all = fretted.map(n => n.fret), lo = Math.min(...all), hi = Math.max(...all);
    if (!threePerString && hi - lo > 4) return null;
    let place = lo;
    if (notes.some(n => n.fret === 0)) place = 1;
    else if (hi - lo === 4) { const inside = w => all.filter(f => f >= w && f <= w + 3).length; place = inside(lo + 1) >= inside(lo) ? lo + 1 : lo; }
    for (const s of new Set(fretted.map(n => n.string))) {
      const on = fretted.filter(n => n.string === s).map(n => n.fret).sort((a, b) => a - b);
      const first = on[0], last = on[on.length - 1], span = last - first, put = (f, finger) => out.set(`${s}:${f}`, finger);
      if (notes.some(n => n.string === s && n.fret === 0)) {
        if (last > 4) return null;
        for (const f of on) put(f, f);
      } else if (on.length === 3 && span <= 4 && (threePerString || span === 4)) {
        put(first, 1); put(last, 4); put(on[1], last - on[1] === 1 && on[1] - first > 1 ? 3 : 2);
      } else if (on.length === 2 && span === 4) {
        put(first, 1); put(last, 4);
      } else if (span <= 3) {
        // The place of the hand, moved only as far as these notes need.
        const w = first < place ? first : last > place + 3 ? last - 3 : place;
        for (const f of on) put(f, f - w + 1);
      } else return null;
    }
    return out;
  }
  function fingers(frets) {
    const none = frets.map(() => null);
    const fretted = frets.map((f, s) => ({ f, s })).filter(x => x.f !== null && x.f > 0);
    if (!fretted.length) return none;
    const min = Math.min(...fretted.map(x => x.f)), atMin = fretted.filter(x => x.f === min);
    const out = frets.map(() => null);
    const taken = new Set();
    let rest = fretted;
    if (fretted.length > 4) {
      if (atMin.length < 2) return none;
      atMin.forEach(x => { out[x.s] = 1; });
      taken.add(1);
      rest = fretted.filter(x => x.f !== min);
    } else if (atMin.some((x, i) => i > 0 && x.s === atMin[i - 1].s + 1)) return none;
    for (const x of rest.slice().sort((a, b) => a.f - b.f || a.s - b.s)) {
      let finger = Math.min(4, 1 + x.f - min);
      while (taken.has(finger)) finger++;
      if (finger > 4) return none;
      out[x.s] = finger;
      taken.add(finger);
    }
    return out;
  }

  // One-octave shapes, the way a bass player learns a scale or a chord: from a root up to its octave, with the hand in
  // one place. The hand covers four frets, one for each finger. finger: the finger on the root, 1 (index), 2 (middle)
  // or 4 (little), which puts the four frets at the root, one fret under it, or three frets under it.
  // Each note goes to the lowest string where its fret is under the hand. A note with no such place goes one fret
  // outside: above the hand on its string when the index finger holds the root (a stretch), else below the hand on
  // the next string (the hand moves back one fret). A shape that needs more than five frets is left out.
  // tones: the tone list of a scale or a chord. A tone above the octave, such as a 9, sits inside the octave.
  // notes: from the root to its octave. fingers: a Map from "string:fret" to a finger, without the open strings.
  function octaveShapes(rootName, tones, tuning = STANDARD, maxFret = 24) {
    const rootPc = pcOf(rootName), out = [];
    const steps = [...new Map(tones.map(t => [mod(t.semi), { semi: mod(t.semi), label: t.label }])).values()].sort((x, y) => x.semi - y.semi);
    if (!steps.length || steps[0].semi !== 0) return out;
    steps.push({ semi: 12, label: steps[0].label });
    for (let s = 0; s < tuning.length; s++) for (let r = 0; r <= maxFret; r++) {
      if (mod(tuning[s] + r) !== rootPc) continue;
      for (const finger of [1, 2, 4]) {
        const lo = r - (finger - 1), hi = lo + 3;
        if (lo < 0) continue;
        const notes = [];
        let string = s;
        for (const step of steps) {
          const midi = tuning[s] + r + step.semi;
          let best = null;
          for (let k = string; k < tuning.length; k++) {
            const f = midi - tuning[k], away = f < lo ? lo - f : f > hi ? f - hi : 0;
            if (f < 0 || f > maxFret || away > 1) continue;
            // Under the hand first. Outside it, the side that the finger on the root asks for.
            const rank = away === 0 ? 0 : (f > hi) === (finger === 1) ? 1 : 2;
            if (!best || rank < best.rank) best = { rank, note: { string: k, fret: f, midi, label: step.label } };
          }
          if (!best) break;
          notes.push(best.note);
          string = best.note.string;
        }
        const frets = notes.map(n => n.fret), low = Math.min(...frets), high = Math.max(...frets);
        if (notes.length !== steps.length || high - low > 4) continue;
        // Fingers: the hand moves one fret for a string with a note outside its place. Four frets apart is a stretch.
        const fingers = new Map();
        for (const k of new Set(notes.map(n => n.string))) {
          const on = notes.filter(n => n.string === k).map(n => n.fret), first = Math.min(...on), last = Math.max(...on);
          const base = first < lo ? lo - 1 : last > hi ? lo + 1 : lo;
          for (const f of on) if (f > 0) fingers.set(`${k}:${f}`, last - first === 4 ? (f === first ? 1 : f === last ? 4 : last - f === 1 ? 3 : 2) : f - base + 1);
        }
        // A string that moves the hand can put another finger on the root: then this is the shape of that finger.
        if (r > 0 && fingers.get(`${s}:${r}`) !== finger) continue;
        out.push({ finger, string: s, fret: r, notes, low, high, fingers });
      }
    }
    return out.sort((x, y) => x.low - y.low || x.string - y.string || x.finger - y.finger);
  }

  // Arpeggio positions: the notes of a chord inside each of the five boxes of the pentatonic scale on its root
  // (major with a 3, else minor). A box covers 4 or 5 frets.
  function arpeggioBoxes(rootName, chordId, tuning = STANDARD, maxFret = 24) {
    const chord = chordById(chordId), rootPc = pcOf(rootName);
    const pent = scaleById(chord.toneList.some(t => t.label === '3') ? 'major-pentatonic' : 'minor-pentatonic');
    return positions(rootName, pent, tuning, maxFret).map(p => fillBox(p, chord.toneList, rootPc, tuning, maxFret)).filter(p => p.notes.length);
  }

  // The frequency of a buffer, or null when it has no clear pitch. Periods from 60 Hz to 1000 Hz. lowest: another
  // low limit in Hz, for a string below 60 Hz. The buffer must hold two periods of it or more.
  // A note counts by how well the sound repeats, not by how loud it is: a quiet string, such as an electric guitar
  // that is not plugged in, repeats as well as a loud one, and the noise of a room does not repeat. clear is the
  // part of the sound that repeats after one period, 0 to 1: a string gives 0.8 and more, noise 0.1.
  const CLEAR = 0.5;
  function pitchOf(buf, rate, lowest = 60) {
    // Above 30 kHz, half the samples are enough: the pitch comes out the same, with a quarter of the work.
    if (rate > 30000) {
      const half = new Float32Array(buf.length >> 1);
      for (let i = 0; i < half.length; i++) half[i] = (buf[2 * i] + buf[2 * i + 1]) * 0.5;
      return pitchOf(half, rate / 2, lowest);
    }
    let power = 0;
    for (const v of buf) power += v * v;
    power /= buf.length;
    // Under this level a microphone gives only its own noise.
    if (Math.sqrt(power) < 0.0005) return null;
    const minLag = Math.floor(rate / 1000), maxLag = Math.min(Math.floor(rate / lowest), buf.length >> 1);
    const c = new Float32Array(maxLag + 2);
    // Normalize by the energy of the two overlapping windows. Dividing by
    // length alone biases the peak with the starting phase of low notes.
    const energy = new Float64Array(buf.length + 1);
    for (let i = 0; i < buf.length; i++) energy[i + 1] = energy[i] + buf[i] * buf[i];
    const correlation = lag => {
      let dot = 0;
      for (let i = 0; i + lag < buf.length; i++) dot += buf[i] * buf[i + lag];
      const total = energy[buf.length - lag] + energy[buf.length] - energy[lag];
      return total > 0 ? 2 * dot / total : 0;
    };
    for (let lag = minLag; lag <= maxLag + 1; lag++) c[lag] = correlation(lag);
    // Start after the first dip, so the peak at lag 0 does not count. Then take the first peak that is nearly as high
    // as the highest one: later peaks are whole multiples of the period and would read an octave or more too low.
    let start = minLag;
    while (start < maxLag && c[start] > c[start + 1]) start++;
    let top = -Infinity;
    for (let lag = start; lag <= maxLag; lag++) top = Math.max(top, c[lag]);
    if (!(top > 0)) return null;
    let at = -1;
    for (let lag = Math.max(start, minLag + 1); lag <= maxLag; lag++) if (c[lag] >= 0.9 * top && c[lag] >= c[lag - 1] && c[lag] >= c[lag + 1]) { at = lag; break; }
    if (at < 0 || c[at] < CLEAR) return null;
    const a = c[at - 1], b = c[at], d = c[at + 1], shift = (a - d) / (2 * (a - 2 * b + d) || 1);
    const period = at + (Number.isFinite(shift) ? shift : 0);
    if (lowest >= 60) return rate / period;
    // A low string has few periods in the buffer, and one period reads some cents off. The sound also repeats after
    // two or three periods. That peak is read the same way and divided, which is that many times as exact.
    const many = Math.floor((buf.length >> 1) / period);
    if (many < 2) return rate / period;
    const sum = correlation;
    const near = Math.round(many * period), reach = 2 + Math.ceil(0.006 * near);
    let best = near, bestSum = -Infinity;
    for (let lag = near - reach; lag <= near + reach; lag++) { const x = sum(lag); if (x > bestSum) { bestSum = x; best = lag; } }
    const a2 = sum(best - 1), d2 = sum(best + 1), shift2 = (a2 - d2) / (2 * (a2 - 2 * bestSum + d2) || 1);
    return rate * many / (best + (Number.isFinite(shift2) && Math.abs(shift2) <= 1 ? shift2 : 0));
  }
  // How to listen for the strings of a tuning. A low tuning has a string under 70 Hz: a bass, or a guitar with seven
  // strings. It needs a lower limit and a longer piece of sound: 16384 samples read the low B of a bass within 3 cents.
  // Other tunings keep the limit and the 4096 samples of before.
  const hearing = tuning => 440 * Math.pow(2, (Math.min(...tuning) - 69) / 12) < 70 ? { lowest: 25, samples: 16384 } : { lowest: 60, samples: 4096 };
  // An FFT in place, for the note guess. re and im have a length that is a power of 2.
  function fft(re, im) {
    const n = re.length;
    for (let i = 1, j = 0; i < n; i++) {
      let bit = n >> 1;
      for (; j & bit; bit >>= 1) j ^= bit;
      j ^= bit;
      if (i < j) { [re[i], re[j]] = [re[j], re[i]]; [im[i], im[j]] = [im[j], im[i]]; }
    }
    for (let len = 2; len <= n; len <<= 1) {
      const ang = -2 * Math.PI / len, wr = Math.cos(ang), wi = Math.sin(ang);
      for (let i = 0; i < n; i += len) {
        let cr = 1, ci = 0;
        for (let k = 0; k < len / 2; k++) {
          const a = i + k, b = a + len / 2, tr = re[b] * cr - im[b] * ci, ti = re[b] * ci + im[b] * cr;
          re[b] = re[a] - tr; im[b] = im[a] - ti; re[a] += tr; im[a] += ti;
          const nr = cr * wr - ci * wi; ci = cr * wi + ci * wr; cr = nr;
        }
      }
    }
  }
  // The notes that sound in a short stretch of a recording, strongest first: [{ midi, pc, strength }] from E1 to C6.
  // A note is as strong as its first six harmonics together. The strongest note is taken, its harmonics are taken
  // out of the spectrum, and the search goes on. So one note with its overtones (C with the G and E above it)
  // reads as C alone, and a chord as its notes. A note below a quarter of the strongest one does not count.
  function notesAt(samples, rate, max = 6) {
    let n = 1;
    while (n * 2 <= Math.min(samples.length, 16384)) n *= 2;
    if (n < 2048) return [];
    const re = new Float64Array(n), im = new Float64Array(n);
    for (let i = 0; i < n; i++) re[i] = samples[i] * (0.5 - 0.5 * Math.cos(2 * Math.PI * i / (n - 1)));
    fft(re, im);
    const mag = new Float64Array(n / 2);
    for (let k = 0; k < mag.length; k++) mag[k] = Math.hypot(re[k], im[k]);
    const bin = f => f * n / rate;
    // The loudest bin near a frequency: a recording can be a little sharp or flat.
    const near = f => { const b = bin(f); let m = 0; for (let k = Math.floor(b) - 1; k <= Math.ceil(b) + 1; k++) if (k > 0 && k < mag.length) m = Math.max(m, mag[k]); return m; };
    const weights = [1, 0.8, 0.64, 0.5, 0.4, 0.32];
    // A note needs its own fundamental: without it, a note an octave below would collect the harmonics of others.
    const strength = midi => {
      const f = 440 * Math.pow(2, (midi - 69) / 12), parts = weights.map((w, h) => f * (h + 1) < rate / 2 - 50 ? near(f * (h + 1)) : 0);
      if (parts[0] < 0.15 * Math.max(...parts)) return 0;
      return parts.reduce((s, m, h) => s + weights[h] * m, 0);
    };
    const out = [];
    let first = 0;
    for (let round = 0; round < max; round++) {
      let best = null;
      for (let m = 28; m <= 84; m++) { const v = strength(m); if (!best || v > best.v) best = { m, v }; }
      if (!best || !(best.v > 0)) break;
      if (!first) first = best.v;
      if (best.v < first * 0.25) break;
      out.push({ midi: best.m, pc: mod(best.m), strength: best.v / first });
      const f = 440 * Math.pow(2, (best.m - 69) / 12);
      for (let h = 1; h <= 12; h++) { const b = bin(f * h); for (let k = Math.floor(b) - 2; k <= Math.ceil(b) + 2; k++) if (k > 0 && k < mag.length) mag[k] = 0; }
    }
    return out;
  }

  // The spectrum of a short stretch of a recording: how loud each frequency is. The stretch gets a soft start and
  // end. n is the number of samples that count, a power of 2, and bin k is the frequency k * rate / n.
  function spectrum(samples) {
    let n = 1;
    while (n * 2 <= Math.min(samples.length, 16384)) n *= 2;
    if (n < 2048) return null;
    const re = new Float64Array(n), im = new Float64Array(n);
    for (let i = 0; i < n; i++) re[i] = samples[i] * (0.5 - 0.5 * Math.cos(2 * Math.PI * i / (n - 1)));
    fft(re, im);
    const mag = new Float64Array(n / 2);
    for (let k = 0; k < mag.length; k++) mag[k] = Math.hypot(re[k], im[k]);
    return { mag, n };
  }
  // How strong each of the twelve note names is in a short stretch of a recording, over all octaves from 70 Hz to
  // 1400 Hz. Unlike notesAt it does not choose notes, so a loud voice or bass does not hide the chord under it.
  // Only the peaks of the spectrum count: the sound between two peaks is drums and noise, not notes. Above 1400 Hz
  // the overtones of the notes outnumber the notes.
  function chroma(samples, rate) {
    const out = new Float64Array(12), sp = spectrum(samples);
    if (!sp) return out;
    const { mag, n } = sp;
    for (let k = Math.max(1, Math.ceil(70 * n / rate)); k < 1400 * n / rate && k < n / 2 - 1; k++) {
      if (mag[k] < mag[k - 1] || mag[k] < mag[k + 1]) continue;
      // A peak between two notes counts for neither. The square root keeps one loud note from ruling the sum.
      const m = 69 + 12 * Math.log2(k * rate / n / 440), near = Math.round(m);
      if (Math.abs(m - near) <= 0.35) out[mod(near)] += Math.sqrt(mag[k]);
    }
    return out;
  }
  // How far a recording is from the pitch A = 440 Hz, in semitones from -0.5 to 0.5: many records are a little
  // sharp or flat. The peaks of the spectrum in 40 places of the song each say how far they are from the nearest
  // note, and the loud peaks say it louder. sure is 0 to 1: how well the peaks agree. To read a recording that is
  // off by t, give the reader the rate divided by 2^(t / 12): it then hears each note at its name.
  function tuning(mono, rate) {
    const size = 8192, places = 40;
    let x = 0, y = 0, all = 0;
    for (let p = 0; p < places; p++) {
      const at = Math.floor((p + 0.5) / places * Math.max(0, mono.length - size)), sp = spectrum(mono.subarray(at, at + size));
      if (!sp) continue;
      const { mag, n } = sp;
      let top = 0;
      for (let k = 0; k < mag.length; k++) if (mag[k] > top) top = mag[k];
      for (let k = Math.ceil(150 * n / rate); k < 2000 * n / rate && k < mag.length - 1; k++) {
        if (mag[k] < 0.05 * top || mag[k] < mag[k - 1] || mag[k] < mag[k + 1]) continue;
        // The true place of a peak lies between the bins: a curve through the peak and its two neighbours finds it.
        const a = Math.log(mag[k - 1] + 1e-12), b = Math.log(mag[k]), c = Math.log(mag[k + 1] + 1e-12), d = (a - c) / (2 * (a - 2 * b + c) || 1);
        const note = 69 + 12 * Math.log2((k + Math.max(-0.5, Math.min(0.5, d))) * rate / n / 440), off = 2 * Math.PI * (note - Math.round(note));
        x += mag[k] * Math.cos(off); y += mag[k] * Math.sin(off); all += mag[k];
      }
    }
    return { tune: all ? Math.atan2(y, x) / (2 * Math.PI) : 0, sure: all ? Math.hypot(x, y) / all : 0 };
  }
  // The major or minor chord that fits a chroma best: { root, minor, fit }, where fit is 0 to 1. null for silence.
  function triadFrom(c) {
    let all = 0, best = null;
    for (let i = 0; i < 12; i++) all += c[i] * c[i];
    if (!(all > 0)) return null;
    for (let root = 0; root < 12; root++) for (const third of [4, 3]) {
      const fit = (c[root] + c[(root + third) % 12] + c[(root + 7) % 12]) / Math.sqrt(3 * all);
      if (!best || fit > best.fit) best = { root, minor: third === 3, fit };
    }
    return best;
  }

  // The chords along a song. chromas has the chroma of each step of the song (null for a quiet step), and step is
  // the length of a step in seconds. The result is [{ t, end, root, minor }]. A step reads with its two neighbours,
  // a guess stays only if the steps around it agree (the most common one of five), equal steps join, and a chord
  // shorter than half a second goes.
  function chordsAlong(chromas, step) {
    const raw = chromas.map((c, i) => {
      if (!c) return null;
      const sum = new Float64Array(12);
      for (let d = -1; d <= 1; d++) { const g = chromas[i + d]; if (g) for (let k = 0; k < 12; k++) sum[k] += (d ? 0.5 : 1) * g[k]; }
      const best = triadFrom(sum);
      return best && best.fit > 0.6 ? best.root * 2 + (best.minor ? 1 : 0) : null;
    });
    const calm = raw.map((_, k) => {
      const count = new Map();
      for (let d = -2; d <= 2; d++) { const v = raw[k + d]; if (v !== undefined && v !== null) count.set(v, (count.get(v) || 0) + 1); }
      let best = null;
      count.forEach((n, v) => { if (!best || n > best.n || (n === best.n && v === raw[k])) best = { v, n }; });
      return best && best.n >= 2 ? best.v : null;
    });
    const out = [];
    calm.forEach((v, k) => {
      const last = out[out.length - 1], t = k * step;
      if (v === null) return;
      if (last && last.v === v && t - last.end < step * 1.5) last.end = t + step;
      else out.push({ v, t, end: t + step, root: v >> 1, minor: !!(v & 1) });
    });
    // A chord that flips between major and minor on one root (E, Em, E) is one chord with an unsure third: the kind
    // with more time takes the whole run.
    const runs = [];
    out.filter(c => c.end - c.t >= 0.5).forEach(c => {
      const run = runs[runs.length - 1], last = run && run[run.length - 1];
      if (last && last.root === c.root && c.t - last.end < step * 1.5) run.push(c); else runs.push([c]);
    });
    return runs.map(run => {
      let minor = 0, major = 0;
      run.forEach(c => { if (c.minor) minor += c.end - c.t; else major += c.end - c.t; });
      return { t: run[0].t, end: run[run.length - 1].end, root: run[0].root, minor: minor > major };
    });
  }
  // The key of a song from the sum of its chromas: { root, minor }. Each of the 24 keys has a known weight for
  // each of its twelve notes (Krumhansl and Kessler), and the key whose weights fit the sum best wins.
  const KEY_MAJOR = [6.35, 2.23, 3.48, 2.33, 4.38, 4.09, 2.52, 5.19, 2.39, 3.66, 2.29, 2.88];
  const KEY_MINOR = [6.33, 2.68, 3.52, 5.38, 2.6, 3.53, 2.54, 4.75, 3.98, 2.69, 3.34, 3.17];
  function keyFromChroma(sum) {
    const fit = (w, root) => {
      let ma = 0, mb = 0;
      for (let k = 0; k < 12; k++) { ma += sum[k] / 12; mb += w[k] / 12; }
      let ab = 0, aa = 0, bb = 0;
      for (let k = 0; k < 12; k++) { const a = sum[mod(root + k)] - ma, b = w[k] - mb; ab += a * b; aa += a * a; bb += b * b; }
      return aa > 0 ? ab / Math.sqrt(aa * bb) : -1;
    };
    let best = null;
    for (let root = 0; root < 12; root++) for (const minor of [false, true]) {
      const v = fit(minor ? KEY_MINOR : KEY_MAJOR, root);
      if (!best || v > best.fit) best = { root, minor, fit: v };
    }
    return best && best.fit > 0 ? { root: best.root, minor: best.minor } : null;
  }
  // How much of the time of some chords stands on the plain notes (C D E F G A B), 0 to 1. A recording in the middle
  // between two notes can be read a little up or a little down: guitar songs stand on the plain notes far more
  // often, so the reading with the larger share wins.
  function plainShare(chords) {
    let all = 0, plain = 0;
    for (const c of chords) { all += c.end - c.t; if ([0, 2, 4, 5, 7, 9, 11].includes(c.root)) plain += c.end - c.t; }
    return all ? plain / all : 0;
  }
  // The twelve note names as a key writes them: G♯ in E major, A♭ in E♭ major. No key: the common names.
  function namesIn(key) {
    if (!key) return PC_PLAIN;
    const major = mod(key.root + (key.minor ? 3 : 0));
    return [7, 2, 9, 4, 11, 6].includes(major) ? PC_SHARP : [5, 10, 3, 8, 1].includes(major) ? PC_FLAT : PC_PLAIN;
  }

  // Close voicing of chord tones near the previous chord, for smooth progressions (MIDI numbers).
  // The notes stand inside one octave, in their order above the first one. So a chord with a 9, an 11 or a 13 fits
  // on every root: these notes sit between the other notes of the chord.
  function voiceLead(pcs, prev, low = 52, high = 72) {
    const options = [];
    const close = [...new Set(pcs.map(pc => mod(pc)))].sort((a, b) => mod(a - pcs[0]) - mod(b - pcs[0]));
    for (let inv = 0; inv < close.length; inv++) {
      const order = close.slice(inv).concat(close.slice(0, inv));
      for (let start = low; start < low + 12; start++) {
        if (mod(start) !== order[0]) continue;
        const notes = [start];
        for (const pc of order.slice(1)) { let m = notes[notes.length - 1] + 1; while (mod(m) !== pc) m++; notes.push(m); }
        if (notes[notes.length - 1] <= high) options.push(notes);
      }
    }
    if (!prev) return options.sort((a, b) => Math.abs(a[0] - 60) - Math.abs(b[0] - 60))[0];
    const cost = v => v.reduce((sum, m, i) => sum + Math.abs(m - (prev[i] !== undefined ? prev[i] : prev[prev.length - 1])), 0);
    return options.sort((a, b) => cost(a) - cost(b))[0];
  }

  const theory = {
    LETTERS, ROOTS, PC_SHARP, PC_FLAT, PC_PLAIN, INTERVALS, SCALE_GROUPS, CHORD_GROUPS, SCALES, CHORDS,
    TUNINGS, STANDARD, STRING_NAMES, INSTRUMENTS, stringNames, stringCount, tuningKeys, tuningFor, progressId, drillOf, pairSets, hearing, triadSets, extraStrings, CIRCLE, OPEN_CHORDS, CAGED, MOVABLE, TRIAD_SETS, CHORD_SCALE, INVERSIONS, MODE_INDEX,
    mod, parseNote, pcOf, pcName, parseDegree, spell, intervalBySemi, INTERVAL_SONGS, scaleById, chordById,
    tonesOn, chordName, signature, diatonic, outsideChords, keyOf, keyCells, cagedShapes, cagedMap, standardShift, sharedPlaces, triadVoicings, triadPath, LINE_KINDS, LINE_APPROACHES, bassLine, pairs, parseChords, positions, boxes, SEQUENCES, sequence,
    placeShape, chordShapes, slashShapes, DROP_SETS, dropVoicings, fingers, scaleFingers, arpeggioBoxes, octaveShapes, romanOf, pitchOf, identifyChord, chordsFrom, scalesWith, notesAt, chroma, triadFrom, tuning, chordsAlong, plainShare, keyFromChroma, namesIn, scaleChords, parentMajor, modeInKey, voiceLead,
    midiName: (midi, flats = false) => pcName(midi, flats),
    freq: midi => 440 * Math.pow(2, (midi - 69) / 12)
  };
  if (typeof module !== 'undefined' && module.exports) module.exports = theory;
  else { root.GT = root.GT || {}; root.GT.theory = theory; }
})(typeof window !== 'undefined' ? window : globalThis);
