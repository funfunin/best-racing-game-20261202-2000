// Verge Racers: sound. Everything is synthesised with WebAudio oscillators and
// filtered noise — no audio files, no network.

/** Create the sound engine. It stays silent until the first user gesture. */
export function createAudio() {
  let ctx = null;
  let engineOsc = null;
  let engineGain = null;
  let noiseBuffer = null;
  let skidSrc = null;
  let skidGain = null;
  let muted = false;
  let started = false;

  function ensure() {
    if (started) return;
    started = true;
    try {
      ctx = new (window.AudioContext || window.webkitAudioContext)();
      noiseBuffer = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate);
      const data = noiseBuffer.getChannelData(0);
      for (let i = 0; i < data.length; i += 1) data[i] = Math.random() * 2 - 1;
      engineOsc = ctx.createOscillator();
      engineOsc.type = 'sawtooth';
      engineOsc.frequency.value = 60;
      const filter = ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.value = 420;
      engineGain = ctx.createGain();
      engineGain.gain.value = 0;
      engineOsc.connect(filter).connect(engineGain).connect(ctx.destination);
      engineOsc.start();
    } catch {
      ctx = null;
    }
  }

  function beep(freq, dur, type, vol, when = 0) {
    if (!ctx || muted) return;
    const t = ctx.currentTime + when;
    const o = ctx.createOscillator();
    const g = ctx.createGain();
    o.type = type;
    o.frequency.value = freq;
    g.gain.setValueAtTime(vol, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + dur);
    o.connect(g).connect(ctx.destination);
    o.start(t);
    o.stop(t + dur + 0.02);
  }

  return {
    unlock() { ensure(); if (ctx && ctx.state === 'suspended') ctx.resume(); },
    setMuted(m) { muted = m; if (engineGain) engineGain.gain.value = 0; },
    isMuted() { return muted; },
    /** Engine hum follows speed (0..1). */
    engine(speed01, racing) {
      if (!ctx || muted) return;
      const target = racing ? 0.045 + speed01 * 0.075 : 0;
      engineGain.gain.setTargetAtTime(target, ctx.currentTime, 0.08);
      engineOsc.frequency.setTargetAtTime(55 + speed01 * 165, ctx.currentTime, 0.06);
    },
    countBeep(final) {
      if (final) { beep(880, 0.35, 'square', 0.16); beep(1320, 0.4, 'square', 0.1, 0.02); }
      else beep(440, 0.16, 'square', 0.14);
    },
    click() { beep(660, 0.06, 'triangle', 0.12); },
    lap() { beep(740, 0.1, 'triangle', 0.14); beep(988, 0.16, 'triangle', 0.14, 0.09); },
    scrape() {
      if (!ctx || muted || skidSrc) return;
      skidSrc = ctx.createBufferSource();
      skidSrc.buffer = noiseBuffer;
      skidSrc.loop = true;
      const f = ctx.createBiquadFilter();
      f.type = 'bandpass'; f.frequency.value = 900; f.Q.value = 0.8;
      skidGain = ctx.createGain();
      skidGain.gain.value = 0.05;
      skidSrc.connect(f).connect(skidGain).connect(ctx.destination);
      skidSrc.start();
    },
    stopScrape() {
      if (skidSrc) { try { skidSrc.stop(); } catch { /* already stopped */ } skidSrc = null; }
    },
    fanfare() {
      [523, 659, 784, 1047].forEach((f, i) => beep(f, 0.22, 'triangle', 0.15, i * 0.11));
    },
    buy() { beep(988, 0.09, 'triangle', 0.13); beep(1319, 0.14, 'triangle', 0.13, 0.08); },
    denied() { beep(220, 0.18, 'square', 0.1); },
  };
}
