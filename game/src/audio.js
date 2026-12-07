// Sounds: tiny WebAudio synth, no files. One job: a kick thock, a whistle,
// and a crowd cheer — all generated, nothing downloaded.
export function createAudio() {
  let ctx = null;
  const audio = {
    enabled: true,
    ensure() {
      if (!ctx) {
        try { ctx = new (window.AudioContext || window.webkitAudioContext)(); } catch { ctx = null; }
      }
      if (ctx && ctx.state === 'suspended') void ctx.resume();
      return ctx;
    },
    blip(freq, dur, type = 'sine', gain = 0.12) {
      if (!audio.enabled) return;
      const c = audio.ensure();
      if (!c) return;
      const o = c.createOscillator();
      const g = c.createGain();
      o.type = type; o.frequency.value = freq;
      g.gain.setValueAtTime(gain, c.currentTime);
      g.gain.exponentialRampToValueAtTime(0.001, c.currentTime + dur);
      o.connect(g).connect(c.destination);
      o.start(); o.stop(c.currentTime + dur);
    },
    kick() { audio.blip(140, 0.09, 'triangle', 0.2); },
    whistle(long = false) {
      audio.blip(2200, long ? 0.5 : 0.16, 'square', 0.05);
      if (long) setTimeout(() => audio.blip(2200, 0.35, 'square', 0.05), 550);
    },
    cheer() {
      if (!audio.enabled) return;
      const c = audio.ensure();
      if (!c) return;
      // Cheer as a burst of filtered noise: a buffer of random samples.
      const len = Math.floor(c.sampleRate * 0.9);
      const buf = c.createBuffer(1, len, c.sampleRate);
      const data = buf.getChannelData(0);
      for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len) * 0.5;
      const src = c.createBufferSource();
      src.buffer = buf;
      const filter = c.createBiquadFilter();
      filter.type = 'bandpass'; filter.frequency.value = 900;
      const g = c.createGain();
      g.gain.value = 0.25;
      src.connect(filter).connect(g).connect(c.destination);
      src.start();
    },
  };
  return audio;
}
