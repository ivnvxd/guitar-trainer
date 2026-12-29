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
      box.replaceChildren(eyebrow('Quick links'), h('nav', { class: 'desk-links', 'aria-label': 'Quick links' },
        link('library/glossary', 'Music dictionary', 'recent-link'), link('train/path', 'Learning paths', 'recent-link'),
        link('tools/tune', 'Tuner', 'recent-link'), link('tools/metronome', 'Metronome', 'recent-link')));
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
    const lessons = q.length < 3 ? [] : paths.flatMap((p,k)=>p.steps.flatMap((step,i)=>
      clean(step.title).includes(q) ? [{title:step.title,href:routeFor(k,i),kind:'Lesson'}] : []));
    const courses = q.length < 3 ? [] : paths.flatMap((p,k)=>clean(p.title).includes(q)
      ? [{title:p.title,href:routeFor(k),kind:'Course'}] : []);
    const extra = [...pages,...definitions,...courses,...lessons];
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
  const chapters = (GT.chapters || []).map((chapter, i) => ({...chapter, i,
    entries:chapter.entries.map(name=>terms.find(t=>t.term===name)).filter(Boolean)
  })).filter(c=>c.entries.length);
  const chapterOf = t => chapters.find(c=>c.entries.includes(t));
  const number = n => String(n+1).padStart(2,'0');
  const chapterURL = c => `library/glossary/chapter-${c.i}`;
  const termURL = t => 'library/glossary/'+encodeURIComponent(t.term);
  // Share the same parent links for direct entry, reload and in-app navigation.
  function breadcrumbs(parents, current) {
    return h('nav', { class: 'breadcrumbs', 'aria-label': 'Breadcrumb' },
      parents.map(([route, label]) => [h('a', { href: '#/' + route }, label), h('span', { 'aria-hidden': 'true' }, '›')]),
      h('span', { 'aria-current': 'page' }, current));
  }
  function glossary(main, term = '') {
    const chapter = chapters.find(c=>`chapter-${c.i}`===term);
    const az = term==='index';
    const saved = window.history.state?.book;
    const input = h('input',{class:'search',type:'search',placeholder:'Find a term, symbol or technique',
      'aria-label':'Search definitions',value:saved?.query ?? (az||chapter?'':term)});
    const body = h('div',{class:'book-body'});
    const here = 'library/glossary';
    const trail = h('div', { class: 'book-location' });
    function updateTrail(query, exact) {
      const parents = [['library', 'Library']];
      if (query || az || chapter) parents.push([here, 'Dictionary']);
      const topic = exact && chapterOf(exact);
      if (topic) parents.push([chapterURL(topic), topic.title]);
      const current = query ? (exact ? exact.term : 'Search') : chapter ? chapter.title : az ? 'A–Z' : 'Dictionary';
      trail.replaceChildren(breadcrumbs(parents, current));
    }
    function entry(t,open=false) {
      const c=chapterOf(t), i=c.entries.indexOf(t);
      const related=[c.entries[i-1],c.entries[i+1]].filter(Boolean);
      const card=h('details',{class:'term',open},h('summary',null,t.term),
        link(chapterURL(c), c.title,'book-trail'), h('p',null,t.definition),
        h('p',{class:'term-example'},h('b',null,'Example · '),t.example),
        h('p',null,h('b',null,'Watch for · '),t.pitfall),
        h('details',{class:'self-test'},h('summary',null,t.question),h('p',null,t.answer)),
        h('div',{class:'desk-links'},link(t.route,'Try it →'), link(termURL(t),'Permalink','book-trail')),
        related.length?h('div',{class:'related'},eyebrow('Read next'),related.map(v=>link(termURL(v),v.term,'book-trail'))):null);
      card.ontoggle=()=>{if(card.isConnected && card.open) save(t.term);};
      return card;
    }
    function save(open) {
      window.history.replaceState({...window.history.state,book:{query:input.value,open}},'');
    }
    function fill(restored) {
      const q=clean(input.value);
      const exact=terms.find(t=>clean(t.term)===q);
      updateTrail(q, exact);
      const found=q ? terms.filter(t=>matches(t,q) || (q.length>2 && clean(t.definition).includes(q))).sort((a,b)=>Number(b===exact)-Number(a===exact) || Number(matches(b,q))-Number(matches(a,q))) : chapter?.entries||terms;
      if(q || chapter || az) {
        const index = az && !q;
        const groups = index ? [...new Set(terms.map(t=>t.term[0].toUpperCase()))] : [];
        const rows=found.map(t=>entry(t,t.term===restored || !!q&&(t===exact||found.length===1)));
        body.replaceChildren(!q&&chapter?h('div',{class:'chapter-intro'},eyebrow(`Chapter ${number(chapters.indexOf(chapter))}`),h('h2',null,chapter.title),h('p',null,chapter.intro)):nullNode(),
          h('div',{class:'book-line'},h('span',{role:'status'},found.length?`${found.length} ${found.length===1?'entry':'entries'}`:'No match. Try “triad” or “beat”.'),
            q?h('button',{class:'btn',onclick:()=>{input.value='';save();fill();input.focus();}},'Clear search'):null),
          index?h('div',{class:'index-letters'},groups.map(letter=>h('button',{class:'btn',onclick:()=>{
            const el=rows[terms.findIndex(t=>t.term[0].toUpperCase()===letter)];el.scrollIntoView({block:'center'});el.querySelector('summary').focus({preventScroll:true});
          }},letter))):nullNode(),h('div',{class:'word-list'},rows),
          !q&&chapter&&chapters[chapters.indexOf(chapter)+1]?link(chapterURL(chapters[chapters.indexOf(chapter)+1]),'Next chapter →'):nullNode());
      } else {
        body.replaceChildren(formulas(),h('div',{class:'book-line'},h('h2',null,'By topic'),link(here+'/index',`A–Z · ${terms.length} terms`)),
          h('div',{class:'book-grid'},chapters.map((c,i)=>h('a',{class:'book-topic',href:'#/'+chapterURL(c)},
            h('span',{class:'folio'},number(i)),h('div',null,h('strong',null,c.title),note(c.entries.slice(0,2).map(t=>t.term).join(' · '))),h('span',{'aria-hidden':'true'},'→')))));
      }
    }
    function nullNode(){return document.createDocumentFragment();}
    input.oninput=()=>{save();fill();};fill(saved?.open);
    main.append(h('section',{class:'study handbook'},trail,
      h('h1',null,'Music dictionary'),input,body));
  }
  function current() {
    const data=store.get('course',{});
    const selected=Number.isInteger(data?.selected)&&paths[data.selected]?data.selected:0;
    const done=Array.isArray(data?.done)?[...new Set(data.done.filter(id=>typeof id==='string' && /^[0-8]\.[0-9]$/.test(id)))]:[];
    const last=Number.isInteger(data?.last)&&paths[selected].steps[data.last]?data.last:null;
    const positions={};
    paths.forEach((path,k)=>{
      const i=data?.positions?.[k];
      if(Number.isInteger(i)&&path.steps[i])positions[k]=i;
    });
    if(last!=null)positions[selected]=last;
    return {selected,done,last,positions};
  }
  const levels=['Foundations','Developing','Applied'];
  const groups=[[0,3,4],[1,5,7],[6,2,8]];
  const routeFor=(k,i)=>`train/path/${k}`+(i==null?'':`/${i}`);
  const completed=(data,k)=>paths[k].steps.filter((_,i)=>data.done.includes(`${k}.${i}`)).length;
  function pending(data,k){
    const i=data.positions[k];
    return i!=null && !data.done.includes(`${k}.${i}`) ? i : paths[k].steps.findIndex((_,j)=>!data.done.includes(`${k}.${j}`));
  }
  function lessonClick(k,i){
    const step=paths[k]?.steps[i];
    if(step?.route!=='tools/metronome')return null;
    const bpm=Number(step.task.match(/\b(\d+) BPM/i)?.[1]);
    if(!(bpm>=40 && bpm<=220))return null;
    return {step,bpm,back:routeFor(k,i),gap:/silent bars:? 3 \+ 1/i.test(step.task)?'3-1':'off',
      take:bass && i===9 && [1,2,4,5,6,7,8].includes(k)};
  }
  function ribbon(data,k){
    return h('span',{class:'course-ribbon','aria-hidden':'true'},paths[k].steps.map((_,j)=>h('i',{class:data.done.includes(`${k}.${j}`)?'checked':''})));
  }
  function pathCard() {
    const data=current(),k=data.selected, path=paths[k],i=pending(data,k);
    return h('a',{class:'path-card',href:'#/train/path'},h('div',null,eyebrow(`Learning paths · ${completed(data,k)}/${path.steps.length}`),
      h('strong',null,path.title),note(i<0?'Complete · Find another course':`Up next · ${path.steps[i].title}`)),h('span',{'aria-hidden':'true'},'→'));
  }
  function course(main, route, lesson) {
    const data=current();
    const root=h('section',{class:'study academy'});main.append(root);
    if (!/^[0-8]$/.test(route) || !paths[Number(route)]) {
      const k=data.selected, next=pending(data,k);
      root.append(GT.trainNav('path'),h('h1',null,'Learning paths'));
      if(next>=0) root.append(h('a',{class:'study-feature',href:'#/'+routeFor(k,next)},eyebrow(`${next||data.done.length?'Continue':'Start here'} · Lesson ${next+1} of ${paths[k].steps.length}`),
        h('strong',null,paths[k].steps[next].title),h('span',null,paths[k].title+'\u00a0→')));
      const tabs=h('div',{class:'desk-links','aria-label':'Filter courses'});
      const shelves=h('div',{class:'course-shelves'});
      const show=filter=>{
        [...tabs.children].forEach((el,i)=>el.setAttribute('aria-pressed',String(i===filter)));
        shelves.replaceChildren(...groups.flatMap((ids,g)=>filter && filter!==g+1?[]:[h('section',null,h('h2',null,levels[g]),
          h('div',{class:'course-grid'},ids.map(k=>{
            const path=paths[k];
            if(!path) return null;
            const n=completed(data,k),total=path.steps.length;
            return h('a',{class:'course-tile',href:'#/'+routeFor(k)},eyebrow(`Course ${number(groups.flat().indexOf(k))} · ${path.steps.reduce((a,t)=>a+t.minutes,0)} min`),
              h('strong',null,path.title),h('div',{class:'book-line'},ribbon(data,k),`${n} / ${total}`));
          })))]));
      };
      ['All',...levels].forEach((v,i)=>tabs.append(h('button',{class:'btn',onclick:()=>show(i)},v)));
      root.append(tabs,shelves);show(0);return;
    }
    const k=Number(route),path=paths[k],total=path.steps.length;
    const active=/^[0-9]$/.test(lesson)?Number(lesson):-1;
    if(path.steps[active]){
      data.selected=k;data.last=active;data.positions[k]=active;
    }
    const checked=i=>data.done.includes(`${k}.${i}`);
    const status=h('span',{role:'status'}),meter=ribbon(data,k);
    function update(){
      const n=completed(data,k);
      [...meter.children].forEach((el,i)=>el.classList.toggle('checked',checked(i)));
      status.textContent=(!path.steps[active] || remember('course',data))?`${n} / ${total} checked`:'Not saved · Check storage';
    }
    update();
    const bar=h('div',{class:'book-line'},meter,status);
    const parents = [['train', 'Train'], ['train/path', 'Paths']];
    if (path.steps[active]) parents.push([routeFor(k), 'Course outline']);
    root.append(breadcrumbs(parents, path.steps[active] ? `Lesson ${number(active)}` : 'Course outline'));
    if(!path.steps[active]) {
      const i=pending(data,k);
      root.append(eyebrow(`${levels[groups.findIndex(ids=>ids.includes(k))]} · ${total} lessons`),h('h1',null,path.title),h('p',null,path.description),bar,
        link(routeFor(k,Math.max(i,0)),i<0?'Review from the start':i===0?'Start course →':`Continue · Lesson ${i+1} →`,'btn btn-primary'));
      path.steps.forEach((s,j)=>{
        if(j===0||j===3||j===7)root.append(h('h2',null,j===0?'Get started':j===3?'Build control':'Put it together'));
        root.append(h('a',{class:'lesson-row',href:'#/'+routeFor(k,j)},h('span',{class:'folio'},checked(j)?'✓':number(j)),h('strong',null,s.title),h('small',null,`${s.minutes} min`)));
      }); return;
    }
    const step=path.steps[active],key=`${k}.${active}`;
    const click=lessonClick(k,active);
    const check=h('input',{type:'checkbox',class:'lesson-check',checked:checked(active),onchange:()=>{
      data.done=data.done.filter(id=>id!==key);if(check.checked)data.done.push(key);update();
    }});
    const next=groups.flat()[groups.flat().indexOf(k)+1];
    root.append(eyebrow(`Lesson ${number(active)} / ${total} · ${step.minutes} min`),h('h1',null,step.title),note(path.title),bar,
      h('article',{class:'lesson-page'},h('p',null,step.why),h('h2',null,'Play'),h('p',null,step.task),
        link(click?`${step.route}/lesson/${k}/${active}`:step.route,click?`Open metronome · ${click.bpm} BPM →`:'Open practice →','btn btn-primary'),note('Use Back to return to this lesson.'),
        h('div',{class:'term-example'},h('b',null,'Listen for'),h('p',null,step.listen)),
        h('h2',null,'Troubleshoot'),h('p',null,step.fix),h('h2',null,'Try a variation'),h('p',null,step.transfer),
        h('label',{class:'check-card'},check,h('span',null,h('b',null,'Self-check'),h('p',null,step.pass)))),
      h('div',{class:'book-line'},link(routeFor(k,active?active-1:null),active?'‹ Previous':'Outline'),
        active+1<total?link(routeFor(k,active+1),'Next lesson →','btn btn-primary'):next!=null?link(routeFor(next),'Next course →'):link('train/path','All courses')));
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
  GT.studio = { bookmark,desk,search,glossary,course,lessonClick,pathCard,recap,history };
})(window.GT);
