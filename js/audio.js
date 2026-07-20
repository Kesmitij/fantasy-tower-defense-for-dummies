/**
 * Simple Web Audio cues — no external files required.
 */
(function (root) {
  'use strict';
  const FTDD = root.FTDD || (root.FTDD = {});

  let ctx = null;
  let enabled = true;

  function getCtx() {
    if (!enabled) return null;
    if (typeof AudioContext === 'undefined' && typeof webkitAudioContext === 'undefined') return null;
    if (!ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      ctx = new AC();
    }
    return ctx;
  }

  function beep(freq, dur, type, gain) {
    const c = getCtx();
    if (!c) return;
    try {
      if (c.state === 'suspended') c.resume();
      const o = c.createOscillator();
      const g = c.createGain();
      o.type = type || 'square';
      o.frequency.value = freq;
      g.gain.value = gain != null ? gain : 0.04;
      o.connect(g);
      g.connect(c.destination);
      const t0 = c.currentTime;
      g.gain.exponentialRampToValueAtTime(0.001, t0 + dur);
      o.start(t0);
      o.stop(t0 + dur);
    } catch (e) { /* */ }
  }

  FTDD.Audio = {
    setEnabled(v) {
      enabled = !!v;
    },
    isEnabled() {
      return enabled;
    },
    place() { beep(440, 0.08, 'triangle', 0.05); },
    shoot() { beep(660, 0.04, 'square', 0.025); },
    hit() { beep(220, 0.05, 'sawtooth', 0.03); },
    death() { beep(150, 0.12, 'triangle', 0.04); },
    upgrade() { beep(520, 0.06, 'sine', 0.05); beep(780, 0.1, 'sine', 0.04); },
    win() {
      beep(523, 0.12, 'sine', 0.05);
      setTimeout(() => beep(659, 0.12, 'sine', 0.05), 100);
      setTimeout(() => beep(784, 0.2, 'sine', 0.05), 200);
    },
    lose() { beep(200, 0.3, 'sawtooth', 0.05); },
    click() { beep(800, 0.03, 'square', 0.02); },
    wave() { beep(300, 0.1, 'triangle', 0.04); },
  };
})(typeof globalThis !== 'undefined' ? globalThis : this);
