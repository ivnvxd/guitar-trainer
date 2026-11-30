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
  const store = {
    get(key, fallback) {
      try { const v = localStorage.getItem(PREFIX + key); return v === null ? fallback : JSON.parse(v); } catch { return fallback; }
    },
    set(key, value) {
      try { localStorage.setItem(PREFIX + key, JSON.stringify(value)); } catch { /* practice still works */ }
    },
    keys() {
      try { return Object.keys(localStorage).filter(k => k.startsWith(PREFIX)).map(k => k.slice(PREFIX.length)); } catch { return []; }
    },
    exportAll() {
      const data = {};
      for (const k of store.keys()) data[k] = store.get(k);
      return { app: 'guitar-trainer', instrument, version: 1, saved: new Date().toISOString(), data };
    },
    importAll(json) {
      if (!json || json.app !== 'guitar-trainer' || typeof json.data !== 'object') throw new Error('This file is not a progress file from this site.');
      // A file from before the bass site names no instrument: it is a guitar file. The progress of one instrument
      // names strings and drills that the other one does not have.
      const from = json.instrument === 'bass' ? 'bass' : 'guitar';
      if (from !== instrument) throw new Error(`This file is from the ${from} site. The ${instrument} site cannot load it.`);
      for (const [k, v] of Object.entries(json.data)) store.set(k, v);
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
  root.addEventListener('beforeprint', () => document.documentElement.setAttribute('data-theme', 'light'));
  root.addEventListener('afterprint', () => applyTheme());
  // Theme: 'auto' follows the device. index.html sets it once before the first paint.
  const lightQuery = root.matchMedia ? root.matchMedia('(prefers-color-scheme: light)') : null;
  function applyTheme() {
    const theme = settings.theme === 'auto' ? (lightQuery && lightQuery.matches ? 'light' : 'dark') : settings.theme;
    document.documentElement.dataset.theme = theme;
    const meta = document.querySelector('meta[name="theme-color"]');
    if (meta) meta.content = theme === 'light' ? '#eff1f5' : '#1e1e2e';
  }
  if (lightQuery) lightQuery.addEventListener('change', () => { if (settings.theme === 'auto') applyTheme(); });
  // One set of files is two sites, for the guitar and for the bass. The start file of the bass site says
  // data-instrument="bass" on its html tag: tools/bass-site.js writes that when the bass site is built.
  const instrument = document.documentElement.dataset.instrument === 'bass' ? 'bass' : 'guitar';
  // The two sites name each other: in the menu of the site name in the top bar, on the start page of the Library, under the
  // string count in Settings, and in About.
  const SITES = { guitar: { name: 'Guitar Trainer', href: 'https://guitar.ivnv.io/' }, bass: { name: 'Bass Trainer', href: 'https://bass.ivnv.io/' } };
  const otherSite = SITES[instrument === 'bass' ? 'guitar' : 'bass'];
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
  const views = {};
  let current = null;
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
  function render() {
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
    // Progress belongs to Train: the Train tab stays lit on it.
    const tab = name === 'progress' ? 'train' : name;
    // The main menu goes back to the page you left in a section. A tap on the section you are in opens its start page.
    if (tab !== 'settings' && rest.length) lastIn[tab] = location.hash; else delete lastIn[tab];
    document.querySelectorAll('[data-nav]').forEach(a => {
      a.setAttribute('aria-current', String(a.dataset.nav === tab));
      a.setAttribute('href', a.dataset.nav !== tab && lastIn[a.dataset.nav] ? lastIn[a.dataset.nav] : `#/${a.dataset.nav}`);
    });
    current.render(main, rest);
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
    guitar: '<svg class="brand-mark" viewBox="0 0 512 512" aria-hidden="true"><defs><linearGradient id="bm" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#fab387"/><stop offset="1" stop-color="#fe640b"/></linearGradient></defs><rect width="512" height="512" rx="112" fill="url(#bm)"/><g stroke="#11111b" stroke-linecap="round"><path d="M104 132H408" stroke-width="24"/><path d="M108 226H404M108 320H404M108 414H404" stroke-width="8" opacity=".45"/><path d="M116 132V414M172 132V414M228 132V414M284 132V414M340 132V414M396 132V414" stroke-width="9" opacity=".65"/></g><g fill="#11111b"><rect x="138" y="333" width="68" height="68" rx="19"/><circle cx="228" cy="273" r="35"/><rect x="306" y="145" width="68" height="68" rx="19"/></g></svg>',
    bass: '<svg class="brand-mark" viewBox="0 0 512 512" aria-hidden="true"><defs><linearGradient id="bm" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#cba6f7"/><stop offset="1" stop-color="#8839ef"/></linearGradient></defs><rect width="512" height="512" rx="112" fill="url(#bm)"/><g stroke="#11111b" stroke-linecap="round"><path d="M112 132H400" stroke-width="24"/><path d="M116 226H396M116 320H396M116 414H396" stroke-width="8" opacity=".45"/><path d="M130 132V414M214 132V414M298 132V414M382 132V414" stroke-width="12" opacity=".65"/></g><g fill="#11111b"><rect x="94" y="143" width="72" height="72" rx="20"/><circle cx="214" cy="367" r="37"/><rect x="262" y="331" width="72" height="72" rx="20"/></g></svg>',
  };
  function siteMark(which, id) {
    const box = h('span', { class: 'site-mark' });
    box.innerHTML = MARKS[which].replace(/\bbm\b/g, id);
    return box;
  }
  // The other site at the page that is open here. A page that it does not have opens its nearest page or its start page.
  const otherHref = () => otherSite.href + location.hash;
  // The site name in the top bar is a small menu with both sites: this one goes to the Library, the other one to its
  // copy of the open page.
  const brand = document.querySelector('.brand');
  if (brand) {
    const arrow = h('span', { class: 'brand-arrow' });
    arrow.innerHTML = '<svg viewBox="0 0 12 12" aria-hidden="true"><path d="M2.5 4.5 6 8l3.5-3.5" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/></svg>';
    const top = h('summary', { class: 'brand', title: 'Guitar site or bass site' });
    top.append(...brand.childNodes, arrow);
    const here = h('a', { class: 'site-row', href: '#/library', 'aria-current': 'true', onclick: () => { menu.open = false; } }, siteMark(instrument, 'bm-here'), SITES[instrument].name, h('span', { class: 'site-row-on', 'aria-hidden': 'true' }, '✓'));
    const there = h('a', { class: 'site-row', href: otherSite.href }, siteMark(instrument === 'bass' ? 'guitar' : 'bass', 'bm-there'), otherSite.name);
    const menu = h('details', { class: 'brand-menu' }, top, h('div', { class: 'brand-list' }, here, there));
    menu.addEventListener('toggle', () => { if (menu.open) there.href = otherHref(); });
    document.addEventListener('click', e => { if (menu.open && !menu.contains(e.target)) menu.open = false; });
    document.addEventListener('keydown', e => { if (e.key === 'Escape' && menu.open) { menu.open = false; top.focus(); } });
    root.addEventListener('hashchange', () => { menu.open = false; });
    brand.replaceWith(menu);
  }
  GT.siteName = instrument === 'bass' ? 'Bass Trainer' : 'Guitar Trainer';
  // The version of the files in use. It must match VERSION in sw.js, which a new upload changes.
  // The version of the site: major.minor.patch. The first number goes up for a redesign, the middle one for new
  // features, the last one for fixes only. Give VERSION in sw.js the same version when you publish new files.
  // Each version has a release with its notes on GitHub, tagged v and the version.
  GT.version = '4.1.0';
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

  Object.assign(GT, { h, store, settings, saveSettings, applyTheme, applySound, setMuted, instrument, otherSite, otherHref, siteMark, voice, strings, tunings, standard, extraStrings, sixFrets, stringsWord, stringNames, stringNumber, progressId, hearing, tuning, capo, a4, openStrings, rootSlug, rootFromSlug, route, go, render, shelfNav, held, keepPlace, shuffle, pick, segmented, subnav, fadeEdges });
})(window);
