/* Runs on the sound thread of the browser, for the drill that times your playing: it sends the sound of the
   microphone to the page in blocks of 1024 samples, each with the number of its first sample on the clock of the
   sounds. The page finds the note starts in them (noteStarts in rhythm.js). audio.js loads this file. */
registerProcessor('gt-blocks', class extends AudioWorkletProcessor {
  constructor() { super(); this.block = new Float32Array(1024); this.filled = 0; this.first = 0; }
  process(inputs) {
    const channels = inputs[0];
    if (!channels || !channels.length) return true;
    for (let i = 0; i < channels[0].length; i++) {
      if (!this.filled) this.first = currentFrame + i;
      // One channel out of all: a guitar in the second socket of a sound card is heard too.
      let v = 0;
      for (const ch of channels) v += ch[i];
      this.block[this.filled++] = v / channels.length;
      if (this.filled === this.block.length) {
        this.port.postMessage({ frame: this.first, samples: this.block }, [this.block.buffer]);
        this.block = new Float32Array(1024); this.filled = 0;
      }
    }
    return true;
  }
});
