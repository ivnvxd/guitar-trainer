/* Rhythm drills: name the rhythm you hear, and tap in time. */
(function (root) {
  'use strict';
  const GT = root.GT;
  const R = GT.rhythm, A = GT.audio;
  const { h, settings, store } = GT;
  const D = GT.drills;
  // The time signatures of the drills, each with its own groups of bars. A bar of 4/4 is an item by its notes, as
  // it always was. A bar of another signature carries the signature in its name, "3/4:q q q", so the same notes in
  // two signatures are two items, each with its own progress.
  const METER = Object.fromEntries(R.METERS.map(m => [m.id, m]));
  const STAGE = Object.fromEntries(R.METERS.flatMap(m => m.stages.map(s => [s.id, s])));
  const meterOf = c => METER[c.sig] || METER['4/4'];
  const itemOf = (m, bar) => m.id === '4/4' ? bar : `${m.id}:${bar}`;
  const split = item => { const k = item.indexOf(':'), meter = k < 0 ? '4/4' : item.slice(0, k); return { meter, sig: METER[meter].sig, bar: k < 0 ? item : item.slice(k + 1) }; };
  // The groups that are on, of the time signature that is on. With none of them in the set, the first group.
  const stagesOn = c => { const all = meterOf(c).stages, on = all.filter(s => c.set.includes(s.id)); return on.length ? on : [all[0]]; };
  const stageOf = item => { const { meter, bar } = split(item); return METER[meter].stages.find(s => s.bars.includes(bar)); };
  const stageGroups = c => meterOf(c).stages.map(s => [s.id]);
  const poolOf = c => stagesOn(c).flatMap(s => s.bars.map(b => itemOf(meterOf(c), b)));
  // A bar in words, for the lists of missed items: "quarter, eighth rest, eighth, half".
  const describe = item => { const { meter, bar } = split(item); return R.parse(bar).map(e => `${e.dot ? 'dotted ' : ''}${R.VALUE_NAMES[e.value]}${e.rest ? ' rest' : ''}${e.tie ? ' tied to' : ''}`).join(', ').replace(/ tied to,/g, ' tied to') + (meter === '4/4' ? '' : ` in ${meter}`); };
  const draw = (item, opts) => { const { sig, bar } = split(item); return R.notation(R.parse(bar), sig, Object.assign({ label: describe(item) }, opts)); };
  const stageName = id => STAGE[id].name.toLowerCase();
  const stageNames = ids => ids.map(stageName).join(', ');
  const stagePick = (c, set) => D.pickset('Rhythms', meterOf(c).stages.map(s => ({ value: s.id, main: s.name })), c.set, v => set({ set: v }));
  // Each time signature keeps its own set of groups: a change puts the set away and takes the one of the new signature.
  const meterPick = (c, set) => D.field('Time signature', GT.segmented('Time signature', R.METERS.map(m => [m.id, m.id]), meterOf(c).id,
    v => set({ sig: v, set: (c.sets && c.sets[v]) || [METER[v].stages[0].id], sets: Object.assign({}, c.sets, { [meterOf(c).id]: c.set }) })));
  // The harder form of a rhythm drill: the same bars at a higher tempo.
  const faster = c => [90, 100].map(bpm => ({ id: 'tempo:' + bpm, kind: 'harder', name: `tempo ${bpm}`, done: c.tempo >= bpm, patch: { tempo: bpm } }));
  const tempoPick = (c, set) => D.field('Tempo', GT.segmented('Tempo', [[50, '50'], [60, '60'], [72, '72'], [90, '90'], [100, '100']], c.tempo, v => set({ tempo: v })));
  // The clicks before a bar: one bar of them, and two bars in 6/8, which has only two beats. The count-in of
  // Settings can switch them off where the bar is only heard.
  const clicksIn = sig => R.compound(sig) ? 2 * R.beatsIn(sig) : R.beatsIn(sig);
  const countIn = sig => settings.countIn === false ? 0 : clicksIn(sig);
  const NUMBER = { 2: 'two', 3: 'three', 4: 'four' };
  // One bar of held tones after the count-in. The clicks go on under the bar.
  function playBar(item, bpm, onEnd) {
    const { sig, bar } = split(item), events = R.toneEvents(R.parse(bar), bpm, sig);
    return A.startRhythm({ beats: R.beatsIn(sig), barSeconds: R.barSeconds(bpm, sig), bars: 1, countIn: countIn(sig), clicks: true, events: () => events, onEnd });
  }

  // ---------- name the rhythm ----------
  D.add({
    id: 'rhythm-name', track: 'rhythm',
    title: 'Name the rhythm',
    blurb: 'Hear one bar of rhythm. Pick the rhythm you heard.',
    hint: 'Count along with the clicks. Listen for where each note starts and how long it rings.',
    help: [
      'Four clicks count you in, unless the count-in is off in Settings. Then one bar plays: each note is a held tone, and the clicks go on under it. Pick the bar you heard. The notes are spaced by their length, so a long note takes more room.',
      'Start with whole, half and quarter notes. With automatic mode on, rests, eighths, dotted notes, sixteenths, triplets and syncopation join when about 85 percent of your answers are right.',
      'Options has the time signature: 4/4, 3/4 or 6/8. Each one has its own groups of rhythms and its own progress. In 6/8 the tempo counts the two beats of the bar, each of three eighths, and two bars of clicks count you in.',
      'After a miss, Compare plays your answer and then the right one.'
    ],
    defaults: { auto: true, set: ['quarters'], tempo: 72, sig: '4/4' },
    stages: stageGroups,
    noun: 'rhythms',
    nameOf: stageName,
    grow: faster,
    // The clock starts when the bar ends, so this is the time to choose.
    fastMs: 6000,
    pool: c => poolOf(c),
    unlockText: added => `New rhythms added: ${stageNames(added)}.`,
    itemName: describe,
    make(item, c) {
      // Three other bars to choose from: from the same group first, so they are close.
      const others = poolOf(c).filter(b => b !== item);
      const close = GT.shuffle(others.filter(b => stageOf(b) === stageOf(item))), far = GT.shuffle(others.filter(b => stageOf(b) !== stageOf(item)));
      return { item, sig: split(item).sig, bpm: c.tempo, choices: GT.shuffle([item].concat(close.concat(far).slice(0, 3))) };
    },
    render(q, ui) {
      ui.title('Which rhythm did you hear?');
      const clicks = countIn(q.sig);
      ui.sub(`One bar of ${q.sig.join('/')}${clicks ? ` after ${NUMBER[clicks]} clicks` : ''}, at ${ui.config.tempo} beats per minute.`);
      ui.actions([['▶ Replay', () => ui.play(), 'R']]);
      ui.choices(q.choices.map(b => ({ value: b, main: draw(b, { small: true }) })));
      ui.answers.classList.add('answers-rhythm');
    },
    play(q, how, ui) {
      if (!q) return 0;
      const bpm = q.bpm || 72;
      A.silence();
      playBar(q.item, bpm);
      // The answer clock starts after the count-in and the bar.
      return (R.beatsIn(q.sig) + countIn(q.sig)) * 60 / bpm;
    },
    check: (q, v) => v === q.item,
    confused: (q, v) => v,
    feedback(q, v, correct, ui) {
      const bpm = ui.config.tempo;
      return {
        text: correct ? `Right: ${describe(q.item)}.` : `You chose ${describe(v)}. It was ${describe(q.item)}.`,
        visual: draw(q.item, { sig: true, count: true }),
        actions: [['▶ Replay', () => { A.silence(); playBar(q.item, bpm); }]].concat(correct ? [] : [['▶ Compare', () => {
          A.silence();
          playBar(v, bpm, () => playBar(q.item, bpm));
        }]])
      };
    },
    stop() { A.stopRhythm(); },
    options(c, set) {
      return h('div', { class: 'opts' }, meterPick(c, set), tempoPick(c, set), stagePick(c, set));
    }
  });

  // ---------- tap in time ----------
  // Read and tap: the bar shows, one bar of clicks counts you in, and you tap the notes while the clicks go on.
  // Hear and tap back: the bar plays first, then you tap it in the next bar.
  // Keep the pulse: tap every beat. The click plays for two bars and stops for two, and the page checks those two.
  // Taps come from the pad or from the J and F keys, at the moment the finger goes down. The delay of the device
  // (sound out, touch in) is measured once with twelve taps on clicks and taken off every tap.
  //
  // The input Play takes the place of the taps: you play your instrument, and the page hears the start of each
  // note (R.noteStarts) through the microphone or from a sound card. Those starts are on the clock of the sounds,
  // the same one that places the clicks, so they need no other clock. The delay (sound out, sound in) has its own
  // measure, settings.playOffset. In a round that listens the clicks are high ones, which the page does not hear
  // as notes. Before the first round the page plays two of them in silence: if it hears them all the same, it
  // tells you to use headphones.
  const TAP_MODES = [['read', 'Read and tap'], ['echo', 'Hear and tap back'], ['pulse', 'Keep the pulse']];
  // How you answer: taps on the pad, or your instrument through the microphone or a cable. The switch sits above
  // the pad, where you look when you answer.
  const inputPick = (ui, play) => h('div', { class: 'tap-input' }, GT.segmented('How you answer', [['tap', 'Tap'], ['play', `Play your ${GT.instrument}`]], play ? 'play' : 'tap', v => ui.set({ input: v })));
  // taps: the taps (page clock, ms) or the note starts ({ t, level }, sound clock, seconds) of the round that runs.
  // say: shows a line of text about the round, on the screen of the question or of the measure of the delay.
  const tap = { q: null, taps: null, ui: null, running: false, play: false, say: null };
  // The microphone of the input Play. It stays on from one question to the next, as long as the drill page.
  const ear = { on: false, reader: null, checked: false, leak: false, level: null, warn: null };
  const offsetKey = play => play ? 'playOffset' : 'tapOffset';
  // Your timing over the days. Each round of Read and tap and of Hear and tap back adds its notes to a log: how
  // late each one was, by its place in the beat. Keep the pulse stays out: its taps lose their own lag first.
  function keepTiming(q, s) {
    const ticks = R.onsets(R.parse(q.bar));
    const notes = s.each.map((e, k) => e.offset === null ? null : [R.timingClass(ticks[k], q.sig), e.offset * 1000]).filter(Boolean);
    if (notes.length) store.set('timing', R.timingAdd(store.get('timing', {}), GT.progress.today(), q.play ? 'play' : 'tap', notes));
  }
  const lateText = ms => ms === 0 ? 'on time' : `${Math.abs(ms)} ms ${ms > 0 ? 'late' : 'early'}`;
  // One line under the result of a round, when the log has enough notes: the average of the last 14 days, how
  // even you are, and the place in the beat that is most off.
  function timingLine(play) {
    const from = new Date(); from.setDate(from.getDate() - 13);
    const since = `${from.getFullYear()}-${String(from.getMonth() + 1).padStart(2, '0')}-${String(from.getDate()).padStart(2, '0')}`;
    const s = R.timingSummary(store.get('timing', {}), play ? 'play' : 'tap', since);
    if (!s || s.n < 24) return null;
    const off = s.parts.filter(x => x.n >= 8).sort((a, b) => Math.abs(b.mean - s.mean) - Math.abs(a.mean - s.mean))[0];
    return h('p', { class: 'small muted tap-profile' }, `Your ${play ? 'notes' : 'taps'} of the last 14 days: ${lateText(s.mean)} on average, spread ${s.spread} ms.`,
      off && Math.abs(off.mean - s.mean) >= 10 ? ` ${off.name}: ${lateText(off.mean)}.` : '', ' ', h('a', { href: '#/progress' }, 'More'));
  }
  // The moment the finger went down. An event time on another clock (some browsers) falls back to now.
  const nowOf = e => { const now = performance.now(); return e && e.timeStamp > 0 && Math.abs(e.timeStamp - now) < 1000 ? e.timeStamp : now; };
  function flash() {
    const pad = document.querySelector('.tap-pad');
    if (pad) { pad.classList.remove('is-hit'); void pad.offsetWidth; pad.classList.add('is-hit'); }
  }
  function record(e) {
    if (!tap.taps || tap.play || (e && e.repeat)) return;
    tap.taps.push(nowOf(e));
    flash();
  }
  function pad(play) {
    // With the input Play the pad is no button: it shows each note that the page hears.
    if (play) return h('div', { class: 'tap-pad is-ear', 'aria-hidden': 'true' }, 'Your notes flash here');
    const b = h('button', { type: 'button', class: 'tap-pad', 'aria-label': 'Tap here in time. The J and F keys tap too.' }, 'Tap');
    b.addEventListener('pointerdown', e => { e.preventDefault(); record(e); });
    // A click from the keyboard (Enter or Space on the focused pad) is not a timed tap.
    b.addEventListener('click', e => e.preventDefault());
    return b;
  }
  const LEAK = 'The microphone hears the click of the page. Use headphones, or plug the instrument into a sound card: a click can count as your note.';
  // The microphone hears the speaker, but not the high click: the round works, with another click sound.
  const HIGH = 'The microphone hears the speaker, so the click is a short high tick that the page does not take for a note. With headphones, or with the instrument on a cable, you get the usual click.';
  const showLeak = () => {
    if (!ear.warn) return;
    ear.warn.textContent = ear.leak ? LEAK : ear.high ? HIGH : '';
    ear.warn.hidden = !ear.leak && !ear.high;
    ear.warn.classList.toggle('is-note', !ear.leak);
  };
  // Also a microphone that still starts stops here: ear.on is not set yet then.
  function stopEar() {
    A.stopListening();
    Object.assign(ear, { on: false, reader: null, checked: false, leak: false, high: false });
  }
  async function startEar() {
    ear.reader = null;
    const lowest = GT.hearing().lowest;
    const ok = await A.listen(
      // The bar grows fast at first, so a quiet instrument shows too.
      buf => { if (buf && ear.level) ear.level.style.width = `${Math.min(100, Math.round(Math.sqrt(A.levelOf(buf).rms / 0.08) * 100))}%`; },
      2048,
      (samples, frame, rate) => {
        if (!ear.reader) ear.reader = R.noteStarts(rate, lowest);
        for (const s of ear.reader.push(samples, frame)) { if (tap.taps && tap.play) tap.taps.push(s); flash(); }
      });
    if (!ok) return false;
    Object.assign(ear, { on: true, checked: false, leak: false, high: false });
    showLeak();
    return true;
  }
  // A round that cannot go on ends here, with a line that says why: the page is hidden, or the sound of the page
  // does not run. The microphone stops too, and the next Start asks for it again.
  const PAUSED = 'The sound of the page is paused. Press Start to go on.';
  function halt(text) {
    A.stopRhythm();
    tap.taps = null; tap.running = false;
    stopEar();
    if (tap.say) tap.say(text);
  }
  // A hidden page takes no taps, and its microphone stops: another tab, another app, or a locked phone.
  document.addEventListener('visibilitychange', () => {
    if (!document.hidden || !(tap.running || ear.on)) return;
    halt(`The ${ear.on ? 'microphone' : 'round'} stopped when you left the page. Press Start to go on.`);
  });
  // Before a round where you play: the microphone is on, and clicks in silence showed if the page hears its own
  // click. First two usual clicks. If the page hears them, the rounds use the high click, and two of those test
  // if the page hears them too. Two starts half a second apart, as the clicks are, are the clicks. Then `then` runs.
  async function ready(q, say, then) {
    tap.running = true;
    const mine = () => tap.q === q && tap.running;
    if (!ear.on) {
      say('Waiting for the microphone…');
      try { if (!await startEar() || !mine()) { if (tap.q === q) tap.running = false; return; } }
      catch (e) { if (tap.q === q) { tap.running = false; say(GT.micError(e)); } return; }
      if (ear.fill) ear.fill();
    }
    if (ear.checked) { tap.running = false; then(); return; }
    // Two clicks, and what the microphone heard of them.
    const test = (high, heard) => {
      if (!mine() || !ear.on) return;
      tap.taps = []; tap.play = true;
      const start = A.startRhythm({ beats: 1, barSeconds: 0.5, bars: 2, countIn: 0, clicks: true, high, events: () => [], onStall: () => halt(PAUSED), onEnd: () => setTimeout(() => {
        if (!tap.taps || !mine()) return;
        const got = tap.taps.map(s => s.t);
        tap.taps = null;
        heard(got.some(x => got.some(y => Math.abs(y - x - 0.5) < 0.05)));
      }, 500) });
      if (start === null) { tap.taps = null; tap.running = false; say('The sound did not start. Press Start again.'); }
    };
    const done = (high, leak) => { tap.running = false; Object.assign(ear, { checked: true, high, leak }); showLeak(); then(); };
    say('Stay silent for a moment: two clicks test the microphone.');
    // A moment for the microphone to settle.
    setTimeout(() => test(false, usual => {
      if (!usual) { done(false, false); return; }
      say('The microphone hears the click. Stay silent: two higher clicks test it again.');
      setTimeout(() => test(true, high => done(true, high)), 300);
    }), 400);
  }
  // Runs one round: plays the clicks (and the bar, to tap back), collects the taps or the note starts, and gives
  // them to done with the times the page expected. expect(start, beat, barSec) gives those times in seconds of the
  // audio clock. done gets the expected times, what you did as [{ t, level }] with the delay taken off, and the
  // start of bar 0, all in seconds on one clock: the page clock for taps, the sound clock for notes you play.
  // A round whose sound does not run ends with a line that says so (halt).
  function runRound(o, expect, done, play) {
    tap.taps = [];
    tap.running = true;
    tap.play = !!play;
    const delay = () => settings[offsetKey(play)] || 0;
    const start = A.startRhythm(Object.assign({}, o, { high: !!play && ear.high, onStall: () => halt(PAUSED), onEnd: () => setTimeout(() => {
      // The drill stopped meanwhile (you left it, or changed an option).
      if (!tap.taps) return;
      tap.running = false;
      const got = play ? tap.taps.map(s => ({ t: s.t - delay() / 1000, level: s.level })) : tap.taps.map(t => ({ t: (t - delay()) / 1000, level: 1 }));
      tap.taps = null;
      // The expected times: on the page clock for taps. The two clocks are compared here, at the end of the round,
      // when the clock of the sounds runs for sure. At the start a new context may still stand still: the sounds
      // then come later than the page clock says, and each tap would read late by that time.
      // The third value: when bar 0 starts, after the count-in. Taps before a bar to tap do not count.
      const zero = play ? 0 : A.heardAt(0) / 1000, at = t => zero + t;
      done(expect(start, o.barSeconds / o.beats, o.barSeconds).map(at), got, at(start));
      // A note you play comes in later than a tap: the way out, the way in, and 30 ms to hear how loud it is.
    }, play ? 450 + Math.max(0, delay()) : 350) }));
    if (start === null) { tap.running = false; tap.taps = null; return false; }
    return true;
  }
  // Calibration: twelve clicks; the delay is the typical gap between a click and your tap, or your note.
  function calibrate(ui, onDone, play) {
    const key = offsetKey(play);
    const say = h('p', { class: 'tap-say', 'aria-live': 'polite' }, play ? 'Play one short note on each click, twelve times. The page asks for the microphone first.' : 'Tap the pad on each click, twelve times. Look away from the screen and listen.');
    const tell = t => { say.textContent = t; };
    // A line that comes while no round runs gives the Start button back: an error, or a round that was stopped.
    const free = t => { tell(t); if (!tap.running) startBtn.disabled = false; };
    tap.say = free;
    const q = tap.q;
    const round = () => {
      tell(play ? 'Play a note with each click…' : 'Tap with each click…');
      const bpm = 90, beat = 60 / bpm;
      const ok = runRound({ beats: 4, barSeconds: 4 * beat, bars: 3, countIn: 0, clicks: true, events: () => [] },
        start => Array.from({ length: 12 }, (_, k) => start + k * beat),
        (expected, got) => {
          startBtn.disabled = false;
          const times = got.map(x => x.t);
          // Each click after the first two takes the nearest tap within 300 ms. A note you play has a longer way
          // (out of the speaker, into the microphone): the first one from 100 ms before to 450 ms after the click.
          const near = t => play ? times.find(x => x - t > -0.1 && x - t < 0.45) : times.reduce((b, x) => Math.abs(x - t) < Math.abs(b - t) ? x : b, Infinity);
          const offsets = expected.slice(2).map(t => { const x = near(t); return x !== undefined && (play || Math.abs(x - t) <= 0.3) ? (x - t) * 1000 : null; }).filter(x => x !== null);
          if (offsets.length < 6) { tell(play ? 'The page heard too few notes near the clicks. Try again: one clear note on every click.' : 'Too few taps were near the clicks. Try again: tap on every click.'); return; }
          // What you did already lost the old delay: add it back.
          const ms = R.calibrate(offsets.map(x => x + (settings[key] || 0)));
          GT.saveSettings({ [key]: ms });
          tell(`The delay of this device is ${ms} ms. The drill takes it off every ${play ? 'note' : 'tap'}.`);
          setTimeout(onDone, 1200);
        }, play);
      if (!ok) { startBtn.disabled = false; tell('The sound did not start. Tap Start again.'); }
    };
    const startBtn = h('button', { type: 'button', class: 'btn btn-primary btn-big', onclick: () => {
      startBtn.disabled = true;
      if (play) ready(q, free, round);
      else round();
    } }, 'Start');
    ui.title('First, measure the delay');
    ui.sub(play ? 'Sound takes time on its way out of the speaker and into the microphone, and Bluetooth headphones add a lot. Twelve notes measure it once.' : 'Phones and Bluetooth headphones play sound late, and touch screens report taps late. Twelve taps measure it once.');
    ui.actions([]);
    ui.board.replaceChildren(h('div', { class: 'tap-box' }, say, startBtn, inputPick(ui, play), pad(play), play ? earPanel(free) : null));
  }
  // Under the pad of the input Play: what the microphone hears, the choice of input, and the warning of the click.
  function earPanel(say) {
    const level = h('i'), warn = h('p', { class: 'tap-warn', hidden: true });
    // Another input: listen again, to the new one, and test the click again.
    const input = GT.micPicker(async () => {
      if (!ear.on || tap.running) return;
      try { if (await startEar()) input.fill(); }
      catch (e) { stopEar(); say(GT.micError(e)); }
    });
    Object.assign(ear, { level, warn, fill: input.fill });
    showLeak();
    if (ear.on) input.fill();
    return h('div', { class: 'tap-ear' }, h('div', { class: 'listen-level', title: 'What the microphone hears' }, level), input.el, warn);
  }
  const PULSE = ['60', '80', '100'];
  D.add({
    id: 'rhythm-tap', track: 'rhythm',
    title: 'Tap in time',
    blurb: `Read a bar and tap it, tap back a bar you hear, or keep the beat when the click stops. You can play your ${GT.instrument} in place of the taps.`,
    hint: `Tap the pad, or press J or F. Or choose "Play your ${GT.instrument}" above the pad and play. Space starts the round.`,
    help: [
      'Read and tap: the bar shows, one bar of clicks counts you in, and you tap each note while the clicks go on. Hear and tap back: the bar plays first, and you tap it in the bar after it. Keep the pulse: tap every beat; the click stops after two bars, and the page checks the two silent bars.',
      'Options has the time signature: 4/4, 3/4 or 6/8, each with its own groups of rhythms and its own progress. In 6/8 the tempo counts the two beats of the bar, each of three eighths, and two bars of clicks count you in.',
      'A tap counts when it is within about an eighth of a second of its note. Under each note the result shows how early (−) or late (+) you were, in milliseconds.',
      'The drill measures the delay of your device once, with twelve taps on clicks. Measure again after you change headphones or speakers: Bluetooth adds a lot. Options also let you set the delay by hand.',
      `The switch above the pad: tap, or play your ${GT.instrument} in place of the taps. The page hears the start of each note, through the microphone or from a sound card that the ${GT.instrument} is plugged into. It does not hear which note you play or how long it lasts. Play one short note, or the muted strings, for each note of the bar. A clean sound works best: a note that starts softly, such as a hammer-on or a slide, can be missed, and a strum counts as one note.`,
      'When you play your instrument, the page first plays two clicks while you are silent. If the microphone does not hear them, as with headphones or a cable, the rounds use the usual click. If it hears them, the rounds use a short high tick, which the page does not take for a note. If it hears that too, it tells you: then use headphones, or a cable. The delay has its own measure, with twelve notes on clicks.',
      'The drill remembers how early or late your notes were. After some rounds, a line under the result shows your average of the last 14 days, how even you are, and the place in the beat that is most off. Progress has the whole table. The numbers rest on the measure of the delay: when all of them look wrong the same way, measure again.'
    ],
    defaults: { mode: 'read', auto: true, set: ['quarters'], tempo: 72, input: 'tap', sig: '4/4' },
    stages: stageGroups,
    noun: 'rhythms',
    nameOf: stageName,
    grow: faster,
    statsKey: c => c.mode,
    // Keeping the pulse has no groups of rhythms: a good round there adds none.
    canUnlock: c => c.mode !== 'pulse',
    fastMs: 60000,
    autoPlay: false,
    advanceMs: 2200,
    pool: c => c.mode === 'pulse' ? PULSE : poolOf(c),
    unlockText: added => `New rhythms added: ${stageNames(added)}.`,
    itemName: item => PULSE.includes(item) ? `${item} beats per minute` : describe(item),
    make(item, c) { return Object.assign(c.mode === 'pulse' ? { mode: 'pulse', bpm: Number(item) } : { mode: c.mode, item, bar: split(item).bar, sig: split(item).sig, bpm: c.tempo }, { play: c.input === 'play' }); },
    render(q, ui) {
      tap.q = q; tap.ui = ui;
      // An option change can stop the sound in the middle of a round: then no round runs any more.
      if (!A.rhythmRunning) { tap.running = false; tap.taps = null; }
      // Back to taps: the microphone is not needed.
      if (!q.play) stopEar();
      ui.noChoices();
      // The delay is measured first. Its screen opens the round after a moment, if this question is still the open one.
      if (q.mode !== 'pulse' && settings[offsetKey(q.play)] === undefined) { calibrate(ui, () => { if (tap.q === q) this.render(q, ui); }, q.play); return; }
      const verb = q.play ? 'play' : 'tap', Verb = q.play ? 'Play' : 'Tap';
      const say = h('p', { class: 'tap-say', 'aria-live': 'polite' }, q.play && !ear.on ? 'Press Start, or Space. The page asks for the microphone, then tests it with two clicks.' : 'Press Start, or Space. Clicks give you the tempo first.');
      q.say = tap.say = t => { say.textContent = t; };
      ui.title(q.mode === 'read' ? `${Verb} this rhythm` : q.mode === 'echo' ? `Listen, then ${verb} it back` : `Keep the pulse at ${q.bpm}`);
      ui.sub(q.mode === 'read' ? (q.play ? 'Play one short note for each note while the clicks go on.' : 'Tap each note while the clicks go on.')
        : q.mode === 'echo' ? `The bar plays once. ${Verb} it in the bar after it, with the clicks.`
        : `${q.play ? 'Play a note on' : 'Tap'} every beat. The click stops after two bars: keep going for two more.`);
      ui.actions([['▶ Start', () => ui.play()]]);
      const sheet = q.mode === 'read' ? draw(q.item, { sig: true, count: true }) : null;
      ui.board.replaceChildren(h('div', { class: 'tap-box' }, sheet, say, inputPick(ui, q.play), pad(q.play), q.play ? earPanel(q.say) : null));
    },
    // Start a round. It runs from Start, from Space, and from the runner.
    play(q, how, ui) {
      // No round starts from the screen that measures the delay: it has its own Start button, and q.say comes with
      // the screen of the round.
      if (!q || tap.running || q.over || !q.say) return 0;
      ui = ui || tap.ui;
      // The input Play needs the microphone and the test of the click first. Then this runs again.
      if (q.play && !(ear.on && ear.checked)) { ready(q, t => q.say(t), () => this.play(q, how, ui)); return 0; }
      A.silence();
      // The beats of a bar: four when you keep the pulse, else those of the time signature (two in 6/8).
      const bpm = q.bpm, beat = 60 / bpm, beats = q.mode === 'pulse' ? 4 : R.beatsIn(q.sig), barSec = beats * beat, verb = q.play ? 'play' : 'tap', Verb = q.play ? 'Play' : 'Tap';
      const finish = result => { q.result = result; q.over = true; q.say(''); if (q.mode !== 'pulse') keepTiming(q, result); ui.submit(result.ok ? 'ok' : 'miss'); };
      const from = (got, t) => got.filter(x => x.t >= t);
      if (q.mode === 'pulse') {
        q.say(`${Verb} every beat with the clicks…`);
        runRound({ beats: 4, barSeconds: barSec, bars: 4, countIn: 0, clicks: n => n < 2, events: () => [] },
          start => Array.from({ length: 16 }, (_, k) => start + k * beat),
          (all, got) => {
            // The two bars with the click show how late you tap anyway (the delay of the device, and your habit).
            // That lag is taken off the taps of the two silent bars, which are the ones that count.
            const clicked = all.slice(0, 8), silentBeats = all.slice(8), edge = silentBeats[0] - beat / 2;
            const lead = R.scoreStarts(clicked, got.filter(x => x.t < edge), 0.3).hits.map(x => x.offset).sort((a, b) => a - b);
            const lag = lead.length ? lead[lead.length >> 1] : 0;
            const silent = from(got, edge).map(x => ({ t: x.t - lag, level: x.level }));
            const s = R.scoreStarts(silentBeats, silent, 0.15);
            finish(Object.assign(s, { pulse: R.pulse(silent.map(x => x.t), beat), beats: silentBeats.length }));
          }, q.play);
        setTimeout(() => q.mode === 'pulse' && tap.running && tap.q === q && q.say(`The click stopped. Keep ${q.play ? 'playing' : 'tapping'} the beat.`), (2 * barSec + 0.12) * 1000);
        return 0;
      }
      const ons = R.onsets(R.parse(q.bar)).map(t => R.seconds(t, bpm, q.sig));
      if (q.mode === 'read') {
        q.say(`Count in… then ${verb} the notes.`);
        runRound({ beats, barSeconds: barSec, bars: 1, countIn: clicksIn(q.sig), clicks: true, events: () => [] },
          start => ons.map(t => start + t), (expected, got, barStart) => finish(R.scoreStarts(expected, from(got, barStart - 0.15), 0.12)), q.play);
      } else {
        q.say('Listen…');
        const tones = R.toneEvents(R.parse(q.bar), bpm, q.sig);
        // The microphone can hear the bar that the page plays: a note you play counts a little later than a tap.
        runRound({ beats, barSeconds: barSec, bars: 2, countIn: countIn(q.sig), clicks: true, events: n => n === 0 ? tones : [] },
          start => ons.map(t => start + barSec + t),
          (expected, got, barStart) => finish(R.scoreStarts(expected, from(got, barStart + barSec - (q.play ? 0.1 : 0.15)), 0.12)), q.play);
        setTimeout(() => q.mode === 'echo' && tap.running && tap.q === q && q.say(`Now ${verb} it back.`), ((beats + countIn(q.sig)) * beat + 0.12) * 1000);
      }
      return 0;
    },
    onKey(e) { if (/^[jfJF]$/.test(e.key) && tap.running) { e.preventDefault(); record(e); } },
    check: (q, v) => v === 'ok',
    feedback(q, v, correct) {
      const s = q.result, one = q.play ? 'note' : 'tap', many = n => `${n} extra ${one}${n > 1 ? 's' : ''}`;
      if (q.mode === 'pulse') {
        const p = s.pulse;
        const tempoText = !p ? '' : Math.abs(p.drift) < 2 ? ' Your tempo held.' : ` You got ${Math.abs(p.drift)} percent ${p.drift > 0 ? 'faster' : 'slower'}.`;
        return { text: `${s.hits.length} of ${s.beats} silent beats on time.${tempoText}${p ? ` The gaps between your ${one}s varied by ${p.spread} ms.` : ''}${s.extra.length ? ` ${many(s.extra.length)}.` : ''}` };
      }
      // Under each note: how early or late the tap was, or a cross for a missed note. The notes that sound are the
      // events that are no rest and do not go on from a tie, in the order of the expected times.
      const events = R.parse(q.bar), marks = {}, sounding = [];
      let tied = false;
      events.forEach((e, i) => { if (!e.rest && !tied) sounding.push(i); tied = e.tie && !e.rest; });
      sounding.forEach((i, k) => {
        const r = s.each[k];
        if (!r || r.offset === null) marks[i] = { text: '×', kind: 'miss' };
        else { const ms = Math.round(r.offset * 1000); marks[i] = { text: `${ms > 0 ? '+' : ms < 0 ? '−' : ''}${Math.abs(ms)}`, kind: Math.abs(ms) <= 60 ? 'good' : 'loose' }; }
      });
      const offs = s.hits.map(x => x.offset * 1000), mean = offs.length ? Math.round(offs.reduce((a, b) => a + b, 0) / offs.length) : 0;
      const missedText = n => q.play ? `${n} note${n > 1 ? 's' : ''} not heard in time. ` : `${n} note${n > 1 ? 's' : ''} without a tap in time. `;
      return {
        text: correct ? `Every note on time. On average ${Math.abs(mean)} ms ${mean > 0 ? 'late' : mean < 0 ? 'early' : 'off'}.`
          : `${s.missed.length ? missedText(s.missed.length) : ''}${s.extra.length ? `${many(s.extra.length)}. ` : ''}The numbers show how early (−) or late (+) each ${one} was, in ms.`,
        visual: h('div', null, R.notation(events, q.sig, { sig: true, marks, label: describe(q.item) }), timingLine(q.play))
      };
    },
    stop() { A.stopRhythm(); tap.taps = null; tap.running = false; tap.say = null; stopEar(); Object.assign(ear, { level: null, warn: null, fill: null }); },
    options(c, set) {
      const key = offsetKey(c.input === 'play'), delay = settings[key];
      return h('div', { class: 'opts' },
        D.field('Mode', GT.segmented('Mode', TAP_MODES, c.mode, v => set({ mode: v }))),
        c.mode === 'pulse' ? null : meterPick(c, set),
        c.mode === 'pulse' ? null : tempoPick(c, set),
        c.mode === 'pulse' ? null : stagePick(c, set),
        D.field(c.input === 'play' ? 'Delay when you play' : 'Delay of this device', h('div', { class: 'row' },
          h('span', { class: 'stepper' }, h('button', { type: 'button', class: 'btn btn-icon', 'aria-label': '10 ms less', onclick: () => { GT.saveSettings({ [key]: (settings[key] || 0) - 10 }); set({}); } }, '−'),
          h('output', null, delay === undefined ? 'not measured' : `${delay} ms`),
          h('button', { type: 'button', class: 'btn btn-icon', 'aria-label': '10 ms more', onclick: () => { GT.saveSettings({ [key]: (settings[key] || 0) + 10 }); set({}); } }, '+')),
          h('button', { type: 'button', class: 'btn', onclick: () => { GT.saveSettings({ [key]: undefined }); set({}); } }, delay === undefined ? 'Measure' : 'Measure again'))));
    }
  });
})(window);
