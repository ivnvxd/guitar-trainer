/* Train: the hub page and one runner for every drill.
   A drill is registered with GT.drills.add({ id, track, title, ... }) in the drills-*.js files. */
(function (root) {
  'use strict';
  const GT = root.GT;
  const { h, store, settings } = GT;
  const P = GT.progress, A = GT.audio;

  const TRACKS = [
    { id: 'ear', name: 'Ear', short: 'Ear', intro: `Hear it, name it, find it on the ${GT.instrument}.` },
    { id: 'neck', name: 'Neck', short: 'Neck', intro: GT.instrument === 'bass' ? 'Find notes and chord tones without counting frets.' : 'Find notes, triads and shapes without counting frets.' },
    { id: 'keys', name: 'Keys and progressions', short: 'Keys', intro: 'Recall keys and chord numbers without working them out.' },
    { id: 'rhythm', name: 'Rhythm', short: 'Rhythm', intro: 'Hear a rhythm and name it, tap it in time, and keep the beat without the click.' }
  ];
  // The submenu of Train, as in the Library: Today (the page with the day's goal), the four tracks, and Progress.
  function trainNav(current) {
    const nav = GT.subnav('Train', null, [{ href: '#/train', text: 'Today', current: current === 'today' }, { href: '#/train/routine', text: 'Routine', current: current === 'routine' },
      { href: '#/train/path', text: 'Paths', current: current === 'path' },
      { href: '#/progress', text: 'Progress', current: current === 'progress' }]
      .concat(TRACKS.map(t => ({ href: `#/train/${t.id}`, text: t.short, current: current === t.id }))));
    nav.classList.add('page-subnav');
    for (const tab of nav.querySelectorAll('a')) {
      const id = tab.hash.split('/').pop();
      tab.prepend(icon(id === 'train' ? 'today' : id, 'track-symbol'));
    }
    return nav;
  }
  GT.trainNav = trainNav;
  const list = [];
  // The list has no names of its own, so a link such as #/train/constructor is no drill.
  const byId = Object.create(null);
  // A drill with only: 'guitar' is for the guitar site. The bass site does not have it.
  const drills = { add(def) { if (def.only && def.only !== GT.instrument) return; list.push(def); byId[def.id] = def; }, list, byId };
  const KEYS = ['1', '2', '3', '4', '5', '6', '7', '8', '9', '0', '-', '='];
  // Small line icons, drawn in the current text color.
  const ICONS = {
    today: 'M3 6h18v15H3zM7 3v6m10-6v6M3 11h18M8 16h3',
    routine: 'M2 6l2 2 4-5M11 6h10M2 16l2 2 4-5m3 3h10',
    path: 'M6 4a2.5 2.5 0 1 0 0 5 2.5 2.5 0 1 0 0-5M8.5 6.5H17a3 3 0 0 1 0 6H7a3 3 0 0 0 0 6h8m-2-3 3 3-3 3',
    progress: 'M3 19V5m0 14h18M6 14l5-5 4 3 6-7',
    ear: 'M4 10a8 8 0 1 1 13 6l-2 3a4 4 0 0 1-7-1M8 10a4 4 0 1 1 8 0M8 10q5 0 3 4',
    neck: 'M3 5h18v14H3zM3 12h18M9 5v14m7-14v14',
    keys: 'M12 3a9 9 0 1 0 .1 0M12 3v4m9 5h-4m-5 9v-4m-9-5h4M6 6l2 2m10-2-2 2m2 10-2-2M6 18l2-2',
    rhythm: 'M9 17V6l11-3v11M9 9l11-3M9 17a3.5 2.8 0 1 1-7 0 3.5 2.8 0 1 1 7 0M20 14a3.5 2.8 0 1 1-7 0 3.5 2.8 0 1 1 7 0',
    look: 'M12 7a5 5 0 1 0 .1 0M12 2v2m0 16v2M2 12h2m16 0h2M5 5l1 1m12 12 1 1M5 19l1-1M18 6l1-1',
    sound: 'M3 10v4m4-8v12m5-15v18m5-14v10m4-7v4',
    about: 'M12 3a9 9 0 1 0 .1 0M12 11v6m0-10v.4',
    check: 'M5 12.5l4.5 4.5L19 7.5',
    cross: 'M6.5 6.5l11 11M17.5 6.5l-11 11',
    plus: 'M12 5v14M5 12h14',
    sliders: 'M3 7h9m6 0h3M3 17h3m6 0h9M15 4a3 3 0 1 0 0 6 3 3 0 1 0 0-6M9 14a3 3 0 1 0 0 6 3 3 0 1 0 0-6',
    grid: 'M5 3h3q2 0 2 2v3q0 2-2 2h-3q-2 0-2-2v-3q0-2 2-2ZM5 14h3q2 0 2 2v3q0 2-2 2h-3q-2 0-2-2v-3q0-2 2-2ZM16 3h3q2 0 2 2v3q0 2-2 2h-3q-2 0-2-2v-3q0-2 2-2ZM16 14h3q2 0 2 2v3q0 2-2 2h-3q-2 0-2-2v-3q0-2 2-2Z',
    search: 'M10.5 4a6.5 6.5 0 1 0 0 13 6.5 6.5 0 0 0 0-13zM20 20l-4.6-4.6',
    train: 'M12 2.5a9.5 9.5 0 1 0 0 19 9.5 9.5 0 1 0 0-19M12 7a5 5 0 1 0 0 10 5 5 0 1 0 0-10M12 11.6v.8',
    share: 'M12 15V4M7.5 8.5L12 4l4.5 4.5M5 12.5V19h14v-6.5'
  };
  function icon(name, cls = '') {
    const el = GT.fretboard.el;
    const svg = el('svg', { viewBox: '0 0 24 24', class: 'icon ' + cls, 'aria-hidden': 'true' });
    el('path', { d: ICONS[name] }, svg);
    return svg;
  }

  // Answer tiles in even rows: five tiles are three and two, not four and one.
  // Fewer rows first, then the fewest columns that keep that number of rows.
  function even(box) {
    const n = box.children.length;
    if (!n || !box.clientWidth) return;
    const style = getComputedStyle(box);
    const min = parseFloat(style.getPropertyValue('--min')) || 124, gap = parseFloat(style.columnGap) || 8;
    const fit = Math.max(1, Math.floor((box.clientWidth + gap) / (min + gap)));
    const rows = Math.ceil(n / fit);
    const cols = rows === 1 ? (box.classList.contains('answers') ? Math.min(n, fit) : fit) : Math.ceil(n / rows);
    box.style.setProperty('--cols', cols);
    box.dataset.rows = rows === 1 ? 'one' : 'many';
    // One item left for the last row: a pick list gives it the whole row.
    box.dataset.lone = String(rows > 1 && n % cols === 1);
  }

  // ---------- hub ----------
  // Same-tab navigation only. Never serialize microphones, timers or drill closures.
  const rounds = new Map();
  GT.clearRounds = () => rounds.clear();
  const tuningKey = () => JSON.stringify([GT.instrument, GT.openStrings(), GT.capo()]);
  const signature = (config, tuning = tuningKey()) => JSON.stringify([tuning, Object.entries(config).sort(([a], [b]) => a.localeCompare(b))]);
  function paused(d, config) {
    const saved = rounds.get(d.id);
    if (saved && (saved.day !== P.today() || saved.key !== signature(config))) rounds.delete(d.id);
    return rounds.get(d.id);
  }
  function hub(main) {
    const day = P.day(), goal = settings.goal || 10;
    const minutes = Math.floor(day.ms / 60000);
    const streak = P.streak();
    const last = byId[store.get('lastDrill')] || byId['ear-intervals'];
    const saved = paused(last, loadConfig(last));
    const next = nextUp(last);
    main.append(
      trainNav('today'),
      h('div', { class: 'page-head' }, h('div', null, h('h1', null, 'Train'), h('p', null, 'Short drills you repeat each day. The site asks again what you miss or answer slowly, and adds new material when you are ready.'))),
      h('div', { class: 'today' },
        h('div', { class: 'today-goal' }, h('p', null, h('b', null, `${P.minutesLabel(day.ms)} of ${goal} min`), h('span', null, 'today'), h('a', { class: 'today-progress', href: '#/progress' }, 'Your progress')), goalNeck(minutes, goal)),
        h('div', { class: 'stat' }, h('b', null, day.q), h('span', null, 'answers today')),
        h('div', { class: 'stat' }, h('b', null, streak), h('span', null, streak === 1 ? 'day in a row' : 'days in a row')),
        h('a', { class: 'btn btn-primary btn-big', href: '#/train/' + last.id }, saved ? `Resume ${saved.state.count + 1}${saved.length ? '/' + saved.length : ''} · ${last.title}` : day.q ? `Practice again: ${last.title}` : `Start: ${last.title}`)),
      GT.studio.pathCard(),
      routineCard(),
      // Today shows what to do now. The full lists of drills are on the track pages.
      next.length ? h('section', { class: 'today-section' }, h('h2', null, 'Next up'),
        h('p', { class: 'track-intro' }, 'Picked for today: answers you missed come first, then drills you left for a while, then something new.'),
        h('div', { class: 'drill-list next-list', style: `--n:${next.length}` }, next.map(([d, why]) => drillRow(d, why)))) : null,
      h('section', { class: 'today-section' }, h('h2', null, 'All drills'),
        h('div', { class: 'track-cards' }, TRACKS.map(trackCard))));
  }
  // Up to three drills for today, other than the one the Continue button opens. Two from the drills you started
  // (the most answers missed last time first, then the ones you left longest ago), then a new one from each track.
  function nextUp(skip) {
    const DAY = 86400000;
    const rows = list.filter(d => d !== skip).map(d => {
      const config = loadConfig(d), data = P.stats(statsId(d, config));
      let seen = 0, again = 0, last = 0;
      for (const item of d.pool(config)) {
        const s = data[item]; if (!s) continue;
        seen++; if (s.box === 0) again++; last = Math.max(last, s.last || 0);
      }
      return { d, seen, again, days: last ? Math.floor((Date.now() - last) / DAY) : 0 };
    });
    const started = rows.filter(r => r.seen);
    const old = started.filter(r => r.again).sort((x, y) => y.again - x.again).map(r => [r.d, `Missed last time: ${r.again}`])
      .concat(started.filter(r => !r.again && r.days >= 2).sort((x, y) => y.days - x.days).map(r => [r.d, `Last practiced ${r.days} days ago`]));
    const fresh = TRACKS.map(t => rows.find(r => r.d.track === t.id && !r.seen)).filter(Boolean).map(r => [r.d, 'New']);
    return old.slice(0, 2).concat(fresh, old.slice(2)).slice(0, 3);
  }
  // A card for each track on Today: how many of its drills you started, and how much of it is solid.
  function trackCard(t) {
    const ds = list.filter(d => d.track === t.id);
    let solid = 0, total = 0, started = 0;
    ds.forEach(d => { const c = loadConfig(d), s = P.summary(statsId(d, c), d.pool(c)); solid += s.mastered; total += s.total; if (s.n) started++; });
    return h('a', { class: 'drill-row track-card', href: `#/train/${t.id}` }, h('h3', null, t.name),
      h('div', { class: 'meter' }, h('div', { class: 'meter-bar' }, h('i', { style: `width:${total ? solid / total * 100 : 0}%` }))),
      h('p', null, `${started} of ${ds.length} drills started`));
  }
  // A track on its own page: its drills, as the Library has a page for each topic.
  function trackPage(main, t) {
    main.append(trainNav(t.id),
      h('div', { class: 'page-head' }, h('div', null, h('h1', null, t.name), h('p', null, t.intro))),
      h('div', { class: 'drill-list track-page' }, list.filter(d => d.track === t.id).map(d => drillRow(d))));
  }
  // Today's goal as a short neck: one fret for each minute of the goal, one dot for each minute done.
  function goalNeck(minutes, goal) {
    const W = 44, H = 34, el = GT.fretboard.el;
    const svg = el('svg', { viewBox: `-4 0 ${goal * W + 6} ${H}`, class: 'goal-neck' + (minutes >= goal ? ' is-done' : ''), style: `max-width:${goal * W + 6}px`, role: 'img', 'aria-label': `${Math.min(minutes, goal)} of ${goal} minutes done today` });
    el('rect', { x: 0, y: 2, width: goal * W, height: H - 4, rx: 3, class: 'fb-board' }, svg);
    for (let f = 0; f <= goal; f++) el('line', { x1: f * W, y1: 3, x2: f * W, y2: H - 3, class: f === 0 ? 'fb-nut' : 'fb-fret' }, svg);
    el('line', { x1: 0, y1: H / 2, x2: goal * W, y2: H / 2, class: 'fb-string', 'stroke-width': 2 }, svg);
    for (let m = 0; m < Math.min(minutes, goal); m++) el('circle', { cx: m * W + W / 2, cy: H / 2, r: 9, class: 'goal-dot' }, svg);
    return svg;
  }
  // why: the reason Next up picked the drill.
  function drillRow(d, why) {
    const config = loadConfig(d);
    const s = P.summary(statsId(d, config), d.pool(config));
    return h('a', { class: 'drill-row', href: '#/train/' + d.id },
      h('h3', null, d.title), why ? h('p', { class: 'drill-why' }, why) : null, h('p', null, d.blurb),
      s.n ? h('div', { class: 'meter' }, h('div', { class: 'meter-bar' }, h('i', { style: `width:${s.mastered / s.total * 100}%` })),
        `${Math.round(s.accuracy * 100)}% right, ${s.mastered} of ${s.total} solid`) : null);
  }

  // ---------- configuration ----------
  // A drill with stages keeps the items you practice in config.set, and the automatic mode adds to it.
  // Before, that mode counted stages in 'stage.<id>'. The count becomes the set once, so nothing you unlocked is lost.
  // The start values of a drill. A drill that asks about strings gives them as a function, for the strings in use.
  const defaultsOf = d => typeof d.defaults === 'function' ? d.defaults() : d.defaults;
  // The groups of a drill, in the order they join. A drill can give a function of its options, for example other
  // groups for each time signature.
  const stagesOf = P.stagesOf;
  function loadConfig(d) {
    const saved = store.get('config.' + GT.progressId(d.id), {});
    const config = Object.assign({ length: 20 }, defaultsOf(d), saved);
    if (d.stages && !saved.grows) {
      const stage = store.get('stage.' + GT.progressId(d.id), 0);
      if (config.auto) config.set = stagesOf(d, config).slice(0, stage + 1).flat();
      config.grows = true;
      if (stage || Object.keys(saved).length) saveConfig(d, config);
    }
    // The two switches of a drill, decided once. A drill you did not start begins small (its start values) and
    // grows: "more" and "harder" are on. A drill you started keeps your options, and the new switches are off:
    // its "harder", and its "more" where the drill had no automatic mode before.
    if (config.grow === undefined) {
      const base = 'stats.' + GT.progressId(d.id);
      const started = Object.keys(saved).length > 0 || store.keys().some(k => k === base || k.startsWith(base + ':'));
      if (started) Object.assign(config, { harder: false }, d.stages && config.auto !== undefined ? {} : { auto: false });
      else Object.assign(config, d.start ? d.start() : {}, { auto: true, harder: true });
      Object.assign(config, { grow: 1, skip: [] });
      saveConfig(d, config);
    }
    return config;
  }
  function saveConfig(d, config) { store.set('config.' + GT.progressId(d.id), config); }
  // The neck drills keep their data for each string count: GT.progressId puts the count into the name.
  // A drill can keep its data apart for a choice in its options, or for the tuning: statsKey names it. An empty
  // name is the plain data of the drill.
  const statsId = (d, config) => { const key = d.statsKey ? d.statsKey(config) : ''; return GT.progressId(key ? `${d.id}:${key}` : d.id); };

  const GROW_HELP = 'Options has the switches for what the site adds by itself. With a switch on, the next step comes when about 85 percent of your recent answers are right. The line under the switches names the next step and how far it is. "Add now" takes the step at once, and "Skip" leaves it out. The first questions of a visit are the items that you missed last time, and "Skip" on that line gives the normal mix.';

  // ---------- runner ----------
  function run(main, d) {
    A.setCalm(d.track === 'ear');
    const config = loadConfig(d), tuning = tuningKey();
    // only: the items of a review round, after "Practice the missed ones". length: its number of questions.
    // first: the items you missed at your last visit, asked before the normal mix. repair: how many they were.
    const session = { count: 0, correct: 0, streak: 0, times: [], missed: {}, requeue: [], first: [], repair: 0, last: null, q: null, answered: false, started: 0, done: false, only: null, length: 0, backTo: null };
    let advanceTimer = null;
    let pending = null, question = null;
    const standalone = going.at < 0 && drills.ask?.drill !== d.id;
    // Capture scores and the item, not partially played audio or half-entered taps.
    function pause() {
      if (!standalone || session.only || !question || session.done || timed()) return;
      if (sessionLength() && session.count >= sessionLength()) return finish();
      const state = {};
      for (const k of ['count','correct','streak','times','missed','requeue','first','repair','fromRepair','last','rootMidi','keyPc']) state[k] = session[k];
      rounds.set(d.id, { day: P.today(), key: signature(config, tuning), length: sessionLength(), state,
        pending: session.answered ? null : { ...question, ...(session.q.assisted ? { assisted: true } : {}) } });
      store.set('lastDrill', d.id);
    }
    // The values of the answer buttons, in their order: a number stays a number and a text stays a text.
    let tileValues = [];
    // A question that is too tall for the screen has its Next button under the screen. The page does not move for
    // it. A small bar above the main menu shows the result and Next while the button of the result is out of view.
    let dock = null, dockWatch = null;
    const hideDock = () => { if (dockWatch) dockWatch.disconnect(); if (dock) dock.remove(); dock = dockWatch = null; };
    // covered: the height at the bottom of the screen that the main menu takes.
    function showDock(correct, verdict, answer, stay, covered) {
      hideDock();
      const real = feedback.querySelector('.btn-primary');
      // The result has the same words and the same button for a screen reader and the keyboard.
      dock = h('div', { class: 'play-bar result-dock ' + (correct ? 'ok' : 'bad'), 'aria-hidden': 'true', onpointerdown: e => { if (!e.target.closest('.btn-primary')) stay(); } },
        h('span', { class: 'result-icon' }, icon(correct ? 'check' : 'cross')),
        h('span', { class: 'result-dock-say' }, h('span', { class: 'result-verdict' }, verdict), answer ? h('b', null, answer) : null),
        h('button', { type: 'button', class: 'btn btn-primary', tabindex: '-1', onclick: next }, 'Next'));
      document.body.append(dock);
      if (!root.IntersectionObserver) return;
      // The bar goes when you scroll to the button of the result, and comes back when the button leaves the screen.
      const bar = dock;
      dockWatch = new IntersectionObserver(([e]) => { bar.hidden = e.intersectionRatio > 0.9; }, { rootMargin: `0px 0px -${Math.round(covered)}px 0px`, threshold: [0, 0.9, 1] });
      dockWatch.observe(real);
    }
    // A round of one minute: as many right answers as you can. The minute starts with your first answer, so the
    // time to start the sound does not count. Timer callbacks can be delayed, especially in the background, so
    // every path that could advance or score also checks the same absolute deadline.
    let ends = 0, clock = null, deadline = null;
    function stopClock() { clearInterval(clock); clearTimeout(deadline); }
    function expire(now = performance.now()) {
      if (!session.done && ends && now >= ends) finish();
      return session.done;
    }
    function startClock(now) {
      ends = now + 60000;
      deadline = setTimeout(expire, 60000);
      clock = setInterval(() => { if (!expire()) updateStats(); }, 250);
    }
    const timed = () => config.length === 'min' && !session.only;
    const secondsLeft = () => Math.max(0, Math.ceil((ends - performance.now()) / 1000));
    const glide = (top, by) => root[by ? 'scrollBy' : 'scrollTo']({ top, behavior: root.matchMedia && root.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
    // Bring the top of a box back on the screen, for example the question after the result moved the page down.
    const showTop = box => { const top = box.getBoundingClientRect().top; if (top < 0) glide(top - 8, true); };
    // The drill owns time on this route. Count the union of active drill, routine and sound, not separate totals.
    // The drill itself counts feedback and unanswered prompts only while visible and within a minute of activity.
    const PRACTICE_TICK = 1000;
    let mark = document.hidden ? null : performance.now(), idleAt = 0;
    function spent(now = performance.now()) {
      if (mark === null) return;
      const drillMs = session.q && !session.done ? Math.min(now, idleAt, ends || Infinity) - mark : 0;
      const routineMs = going.at >= 0 ? Math.min(now, going.ends) - mark : 0;
      const soundMs = A.metronomeRunning || A.loopRunning || A.droneRoot != null || A.rhythmRunning ? Math.min(now - mark, PRACTICE_TICK) : 0;
      P.logTime(Math.max(drillMs, routineMs, soundMs));
      mark = now;
    }
    function activity(now = performance.now()) { spent(now); idleAt = now + 60000; }
    const visibility = () => {
      const now = performance.now();
      if (document.hidden) { spent(now); mark = null; }
      else { mark = now; idleAt = now + 60000; }
      expire(now);
    };
    document.addEventListener('visibilitychange', visibility);
    const practiceTick = setInterval(() => { expire(); spent(); }, PRACTICE_TICK);

    const meter = h('div', { class: 'round-meter', 'aria-hidden': 'true' }, h('i'));
    const statLine = h('div', { class: 'drill-stats', 'aria-live': 'off' });
    // The options open on request and start closed on every drill, so the question and its answers fit one screen.
    const optionsOpen = false;
    const settingsPanel = h('div', { class: 'settings-panel', id: 'drill-options', hidden: !optionsOpen });
    // The panel slides open and shut in a sixth of a second, so the question under it moves and does not jump.
    // after: runs when the panel has its final state.
    let sliding = null;
    const showOptions = (open, after) => {
      if (sliding) sliding.cancel();
      settingsBtn.setAttribute('aria-expanded', String(open));
      settingsPanel.hidden = false;
      if (open) settingsPanel.querySelectorAll('.pickset').forEach(even);
      const end = () => { sliding = null; settingsPanel.style.overflow = ''; settingsPanel.hidden = !open; if (after) after(); };
      if (!settingsPanel.animate || (root.matchMedia && root.matchMedia('(prefers-reduced-motion: reduce)').matches)) return end();
      const cs = getComputedStyle(settingsPanel);
      const shut = { height: '0px', paddingTop: '0px', paddingBottom: '0px', marginBottom: '0px', opacity: 0 };
      const full = { height: settingsPanel.offsetHeight + 'px', paddingTop: cs.paddingTop, paddingBottom: cs.paddingBottom, marginBottom: cs.marginBottom, opacity: 1 };
      settingsPanel.style.overflow = 'hidden';
      sliding = settingsPanel.animate(open ? [shut, full] : [full, shut], { duration: 170, easing: 'ease-out' });
      sliding.onfinish = end;
    };
    const settingsBtn = h('button', { type: 'button', class: 'btn', 'aria-expanded': String(optionsOpen), 'aria-controls': 'drill-options',
      onclick: () => showOptions(settingsBtn.getAttribute('aria-expanded') !== 'true') }, icon('sliders'), 'Options');
    // Done, at the end of the options: close them and show the question. The page moves only when the top of the
    // question card is above the screen.
    const closeOptions = () => {
      showOptions(false, () => showTop(promptBox));
      settingsBtn.focus({ preventScroll: true });
    };
    const title = h('h2', { id: 'q-title' });
    const sub = h('p', { class: 'sub' });
    // The start of a visit: the line that says the first questions are your last misses, with a way out.
    const repairLine = h('p', { class: 'repair-line', hidden: true });
    const skipRepair = () => { const open = session.fromRepair && !session.answered; session.first = []; session.repair = 0; session.fromRepair = false; repairLine.hidden = true; if (open) next(); };
    const promptActions = h('div', { class: 'prompt-actions' });
    const board = h('div', { class: 'prompt-board' });
    const answers = h('div', { class: 'answers', role: 'group', 'aria-labelledby': 'q-title' });
    const feedback = h('div', { class: 'feedback', role: 'status', 'aria-live': 'polite' });
    const stage = h('div');
    const timer = h('div', { class: 'timer', hidden: true }, h('i'));
    const keysLine = h('p', { class: 'small muted drill-keys', style: 'margin-top:14px' });
    const listening = d.track === 'ear' && !!d.play;
    let cancelSound = null;
    const stopWaiting = () => { if (cancelSound) cancelSound(); cancelSound = null; };
    const audioReady = () => !listening || (session.heard && A.volume > 0);
    function drawListening() {
      if (!listening || session.done || session.answered) return;
      const locked = !audioReady();
      for (const b of promptBox.querySelectorAll('.answer')) b.disabled = locked;
      if (!locked) feedback.replaceChildren(h('p', { class: 'muted' }, d.hint || 'Choose an answer.'));
      else if (cancelSound) feedback.replaceChildren(h('p', { class: 'muted' }, 'Starting the question sound…'));
      else if (A.muted) feedback.replaceChildren(h('button', { type: 'button', class: 'btn btn-primary btn-big start-sound', onclick: () => { GT.setMuted(false); ui.play(); } }, 'The sound is off. Turn it on'));
      else if (A.volume <= 0) feedback.replaceChildren(h('p', { class: 'muted' }, 'Raise the sound volume to hear this question.'));
      else feedback.replaceChildren(h('button', { type: 'button', class: 'btn btn-primary btn-big start-sound', onclick: () => ui.play() }, '▶ Play the question', h('span', { class: 'kbd' }, 'Space')));
    }
    function outputChanged() {
      if (!listening || session.done || session.answered) return;
      if (!(A.volume > 0) && cancelSound) { stopWaiting(); A.silence(); }
      drawListening();
    }

    const ui = {
      config, session, board, answers,
      // A choice on the question itself, such as taps or the instrument: the same as a change in Options.
      set(patch) { Object.assign(config, patch); saveConfig(d, config); buildSettings(); restart(); },
      title: t => { title.textContent = t; },
      sub: t => { sub.textContent = t || ''; },
      actions(buttons) {
        promptActions.replaceChildren(...buttons.map(([label, fn, key]) => h('button', { type: 'button', class: 'btn' + (label.startsWith('▶') ? '' : ''), onclick: fn }, label, key ? h('span', { class: 'kbd' }, key) : null)));
      },
      // Answer buttons: [{ value, main, sub }]
      choices(items) {
        answers.hidden = false;
        tileValues = items.map(c => c.value);
        answers.dataset.caption = String(items.some(c => !!c.sub));
        answers.dataset.long = String(items.some(c => String(c.main).length > 3));
        answers.replaceChildren(...items.map((c, i) => h('button', { type: 'button', class: 'answer', dataset: { value: String(c.value) }, onclick: () => submit(c.value) },
          h('b', null, c.main), c.sub ? h('span', null, c.sub) : null, KEYS[i] ? h('span', { class: 'kbd', 'aria-hidden': 'true' }, KEYS[i]) : null)));
        even(answers);
      },
      even,
      noChoices() { answers.hidden = true; tileValues = []; answers.replaceChildren(); },
      canAnswer: () => !expire() && !session.answered && audioReady(),
      submit: v => submit(v),
      // An alternative rendition of the same question can unlock it too; a hint or demonstration cannot.
      play(rendition) {
        if (!d.play || !session.q || expire()) return;
        const q = session.q, play = () => (rendition ? rendition() : d.play(q, 'replay'));
        activity();
        if (session.answered) return play();
        if (!listening) {
          if (d.autoPlay !== false && A.muted) {
            feedback.replaceChildren(h('button', { type: 'button', class: 'btn btn-primary btn-big start-sound', onclick: () => { GT.setMuted(false); ui.play(); } }, 'The sound is off. Turn it on'));
            return;
          }
          const delay = play() || 0;
          if (!session.heard) { session.heard = true; ui.startClock(delay); }
          if (feedback.querySelector('.start-sound')) feedback.replaceChildren(h('p', { class: 'muted' }, d.hint || 'Choose an answer.'));
          return delay;
        }
        if (!(A.volume > 0)) { drawListening(); return; }
        stopWaiting();
        A.silence();
        cancelSound = A.playQuestion(play, delay => {
          cancelSound = null;
          if (q !== session.q || expire() || session.answered || !(A.volume > 0)) return;
          if (!session.heard) { session.heard = true; ui.startClock(delay); }
          drawListening();
        }, () => { cancelSound = null; drawListening(); });
        drawListening();
      },
      startClock(delaySeconds = 0) { session.started = performance.now() + delaySeconds * 1000; },
      neck(markers, opts = {}) {
        const box = h('div', { class: 'neck' });
        GT.fretboard.render(box, Object.assign({ from: 0, to: 12, tuning: GT.openStrings(), capo: GT.capo(), markers, leftHanded: settings.leftHanded, orientation: settings.orientation, compact: true, turn: true }, opts));
        return box;
      },
      rebuild: () => restart(),
      // A phone held sideways is wide but low: it gets the short neck too, beside the answers.
      narrow: () => root.innerWidth < 600 || GT.fretboard.sideways()
    };

    function updateStats() {
      const acc = session.count ? Math.round(session.correct / session.count * 100) : 0;
      const med = P.median(session.times);
      const length = sessionLength();
      meter.hidden = !length;
      meter.firstChild.style.width = `${length ? Math.min(100, 100 * (session.count + (session.answered ? 0 : 1)) / length) : 0}%`;
      statLine.replaceChildren(
        timed() ? h('span', { class: ends && !secondsLeft() ? 'is-hot' : '' }, h('b', null, ends ? `${secondsLeft()} s` : '60 s'), 'left')
          : h('span', null, h('b', null, length ? `${Math.min(session.count + (session.answered ? 0 : 1), length)} / ${length}` : session.count + 1), 'question'),
        h('span', null, h('b', null, session.count ? acc + '%' : '–'), 'right'),
        h('span', null, h('b', null, med ? (med / 1000).toFixed(1) + ' s' : '–'), h('small', { class: 'stat-long' }, 'typical '), 'time'),
        h('span', { class: session.streak >= 3 ? 'is-hot' : '' }, h('b', null, session.streak), 'in a row'));
    }
    function pool() { const all = d.pool(config); return session.only ? all.filter(item => session.only.includes(item)) : all; }
    const sessionLength = () => session.only ? session.length : timed() ? 0 : config.length || 0;
    function nextItem() {
      session.fromRepair = false;
      while (session.first.length) { const item = session.first.shift(); if (pool().includes(item)) { session.fromRepair = true; return item; } }
      const due = session.requeue.findIndex(r => r.at <= session.count);
      if (due >= 0) { const [r] = session.requeue.splice(due, 1); if (pool().includes(r.item)) return r.item; }
      const id = statsId(d, config), item = P.choose(id, pool(), session.last);
      // An item of a pair that you mix up: the other one comes right after it, most of the time.
      const mate = item === null ? null : P.partner(id, item, pool());
      if (mate !== null && !session.requeue.some(r => r.item === mate) && Math.random() < 0.7) session.requeue.push({ item: mate, at: session.count + 1 + Math.floor(Math.random() * 2) });
      return item;
    }
    function next() {
      if (expire()) return;
      activity();
      clearTimeout(advanceTimer);
      stopWaiting();
      hideDock();
      A.silence();
      if (sessionLength() && session.count >= sessionLength()) return finish();
      const restored = pending && pool().includes(pending.item) ? pending : null;
      pending = null;
      const item = restored ? restored.item : nextItem();
      if (item === null) { stage.replaceChildren(h('p', null, 'Choose at least one item in Options.')); return; }
      session.q = restored || Object.assign(d.make(item, config, session), { item });
      // Keep only the generated data, before render adds DOM, callbacks or a partially entered answer.
      question = standalone && !session.only && !timed() ? structuredClone(session.q) : null;
      repairLine.hidden = !session.fromRepair;
      if (session.fromRepair) repairLine.replaceChildren(`First: ${session.repair} ${session.repair === 1 ? 'item' : 'items'} that you missed last time`, h('button', { type: 'button', class: 'btn btn-text', onclick: skipRepair }, 'Skip'));
      session.answered = false;
      session.heard = !listening && d.autoPlay === false;
      session.last = item;
      feedback.className = 'feedback';
      feedback.onpointerdown = null;
      session.stay = null;
      feedback.replaceChildren(h('p', { class: 'muted' }, d.hint || 'Choose an answer.'));
      board.replaceChildren();
      sub.textContent = '';
      ui.startClock(0);
      d.render(session.q, ui);
      for (const part of [title, sub, board, answers]) { part.classList.remove('q-new'); void part.offsetWidth; part.classList.add('q-new'); }
      updateStats();
      drawKeys();
      // You scrolled down to read the result, or the page moved down to it (a choice in Settings). The next
      // question brings the page back to where you answered.
      if (session.backTo !== null && root.scrollY > session.backTo + 4) glide(session.backTo);
      session.backTo = null;
      drawListening();
      if (d.autoPlay !== false && d.play) ui.play();
    }
    function submit(value) {
      const now = performance.now();
      if (expire(now) || session.answered || !session.q || !audioReady()) return;
      if (timed() && !ends) startClock(now);
      stopWaiting();
      session.answered = true;
      // The key that gave this answer (Enter or Space on a fret) must not also go on to the next question.
      session.justAnswered = true;
      setTimeout(() => { session.justAnswered = false; }, 0);
      activity(now);
      const q = session.q;
      const correct = d.check(q, value);
      if (GT.settings.haptics === true && navigator.vibrate && !matchMedia('(prefers-reduced-motion: reduce)').matches) {
        try { navigator.vibrate(correct ? 12 : [14, 45, 14]); } catch { /* Optional device feedback. */ }
      }
      const fast = typeof d.fastMs === 'function' ? d.fastMs(config) : d.fastMs || 4000;
      // After help such as Hear all, a right answer still counts, but as slow: it is not learned yet.
      const ms = Math.max(0, now - session.started, q.assisted ? fast * 2 : 0);
      const id = statsId(d, config);
      // The item that the wrong answer stands for, when the drill can name it and it is in the set.
      const other = !correct && d.confused ? d.confused(q, value, config) : null;
      const chosen = other === null || other === undefined ? null : pool().find(p => String(p) === String(other) && p !== q.item);
      const kept = P.record(id, q.item, correct, ms, fast, chosen);
      session.count++;
      if (correct) { session.correct++; session.streak++; if (!q.assisted) session.times.push(ms); }
      else {
        session.streak = 0;
        session.missed[q.item] = (session.missed[q.item] || 0) + 1;
        session.requeue.push({ item: q.item, at: session.count + 3 + Math.floor(Math.random() * 3) });
      }
      // Mark the answer buttons: a check on the right one, a cross on a wrong choice.
      answers.querySelectorAll('.answer').forEach((b, i) => {
        b.disabled = true;
        if (d.check(q, tileValues[i])) { b.classList.add('is-correct'); b.append(icon('check', 'answer-mark')); }
        else if (b.dataset.value === String(value)) { b.classList.add('is-wrong'); b.append(icon('cross', 'answer-mark')); }
      });
      // A fault in the result of one drill must not take the Next button away: the result then shows without its text.
      let fb = {};
      try { fb = d.feedback(q, value, correct, ui) || {}; } catch (e) { console.error(e); }
      // A mixed-up item, such as the interval you chose instead, comes back sooner too.
      if (chosen !== undefined && chosen !== null) session.requeue.push({ item: chosen, at: session.count + 2 + Math.floor(Math.random() * 3) });
      const nameOf = item => d.itemName ? d.itemName(item, config) : item;
      const mixLine = chosen !== undefined && chosen !== null && P.mixedUp(kept, chosen) ? `You often choose ${nameOf(chosen)} when the answer is ${nameOf(q.item)}. The two come together for a while.` : null;
      let unlocked = null;
      // The next step of the drill comes after a right answer, not after a miss.
      if (correct) unlocked = maybeGrow();
      // Go on by itself after a right answer, once the feedback sound has finished. A picture gets more time.
      const wait = Math.max(d.advanceMs || 1100, (fb.hold || 0) * 1000 + 400, fb.visual ? 2600 : 0);
      const auto = correct && settings.autoAdvance !== false && d.autoAdvance !== false && !unlocked;
      const timerBar = auto ? h('div', { class: 'result-timer', 'aria-hidden': 'true' }, h('i', { style: `animation-duration:${wait}ms` })) : null;
      // Any touch inside the result box stops the countdown, so you can replay and look.
      const stay = () => { clearTimeout(advanceTimer); if (timerBar) timerBar.remove(); };
      const verdict = correct ? (q.assisted ? 'Right, with help' : ms > fast ? 'Right, but slow' : 'Right') : 'Not quite';
      feedback.className = 'feedback result ' + (correct ? 'ok' : 'bad');
      feedback.onpointerdown = e => { if (!e.target.closest('.btn-primary')) stay(); };
      feedback.replaceChildren(...[
        h('div', { class: 'result-head' },
          h('span', { class: 'result-icon' }, icon(correct ? 'check' : 'cross')),
          h('div', { class: 'result-say' },
            h('span', { class: 'result-verdict' }, verdict),
            fb.title ? h('b', { class: 'result-answer' }, fb.title) : null,
            fb.sub ? h('span', { class: 'result-sub' }, fb.sub) : null)),
        // The buttons come right after the result, close to the answer buttons: they are on the screen without a
        // move of the page. The text and the picture are under them.
        h('div', { class: 'actions' }, (fb.actions || []).map(([label, fn]) => h('button', { type: 'button', class: 'btn', onclick: () => { stay(); fn(); } }, label)),
          h('button', { type: 'button', class: 'btn btn-primary', onclick: next }, 'Next', h('span', { class: 'kbd' }, 'Space'))),
        fb.text ? h('p', { class: 'result-text' }, fb.text) : null,
        mixLine ? h('p', { class: 'result-text result-mix' }, mixLine) : null,
        unlocked ? h('p', { class: 'result-new' }, icon('plus'), unlocked) : null,
        fb.visual ? h('div', { class: 'result-visual' }, fb.visual) : null,
        timerBar].filter(Boolean));
      session.stay = stay;
      updateStats();
      session.backTo = root.scrollY;
      // The page stays where it is, unless Settings says that it moves to the answer. Then: on a phone the
      // feedback can sit below a tall neck or under the tab bar, and the page brings it into view.
      const bar = document.querySelector('.topbar nav');
      const covered = bar && getComputedStyle(bar).position === 'fixed' ? bar.offsetHeight : 0;
      if (settings.answerMove === true && feedback.getBoundingClientRect().bottom > root.innerHeight - covered) {
        // The page keeps this height at the next question: without it the page would get shorter at once and
        // jump, in place of the calm move back up.
        promptBox.style.minHeight = Math.max(parseFloat(promptBox.style.minHeight) || 0, promptBox.offsetHeight) + 'px';
        const still = root.matchMedia && root.matchMedia('(prefers-reduced-motion: reduce)').matches;
        feedback.scrollIntoView({ block: 'nearest', behavior: still ? 'auto' : 'smooth' });
      } else if (settings.answerMove !== true) {
        // Stays: when the Next button is off the screen, the page moves by the least that shows it, and it does
        // not go back. So it moves at the first answer of a tall drill, and then no more. The question stays on
        // the screen: the page never moves its top out.
        const low = feedback.querySelector('.actions').getBoundingClientRect().bottom + 12 - (root.innerHeight - covered);
        // How far the page can move before the top of the question leaves the screen.
        const room = promptBox.getBoundingClientRect().top - 8;
        if (low > 0 && low <= room) {
          // A little more than needed, so a result of two lines at a later question fits too.
          const by = Math.min(low + 24, room);
          promptBox.style.minHeight = Math.max(parseFloat(promptBox.style.minHeight) || 0, promptBox.offsetHeight) + 'px';
          session.backTo = root.scrollY + by;
          glide(by, true);
        }
        // The question and its result are too tall for the screen: the page stays, and a bar shows Next.
        else if (low > 0) showDock(correct, verdict, fb.title, stay, covered);
      }
      if (auto) advanceTimer = setTimeout(next, wait);
      else feedback.querySelector('.btn-primary').focus({ preventScroll: true });
    }
    // The key hints name only the keys that work in this drill and mode.
    function drawKeys() {
      const kbd = k => h('span', { class: 'kbd' }, k);
      keysLine.replaceChildren('Keys: ', ...((!answers.hidden || d.onKey) ? [kbd('1'), '–', kbd('9'), ' answer, '] : []),
        kbd('Space'), d.play ? ' replay or next' : ' next', ...(d.play ? [', ', kbd('R'), ' replay'] : []), '.');
    }
    // A step of the drill: its options change, and the result names what is new.
    function take(step) {
      Object.assign(config, step.patch);
      saveConfig(d, config);
      buildSettings();
      return step.text || `New: ${step.name}.`;
    }
    // When what you practice is solid, the drill takes its next step, whatever options you started with.
    function maybeGrow() {
      const step = P.nextStep(d, config);
      return step && P.ready(statsId(d, config), d.pool(config)) ? take(step) : null;
    }
    // The next step and how far it is, in words. Null when the drill has no step that is on.
    function nextLine() {
      const step = P.nextStep(d, config);
      if (!step) return null;
      const t = P.toward(statsId(d, config), d.pool(config)), nameOf = item => d.itemName ? d.itemName(item, config) : item;
      const answers = n => `${n} more ${n === 1 ? 'answer' : 'answers'}`;
      const hold = t.pct >= 100 ? 'It comes with your next right answer.'
        : t.short === 1 ? `${nameOf(t.item)} needs ${answers(t.more)}.`
          : t.short ? `${t.short} items need more answers.`
            : `${Math.round(t.share * 100)} percent of your last answers are right. The step comes at ${Math.round(t.threshold * 100)}.`;
      return { step, pct: t.pct, text: `Next: ${step.name}.`, far: `${t.pct} percent of the way. ${hold}` };
    }
    // The switches of the two kinds of step, and the line for the next step with "Add now" and "Skip".
    function growRows() {
      const kinds = P.kindsOf(d, config);
      if (!kinds.length) return null;
      const flip = (key, on) => { Object.assign(config, { [key]: on }, on ? { skip: [] } : {}); saveConfig(d, config); buildSettings(); };
      const line = nextLine();
      return h('div', { class: 'opts grow' },
        kinds.includes('more') ? h('label', { class: 'row', style: 'gap:8px' }, h('input', { type: 'checkbox', checked: !!config.auto, onchange: e => flip('auto', e.target.checked) }), `Add ${d.noun || 'more'} for me as I improve`) : null,
        kinds.includes('harder') ? h('label', { class: 'row', style: 'gap:8px' }, h('input', { type: 'checkbox', checked: !!config.harder, onchange: e => flip('harder', e.target.checked) }), 'Make it harder for me as I improve') : null,
        line ? h('div', { class: 'grow-next' },
          h('p', null, h('b', null, line.text), h('span', { class: 'small muted' }, line.far)),
          h('div', { class: 'row' },
            h('button', { type: 'button', class: 'btn', onclick: () => { take(line.step); restart(); } }, 'Add now'),
            h('button', { type: 'button', class: 'btn btn-text', onclick: () => { config.skip = (config.skip || []).concat(line.step.id); saveConfig(d, config); buildSettings(); } }, 'Skip')))
          : h('p', { class: 'small muted' }, (kinds.includes('more') && config.auto) || (kinds.includes('harder') && config.harder) ? 'This drill has no step left to add.' : 'Your options change only when you change them.'));
    }
    function finish() {
      if (session.done) return;
      spent();
      session.done = true;
      stopClock();
      stopWaiting();
      clearTimeout(advanceTimer);
      hideDock();
      A.silence();
      if (d.stop) d.stop();
      const acc = session.count ? Math.round(session.correct / session.count * 100) : 0;
      // The best round of one minute, for this drill with these options.
      const minute = !!ends, bestKey = 'minute.' + statsId(d, config), was = minute ? store.get(bestKey, 0) : 0;
      if (minute && session.correct > was) store.set(bestKey, session.correct);
      const missed = Object.entries(session.missed).sort((a, b) => b[1] - a[1]);
      const recap = GT.studio.recap(d, config, session, !!minute);
      const upNext = nextLine();
      stage.replaceChildren(h('div', { class: 'prompt done-panel' },
        h('h2', null, minute ? `${session.correct} right in one minute` : acc >= 85 ? 'Good session' : 'Session done'),
        recap,
        minute ? h('p', { class: 'result-new' }, session.correct > was ? (was ? `A new best. Before, it was ${was}.` : 'That is your first number for this drill.') : `Your best is ${was}.`) : null,
        h('p', { class: 'muted' }, acc >= 85 ? 'Most answers were right. Slow answers still come back more often.' : 'The items you missed come back more often next time.'),
        upNext && !session.only ? h('p', { class: 'grow-line' }, h('b', null, upNext.text), ' ', upNext.far) : null,
        h('div', { class: 'stats-row' },
          h('div', null, h('b', null, `${acc}%`), h('span', null, 'right')),
          h('div', null, h('b', null, session.count), h('span', null, 'answers')),
          h('div', null, h('b', null, P.median(session.times) ? (P.median(session.times) / 1000).toFixed(1) + ' s' : '–'), h('span', null, 'typical time'))),
        missed.length ? h('div', null, h('p', { class: 'small muted' }, 'Missed'), h('div', { class: 'missed' }, missed.map(([item, n]) => h('span', { class: 'chip' }, d.itemName ? d.itemName(item, config) : item, n > 1 ? h('small', null, '×' + n) : null))),
          d.missedVisual ? h('div', { class: 'result-visual missed-visual' }, d.missedVisual(missed.map(([item]) => item), ui)) : null) : null,
        h('div', { class: 'row done-actions' },
          missed.length ? h('button', { type: 'button', class: 'btn btn-primary btn-big', onclick: () => review(missed.map(([item]) => item)) }, 'Practice the missed ones') : null,
          h('button', { type: 'button', class: 'btn btn-big' + (missed.length ? '' : ' btn-primary'), onclick: restart }, missed.length ? 'New session' : 'Practice again'),
          h('a', { class: 'btn btn-big', href: `#/train/${d.track}` }, `Back to ${(TRACKS.find(t => t.id === d.track) || { short: 'Train' }).short}`))));
      updateStats();
      stage.querySelector('.btn-primary').focus({ preventScroll: true });
      showTop(stage);
    }
    function begin(only, length) {
      expire();
      spent();
      clearTimeout(advanceTimer);
      Object.assign(session, { count: 0, correct: 0, streak: 0, times: [], missed: {}, requeue: [], first: [], repair: 0, last: null, q: null, answered: false, done: false, only, length, backTo: null });
      promptBox.style.minHeight = '';
      stage.replaceChildren(promptBox);
      stopClock();
      ends = 0;
      next();
      showTop(promptBox);
    }
    // A new session with the options of the drill. A change of the options comes here too, so a review round ends.
    function restart() { begin(null, 0); }
    // A short round on the items you missed. A few other items join a very small set, so the answer is not known in advance.
    function review(items) {
      const others = GT.shuffle(d.pool(config).filter(item => !items.includes(item)));
      const only = items.concat(others.slice(0, Math.max(0, 4 - items.length)));
      begin(only, Math.min(20, Math.max(6, only.length * 2)));
    }
    function onKey(e) {
      if (session.justAnswered || e.metaKey || e.ctrlKey || e.altKey) return;
      const tag = (document.activeElement && document.activeElement.tagName) || '';
      if (['INPUT', 'SELECT', 'TEXTAREA'].includes(tag) || settingsPanel.contains(document.activeElement)) return;
      if (expire()) return;
      // Space and Enter on a link or a fold do what they do there. So do they on a button you reached with the keyboard.
      // A button you clicked keeps the focus too, and then Space still replays or goes on, and the other keys work.
      const el = document.activeElement;
      if ((e.key === ' ' || e.key === 'Enter') && el && el.closest && (el.closest('a, summary') || (tag === 'BUTTON' && el.matches(':focus-visible')))) return;
      if (e.key === ' ' || e.key === 'Enter') {
        if (tag === 'BUTTON' && e.key === 'Enter') return;
        e.preventDefault();
        if (session.answered) next(); else ui.play();
      } else if (e.key === 'r' || e.key === 'R') { if (session.stay) session.stay(); ui.play(); }
      else {
        const i = KEYS.indexOf(e.key);
        if (!audioReady() && (i >= 0 || e.key === 'Backspace')) { e.preventDefault(); return; }
        const btn = i >= 0 ? answers.querySelectorAll('.answer')[i] : null;
        if (btn && !btn.disabled) { e.preventDefault(); btn.click(); }
        else if (d.onKey) d.onKey(e, session.q, ui);
      }
    }

    // Options panel. Changing an option starts a new session.
    function buildSettings() {
      settingsPanel.replaceChildren(
        h('button', { type: 'button', class: 'btn', onclick: () => { showOptions(false); restart(); } }, 'Start over'),
        d.options ? d.options(config, patch => { Object.assign(config, patch); saveConfig(d, config); buildSettings(); restart(); }) : null,
        growRows(),
        h('div', { class: 'opts' },
          h('div', { class: 'field' }, h('span', null, 'Session length'), GT.segmented('Session length', [[10, '10'], [20, '20'], [40, '40'], ['min', '1 minute'], [0, 'No end']], config.length, v => { const clockChange = (v === 'min') !== (config.length === 'min'); config.length = v; saveConfig(d, config); buildSettings(); if (clockChange) restart(); else updateStats(); })),
          config.length === 'min' ? h('p', { class: 'small muted' }, `One minute: as many right answers as you can. The minute starts with your first answer. The page keeps your best number${store.get('minute.' + statsId(d, config), 0) ? `: ${store.get('minute.' + statsId(d, config), 0)}` : ''}.`) : null),
        h('button', { type: 'button', class: 'btn btn-primary opts-done', onclick: closeOptions }, 'Done'));
      settingsPanel.querySelectorAll('.pickset').forEach(even);
    }
    buildSettings();

    const promptBox = h('div', { class: 'prompt-wrap' },
      h('div', { class: 'prompt' },
        h('div', { class: 'prompt-top' }, h('div', null, repairLine, title, sub), promptActions),
        board, answers, timer),
      feedback);
    stage.append(promptBox);
    main.append(h('div', { class: 'drill', 'data-drill': d.id },
      trainNav(d.track),
      h('div', { class: 'drill-bar' }, h('a', { class: 'btn round-exit', href: '#/train', 'aria-label': 'Exit to Train' }, '‹ Exit'), h('h1', null, d.title), h('div', { class: 'row' }, statLine, settingsBtn)),
      meter, settingsPanel,
      stage,
      d.help ? h('details', { class: 'drill-help' }, h('summary', null, 'How this drill works'), d.help.concat(P.kindsOf(d, config).length ? GROW_HELP : []).map(p => h('p', null, p))) : null,
      keysLine));
    document.addEventListener('keydown', onKey);
    root.addEventListener('gt-audio-output', outputChanged);
    const onResize = () => document.querySelectorAll('.answers, .pickset').forEach(even);
    root.addEventListener('resize', onResize);
    // Progress asked for a round on some items ("Practice these"): the visit starts with it.
    const ask = drills.ask && drills.ask.drill === d.id ? drills.ask.items.filter(item => d.pool(config).includes(item)) : [];
    drills.ask = null;
    // A visit starts with the items you missed last time, five at most. A round of one minute does not: it is a race.
    if (!ask.length && !timed()) { session.first = GT.shuffle(P.missed(statsId(d, config), pool())); session.repair = session.first.length; }
    if (standalone) {
      const saved = paused(d, config);
      rounds.delete(d.id);
      if (saved) { Object.assign(session, saved.state); pending = saved.pending; }
    }
    if (ask.length) review(ask); else next();
    onResize();
    // The phone was turned: an open question is drawn again with the neck that fits the new shape of the screen.
    redraw = () => { if (session.q && !session.answered && !expire()) { d.render(session.q, ui); drawListening(); onResize(); } };
    // A drill that listens stops the microphone when you leave it.
    return () => {
      expire(); spent(); pause();
      document.removeEventListener('visibilitychange', visibility);
      document.removeEventListener('keydown', onKey);
      root.removeEventListener('gt-audio-output', outputChanged);
      root.removeEventListener('resize', onResize);
      clearInterval(practiceTick);
      stopClock(); stopWaiting(); clearTimeout(advanceTimer);
      hideDock(); redraw = null;
      if (d.stop && !session.done) d.stop();
    };
  }

  // ---------- routine ----------
  // Your own practice plan: a list of steps, each a page of the site with a number of minutes. Start runs them in
  // order. A bar at the bottom of the screen shows the step and its time on every page, and Next opens the next one.
  const routine = { steps: () => store.get('routine', []), save: steps => store.set('routine', steps) };
  const going = { at: -1, ends: 0, timer: null, bar: null, over: false };
  const kindOf = href => href.startsWith('#/train') ? 'Drill' : href.startsWith('#/tools') ? 'Tool' : 'Library';
  function routineBar() {
    if (going.bar) return going.bar;
    const b = going.bar = { count: h('span', { class: 'play-bar-name' }), name: h('a', { class: 'routine-bar-name' }), time: h('b', { class: 'play-bar-chord' }) };
    b.next = h('button', { type: 'button', class: 'btn', onclick: () => routineStep(going.at + 1) }, 'Next ▶');
    b.el = h('div', { class: 'play-bar routine-bar', role: 'region', 'aria-label': 'Your practice routine', hidden: true }, b.count, b.name, b.time, b.next,
      h('button', { type: 'button', class: 'btn btn-icon', 'aria-label': 'Stop the routine', title: 'Stop the routine', onclick: () => routineStop() }, '✕'));
    document.body.append(b.el);
    return b;
  }
  function routineTick() {
    const steps = routine.steps(), step = steps[going.at], b = routineBar();
    if (!step) return routineStop();
    const left = Math.max(0, Math.ceil((going.ends - performance.now()) / 1000));
    b.count.textContent = `${going.at + 1}/${steps.length}`;
    b.name.textContent = step.title;
    b.name.href = step.href;
    b.time.textContent = left ? `${Math.floor(left / 60)}:${String(left % 60).padStart(2, '0')}` : 'Time';
    b.next.textContent = going.at + 1 < steps.length ? 'Next ▶' : 'Done ✓';
    b.next.classList.toggle('btn-primary', !left);
    // Two notes say that the time of the step is over. The step goes on until you tap Next.
    if (!left && !going.over) { going.over = true; A.note(84, 0, 0.25, 0.4); A.note(88, 0.3, 0.45, 0.4); }
  }
  function routineStep(i) {
    const steps = routine.steps();
    if (i >= steps.length) return routineStop();
    Object.assign(going, { at: i, ends: performance.now() + steps[i].min * 60000, over: false });
    clearInterval(going.timer);
    going.timer = setInterval(routineTick, 500);
    routineBar().el.hidden = false;
    document.body.classList.add('has-routine');
    routineTick();
    if (location.hash !== steps[i].href) location.hash = steps[i].href; else GT.render();
  }
  function routineStop() {
    clearInterval(going.timer);
    going.at = -1;
    if (going.bar) going.bar.el.hidden = true;
    document.body.classList.remove('has-routine');
    if (location.hash.startsWith('#/train')) GT.render();
  }
  // A page adds itself from its share menu. The time of a running step counts as practice (see progress.js).
  GT.routine = {
    add(step) {
      try {
        const steps = routine.steps();
        if (!Array.isArray(steps)) return 'failed';
        if (steps.length >= 12) return 'full';
        const next = steps.concat(Object.assign({ min: 5 }, step));
        routine.save(next);
        return JSON.stringify(routine.steps()) === JSON.stringify(next) ? 'added' : 'failed';
      } catch { return 'failed'; }
    },
    counting: () => going.at >= 0 && !going.over
  };
  const total = steps => steps.reduce((sum, s) => sum + s.min, 0);
  // On Today: the routine in one line, with Start.
  function routineCard() {
    const steps = routine.steps();
    return h('section', { class: 'today-section routine-card' }, h('h2', null, 'Your routine'),
      steps.length ? h('div', { class: 'row routine-row' }, h('p', null, `${steps.length} ${steps.length === 1 ? 'step' : 'steps'}, ${total(steps)} minutes: ${steps.map(s => s.title).join(', ')}.`),
        h('button', { type: 'button', class: 'btn btn-primary', onclick: () => going.at >= 0 ? routineStop() : routineStep(0) }, going.at >= 0 ? '■ Stop' : '▶ Start'), h('a', { class: 'btn', href: '#/train/routine' }, 'Change'))
        : h('div', { class: 'row routine-row' }, h('p', null, 'A list of what you practice, with minutes for each step. The site takes you from one step to the next.'), h('a', { class: 'btn', href: '#/train/routine' }, 'Make a routine')));
  }
  function routinePage(main) {
    const steps = routine.steps();
    const save = next => { routine.save(next); GT.go('train/routine', true); };
    const change = (i, patch) => save(steps.map((s, k) => k === i ? Object.assign({}, s, patch) : s));
    const move = (i, by) => { const next = steps.slice(), [s] = next.splice(i, 1); next.splice(i + by, 0, s); save(next); };
    const add = (title, href) => save(steps.concat({ title, href, min: 5 }));
    const full = steps.length >= 12;
    const chips = items => h('div', { class: 'chips' }, items.map(([title, href]) => h('button', { type: 'button', class: 'chip', disabled: full, onclick: () => add(title, href) }, title)));
    // The pages of the Library and of Tools that you looked at, each in the state you left it.
    const seen = Object.values(GT.library.last()).filter(Boolean).map(x => [x.title, '#/' + x.href.replace(/^library\/(fit|changes|rhythm)/, 'tools/$1')]);
    const bass = GT.instrument === 'bass';
    const example = [['A minor pentatonic, position 1', '#/library/scales/minor-pentatonic/a/position-1'], bass ? ['Name the note', '#/train/neck-notes'] : ['One-minute changes', '#/tools/minute'], ['Intervals by ear', '#/train/ear-intervals']];
    main.append(trainNav('routine'),
      h('div', { class: 'page-head' }, h('div', null, h('h1', null, 'Routine'), h('p', null, 'Your own practice plan: a few steps, each with its minutes. Start opens the first step, and a bar at the bottom of the screen counts its time. Two notes sound when the time is over.'))),
      steps.length ? h('div', { class: 'routine' },
        h('ol', { class: 'routine-steps' }, steps.map((s, i) => h('li', { class: 'routine-step', 'aria-current': String(going.at === i) },
          h('a', { class: 'routine-step-name', href: s.href }, h('b', null, `${i + 1}. ${s.title}`), h('small', { class: 'muted' }, kindOf(s.href))),
          h('span', { class: 'stepper' }, h('button', { type: 'button', class: 'btn btn-icon', 'aria-label': 'One minute less', disabled: s.min <= 1, onclick: () => change(i, { min: s.min - 1 }) }, '−'), h('output', null, `${s.min} min`),
            h('button', { type: 'button', class: 'btn btn-icon', 'aria-label': 'One minute more', disabled: s.min >= 30, onclick: () => change(i, { min: s.min + 1 }) }, '+')),
          h('span', { class: 'routine-step-tools' },
            h('button', { type: 'button', class: 'btn btn-icon', 'aria-label': `Move ${s.title} up`, disabled: i === 0, onclick: () => move(i, -1) }, '↑'),
            h('button', { type: 'button', class: 'btn btn-icon', 'aria-label': `Move ${s.title} down`, disabled: i === steps.length - 1, onclick: () => move(i, 1) }, '↓'),
            h('button', { type: 'button', class: 'btn btn-icon', 'aria-label': `Remove ${s.title}`, onclick: () => save(steps.filter((_, k) => k !== i)) }, '×'))))),
        h('div', { class: 'row routine-row' }, h('p', { class: 'muted' }, `${total(steps)} minutes in all.`),
          h('button', { type: 'button', class: 'btn btn-primary btn-big', onclick: () => going.at >= 0 ? routineStop() : routineStep(0) }, going.at >= 0 ? '■ Stop the routine' : '▶ Start the routine')))
        : h('div', { class: 'prompt routine-empty' }, h('p', null, 'No steps yet. Add them below, or start from an example and change it.'),
          h('button', { type: 'button', class: 'btn btn-primary', onclick: () => save(example.map(([title, href]) => ({ title, href, min: 5 }))) }, 'Start from an example')),
      h('section', { class: 'today-section' }, h('h2', null, 'Add a step'), h('p', { class: 'track-intro' }, full ? 'Twelve steps is the most. Remove one to add another.' : 'A tap adds a step of 5 minutes. On a page of the Library or of Tools, the share button has "Add to my routine" too: it keeps the page as you see it.'),
        seen.length ? h('div', { class: 'routine-group' }, h('h3', null, 'Pages you looked at'), chips(seen)) : null,
        h('div', { class: 'routine-group' }, h('h3', null, 'Tools'), chips((bass ? [['Scales for chords', '#/tools/fit'], ['Counting and grooves', '#/tools/rhythm']] : [['One-minute changes', '#/tools/minute'], ['Strumming and counting', '#/tools/rhythm']]).concat([['Slow down', '#/tools/play'], ['Metronome', '#/tools/metronome'], ['Tuner', '#/tools/tune']]))),
        TRACKS.map(t => h('div', { class: 'routine-group' }, h('h3', null, `Drills: ${t.name.toLowerCase()}`), chips(list.filter(d => d.track === t.id).map(d => [d.title, '#/train/' + d.id]))))));
  }

  let cleanup = null, redraw = null;
  GT.route('train', {
    render(main, parts) {
      if (cleanup) { cleanup(); cleanup = null; }
      const d = byId[parts[0]], track = TRACKS.find(t => t.id === parts[0]);
      if (parts[0] === 'path') { GT.studio.course(main, parts[1], parts[2]); return; }
      if (parts[0] === 'routine') routinePage(main); else if (d) cleanup = run(main, d); else if (track) trackPage(main, track); else hub(main);
    },
    leave() { if (cleanup) { cleanup(); cleanup = null; } },
    // The sounds stopped by themselves (see GT.soundStopped): a drill keeps its session.
    quiet: () => !!cleanup,
    resize() { if (redraw) redraw(); }
  });

  // Shared option pieces for drills.
  function pickset(label, items, selected, onChange, min = 1) {
    const box = h('div', { class: 'pickset', role: 'group', 'aria-label': label, dataset: { long: String(items.some(it => String(it.main).length > 4)), wide: String(items.some(it => (String(it.main) + (it.sub || '')).length > 15)) } });
    for (const it of items) {
      const input = h('input', { type: 'checkbox', checked: selected.includes(it.value) });
      input.addEventListener('change', () => {
        const nextSel = items.filter(x => x.value === it.value ? input.checked : selected.includes(x.value)).map(x => x.value);
        if (nextSel.length < min) { input.checked = true; return; }
        onChange(nextSel);
      });
      box.append(h('label', null, input, h('b', null, it.main), it.sub ? h('span', { class: 'muted' }, it.sub) : null));
    }
    return h('div', { class: 'field' }, h('span', null, label), box);
  }
  function field(label, control) { return h('div', { class: 'field' }, h('span', null, label), control); }
  GT.drills = Object.assign(drills, { pickset, field, statsId, loadConfig, defaultsOf, TRACKS, KEYS, icon });
})(window);
