/* Progress and Settings pages. */
(function (root) {
  'use strict';
  const GT = root.GT;
  const T = GT.theory, P = GT.progress, A = GT.audio, D = GT.drills;
  const { h, store, settings } = GT;
  const secs = ms => ms ? (ms / 1000).toFixed(1) + ' s' : '–';
  const pct = (ok, n) => n ? Math.round(ok / n * 100) + '%' : '–';

  function progressPage(main) {
    main.append(h('div', null, GT.trainNav('progress'), h('div', { class: 'page-head' }, h('div', null, h('h1', null, 'Progress'), h('p', null, 'Your results stay in this browser. Save them to a file to keep a copy or to move them to another device.')))));
    // Keep recovery available even if an old saved value makes the summary fail.
    const recovery = backup(), summary = document.createDocumentFragment();
    const damaged = store.damagedProgress();
    if (damaged) main.append(h('p', { role: 'status' }, `Some saved progress is damaged (${damaged}). Use Backup to load an intact copy or delete practice history.`));
    try { drawProgress(summary); main.append(summary); }
    catch { main.append(h('p', { role: 'status' }, 'The progress summary could not be shown. You can still use Backup below.')); }
    main.append(recovery);
  }
  function drawProgress(main) {
    const days = store.get('days', {});
    const last14 = [];
    for (let i = 13; i >= 0; i--) {
      const d = new Date(); d.setDate(d.getDate() - i);
      const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
      last14.push({ key, label: d.toLocaleDateString(undefined, { weekday: 'narrow' }), min: (days[key] ? days[key].ms : 0) / 60000 });
    }
    const maxMin = Math.max(settings.goal || 10, ...last14.map(d => d.min));
    if (!Object.keys(days).length) {
      main.append(GT.studio.pathCard(), GT.insight());
      return;
    }
    // Drills you have used get a row. The others share one line, so the page stays short.
    const used = [], unused = [];
    for (const d of D.list) {
      const config = D.loadConfig(d);
      const s = P.summary(D.statsId(d, config), d.pool(config));
      (s.n ? used : unused).push({ d, s });
    }
    // On a phone a row is the drill name over its four numbers, each with its label.
    const cell = (label, value) => h('td', { dataset: { label } }, value);
    const rows = used.map(({ d, s }) => h('tr', null, h('td', null, h('a', { href: '#/train/' + d.id }, d.title)), cell('Answers', s.n), cell('Right', pct(s.ok, s.n)), cell('Typical time', secs(s.median)), cell('Solid', `${s.mastered} of ${s.total}`)));
    const goal = settings.goal || 10;
    main.append(
      GT.insight(),
      h('section', { class: 'lib-section', style: 'margin-top:0' }, h('h2', null, 'Last 14 days'),
        // A bar per day with its minutes on top. A day with practice is never thinner than 8 px.
        h('div', { class: 'day-bars' }, last14.map(d => h('div', { class: 'day-bar' + (d.min >= goal ? ' is-goal' : d.min ? ' is-some' : ''), title: `${d.key}: ${P.minutesLabel(d.min * 60000)} min` },
          h('span', { class: 'day-min' }, d.min ? P.minutesLabel(d.min * 60000) : ''),
          h('i', { style: `height:${d.min ? Math.max(8, d.min / maxMin * 90) : 3}px` }),
          h('span', { class: 'small muted' }, d.label)))),
        h('p', { class: 'small muted', style: 'margin-top:8px' }, `Minutes of practice per day. A bar turns green on a day you reach your goal of ${goal} minutes. ${P.streak()} ${P.streak() === 1 ? 'day' : 'days'} in a row.`)),
      h('section', { class: 'lib-section' }, h('h2', null, 'Drills'),
        rows.length ? h('div', { style: 'overflow-x:auto' }, h('table', { class: 'table table-stack' }, h('thead', null, h('tr', null, ['Drill', 'Answers', 'Right', 'Typical time', 'Solid'].map(t => h('th', null, t)))), h('tbody', null, rows))) : null,
        rows.length ? h('p', { class: 'small muted', style: 'margin-top:8px' }, 'Solid means review level 3 or higher for the current options. Fast correct answers raise the level, a miss resets it and time away can lower it. This measures drill recall, not playing technique.') : null,
        unused.length ? h('p', { class: 'small', style: 'margin-top:10px' }, h('span', { class: 'muted' }, 'Not started: '), unused.map(({ d }, i) => [i ? ', ' : '', h('a', { href: '#/train/' + d.id }, d.title)])) : null),
      ...[weakSpots(used), timingTable(last14[0].key), intervalTable(), noteMap()].filter(Boolean));
  }
  // For each drill you use: its weakest items and the pairs you mix up, with a short round on them.
  function weakSpots(used) {
    const blocks = used.map(({ d }) => {
      const config = D.loadConfig(d), id = D.statsId(d, config), pool = d.pool(config);
      const name = item => d.itemName ? d.itemName(item, config) : item;
      const weak = P.weakest(id, pool), pairs = P.pairs(id, pool).slice(0, 3);
      if (!weak.length && !pairs.length) return null;
      const items = [...new Set(weak.concat(pairs.flatMap(p => [p.item, p.chosen])))];
      return h('div', { class: 'weak' },
        h('h3', null, h('a', { href: '#/train/' + d.id }, d.title)),
        weak.length ? h('div', { class: 'chips' }, weak.map(item => h('span', { class: 'chip' }, name(item)))) : null,
        pairs.length ? h('p', { class: 'small' }, h('span', { class: 'muted' }, 'You mix up: '), pairs.map((p, i) => [i ? ', ' : '', `${name(p.chosen)} for ${name(p.item)}`])) : null,
        h('button', { type: 'button', class: 'btn', onclick: () => { D.ask = { drill: d.id, items }; GT.go('train/' + d.id); } }, items.length === 1 ? 'Practice it' : `Practice these ${items.length}`));
    }).filter(Boolean);
    if (!used.length) return null;
    return h('section', { class: 'lib-section' }, h('h2', null, 'Weak spots'),
      h('p', null, blocks.length ? 'The items of each drill that you miss or answer slowly, the weakest first. An item that you did not practice for some days counts as weaker.' : 'Nothing is weak in the drills that you use. An item comes here when you miss it, answer it slowly, or leave it for some days.'),
      blocks.length ? h('div', { class: 'weak-list' }, blocks) : null);
  }
  // How early or late your taps and your played notes were in the drill Tap in time, by their place in the beat.
  function timingTable(since) {
    const R = GT.rhythm, log = store.get('timing', {});
    const inputs = [['tap', 'Taps'], ['play', 'Played notes']].map(([id, name]) => ({ name, s: R.timingSummary(log, id, since) })).filter(x => x.s);
    if (!inputs.length) return null;
    const show = x => x ? `${x.mean > 0 ? '+' : x.mean < 0 ? '−' : ''}${Math.abs(x.mean)} ms, spread ${x.spread} (${x.n})` : '–';
    const places = R.TIMING.filter(([id]) => inputs.some(x => x.s.parts.some(p => p.id === id)));
    const row = (label, pick) => h('tr', null, h('td', null, label), inputs.map(x => h('td', { dataset: { label: x.name } }, show(pick(x.s)))));
    return h('section', { class: 'lib-section' }, h('h2', null, 'Your timing'),
      h('div', { style: 'overflow-x:auto' }, h('table', { class: 'table table-stack' },
        h('thead', null, h('tr', null, h('th', null, 'Place in the beat'), inputs.map(x => h('th', null, x.name)))),
        h('tbody', null, places.map(([id, name]) => row(name, s => s.parts.find(p => p.id === id))), row('All notes', s => s)))),
      h('p', { class: 'small muted', style: 'margin-top:8px' }, 'From ', h('a', { href: '#/train/rhythm-tap' }, 'Tap in time'), ', last 14 days. Plus is late and minus is early, on average. The spread says how even you are: smaller is steadier. The number of notes is in brackets. All numbers rest on the delay that the drill measured: when every row is off the same way, measure the delay again.'));
  }
  function intervalTable() {
    const stats = P.stats('ear-intervals:identify');
    const dirs = [['up', 'Ascending'], ['down', 'Descending'], ['harmonic', 'Together']];
    const cell = item => { const s = stats[item]; return s ? `${pct(s.ok, s.n)} (${s.n})` : '–'; };
    if (!Object.keys(stats).length) return null;
    return h('section', { class: 'lib-section' }, h('h2', null, 'Intervals by ear'),
      h('div', { style: 'overflow-x:auto' }, h('table', { class: 'table table-stack' },
        h('thead', null, h('tr', null, h('th', null, 'Interval'), dirs.map(([, t]) => h('th', null, t)), h('th', null, 'Typical time'))),
        h('tbody', null, T.INTERVALS.map(iv => {
          const items = dirs.map(([d]) => `${iv.semi}:${d}`);
          if (!items.some(i => stats[i])) return null;
          const times = items.flatMap(i => (stats[i] && stats[i].times) || []);
          return h('tr', null, h('td', null, `${iv.short} ${iv.name}`), items.map((i, k) => h('td', { dataset: { label: dirs[k][1] } }, cell(i))), h('td', { dataset: { label: 'Typical time' } }, secs(P.median(times))));
        })))),
      h('p', { class: 'small muted', style: 'margin-top:8px' }, 'Right answers and, in brackets, how often you heard each one in "Name it" mode.'));
  }
  function noteMap() {
    // The results of the open strings in use: another tuning or a capo has its own.
    const drill = D.byId['neck-notes'], stats = P.stats(D.statsId(drill, D.loadConfig(drill)));
    if (!Object.keys(stats).length) return null;
    const markers = Object.entries(stats).map(([item, s]) => {
      const [string, fret] = item.split(':').map(Number);
      const med = P.median(s.times);
      const recentMiss = (s.recent || []).slice(-3).includes(0);
      const kind = recentMiss || !med ? 'wrong' : med <= 2500 ? 'correct' : 'slow';
      return { string, fret, kind, label: T.PC_PLAIN[T.mod(GT.openStrings()[string] + fret)], title: `${secs(med)}, ${pct(s.ok, s.n)} right` };
    });
    const box = h('div', { class: 'neck' });
    GT.fretboard.render(box, { from: 0, to: 15, tuning: GT.openStrings(), capo: GT.capo(), markers, leftHanded: settings.leftHanded, orientation: settings.orientation, turn: true, label: 'Note speed map' });
    return h('section', { class: 'lib-section' }, h('h2', null, 'Note names: speed map'),
      h('p', null, 'Green: under 2.5 seconds. Yellow: slower. Red: missed in the last three answers. Positions you have not practiced stay empty.'), box);
  }
  function backup() {
    const status = h('p', { class: 'small muted', role: 'status', style: 'margin-top:8px' });
    const replace = h('input', { type: 'checkbox' });
    const file = h('input', { type: 'file', accept: 'application/json,.json', hidden: true });
    file.addEventListener('change', async () => {
      const f = file.files[0]; if (!f) return;
      const replaceHistory = replace.checked;
      // The page loads again, so the settings and the Library choices in memory come from the file too.
      try {
        const data = JSON.parse(await f.text());
        if (replaceHistory && !confirm('Replace practice history? Results missing from the file will be removed. Save a copy first.')) return;
        store.importAll(data, replaceHistory);
        GT.clearRounds();
        status.textContent = 'Progress loaded from the file.';
        setTimeout(() => location.reload(), 600);
      }
      catch (e) { status.textContent = e.message || 'The file could not be read.'; }
      finally { file.value = ''; }
    });
    const save = () => {
      let copy;
      try { copy = store.exportAll(); } catch { status.textContent = 'Cannot read browser storage. Backup not saved.'; return; }
      const blob = new Blob([JSON.stringify(copy, null, 1)], { type: 'application/json' });
      const a = h('a', { href: URL.createObjectURL(blob), download: `${GT.instrument}-progress-${P.today()}.json` });
      document.body.append(a); a.click(); a.remove();
      setTimeout(() => URL.revokeObjectURL(a.href), 30000);
      status.textContent = 'Download requested. Check your downloads.';
    };
    const reset = () => {
      if (!confirm('Delete all progress in this browser? Your settings stay. This cannot be undone unless you saved a file.')) return;
      const updates = new Map();
      // Rewind drill options changed by automatic progression, without changing manual options.
      // Stage those writes with the history deletion so either all of them succeed or none do.
      for (const d of D.list) for (const key of new Set(T.INSTRUMENTS[GT.instrument].counts.map(n => 'config.' + T.progressId(d.id, GT.instrument, n)))) {
        const saved = store.get(key);
        if (!saved) continue;
        try {
          const defaults = D.defaultsOf(d);
          const config = Object.assign({}, defaults, saved), back = {};
          if (d.stages && config.auto !== false) back.set = defaults.set;
          if (key === 'config.' + GT.progressId(d.id)) {
            const begin = Object.assign({}, defaults, d.start ? d.start() : {});
            for (const s of P.ladder(d, Object.assign({}, config, back))) {
              if (s.kind === 'more' ? config.auto : config.harder) for (const k of Object.keys(s.patch)) back[k] = begin[k];
            }
          }
          if (Object.keys(back).length) updates.set(key, Object.assign({}, saved, back, { skip: [] }));
        } catch { /* a bad drill option must not make practice history impossible to delete */ }
      }
      try {
        store.clearProgress(updates);
      } catch (e) {
        status.textContent = e.message || 'Could not finish deleting progress. Check storage access.';
        return;
      }
      GT.clearRounds();
      status.textContent = 'Progress deleted.';
      setTimeout(() => GT.render(), 600);
    };
    return h('section', { class: 'lib-section' }, h('h2', null, 'Backup'),
      h('div', { class: 'row' },
        h('button', { type: 'button', class: 'btn', onclick: save }, 'Save progress to a file'),
        h('button', { type: 'button', class: 'btn', onclick: () => file.click() }, 'Load progress from a file'),
        h('button', { type: 'button', class: 'btn', onclick: reset }, 'Delete all progress')),
      h('p', { class: 'small muted' }, 'Loading overwrites matching entries, including settings. Other results stay unless you choose Replace. Audio files are not included.'),
      h('label', { class: 'row' }, replace, 'Replace practice history when loading'), file, status);
  }

  function settingsPage(main) {
    const redraw = () => GT.render();
    // A change redraws the page. Keep the place on it.
    const set = patch => { const y = root.scrollY; GT.saveSettings(patch); redraw(); root.scrollTo(0, y); };
    const volume = h('input', { type: 'range', min: 0, max: 1, step: 0.05, value: settings.volume, 'aria-label': 'Volume' });
    volume.addEventListener('change', () => { GT.saveSettings({ volume: Number(volume.value) }); A.note(57, 0, 0.8); });
    // Each string count has its own tuning: the two settings that hold it have the count in their names.
    const count = GT.strings(), counts = T.INSTRUMENTS[GT.instrument].counts, [tuningKey, customKey] = T.tuningKeys(GT.instrument, count);
    const isCustom = settings[tuningKey] === 'custom' && Array.isArray(settings[customKey]) && settings[customKey].length === count;
    const chosen = isCustom ? 'custom' : (GT.tunings().find(t => t.id === settings[tuningKey]) || GT.tunings()[0]).id;
    // A long list shows in groups: the standard tuning, the lower ones, the open ones.
    const option = t => h('option', { value: t.id, selected: t.id === chosen }, t.name), groups = [...new Set(GT.tunings().map(t => t.group).filter(Boolean))];
    const tuning = h('select', { 'aria-label': 'Tuning' }, groups.length > 1 ? groups.map(g => g === 'Standard' ? GT.tunings().filter(t => t.group === g).map(option) : h('optgroup', { label: g }, GT.tunings().filter(t => t.group === g).map(option))) : GT.tunings().map(option),
      h('option', { value: 'custom', selected: isCustom }, 'Custom'));
    // A custom tuning starts from the tuning you had. Each string goes up to five semitones down or four up from
    // the standard tuning. A string that starts outside of that, as in the bass tuning with a high C, keeps its
    // note in the list.
    tuning.addEventListener('change', () => set(tuning.value === 'custom'
      ? { [tuningKey]: 'custom', [customKey]: Array.isArray(settings[customKey]) && settings[customKey].length === count ? settings[customKey] : GT.tuning().slice() } : { [tuningKey]: tuning.value }));
    const midiName = m => `${T.PC_SHARP[m % 12]}${Math.floor(m / 12) - 1}`;
    const custom = isCustom ? h('div', { class: 'tuning-edit', role: 'group', 'aria-label': 'Custom tuning, low string first', style: `--strings:${count}` }, GT.tuning().map((m, s) => {
      const lowest = Math.min(GT.standard()[s] - 5, m), highest = Math.max(GT.standard()[s] + 4, m);
      const pick = h('select', { 'aria-label': `${GT.fretboard.ordinal(GT.stringNumber(s))} string` }, Array.from({ length: highest - lowest + 1 }, (_, k) => lowest + k).map(v => h('option', { value: v, selected: v === m }, midiName(v))));
      pick.addEventListener('change', () => { const next = GT.tuning().slice(); next[s] = Number(pick.value); set({ [customKey]: next }); });
      return h('label', null, h('span', { class: 'small muted' }, `${GT.stringNumber(s)}`), pick);
    })) : null;
    const capo = h('select', { 'aria-label': 'Capo' }, Array.from({ length: 10 }, (_, k) => h('option', { value: k, selected: k === (settings.capo || 0) }, k ? `Fret ${k}` : 'No capo')));
    capo.addEventListener('change', () => set({ capo: Number(capo.value) }));
    const pitch = h('select', { 'aria-label': 'Pitch of A' }, [432, 435, 438, 440, 441, 442, 443, 444, 446].map(v => h('option', { value: v, selected: v === GT.a4() }, `${v} Hz`)));
    pitch.addEventListener('change', () => { set({ a4: Number(pitch.value) }); A.note(69, 0, 1.2); });
    const preview = h('div', { class: 'neck' });
    // The shape of an open G chord, on the six high strings, with the notes it gives in your tuning and at your capo.
    // The lowest note is the square.
    // On a bass the preview shows the natural notes of the first five frets.
    const bass = GT.instrument === 'bass', names = GT.stringNames();
    const open = GT.openStrings(), extra = GT.extraStrings(), low = open[extra] + 3;
    const naturals = () => open.flatMap((m, string) => [0, 1, 2, 3, 4, 5].map(fret => ({ string, fret, kind: 'other', label: T.PC_PLAIN[T.mod(m + fret)] })).filter(x => x.label.length === 1));
    const shape = bass ? naturals() : [[0, 3], [1, 2], [2, 0], [3, 0], [4, 0], [5, 3]].map(([s, fret]) => {
      const string = s + extra;
      const semi = T.mod(open[string] + fret - low);
      return { string, fret, kind: semi === 0 ? 'root' : semi === 3 || semi === 4 ? 'third' : semi === 7 ? 'fifth' : 'other', label: T.PC_PLAIN[T.mod(open[string] + fret)] };
    });
    GT.fretboard.render(preview, { from: 0, to: 7, tuning: open, capo: GT.capo(), leftHanded: settings.leftHanded, orientation: settings.orientation, markers: shape, label: 'Preview' });
    // Dot colors: by degree or by note. The panel holds one color field for each color of the mode in use. A new
    // color shows at once on every dot: the dots take their colors from the page, so the page is not drawn again.
    const byNote = settings.dotColors === 'note', page = getComputedStyle(document.documentElement);
    const now = name => page.getPropertyValue(name).trim().toLowerCase();
    // A color field looks like a dot on the neck, with its name inside: a square for the root, a circle for the
    // others. The color input lies on top of it, invisible, so a tap opens the color picker of the browser.
    const pickColor = (name, text, dot, value, onPick) => {
      const input = h('input', { type: 'color', value, 'aria-label': `Color of ${name}` });
      input.addEventListener('input', () => { onPick(input.value); startColors.disabled = false; });
      return h('label', { class: 'color-pick', title: name },
        h('span', Object.assign({ class: 'color-dot', 'aria-hidden': 'true' }, dot), [].concat(text).map(t => h('span', null, t))), input);
    };
    const NOTE_LABELS = [['C'], ['C♯', 'D♭'], ['D'], ['D♯', 'E♭'], ['E'], ['F'], ['F♯', 'G♭'], ['G'], ['G♯', 'A♭'], ['A'], ['A♯', 'B♭'], ['B']];
    const DEGREE_LABELS = [['root', 'the root', '1'], ['third', 'the 3rd', '3'], ['fifth', 'the 5th', '5'], ['seventh', 'the 7th', '7'], ['other', 'the other notes', '2 4 6']];
    const own = byNote ? (settings.noteColors || []).some(Boolean) : Object.keys(settings.degreeColors || {}).length > 0;
    const startColors = h('button', { type: 'button', class: 'btn', disabled: !own, onclick: () => set(byNote ? { noteColors: null } : { degreeColors: null }) }, 'Start colors');
    const colorEdit = h('details', { class: 'drill-help color-edit', open: colorsOpen || null },
      h('summary', null, byNote ? 'Change the note colors' : 'Change the degree colors'),
      h('div', { class: 'color-picks' + (byNote ? ' is-notes' : ''), role: 'group', 'aria-label': byNote ? 'Note colors' : 'Degree colors' }, byNote
        ? NOTE_LABELS.map((n, pc) => pickColor(n.join(' or '), n, { class: `color-dot fb-n${pc}${n.length > 1 ? ' is-two' : ''}` }, now(`--n${pc}`),
          v => { const next = Array.from({ length: 12 }, (_, i) => (settings.noteColors || [])[i] || null); next[pc] = v; GT.saveSettings({ noteColors: next }); }))
        : DEGREE_LABELS.map(([k, n, text]) => pickColor(n, text, { class: `color-dot fb-${k}${k === 'root' ? ' is-root' : ''}${text.length > 2 ? ' is-long' : ''}` }, now(`--${k}`),
          v => GT.saveSettings({ degreeColors: Object.assign({}, settings.degreeColors, { [k]: v }) })))),
      h('p', null, 'A color that you choose applies in the light and in the dark theme.'),
      h('div', null, startColors));
    colorEdit.addEventListener('toggle', () => { colorsOpen = colorEdit.open; });
    const block = (title, ...rows) => h('section', { class: 'lib-section', id: 'prefs-' + title, tabindex: '-1' }, h('h2', { class: 'pref-heading' }, D.icon(title === 'Practice' ? 'train' : title.toLowerCase()), title), h('div', { style: 'display:grid;gap:16px' }, rows));
    main.append(h('div', { class: 'settings' },
      h('div', { class: 'page-head' }, h('div', null, h('h1', null, 'Settings'), h('p', null, 'Saved in this browser. They apply to the library and to every drill.'))),
      h('div', { class: 'jump-row', role: 'group', 'aria-label': 'Settings sections' }, ['Neck', 'Sound', 'Practice', 'Look', 'About'].map(label =>
        h('button', { type: 'button', class: 'btn', onclick: () => {
          const to = document.getElementById('prefs-' + label);
          to.focus({ preventScroll: true }); to.scrollIntoView({ block: 'start' });
        } }, label))),
      block('Look',
        D.field('Theme', GT.segmented('Theme', [['auto', 'Automatic'], ['light', 'Light'], ['dark', 'Dark']], settings.theme, v => set({ theme: v }))),
        h('p', { class: 'small muted' }, 'Automatic follows the light or dark setting of your device.'),
        D.field('Dot colors', GT.segmented('Dot colors', [['degree', 'By degree'], ['note', 'By note']], byNote ? 'note' : 'degree', v => set({ dotColors: v }))),
        h('p', { class: 'small muted' }, 'The colors of the notes on a neck and on the piano. By degree: the color shows the root, the 3rd, the 5th, the 7th or another note of the chord or scale. By note: each of the 12 notes has its own color. In both, the root is a square.'),
        colorEdit),
      block('Neck',
        D.field('Hand', GT.segmented('Hand', [[false, 'Right-handed'], [true, 'Left-handed']], settings.leftHanded, v => set({ leftHanded: v }))),
        D.field('Direction', GT.segmented('Direction', [['horizontal', 'Horizontal'], ['vertical', 'Vertical']], GT.fretboard.isUpright(settings.orientation) ? 'vertical' : 'horizontal', v => set({ orientation: v }))),
        h('p', { class: 'small muted' }, `Horizontal: the nut on the left and the high ${names[names.length - 1]} on top, like tab. On a phone a long neck scrolls sideways. Vertical: the nut on top and the low ${names[0]} on the left, like a chord chart. On a phone, a switch beside each neck changes this too.`),
        D.field('Frets in the library', GT.segmented('Frets', [[12, '12'], [15, '15'], [24, '24']], settings.frets, v => set({ frets: v }))),
        D.field('Strings', GT.segmented('Strings', counts.map(n => [n, String(n)]), count, v => set({ strings: v }))),
        h('p', { class: 'small muted' }, OTHER.strings, h('a', { href: GT.otherHref('') }, OTHER.name), '.'),
        D.field('Tuning', tuning),
        custom,
        bass ? null : D.field('Capo', capo),
        preview,
        bass ? null : h('p', { class: 'small muted' }, 'With a capo, the open strings sound at the capo, in the Library and in the drills. The colored bar on a neck is the capo, and the fret numbers still count from the nut. Chords keep the names of their sound. The tuner and the CAGED drill ignore the capo.')),
      block('Sound',
        D.field('Sound', GT.segmented('Sound', [[false, 'On'], [true, 'Off']], !!settings.muted, v => set({ muted: v }))),
        bass ? D.field('Voice', GT.segmented('Voice', [['fingers', 'Fingers'], ['pick', 'Pick'], ['soft', 'Soft tone']], GT.voice(), v => { set({ voice: v }); A.notes([28, 35, 40, 43], 'up', 0.35, 0.9); }))
          : D.field('Voice', GT.segmented('Voice', [['pluck', 'Steel string'], ['nylon', 'Nylon string'], ['clean', 'Electric'], ['drive', 'Overdrive'], ['soft', 'Soft tone']], GT.voice(), v => { set({ voice: v }); v === 'drive' ? A.notes([40, 47, 52], 'strum') : A.notes([48, 52, 55, 60], 'strum'); })),
        bass ? null : h('p', { class: 'small muted' }, 'Overdrive is an electric guitar with distortion. The ear drills and the play-along loops stay clean with it, so you can tell the notes apart.'),
        bass ? h('p', { class: 'small muted' }, 'Fingers: a round, dark note, as a finger plucks it. Pick: a clear start and more overtones, so a phone speaker plays it better. A chord that you hear as an example keeps the sound of a guitar.') : null,
        D.field('Volume', volume),
        D.field('Pitch of A', pitch),
        h('p', { class: 'small muted' }, 'The pitch that the tuner, the listening drill and the sounds of the site take for the note A. Most music uses 440 Hz. Slow down does not change the pitch of a song.'),
        h('div', null, h('button', { type: 'button', class: 'btn', disabled: !!settings.muted, onclick: () => bass ? A.notes([28, 35, 40, 43], 'up', 0.35, 0.9) : A.notes([40, 47, 52, 56, 59, 64], 'strum') }, '▶ Test sound'))),
      block('Practice',
        'vibrate' in navigator ? D.field('Touch feedback', GT.segmented('Touch feedback', [[false, 'Off'], [true, 'On']], settings.haptics === true, v => set({ haptics: v }))) : null,
        D.field('Daily goal', GT.segmented('Daily goal', [[5, '5 min'], [10, '10 min'], [15, '15 min'], [20, '20 min']], settings.goal || 10, v => set({ goal: v }))),
        D.field('After a right answer', GT.segmented('After a right answer', [[true, 'Go on by itself'], [false, 'Wait for me']], settings.autoAdvance !== false, v => set({ autoAdvance: v }))),
        D.field('Page after an answer', GT.segmented('Page after an answer', [[false, 'Stays'], [true, 'Moves to the answer']], settings.answerMove === true, v => set({ answerMove: v }))),
        h('p', { class: 'small muted' }, 'Stays: the result and the Next button show under the answer buttons, and you scroll down for the picture of the answer. Moves: the page goes down to the whole answer, and comes back at the next question.'),
        D.field('Count-in', GT.segmented('Count-in', [[true, 'One bar'], [false, 'Off']], settings.countIn !== false, v => set({ countIn: v }))),
        h('p', { class: 'small muted' }, 'One bar of clicks before a strumming pattern or a rhythm starts. Read mode of Tap in time always counts in: you need the tempo before the first note.')),
      block('About',
        h('p', { class: 'muted' }, 'Everything runs in your browser. Nothing is sent anywhere, except that YouTube sees which video you open in Slow down. The sound is made by the browser, so the site works offline after the first visit.'),
        h('p', { class: 'muted' }, 'Found a wrong note or a bug, or have an idea? Report it on GitHub. The code of the site is there too.'),
        h('div', { class: 'row about-links' },
          h('a', { class: 'btn', href: `${REPO}/issues/new`, target: '_blank', rel: 'noopener' }, 'Report a problem'),
          h('a', { class: 'btn', href: REPO, target: '_blank', rel: 'noopener' }, 'Code on GitHub'),
          h('a', { class: 'btn site-btn', href: GT.otherHref() }, GT.siteMark(GT.instrument === 'bass' ? 'guitar' : 'bass', 'bm-other'), OTHER.name)),
        h('p', { class: 'muted coffee-text' }, COFFEE_TEXT),
        // The official badge, as a copy in the files of the site: no other server sees the visitor, and it shows offline.
        h('a', { class: 'coffee', href: COFFEE, target: '_blank', rel: 'noopener' }, h('img', { src: 'css/bmc-button.png', alt: 'Buy me a coffee', width: 171, height: 48 })),
        h('p', { class: 'small faint site-version' }, h('a', { href: `${REPO}/releases/tag/v${GT.version}`, target: '_blank', rel: 'noopener', title: 'What changed in this version' }, `Version ${GT.version}`)))));
  }
  // The color panel in Settings stays open when the page is drawn again after a change.
  let colorsOpen = false;
  const REPO = 'https://github.com/ivnvxd/guitar-trainer';
  const COFFEE = 'https://www.buymeacoffee.com/ivnvxd';
  const COFFEE_TEXT = "The site is free and has no ads. If it helps your playing, I'd really appreciate a coffee.";
  // The two sites name each other on this page: under the string count, and with a button in About.
  const OTHER = Object.assign({}, GT.otherSite, { strings: GT.instrument === 'bass' ? 'For a guitar with 6 or 7 strings, open ' : 'For a bass with 4 or 5 strings, open ' });

  GT.route('progress', { render: progressPage });
  GT.route('settings', { render: settingsPage });
})(window);
