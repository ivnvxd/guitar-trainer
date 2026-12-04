// Run with: node tests/site.test.js
'use strict';
const assert = require('assert');
const fs = require('fs'), path = require('path');
const vm = require('vm');
const read = f => fs.readFileSync(path.join(__dirname, '..', f), 'utf8');
let checks = 0;

(async () => {
// The version that Settings shows matches the cache name of the service worker.
const sw = read('sw.js');
const version = read('js/core.js').match(/GT\.version = '([^']+)';/)[1];
assert.match(version, /^\d+\.\d+\.\d+$/, 'the version is major.minor.patch'); checks++;
assert.strictEqual(version, sw.match(/VERSION = 'guitar-trainer-([^']+)'/)[1], 'version in core.js and sw.js'); checks++;
// Activating this app only removes its own old caches, even when hosted beside another app.
{
  const deleted = [], listeners = {};
  const names = ['guitar-trainer-4.1.5', 'another-app-v2', 'shared-font-cache'];
  const context = {
    self: { addEventListener: (type, listener) => { listeners[type] = listener; }, clients: { claim: () => Promise.resolve() } },
    caches: { keys: () => Promise.resolve(names), delete: name => { deleted.push(name); return Promise.resolve(true); } },
    URL, fetch: () => Promise.reject(new Error('unused')), Response, setTimeout
  };
  vm.runInNewContext(sw, context);
  let activation;
  listeners.activate({ waitUntil: promise => { activation = promise; } });
  await activation;
  assert.deepStrictEqual(deleted, ['guitar-trainer-4.1.5'], 'activation deletes only an older Guitar Trainer cache'); checks++;
}
// A failed navigation request returns the cached app shell, so an offline reload can reopen the app.
{
  const listeners = {}, shell = new Response('<!doctype html><title>Guitar Trainer</title>', { status: 200 });
  const context = {
    self: { addEventListener: (type, listener) => { listeners[type] = listener; }, location: { origin: 'https://guitar.example' } },
    caches: { match: () => Promise.resolve(shell) },
    URL, fetch: () => Promise.reject(new Error('offline')), Response, setTimeout: () => 0
  };
  vm.runInNewContext(sw, context);
  let navigation;
  listeners.fetch({ request: { method: 'GET', url: 'https://guitar.example/', mode: 'navigate' }, respondWith: promise => { navigation = promise; } });
  const response = await navigation;
  assert.strictEqual(await response.text(), '<!doctype html><title>Guitar Trainer</title>', 'offline navigation uses the cached app shell'); checks++;
}
// Every script the page loads is in the offline cache.
const files = sw.match(/const FILES = \[([\s\S]*?)\];/)[1];
for (const [, src] of read('index.html').matchAll(/<script src="([^"]+)"/g)) { assert.ok(files.includes(`'${src}'`), `${src} is not in FILES of sw.js`); checks++; }

// Files that a page loads later are in the offline cache too.
for (const later of ['js/vendor/signalsmith-stretch.js', 'js/drumcut.js', 'js/mic-worklet.js', 'icon-maskable-512.png', 'css/bmc-button.png']) { assert.ok(files.includes(`'${later}'`), `${later} is not in FILES of sw.js`); checks++; }

// The download command of Slow down never uses an account: it starts with the options that keep cookies out.
const player = read('js/player.js');
assert.ok(player.includes("'yt-dlp --ignore-config --no-cookies --no-cookies-from-browser'"), 'the yt-dlp command starts with the options that keep cookies out'); checks++;
assert.ok(!/--cookies(-from-browser)?[ '=]/.test(player.replace(/--no-cookies(-from-browser)?/g, '')), 'no option gives yt-dlp cookies'); checks++;

// The bass site: tools/bass-site.js makes it from a copy of the files. The repo itself keeps the guitar site.
{
  const os = require('os'), { execFileSync, spawnSync } = require('child_process');
  const root = path.join(__dirname, '..'), script = path.join(root, 'tools', 'bass-site.js');
  // The start page is './' in FILES. The server sends index.html on to './', and a stored answer that was sent on
  // cannot open a page.
  assert.ok(files.includes("'./'") && !files.includes("'index.html'"), "FILES has './' and not index.html"); checks++;
  const list = [...files.matchAll(/'([^']+)'/g)].map(m => m[1]).filter(f => f !== './').concat('index.html');
  const copy = fs.mkdtempSync(path.join(os.tmpdir(), 'bass-site-'));
  try {
    for (const f of list) { fs.mkdirSync(path.dirname(path.join(copy, f)), { recursive: true }); fs.copyFileSync(path.join(root, f), path.join(copy, f)); }
    const before = read('index.html') + read('manifest.webmanifest');
    execFileSync('node', [script, copy], { stdio: 'pipe' });
    const page = fs.readFileSync(path.join(copy, 'index.html'), 'utf8'), manifest = JSON.parse(fs.readFileSync(path.join(copy, 'manifest.webmanifest'), 'utf8'));
    assert.match(page, /<html lang="en" data-instrument="bass">/, 'the bass start file has the mark that the scripts read'); checks++;
    assert.match(page, /<title>Bass Trainer<\/title>/, 'the bass start file has the bass title'); checks++;
    assert.ok(!/guitar/i.test(page.replace(/<script[\s\S]*?<\/script>/g, '').replace(/<!--[\s\S]*?-->/g, '')), 'the bass start file does not say guitar'); checks++;
    assert.match(page, /property="og:url" content="https:\/\/bass\.ivnv\.io\/"/, 'the link preview has the bass address'); checks++;
    assert.ok(!page.includes('guitar.ivnv.io'), 'the bass start file does not name the guitar address'); checks++;
    assert.strictEqual(manifest.name, 'Bass Trainer'); checks++;
    assert.ok(!/guitar/i.test(JSON.stringify(manifest)), 'the bass manifest does not say guitar'); checks++;
    assert.strictEqual(manifest.icons.length, JSON.parse(read('manifest.webmanifest')).icons.length, 'the bass manifest keeps the icon list'); checks++;
    assert.strictEqual(read('index.html') + read('manifest.webmanifest'), before, 'the files of the repo stay as they are'); checks++;
    for (const f of list) { assert.ok(fs.existsSync(path.join(copy, f)), `${f} of FILES is in the bass copy`); checks++; }
    // The bass icons take the names of the guitar icons, and the top bar has the bass mark.
    for (const f of ['icon.svg', 'icon-192.png', 'icon-512.png', 'icon-maskable-512.png']) {
      assert.ok(list.includes(f), `${f} is in FILES of sw.js`); checks++;
      assert.ok(fs.readFileSync(path.join(copy, f)).equals(fs.readFileSync(path.join(root, 'tools', 'bass', f))), `${f} of the bass copy is the bass icon`); checks++;
      assert.ok(!fs.readFileSync(path.join(root, f)).equals(fs.readFileSync(path.join(root, 'tools', 'bass', f))), `${f} of the repo is the guitar icon`); checks++;
    }
    assert.strictEqual((page.match(/<svg class="brand-mark"/g) || []).length, 1, 'one brand mark in the bass start file'); checks++;
    assert.ok(page.includes(fs.readFileSync(path.join(root, 'tools', 'bass', 'brand-mark.svg'), 'utf8').trim()), 'the top bar of the bass site has the bass mark'); checks++;
    assert.ok(/<svg class="brand-mark"[\s\S]*?<\/svg>/.exec(read('index.html'))[0].includes('#fab387') && !read('index.html').includes('#cba6f7'), 'the top bar of the repo has the guitar mark'); checks++;
    // The menu of the top bar and the button in About draw the same two logos.
    for (const mark of [read('index.html').match(/<svg class="brand-mark"[\s\S]*?<\/svg>/)[0], fs.readFileSync(path.join(root, 'tools', 'bass', 'brand-mark.svg'), 'utf8').trim()]) {
      assert.ok(read('js/core.js').includes(`'${mark}'`), 'the scripts have the logo of each site as its top bar shows it'); checks++;
    }
    // The bass site has the mauve accent, the guitar site peach: in the icon, in the top bar and in the style sheet.
    for (const f of ['icon.svg', 'brand-mark.svg']) {
      const mark = fs.readFileSync(path.join(root, 'tools', 'bass', f), 'utf8');
      assert.ok(mark.includes('#cba6f7') && mark.includes('#8839ef') && !mark.includes('#fab387') && !mark.includes('#fe640b'), `${f} of the bass site is mauve`); checks++;
    }
    assert.ok(read('icon.svg').includes('#fab387') && !read('icon.svg').includes('#cba6f7'), 'the icon of the guitar site is peach'); checks++;
    const bassStyle = /:root\[data-instrument="bass"\] \{([^}]+)\}/.exec(read('css/app.css'));
    assert.ok(bassStyle && /--accent: #cba6f7;/.test(bassStyle[1]) && /--root: #cba6f7;/.test(bassStyle[1]) && /--fifth: #fab387;/.test(bassStyle[1]), 'the bass site swaps the colors of the root and the fifth'); checks++;
    // A second run finds no guitar texts, and says so: it must not pass in silence.
    assert.notStrictEqual(spawnSync('node', [script, copy], { stdio: 'pipe' }).status, 0, 'a second run on the same copy is an error'); checks++;
    assert.notStrictEqual(spawnSync('node', [script], { stdio: 'pipe' }).status, 0, 'a run without a folder is an error'); checks++;
    assert.strictEqual(read('index.html') + read('manifest.webmanifest'), before, 'a run without a folder changes nothing'); checks++;
  } finally { fs.rmSync(copy, { recursive: true, force: true }); }
}
// The two sites live at guitar.ivnv.io and bass.ivnv.io, and each one names the other. No file names the old address.
assert.match(read('index.html'), /property="og:url" content="https:\/\/guitar\.ivnv\.io\/"/, 'the link preview of the guitar site has its address'); checks++;
for (const f of ['index.html', 'manifest.webmanifest', 'sw.js', 'README.md', 'tools/bass-site.js'].concat(fs.readdirSync(path.join(__dirname, '..', 'js')).filter(x => x.endsWith('.js')).map(x => 'js/' + x))) { assert.ok(!read(f).includes('ivnv.dev'), `${f} does not name the old address`); checks++; }
assert.ok(read('js/core.js').includes("href: 'https://guitar.ivnv.io/'") && read('js/core.js').includes("href: 'https://bass.ivnv.io/'"), 'core.js has the addresses of both sites'); checks++;
// The scripts read the instrument from the mark, and the repo files carry no mark: they are the guitar site.
assert.ok(!read('index.html').includes('data-instrument'), 'index.html of the repo has no instrument mark'); checks++;
assert.ok(read('js/core.js').includes("document.documentElement.dataset.instrument === 'bass'"), 'core.js reads the mark'); checks++;

// Dot colors. Each theme has 12 note colors, C first, and the ink on a color is the more readable of dark and white.
{
  const core = read('js/core.js');
  for (const theme of ['dark', 'light']) {
    const list = core.match(new RegExp(`${theme}: \\[([^\\]]+)\\]`))[1].match(/'#[0-9a-f]{6}'/g);
    assert.strictEqual(list.length, 12, `12 note colors in the ${theme} theme`); checks++;
    assert.strictEqual(new Set(list).size, 12, `the note colors of the ${theme} theme differ`); checks++;
  }
  const inkOn = new Function(`${core.match(/  function inkOn\(hex\) \{[\s\S]*?\n  \}/)[0]}; return inkOn;`)();
  for (const [color, ink] of [['#ffffff', '#11111b'], ['#000000', '#ffffff'], ['#f9e2af', '#11111b'], ['#1e66f5', '#ffffff'], ['#d20f39', '#ffffff'], ['#a6e3a1', '#11111b']]) {
    assert.strictEqual(inkOn(color), ink, `the ink on ${color}`); checks++;
  }
  // A color chosen in Settings brings its own ink. Without one, each kind keeps the ink of the theme.
  const css = read('css/app.css');
  for (const k of ['root', 'third', 'fifth', 'seventh', 'other']) { assert.ok(css.includes(`--ink: var(--ink-${k}, `), `the ${k} dot reads --ink-${k}`); checks++; }
  // By note, a dot of a degree takes the color of its note. A dot that marks an answer keeps its color.
  const win = { GT: { settings: { dotColors: 'note' } } };
  vm.runInNewContext(read('js/fretboard.js'), { window: win });
  const FB = win.GT.fretboard;
  assert.strictEqual(FB.dotClass('third', 64), 'fb-n4', 'E takes the fifth note color'); checks++;
  assert.strictEqual(FB.dotClass(undefined, 11), 'fb-n11', 'a dot without a kind takes the color of B'); checks++;
  for (const kind of ['correct', 'wrong', 'target', 'ghost', 'muted']) { assert.strictEqual(FB.dotClass(kind, 60), `fb-${kind}`, `a ${kind} dot keeps its color`); checks++; }
  win.GT.settings.dotColors = 'degree';
  assert.strictEqual(FB.dotClass('root', 60), 'fb-root', 'By degree, a dot keeps the color of its degree'); checks++;
  assert.strictEqual(FB.dotClass(undefined, 60), 'fb-tone', 'By degree, a dot without a kind is a tone'); checks++;
  for (let pc = 0; pc < 12; pc++) { assert.ok(css.includes(`.fb-n${pc} { --c: var(--n${pc}); --ink: var(--n${pc}-ink);`), `the color class of note ${pc}`); checks++; }
  assert.strictEqual(FB.byNote('root', undefined), false, 'a tone without a pitch class keeps the color of its degree'); checks++;
}

console.log(`site: ${checks} checks passed`);
})();
