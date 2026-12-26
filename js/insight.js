/* Companion to Progress. Load after the drill definitions. */
(function (root) {
  'use strict';
  const GT = root.GT;
  const object = value => value && typeof value === 'object' && !Array.isArray(value) ? value : {};
  const has = (obj, key) => Object.prototype.hasOwnProperty.call(obj, key);
  const count = s => s && Number.isSafeInteger(s.n) && s.n > 0 && Number.isSafeInteger(s.ok) && s.ok >= 0 && s.ok <= s.n;
  const drillHref = d => '#/train/' + d.id;

  function pickFocus(rows) {
    const P = GT.progress, now = Date.now();
    const picks = [];
    let last = null;
    for (const { d, config, pool, data } of rows) {
      const fast = typeof d.fastMs === 'function' ? d.fastMs(config) : d.fastMs || 4000;
      for (const item of pool) {
        const s = has(data, item) && data[item];
        if (!count(s)) continue;
        const seen = Number.isFinite(s.last) ? s.last : 0;
        if (!last || seen > last.seen) last = { d, seen };
        const recent = Array.isArray(s.recent) && s.recent.length <= Math.min(10, s.n) && s.recent.every(v => v === 0 || v === 1) ? s.recent : [];
        const n = recent.length, misses = recent.filter(v => v === 0).length;
        const times = Array.isArray(s.times) && s.times.length <= Math.min(10, s.ok) && s.times.every(v => Number.isFinite(v) && v >= 0) ? s.times : [];
        const med = P.median(times), level = P.level(s, now);
        const priority = n >= 3 && misses >= 2 && misses / n >= 0.25 ? 4
          : (n ? recent[n - 1] === 0 : s.box === 0 && s.ok < s.n) ? 3
          : level < 3 && times.length >= 3 && med > fast ? 2
          : s.box >= 3 && level < 3 ? 1 : 0;
        if (!priority) continue;
        picks.push({ d, config, item, priority, seen, n, misses, med, fast, timed: times.length });
      }
    }
    picks.sort((a, b) => b.priority - a.priority
      || (a.priority === 4 ? b.misses - a.misses || a.n - b.n : 0)
      || (a.priority === 2 ? b.med / b.fast - a.med / a.fast : 0)
      || b.seen - a.seen);
    return { pick: picks[0], last };
  }

  function focusCard(rows) {
    const { h, drills: D } = GT;
    const { pick, last } = pickFocus(rows);
    const link = (href, label, onclick) => h('a', { class: 'insight__action', href, onclick }, label);
    if (!pick) return h('div', { class: 'insight__focus' },
      h('h3', null, 'Practice next'),
      h('p', null, last ? 'No clear weakness in your current drill options. Keep practicing to get a clearer picture.'
        : 'No answers for your current drill options yet. Try a short drill to get a practice suggestion.'),
      last ? link(drillHref(last.d), 'Open ' + last.d.title) : link('#/train', 'Choose a drill'));

    const { d, config, item, priority, n, misses, med, fast, timed } = pick;
    const seconds = ms => `${(ms / 1000).toFixed(2).replace(/0+$/, '').replace(/\.$/, '')} s`;
    const reason = priority === 4 ? `Missed ${misses} of the last ${n} attempts on this item.`
      : priority === 3 ? `You missed this item on your last recorded attempt.${n > 1 ? ` Missed ${misses} of the last ${n} attempts.` : ''}`
      : priority === 2 ? `Typical time: ${seconds(med)} across ${timed} recorded correct attempts; this drill’s target is ${seconds(fast)}.`
      : 'This item was solid. After time away, the drill gives it more chances to come up again.';
    return h('div', { class: 'insight__focus' },
      h('h3', null, 'Practice next'),
      h('p', { class: 'insight__target' }, d.title, ' · ', h('strong', null, d.itemName ? d.itemName(item, config) : String(item))),
      h('p', null, reason),
      link(drillHref(d), 'Review in ' + d.title, e => {
        if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
        // Same-tab only. The runner consumes this request and mixes in other items.
        D.ask = { drill: d.id, items: [item] };
      }));
  }

  function heatmap(row) {
    if (!row) return null;
    const { h, theory: T } = GT;
    const { d, config, pool, data } = row;
    const label = 'Fret accuracy';
    if (!pool.length) return h('div', { class: 'insight__empty' }, h('h3', null, label),
      h('p', null, 'No positions are enabled in ', h('a', { href: drillHref(d) }, d.title), '.'));
    const tuning = GT.openStrings(), capo = GT.capo();
    const frets = /^(\d+)-(\d+)$/.exec(config.frets);
    if (!frets || Number(frets[1]) > Number(frets[2]) || Number(frets[2]) > 15) return null;
    const from = Number(frets[1]), to = Number(frets[2]);
    const enabled = new Set(pool);
    const covered = pool.filter(item => has(data, item) && count(data[item])).length;
    const columns = tuning.map((_, s) => s);
    const left = GT.settings.leftHanded;
    if (left) columns.reverse();
    const note = midi => T.PC_PLAIN[T.mod(midi)];
    const instrument = GT.instrument === 'bass' ? 'Bass' : 'Guitar';
    const setup = `${instrument} · ${tuning.length} strings · ${left ? 'left-handed' : 'right-handed'}${capo ? ` · capo ${capo}` : ''}`;
    const sr = text => h('span', { class: 'insight__sr' }, text);
    const cell = (s, f) => {
      const id = `${s}:${f}`, pitch = note(tuning[s] + f);
      const active = enabled.has(id), stat = active && has(data, id) && data[id];
      if (!count(stat)) return h('td', { class: active ? 'insight__untried' : 'insight__excluded' },
        sr(`${pitch}: ${active ? 'not tried' : 'outside current options'}`), h('span', { 'aria-hidden': 'true' }, active ? '—' : '·'));
      const pct = Math.round(100 * stat.ok / stat.n);
      return h('td', { class: pct < 70 ? 'insight__low' : pct < 90 ? 'insight__mid' : 'insight__high' },
        sr(`${pitch}: ${pct}% right, ${stat.ok} correct out of ${stat.n} attempts`),
        h('span', { 'aria-hidden': 'true' }, h('strong', null, `${pct}%`), h('small', null, `${stat.ok}/${stat.n}`)));
    };
    return h('details', { class: 'insight__details' },
      h('summary', null, h('span', { class: 'insight__detail-title' }, label),
        h('span', { class: 'insight__meta' }, `${covered} of ${pool.length} enabled positions tried`)),
      h('p', { class: 'insight__meta' }, setup),
      h('p', { class: 'insight__meta' }, 'From ', h('a', { href: drillHref(d) }, d.title), '. Each cell shows rounded accuracy and correct/total attempts for this tuning and capo. Repeats count; one try is not mastery.'),
      h('ul', { class: 'insight__legend', 'aria-label': 'Accuracy map key' },
        h('li', { class: 'insight__low' }, '0–69%'), h('li', { class: 'insight__mid' }, '70–89%'), h('li', { class: 'insight__high' }, '90–100%'),
        h('li', { class: 'insight__untried' }, '— Not tried'), h('li', { class: 'insight__excluded' }, '· Outside options')),
      h('table', { class: 'insight__map' },
        h('caption', null, 'String numbers and sounding open notes across the top. ', capo ? 'Frets are numbered from the nut; the capo acts as open.' : 'Fret 0 is open.'),
        h('thead', null, h('tr', null, h('th', { scope: 'col' }, 'Fret'), columns.map(s =>
          h('th', { scope: 'col' }, sr(`String ${GT.stringNumber(s)}, ${note(tuning[s])} ${capo ? 'at the capo' : 'open'}`),
            h('span', { 'aria-hidden': 'true' }, `${GT.stringNumber(s)} `, note(tuning[s])))))),
        h('tbody', null, Array.from({ length: to - from + 1 }, (_, i) => {
          const f = from + i;
          return h('tr', null, h('th', { scope: 'row' }, f + capo), columns.map(s => cell(s, f)));
        }))));
  }

  function timingTrend() {
    const { h, rhythm: R } = GT;
    if (!R || typeof R.timingSummary !== 'function' || !GT.drills.byId['rhythm-tap']) return null;
    const log = object(GT.store.get('timing', {}));
    const date = new Date();
    const dayAt = offset => {
      const d = new Date(date); d.setDate(d.getDate() + offset);
      return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
    };
    const inputs = [['tap', 'Taps'], ['play', 'Played notes']];
    function windowFrom(start, input) {
      const out = {};
      for (let i = start; i < start + 7; i++) {
        const day = dayAt(i), a = object(object(log[day])[input]).beat;
        if (!Array.isArray(a) || a.length !== 3 || !Number.isSafeInteger(a[0]) || a[0] <= 0
          || !Number.isFinite(a[1]) || !Number.isFinite(a[2]) || a[2] < 0) continue;
        out[day] = { [input]: { beat: a } };
      }
      return R.timingSummary(out, input);
    }
    const lines = inputs.flatMap(([input, name]) => {
      const older = windowFrom(-14, input), newer = windowFrom(-7, input);
      if (!older || !newer || older.n < 8 || newer.n < 8 || !Number.isFinite(older.spread) || !Number.isFinite(newer.spread)) return [];
      return [h('li', null, h('strong', null, name + ': '),
        `${older.spread} ms (${older.n} matched) to ${newer.spread} ms (${newer.n} matched)`)];
    });
    if (!lines.length) return null;
    return h('div', { class: 'insight__timing' }, h('h3', null, 'Timing consistency'),
      h('p', { class: 'insight__meta' }, 'Earlier 7 days vs. latest 7 days, excluding today. Smaller spread means steadier timing.'),
      h('ul', null, lines),
      h('p', { class: 'insight__meta' }, 'Only matched on-beat notes from ', h('a', { href: '#/train/rhythm-tap' }, 'Tap in time'),
        ' (at least 8 per window). This does not measure misses; compare similar tempos and delay settings.'));
  }

  GT.insight = () => {
    const { h } = GT;
    const rows = GT.drills.list.map(d => {
      const config = GT.drills.loadConfig(d);
      return { d, config, pool: [...new Set(d.pool(config))], data: object(GT.progress.stats(GT.drills.statsId(d, config))) };
    });
    return h('section', { class: 'insight', lang: 'en', 'aria-label': 'Practice insight' },
      h('h2', null, 'Practice insight'), focusCard(rows), GT.studio.history(), heatmap(rows.find(({ d }) => d.id === 'neck-notes')), timingTrend());
  };
})(window);
