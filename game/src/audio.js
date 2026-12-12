// audio.js — tiny WebAudio synth: no audio files, every sound is
// generated. A soft drone under the title, snaps and thuds in combat.

let ctx = null;
let muted = false;
let droneNodes = null;

function ensureContext() {
  if (!ctx) {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    ctx = new AC();
  }
  if (ctx.state === 'suspended') ctx.resume();
  return ctx;
}

export function setMuted(value) {
  muted = value;
  if (muted) stopDrone();
}

export function isMuted() {
  return muted;
}

function tone(freq, dur, type, gain, slideTo) {
  if (muted) return;
  const ac = ensureContext();
  if (!ac) return;
  const osc = ac.createOscillator();
  const amp = ac.createGain();
  osc.type = type || 'sine';
  osc.frequency.setValueAtTime(freq, ac.currentTime);
  if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, ac.currentTime + dur);
  amp.gain.setValueAtTime(gain || 0.08, ac.currentTime);
  amp.gain.exponentialRampToValueAtTime(0.0001, ac.currentTime + dur);
  osc.connect(amp).connect(ac.destination);
  osc.start();
  osc.stop(ac.currentTime + dur);
}

function noiseBurst(dur, gain, filterFreq) {
  if (muted) return;
  const ac = ensureContext();
  if (!ac) return;
  const buffer = ac.createBuffer(1, ac.sampleRate * dur, ac.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < data.length; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / data.length);
  const source = ac.createBufferSource();
  source.buffer = buffer;
  const filter = ac.createBiquadFilter();
  filter.type = 'lowpass';
  filter.frequency.value = filterFreq || 900;
  const amp = ac.createGain();
  amp.gain.value = gain || 0.12;
  source.connect(filter).connect(amp).connect(ac.destination);
  source.start();
}

export const sfx = {
  playCard() { tone(520, 0.12, 'triangle', 0.06, 760); noiseBurst(0.08, 0.04, 2400); },
  hit() { noiseBurst(0.14, 0.16, 700); tone(140, 0.16, 'sine', 0.12, 70); },
  bigHit() { noiseBurst(0.25, 0.22, 500); tone(90, 0.3, 'sine', 0.18, 45); },
  block() { tone(880, 0.1, 'square', 0.03, 660); },
  ward() { tone(660, 0.18, 'sine', 0.05, 990); },
  burn() { noiseBurst(0.3, 0.07, 1600); },
  heal() { tone(523, 0.2, 'sine', 0.05); setTimeout(() => tone(784, 0.25, 'sine', 0.05), 90); },
  coin() { tone(1320, 0.08, 'square', 0.025); setTimeout(() => tone(1760, 0.12, 'square', 0.025), 60); },
  death() { tone(300, 0.5, 'sawtooth', 0.05, 60); noiseBurst(0.4, 0.1, 400); },
  victory() {
    [523, 659, 784, 1046].forEach((f, i) =>
      setTimeout(() => tone(f, 0.35, 'triangle', 0.07), i * 130));
  },
  defeat() {
    [392, 330, 262, 196].forEach((f, i) =>
      setTimeout(() => tone(f, 0.45, 'triangle', 0.07), i * 180));
  },
  click() { tone(700, 0.05, 'triangle', 0.03); },
  turn() { tone(440, 0.1, 'sine', 0.04, 554); },
};

// Low ember drone for atmosphere; starts after first user gesture.
export function startDrone() {
  if (muted || droneNodes) return;
  const ac = ensureContext();
  if (!ac) return;
  const amp = ac.createGain();
  amp.gain.value = 0.0;
  amp.gain.linearRampToValueAtTime(0.035, ac.currentTime + 2.5);
  const oscA = ac.createOscillator();
  oscA.type = 'sine';
  oscA.frequency.value = 73.4; // D2
  const oscB = ac.createOscillator();
  oscB.type = 'sine';
  oscB.frequency.value = 110; // A2
  const lfo = ac.createOscillator();
  lfo.frequency.value = 0.07;
  const lfoAmp = ac.createGain();
  lfoAmp.gain.value = 0.015;
  lfo.connect(lfoAmp).connect(amp.gain);
  oscA.connect(amp);
  oscB.connect(amp);
  amp.connect(ac.destination);
  oscA.start();
  oscB.start();
  lfo.start();
  droneNodes = { amp, oscA, oscB, lfo };
}

export function stopDrone() {
  if (!droneNodes || !ctx) return;
  const nodes = droneNodes;
  droneNodes = null;
  nodes.amp.gain.linearRampToValueAtTime(0.0001, ctx.currentTime + 0.6);
  setTimeout(() => {
    try { nodes.oscA.stop(); nodes.oscB.stop(); nodes.lfo.stop(); } catch (err) { /* already stopped */ }
  }, 700);
}
