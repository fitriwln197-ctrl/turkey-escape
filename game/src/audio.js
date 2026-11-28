// All sound is synthesized with WebAudio: bleeps, chirps and a gobble made of quick
// descending notes. No audio files, nothing fetched. Audio starts on the first
// user gesture, as browsers require.

export function createAudio() {
  let ctx = null;
  let muted = false;

  function ensure() {
    if (!ctx) {
      try {
        const AudioContext = window.AudioContext || window.webkitAudioContext;
        ctx = new AudioContext();
      } catch {
        ctx = null;
      }
    }
    if (ctx && ctx.state === 'suspended') ctx.resume();
    return ctx;
  }

  function tone(freq, dur, type, gain, when = 0, slideTo = null) {
    const ac = ensure();
    if (!ac || muted) return;
    const t0 = ac.currentTime + when;
    const osc = ac.createOscillator();
    const g = ac.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t0);
    if (slideTo !== null) osc.frequency.exponentialRampToValueAtTime(Math.max(20, slideTo), t0 + dur);
    g.gain.setValueAtTime(0.0001, t0);
    g.gain.exponentialRampToValueAtTime(gain, t0 + 0.012);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    osc.connect(g).connect(ac.destination);
    osc.start(t0);
    osc.stop(t0 + dur + 0.05);
  }

  return {
    /** Call from any gesture so the context is allowed to start. */
    unlock() { ensure(); },
    toggleMute() { muted = !muted; return muted; },
    jump() { tone(420, 0.14, 'square', 0.10, 0, 760); },
    corn() {
      // A two-note chirp, the satisfying "pop" of a picked cob.
      tone(880, 0.07, 'sine', 0.14);
      tone(1320, 0.09, 'sine', 0.12, 0.06);
    },
    hit() {
      tone(180, 0.22, 'sawtooth', 0.16, 0, 70);
      tone(90, 0.25, 'triangle', 0.14, 0.02, 50);
    },
    spotted() {
      // Two alarmed notes when the farmer gets close.
      tone(660, 0.09, 'square', 0.10);
      tone(660, 0.09, 'square', 0.10, 0.12);
    },
    gobble() {
      // Gobble-gobble: a burst of quick descending quacks.
      const notes = [520, 430, 350, 300, 430, 330];
      notes.forEach((freq, i) => tone(freq, 0.09, 'square', 0.09, i * 0.075, freq * 0.7));
    },
    escape() {
      // A little autumn fanfare.
      [523, 659, 784, 1047].forEach((freq, i) => tone(freq, 0.22, 'triangle', 0.14, i * 0.11));
      tone(1319, 0.4, 'triangle', 0.12, 0.48);
    },
    caught() {
      // A sad slide down.
      [392, 370, 349, 311].forEach((freq, i) => tone(freq, 0.28, 'sawtooth', 0.10, i * 0.2));
    },
  };
}
