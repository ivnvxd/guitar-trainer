/* Tools: the Tools tab, its row of tools, and the metronome. */
(function (root) {
  'use strict';
  const GT = root.GT;
  const A = GT.audio;
  const { h, store } = GT;

  // The metronome. Besides the tempo and the beats it has practice modes for your time: clicks between the beats,
  // a click on 2 and 4 only, bars without a click, random silent beats and a tempo that rises by itself.
  function metronome(main) {
    const saved = Object.assign({ bpm: 80, beats: 4, sub: 1, backbeat: false, gap: 'off', mute: 0, ramp: 0, accent: true }, store.get('metronome', {}));
    const R = GT.rhythm, D = GT.drills;
    const GAPS = { off: null, '3-1': [3, 1], '2-2': [2, 2], '1-3': [1, 3] };
    const opts = () => ({
      sub: saved.sub,
      plan: bar => R.clickPlan(bar, { beats: saved.beats, sub: saved.sub, accent: saved.accent, backbeat: saved.backbeat, gap: GAPS[saved.gap], mute: saved.mute }),
      ramp: saved.ramp ? { step: saved.ramp, every: 4, max: 220 } : null,
      onBar: (bar, bpm) => { bpmOut.value = bpm; }
    });
    const dots = h('div', { class: 'beats', 'aria-hidden': 'true' });
    // The large number is a box: tap it and type a tempo.
    const bpmOut = h('input', { type: 'number', class: 'bpm', min: 40, max: 220, value: saved.bpm, inputmode: 'numeric', 'aria-label': 'Tempo in beats per minute. Type a number.' });
    bpmOut.addEventListener('change', () => setBpm(Number(bpmOut.value) || saved.bpm));
    bpmOut.addEventListener('focus', () => bpmOut.select());
    const slider = h('input', { type: 'range', min: 40, max: 220, value: saved.bpm, 'aria-label': 'Tempo in beats per minute' });
    const toggle = h('button', { type: 'button', class: 'btn btn-primary btn-big' }, 'Start', h('span', { class: 'kbd' }, 'Space'));
    // A silent beat still moves the dots, as a hollow dot, so you can follow the time through a gap.
    const drawDots = (active, silent) => dots.replaceChildren(...Array.from({ length: saved.beats }, (_, i) => h('i', { class: i === active ? (silent ? 'on is-silent' : i === 0 ? 'on first' : 'on') : '' })));
    const save = () => store.set('metronome', saved);
    const setBpm = v => { saved.bpm = Math.max(40, Math.min(220, Math.round(v))); slider.value = saved.bpm; bpmOut.value = saved.bpm; A.setTempo(saved.bpm); save(); };
    slider.addEventListener('input', () => setBpm(Number(slider.value)));
    const start = () => { A.startMetronome(saved.bpm, saved.beats, drawDots, opts()); toggle.firstChild.textContent = 'Stop'; };
    const stop = () => { A.stopMetronome(); toggle.firstChild.textContent = 'Start'; drawDots(-1); bpmOut.value = saved.bpm; };
    // A new mode applies at once: a running metronome starts again with it.
    const setMode = patch => { Object.assign(saved, patch); save(); if (A.metronomeRunning) start(); };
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
      taps = taps.filter(t => now - t < 3000).concat(now);
      if (taps.length >= 3) { const gaps = taps.slice(1).map((t, i) => t - taps[i]); setBpm(60000 / (gaps.reduce((a, b) => a + b, 0) / gaps.length)); }
    };
    const onKey = e => {
      if (e.metaKey || e.ctrlKey || e.altKey) return;
      const el = document.activeElement || {};
      if (['INPUT', 'SELECT'].includes(el.tagName)) return;
      // Space on a button you reached with the keyboard, or on a link, does that button or link.
      if (e.key === ' ' && el !== toggle && el.matches && el.matches('a, summary, button:focus-visible')) return;
      if (e.key === ' ') { e.preventDefault(); toggle.click(); }
      else if (e.key === 't' || e.key === 'T') tap();
      else if (e.key === 'ArrowUp' || e.key === '+') { e.preventDefault(); setBpm(saved.bpm + 1); }
      else if (e.key === 'ArrowDown' || e.key === '-') { e.preventDefault(); setBpm(saved.bpm - 1); }
    };
    document.addEventListener('keydown', onKey);
    drawDots(-1);
    main.append(h('div', { class: 'drill' },
      h('h1', null, 'Metronome'),
      h('div', { class: 'prompt', style: 'margin-top:18px;display:grid;gap:18px;justify-items:center;text-align:center' },
        h('div', null, bpmOut, h('div', { class: 'muted small' }, 'beats per minute. Tap the number to type it.')),
        dots,
        h('div', { class: 'tempo-row' },
          h('button', { type: 'button', class: 'btn btn-icon', 'aria-label': 'Slower', onclick: () => setBpm(saved.bpm - 5) }, '−5'),
          slider,
          h('button', { type: 'button', class: 'btn btn-icon', 'aria-label': 'Faster', onclick: () => setBpm(saved.bpm + 5) }, '+5')),
        h('div', { class: 'row', style: 'justify-content:center' },
          GT.segmented('Beats per bar', [[2, '2'], [3, '3'], [4, '4'], [5, '5'], [6, '6'], [7, '7']], saved.beats, v => { saved.beats = v; save(); const was = A.metronomeRunning; stop(); GT.render(); if (was) setTimeout(() => document.querySelector('.btn-primary').click(), 0); }),
          h('button', { type: 'button', class: 'btn', onclick: tap }, 'Tap tempo', h('span', { class: 'kbd' }, 'T'))),
        toggle),
      h('section', { class: 'lib-section' }, h('h2', null, 'Practice your time'), modes),
      h('p', { class: 'small muted drill-keys', style: 'margin-top:14px' }, 'Keys: ', h('span', { class: 'kbd' }, 'Space'), ' start or stop, ', h('span', { class: 'kbd' }, '↑'), h('span', { class: 'kbd' }, '↓'), ' tempo, ', h('span', { class: 'kbd' }, 'T'), ' tap the tempo.')));
    return () => { document.removeEventListener('keydown', onKey); A.stopMetronome(); };
  }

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
      const fingers = T.fingers(o.frets), tones = T.tonesOn(o.root, T.chordById(o.chord)), box = h('div', { class: 'neck' });
      FB.render(box, { from: 0, to: 4, tuning: T.STANDARD, capo: 0, orientation: 'vertical', mini: true, leftHanded: GT.settings.leftHanded, label: `${nameOf(o)} chord`,
        muted: o.frets.map((f, s) => f === null ? s : null).filter(s => s !== null),
        markers: o.frets.map((f, s) => f === null ? null : { string: s, fret: f, label: fingers[s] ? String(fingers[s]) : '', kind: FB.degreeKind((tones.find(t => t.pc === T.mod(T.STANDARD[s] + f)) || {}).label || '1') }).filter(Boolean) });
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
    const stop = () => { clearInterval(timer); timer = null; };
    function reset() { stop(); A.silence(); phase = 'ready'; clock.textContent = '60'; button.textContent = 'Start'; result.hidden = true; draw(); }
    const run = () => {
      // Three beeps count you in, then the minute runs. A high beep ends it.
      phase = 'count'; button.textContent = 'Stop'; result.hidden = true; draw();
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

  const TOOLS = [
    { id: 'tune', title: 'Tuner', line: 'Tune your guitar with the microphone.', icon: 'M4 16a8 8 0 0 1 16 0M12 16l4-6M3 20h18' },
    { id: 'metronome', title: 'Metronome', line: 'Tempo, accents, silent bars and a rising tempo.', icon: 'M8.5 20h7l-2.4-15h-2.2zM12 15l5-8' },
    { id: 'play', title: 'Slow down', line: 'Slow down a song or a YouTube video, loop a part and play along.', icon: 'M3 12h1.5M7 8v8M11 5v14M15 9v6M19 10.5v3' },
    { id: 'minute', title: 'One-minute changes', line: 'Two chords take turns for one minute. Count your changes and beat your best.', icon: 'M12 7.5V12l3 2M12 3.5a8.5 8.5 0 1 0 0 17 8.5 8.5 0 0 0 0-17' }
  ];
  function toolsHome(main) {
    const el = GT.fretboard.el;
    main.append(
      h('div', { class: 'page-head' }, h('div', null, h('h1', null, 'Tools'), h('p', null, 'For practice with the guitar in your hands.'))),
      h('div', { class: 'tool-cards' }, TOOLS.map((t, i) => {
        const svg = el('svg', { viewBox: '0 0 24 24', class: 'tool-icon', 'aria-hidden': 'true' });
        el('path', { d: t.icon }, svg);
        return h('a', { class: 'tool-card', href: `#/tools/${t.id}` }, svg, h('h2', null, h('span', { class: 'topic-no' }, i + 1), h('span', null, t.title)), h('p', null, t.line));
      })));
  }
  // The submenu of the Tools tab, on each tool page: the tools in a row, as in the Library.
  const toolsNav = id => {
    const nav = GT.subnav('Tools', { href: '#/tools', label: 'All tools', icon: 'grid' }, TOOLS.map(t => ({ href: `#/tools/${t.id}`, text: t.title, current: t.id === id })));
    nav.classList.add('tools-subnav');
    return nav;
  };
  // The Tuner and Slow down are drawn by the Library and the player.
  function libraryTool(main, view) {
    main.append(...view.render(view.parse([])));
  }

  let cleanup = null;
  GT.route('tools', {
    render(main, parts) {
      if (cleanup) { cleanup(); cleanup = null; }
      const id = parts[0];
      // A tool page starts with the submenu row; the page of the tool goes under it.
      if (TOOLS.some(t => t.id === id)) { const page = h('div', { class: 'lib-main' }); main.append(h('div', { class: 'lib' }, toolsNav(id), page)); main = page; }
      if (id === 'metronome') cleanup = metronome(main);
      else if (id === 'tune') { libraryTool(main, GT.tuner.view); cleanup = GT.tuner.stop; }
      else if (id === 'play') { libraryTool(main, GT.player.view); cleanup = GT.player.leave; }
      else if (id === 'minute') cleanup = minute(main);
      else toolsHome(main);
    },
    leave() { if (cleanup) { cleanup(); cleanup = null; } }
  });
})(window);
