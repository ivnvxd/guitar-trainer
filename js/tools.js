/* Tools: the Tools tab, its row of tools, and the metronome. */
(function (root) {
  'use strict';
  const GT = root.GT;
  const A = GT.audio;
  const { h, store } = GT;

  // The metronome. Besides the tempo and the beats it has practice modes for your time: clicks between the beats,
  // a click on 2 and 4 only, bars without a click, random silent beats and a tempo that rises by itself.
  // The settings of the metronome, as it saves them, and the way they go to the sound. The metronome page and
  // the bar on the other pages both start the click with them.
  const metroSaved = () => Object.assign({ bpm: 80, beats: 4, sub: 1, backbeat: false, gap: 'off', mute: 0, ramp: 0, accent: true }, store.get('metronome', {}));
  const GAPS = { off: null, '3-1': [3, 1], '2-2': [2, 2], '1-3': [1, 3] };
  const metroOpts = (saved, onBar) => ({
    sub: saved.sub,
    plan: bar => GT.rhythm.clickPlan(bar, { beats: saved.beats, sub: saved.sub, accent: saved.accent, backbeat: saved.backbeat, gap: GAPS[saved.gap], mute: saved.mute }),
    ramp: saved.ramp ? { step: saved.ramp, every: 4, max: 220 } : null,
    onBar
  });
  let practice = null;
  function metronome(main, lesson) {
    // A lesson owns a temporary preset, including the floating controls after Back.
    if (lesson || practice) A.stopMetronome();
    practice = lesson ? { bpm:lesson.bpm, beats:4, sub:1, accent:true, backbeat:false, gap:lesson.gap, ramp:0, mute:0 } : null;
    const saved = practice || metroSaved();
    const D = GT.drills;
    // A tempo that rises shows in the number at each bar, but not while you type a tempo there.
    const opts = () => metroOpts(saved, (bar, bpm) => { barLabel.textContent = lesson?.take ? (bar ? `Bar ${bar}` : 'Count in') : `Bar ${bar + 1}`; slider.value = bpm; if (document.activeElement !== bpmOut) bpmOut.value = bpm; });
    const dots = h('div', { class: 'beats', 'aria-hidden': 'true' });
    // The large number is a box: tap it and type a tempo.
    const bpmOut = h('input', { type: 'number', class: 'bpm', min: 40, max: 220, value: saved.bpm, inputmode: 'numeric', 'aria-label': 'Tempo in beats per minute. Type a number.' });
    bpmOut.addEventListener('change', () => setBpm(Number(bpmOut.value) || saved.bpm));
    bpmOut.addEventListener('focus', () => bpmOut.select());
    const slider = h('input', { type: 'range', min: 40, max: 220, value: saved.bpm, 'aria-label': 'Tempo in beats per minute' });
    const toggle = h('button', { type: 'button', class: 'btn btn-primary btn-big pulse-play' }, 'Start', h('span', { class: 'kbd' }, 'Space'));
    const barLabel = h('span', null, 'Ready');
    const state = h('span');
    const drawDots = (active, silent) => {
      if (dots.childElementCount !== saved.beats) {
        dots.replaceChildren(...Array.from({ length: saved.beats }, (_, i) => h('i', null, String(i + 1))));
      }
      [...dots.children].forEach((el, i) => {
        el.className = i !== active ? '' : silent ? 'on is-silent' : i === 0 && saved.accent ? 'on first' : 'on';
      });
      state.textContent = silent ? 'Silent' : `${saved.beats} beats · ${['', 'Quarters', '8ths', 'Triplets', '16ths'][saved.sub]}`;
    };
    const save = () => { if (!lesson) store.set('metronome', saved); };
    const setBpm = v => { saved.bpm = Math.max(40, Math.min(220, Math.round(v))); slider.value = saved.bpm; bpmOut.value = saved.bpm; A.setTempo(saved.bpm); save(); };
    // The tempo that sounds: with Speed up it is above the one you set, and a step by a button or a key goes from it.
    const bpmNow = () => A.metronomeRunning ? A.metronomeBpm : saved.bpm;
    slider.addEventListener('input', () => setBpm(Number(slider.value)));
    const start = () => { if (!A.startMetronome(saved.bpm, saved.beats, drawDots, opts())) { barLabel.textContent = 'No audio'; return; } toggle.firstChild.textContent = 'Stop'; };
    const stop = () => { A.stopMetronome(); toggle.firstChild.textContent = 'Start'; drawDots(-1); barLabel.textContent = 'Ready'; slider.value = saved.bpm; bpmOut.value = saved.bpm; };
    // A new mode applies at once: a running metronome starts again with it.
    const setMode = patch => { Object.assign(saved, patch); save(); drawDots(-1); if (A.metronomeRunning) start(); };
    const seg = (label, options, key) => D.field(label, GT.segmented(label, options, saved[key], v => setMode({ [key]: v })));
    const modes = h('div', { class: 'opts metro-modes' },
      seg('Clicks', [[1, 'Beats'], [2, '8ths'], [3, 'Triplets'], [4, '16ths']], 'sub'),
      seg('Accent', [[true, 'Beat 1'], [false, 'None']], 'accent'),
      seg('Click on', [[false, 'Every beat'], [true, saved.beats <= 3 ? 'Beat 2' : saved.beats <= 5 ? '2 and 4' : '2, 4 and 6']], 'backbeat'),
      seg('Silent bars', [['off', 'Off'], ['3-1', '3 + 1'], ['2-2', '2 + 2'], ['1-3', '1 + 3']], 'gap'),
      seg('Random gaps', [[0, 'Off'], [0.2, '1 in 5'], [0.4, '2 in 5']], 'mute'),
      seg('Speed up', [[0, 'Off'], [2, '+2'], [5, '+5']], 'ramp'),
      h('p', { class: 'small muted' }, 'Silent bars: 3 + 1 is three bars with the click, then one without. Random gaps leave out single beats. Keep playing through the silence, and check that you land with the click when it comes back. Speed up adds beats per minute every four bars.'));
    toggle.addEventListener('click', () => A.metronomeRunning ? stop() : start());
    let taps = [];
    const tap = () => {
      const now = performance.now();
      if (now - taps[taps.length - 1] > 1700) taps = [];
      taps = taps.slice(-5).concat(now);
      if (taps.length >= 3) { const gaps = taps.slice(1).map((t, i) => t - taps[i]); setBpm(60000 / (gaps.reduce((a, b) => a + b, 0) / gaps.length)); }
    };
    const onKey = e => {
      if (e.repeat && [' ', 't', 'T'].includes(e.key)) return;
      if (e.metaKey || e.ctrlKey || e.altKey) return;
      const el = document.activeElement || {};
      if (['INPUT', 'SELECT'].includes(el.tagName)) return;
      // Space on a button you reached with the keyboard, or on a link, does that button or link.
      if (e.key === ' ' && el !== toggle && el.matches && el.matches('a, summary, button:focus-visible')) return;
      if (e.key === ' ') { e.preventDefault(); toggle.click(); }
      else if (e.key === 't' || e.key === 'T') tap();
      else if (e.key === 'ArrowUp' || e.key === '+') { e.preventDefault(); setBpm(bpmNow() + 1); }
      else if (e.key === 'ArrowDown' || e.key === '-') { e.preventDefault(); setBpm(bpmNow() - 1); }
    };
    document.addEventListener('keydown', onKey);
    drawDots(-1);
    const step = n => h('button', { type: 'button', class: 'btn ' + (n > 0 ? 'pulse-plus' : 'pulse-minus'),
      'aria-label': `${n > 0 ? 'Increase' : 'Decrease'} by ${Math.abs(n)} BPM`, onclick: () => setBpm(bpmNow() + n) },
      (n > 0 ? '+' : '−') + (Math.abs(n) === 1 ? '' : Math.abs(n)));
    const meter = GT.segmented('Beats per bar', [2,3,4,5,6,7].map(n => [n, String(n)]), saved.beats, beats => {
      setMode({ beats });
      modes.children[2].querySelectorAll('button')[1].textContent = beats <= 3 ? 'Beat 2' : beats <= 5 ? '2 and 4' : '2, 4 and 6';
    });
    main.append(h('div', { class: 'drill pulse' },
      lesson ? h('a',{class:'recent-link',href:'#/'+lesson.back},'‹ Return to lesson') : null,
      h('h1', null, lesson ? lesson.step.title : 'Metronome'),
      lesson?.take ? h('p',{class:'small'},'Record with a separate device or app. Start recording first, then press Start. Count in for one bar.') : null,
      h('div', { class: 'pulse-panel' },
        h('div', { class: 'pulse-face' },
          h('div', { class: 'pulse-line' }, barLabel, state),
          h('div', { class: 'pulse-number' }, step(-1), h('label', null, bpmOut, 'BPM'), step(1)), dots),
        h('div', { class: 'tempo-row' }, step(-5), slider, step(5)),
        h('div', { class: 'pulse-actions' }, toggle,
          h('button', { type: 'button', class: 'btn', onclick: tap }, 'Tap tempo', h('span', { class: 'kbd' }, 'T')))),
      lesson ? h('section',{class:'lib-section'},h('b',null,'Lesson practice · temporary settings'),h('p',null,lesson.step.task),h('p',{class:'small'},lesson.step.pass)) : null,
      h('div', { class: 'pulse-meter' }, D.field('Beats per bar', meter)),
      h('section', { class: 'lib-section' }, h('h2', null, 'Practice settings'), modes),
      h('p', { class: 'small muted drill-keys', style: 'margin-top:14px' }, 'Keys: ', h('span', { class: 'kbd' }, 'Space'), ' start or stop, ', h('span', { class: 'kbd' }, '↑'), h('span', { class: 'kbd' }, '↓'), ' tempo, ', h('span', { class: 'kbd' }, 'T'), ' tap the tempo.')));
    // A click that runs already goes on: the page shows it and takes over its dots.
    if (A.metronomeRunning) { toggle.firstChild.textContent = 'Stop'; slider.value = bpmOut.value = A.metronomeBpm; A.metronomeView(drawDots, opts()); }
    // On the other pages the bar takes over: its dot shows the beat.
    return () => {
      document.removeEventListener('keydown', onKey);
      if (!A.metronomeRunning) practice = null;
      A.metronomeView(barBeat, metroOpts(saved, null));
    };
  }
  // The metronome as a helper on every page: a small bar with start and pause, the tempo, and a cross that closes
  // it. A button in the top bar opens it, and it also comes when you start the metronome on its page and leave.
  // A pause keeps the bar. It folds away while a loop or the tempo trainer plays, because they have their own time.
  // The bar lasts for the visit: a reload of the page takes it away.
  const clickBar = { el: null, open: false };
  // The dot flashes on each beat, stronger on the first one of a bar.
  function barBeat(beat, silent) {
    const d = clickBar.dot;
    if (!d || silent) return;
    d.classList.remove('is-beat', 'is-first');
    void d.offsetWidth;
    d.classList.add('is-beat');
    if (beat === 0) d.classList.add('is-first');
  }
  function buildClickBar() {
    const setBpm = v => {
      const bpm = Math.max(40, Math.min(220, Math.round(v) || metroSaved().bpm));
      A.setTempo(bpm);
      if (practice) practice.bpm = bpm;
      else store.set('metronome', Object.assign({}, store.get('metronome', {}), { bpm }));
      clickBar.num.value = bpm;
    };
    clickBar.num = h('input', { type: 'number', class: 'tempo-num', min: 40, max: 220, inputmode: 'numeric', 'aria-label': 'Tempo in beats per minute' });
    clickBar.num.addEventListener('change', () => setBpm(Number(clickBar.num.value)));
    clickBar.num.addEventListener('focus', () => clickBar.num.select());
    const step = (text, by, name) => GT.held(h('button', { type: 'button', class: 'btn btn-icon', 'aria-label': name }, text), () => setBpm(Number(clickBar.num.value) + by));
    clickBar.dot = h('span', { class: 'play-bar-dot', 'aria-hidden': 'true' });
    clickBar.toggle = h('button', { type: 'button', class: 'btn btn-icon click-toggle', onclick: () => {
      if (A.metronomeRunning) return A.stopMetronome();
      const saved = practice || metroSaved();
      A.startMetronome(saved.bpm, saved.beats, barBeat, metroOpts(saved, null));
    } });
    clickBar.el = h('div', { class: 'play-bar click-bar', role: 'region', 'aria-label': 'Metronome' }, clickBar.dot, clickBar.toggle,
      h('span', { class: 'stepper' }, step('−', -1, 'Slower'), h('label', { class: 'tempo-box' }, clickBar.num, h('span', null, 'bpm')), step('+', 1, 'Faster')),
      h('a', { class: 'btn btn-icon', href: '#/tools/metronome', 'aria-label': 'Open the metronome page', title: 'All settings of the metronome' }, GT.drills.icon('sliders')),
      h('button', { type: 'button', class: 'btn btn-icon', 'aria-label': 'Close the metronome bar', title: 'Close', onclick: () => { A.stopMetronome(); practice = null; clickBar.open = false; showClickBar(); } }, '✕'));
    document.body.append(clickBar.el);
  }
  function showClickBar() {
    // A click that you started on the metronome page opens the bar for the other pages.
    if (A.metronomeRunning) clickBar.open = true;
    const onPage = location.hash.startsWith('#/tools/metronome'), running = A.metronomeRunning;
    const on = clickBar.open && !onPage && !A.loopRunning && !A.rhythmRunning;
    topButton.hidden = onPage;
    topButton.setAttribute('aria-pressed', String(clickBar.open));
    if (on && !clickBar.el) buildClickBar();
    if (!clickBar.el) return;
    clickBar.el.hidden = !on;
    document.body.classList.toggle('has-click-bar', on);
    if (!on) return;
    clickBar.el.classList.toggle('is-paused', !running);
    // Two bars for pause, a triangle for start: drawn, because a phone may show the signs of a font in another shape.
    const sign = GT.fretboard.el('svg', { viewBox: '0 0 24 24', class: 'icon', 'aria-hidden': 'true' });
    GT.fretboard.el('path', running ? { d: 'M8.5 6v12M15.5 6v12' } : { d: 'M8 5.5l11 6.5-11 6.5z', class: 'is-filled' }, sign);
    clickBar.toggle.replaceChildren(sign);
    clickBar.toggle.setAttribute('aria-label', running ? 'Pause the metronome' : 'Start the metronome');
    // A tempo that rises by itself shows in the bar too.
    if (document.activeElement !== clickBar.num) clickBar.num.value = running ? A.metronomeBpm : (practice || metroSaved()).bpm;
  }
  // The button in the top bar, before the sound button: it opens the bar, and a second tap closes it.
  const topIcon = GT.fretboard.el('svg', { viewBox: '0 0 24 24', class: 'icon', 'aria-hidden': 'true' });
  GT.fretboard.el('path', { d: 'M4 21 8 3h5l1 5m2 6 1.5 7H4M10 17l10-13M16 9l2 1.5M7 17h6' }, topIcon);
  const topButton = h('button', { type: 'button', class: 'metro-btn', 'aria-pressed': 'false', 'aria-label': 'Metronome', title: 'Metronome', onclick: () => {
    if (clickBar.open) { A.stopMetronome(); practice = null; clickBar.open = false; } else clickBar.open = true;
    showClickBar();
  } }, topIcon);
  const soundButton = document.querySelector('.sound-btn');
  if (soundButton) soundButton.before(topButton);
  A.onMetronome = showClickBar;
  root.addEventListener('hashchange', showClickBar);
  // A loop or the trainer that starts or stops gives no sign: the bar looks a few times a second.
  setInterval(() => { if (clickBar.open) showClickBar(); }, 400);

  // The Tools tab: the tools you use with the guitar in your hands.
  // One-minute changes: two chords take turns for one minute. You count the changes yourself, and the page keeps
  // your best number for each pair of chords.
  function minute(main) {
    const T = GT.theory, FB = GT.fretboard;
    const saved = Object.assign({ pair: ['C:major', 'G:major'], best: {} }, store.get('minute', {}));
    const save = () => store.set('minute', saved);
    const chords = T.OPEN_CHORDS.filter(o => o.chord !== 'power');
    const idOf = o => `${o.root}:${o.chord}`, nameOf = o => T.chordName(o.root, T.chordById(o.chord));
    const byId = id => chords.find(o => idOf(o) === id) || chords[0];
    const keyOf = pair => pair.slice().sort().join('|'), pairName = key => key.split('|').map(id => nameOf(byId(id))).join(' and ');
    let timer = null, phase = 'ready';
    const clock = h('output', { class: 'bpm minute-clock', 'aria-live': 'off' }, '60');
    const say = h('p', { class: 'muted minute-say', 'aria-live': 'polite' });
    const button = h('button', { type: 'button', class: 'btn btn-primary btn-big' }, 'Start');
    const count = h('input', { type: 'number', class: 'tempo-num minute-count', min: 0, max: 200, inputmode: 'numeric', 'aria-label': 'How many changes' });
    const result = h('form', { class: 'row minute-result', hidden: true }, h('label', { class: 'minute-ask' }, 'How many changes? ', count), h('button', { type: 'submit', class: 'btn btn-primary' }, 'Save'));
    const charts = h('div', { class: 'minute-charts' }), picks = h('div', { class: 'minute-picks', role: 'group', 'aria-label': 'Pick two chords' }), table = h('div');
    // A chord chart with finger numbers, as on the Chords page.
    const chart = o => {
      const frets = GT.sixFrets(o.frets), std = GT.standard();
      const fingers = T.fingers(frets), tones = T.tonesOn(o.root, T.chordById(o.chord)), box = h('div', { class: 'neck' });
      FB.render(box, { from: 0, to: 4, tuning: std, capo: 0, orientation: 'vertical', mini: true, leftHanded: GT.settings.leftHanded, label: `${nameOf(o)} chord`,
        muted: frets.map((f, s) => f === null ? s : null).filter(s => s !== null),
        markers: frets.map((f, s) => f === null ? null : { string: s, fret: f, label: fingers[s] ? String(fingers[s]) : '', kind: FB.degreeKind((tones.find(t => t.pc === T.mod(std[s] + f)) || {}).label || '1') }).filter(Boolean) });
      return h('div', { class: 'card minute-chart' }, h('h3', null, nameOf(o)), box);
    };
    const draw = () => {
      const key = keyOf(saved.pair), best = saved.best[key];
      charts.replaceChildren(...saved.pair.map(id => chart(byId(id))));
      picks.replaceChildren(...chords.map(o => h('button', { type: 'button', class: 'chip', 'aria-pressed': String(saved.pair.includes(idOf(o))), disabled: phase !== 'ready' && phase !== 'done', onclick: () => {
        // A tap on a third chord takes the place of the chord you picked first.
        if (saved.pair.includes(idOf(o))) return;
        saved.pair = [saved.pair[1], idOf(o)]; save(); reset();
      } }, nameOf(o))));
      if (phase === 'ready') say.textContent = best ? `Your best for ${pairName(key)}: ${best} changes.` : `No number yet for ${pairName(key)}.`;
      const rows = Object.entries(saved.best).sort((a, b) => b[1] - a[1]);
      table.replaceChildren(...(rows.length ? [h('h2', null, 'Your pairs'), h('table', { class: 'table' }, h('tbody', null, rows.map(([k, n]) => h('tr', null, h('td', null, pairName(k)), h('td', null, `${n} changes`),
        h('td', null, h('button', { type: 'button', class: 'btn btn-text', onclick: () => { saved.pair = k.split('|'); save(); reset(); root.scrollTo({ top: 0 }); } }, 'Again'))))))] : []));
    };
    // The screen stays on for the minute: your hands are on the guitar, and a locked phone would end it in silence.
    const stop = () => { clearInterval(timer); timer = null; A.keepAwake(false); };
    function reset() { stop(); A.silence(); phase = 'ready'; clock.textContent = '60'; button.textContent = 'Start'; result.hidden = true; draw(); }
    const run = () => {
      // Three beeps count you in, then the minute runs. A high beep ends it.
      phase = 'count'; button.textContent = 'Stop'; result.hidden = true; draw();
      A.keepAwake(true);
      const from = performance.now() + 3000;
      [0, 1, 2].forEach(i => A.note(76, i, 0.12, 0.4));
      A.note(88, 3, 0.2, 0.45);
      A.note(88, 63, 0.5, 0.5);
      timer = setInterval(() => {
        const t = (performance.now() - from) / 1000;
        if (t < 0) { clock.textContent = String(Math.ceil(-t)); say.textContent = 'Get ready…'; return; }
        if (t < 60) { phase = 'run'; clock.textContent = String(Math.ceil(60 - t)); say.textContent = 'Change, strum one time, change. Count each change.'; return; }
        stop(); phase = 'done'; clock.textContent = '0'; button.textContent = 'Start again'; say.textContent = 'Time. Put in your number.';
        result.hidden = false; count.value = ''; draw(); count.focus();
      }, 100);
    };
    button.addEventListener('click', () => phase === 'count' || phase === 'run' ? reset() : run());
    result.addEventListener('submit', e => {
      e.preventDefault();
      const n = Math.round(Number(count.value));
      if (!(n > 0)) return;
      const key = keyOf(saved.pair), was = saved.best[key] || 0;
      if (n > was) { saved.best[key] = n; save(); }
      phase = 'ready'; result.hidden = true; button.textContent = 'Start'; clock.textContent = '60'; draw();
      say.textContent = n > was ? (was ? `${n} changes: a new best. Before, it was ${was}.` : `${n} changes. That is your first number for this pair.`) : `${n} changes. Your best is ${was}.`;
    });
    draw();
    main.append(h('div', { class: 'drill' },
      h('h1', null, 'One-minute changes'),
      h('p', { class: 'muted' }, 'Change between two chords as often as you can in one minute. Strum each chord one time, and count the changes in your head. Clean is better than fast: each string must sound.'),
      charts,
      h('div', { class: 'prompt minute-box' }, clock, say, button, result),
      h('section', { class: 'lib-section' }, h('h2', null, 'Pick two chords'), h('p', null, 'A tap on a third chord takes the place of the chord you picked first.'), picks),
      h('section', { class: 'lib-section' }, table)));
    return () => { stop(); A.silence(); };
  }

  // The tools on three shelves. A tool with lib: true is a page that the Library draws: it brings its own title,
  // line and picture.
  const page = id => Object.assign({ lib: true }, GT.library.toolPages[id]);
  // The bass site has no chord changes to train: its first shelf holds the tools that you play along with.
  const bass = GT.instrument === 'bass';
  const SHELVES = (bass ? [{ name: 'Play along', items: ['fit', 'rhythm'].filter(id => GT.library.toolPages[id]).map(page) }] : [
    { name: 'Your chords', items: [page('fit'), page('changes')] },
    { name: 'Play along', items: [page('rhythm'),
      { id: 'minute', name: 'One-minute changes', title: 'One-minute changes', short: 'Two chords, one minute', line: 'Two chords take turns for one minute. Count your changes and beat your best.' }] }]).concat(
    { name: 'Helpers', items: [
      { id: 'tune', name: 'Tuner', title: 'Tuner', short: 'By ear, microphone or cable', line: `Tune by ear, with the microphone, or with a ${GT.instrument} plugged into a sound card.` },
      { id: 'metronome', name: 'Metronome', title: 'Metronome', short: 'A click that trains your time', line: 'Tempo, accents, silent bars and a rising tempo.' }] });
  // Slow down is the large tool: your own songs, with loops, parts, a key change and a chord guess. It has a wide
  // card above the shelves and a place of its own in the tab row.
  const SONGS = { id: 'play', name: 'Slow down', title: 'Slow down', line: 'Play a song file or a YouTube video slower, at the same pitch. Loop a part, change the key, cut the drums or the voice, and see the chords as a guess.' };
  const TOOLS = SHELVES.flatMap(sh => sh.items).concat(SONGS);
  // A Library page of Tools opens where you left it.
  const hrefOf = t => '#/' + (t.lib && GT.library.last()[t.id] ? GT.library.last()[t.id].href.replace(/^library\//, 'tools/') : 'tools/' + t.id);
  function toolsHome(main) {
    // The song you opened last: its name stands on the card.
    // Use the same shortcuts and order as on the individual pages.
    const songs = Object.values((store.get('player', {}).songs) || {}).filter(s => s && s.name && s.at).sort((a, b) => b.at - a.at);
    main.append(h('div', { class: 'lib-home tools-home' },
      h('div', { class: 'page-head' }, h('div', null, h('h1', null, 'Tools'), h('p', null, `For practice with the ${GT.instrument} in your hands.`))),
      h('div', { class: 'jump-row quick-tools' },
        helpers.map(t => h('a', { class: 'btn', href: hrefOf(t) }, t.name))),
      h('a', { class: 'topic tool-feature', href: '#/tools/play' }, GT.library.thumb('play'),
        h('div', { class: 'topic-text' }, h('h2', null, SONGS.title), h('p', null, SONGS.line),
          h('p', { class: 'topic-last' }, songs.length ? `Go on with: ${songs[0].name}` : 'Open your first song'))),
      h('div', { class: 'shelves', style: `--shelves:${SHELVES.length}` }, SHELVES.map(sh => h('section', { class: 'shelf', 'aria-label': sh.name, style: `--n:${sh.items.length}` }, h('h2', { class: 'shelf-name' }, sh.name),
        h('ul', { class: 'topics' }, sh.items.map(t => h('li', null, h('a', { class: 'topic', href: hrefOf(t) }, GT.library.thumb(t.id),
          h('div', { class: 'topic-text' }, h('h3', null, t.title), h('p', { class: 'topic-line' }, t.line), h('p', { class: 'topic-short' }, t.short)))))))))));
  }
  // Keep the two common tools in fixed positions. A detour to tune should
  // not discard a lesson tempo (or a target note on the way back).
  const helpers = SHELVES.find(sh => sh.items.some(t => t.id === 'tune')).items;
  const helperLinks = new Map();
  function toolsNav(id) {
    const quick = helpers.some(t => t.id === id);
    if (quick) helperLinks.set(id, location.hash);
    const tab = t => h('a', { href: helperLinks.get(t.id) || hrefOf(t),
      'aria-current': String(id === t.id) }, t.name);
    const toggle = h('summary', null, 'More');
    const more = h('details', { open: !quick, onkeydown: e => {
      if (e.key === 'Escape' && more.open) { more.open = false; toggle.focus(); }
    } }, toggle, h('div', { class: 'tool-list' }, TOOLS.filter(t => !helpers.includes(t)).map(tab)));
    return h('nav', { class: 'tool-switch', 'aria-label': 'Tools' },
      h('a', { href: '#/tools' }, 'All tools'), helpers.map(tab), more);
  }
  GT.toolsNav = toolsNav;
  // The Tuner and Slow down are drawn by the Library and the player.
  function libraryTool(main, view, args = []) {
    main.append(...view.render(view.parse(args)));
  }

  let cleanup = null;
  GT.route('tools', {
    render(main, parts) {
      if (cleanup) { cleanup(); cleanup = null; }
      const id = parts[0], tool = TOOLS.find(t => t.id === id);
      if (!helpers.includes(tool)) helperLinks.clear();
      // Name it lives in the Library. A link from the short time it was a tool goes there.
      if (id === 'name') { history.replaceState(history.state, '', `#/library/${parts.join('/')}`); GT.render(); return; }
      // A tool that the bass site does not have opens the nearest page it has, if there is one.
      const near = !tool && bass && id ? GT.library.bassPlace(parts) : null;
      if (near) { history.replaceState(history.state, '', '#/' + near); GT.render(); return; }
      // A page of the Library draws itself, with the rows of Tools above it.
      if (tool && tool.lib) { GT.library.page.render(main, parts, true); cleanup = GT.library.page.leave; return; }
      // A tool page starts with the submenu row; the page of the tool goes under it.
      if (tool) { const page = h('div', { class: 'lib-main' }); main.append(h('div', { class: 'lib' }, toolsNav(id), page)); main = page; }
      if (id === 'metronome') {
        const lesson = parts[1] === 'lesson' && /^[0-8]$/.test(parts[2]) && /^[0-9]$/.test(parts[3])
          ? GT.studio.lessonClick(Number(parts[2]), Number(parts[3])) : null;
        cleanup = metronome(main, lesson);
      }
      else if (id === 'tune') { libraryTool(main, GT.tuner.view, parts.slice(1)); cleanup = GT.tuner.stop; }
      else if (id === 'play') { libraryTool(main, GT.player.view); cleanup = GT.player.leave; }
      else if (id === 'minute' && tool) cleanup = minute(main);
      else toolsHome(main);
    },
    leave() { if (!location.hash.startsWith('#/tools/')) helperLinks.clear(); if (cleanup) { cleanup(); cleanup = null; } },
    // The sounds stopped by themselves (see GT.soundStopped): the player keeps its song, and a redraw would load a
    // YouTube frame again.
    quiet: parts => parts[0] === 'play',
    // A Library page keeps its loop while you change its choices, and it draws its neck again when the window changes.
    keepsLoop: parts => TOOLS.some(t => t.lib && t.id === parts[0]),
    resize() { if (TOOLS.some(t => t.lib && location.hash.startsWith(`#/tools/${t.id}`))) GT.library.page.resize(); }
  });
})(window);