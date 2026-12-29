/* Progress: per-item results, the choice of the next item, and the daily practice log.
   An item climbs a box when you answer it right and fast, and drops to box 0 when you miss it.
   Low boxes come up more often. Missed items also come back 3 to 5 questions later.
   A box fades: after days without the item it counts one box lower (see level).
   An item also keeps what you chose in its place (see mix), so a mixed-up pair is asked together. */
(function (root) {
  'use strict';
  const GT = root.GT;
  const { store } = GT;
  const WEIGHT = [6, 4, 2.5, 1.5, 1, 0.7];
  const DAY = 86400000;
  // The days a box holds without practice. After them the item counts one box lower, and that box holds its own
  // days. Box 1 does not fade: box 0 is for a miss only.
  const HOLD = [0, 0, 4, 8, 16, 32];
  function level(s, now = Date.now()) {
    if (!s) return 0;
    let box = Math.min(5, s.box || 0), days = s.last ? (now - s.last) / DAY : 0;
    while (box > 1 && days >= HOLD[box]) { days -= HOLD[box]; box--; }
    return box;
  }
  // A pair counts as mixed up from this number. A miss adds 2 and a right answer takes 1 away: two misses with the
  // same wrong answer make a pair, and three right answers in a row end it.
  const MIXED = 3;
  const today = () => { const d = new Date(); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; };

  function stats(drillId) { return store.get('stats.' + drillId, {}); }
  function saveStats(drillId, data) { store.set('stats.' + drillId, data); }

  // chosen: the item that the wrong answer stands for, when the drill can name it.
  function record(drillId, item, correct, ms, fastMs, chosen) {
    const data = stats(drillId);
    const s = data[item] || { n: 0, ok: 0, box: 0, times: [], recent: [] };
    const was = level(s);
    s.n++; if (correct) s.ok++;
    s.recent = (s.recent || []).concat(correct ? 1 : 0).slice(-10);
    if (correct) s.times = (s.times || []).concat(Math.round(ms)).slice(-10);
    s.box = !correct ? 0 : ms <= fastMs ? Math.min(5, was + 1) : Math.max(1, was);
    if (correct && s.mix) {
      for (const k of Object.keys(s.mix)) if (--s.mix[k] <= 0) delete s.mix[k];
      if (!Object.keys(s.mix).length) delete s.mix;
    } else if (!correct && chosen !== undefined && chosen !== null && String(chosen) !== String(item)) {
      s.mix = s.mix || {};
      s.mix[chosen] = Math.min(6, (s.mix[chosen] || 0) + 2);
    }
    s.last = Date.now();
    data[item] = s;
    saveStats(drillId, data);
    logAnswer();
    store.set('lastDrill', GT.theory.drillOf(drillId));
    return s;
  }
  // The day log: practice time and the number of answers. The time is real practice time: a drill counts the time
  // its page is in use, and a metronome or a play-along loop counts while it runs.
  function logDay(ms, answers) {
    const days = store.get('days', {});
    const d = days[today()] || { ms: 0, q: 0 };
    d.ms += ms; d.q += answers;
    days[today()] = d;
    store.set('days', days);
  }
  const logAnswer = () => logDay(0, 1);
  const logTime = ms => { if (ms > 0) logDay(Math.round(ms), 0); };
  // Only an actual drill owns its answer clock. Lessons, track overviews and
  // routines may use the same running click as Library. Never count hidden time.
  let sampledAt;
  function samplePractice() {
    const now = performance.now(), elapsed = sampledAt == null ? 0 : now - sampledAt;
    sampledAt = now;
    const A = GT.audio;
    const drill = /^#\/train\/([^/]+)/.exec(location.hash);
    if (document.visibilityState !== 'visible' || !A || (drill && GT.drills?.byId?.[drill[1]])) return;
    if (A.metronomeRunning || A.loopRunning || A.droneRoot != null || A.rhythmRunning || GT.routine?.counting()) logTime(Math.min(1000, elapsed));
  }
  document.addEventListener('visibilitychange', () => { sampledAt = performance.now(); });
  // The outgoing drill flushes its own time on leave. Do not charge the same
  // fraction of a second to a running click on the destination page.
  root.addEventListener('hashchange', () => { sampledAt = performance.now(); });
  setInterval(samplePractice, 1000);
  // Weighted random choice. "avoid" lowers the chance of asking the same item twice in a row.
  function choose(drillId, pool, avoid) {
    if (!pool.length) return null;
    const data = stats(drillId);
    const weights = pool.map(item => {
      const s = data[item];
      let w = s ? WEIGHT[level(s)] : 4;
      if (item === avoid) w *= pool.length > 2 ? 0.05 : 0.3;
      return w;
    });
    let r = Math.random() * weights.reduce((a, b) => a + b, 0);
    for (let i = 0; i < pool.length; i++) { r -= weights[i]; if (r <= 0) return pool[i]; }
    return pool[pool.length - 1];
  }
  const median = list => { if (!list || !list.length) return null; const a = [...list].sort((x, y) => x - y); return a[Math.floor(a.length / 2)]; };
  function summary(drillId, pool) {
    const data = stats(drillId);
    const items = pool || Object.keys(data);
    let n = 0, ok = 0, mastered = 0, seen = 0;
    const times = [];
    for (const item of items) {
      const s = data[item]; if (!s) continue;
      seen++; n += s.n; ok += s.ok;
      if (level(s) >= 3) mastered++;
      times.push(...(s.times || []));
    }
    return { n, ok, accuracy: n ? ok / n : null, mastered, seen, total: items.length, median: median(times) };
  }
  // The recent answers each item needs before the next step of a drill: 6, or 3 in a set of more than 24 items,
  // where 6 would be hundreds of answers.
  const needOf = items => items.length > 24 ? 3 : 6;
  // Recent accuracy of a set of items: used to take the next step of a drill.
  function ready(drillId, items, threshold = 0.85) {
    const data = stats(drillId), need = needOf(items);
    let ok = 0, n = 0;
    for (const item of items) {
      const s = data[item];
      if (!s || (s.recent || []).length < need) return false;
      ok += s.recent.reduce((a, b) => a + b, 0); n += s.recent.length;
    }
    return n > 0 && ok / n >= threshold;
  }
  // How far the next step is, for the line that names it. pct: 0 to 100. short: the items that need more answers,
  // with the item that needs the most (item, more). share: the part of the recent answers that are right.
  function toward(drillId, items, threshold = 0.85) {
    const data = stats(drillId), need = needOf(items);
    let ok = 0, n = 0, got = 0, short = 0, item = null, more = 0;
    for (const it of items) {
      const r = (data[it] || {}).recent || [];
      ok += r.reduce((a, b) => a + b, 0); n += r.length; got += Math.min(r.length, need);
      if (r.length < need) { short++; if (need - r.length > more) { more = need - r.length; item = it; } }
    }
    const share = n ? ok / n : 0, done = ready(drillId, items, threshold);
    const pct = done ? 100 : !items.length ? 0 : Math.min(99, Math.floor(100 * got / (need * items.length) * Math.min(1, share / threshold)));
    return { pct, short, item, more, share, need, threshold };
  }
  // The items you missed at their last answer, the latest first.
  function missed(drillId, pool, max = 5) {
    const data = stats(drillId);
    return pool.filter(item => data[item] && data[item].box === 0).sort((a, b) => (data[b].last || 0) - (data[a].last || 0)).slice(0, max);
  }
  // The pairs you mix up in a set of items: [{ item, chosen, n }], the strongest first.
  function pairs(drillId, pool) {
    const data = stats(drillId), out = [];
    for (const item of pool) for (const [chosen, n] of Object.entries((data[item] || {}).mix || {})) {
      if (n >= MIXED && pool.some(p => String(p) === chosen)) out.push({ item, chosen: pool.find(p => String(p) === chosen), n });
    }
    return out.sort((a, b) => b.n - a.n);
  }
  // The item you mix up most with this one, in either direction, or null.
  function partner(drillId, item, pool) {
    const hit = pairs(drillId, pool).find(p => String(p.item) === String(item) || String(p.chosen) === String(item));
    return hit ? (String(hit.item) === String(item) ? hit.chosen : hit.item) : null;
  }
  const mixedUp = (s, chosen) => !!(s && s.mix && s.mix[chosen] >= MIXED);
  // The weakest items of a set that you practiced: a low box first, then the fewest right answers of the last ten,
  // then the slowest. An item at box 3 or more is not weak.
  function weakest(drillId, pool, max = 5) {
    const data = stats(drillId);
    const share = s => { const r = s.recent || []; return r.length ? r.reduce((a, b) => a + b, 0) / r.length : 0; };
    return pool.filter(item => data[item] && level(data[item]) < 3)
      .sort((a, b) => level(data[a]) - level(data[b]) || share(data[a]) - share(data[b]) || (median(data[b].times) || 0) - (median(data[a].times) || 0)).slice(0, max);
  }
  // ---------- the steps of a drill ----------
  // A drill grows in two ways. "more": more items of the same kind, such as the next group of intervals or one more
  // string. "harder": a harder form of the same items, such as intervals downward or sharps and flats.
  // A drill with groups (stages) gives its "more" steps by them. Any other step comes from grow(config): the whole
  // list in teaching order, [{ id, kind, name, done, patch }]. A step that is done or does not fit the options in
  // use has done: true.
  const stagesOf = (d, config) => typeof d.stages === 'function' ? d.stages(config) : d.stages;
  function ladder(d, config) {
    if (d.canUnlock && !d.canUnlock(config)) return [];
    const out = [];
    for (const group of (d.stages && stagesOf(d, config)) || []) {
      const missing = group.filter(item => !config.set.includes(item));
      out.push({ id: 'set:' + group.join(','), kind: 'more', done: !missing.length, patch: { set: config.set.concat(missing) },
        name: missing.map(item => d.nameOf ? d.nameOf(item, config) : item).join(', '), text: missing.length && d.unlockText ? d.unlockText(missing, config) : null });
    }
    return out.concat(d.grow ? d.grow(config) : []);
  }
  // The step that comes next: the first "more" step, then the first "harder" step. A switch that is off and a step
  // you skipped leave their steps out.
  function nextStep(d, config) {
    const open = ladder(d, config).filter(s => !s.done && (s.kind === 'more' ? config.auto : config.harder) && !(config.skip || []).includes(s.id));
    return open.find(s => s.kind === 'more') || open[0] || null;
  }
  // The kinds of step a drill has at all, for its switches.
  const kindsOf = (d, config) => [...new Set(ladder(d, config).map(s => s.kind))];
  function day() { return store.get('days', {})[today()] || { ms: 0, q: 0 }; }
  const minutesLabel = ms => ms > 0 && ms < 60000 ? '<1' : String(Math.floor(ms / 60000));
  function streak() {
    const days = store.get('days', {});
    let count = 0;
    const d = new Date();
    const active = day => day && (day.q > 0 || day.ms >= 15000);
    if (!active(days[today()])) d.setDate(d.getDate() - 1);
    for (;;) {
      const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
      if (!active(days[key])) break;
      count++; d.setDate(d.getDate() - 1);
    }
    return count;
  }

  GT.progress = { minutesLabel, stats, record, choose, summary, ready, median, day, streak, today, logTime, level, missed, pairs, partner, mixedUp, weakest, toward, ladder, nextStep, kindsOf, stagesOf, HOLD };
})(window);
