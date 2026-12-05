# Guitar Trainer

Guitar Trainer is a guitar study site for the phone and the computer. It shows music theory on the neck, and it trains the ear and the hands with short daily drills. It also has the tools that you use with the guitar in your hands.

The site is live at <https://guitar.ivnv.io/>. The bass site is at <https://bass.ivnv.io/>.

Everything runs in the browser. The site has no server code, no build step and no account. It works offline after the first visit, and you can add it to the home screen. Progress and settings stay in the browser of one device.

## What is in it

- Library is the theory, on three shelves. The neck: notes, intervals, and "Name it", which names the chord of the notes that you tap. Melody: scales, arpeggios, and thirds and sixths. Chords and keys: chords with the CAGED shapes, triads, and keys with the circle of fifths. A search box reads chords and scales as guitarists write them, for example `C maj7` or `Am pentatonic`. Scales and keys play along with you.
- Train has drills in four tracks: ear, neck, keys and rhythm. Each drill asks again what you miss or answer slowly. Two drills listen to the guitar, through the microphone or from a sound card: one hears the notes that you play on the neck, and "Tap in time" hears when each note starts, so you can play a rhythm in place of taps. The rhythm drills have bars in 4/4, 3/4 and 6/8, from quarter notes to syncopation, and they keep how early or late your notes were: Progress shows your timing by the place of a note in the beat. A daily goal counts real practice time. A drill can run as a round of one minute with a best score. A routine is your own list of pages, drills and tools with minutes for each, and the site takes you from step to step.
- Tools has Slow down on top, the large tool for your own songs, and three shelves under it. Your chords: "Scales for chords" reads the chords that you type and names the scale to play over them, and "Chord to chord" plays them as triads, each in the nearest shape. Play along: strumming patterns and counting, and one-minute chord changes with your best number for each pair. Helpers: a tuner, and a metronome that keeps its click while you open other pages. Slow down plays a song file or a YouTube link. A file plays slower without a change of pitch or in another key, and you loop a part of it. The browser keeps a copy of each file that you open, so the song opens again from a list. For a file, it shows the chords and the key as a guess, and it tunes a recording that is not at the pitch of 440 Hz. A link opens the chords of the song in "Scales for chords".

Settings has the theme, the string count (6 or 7), the tuning, a capo, a left-handed neck, the voice of the sounds and the pitch of A. The tunings are the standard one, lower ones such as drop D, D standard and drop C, and open ones such as DADGAD and open G. The voices are a steel string, a nylon string, an electric guitar clean or with overdrive, and a soft tone. Each string count keeps its own tuning and its own progress of the neck drills.

## The bass site

The same files are also Bass Trainer, a site for the bass with 4 or 5 strings. It is not the guitar site with fewer strings. It has the pages that a bass player uses: scales and chord tones in one octave from the root, octaves and tenths, triads with their inversions, and keys with the roots of their chords on the neck. "Bass line through chords" makes a line through the chords that you type: roots, root and fifth, the two-beat, chord notes, the boogie, the box or a walking line, also over the 12-bar blues, with two chords in a bar where you want them. A band of drums and chords loops the line, and a switch takes the bass out so that you play it. "Counting and grooves" has bass rhythms by style, such as the shuffle and the bossa nova, over your own chords. The sounds are a bass string, plucked with the fingers or with a pick. Slow down has a switch "Bass line" that plays a song one octave higher and makes the sound above the bass quiet. The bass site has no chord shapes, no CAGED and no capo. The staff drill uses the bass clef.

The bass site has its own accent color, mauve, and its own icon. The guitar site has peach. On the bass site the root of a chord is mauve and the fifth is peach: the two swap their colors.

The repo holds the guitar site. One script makes the bass site from a copy of the files:

```
node tools/bass-site.js <folder>
```

It writes the name, the texts for search engines and link previews, and the mark `data-instrument="bass"` into `index.html` and `manifest.webmanifest` of that folder. The scripts of the site read the mark. It also puts the bass icons of `tools/bass/` in the place of the guitar icons. The script needs a folder, and it stops with an error when a text that it must change is not there.

To see the bass site on a computer, copy the files to a new folder, run the script on it, and serve that folder on a port of its own. The saved data of a site belongs to its address, so the two sites on one address and port would share their settings.

To publish the bass site, the host does the steps of the guitar site and then runs the script on the folder that it publishes, for example `node tools/bass-site.js dist`.

## Run it

Open `index.html` in a current browser. Offline use and the home-screen icon need HTTPS.

To publish the site, copy these files and folders to any static web host: `index.html`, `css/`, `fonts/`, `js/`, the four icon files, `manifest.webmanifest` and `sw.js`. The site works at the root of a domain and in a subfolder.

Each release has a version, major.minor.patch. `VERSION` in `sw.js` and `GT.version` in `js/core.js` must hold the same version.

## Download a YouTube video

A YouTube video plays only in YouTube's own frame, with few tools, and a web page cannot download it. A file gets every tool. So Slow down has a button "Download as a file" that shows one command for the video. You copy the command and run it in the Terminal of your computer. The file goes to your Downloads folder, and you drop it on the page.

The command needs three programs: [yt-dlp](https://github.com/yt-dlp/yt-dlp), [deno](https://deno.com/) and [ffmpeg](https://ffmpeg.org/). On a Mac with [Homebrew](https://brew.sh/):

```
brew install yt-dlp deno ffmpeg
```

Under the command, the site has the steps of the first install for someone who does not know the Terminal.

The command uses no YouTube account. Its options keep `yt-dlp` from the cookies of a browser. Nothing runs on a server. Downloading a video is against the terms of YouTube, so use it for yourself only.

## Tests

The tests need Node.js.

```
node tests/theory.test.js
node tests/rhythm.test.js
node tests/site.test.js
node tests/progress.test.js
node tests/player.test.js
```

## License

MIT. See [LICENSE](LICENSE).

The file `js/vendor/signalsmith-stretch.js` is Signalsmith Stretch by Geraint Luff / Signalsmith Audio Ltd. It has its own MIT license, at the top of that file.

## Support

Thank you for using this project! If you find it helpful and want to support my work, kindly consider buying me a coffee. Your support is greatly appreciated!

<a href="https://www.buymeacoffee.com/ivnvxd" target="_blank"><img src="https://cdn.buymeacoffee.com/buttons/v2/default-yellow.png" alt="Buy Me A Coffee" height="60" width="217"></a>

If you like the project, do not forget to give it a star! :star:
