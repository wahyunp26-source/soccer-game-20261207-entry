// Night Strikers — every sound is synthesized with WebAudio.
// No audio files, no network: whistles are oscillators, kicks are filtered
// noise bursts, and the crowd is looped noise through a low-pass filter
// whose volume follows how excited the stadium is.

export function createSoundBank() {
  const bank = {
    context: null,
    master: null,
    crowdGain: null,
    crowdFilter: null,
    muted: false,
  };
  return bank;
}

// Must be called from a user gesture at least once; afterwards it is safe
// to call again (it no-ops when the context already exists).
export function unlockAudio(bank) {
  try {
    if (bank.context) {
      if (bank.context.state === 'suspended') void bank.context.resume();
      return;
    }
    const AudioContextClass = window.AudioContext || window.webkitAudioContext;
    if (!AudioContextClass) return;
    const context = new AudioContextClass();
    const master = context.createGain();
    master.gain.value = 0.5;
    master.connect(context.destination);
    bank.context = context;
    bank.master = master;
    startCrowdBed(bank);
  } catch (error) {
    // Sound is garnish: a browser without audio must never break the game.
    bank.context = null;
  }
}

function startCrowdBed(bank) {
  const context = bank.context;
  const length = context.sampleRate * 2;
  const buffer = context.createBuffer(1, length, context.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < length; i++) data[i] = Math.random() * 2 - 1;
  const source = context.createBufferSource();
  source.buffer = buffer;
  source.loop = true;
  const filter = context.createBiquadFilter();
  filter.type = 'lowpass';
  filter.frequency.value = 420;
  const gain = context.createGain();
  gain.gain.value = 0.035;
  source.connect(filter);
  filter.connect(gain);
  gain.connect(bank.master);
  source.start();
  bank.crowdGain = gain;
  bank.crowdFilter = filter;
}

// The murmur swells when the crowd is excited (near a goal, after a goal).
export function setCrowdExcitement(bank, excitement) {
  if (!bank.context || !bank.crowdGain) return;
  const target = 0.03 + 0.09 * Math.max(0, Math.min(1, excitement));
  bank.crowdGain.gain.setTargetAtTime(target, bank.context.currentTime, 0.4);
  if (bank.crowdFilter) {
    bank.crowdFilter.frequency.setTargetAtTime(420 + 900 * excitement, bank.context.currentTime, 0.4);
  }
}

function noiseBurst(bank, duration, filterFrequency, volume) {
  if (!bank.context) return;
  const context = bank.context;
  const length = Math.floor(context.sampleRate * duration);
  const buffer = context.createBuffer(1, length, context.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < length; i++) {
    data[i] = (Math.random() * 2 - 1) * (1 - i / length);
  }
  const source = context.createBufferSource();
  source.buffer = buffer;
  const filter = context.createBiquadFilter();
  filter.type = 'lowpass';
  filter.frequency.value = filterFrequency;
  const gain = context.createGain();
  gain.gain.value = volume;
  source.connect(filter);
  filter.connect(gain);
  gain.connect(bank.master);
  source.start();
}

function tone(bank, frequency, duration, volume, type) {
  if (!bank.context) return;
  const context = bank.context;
  const oscillator = context.createOscillator();
  oscillator.type = type || 'sine';
  oscillator.frequency.value = frequency;
  const gain = context.createGain();
  gain.gain.setValueAtTime(volume, context.currentTime);
  gain.gain.exponentialRampToValueAtTime(0.001, context.currentTime + duration);
  oscillator.connect(gain);
  gain.connect(bank.master);
  oscillator.start();
  oscillator.stop(context.currentTime + duration);
}

export function playKick(bank, power) {
  noiseBurst(bank, 0.09, 900 + 900 * power, 0.25 + 0.35 * power);
  tone(bank, 120 + 60 * power, 0.08, 0.18, 'triangle');
}

export function playPass(bank) {
  noiseBurst(bank, 0.06, 1400, 0.16);
}

export function playBounce(bank) {
  tone(bank, 180, 0.05, 0.08, 'sine');
}

export function playWhistle(bank, blasts) {
  if (!bank.context) return;
  const count = blasts || 1;
  for (let i = 0; i < count; i++) {
    const start = bank.context.currentTime + i * 0.28;
    const oscillator = bank.context.createOscillator();
    oscillator.type = 'square';
    oscillator.frequency.setValueAtTime(2350, start);
    oscillator.frequency.setValueAtTime(2100, start + 0.08);
    const gain = bank.context.createGain();
    gain.gain.setValueAtTime(0.0001, start);
    gain.gain.exponentialRampToValueAtTime(0.12, start + 0.02);
    gain.gain.setValueAtTime(0.12, start + 0.16);
    gain.gain.exponentialRampToValueAtTime(0.001, start + 0.22);
    oscillator.connect(gain);
    gain.connect(bank.master);
    oscillator.start(start);
    oscillator.stop(start + 0.24);
  }
}

// A goal cheer: a rising wash of filtered noise plus a happy little arpeggio.
export function playGoalCheer(bank) {
  noiseBurst(bank, 1.6, 2600, 0.5);
  const notes = [523, 659, 784, 1047];
  notes.forEach((frequency, i) => {
    setTimeout(() => tone(bank, frequency, 0.35, 0.12, 'triangle'), i * 90);
  });
}

export function playClick(bank) {
  tone(bank, 660, 0.06, 0.12, 'sine');
}
