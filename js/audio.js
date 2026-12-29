/* Sound: a plucked-string voice (Karplus-Strong), a soft tone, chords, sequences and a metronome.
   Browsers start audio only after a click or a key press, so the context opens on first use. */
(function (root) {
  'use strict';
  const GT = root.GT = root.GT || {};
  let ctx = null, master = null;
  const cache = new Map();
  let voice = 'pluck';
  const active = new Set();   // sources that are playing or scheduled
  const pending = new Map();  // timers that start sounds later, each with what to do if it is cancelled
  const track = (node, bag = active) => { bag.add(node); node.onended = () => bag.delete(node); };
  let volume = 0.8;
  // The sound switch: the volume stays as it is, the output is closed.
  let muted = false;
  let questionNotes = null, cutCount = 0;

  function context() {
    const Ctx = root.AudioContext || root.webkitAudioContext;
    if (!Ctx) return null;
    if (!ctx) {
      // iPhone: without this, the ring/silent switch mutes the site. Safari 17 and later.
      try { if (navigator.audioSession) navigator.audioSession.type = 'playback'; } catch { /* older browsers */ }
      let c;
      try {
        c = new Ctx({ latencyHint: 'interactive' });
        const output = c.createGain();
        output.gain.value = muted ? 0 : volume;
        // A gentle low-pass and a limiter take the edge off the plucked noise.
        const tone = c.createBiquadFilter();
        tone.type = 'lowpass'; tone.frequency.value = 5200; tone.Q.value = 0.4;
        const limit = c.createDynamicsCompressor();
        limit.threshold.value = -8; limit.knee.value = 4; limit.ratio.value = 12; limit.attack.value = 0.003; limit.release.value = 0.2;
        output.connect(tone); tone.connect(limit); limit.connect(c.destination);
        ctx = c; master = output;
      } catch {
        if (c) try { c.close().catch(() => {}); } catch { /* no working context */ }
        return null;
      }
    }
    // Safari also has the state 'interrupted', after a call or a switch to another app.
    if (ctx.state !== 'running') try { ctx.resume().catch(() => { /* needs a tap first */ }); } catch { return null; }
    return ctx;
  }

  // Phones start audio only inside a tap. The first tap or key press anywhere opens the sound:
  // it resumes the context and plays one silent sample, which iOS needs to unlock the output.
  // Older iPhones without navigator.audioSession: a short silent <audio> element moves the page
  // to the media channel, so the silent switch does not mute it.
  // The media step runs until a play() succeeds, because iOS may not count the first event as a tap.
  let mediaDone = !(/iPhone|iPad|iPod/.test(navigator.userAgent)) || !!navigator.audioSession;
  let mediaTrying = false;
  const SILENT_WAV = 'data:audio/wav;base64,UklGRrQBAABXQVZFZm10IBAAAAABAAEAQB8AAEAfAAABAAgAZGF0YZABAACAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICA';
  function unlock() {
    if (!context()) return;
    if (stuckAfterReturn()) rebuild();
    if (!ctx) return;
    if (ctx.state !== 'running') {
      try {
        const src = ctx.createBufferSource();
        src.buffer = ctx.createBuffer(1, 1, ctx.sampleRate);
        src.connect(ctx.destination);
        src.start(0);
      } catch { /* no working output yet */ }
    }
    if (!mediaDone && !mediaTrying) {
      mediaTrying = true;
      try {
        const tag = document.createElement('audio');
        tag.setAttribute('x-webkit-airplay', 'deny');
        tag.preload = 'auto';
        tag.src = SILENT_WAV;
        const p = tag.play();
        if (p && p.then) p.then(() => { mediaDone = true; tag.pause(); }).catch(() => { /* try again on the next tap */ }).finally(() => { mediaTrying = false; });
        else { mediaDone = true; mediaTrying = false; }
      } catch { mediaTrying = false; }
    }
    if (ctx.state === 'running' && mediaDone) for (const type of GESTURES) root.removeEventListener(type, unlock, true);
  }
  const GESTURES = ['pointerdown', 'touchend', 'click', 'keydown'];
  for (const type of GESTURES) root.addEventListener(type, unlock, true);
  // Back from another app. iOS can leave the context 'interrupted', or 'running' with a clock that stands still,
  // and resume() may never answer (WebKit bugs 263627 and 273511). Only a new context helps, as a restart of the
  // app does. So the page notes the clock on return, and at the next tap it replaces a context that is not running
  // or whose clock did not move: inside a tap, iOS lets a new context start.
  const IOS = /iPhone|iPad|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  let back = null;
  document.addEventListener('visibilitychange', () => {
    if (!ctx) return;
    if (document.visibilityState === 'hidden') {
      // An iPhone stops the sound in the background anyway. The page stops it too, so its buttons say so: it is
      // drawn again, but a page that holds a state keeps it (GT.soundStopped).
      const redraw = GT.soundStopped || GT.render;
      if (IOS) { if (stopAll() && redraw) redraw(); }
      // Other browsers go on, with slow timers: the loops place their sounds further ahead now (see lead).
      else { if (metronome.running) schedule(); if (backing.chords) scheduleLoop(); scheduleRhythm(); }
      return;
    }
    // A browser lets the screen go dark again while the page is hidden.
    awake();
    try { if (navigator.audioSession && !mic) navigator.audioSession.type = 'playback'; } catch { /* older browsers */ }
    back = { clock: ctx.currentTime, at: performance.now() };
    if (ctx.state !== 'running') ctx.resume().catch(() => {});
    for (const type of GESTURES) root.addEventListener(type, unlock, true);
  });
  function stuckAfterReturn() {
    if (!back) return false;
    const waited = performance.now() - back.at, moved = ctx.currentTime - back.clock;
    back = null;
    return ctx.state !== 'running' || (waited > 300 && moved < waited / 4000);
  }
  // A new context in place of a stuck one. Every sound stops; the player loads its song again (onNewContext).
  function rebuild() {
    stopAll();
    // The microphone runs through the old context too: the page that listens starts it again.
    stopListening();
    const old = ctx;
    ctx = null; master = null; noise = null; driveIn = null; blocksReady = null;
    cache.clear(); active.clear(); backing.nodes.clear(); rhythm.nodes.clear(); metronome.nodes.clear();
    try { old.close().catch(() => {}); } catch { /* closed already */ }
    context();
    if (GT.audio.onNewContext) GT.audio.onNewContext();
  }
  // Everything stops: notes, rhythms, the backing, the drone and the metronome. True when a loop of some kind ran.
  function stopAll() {
    const was = metronome.running || !!backing.chords || !!backing.drone || !!rhythm.o;
    silence(); stopLoop(); stopDrone(); stopMetronome();
    return was;
  }

  // How far ahead a loop places its sounds, in seconds. A browser runs the timers of a hidden page only about
  // once a second, so a hidden page looks further ahead. Without that a metronome in a background tab loses clicks.
  const lead = seconds => document.hidden ? 1.6 : seconds;

  // One sound at a time: the first note that a tap or a key asks for stops the notes of earlier taps, such as an
  // interval that still rings or the rest of a run. A loop, the drone, the metronome and a rhythm go on.
  // A tap is pointerdown and the click after it; the flag holds only while the handlers of the event run.
  let gesture = 0, cutFor = -1, inGesture = false;
  const arm = () => { inGesture = true; setTimeout(() => { inGesture = false; }, 0); };
  root.addEventListener('pointerdown', () => { gesture++; arm(); }, true);
  root.addEventListener('keydown', e => { if (!e.repeat) gesture++; arm(); }, true);
  root.addEventListener('click', arm, true);
  // A new sound from a tap: the notes of earlier taps stop. Notes, loops, the drone and rhythms call this.
  function fresh() { if (inGesture && cutFor !== gesture) { cutFor = gesture; cut(); } }
  // The pitch of A comes from Settings. The plucked notes are kept ready, so a new pitch makes them again.
  let tunedTo = 440;
  const freq = midi => {
    const a = GT.a4 ? GT.a4() : 440;
    if (a !== tunedTo) { cache.clear(); tunedTo = a; }
    return a * Math.pow(2, (midi - 69) / 12);
  };
  // The bass note of a chord, in the lowest octave of the guitar (E2 to D♯3). Lower notes are lost on a phone speaker.
  const bass = pc => 40 + ((pc - 40) % 12 + 12) % 12;

  // Karplus-Strong. The averaging filter delays by half a sample, so the period is N + 0.5.
  // The playback rate then corrects the pitch exactly, which matters for ear training.
  function pluckBuffer(midi) {
    const sr = ctx.sampleRate, f = freq(midi);
    if (cache.has(midi)) return cache.get(midi);
    const N = Math.max(2, Math.floor(sr / f - 0.5));
    const seconds = midi < 52 ? 3.2 : midi < 64 ? 2.6 : 2.0;
    const out = new Float32Array(Math.floor(sr * seconds));
    const line = new Float32Array(N);
    // Excitation: noise smoothed once, so the attack sounds like a pick, not a hiss.
    let prev = 0;
    for (let i = 0; i < N; i++) { const r = Math.random() * 2 - 1; line[i] = (r + prev) * 0.5; prev = r; }
    const decay = 0.996 + Math.min(0.0035, (64 - Math.min(64, midi)) * 0.00008);
    let idx = 0, last = line[N - 1];
    for (let n = 0; n < out.length; n++) {
      const cur = line[idx];
      const next = (cur + last) * 0.5 * decay;
      last = cur;
      line[idx] = next;
      out[n] = cur;
      idx = idx + 1 === N ? 0 : idx + 1;
    }
    // Fade the last quarter to zero, so a long bass note does not stop with a click.
    const fade = Math.floor(out.length / 4);
    for (let i = 0; i < fade; i++) out[out.length - 1 - i] *= i / fade;
    const buffer = ctx.createBuffer(1, out.length, sr);
    buffer.copyToChannel(out, 0);
    const item = { buffer, rate: f / (sr / (N + 0.5)) };
    cache.set(midi, item);
    return item;
  }

  function playPluck(midi, at, duration, gainValue, bag) {
    const { buffer, rate } = pluckBuffer(midi);
    const src = ctx.createBufferSource();
    src.buffer = buffer; src.playbackRate.value = rate;
    const g = ctx.createGain();
    g.gain.setValueAtTime(gainValue, at);
    if (duration) {
      g.gain.setValueAtTime(gainValue, at + duration);
      g.gain.exponentialRampToValueAtTime(0.0001, at + duration + 0.12);
    }
    src.connect(g); g.connect(master);
    src.fade = g;
    track(src, bag);
    src.start(at);
    src.stop(at + (duration ? duration + 0.15 : buffer.duration));
  }
  // The string of a bass. It is the string model of the guitar, set for a bass: a softer start, few high overtones
  // and a long ring. Two voices, as a bass player has two ways to pluck.
  //   fingers  a finger, near the neck: round and dark
  //   pick     a pick, near the bridge: a clear start and more overtones, which a phone speaker plays better
  // smooth: how often the noise of the pluck is smoothed. A soft finger gives little high noise.
  // place: where the string is plucked, as a part of its length. The overtones with a still point there are weak.
  // body: the level of the plain note under the string, which makes the sound deep.
  // ring: the seconds in which the note falls to about a third.
  // open and shut: the filter of one note in Hz. It starts open and closes, as the overtones of a string die first.
  const BASS = {
    fingers: { smooth: 6, place: 0.3, body: 0.5, ring: 1.9, open: 1500, shut: 480, close: 0.45, gain: 1.7 },
    pick: { smooth: 2, place: 0.14, body: 0.28, ring: 1.6, open: 3600, shut: 950, close: 0.6, gain: 1.45 }
  };
  // More voices of the guitar site, made with the same model. The steel string of the site is the older model above.
  //   nylon  a classical guitar: a soft start, a round tone and a short ring
  //   clean  an electric guitar without distortion: a clear start, a thin body and a long ring
  // short: a high note rings shorter than a low one, as on a guitar. q: the peak of the filter, the bite of a pickup.
  // The overdrive voice is the clean one through a stage that distorts all its notes together (driveBus).
  const GUITAR = {
    nylon: { smooth: 3, place: 0.22, body: 0.14, ring: 1.15, short: true, open: 3000, shut: 1400, close: 0.5, gain: 1.3 },
    clean: { smooth: 1, place: 0.12, body: 0.05, ring: 2.5, short: true, open: 5200, shut: 2400, close: 1.1, q: 1.4, gain: 1.15 }
  };
  const MODELS = Object.assign({}, BASS, GUITAR);
  function bassBuffer(midi, kind) {
    // freq comes first: after a new pitch of A it empties the notes that are kept ready.
    const key = `${kind}:${midi}`, sr = ctx.sampleRate, f = freq(midi);
    if (cache.has(key)) return cache.get(key);
    const o = Object.assign({}, MODELS[kind]);
    if (o.short) o.ring *= Math.max(0.45, 1 - (midi - 40) / 70);
    // The filter of the loop is three samples wide and delays by one sample, so the period is N + 1.
    const N = Math.max(4, Math.round(sr / f - 1)), period = N + 1;
    const out = new Float32Array(Math.floor(sr * 3.4));
    let line = new Float32Array(N);
    for (let i = 0; i < N; i++) line[i] = Math.random() * 2 - 1;
    for (let pass = 0; pass < o.smooth; pass++) { let prev = line[N - 1]; for (let i = 0; i < N; i++) { const cur = line[i]; line[i] = (cur + prev) * 0.5; prev = cur; } }
    const shift = Math.max(1, Math.round(N * o.place));
    line = line.map((v, i) => v - line[(i + N - shift) % N]);
    const decay = Math.exp(-1 / (f * o.ring));
    let idx = 0, last = line[N - 1], before = line[N - 2];
    for (let n = 0; n < out.length; n++) {
      const cur = line[idx];
      line[idx] = (0.25 * cur + 0.5 * last + 0.25 * before) * decay;
      before = last; last = cur;
      out[n] = cur;
      idx = idx + 1 === N ? 0 : idx + 1;
    }
    // The same level for every note, then the plain note under it. It starts in 5 ms, without a click.
    let peak = 0;
    for (let n = 0; n < out.length; n++) peak = Math.max(peak, Math.abs(out[n]));
    const level = peak ? 0.8 / peak : 0, start = sr * 0.005, fall = sr * o.ring;
    for (let n = 0; n < out.length; n++) out[n] = out[n] * level + o.body * Math.min(1, n / start) * Math.exp(-n / fall) * Math.sin(2 * Math.PI * n / period);
    // The two together stay under full level, so a loud note does not distort.
    let top = 0;
    for (let n = 0; n < out.length; n++) top = Math.max(top, Math.abs(out[n]));
    if (top > 0.95) for (let n = 0; n < out.length; n++) out[n] *= 0.95 / top;
    const fade = Math.floor(out.length / 4);
    for (let i = 0; i < fade; i++) out[out.length - 1 - i] *= i / fade;
    const buffer = ctx.createBuffer(1, out.length, sr);
    buffer.copyToChannel(out, 0);
    const item = { buffer, rate: f / (sr / period) };
    cache.set(key, item);
    return item;
  }
  // The overdrive: every note of the voice goes through one stage that clips the sum of them, as an amplifier does.
  // Two notes together then make new tones between them, which is the rough sound of a distorted chord. A filter
  // after it stands for the speaker.
  let driveIn = null;
  function driveBus() {
    if (driveIn) return driveIn;
    driveIn = ctx.createGain();
    driveIn.gain.value = 5;
    const shape = ctx.createWaveShaper(), curve = new Float32Array(1024);
    for (let i = 0; i < curve.length; i++) curve[i] = Math.tanh(3 * (i / (curve.length - 1) * 2 - 1));
    shape.curve = curve; shape.oversample = '4x';
    const low = ctx.createBiquadFilter(), speaker = ctx.createBiquadFilter(), out = ctx.createGain();
    low.type = 'highpass'; low.frequency.value = 110;
    speaker.type = 'lowpass'; speaker.frequency.value = 3800; speaker.Q.value = 0.8;
    out.gain.value = 0.3;
    driveIn.connect(shape); shape.connect(low); low.connect(speaker); speaker.connect(out); out.connect(master);
    return driveIn;
  }
  const playBass = (midi, at, duration, gainValue, bag) => playModel(BASS[voice] ? voice : 'fingers', midi, at, duration, gainValue, bag);
  function playModel(kind, midi, at, duration, gainValue, bag, dest = master) {
    const o = MODELS[kind], { buffer, rate } = bassBuffer(midi, kind);
    const src = ctx.createBufferSource();
    src.buffer = buffer; src.playbackRate.value = rate;
    // A high note keeps some overtones above it: the filter never closes under four times the note.
    const f = freq(midi), lp = ctx.createBiquadFilter();
    lp.type = 'lowpass'; lp.Q.value = o.q || 0.6;
    lp.frequency.setValueAtTime(Math.max(o.open, f * 8), at);
    lp.frequency.exponentialRampToValueAtTime(Math.max(o.shut, f * 4), at + o.close);
    const g = ctx.createGain(), top = Math.min(1, gainValue * o.gain);
    g.gain.setValueAtTime(top, at);
    if (duration) {
      g.gain.setValueAtTime(top, at + duration);
      g.gain.exponentialRampToValueAtTime(0.0001, at + duration + 0.12);
    }
    src.connect(lp); lp.connect(g); g.connect(dest);
    src.fade = g;
    track(src, bag);
    src.start(at);
    src.stop(at + (duration ? duration + 0.15 : buffer.duration));
  }
  // The function that plays one note with the voice of Settings. chord: the note is part of a chord. With a bass
  // voice a chord keeps the guitar string. backing: the note is part of a loop that plays under you. A backing and
  // an ear drill (calm) stay clean with the overdrive voice: distortion makes two notes hard to tell apart.
  let calm = false;
  function player(chord, backing) {
    if (voice === 'soft') return playSoft;
    if (BASS[voice]) return chord ? playPluck : playBass;
    if (GUITAR[voice]) return (m, at, d, g, bag) => playModel(voice, m, at, d, g, bag);
    if (voice === 'drive') return (m, at, d, g, bag) => playModel('clean', m, at, d, g, bag, backing || calm ? master : driveBus());
    return playPluck;
  }
  function playSoft(midi, at, duration, gainValue, bag) {
    const len = duration || 0.9;
    const o1 = ctx.createOscillator(), o2 = ctx.createOscillator(), g = ctx.createGain();
    o1.type = 'triangle'; o2.type = 'sine';
    o1.frequency.value = freq(midi); o2.frequency.value = freq(midi) * 2;
    g.gain.setValueAtTime(0.0001, at);
    g.gain.exponentialRampToValueAtTime(gainValue * 0.5, at + 0.015);
    g.gain.exponentialRampToValueAtTime(0.0001, at + len);
    // Under the C of a guitar with seven strings a small speaker plays little of the note itself and of its octave.
    // Two more overtones carry the pitch of a bass note there.
    const more = midi < 36 ? [3, 4].map(k => { const o = ctx.createOscillator(); o.type = 'sine'; o.frequency.value = freq(midi) * k; return o; }) : [];
    for (const o of [o1, o2, ...more]) { o.connect(g); o.fade = g; track(o, bag); o.start(at); o.stop(at + len + 0.02); }
    g.connect(master);
  }

  // A sound was asked for while the sound is off: tell the page, so the switch can show itself.
  let lastAsked = 0;
  function askedWhileMuted() {
    if (!muted || performance.now() - lastAsked < 500) return;
    lastAsked = performance.now();
    if (GT.audio.onMuted) GT.audio.onMuted();
  }
  // Play one note. "at" is seconds from now. Returns false when the browser has no audio.
  // chord: the note is part of a chord. With a bass voice a single note is a bass string, and a chord, which you
  // hear as an example of the harmony, keeps the sound of the guitar string.
  function note(midi, at = 0, duration = 0, gainValue = 0.5, chord = false) {
    if (!context()) return false;
    askedWhileMuted();
    fresh();
    const when = ctx.currentTime + 0.03 + at;
    player(chord)(midi, when, duration, gainValue);
    if (questionNotes && gainValue > 0) questionNotes.first = Math.min(questionNotes.first, when);
    return true;
  }
  // An ear question counts only once its own first source reaches the running audio clock. A resumed context alone
  // could be playing the metronome, or have no working question source. Don't queue questions behind autoplay denial.
  function playQuestion(play, started, blocked) {
    const c = !muted && volume > 0 && context();
    let timer, cancelled = false, first = Infinity, delay = 0, cutAt = cutCount;
    const maxWait = performance.now() + 500;
    const report = (fn, value) => queueMicrotask(() => { if (!cancelled) fn(value); });
    function poll() {
      if (!c || c !== ctx || c.state === 'closed' || muted || !(volume > 0) || cutCount !== cutAt) return report(blocked);
      if (c.state === 'running') {
        if (first === Infinity) {
          const receipt = questionNotes = { first };
          try { delay = play() || 0; } catch { cut(); return report(blocked); }
          finally { questionNotes = null; }
          first = receipt.first;
          cutAt = cutCount; // The gesture that started this question may have cleared the previous sounds.
          if (!Number.isFinite(first)) return report(blocked);
        }
        if (c.currentTime >= first) return report(started, delay);
      }
      if (performance.now() >= maxWait) { if (first !== Infinity) cut(); return report(blocked); }
      timer = setTimeout(poll, 15);
    }
    poll();
    return () => { cancelled = true; clearTimeout(timer); };
  }
  // Notes one after another ("up", "down") or together ("together"); "strum" runs over the strings.
  // A strum is slow enough to hear each string, also on a phone speaker: about a third of a second for six strings.
  // Many strings get less gain each, so the limiter does not press the chord into one sound.
  // The time from one note to the next, in seconds: a neck that lights the notes uses it too.
  const spacing = (mode, count, gap = 0.6) => mode === 'together' ? 0 : mode === 'strum' ? Math.min(0.09, Math.max(0.065, 0.34 / count)) : gap;
  function notes(midis, mode = 'up', gap = 0.6, duration = 0) {
    if (!context()) return false;
    const list = mode === 'down' ? [...midis].reverse() : midis;
    const each = spacing(mode, list.length, gap);
    const gainValue = mode === 'together' ? 0.38 : mode === 'strum' ? Math.min(0.4, 0.74 / Math.sqrt(list.length)) : 0.5;
    list.forEach((m, i) => note(m, i * each, duration, gainValue, mode === 'together' || mode === 'strum'));
    return true;
  }
  // A sequence of chords: [[midis], [midis], ...], one per beat at the given tempo. Each chord is a short strum.
  function chordSequence(chords, bpm = 80, beatsEach = 2) {
    if (!context()) return false;
    const beat = 60 / bpm;
    chords.forEach((midis, i) => midis.forEach((m, j) => note(m, i * beat * beatsEach + j * 0.055, beat * beatsEach * 0.95, 0.32, true)));
    return chords.length * beat * beatsEach;
  }
  // Stop every note that plays or waits to play, with a short fade, and every delayed sound.
  function cut() {
    cutCount++;
    const cancelled = [...pending.values()];
    for (const id of pending.keys()) clearTimeout(id);
    pending.clear();
    const now = ctx ? ctx.currentTime : 0;
    for (const node of active) {
      const g = node.fade && node.fade.gain;
      if (g) { try { if (g.cancelAndHoldAtTime) g.cancelAndHoldAtTime(now); else g.cancelScheduledValues(now); g.setTargetAtTime(0, now, 0.015); } catch { /* gone */ } }
      try { node.stop(g ? now + 0.08 : 0); } catch { /* already stopped */ }
    }
    active.clear();
    cancelled.forEach(f => f && f());
  }
  // The same, and a rhythm stops too. The metronome and a backing go on.
  function silence() {
    stopRhythm();
    cut();
  }
  // Run a sound later; silence() cancels it. onCancel runs in its place when it is cancelled, for example to
  // take away a highlight that the sound would have taken away.
  function later(fn, ms, onCancel) {
    const id = setTimeout(() => { pending.delete(id); fn(); }, ms);
    pending.set(id, onCancel || null);
  }

  // Play-along: a loop of chords and a drone. They run until you stop them, so silence() leaves them
  // alone: a tap on the neck or a new position on the page does not cut the backing.
  const backing = { nodes: new Set(), timer: null, chords: null, bpm: 84, beats: 4, at: 0, nextTime: 0, onChord: null, drone: null, drums: false, bass: true, chordsOn: true, keys: 'guitar', beat: 'rock' };
  // Drums under a loop, made from a sine sweep (kick) and filtered noise (snare, hi-hat).
  let noise = null;
  function noiseBuffer() {
    if (!noise) {
      noise = ctx.createBuffer(1, Math.round(ctx.sampleRate * 0.5), ctx.sampleRate);
      const d = noise.getChannelData(0);
      for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    }
    return noise;
  }
  // level: a quieter kick for a band with a bass line, where the two share the low sound.
  function drum(kind, at, bag, level = 1) {
    const g = ctx.createGain();
    g.connect(master);
    g.gain.setValueAtTime(0.0001, at);
    if (kind === 'kick') {
      const o = ctx.createOscillator();
      o.type = 'sine';
      o.frequency.setValueAtTime(140, at);
      o.frequency.exponentialRampToValueAtTime(42, at + 0.12);
      g.gain.exponentialRampToValueAtTime(0.8 * level, at + 0.004);
      g.gain.exponentialRampToValueAtTime(0.0001, at + 0.32);
      o.connect(g); o.start(at); o.stop(at + 0.34); track(o, bag);
      return;
    }
    // A rim click is a short, dry hit in the middle range, as a stick on the edge of a drum.
    const snare = kind === 'snare', rim = kind === 'rim', len = snare ? 0.16 : rim ? 0.03 : 0.045;
    const src = ctx.createBufferSource();
    src.buffer = noiseBuffer();
    const f = ctx.createBiquadFilter();
    f.type = snare || rim ? 'bandpass' : 'highpass';
    f.frequency.value = snare ? 1800 : rim ? 2600 : 7000;
    if (snare || rim) f.Q.value = rim ? 3 : 0.7;
    g.gain.exponentialRampToValueAtTime(snare ? 0.4 : rim ? 0.3 : 0.1, at + 0.002);
    g.gain.exponentialRampToValueAtTime(0.0001, at + len);
    src.connect(f); f.connect(g); src.start(at); src.stop(at + len + 0.02); track(src, bag);
  }
  const STRUM_GAIN = [0.3, 0.15, 0.2, 0.15, 0.2, 0.15];
  // Two keyboards for the chords of a band, made with oscillators.
  // The organ: the note, its octave and the fifth above that, held at one level, with a soft start and end.
  function organNote(midi, at, duration, level, bag) {
    const g = ctx.createGain(), f = freq(midi);
    g.gain.setValueAtTime(0.0001, at);
    g.gain.exponentialRampToValueAtTime(level, at + 0.03);
    g.gain.setValueAtTime(level, at + Math.max(0.04, duration - 0.06));
    g.gain.exponentialRampToValueAtTime(0.0001, at + duration);
    g.connect(master);
    for (const [times, part] of [[1, 1], [2, 0.5], [3, 0.25]]) {
      const o = ctx.createOscillator(), og = ctx.createGain();
      o.type = 'sine'; o.frequency.value = f * times; og.gain.value = part;
      o.connect(og); og.connect(g); o.start(at); o.stop(at + duration + 0.02); track(o, bag);
    }
  }
  // The electric piano: a plain tone whose pitch a second tone shakes fast at the start, which gives the bell of
  // the strike. The shake dies in a third of a second, and the note fades as a struck bar does.
  function pianoNote(midi, at, duration, level, bag) {
    const f = freq(midi), tone = ctx.createOscillator(), shake = ctx.createOscillator(), depth = ctx.createGain(), g = ctx.createGain();
    tone.type = 'sine'; tone.frequency.value = f;
    shake.type = 'sine'; shake.frequency.value = f;
    depth.gain.setValueAtTime(f * 1.4, at);
    depth.gain.exponentialRampToValueAtTime(f * 0.15, at + 0.35);
    shake.connect(depth); depth.connect(tone.frequency);
    g.gain.setValueAtTime(0.0001, at);
    g.gain.exponentialRampToValueAtTime(level, at + 0.006);
    g.gain.exponentialRampToValueAtTime(level * 0.45, at + 0.5);
    g.gain.setValueAtTime(level * 0.45, at + Math.max(0.52, duration - 0.08));
    g.gain.exponentialRampToValueAtTime(0.0001, at + Math.max(0.6, duration));
    tone.connect(g); g.connect(master);
    for (const o of [tone, shake]) { o.start(at); o.stop(at + Math.max(0.6, duration) + 0.02); track(o, bag); }
  }
  function scheduleLoop() {
    // After a pause in the background the clock is behind: go on from now, not with every missed bar at once.
    if (backing.nextTime < ctx.currentTime - 0.05) backing.nextTime = ctx.currentTime + 0.05;
    while (backing.nextTime < ctx.currentTime + lead(0.15)) {
      const i = backing.at, midis = backing.chords[i], beat = 60 / backing.bpm, when = backing.nextTime;
      const play = player(true, true);
      if (Array.isArray(midis)) {
        // One bar for each chord: the bass rings for the bar, a full strum on beat one, lighter strums after it.
        play(midis[0], when, beat * backing.beats * 0.98, 0.3, backing.nodes);
        for (let k = 0; k < backing.beats; k++) midis.slice(1).forEach((m, j) => play(m, when + k * beat + j * (k ? 0.016 : 0.03), beat * 0.95, STRUM_GAIN[k] || 0.15, backing.nodes));
      } else {
        // A bar of a band: { parts: [{ beat, midis }], line: [{ beat, len, midi }] }. Each part is a chord from its beat
        // on: a full strum there, lighter strums on the beats after it. The line is the bass of the band, one note
        // after the other. With the bass switched off the band plays no bass at all: that part is yours.
        if (backing.chordsOn) midis.parts.forEach((part, p) => {
          const until = midis.parts[p + 1] ? midis.parts[p + 1].beat : backing.beats, from = when + part.beat * beat, length = (until - part.beat) * beat;
          // An organ holds the chord for as long as it lasts. An electric piano strikes it, and again after two beats.
          if (backing.keys === 'organ') part.midis.forEach(m => organNote(m, from, length * 0.98, 0.05, backing.nodes));
          else if (backing.keys === 'epiano') for (let k = 0; k < until - part.beat; k += 2) part.midis.forEach((m, j) => pianoNote(m, from + k * beat + j * 0.008, Math.min(2, until - part.beat - k) * beat * 0.96, k ? 0.1 : 0.13, backing.nodes));
          // A guitar strums on each beat. The chords are quieter than in a loop without a bass line: the bass and the
          // kick drum need the room, and a full mix would press the bass down at the start of each note.
          else for (let k = part.beat; k < until; k++) part.midis.forEach((m, j) => play(m, when + k * beat + j * (k > part.beat ? 0.016 : 0.03), beat * 0.95, k === part.beat ? 0.18 : 0.1, backing.nodes));
        });
        // The bass of the band is the voice of Settings, as a note that you tap is: fingers, pick or the soft tone.
        if (backing.bass) for (const n of midis.line) player(false, true)(n.midi, when + n.beat * beat, n.len * beat * 0.94, 0.5, backing.nodes);
      }
      // The drums of a band have three beats. Shuffle: the rock beat with the second hi-hat of each beat late, at two
      // thirds of the beat. Bossa: a soft kick on 1, the & of 2, 3 and the & of 4, a rim click on 1, the & of 2 and 4,
      // and the hi-hat on every eighth note.
      const feel = Array.isArray(midis) ? 'rock' : backing.beat;
      if (backing.drums && feel === 'bossa') {
        for (const k of [0, 1.5, 2, 3.5]) drum('kick', when + k * beat, backing.nodes, 0.45);
        for (const k of [0, 1.5, 3]) drum('rim', when + k * beat, backing.nodes);
        for (let k = 0; k < backing.beats * 2; k++) drum('hat', when + k * 0.5 * beat, backing.nodes);
      } else if (backing.drums) for (let k = 0; k < backing.beats; k++) {
        // A rock beat: kick on 1 and 3, snare on 2 and 4, hi-hat on every eighth note.
        drum(k % 2 ? 'snare' : 'kick', when + k * beat, backing.nodes, Array.isArray(midis) ? 1 : 0.6);
        drum('hat', when + k * beat, backing.nodes);
        drum('hat', when + (k + (feel === 'shuffle' ? 2 / 3 : 0.5)) * beat, backing.nodes);
      }
      if (backing.onChord) {
        const chords = backing.chords;
        setTimeout(() => { if (backing.chords === chords && backing.onChord) backing.onChord(i); }, Math.max(0, (when - ctx.currentTime) * 1000));
      }
      backing.at = (i + 1) % backing.chords.length;
      backing.nextTime += beat * backing.beats;
    }
  }
  // chords: [[bass, note, note, ...], ...] as MIDI numbers, or the bars of a band (see scheduleLoop).
  // onChord(i) runs when chord i starts to sound. countIn: beats of clicks before the first bar.
  function startLoop(chords, bpm = 84, beats = 4, onChord = null, countIn = 0) {
    if (!context()) return false;
    fresh();
    askedWhileMuted();
    stopLoop();
    // A loop has its own time: a metronome that still runs would click against it.
    stopMetronome();
    const first = ctx.currentTime + 0.1;
    // The clicks of the count-in belong to the loop: Stop takes them away too.
    for (let k = 0; k < countIn; k++) click(first + k * 60 / bpm, k === 0, false, backing.nodes);
    Object.assign(backing, { chords, bpm, beats, at: 0, nextTime: first + countIn * 60 / bpm, onChord });
    scheduleLoop();
    backing.timer = setInterval(scheduleLoop, 25);
    awake();
    return true;
  }
  function stopLoop() {
    clearInterval(backing.timer);
    backing.timer = null;
    backing.chords = null;
    for (const node of backing.nodes) { try { node.stop(); } catch { /* already stopped */ } }
    backing.nodes.clear();
    awake();
  }
  // A held root note in three octaves. A phone speaker loses the lowest one, so the upper ones carry it.
  function startDrone(pc) {
    if (!context()) return false;
    fresh();
    askedWhileMuted();
    stopDrone();
    const now = ctx.currentTime, out = ctx.createGain(), low = bass(pc);
    out.gain.setValueAtTime(0.0001, now);
    out.gain.exponentialRampToValueAtTime(1, now + 0.5);
    out.connect(master);
    const oscs = [[low, 'triangle', 0.17], [low + 12, 'triangle', 0.1], [low + 24, 'sine', 0.035]].map(([midi, type, level]) => {
      const o = ctx.createOscillator(), g = ctx.createGain();
      o.type = type; o.frequency.value = freq(midi); g.gain.value = level;
      o.connect(g); g.connect(out); o.start(now);
      return o;
    });
    backing.drone = { pc, out, oscs };
    awake();
    return true;
  }
  function stopDrone() {
    const d = backing.drone;
    if (!d) return;
    backing.drone = null;
    const now = ctx.currentTime;
    d.out.gain.cancelScheduledValues(now);
    d.out.gain.setValueAtTime(Math.max(0.0001, d.out.gain.value), now);
    d.out.gain.exponentialRampToValueAtTime(0.0001, now + 0.25);
    for (const o of d.oscs) o.stop(now + 0.3);
    awake();
  }

  // Metronome with a look-ahead scheduler, so the clicks stay in time while the page works.
  // Options: sub (clicks in a beat), plan(bar) (which clicks of a bar sound, from GT.rhythm.clickPlan),
  // ramp ({ step, every, max }: a tempo that rises) and onBar(bar, bpm).
  // from: the bar at which the tempo was set. A tempo that rises counts its bars from there.
  const metronome = { running: false, bpm: 80, base: 80, from: 0, beats: 4, sub: 1, bar: 0, idx: 0, plan: null, opts: {}, nextTime: 0, timer: null, onBeat: null, nodes: new Set() };
  // A click: high on beat 1, middle on the other beats, low and soft between the beats.
  // high: a click far above the notes of a guitar or a bass, for a round that listens to your playing through a
  // microphone that also hears the speaker. The page takes all above about 2000 Hz out of what it hears, so this
  // click does not count as a note. It is short, so it sounds like a tick and not like a tone. It rises and falls
  // smoothly: a click that starts at once has sound at every pitch, low ones too.
  const HIGH_CLICK = (() => {
    const curve = new Float32Array(64), rise = 9;
    for (let i = 0; i < curve.length; i++) curve[i] = i < rise ? (1 - Math.cos(Math.PI * i / rise)) / 2 : ((1 + Math.cos(Math.PI * (i - rise) / (curve.length - 1 - rise))) / 2) ** 2;
    return curve;
  })();
  function click(at, accent, soft, bag, high) {
    const o = ctx.createOscillator(), g = ctx.createGain();
    o.frequency.value = high ? 5200 : accent ? 1760 : soft ? 880 : 1175;
    if (high) {
      // The filter at the end of the sounds takes a part of a high click away: it starts louder than the others.
      const peak = accent ? 0.7 : soft ? 0.32 : 0.5;
      g.gain.setValueAtTime(0, Math.max(0, at - 0.001));
      g.gain.setValueCurveAtTime(HIGH_CLICK.map(v => v * peak), at, 0.022);
    } else {
      g.gain.setValueAtTime(0.0001, at);
      g.gain.exponentialRampToValueAtTime(accent ? 0.5 : soft ? 0.14 : 0.3, at + 0.002);
      g.gain.exponentialRampToValueAtTime(0.0001, at + 0.05);
    }
    o.connect(g); g.connect(master); o.start(at); o.stop(at + 0.06);
    o.at = at;
    if (bag) track(o, bag);
  }
  function schedule() {
    const m = metronome, run = m.run;
    // After a pause in the background the clock is behind: go on from now, not with every missed click at once.
    if (m.nextTime < ctx.currentTime - 0.05) m.nextTime = ctx.currentTime + 0.05;
    while (m.nextTime < ctx.currentTime + lead(0.12)) {
      if (m.idx === 0) {
        if (m.opts.ramp) m.bpm = GT.rhythm.rampBpm(m.base, m.bar - m.from, m.opts.ramp);
        m.plan = m.opts.plan ? m.opts.plan(m.bar) : null;
        if (m.opts.onBar) { const bar = m.bar, bpm = m.bpm, delay = Math.max(0, (m.nextTime - ctx.currentTime) * 1000); setTimeout(() => m.running && m.run === run && typeof m.opts.onBar === 'function' && m.opts.onBar(bar, bpm), delay); }
      }
      const at = m.nextTime, beat = Math.floor(m.idx / m.sub), sub = m.idx % m.sub;
      const c = m.plan ? m.plan[m.idx] : { beat, sub, accent: beat === 0 && sub === 0, sound: true };
      if (c.sound) click(at, c.accent, sub > 0, m.nodes);
      if (sub === 0 && m.onBeat) {
        const delay = Math.max(0, (at - ctx.currentTime) * 1000), silent = !c.sound;
        setTimeout(() => m.running && m.run === run && m.onBeat && m.onBeat(beat, silent), delay);
      }
      m.idx = (m.idx + 1) % (m.beats * m.sub);
      if (m.idx === 0) m.bar++;
      m.nextTime += 60 / m.bpm / m.sub;
    }
  }
  function startMetronome(bpm, beats, onBeat, opts = {}) {
    if (!context()) return false;
    askedWhileMuted();
    stopMetronome();
    // run: a new start makes the beat callbacks of the last one stop.
    Object.assign(metronome, { running: true, run: (metronome.run || 0) + 1, bpm, base: bpm, from: 0, beats, sub: opts.sub || 1, bar: 0, idx: 0, plan: null, opts, nextTime: ctx.currentTime + 0.08, onBeat });
    schedule();
    metronome.timer = setInterval(schedule, 25);
    awake();
    if (GT.audio.onMetronome) GT.audio.onMetronome();
    return true;
  }
  function stopMetronome() {
    const was = metronome.running;
    metronome.running = false;
    clearInterval(metronome.timer);
    metronome.timer = null;
    // The clicks that wait go too. A click that sounds ends by itself.
    for (const node of metronome.nodes) if (node.at > ctx.currentTime) { try { node.stop(); } catch { /* already stopped */ } }
    awake();
    // The metronome runs on while you open other pages: a bar that shows it must know when it stops.
    if (was && GT.audio.onMetronome) GT.audio.onMetronome();
  }
  // A new tempo by hand. A tempo that rises starts to rise again from it: the steps so far are not added to it.
  function setTempo(bpm) { metronome.bpm = bpm; metronome.base = bpm; metronome.from = metronome.bar; }

  // ---------- rhythm player ----------
  // Plays bars of rhythm: strums, chucks, bass notes or held tones, with a count-in and clicks if asked.
  // o: { bpm, beats (in a bar), barSeconds, bars (how many; 0 loops), countIn (clicks before), clicks (a click on
  //      each beat), events(bar) → [{ t (seconds into the bar), sound, dir, accent, dur, midis, step }],
  //      onStep(step, bar), onEnd(), high (the clicks are the high ones, for a round that listens),
  //      onStall() (the sound of the page does not run: the rhythm stops, and this runs in place of onEnd) }
  // sound is 'strum', 'chuck', 'bass', 'tone', a drum ('kick', 'snare', 'hat') or 'none' (a ghost stroke: only onStep runs).
  // It returns the audio time at which bar 0 starts, so a drill can compare taps with it.
  // clock, clockAt: the last time the clock of the sounds moved, and when that was on the page clock.
  const rhythm = { o: null, bar: 0, next: 0, timer: null, nodes: new Set(), waits: new Set(), clock: 0, clockAt: 0 };
  function noiseHit(at, gainValue, freqValue, len, bag) {
    const src = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = ctx.createGain();
    src.buffer = noiseBuffer();
    f.type = 'bandpass'; f.frequency.value = freqValue; f.Q.value = 0.9;
    g.gain.setValueAtTime(0.0001, at);
    g.gain.exponentialRampToValueAtTime(gainValue, at + 0.002);
    g.gain.exponentialRampToValueAtTime(0.0001, at + len);
    src.connect(f); f.connect(g); g.connect(master);
    src.start(at); src.stop(at + len + 0.02); track(src, bag);
  }
  // A strum goes low to high on a down stroke and high to low on an up stroke, which takes the top four strings.
  // A chuck is a muted strum: a short burst of noise and dead strings.
  function strumAt(ev, at, bag) {
    const play = player(true);
    if (ev.sound === 'bass') { (BASS[voice] ? playBass : play)(ev.midis[0], at, ev.dur, ev.accent ? 0.42 : 0.32, bag); return; }
    if (ev.sound === 'tone') { playSoft(ev.midis[0], at, ev.dur, ev.accent ? 0.5 : 0.38, bag); return; }
    if (ev.sound === 'kick' || ev.sound === 'snare' || ev.sound === 'hat') { drum(ev.sound, at, bag); return; }
    const list = ev.dir === 'U' ? ev.midis.slice(-4).reverse() : ev.midis;
    if (ev.sound === 'chuck') {
      noiseHit(at, ev.accent ? 0.35 : 0.22, 2400, 0.05, bag);
      list.forEach((m, i) => playPluck(m, at + i * 0.004, 0.03, 0.1, bag));
      return;
    }
    const gain = (ev.dir === 'U' ? 0.12 : 0.16) * (ev.accent ? 1.45 : 1);
    list.forEach((m, i) => play(m, at + i * (ev.dir === 'U' ? 0.007 : 0.01), ev.dur, gain, bag));
  }
  function rhythmWait(fn, at) {
    const id = setTimeout(() => { rhythm.waits.delete(id); fn(); }, Math.max(0, (at - ctx.currentTime) * 1000));
    rhythm.waits.add(id);
  }
  function scheduleRhythm() {
    const o = rhythm.o;
    if (!o) return;
    // The clock of the sounds stands still for two seconds: the context is paused, and resume() did not help.
    // A round that waits for its end would wait for ever, so it stops here. The next tap looks at the context
    // again and replaces a stuck one, as after a return from another app.
    if (ctx.currentTime > rhythm.clock) { rhythm.clock = ctx.currentTime; rhythm.clockAt = performance.now(); }
    else if (o.onStall && performance.now() - rhythm.clockAt > 2000) {
      stopRhythm();
      back = { clock: ctx.currentTime, at: performance.now() };
      for (const type of GESTURES) root.addEventListener(type, unlock, true);
      o.onStall();
      return;
    }
    if (rhythm.next < ctx.currentTime - 0.05) rhythm.next = ctx.currentTime + 0.05;
    while (rhythm.o && rhythm.next < ctx.currentTime + lead(0.2)) {
      if (o.bars && rhythm.bar >= o.bars) {
        const end = rhythm.next;
        clearInterval(rhythm.timer); rhythm.timer = null;
        rhythmWait(() => { if (rhythm.o === o) { rhythm.o = null; awake(); if (o.onEnd) o.onEnd(); } }, end);
        return;
      }
      const at = rhythm.next, n = rhythm.bar;
      for (const ev of o.events(n)) {
        if (ev.sound !== 'none') strumAt(ev, at + ev.t, rhythm.nodes);
        if (o.onStep && ev.step !== undefined) rhythmWait(() => rhythm.o === o && o.onStep(ev.step, n), at + ev.t);
      }
      // clicks: true, false, or a function of the bar, for bars with and without the click.
      if (typeof o.clicks === 'function' ? o.clicks(n) : o.clicks) for (let b = 0; b < o.beats; b++) click(at + b * o.barSeconds / o.beats, b === 0, true, rhythm.nodes, o.high);
      rhythm.bar++;
      rhythm.next += o.barSeconds;
    }
  }
  function startRhythm(o) {
    if (!context()) return null;
    fresh();
    askedWhileMuted();
    stopRhythm();
    stopMetronome();
    const beat = o.barSeconds / o.beats, start = ctx.currentTime + 0.12, count = o.countIn || 0;
    for (let k = 0; k < count; k++) click(start + k * beat, k % o.beats === 0, false, rhythm.nodes, o.high);
    Object.assign(rhythm, { o, bar: 0, next: start + count * beat, clock: ctx.currentTime, clockAt: performance.now() });
    scheduleRhythm();
    rhythm.timer = setInterval(scheduleRhythm, 25);
    awake();
    return start + count * beat;
  }
  function stopRhythm() {
    clearInterval(rhythm.timer);
    rhythm.timer = null;
    rhythm.o = null;
    for (const id of rhythm.waits) clearTimeout(id);
    rhythm.waits.clear();
    for (const node of rhythm.nodes) { try { node.stop(); } catch { /* already stopped */ } }
    rhythm.nodes.clear();
    awake();
  }
  // The time on the page clock (performance.now) at which an audio time is heard. The output timestamp includes
  // the delay of the output where the browser knows it; the calibration of a drill covers the rest.
  function heardAt(audioTime) {
    if (!ctx) return performance.now();
    if (ctx.getOutputTimestamp) {
      const ts = ctx.getOutputTimestamp();
      if (ts && ts.performanceTime) return ts.performanceTime + (audioTime - ts.contextTime) * 1000;
    }
    return performance.now() + (audioTime - ctx.currentTime) * 1000;
  }

  // The microphone, for the tuner and the drill that listens. It runs through the context of the site, which a tap
  // has started: an iPhone keeps a context made later paused, and an analyser on it reads only silence.
  // listen() must start inside a tap. onFrame gets a frame of samples (4096, or the number in samples) about ten
  // times a second, or null while the context is paused. It resolves to false when stop came first.
  // The sound comes from the input you chose (settings.micId), for example a sound card with the guitar plugged in.
  // Two channels are asked for, so a guitar in the second socket of a sound card is heard too.
  // onBlock, for the drill that times your playing: it gets every sample, in blocks of 1024, with the number of the
  // first sample on the clock of the sounds (frame / rate is the time that startRhythm counts in). The frames of
  // onFrame come too rarely and at no exact time for that.
  let mic = null, blocksReady = null;
  // The file that sends the blocks, loaded once for each context: a new context (see rebuild) does not know it.
  function blocksOn(c) {
    if (!blocksReady || blocksReady.c !== c) {
      const mine = blocksReady = { c, loaded: c.audioWorklet.addModule('js/mic-worklet.js').catch(e => { if (blocksReady === mine) blocksReady = null; throw e; }) };
    }
    return blocksReady.loaded;
  }
  // All that one start of the microphone holds: its timer, the open input and its nodes.
  function hangUp(m) {
    clearInterval(m.timer);
    if (m.stream) m.stream.getTracks().forEach(t => t.stop());
    m.nodes.forEach(n => { try { n.disconnect(); } catch { /* gone */ } });
  }
  async function listen(onFrame, samples = 4096, onBlock) {
    stopListening();
    const c = context();
    if (!c || !navigator.mediaDevices || !navigator.mediaDevices.getUserMedia || (onBlock && !c.audioWorklet)) { const e = new Error('No microphone'); e.name = 'NoMicrophone'; throw e; }
    const me = mic = { stopped: false, nodes: [] };
    awake();
    // An iPhone records only when the page asks for recording and playback together.
    try { if (navigator.audioSession) navigator.audioSession.type = 'play-and-record'; } catch { /* older browsers */ }
    const ask = id => navigator.mediaDevices.getUserMedia({ audio: Object.assign({ echoCancellation: false, noiseSuppression: false, autoGainControl: false, channelCount: { ideal: 2 } }, id ? { deviceId: { exact: id } } : {}) });
    const chosen = GT.settings.micId;
    // me holds the open input from the moment it comes, so a start that fails later closes it again.
    try {
      try { me.stream = await ask(chosen); }
      catch (e) {
        // The chosen input is gone, for example an unplugged sound card: forget it and use the input of the device.
        if (!chosen || !['OverconstrainedError', 'NotFoundError'].includes(e.name)) throw e;
        GT.saveSettings({ micId: '' });
        me.stream = await ask('');
      }
      if (onBlock) await blocksOn(c);
      // The page changed, or stop came, while the microphone started.
      if (me.stopped || mic !== me) { hangUp(me); return false; }
      if (c.state !== 'running') c.resume().catch(() => {});
      const src = c.createMediaStreamSource(me.stream), an = c.createAnalyser();
      an.fftSize = samples;
      // Safari reads an analyser only when it leads to the output, so a silent gain closes the path.
      const shut = c.createGain();
      shut.gain.value = 0;
      src.connect(an); an.connect(shut); shut.connect(c.destination);
      me.nodes.push(src, an, shut);
      if (onBlock) {
        const blocks = new AudioWorkletNode(c, 'gt-blocks', { numberOfInputs: 1, numberOfOutputs: 1, outputChannelCount: [1] });
        blocks.port.onmessage = e => { if (mic === me) onBlock(e.data.samples, e.data.frame, c.sampleRate); };
        src.connect(blocks); blocks.connect(shut);
        me.nodes.push(blocks);
      }
      const buf = new Float32Array(an.fftSize);
      me.timer = setInterval(() => {
        if (c.state !== 'running') { onFrame(null, c.sampleRate); return; }
        an.getFloatTimeDomainData(buf);
        onFrame(buf, c.sampleRate);
      }, 90);
      return true;
    } catch (e) { hangUp(me); if (mic === me) stopListening(); throw e; }
  }
  function stopListening() {
    if (!mic) return;
    mic.stopped = true;
    hangUp(mic);
    mic = null;
    // Back to playback only, so the silent switch of an iPhone does not mute the site.
    try { if (navigator.audioSession) navigator.audioSession.type = 'playback'; } catch { /* older browsers */ }
    awake();
  }
  // The sound inputs of this device: [{ id, label }]. A browser gives their names only while the page may listen,
  // so ask after listen() started. The input that is on comes with on: true.
  async function inputs() {
    if (!navigator.mediaDevices || !navigator.mediaDevices.enumerateDevices) return [];
    const track = mic && mic.stream && mic.stream.getAudioTracks()[0];
    const now = track && track.getSettings ? track.getSettings().deviceId : '';
    const all = (await navigator.mediaDevices.enumerateDevices()).filter(d => d.kind === 'audioinput' && d.label);
    // Chrome also lists the input of the system as 'default', named after the real one: "Default - Name".
    const system = all.find(d => d.deviceId === 'default');
    return all.filter(d => d.deviceId !== 'default' && d.deviceId !== 'communications')
      .map(d => ({ id: d.deviceId, label: d.label, on: d.deviceId === now || (now === 'default' && !!system && system.label.endsWith(d.label)) }));
  }
  // The loudness of a frame (root mean square) and its highest sample.
  function levelOf(buf) {
    let sum = 0, peak = 0;
    for (const v of buf) { sum += v * v; peak = Math.max(peak, Math.abs(v)); }
    return { rms: Math.sqrt(sum / buf.length), peak };
  }

  // The screen stays on while a sound runs that you play to with both hands on the instrument: the metronome, a
  // loop, the drone, a rhythm, the microphone, or a tool that asks for it (keepAwake). Each start and stop comes
  // here. The lock goes when the last of them stops. A browser also takes it away while the page is hidden: the
  // page asks again when it shows. The player has its own lock for the song.
  let wake = null, wakeAsked = false, wakeHeld = false;
  function awake() {
    const need = metronome.running || !!backing.chords || !!backing.drone || !!rhythm.o || !!mic || wakeHeld;
    if (!need) { if (wake) { wake.release().catch(() => {}); wake = null; } return; }
    if (wake || wakeAsked || !navigator.wakeLock || document.visibilityState !== 'visible') return;
    wakeAsked = true;
    navigator.wakeLock.request('screen').then(lock => {
      wakeAsked = false;
      wake = lock;
      lock.addEventListener('release', () => { if (wake === lock) wake = null; });
      // The sound may be over already.
      awake();
    }).catch(() => { wakeAsked = false; });
  }

  GT.audio = {
    listen, stopListening, inputs, levelOf, startRhythm, stopRhythm, heardAt,
    // A tool without a sound of its own that runs, such as the minute of One-minute changes, keeps the screen on.
    keepAwake(v) { wakeHeld = !!v; awake(); },
    // An iPhone or an iPad: it stops the sound of a page in the background.
    ios: IOS,
    get rhythmRunning() { return !!rhythm.o; },
    get listening() { return !!mic; },
    note, notes, spacing, bass, chordSequence, silence, later, startMetronome, stopMetronome, setTempo,
    startLoop, stopLoop, startDrone, stopDrone,
    setLoopTempo(bpm) { backing.bpm = bpm; },
    setDrums(v) { backing.drums = !!v; },
    get metronomeRunning() { return metronome.running; },
    get metronomeBpm() { return Math.round(metronome.bpm); },
    // The metronome page opens again while the click runs: it takes over the beat dots and the modes.
    metronomeView(onBeat, opts) { metronome.onBeat = onBeat; if (opts) metronome.opts = opts; },
    get loopRunning() { return !!backing.chords; },
    // The pitch class of the drone that sounds, or null.
    get droneRoot() { return backing.drone ? backing.drone.pc : null; },
    setVoice(v) { voice = v; },
    setCalm(v) { calm = !!v; },
    // The bass of a band loop, on or off. A change is heard from the next bar on.
    setLoopBass(v) { backing.bass = !!v; },
    // The band: its chords on or off, the instrument that plays them (guitar, epiano, organ) and the beat of its
    // drums (rock, shuffle, bossa). A change is heard from the next bar on.
    setBand(o) { if ('chords' in o) backing.chordsOn = !!o.chords; if (o.keys) backing.keys = o.keys; if (o.beat) backing.beat = o.beat; },
    // Other bars for the loop that runs, for example another bass line through the same chords.
    setLoopBars(bars) { if (backing.chords && bars.length) { backing.chords = bars; backing.at %= bars.length; } },
    setVolume(v) {
      const audible = !muted && volume > 0;
      volume = v; if (master) master.gain.value = muted ? 0 : v;
      if (GT.audio.onVolume) GT.audio.onVolume();
      if (audible !== (!muted && volume > 0)) root.dispatchEvent(new Event('gt-audio-output'));
    },
    setMuted(v) {
      const audible = !muted && volume > 0;
      muted = !!v; if (master) master.gain.value = muted ? 0 : volume;
      if (GT.audio.onVolume) GT.audio.onVolume();
      if (audible !== (!muted && volume > 0)) root.dispatchEvent(new Event('gt-audio-output'));
    },
    // A sound asked for while the sound is off: the sound button shows it.
    askedWhileMuted,
    get muted() { return muted; },
    available: () => !!(root.AudioContext || root.webkitAudioContext),
    // The one audio context of the site and its main volume, for the player. context() starts it in a tap.
    context,
    playQuestion,
    get master() { return master; },
    // The player plays songs past the soft tone filter of the plucked sound, with the same volume.
    get volume() { return muted ? 0 : volume; },

    running: () => !!ctx && ctx.state === 'running'
  };
})(window);
