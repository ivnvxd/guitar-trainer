/* Studio: local study plans, quick reference, saved links and a larger neck. */
(function (GT) {
  'use strict';
  const { h, store, instrument } = GT;
  const bass = instrument === 'bass';
  const paths = GT.paths.filter(p => p.instrument === instrument);
  const terms = GT.terms.filter(t => t.instrument === 'both' || t.instrument === instrument)
    .sort((a, b) => a.term.localeCompare(b.term, 'en'));
  const clean = s => s.trim().toLowerCase().replace(/♯/g, '#').replace(/♭/g, 'b').replace(/[-–\s]+/g, ' ');
  const link = (href, label, cls = 'btn') => h('a', { class: cls, href: '#/' + href }, label);
  const note = text => h('p', { class: 'muted small' }, text);
  const eyebrow = text => h('span', { class: 'eyebrow' }, text);
  const remember = (key, data) => {
    store.set(key, data);
    return JSON.stringify(store.get(key)) === JSON.stringify(data);
  };
  // Never turn a URL from a backup into an external link.
  function readList(key) {
    const list = store.get('desk', {})?.[key];
    return Array.isArray(list) ? list.filter(i => typeof i?.title === 'string' && typeof i.href === 'string' &&
      /^(library|tools)\/[a-z-]+(?:\/|$)/.test(i.href)).slice(0, 24) : [];
  }
  function record(key, item, remove) {
    const list = readList(key).filter(i => i.href !== item.href);
    if (!remove) list.unshift(item);
    return remember('desk', { saved: readList('saved'), recent: readList('recent'), [key]: list.slice(0, key === 'saved' ? 24 : 5) });
  }
  function savedLink(item) {
    const star = h('button', { type: 'button', class: 'keep-page btn' });
    function update() {
      const saved = readList('saved').some(i => i.href === item.href);
      star.setAttribute('aria-pressed', String(saved));
      star.textContent = saved ? 'Saved' : 'Save';
      star.title = saved ? 'Remove from saved pages' : 'Save this link in Library';
      star.onclick = () => {
        if (!saved && readList('saved').length >= 24) { star.textContent = '24 saved · remove one first'; return; }
        if (record('saved', item, saved)) update(); else star.textContent = 'Storage unavailable';
      };
    }
    update();
    return star;
  }
  function bookmark(main, href, title) {
    const head = main.querySelector('.lib-title');
    if (!head || !href || !title) return;
    const item = { href, title };
    if (readList('recent')[0]?.href !== href) record('recent', item);
    const actions = h('div', { class: 'desk-actions' }, savedLink(item));
    const board = main.querySelector('.lib-stage .neck-scroll, .neck .neck-scroll');
    if (board) actions.append(h('button', { type: 'button', class: 'btn wide-board', onclick: () => enlarge(main) }, 'Expand neck'));
    const row = main.querySelector('.scale-jumps');
    if (row) row.after(actions); else head.after(actions);
  }
  function enlarge(main) {
    const svg = main.querySelector('.lib-stage .neck-scroll svg.fb, .neck .neck-scroll svg.fb');
    if (!svg) return;
    // Study copy: no duplicate IDs, keyboard stops or stale live controls.
    const copy = svg.cloneNode(true);
    copy.querySelectorAll('[tabindex],[role="button"]').forEach(n => { n.removeAttribute('tabindex'); n.removeAttribute('role'); });
    copy.querySelectorAll('[id]').forEach(n => {
      const id = n.id; n.id = 'wide-' + id;
      copy.querySelectorAll('[marker-end]').forEach(l => { if (l.getAttribute('marker-end') === `url(#${id})`) l.setAttribute('marker-end', `url(#wide-${id})`); });
    });
    copy.querySelectorAll('.is-playing,.is-lit').forEach(n => n.classList.remove('is-playing','is-lit'));
    const title = main.querySelector('h1')?.textContent || 'Neck';
    const area = h('div', { class: 'board-canvas', tabindex: '0' }, copy);
    const toggle = h('button', { type: 'button', class: 'btn', onclick: () => {
      const zoom = area.classList.toggle('zoom'); toggle.textContent = zoom ? 'Fit' : 'Zoom';
    } }, 'Zoom');
    const close = h('button', { type: 'button', class: 'btn btn-primary', onclick: () => dialog.close() }, 'Close');
    const dialog = h('dialog', { class: 'board-view', 'aria-label': title },
      h('div', { class: 'row' }, h('strong', null, title), toggle, close), area,
      note('Study view · Rotate your phone for more space. Close to play or edit.'));
    // A rotation rebuilds main. Keep the study copy alive until navigation.
    const origin = location.hash;
    const leave = () => dialog.close();
    window.addEventListener('hashchange', leave);
    dialog.onclose = () => {
      window.removeEventListener('hashchange', leave);
      dialog.remove();
      if (location.hash === origin) main.querySelector('.wide-board')?.focus({preventScroll:true});
    };
    document.body.append(dialog); dialog.showModal(); close.focus();
  }
  function desk() {
    const box = h('section', { class: 'desk', 'aria-label': 'Your library' });
    const paint = () => {
      const saved = readList('saved'), recent = readList('recent').filter(r => !saved.some(i => i.href === r.href));
      box.replaceChildren(h('div', { class: 'desk-links' }, link('library/glossary', 'Music dictionary'),
        link('train/path', 'Learning paths'), link('tools/tune', 'Tuner'), link('tools/metronome', 'Metronome')));
      if (saved.length) box.append(eyebrow('Saved'), h('div', { class: 'desk-links' }, saved.map(i => h('span', { class: 'pinned-link' },
        link(i.href, i.title, 'saved-item'), h('button', { type: 'button', 'aria-label': 'Remove ' + i.title, onclick: () => { if (record('saved', i, true)) paint(); } }, '×')))));
      if (recent.length) box.append(eyebrow('Recently opened'), h('div', { class: 'desk-links' }, recent.slice(0,3).map(i => link(i.href,i.title,'recent-link'))));
    };
    paint(); return box;
  }
  const shortcuts = [ ['Tuner','tools/tune','tuning pitch'], ['Metronome','tools/metronome','tempo click bpm'],
    ['Slow down','tools/play','loop song'], ['Progress','progress','accuracy timing backup'], ['Routine','train/routine','timer'],
    ['Learning paths','train/path','beginner lessons'], ['Music dictionary','library/glossary','theory symbols'],
    ['Scales for chords','tools/fit','improvise'], bass ? ['Bass line','library/changes','walking groove'] : ['Chord to chord','tools/changes','voice leading'] ];
  const matches = (t, q) => [t.term,...t.aliases].some(w => clean(w).includes(q));
  function search(query, hits) {
    const q = clean(query);
    if (q.length < 2) return hits;
    const entries = [...shortcuts, ...GT.drills.list.map(d => [d.title, 'train/' + d.id, d.track])];
    const pages = entries.filter(([name,, tags]) => clean(name + ' ' + tags).includes(q))
      .map(([title,href]) => ({ title, href, kind: href.startsWith('train/') ? 'Train' : 'Shortcut' }));
    const definitions = terms.filter(t => matches(t, q)).map(t => ({ title:t.term, href:'library/glossary/' + encodeURIComponent(t.term), kind:'Definition' }));
    const extra = [...pages,...definitions];
    return [...extra.filter(e => clean(e.title) === q && !hits.length), ...hits.slice(0,8), ...extra, ...hits.slice(8)]
      .filter((e,i,a) => a.findIndex(k => k.href === e.href) === i).slice(0,30);
  }
  function formulas() {
    const recipes = {
      'Major triad':'1 3 5', 'Minor triad':'1 ♭3 5', 'Diminished':'1 ♭3 ♭5', 'Augmented':'1 3 ♯5',
      sus2:'1 2 5', sus4:'1 4 5', 'Dominant 7':'1 3 5 ♭7', maj7:'1 3 5 7', m7:'1 ♭3 5 ♭7',
      'm7♭5':'1 ♭3 ♭5 ♭7', dim7:'1 ♭3 ♭5 ♭♭7', add9:'1 3 5 9', 'Dominant 9':'1 3 5 ♭7 9',
      'Major scale':'1 2 3 4 5 6 7', 'Natural minor':'1 2 ♭3 4 5 ♭6 ♭7', 'Major pentatonic':'1 2 3 5 6',
      'Minor pentatonic':'1 ♭3 4 5 ♭7', 'Minor blues':'1 ♭3 4 ♭5 5 ♭7', Dorian:'1 2 ♭3 4 5 6 ♭7', Mixolydian:'1 2 3 4 5 6 ♭7'
    };
    const select = (name,values) => h('select',{'aria-label':name}, values.map(v => h('option',{value:v},v)));
    const root = select('Root note','C C♯ D♭ D D♯ E♭ E F F♯ G♭ G G♯ A♭ A A♯ B♭ B'.split(' '));
    const kind = select('Chord or scale',Object.keys(recipes));
    const result = h('div',{class:'formula-notes',role:'status'});
    const draw = () => result.replaceChildren(...recipes[kind.value].split(' ').map(d =>
      h('span',null,h('small',null,d),h('b',null,GT.theory.spell(root.value,d)))));
    root.onchange = kind.onchange = draw; draw();
    return h('details',{class:'formulas'},h('summary',null,'Chord & scale formulas'),
      h('div',{class:'formula-fields'},root,kind),result,
      note('Degrees above the root (1). A flat lowers a degree by one fret, a sharp raises it. Double flats lower it by two.'));
  }
  function glossary(main, term = '') {
    const input = h('input', { class:'search', type:'search', placeholder:'Term, symbol or technique', 'aria-label':'Search definitions', value:term });
    const count = h('p', { class:'small muted', role:'status' });
    const list = h('div', { class:'word-list' });
    const fill = () => {
      const q = clean(input.value);
      const found = terms.filter(t => matches(t,q));
      count.textContent = found.length ? found.length === 1 ? '1 entry' : `${found.length} entries · Open a term for a playing example` : 'No match. Try “triad”, “interval” or “muting”.';
      list.replaceChildren(...found.map(t => h('details', { class:'term', open:!!q && (found.length === 1 || clean(t.term) === q) },
        h('summary', null, t.term), h('p', null, t.definition), h('p', { class:'term-example' }, t.example), link(t.route,'Try it →'))));
    };
    input.oninput = fill; fill();
    main.append(h('section', { class:'study' }, link('library','‹ Library','recent-link'), h('h1',null,'Music dictionary'), input,formulas(),count,list));
  }
  function current() {
    const data = store.get('course', {});
    const selected = Number.isInteger(data?.selected) && paths[data.selected] ? data.selected : 0;
    const done = Array.isArray(data?.done) ? data.done.filter(v => typeof v === 'string') : [];
    return {selected,done};
  }
  function pathCard() {
    const { selected,done } = current(), path = paths[selected];
    const index = path.steps.findIndex((_,i) => !done.includes(`${selected}.${i}`));
    return h('a',{ class:'path-card', href:'#/train/path' },h('div',null,eyebrow(index < 0 ? 'Path complete' : `Guided practice · ${index + 1}/${path.steps.length}`),
      h('strong',null,path.title), note(index < 0 ? 'Choose another path or revisit a lesson.' : path.steps[index].title)),h('span',{'aria-hidden':'true'},'→'));
  }
  function course(main, route) {
    const data = current();
    const k = /^[0-9]$/.test(route) && paths[Number(route)] ? Number(route) : data.selected;
    const path = paths[k];
    data.selected = k;
    const status = h('p',{role:'status',class:'small muted'});
    function update() {
      const n = path.steps.filter((_,i) => data.done.includes(`${k}.${i}`)).length;
      status.textContent = `${n} of ${path.steps.length} checked · ` + (remember('course',data) ? (n === path.steps.length ? 'Complete. Try a new key tomorrow.' : 'Check a step when you can pass it without help.') : 'Could not save on this device.');
    }
    update();
    const returned = window.history.state?.lesson;
    const first = returned?.path === k && path.steps[returned.step] ? returned.step : path.steps.findIndex((_,i) => !data.done.includes(`${k}.${i}`));
    main.append(h('section', {class:'study'}, link('train','‹ Train','recent-link'),h('h1',null,'Learning paths'),
      h('div',{class:'desk-links'},paths.map((p,i) => h('a',{class:'btn',href:'#/train/path/'+i,'aria-current':String(i===k),title:p.title}, ['Basics','Groove','Improvisation'][i]))),
      h('h2',null,path.title), h('p',null,path.description),status,
      path.steps.map((step,i) => {
        const key = `${k}.${i}`;
        const check = h('input',{type:'checkbox',class:'lesson-check',checked:data.done.includes(key),onchange:()=>{
          data.done=data.done.filter(v=>v!==key); if(check.checked)data.done.push(key); update();
        }});
        const practice = link(step.route,'Open practice →','btn btn-primary');
        practice.onclick = () => window.history.replaceState({ ...window.history.state, lesson:{ path:k, step:i } }, '');
        return h('details',{class:'lesson',open:i===first}, h('summary',null,`${i+1}. ${step.title}`,h('small',null,` · ${step.minutes} min`)),
          note(step.why),h('p',null,step.task),h('p',{class:'term-example'},h('b',null,'Ear check · '),step.listen),
          h('label',null,check,step.pass),practice,note('Use Back to return. Your check marks are self-assessments, not drill scores.'));
      })));
  }
  function recentRounds() {
    const rows = store.get('roundLog', {})?.rows;
    return Array.isArray(rows) ? rows.filter(r => r && typeof r.id === 'string' && Object.hasOwn(GT.drills.byId,r.id) &&
      Number.isFinite(r.at) && Number.isInteger(r.n) && r.n > 0 && Number.isInteger(r.ok) && r.ok >= 0 && r.ok <= r.n && Number.isFinite(r.ms)).slice(0,100) : [];
  }
  const pct = r => Math.round(100 * r.ok / r.n);
  function recap(d, config, session, timed) {
    if (!session.count) return null;
    const rows = recentRounds();
    const type = timed ? 'Minute' : session.only ? 'Review' : 'Round';
    const key = JSON.stringify([GT.drills.statsId(d,config),config,GT.openStrings(),GT.capo()]);
    const row = { id:d.id, at:Date.now(), type, key, n:session.count, ok:session.correct, ms:Math.round(GT.progress.median(session.times) || 0) };
    const previous = type === 'Round' && rows.find(r => r.type === type && r.key === key && r.n === row.n);
    const saved = remember('roundLog', { rows:[row,...rows].slice(0,100) });
    const tip = {
      ear:'Sing the answer, then play it. Try a different starting note.',
      neck:'Turn away from the diagram. Find the same sound in a second position.',
      keys:'Try the same relationship in another key before you look it up.',
      rhythm:'Count it aloud, then play it on a muted string at a steady tempo.'
    }[d.track];
    return h('div',{ class:'term-example recap' },
      previous ? h('p',null,`Same settings, previous → now: ${pct(previous)}% → ${pct(row)}% right.`) : null,
      tip ? h('p',null,tip) : null, saved ? null : note('Round history could not be saved.'));
  }
  function history() {
    const rows = recentRounds();
    if (!rows.length) return null;
    return h('details',{class:'insight__details'},h('summary',null,'Recent rounds'),
      note('Latest 10 · Typical time is the median for unassisted correct answers. Options can differ.'),
      rows.slice(0,10).map(r => h('div',{class:'round-entry'},link('train/'+r.id,GT.drills.byId[r.id].title,'recent-link'),
        note(`${new Date(r.at).toLocaleDateString()} · ${r.type} · ${r.ok}/${r.n} right${r.ms ? ' · '+(r.ms/1000).toFixed(1)+' s' : ''}`))));
  }
  GT.studio = { bookmark,desk,search,glossary,course,pathCard,recap,history };
})(window.GT);
