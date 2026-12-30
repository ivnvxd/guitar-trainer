/* Shared helpers: DOM building, saved data, settings, links and the page router. */
(function (root) {
  'use strict';
  const GT = root.GT = root.GT || {};
  const T = GT.theory;

  // h('button', { class: 'x', onclick }, 'text', child) builds an element.
  function h(tag, attrs, ...children) {
    const node = document.createElement(tag);
    if (attrs) for (const [k, v] of Object.entries(attrs)) {
      if (v === undefined || v === null || v === false) continue;
      if (k.startsWith('on') && typeof v === 'function') node.addEventListener(k.slice(2), v);
      else if (k === 'class') node.className = v;
      else if (k === 'dataset') Object.assign(node.dataset, v);
      else if (v === true) node.setAttribute(k, '');
      else node.setAttribute(k, v);
    }
    for (const c of children.flat(Infinity)) if (c !== null && c !== undefined && c !== false) node.append(c instanceof Node ? c : document.createTextNode(String(c)));
    return node;
  }

  // Saved data. Every read and write survives a browser that blocks storage.
  const PREFIX = 'gt.';
  const object = v => v !== null && typeof v === 'object' && !Array.isArray(v);
  const count = v => Number.isSafeInteger(v) && v >= 0;
  const own = (value, key) => Object.prototype.hasOwnProperty.call(value, key);
  const safeKey = k => !['__proto__', 'prototype', 'constructor'].includes(k);
  const progressKey = key => /^(course$|roundLog$|days$|timing$|lastDrill$|stats\.|stage\.|minute\.)/.test(key);
  const checkedProgress = key => key === 'minute' || progressKey(key);
  function invalid(path) { throw new Error(`Unsupported or damaged backup at ${path}. Nothing was imported.`); }
  function checkStatsItem(s, path) {
    if (!object(s)) invalid(path);
    const series = (field, valid) => {
      if (own(s, field) && (!Array.isArray(s[field]) || s[field].length > 10 || s[field].some(v => !valid(v)))) invalid(path + '.' + field);
    };
    // Older entries may not have all of the optional detail fields.
    series('times', count);
    series('recent', v => v === 0 || v === 1);
    if (!count(s.n)) invalid(path + '.n');
    if (!count(s.ok) || s.ok > s.n) invalid(path + '.ok');
    if (own(s, 'box') && (!count(s.box) || s.box > 5)) invalid(path + '.box');
    if (own(s, 'last') && !count(s.last)) invalid(path + '.last');
    if (own(s, 'mix') && (!object(s.mix) || Object.entries(s.mix).some(([k, n]) => !safeKey(k) || !count(n) || !n || n > 6))) invalid(path + '.mix');
  }
  function checkProgress(key, value) {
    if (key === 'lastDrill') { if (typeof value !== 'string') invalid(key); return; }
    if (/^(stage|minute)\./.test(key)) { if (!count(value)) invalid(key); return; }
    if (!object(value)) invalid(key);
    if (key.startsWith('stats.')) {
      let answers = 0;
      for (const [item, s] of Object.entries(value)) {
        const path = `${key}.${item}`;
        if (!safeKey(item)) invalid(path);
        checkStatsItem(s, path);
        // Check the aggregate in memory, too, before the backup touches storage.
        answers += s.n;
        if (!count(answers)) invalid(path + '.n');
      }
    } else if (key === 'course') {
      if (!count(value.selected) || value.selected > 8) invalid('course.selected');
      if (value.last != null && (!count(value.last) || value.last > 9)) invalid('course.last');
      if (!Array.isArray(value.done) || value.done.length > 90 || new Set(value.done).size !== value.done.length || value.done.some(id => typeof id !== 'string' || !/^[0-8]\.[0-9]$/.test(id))) invalid('course.done');
      if (own(value, 'positions')) {
        if (!object(value.positions)) invalid('course.positions');
        for (const [id, lesson] of Object.entries(value.positions)) if (!/^[0-8]$/.test(id) || !count(lesson) || lesson > 9) invalid(`course.positions.${id}`);
      }
    } else if (key === 'roundLog') {
      if (!Array.isArray(value.rows) || value.rows.length > 100 || value.rows.some(r => !object(r) || !count(r.at) || !count(r.ms) || !count(r.ok) || !count(r.n) || !r.n || r.ok > r.n || typeof r.id !== 'string' || typeof r.key !== 'string' || !['Round','Review','Minute'].includes(r.type))) invalid('roundLog.rows');
    } else if (key === 'days') {
      for (const [day, d] of Object.entries(value)) if (!safeKey(day) || !object(d) || !count(d.q) || !count(d.ms)) invalid(`days.${day}`);
    } else if (key === 'timing') {
      for (const [day, inputs] of Object.entries(value)) {
        if (!safeKey(day) || !object(inputs)) invalid(`timing.${day}`);
        for (const [input, parts] of Object.entries(inputs)) {
          if (!['tap', 'play'].includes(input) || !object(parts)) invalid(`timing.${day}.${input}`);
          for (const [part, v] of Object.entries(parts)) {
            if (!['beat', 'and', 'sixteenth', 'triplet'].includes(part) || !Array.isArray(v) || v.length !== 3 || !count(v[0]) || !v[0] || !Number.isFinite(v[1]) || !count(v[2])) invalid(`timing.${day}.${input}.${part}`);
          }
        }
      }
    } else if (key === 'minute') {
      const chord = id => typeof id === 'string' && id.includes(':') && !id.includes('|');
      if (own(value, 'pair') && (!Array.isArray(value.pair) || value.pair.length !== 2 || value.pair.some(id => !chord(id)) || value.pair[0] === value.pair[1])) invalid('minute.pair');
      if (own(value, 'best')) {
        if (!object(value.best)) invalid('minute.best');
        for (const [k, n] of Object.entries(value.best)) {
          const ids = k.split('|');
          if (ids.length !== 2 || !ids.every(chord) || !count(n)) invalid(`minute.best.${k}`);
        }
      }
    }
  }
  // For a damaged stats map, use the intact entries without rewriting the saved bytes on read.
  function usableStats(key, value, fallback) {
    if (!object(value)) return fallback;
    const out = Object.create(null);
    let answers = 0;
    for (const [item, s] of Object.entries(value)) if (safeKey(item)) {
      try {
        checkStatsItem(s, `${key}.${item}`);
        if (count(answers + s.n)) { answers += s.n; out[item] = s; }
      } catch { /* malformed item: no result is better than a false result */ }
    }
    return out;
  }
  function minuteWrite(writes, incoming = {}, clearBest = false) {
    const key = PREFIX + 'minute', raw = localStorage.getItem(key);
    let previous;
    try { previous = JSON.parse(raw); } catch { /* a bad old value cannot supply preferences */ }
    const next = { ...(object(previous) ? previous : {}), ...incoming };
    if (clearBest && !own(incoming, 'best')) delete next.best;
    writes.set(key, Object.keys(next).length ? JSON.stringify(next) : null);
  }
  function applyWrites(writes, messages) {
    const attempted = [];
    const apply = (key, value) => {
      if (value === null) localStorage.removeItem(key); else localStorage.setItem(key, value);
      if (localStorage.getItem(key) !== value) throw new Error('Write failed');
    };
    try {
      // Read every original before mutating; release space first for quota-limited restores.
      const delta = ([, next, old]) => (next?.length || 0) - (old?.length || 0);
      const plan = Array.from(writes, ([key, value]) => [key, value, localStorage.getItem(key)])
        .filter(([, value, old]) => value !== old).sort((a, b) => delta(a) - delta(b));
      for (const [key, value, old] of plan) { attempted.push([key, old]); apply(key, value); }
    } catch {
      let restored = true;
      for (const [key, old] of attempted.reverse()) {
        try { if (localStorage.getItem(key) !== old) apply(key, old); } catch { restored = false; }
      }
      throw new Error(restored ? messages[0] : messages[1]);
    }
  }
  function progressWrites(writes = new Map()) {
    for (const key of Object.keys(localStorage)) {
      if (key.startsWith(PREFIX) && progressKey(key.slice(PREFIX.length)) && !writes.has(key)) writes.set(key, null);
    }
    return writes;
  }
  const store = {
    get(key, fallback) {
      try {
        const raw = localStorage.getItem(PREFIX + key);
        if (raw === null) return fallback;
        const value = JSON.parse(raw);
        if (key.startsWith('stats.')) return usableStats(key, value, fallback);
        if (['days', 'timing', 'minute'].includes(key)) checkProgress(key, value);
        return value;
      } catch { return fallback; }
    },
    set(key, value) {
      try { localStorage.setItem(PREFIX + key, JSON.stringify(value)); } catch { /* practice still works */ }
    },
    keys() {
      try { return Object.keys(localStorage).filter(k => k.startsWith(PREFIX)).map(k => k.slice(PREFIX.length)); } catch { return []; }
    },
    damagedProgress() {
      return this.keys().find(key => {
        if (!checkedProgress(key)) return false;
        try { checkProgress(key, JSON.parse(localStorage.getItem(PREFIX + key))); return false; } catch { return true; }
      });
    },
    clearProgress(updates = new Map()) {
      const writes = progressWrites();
      minuteWrite(writes, {}, true);
      for (const [key, value] of updates) writes.set(PREFIX + key, JSON.stringify(value));
      applyWrites(writes, ['Could not delete progress. Previous data kept.', 'Deletion incomplete. Check your data before continuing.']);
    },
    exportAll() {
      const data = {};
      // Never silently export an empty backup when storage is disabled.
      for (const key of Object.keys(localStorage)) if (key.startsWith(PREFIX)) {
        data[key.slice(PREFIX.length)] = JSON.parse(localStorage.getItem(key));
      }
      return { app: 'guitar-trainer', instrument, version: 1, saved: new Date().toISOString(), data };
    },
    importAll(json, replaceProgress = false) {
      if (!object(json) || json.app !== 'guitar-trainer' || json.version !== 1 || !object(json.data)) invalid('file');
      const from = json.instrument === undefined ? 'guitar' : json.instrument;
      if (!['guitar', 'bass'].includes(from)) invalid('instrument');
      if (from !== instrument) throw new Error(`This file is from the ${from} site. The ${instrument} site cannot load it.`);
      const safe = (value, path, depth = 0) => {
        if (depth > 32 || (typeof value === 'number' && !Number.isFinite(value))) invalid(path);
        if (value && typeof value === 'object') for (const [k, v] of Object.entries(value)) {
          if (!safeKey(k)) invalid(path + '.' + k);
          safe(v, path + '.' + k, depth + 1);
        }
      };
      safe(json.data, 'data');
      const writes = new Map();
      for (const [key, value] of Object.entries(json.data)) {
        if (checkedProgress(key)) {
          checkProgress(key, value);
        } else if (key === 'routine') {
          if (!Array.isArray(value) || value.length > 12 || value.some(s => !object(s) || typeof s.title !== 'string' || typeof s.href !== 'string' || !s.href.startsWith('#/') || !Number.isFinite(s.min) || s.min <= 0)) invalid(key);
        } else if (key === 'desk') {
          for (const [k, max] of [['saved',24],['recent',5]]) {
            if (!object(value) || !Array.isArray(value[k]) || value[k].length > max || value[k].some(i => !object(i) || typeof i.title !== 'string' || typeof i.href !== 'string' || !/^(library|tools)\/[a-z-]+(?:\/|$)/.test(i.href))) invalid(`${key}.${k}`);
          }
        } else {
          if (!object(value)) invalid(key);
          if (key === 'settings' && (('theme' in value && !['light','dark','auto'].includes(value.theme)) || ('goal' in value && (!count(value.goal) || value.goal > 1440)))) invalid(key);
          if (key.startsWith('config.')) for (const field of ['strings','set','skip']) if (field in value && !Array.isArray(value[field])) invalid(`${key}.${field}`);
        }
        writes.set(PREFIX + key, JSON.stringify(value));
      }
      if (!writes.size) invalid('data');
      const failed = 'Import failed. Check browser storage and free space. Previous data kept.';
      try {
        if (replaceProgress) progressWrites(writes);
        if (replaceProgress || own(json.data, 'minute')) minuteWrite(writes, json.data.minute, replaceProgress);
      } catch { throw new Error(failed); }
      applyWrites(writes, [failed, 'Import incomplete. Check your data before continuing.']);
    }
  };

  const DEFAULTS = { leftHanded: false, frets: 15, voice: 'pluck', volume: 0.8, muted: false, tuning: 'standard', customTuning: null, capo: 0, orientation: 'auto', theme: 'auto', micId: '', a4: 440 };
  const settings = Object.assign({}, DEFAULTS, store.get('settings', {}));
  // Up to version 2.3 the settings could hold the address and the key of a download service. The site has no
  // such service any more, so the two values go from this browser.
  if ('dlUrl' in settings || 'dlKey' in settings) { delete settings.dlUrl; delete settings.dlKey; store.set('settings', settings); }
  function saveSettings(patch) {
    Object.assign(settings, patch);
    store.set('settings', settings);
    GT.audio.setVoice(voice());
    GT.audio.setVolume(settings.volume);
    applySound();
    applyTheme();
  }
  // The sound switch in the top bar shows the setting, and so does every other place that asks.
  function applySound() {
    GT.audio.setMuted(settings.muted);
    for (const b of document.querySelectorAll('.sound-btn')) {
      b.setAttribute('aria-pressed', String(!!settings.muted));
      b.title = settings.muted ? 'The sound is off' : 'The sound is on';
      b.setAttribute('aria-label', settings.muted ? 'Turn the sound on' : 'Turn the sound off');
    }
  }
  const setMuted = v => saveSettings({ muted: !!v });
  // A tap that asks for a sound while the sound is off: the switch pulses, so you see why it is quiet.
  // On a phone the switch can be out of view, far up the page. Then a note at the top says it for four seconds,
  // and a tap on the note turns the sound on.
  let soundNote = null;
  GT.audio.onMuted = () => {
    for (const b of document.querySelectorAll('.sound-btn')) { b.classList.remove('is-asked'); void b.offsetWidth; b.classList.add('is-asked'); }
    const btn = document.querySelector('.sound-btn');
    if (soundNote || !btn || btn.getBoundingClientRect().bottom > 0) return;
    const done = () => { if (soundNote) soundNote.remove(); soundNote = null; };
    soundNote = h('button', { type: 'button', class: 'sound-note', onclick: () => { setMuted(false); done(); } }, 'The sound is off. Tap to turn it on.');
    document.body.append(soundNote);
    setTimeout(done, 4000);
  };
  // A printout is light, whatever the theme on screen.
  root.addEventListener('beforeprint', () => { document.documentElement.setAttribute('data-theme', 'light'); applyColors(); });
  root.addEventListener('afterprint', () => applyTheme());
  // Theme: 'auto' follows the device. index.html sets it once before the first paint.
  const lightQuery = root.matchMedia ? root.matchMedia('(prefers-color-scheme: light)') : null;
  function applyTheme() {
    const theme = settings.theme === 'auto' ? (lightQuery && lightQuery.matches ? 'light' : 'dark') : settings.theme;
    document.documentElement.dataset.theme = theme;
    const meta = document.querySelector('meta[name="theme-color"]');
    if (meta) meta.content = theme === 'light' ? '#eff1f5' : '#1e1e2e';
    applyColors();
  }
  // The colors of the dots on a neck and on the piano. Dot colors By degree: a dot has the color of its degree, and a
  // color that you choose in Settings replaces the color of the theme. By note: each of the 12 notes has its own color
  // (--n0 for C to --n11 for B), Catppuccin in color order, Mocha in the dark theme and Latte in the light one, until
  // you choose your own. A color that you choose applies in both themes. The text on a dot is dark or white, whichever
  // is easier to read on its color.
  const NOTE_COLORS = {
    dark: ['#f38ba8', '#eba0ac', '#fab387', '#f9e2af', '#a6e3a1', '#94e2d5', '#89dceb', '#74c7ec', '#89b4fa', '#b4befe', '#cba6f7', '#f5c2e7'],
    light: ['#d20f39', '#e64553', '#fe640b', '#df8e1d', '#40a02b', '#179299', '#04a5e5', '#209fb5', '#1e66f5', '#7287fd', '#8839ef', '#ea76cb']
  };
  const DEGREE_COLORS = ['root', 'third', 'fifth', 'seventh', 'other'];
  const isColor = v => typeof v === 'string' && /^#[0-9a-f]{6}$/i.test(v);
  function inkOn(hex) {
    const lum = c => { const v = parseInt(c, 16) / 255; return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; };
    const l = 0.2126 * lum(hex.slice(1, 3)) + 0.7152 * lum(hex.slice(3, 5)) + 0.0722 * lum(hex.slice(5, 7));
    // The contrast with the dark ink (#11111b, luminance 0.006) against the contrast with white.
    return (l + 0.05) / 0.056 >= 1.05 / (l + 0.05) ? '#11111b' : '#ffffff';
  }
  function applyColors() {
    const style = document.documentElement.style, own = Array.isArray(settings.noteColors) ? settings.noteColors : [];
    NOTE_COLORS[document.documentElement.dataset.theme === 'light' ? 'light' : 'dark'].forEach((c, pc) => {
      const v = isColor(own[pc]) ? own[pc] : c;
      style.setProperty(`--n${pc}`, v);
      style.setProperty(`--n${pc}-ink`, inkOn(v));
    });
    const degrees = settings.degreeColors || {};
    for (const k of DEGREE_COLORS) {
      if (isColor(degrees[k])) { style.setProperty(`--${k}`, degrees[k]); style.setProperty(`--ink-${k}`, inkOn(degrees[k])); }
      else { style.removeProperty(`--${k}`); style.removeProperty(`--ink-${k}`); }
    }
  }
  applyColors();
  if (lightQuery) lightQuery.addEventListener('change', () => { if (settings.theme === 'auto') applyTheme(); });
  // One set of files is two sites, for the guitar and for the bass. The start file of the bass site says
  // data-instrument="bass" on its html tag: tools/bass-site.js writes that when the bass site is built.
  const instrument = document.documentElement.dataset.instrument === 'bass' ? 'bass' : 'guitar';
  // The two sites name each other: in the menu of the site name in the top bar, on the start page of the Library, under the
  // string count in Settings, and in About.
  const SITES = { guitar: { name: 'Guitar Trainer', href: 'https://guitar.ivnv.io/' }, bass: { name: 'Bass Trainer', href: 'https://bass.ivnv.io/' } };
  const otherSite = SITES[instrument === 'bass' ? 'guitar' : 'bass'];
  if (['preview-guitar-trainer.ivnv-xd.workers.dev', 'preview-bass-trainer.ivnv-xd.workers.dev'].includes(location.hostname)) {
    const sibling = instrument === 'bass' ? 'guitar' : 'bass';
    otherSite.href = `https://preview-${sibling}-trainer.ivnv-xd.workers.dev/`;
  }
  // The string count is a setting: 6 or 7 on a guitar, 4 or 5 on a bass. Each count has its own list of tunings and
  // remembers its own tuning. A tuning is MIDI numbers, low string first. The capo is not part of it.
  const strings = () => T.stringCount(instrument, settings);
  const tunings = () => T.INSTRUMENTS[instrument].tunings[strings()];
  const tuning = () => T.tuningFor(instrument, strings(), settings);
  // The standard tuning of the string count, and the number of strings below the usual ones (6, or 4 on a bass).
  const standard = () => tunings()[0].midi;
  const extraStrings = () => strings() - T.INSTRUMENTS[instrument].counts[0];
  // A chord shape written for six strings, for the neck in use: the extra low string comes first and is not played.
  const sixFrets = frets => Array(extraStrings()).fill(null).concat(frets);
  const COUNT_WORDS = { 4: 'four', 5: 'five', 6: 'six', 7: 'seven' };
  const stringsWord = () => COUNT_WORDS[strings()];
  // The names of the open strings, low string first, and the usual number of a string: 1 is the highest.
  const stringNames = () => T.stringNames(tuning());
  const stringNumber = s => strings() - s;
  // The name of the saved data of a drill, for the string count in use.
  const progressId = id => T.progressId(id, instrument, strings());
  // How the tuner and the drill that listens hear the strings in use: the low limit in Hz and the samples of a frame.
  const hearing = () => T.hearing(tuning());
  // With a capo, the open strings sound at the capo. The Library and the drills play from there: fret 0 is the capo.
  // A bass has no capo: a capo that was saved before does not count there.
  const capo = () => instrument === 'bass' ? 0 : settings.capo || 0;
  // The voice of the sounds. The bass site has two plucked voices of its own, fingers and pick, and starts with the
  // fingers. The guitar site starts with the steel string, and has a nylon string and an electric guitar, clean or
  // with overdrive.
  const voice = () => instrument === 'bass' ? (['fingers', 'pick', 'soft'].includes(settings.voice) ? settings.voice : 'fingers') : ['nylon', 'clean', 'drive', 'soft'].includes(settings.voice) ? settings.voice : 'pluck';
  // The pitch of the A above middle C, in Hz. The sounds of the site, the tuner and the drill that listens use it.
  const a4 = () => Number(settings.a4) || 440;
  const openStrings = () => tuning().map(m => m + capo());

  // Root names in links: "a", "c-sharp", "e-flat".
  const rootSlug = name => name[0].toLowerCase() + (name.includes('♯') ? '-sharp' : name.includes('♭') ? '-flat' : '');
  const rootFromSlug = slug => {
    if (!slug) return null;
    const [l, acc] = slug.split('-');
    const name = l.toUpperCase() + (acc === 'sharp' ? '♯' : acc === 'flat' ? '♭' : '');
    return T.ROOTS.includes(name) ? name : null;
  };

  // Router: "#/library/scales/blues/a" calls the view registered for "library" with the rest.
  // The Library is the home page.
  // The list has no names of its own, so a link such as #/constructor is an unknown page and opens the Library.
  const views = Object.create(null);
  let current = null, currentRest = [];
  function route(name, view) { views[name] = view; }
  // A choice on a page draws the page again. The control you tapped then stays where it was on the screen,
  // also when a part above it gets taller or shorter. The page remembers the last tap to find the control again.
  let lastTap = null;
  const tapKey = el => `${el.tagName}|${el.getAttribute('aria-label') || ''}|${el.textContent.trim().slice(0, 60)}`;
  const twins = (tag, key) => [...document.querySelectorAll(`#main ${tag}`)].filter(x => tapKey(x) === key);
  function remember(e) {
    const el = e.target && e.target.closest ? e.target.closest('button, a, summary, select, input, [role="button"], [role="link"]') : null;
    if (!el || !el.closest('#main')) return;
    const key = tapKey(el), box = el.getBoundingClientRect();
    // A row of cards that scrolls sideways keeps its place as well.
    let row = el.parentElement;
    while (row && row.id !== 'main' && !(row.scrollWidth > row.clientWidth + 1 && /auto|scroll/.test(getComputedStyle(row).overflowX))) row = row.parentElement;
    if (row && row.id === 'main') row = null;
    lastTap = { key, tag: el.tagName.toLowerCase(), nth: twins(el.tagName.toLowerCase(), key).indexOf(el), top: box.top, left: box.left, row: row && row.className, at: Date.now() };
  }
  for (const type of ['pointerdown', 'click', 'change']) root.addEventListener(type, remember, true);
  function keepPlace(draw) {
    const y = root.scrollY, tap = lastTap && Date.now() - lastTap.at < 2000 ? lastTap : null;
    // The keyboard focus goes back to the same control, so Tab goes on from there and not from the top.
    const focused = document.activeElement, hadFocus = !!(focused && focused !== document.body && focused.closest && focused.closest('#main'));
    lastTap = null;
    draw();
    root.scrollTo(0, y);
    if (!tap) return;
    const same = twins(tap.tag, tap.key), el = same[tap.nth] || (same.length === 1 ? same[0] : null);
    if (!el || !el.getClientRects().length) return;
    // Only with a mouse and keys: on a touch screen, focus on a new list could open it again.
    if (hadFocus && el.focus && !matchMedia('(pointer: coarse)').matches) el.focus({ preventScroll: true });
    if (tap.row) {
      const row = el.closest(`[class="${tap.row}"]`);
      if (row) row.scrollLeft += el.getBoundingClientRect().left - tap.left;
    }
    root.scrollBy(0, el.getBoundingClientRect().top - tap.top);
  }
  // Open a page. "replace" changes the link without a new history entry (for option changes).
  function go(path, replace) {
    const hash = '#/' + path.replace(/^#?\/?/, '');
    if (replace) keepPlace(() => { history.replaceState(history.state, '', hash); render(); });
    else if (location.hash === hash) render();
    else location.hash = hash;
  }
  // Back and Forward open a page where you left it. Each history entry gets a mark, and the page remembers the
  // scroll place of each mark. A tapped link is a new entry: it opens at the top.
  const places = new Map();
  let marks = 0, traversed = false;
  root.addEventListener('popstate', () => { traversed = true; });
  root.addEventListener('scroll', () => { const st = history.state; if (st && st.gt) places.set(st.gt, root.scrollY); }, { passive: true });
  const lastIn = {};
  // The main menu: the tab of the open section is lit, and each other tab goes back to the page you left in its
  // section. A tap on the section you are in opens its start page. Progress belongs to Train.
  function markNav() {
    const parts = location.hash.replace(/^#\/?/, '').split('/').filter(Boolean);
    const name = views[parts[0]] ? parts[0] : 'library', tab = name === 'progress' ? 'train' : name;
    if (tab !== 'settings' && views[parts[0]] && (parts.length > 1 || name === 'progress')) lastIn[tab] = location.hash; else delete lastIn[tab];
    document.querySelectorAll('[data-nav]').forEach(a => {
      a.setAttribute('aria-current', String(a.dataset.nav === tab));
      a.setAttribute('href', a.dataset.nav !== tab && lastIn[a.dataset.nav] ? lastIn[a.dataset.nav] : `#/${a.dataset.nav}`);
    });
  }
  // A page changes its address without a redraw, for example after each tap in Name it. The main menu keeps the
  // new address, so the section opens as you left it.
  function setLink(hash) { history.replaceState(history.state, '', hash); markNav(); }
  // The sounds stopped by themselves, for example on an iPhone that went to the background. The page is drawn
  // again, so its buttons say Play. A page that holds a state keeps it: a drill in the middle of a session, and
  // the player with its song.
  function soundStopped() { if (current && current.quiet && current.quiet(currentRest)) return; render(); }
  let renders = 0;
  function render() {
    const my = ++renders;
    const came = traversed && history.state && history.state.gt;
    traversed = false;
    if (!history.state || !history.state.gt) history.replaceState({ gt: `${Date.now()}:${++marks}` }, '');
    // A broken link (for example a lone %) opens what it can, not a blank page.
    const parts = location.hash.replace(/^#\/?/, '').split('/').filter(Boolean).map(p => { try { return decodeURIComponent(p); } catch (e) { return p; } });
    const name = views[parts[0]] ? parts[0] : 'library';
    const rest = views[parts[0]] ? parts.slice(1) : [];
    if (current && current.leave) current.leave();
    // The metronome runs on from page to page. Its bar stops it.
    GT.audio.silence();
    // An ear drill asks for clean notes. Every other page plays the voice of Settings.
    GT.audio.setCalm(false);
    // A backing belongs to the Library page that started it. Tools opens some Library pages too.
    if (name !== 'library' && !(views[name].keepsLoop && views[name].keepsLoop(rest))) { GT.audio.stopLoop(); GT.audio.stopDrone(); }
    const main = document.getElementById('main');
    main.replaceChildren();
    // The top bar holds the tools of one page, such as Share. A page puts them back when it draws.
    const tools = document.getElementById('page-tools');
    if (tools) tools.replaceChildren();
    current = views[name];
    currentRest = rest;
    current.render(main, rest);
    // The page sent the reader on to another address and drew that one: this drawing ends here. The main menu
    // then never keeps the address that only sends on.
    if (my !== renders) return;
    markNav();
    const title = main.querySelector('h1');
    document.title = (title ? title.textContent + ' · ' : '') + GT.siteName;
    if (!render.first) main.focus({ preventScroll: true });
    render.first = false;
    window.scrollTo(0, came ? places.get(came) || 0 : 0);
  }
  render.first = true;

  // Re-render the current fretboards when the window changes between narrow and wide.
  // A phone turned sideways counts as a change as well.
  const shapeNow = () => `${root.innerWidth < 660}:${GT.fretboard.sideways()}`;
  let lastShape = shapeNow();
  root.addEventListener('resize', () => {
    const shape = shapeNow();
    if (shape !== lastShape && current && current.resize) current.resize();
    lastShape = shape;
  });

  function shuffle(list) {
    const a = [...list];
    for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; }
    return a;
  }
  const pick = list => list[Math.floor(Math.random() * list.length)];

  // A segmented control: one choice of several. Arrow keys move the choice, as in a radio group.
  // It shows the new choice itself, so it is right also on a page that does not draw again after a change.
  function segmented(label, options, value, onChange, cls = '') {
    let now = value;
    const at = () => Math.max(0, options.findIndex(([v]) => v === now));
    const show = () => buttons.forEach((b, i) => { b.setAttribute('aria-checked', String(options[i][0] === now)); b.tabIndex = i === at() ? 0 : -1; });
    const choose = v => { if (v === now) return; now = v; show(); onChange(v); };
    const onKey = e => {
      const step = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[e.key];
      if (!step) return;
      e.preventDefault();
      e.stopPropagation();
      const i = (at() + step + options.length) % options.length;
      choose(options[i][0]);
      // A change often draws the page again. Put the focus on the new choice, so the arrow keys go on.
      const there = document.querySelector(`[role="radiogroup"][aria-label="${label}"] [aria-checked="true"]`);
      (there || buttons[i]).focus({ preventScroll: true });
    };
    const buttons = options.map(([v, text]) => h('button', { type: 'button', role: 'radio', onclick: () => choose(v) }, text));
    show();
    const box = h('div', { class: 'seg ' + cls, role: 'radiogroup', 'aria-label': label, onkeydown: onKey }, buttons);
    if (rows) rows.observe(box);
    return box;
  }
  // Choices that do not fit one line become a grid of even rows, so no choice stands alone. The check runs when the
  // control gets its size, before it is painted.
  function evenRows(box) {
    box.classList.remove('is-grid');
    box.style.gridTemplateColumns = '';
    const kids = [...box.children], n = kids.length;
    if (n < 3 || !box.clientWidth) return;
    const lines = new Set(kids.map(k => k.offsetTop)).size;
    if (lines < 2) return;
    let cols = Math.ceil(n / lines);
    while (cols > 1 && n % cols === 1) cols--;
    box.classList.add('is-grid');
    box.style.gridTemplateColumns = `repeat(${cols}, minmax(0, 1fr))`;
  }
  const rows = root.ResizeObserver ? new ResizeObserver(list => { for (const e of list) evenRows(e.target); }) : null;

  // The logo of each site, as its top bar shows it. A copy on a page gets its own gradient name, because the page
  // has the logo of this site under the name of the file.
  const MARKS = {
    guitar: '<svg class="brand-mark" viewBox="0 0 512 512" aria-hidden="true"><defs><linearGradient id="bm" gradientUnits="userSpaceOnUse" x1="0" y1="0" x2="512" y2="512"><stop offset="0" stop-color="#fab387"/><stop offset="1" stop-color="#fe640b"/></linearGradient><clipPath id="bm-c"><rect width="512" height="512" rx="112"/></clipPath></defs><rect width="512" height="512" rx="112" fill="url(#bm)"/><g clip-path="url(#bm-c)"><g transform="translate(249 272) rotate(20) scale(1.3) translate(-256 -240)"><path d="M194 300H148" stroke="#11111b" stroke-width="10"/><path d="M159 290L137 281Q129 280 129 289V311Q129 320 137 319L159 310Z" fill="#11111b" stroke="#11111b" stroke-width="9" stroke-linejoin="round"/><path d="M194 226H148" stroke="#11111b" stroke-width="10"/><path d="M159 216L137 207Q129 206 129 215V237Q129 246 137 245L159 236Z" fill="#11111b" stroke="#11111b" stroke-width="9" stroke-linejoin="round"/><path d="M188 150H142" stroke="#11111b" stroke-width="10"/><path d="M154 140L132 131Q124 130 124 139V161Q124 170 132 169L154 160Z" fill="#11111b" stroke="#11111b" stroke-width="9" stroke-linejoin="round"/><g transform="translate(513 0) scale(-1 1)"><path d="M194 300H148" stroke="#11111b" stroke-width="10"/><path d="M159 290L137 281Q129 280 129 289V311Q129 320 137 319L159 310Z" fill="#11111b" stroke="#11111b" stroke-width="9" stroke-linejoin="round"/><path d="M194 226H148" stroke="#11111b" stroke-width="10"/><path d="M159 216L137 207Q129 206 129 215V237Q129 246 137 245L159 236Z" fill="#11111b" stroke="#11111b" stroke-width="9" stroke-linejoin="round"/><path d="M188 150H142" stroke="#11111b" stroke-width="10"/><path d="M154 140L132 131Q124 130 124 139V161Q124 170 132 169L154 160Z" fill="#11111b" stroke="#11111b" stroke-width="9" stroke-linejoin="round"/></g><path d="M213 540V413C210 385 198 366 185 349C190 290 186 190 172.6 68.8C200 68 214 62 222 56C228 51 238 50 245 52Q252 53.5 256.5 58Q261 53.5 268 52C275 50 285 51 291 56C299 62 313 68 340.4 68.8C327 190 323 290 328 349C315 366 303 385 300 413V760Z" fill="#11111b"/><path d="M256.5 322C265 322 268 333 269 346C270 362 277 378 281 393H232C236 378 243 362 244 346C245 333 248 322 256.5 322Z" fill="none" stroke="url(#bm)" stroke-width="3" stroke-linejoin="round" opacity=".8"/><path d="M215 300L220.0 413V760" stroke="url(#bm)" stroke-width="4.2" fill="none" stroke-linejoin="round"/><path d="M212 226L234.6 413V760" stroke="url(#bm)" stroke-width="3.8" fill="none" stroke-linejoin="round"/><path d="M207 150L249.2 413V760" stroke="url(#bm)" stroke-width="3.4" fill="none" stroke-linejoin="round"/><path d="M306 150L263.8 413V760" stroke="url(#bm)" stroke-width="3.0" fill="none" stroke-linejoin="round"/><path d="M301 226L278.4 413V760" stroke="url(#bm)" stroke-width="2.6" fill="none" stroke-linejoin="round"/><path d="M298 300L293.0 413V760" stroke="url(#bm)" stroke-width="2.2" fill="none" stroke-linejoin="round"/><circle cx="215" cy="300" r="10.5" fill="url(#bm)"/><circle cx="215" cy="300" r="3.6" fill="#11111b"/><circle cx="212" cy="226" r="10.5" fill="url(#bm)"/><circle cx="212" cy="226" r="3.6" fill="#11111b"/><circle cx="207" cy="150" r="10.5" fill="url(#bm)"/><circle cx="207" cy="150" r="3.6" fill="#11111b"/><circle cx="306" cy="150" r="10.5" fill="url(#bm)"/><circle cx="306" cy="150" r="3.6" fill="#11111b"/><circle cx="301" cy="226" r="10.5" fill="url(#bm)"/><circle cx="301" cy="226" r="3.6" fill="#11111b"/><circle cx="298" cy="300" r="10.5" fill="url(#bm)"/><circle cx="298" cy="300" r="3.6" fill="#11111b"/><rect x="210" y="407" width="93" height="12" rx="3" fill="url(#bm)"/></g></g></svg>',
    bass: '<svg class="brand-mark" viewBox="0 0 512 512" aria-hidden="true"><defs><linearGradient id="bm" gradientUnits="userSpaceOnUse" x1="0" y1="0" x2="512" y2="512"><stop offset="0" stop-color="#cba6f7"/><stop offset="1" stop-color="#8839ef"/></linearGradient><clipPath id="bm-c"><rect width="512" height="512" rx="112"/></clipPath></defs><rect width="512" height="512" rx="112" fill="url(#bm)"/><g clip-path="url(#bm-c)"><g transform="translate(253 270) rotate(12) scale(1.32) translate(-262 -236)"><path d="M247.6 359.6L186.6 344.9" stroke="#11111b" stroke-width="10"/><path d="M0-6C7-8 10-21 21-24C33-26 42-17 40-7C39-3 37-1.5 37 0C37 1.5 39 3 40 7C42 17 33 26 21 24C10 21 7 8 0 6Z" fill="#11111b" transform="translate(190.5 345.9) rotate(193.5) scale(1.32)"/><path d="M265.0 282.8L205.1 268.4" stroke="#11111b" stroke-width="10"/><path d="M0-6C7-8 10-21 21-24C33-26 42-17 40-7C39-3 37-1.5 37 0C37 1.5 39 3 40 7C42 17 33 26 21 24C10 21 7 8 0 6Z" fill="#11111b" transform="translate(209.0 269.3) rotate(193.5) scale(1.32)"/><path d="M281.8 206.7L223.3 192.6" stroke="#11111b" stroke-width="10"/><path d="M0-6C7-8 10-21 21-24C33-26 42-17 40-7C39-3 37-1.5 37 0C37 1.5 39 3 40 7C42 17 33 26 21 24C10 21 7 8 0 6Z" fill="#11111b" transform="translate(227.2 193.6) rotate(193.5) scale(1.32)"/><path d="M299.2 131.3L241.5 117.4" stroke="#11111b" stroke-width="10"/><path d="M0-6C7-8 10-21 21-24C33-26 42-17 40-7C39-3 37-1.5 37 0C37 1.5 39 3 40 7C42 17 33 26 21 24C10 21 7 8 0 6Z" fill="#11111b" transform="translate(245.4 118.3) rotate(193.5) scale(1.32)"/><path d="M246 540V410C240 407 222 402 208 386Q196 374 199.5 364L268 80C273 62 292 50 316 50C346 50 368 74 368 104C368 124 358 140 346 152C338 160 331 162 332 172C334 200 352 240 361 290C367 322 372 342 362 355C352 367 328 370 322 380C317 388 315 398 315 410V760Z" fill="#11111b"/><path d="M255.6 359.6V760" stroke="url(#bm)" stroke-width="6.4"/><path d="M273.0 282.8V760" stroke="url(#bm)" stroke-width="5.5"/><path d="M289.8 206.7V760" stroke="url(#bm)" stroke-width="4.5"/><path d="M307.2 131.3V760" stroke="url(#bm)" stroke-width="3.6"/><circle cx="298.6" cy="307" r="9.5" fill="url(#bm)"/><circle cx="298.6" cy="307" r="3.2" fill="#11111b"/><circle cx="247.6" cy="359.6" r="13" fill="url(#bm)"/><path d="M240.6 363.1L254.6 356.1" stroke="#11111b" stroke-width="4" stroke-linecap="round"/><circle cx="265" cy="282.8" r="13" fill="url(#bm)"/><path d="M258.0 286.3L272.0 279.3" stroke="#11111b" stroke-width="4" stroke-linecap="round"/><circle cx="281.8" cy="206.7" r="13" fill="url(#bm)"/><path d="M274.8 210.2L288.8 203.2" stroke="#11111b" stroke-width="4" stroke-linecap="round"/><circle cx="299.2" cy="131.3" r="13" fill="url(#bm)"/><path d="M292.2 134.8L306.2 127.8" stroke="#11111b" stroke-width="4" stroke-linecap="round"/><rect x="243" y="412" width="75" height="11" rx="3" fill="url(#bm)"/></g></g></svg>',
  };
  function siteMark(which, id) {
    const box = h('span', { class: 'site-mark' });
    box.innerHTML = MARKS[which].replace(/\bbm\b/g, id);
    return box;
  }
  // The other site at the page that is open here. A page that it does not have opens its nearest page or its start page.
  const labSources = new URLSearchParams(location.search).getAll('from');
  const labSource = labSources.length === 1 && ['lab', 'preview'].includes(labSources[0]) ? labSources[0] : null;
  const otherHref = (hash = location.hash) => otherSite.href + (labSource ? '?from=' + labSource : '') + hash;
  GT.labSource = labSource;
  // The site name in the top bar is a small menu with both sites: this one goes to the Library, the other one to its
  // copy of the open page.
  const brand = document.querySelector('.brand');
  if (brand) {
    const arrow = h('span', { class: 'brand-arrow' });
    arrow.innerHTML = '<svg viewBox="0 0 12 12" aria-hidden="true"><path d="M2.5 4.5 6 8l3.5-3.5" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/></svg>';
    const top = h('summary', { class: 'brand', title: 'Guitar site or bass site' });
    top.append(...brand.childNodes, arrow);
    const here = h('a', { class: 'site-row', href: '#/library', 'aria-current': 'true', onclick: () => { menu.open = false; } }, siteMark(instrument, 'bm-here'), SITES[instrument].name, h('span', { class: 'site-row-on', 'aria-hidden': 'true' }, '✓'));
    const there = h('a', { class: 'site-row', href: otherHref() }, siteMark(instrument === 'bass' ? 'guitar' : 'bass', 'bm-there'), otherSite.name);
    const menu = h('details', { class: 'brand-menu' }, top, h('div', { class: 'brand-list' }, here, there));
    menu.addEventListener('toggle', () => { if (menu.open) there.href = otherHref(); });
    document.addEventListener('click', e => { if (menu.open && !menu.contains(e.target)) menu.open = false; });
    document.addEventListener('keydown', e => { if (e.key === 'Escape' && menu.open) { menu.open = false; top.focus(); } });
    root.addEventListener('hashchange', () => { menu.open = false; });
    brand.replaceWith(menu);
  }
  GT.siteName = instrument === 'bass' ? 'Bass Trainer' : 'Guitar Trainer';
  // The version of the files in use. It must match VERSION in sw.js, which changes at release, not with each preview.
  // The version of the site: major.minor.patch. The first number goes up for a redesign, the middle one for new
  // features, the last one for fixes only. Give VERSION in sw.js the same version when you publish new files.
  // Each version has a release with its notes on GitHub, tagged v and the version.
  GT.version = '5.1.0';
  // A submenu row as in the Library: a round button to the start page of the section (or none), then its pages.
  // items: [{ href, text, current, apart }]. An item with apart: true stands after a thin line.
  // The chosen page scrolls to the middle of the row when the row is wider than the screen.
  // A button that repeats while it is held: at once, then after a short wait faster and faster.
  function held(button, fn) {
    let timer = null;
    const stop = () => { clearTimeout(timer); timer = null; };
    const run = wait => { fn(); timer = setTimeout(() => run(Math.max(35, wait * 0.85)), wait); };
    button.addEventListener('pointerdown', e => { if (e.button) return; stop(); fn(); timer = setTimeout(() => run(120), 420); });
    for (const type of ['pointerup', 'pointerleave', 'pointercancel', 'blur']) button.addEventListener(type, stop);
    // The keyboard and a screen reader give a click with no pointer before it.
    button.addEventListener('click', e => { if (!e.detail) fn(); });
    return button;
  }
  // Two rows of tabs, for the Library and for Tools: the shelves, then the pages of the shelf you are on.
  // shelves: [{ name, items: [{ id, name, href }] }]. A shelf opens its first page. home: the button before the rows.
  function shelfNav(label, home, shelves, current) {
    const shelf = shelves.find(sh => sh.items.some(it => it.id === current)) || shelves[0];
    const top = h('div', { class: 'lib-tabs lib-shelves' }, shelves.map(sh => h('a', { href: sh.items[0].href, 'aria-current': String(sh === shelf) }, sh.name)));
    const pages = h('div', { class: 'lib-tabs lib-pages' }, shelf.items.map(it => h('a', { href: it.href, 'aria-current': String(it.id === current) }, it.name)));
    requestAnimationFrame(() => [top, pages].forEach(row => {
      const chosen = row.querySelector('[aria-current="true"]');
      if (chosen) row.scrollLeft += chosen.getBoundingClientRect().left - row.getBoundingClientRect().left - (row.clientWidth - chosen.offsetWidth) / 2;
      fadeEdges(row);
    }));
    // A shelf with one page needs no second row.
    return h('nav', { class: 'lib-nav lib-nav-two', 'aria-label': label }, home, top, shelf.items.length > 1 ? pages : null);
  }
  function subnav(label, home, items) {
    const tabs = h('div', { class: 'lib-tabs' }, items.map(it => h('a', { href: it.href, class: it.apart ? 'lib-tool-link' : null, 'aria-current': String(!!it.current) }, it.text)));
    const nav = h('nav', { class: 'lib-nav', 'aria-label': label },
      home ? h('a', { href: home.href, class: 'lib-home-link', 'aria-label': home.label, title: home.label, 'aria-current': String(!!home.current) }, GT.drills.icon(home.icon)) : null, tabs);
    requestAnimationFrame(() => {
      const chosen = tabs.querySelector('[aria-current="true"]');
      if (chosen) tabs.scrollLeft += chosen.getBoundingClientRect().left - tabs.getBoundingClientRect().left - (tabs.clientWidth - chosen.offsetWidth) / 2;
    });
    fadeEdges(tabs);
    return nav;
  }
  // A row that scrolls sideways fades at the side where more items hide (classes fade-left and fade-right).
  function fadeEdges(row) {
    const mark = () => {
      row.classList.toggle('fade-left', row.scrollLeft > 2);
      row.classList.toggle('fade-right', row.scrollWidth - row.clientWidth - row.scrollLeft > 2);
    };
    row.addEventListener('scroll', mark, { passive: true });
    if (root.ResizeObserver) new ResizeObserver(mark).observe(row);
    requestAnimationFrame(mark);
  }

  Object.assign(GT, { h, store, settings, saveSettings, inkOn, setLink, soundStopped, applyTheme, applySound, setMuted, instrument, otherSite, otherHref, siteMark, voice, strings, tunings, standard, extraStrings, sixFrets, stringsWord, stringNames, stringNumber, progressId, hearing, tuning, capo, a4, openStrings, rootSlug, rootFromSlug, route, go, render, shelfNav, held, keepPlace, shuffle, pick, segmented, subnav, fadeEdges });
})(window);
