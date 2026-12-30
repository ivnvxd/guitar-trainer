/* Library: the reference part of the site. A start page with search, then the pages of theory on three shelves:
   the neck, melody, and chords and keys. This file also draws the pages that Tools opens: Scales for chords,
   Chord to chord, Strumming and counting, and the tuner. Every view has its own link,
   for example #/library/scales/blues/a or #/library/chords/maj7/c/caged-e. */
(function (root) {
  'use strict';
  const GT = root.GT;
  const T = GT.theory, FB = GT.fretboard, A = GT.audio;
  const { h, store, settings, rootSlug, rootFromSlug } = GT;

  // A bass player learns a scale in one octave from the root first, so the bass site opens with that shape.
  const lib = Object.assign({ labels: 'notes', triadNotes: true, scaleShapes: GT.instrument === 'bass' ? 'octave' : 'boxes' }, store.get('library', {}));
  const saveLib = patch => { Object.assign(lib, patch); store.set('library', lib); };
  // The Library plays with the capo of Settings: the open strings sound at the capo, and a neck counts its frets
  // from there. The drills do the same.
  const { capo, openStrings } = GT;
  const lastFret = () => Math.max(5, settings.frets - capo());
  // CAGED shapes exist in standard tuning and its family: a capo, half step down, drop D.
  const cagedTuning = () => T.standardShift(openStrings()) !== null;
  // The bass site is the same files with its own set of pages. A page that the bass does not have is not on a shelf
  // and has no view there: Chords and CAGED is the largest one. BASS_TEXT: the names and lines of a page on the bass.
  const onBass = GT.instrument === 'bass';
  const BASS_PAGES = ['notes', 'intervals', 'name', 'scales', 'arpeggios', 'thirds', 'triads', 'keys', 'changes', 'fit', 'rhythm', 'read'];
  const BASS_TEXT = {
    triads: { short: 'Three notes, and which one is lowest', line: 'The three notes of a chord on each set of strings, with their inversions: the note that a bass plays under a slash chord.', find: 'inversions three strings slash chord bass note' },
    thirds: { short: 'Two notes that sound clear', name: 'Octaves and tenths', title: 'Octaves and tenths', line: 'A scale in two notes at a time: with the octave, and with the tenth, a third one octave up.', find: 'octave octaves tenth tenths double stops two notes pairs harmonized harmonised' },
    arpeggios: { short: 'The notes of a chord', name: 'Chord tones', title: 'Chord tones', line: 'The notes of a chord, one at a time: what a bass plays under it.', find: 'arpeggio arpeggios chord tones chords root fifth octave broken chord positions boxes play along backing' }
  };
  // find: more words that the search knows a topic by.
  const TOPICS = [
    { id: 'notes', short: 'Where every note is', name: 'Notes', title: 'Notes on the neck', line: 'Where every note is. Start with the natural notes.', find: 'fretboard note names natural sharps flats' },
    { id: 'intervals', short: 'From one note to the next', name: 'Intervals', title: 'Intervals', line: 'The distance between two notes, and its shape on the neck.', find: 'distance semitones' },
    { id: 'scales', short: 'Major, minor, pentatonic, modes', name: 'Scales', title: 'Scales', line: 'Major, minor, pentatonic and modes, in positions over the whole neck.', find: 'modes positions boxes pentatonic play along backing drone' },
    { id: 'arpeggios', short: 'A chord, one note at a time', name: 'Arpeggios', title: 'Arpeggios', line: 'The notes of a chord, one at a time, in five positions over the neck.', find: 'arpeggio arpeggios chord tones broken chord positions boxes play along backing' },
    { id: 'thirds', short: 'A scale in two notes', name: 'Thirds and sixths', title: 'Thirds and sixths', line: 'A scale in two notes at a time, along two strings.', find: 'thirds sixths double stops dyads harmonized harmonised two notes pairs' },
    { id: 'chords', short: 'Shapes, and the five CAGED shapes', name: 'Chords', title: 'Chords and CAGED', line: 'The notes of a chord, its shapes, and how the five CAGED shapes join.', find: 'shapes open barre' },
    { id: 'triads', short: 'Three-note chords', name: 'Triads', title: 'Triads', line: 'Three-note chords on each set of strings, with their inversions.', find: 'inversions three strings' },
    { id: 'keys', short: 'The chords of a key', name: 'Keys', title: 'Keys and the circle of fifths', line: 'The seven chords of a key, its signature and common progressions.', find: 'key signature progressions roman numerals play along backing loop' },
    { id: 'changes', bassOnly: true, short: 'What to play under chords', name: 'Bass line', title: 'Bass line through chords', line: 'Type the chords of a song and get a bass line: roots, root and fifth, chord notes or a walking line.', find: 'bass line walking bass root fifth chord tones progression approach note play along' }
  ].filter(t => onBass ? BASS_PAGES.includes(t.id) : !t.bassOnly).map(t => onBass ? Object.assign(t, BASS_TEXT[t.id]) : t);
  // Pages that the Library draws and that live in Tools: you give them your chords or you play along with them.
  // How to read the pictures is help for the site: it has a link on the start page and no shelf.
  const READ = { id: 'read', short: 'What the pictures mean', name: 'How to read it', title: 'How to read the pictures', line: GT.instrument === 'bass' ? 'The neck and tab: what each line, dot and number means.' : 'The neck, a chord diagram and tab: what each line, dot and number means.', find: 'how to read tab tablature chord diagram chart legend colors degrees fingers numbers roman numerals help' };
  const CHANGES_PAGE = { id: 'changes', short: 'From one chord to the next', name: 'Chord to chord', title: 'Chord to chord', line: 'A progression in triads, each chord in the shape nearest to the one before.', find: 'chord changes voice leading nearest triad inversions progression move between chords' };
  const RHYTHM_PAGE = GT.instrument === 'bass'
    ? { id: 'rhythm', short: 'Rhythms to play along with', name: 'Grooves', title: 'Counting and grooves', line: 'Bass rhythms to play along with, and how to count notes, rests and time signatures.', find: 'rhythm groove grooves bass pattern counting note values rests time signature meter swing shuffle triplets sixteenths eighths root fifth octave' }
    : { id: 'rhythm', short: 'Patterns to play along with', name: 'Strumming', title: 'Strumming and counting', line: 'Strumming patterns to play along with, and how to count notes, rests and time signatures.', find: 'rhythm strumming strum pattern counting note values rests time signature meter swing triplets sixteenths eighths' };
  // The third page of the neck: from notes that you tap to their name.
  const PLAYER = { id: 'play', name: 'Slow down', title: 'Slow down', line: 'Slow down a song file or a YouTube video without changing its pitch. Loop a part, change the key, and play along.', find: 'slow down player transcribe loop youtube speed tempo pitch transpose song learn by ear practice recording' };
  const TUNE = { id: 'tune', name: 'Tuner', title: 'Tuner', line: `Tune by ear, with the microphone, or with a ${GT.instrument} plugged into a sound card.`, find: 'tuner tune tuning microphone pitch strings by ear sound card input cable' };
  // A second tool: the scales that fit the chords of a song.
  const FIT = { id: 'fit', short: 'Type chords, get the scale', name: 'Scales for chords', title: 'Scales for chords', line: 'Add the chords of a song and get the scales that hold every note of them. Loop the chords and play over them.', find: 'scale chord fit over solo improvise what scale progression song chords to scales' };
  const LOOKUP = { id: 'name', short: 'Tap notes, get the chord', name: 'Name it', title: 'Name it', line: 'Tap notes on the neck and get the name of the chord and the scales that hold them.', find: 'identify chord finder namer reverse lookup what is this' };
  // The start page and the tab row show the pages on five shelves. A new page goes on its shelf.
  // The Library pages of Tools, by their id. Tools lists them on its shelves.
  const TOOL_PAGES = onBass ? { fit: FIT, rhythm: RHYTHM_PAGE } : { fit: FIT, changes: CHANGES_PAGE, rhythm: RHYTHM_PAGE };
  // On the bass site the page for chords in a row is a page of the Library, on the last shelf. A shelf shows the
  // pages that the site has, and a shelf with no page does not show.
  const SHELVES = [
    { name: 'The neck', items: ['notes', 'intervals', LOOKUP.id] }, { name: 'Melody', items: ['scales', 'arpeggios', 'thirds'] }, { name: 'Chords and keys', items: onBass ? ['triads', 'keys', 'changes'] : ['chords', 'triads', 'keys'] }
  ].map(sh => Object.assign(sh, { items: sh.items.filter(id => id === LOOKUP.id || TOPICS.some(t => t.id === id)) })).filter(sh => sh.items.length);
  const shelfItem = id => TOPICS.find(t => t.id === id) || TOOL_PAGES[id] || (id === LOOKUP.id ? LOOKUP : null) || (id === READ.id ? READ : id === TUNE.id ? TUNE : id === PLAYER.id ? PLAYER : null);
  // The drills that train what a topic shows: [drill id, text of the link].
  const PRACTICE = {
    notes: ['neck-notes', 'neck-find', 'neck-staff', 'neck-play'],
    intervals: ['ear-intervals', 'neck-degrees'],
    scales: ['ear-scales', 'ear-degrees', 'neck-degrees'],
    chords: ['neck-caged', 'ear-chords'],
    triads: ['neck-triads', 'ear-chords'],
    arpeggios: ['neck-degrees', 'ear-chords'],
    thirds: ['ear-intervals', 'neck-degrees'],
    changes: ['neck-triads', 'keys-chords'],
    keys: ['keys-chords', 'keys-facts', 'keys-numbers', 'ear-progressions'],
    rhythm: ['rhythm-name', 'rhythm-tap']
  };
  const PROPER = /^(Dorian|Phrygian|Lydian|Mixolydian|Locrian|Hungarian|Ionian|Aeolian)/;
  const lowerName = name => PROPER.test(name) ? name : name[0].toLowerCase() + name.slice(1);
  const stringOrdinal = s => FB.ordinal(GT.stringNumber(s));
  // A guitar has two strings a third apart (G and B), where the shapes change. A bass has fourths only.
  const thirdGap = () => GT.standard().some((m, i, t) => t[i + 1] - m === 4);
  // The texts about shapes are true where the strings stand as far apart as in standard tuning. Half a step down is
  // such a tuning. Drop D and the open tunings are not: there a page leaves these texts out.
  const usualTuning = () => GT.tuning().every((m, i, t) => !i || m - t[i - 1] === GT.standard()[i] - GT.standard()[i - 1]);
  let lastRender = null;

  // ---------- shared pieces ----------
  // The control panel above the neck: every choice of a page in one place, one tap each.
  // A plain control needs no label on a phone, because its buttons say what it is.
  function ctl(label, control, cls = '') { return h('div', { class: 'ctl ' + cls }, h('span', { class: 'ctl-label' }, label), control); }
  function controls(...items) { return h('div', { class: 'controls', role: 'group', 'aria-label': 'Choices' }, items.flat().filter(Boolean)); }
  // Root: seven letters and a sharp or flat. Every root is in view and at most two taps away.
  // A letter gives the natural note. The sharp or flat then changes it.
  // The Notes page has no root until you pick one note: then no letter is chosen.
  function rootCtl(state, view, label = 'Root') {
    return rootPick(state.root || '', name => GT.go(view.link(Object.assign({}, state, { root: name, pos: null })), true), label);
  }
  // The same two controls for any root: pick(name) runs when the root changes.
  function rootPick(current, pick, label = 'Root') {
    const letter = current[0] || '', acc = current.slice(1);
    const go = name => { if (name !== current) pick(name); };
    const letters = h('div', { class: 'letters', role: 'radiogroup', 'aria-label': 'Root letter' }, 'CDEFGAB'.split('').map(l =>
      h('button', { type: 'button', class: 'chip', role: 'radio', 'aria-checked': String(l === letter), onclick: () => go(l === letter ? current : l) }, l)));
    const accs = h('div', { class: 'seg accs', role: 'radiogroup', 'aria-label': 'Sharp or flat' }, [['♭', 'Flat'], ['', 'Natural'], ['♯', 'Sharp']].map(([a, name]) =>
      h('button', { type: 'button', role: 'radio', 'aria-checked': String(!!letter && a === acc), 'aria-label': name, disabled: !letter || !T.ROOTS.includes(letter + a), onclick: () => go(letter + a) }, a || '♮')));
    return [ctl(label, letters, 'ctl-root ctl-plain'), ctl('Sharp or flat', accs, 'ctl-plain ctl-quiet')];
  }
  // A type picker: the common types as chips, one tap each, and a list for the rest.
  // quick: [[value, text]]; groups: [{ name, items: [[value, text]] }].
  function typePick(label, quick, groups, value, onChange) {
    const isQuick = v => quick.some(q => q[0] === v);
    const rest = groups.map(g => ({ name: g.name, items: g.items.filter(([v]) => !isQuick(v)) })).filter(g => g.items.length);
    const more = `More ${label.toLowerCase()}s`;
    const select = h('select', { class: 'more' + (isQuick(value) ? '' : ' is-on'), 'aria-label': more, onchange: e => onChange(e.target.value) },
      h('option', { value: '', selected: isQuick(value), disabled: true }, more),
      rest.map(g => h('optgroup', { label: g.name }, g.items.map(([v, t]) => h('option', { value: v, selected: v === value }, t)))));
    return h('div', { class: 'types', role: 'group', 'aria-label': label },
      quick.map(([v, t]) => h('button', { type: 'button', class: 'chip', 'aria-pressed': String(v === value), onclick: () => { if (v !== value) onChange(v); } }, t)), rest.length ? select : null);
  }
  function labelsCtl(onChange) {
    // None: empty dots on the main neck, to test yourself. Cards, the list of tones and the tap on a note still name the notes.
    return ctl('Labels', GT.segmented('Labels', [['notes', 'Notes'], ['degrees', 'Degrees'], ['none', 'None']], lib.labels, v => { saveLib({ labels: v }); onChange(); }), 'ctl-plain');
  }
  // On a phone the neck scrolls, so the number of frets matters less: this control shows on wide screens only.
  function fretsCtl(onChange) {
    return ctl('Frets', GT.segmented('Frets shown', [[12, '12'], [15, '15'], [24, '24']], settings.frets, v => { GT.saveSettings({ frets: v }); onChange(); }), 'ctl-wide-only');
  }
  // A position is one of the five boxes of the pentatonic scale, and each one lies around one CAGED shape of the
  // chord on the root: position 1 around the E shape, then D, C, A and G up the neck.
  // With a seventh string a position starts on that string, and the five names do not fit the numbers.
  const shapeOfPosition = index => cagedTuning() && !GT.extraStrings() ? ['E', 'D', 'C', 'A', 'G'][index - 1] || null : null;
  // On an upright neck a position shows alone, with one fret of room, so it needs no scroll.
  // The frets of such a neck change with its side: after a turn the page draws it again.
  const onlyPosition = pos => !pos ? {} : Object.assign({ onTurn: () => rerender() },
    FB.isUpright(settings.orientation) && !FB.sideways() ? { from: Math.max(0, pos.low - 1), to: Math.min(lastFret(), pos.high + 1) } : {});
  const kindOf = t => t.kind || FB.degreeKind(t.label);
  // The color of a tone in the color key: its note color with Dot colors By note, else the color of its degree.
  const swatchColor = t => FB.byNote(kindOf(t), t.pc) ? `var(--n${t.pc})` : `var(--${kindOf(t)})`;
  // The tones of a scale or chord as a row of equal tiles. The row is also the color key of the neck.
  function toneRow(tones, tile, label) {
    const n = tones.length;
    return h('div', { class: 'formula', role: label ? 'group' : null, 'aria-label': label, style: `--n:${n};--cols:${n <= 7 ? n : Math.ceil(n / 2)}` }, tones.map(tile));
  }
  const toneInside = t => [
    h('i', { class: 'swatch' + (kindOf(t) === 'root' ? ' is-root' : ''), style: `background:${swatchColor(t)}` }),
    h('b', null, lib.labels === 'degrees' ? t.label : t.name), h('span', null, lib.labels === 'degrees' ? t.name : t.label)];
  // A two-octave keyboard from C, with the tones of the page from the root up. A key plays its note.
  // On a keyboard a semitone is the very next key, so the steps of a scale or chord are easy to see.
  function piano(tones, rootName) {
    const el = FB.el, WHITE = [0, 2, 4, 5, 7, 9, 11], KW = 24, KH = 88, BW = 15, BH = 54;
    const svg = el('svg', { viewBox: `0 0 ${14 * KW + 2} ${KH + 2}`, class: 'piano', role: 'group', 'aria-label': 'Piano keyboard, two octaves from C' });
    const base = T.pcOf(rootName);
    const at = new Map(tones.map(t => { let k = base + t.semi; while (k > 23) k -= 12; return [k, t]; }));
    const key = (k, x, w, height, cls) => {
      const t = at.get(k);
      const g = el('g', { class: `pkey ${cls}${t ? ' is-on ' + FB.dotClass(kindOf(t), k) : ''}`, role: 'button', tabindex: '0', 'aria-label': t ? `${t.name}, ${t.label}` : T.PC_PLAIN[k % 12] }, svg);
      el('rect', { x, y: 1, width: w, height, rx: 3 }, g);
      if (t) {
        const text = lib.labels !== 'degrees' || t.kind ? t.name : t.label;
        const cx = x + w / 2, cy = height - 13, r = cls === 'black' ? 7 : 8.5;
        if (kindOf(t) === 'root') el('rect', { x: cx - r, y: cy - r, width: r * 2, height: r * 2, rx: r * 0.42, class: 'pdot' }, g);
        else el('circle', { cx, cy, r, class: 'pdot' }, g);
        el('text', { x: cx, y: cy + 3.2, class: 'plabel' + (text.length > 1 ? ' plabel-long' : '') }, g).textContent = text;
      }
      const play = () => A.note(48 + k, 0, 0.9, 0.5);
      g.addEventListener('click', play);
      g.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); play(); } });
    };
    for (let o = 0; o < 2; o++) WHITE.forEach((semi, i) => key(o * 12 + semi, 1 + (o * 7 + i) * KW, KW, KH, 'white'));
    for (let o = 0; o < 2; o++) [0, 1, 3, 4, 5].forEach(i => key(o * 12 + WHITE[i] + 1, 1 + (o * 7 + i + 1) * KW - BW / 2, BW, BH, 'black'));
    return svg;
  }
  // The keyboard folds away. Each topic remembers whether you opened it. Intervals show it from the start.
  function pianoBox(topic, tones, rootName, note) {
    const saved = lib.piano || {};
    const box = h('details', { class: 'piano-box', open: topic in saved ? saved[topic] : topic === 'intervals' },
      h('summary', null, 'On a piano'), h('div', { class: 'piano-wrap' }, piano(tones, rootName)), note ? h('p', { class: 'small muted' }, note) : null);
    box.addEventListener('toggle', () => saveLib({ piano: Object.assign({}, lib.piano, { [topic]: box.open }) }));
    return box;
  }
  // The name of a chord or a key set as in print: the sharp or flat is raised and the kind of the chord is smaller.
  // "F♯m7" is F, a raised ♯ and a small m7. A word after the name stays as it is: "C♯ minor", "Cm triads", "D♭/C♯".
  const NAME = /^([A-G])([♯♭]?)([^\s/]*)(.*)$/, BASS = /^\/([A-G])([♯♭])(.*)$/;
  function nameParts(name) {
    const m = NAME.exec(name);
    if (!m) return [{ text: name }];
    const [, letter, acc, kind, tail] = m, bass = BASS.exec(tail);
    return [{ text: letter }, acc && { text: acc, cls: 'acc' }, kind && { text: kind, cls: 'kind' },
      ...(bass ? [{ text: '/' + bass[1] }, { text: bass[2], cls: 'acc' }, bass[3] && { text: bass[3] }] : [tail && { text: tail }])].filter(Boolean);
  }
  // One span holds the parts, so a chip or a row with gaps keeps the name together.
  const setName = name => h('span', null, nameParts(name).map(p => p.cls === 'acc' ? h('sup', { class: 'acc' }, p.text) : p.cls ? h('span', { class: p.cls }, p.text) : p.text));
  // The same in a drawing. A raised sign moves the line up, so the part after it moves back down.
  function setSvgName(text, name) {
    const SIZE = { acc: .62, kind: .72 }, RISE = .45;
    let up = 0;
    for (const p of nameParts(name)) {
      const size = SIZE[p.cls] || 1, dy = p.cls === 'acc' ? -RISE : up / size;
      FB.el('tspan', Object.assign(p.cls ? { class: p.cls } : {}, dy ? { dy: dy.toFixed(3) + 'em' } : {}), text).textContent = p.text;
      up = p.cls === 'acc' ? RISE * SIZE.acc : 0;
    }
  }
  // The name of a chord, a key or a triad changes with your choices: big sets it large on a phone, as in print.
  // big: the large name of a chord, a key or a triad. 'name': a name of normal size, as for a scale. Both are set as
  // in print: a serif, with a raised sharp or flat.
  const head = (title, sub, buttons, big) => h('div', { class: 'lib-title' }, h('div', null, h('h1', { 'data-big': big === true, 'data-name': big === 'name' }, big ? setName(title) : title), sub ? h('p', { class: 'muted lib-sub' }, sub) : null), buttons ? h('div', { class: 'row lib-play' }, buttons) : null);
  // Share a page: its link (the state of the page is in the link), the neck as a picture, or a printout.
  // The button sits in the top bar, so it never covers the buttons of a page.
  function shareMenu() {
    const menu = h('details', { class: 'share' });
    const done = (b, text) => { const was = b.textContent; b.textContent = text; setTimeout(() => { b.textContent = was; menu.open = false; }, 1600); };
    const link = h('button', { type: 'button', class: 'btn', onclick: async () => {
      try {
        if (navigator.share) { await navigator.share({ title: document.title, url: location.href }); menu.open = false; }
        else { await navigator.clipboard.writeText(location.href); done(link, 'Link copied'); }
      } catch (e) { if (e && e.name !== 'AbortError') done(link, 'Could not share'); }
    } }, navigator.share ? 'Share the link' : 'Copy the link');
    const pic = h('button', { type: 'button', class: 'btn', onclick: () => savePicture().then(ok => ok ? (menu.open = false) : done(pic, 'No neck on this page')) }, 'Save the neck as a picture');
    // The page as you see it becomes a step of your practice routine, with 5 minutes.
    const routineStatus = h('span', { class: 'small muted visually-hidden', role: 'status' });
    const openRoutine = h('a', { class: 'btn', href: '#/train/routine', hidden: true }, 'Open routine');
    const plan = h('button', { type: 'button', class: 'btn', onclick: () => {
      const result = GT.routine.add({ title: document.title.split(' · ')[0], href: location.hash });
      openRoutine.hidden = result !== 'full';
      routineStatus.classList.toggle('visually-hidden', result === 'added');
      if (result === 'added') {
        plan.textContent = 'Added';
        routineStatus.textContent = 'Step added to your routine.';
        plan.disabled = true;
        setTimeout(() => { plan.textContent = 'Add to my routine'; plan.disabled = false; routineStatus.textContent = ''; menu.open = false; }, 1600);
      } else if (result === 'full') {
        plan.textContent = 'Routine is full';
        routineStatus.textContent = 'Remove an existing step to make room.';
      } else {
        plan.textContent = 'Could not add';
        routineStatus.textContent = 'The step was not saved. Try again.';
      }
    } }, 'Add to my routine');
    menu.append(h('summary', { class: 'btn btn-icon', 'aria-label': 'Share or save this page', title: 'Share' }, GT.drills.icon('share')),
      h('div', { class: 'share-menu' }, plan, routineStatus, openRoutine, link, pic, h('button', { type: 'button', class: 'btn', onclick: () => { menu.open = false; root.print(); } }, 'Print this page')));
    // The menu opens under the button and stays inside the screen.
    menu.addEventListener('toggle', () => {
      if (!menu.open) return;
      pic.hidden = !document.querySelector('.lib-main .neck svg.fb');
      const box = menu.querySelector('.share-menu');
      box.style.right = '0px';
      const r = box.getBoundingClientRect();
      if (r.left < 8) box.style.right = `${Math.round(r.left - 8)}px`;
    });
    return menu;
  }
  // A tap anywhere else closes the share menu.
  document.addEventListener('click', e => { const open = document.querySelector('.page-tools .share[open]'); if (open && !open.contains(e.target)) open.open = false; });
  // The neck as a PNG file: every style the page gives it is copied into the picture, on the background of the page.
  async function savePicture() {
    const svg = document.querySelector('.lib-main .neck svg.fb');
    if (!svg) return false;
    const clone = svg.cloneNode(true);
    const props = ['fill', 'fill-opacity', 'stroke', 'stroke-width', 'stroke-opacity', 'stroke-dasharray', 'stroke-linecap', 'opacity', 'font-family', 'font-size', 'font-weight', 'visibility', 'display'];
    const from = [svg, ...svg.querySelectorAll('*')], to = [clone, ...clone.querySelectorAll('*')];
    from.forEach((el, i) => { const cs = getComputedStyle(el); to[i].setAttribute('style', props.map(p => `${p}:${cs.getPropertyValue(p)}`).join(';')); });
    const [, , w, hgt] = svg.getAttribute('viewBox').split(' ').map(Number);
    clone.setAttribute('width', w); clone.setAttribute('height', hgt);
    clone.setAttribute('xmlns', 'http://www.w3.org/2000/svg');
    const bg = document.createElementNS('http://www.w3.org/2000/svg', 'rect');
    bg.setAttribute('width', '100%'); bg.setAttribute('height', '100%'); bg.setAttribute('fill', getComputedStyle(document.body).backgroundColor);
    clone.insertBefore(bg, clone.firstChild);
    const img = new Image();
    img.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(new XMLSerializer().serializeToString(clone));
    await img.decode();
    // The title of the page goes above the neck, so the picture makes sense on its own.
    const top = 44, title = (document.querySelector('.lib-main h1') || {}).textContent || '';
    const canvas = document.createElement('canvas');
    canvas.width = w * 2; canvas.height = (hgt + top) * 2;
    const g = canvas.getContext('2d'); g.scale(2, 2);
    g.fillStyle = getComputedStyle(document.body).backgroundColor; g.fillRect(0, 0, w, hgt + top);
    g.fillStyle = getComputedStyle(document.body).color; g.font = `700 22px ${getComputedStyle(document.body).fontFamily}`;
    g.fillText(title, 16, 30);
    g.drawImage(img, 0, top);
    const blob = await new Promise(res => canvas.toBlob(res, 'image/png'));
    const name = (document.title.split(' · ')[0] || 'neck').replace(/[^\w♯♭#-]+/g, '-') + '.png';
    const file = new File([blob], name, { type: 'image/png' });
    // A phone saves the picture from its share sheet. Elsewhere it downloads.
    if (navigator.canShare && navigator.canShare({ files: [file] })) { try { await navigator.share({ files: [file] }); return true; } catch (e) { if (e.name === 'AbortError') return true; } }
    const a = h('a', { href: URL.createObjectURL(blob), download: name });
    document.body.append(a); a.click(); a.remove();
    return true;
  }
  // A caption under the neck that names the note you pressed.
  function caption() { return h('p', { class: 'small muted', 'aria-live': 'polite', style: 'min-height:1.5em;margin-top:6px' }, 'Tap a note on the neck to hear it.'); }
  function pressPlayer(capEl, describe) {
    return (s, f, midi, g) => {
      A.note(midi, 0, 0, 0.55);
      if (capEl) capEl.textContent = describe(s, f, midi);
      FB.pulse(g);
    };
  }
  // Markers for every place of the given tones on the neck.
  function toneMarkers(tones, opts = {}) {
    const tuning = openStrings(), to = opts.to ?? lastFret(), from = opts.from ?? 0;
    const out = [];
    for (let s = 0; s < tuning.length; s++) for (let f = from; f <= to; f++) {
      const t = tones.find(x => x.pc === T.mod(tuning[s] + f));
      if (!t) continue;
      if (opts.only && !opts.only(s, f)) continue;
      // named: a page without the Labels choice always names its notes.
      out.push({ string: s, fret: f, label: lib.labels === 'none' && !opts.named ? '' : lib.labels === 'degrees' ? t.label : t.name, kind: opts.kind || FB.degreeKind(t.label), small: opts.small, dim: (opts.focus && t.label !== opts.focus) || (opts.lit && !opts.lit.has(t.pc)), title: `${t.name}, ${t.label}` });
    }
    return out;
  }
  function neck(markers, extra = {}) {
    const box = h('div', { class: 'neck' });
    FB.render(box, Object.assign({ from: 0, to: lastFret(), tuning: openStrings(), capo: capo(), markers, leftHanded: settings.leftHanded, orientation: settings.orientation, turn: true }, extra));
    return box;
  }
  function miniNeck(markers, low, high, label, muted, extra = {}) {
    const from = low <= 1 ? 0 : low - 1;
    const to = Math.max(from + 4, high);
    const box = h('div', { class: 'neck' });
    FB.render(box, Object.assign({ from, to, tuning: openStrings(), capo: capo(), markers, muted, orientation: 'vertical', mini: true, leftHanded: settings.leftHanded, label }, extra));
    return box;
  }
  function describeNote(tones) {
    return (s, f, midi) => {
      const t = tones && tones.find(x => x.pc === T.mod(midi));
      const name = t ? t.name : T.PC_PLAIN[T.mod(midi)];
      // The frets count from the nut, as the numbers of the neck do.
      return `${name}${t ? ', ' + t.label : ''}: ${stringOrdinal(s)} string, ${f === 0 ? (capo() ? 'at the capo, fret ' + capo() : 'open') : 'fret ' + (f + capo())}`;
    };
  }
  const chordMidis = (rootName, chord, base = 48) => {
    const r = base + T.mod(T.pcOf(rootName) - base);
    return chord.toneList.map(t => r + t.semi);
  };
  // The notes of a shape with their places, and the large neck of a page: a strum lights each note as it sounds.
  const shapePlaces = frets => frets.map((f, s) => f === null ? null : { string: s, fret: f, midi: openStrings()[s] + f }).filter(Boolean);
  const mainNeck = () => document.querySelector('#main .lib-stage .neck');
  const transport = (type, mark) => h('span', { class: 'transport-mark ' + type, 'aria-hidden':'true' }, mark);
  function playButton(text, fn, primary = false) { return h('button', { type: 'button', class: primary ? 'btn btn-primary' : 'btn', onclick: fn }, transport('play-mark','▶'), ' ', text); }
  // The places of a chord shape on the neck, and the five CAGED shapes as faint outlines behind another picture.
  const placesOf = sh => sh.frets.map((f, s) => f === null ? null : { string: s, fret: f }).filter(Boolean);
  const cagedBehind = (r, quality) => T.cagedMap(r, quality, lastFret(), openStrings()).map(sh => ({ points: placesOf(sh), label: sh.shape, cls: 'is-faint shape-' + sh.shape }));
  // A switch chip for a faint layer. It keeps the setting and draws the page again.
  const layerChip = (key, text, label, title) => h('button', { type: 'button', class: 'chip chip-toggle', 'aria-pressed': String(!!lib[key]), 'aria-label': label, title, onclick: () => { saveLib({ [key]: !lib[key] }); rerender(); } }, text);
  function section(title, intro, ...content) {
    return h('section', { class: 'lib-section' }, h('h2', null, title), intro ? h('p', null, intro) : null, content);
  }
  // One row of links from a topic to the drills that train it.
  function practice(topic) {
    // The links use the names of the drills on the Train page.
    const links = PRACTICE[topic].map(id => GT.drills.byId[id]).filter(Boolean);
    return h('nav', { class: 'practice', 'aria-label': 'Practice this', dataset: { n: links.length } }, h('span', { class: 'practice-label' }, GT.drills.icon('train'), 'Practice'),
      links.map(d => h('a', { class: 'chip', href: '#/train/' + d.id }, d.title)));
  }

  // ---------- play-along ----------
  // One backing at a time: a loop of chords or a drone. It keeps on while you change the position or the labels.
  // It stops when you change the key, the root or the scale, or when you leave the Library.
  // scope names the page that owns the loop, for example "keys:C:major". onStep draws the chord that sounds;
  // each drawing of the page sets it again, because the page is rebuilt under a running loop.
  // at: the chord that sounds now, so a page drawn again under the loop shows it at once.
  const backing = { id: null, scope: null, onStep: null, at: null };
  // The tempo of the Library: one number for every tempo control on a page. A tap on − or + is one beat per minute,
  // a held button runs, and the number itself can be typed.
  const TEMPOS = { min: 40, max: 220 };
  const tempo = () => Math.max(TEMPOS.min, Math.min(TEMPOS.max, lib.tempo || 84));
  function setTempo(v) {
    saveLib({ tempo: Math.max(TEMPOS.min, Math.min(TEMPOS.max, Math.round(v) || tempo())) });
    A.setLoopTempo(tempo());
    document.querySelectorAll('.tempo-num').forEach(i => { i.value = tempo(); });
  }
  const held = GT.held;
  function tempoStepper() {
    const num = h('input', { type: 'number', class: 'tempo-num', min: TEMPOS.min, max: TEMPOS.max, value: tempo(), inputmode: 'numeric', 'aria-label': 'Tempo in beats per minute' });
    num.addEventListener('change', () => setTempo(Number(num.value)));
    num.addEventListener('focus', () => num.select());
    const step = (text, by, name) => held(h('button', { type: 'button', class: 'btn btn-icon', 'aria-label': name }, text), () => setTempo(tempo() + by));
    return h('span', { class: 'stepper' }, step('−', -1, 'Slower'), h('label', { class: 'tempo-box' }, num, h('span', null, 'bpm')), step('+', 1, 'Faster'));
  }
  // While a backing plays, a small bar at the bottom of the screen shows the chord that sounds and a Stop button,
  // so you can stop it from anywhere on a long page.
  const playBar = { el: null };
  function showPlayBar(name, chord, next) {
    if (!playBar.el) {
      playBar.name = h('span', { class: 'play-bar-name' });
      playBar.chord = h('b', { class: 'play-bar-chord' });
      playBar.next = h('span', { class: 'play-bar-next muted' });
      playBar.el = h('div', { class: 'play-bar', role: 'region', 'aria-label': 'The backing that plays' }, h('span', { class: 'play-bar-dot', 'aria-hidden': 'true' }), playBar.name, playBar.chord, playBar.next,
        h('button', { type: 'button', class: 'btn', onclick: () => stopBacking() }, '■ Stop'));
      document.body.append(playBar.el);
    }
    playBar.name.textContent = name;
    playBar.chord.textContent = chord || '';
    playBar.next.textContent = next ? `then ${next}` : '';
    playBar.el.hidden = false;
    document.body.classList.add('has-play-bar');
  }
  function hidePlayBar() {
    if (playBar.el) playBar.el.hidden = true;
    document.body.classList.remove('has-play-bar');
  }
  // A change you cannot see is lost. After a tap far from the neck, bring the neck (or a part of it) into view,
  // smoothly, and only when too little of it shows (under half, or under 150 px of a long neck): a tap near it
  // keeps the page where it is.
  function bringIntoView(box) {
    if (!box) return;
    // On a phone the top bar scrolls away with the page and covers nothing.
    const bar = document.querySelector('.topbar'), top = bar && getComputedStyle(bar).position === 'sticky' ? bar.offsetHeight : 0;
    const nav = document.querySelector('.topbar nav'), bottom = nav && getComputedStyle(nav).position === 'fixed' ? nav.offsetHeight : 0;
    const r = box.getBoundingClientRect();
    const shown = Math.min(r.bottom, innerHeight - bottom) - Math.max(r.top, top);
    if (shown >= Math.min(r.height / 2, 150)) return;
    const smooth = !matchMedia('(prefers-reduced-motion: reduce)').matches;
    root.scrollTo({ top: Math.max(0, root.scrollY + r.top - top - 12), behavior: smooth ? 'smooth' : 'auto' });
  }
  // A vertical neck is long: after a pick of a box or a shape, show its frets when they are below or above the screen.
  function showFrets(low, high) {
    if (!FB.isUpright(settings.orientation) || FB.sideways()) return;
    requestAnimationFrame(() => {
      const cells = [...document.querySelectorAll('#main .neck .fb-pos')].filter(g => Number(g.dataset.fret) >= low && Number(g.dataset.fret) <= high);
      if (!cells.length) return;
      const rs = cells.map(c => c.getBoundingClientRect()), topY = Math.min(...rs.map(r => r.top)), botY = Math.max(...rs.map(r => r.bottom));
      const top = (document.querySelector('.topbar') || { offsetHeight: 0 }).offsetHeight;
      const nav = document.querySelector('.topbar nav'), bottom = nav && getComputedStyle(nav).position === 'fixed' ? nav.offsetHeight : 0;
      if (topY >= top && botY <= innerHeight - bottom) return;
      const smooth = !matchMedia('(prefers-reduced-motion: reduce)').matches;
      root.scrollTo({ top: Math.max(0, root.scrollY + topY - top - 40), behavior: smooth ? 'smooth' : 'auto' });
    });
  }
  // The player stops a backing when it plays a song.
  GT.stopBacking = () => stopBacking();
  function stopBacking() {
    A.stopLoop();
    hidePlayBar();
    if (backing.onStep) backing.onStep(null);
    Object.assign(backing, { id: null, scope: null, onStep: null, at: null });
    document.querySelectorAll('.prog[aria-pressed="true"]').forEach(b => b.setAttribute('aria-pressed', 'false'));
    document.querySelectorAll('.prog .is-now').forEach(x => x.classList.remove('is-now'));
  }
  function tempoCtl() {
    // Drums go on and off while a loop plays.
    const drums = h('button', { type: 'button', class: 'chip chip-toggle', 'aria-pressed': String(!!lib.drums), title: 'A drum beat under the loop', onclick: () => {
      saveLib({ drums: !lib.drums }); A.setDrums(lib.drums);
      document.querySelectorAll('.tempo .chip').forEach(b => b.setAttribute('aria-pressed', String(!!lib.drums)));
    } }, 'Drums');
    return h('div', { class: 'tempo', role: 'group', 'aria-label': 'Tempo of the backing' }, tempoStepper(), drums);
  }
  // Chords of a loop as MIDI numbers: the bass, then a close voicing that moves little from chord to chord.
  function loopMidis(chords) {
    let v = null;
    return chords.map(c => { v = T.voiceLead(c.pcs, v); return [A.bass(c.pcs[0])].concat(v); });
  }
  // A list of loops. items: [{ id, name, chords: [{ name, pcs }] }], one bar for each chord.
  // A tap starts a loop, a tap on the same one stops it. onStep(item, i) runs when chord i sounds, and with null at the end.
  function backingList(scope, items, onStep, cls = '') {
    // Chords that repeat show once with a count: "A7 ×4".
    const groups = item => item.chords.reduce((list, c, i) => { const last = list[list.length - 1]; if (last && last.name === c.name) last.to = i; else list.push({ name: c.name, from: i, to: i }); return list; }, []);
    // The chord after chord i, when it is another one: the bar says it, so the hand can get ready.
    const nextName = (item, i) => { const n = item.chords[(i + 1) % item.chords.length]; return n && item.chords[i] && n.name !== item.chords[i].name ? n.name : ''; };
    const step = item => i => {
      backing.at = i;
      if (i !== null && backing.id === item.id) showPlayBar(item.name, item.chords[i] && item.chords[i].name, nextName(item, i));
      const row = document.querySelector(`.prog[data-id="${item.id}"]`);
      if (row) row.querySelectorAll('.prog-chords span').forEach(x => x.classList.toggle('is-now', i !== null && i >= Number(x.dataset.from) && i <= Number(x.dataset.to)));
      if (onStep) onStep(item, i);
    };
    const start = item => {
      stopBacking();
      A.silence();
      A.setDrums(!!lib.drums);
      // A band brings its own bars, with a bass line and a count-in.
      if (!A.startLoop(item.bars || loopMidis(item.chords), tempo(), 4, i => backing.onStep && backing.onStep(i), item.countIn || 0)) return;
      Object.assign(backing, { id: item.id, scope, onStep: step(item) });
      showPlayBar(item.name, item.chords[0] && item.chords[0].name, nextName(item, 0));
      const row = document.querySelector(`.prog[data-id="${item.id}"]`);
      if (row) row.setAttribute('aria-pressed', 'true');
      // The loop lights its notes on the neck of the page: show that neck. The bar at the bottom stops the loop.
      bringIntoView(document.querySelector('#main .lib-stage .neck'));
    };
    // The page was drawn again under a running loop: point the loop at the new rows.
    const playing = items.find(item => item.id === backing.id);
    if (playing) {
      backing.onStep = step(playing);
      if (onStep && backing.at !== null) onStep(playing, backing.at);
    }
    const now = (item, g) => item.id === backing.id && backing.at !== null && backing.at >= g.from && backing.at <= g.to;
    return h('div', { class: 'prog-list ' + cls }, items.map(item => h('button', { type: 'button', class: 'prog', dataset: { id: item.id }, 'aria-pressed': String(item.id === backing.id), onclick: () => item.id === backing.id ? stopBacking() : start(item) },
      h('span', { class: 'prog-play', 'aria-hidden': 'true' }), h('b', null, item.name),
      h('span', { class: 'prog-chords' }, groups(item).map(g => h('span', { class: now(item, g) ? 'is-now' : null, dataset: { from: g.from, to: g.to } }, setName(g.name), g.to > g.from ? ` ×${g.to - g.from + 1}` : null))))));
  }
  const pcsOf = (rootName, chord) => chord.toneList.map(t => T.mod(T.pcOf(rootName) + t.semi));
  // Backings that fit a scale: degrees of the chords built on the scale itself. A mode gets the two or three chords
  // that make its sound. A pentatonic or blues scale borrows the chords of the seven-note scale it comes from.
  const VAMPS = {
    major: [[1, 4, 5, 1], [1, 5, 6, 4]], minor: [[1, 6, 7, 1], [1, 4, 5, 1]],
    dorian: [[1, 4]], phrygian: [[1, 2]], lydian: [[1, 2]], mixolydian: [[1, 7, 4, 1]], locrian: [[1, 2]],
    'harmonic-minor': [[1, 4, 5, 1]], 'melodic-minor': [[1, 4]], 'phrygian-dominant': [[1, 2]]
  };
  const VAMP_FROM = { 'minor-pentatonic': 'minor', blues: 'minor', 'major-pentatonic': 'major', 'major-blues': 'major' };
  const BLUES_12 = ['1', '1', '1', '1', '4', '4', '1', '1', '5', '4', '1', '5'];
  function scaleBackings(r, scale) {
    const from = T.scaleById(VAMP_FROM[scale.id] || scale.id);
    const chords = T.scaleChords(r, from);
    const items = (VAMPS[from.id] || []).filter(degrees => degrees.every(d => chords[d - 1] && chords[d - 1].chord)).map((degrees, i) => ({
      id: `scales:${r}:${scale.id}:${i}`, name: degrees.map(d => chords[d - 1].roman).join('–'),
      // A rare spelling such as B♭♭ shows under its plain name here: these are chords to play along with.
      chords: degrees.map(d => ({ name: T.chordName(rootForLink(chords[d - 1].root), chords[d - 1].chord), pcs: pcsOf(chords[d - 1].root, chords[d - 1].chord) }))
    }));
    // The blues scale and the minor pentatonic are at home over twelve bars of dominant seventh chords.
    if (['blues', 'major-blues', 'minor-pentatonic'].includes(scale.id)) {
      const seventh = T.chordById('7');
      items.push({ id: `scales:${r}:${scale.id}:blues`, name: '12-bar blues', chords: BLUES_12.map(d => { const root = rootForLink(T.spell(r, d)); return { name: T.chordName(root, seventh), pcs: pcsOf(root, seventh) }; }) });
    }
    return items;
  }
  function playAlong(r, scale, onStep) {
    const items = scaleBackings(r, scale), pc = T.pcOf(r);
    const drone = h('button', { type: 'button', class: 'btn drone', 'aria-pressed': String(A.droneRoot === pc), onclick: () => {
      if (A.droneRoot === pc) A.stopDrone(); else A.startDrone(pc);
      drone.setAttribute('aria-pressed', String(A.droneRoot === pc));
    } }, h('span', { class: 'prog-play', 'aria-hidden': 'true' }), `Drone on ${r}`);
    return section('Play along', items.length ? 'Start a backing and play the scale over it. The notes of the chord that sounds stay bright on the neck. The backing goes on while you change the position. The drone holds the root, so you hear each note against it.'
      : 'The drone holds the root, so you hear each note of the scale against it.',
      h('div', { class: 'row backing-row' }, drone, items.length ? tempoCtl() : null),
      items.length ? backingList(`scales:${r}:${scale.id}`, items, onStep, 'prog-stack') : null);
  }

  // A run of notes as tab: up across the strings and back down, high e on top.
  // Tab of notes in the order you play them, in blocks of perLine notes so that a block fits a phone.
  // Without a run, the notes go up and down.
  function tabOf(notes, run, perLine = 0) {
    const names = openStrings().map(m => T.PC_PLAIN[T.mod(m - capo())]);
    if (!run) { const up = notes.slice().sort((a, b) => a.string - b.string || a.fret - b.fret); run = up.concat(up.slice(0, -1).reverse()); }
    const blocks = [];
    for (let i = 0; i < run.length; i += perLine || run.length) blocks.push(run.slice(i, i + (perLine || run.length)));
    return blocks.map(block => {
      const lines = names.map((_, s) => s).reverse().map(s => ({ s, text: (s === names.length - 1 && names[s] === 'E' ? 'e' : names[s]).padEnd(2) + '|-' }));
      for (const n of block) {
        const fret = String(n.fret + capo());
        for (const l of lines) l.text += (l.s === n.string ? fret : '-'.repeat(fret.length)) + '-';
      }
      return lines.map(l => l.text + '|').join('\n');
    }).join('\n\n');
  }
  // Practise a position: up and down, or a sequence, as tab and as sound at your tempo, one note on each eighth.
  // The page keeps the best tempo you played it clean at, for each scale, root, position and sequence.
  // key names the scale or the arpeggio. An arpeggio has no thirds: its notes are thirds apart already.
  const ARP_SEQUENCES = T.SEQUENCES.filter(x => x.id !== 'thirds').map(x => x.id === 'updown' ? Object.assign({}, x, { short: 'Up and down' }) : x);
  function sequenceSection(key, pos, arp) {
    // A sequence needs enough notes: root, fifth and octave are too few for groups of four.
    const kinds = (arp ? ARP_SEQUENCES : T.SEQUENCES).filter(x => T.sequence(pos.notes, x.id).length);
    const kind = kinds.some(x => x.id === lib.seqKind) ? lib.seqKind : 'updown';
    const groups = T.sequence(pos.notes, kind), run = groups.flat();
    // The first note of each group sounds a little louder.
    const startAt = new Set();
    groups.reduce((at, g) => { startAt.add(at); return at + g.length; }, 0);
    // Two notes on a beat (eighths) or three (triplets). Each has its own best tempo.
    const per = lib.seqSub === 3 ? 3 : 2, inBar = per * 4;
    const id = `${key}:${pos.index}:${kind}${per === 3 ? ':3' : ''}`;
    const best = (lib.seqBest || {})[id];
    const light = n => {
      document.querySelectorAll('#main .neck .is-playing').forEach(g => g.classList.remove('is-playing'));
      const g = n && document.querySelector(`#main .neck .fb-pos[data-string="${n.string}"][data-fret="${n.fret}"]`);
      if (g) { g.classList.add('is-playing'); FB.pulse(g); }
    };
    // Whole bars: the run starts again on beat 1 each time.
    const steps = Math.ceil(run.length / inBar) * inBar;
    const play = h('button', { type: 'button', class: 'btn btn-primary', onclick: () => {
      if (A.rhythmRunning) { A.stopRhythm(); play.textContent = '▶ Play'; light(null); return; }
      A.silence(); stopBacking();
      const started = A.startRhythm({ beats: 4, get barSeconds() { return 4 * 60 / tempo(); }, bars: 0, countIn: settings.countIn === false ? 0 : 4, clicks: true,
        events: bar => {
          const gap = 60 / tempo() / per, out = [];
          for (let j = 0; j < inBar; j++) {
            const k = (bar * inBar + j) % steps, n = run[k];
            if (n) out.push({ t: j * gap, sound: 'bass', midis: [n.midi], dur: gap * 0.95, accent: startAt.has(k), step: k });
          }
          return out;
        },
        onStep: k => light(run[k]) });
      if (started !== null) play.textContent = '■ Stop';
    } }, '▶ Play');
    const clean = h('button', { type: 'button', class: 'btn', title: 'Save this tempo as your best clean one', onclick: () => {
      if (best && best >= tempo()) return;
      A.stopRhythm();
      saveLib({ seqBest: Object.assign({}, lib.seqBest, { [id]: tempo() }) });
      rerender();
    } }, '✓ Clean');
    const name = kinds.find(x => x.id === kind).name;
    // The tab takes as many notes on a line as the page has room for, and each line gets the same number:
    // a wide screen shows one line, and a phone does not end with a line of two notes.
    const tab = h('pre', { class: 'tab', 'aria-label': `Position ${pos.index}, ${name.toLowerCase()}, as tab` }, tabOf(pos.notes, run, 12));
    requestAnimationFrame(() => {
      if (!tab.parentElement) return;
      const probe = h('span', { style: 'position:absolute;visibility:hidden' }, '0'.repeat(20));
      tab.append(probe);
      const cs = getComputedStyle(tab), chars = Math.floor((tab.parentElement.clientWidth - parseFloat(cs.paddingLeft) - parseFloat(cs.paddingRight) - 2) / (probe.getBoundingClientRect().width / 20));
      // A line is "e |-" and "|", and each note is its fret number and one dash.
      const fit = Math.max(4, Math.floor((chars - 5) / (String(Math.max(...run.map(n => n.fret + capo()))).length + 1)));
      tab.textContent = tabOf(pos.notes, run, Math.ceil(run.length / Math.ceil(run.length / fit)));
    });
    return section('Practice the position', `${arp ? 'Up and down goes through the position and back. Threes' : 'Scale goes up and down. Thirds skip a note, and Threes'} and Fours go up in groups (1 2 3, 2 3 4). Play along with the sound, ${per === 3 ? 'three notes on each beat' : 'one note on each eighth'}, then on your own. Start slow. When you play it clean, tap Clean to save the tempo, then go a few bpm faster.`,
      h('div', { class: 'row seq-picks' },
        GT.segmented('Sequence', kinds.map(x => [x.id, x.short]), kind, v => { A.stopRhythm(); saveLib({ seqKind: v }); rerender(); }, 'seq-pick'),
        GT.segmented('Notes on a beat', [[2, 'Eighths'], [3, 'Triplets']], per, v => { A.stopRhythm(); saveLib({ seqSub: v }); rerender(); }, 'seq-pick')),
      h('div', { class: 'row seq-row' },
        h('div', { class: 'tempo', role: 'group', 'aria-label': 'Tempo' }, tempoStepper()),
        h('div', { class: 'row seq-actions' }, play, clean)),
      h('p', { class: 'small muted' }, best ? `Your best clean tempo for ${name.toLowerCase()} here: ${best} bpm.` : `No clean tempo saved yet for ${name.toLowerCase()} here.`),
      tab);
  }
  // ---------- scales ----------
  const scalesView = {
    parse(p) {
      const scale = T.scaleById(p[0]) || T.scaleById('major');
      return { scale, root: rootFromSlug(p[1]) || 'C', pos: p[2] && p[2].startsWith('position-') ? Number(p[2].slice(9)) : null };
    },
    link: s => `library/scales/${s.scale.id}/${rootSlug(s.root)}${s.pos ? '/position-' + s.pos : ''}`,
    title: s => `${s.root} ${lowerName(s.scale.name)}`,
    render(state) {
      const { scale, root: r } = state;
      const tones = T.tonesOn(r, scale);
      const positions = scalePositions(r, scale);
      const pos = positions.find(p => p.index === state.pos) || null;
      // The chord on the root: major with a 3 and a 5, minor with a ♭3 and a 5. Its CAGED shapes can sit behind the scale.
      const has = l => scale.toneList.some(t => t.label === l);
      const tonic = scale.id === 'chromatic' || !has('5') || !cagedTuning() ? null : has('3') ? 'major' : has('♭3') ? 'minor' : null;
      const tonicName = tonic && T.chordName(r, T.chordById(tonic));
      const caged = tonic && lib.scaleCaged;
      // focus: the tone you tapped. now: the notes of the chord that the backing plays.
      let focus = null, now = null;
      // A second scale on the same root, to compare: its other notes are dashed, the notes only in this scale have a ring.
      const cmp = lib.compare && lib.compare !== scale.id ? T.scaleById(lib.compare) : null;
      const cmpTones = cmp ? T.tonesOn(r, cmp) : [];
      const basePcs = new Set(tones.map(t => t.pc)), cmpPcs = new Set(cmpTones.map(t => t.pc));
      const onlyHere = cmp ? tones.filter(t => !cmpPcs.has(t.pc)) : [], onlyThere = cmpTones.filter(t => !basePcs.has(t.pc));
      const cap = caption();
      const neckSlot = h('div');
      // The fingers of the chosen position, or null when the rule is not sure of them.
      const threeEach = scale.toneList.length === 7 && lib.scaleShapes === 'nps', oneString = lib.scaleShapes === 'string', octave = octaveKind();
      const fingers = pos && lib.scaleFingers && !pos.partial && !oneString ? pos.fingers || T.scaleFingers(pos.notes, threeEach) : null;
      // stay: a neck that you scrolled keeps its place (see follow).
      const drawNeck = stay => {
        let markers;
        if (pos) {
          const inPos = new Set(pos.notes.map(n => `${n.string}:${n.fret}`));
          // Fingers: the notes of the position show the finger that plays them. An open string has no number.
          const finger = m => fingers ? Object.assign(m, { label: String(fingers.get(`${m.string}:${m.fret}`) || '') }) : m;
          markers = toneMarkers(tones, { focus, lit: now }).map(m => inPos.has(`${m.string}:${m.fret}`) ? finger(m) : Object.assign(m, { kind: 'ghost', label: m.label }));
        } else markers = toneMarkers(tones, { focus, lit: now });
        if (cmp) markers = markers.map(m => cmpPcs.has(T.mod(openStrings()[m.string] + m.fret)) || m.kind === 'ghost' ? m : Object.assign(m, { ring: true }))
          .concat(toneMarkers(onlyThere, { kind: 'compare' }));
        neckSlot.replaceChildren(neck(markers, Object.assign({ stay, onPress: pressPlayer(cap, describeNote(tones)), pressMarkersOnly: false, dimOutside: pos ? [pos.low, pos.high] : null,
          regions: caged ? cagedBehind(r, tonic) : null, tools: [tonic ? layerChip('scaleCaged', 'CAGED', 'CAGED shapes', `Show the five CAGED shapes of ${tonicName}`) : null,
            pos && !oneString ? layerChip('scaleFingers', 'Fingers', 'Finger numbers', 'Show which finger plays each note of the position') : null], label: `${scalesView.title(state)} on the neck` }, oneString ? {} : onlyPosition(pos))));
      };
      // Each chord of the backing draws the neck again. On the page in view, a flat neck stays where you scrolled it.
      const follow = (item, i) => {
        now = i === null ? null : new Set(item.chords[i].pcs);
        drawNeck(neckSlot.isConnected);
      };
      const formula = toneRow(tones, t => {
        const b = h('button', { type: 'button', class: 'tone', 'aria-pressed': 'false', onclick: () => {
          focus = focus === t.label ? null : t.label;
          formula.querySelectorAll('.tone').forEach(x => x.setAttribute('aria-pressed', String(x === b && focus !== null)));
          A.note(48 + T.mod(T.pcOf(r) - 48) + t.semi);
          drawNeck();
        } }, toneInside(t));
        return b;
      }, 'Scale tones. Select one to highlight it.');
      const play = () => {
        const base = 48 + T.mod(T.pcOf(r) - 48);
        const up = tones.map(t => base + t.semi).concat(base + 12);
        A.notes(up.concat(up.slice(0, -1).reverse()), 'up', 0.32, 0.4);
      };
      drawNeck();
      // A seven-note scale has two kinds of positions: vertical boxes and diagonal shapes of three notes on each string.
      // The switch keeps you near the same frets.
      const twoKinds = scale.toneList.length === 7;
      // A third kind for every scale: the scale along one string, where you see its steps as distances.
      const hasBoxes = T.boxes(r, scale, openStrings(), lastFret()).length > 0;
      const kinds = (onBass ? [['octave', 'One octave']] : []).concat(hasBoxes ? [['boxes', 'Boxes']] : [], twoKinds ? [['nps', '3 per string']] : [], [['string', 'One string']]);
      const shapesCtl = kinds.length > 1 ? ctl('Shapes', GT.segmented('Position shapes', kinds, octave ? 'octave' : oneString ? 'string' : threeEach ? 'nps' : 'boxes', v => {
        const strings = v === 'string' || oneString;
        saveLib({ scaleShapes: v });
        const list = scalePositions(r, scale);
        const next = pos && list.length && !strings ? list.reduce((a, p) => Math.abs(p.low - pos.low) < Math.abs(a.low - pos.low) ? p : a) : null;
        GT.go(scalesView.link(Object.assign({}, state, { pos: next ? next.index : null })), true);
      }), 'ctl-plain') : null;
      const stringName = s => { const n = T.PC_PLAIN[T.mod(openStrings()[s] - capo())]; return s === openStrings().length - 1 && n === 'E' ? 'e' : n; };
      // The strings stand from the low E to the high e. The positions go up the neck.
      const posOptions = [[0, 'All']].concat(positions.slice().sort((a, b) => oneString ? b.index - a.index : a.index - b.index).map(p => [p.index, oneString ? stringName(GT.strings() - p.index) : `${p.index}`]));
      const groups = T.SCALE_GROUPS.map(g => ({ name: g.name, items: g.items.map(i => [i.id, i.name]) }));
      const out = [
        head(scalesView.title(state), null, playButton('Play', play), 'name'),
        controls(
          rootCtl(state, scalesView),
          labelsCtl(rerender),
          ctl('Scale', typePick('Scale', SCALE_QUICK, groups, scale.id, v => GT.go(scalesView.link(Object.assign({}, state, { scale: T.scaleById(v), pos: null })), true)), 'ctl-wide ctl-plain'),
          shapesCtl,
          octave ? ctl('Root finger', GT.segmented('The finger on the root', [[1, 'Index'], [2, 'Middle'], [4, 'Little']], octaveFinger(), v => {
            saveLib({ octaveFinger: v });
            GT.go(scalesView.link(Object.assign({}, state, { pos: null })), true);
          }), 'ctl-plain') : null,
          positions.length ? ctl(oneString ? 'String' : 'Position', GT.segmented(oneString ? 'String' : 'Position', posOptions, pos ? pos.index : 0, v => {
            GT.go(scalesView.link(Object.assign({}, state, { pos: v || null })), true);
            const next = positions.find(p => p.index === v);
            if (next) showFrets(next.low, next.high);
          }), 'ctl-plain ctl-named') : null,
          ctl('Compare', h('select', { class: 'more' + (cmp ? ' is-on' : ''), 'aria-label': 'Compare with another scale', onchange: e => { saveLib({ compare: e.target.value || null }); rerender(); } },
            h('option', { value: '', selected: !cmp }, 'Compare with another scale'),
            T.SCALE_GROUPS.map(g => h('optgroup', { label: g.name }, g.items.filter(i => i.id !== scale.id).map(i => h('option', { value: i.id, selected: !!cmp && cmp.id === i.id }, `Compare with ${r} ${lowerName(i.name)}`))))), 'ctl-wide ctl-plain'),
          fretsCtl(rerender)),
        neckSlot, cap,
        formula,
        h('p', { class: 'small muted lib-note' }, pos && oneString ? `The scale along the ${stringName(GT.strings() - pos.index)} string. On one string you see the steps of the scale: 2 frets for a whole step, 1 fret for a half step. `
          : pos && octave ? `One octave from the root on the ${stringName(pos.string)} string, fret ${pos.fret + capo()}, with the ${FINGER_NAMES[pos.finger]} finger on the root. The shape is the same on every root: move it along the neck or to the next string. `
          : pos ? (pos.partial ? `Position ${pos.index} does not fit the frets shown, so it stops at the ${pos.low === 0 ? (capo() ? 'capo' : 'nut') : 'last fret'}. `
          : `Position ${pos.index} starts on the ${pos.startLabel} on the ${stringOrdinal(0)} string, frets ${pos.low + capo()}–${pos.high + capo()}${!threeEach && tonic && shapeOfPosition(pos.index) ? `, around the ${shapeOfPosition(pos.index)} shape of ${tonicName}` : ''}. `)
          : positions.length ? `Pick a ${oneString ? 'string' : 'position'} to practice it at a tempo, with tab. ` : '',
          pos && twoKinds && lib.scaleShapes !== 'nps' && !oneString && !octave ? 'A position is a pentatonic box with the other notes of the scale added. A note one fret outside it takes a stretch. ' : '', 'Tap a tone to light it on the neck.',
          caged ? ` The faint outlines are the CAGED shapes of ${tonicName}, the chord on the root.` : null,
          pos && lib.scaleFingers && !oneString ? (fingers ? ' The numbers are fingers: 1 is the index finger and 4 the little finger. On some strings the hand moves one fret.' : ' This position has no sure fingering, so it shows no finger numbers.') : null,
          cmp ? ` Compared with ${r} ${lowerName(cmp.name)}: ${onlyThere.length ? `the dashed notes (${onlyThere.map(t => t.name).join(' ')}) are only in ${r} ${lowerName(cmp.name)}` : `it has no other notes`}${onlyHere.length ? `, and the ringed notes (${onlyHere.map(t => t.name).join(' ')}) are only in ${r} ${lowerName(scale.name)}` : ''}.` : null),
        pos ? sequenceSection(`${scale.id}:${r}:${lib.scaleShapes || 'boxes'}`, pos) : null,
        practice('scales'),
        playAlong(r, scale, follow),
        pianoBox('scales', tones.concat(Object.assign({}, tones[0], { semi: 12 })), r, `On a keyboard, a half step (H) is the very next key and a whole step (W) skips one. On the ${GT.instrument} that is 1 fret and 2 frets.`)
      ];
      const steps = stepNames(scale);
      out.push(section('Steps', 'W is a whole step (2 frets), H is a half step (1 fret).', h('div', { class: 'grid-chips', style: `--n:${steps.length};--cols:${steps.length <= 7 ? steps.length : Math.ceil(steps.length / 2)}` }, steps.map(s => h('span', { class: 'chip' }, s)))));
      if (scale.toneList.length === 7) {
        const triads = T.scaleChords(r, scale), sevenths = T.scaleChords(r, scale, true);
        out.push(section('Chords in this scale', 'Built by stacking every other note of the scale. Open one to see its shapes.',
          h('div', { class: 'chord-strip' }, triads.map(c => chordLink(c))),
          h('div', { class: 'chord-row', style: 'margin-top:8px' }, sevenths.map(c => chordLink(c)))));
      }
      // The seven modes in the order of their sound. From one to the next, one note goes a fret down.
      const BRIGHT = [['lydian', '♯4'], ['major', '4'], ['mixolydian', '♭7'], ['dorian', '♭3'], ['minor', '♭6'], ['phrygian', '♭2'], ['locrian', '♭5']];
      const toScale = (id, text, mark) => h('a', { class: 'chip', href: '#/' + scalesView.link({ scale: T.scaleById(id), root: r }), 'aria-current': String(id === scale.id) }, text, mark ? h('small', null, mark) : null);
      if (BRIGHT.some(([id]) => id === scale.id)) out.push(section('From bright to dark', `The seven modes on ${r}, from the brightest sound to the darkest. Each one lowers one note of the mode before it: the note beside its name.`,
        h('div', { class: 'chips scale-links' }, BRIGHT.map(([id, mark]) => toScale(id, T.scaleById(id).name.replace(/ \(.*\)$/, ''), mark)))));
      out.push(section('All scales', `Every scale of the Library on ${r}.`, T.SCALE_GROUPS.map(g => h('div', { class: 'scale-group' }, h('span', { class: 'ctl-label' }, g.name), h('div', { class: 'chips scale-links' }, g.items.map(i => toScale(i.id, i.name)))))));
      const related = relatedScales(r, scale);
      if (related.length) out.push(section('Related', null, h('div', { class: 'chips' }, related.map(x => h('a', { class: 'chip', href: '#/' + x.href }, x.text)))));
      return out;
    }
  };
  const SCALE_QUICK = [['major', 'Major'], ['minor', 'Minor'], ['minor-pentatonic', 'Minor pent.'], ['major-pentatonic', 'Major pent.'], ['blues', 'Blues']];
  // The kind of a chord, for its color: major, minor or diminished. Other chords, such as augmented and sus, get none.
  function kindClass(chord) {
    const t = chord ? ` ${chord.tones} ` : '';
    return t.includes(' ♭3 ') ? (t.includes(' ♭5 ') ? ' kind-dim' : ' kind-minor') : t.includes(' 3 ') && !t.includes(' ♯5 ') ? ' kind-major' : '';
  }
  function chordLink(c) {
    const href = c.chord ? `#/library/chords/${c.chord.id}/${rootSlug(rootForLink(c.root))}` : null;
    return h(href ? 'a' : 'span', { class: 'chord-btn' + kindClass(c.chord), href, style: 'text-decoration:none;color:inherit' }, h('small', null, c.roman || c.label), h('b', null, setName(c.name)));
  }
  // Links use the 17 picker roots; a rare spelling such as E♯ falls back to its plain name.
  const rootForLink = name => T.ROOTS.includes(name) ? name : T.PC_PLAIN[T.pcOf(name)];
  function stepNames(scale) {
    const semis = scale.toneList.map(t => t.semi).concat(12);
    return semis.slice(1).map((s, i) => ({ 1: 'H', 2: 'W', 3: 'W+H', 4: '2W' })[s - semis[i]] || `${s - semis[i]}`);
  }
  // Positions: pentatonic boxes, and boxes or 3-notes-per-string shapes for seven-note scales.
  // Blues scales use the pentatonic boxes plus the added note.
  // One octave from the root, the first shape of a bass player, with the finger on the root that you chose. The shapes
  // have numbers up the neck.
  const FINGER_NAMES = { 1: 'index', 2: 'middle', 4: 'little' };
  const octaveKind = () => onBass && lib.scaleShapes === 'octave';
  const octaveFinger = () => [1, 2, 4].includes(lib.octaveFinger) ? lib.octaveFinger : 2;
  const octavePositions = (r, tones) => T.octaveShapes(r, tones, openStrings(), lastFret()).filter(x => x.finger === octaveFinger())
    .map((x, i) => Object.assign(x, { index: i + 1, startLabel: x.notes[0].label, partial: false }));
  function scalePositions(r, scale) {
    if (octaveKind()) return octavePositions(r, scale.toneList);
    // One string: the notes of the scale along it, up to the 15th fret. Number 1 is the highest string.
    if (lib.scaleShapes === 'string') {
      const tones = T.tonesOn(r, scale), top = Math.min(lastFret(), 15);
      return openStrings().map((open, s) => {
        const notes = [];
        for (let f = 0; f <= top; f++) { const t = tones.find(x => x.pc === T.mod(open + f)); if (t) notes.push({ string: s, fret: f, midi: open + f, label: t.label }); }
        return { index: GT.strings() - s, notes, low: notes[0].fret, high: notes[notes.length - 1].fret, startLabel: notes[0].label, partial: false };
      });
    }
    const nps = scale.toneList.length === 7 && lib.scaleShapes === 'nps';
    return nps ? T.positions(r, scale, openStrings(), lastFret()) : T.boxes(r, scale, openStrings(), lastFret());
  }
  function relatedScales(r, scale) {
    const out = [];
    const link = (id, rootName, text) => out.push({ href: `library/scales/${id}/${rootSlug(rootForLink(rootName))}`, text });
    const parent = T.parentMajor(r, scale.id);
    if (parent && scale.id !== 'major') link('major', parent, `Same notes as ${parent} major`);
    if (parent) {
      const modes = T.SCALE_GROUPS[0].items.filter(m => m.id !== scale.id && m.id !== 'major');
      for (const m of modes) {
        const idx = T.MODE_INDEX[m.id];
        const modeRoot = T.spell(parent, T.scaleById('major').toneList[idx].label);
        link(m.id, modeRoot, `${modeRoot} ${lowerName(m.name)}`);
      }
    }
    if (scale.id === 'minor-pentatonic') { const rel = T.spell(r, '♭3'); link('major-pentatonic', rel, `Same notes as ${rel} major pentatonic`); link('blues', r, `${r} blues`); }
    if (scale.id === 'major-pentatonic') { const rel = T.spell(r, '6'); link('minor-pentatonic', rel, `Same notes as ${rel} minor pentatonic`); link('major-blues', r, `${r} major blues`); }
    if (scale.id === 'blues') link('minor-pentatonic', r, `${r} minor pentatonic without the ♭5`);
    if (['minor', 'harmonic-minor', 'melodic-minor'].includes(scale.id)) for (const id of ['minor', 'harmonic-minor', 'melodic-minor'].filter(x => x !== scale.id)) link(id, r, `${r} ${lowerName(T.scaleById(id).name)}`);
    // The key on the circle: a mode of the major scale points to its parent key, any other scale to the key that its third names.
    const keyRoot = parent && scale.id !== 'minor' ? parent : r;
    const keyMode = keyRoot === parent || scale.toneList.some(t => t.label === '3') ? 'major' : 'minor';
    if (VIEWS.keys) out.push({ href: `library/keys/${rootSlug(rootForLink(keyRoot))}/${keyMode}`, text: `${keyRoot} ${keyMode} on the circle of fifths` });
    return out;
  }

  // ---------- chords ----------
  // A degree label for any note above a root, for a slash bass outside the chord: "♭7", "2".
  const DEGREE_OF = ['1', '♭2', '2', '♭3', '3', '4', '♭5', '5', '♭6', '6', '♭7', '7'];
  const DROP_NAMES = { drop2: 'Drop 2', drop3: 'Drop 3' };
  const chordsView = {
    // library/chords/<chord>/<root>[/over-<bass>][/<shape>]. A bass makes a slash chord, for example C/E.
    parse(p) {
      const chord = T.chordById(p[0]) || T.chordById('major');
      const rest = p.slice(2);
      const bass = rest[0] && rest[0].startsWith('over-') ? rootFromSlug(rest[0].slice(5)) : null;
      if (bass) rest.shift();
      return { chord, root: rootFromSlug(p[1]) || 'C', bass, shape: rest[0] || null };
    },
    // A link names the bass by one of the 17 roots: the E♯ of C♯/E♯ is over-f there.
    link: s => `library/chords/${s.chord.id}/${rootSlug(s.root)}${s.bass ? '/over-' + rootSlug(rootForLink(s.bass)) : ''}${s.shape ? '/' + s.shape : ''}`,
    // The bass of a slash chord, or null when it is the root. A note of the chord has the name that the chord gives
    // it: the bass of C♯ over F is E♯.
    slashBass(s) {
      if (!s.bass || T.pcOf(s.bass) === T.pcOf(s.root)) return null;
      const tone = T.tonesOn(s.root, s.chord).find(t => t.pc === T.pcOf(s.bass));
      return tone ? tone.name : s.bass;
    },
    // Open chords link to their shape: open C is the C shape, open Cmaj7 is the open shape.
    openChords() {
      const openLink = c => {
        const shapes = T.chordShapes(c.root, c.chord);
        const match = shapes.find(s => s.frets.every((f, i) => f === c.frets[i]));
        return '#/' + chordsView.link({ chord: T.chordById(c.chord), root: c.root, shape: match ? match.id : null });
      };
      return h('div', { class: 'chip-grid' }, T.OPEN_CHORDS.filter(c => c.chord !== 'power').map(c => h('a', { class: 'chip', href: openLink(c) }, setName(T.chordName(c.root, T.chordById(c.chord))))));
    },
    title: s => T.chordName(s.root, s.chord) + (chordsView.slashBass(s) ? '/' + chordsView.slashBass(s) : ''),
    render(state) {
      const { chord, root: r } = state;
      const tones = T.tonesOn(r, chord);
      const bass = chordsView.slashBass(state);
      const bassPc = bass ? T.pcOf(bass) : null;
      // A bass outside the chord joins the notes of the page, for example the B♭ of C/B♭.
      const bassTone = bass && !tones.some(t => t.pc === bassPc) ? { name: bass, label: DEGREE_OF[T.mod(bassPc - T.pcOf(r))], pc: bassPc, semi: T.mod(bassPc - T.pcOf(r)) } : null;
      const allTones = bassTone ? tones.concat(bassTone) : tones;
      const shapes = bass ? T.slashShapes(r, chord.id, bass, openStrings()) : T.chordShapes(r, chord.id, openStrings());
      const four = chord.toneList.length === 4 && chord.toneList.every(t => t.semi < 12) && !bass;
      // Drop 2 and drop 3 voicings of a four-note chord, on the string set chosen in the section below.
      const dropKind = lib.dropKind === 'drop3' ? 'drop3' : 'drop2';
      const dropSet = T.DROP_SETS[dropKind].some(x => x.id === (lib.dropSets || {})[dropKind]) ? lib.dropSets[dropKind] : T.DROP_SETS[dropKind][1 % T.DROP_SETS[dropKind].length].id;
      const drops = four ? T.dropVoicings(r, chord.id, dropKind, dropSet, openStrings(), lastFret()) : [];
      const asShape = (v, id) => { const frets = Array(openStrings().length).fill(null); v.strings.forEach((st, i) => { frets[st] = v.frets[i]; }); return { id, name: `${DROP_NAMES[v.kind]}, ${v.tones[0] === '1' ? 'root' : v.tones[0]} in the bass`, frets, low: Math.min(...v.frets), high: Math.max(...v.frets), drop: v }; };
      const dropShape = id => {
        const m = /^(drop[23])-(\d{4})-([0-3])-(\d+)$/.exec(id || '');
        if (!m || !four) return null;
        const list = T.dropVoicings(r, chord.id, m[1], m[2], openStrings(), lastFret())[Number(m[3])] || [];
        return list[Number(m[4])] ? asShape(list[Number(m[4])], id) : null;
      };
      // Major and minor chords open on the CAGED map: the five shapes over the whole neck.
      const caged = !bass && shapes.some(s => s.id.startsWith('caged-'));
      const arps = bass ? [] : T.arpeggioBoxes(r, chord.id, openStrings(), lastFret());
      const want = state.shape || (caged ? 'caged' : null);
      const arp = /^arp-\d$/.test(want || '') ? arps.find(p => p.index === Number(want.slice(4))) || null : null;
      const shape = want === 'neck' || want === 'caged' || arp ? null : dropShape(want) || shapes.find(s => s.id.toLowerCase() === String(want).toLowerCase()) || (want ? null : shapes[0]) || null;
      const showMap = caged && want === 'caged';
      const map = caged ? T.cagedMap(r, chord.id, lastFret(), openStrings()) : [];
      const cap = caption();
      // Fingers: 1 is the index finger. They replace the labels of a shape on the neck and on the cards.
      const fingerOf = sh => lib.fingers ? T.fingers(sh.frets) : null;
      let markers;
      const extra = {};
      if (showMap) {
        // A note that two shapes use gets a ring: that is where the shapes join.
        const uses = new Map();
        for (const sh of map) for (const p of placesOf(sh)) uses.set(`${p.string}:${p.fret}`, (uses.get(`${p.string}:${p.fret}`) || 0) + 1);
        markers = toneMarkers(tones).map(m => { const n = uses.get(`${m.string}:${m.fret}`); return n ? Object.assign(m, { ring: n > 1 }) : Object.assign(m, { kind: 'ghost' }); });
        extra.regions = map.map(sh => ({ points: placesOf(sh), label: sh.shape, cls: 'shape-' + sh.shape }));
      } else if (shape) {
        // One shape: lines join its notes, and the outlines of the shapes before and after it show where it connects.
        const at = map.findIndex(sh => sh.frets.every((f, k) => f === shape.frets[k]));
        const near = at < 0 ? [] : [map[at - 1], map[at + 1]].filter(Boolean);
        const shared = new Set(near.flatMap(n => T.sharedPlaces(shape, n)));
        const fingers = fingerOf(shape);
        markers = toneMarkers(allTones).map(m => shape.frets[m.string] === m.fret
          ? Object.assign(m, { ring: shared.has(`${m.string}:${m.fret}`) }, fingers && fingers[m.string] ? { label: String(fingers[m.string]) } : {})
          : Object.assign(m, { kind: 'ghost' }));
        extra.links = [{ points: placesOf(shape), cls: 'is-shape' }];
        if (at >= 0) extra.regions = near.map(n => ({ points: placesOf(n), label: n.shape, cls: 'is-near shape-' + n.shape })).concat({ points: placesOf(shape), label: map[at].shape, cls: 'is-current shape-' + map[at].shape });
        if (shape.low > 0) extra.dimOutside = [shape.low, shape.high];
        extra.muted = shape.frets.map((f, s) => f === null ? s : null).filter(s => s !== null);
      } else if (arp) {
        // An arpeggio position: the notes of the chord inside one box. The rest of the neck is faint.
        const inBox = new Set(arp.notes.map(n => `${n.string}:${n.fret}`));
        markers = toneMarkers(tones).map(m => inBox.has(`${m.string}:${m.fret}`) ? m : Object.assign(m, { kind: 'ghost' }));
        extra.dimOutside = [arp.low, arp.high];
      } else markers = toneMarkers(allTones).map(m => bass && T.mod(openStrings()[m.string] + m.fret) === bassPc ? Object.assign(m, { ring: true }) : m);
      // The other notes of the usual scale over the chord, as small faint dots. Full faint dots already mean the chord notes outside a shape.
      const scale = T.CHORD_SCALE[chord.id] ? T.scaleById(T.CHORD_SCALE[chord.id]) : null;
      const others = scale ? T.tonesOn(r, scale).filter(t => !allTones.some(x => x.pc === t.pc)) : [];
      const withScale = scale && lib.chordNotes;
      if (withScale) markers = markers.concat(toneMarkers(others, { kind: 'ghost', small: true }));
      const scaleNote = withScale ? `The small faint notes are the other notes of ${r} ${lowerName(scale.name)}, the usual scale over ${T.chordName(r, chord)}.` : null;
      const loose = () => (bass ? [A.bass(bassPc)] : []).concat(chordMidis(r, chord));
      // With a shape or an arpeggio position on the neck, each note lights as it sounds.
      const strum = () => shape ? FB.sound(mainNeck, shapePlaces(shape.frets)) : A.notes(loose(), 'strum');
      const arpeggio = () => shape || arp ? FB.sound(mainNeck, shape ? shapePlaces(shape.frets) : arp.notes.slice().sort((a, b) => a.midi - b.midi), 'up', 0.28, 0.5) : A.notes(loose(), 'up', 0.28, 0.5);
      // Short names for the buttons: "C" for the C shape, and "String 6" for the shape with its root on the 6th string.
      // A bare "5th" would read as a chord degree.
      const shortName = s => s.id.startsWith('root-') ? 'String ' + s.id.slice(5) : s.name.replace(' shape', '');
      const shapeOptions = (caged ? [['caged', 'CAGED']] : []).concat([['neck', 'All']], shapes.map(s => [s.id, shortName(s)]));
      const current = showMap ? 'caged' : shape && !shape.drop ? shape.id : shape ? null : 'neck';
      const atShape = shape && map.findIndex(sh => sh.frets.every((f, k) => f === shape.frets[k]));
      const mapNote = showMap ? 'Five shapes cover the neck, and each one overlaps the next. A ringed note belongs to two shapes: that is where they join. Pick a shape to see it alone.'
        : shape && caged && atShape >= 0 ? `Lines join the notes of the ${shape.name}. The outlines beside it are the ${[map[atShape - 1], map[atShape + 1]].filter(Boolean).map(n => n.shape + ' shape').join(' and the ')}, and the ringed notes are the ones they share.`
        : shape && shape.drop ? `Lines join the four notes of the ${shape.name.toLowerCase()}, on strings ${shape.drop.strings.map(st => GT.stringNumber(st)).join('–')}.`
        : arp ? `Arpeggio position ${arp.index}: the notes of ${chordsView.title(state)} inside one box of 4 or 5 frets. Play them up and down; the faint notes are the same chord in other places.`
        : bass ? `${bass} in the bass: play it on the lowest string you use. The ringed notes are the places of ${bass}.` : null;
      const fingerNote = lib.fingers && shape ? (fingerOf(shape).some(Boolean) ? 'The numbers are fingers: 1 is the index finger, and a 1 on several strings is a barre.' : 'This shape has more than one way to finger it, so it shows no finger numbers.') : null;
      const groups = T.CHORD_GROUPS.map(g => ({ name: g.name, items: g.items.map(i => [i.id, `${i.name} (${r}${i.symbol})`]) }));
      // The bass: the root, or another note for a slash chord. The chord tones come first: they make inversions.
      const bassPick = h('select', { class: 'more' + (bass ? ' is-on' : ''), 'aria-label': 'Bass note', onchange: e => GT.go(chordsView.link({ chord, root: r, bass: e.target.value || null }), true) },
        h('option', { value: '', selected: !bass }, `Bass: ${r}, the root`),
        h('optgroup', { label: 'A note of the chord' }, tones.slice(1).map(t => h('option', { value: t.name, selected: bassPc === t.pc }, `Bass: ${t.name} (${t.label})`))),
        h('optgroup', { label: 'Another note' }, T.PC_PLAIN.map((n, pc) => tones.some(t => t.pc === pc) ? null : h('option', { value: n, selected: bassPc === pc }, `Bass: ${n}`))));
      const positionsCtl = arps.length && !shape && !showMap ? ctl('Arpeggio', GT.segmented('Arpeggio position', [['neck', 'All']].concat(arps.slice().sort((a, b) => a.index - b.index).map(p => [`arp-${p.index}`, String(p.index)])), arp ? `arp-${arp.index}` : 'neck', v => GT.go(chordsView.link(Object.assign({}, state, { shape: v })), true)), 'ctl-plain') : null;
      const card = (s, title, sub) => {
        const fingers = fingerOf(s);
        const m = s.frets.map((f, i) => f === null ? null : (() => {
          const t = allTones.find(x => x.pc === T.mod(openStrings()[i] + f));
          return { string: i, fret: f, label: fingers && fingers[i] ? String(fingers[i]) : lib.labels === 'degrees' ? t.label : t.name, kind: FB.degreeKind(t.label) };
        })()).filter(Boolean);
        const mutedStrings = s.frets.map((f, i) => f === null ? i : null).filter(i => i !== null);
        // A card shows its shape on the neck and plays it, as the inversion cards on the Triads page do.
        const href = '#/' + chordsView.link(Object.assign({}, state, { shape: s.id }));
        return h('a', { class: 'card', href, style: 'text-decoration:none;color:inherit', 'aria-current': String(!!shape && shape.id === s.id),
          onclick: e => { e.preventDefault(); GT.go(href, true); FB.sound(mainNeck, shapePlaces(s.frets)); requestAnimationFrame(() => bringIntoView(document.querySelector('#main .neck'))); } },
          h('h3', null, title), h('p', null, sub || (s.low === 0 ? (capo() ? `At the capo, fret ${capo()}` : 'Open position') : `Frets ${s.low + capo()}–${s.high + capo()}`)),
          miniNeck(m, s.low, s.high, `${title} of ${chordsView.title(state)}`, mutedStrings, { links: [{ points: placesOf(s), cls: 'is-shape' }] }));
      };
      const out = [
        head(chordsView.title(state), `${r} ${lowerName(chord.name)}${bass ? ` with ${bass} in the bass` : ''}`, [playButton('Strum', strum), playButton('Arpeggio', arpeggio)], true),
        controls(
          rootCtl(state, chordsView),
          labelsCtl(rerender),
          ctl('Chord', typePick('Chord', CHORD_QUICK.map(id => [id, setName(T.chordName(r, T.chordById(id)))]), groups, chord.id, v => GT.go(chordsView.link({ chord: T.chordById(v), root: r, bass }), true)), 'ctl-wide ctl-plain ctl-named'),
          shapes.length ? ctl('Shape', GT.segmented('Shape', shapeOptions, current, v => GT.go(chordsView.link(Object.assign({}, state, { shape: v })), true)), 'ctl-plain ctl-named') : null,
          positionsCtl,
          ctl('Bass', bassPick, 'ctl-plain'),
          fretsCtl(rerender)),
        neck(markers, Object.assign({ onPress: pressPlayer(cap, describeNote(withScale ? allTones.concat(others) : allTones)), label: `${chordsView.title(state)} on the neck`,
          tools: [scale ? layerChip('chordNotes', 'Scale notes', 'Scale notes', `Show the other notes of ${r} ${lowerName(scale.name)}`) : null,
            shapes.length || four ? layerChip('fingers', 'Fingers', 'Finger numbers', 'Show which finger plays each note of a shape') : null] }, extra)),
        cap,
        toneRow(allTones, t => h('div', { class: 'tone is-still' }, toneInside(t))),
        mapNote || scaleNote || fingerNote ? h('p', { class: 'small muted lib-note' }, [mapNote, fingerNote, scaleNote].filter(Boolean).join(' ')) : null,
        practice('chords'),
        pianoBox('chords', allTones, r, 'A chord takes every other note of its scale. On a keyboard you see the gaps: 4 keys up for a major third, 3 for a minor third.')
      ];
      if (shapes.length) {
        out.push(section(bass ? `Shapes with ${bass} in the bass` : CAGEDnote(chord) ? 'The five CAGED shapes' : 'Shapes',
          [bass ? null : CAGEDnote(chord), 'Tap a card to see its shape on the neck and hear it.'].filter(Boolean).join(' '),
          h('div', { class: 'cards' }, shapes.map(s => card(s, bass ? `${s.name} over ${bass}` : s.name)))));
      } else if (bass) out.push(section(`Shapes with ${bass} in the bass`, `No shape of ${T.chordName(r, chord)} takes ${bass} under it within reach. Play ${bass} on a low string and the chord above it, or choose the shape on the neck with the notes shown.`));
      if (four) {
        const setLabel = st => st.id.split('').join('–');
        out.push(section('Drop 2 and drop 3 voicings', 'Four notes on four strings, as jazz and comping players use them. A drop 2 voicing lowers the second note from the top of a close chord by an octave; a drop 3 voicing lowers the third and skips a string. Each card has another chord tone in the bass. Tap a card to see it on the neck and hear it.',
          h('div', { class: 'row drop-pick' },
            GT.segmented('Voicing', [['drop2', 'Drop 2'], ['drop3', 'Drop 3']], dropKind, v => { saveLib({ dropKind: v }); rerender(); }),
            GT.segmented('Strings', T.DROP_SETS[dropKind].map(st => [st.id, setLabel(st)]), dropSet, v => { saveLib({ dropSets: Object.assign({}, lib.dropSets, { [dropKind]: v }) }); rerender(); })),
          h('div', { class: 'cards' }, drops.map((list, bi) => list.length ? card(asShape(list[0], `${dropKind}-${dropSet}-${bi}-0`), `${chord.toneList[bi].label === '1' ? 'Root' : chord.toneList[bi].label} in the bass`) : null))));
      }
      const related = [];
      if (TRIAD_QUALITIES.includes(chord.id) && !bass) related.push(h('a', { class: 'chip', href: '#/' + triadsView.link({ quality: chord.id, root: r, set: '123' }) }, `${chordsView.title(state)} triads on three strings`));
      if (!bass) related.push(h('a', { class: 'chip', href: '#/' + arpeggiosView.link({ chord, root: r }) }, `${T.chordName(r, chord)} arpeggio in five positions`));
      if (typeof fitView !== 'undefined') related.push(h('a', { class: 'chip', href: '#/' + fitView.link({ chords: [{ root: r, chord }] }) }, `Scales that fit ${T.chordName(r, chord)}`));
      if (related.length) out.push(section('Related', null, h('div', { class: 'chips' }, related)));
      out.push(section('Open chords', 'The chords in the first frets. A chord that is also a CAGED shape opens as that shape.', chordsView.openChords()));
      return out;
    }
  };
  const CHORD_QUICK = ['major', 'minor', '7', 'maj7', 'm7'];
  const CAGEDnote = chord => ['major', 'minor'].includes(chord.id) ? 'Each shape is an open chord moved up the neck. In order up the neck they repeat C, A, G, E, D. Neighbor shapes share notes, so the five join into one map of the neck.' : null;

  // ---------- intervals ----------
  const intervalsView = {
    parse(p) {
      const interval = T.INTERVALS.find(i => i.id === p[0]) || T.INTERVALS.find(i => i.id === 'P5');
      // A second interval from the same root, to compare: library/intervals/M3/c/m3.
      // A unison or an octave has the note of the root, so it is not offered.
      const cmp = T.INTERVALS.find(i => i.id === p[2] && i.semi !== interval.semi && i.semi % 12) || null;
      return { interval, root: rootFromSlug(p[1]) || 'C', cmp };
    },
    link: s => `library/intervals/${s.interval.id}/${rootSlug(s.root)}${s.cmp ? `/${s.cmp.id}` : ''}`,
    title: s => s.interval.name,
    render(state) {
      const { interval, root: r, cmp } = state;
      const upper = iv => { const label = iv.semi === 12 ? '8' : iv.label; return { label, name: T.spell(r, iv.semi === 12 ? '8' : iv.semi === 6 ? '♭5' : label), pc: T.mod(T.pcOf(r) + iv.semi), semi: iv.semi }; };
      const top = upper(interval), target = top.name;
      const both = [{ label: '1', name: r, pc: T.pcOf(r), semi: 0 }, top];
      // A unison and an octave have one note name: the neck shows it once.
      const tones = interval.semi === 0 || interval.semi === 12 ? both.slice(0, 1) : both;
      // The compared interval: its upper note is dashed, unless it is a note the neck shows already.
      const other = cmp ? upper(cmp) : null;
      const otherTones = other && !tones.some(t => t.pc === other.pc) ? [other] : [];
      const cap = caption();
      const base = 48 + T.mod(T.pcOf(r) - 48);
      // With a compared interval each button plays the interval, then the compared one.
      const play = mode => { A.silence(); A.notes([base, base + interval.semi], mode); if (cmp) A.later(() => A.notes([base, base + cmp.semi], mode), mode === 'together' ? 1300 : 1700); };
      const gap = cmp ? Math.abs(cmp.semi - interval.semi) : 0;
      const inv = T.INTERVALS.find(i => i.semi === 12 - interval.semi);
      const songs = T.INTERVAL_SONGS[interval.semi] || {};
      const out = [
        head(interval.name, `${r} to ${target}, ${interval.semi} ${interval.semi === 1 ? 'fret' : 'frets'} on one string`,
          [playButton('Up', () => play('up')), playButton('Down', () => play('down')), playButton('Together', () => play('together'))]),
        controls(
          rootCtl(state, intervalsView),
          labelsCtl(rerender),
          ctl('Interval', h('div', { class: 'grid-chips', style: '--cols:7;--n:13', role: 'group', 'aria-label': 'Interval' }, T.INTERVALS.map(i => h('button', { type: 'button', class: 'chip', 'aria-pressed': String(i.id === interval.id), title: i.name, 'aria-label': i.name, onclick: () => GT.go(intervalsView.link({ interval: i, root: r, cmp: cmp && cmp.semi !== i.semi ? cmp : null }), true) }, i.short))), 'ctl-wide ctl-plain'),
          ctl('Compare', h('select', { class: 'more' + (cmp ? ' is-on' : ''), 'aria-label': 'Compare with another interval', onchange: e => GT.go(intervalsView.link({ interval, root: r, cmp: T.INTERVALS.find(i => i.id === e.target.value) || null }), true) },
            h('option', { value: '', selected: !cmp }, 'Compare with another interval'),
            T.INTERVALS.filter(i => i.semi !== interval.semi && i.semi % 12).map(i => h('option', { value: i.id, selected: !!cmp && cmp.id === i.id }, `Compare with ${i.name.toLowerCase()} (${r} to ${upper(i).name})`))), 'ctl-wide ctl-plain'),
          fretsCtl(rerender)),
        neck(toneMarkers(tones).concat(toneMarkers(otherTones, { kind: 'compare' })), { onPress: pressPlayer(cap, describeNote(tones.concat(otherTones))), label: `${interval.name} from ${r}${cmp ? `, compared with ${cmp.name.toLowerCase()}` : ''}` }),
        cap,
        cmp ? h('p', { class: 'small muted lib-note' }, `The dashed notes are ${other.name}, ${/^[aeiou]/i.test(cmp.name) ? 'an' : 'a'} ${cmp.name.toLowerCase()} from ${r}. ${otherTones.length ? `On one string ${other.name} is ${gap} fret${gap > 1 ? 's' : ''} ${cmp.semi < interval.semi ? 'below' : 'above'} ${target}.` : `It is the same note name as ${target}.`} Each play button plays the ${interval.name.toLowerCase()}, then the ${cmp.name.toLowerCase()}.`) : null,
        practice('intervals'),
        pianoBox('intervals', both, r, `Count the keys from ${r} up to ${target}, black keys too: ${interval.semi}. Each key is one semitone, the same as one fret.`),
        h('p', { class: 'small muted lib-note' }, `Turned upside down, ${/^[aeiou]/i.test(interval.name) ? 'an' : 'a'} ${interval.name.toLowerCase()} is ${inv ? (/^[aeiou]/i.test(inv.name) ? 'an ' : 'a ') + inv.name.toLowerCase() : 'a unison'}.`,
          OTHER_NAMES[interval.semi] ? ` With the upper note under another name, the same distance is ${OTHER_NAMES[interval.semi]}.` : null),
        songs.up || songs.down ? section('Songs that start with it', 'A song you know makes the sound easy to recall. Sing the start of it, then check with the buttons above.',
          h('dl', { class: 'facts' }, songs.up ? [h('dt', null, 'Going up'), h('dd', null, songs.up)] : null, songs.down ? [h('dt', null, 'Going down'), h('dd', null, songs.down)] : null)) : null,
        usualTuning() ? section('Shapes on the neck', 'Where the upper note sits when you start on one string. ' + (thirdGap() ? 'The B string is tuned a semitone lower than the pattern, so shapes that cross it move one fret up.'
          : 'Each string is a fourth above the string before it, so a shape is the same on all strings.'), intervalShapes(interval.semi)) : null
      ];
      return out;
    }
  };
  // The other names of a distance: the frets are the same, the letter of the upper note is another one.
  const OTHER_NAMES = { 1: 'an augmented unison (♯1)', 3: 'an augmented 2nd (♯2)', 4: 'a diminished 4th (♭4)', 6: 'an augmented 4th (♯4) or a diminished 5th (♭5)',
    8: 'an augmented 5th (♯5)', 9: 'a diminished 7th', 10: 'an augmented 6th (♯6)' };
  function intervalShapes(semi) {
    // The shapes are those of the standard tuning. third: the lower of the two strings that are a third apart (G and
    // B on a guitar), where a shape changes. A bass has no such strings, and one shape for each distance.
    const t = GT.standard(), rows = [], third = t.findIndex((m, i) => t[i + 1] - m === 4);
    const seen = new Set();
    for (let d = 0; d <= 3; d++) for (let s = 0; s + d < t.length; s++) {
      const offset = semi - (t[s + d] - t[s]);
      if (offset < -4 || offset > 5) continue;
      const crosses = third >= 0 && s <= third && s + d > third;
      const key = `${d}:${offset}`;
      if (seen.has(key)) continue;
      seen.add(key);
      const where = d === 0 ? 'Same string' : `${d} string${d > 1 ? 's' : ''} higher`;
      const move = offset === 0 ? 'same fret' : offset > 0 ? `${offset} fret${offset > 1 ? 's' : ''} up` : `${-offset} fret${offset < -1 ? 's' : ''} down`;
      rows.push(h('tr', null, h('td', null, where), h('td', null, move), third < 0 ? null : h('td', { class: 'muted' }, d === 0 ? '' : crosses ? 'when the shape crosses the B string' : 'when it does not cross the B string')));
    }
    return h('table', { class: 'table' }, h('thead', null, h('tr', null, h('th', null, 'Upper note'), h('th', null, 'Move'), third < 0 ? null : h('th', null, 'Applies'))), h('tbody', null, rows));
  }

  // ---------- scales for chords ----------
  // library/fit/<root>.<chord>_<root>.<chord>...[/position-N or /all]. The chords of a song or a progression, and
  // what to play over them: the pentatonic scale of the key first, in one position of the neck. The chords loop
  // under it, and the notes of the chord that sounds stay bright.
  const FIT_MAX = 12, FIT_TYPES = ['major', 'minor', '7', 'maj7', 'm7', 'sus4', 'dim', 'm7b5'];
  // The way to give chords, on Scales for chords and on Chord to chord: type or paste a line, or tap a root and a
  // type. o.set(list) takes the new list of chords, and o.clear() an empty one. o.key is the likely key of the
  // chords: its other chords are one tap away.
  // chordSaid: what the page says about the last line you typed. The page is drawn again after it, so the words wait here.
  let chordSaid = '';
  function chordInput(chords, o) {
    const full = chords.length >= o.max;
    const addAll = list => { if (chords.length + list.length > o.max) chordSaid = `${chordSaid} The page keeps the first ${o.max} chords.`.trim(); o.set(chords.concat(list).slice(0, o.max)); };
    // Type or paste a line of chords. The words that are no chord come back in a remark.
    const typed = h('input', { type: 'text', class: 'fit-typed', placeholder: o.placeholder || 'Type chords: Dm7 G7 Cmaj7', 'aria-label': 'Type or paste chords', autocomplete: 'off', autocapitalize: 'off', autocorrect: 'off', spellcheck: 'false', enterkeyhint: 'done', disabled: full });
    const said = h('p', { class: 'small muted fit-said', 'aria-live': 'polite' }, full ? `${chordSaid} ${o.max} chords is the most. Remove one to add another.`.trim() : chordSaid);
    chordSaid = '';
    const form = h('form', { class: 'fit-form', onsubmit: e => {
      e.preventDefault();
      const text = typed.value.trim(), { chords: got, unread } = T.parseChords(text);
      if (!text) return;
      if (!got.length) { said.textContent = `No chord read in "${text}". Write for example Am, F#m7 or Bb7.`; return; }
      chordSaid = [progressionNote(text), unread.length ? `Not read: ${unread.join(', ')}.` : ''].filter(Boolean).join(' ');
      addAll(got);
    } }, typed, h('button', { type: 'submit', class: 'btn btn-primary', disabled: full }, 'Add'),
      chords.length ? h('button', { type: 'button', class: 'btn btn-text', onclick: () => o.clear() }, 'Clear') : null);
    // Or tap: a root, then a type. A tap on a type adds the chord at once.
    const lastChord = chords[chords.length - 1];
    const armed = T.ROOTS.includes(lib.fitRoot) ? lib.fitRoot : lastChord ? lastChord.root : 'C';
    const typeChips = h('div', { class: 'types fit-types', role: 'group', 'aria-label': 'Add a chord on this root', style: `--n:${o.types.length}` }, o.types.map(id => h('button', { type: 'button', class: 'chip', disabled: full,
      'aria-label': `Add ${T.chordName(armed, T.chordById(id))}`, onclick: () => addAll([{ root: armed, chord: T.chordById(id) }]) }, setName(T.chordName(armed, T.chordById(id))))));
    const inKey = o.key && o.key.fits.length ? ctl(`In ${o.keyName(o.key)}`, h('div', { class: 'types fit-more', role: 'group', 'aria-label': `Add another chord of ${o.keyName(o.key)}` }, o.key.fits.map(f => h('button', { type: 'button', class: 'chip', disabled: full,
      onclick: () => addAll([{ root: rootForLink(f.root), chord: f.chord }]) }, h('small', null, f.roman), setName(f.name)))), 'ctl-wide') : null;
    return h('div', { class: 'fit-add' }, form, said,
      controls(rootPick(armed, r => { saveLib({ fitRoot: r }); rerender(); }), ctl('Chord', typeChips, 'ctl-wide ctl-plain'), inKey));
  }
  const fitView = {
    parse(p) {
      const chords = (p[0] || '').split('_').filter(Boolean).map(tok => {
        const [rs, id] = tok.split('.');
        const root = rootFromSlug(rs), chord = T.chordById(id);
        return root && chord ? { root, chord } : null;
      }).filter(Boolean).slice(0, FIT_MAX);
      // pos: a position of the scale, 0 for the whole neck, null for the position that the page picks.
      return { chords, pos: p[1] === 'all' ? 0 : /^position-\d$/.test(p[1] || '') ? Number(p[1].slice(9)) : null };
    },
    link: s => 'tools/fit' + (s.chords.length ? '/' + s.chords.map(c => `${rootSlug(c.root)}.${c.chord.id}`).join('_') + (s.pos ? '/position-' + s.pos : s.pos === 0 ? '/all' : '') : ''),
    title: () => FIT.title,
    render(state) {
      const { chords } = state;
      const go = (list, pos = state.pos) => GT.go(fitView.link({ chords: list, pos }), true);
      const name = c => T.chordName(c.root, c.chord);
      const pcsOfChord = c => c.chord.toneList.map(t => T.mod(T.pcOf(c.root) + t.semi));
      // The likely key gives each chord its numeral, and its other chords are one tap away.
      const keys = T.keyOf(chords), key = keys[0];
      const keyName = k => k.mode === 'blues' ? `${k.key} blues` : `${k.key} ${k.mode}`;
      const addBox = chordInput(chords, { max: FIT_MAX, types: FIT_TYPES, key, keyName, set: list => go(list), clear: () => go([], null) });
      // Even rows: up to four chords in a row.
      const list = h('div', { class: 'chips fit-chords', role: 'list', 'aria-label': 'Your chords', style: `--cols:${chords.length <= 4 ? chords.length : Math.ceil(chords.length / Math.ceil(chords.length / 4))}` }, chords.map((c, i) => h('span', { class: 'chip fit-chord', role: 'listitem' }, h('span', { class: 'fit-chord-name' }, key ? h('small', null, key.numerals[i]) : null, h('span', null, name(c))),
        h('button', { type: 'button', class: 'fit-remove', 'aria-label': `Remove ${name(c)}`, onclick: () => go(chords.filter((_, k) => k !== i)) }, '×'))));
      const examples = [
        ['ii–V–I in C', [['D', 'm7'], ['G', '7'], ['C', 'maj7']]],
        ['Am F C G', [['A', 'minor'], ['F', 'major'], ['C', 'major'], ['G', 'major']]],
        ['Blues in A', [['A', '7'], ['D', '7'], ['E', '7']]],
        ['Em C D', [['E', 'minor'], ['C', 'major'], ['D', 'major']]]
      ].map(([text, cs]) => h('a', { class: 'chip fit-example', href: '#/' + fitView.link({ chords: cs.map(([root, id]) => ({ root, chord: T.chordById(id) })) }) }, text));
      const out = [head(FIT.title, 'Type the chords of a song, or tap them. The page names the scale to play over them.')];
      if (!chords.length) return out.concat(addBox, h('div', null, h('p', { class: 'muted' }, 'No chords yet. Or start from an example:'), h('div', { class: 'chips fit-examples' }, examples)));
      // With chords, the answer comes first and the way to change the chords after it.
      out.push(list);
      const pcs = [...new Set(chords.flatMap(pcsOfChord))];
      // What to play: the pentatonic scale of the key, and the scale with all its notes. A blues takes the minor
      // pentatonic and the blues scale on its first chord.
      const blues = key.mode === 'blues', kr = rootForLink(key.key);
      const easy = T.scaleById(key.mode === 'major' ? 'major-pentatonic' : 'minor-pentatonic');
      const whole = T.scaleById(blues ? 'blues' : key.mode === 'major' ? 'major' : 'minor');
      const wholeTones = T.tonesOn(kr, whole), wholePcs = new Set(wholeTones.map(t => t.pc));
      const shown = lib.fitShow === 'whole' ? whole : easy, tones = T.tonesOn(kr, shown), shownPcs = new Set(tones.map(t => t.pc));
      // The notes of a chord that the scale of the key does not have, each with the note of the key that it takes
      // the place of: the same letter, as G♯ for G. One line for each chord.
      const changes = blues ? [] : chords.filter((c, i) => chords.findIndex(x => name(x) === name(c)) === i).map(c => {
        const odd = T.tonesOn(c.root, c.chord).filter(t => !wholePcs.has(t.pc));
        return odd.length ? { chord: name(c), notes: odd.map(t => { const from = wholeTones.find(w => w.name[0] === t.name[0]); return from ? `${t.name} in place of ${from.name}` : t.name; }) } : null;
      }).filter(Boolean);
      // The positions of the scale. Without a choice the page takes the best known box: box 1 of the minor
      // pentatonic, which is box 5 of the major pentatonic of the same notes. A box cut at the nut gives way to the next.
      const boxes = T.boxes(kr, shown, openStrings(), lastFret()).sort((a, b) => a.index - b.index);
      const first = boxes.find(p => p.index === (key.mode === 'major' ? 5 : 1) && !p.partial) || boxes.slice().sort((a, b) => a.low - b.low).find(p => !p.partial) || null;
      const pos = state.pos === 0 ? null : boxes.find(p => p.index === state.pos) || first;
      // "A natural minor", without "(Aeolian)". A blues scale needs the word "scale": "A blues" is a song.
      const scaleName = sc => `${kr} ${lowerName(sc.name).replace(/ \(.*\)$/, '')}`, wholeName = blues ? `the ${kr} blues scale` : scaleName(whole);
      const rel = key.mode === 'major' ? rootForLink(T.spell(kr, '6')) : null;
      const answer = h('div', { class: 'fit-answer' },
        h('p', { class: 'fit-play' }, 'Play ', h('b', null, scaleName(easy)), ' over all of it.'),
        h('p', null, blues ? `It is the usual choice over a blues. The ${kr} blues scale adds one note to it, the ♭5. The chords have notes that the scale does not have: bend up to them, or play them when their chord sounds.`
          : `Its five notes are in the key, and none of them clashes with a chord of the key. ${rel ? `It has the notes of ${rel} minor pentatonic, so you play the same boxes. ` : ''}For all seven notes, play ${wholeName}.`),
        changes.length ? h('div', { class: 'fit-changes' }, h('p', null, changes.length > 1 ? 'These chords are not in the key. Over each one, change a note:' : 'One chord is not in the key. Over it, change a note:'),
          h('ul', null, changes.map(c => h('li', null, h('b', null, c.chord), `: play ${c.notes.join(' and ')}.`)))) : null,
        h('p', { class: 'small muted' }, 'Key: ', h('b', null, keyName(key)), keys[1] && !blues && key.score - keys[1].score <= 2.5 ? ` (or ${keyName(keys[1])})` : null, '. ',
          blues ? 'Dominant chords on I, IV and V are the chords of a blues.' : VIEWS.keys ? h('a', { href: '#/' + keysView.link({ key: key.key, mode: key.mode }) }, 'See it on the circle of fifths') : null));
      // A capo can turn the chords into open shapes: the lowest fret, up to the 7th, where every chord is one.
      // Only a guitar at standard pitch with no capo has these shapes at these frets. Drop D is such a guitar. A bass
      // and a guitar that is tuned lower are not.
      const distinct = chords.filter((c, i) => chords.findIndex(x => name(x) === name(c)) === i);
      const openOnes = new Set(T.OPEN_CHORDS.map(o => `${T.pcOf(o.root)}:${o.chord}`));
      const openAt = n => distinct.filter(c => openOnes.has(`${T.mod(T.pcOf(c.root) - n)}:${c.chord.id}`)).length;
      const capoAt = T.standardShift(openStrings()) !== 0 || openAt(0) === distinct.length ? 0 : [1, 2, 3, 4, 5, 6, 7].find(n => openAt(n) === distinct.length) || 0;
      if (capoAt) answer.insertBefore(h('p', null, h('b', null, `Easier with a capo on fret ${capoAt}: `), `play the open shapes ${distinct.map(c => T.chordName(T.PC_PLAIN[T.mod(T.pcOf(c.root) - capoAt)], c.chord)).join(', ')}. The notes stay the same, so the scale stays too.`), answer.lastChild);
      const cap = caption();
      const neckSlot = h('div');
      // now: the chord that sounds in the loop.
      let now = null;
      const drawNeck = stay => {
        const inPos = pos ? new Set(pos.notes.map(n => `${n.string}:${n.fret}`)) : null, lit = now ? new Set(pcsOfChord(now)) : null;
        const within = (s, f) => !pos || (f >= pos.low && f <= pos.high);
        let markers = toneMarkers(tones, { named: true }).map(m => (inPos && !inPos.has(`${m.string}:${m.fret}`)) || (lit && !lit.has(T.mod(openStrings()[m.string] + m.fret))) ? Object.assign(m, { kind: 'ghost' }) : m);
        // The other notes of the full scale, as small faint dots around the pentatonic.
        if (shown === easy) markers = markers.concat(toneMarkers(wholeTones.filter(t => !shownPcs.has(t.pc)), { named: true, kind: 'ghost', small: true }));
        // The notes of the chord that sounds which the pentatonic does not have, in the frets of the position:
        // a note of the full scale is bright as the others, and a note from outside the key is dashed.
        if (now) markers = markers.filter(m => m.kind !== 'ghost' || !lit.has(T.mod(openStrings()[m.string] + m.fret)) || shownPcs.has(T.mod(openStrings()[m.string] + m.fret)) || !within(m.string, m.fret))
          .concat(toneMarkers(wholeTones.filter(t => lit.has(t.pc) && !shownPcs.has(t.pc)), { named: true, only: within }),
            toneMarkers(T.tonesOn(now.root, now.chord).filter(t => !wholePcs.has(t.pc)), { named: true, kind: 'compare', only: within }));
        neckSlot.replaceChildren(neck(markers, Object.assign({ stay, onPress: pressPlayer(cap, describeNote(wholeTones)), dimOutside: pos ? [pos.low, pos.high] : null, label: `${scaleName(shown)} under your chords` }, onlyPosition(pos))));
      };
      drawNeck();
      const follow = (item, i) => { now = i === null ? null : chords[i]; drawNeck(neckSlot.isConnected); };
      const loopId = `fit:${chords.map(name).join(' ')}`;
      const loop = backingList(loopId, [{ id: loopId, name: 'Your chords', chords: chords.map(c => ({ name: name(c), pcs: pcsOfChord(c) })) }], follow);
      const row = (href, title, text, tag) => h('a', { class: 'found', href: '#/' + href }, h('span', { class: 'found-text' }, h('b', null, title), text ? h('small', null, text) : null), tag ? h('span', { class: 'found-tag' }, tag) : null);
      // Scales with the same notes (A minor, C major, D Dorian …) share one card. The scale of the key leads its
      // card, and that card comes first.
      const groups = [];
      for (const f of T.scalesWith(pcs, T.pcOf(chords[0].root))) {
        const notes = f.scale.toneList.map(t => T.mod(T.pcOf(f.root) + t.semi)).sort((a, b) => a - b).join();
        const g = groups.find(x => x.notes === notes);
        if (g) g.all.push(f); else groups.push({ notes, all: [f] });
      }
      const isKey = f => f.scale.id === whole.id && T.pcOf(f.root) === T.pcOf(kr);
      groups.sort((a, b) => b.all.some(isKey) - a.all.some(isKey));
      for (const g of groups) g.all.sort((a, b) => isKey(b) - isKey(a));
      groups.splice(8);
      // No scale holds every note, as over a blues: the scales that miss the fewest, on the root of the key first.
      const near = groups.length ? [] : T.SCALES.filter(sc => sc.id !== 'chromatic').flatMap(scale => T.PC_PLAIN.map((root, rpc) => {
        const has = new Set(scale.toneList.map(t => T.mod(rpc + t.semi)));
        return { root, scale, miss: pcs.filter(pc => !has.has(pc)), onRoot: rpc === T.pcOf(kr) };
      })).sort((a, b) => a.miss.length - b.miss.length || (b.onRoot - a.onRoot) || T.SCALES.indexOf(a.scale) - T.SCALES.indexOf(b.scale)).slice(0, 6);
      out.push(answer,
        controls(
          ctl('Notes', GT.segmented('Notes on the neck', [['easy', 'Pentatonic'], ['whole', blues ? 'Blues scale' : 'Full scale']], shown === whole ? 'whole' : 'easy', v => { saveLib({ fitShow: v }); rerender(); }), 'ctl-plain'),
          boxes.length ? ctl('Position', GT.segmented('Position', [[0, 'All']].concat(boxes.map(p => [p.index, String(p.index)])), pos ? pos.index : 0, v => {
            go(chords, v);
            const next = boxes.find(p => p.index === v);
            if (next) showFrets(next.low, next.high);
          }), 'ctl-plain ctl-named') : null,
          fretsCtl(rerender)),
        neckSlot, cap,
        h('p', { class: 'small muted lib-note' }, `The neck shows ${scaleName(shown)}${pos ? `, position ${pos.index}, frets ${pos.low + capo()}–${pos.high + capo()}` : ''}.`,
          shown === easy ? ` The small faint dots are the other notes of ${wholeName}.` : null,
          ' While the loop plays, the notes of the chord that sounds stay bright, and a dashed note is a note of that chord from outside the key.'),
        section('Change the chords', null, addBox),
        section('Play along', 'Loop your chords, one bar each, and play the scale over them.', h('div', { class: 'row backing-row' }, tempoCtl()), loop),
        groups.length ? section('Scales that fit', `Each scale holds every note of ${chords.filter((c, i) => chords.findIndex(x => name(x) === name(c)) === i).map(name).join(', ')}. Scales with the same notes share a card.`,
          h('div', { class: 'found-list' }, groups.map(({ all: [f, ...others] }) => h('div', { class: 'found-group' },
            row(scalesView.link({ scale: f.scale, root: rootForLink(f.root) }), `${f.root} ${lowerName(f.scale.name)}`,
              f.exact ? 'The same notes, no more' : `${f.scale.toneList.length - pcs.length} more note${f.scale.toneList.length - pcs.length > 1 ? 's' : ''}`, isKey(f) ? 'The key' : null),
            others.length ? h('p', { class: 'found-also' }, 'Same notes: ', others.flatMap((o, i) => [i ? ', ' : null,
              h('a', { href: '#/' + scalesView.link({ scale: o.scale, root: rootForLink(o.root) }) }, `${o.root} ${lowerName(o.scale.name)}`)]).filter(Boolean)) : null))))
          : section('Near fits', 'No one scale holds every note of these chords. These miss the fewest.',
            h('div', { class: 'found-list' }, near.map(f => row(scalesView.link({ scale: f.scale, root: rootForLink(f.root) }), `${f.root} ${lowerName(f.scale.name)}`, `Misses ${f.miss.map(pc => T.PC_PLAIN[pc]).join(' ')}`, f.onRoot ? `On ${kr}` : null)))),
        // In a major or minor key, each chord gets the mode of the key on its root (F in A minor: F Lydian), so the
        // notes stay those of the key. A chord outside the key, and every chord of a blues, gets its usual scale.
        chords.length > 1 ? section('Over each chord', blues
          ? 'The usual scale over each chord on its own. Change scale with the chord, or keep the one scale from the top of the page.'
          : `For a player who changes scale with the chord. In ${keyName(key)}, each chord takes the mode of the key that starts on its root: the same notes as the key, around a new center. A chord outside the key takes its usual scale.`,
          h('div', { class: 'found-list' }, chords.filter((c, i) => chords.findIndex(x => name(x) === name(c)) === i).map(c => {
            const own = blues ? null : T.modeInKey(c.root, c.chord, key.key, key.mode);
            const id = T.CHORD_SCALE[c.chord.id], sc = own || (id && T.scaleById(id));
            return sc ? row(scalesView.link({ scale: sc, root: rootForLink(c.root) }), name(c), `${c.root} ${lowerName(sc.name)}`,
              blues || own ? null : 'Outside the key') : null;
          }))) : null,
        !VIEWS.changes ? null : section('Related', null, h('div', { class: 'chips' }, onBass ? h('a', { class: 'chip', href: '#/' + lineView.link({ chords: chords.slice(0, LINE_MAX) }) }, 'A bass line through these chords')
          : h('a', { class: 'chip', href: '#/' + changesView.link({ chords: chords.slice(0, CHANGE_MAX).map(c => ({ root: c.root, chord: triadOf(c.chord) })), set: '123' }) }, 'These chords as triads, chord to chord'))));
      return out;
    }
  };

  // ---------- tuner ----------
  // The microphone hears a string, and the page shows its note and how far it is from the string of your tuning.
  // The pitch comes from the autocorrelation of 4096 samples, about ten times a second. The tuner ignores the capo.
  // tuner is set from the tap on Start until Stop, also while the microphone starts.
  let tuner = null;
  // The microphone stops when the page is hidden: another tab, another app, or a locked phone.
  document.addEventListener('visibilitychange', () => { if (document.hidden && tuner && tuner.onHide) tuner.onHide(); });
  function stopTuner() {
    if (!tuner) return;
    tuner = null;
    A.stopListening();
  }
  // What went wrong when the microphone did not start, and what to do.
  const micError = e => {
    const why = e && e.name;
    return why === 'NotAllowedError' ? 'The microphone is blocked. Allow it for this site in the settings of your browser, then tap Start again.'
      : why === 'NotFoundError' ? 'This device has no microphone the browser can use.'
      : why === 'NotReadableError' ? 'Another app uses the microphone. Close it, then tap Start again.'
      : why === 'NoMicrophone' ? 'This browser gives no microphone to a page.'
      : `The microphone did not start${why ? ` (${why})` : ''}.`;
  };
  GT.micError = micError;
  // A choice of sound input, for a guitar plugged into a sound card. It shows only when the device has more than
  // one input. fill() reads the inputs: call it when the page listens. A new choice is saved, then restart() runs.
  function micPicker(restart) {
    const pick = h('select', { 'aria-label': 'Sound input' });
    const box = h('label', { class: 'mic-pick', hidden: true }, h('span', { class: 'small muted' }, 'Input'), pick);
    pick.addEventListener('change', () => { GT.saveSettings({ micId: pick.value }); restart(); });
    const fill = async () => {
      let list = [];
      try { list = await A.inputs(); } catch { /* no list: no choice */ }
      const now = (list.find(d => d.on) || list.find(d => d.id === settings.micId) || list[0] || {}).id;
      pick.replaceChildren(...list.map(d => h('option', { value: d.id, selected: d.id === now }, d.label)));
      box.hidden = list.length < 2;
    };
    return { el: box, fill };
  }
  GT.micPicker = micPicker;
  const tunerTargets = onBass ? {
    B1: { midi: 35, alternate: 36, guide: 'Play B1 on the A string at fret 2, then C2 at fret 3. At 48 BPM, attack on 1, release on 3, and keep each note clean.' },
    C2: { midi: 36, alternate: 35, guide: 'Play C2 on the A string at fret 3, or B1 at fret 2. At 48 BPM, attack on 1 and release on 3.' }
  } : {
    G4: { midi: 67, from: 65, hold: 60 / 46 / 2, release: 'Release to F4 on 3 without picking.', guide: 'At 46 BPM, pick F4 at B-string fret 6 on 1, reach G4 on 2 and hold to the “&” (about 0.65 s). Return to F4 on 3 without picking; mute on 4.' },
    C5: { midi: 72, from: 71, hold: 2 * 60 / 48, release: 'Mute on 4 before releasing to B4.', guide: 'At 48 BPM, pick B4 at high E fret 7 on 1, bend to C5 on 2 and hold through 3 (about 2.5 s). Mute on 4 before releasing.' }
  };
  const defaultTunerTarget = onBass ? 'B1' : 'G4';
  const tuneView = {
    parse: p => p[0] === 'target' && Object.hasOwn(tunerTargets, p[1]) ? { kind: 'target', target: p[1] }
      : { kind: p[0] === 'chromatic' ? 'chromatic' : 'open', target: defaultTunerTarget },
    link: s => 'tools/tune' + (s.kind === 'target' ? '/target/' + s.target : s.kind === 'chromatic' ? '/chromatic' : ''),
    title: () => TUNE.title,
    render({ kind, target }) {
      const strings = GT.tuning();
      const openMode = kind === 'open', lesson = kind === 'target' ? tunerTargets[target] : null;
      const hearing = GT.hearing();
      // Extend the detector's 1 kHz ceiling for bend lessons so C6 isn't heard as its subharmonic C5.
      const rateScale = lesson && !onBass ? 0.75 : 1;
      const name = m => `${T.PC_PLAIN[T.mod(m)]}${Math.floor(m / 12) - 1}`;
      const ordinal = s => FB.ordinal(GT.stringNumber(s));
      const targetLabel = m => `Lesson target · ${name(m)}`;
      const modeLabel = lesson ? targetLabel(lesson.midi) : openMode ? 'Open strings' : 'Chromatic';
      const listeningText = lesson ? `Listening. ${lesson.from ? `Start on ${name(lesson.from)} and bend to ${target}.` : 'Play B1 or C2 and let it ring.'}`
        : openMode ? 'Listening. Pluck one open string.' : 'Listening. Play any single note.';
      const mode = h('span', { class:'pitch-mode' });
      const note = h('b', { class:'tuner-name' });
      const reading = h('b', { class:'pitch-reading' });
      const freq = h('span', { class:'pitch-hz' });
      const detail = h('p', { class:'tuner-detail' });
      const needle = h('i', { class:'pitch-cursor', hidden:true });
      const gauge = h('div', { class:'pitch-scale', 'aria-hidden':'true' },
        h('div',{class:'pitch-ruler'}, Array.from({length:51},(_,i)=>h('i',{class:i%5===0?'long':''})),needle),
        h('div',{class:'pitch-labels'}, ['−50','−25','0','+25','+50'].map(v=>h('span',null,v))));
      function display(m, hz, label, cents) {
        mode.textContent = label;
        note.replaceChildren(m == null ? '···' : T.PC_PLAIN[T.mod(m)], m == null ? '' : h('sub',null,Math.floor(m/12)-1));
        reading.textContent = cents == null ? (m == null ? 'Listening' : 'Reference') : `${cents>0?'+':''}${cents} ct`;
        freq.textContent = hz ? `${hz.toFixed(1)} Hz` : '— Hz';
        needle.hidden = cents == null;
        needle.style.left = `${50 + Math.max(-50,Math.min(50,cents || 0))}%`;
      }
      function reference(s) {
        display(strings[s],GT.a4()*2**((strings[s]-69)/12),`String ${GT.stringNumber(s)}`);
        chips.querySelectorAll('button').forEach((btn,i)=>btn.classList.toggle('is-ref',i===s));
      }
      const targetReference = m => display(m, GT.a4()*2**((m-69)/12), targetLabel(m));
      // A screen reader hears a message, a new string or a change in tune, not every reading.
      const live = h('p', { class: 'visually-hidden', 'aria-live': 'polite' });
      const level = h('i'), meter = h('div', { class: 'tuner-level', title: 'What the microphone hears' }, level);
      // The strings of your tuning. The string you play lights up, and a tuned string gets a check mark.
      // A tap plays the note of a string, to tune by ear.
      const chips = h('div', { class: 'tuner-strings', role: 'group', 'aria-label': 'Strings of your tuning. Tap one to hear it.', style: `--strings:${strings.length}` },
        openMode ? strings.map((m, s) => h('button', { type: 'button', class: 'tuner-string', dataset: { s }, 'aria-label': `${ordinal(s)} string, ${name(m)}. Play it.`, onclick: () => {
            if (tuner) start.click();
            A.silence(); A.note(m, 0, 2.5); reference(s);
            say(`Reference · ${name(m)}. Match the open string by ear.`);
          } },
          h('small', null, String(GT.stringNumber(s))), h('b', null, T.PC_PLAIN[T.mod(m)]), h('span', { class: 'tuner-check', 'aria-hidden': 'true' }, '✓'))) : null);
      // Another input restarts the listening with the same reader.
      let frameNow = null;
      const input = micPicker(async () => {
        const me = tuner;
        if (!me || !frameNow) return;
        try { if (await A.listen(frameNow, hearing.samples) && tuner === me) { say(listeningText); input.fill(); } }
        catch (e) { if (tuner === me) start.click(); say(micError(e)); }
      });
      // What the tuner shows, and what you tap. They sit side by side on a wide screen and on a phone held sideways.
      const references = lesson ? h('div', { class: 'row' }, [lesson.midi, lesson.from || lesson.alternate].map(m =>
        h('button', { type: 'button', class: 'btn', onclick: () => {
          if (tuner) start.click();
          A.silence(); A.note(m, 0, 2.5);
          display(m, GT.a4()*2**((m-69)/12), modeLabel);
          say(`Reference · ${name(m)}.`);
        } }, `Play ${name(m)}`))) : null;
      const act = h('div', { class: 'tuner-act' }, input.el,
        h('div',{class:'pitch-caption'},openMode || lesson ? 'Play a reference' : null,h('a',{href:'#/settings'},'Tuning settings')),
        openMode ? chips : references, lesson ? h('p', { class: 'small muted', style: 'margin:0' }, lesson.guide) : null);
      const box = h('div', { class: 'tuner' }, h('div', { class: 'tuner-read' },
        h('div',{class:'pitch-caption'},mode,`A4 · ${GT.a4()} Hz`),
        h('div',{class:'pitch-face'},note,h('div',null,reading,freq)), gauge, detail, live, meter), act);
      let spoken = '';
      const tell = (key, text) => { if (key !== spoken) { spoken = key; live.textContent = text; } };
      const say = (text, key = text) => { detail.textContent = text; tell(key, text); };
      const idle = () => { if (openMode) reference(0); else if (lesson) targetReference(lesson.midi); else display(null, null, modeLabel); };
      const reset = () => {
        box.classList.remove('is-on','is-in','is-near'); level.style.width='0%'; input.el.hidden=true;
        chips.querySelectorAll('button').forEach(b=>b.classList.remove('is-heard','is-ref'));
        idle();
      };
      idle(); detail.textContent = openMode ? 'Start the mic or tap a string.' : lesson ? 'Start the mic to check your pitch within ±10 cents.' : 'Start the mic to check any note.';
      const start = h('button', { type: 'button', class: 'btn btn-primary tuner-start', onclick: async () => {
        if (tuner) { stopTuner(); start.textContent = 'Start the tuner'; start.classList.add('btn-primary'); reset(); say('The tuner is off.'); return; }
        A.silence();
        const me = tuner = {};
        chips.querySelectorAll('button').forEach(b=>b.classList.remove('is-ref','is-tuned'));
        display(null, null, modeLabel);
        me.onHide = () => { start.click(); say('The tuner stopped when you left the page. Tap Start to go on.'); };
        start.textContent = 'Stop';
        start.classList.remove('btn-primary');
        say('Waiting for the microphone…');
        const last = [];
        let quiet = 0, silent = 0, inTune = 0, previous = -1, room = Infinity;
        let holdStart = null, lastTargetFrame = null, held = 0, reached = false, returned = false;
        const frame = (buf, rate) => {
          if (tuner !== me) return;
          if (!buf) { start.click(); say('The sound of the page is paused. Tap Stop, then Start.'); return; }
          const { rms, peak } = A.levelOf(buf);
          // The bar grows fast at first, so a quiet guitar shows too.
          level.style.width = `${Math.min(100, Math.round(Math.sqrt(rms / 0.08) * 100))}%`;
          // About five seconds of nothing at all: the microphone gives the page no sound.
          silent = peak === 0 ? silent + 1 : 0;
          if (silent === 55) say('The microphone gives no sound. Tap Stop, then Start. If it stays silent, reload the page.');
          // The level of the room: the quietest frame so far, which rises slowly. A quiet sound is a string only when
          // it stands well above the room: an electric guitar that is not plugged in does, a hum of the room does not.
          // The level never goes under the noise of a microphone: a frame of zeros at the start would hold it at zero.
          room = Math.max(0.0005, Math.min(room * 1.005, rms));
          const pitchHz = rms >= 0.008 || rms > room * 2 ? T.pitchOf(buf, rate * rateScale, hearing.lowest * rateScale) : null;
          const f = pitchHz && pitchHz / rateScale;
          if (!f) {
            quiet++; inTune=0;
            holdStart = null;
            if (lesson && quiet === 1) box.classList.remove('is-in', 'is-near');
            if (quiet === 13) {
              display(null, null, modeLabel);
              if (!returned) say(lesson?.from && reached ? `Held ${held.toFixed(2)} s. ${lesson.release}` : listeningText);
              reached = returned = false;
              held = 0;
            }
            if (quiet === 30 && peak > 0) say('No clear note. Play one string and let it ring, or hold the phone nearer.');
            if (quiet > 12) { box.classList.remove('is-in', 'is-near'); chips.querySelectorAll('.tuner-string').forEach(b => b.classList.remove('is-heard')); last.length = 0; inTune = 0; }
            return;
          }
          quiet = 0;
          if (lesson) {
            // Compare registered pitches, not pitch classes. Use the current frame to time the hold and release.
            const pitch = 69 + 12 * Math.log2(f / GT.a4()), heard = Math.round(pitch);
            const goal = lesson.alternate != null && T.mod(heard) !== T.mod(lesson.midi) &&
              (T.mod(heard) === T.mod(lesson.alternate) || Math.abs(pitch - lesson.alternate) < Math.abs(pitch - lesson.midi)) ? lesson.alternate : lesson.midi;
            // Display tenths of a cent; the pitch detector can read an exact boundary a tiny fraction off.
            const cents = Math.round((pitch - goal) * 1000) / 10;
            const good = Math.abs(cents) <= 10;
            const wrongOctave = heard !== goal && T.mod(heard) === T.mod(goal);
            display(heard, f, targetLabel(goal), cents);
            box.classList.toggle('is-in', good);
            box.classList.toggle('is-near', !good && Math.abs(cents) <= 15);
            if (good && lesson.from) {
              const now = performance.now();
              if (holdStart === null || now - lastTargetFrame > 300) {
                holdStart = now; reached = true; returned = false;
              }
              lastTargetFrame = now;
              held = (now - holdStart) / 1000;
              const ready = held >= lesson.hold;
              say(`In range · Held ${held.toFixed(2)} s. ${ready ? lesson.release : `Hold ${target} steady.`}`, ready ? 'release' : 'hold');
            } else {
              holdStart = null;
              if (wrongOctave) {
                say(`Wrong octave · Heard ${name(heard)}, aim for ${name(goal)}.`);
              } else if (lesson.from && reached && target === 'G4' && Math.abs(Math.round((pitch - lesson.from) * 1000) / 10) <= 10) {
                returned = true;
                say(`Returned to F4 · G4 held ${held.toFixed(2)} s. ${held < lesson.hold ? 'Hold longer next time.' : 'Mute on 4.'}`, 'returned');
              } else {
                say(good ? `In range · ${name(goal)} within ±10 cents.` : `${name(goal)} target · ${cents < 0 ? 'Too low' : 'Too high'}.${lesson.from && reached && held >= lesson.hold ? ` ${lesson.release}` : ''}`,
                  `${goal}:${good ? 'in' : cents < 0 ? 'low' : 'high'}`);
              }
            }
            return;
          }
          last.push(f); if (last.length > 5) last.shift();
          const hz = last.slice().sort((a, b) => a - b)[last.length >> 1];
          const exact = 69 + 12 * Math.log2(hz / GT.a4()), midi = Math.round(exact);
          if (!openMode) {
            const cents = Math.round((exact - midi) * 100), good = Math.abs(cents) <= 5;
            display(midi, hz, modeLabel, cents);
            box.classList.toggle('is-in', good);
            box.classList.toggle('is-near', !good && Math.abs(cents) <= 15);
            say(`${name(midi)} · ${good ? 'In tune' : cents < 0 ? 'Flat' : 'Sharp'}.`, `${midi}:${good ? 'in' : cents < 0 ? 'low' : 'high'}`);
            return;
          }
          // The nearest string of your tuning. Near a string, the needle shows how far you are from it.
          // Far from every string, it shows the nearest note, for a fretted note or another tuning.
          const s = strings.reduce((k, m, i) => Math.abs(exact - m) < Math.abs(exact - strings[k]) ? i : k, 0);
          const off = Math.round((exact - strings[s]) * 100), near = Math.abs(off) <= 300;
          const cents = near ? off : Math.round((exact - midi) * 100);
          display(near ? strings[s] : midi, hz, near ? `String ${GT.stringNumber(s)}` : 'Chromatic', cents);
          if (previous !== s) inTune = 0;
          previous = s;
          const good = Math.abs(cents) <= 5;
          box.classList.toggle('is-in', good);
          box.classList.toggle('is-near', !good && Math.abs(cents) <= 15);
          inTune = good && near ? inTune + 1 : 0;
          if (inTune === 8) { chips.querySelector(`[data-s="${s}"]`).classList.add('is-tuned'); }
          chips.querySelectorAll('.tuner-string').forEach(b => b.classList.toggle('is-heard', near && Number(b.dataset.s) === s));
          say(near ? `${ordinal(s)} string · ${good ? 'In tune' : off < 0 ? 'Flat · Tune up ↑' : 'Sharp · Tune down ↓'}`
            : `${name(midi)}, ${Math.abs(cents) <= 5 ? 'in tune' : `${Math.abs(cents)} cents ${cents < 0 ? 'low' : 'high'}`}. No string of your tuning is near.`,
            near ? `${s}:${good ? 'in' : off < 0 ? 'low' : 'high'}` : `${midi}:${Math.abs(cents) <= 5}`);
        };
        try {
          frameNow = frame;
          const listening = await A.listen(frame, hearing.samples);
          if (tuner !== me) return;
          if (!listening) { start.click(); say('Microphone unavailable.' + (openMode ? ' Tap a string to tune by ear.' : '')); return; }
          box.classList.add('is-on');
          input.fill();
          say(listeningText);
        } catch (e) {
          if (tuner !== me) return;
          tuner = null; reset();
          start.textContent = 'Start the tuner';
          start.classList.add('btn-primary');
          say(micError(e) + (openMode ? ' Tap a string to tune by ear.' : ''));
        }
      } }, 'Start the tuner');
      act.append(start);
      return [
        head(TUNE.title),
        h('div', { class: 'row' }, GT.segmented('Tuner mode', [['open', 'Open strings'], ['chromatic', 'Chromatic'], ['target', 'Lesson target']], kind,
          value => GT.go(tuneView.link({ kind: value, target }), true)),
          lesson && !onBass ? GT.segmented('Bend lesson', [['G4', 'G4 whole step'], ['C5', 'C5 half step']], target,
            value => GT.go(tuneView.link({ kind, target: value }), true)) : null),
        box, h('details',{class:'pitch-help'},h('summary',null,'How to tune · Mic & privacy'),
          h('p',null, openMode ? 'Remove your capo. Play one open string and mute the others. Check the string number before making small adjustments. The scale shows ±50 cents; the number shows the full difference. Hold within ±5 cents for a check mark.'
            : lesson ? 'The note shows what the microphone hears. Cents are measured from the named lesson target in its exact octave. Use the lesson count or a metronome for beat timing.'
              : 'Play one note at a time. The display shows the nearest note and its octave, without comparing it to your open strings.'),
          h('p',null,'Tapping a reference stops the microphone. Listening stays on this device. Choose Input to switch between available microphones.'))
      ];
    }
  };

  // ---------- triads ----------
  const TRIAD_QUALITIES = ['major', 'minor', 'dim', 'aug'];
  const triadsView = {
    parse(p) {
      const inv = /^inversion-[0-2]$/.test(p[3] || '') ? Number(p[3].slice(10)) : null;
      return { quality: TRIAD_QUALITIES.includes(p[0]) ? p[0] : 'major', root: rootFromSlug(p[1]) || 'C', set: T.triadSets(GT.tuning()).some(s => s.id === p[2]) ? p[2] : '123', inv };
    },
    // inv: one inversion picked from the cards. Its shapes stay bright on the neck, the others go faint.
    link: s => `library/triads/${s.quality}/${rootSlug(s.root)}/${s.set}${s.inv !== null && s.inv !== undefined ? '/inversion-' + s.inv : ''}`,
    title: s => `${T.chordName(s.root, T.chordById(s.quality))} triads`,
    render(state) {
      const chord = T.chordById(state.quality), r = state.root;
      const tones = T.tonesOn(r, chord);
      const set = T.triadSets(GT.tuning()).find(s => s.id === state.set);
      const voicings = T.triadVoicings(r, state.quality, state.set, openStrings(), lastFret());
      const cap = caption();
      const onSet = (s) => set.strings.includes(s);
      // A line joins the three notes of each shape. A shape that runs past the last fret keeps the part you see.
      const picked = state.inv;
      const all = T.triadVoicings(r, state.quality, state.set, openStrings(), lastFret() + 4).flat();
      const links = all.map(v => ({ points: v.frets.map((f, i) => ({ string: v.strings[i], fret: f })).filter(p => p.fret <= lastFret()), cls: 'is-shape' + (picked !== null && v.inversion !== picked ? ' is-off' : '') }));
      // The places of the picked inversion, to keep them bright.
      const lit = new Set(picked === null ? [] : all.filter(v => v.inversion === picked).flatMap(v => v.frets.map((f, i) => `${v.strings[i]}:${f}`)));
      // The other notes of the scale around the triad, faint, on the same three strings: the notes for a melody between the shapes.
      const scale = T.scaleById(T.CHORD_SCALE[state.quality]), scaleTones = T.tonesOn(r, scale);
      const around = lib.triadNotes ? toneMarkers(scaleTones.filter(t => !tones.some(x => x.pc === t.pc)), { only: s => onSet(s), kind: 'ghost' }) : [];
      // Major and minor triads also sit inside the five CAGED shapes of their chord.
      const cagedOk = !!T.CAGED[state.quality] && cagedTuning();
      const caged = cagedOk && lib.triadCaged;
      const out = [
        head(triadsView.title(state), `${tones.map(t => t.name).join(' ')} on ${set.name.replace('Strings', 'strings')}`, playButton('Play', () => onBass ? A.notes(tones.map(t => 28 + T.mod(T.pcOf(r) - 28) + t.semi), 'up', 0.3, 0.7) : A.notes(chordMidis(r, chord), 'strum')), true),
        controls(
          rootCtl(state, triadsView),
          labelsCtl(rerender),
          // The same chips as the chord types on the Chords page.
          ctl('Quality', typePick('Quality', TRIAD_QUALITIES.map(q => [q, setName(T.chordName(r, T.chordById(q)))]), [], state.quality, v => GT.go(triadsView.link(Object.assign({}, state, { quality: v })), true)), 'ctl-wide ctl-plain'),
          ctl('Strings', GT.segmented('String set', T.triadSets(GT.tuning()).map((s, i) => [s.id, [i ? null : h('span', { class: 'seg-word' }, 'Strings '), s.id.split('').reverse().join('–')]]), state.set, v => GT.go(triadsView.link(Object.assign({}, state, { set: v })), true)), 'ctl-plain'),
          fretsCtl(rerender)),
        neck(toneMarkers(tones, { only: s => onSet(s) }).map(m => picked !== null && !lit.has(`${m.string}:${m.fret}`) ? Object.assign(m, { dim: true }) : m).concat(around), { links, regions: caged ? cagedBehind(r, state.quality) : null,
          tools: [layerChip('triadNotes', 'Scale notes', 'Scale notes', `Show the other notes of ${r} ${lowerName(scale.name)}`),
            cagedOk ? layerChip('triadCaged', 'CAGED', 'CAGED shapes', `Show the five CAGED shapes of ${T.chordName(r, chord)}`) : null],
          onPress: pressPlayer(cap, describeNote(lib.triadNotes ? scaleTones : tones)), label: `${triadsView.title(state)} on ${set.name}` }),
        cap,
        toneRow(tones, t => h('div', { class: 'tone is-still' }, toneInside(t))),
        h('p', { class: 'small muted lib-note' }, 'A line joins the three notes of one shape. ', lib.triadNotes ? `The faint notes are the other notes of ${r} ${lowerName(scale.name)} on the same strings. ` : null,
          caged ? `The faint outlines are the CAGED shapes of ${T.chordName(r, chord)}. ${set.strings[0] < GT.extraStrings() ? `No CAGED shape uses the ${stringOrdinal(0)} string, so a triad on these strings is not part of one.` : state.set === '456' ? 'Only the E and G shapes use the 6th string, so on these strings a triad is part of one of those two.' : 'Each triad is part of one of them.'}` : null),
        practice('triads'),
        section('Inversions', 'The same three notes with a different note in the bass. Tap a card to see its shapes on the neck and hear it. Up the neck the order repeats: root position, first inversion, second inversion.'
          + (onBass ? ` On a bass you play the three notes one after the other, and the inversion says which one is the lowest. A chord written with a slash names that note: for ${T.chordName(r, chord)}/${tones[1].name} the bass plays ${tones[1].name}, the first inversion.` : ''),
          h('div', { class: 'cards' }, voicings.map((list, inversion) => {
            const v = list[0];
            if (!v) return null;
            const markers = v.frets.map((f, i) => {
              const t = tones.find(x => x.pc === T.mod(openStrings()[v.strings[i]] + f));
              return { string: v.strings[i], fret: f, label: lib.labels === 'degrees' ? t.label : t.name, kind: FB.degreeKind(t.label) };
            });
            const midis = v.frets.map((f, i) => openStrings()[v.strings[i]] + f);
            const low = Math.min(...v.frets), high = Math.max(...v.frets);
            // A card shows its inversion on the neck and plays it. A second tap shows every inversion again.
            return h('button', { type: 'button', class: 'card', 'aria-pressed': String(picked === inversion), onclick: () => {
              GT.go(triadsView.link(Object.assign({}, state, { inv: picked === inversion ? null : inversion })), true);
              // A bass plays the three notes one after the other.
              FB.sound(mainNeck, v.frets.map((f, i) => ({ string: v.strings[i], fret: f, midi: midis[i] })), ...(onBass ? ['up', 0.3, 0.7] : []));
            } },
              h('h3', null, T.INVERSIONS[inversion]), h('p', null, `${v.tones[0]} in the bass, frets ${low + capo()}–${high + capo()}`),
              miniNeck(markers, low, high, `${T.INVERSIONS[inversion]}`, null, { links: [{ points: markers.map(m => ({ string: m.string, fret: m.fret })), cls: 'is-shape' }] }));
          }))),
        section('Related', null, h('div', { class: 'chips' },
          VIEWS.chords ? h('a', { class: 'chip', href: '#/' + chordsView.link({ chord, root: r }) }, `All ${T.chordName(r, chord)} chord shapes`) : null,
          h('a', { class: 'chip', href: '#/' + arpeggiosView.link({ chord, root: r }) }, onBass ? `${T.chordName(r, chord)} chord tones` : `${T.chordName(r, chord)} arpeggio in five positions`)))
      ];
      return out;
    }
  };

  // ---------- arpeggios ----------
  // On bass, the slash form gets its own view with no root-first positions or playback.
  function bassSlash({ root: r, chord, bass }) {
    const name = T.chordName(r, chord), title = `${name}/${bass}`, bassPc = T.pcOf(bass);
    const tones = T.tonesOn(r, chord), member = tones.find(t => t.pc === bassPc);
    const bassTone = { pc: bassPc, name: bass, label: member ? `${member.label} · Bass` : 'Bass' };
    if (member) bassTone.kind = kindOf(member);
    const upper = tones.filter(t => t.pc !== bassPc), shown = [bassTone, ...upper];
    const bassKind = !member ? 'Non-chord bass' : ({ 1: 'Root position', 3: 'First inversion', 5: 'Second inversion', 7: 'Third inversion' })[member.num] || 'Chord-tone inversion';
    const sub = `${bassKind} · ${bass} is the lowest note${member ? ' and is a chord tone.' : `, but is not a note of ${name}.`}`;
    const tuning = openStrings(), low = Math.min(...tuning), bassMidi = low + T.mod(bassPc - low);
    const notes = [bassMidi, ...upper.map(t => bassMidi + T.mod(t.pc - bassPc) + (t.semi >= 12 ? 12 : 0)).sort((a, b) => a - b)];
    const cap = caption(), markers = toneMarkers(shown).map(m => T.mod(tuning[m.string] + m.fret) === bassPc
      ? Object.assign(m, { label: bass, kind: bassTone.kind || 'other', ring: true, title: `${bass}, requested bass note` }) : m);
    return [
      head(title, sub, playButton('Play', () => A.notes(notes, 'strum', 0.3, 1.2), true), true),
      controls(rootCtl({ root: r, chord, bass }, arpeggiosView), labelsCtl(rerender), fretsCtl(rerender)),
      neck(markers, { onPress: pressPlayer(cap, describeNote(shown)), label: `${title} on the neck; ${bass} is the bass note` }),
      cap, toneRow(shown, t => h('div', { class: 'tone is-still' }, toneInside(t)), 'Bass note and chord tones'),
      h('p', { class: 'small muted lib-note' }, `The ring marks ${bass} on the neck. Play it underneath the chord, not above the other notes.`),
      h('a', { class: 'chip', href: '#/' + arpeggiosView.link({ root: r, chord }) }, `${name} chord tones without a slash bass`)
    ];
  }
  // library/arpeggios/<chord>/<root>[/position-N|/over-<bass>].
  const arpeggiosView = {
    parse(p) {
      const bass = onBass && p[2]?.startsWith('over-') ? rootFromSlug(p[2].slice(5)) : null;
      return { chord: T.chordById(p[0]) || T.chordById('major'), root: rootFromSlug(p[1]) || 'C', bass, pos: /^position-\d$/.test(p[2] || '') ? Number(p[2].slice(9)) : null };
    },
    link: s => `library/arpeggios/${s.chord.id}/${rootSlug(s.root)}${onBass && s.bass ? '/over-' + rootSlug(s.bass) : s.pos ? '/position-' + s.pos : ''}`,
    title: s => T.chordName(s.root, s.chord) + (s.bass ? '/' + s.bass : onBass ? ' chord tones' : ' arpeggio'),
    render(state) {
      if (state.bass) return bassSlash(state);
      const { chord, root: r } = state;
      const tones = T.tonesOn(r, chord), name = T.chordName(r, chord), title = arpeggiosView.title(state);
      // The bass site calls this page Chord tones and has three kinds of shapes. Root, fifth, octave: the three notes
      // that most bass lines start from. One octave: every note of the chord from the root to its octave. Both come
      // with the finger on the root that you chose. Boxes: the five positions of the guitar site.
      const toneKind = !onBass ? 'boxes' : ['skeleton', 'octave', 'boxes'].includes(lib.toneShapes) ? lib.toneShapes : 'skeleton';
      const fifth = chord.toneList.find(t => t.label.endsWith('5') && t.semi < 12);
      const boxes = toneKind === 'boxes' ? T.arpeggioBoxes(r, chord.id, openStrings(), lastFret()).sort((a, b) => a.index - b.index)
        : octavePositions(r, toneKind === 'skeleton' ? chord.toneList.filter(t => t.semi === 0 || t === fifth) : chord.toneList);
      const pos = boxes.find(p => p.index === state.pos) || null;
      const cap = caption();
      const upOf = p => p.notes.slice().sort((a, b) => a.midi - b.midi);
      const upDown = p => { const up = upOf(p); return up.concat(up.slice(0, -1).reverse()); };
      // The fingers of the chosen position. A position cut at the nut or the last fret has none.
      const fingers = pos && lib.arpFingers && !pos.partial ? pos.fingers || T.scaleFingers(pos.notes) : null;
      const inPos = new Set(pos ? pos.notes.map(n => `${n.string}:${n.fret}`) : []);
      let markers = toneMarkers(tones).map(m => !pos ? m : !inPos.has(`${m.string}:${m.fret}`) ? Object.assign(m, { kind: 'ghost' })
        : fingers ? Object.assign(m, { label: String(fingers.get(`${m.string}:${m.fret}`) || '') }) : m);
      // The bass site rings the guide tones: the third and the seventh, the two notes that tell one chord from the next.
      const guides = onBass ? new Set(tones.filter(t => /[37]$/.test(t.label)).map(t => t.pc)) : new Set();
      if (guides.size) markers = markers.map(m => guides.has(T.mod(openStrings()[m.string] + m.fret)) ? Object.assign(m, { ring: true }) : m);
      // The other notes of the usual scale over the chord, as small faint dots: the notes between the notes of the arpeggio.
      const scale = T.CHORD_SCALE[chord.id] ? T.scaleById(T.CHORD_SCALE[chord.id]) : null;
      const others = scale ? T.tonesOn(r, scale).filter(t => !tones.some(x => x.pc === t.pc)) : [];
      const withScale = scale && lib.chordNotes;
      if (withScale) markers = markers.concat(toneMarkers(others, { kind: 'ghost', small: true }));
      // With a position on the neck, each note lights as it sounds.
      const play = () => {
        if (pos) return FB.sound(mainNeck, upDown(pos), 'up', 0.24, 0.4);
        const up = chordMidis(r, chord);
        if (chord.toneList.every(t => t.semi < 12)) up.push(up[0] + 12);
        A.notes(up.concat(up.slice(0, -1).reverse()), 'up', 0.28, 0.5);
      };
      const go = patch => GT.go(arpeggiosView.link(Object.assign({}, state, patch)), true);
      const groups = T.CHORD_GROUPS.map(g => ({ name: g.name, items: g.items.map(i => [i.id, `${i.name} (${r}${i.symbol})`]) }));
      const where = p => p.low === 0 ? (capo() ? `From the capo to fret ${p.high + capo()}` : `Open strings to fret ${p.high}`) : `Frets ${p.low + capo()}–${p.high + capo()}`;
      // The CAGED shape of the major or minor chord that a position lies around.
      const arpChord = T.chordName(r, T.chordById(chord.toneList.some(t => t.label === '3') ? 'major' : 'minor'));
      const arpShape = p => chord.toneList.some(t => t.label === '3' || t.label === '♭3') ? shapeOfPosition(p.index) : null;
      const loop = `arpeggios:${r}:${chord.id}`;
      const related = VIEWS.chords ? [h('a', { class: 'chip', href: '#/' + chordsView.link({ chord, root: r }) }, `All ${name} chord shapes`)] : [];
      if (VIEWS.triads && TRIAD_QUALITIES.includes(chord.id)) related.push(h('a', { class: 'chip', href: '#/' + triadsView.link({ quality: chord.id, root: r, set: '123' }) }, `${name} triads on three strings`));
      if (scale) related.push(h('a', { class: 'chip', href: '#/' + scalesView.link({ scale, root: r }) }, `${r} ${lowerName(scale.name)}, the usual scale over ${name}`));
      related.push(h('a', { class: 'chip', href: '#/' + fitView.link({ chords: [{ root: r, chord }] }) }, `Scales that fit ${name}`));
      return [
        head(title, `${tones.map(t => t.name).join(' ')}: the notes of ${name}, one at a time`, onBass ? [playButton('Play', play), playButton('Chord', () => A.notes(chordMidis(r, chord), 'strum'))] : playButton('Play', play), 'name'),
        controls(
          rootCtl(state, arpeggiosView),
          labelsCtl(rerender),
          ctl('Chord', typePick('Chord', CHORD_QUICK.map(id => [id, setName(T.chordName(r, T.chordById(id)))]), groups, chord.id, v => go({ chord: T.chordById(v) })), 'ctl-wide ctl-plain'),
          onBass ? ctl('Shapes', GT.segmented('Shapes', [['skeleton', 'Root, fifth, octave'], ['octave', 'One octave'], ['boxes', 'Boxes']], toneKind, v => { saveLib({ toneShapes: v }); go({ pos: null }); }), 'ctl-plain') : null,
          toneKind !== 'boxes' ? ctl('Root finger', GT.segmented('The finger on the root', [[1, 'Index'], [2, 'Middle'], [4, 'Little']], octaveFinger(), v => { saveLib({ octaveFinger: v }); go({ pos: null }); }), 'ctl-plain') : null,
          boxes.length ? ctl('Position', GT.segmented('Position', [[0, 'All']].concat(boxes.map(p => [p.index, String(p.index)])), pos ? pos.index : 0, v => {
            go({ pos: v || null });
            const next = boxes.find(p => p.index === v);
            if (next) showFrets(next.low, next.high);
          }), 'ctl-plain ctl-named') : null,
          fretsCtl(rerender)),
        neck(markers, Object.assign({ onPress: pressPlayer(cap, describeNote(withScale ? tones.concat(others) : tones)), dimOutside: pos ? [pos.low, pos.high] : null, label: `${title} on the neck`,
          tools: [scale ? layerChip('chordNotes', 'Scale notes', 'Scale notes', `Show the other notes of ${r} ${lowerName(scale.name)}`) : null,
            pos ? layerChip('arpFingers', 'Fingers', 'Finger numbers', 'Show which finger plays each note of the position') : null] }, onlyPosition(pos))),
        cap,
        toneRow(tones, t => h('div', { class: 'tone is-still' }, toneInside(t))),
        h('p', { class: 'small muted lib-note' },
          !pos ? `Every place of the notes of ${name}. Pick a position to play them in one place of the neck, 4 or 5 frets wide, and to practice it at a tempo, with tab.`
            : toneKind === 'skeleton' ? `The root, ${fifth ? `the fifth (${tones.find(t => t.label === fifth.label).name})` : 'no fifth'} and the octave of ${name}, with the ${FINGER_NAMES[pos.finger]} finger on the root at fret ${pos.fret + capo()} of the ${GT.stringNames()[pos.string]} string. The octave is two strings up and two frets up from every root. The fifth is also on the same fret one string down, under the root.`
            : toneKind === 'octave' ? `Every note of ${name} from the root to its octave, with the ${FINGER_NAMES[pos.finger]} finger on the root at fret ${pos.fret + capo()} of the ${GT.stringNames()[pos.string]} string. The shape is the same on every root.`
            : pos.partial ? `Position ${pos.index} does not fit the frets shown, so it stops at the ${pos.low === 0 ? (capo() ? 'capo' : 'nut') : 'last fret'}.`
            : `Position ${pos.index}, frets ${pos.low + capo()}–${pos.high + capo()}${arpShape(pos) ? `, around the ${arpShape(pos)} shape of ${arpChord}` : ''}: each note of ${name} once, from the lowest string to the highest. The faint notes are the same chord in other places.`,
          pos && lib.arpFingers ? (fingers ? ' The numbers are fingers: 1 is the index finger and 4 the little finger. One finger on two strings at the same fret rolls from one string to the next.' : ' This position has no sure fingering, so it shows no finger numbers.') : null,
          withScale ? ` The small faint notes are the other notes of ${r} ${lowerName(scale.name)}, the usual scale over ${name}.` : null,
          guides.size ? ` A note with a ring is a guide tone: the ${tones.filter(t => guides.has(t.pc)).map(t => `${t.label} (${t.name})`).join(' or the ')}. The guide tones tell this chord from the next one, so a line that lands on them follows the chords.` : null),
        pos ? sequenceSection(`arp:${chord.id}:${r}`, pos, true) : null,
        practice('arpeggios'),
        boxes.length ? section(toneKind !== 'boxes' ? 'The shape along the neck' : boxes.length === 5 ? 'The five positions' : 'Positions', `${toneKind === 'boxes' && boxes.length === 5 ? 'Five positions cover the neck, and after the last one the first comes again, 12 frets higher. ' : ''}Tap a card to see the position on the neck and hear it.`,
          h('div', { class: 'cards' }, boxes.map(p => {
            const m = p.notes.map(n => { const t = tones.find(x => x.pc === T.mod(n.midi)); return { string: n.string, fret: n.fret, label: lib.labels === 'degrees' ? t.label : t.name, kind: FB.degreeKind(t.label) }; });
            const href = '#/' + arpeggiosView.link(Object.assign({}, state, { pos: p.index }));
            return h('a', { class: 'card', href, style: 'text-decoration:none;color:inherit', 'aria-current': String(!!pos && pos.index === p.index),
              onclick: e => { e.preventDefault(); GT.go(href, true); FB.sound(mainNeck, upOf(p), 'up', 0.24, 0.4); requestAnimationFrame(() => bringIntoView(document.querySelector('#main .neck'))); } },
              h('h3', null, `Position ${p.index}`), h('p', null, where(p), arpShape(p) ? `, ${arpShape(p)} shape` : null), miniNeck(m, p.low, p.high, `Position ${p.index} of the ${title}`));
          }))) : null,
        section('Play along', onBass ? 'Start the chord and play its notes under it. The backing goes on while you change the position.' : `Start the chord and play its arpeggio over it. The backing goes on while you change the position.`,
          h('div', { class: 'row backing-row' }, tempoCtl()),
          backingList(loop, [{ id: loop, name: 'One chord', chords: [{ name, pcs: pcsOf(r, chord) }] }], null, 'prog-stack')),
        section('Related', null, h('div', { class: 'chips' }, related))
      ];
    }
  };

  // ---------- thirds and sixths ----------
  // A scale in pairs of notes along two strings: library/thirds/<thirds or sixths>/<scale>/<root>/<strings>.
  // The strings of a pair are named as on the Triads page: "12" is the B and the high e string.
  // The string pairs of the tuning, by their usual numbers: "12" is the two highest strings.
  const pairSets = kind => T.pairSets(GT.tuning(), kind);
  // The pairs of the guitar site, and those of the bass site: two low notes a third apart sound unclear, so a bass
  // plays the octave and the tenth.
  const PAIR_KINDS = onBass ? [['octaves', 'Octaves', 'octave'], ['tenths', 'Tenths', 'tenth']] : [['thirds', 'Thirds', 'third'], ['sixths', 'Sixths', 'sixth']];
  const thirdsView = {
    parse(p) {
      const kind = (PAIR_KINDS.find(k => k[0] === p[0]) || PAIR_KINDS[0])[0], scale = T.scaleById(p[1]);
      return { kind, scale: scale && scale.toneList.length === 7 ? scale : T.scaleById('major'), root: rootFromSlug(p[2]) || 'C', set: pairSets(kind).includes(p[3]) ? p[3] : pairSets(kind)[0] };
    },
    link: s => `library/thirds/${s.kind}/${s.scale.id}/${rootSlug(s.root)}/${pairSets(s.kind).includes(s.set) ? s.set : pairSets(s.kind)[0]}`,
    title: s => `${s.root} ${lowerName(s.scale.name).replace(/ \(.*\)$/, '')} in ${s.kind}`,
    render(state) {
      const { kind, scale, root: r, set } = state;
      const tones = T.tonesOn(r, scale), one = PAIR_KINDS.find(k => k[0] === kind)[2], aOne = one === 'octave' ? 'an octave' : `a ${one}`;
      const otherKind = PAIR_KINDS.find(k => k[0] !== kind)[0];
      const list = T.pairs(r, scale, kind, GT.strings() - Number(set[1]), openStrings(), lastFret());
      const cap = caption();
      const at = n => `${n.string}:${n.fret}`, inPair = new Set(list.flatMap(p => [at(p.low), at(p.high)]));
      const strings = new Set(list.flatMap(p => [p.low.string, p.high.string]));
      const neckSlot = h('div');
      // now: the notes of the chord that the backing plays. A pair with both notes in the chord stays bright.
      let now = null;
      const drawNeck = stay => {
        const strong = p => !now || (now.has(T.mod(p.low.midi)) && now.has(T.mod(p.high.midi)));
        const lit = new Set(list.filter(strong).flatMap(p => [at(p.low), at(p.high)]));
        const markers = toneMarkers(tones, { only: s => strings.has(s) }).map(m => !inPair.has(at(m)) ? Object.assign(m, { kind: 'ghost' }) : lit.has(at(m)) ? m : Object.assign(m, { dim: true }));
        neckSlot.replaceChildren(neck(markers, { stay, onPress: pressPlayer(cap, describeNote(tones)), label: `${thirdsView.title(state)} on the neck`,
          links: list.map(p => ({ points: [p.low, p.high].map(n => ({ string: n.string, fret: n.fret })), cls: 'is-shape' + (strong(p) ? '' : ' is-off') })) }));
      };
      drawNeck();
      // Two notes sound together, and both light on the neck.
      const sound = (run, gap = 0.5) => {
        A.silence();
        run.forEach((p, i) => { A.note(p.low.midi, i * gap, 0.7, 0.36); A.note(p.high.midi, i * gap, 0.7, 0.36); });
        FB.light(() => neckSlot, run.flatMap((p, i) => [p.low, p.high].map(n => ({ string: n.string, fret: n.fret, at: i * gap }))), Math.min(0.4, gap));
      };
      const go = patch => GT.go(thirdsView.link(Object.assign({}, state, patch)), true);
      const groups = T.SCALE_GROUPS.map(g => ({ name: g.name, items: g.items.filter(i => i.toneList.length === 7).map(i => [i.id, i.name]) })).filter(g => g.items.length);
      const stringName = s => { const n = T.PC_PLAIN[T.mod(openStrings()[s] - capo())]; return s === openStrings().length - 1 && n === 'E' ? 'e' : n; };
      // One pair for each note of the scale, from the root: its two notes, and whether it is major or minor.
      const byDegree = tones.map((t, i) => list.find(p => p.degree === i + 1)).filter(Boolean);
      // A tenth is major or minor as its third is. An octave is one size.
      const kindOfPair = p => { const x = p.semis % 12; return p.semis === 12 ? 'perfect' : x === 4 || x === 9 ? 'major' : x === 3 || x === 8 ? 'minor' : x < 3 || x === 7 ? 'small' : 'wide'; };
      const nameAt = n => tones.find(t => t.pc === T.mod(n.midi)).name;
      const major = T.INTERVALS.find(i => i.id === (kind === 'thirds' ? 'M3' : 'M6')), minor = T.INTERVALS.find(i => i.id === (kind === 'thirds' ? 'm3' : 'm6'));
      return [
        head(thirdsView.title(state), `Two notes at a time: each note of the scale with the note ${aOne} above it`, list.length ? playButton('Play', () => sound(list.concat(list.slice(0, -1).reverse()))) : null, 'name'),
        controls(
          rootCtl(state, thirdsView),
          labelsCtl(rerender),
          ctl('Scale', typePick('Scale', [['major', 'Major'], ['minor', 'Minor']], groups, scale.id, v => go({ scale: T.scaleById(v) })), 'ctl-wide ctl-plain'),
          ctl('Interval', GT.segmented('Interval', PAIR_KINDS.map(k => k.slice(0, 2)), kind, v => go({ kind: v, set: pairSets(v)[0] })), 'ctl-plain'),
          ctl('Strings', GT.segmented('Strings', pairSets(kind).map((id, i) => [id, [i ? null : h('span', { class: 'seg-word' }, 'Strings '), id.split('').reverse().join('–')]]), set, v => go({ set: v })), 'ctl-plain'),
          fretsCtl(rerender)),
        neckSlot, cap,
        byDegree.length ? toneRow(byDegree, p => h('button', { type: 'button', class: 'tone', 'aria-label': `${nameAt(p.low)} and ${nameAt(p.high)}, a ${kindOfPair(p)} ${one}`.replace('a perfect octave', 'an octave'), onclick: () => sound([p]) },
          h('b', null, `${nameAt(p.low)} ${nameAt(p.high)}`), h('span', null, kind === 'octaves' ? 'octave' : kindOfPair(p))), `The ${kind} of the scale. Select one to hear it.`) : null,
        h('p', { class: 'small muted lib-note' }, !list.length ? 'No pair fits the frets shown.'
          : `A line joins the two notes of a pair, on the ${stringName(GT.strings() - Number(set[1]))} and the ${stringName(GT.strings() - Number(set[0]))} string. ` + (
            kind === 'octaves' ? 'The octave is the same note, two strings up and two frets up. A bass line jumps to it to make a note stronger, or plays the two in turn.'
            : kind === 'tenths' ? 'A tenth is a third, one octave higher. A major tenth is one fret up from the low note, and a minor tenth is on the same fret. Low on the neck a third sounds unclear, and a tenth sounds clear.'
            : `A major ${one} and a minor ${one} have two shapes, and a scale uses them in a fixed order. Learn the order along the neck, and you can play a melody in two notes.`),
          kind === 'sixths' ? ' Mute the string between the two with the side of a finger, or pick the two strings with the pick and a finger.' : onBass ? ' Pluck the low string with the thumb and the high string with a finger, or play the two notes one after the other.' : null),
        practice('thirds'),
        playAlong(r, scale, (item, i) => { now = i === null ? null : new Set(item.chords[i].pcs); drawNeck(neckSlot.isConnected); }),
        section('How to use it', `Play the pairs up and down with a backing. A pair with both notes in the chord that sounds stays bright: end a phrase on one of those. Then slide into a pair from one fret below, or pick its two notes one after the other.`),
        section('Related', null, h('div', { class: 'chips' },
          h('a', { class: 'chip', href: '#/' + scalesView.link({ scale, root: r }) }, `${r} ${lowerName(scale.name)}, all notes`),
          onBass ? null : h('a', { class: 'chip', href: '#/' + intervalsView.link({ interval: major, root: r, cmp: minor }) }, `A major and a minor ${one}, side by side`),
          h('a', { class: 'chip', href: '#/' + thirdsView.link(Object.assign({}, state, { kind: otherKind, set: null })) }, `The same scale in ${otherKind}`)))
      ];
    }
  };

  // ---------- chord to chord ----------
  // Your chords as triads, each in the shape that is nearest to the one before:
  // library/changes/<root>.<chord>_<root>.<chord>.../<string set or all>[/<start>]. The neck shows one step: the
  // chord of this moment in full color, the next chord faint, and an arrow for each finger that moves.
  const CHANGES = {
    major: ['1-4-5-1', '1-5-6-4', '1-6-4-5', '2-5-1', '6-4-1-5', '1-4-6-5'],
    minor: ['1-4-5-1', '1-6-3-7', '1-7-6-7', '1-6-7-1', '1-4-7-3', '2-5-1']
  };
  const CHANGE_MAX = 8, CHANGE_TYPES = ['major', 'minor', 'dim', 'aug', 'sus4', 'sus2'];
  // The triad of a chord. A chord of three notes stays. A larger chord keeps its third and its fifth: G7 is G.
  const triadOf = chord => {
    if (chord.toneList.length === 3) return chord;
    const has = l => chord.toneList.some(t => t.label === l);
    return T.chordById(chord.id.includes('sus4') ? 'sus4' : has('♭3') ? (has('♭5') ? 'dim' : 'minor') : has('3') && has('♯5') ? 'aug' : 'major');
  };
  const changesView = {
    parse(p) {
      // "none" is the page with no chords, after Clear. A link without chords opens C G Am F.
      const given = (p[0] || '').includes('.') || p[0] === 'none' ? p[0].split('_').map(tok => {
        const [rs, id] = tok.split('.'), root = rootFromSlug(rs), chord = T.chordById(id);
        return root && chord ? { root, chord: triadOf(chord) } : null;
      }).filter(Boolean).slice(0, CHANGE_MAX) : [['C', 'major'], ['G', 'major'], ['A', 'minor'], ['F', 'major']].map(([root, id]) => ({ root, chord: T.chordById(id) }));
      const key = T.keyOf(given)[0];
      // root and mode: the key of the chords, so the other tabs open on it.
      return { chords: given, set: p[1] === 'all' || T.triadSets(GT.tuning()).some(s => s.id === p[1]) ? p[1] : '123', start: /^[012]$/.test(p[2] || '') ? Number(p[2]) : null,
        root: key ? rootForLink(key.key) : null, mode: key && key.mode === 'minor' ? 'minor' : 'major' };
    },
    link: s => `tools/changes/${s.chords.length ? s.chords.map(c => `${rootSlug(c.root)}.${c.chord.id}`).join('_') : 'none'}/${s.set}${s.start === null || s.start === undefined ? '' : '/' + s.start}`,
    title: s => s.chords.length ? `${s.chords.map(c => T.chordName(c.root, c.chord)).join(' ')}, chord to chord` : 'Chord to chord',
    render(state) {
      const { chords, set } = state, name = c => T.chordName(c.root, c.chord);
      // New chords or another string set look for their own best start again.
      const go = patch => GT.go(changesView.link(Object.assign({}, state, { start: null }, patch)), true);
      const keys = T.keyOf(chords), key = keys[0], keyName = k => k.mode === 'blues' ? `${k.key} blues` : `${k.key} ${k.mode}`;
      const addBox = chordInput(chords, { max: CHANGE_MAX, types: CHANGE_TYPES, key, keyName, placeholder: 'Type chords: C G Am F', clear: () => go({ chords: [] }),
        set: list => {
          const large = [...new Set(list.filter(c => triadOf(c.chord) !== c.chord).map(name))];
          if (large.length) chordSaid = `${chordSaid} ${large.join(', ')} ${large.length > 1 ? 'show as their triads' : 'shows as its triad'}: this page plays three notes.`.trim();
          go({ chords: list.map(c => ({ root: c.root, chord: triadOf(c.chord) })) });
        } });
      // Ready progressions in the key of your chords and in its relative key. Before the first chord: in C and A minor.
      const home = key && key.mode !== 'blues' ? { root: rootForLink(key.key), mode: key.mode } : { root: 'C', mode: 'major' };
      const twin = home.mode === 'major' ? { root: rootForLink(T.spell(home.root, '6')), mode: 'minor' } : { root: rootForLink(T.spell(home.root, '♭3')), mode: 'major' };
      const ready = h('details', { class: 'fit-ready', open: !chords.length }, h('summary', null, 'Ready progressions'), [home, twin].map(k => {
        const all = T.diatonic(k.root, k.mode);
        return h('div', { class: 'ctl' }, h('span', { class: 'ctl-label' }, `${k.root} ${k.mode}`), h('div', { class: 'types' }, CHANGES[k.mode].map(id => {
          const cs = id.split('-').map(d => all[Number(d) - 1]);
          return h('button', { type: 'button', class: 'chip', title: cs.map(c => c.name).join(' '), onclick: () => go({ chords: cs.map(c => ({ root: rootForLink(c.root), chord: c.chord })) }) }, cs.map(c => c.roman).join('–'));
        })));
      }));
      const top = head('Chord to chord', chords.length ? `${chords.map(name).join(' – ')} as triads, each in the shape nearest to the one before it` : 'Give some chords. The page plays them as triads, each in the shape nearest to the one before it.', null);
      if (!chords.length) return [top, addBox, ready];
      // Without a choice, the first chord starts where the whole progression moves the least.
      const pathFrom = n => T.triadPath(chords.map(c => ({ root: c.root, quality: c.chord.id })), set, n, openStrings(), lastFret());
      const far = p => p.length ? p.reduce((sum, v, i) => sum + (i ? v.frets.slice().sort((a, b) => a - b).reduce((x, f, k) => x + Math.abs(f - p[i - 1].frets.slice().sort((a, b) => a - b)[k]), 0) : 0), 0) : Infinity;
      const start = state.start ?? [0, 1, 2].reduce((best, n) => far(pathFrom(n)) < far(pathFrom(best)) ? n : best, 0);
      const path = pathFrom(start);
      const cap = caption();
      const neckSlot = h('div'), stepLine = h('p', { class: 'changes-step', 'aria-live': 'polite' });
      const placesOfStep = v => v.frets.map((f, k) => ({ string: v.strings[k], fret: f, midi: openStrings()[v.strings[k]] + f }));
      const stringName = s => { const n = T.PC_PLAIN[T.mod(openStrings()[s] - capo())]; return s === openStrings().length - 1 && n === 'E' ? 'e' : n; };
      const setLabel = id => id.split('').reverse().join('–');
      // The way from shape a to shape b in words. On one string set: how far each string moves, in frets.
      const moveText = (a, b) => a.set === b.set ? b.frets.map((f, k) => `${stringName(b.strings[k])} ${f === a.frets[k] ? 'stays' : `${f > a.frets[k] ? 'up' : 'down'} ${Math.abs(f - a.frets[k])}`}`).join(', ')
        : `go to strings ${setLabel(b.set)}, frets ${b.frets.map(f => f + capo()).join(' ')}`;
      const tone = (i, n) => T.tonesOn(chords[i].root, chords[i].chord).find(x => x.pc === T.mod(n.midi));
      const text = t => lib.labels === 'none' ? '' : lib.labels === 'degrees' ? t.label : t.name;
      // at: the chord of this moment. The next one comes after it, and after the last chord the first one again.
      let at = 0;
      const picks = [], cards = [];
      const drawNeck = () => {
        if (!path.length) return;
        const next = path.length > 1 ? (at + 1) % path.length : null;
        const from = placesOfStep(path[at]), to = next === null ? [] : placesOfStep(path[next]), id = n => `${n.string}:${n.fret}`;
        const here = new Set(from.map(id)), there = new Set(to.map(id));
        const markers = from.map(n => { const t = tone(at, n); return { string: n.string, fret: n.fret, label: text(t), kind: FB.degreeKind(t.label), ring: there.has(id(n)), title: `${t.name}, ${t.label} of ${name(chords[at])}` }; })
          .concat(to.filter(n => !here.has(id(n))).map(n => { const t = tone(next, n); return { string: n.string, fret: n.fret, label: text(t), kind: 'ghost', title: `${t.name}, ${t.label} of ${name(chords[next])}, the next chord` }; }));
        // The lowest finger goes to the lowest note of the next shape, and so on. A finger that stays has no arrow.
        const moves = to.map((n, k) => id(n) === id(from[k]) ? null : { points: [from[k], n].map(x => ({ string: x.string, fret: x.fret })), cls: 'is-move', arrow: true }).filter(Boolean);
        neckSlot.replaceChildren(neck(markers, { onPress: pressPlayer(cap, describeNote(null)), label: `${name(chords[at])}${next === null ? '' : `, and ${name(chords[next])} after it`}`,
          links: [{ points: from.map(n => ({ string: n.string, fret: n.fret })), cls: 'is-shape' }].concat(moves) }));
        stepLine.replaceChildren(h('b', null, name(chords[at])), ...(next === null ? [' is the only chord.'] : [' now. To ', h('b', null, name(chords[next])), `: ${moveText(path[at], path[next])}.`]));
        picks.forEach((b, i) => b.parentElement.setAttribute('aria-current', String(i === at)));
        cards.forEach((c, i) => c.setAttribute('aria-pressed', String(i === at)));
      };
      const strum = (v, delay = 0) => placesOfStep(v).forEach((n, k) => A.note(n.midi, delay + k * 0.07, 0.9, 0.36));
      const glow = v => FB.light(() => neckSlot, placesOfStep(v).map((n, k) => ({ string: n.string, fret: n.fret, at: k * 0.07 })), 0.3);
      // Show a chord, and play it.
      // Chords that do not fit the frets shown have no shape to show.
      const show = i => { if (!path[i]) return; A.silence(); at = i; drawNeck(); strum(path[i]); glow(path[i]); };
      const playAll = () => {
        A.silence(); stopBacking();
        path.forEach((v, i) => { strum(v, i * 1.1); A.later(() => { at = i; drawNeck(); glow(v); }, i * 1100); });
      };
      // The chords in a row. A tap shows a chord on the neck and plays it. The cross takes it out.
      const strip = h('div', { class: 'chips fit-chords changes-strip', role: 'list', 'aria-label': 'Your chords', style: `--cols:${chords.length <= 4 ? chords.length : Math.ceil(chords.length / Math.ceil(chords.length / 4))}` }, chords.map((c, i) => {
        const b = h('button', { type: 'button', class: 'fit-chord-name changes-pick', 'aria-label': `Show ${name(c)}, chord ${i + 1}`, onclick: () => show(i) }, key ? h('small', null, key.numerals[i]) : null, h('span', null, name(c)));
        picks.push(b);
        return h('span', { class: 'chip fit-chord', role: 'listitem' }, b, h('button', { type: 'button', class: 'fit-remove', 'aria-label': `Remove ${name(c)}`, onclick: () => go({ chords: chords.filter((_, k) => k !== i) }) }, '×'));
      }));
      const steps = path.length > 1 ? h('div', { class: 'row changes-steps' },
        h('button', { type: 'button', class: 'btn', onclick: () => show((at + path.length - 1) % path.length) }, transport('step-mark back-mark','◀'), ' Back'),
        h('button', { type: 'button', class: 'btn', onclick: () => show((at + 1) % path.length) }, 'Next ', transport('step-mark','▶'))) : null;
      top.append(h('div', { class: 'row lib-play changes-play' }, playButton('Play', playAll, true), steps));
      path.forEach((v, i) => {
        const low = Math.min(...v.frets), high = Math.max(...v.frets);
        const m = placesOfStep(v).map(n => { const t = tone(i, n); return { string: n.string, fret: n.fret, label: lib.labels === 'degrees' ? t.label : t.name, kind: FB.degreeKind(t.label) }; });
        cards.push(h('button', { type: 'button', class: 'card', 'aria-pressed': 'false', onclick: () => { show(i); bringIntoView(neckSlot); } },
          h('h3', null, `${i + 1}. `, setName(name(chords[i])), key ? h('small', { class: 'muted' }, ` ${key.numerals[i]}`) : null),
          h('p', null, i ? `From ${name(chords[i - 1])}: ${moveText(path[i - 1], v)}` : `${T.INVERSIONS[v.inversion]}, strings ${setLabel(v.set)}, frets ${low + capo()}–${high + capo()}`),
          miniNeck(m, low, high, `${name(chords[i])}, ${T.INVERSIONS[v.inversion].toLowerCase()}`, null, { links: [{ points: m.map(x => ({ string: x.string, fret: x.fret })), cls: 'is-shape' }] })));
      });
      drawNeck();
      const loopId = `changes:${chords.map(name).join(' ')}`;
      const loop = backingList(loopId, [{ id: loopId, name: 'Your chords', chords: chords.map(c => ({ name: name(c), pcs: pcsOf(c.root, c.chord) })) }], (item, i) => { if (i !== null && path.length) { at = i; drawNeck(); } }, 'prog-stack');
      // One fret up or down for all chords. The new roots take the names of their key: D♭ and A♭, not C♯ and A♭.
      const shift = by => {
        const moved = chords.map(c => ({ root: T.PC_PLAIN[T.mod(T.pcOf(c.root) + by)], chord: c.chord })), k = T.keyOf(moved)[0];
        const names = T.namesIn(k && k.mode !== 'blues' ? { root: T.pcOf(k.key), minor: k.mode === 'minor' } : null);
        go({ chords: moved.map(c => ({ root: rootForLink(names[T.pcOf(c.root)]), chord: c.chord })) });
      };
      const frets = path.flatMap(v => v.frets);
      return [
        top,
        controls(
          ctl('Strings', GT.segmented('String set', T.triadSets(GT.tuning()).map((s, i) => [s.id, [i ? null : h('span', { class: 'seg-word' }, 'Strings '), setLabel(s.id)]]).concat([['all', 'All']]), set, v => go({ set: v })), 'ctl-plain'),
          ctl('Start', GT.segmented('Where the first chord starts', [[0, 'Low'], [1, 'Middle'], [2, 'High']], start, v => go({ start: v })), 'ctl-plain ctl-named'),
          labelsCtl(rerender),
          ctl('Key', h('span', { class: 'stepper' }, h('button', { type: 'button', class: 'btn btn-icon', 'aria-label': 'All chords one fret lower', onclick: () => shift(-1) }, '−'), h('output', null, key ? keyName(key) : ''),
            h('button', { type: 'button', class: 'btn btn-icon', 'aria-label': 'All chords one fret higher', onclick: () => shift(1) }, '+')), 'ctl-plain ctl-named'),
          fretsCtl(rerender)),
        h('div', { class: 'changes-stage' }, strip, neckSlot, stepLine),
        cap,
        h('p', { class: 'small muted lib-note' }, path.length ? `The bright notes are the chord of this moment. The faint notes are the next chord, and an arrow shows where each finger goes. A ringed note is in both chords: keep that finger down. ${set === 'all' ? 'With "All" a chord can go to another string set, so the hand stays in one place. ' : ''}The hand moves over ${Math.max(...frets) - Math.min(...frets) + 1} frets for the whole progression.`
          : `These chords do not fit the frets shown${set === 'all' ? '' : ' on this string set'}.`),
        section('Change the chords', 'Type or paste a line of chords, or tap a root and a type. A chord with four notes, such as G7, shows as its triad.', addBox, ready),
        section('Play along', 'Loop the chords, one bar each. The neck steps to the chord that sounds, so you see the next one before it comes.', h('div', { class: 'row backing-row' }, tempoCtl()), loop),
        path.length ? section('All the shapes', 'Each card says how far each string moves from the chord before it, in frets. "Stays" means the same fret. Tap a card to see its step on the neck and hear it.', h('div', { class: 'cards' }, cards)) : null,
        practice('changes'),
        section('Related', null, h('div', { class: 'chips' },
          h('a', { class: 'chip', href: '#/' + triadsView.link({ quality: TRIAD_QUALITIES.includes(chords[0].chord.id) ? chords[0].chord.id : 'major', root: chords[0].root, set: set === 'all' ? '123' : set }) }, `All ${name(chords[0])} triads`),
          key && key.mode !== 'blues' ? h('a', { class: 'chip', href: '#/' + keysView.link({ key: key.key, mode: key.mode }) }, `The chords of ${keyName(key)}`) : null,
          h('a', { class: 'chip', href: '#/' + fitView.link({ chords }) }, 'Scales for these chords')))
      ];
    }
  };

  // ---------- bass line through chords ----------
  // The page of the bass site for chords in a row: library/changes/<root>.<chord>_.../<kind of line>/<start>.
  // Four beats for each chord. The neck shows one bar: its notes with a line through them, and an arrow into the
  // root of the next bar.
  const LINE_NAMES = { roots: 'Roots', fifth: 'Root and fifth', two: 'Two-beat', chord: 'Chord notes', boogie: 'Boogie', box: 'Box', walking: 'Walking' };
  const LINE_MAX = 16;
  // The line as tab, with the chords over it and the degree of each note under it. One column for each beat, a bar
  // line after four of them, and a new block after two bars on a phone and four on a wide screen.
  // A column is three signs wide, or more when a chord of half a bar has a long name: a name has the room up to the
  // next chord and is never cut.
  function lineTab(bars, nameOf) {
    const names = T.stringNames(openStrings().map(m => m - capo())), perBlock = root.innerWidth < 600 ? 2 : 4, blocks = [];
    const beatsOf = (bar, k) => (bar.parts[k + 1] ? bar.parts[k + 1].beat : 4) - bar.parts[k].beat;
    const wide = Math.max(3, ...bars.flatMap(bar => bar.parts.map((p, k) => Math.ceil((nameOf(p).length + 1) / beatsOf(bar, k)))));
    for (let from = 0; from < bars.length; from += perBlock) {
      const part = bars.slice(from, from + perBlock);
      const cells = fn => part.map(bar => [0, 1, 2, 3].map(beat => fn(bar, beat)).join('')).join('|');
      const chords = '   ' + part.map(bar => bar.parts.map((p, k) => nameOf(p).padEnd(beatsOf(bar, k) * wide)).join('')).join(' ');
      const rows = names.map((n, s) => `${n.padEnd(2)}|` + cells((bar, beat) => { const note = bar.notes.find(x => x.beat === beat && x.string === s); return note ? String(note.fret + capo()).padEnd(wide, '-') : '-'.repeat(wide); }) + '|').reverse();
      const degrees = '   ' + cells((bar, beat) => { const note = bar.notes.find(x => x.beat === beat); return (note ? note.label : '').padEnd(wide); }).replace(/\|/g, ' ');
      blocks.push([chords.trimEnd()].concat(rows, degrees.trimEnd()).join('\n'));
    }
    return blocks.join('\n\n');
  }
  const lineView = {
    parse(p) {
      const given = (p[0] || '').includes('.') || p[0] === 'none' ? p[0].split('_').map(tok => {
        const [rs, rest = ''] = tok.split('.'), [id, len] = rest.split('~'), root = rootFromSlug(rs), chord = T.chordById(id);
        return root && chord ? { root, chord, beats: len === '2' ? 2 : 4 } : null;
      }).filter(Boolean).slice(0, LINE_MAX) : [['C', 'major'], ['G', 'major'], ['A', 'minor'], ['F', 'major']].map(([root, id]) => ({ root, chord: T.chordById(id), beats: 4 }));
      const key = T.keyOf(given)[0];
      return { chords: given, kind: T.LINE_KINDS.includes(p[1]) ? p[1] : 'fifth', start: /^[012]$/.test(p[2] || '') ? Number(p[2]) : 0,
        approach: T.LINE_APPROACHES.includes(p[3]) ? p[3] : 'fret', variant: /^\d{1,2}$/.test(p[4] || '') ? Number(p[4]) : 0,
        root: key ? rootForLink(key.key) : null, mode: key && key.mode === 'minor' ? 'minor' : 'major' };
    },
    link: s => `library/changes/${s.chords.length ? s.chords.map(c => `${rootSlug(c.root)}.${c.chord.id}${c.beats === 2 ? '~2' : ''}`).join('_') : 'none'}/${T.LINE_KINDS.includes(s.kind) ? s.kind : 'fifth'}/${s.start || 0}`
      + (s.variant || (s.approach && s.approach !== 'fret') ? `/${s.approach || 'fret'}${s.variant ? '/' + s.variant : ''}` : ''),
    title: s => s.chords.length ? `${s.chords.map(c => T.chordName(c.root, c.chord)).join(' ')}, bass line` : 'Bass line through chords',
    render(state) {
      const { chords, kind, start, approach, variant } = state, name = c => T.chordName(c.root, c.chord);
      const go = patch => GT.go(lineView.link(Object.assign({}, state, patch)), true);
      const keys = T.keyOf(chords), key = keys[0], keyName = k => k.mode === 'blues' ? `${k.key} blues` : `${k.key} ${k.mode}`;
      const addBox = chordInput(chords, { max: LINE_MAX, types: FIT_TYPES, key, keyName, placeholder: 'Type chords: C G Am F', clear: () => go({ chords: [], variant: 0 }), set: list => go({ chords: list, variant: 0 }) });
      const home = key && key.mode !== 'blues' ? { root: rootForLink(key.key), mode: key.mode } : key ? { root: rootForLink(key.key), mode: 'major' } : { root: 'C', mode: 'major' };
      const twin = home.mode === 'major' ? { root: rootForLink(T.spell(home.root, '6')), mode: 'minor' } : { root: rootForLink(T.spell(home.root, '♭3')), mode: 'major' };
      // The 12-bar blues on the root of the key: one bar for each chord. Quick change: the IV comes in bar 2 already.
      // Turnaround: the V in the last bar leads back to the start.
      const BLUES = [['12-bar blues', 'I I I I IV IV I I V IV I I'], ['Quick change', 'I IV I I IV IV I I V IV I I'], ['With a turnaround', 'I I I I IV IV I I V IV I V']];
      const bluesChord = (step, minor) => ({ root: rootForLink(T.spell(home.root, { I: '1', IV: '4', V: '5' }[step])), chord: T.chordById(step === 'V' || !minor ? '7' : 'm7'), beats: 4 });
      const ready = h('details', { class: 'fit-ready', open: !chords.length }, h('summary', null, 'Ready progressions'), [home, twin].map(k => {
        const all = T.diatonic(k.root, k.mode);
        return h('div', { class: 'ctl' }, h('span', { class: 'ctl-label' }, `${k.root} ${k.mode}`), h('div', { class: 'types' }, CHANGES[k.mode].map(id => {
          const cs = id.split('-').map(d => all[Number(d) - 1]);
          return h('button', { type: 'button', class: 'chip', title: cs.map(c => c.name).join(' '), onclick: () => go({ chords: cs.map(c => ({ root: rootForLink(c.root), chord: c.chord, beats: 4 })), variant: 0 }) }, cs.map(c => c.roman).join('–'));
        })));
      }), h('div', { class: 'ctl' }, h('span', { class: 'ctl-label' }, `Blues in ${home.root}${home.mode === 'minor' ? ' minor' : ''}`), h('div', { class: 'types' }, BLUES.map(([text, steps]) =>
        h('button', { type: 'button', class: 'chip', title: steps, onclick: () => go({ chords: steps.split(' ').map(st => bluesChord(st, home.mode === 'minor')), variant: 0 }) }, text)))));
      const top = head('Bass line through chords', chords.length ? `${chords.map(name).join(' – ')}: four beats in a bar, with the hand in one place` : 'Give some chords. The page makes a bass line through them, four beats in each bar.', null);
      if (!chords.length) return [top, addBox, ready];
      // The notes of the key, for a line that walks into the next root on a note of the key.
      const scale = key ? T.scaleById(key.mode === 'minor' ? 'minor' : key.mode === 'blues' ? 'mixolydian' : 'major').toneList.map(t => T.mod(T.pcOf(key.key) + t.semi)) : null;
      const line = T.bassLine(chords, kind, openStrings(), lastFret(), start, { approach, variant, scale });
      // The bar of each chord: two half-bar chords share one.
      const barOf = [];
      line.forEach((bar, b) => bar.parts.forEach(() => barOf.push(b)));
      const cap = caption();
      const neckSlot = h('div'), stepLine = h('p', { class: 'changes-step', 'aria-live': 'polite' });
      const id = n => `${n.string}:${n.fret}`, noteName = n => n.name || T.PC_PLAIN[T.mod(n.midi)], barName = bar => bar.parts.map(name).join(' and ');
      const text = n => lib.labels === 'none' ? '' : lib.labels === 'degrees' ? n.label : noteName(n);
      // at: the bar on the neck. chosen: the chord that the two buttons under the neck change.
      let at = 0, chosen = 0;
      const picks = [];
      const drawNeck = () => {
        const bar = line[at], next = line.length > 1 ? line[(at + 1) % line.length] : null, seen = new Set();
        // Each place once, with the beats that play it in its title.
        const markers = bar.notes.filter(n => !seen.has(id(n)) && seen.add(id(n))).map(n => ({ string: n.string, fret: n.fret, label: text(n), kind: n.label === '→' ? 'other' : FB.degreeKind(n.label === '8' ? '1' : n.label),
          title: `${noteName(n)}, ${n.label === '→' ? 'leads into the next root' : `${n.label} of its chord`}, beat ${bar.notes.filter(x => id(x) === id(n)).map(x => x.beat + 1).join(' and ')}` }));
        const target = next && !seen.has(id(next.notes[0])) ? next.notes[0] : null;
        if (target) markers.push({ string: target.string, fret: target.fret, label: text(target), kind: 'ghost', title: `${noteName(target)}, the root of ${name(next.parts[0])}, the next chord` });
        // A line through the notes in the order of the beats, and an arrow from the last note to the next root.
        const way = bar.notes.filter((n, k) => !k || id(n) !== id(bar.notes[k - 1])).map(n => ({ string: n.string, fret: n.fret })), last = bar.notes[bar.notes.length - 1];
        const links = (way.length > 1 ? [{ points: way, cls: 'is-shape' }] : []).concat(target && id(target) !== id(last) ? [{ points: [last, target].map(n => ({ string: n.string, fret: n.fret })), cls: 'is-move', arrow: true }] : []);
        neckSlot.replaceChildren(neck(markers, { onPress: pressPlayer(cap, describeNote(null)), label: `The bar of ${barName(bar)}${next ? `, and the root of ${name(next.parts[0])} after it` : ''}`, links }));
        stepLine.replaceChildren(h('b', null, barName(bar)), `: ${bar.notes.map(noteName).join('  ')}.`, ...(next ? [' Then ', h('b', null, name(next.parts[0])), '.'] : []));
        picks.forEach((b, i) => b.parentElement.setAttribute('aria-current', String(barOf[i] === at)));
        if (barOf[chosen] !== at) chosen = barOf.indexOf(at);
        forChord.replaceChildren(h('span', { class: 'muted' }, `${name(chords[chosen])}:`),
          h('button', { type: 'button', class: 'btn btn-text line-half', 'aria-pressed': String(chords[chosen].beats === 2), title: 'Two chords of half a bar side by side share one bar', onclick: () => go({ chords: chords.map((x, k) => k === chosen ? Object.assign({}, x, { beats: x.beats === 2 ? 4 : 2 }) : x) }) }, '½ Half a bar'),
          h('button', { type: 'button', class: 'btn btn-text', onclick: () => go({ chords: chords.filter((_, k) => k !== chosen) }) }, '× Remove'));
      };
      const forChord = h('div', { class: 'row line-chord', role: 'group', 'aria-label': 'Change the chord you tapped' });
      const beat = () => 60 / tempo();
      // One bar: its notes at the tempo of the page, each with a light on the neck.
      const playBar = (i, delay = 0) => {
        line[i].notes.forEach(n => A.note(n.midi, delay + n.beat * beat(), n.len * beat() * 0.92, 0.5));
        A.later(() => { at = i; drawNeck(); FB.light(() => neckSlot, line[i].notes.map(n => ({ string: n.string, fret: n.fret, at: n.beat * beat() })), Math.min(0.4, beat())); }, delay * 1000);
      };
      const show = i => { A.silence(); playBar(i); };
      const playAll = () => { A.silence(); stopBacking(); line.forEach((bar, i) => playBar(i, i * 4 * beat())); };
      const many = T.bassLine(chords, kind, openStrings(), lastFret(), start, { approach, variant: variant + 1, scale }).some((bar, b) => bar.notes.some((n, k) => !line[b].notes[k] || line[b].notes[k].midi !== n.midi));
      // The chords in a row. A tap shows the bar of a chord and plays it. The two buttons under the neck change that chord.
      const strip = h('div', { class: 'chips fit-chords changes-strip', role: 'list', 'aria-label': 'Your chords', style: `--cols:${chords.length <= 4 ? chords.length : Math.ceil(chords.length / Math.ceil(chords.length / 4))}` }, chords.map((c, i) => {
        const b = h('button', { type: 'button', class: 'fit-chord-name changes-pick', 'aria-label': `Show the bar of ${name(c)}, chord ${i + 1}${c.beats === 2 ? ', half a bar' : ''}`, onclick: () => { chosen = i; show(barOf[i]); } },
          key ? h('small', null, key.numerals[i], c.beats === 2 ? ' ½' : null) : c.beats === 2 ? h('small', null, '½') : null, h('span', null, name(c)));
        picks.push(b);
        return h('span', { class: 'chip fit-chord', role: 'listitem' }, b);
      }));
      const steps = line.length > 1 ? h('div', { class: 'row changes-steps' },
        h('button', { type: 'button', class: 'btn', onclick: () => show((at + line.length - 1) % line.length) }, transport('step-mark back-mark','◀'), ' Back'),
        h('button', { type: 'button', class: 'btn', onclick: () => show((at + 1) % line.length) }, 'Next ', transport('step-mark','▶'))) : null;
      top.append(h('div', { class: 'row lib-play changes-play' }, playButton('Play', playAll, true), steps,
        many || variant ? h('button', { type: 'button', class: 'btn', title: 'Another line through the same chords', onclick: () => go({ variant: (variant + 1) % 12 }) }, 'New line') : null,
        variant ? h('button', { type: 'button', class: 'btn btn-text', onclick: () => go({ variant: 0 }) }, 'Plain line') : null));
      drawNeck();
      // The band: a loop of the bars with the chords, the drums and the bass line. The Bass switch takes the line out,
      // so you play it. The chords of the band keep near each other from bar to bar.
      const loopId = `changes:${chords.map(name).join(' ')}`;
      let voiced = null;
      const band = line.map(bar => ({ parts: bar.parts.map(p => ({ beat: p.beat, midis: voiced = T.voiceLead(pcsOf(p.root, p.chord), voiced) })), line: bar.notes.map(n => ({ beat: n.beat, len: n.len, midi: n.midi })) }));
      A.setLoopBass(lib.lineBass !== false);
      // The band: which of its three parts play, the instrument of its chords and the beat of its drums.
      const bandKeys = ['guitar', 'epiano', 'organ'].includes(lib.bandKeys) ? lib.bandKeys : 'guitar', bandBeat = ['rock', 'shuffle', 'bossa'].includes(lib.bandBeat) ? lib.bandBeat : 'rock';
      A.setBand({ chords: lib.lineChords !== false, keys: bandKeys, beat: bandBeat });
      const loop = backingList(loopId, [{ id: loopId, name: 'The band', bars: band, countIn: settings.countIn === false ? 0 : 4, chords: line.map(bar => ({ name: bar.parts.map(name).join(' '), pcs: pcsOf(bar.parts[0].root, bar.parts[0].chord) })) }],
        (item, i) => { if (i !== null && line[i]) { at = i; drawNeck(); } }, 'prog-stack');
      // The page was drawn again under the band, with another kind of line or other bars: the band takes the new ones.
      if (backing.id === loopId && A.loopRunning) A.setLoopBars(band);
      const bassChip = h('button', { type: 'button', class: 'chip chip-toggle', 'aria-pressed': String(lib.lineBass !== false), title: 'The band plays the bass line. Switch it off to play the line yourself.', onclick: () => {
        saveLib({ lineBass: lib.lineBass === false }); A.setLoopBass(lib.lineBass !== false); bassChip.setAttribute('aria-pressed', String(lib.lineBass !== false));
      } }, 'Bass');
      const chordsChip = h('button', { type: 'button', class: 'chip chip-toggle', 'aria-pressed': String(lib.lineChords !== false), title: 'The band plays the chords. Switch them off to play with the drums only.', onclick: () => {
        saveLib({ lineChords: lib.lineChords === false }); A.setBand({ chords: lib.lineChords !== false }); chordsChip.setAttribute('aria-pressed', String(lib.lineChords !== false));
      } }, 'Chords');
      const drumsChip = h('button', { type: 'button', class: 'chip chip-toggle', 'aria-pressed': String(!!lib.drums), title: 'The drums of the band', onclick: () => {
        saveLib({ drums: !lib.drums }); A.setDrums(lib.drums); drumsChip.setAttribute('aria-pressed', String(!!lib.drums));
      } }, 'Drums');
      const shift = by => {
        const moved = chords.map(c => Object.assign({}, c, { root: T.PC_PLAIN[T.mod(T.pcOf(c.root) + by)] })), k = T.keyOf(moved)[0];
        const names = T.namesIn(k && k.mode !== 'blues' ? { root: T.pcOf(k.key), minor: k.mode === 'minor' } : null);
        go({ chords: moved.map(c => Object.assign({}, c, { root: rootForLink(names[T.pcOf(c.root)]) })) });
      };
      const KIND_TEXT = {
        roots: 'The root of each chord on every beat: the simplest line, and the base of all the others.',
        fifth: 'The root and the fifth in turn. Most country, folk and rock lines are this.',
        two: 'The two-beat: the root for two beats, then the fifth under it for two beats. Country, old blues and slow songs use it.',
        chord: 'The notes of each chord, from the root up: root, third, fifth, then the seventh, or the third again.',
        boogie: 'The boogie line: root, 3, 5 and 6. A second bar of the same chord goes on with the flat 7 and comes back down. It is the line of blues and early rock and roll.',
        box: 'The box: root, fifth, flat 7 and octave, four notes under one hand. A major chord with no seventh takes the 6 in place of the flat 7.',
        walking: `A walking line: the root, two notes of the chord or of the scale, and on the last beat a note that leads into the next root: ${approach === 'fifth' ? 'the fifth of that root' : approach === 'key' ? 'the note of the key under it' : 'the note one fret from it'}. Each bar takes another shape, so the line does not repeat. Before a bar with the same root, the last beat stays in the chord.`
      };
      return [
        top,
        controls(
          ctl('Line', GT.segmented('Kind of line', T.LINE_KINDS.map(k => [k, LINE_NAMES[k]]), kind, v => go({ kind: v, variant: 0 })), 'ctl-plain'),
          kind === 'walking' ? ctl('Into the next root', GT.segmented('The note that leads into the next root', [['fret', 'One fret'], ['fifth', 'Its fifth'], ['key', 'Key note']], approach, v => go({ approach: v })), 'ctl-plain') : null,
          ctl('Place', GT.segmented('Where the first root is', [[0, 'Low'], [1, 'Middle'], [2, 'High']], start, v => go({ start: v })), 'ctl-plain ctl-named'),
          labelsCtl(rerender),
          ctl('Key', h('span', { class: 'stepper' }, h('button', { type: 'button', class: 'btn btn-icon', 'aria-label': 'All chords one fret lower', onclick: () => shift(-1) }, '−'), h('output', null, key ? keyName(key) : ''),
            h('button', { type: 'button', class: 'btn btn-icon', 'aria-label': 'All chords one fret higher', onclick: () => shift(1) }, '+')), 'ctl-plain ctl-named'),
          fretsCtl(rerender)),
        h('div', { class: 'changes-stage' }, strip, neckSlot, stepLine, forChord),
        cap,
        h('p', { class: 'small muted lib-note' }, `${KIND_TEXT[kind]} A line joins the notes of the bar in the order of the beats. The faint note is the root of the next chord, and the arrow shows the way to it. The hand stays in one place of the neck for the whole line. Tap a chord, then "Half a bar": two chords of half a bar side by side share one bar.`),
        section('The whole line', 'One column for each beat. The chords are over the tab, and the degree of each note is under it: 1 is the root, → leads into the next root.', h('pre', { class: 'tab', 'aria-label': 'The bass line as tab' }, lineTab(line, name))),
        section('Play with the band', `The band loops your chords with the bass line${settings.countIn === false ? '' : ', after four clicks'}. Bass, Chords and Drums switch its three parts on and off: switch Bass off and play the line yourself. The neck steps to the bar that sounds.`,
          controls(
            ctl('Tempo', h('div', { class: 'tempo', role: 'group', 'aria-label': 'Tempo of the band' }, tempoStepper()), 'ctl-plain ctl-named'),
            ctl('Parts', h('div', { class: 'row band-parts', role: 'group', 'aria-label': 'The parts of the band' }, bassChip, chordsChip, drumsChip), 'ctl-plain ctl-named'),
            ctl('Chords', GT.segmented('The instrument of the chords', [['guitar', 'Guitar'], ['epiano', 'Electric piano'], ['organ', 'Organ']], bandKeys, v => { saveLib({ bandKeys: v }); A.setBand({ keys: v }); }), 'ctl-plain ctl-named'),
            ctl('Drums', GT.segmented('The beat of the drums', [['rock', 'Rock'], ['shuffle', 'Shuffle'], ['bossa', 'Bossa']], bandBeat, v => { saveLib({ bandBeat: v }); A.setBand({ beat: v }); }), 'ctl-plain ctl-named')),
          loop),
        section('Change the chords', 'Type or paste a line of chords, or tap a root and a type. The 12-bar blues is under "Ready progressions".', addBox, ready),
        practice('changes'),
        section('Related', null, h('div', { class: 'chips' },
          h('a', { class: 'chip', href: '#/' + arpeggiosView.link({ chord: chords[0].chord, root: chords[0].root }) }, `${name(chords[0])} chord tones`),
          key && key.mode !== 'blues' ? h('a', { class: 'chip', href: '#/' + keysView.link({ key: key.key, mode: key.mode }) }, `The chords of ${keyName(key)}`) : null,
          h('a', { class: 'chip', href: '#/' + fitView.link({ chords }) }, 'Scales for these chords')))
      ];
    }
  };

  // ---------- how to read the pictures ----------
  // One page without choices: what the lines, dots, colors and numbers of the site mean.
  const readView = {
    parse: () => ({}),
    link: () => 'library/read',
    title: () => 'How to read the pictures',
    render() {
      const points = (...items) => h('ul', { class: 'read-list' }, items.filter(Boolean).map(x => h('li', null, x)));
      // The neck: a C9 chord in the first frets has a note of each color.
      const nine = T.chordById('9'), tones = T.tonesOn('C', nine), cap = caption();
      const upright = FB.isUpright(settings.orientation) && !FB.sideways();
      // A chord diagram: the open C chord, with its fingers.
      // The pictures of this page are in standard tuning. A seventh string is not part of the chord.
      const std = GT.standard(), extra = GT.extraStrings(), lowName = GT.stringNames()[0], count = GT.stringsWord();
      const highName = GT.stringNames()[GT.strings() - 1];
      const open = { frets: onBass ? [] : GT.sixFrets(T.OPEN_CHORDS.find(c => c.root === 'C' && c.chord === 'major').frets) }, cTones = T.tonesOn('C', T.chordById('major')), fingers = T.fingers(open.frets);
      const diagram = (withFingers) => miniNeck(open.frets.map((f, s) => f === null ? null : (() => {
        const t = cTones.find(x => x.pc === T.mod(std[s] + f));
        return { string: s, fret: f, label: withFingers && fingers[s] ? String(fingers[s]) : t.name, kind: FB.degreeKind(t.label) };
      })()).filter(Boolean), 0, 3, withFingers ? 'Open C chord with finger numbers' : 'Open C chord with note names', open.frets.map((f, s) => f === null ? s : null).filter(s => s !== null),
        { tuning: std, capo: 0, links: [{ points: open.frets.map((f, s) => f === null ? null : { string: s, fret: f }).filter(Boolean), cls: 'is-shape' }] });
      // Tab: the C major scale from the A string. A bass has it on three strings.
      const run = (onBass ? [[1, 3], [2, 0], [2, 2], [2, 3], [3, 0], [3, 2], [3, 4], [3, 5]] : [[1, 3], [2, 0], [2, 2], [2, 3], [3, 0], [3, 2], [4, 0], [4, 1]]).map(([s, fret]) => ({ string: s + extra, fret, midi: std[s + extra] + fret }));
      const tabText = T.stringNames(std).reverse().map((n, row) => `${n} |-` + run.map(x => (x.string === std.length - 1 - row ? String(x.fret) : '-') + '-').join('') + '|').join('\n');
      return [
        head(readView.title(), onBass ? 'The neck and tab: what each line, dot and number means' : 'The neck, a chord diagram and tab: what each line, dot and number means'),
        section('The neck', `This is the picture on most pages: the neck of the ${GT.instrument}, seen from the front.`,
          neck(toneMarkers(tones, { to: 5 }), { to: 5, onPress: pressPlayer(cap, describeNote(tones)), label: 'The notes of C9 in the first five frets' }), cap,
          toneRow(tones, t => h('div', { class: 'tone is-still' }, toneInside(t))),
          points(
            upright ? `The ${count} lines from top to bottom are the strings. The thick low ${lowName} string is on the left, as in a chord diagram.` : `The ${count} lines are the strings. The thick low ${lowName} string is at the bottom, as you see it when you look down at your ${GT.instrument}. The letters at the end name the open strings.`,
            'The numbers along the neck are the frets. A dot before the first fret is an open string.',
            'A dot is a note to play. Tap it to hear it.',
            'The color of a dot says what the note is in the chord or scale. The row under the neck is the key to the colors. The square dot is the root: the note that gives the chord or scale its name.',
            'A faint dot is the same note in another place, outside the shape or position that you look at. A small faint dot is a note of the scale around a chord.',
            'A dot with a ring belongs to two shapes. A dashed dot is a note from outside the scale.',
            'The switch "Labels" changes the text in the dots: note names, degrees, or nothing, to test yourself.',
            'The button under the neck turns it: lying, or upright as a chord diagram. On a phone the lying neck moves sideways under your finger.')),
        section('Degrees and numerals', 'A degree is the place of a note above the root, counted on the major scale. It stays the same in every key, so one shape works on every root.',
          h('dl', { class: 'facts' },
            h('dt', null, '1'), h('dd', null, 'The root.'),
            h('dt', null, '3, ♭3'), h('dd', null, 'The third. A 3 makes a chord major. A ♭3, one fret lower, makes it minor.'),
            h('dt', null, '5'), h('dd', null, 'The fifth. A ♭5 or a ♯5 is one fret lower or higher.'),
            h('dt', null, '♭7, 7'), h('dd', null, 'The seventh of a seventh chord.'),
            h('dt', null, '2, 4, 6'), h('dd', null, 'The other notes of the scale. In a chord they are also written 9, 11 and 13.'),
            h('dt', null, 'I, ii, V7'), h('dd', null, 'Roman numerals name the chords of a key by the degree they stand on. A capital is a major chord, a small letter a minor chord.'))),
        onBass ? null : section('A chord diagram', 'A small upright neck with one shape of a chord. Most chord books use this picture.',
          h('div', { class: 'cards read-cards' },
            h('div', { class: 'card' }, h('h3', null, 'Notes'), h('p', null, 'The open C chord'), diagram(false)),
            h('div', { class: 'card' }, h('h3', null, 'Fingers'), h('p', null, 'The same chord'), diagram(true))),
          points(
            `The strings run from the low ${lowName} on the left to the high e on the right. The frets go down the picture.`,
            'A × above a string means: do not play this string. A dot above the first fret is an open string.',
            'A line joins the notes of one shape.',
            'With the switch "Fingers" the dots show fingers: 1 is the index finger, 2 the middle finger, 3 the ring finger and 4 the little finger. A 1 on several strings is a barre: one finger lies flat over them.')),
        section('Tab', `Tab (tablature) writes music as fret numbers on ${count} lines.`,
          h('div', { class: 'row read-tab' }, h('pre', { class: 'tab', 'aria-label': 'The C major scale as tab' }, tabText),
            playButton('Play', () => { A.silence(); A.notes(run.map(n => n.midi), 'up', 0.4, 0.5); })),
          points(
            `The ${count} lines are the strings, with the thin high ${highName} on top. This is upside down from the ${GT.instrument} in your hands.`,
            'A number is the fret to press on that string. A 0 is the open string.',
            'Read from left to right, one number after the other. Numbers above each other sound together.',
            'Tab does not say how long a note is. Listen to the song, or use the sound of the page.')),
        section(onBass ? 'Positions and shapes' : 'Positions, boxes and CAGED', null,
          points(
            `A position, also named a box, is the part of a scale that the hand reaches from one place: 4 or 5 frets. The positions have the numbers 1 to 5 up the neck, and position 1 starts on the root on the low ${lowName} string.`,
            onBass ? 'A one-octave shape is a scale or a chord from a root up to its octave, under one place of the hand. The finger on the root gives it its name. The same shape works on every root.'
              : 'CAGED is the name for five chord shapes: C, A, G, E and D. Each one is an open chord moved up the neck, and together they cover it.',
            'A triad is a chord of three notes. An inversion is the same chord with another of its notes as the lowest one.')),
        section('Go on', null, h('div', { class: 'chips' },
          h('a', { class: 'chip', href: '#/library/notes' }, 'Notes on the neck: start here'),
          onBass ? h('a', { class: 'chip', href: '#/' + arpeggiosView.link({ chord: T.chordById('major'), root: 'C' }) }, 'The notes of the C chord')
            : h('a', { class: 'chip', href: '#/' + chordsView.link({ chord: T.chordById('major'), root: 'C' }) }, 'The C chord and its five shapes'),
          h('a', { class: 'chip', href: '#/' + scalesView.link({ scale: T.scaleById('minor-pentatonic'), root: 'A', pos: 1 }) }, 'A minor pentatonic, position 1')))
      ];
    }
  };

  // ---------- keys and the circle of fifths ----------
  const KEY_NAMES = T.CIRCLE.flatMap(k => [k, k.alt].filter(Boolean));
  // The angle of the wheel, kept between drawings: a new key turns into place from the last one.
  let lastTurn = null;
  const ivPicked = new Set([0]);
  const keysView = {
    parse(p) {
      const mode = p[1] === 'minor' ? 'minor' : 'major';
      const name = rootFromSlug(p[0]) || (mode === 'minor' ? 'A' : 'C');
      const entry = KEY_NAMES.find(k => (mode === 'major' ? k.major : k.minor) === name) || KEY_NAMES.find(k => T.pcOf(mode === 'major' ? k.major : k.minor) === T.pcOf(name));
      return { mode, key: mode === 'major' ? entry.major : entry.minor, entry };
    },
    link: s => `library/keys/${rootSlug(s.key)}/${s.mode}`,
    title: s => `${s.key} ${s.mode}`,
    render(state) {
      const { key, mode, entry } = state;
      const scale = T.scaleById(mode === 'major' ? 'major' : 'minor');
      const tones = T.tonesOn(key, scale);
      const triads = T.diatonic(key, mode), sevenths = T.diatonic(key, mode, true);
      const cells = T.keyCells(key, mode);
      const circle = circleOfFifths(state, cells);
      const idx = T.CIRCLE.findIndex(k => k === entry || k.alt === entry);
      const relName = mode === 'major' ? entry.minor : entry.major;
      const next = T.CIRCLE[(idx + 1) % 12], prev = T.CIRCLE[(idx + 11) % 12];
      // The same key under its other name, for example F♯ major and G♭ major.
      const twin = T.CIRCLE[idx].alt === entry ? T.CIRCLE[idx] : T.CIRCLE[idx].alt;
      const pick = k => mode === 'major' ? k.major : k.minor;
      const keyLink = (name, m) => h('a', { href: '#/' + keysView.link({ key: name, mode: m }) }, `${name} ${m}`);
      const playChord = c => {
        const pcs = c.chord.toneList.map(t => T.mod(c.pc + t.semi));
        A.silence();
        A.notes([A.bass(c.pc)].concat(T.voiceLead(pcs, null)), 'strum');
      };
      // Chords from outside the key: secondary dominants and borrowed chords. In a minor key, V and V7 too.
      const outside = T.outsideChords(key, mode);
      // A step of a progression is a degree of the key (a number) or the numeral of a chord from outside the key.
      const chordOf = step => typeof step === 'number' ? triads[step - 1] : outside.find(c => c.roman === step);
      const nameOf = steps => steps.map(st => chordOf(st).roman).join('–');
      // Six of each, so the list fills its rows in one, two or three columns. Minor-key songs mostly use the major V.
      const progressions = (mode === 'major'
        ? [[1, 4, 5, 1], [1, 5, 6, 4], [2, 5, 1], [1, 6, 4, 5], [6, 4, 1, 5], [1, '♭VII', 4, 1]]
        : [[1, 4, 'V', 1], [1, 6, 3, 7], [1, 7, 6, 7], [2, 'V7', 1], [1, 6, 7, 1], [1, 4, 7, 3]]).map(steps => [nameOf(steps), steps]);

      // The seven chords in one row. A tap plays the chord, marks it on the circle and shows how to play it.
      // The chords from outside the key work the same way, in rows under it.
      const panel = h('div', { class: 'chord-panel', 'aria-live': 'polite' });
      // The panel above the chords from outside the key changes height with the chord: the tapped button stays in place.
      const chordBtn = c => h('button', { type: 'button', class: 'chord-btn' + kindClass(c.chord), dataset: { roman: c.roman }, 'aria-pressed': String(c === triads[0]), onclick: () => { stopBacking(); GT.keepPlace(() => choose(c)); playChord(c); } }, h('small', null, c.roman), h('b', null, setName(c.name)));
      const strip = h('div', { class: 'chord-strip', role: 'group', 'aria-label': `The chords of ${key} ${mode}` }, triads.map(chordBtn));
      const groups = [...new Set(outside.map(c => c.group))];
      const outsideBox = h('div', { class: 'outside' }, groups.map(g => h('div', { class: 'outside-group' }, h('p', { class: 'small muted' }, g),
        // Rows of even length: five chords go three and two, never four and one.
        h('div', { class: 'chord-row', role: 'group', 'aria-label': g, style: `--cols:${(n => n === 5 || n === 6 ? 3 : n)(outside.filter(c => c.group === g).length)}` }, outside.filter(c => c.group === g).map(chordBtn)))));
      const allBtns = () => [...strip.querySelectorAll('.chord-btn'), ...outsideBox.querySelectorAll('.chord-btn')];
      // What a chord from outside the key does: a secondary dominant leads to the chord after its slash.
      const outsideText = c => {
        const aim = c.roman.split('/')[1], to = aim && triads.find(t => t.roman.toLowerCase() === aim.toLowerCase());
        if (to) return `The V7 of ${aim}: it leads to the chord on ${to.root}.`;
        return c.group.startsWith('From harmonic') ? `From ${key} harmonic minor: its leading tone pulls back to ${key}.` : c.roman === 'IV' ? `Borrowed from ${key} dorian.` : `Borrowed from ${key} minor.`;
      };
      const cellOf = c => { const i = triads.indexOf(c); return i >= 0 ? cells[i] : null; };
      const light = c => {
        allBtns().forEach(b => b.classList.toggle('is-playing', !!c && b.dataset.roman === c.roman));
        circle.hot(c ? cellOf(c) : null);
      };
      function choose(c) {
        allBtns().forEach(b => b.setAttribute('aria-pressed', String(b.dataset.roman === c.roman)));
        circle.hot(cellOf(c));
        const i = triads.indexOf(c);
        const c7 = i >= 0 ? sevenths[i] : null, chordTones = T.tonesOn(c.root, c.chord);
        // The shape nearest to the nut: the open chord when there is one.
        const shape = T.chordShapes(c.root, c.chord.id, openStrings()).slice().sort((a, b) => a.low - b.low)[0];
        const dots = shape ? shape.frets.map((f, s) => {
          if (f === null) return null;
          const t = chordTones.find(x => x.pc === T.mod(openStrings()[s] + f));
          return { string: s, fret: f, label: lib.labels === 'degrees' ? t.label : t.name, kind: FB.degreeKind(t.label) };
        }).filter(Boolean) : [];
        panel.replaceChildren(
          h('div', { class: 'chord-panel-text' },
            h('h3', null, setName(c.name), h('small', null, ` ${c.roman} in ${key} ${mode}`)),
            h('p', null, `${chordTones.map(t => t.name).join(' ')}.`, c7 ? ` With a seventh it is ${c7.name}.` : ` ${outsideText(c)}`),
            h('div', { class: 'row' }, playButton(c.name, () => playChord(c)), c7 ? playButton(c7.name, () => playChord(c7)) : null),
            // A link, not a third button: three buttons break into two rows beside the small neck.
            h('p', { class: 'small' }, onBass ? h('a', { href: '#/' + arpeggiosView.link({ chord: c.chord, root: rootForLink(c.root) }) }, `${c.name} chord tones`)
              : h('a', { href: `#/library/chords/${c.chord.id}/${rootSlug(rootForLink(c.root))}` }, `All ${c.name} shapes`))),
          shape ? miniNeck(dots, shape.low, shape.high, `${c.name}, ${shape.name}`, shape.frets.map((f, s) => f === null ? s : null).filter(s => s !== null)) : null);
      }
      choose(triads[0]);
      circle.hot(null);
      // The bass site: the roots of the seven chords in one place of the neck, each with the numeral of its chord. It is
      // the scale of the key in one octave from the root, with the middle finger on the root in a major key and the
      // index finger in a minor key. A tap on a root plays its chord.
      const rootsNeck = () => {
        const shape = T.octaveShapes(key, scale.toneList, openStrings(), lastFret()).find(x => x.finger === (mode === 'major' ? 2 : 1) && x.low >= 1);
        if (!shape) return null;
        const chordAt = n => n.midi - shape.notes[0].midi === 12 ? triads[0] : triads[shape.notes.indexOf(n)];
        const markers = shape.notes.map(n => ({ string: n.string, fret: n.fret, label: chordAt(n).roman, kind: chordAt(n) === triads[0] ? 'root' : chordAt(n).chord.id === 'major' ? 'fifth' : chordAt(n).chord.id === 'minor' ? 'third' : 'other' }));
        return h('div', { class: 'lib-section' }, h('h2', null, 'The roots on the neck'),
          neck(markers, { from: Math.max(0, shape.low - 1), to: Math.min(lastFret(), Math.max(shape.high + 1, shape.low + 5)), label: `The roots of the chords of ${key} ${mode}`,
            onPress: (st, f) => { const n = shape.notes.find(x => x.string === st && x.fret === f); if (n) { choose(chordAt(n)); playChord(chordAt(n)); } } }),
          h('p', { class: 'small muted lib-note' }, `Each dot is the root of one chord of ${key} ${mode}, with the numeral of the chord. From a root, the root a fourth higher is on the same fret, one string up: ${mode === 'major' ? 'I to IV, and V to I' : 'i to iv, and v to i'}. The root a fifth higher is two frets above that. The shape is the same in every key: move it to another root. Tap a dot to hear its chord.`));
      };
      // A progression loops, one bar for each chord. The chord that sounds lights up on the circle and in the row.
      const loops = backingList(`keys:${key}:${mode}`, progressions.map(([name, steps], i) => ({
        id: `keys:${key}:${mode}:${i}`, name, steps,
        chords: steps.map(chordOf).map(c => ({ name: c.name, pcs: c.chord.toneList.map(t => T.mod(c.pc + t.semi)) }))
      })), (item, i) => light(i === null ? null : chordOf(item.steps[i])));
      const facts = h('dl', { class: 'facts' },
        h('dt', null, 'Key signature'), h('dd', null, sigText(entry.count)),
        h('dt', null, mode === 'major' ? 'Relative minor' : 'Relative major'), h('dd', null, keyLink(relName, mode === 'major' ? 'minor' : 'major'), ', the same notes'),
        h('dt', null, 'One fifth up'), h('dd', null, keyLink(pick(next), mode), ', one step clockwise'),
        h('dt', null, 'One fifth down'), h('dd', null, keyLink(pick(prev), mode), ', one step counterclockwise'),
        twin ? [h('dt', null, 'Other name'), h('dd', null, keyLink(pick(twin), mode), `, ${sigText(twin.count)}`)] : null);
      return [
        h('div', { class: 'lib-title' }, h('div', null, h('h1', { 'data-big': true }, setName(keysView.title(state))), h('p', { class: 'muted lib-sub' }, sigText(entry.count)))),
        h('div', { class: 'circle-wrap' },
          h('div', { class: 'circle-col' },
            // The switches of the circle in one row above it: the mode of the key, and what the circle shows.
            h('div', { class: 'circle-switches' },
              GT.segmented('Mode', [['major', 'Major'], ['minor', 'Minor']], mode, v => GT.go(keysView.link({ key, mode: v }), true)),
              GT.segmented('Circle shows', [['chords', 'Chords'], ['intervals', 'Intervals']], lib.circleMode === 'intervals' ? 'intervals' : 'chords', v => { saveLib({ circleMode: v }); rerender(); })),
            circle, circle.readout || null,
            h('p', { class: 'circle-note' }, lib.circleMode === 'intervals'
              ? `Each step clockwise is a perfect fifth, so the intervals from ${key} keep their places: P5 beside the key, TT at the bottom. Tap an interval to add its note, and tap it again to take it away. Three or more make the shape of a chord. Play plays them all again, and Clear starts over from ${key}. Tap a note name to make it the 1, or hold it to hear it.`
              : 'Tap a key to turn the circle to it, and hold it to hear its chord. The colored cells are the seven chords of the key.')),
          h('div', { class: 'keys-main' },
            h('div', { class: 'lib-section' }, h('h2', null, 'Chords in the key'), strip, panel),
            onBass ? rootsNeck() : null,
            h('div', { class: 'lib-section' }, h('div', { class: 'section-head' }, h('h2', null, 'Common progressions'), tempoCtl()),
              h('p', null, 'Tap one to loop it, one bar for each chord. Tap it again to stop.'), loops,
              h('p', { class: 'small muted', style: 'margin:12px 0 6px' }, 'Which scale fits? Open a progression in Scales for chords:'),
              h('div', { class: 'chips' }, progressions.map(([text, steps]) => h('a', { class: 'chip', href: '#/' + fitView.link({ chords: steps.map(chordOf).map(c => ({ root: rootForLink(c.root), chord: c.chord })) }) }, text))),
              !VIEWS.changes ? null : h('p', { class: 'small muted', style: 'margin:12px 0 6px' }, onBass ? 'Or get a bass line through one:' : 'Or play one as triads, chord to chord:'),
              !VIEWS.changes ? null : h('div', { class: 'chips' }, progressions.map(([text, steps]) => h('a', { class: 'chip', href: '#/' + (onBass ? lineView.link({ chords: steps.map(chordOf).map(c => ({ root: rootForLink(c.root), chord: c.chord })) }) : changesView.link({ chords: steps.map(chordOf).map(c => ({ root: rootForLink(c.root), chord: triadOf(c.chord) })), set: '123' })) }, text)))),
            h('div', { class: 'lib-section' }, h('h2', null, 'Outside the key'),
              h('p', null, mode === 'minor'
                ? `Most songs in a minor key make v a major chord: V (${T.spell(key, '5')}) from the harmonic minor, often with its seventh. A secondary dominant leads into the chord after the slash.`
                : 'A secondary dominant is the V7 of another chord of the key: it leads into the chord after the slash. Borrowed chords come from the minor key on the same root.'),
              outsideBox))),
        practice('keys'),
        h('div', { class: 'keys-more' },
          h('div', { class: 'lib-section' }, h('h2', null, 'Scale'),
            toneRow(tones, t => h('button', { type: 'button', class: 'tone', onclick: () => A.note(48 + T.mod(T.pcOf(key) - 48) + t.semi) }, toneInside(t))),
            h('p', { style: 'margin-top:12px' }, h('a', { href: `#/library/scales/${scale.id}/${rootSlug(rootForLink(key))}` }, `Show ${key} ${lowerName(scale.name)} on the neck`)),
            pianoBox('keys', tones.concat(Object.assign({}, tones[0], { semi: 12 })), key, 'C major uses only the white keys. Each step around the circle changes one note of the scale.')),
          h('div', { class: 'lib-section' }, h('h2', null, 'Facts'), facts))
      ];
    }
  };
  function sigText(count, short) {
    if (count === 0) return short ? 'none' : 'No sharps or flats';
    const list = T.signature(count);
    if (short) return `${Math.abs(count)}${count > 0 ? '♯' : '♭'}`;
    return `${Math.abs(count)} ${count > 0 ? 'sharp' : 'flat'}${Math.abs(count) > 1 ? 's' : ''}: ${list.join(' ')}`;
  }
  // Sharps (plus) or flats (minus) in the major scale of a key name, also for names such as C♭.
  const sigCount = name => T.tonesOn(name, T.scaleById('major')).reduce((n, t) => n + (t.name.match(/♯/g) || []).length - (t.name.match(/♭/g) || []).length, 0);
  // Three rings: major keys, their relative minors, and the vii° of the major key at each position.
  // The wheel turns, so the chosen key is always at the top. The colored cells there are the seven chords of the key,
  // each with its Roman numeral: IV, I and V outside, ii, vi and iii inside, vii° below.
  // A tap runs onTap. Touch and hold for about half a second, or a right-click, runs onHold, and the tap after a hold
  // does nothing. Moving the finger cancels the hold, so scrolling the page does not play.
  function holdOrTap(el, onTap, onHold) {
    let timer = null, held = false, x0 = 0, y0 = 0;
    const cancel = () => clearTimeout(timer);
    el.addEventListener('pointerdown', e => {
      if (e.button) return;
      held = false; x0 = e.clientX; y0 = e.clientY;
      cancel();
      timer = setTimeout(() => { held = true; onHold(); }, 450);
    });
    el.addEventListener('pointermove', e => { if (Math.hypot(e.clientX - x0, e.clientY - y0) > 10) cancel(); });
    for (const type of ['pointerup', 'pointercancel', 'pointerleave']) el.addEventListener(type, cancel);
    el.addEventListener('click', e => { if (held) { held = false; e.preventDefault(); e.stopPropagation(); return; } onTap(); });
    // A phone may send its own menu event on a long press: the hold has played already.
    el.addEventListener('contextmenu', e => { e.preventDefault(); if (held) return; cancel(); held = true; onHold(); });
  }
  function circleOfFifths(state, cells) {
    const NS = 'http://www.w3.org/2000/svg';
    const svg = document.createElementNS(NS, 'svg');
    svg.setAttribute('viewBox', '-212 -212 424 424');
    svg.setAttribute('class', 'circle');
    svg.setAttribute('role', 'group');
    svg.setAttribute('aria-label', `Circle of fifths, turned to ${state.key} ${state.mode}. The colored cells at the top are the seven chords of the key. Clockwise is a fifth up.`);
    const el = (name, attrs, parent) => { const n = document.createElementNS(NS, name); for (const [k, v] of Object.entries(attrs)) n.setAttribute(k, v); (parent || svg).appendChild(n); return n; };
    const STEP = Math.PI / 6;
    // Two rings: the major keys outside, their relative minors inside. The middle names the key.
    const HUB = 82;
    const RINGS = { major: [148, 208, 178], minor: [HUB, 148, 116] };
    const pt = (r, a) => `${(r * Math.sin(a)).toFixed(2)} ${(-r * Math.cos(a)).toFixed(2)}`;
    const arc = (r1, r2, a1, a2) => `M ${pt(r2, a1)} A ${r2} ${r2} 0 0 1 ${pt(r2, a2)} L ${pt(r1, a2)} A ${r1} ${r1} 0 0 0 ${pt(r1, a1)} Z`;
    const tonic = cells[0];
    const inKey = new Map(cells.map(c => [`${c.ring}:${c.pos}`, c]));
    const paths = new Map();
    const wheel = el('g', { class: 'wheel' });
    // Text lines per ring: numeral, name, signature (offsets from the middle of the cell).
    const LAYOUT = { major: [[null, 2, 19], [-14, 5, 20]], minor: [[null, 6], [-8, 13]] };
    T.CIRCLE.forEach((k, i) => {
      const a = i * STEP;
      for (const ring of ['major', 'minor']) {
        const c = inKey.get(`${ring}:${i}`);
        const [r1, r2, mid] = RINGS[ring];
        const d = arc(r1, r2, a - STEP / 2, a + STEP / 2);
        paths.set(`${ring}:${i}`, d);
        const isKey = ring === 'major' && lib.circleMode === 'intervals' && T.pcOf(k.major) === T.pcOf(state.key);
        const g = el('g', { class: `cell ring-${ring}${c ? ' in-key' + kindClass(c.chord) : ''}${c === tonic ? ' is-tonic' : ''}${isKey ? ' is-key' : ''}` }, wheel);
        el('path', { d }, g);
        const x = (mid * Math.sin(a)).toFixed(1), y = -mid * Math.cos(a);
        // The words turn back by the angle of the wheel, around the middle of their cell, so they stay upright.
        const words = el('g', { class: 'cell-text', style: `transform-origin:${x}px ${y.toFixed(1)}px` }, g);
        const text = (cls, dy, value) => { const t = el('text', { x, y: (y + dy).toFixed(1), class: cls }, words); if (cls === 't-name') setSvgName(t, value); else t.textContent = value; };
        // The intervals view shows no chords, so every cell uses the plain layout: a change of mode then moves no name.
        const framed = c && lib.circleMode !== 'intervals';
        const [numY, nameY, sigY] = LAYOUT[ring][framed ? 1 : 0];
        if (framed) text('t-num', numY, c.roman);
        // In the intervals view a note is spelled from the key: G♯ in E major, not A♭.
        const spelled = isKey || (ring === 'major' && lib.circleMode === 'intervals') ? T.spell(state.key, ['1', '♭2', '2', '♭3', '3', '4', '♭5', '5', '♭6', '6', '♭7', '7'][T.mod(T.pcOf(k.major) - T.pcOf(state.key))]) : null;
        text('t-name', nameY, spelled || (c ? c.name : ring === 'major' ? (k.alt ? `${k.major}/${k.alt.major}` : k.major) : `${k.minor}m`));
        // Keys such as G♯ major (8♯) exist only in theory, so their cell shows no signature.
        if (ring === 'major' && !(c && Math.abs(sigCount(c.root)) > 7)) text('t-sig', sigY, c ? sigText(sigCount(c.root), true) : k.alt ? `${sigText(k.count, true)}/${sigText(k.alt.count, true)}` : sigText(k.count, true));
        // Every cell turns the circle to its key, the cell of the diminished chord too: it turns to the minor key on its root.
        const pick = e => ring === 'major' ? e.major : e.minor;
        const entry = c && k.alt && pick(k.alt) === c.root ? k.alt : k;
        const target = pick(entry);
        g.setAttribute('role', 'link');
        g.setAttribute('tabindex', '0');
        g.setAttribute('aria-label', lib.circleMode === 'intervals' ? `${target}: make it the 1, ${target} ${state.mode}. Space plays it.` : `${target} ${ring}${c ? `, ${c.roman} in ${state.key} ${state.mode}` : ''}, ${sigText(entry.count)}. Space plays ${c ? c.name : `${target}${ring === 'minor' ? 'm' : ''}`}.`);
        // A key cell turns the circle to its key. In the intervals view the note becomes the 1 of the key, in the same mode.
        // The link uses the name the key page gives that note in the mode, so a minor key gets its own spelling.
        const open = () => lib.circleMode === 'intervals' ? GT.go(keysView.link(keysView.parse([rootSlug(target), state.mode])), true) : GT.go(keysView.link({ key: target, mode: ring }), true);
        // Touch and hold (or right-click) plays the chord of the cell and does not turn the circle. In the intervals view
        // it plays the note.
        const sound = () => {
          A.silence();
          if (lib.circleMode === 'intervals') { A.note(60 + T.mod(T.pcOf(target) - 60), 0, 1.2); return; }
          const chord = c ? c.chord : T.chordById(ring === 'minor' ? 'minor' : 'major'), root = c ? c.pc : T.pcOf(target);
          A.notes([A.bass(root)].concat(T.voiceLead(chord.toneList.map(t => T.mod(root + t.semi)), null)), 'strum');
          svg.flash(`${ring}:${i}`);
        };
        holdOrTap(g, open, sound);
        g.addEventListener('keydown', e => { if (e.key === 'Enter') { e.preventDefault(); open(); } else if (e.key === ' ') { e.preventDefault(); sound(); } });
      }
    });
    // Intervals: the inner rings give way to the interval of each note from the key, which keep their places because
    // the key is always at the top. A tap on a note, or on its interval, adds it to a shape; the middle names it.
    if (lib.circleMode === 'intervals') {
      svg.classList.add('is-intervals');
      const tonicPc = T.pcOf(state.key);
      const KIND = s => FB.degreeKind(T.intervalBySemi(s).label === 'TT' ? '♭5' : ({ 0: '1', 1: '♭2', 2: '2', 3: '♭3', 4: '3', 5: '4', 6: '♭5', 7: '5', 8: '♭6', 9: '6', 10: '♭7', 11: '7' })[s]);
      const semiAt = k => (k * 7) % 12;
      // The picked intervals stay when the key changes: the shape stays, and its notes move to the new key.
      const picked = ivPicked;
      const layer = el('g', { class: 'iv-layer' });
      const shape = el('path', { class: 'iv-shape' }, layer);
      const dots = el('g', {}, layer);
      const cellsIv = [];
      for (let k = 0; k < 12; k++) {
        const a = k * STEP, s = semiAt(k);
        const g = el('g', { class: `iv-cell kind-${KIND(s)}`, role: 'button', tabindex: '0', 'aria-pressed': String(k === 0), 'aria-label': `${T.intervalBySemi(s).name}: ${T.PC_PLAIN[T.mod(tonicPc + s)]}` }, layer);
        el('path', { d: arc(HUB, 148, a - STEP / 2, a + STEP / 2) }, g);
        const [x, y] = [116 * Math.sin(a), -116 * Math.cos(a)];
        el('text', { x: x.toFixed(1), y: (y + 5).toFixed(1), class: 't-iv' }, g).textContent = s === 0 ? 'P1' : T.intervalBySemi(s).short;
        const toggle = () => { if (k) { if (picked.has(k)) picked.delete(k); else picked.add(k); } draw(true); };
        g.addEventListener('click', toggle);
        g.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); toggle(); } });
        cellsIv.push(g);
      }
      layer.appendChild(shape); layer.appendChild(dots);
      // The names go under the circle, so the middle stays free for the shape.
      const big = h('b'), small = h('span');
      const midisOf = () => { const base = 48 + T.mod(tonicPc - 48); return [...picked].map(k => base + semiAt(k)).sort((a, b) => a - b); };
      // Play: the notes one by one from the key, then together. Clear: back to the key alone.
      const playAll = () => {
        const m = midisOf();
        A.silence();
        m.forEach((x, i) => A.note(x, i * 0.42, 0, 0.5));
        if (m.length > 1) m.forEach((x, i) => A.note(x, m.length * 0.42 + 0.25 + i * 0.07, 1.6, Math.min(0.4, 0.74 / Math.sqrt(m.length))));
      };
      const clearBtn = h('button', { type: 'button', class: 'btn btn-text', onclick: () => { picked.clear(); picked.add(0); draw(false); } }, 'Clear');
      svg.readout = h('div', { class: 'iv-panel' }, h('p', { class: 'iv-readout', 'aria-live': 'polite' }, big, small),
        h('div', { class: 'row iv-actions' }, playButton('Play', playAll), clearBtn));
      // The shape is drawn in the middle, which is free in this view.
      const R = 64;
      const draw = sound => {
        const ks = [...picked].sort((a, b) => a - b);
        cellsIv.forEach((g, k) => g.setAttribute('aria-pressed', String(picked.has(k))));
        clearBtn.disabled = ks.length < 2;
        const p = k => [R * Math.sin(k * STEP), -R * Math.cos(k * STEP)];
        // Straight sides between the notes, in their order around the circle.
        const d = ks.length > 1 ? ks.map(p).map(([x, y], i) => `${i ? 'L' : 'M'} ${x.toFixed(1)} ${y.toFixed(1)}`).join(' ') + (ks.length > 2 ? ' Z' : '') : '';
        shape.setAttribute('d', d);
        shape.classList.toggle('is-open', ks.length === 2);
        shape.classList.remove('is-new'); void shape.getBBox; requestAnimationFrame(() => shape.classList.add('is-new'));
        dots.replaceChildren();
        ks.forEach(k => { const [x, y] = p(k); el('circle', { cx: x.toFixed(1), cy: y.toFixed(1), r: 6, class: `iv-dot kind-${KIND(semiAt(k))}` }, dots); });
        // Notes and intervals in the order of their pitch above the key.
        const up = ks.slice().sort((a, b) => semiAt(a) - semiAt(b));
        const pcs = up.map(k => T.mod(tonicPc + semiAt(k)));
        const names = up.map(k => T.spell(state.key, ({ 0: '1', 1: '♭2', 2: '2', 3: '♭3', 4: '3', 5: '4', 6: '♭5', 7: '5', 8: '♭6', 9: '6', 10: '♭7', 11: '7' })[semiAt(k)]));
        const ivs = up.map(k => k ? T.intervalBySemi(semiAt(k)).short : 'P1');
        const found = ks.length > 2 ? T.chordsFrom(pcs, tonicPc).find(c => !c.inversion) : null;
        if (ks.length === 1) { big.textContent = `Intervals from ${state.key}`; small.textContent = 'Tap an interval to add its note.'; }
        else if (ks.length === 2) { const iv = T.intervalBySemi(semiAt(ks[1])); big.textContent = `${iv.name}: ${names.join(' to ')}`; small.textContent = `${Math.min(ks[1], 12 - ks[1])} step${Math.min(ks[1], 12 - ks[1]) > 1 ? 's' : ''} apart on the circle.`; }
        else { big.textContent = found ? `${found.root} ${lowerName(found.chord.name)}` : names.join(' '); small.textContent = `${found ? found.name + ': ' : ''}${names.join(' ')}, ${ivs.join(' ')}`; }
        if (sound && ks.length > 1) {
          const base = 48 + T.mod(tonicPc - 48), midis = ks.map(k => base + semiAt(k)).sort((a, b) => a - b);
          A.silence();
          if (ks.length === 2) A.notes(midis, 'up'); else A.notes(midis, 'strum');
        }
      };
      svg._drawIntervals = () => draw(false);
    }
    // Marks one chord of the key, for example while it plays. It turns with the wheel.
    const hot = el('path', { class: 'hot', visibility: 'hidden' }, wheel);
    svg.hot = c => {
      if (!c) { hot.setAttribute('visibility', 'hidden'); return; }
      hot.setAttribute('d', paths.get(`${c.ring}:${c.pos}`));
      hot.setAttribute('visibility', 'visible');
    };
    // A held cell lights up while its chord sounds.
    let flashTimer = null;
    svg.flash = key => {
      clearTimeout(flashTimer);
      hot.setAttribute('d', paths.get(key));
      hot.setAttribute('visibility', 'visible');
      flashTimer = setTimeout(() => hot.setAttribute('visibility', 'hidden'), 1200);
    };
    el('circle', { r: HUB - 2, class: 'hub' });
    const hubName = el('text', { y: 0, class: 't-hub' }), hubSub = el('text', { y: 21, class: 't-hub-sub' }), hubSig = el('text', { y: 40, class: 't-hub-sig' });
    setSvgName(hubName, state.key);
    hubSub.textContent = state.mode;
    hubSig.textContent = state.entry.count === 0 ? 'no ♯ or ♭' : sigText(state.entry.count, true);
    if (svg._drawIntervals) { svg.appendChild(svg.querySelector('.iv-layer')); svg._drawIntervals(); }
    // Turn the short way round from the last key.
    // In the intervals view the note of the key itself goes to the top of the outer ring, also in a minor key.
    const target = lib.circleMode === 'intervals' ? -((T.pcOf(state.key) * 7) % 12) * 30 : -tonic.pos * 30;
    const turn = lastTurn === null ? target : lastTurn + (((target - lastTurn) % 360 + 540) % 360 - 180);
    svg.style.setProperty('--turn', `${lastTurn === null ? turn : lastTurn}deg`);
    if (lastTurn !== null && lastTurn !== turn) requestAnimationFrame(() => requestAnimationFrame(() => svg.style.setProperty('--turn', `${turn}deg`)));
    lastTurn = turn;
    return svg;
  }

  // ---------- notes ----------
  const notesView = {
    parse(p) { return { mode: ['all', 'naturals'].includes(p[0]) ? p[0] : rootFromSlug(p[0]) ? 'one' : 'naturals', note: rootFromSlug(p[0]) || null }; },
    link: s => `library/notes/${s.mode === 'one' ? rootSlug(s.note) : s.mode}`,
    title: s => s.mode === 'one' ? `Every ${s.note} on the neck` : 'Notes on the neck',
    render(state) {
      const cap = caption();
      const tuning = openStrings();
      const markers = [];
      for (let s = 0; s < tuning.length; s++) for (let f = 0; f <= lastFret(); f++) {
        const pc = T.mod(tuning[s] + f), name = T.PC_PLAIN[pc];
        if (state.mode === 'naturals' && name.length > 1) continue;
        if (state.mode === 'one' && pc !== T.pcOf(state.note)) continue;
        markers.push({ string: s, fret: f, label: state.mode === 'one' ? state.note : name, kind: state.mode === 'one' ? 'root' : name.length > 1 ? 'ghost' : 'other' });
      }
      const one = state.mode === 'one' ? T.pcOf(state.note) : -1;
      // The keyboard shows the same choice: the natural notes are its white keys.
      const keys = T.PC_PLAIN.map((name, pc) => ({ name, label: name, semi: pc, kind: state.mode === 'one' ? 'root' : name.length > 1 ? 'ghost' : 'other' }))
        .filter(t => state.mode === 'all' || (state.mode === 'naturals' ? t.name.length === 1 : t.semi === one))
        .flatMap(t => state.mode === 'one' ? [Object.assign({}, t, { name: state.note }), Object.assign({}, t, { name: state.note, semi: t.semi + 12 })] : [t]);
      return [
        head(notesView.title(state), state.mode === 'one' ? 'The same note repeats 12 frets higher on each string.' : 'Learn the natural notes first. The sharps and flats sit between them.'),
        controls(
          ctl('Show', GT.segmented('Show', [['naturals', 'Natural notes'], ['all', 'All notes']], state.mode, v => GT.go(notesView.link({ mode: v }), true)), 'ctl-plain'),
          rootCtl({ root: state.mode === 'one' ? state.note : null }, { link: s => notesView.link({ mode: 'one', note: s.root }) }, 'One note'),
          fretsCtl(rerender)),
        neck(markers, { onPress: pressPlayer(cap, describeNote(null)), label: notesView.title(state) }),
        cap,
        practice('notes'),
        pianoBox('notes', keys, 'C', `B to C and E to F have no black key between them. On the ${GT.instrument} they are one fret apart, and all other natural notes are two frets apart.`),
        section('Ways to remember', null, h('dl', { class: 'facts' },
          usualTuning() ? [h('dt', null, 'Octave shape'), h('dd', null, thirdGap() ? 'Two strings higher and two frets up. Across the B string it is three frets up.' : 'Two strings higher and two frets up, from every string.')] : null,
          h('dt', null, 'Fret 12'), h('dd', null, 'Every string starts again: the notes repeat 12 frets higher.'),
          usualTuning() ? [h('dt', null, 'Fret 5'), h('dd', null, thirdGap() ? 'Fret 5 of one string is the next open string. On the G string it is fret 4.' : 'Fret 5 of one string is the next open string.')] : null,
          h('dt', null, 'Half steps'), h('dd', null, 'B to C and E to F are one fret apart. All other natural notes are two frets apart.')))
      ];
    }
  };

  // ---------- name these notes ----------
  // The other way round: you tap notes on the neck and the page names the chord and the scales that hold them.
  // The places are in the link, so a set of notes can be shared: "1.3-2.2-3.0" is string.fret, and the low E string is 0.
  // The extra low string of a guitar with seven strings or a bass with five is "x": a link then shows the same
  // notes with and without that string.
  // A place beyond the frets on screen is dropped: a note you cannot see must not change the name.
  const nameView = {
    parse(p) {
      const extra = GT.extraStrings();
      const places = (p[0] || '').split('-').map(x => x.split('.')).map(([s, f]) => [s === 'x' ? extra - 1 : Number(s) + extra, Number(f)])
        .filter(([s, f]) => Number.isInteger(s) && Number.isInteger(f) && s >= 0 && s < GT.strings() && f >= 0 && f <= lastFret());
      return { places };
    },
    link: s => 'library/name' + (s.places.length ? '/' + s.places.map(([string, fret]) => `${string < GT.extraStrings() ? 'x' : string - GT.extraStrings()}.${fret}`).join('-') : ''),
    title: () => LOOKUP.title,
    render(state) {
      let places = state.places.slice(), showAll = false;
      const tuning = openStrings();
      // Labels of this page: note names, degrees in the chord that was found, or intervals from the first note you tapped.
      const mode = ['notes', 'degrees', 'intervals'].includes(lib.nameLabels) ? lib.nameLabels : lib.labels === 'degrees' ? 'degrees' : 'notes';
      const neckSlot = h('div'), result = h('div', { class: 'named', 'aria-live': 'polite' });
      const sorted = () => places.map(([s, f]) => ({ string: s, fret: f, midi: tuning[s] + f })).sort((a, b) => a.midi - b.midi);
      const row = (href, name, text, tag) => h('a', { class: 'found', href: '#/' + href }, h('span', { class: 'found-text' }, h('b', null, name), text ? h('small', null, text) : null), tag ? h('span', null, tag) : null);
      const draw = () => {
        const notes = sorted(), pcs = [...new Set(notes.map(n => T.mod(n.midi)))];
        const bass = notes.length ? T.mod(notes[0].midi) : 0;
        const chords = pcs.length > 1 ? T.chordsFrom(pcs, bass) : [];
        const near = pcs.length > 1 && !chords.length ? T.chordsFrom(pcs, bass, 1).slice(0, 6) : [];
        const scales = pcs.length > 2 ? T.scalesWith(pcs, bass) : [];
        // The first chord colors the notes: its root is the square.
        const best = chords[0] ? T.tonesOn(chords[0].root, chords[0].chord) : [];
        const chordTone = pc => best.find(t => t.pc === pc) || { name: T.PC_PLAIN[pc], label: '', kind: 'other' };
        // Intervals: every note is measured from the first note you tapped, upward and in any octave.
        // That note is the square, with a ring, and it stays the measure when a lower note joins.
        const first = places.length ? { string: places[0][0], fret: places[0][1], midi: tuning[places[0][0]] + places[0][1] } : null;
        const stepOf = n => { const up = T.mod(n.midi - first.midi); return up === 0 && n.midi !== first.midi ? T.intervalBySemi(12) : T.intervalBySemi(up); };
        const fromFirst = pc => { const iv = T.intervalBySemi(T.mod(pc - first.midi)); return { pc, name: T.PC_PLAIN[pc], label: iv.short, long: iv.name, kind: FB.degreeKind(iv.label) }; };
        const toneOf = mode === 'intervals' ? fromFirst : chordTone;
        const markers = notes.map(n => {
          const t = toneOf(T.mod(n.midi));
          if (mode !== 'intervals') return { string: n.string, fret: n.fret, label: mode === 'degrees' && t.label ? t.label : t.name, kind: kindOf(t), title: t.label ? `${t.name}, ${t.label}` : t.name };
          const iv = stepOf(n);
          return { string: n.string, fret: n.fret, label: iv.short, kind: t.kind, ring: n.string === first.string && n.fret === first.fret, title: `${t.name}, ${iv.name.toLowerCase()} from ${T.PC_PLAIN[T.mod(first.midi)]}` };
        });
        // "All places": the same notes everywhere else on the neck, faint. A set of notes becomes a map of the neck.
        const tapped = new Set(notes.map(n => `${n.string}:${n.fret}`));
        if (lib.nameAll) for (let s = 0; s < tuning.length; s++) for (let f = 0; f <= lastFret(); f++) {
          const pc = T.mod(tuning[s] + f);
          if (!pcs.includes(pc) || tapped.has(`${s}:${f}`)) continue;
          const t = toneOf(pc);
          markers.push({ string: s, fret: f, label: mode === 'notes' || !t.label ? t.name : t.label, kind: 'ghost', title: t.name });
        }
        neckSlot.replaceChildren(neck(markers, { onPress: toggle, label: 'Tap the notes you play' }));
        down.disabled = !notes.length || notes.some(n => n.fret === 0); up.disabled = !notes.length || notes.some(n => n.fret >= lastFret());
        const out = [];
        if (!notes.length) out.push(h('p', { class: 'muted' }, 'No notes yet. For a chord, tap one note on each string you play. For a scale, tap every note of the run.'));
        else {
          // In the row the notes go up from the first one in the intervals mode, and from the lowest one in the other modes.
          const inRow = mode === 'intervals' ? pcs.slice().sort((a, b) => T.mod(a - first.midi) - T.mod(b - first.midi)) : pcs;
          out.push(toneRow(inRow.map(toneOf), t => h('div', { class: 'tone is-still', title: t.long || null }, h('i', { class: 'swatch' + (kindOf(t) === 'root' ? ' is-root' : ''), style: `background:${swatchColor(t)}` }), h('b', null, mode === 'notes' || !t.label ? t.name : t.label), h('span', null, mode === 'notes' ? t.label || ' ' : t.label ? t.name : ' ')), 'The notes you chose'));
          if (pcs.length === 1) out.push(h('p', { class: 'muted named-note' }, 'One note. Tap one more for an interval, or two more for a chord.'),
            h('div', { class: 'found-list' }, row(notesView.link({ mode: 'one', note: T.PC_PLAIN[pcs[0]] }), `Every ${T.PC_PLAIN[pcs[0]]} on the neck`, null, 'Notes')));
          if (mode === 'intervals' && pcs.length > 1) {
            const from = T.PC_PLAIN[T.mod(first.midi)];
            out.push(h('h2', null, `Intervals from ${from}`), h('p', { class: 'muted named-note' }, `${from} is the first note you tapped. Each note shows its interval above ${from}, in any octave.`),
              h('div', { class: 'found-list' }, inRow.filter(pc => pc !== T.mod(first.midi)).map(pc => { const iv = T.intervalBySemi(T.mod(pc - first.midi)); return row(intervalsView.link({ interval: iv, root: from }), iv.name, `${from} up to ${T.PC_PLAIN[pc]}, ${iv.semi} ${iv.semi === 1 ? 'fret' : 'frets'} on one string`, iv.short); })));
          } else if (pcs.length === 2) {
            const iv = T.intervalBySemi(T.mod(pcs.find(pc => pc !== bass) - bass)), from = T.PC_PLAIN[bass];
            out.push(h('h2', null, 'Interval'), h('div', { class: 'found-list' }, row(intervalsView.link({ interval: iv, root: from }), iv.name, `${from} up to ${T.spell(from, iv.semi === 6 ? '♭5' : iv.label)}`, 'Interval')));
          }
          if (chords.length) out.push(h('h2', null, chords.length > 1 ? 'Chords' : 'Chord'), h('div', { class: 'found-list' }, chords.map(c => row(
            chordsView.link({ chord: c.chord, root: c.root, bass: c.inversion ? T.PC_PLAIN[T.mod(bass)] : null }), c.name,
            `${c.root} ${lowerName(c.chord.name)}${c.inversion ? `, ${T.tonesOn(c.root, c.chord)[c.inversion].name} in the bass` : ''}`, c.inversion ? null : 'Root in the bass'))));
          else if (pcs.length > 1) out.push(h('h2', null, 'Chord'), h('p', { class: 'muted' }, near.length ? 'No chord of the Library has exactly these notes. One more note gives:' : 'No chord of the Library has these notes.'),
            near.length ? h('div', { class: 'found-list' }, near.map(c => row(chordsView.link({ chord: c.chord, root: c.root }), c.name, `with ${c.missing.join(' ')}`, null))) : null);
          if (pcs.length > 2) {
            const shown = showAll ? scales : scales.slice(0, 6);
            out.push(h('h2', null, 'Scales with these notes'),
              scales.length ? h('div', { class: 'found-list' }, shown.map(x => row(scalesView.link({ scale: x.scale, root: x.root }), `${x.root} ${lowerName(x.scale.name)}`,
                x.exact ? 'These are all its notes' : `${pcs.length} of its ${x.scale.toneList.length} notes`, x.onBass ? 'Starts on the lowest note' : null)))
                : h('p', { class: 'muted' }, 'No scale of the Library holds all these notes.'),
              scales.length > shown.length ? h('button', { type: 'button', class: 'btn btn-text', onclick: () => { showAll = true; draw(); } }, `Show ${scales.length - shown.length} more`) : null);
          }
        }
        result.replaceChildren(...out.filter(Boolean));
        play.disabled = clear.disabled = !notes.length;
      };
      // A tap adds a note or takes it away. The page is not drawn again, so the sound and your place on it stay.
      function toggle(s, f, midi) {
        const at = places.findIndex(([ps, pf]) => ps === s && pf === f);
        if (at >= 0) places.splice(at, 1); else { places.push([s, f]); A.note(midi, 0, 0, 0.55); }
        showAll = false;
        const href = nameView.link({ places });
        GT.setLink('#/' + href);
        saveLib({ last: Object.assign({}, lib.last, { name: { href, title: LOOKUP.title } }) });
        draw();
        const again = neckSlot.querySelector(`.fb-pos[data-string="${s}"][data-fret="${f}"]`);
        if (again) again.focus({ preventScroll: true });
      }
      const play = h('button', { type: 'button', class: 'btn', onclick: () => FB.sound(neckSlot, sorted()) }, '▶ Play');
      // Move every note one fret down or up: the same shape in the next key.
      const move = by => {
        places = places.map(([s, f]) => [s, f + by]);
        showAll = false;
        const href = nameView.link({ places });
        GT.setLink('#/' + href);
        saveLib({ last: Object.assign({}, lib.last, { name: { href, title: LOOKUP.title } }) });
        draw();
        FB.sound(neckSlot, sorted());
      };
      const down = h('button', { type: 'button', class: 'btn btn-icon', 'aria-label': 'All notes one fret lower', onclick: () => move(-1) }, '−');
      const up = h('button', { type: 'button', class: 'btn btn-icon', 'aria-label': 'All notes one fret higher', onclick: () => move(1) }, '+');
      const everywhere = h('button', { type: 'button', class: 'chip chip-toggle', 'aria-pressed': String(!!lib.nameAll), title: 'Show the same notes in every other place of the neck', onclick: () => { saveLib({ nameAll: !lib.nameAll }); everywhere.setAttribute('aria-pressed', String(!!lib.nameAll)); draw(); } }, 'All places');
      const clear = h('button', { type: 'button', class: 'btn btn-text', onclick: () => { places = []; GT.setLink('#/library/name'); saveLib({ last: Object.assign({}, lib.last, { name: null }) }); draw(); } }, 'Clear');
      draw();
      return [
        head(LOOKUP.title, 'Tap notes on the neck. The page names the chord, and the scales that hold the notes.', [play, clear]),
        h('div', { class: 'lib-stage lib-stage-taps' }, controls(ctl('Labels', GT.segmented('Labels', [['notes', 'Notes'], ['degrees', 'Degrees'], ['intervals', 'Intervals']], mode, v => { saveLib({ nameLabels: v }); rerender(); }), 'ctl-plain'),
          ctl('Show', everywhere, 'ctl-plain'), ctl('Move', h('span', { class: 'stepper' }, down, h('output', null, '1 fret'), up), 'ctl-plain ctl-named'), fretsCtl(rerender)), neckSlot),
        h('p', { class: 'small muted', style: 'margin-top:6px' }, 'Tap a note to add it. Tap it again to take it away. "All places" shows the same notes on the whole neck, and "Move" takes the shape one fret down or up.'),
        result
      ];
    }
  };

  // ---------- rhythm ----------
  // library/rhythm/strum/<pattern> and library/rhythm/count/<lesson>. A strumming pattern loops with two open chords,
  // one bar each, and the grid marks the stroke that sounds. A counting lesson shows bars of rhythm with their count,
  // and each bar plays with a count-in.
  const R = GT.rhythm;
  const STRUM_CHORDS = T.OPEN_CHORDS.map(o => ({ name: T.chordName(o.root, T.chordById(o.chord)), o }));
  const strumChord = name => STRUM_CHORDS.find(c => c.name === name) || STRUM_CHORDS[0];
  // The chords of the loop: two to four open chords, one or two bars each.
  // The bass site reads the chords of the loop from a line that you type, so a groove plays over any chords.
  const GROOVE_MAX = 8;
  let grooveNote = '';
  const grooveChords = () => { const got = T.parseChords(lib.grooveChords || 'C G Am F').chords.slice(0, GROOVE_MAX); return got.length ? got : T.parseChords('C G Am F').chords; };
  const strumList = () => onBass ? grooveChords().map(c => T.chordName(c.root, c.chord)) : (lib.strumChords || ['G', 'C']).slice(0, 4).map(n => strumChord(n).name);
  const strumBars = () => lib.strumBars === 2 ? 2 : 1;
  const chordAt = bar => Math.floor(bar / strumBars()) % strumList().length;
  // The bass site starts with the drums on: a bass line is played with a drummer.
  const strumSound = () => ['guitar', 'both', 'drums'].includes(lib.strumSound) ? lib.strumSound : onBass ? 'both' : 'guitar';
  // The patterns of the site: strumming patterns, or the rhythms of a bass.
  const PATTERN_LIST = onBass ? R.BASS_PATTERNS : R.PATTERNS, FIRST_PATTERN = onBass ? R.BASS_PATTERNS[0] : R.PATTERNS[2];
  // Common progressions in open chords.
  const STRUM_PROGRESSIONS = [['G', 'C'], ['G', 'D', 'Em', 'C'], ['C', 'G', 'Am', 'F'], ['Am', 'F', 'C', 'G'], ['G', 'Em', 'C', 'D'], ['C', 'Am', 'Dm', 'G'], ['Em', 'C', 'G', 'D'], ['E', 'A', 'B7', 'A'], ['Am', 'Dm', 'E', 'Am'], ['D', 'G', 'A', 'G']];
  // Open chords sound as they are played: the frets of the shape on the strings of standard tuning.
  const openMidis = o => o.frets.map((f, s) => f === null ? null : T.STANDARD[s] + f).filter(m => m !== null);
  const LESSON_SHORT = { beats: 'Beats', eighths: 'Eighths', rests: 'Rests', dots: 'Dots, ties', sixteenths: 'Sixteenths', triplets: 'Triplets', syncopation: 'Syncopation', signatures: 'Meters', swing: 'Swing' };
  const STRUM_QUICK = onBass ? [['bass-quarters', 'Quarters'], ['bass-eighths', 'Eighths'], ['bass-root-fifth', 'Root and fifth'], ['custom', 'Your patterns']]
    : [['quarters', 'Quarters'], ['eighths', 'Eighths'], ['d-du-udu', 'D – DU – UDU'], ['custom', 'Your patterns']];
  const STRUM_GROUPS = [
    { name: 'Eighths in 4/4', items: PATTERN_LIST.filter(p => p.sub === 2 && p.sig[0] === 4).map(p => [p.id, p.name]) },
    { name: 'Sixteenths', items: PATTERN_LIST.filter(p => p.sub === 4).map(p => [p.id, p.name]) },
    { name: 'Triplets', items: PATTERN_LIST.filter(p => p.sub === 3 && p.sig[0] === 4).map(p => [p.id, p.name]) },
    { name: onBass ? '6/8' : '3/4 and 6/8', items: PATTERN_LIST.filter(p => p.sig[0] !== 4).map(p => [p.id, p.name]) }
  ];
  // The strum that plays. resume: a new pattern was picked while it played, so the new page starts it again.
  // now: the pattern on the page. The loop reads it each bar, so an edit is heard from the next bar on.
  const strum = { on: false, resume: false, now: null, tool: 'strum' };
  // Swing: a ready pattern takes the Swing switch of the page, your pattern keeps its own.
  const swingOf = p => (p.id === 'custom' ? p.swing : p.swing || lib.strumSwing) && p.sub === 2 && !R.compound(p.sig) ? 2 / 3 : 0.5;
  // Your patterns, kept in the browser: each has an id, a name, a grid, its slots and its swing.
  // The one pattern of earlier versions becomes Pattern 1.
  if (!lib.strumMine) saveLib({ strumMine: lib.strumCustom ? [Object.assign({ id: 'p1', name: 'Pattern 1' }, lib.strumCustom)] : [] });
  const mineList = () => lib.strumMine;
  const mineById = id => mineList().find(m => m.id === id);
  const asPattern = m => Object.assign(R.customPattern(m.grid, m.slots, m.swing), { mine: m.id, name: m.name });
  // A new pattern takes the next free number.
  function newMine(fields) {
    let n = 1;
    while (mineList().some(m => m.id === `p${n}` || m.name === `Pattern ${n}`)) n++;
    const m = Object.assign({ id: `p${n}`, name: `Pattern ${n}`, grid: '4-8', slots: 'x.xx.xxx', swing: false }, fields);
    saveLib({ strumMine: mineList().concat(m), strumMineAt: m.id });
    return m;
  }
  // strum/custom opens the pattern you used last; with none, a new one.
  const customOf = id => asPattern(mineById(id) || mineById(lib.strumMineAt) || mineList()[mineList().length - 1] || newMine({}));
  const saveMine = (id, patch) => saveLib({ strumMine: mineList().map(m => m.id === id ? Object.assign({}, m, patch) : m) });
  // The loop reads the tempo, the chords, the click and the pattern each bar, so a change is heard from the next bar on.
  function strumLoop(countIn) {
    const first = strum.now;
    const now = () => strum.now && strum.now.sig.join() === first.sig.join() ? strum.now : first;
    return {
      beats: R.beatsIn(first.sig), bars: 0, countIn: countIn && settings.countIn !== false ? R.beatsIn(first.sig) : 0,
      get clicks() { return lib.strumClick !== false; },
      get barSeconds() { return R.barSeconds(tempo(), first.sig); },
      events: n => {
        const p = now(), st = R.strokes(p);
        const chord = onBass ? grooveChords()[chordAt(n)] : strumChord(strumList()[chordAt(n)]).o;
        const bpm = tempo(), midis = onBass ? [] : openMidis(chord), slot = R.barSeconds(bpm, p.sig) / st.length;
        // On the bass site a stroke is one note: the root in the low octave of the bass, or a degree of the chord
        // above it. The third and the seventh are those of the chord. A pattern can ask for the fifth under the root.
        const low = onBass ? Math.max(GT.tuning()[0], 28) + T.mod(T.pcOf(chord.root) - Math.max(GT.tuning()[0], 28)) : 0;
        const semiOf = test => { const t = onBass && chord.chord.toneList.find(x => x.semi > 0 && x.semi < 12 && test(x.label)); return t ? t.semi : null; };
        const up = { fifth: semiOf(l => /5$/.test(l)) ?? 7, octave: 12, third: semiOf(l => /3$/.test(l)) ?? semiOf(l => l === '4' || l === '2') ?? 4, sixth: 9, seventh: semiOf(l => /7$/.test(l)) ?? 10 };
        const bassNote = s => [s.kind === 'fifth' && p.below && low + up.fifth - 12 >= GT.tuning()[0] ? low + up.fifth - 12 : low + (up[s.kind] || 0)];
        const sound = strumSound();
        // With Drums only the strokes stay silent: they only light the grid, and you play them.
        const strokes = st.map((s, i) => {
          // A strum rings until the next stroke that sounds.
          const next = st.findIndex((x, k) => k > i && x.kind !== 'ghost'), ring = (next < 0 ? st.length : next) - i;
          if (onBass) return { t: R.seconds(s.tick, bpm, p.sig, swingOf(p)), step: i, bar: n, dir: s.dir, accent: s.accent, midis: bassNote(s),
            sound: s.kind === 'ghost' || sound === 'drums' ? 'none' : 'bass', dur: s.kind === 'chuck' ? 0.05 : p.short ? 0.14 : Math.max(0.15, slot * ring * 0.95) };
          return { t: R.seconds(s.tick, bpm, p.sig, swingOf(p)), step: i, bar: n, dir: s.dir, accent: s.accent, midis,
            sound: s.kind === 'ghost' || sound === 'drums' ? 'none' : s.kind === 'hit' ? 'strum' : s.kind,
            dur: p.short ? 0.12 : s.kind === 'bass' ? slot * 2 : Math.max(0.15, slot * ring * 0.95) };
        });
        return sound === 'guitar' ? strokes : strokes.concat(R.drumBeat(p.sig, p.sub).map(d => ({ t: R.seconds(d.tick, bpm, p.sig, swingOf(p)), sound: d.kind })));
      },
      onStep: (i, n) => {
        const g = document.querySelector('.strum-grid'), notes = document.querySelector('.strum-notes svg');
        if (g && g.light) g.light(i);
        if (notes && notes.lightSlot) notes.lightSlot(i);
        document.querySelectorAll('.strum-chord').forEach((c, k) => c.classList.toggle('is-now', k === chordAt(n)));
      }
    };
  }
  // A bar of a lesson loops until you stop it: held tones for the notes, silence for the rests, the notes lit as
  // they sound. It reads the tempo each bar. One bar plays at a time: a new one stops the last.
  let barPlaying = null;
  function stopBar() {
    if (!barPlaying) return;
    barPlaying.svg.light(-1);
    barPlaying.btn.textContent = '▶ Play';
    barPlaying = null;
  }
  function loopBar(svg, btn, sig, events, swing) {
    const was = barPlaying && barPlaying.btn === btn && A.rhythmRunning;
    A.silence();
    stopBar();
    if (was) return;
    const ok = A.startRhythm({ beats: R.beatsIn(sig), get barSeconds() { return R.barSeconds(tempo(), sig); }, bars: 0, countIn: settings.countIn === false ? 0 : R.beatsIn(sig), clicks: true,
      events: () => R.toneEvents(events, tempo(), sig, swing), onStep: i => svg.light(i), onEnd: stopBar });
    if (ok === null) return;
    barPlaying = { svg, btn };
    btn.textContent = '■ Stop';
  }
  const rhythmView = {
    parse(p) {
      if (p[0] === 'count') return { part: 'count', lesson: R.LESSONS.find(l => l.id === p[1]) || R.LESSONS[0] };
      if (p[1] === 'custom' || /^mine-/.test(p[1] || '')) return { part: 'strum', pattern: customOf((p[1] || '').slice(5)) };
      return { part: 'strum', pattern: PATTERN_LIST.find(x => x.id === p[1]) || FIRST_PATTERN };
    },
    link: s => s.part === 'count' ? `tools/rhythm/count/${s.lesson.id}` : `tools/rhythm/strum/${s.pattern.mine ? 'mine-' + s.pattern.mine : s.pattern.id}`,
    title: s => s.part === 'count' ? s.lesson.name : s.pattern.name,
    render(state) {
      const partCtl = ctl('Show', GT.segmented('Rhythm page', [['strum', onBass ? 'Grooves' : 'Strumming'], ['count', 'Counting']], state.part, v => GT.go(rhythmView.link(rhythmView.parse([v])), true)), 'ctl-plain');
      // The switch between the two parts sits above the title, so it stays in its place when the title changes height.
      const parts = h('div', { class: 'rhythm-parts' }, partCtl);
      // A tempo for both parts. It is the tempo of the play-along loops too.
      const tempoRow = extra => h('div', { class: 'tempo', role: 'group', 'aria-label': 'Tempo' }, tempoStepper(), extra);
      if (state.part === 'count') {
        const lesson = state.lesson;
        return [
          parts,
          head(lesson.name, 'Counting rhythm'),
          controls(
            ctl('Lesson', h('div', { class: 'lesson-chips', role: 'group', 'aria-label': 'Lesson' }, R.LESSONS.map(l => h('button', { type: 'button', class: 'chip', 'aria-pressed': String(l === lesson), onclick: () => GT.go(rhythmView.link({ part: 'count', lesson: l }), true) }, LESSON_SHORT[l.id]))), 'ctl-wide ctl-plain'),
            ctl('Tempo', tempoRow(), 'ctl-plain')),
          // The text and the bars stay together: a phone held sideways shows them first, as it shows a neck.
          h('div', { class: 'lesson-body' },
            h('div', { class: 'lesson-text' }, lesson.text.map(t => h('p', null, t))),
            // Three bars side by side, otherwise two, so no bar is alone on a row.
            h('div', { class: 'rhythm-examples', style: `--cols:${lesson.examples.length === 3 ? 3 : 2}` }, lesson.examples.map(([label, sig, bar, swing]) => {
              const events = R.parse(bar);
              const svg = R.notation(events, sig, { sig: true, count: true, label: `${label}: ${bar}` });
              const btn = h('button', { type: 'button', class: 'btn', onclick: () => loopBar(svg, btn, sig, events, swing) }, '▶ Play');
              return h('div', { class: 'card rhythm-card' }, h('div', { class: 'rhythm-card-head' }, h('b', null, label), btn), svg);
            }))),
          h('p', { class: 'small muted lib-note' }, `Play repeats a bar until you press Stop${settings.countIn === false ? '' : ', after one bar of clicks'}. Count out loud with the clicks, then clap or ${onBass ? 'pluck' : 'strum'} the notes with them.`),
          practice('rhythm')
        ];
      }
      // Read your pattern again: an edit saves it and draws the page again.
      const p = state.pattern.mine ? customOf(state.pattern.mine) : state.pattern;
      if (p.mine) saveLib({ strumMineAt: p.mine });
      strum.now = p;
      if (strum.resume) { strum.resume = false; if (A.startRhythm(strumLoop(false)) !== null) strum.on = true; }
      const playing = () => strum.on && A.rhythmRunning;
      // Two buttons, one at the top and one beside the tempo, far down the page on a phone. They show the same state.
      const flip = () => {
        if (playing()) { A.stopRhythm(); strum.on = false; }
        else { A.silence(); stopBacking(); strum.on = A.startRhythm(strumLoop(true)) !== null; }
        for (const b of [toggle, toggle2]) b.textContent = playing() ? '■ Stop' : '▶ Play';
        if (!playing()) { grid.light(-1); notes.light(-1); }
      };
      const toggle = h('button', { type: 'button', class: 'btn btn-primary', onclick: flip }, playing() ? '■ Stop' : '▶ Play');
      const toggle2 = h('button', { type: 'button', class: 'btn btn-primary strum-play2', onclick: flip }, playing() ? '■ Stop' : '▶ Play');
      const open = pattern => { strum.resume = playing(); GT.go(rhythmView.link({ part: 'strum', pattern }), true); };
      const pick = id => open(id === 'custom' ? customOf() : R.patternById(id));
      // A tap on a cell puts the picked stroke there. An edit of a ready pattern makes a new pattern of yours.
      const edit = i => {
        const slots = [...p.slots];
        slots[i] = R.paint(slots[i], strum.tool);
        if (p.mine) { saveMine(p.mine, { slots: slots.join('') }); rerender(); return; }
        open(asPattern(newMine({ grid: R.gridOf(p).id, slots: slots.join(''), swing: swingOf(p) !== 0.5 })));
      };
      // Another grid for your pattern: each stroke keeps its place in the bar where the new grid has a slot there.
      const regrid = id => {
        const g = R.GRIDS.find(x => x.id === id), from = R.strokes(p), step = R.beatTicks(g.sig) / g.sub;
        const slots = Array.from({ length: R.beatsIn(g.sig) * g.sub }, (_, k) => { const s = from.find(x => x.tick === k * step); return s ? p.slots[from.indexOf(s)] : '.'; });
        saveMine(p.mine, { grid: id, slots: slots.join('') });
        open(customOf(p.mine));
      };
      // Your patterns: pick one or start a new one, rename it, or delete it.
      const mineCtl = p.mine ? ctl('Yours', h('div', { class: 'row strum-mine' },
        h('select', { class: 'more is-on strum-select', 'aria-label': 'Your patterns', onchange: e => open(e.target.value === 'new' ? asPattern(newMine({ grid: p.grid })) : customOf(e.target.value)) },
          mineList().map(m => h('option', { value: m.id, selected: m.id === p.mine }, m.name)), h('option', { value: 'new' }, 'New pattern')),
        h('button', { type: 'button', class: 'btn btn-text', onclick: () => {
          const name = (root.prompt('Name of the pattern', p.name) || '').trim();
          if (name) { saveMine(p.mine, { name: name.slice(0, 40) }); rerender(); }
        } }, 'Rename'),
        h('button', { type: 'button', class: 'btn btn-text', onclick: () => {
          if (!root.confirm(`Delete ${p.name}?`)) return;
          saveLib({ strumMine: mineList().filter(m => m.id !== p.mine), strumMineAt: null });
          open(mineList().length ? customOf() : FIRST_PATTERN);
        } }, 'Delete')), 'ctl-plain') : null;
      const STROKE_TOOLS = onBass ? [['strum', 'R', 'Root'], ['third', '3', 'Third'], ['fifth', '5', 'Fifth'], ['sixth', '6', 'Sixth'], ['seventh', '7', 'Seventh'], ['octave', '8', 'Octave'], ['accent', '>', 'Accent'], ['chuck', '×', 'Dead'], ['miss', '–', 'Rest']]
        : [['strum', '↓↑', 'Strum'], ['accent', '>', 'Accent'], ['chuck', '×', 'Chuck'], ['bass', 'B', 'Bass'], ['miss', '–', 'Miss']];
      const toolRow = h('div', { class: 'stroke-tools' + (STROKE_TOOLS.length > 5 ? ' is-many' : ''), role: 'group', 'aria-label': onBass ? 'Note for a tap on the grid' : 'Stroke for a tap on the grid', style: `--tools:${STROKE_TOOLS.length > 6 ? Math.ceil(STROKE_TOOLS.length / 2) : STROKE_TOOLS.length}` }, STROKE_TOOLS.map(([id, sym, name]) =>
        h('button', { type: 'button', class: `stroke-tool is-${id}`, 'aria-pressed': String(strum.tool === id), onclick: e => {
          strum.tool = id;
          toolRow.querySelectorAll('button').forEach(b => b.setAttribute('aria-pressed', String(b === e.currentTarget)));
        } }, h('b', { 'aria-hidden': 'true' }, sym), name)));
      const list = strumList();
      // Four places for chords. The third and the fourth can be empty.
      const setChords = next => { saveLib({ strumChords: next }); rerender(); };
      const chordSelect = k => h('select', { class: 'more' + (list[k] ? ' is-on' : '') + ' strum-select', 'aria-label': ['First', 'Second', 'Third', 'Fourth'][k] + ' chord', disabled: k > list.length,
        onchange: e => { const next = list.slice(); if (e.target.value) next[k] = e.target.value; else next.splice(k, 1); setChords(next); } },
        k >= 2 ? h('option', { value: '', selected: !list[k] }, '–') : null,
        STRUM_CHORDS.map(c => h('option', { value: c.name, selected: c.name === list[k] }, c.name)));
      // A picker that fills the four places. It always reads as a picker: the places show the chords.
      const progSelect = h('select', { class: 'more', 'aria-label': 'Common progressions', onchange: e => e.target.value && setChords(e.target.value.split(' ')) },
        h('option', { value: '', selected: true }, 'Progressions'),
        STRUM_PROGRESSIONS.map(x => h('option', { value: x.join(' ') }, x.join(' – '))));
      // The bass site: type the chords of the loop, as on the page of the bass line. Up to eight chords.
      const grooveTyped = h('input', { type: 'text', class: 'fit-typed', value: list.join(' '), placeholder: 'C G Am F', 'aria-label': 'The chords of the loop', autocomplete: 'off', autocapitalize: 'off', autocorrect: 'off', spellcheck: 'false', enterkeyhint: 'done' });
      const grooveSaid = h('p', { class: 'small muted fit-said', 'aria-live': 'polite' }, grooveNote);
      grooveNote = '';
      const grooveForm = h('form', { class: 'fit-form', onsubmit: e => {
        e.preventDefault();
        const { chords: got, unread } = T.parseChords(grooveTyped.value);
        if (!got.length) { grooveSaid.textContent = `No chord read in "${grooveTyped.value.trim()}". Write for example Am, F#m7 or Bb7.`; return; }
        saveLib({ grooveChords: got.slice(0, GROOVE_MAX).map(c => T.chordName(c.root, c.chord)).join(' ') });
        // The remark shows on the page that is drawn next.
        grooveNote = `${progressionNote(grooveTyped.value)} ${unread.length ? `Not read: ${unread.join(', ')}. ` : ''}${got.length > GROOVE_MAX ? `${GROOVE_MAX} chords is the most.` : ''}`;
        rerender();
      } }, grooveTyped, h('button', { type: 'submit', class: 'btn btn-primary' }, 'Set'));
      const GROOVE_PROGRESSIONS = ['C G Am F', 'Am F C G', 'G Em C D', 'A7 D7 E7 D7', 'Dm7 G7 Cmaj7 Cmaj7', 'Em C G D', 'C Am Dm G7', 'E A B A'];
      const grooveProg = h('select', { class: 'more', 'aria-label': 'Common progressions', onchange: e => { if (e.target.value) { saveLib({ grooveChords: e.target.value }); rerender(); } } },
        h('option', { value: '', selected: true }, 'Progressions'), GROOVE_PROGRESSIONS.map(x => h('option', { value: x }, x.split(' ').join(' – '))));
      const canSwing = p.sub === 2 && !R.compound(p.sig) && (p.mine || !p.swing);
      const swingOn = p.mine ? p.swing : !!lib.strumSwing;
      const grid = R.grid(p, h, edit, onBass);
      // The same bar in notes. A ghost stroke keeps the last note lit: it still rings.
      const asBar = R.patternBar(p);
      const notes = R.notation(R.parse(asBar.bar), p.sig, { sig: true, count: true, label: `${p.name} in notes: ${asBar.bar}` });
      notes.lightSlot = i => { let k = i; while (k >= 0 && asBar.at[k] === undefined) k--; notes.light(k >= 0 ? asBar.at[k] : -1); };
      return [
        parts,
        head(p.name, `${onBass ? 'A bass rhythm' : 'Strumming'} in ${p.sig.join('/')}, ${p.sub === 4 ? 'sixteenths' : p.sub === 3 && R.compound(p.sig) ? 'eighths in two groups of three' : p.sub === 3 ? 'triplets' : 'eighths'}`, toggle),
        controls(
          ctl('Pattern', typePick('Pattern', STRUM_QUICK, STRUM_GROUPS, p.id, pick), 'ctl-wide ctl-plain'),
          mineCtl,
          p.mine ? ctl('Grid', h('div', { class: 'row strum-chords-pick' },
            h('select', { class: 'more is-on strum-select', 'aria-label': 'Grid of your pattern', onchange: e => regrid(e.target.value) }, R.GRIDS.map(g => h('option', { value: g.id, selected: g.id === p.grid }, g.name))),
            h('button', { type: 'button', class: 'btn btn-text', disabled: !/[^.]/.test(p.slots), onclick: () => { saveMine(p.mine, { slots: '.'.repeat(p.slots.length) }); rerender(); } }, 'Clear')), 'ctl-plain') : null),
        // How to change the pattern, above the grid that you change.
        h('p', { class: 'small muted lib-note strum-howto' }, p.mine ? `Pick a ${onBass ? 'note' : 'stroke'}, then tap a cell to put it there. Tap it again to take it out.`
          : `To change this pattern, pick a ${onBass ? 'note' : 'stroke'} and tap a cell. The change becomes a new pattern of yours, and this one stays as it is.`),
        h('div', { class: 'strum-stage' }, toolRow, grid, h('div', { class: 'strum-notes' }, notes),
          h('div', { class: 'strum-chords' }, list.map(name => h('b', { class: 'strum-chord' }, name)))),
        // The loop: chords, tempo and sound, under the grid.
        section('Play along', null, h('div', { class: 'row' }, toggle2), controls(
          ctl('Chords', h('div', { class: 'strum-chords-edit' },
            onBass ? grooveForm : h('div', { class: 'strum-chord-grid' }, [0, 1, 2, 3].map(chordSelect)),
            onBass ? grooveSaid : null,
            h('div', { class: 'strum-prog' }, onBass ? grooveProg : progSelect, GT.segmented('Bars for each chord', [[1, '1 bar'], [2, '2 bars']], strumBars(), v => { saveLib({ strumBars: v }); rerender(); }))), 'ctl-wide ctl-plain'),
          ctl('Tempo', tempoRow([
            canSwing ? h('button', { type: 'button', class: 'chip chip-toggle', 'aria-pressed': String(swingOn), title: 'Play the eighths long-short', onclick: () => { if (p.mine) saveMine(p.mine, { swing: !swingOn }); else saveLib({ strumSwing: !swingOn }); rerender(); } }, 'Swing') : null,
            h('button', { type: 'button', class: 'chip chip-toggle', 'aria-pressed': String(lib.strumClick !== false), title: 'A click on each beat', onclick: () => { saveLib({ strumClick: lib.strumClick === false }); rerender(); } }, 'Click')]), 'ctl-plain'),
          ctl('Sound', GT.segmented('Sound of the loop', onBass ? [['guitar', 'Bass'], ['both', 'Bass + drums'], ['drums', 'Drums only']] : [['guitar', 'Guitar'], ['both', 'Guitar + drums'], ['drums', 'Drums only']], strumSound(), v => { saveLib({ strumSound: v }); rerender(); }), 'ctl-plain'))),
        h('p', { class: 'lib-note' }, p.line),
        onBass ? h('p', { class: 'small muted lib-note' }, `Each cell is a degree of the chord that sounds: R is its root, 3 its third, 5 its fifth, 6 its sixth, 7 its seventh and 8 its octave. So one pattern fits every chord that you type. × is a dead note: the left hand stops the string. A dot is a rest, or the note before rings on. Pluck with the index and the middle finger in turn. > is an accent.${settings.countIn === false ? '' : ' One bar of clicks counts you in.'}`)
        : h('p', { class: 'small muted lib-note' }, `Keep the hand moving down and up in ${p.sub === 4 ? 'sixteenths' : p.sub === 3 && !R.compound(p.sig) ? 'triplets' : 'eighths'} the whole time. A faint arrow is a ghost stroke: the hand moves but misses the strings. × is a muted strum, B the bass note, > an accent.${settings.countIn === false ? '' : ' One bar of clicks counts you in.'}`),
        onBass ? section('A line through these chords', null, h('div', { class: 'chips' }, h('a', { class: 'chip', href: '#/' + lineView.link({ chords: grooveChords().map(c => Object.assign({ beats: 4 }, c)), kind: 'walking' }) }, `A walking line through ${list.join(' ')}`),
          h('a', { class: 'chip', href: '#/' + lineView.link({ chords: grooveChords().map(c => Object.assign({ beats: 4 }, c)), kind: 'boogie' }) }, 'The boogie line through them')))
          : section('The chords', `${strumBars() === 2 ? 'Two bars' : 'One bar'} each, then again from the first.`, h('div', { class: 'strum-shapes', style: `--n:${list.length}` }, list.map(name => {
          const frets = GT.sixFrets(strumChord(name).o.frets), dots = frets.map((f, s) => f === null ? null : { string: s, fret: f, kind: 'other' }).filter(Boolean);
          return h('div', { class: 'card' }, h('b', null, name), miniNeck(dots, 1, 4, name, frets.map((f, s) => f === null ? s : null).filter(s => s !== null), { tuning: GT.standard(), capo: 0 }));
        }))),
        practice('rhythm')
      ];
    }
  };

  const VIEWS = { rhythm: rhythmView, notes: notesView, intervals: intervalsView, scales: scalesView, chords: chordsView, triads: triadsView, arpeggios: arpeggiosView, thirds: thirdsView, changes: onBass ? lineView : changesView, read: readView, keys: keysView, name: nameView, fit: fitView };
  if (onBass) for (const id of Object.keys(VIEWS)) if (!BASS_PAGES.includes(id)) delete VIEWS[id];
  // A link to a page that the bass site does not have opens the nearest page it has: a chord opens its notes, and
  // chords in a row open the scales for them. null: no such page, and the link opens the start page.
  function bassPlace(parts) {
    if (parts[0] === 'chords' && VIEWS.arpeggios && parts[2]) {
      const { chord, root, bass } = chordsView.parse(parts.slice(1));
      return arpeggiosView.link({ chord, root, bass });
    }
    // A link of the guitar site to chords as triads opens the bass line through the same chords.
    if (parts[0] === 'changes' && (parts[1] || '').includes('.')) return `library/changes/${parts[1]}`;
    return null;
  }
  // The Tuner and Slow down live in Tools now. Old links to them go there.
  GT.tuner = { view: tuneView, stop: () => stopTuner() };
  let rerender = () => {};

  // ---------- start page ----------
  // Search: "am7", "d dorian", "f sharp minor", "bb major key". Sharps and flats can be typed as # and b.
  const plain = text => text.toLowerCase().replace(/♯/g, '#').replace(/♭/g, 'b').replace(/[()–,]/g, ' ').replace(/\s+/g, ' ').trim();
  let index = null;
  function searchIndex() {
    if (index) return index;
    index = [];
    // rank: the place of a scale or chord in its list, so the plain major and minor come before the rare ones.
    // type: what an entry is, without its root. The search shows one entry of each type,
    // so "pentatonic" lists each pentatonic scale once and not one scale in eight roots.
    const add = (title, kind, href, type, more = '', rank = title.length, words = plain(`${title} ${more}`).split(' ')) => index.push({ title, kind, href, type, rank, words });
    TOPICS.forEach((t, i) => add(t.title, 'Topic', 'library/' + t.id, 'topic:' + t.id, t.find, i - 30));
    if (VIEWS.read) add(READ.title, 'Help', 'library/read', 'topic:read', READ.find, -25);
    add(LOOKUP.title, 'Topic', 'library/name', 'topic:name', LOOKUP.find, -24.5);
    Object.values(TOOL_PAGES).forEach((t, i) => add(t.title, 'Tool', 'tools/' + t.id, 'topic:' + t.id, t.find, i - 24));
    add(TUNE.title, 'Tool', 'tools/tune', 'topic:tune', TUNE.find, -22);
    add(PLAYER.title, 'Tool', 'tools/play', 'topic:play', PLAYER.find, -21);
    if (!onBass) add('One-minute changes', 'Tool', 'tools/minute', 'topic:minute', 'chord changes one minute fast switch between two chords', -19);
    add('Metronome', 'Tool', 'tools/metronome', 'topic:metronome', 'metronome click tempo bpm beat time silent bars', -20);
    for (const d of Object.values(GT.drills.byId || {})) add(d.title, 'Drill', 'train/' + d.id, 'drill:' + d.id, `drill train practice ${d.track} ${d.blurb || ''}`, 40);
    for (const r of T.ROOTS) {
      // "am" means A minor: the chord, the key and the scale.
      const short = plain(r) + 'm';
      T.SCALES.forEach((s, i) => add(`${r} ${lowerName(s.name)}`, 'Scale', scalesView.link({ scale: s, root: r }), 'scale:' + s.id, 'scale' + (s.id === 'minor' ? ' ' + short : ''), i));
      // A chord symbol is one word, also with brackets in it: "Am(maj7)" is found as "ammaj7" and as "am maj7".
      // On the bass site a chord is its notes: the page of the chord is Chord tones.
      T.CHORDS.forEach((c, i) => add(T.chordName(r, c), 'Chord', (VIEWS.chords ? chordsView : arpeggiosView).link({ chord: c, root: r }), 'chord:' + c.id, '', i,
        [plain(T.chordName(r, c)).replace(/ /g, '')].concat(plain(`${r} ${c.name} chord ${(c.symbol.match(/\(([^)]+)\)/) || [])[1] || ''}${['major', 'minor'].includes(c.id) ? ' caged' : ''}`).split(' '))));
      // An arpeggio comes just after its chord.
      // The symbol is a word of its own too, so "Bb maj7 arpeggio" finds B♭maj7.
      if (VIEWS.chords) T.CHORDS.forEach((c, i) => add(`${T.chordName(r, c)} arpeggio`, 'Arpeggio', arpeggiosView.link({ chord: c, root: r }), 'arpeggio:' + c.id, '', i + 0.5,
        [plain(T.chordName(r, c)).replace(/ /g, '')].concat(plain(`arpeggio ${r} ${c.name} ${c.symbol}`).split(' '))));
      if (VIEWS.triads) for (const q of TRIAD_QUALITIES) add(`${T.chordName(r, T.chordById(q))} triads`, 'Triads', triadsView.link({ quality: q, root: r, set: '123' }), 'triads:' + q, `${r} ${T.chordById(q).name} triad`);
      add(`Every ${r} on the neck`, 'Notes', notesView.link({ mode: 'one', note: r }), 'note', `${r} note`);
    }
    if (VIEWS.keys) for (const k of KEY_NAMES) for (const m of ['major', 'minor']) {
      const name = m === 'major' ? k.major : k.minor;
      add(`${name} ${m}`, 'Key', keysView.link({ key: name, mode: m }), 'key:' + m, 'key circle of fifths' + (m === 'minor' ? ` ${plain(name)}m` : ''));
    }
    // "Perfect 5th" is also found as "perfect fifth".
    if (VIEWS.rhythm) PATTERN_LIST.forEach((p, i) => add(p.name, onBass ? 'Groove' : 'Strumming', rhythmView.link({ part: 'strum', pattern: p }), 'strum:' + p.id, `${onBass ? 'groove bass rhythm pattern' : 'strumming pattern strum'} ${p.sig.join('/')} ${p.line}`, i));
    if (VIEWS.rhythm) R.LESSONS.forEach((l, i) => add(l.name, 'Rhythm', rhythmView.link({ part: 'count', lesson: l }), 'rhythm:' + l.id, 'rhythm counting count', i));
    const WORDS = { '2nd': 'second', '3rd': 'third', '4th': 'fourth', '5th': 'fifth', '6th': 'sixth', '7th': 'seventh' };
    for (const i of T.INTERVALS) add(i.name, 'Interval', intervalsView.link({ interval: i, root: 'C' }), 'interval:' + i.id, `${i.short} interval ${i.name.replace(/\d(st|nd|rd|th)/, n => WORDS[n] || n)}`);
    return index;
  }
  // The ways guitarists write chords and scales, in the form of the index: "C maj7" and "CM7" are Cmaj7, "C min7" is Cm7,
  // and "Am pentatonic" is the A minor pentatonic scale. Case counts here: M is major, m is minor.
  function guitaristWords(query) {
    const ROOT = '([A-Ga-g])\\s*(#|b|♯|♭)?';
    // "Am blues" is the A blues scale, which is a minor scale already.
    return query
      .replace(new RegExp(`^\\s*${ROOT}\\s*m\\s+(?=blues)`), (_, r, a) => `${r}${a || ''} `)
      .replace(new RegExp(`^\\s*${ROOT}\\s*m\\s+(?=pent|harm|melod|natural|scale|key)`), (_, r, a) => `${r}${a || ''} minor `)
      .replace(new RegExp(`^\\s*${ROOT}\\s*min(?=\\d)`, 'i'), (_, r, a) => `${r}${a || ''}m`)
      .replace(new RegExp(`^\\s*${ROOT}\\s*[Δ△δ]7?(?=$|\\s|/)`), (_, r, a) => `${r}${a || ''}maj7`)
      .replace(new RegExp(`^\\s*${ROOT}\\s+(?=(maj\\d|m\\d|m\\(|m7♭5|dim|aug|sus\\d|add\\d|\\d)\\S*\\s*$)`, 'i'), (_, r, a) => `${r}${a || ''}`)
      .replace(new RegExp(`^\\s*${ROOT}M(?=\\d|\\s|$)`), (_, r, a) => `${r}${a || ''}maj`)
      .replace(/^\s*([A-Ga-g](?:#|b|♯|♭)?)maj$/, '$1 major');
  }
  function progressionNote(text) {
    const changes = [];
    if (/\/[a-g][#b♯♭]?(?=$|[\s,;|→>–—-])/i.test(text)) changes.push('slash bass notes');
    if (/(?:^|[\s,;|→>–—-])n\.?c\.?(?=$|[\s,;|→>–—-])/i.test(text)) changes.push('N.C. rests');
    return changes.length ? 'Progression ignores ' + changes.join(' and ') + '.' : '';
  }
  function find(query) {
    query = guitaristWords(query);
    // A slash chord such as "C/E" or "Am7/G" opens the chord with that note in the bass.
    const slash = /^\s*([a-g])\s*(#|b|♯|♭|sharp|flat)?\s*(.*?)\s*\/\s*([a-g])\s*(#|b|♯|♭|sharp|flat)?\s*$/i.exec(query);
    if (slash) {
      const acc = a => !a ? '' : /^(#|♯|sharp)$/i.test(a) ? '♯' : '♭';
      const root = slash[1].toUpperCase() + acc(slash[2]), bassName = slash[4].toUpperCase() + acc(slash[5]);
      const parsed = T.parseChords(root + slash[3]);
      const chord = !parsed.unread.length && parsed.chords.length === 1 ? parsed.chords[0].chord : null;
      if (chord && T.ROOTS.includes(root) && T.ROOTS.includes(bassName)) {
        const title = `${T.chordName(root, chord)}/${bassName}`;
        return [{ title, kind: 'Chord', href: (VIEWS.chords ? chordsView : arpeggiosView).link({ chord, root, bass: bassName }), type: 'chord:slash', rank: 0 }];
      }
    }
    // A line of two or more chords, such as "Em C G D", opens the two pages that take chords.
    const line = T.parseChords(query);
    if (line.chords.length >= 2 && !line.unread.length) {
      const names = [line.chords.map(c => T.chordName(c.root, c.chord)).join(' '), progressionNote(query)].filter(Boolean).join(' · ');
      return [{ title: `Scales for ${names}`, kind: 'Scales for chords', href: fitView.link({ chords: line.chords.slice(0, FIT_MAX) }), type: 'line:fit', rank: 0 }].concat(!VIEWS.changes ? [] :
        onBass ? { title: `A bass line through ${names}`, kind: 'Bass line', href: lineView.link({ chords: line.chords.slice(0, LINE_MAX) }), type: 'line:changes', rank: 0 }
          : { title: `As triads: ${names}`, kind: 'Chord to chord', href: changesView.link({ chords: line.chords.slice(0, CHANGE_MAX).map(c => ({ root: c.root, chord: triadOf(c.chord) })), set: '123' }), type: 'line:changes', rank: 0 });
    }
    const tokens = plain(query.replace(/\s*sharp\b/gi, '#').replace(/\s*flat\b/gi, 'b')).split(' ').filter(Boolean);
    if (!tokens.length) return [];
    const hits = [];
    for (const entry of searchIndex()) {
      // Every word you type must start its own word of the entry. A whole word counts more.
      const free = entry.words.slice();
      let score = 0;
      for (const t of tokens) {
        // A letter or two is a root: rhythm entries, full of D and U strokes and small words, do not answer it.
        if (t.length < 3 && /^\D+$/.test(t) && /^(strum|rhythm):/.test(entry.type)) { score = 0; break; }
        let at = free.indexOf(t), points = 2;
        if (at < 0) {
          at = free.findIndex(w => w.startsWith(t));
          // "am" is the start of Am7 and of Amaj7. You mean the minor chords: for a major seventh you type "ama".
          points = at >= 0 && t.endsWith('m') && free[at].slice(t.length).startsWith('aj') ? 0.4 : 1;
          // One or two letters are a root, not the start of a word in the text of a topic.
          if (t.length < 3 && entry.type.startsWith('topic:')) at = -1;
        }
        if (at < 0) { score = 0; break; }
        free.splice(at, 1);
        score += points;
      }
      if (score) hits.push({ entry, score: score * 100 - entry.rank });
    }
    hits.sort((a, b) => b.score - a.score);
    // One entry of each type: the best root for it. Then one of each kind first:
    // "F sharp minor" is a chord, a key, a scale and a set of triads.
    const types = new Set(), byKind = new Map();
    for (const x of hits) {
      if (types.has(x.entry.type)) continue;
      types.add(x.entry.type);
      byKind.set(x.entry.kind, (byKind.get(x.entry.kind) || []).concat(x.entry));
    }
    const out = [];
    for (let round = 0; out.length < 8 && round < 8; round++) for (const list of byKind.values()) if (list[round] && out.length < 8) out.push(list[round]);
    return out;
  }
  // A small picture for each topic, drawn with the same neck as the pages.
  function thumb(id) {
    const box = h('div', { class: 'topic-thumb', 'aria-hidden': 'true' });
    if (id === 'keys') {
      const el = FB.el, svg = el('svg', { viewBox: '-50 -50 100 100', class: 'thumb-circle' });
      for (let i = 0; i < 12; i++) {
        const a = i * Math.PI / 6;
        el('circle', { cx: (36 * Math.sin(a)).toFixed(1), cy: (-36 * Math.cos(a)).toFixed(1), r: i === 0 ? 9 : 7, class: i === 0 ? 'is-tonic' : i === 1 || i === 11 ? 'in-key' : '' }, svg);
      }
      box.append(svg);
      return box;
    }
    // Slow down: a waveform with a loop marked on it.
    if (id === 'play') {
      const el = FB.el, svg = el('svg', { viewBox: '0 0 120 64', class: 'thumb-wave' });
      el('rect', { x: 44, y: 8, width: 34, height: 48, rx: 4, class: 'is-loop' }, svg);
      [6, 14, 22, 18, 30, 12, 26, 34, 20, 28, 38, 24, 16, 30, 22, 12, 26, 18, 10, 20, 14, 8].forEach((v, i) => {
        const x = 6 + i * 5;
        el('line', { x1: x, x2: x, y1: 32 - v / 1.4, y2: 32 + v / 1.4, class: x > 44 && x < 78 ? 'is-in' : 'is-out' }, svg);
      });
      box.append(svg);
      return box;
    }
    // Tuner: the dial of a tuner, with the needle on the mark in the middle.
    if (id === 'tune') {
      const el = FB.el, svg = el('svg', { viewBox: '0 0 120 64', class: 'thumb-strum' });
      el('path', { d: 'M 18 54 A 42 42 0 0 1 102 54', class: 'is-ghost' }, svg);
      [-60, -30, 30, 60].forEach(deg => { const a = deg * Math.PI / 180; el('line', { x1: (60 + 34 * Math.sin(a)).toFixed(1), y1: (54 - 34 * Math.cos(a)).toFixed(1), x2: (60 + 26 * Math.sin(a)).toFixed(1), y2: (54 - 26 * Math.cos(a)).toFixed(1), class: 'is-up' }, svg); });
      el('line', { x1: 60, y1: 54, x2: 60, y2: 16, class: 'is-down' }, svg);
      el('circle', { cx: 60, cy: 54, r: 5, class: 'is-dot is-down' }, svg);
      box.append(svg);
      return box;
    }
    // Metronome: its body, and the arm with its weight, leaning to one side.
    if (id === 'metronome') {
      const el = FB.el, svg = el('svg', { viewBox: '0 0 120 64', class: 'thumb-strum' });
      el('path', { d: 'M 42 58 L 52 8 L 68 8 L 78 58 Z', class: 'is-ghost' }, svg);
      el('line', { x1: 60, y1: 50, x2: 76, y2: 14, class: 'is-down' }, svg);
      el('circle', { cx: 71, cy: 25, r: 6, class: 'is-dot is-down' }, svg);
      el('line', { x1: 50, y1: 46, x2: 70, y2: 46, class: 'is-up' }, svg);
      box.append(svg);
      return box;
    }
    // One-minute changes: two chords and the way between them, there and back.
    if (id === 'minute') {
      const el = FB.el, svg = el('svg', { viewBox: '0 0 120 64', class: 'thumb-strum' });
      [[26, 'is-down'], [94, 'is-up']].forEach(([x, cls]) => [[-8, 22], [0, 34], [8, 26]].forEach(([dx, y]) => el('circle', { cx: x + dx, cy: y, r: 5, class: cls + ' is-dot' }, svg)));
      el('path', { d: 'M46 24 H74 M68 18 L74 24 L68 30', class: 'is-ghost' }, svg);
      el('path', { d: 'M74 42 H46 M52 36 L46 42 L52 48', class: 'is-ghost' }, svg);
      box.append(svg);
      return box;
    }
    // Rhythm: the strokes of D – D U – U D U, down strokes bright, ghost strokes faint.
    if (id === 'rhythm' && onBass) {
      // A bar of eighths: a long note, a short one, and the fifth and the octave above the line of the roots.
      const el = FB.el, svg = el('svg', { viewBox: '0 0 120 64', class: 'thumb-strum' });
      el('line', { x1: 8, x2: 112, y1: 46, y2: 46, class: 'is-ghost' }, svg);
      [...'x..xf.o.'].forEach((c, i) => { if (c !== '.') el('circle', { cx: 12 + i * 13.7, cy: c === 'x' ? 46 : c === 'f' ? 32 : 18, r: 6, class: 'is-dot is-down' }, svg); });
      box.append(svg);
      return box;
    }
    if (id === 'rhythm') {
      const el = FB.el, svg = el('svg', { viewBox: '0 0 120 64', class: 'thumb-strum' });
      [...'D-DU-UDU'].forEach((s, i) => {
        const x = 9 + i * 14.6, down = i % 2 === 0, faint = s === '-';
        el('line', { x1: x, x2: x, y1: down ? 14 : 50, y2: down ? 44 : 20, class: faint ? 'is-ghost' : down ? 'is-down' : 'is-up' }, svg);
        el('path', { d: down ? `M ${x - 5} 38 L ${x} 46 L ${x + 5} 38` : `M ${x - 5} 26 L ${x} 18 L ${x + 5} 26`, class: faint ? 'is-ghost' : down ? 'is-down' : 'is-up' }, svg);
      });
      box.append(svg);
      return box;
    }
    const dot = (string, fret, kind) => ({ string, fret, kind });
    const pictures = {
      notes: { from: 0, to: 5, markers: [dot(1, 3, 'root'), dot(4, 1, 'root'), dot(0, 3, 'other'), dot(2, 2, 'other'), dot(3, 2, 'other'), dot(5, 5, 'other'), dot(2, 5, 'other')] },
      intervals: { from: 1, to: 6, markers: [dot(1, 3, 'root'), dot(2, 5, 'fifth')], links: [{ points: [{ string: 1, fret: 3 }, { string: 2, fret: 5 }], cls: 'is-answer' }] },
      scales: { from: 4, to: 9, markers: [[0, 5, 'root'], [0, 8], [1, 5], [1, 7], [2, 5], [2, 7, 'root'], [3, 5], [3, 7], [4, 5], [4, 8], [5, 5, 'root'], [5, 8]].map(([s, f, k]) => dot(s, f, k || 'other')) },
      chords: { from: 0, to: 4, markers: [dot(1, 3, 'root'), dot(2, 2, 'third'), dot(3, 0, 'fifth'), dot(4, 1, 'root'), dot(5, 0, 'third')], links: [{ points: [[1, 3], [2, 2], [3, 0], [4, 1], [5, 0]].map(([string, fret]) => ({ string, fret })), cls: 'is-shape' }] },
      triads: { from: 3, to: 9, markers: [dot(3, 5, 'root'), dot(4, 5, 'third'), dot(5, 3, 'fifth'), dot(3, 9, 'third'), dot(4, 8, 'fifth'), dot(5, 8, 'root')],
        links: [[[3, 5], [4, 5], [5, 3]], [[3, 9], [4, 8], [5, 8]]].map(l => ({ points: l.map(([string, fret]) => ({ string, fret })), cls: 'is-shape' })) },
      // Thirds: four pairs of C major on the G and the B string.
      thirds: { from: 3, to: 9, markers: [[3, 4], [4, 3], [3, 5, 'root'], [4, 5], [3, 7], [4, 6], [3, 9], [4, 8]].map(([s, f, k]) => dot(s, f, k || 'other')),
        links: [[[3, 4], [4, 3]], [[3, 5], [4, 5]], [[3, 7], [4, 6]], [[3, 9], [4, 8]]].map(l => ({ points: l.map(([string, fret]) => ({ string, fret })), cls: 'is-shape' })) },
      // Chord to chord: C, F and G as three triads that stand close together.
      changes: { from: 2, to: 8, markers: [dot(3, 5, 'root'), dot(4, 5, 'third'), dot(5, 3, 'fifth'), dot(4, 6, 'root'), dot(5, 5, 'third'), dot(3, 7, 'fifth'), dot(4, 8, 'root'), dot(5, 7, 'third')],
        links: [[[3, 5], [4, 5], [5, 3]], [[3, 5], [4, 6], [5, 5]], [[3, 7], [4, 8], [5, 7]]].map(l => ({ points: l.map(([string, fret]) => ({ string, fret })), cls: 'is-shape' })) },
      // How to read it: an open C chord with its degrees in the dots.
      read: { from: 0, to: 4, markers: [[1, 3, 'root', '1'], [2, 2, 'third', '3'], [3, 0, 'fifth', '5'], [4, 1, 'root', '1'], [5, 0, 'third', '3']].map(([string, fret, kind, label]) => ({ string, fret, kind, label })) },
      // Arpeggios: A minor in one box, a line through its notes from low to high.
      arpeggios: { from: 4, to: 9, markers: [[0, 5, 'root'], [0, 8, 'third'], [1, 7, 'fifth'], [2, 7, 'root'], [3, 5, 'third'], [4, 5, 'fifth'], [5, 5, 'root'], [5, 8, 'third']].map(([s, f, k]) => dot(s, f, k)),
        links: [{ points: [[0, 5], [0, 8], [1, 7], [2, 7], [3, 5], [4, 5], [5, 5], [5, 8]].map(([string, fret]) => ({ string, fret })), cls: 'is-shape' }] },
      name: { from: 0, to: 4, markers: [[1, 3], [2, 2], [4, 1]].map(([string, fret]) => ({ string, fret, kind: 'target', label: '?' })) },
      // A scale under a chord: the chord notes bright, the other notes of the scale faint.
      fit: { from: 0, to: 4, markers: [dot(1, 3, 'root'), dot(2, 2, 'third'), dot(3, 0, 'fifth'), dot(4, 1, 'root'), dot(1, 0, 'ghost'), dot(2, 0, 'ghost'), dot(3, 2, 'ghost'), dot(4, 3, 'ghost'), dot(5, 1, 'ghost'), dot(5, 3, 'ghost')] }
    };
    // The bass site draws its pictures on four strings.
    const line = (places, cls = 'is-shape') => ({ points: places.map(([string, fret]) => ({ string, fret })), cls });
    if (onBass) Object.assign(pictures, {
      notes: { from: 0, to: 5, markers: [dot(1, 3, 'root'), dot(3, 5, 'root'), dot(0, 3, 'other'), dot(2, 2, 'other'), dot(3, 2, 'other'), dot(2, 5, 'other'), dot(0, 5, 'other')] },
      scales: { from: 4, to: 9, markers: [[0, 5, 'root'], [0, 8], [1, 5], [1, 7], [2, 5], [2, 7, 'root'], [3, 5], [3, 7]].map(([s, f, k]) => dot(s, f, k || 'other')) },
      // Chord tones: A minor from its root to the octave and the third above it.
      arpeggios: { from: 4, to: 9, markers: [[0, 5, 'root'], [0, 8, 'third'], [1, 7, 'fifth'], [2, 7, 'root'], [3, 5, 'third']].map(([s, f, k]) => dot(s, f, k)), links: [line([[0, 5], [0, 8], [1, 7], [2, 7], [3, 5]])] },
      name: { from: 0, to: 4, markers: [[1, 3], [2, 2], [3, 0]].map(([string, fret]) => ({ string, fret, kind: 'target', label: '?' })) },
      changes: { from: 1, to: 6, markers: [dot(1, 3, 'root'), dot(2, 2, 'third'), dot(2, 5, 'fifth'), dot(0, 2, 'other'), dot(0, 3, 'ghost')], links: [line([[1, 3], [2, 2], [2, 5], [0, 2]]), Object.assign(line([[0, 2], [0, 3]], 'is-move'), { arrow: true })] },
      read: { from: 0, to: 4, markers: [[1, 3, 'root', '1'], [2, 2, 'third', '3'], [3, 0, 'fifth', '5'], [0, 3, 'fifth', '5']].map(([string, fret, kind, label]) => ({ string, fret, kind, label })) },
      triads: { from: 1, to: 7, markers: [dot(1, 3, 'root'), dot(2, 2, 'third'), dot(3, 0, 'fifth'), dot(1, 7, 'third'), dot(2, 5, 'fifth'), dot(3, 5, 'root')].filter(m => m.fret >= 1), links: [line([[1, 7], [2, 5], [3, 5]])] },
      // Octaves and tenths: two octaves, and one tenth from the lowest string to the highest.
      thirds: { from: 2, to: 8, markers: [dot(0, 3, 'other'), dot(2, 5, 'other'), dot(1, 3, 'root'), dot(3, 5, 'root'), dot(0, 7, 'other'), dot(3, 8, 'third')], links: [line([[0, 3], [2, 5]]), line([[1, 3], [3, 5]]), line([[0, 7], [3, 8]])] },
      fit: { from: 0, to: 4, markers: [dot(1, 3, 'root'), dot(2, 2, 'third'), dot(3, 0, 'fifth'), dot(0, 3, 'fifth'), dot(0, 1, 'ghost'), dot(1, 0, 'ghost'), dot(1, 2, 'ghost'), dot(2, 0, 'ghost'), dot(2, 3, 'ghost'), dot(3, 2, 'ghost')] }
    });
    FB.render(box, Object.assign({ tuning: onBass ? T.INSTRUMENTS.bass.tunings[4][0].midi : T.STANDARD, bare: true, orientation: 'horizontal' }, pictures[id]));
    return box;
  }
  function home(main) {
    const results = h('div', { class: 'found-list', role: 'listbox', 'aria-label': 'Search results' });
    const input = h('input', { type: 'search', class: 'search', placeholder: 'Chords, scales, terms, tools…', 'aria-label': 'Find music, drills and tools', autocomplete: 'off', autocapitalize: 'off', spellcheck: 'false', enterkeyhint: 'go' });
    const show = () => {
      const hits = GT.studio.search(input.value, find(input.value));
      results.replaceChildren(...(hits.length ? hits.map(e => h('a', { class: 'found', href: '#/' + e.href, role: 'option' }, h('b', null, e.title), h('span', null, e.kind)))
        : input.value.trim() ? [h('p', { class: 'small muted found-none' }, 'Nothing found. Try a root and a name, for example "A minor pentatonic", "F#m7" or "Bb major".')] : []));
    };
    input.addEventListener('input', show);
    input.addEventListener('keydown', e => { if (e.key === 'Enter') { const first = results.querySelector('a'); if (first) location.hash = first.getAttribute('href'); } });
    const last = lib.last || {};
    main.append(h('div', { class: 'lib-home' },
      h('div', { class: 'page-head' }, h('div', { class: 'library-intro' },
        h('div', { class: 'library-heading' }, h('h1', null, 'Library'),
          h('a', { class: 'library-dictionary', href: '#/library/glossary', 'aria-label': 'Music dictionary' }, 'Dictionary')),
        h('p', null, 'Every note, scale, chord and key, shown on the neck.', h('span', { class: 'lede-more' }, ' Choose a topic, then change the root and the type with one tap.')))),
      h('div', { class: 'search-box' }, input, h('p', { class: 'small muted search-hint' }, onBass ? 'For example: Am7, D dorian, F# minor. ' : 'For example: Am7, D dorian, F# minor, E major triads. ', VIEWS.read ? h('a', { href: '#/library/read' }, 'New here? How to read the pictures') : null), results),
      GT.studio.desk(),
      // A shelf is a name and its pages. A page opens where you left it. The two tools of the last shelf keep
      // their own name, so they show no "You looked at".
      h('div', { class: 'shelves', style: `--shelves:${SHELVES.length}` }, SHELVES.map(sh => h('section', { class: 'shelf', 'aria-label': sh.name, style: `--n:${sh.items.length}` }, h('h2', { class: 'shelf-name' }, sh.name),
        h('ul', { class: 'topics' }, sh.items.map(id => {
          const t = shelfItem(id);
          return h('li', null, h('a', { class: 'topic', href: '#/' + (last[id] ? last[id].href : 'library/' + id) },
            thumb(id),
            h('div', { class: 'topic-text' },
              h('h3', null, t.title),
              id === 'notes' ? h('span', { class: 'topic-start' }, 'Start here') : null,
              h('p', { class: 'topic-line' }, t.line), h('p', { class: 'topic-short' }, t.short),
              last[id] && TOPICS.includes(t) ? h('p', { class: 'topic-last' }, `You looked at: ${last[id].title}`) : null)));
        }))))),
      // The site for the other instrument, at the foot of the page.
      h('p', { class: 'small muted lib-other' }, onBass ? 'Play guitar too? ' : 'Play bass too? ', h('a', { href: GT.otherSite.href }, GT.otherSite.name), onBass ? ' has these pages for 6 and 7 strings, with chords and CAGED.' : ' has these pages for a bass with 4 or 5 strings.')));
    document.title = `Library · ${GT.siteName}`;
  }

  // inTools: the page was opened from Tools. A page of Tools under its old Library link goes to its new place.
  function render(main, parts, inTools) {
    if (parts[0] === 'tune' || parts[0] === 'play' || (!inTools && TOOL_PAGES[parts[0]])) { history.replaceState(history.state, '', `#/tools/${parts.join('/')}`); GT.render(); return; }
    if (onBass && parts[0] && !VIEWS[parts[0]] && bassPlace(parts)) { history.replaceState(history.state, '', '#/' + bassPlace(parts)); GT.render(); return; }
    main.replaceChildren();
    // The microphone is on only while the tuner is on the screen.
    stopTuner();
    if (!inTools && parts[0] === 'glossary') {
      stopBacking(); A.stopDrone(); rerender = () => {}; lastRender = null;
      GT.studio.glossary(main, parts[1]); return;
    }
    if (!VIEWS[parts[0]]) { stopBacking(); A.stopDrone(); rerender = () => {}; lastRender = null; home(main); return; }
    const tab = parts[0];
    const view = VIEWS[tab];
    const state = view.parse(parts.slice(1));
    // A practice run or a bar of a lesson belongs to the page as it was drawn: a new drawing has other buttons, and
    // maybe no position. So the run stops. The loop of a strumming pattern goes on: its page reads the loop again.
    if (A.rhythmRunning && !(tab === 'rhythm' && state.part === 'strum')) { A.stopRhythm(); stopBar(); }
    // A lookup page changes its link as you tap, so a new drawing reads the link again.
    rerender = () => GT.keepPlace(() => render(main, tab === 'name' ? location.hash.replace(/^#\/?/, '').split('/').slice(1) : parts, inTools));
    const fitScope = tab === 'fit' ? `fit:${state.chords.map(c => T.chordName(c.root, c.chord)).join(' ')}` : null;
    // A loop belongs to one key or one scale on one root. The drone follows the root of the scale page.
    const scope = tab === 'keys' ? `keys:${state.key}:${state.mode}` : tab === 'scales' || tab === 'thirds' ? `scales:${state.root}:${state.scale.id}` : tab === 'changes' ? `changes:${state.chords.map(c => T.chordName(c.root, c.chord)).join(' ')}` : tab === 'arpeggios' && !state.bass ? `arpeggios:${state.root}:${state.chord.id}` : fitScope;
    // Another page stops the sound itself: then the row must not look as if it still plays.
    if (backing.scope && (backing.scope !== scope || !A.loopRunning)) stopBacking();
    if (A.droneRoot !== null && tab !== 'scales' && tab !== 'thirds') A.stopDrone();
    else if (A.droneRoot !== null && A.droneRoot !== T.pcOf(state.root)) A.startDrone(T.pcOf(state.root));
    // Topic row. A topic with roots opens on the root you look at now.
    // A tab keeps the root, and a minor sound: from A dorian, Chords opens Am and Keys opens A minor.
    const tabLink = id => {
      const target = VIEWS[id], base = target.parse([]), r = state.root || state.key;
      if (!r || !(base.root || base.key)) return '#/library/' + id;
      const labels = state.scale ? state.scale.toneList.map(t => t.label) : state.chord ? state.chord.toneList.map(t => t.label) : [];
      const minor = state.mode === 'minor' || state.quality === 'minor' || (labels.includes('♭3') && !labels.includes('3'));
      if (id === 'keys') return '#/' + keysView.link({ key: r, mode: minor ? 'minor' : 'major' });
      const next = Object.assign(base, { root: r });
      if (minor && id === 'scales') next.scale = T.scaleById('minor');
      if (minor && id === 'chords') next.chord = T.chordById('minor');
      if (minor && id === 'triads') next.quality = 'minor';
      if (minor && id === 'arpeggios') next.chord = T.chordById('minor');
      if (minor && id === 'thirds') next.scale = T.scaleById('minor');
      // Scales and Thirds show the same scale, when it has seven notes.
      if (state.scale && state.scale.toneList.length === 7 && (id === 'thirds' || id === 'scales')) next.scale = state.scale;
      // Chords and Arpeggios show the same chord.
      if (state.chord && (id === 'chords' || id === 'arpeggios')) next.chord = state.chord;
      return '#/' + target.link(next);
    };
    // The search button stands before the topics. It opens the start page with the cursor in the search box.
    // The page is drawn inside the tap, because a phone opens its keyboard only then.
    const toSearch = e => {
      e.preventDefault();
      history.pushState(null, '', '#/library');
      GT.render();
      const box = document.querySelector('.search');
      if (box) box.focus();
    };
    // Two rows of tabs: the shelves, then the pages of the shelf you are on. A page that lives in Tools gets the
    // rows of Tools.
    const nav = inTools ? GT.toolsNav(tab) : GT.shelfNav('Library topics',
      h('a', { href: '#/library', class: 'lib-home-link', 'aria-label': 'Search the Library', title: 'Search the Library', onclick: toSearch }, GT.drills.icon('search')),
      SHELVES.map(sh => ({ name: sh.name, items: sh.items.map(id => ({ id, name: shelfItem(id).name, href: tabLink(id) })) })), tab);
    const body = h('div', { class: 'lib-main' }, view.render(state));
    // The panel and the neck travel together: on a phone held sideways the neck comes first.
    const panel = body.querySelector(':scope > .controls');
    if (panel && panel.nextElementSibling) { const stage = h('div', { class: 'lib-stage' }); panel.before(stage); stage.append(panel, panel.nextElementSibling); }
    if (view === scalesView && panel) {
      const sections = [...body.querySelectorAll(':scope > .lib-section')];
      const backing = sections.find(s => s.querySelector('h2')?.textContent === 'Play along');
      const theory = sections.find(s => s.querySelector('h2')?.textContent === 'Steps');
      const jump = (name, target) => target && h('button', { type: 'button', class: 'btn', onclick: () => {
        if (target === panel) {
          const board = panel.nextElementSibling;
          panel.style.scrollMarginTop = board && getComputedStyle(board).position === 'sticky'
            ? `${board.offsetHeight + (parseFloat(getComputedStyle(board).top) || 0) + 14}px` : '';
        }
        target.tabIndex = -1; target.focus({ preventScroll: true }); target.scrollIntoView({ block: 'start' });
      } }, name);
      const shortcuts = h('div', { class: 'jump-row scale-jumps', role: 'group', 'aria-label': 'Scale sections' },
        jump('Position & notes', panel), jump('Play along', backing), jump('Theory', theory));
      panel.parentElement.before(shortcuts);
      if (theory) {
        const more = h('details', { class: 'theory-more' }, h('summary', null, 'Chords, modes & related scales'));
        while (theory.nextElementSibling) more.append(theory.nextElementSibling);
        theory.after(more);
      }
    }
    main.append(h('div', { class: 'lib' }, nav, body));
    const tools = document.getElementById('page-tools');
    if (tools) tools.replaceChildren(shareMenu());
    document.title = `${view.title(state)} · ${GT.siteName}`;
    // The start page opens each topic where you left it.
    if (['scales','chords','keys','triads','thirds','arpeggios','notes','intervals'].includes(tab)) {
      GT.studio.bookmark(main, view.link(state), view.title(state));
    }
    if (tab !== LOOKUP.id) saveLib({ last: Object.assign({}, lib.last, { [tab]: { href: view.link(state), title: view.title(state) } }) });
    lastRender = rerender;
  }

  // The play bar shows on Library pages while a backing plays, and goes with the backing when you leave them.
  // Tools opens some of these pages too, so it uses the same three steps.
  const page = {
    render(main, parts, inTools) { render(main, parts, inTools); if (backing.id && A.loopRunning && playBar.el) { playBar.el.hidden = false; document.body.classList.add('has-play-bar'); } else hidePlayBar(); },
    // The player keeps its parts: a resize does not draw it again.
    leave() { stopTuner(); hidePlayBar(); },
    resize() { if (!tuner && lastRender) lastRender(); }
  };
  GT.route('library', { render: (main, parts) => page.render(main, parts, false), leave: page.leave, resize: page.resize });
  GT.library = { lowerName, page, thumb, toolPages: TOOL_PAGES, bassPlace, last: () => lib.last || {} };
})(window);
