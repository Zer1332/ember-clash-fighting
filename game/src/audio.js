// EMBER CLASH — audio.js
// One job: every sound in the game, synthesized with WebAudio oscillators
// and filtered noise. No audio files, no network. The context is created
// lazily on the first user gesture, so autoplay rules never block the game.

export class SoundBank {
  constructor() {
    this._ctx = null;
    this._master = null;
    this.enabled = true;
  }

  // Call from any user gesture (key, click) before playing sounds.
  unlock() {
    if (this._ctx) {
      if (this._ctx.state === 'suspended') void this._ctx.resume();
      return;
    }
    try {
      const Ctor = window.AudioContext || window.webkitAudioContext;
      if (!Ctor) return;
      this._ctx = new Ctor();
      this._master = this._ctx.createGain();
      this._master.gain.value = 0.35;
      this._master.connect(this._ctx.destination);
    } catch {
      this._ctx = null;
    }
  }

  _tone(freqStart, freqEnd, duration, type, volume) {
    if (!this._ctx || !this.enabled) return;
    const now = this._ctx.currentTime;
    const osc = this._ctx.createOscillator();
    const gain = this._ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freqStart, now);
    osc.frequency.exponentialRampToValueAtTime(Math.max(1, freqEnd), now + duration);
    gain.gain.setValueAtTime(volume, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + duration);
    osc.connect(gain);
    gain.connect(this._master);
    osc.start(now);
    osc.stop(now + duration + 0.02);
  }

  _noise(duration, volume, lowpassFreq) {
    if (!this._ctx || !this.enabled) return;
    const now = this._ctx.currentTime;
    const length = Math.max(1, Math.floor(this._ctx.sampleRate * duration));
    const buffer = this._ctx.createBuffer(1, length, this._ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < length; i += 1) data[i] = (Math.random() * 2 - 1) * (1 - i / length);
    const source = this._ctx.createBufferSource();
    source.buffer = buffer;
    const filter = this._ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = lowpassFreq;
    const gain = this._ctx.createGain();
    gain.gain.setValueAtTime(volume, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + duration);
    source.connect(filter);
    filter.connect(gain);
    gain.connect(this._master);
    source.start(now);
  }

  // A short thump; power 0..1 scales the weight of the hit.
  hit(power) {
    this._tone(160 + 60 * power, 55, 0.12, 'sine', 0.5 + 0.4 * power);
    this._noise(0.08, 0.25 + 0.35 * power, 900);
  }

  whiff() {
    this._noise(0.09, 0.12, 2400);
  }

  block() {
    this._tone(520, 380, 0.06, 'square', 0.14);
    this._noise(0.05, 0.1, 3200);
  }

  jump() {
    this._tone(240, 420, 0.1, 'sine', 0.12);
  }

  special() {
    this._tone(180, 720, 0.28, 'sawtooth', 0.2);
    this._noise(0.25, 0.18, 1800);
  }

  bell() {
    this._tone(880, 880, 0.5, 'sine', 0.22);
    this._tone(1320, 1320, 0.4, 'sine', 0.1);
  }

  ko() {
    this._tone(220, 38, 0.7, 'sawtooth', 0.4);
    this._noise(0.55, 0.5, 500);
    this._tone(90, 40, 0.6, 'sine', 0.5);
  }
}
