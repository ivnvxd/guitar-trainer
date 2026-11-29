#!/usr/bin/env node
// Makes the bass site out of the files of the guitar site: node tools/bass-site.js <folder>
//
// The repo holds the guitar site. The bass site is the same files with another start file: its name, its text for
// search engines and link previews, and the mark data-instrument="bass" that the scripts read. This script writes
// those into the files of the folder you give, and it puts the bass icons of tools/bass in the place of the guitar
// icons. The bass project of the host copies the files of the site to the folder that it publishes, and then runs
// this script on that folder: node tools/bass-site.js dist
// It does nothing without a folder, so a run by mistake does not change the repo. It stops with an error when a
// text it must change is not there: a change of index.html must not give a bass site with guitar texts in silence.
'use strict';
const fs = require('fs'), path = require('path');

const dir = process.argv[2];
if (!dir) { console.error('Give the folder to change: node tools/bass-site.js <folder>'); process.exit(1); }

const NAME = 'Bass Trainer';
const TEXT = 'Bass theory on the neck: notes, intervals, scales, chord tones, bass lines and keys, with ear training and fretboard drills.';
const ADDRESS = 'https://bass.ivnv.dev/';

// Each change names how often its text is in the file. Another number is an error.
function change(file, steps) {
  const at = path.join(dir, file);
  let text = fs.readFileSync(at, 'utf8');
  for (const [from, to, times] of steps) {
    const found = text.split(from).length - 1;
    if (found !== times) throw new Error(`${file}: expected ${times} of "${from}", found ${found}`);
    text = text.split(from).join(to);
  }
  fs.writeFileSync(at, text);
}

const guitarText = /<meta name="description" content="([^"]+)">/.exec(fs.readFileSync(path.join(dir, 'index.html'), 'utf8'));
if (!guitarText) throw new Error('index.html: no description');
change('index.html', [
  ['<html lang="en">', '<html lang="en" data-instrument="bass">', 1],
  // The title, the name on a home screen, the two names of the link preview and the name in the top bar.
  ['Guitar Trainer', NAME, 5],
  // The description, and the description of the link preview.
  [guitarText[1], TEXT, 2],
  // The address and the picture of the link preview.
  ['https://guitar.ivnv.dev/', ADDRESS, 2]
]);

const manifest = JSON.parse(fs.readFileSync(path.join(dir, 'manifest.webmanifest'), 'utf8'));
Object.assign(manifest, { name: NAME, short_name: NAME, description: TEXT });
fs.writeFileSync(path.join(dir, 'manifest.webmanifest'), JSON.stringify(manifest, null, 2) + '\n');

// The icons keep their file names, so the manifest, the start file and the offline list of sw.js need no change.
const ICONS = ['icon.svg', 'icon-192.png', 'icon-512.png', 'icon-maskable-512.png'];
for (const file of ICONS) fs.copyFileSync(path.join(__dirname, 'bass', file), path.join(dir, file));
// The small icon in the top bar is drawn inside the start file.
const page = fs.readFileSync(path.join(dir, 'index.html'), 'utf8'), marks = page.match(/<svg class="brand-mark"[\s\S]*?<\/svg>/g) || [];
if (marks.length !== 1) throw new Error(`index.html: expected 1 brand mark, found ${marks.length}`);
fs.writeFileSync(path.join(dir, 'index.html'), page.replace(marks[0], fs.readFileSync(path.join(__dirname, 'bass', 'brand-mark.svg'), 'utf8').trim()));

console.log(`${NAME}: wrote index.html, manifest.webmanifest and the icons in ${path.resolve(dir)}`);
