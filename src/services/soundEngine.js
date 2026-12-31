/**
 * Mechanical Vintage Typewriter & Ambient Atmosphere Audio Engine (Howler.js).
 * Uses real recorded mechanical typewriter samples for keypress/space and
 * carriage return (rotating multi-instance pools for crisp overlapping typing,
 * with synthesized WAV fallback if samples fail to load).
 * Keypress & return samples are from bozdoz/typewritesomething (MIT License).
 * Also generates offline-safe synthesized WAV buffers for:
 *  - Brass margin bell, paper feed/roller, fold/unfold, locked-key thud, wax seal stamp
 *  - Looping ambient room soundscapes: Rain, Ticking Clock, Fireplace
 */

import { Howl, Howler } from 'howler';

const AUDIO_BASE = `${import.meta.env.BASE_URL || '/'}audio/`;

/**
 * Rotates multiple Howl instances so rapid overlapping keystrokes
 * play naturally without cutting off previous sounds.
 */
class MultiAudioPool {
  constructor(src, { instances = 7, volume = 0.95, fallback = null } = {}) {
    this.instances = instances;
    this.current = 0;
    this.failed = false;
    this.fallback = fallback;
    this.pool = Array.from({ length: instances }, () => {
      return new Howl({
        src: [src],
        format: ['mp3'],
        volume,
        preload: true,
        onloaderror: () => {
          this.failed = true;
        },
      });
    });
  }

  play() {
    if (this.failed && this.fallback) {
      this.fallback.play();
      return;
    }
    this.current = (this.current + 1) % this.instances;
    const sound = this.pool[this.current];
    sound.rate(1);
    sound.play();
  }
}

const SAMPLE_RATE = 44100;

function seededNoise(seed) {
  let x = seed % 2147483647;
  if (x <= 0) x += 2147483646;
  return () => {
    x = (x * 16807) % 2147483647;
    return (x - 1) / 1073741823.5 - 1;
  };
}

function encodeWavBlobUrl(samples) {
  const numChannels = 1;
  const bytesPerSample = 2;
  const blockAlign = numChannels * bytesPerSample;
  const byteRate = SAMPLE_RATE * blockAlign;
  const dataSize = samples.length * bytesPerSample;
  const buffer = new ArrayBuffer(44 + dataSize);
  const view = new DataView(buffer);

  const writeString = (offset, str) => {
    for (let i = 0; i < str.length; i += 1) {
      view.setUint8(offset + i, str.charCodeAt(i));
    }
  };

  writeString(0, 'RIFF');
  view.setUint32(4, 36 + dataSize, true);
  writeString(8, 'WAVE');
  writeString(12, 'fmt ');
  view.setUint32(16, 16, true);
  view.setUint16(20, 1, true);
  view.setUint16(22, numChannels, true);
  view.setUint32(24, SAMPLE_RATE, true);
  view.setUint32(28, byteRate, true);
  view.setUint16(32, blockAlign, true);
  view.setUint16(34, 16, true);
  writeString(36, 'data');
  view.setUint32(40, dataSize, true);

  let offset = 44;
  for (let i = 0; i < samples.length; i += 1) {
    const clamped = Math.max(-1, Math.min(1, samples[i]));
    view.setInt16(offset, clamped < 0 ? clamped * 0x8000 : clamped * 0x7fff, true);
    offset += 2;
  }

  return URL.createObjectURL(new Blob([buffer], { type: 'audio/wav' }));
}

function makeBuffer(durationSec) {
  return new Float32Array(Math.floor(SAMPLE_RATE * durationSec));
}

function generateKeypress(variant = 0) {
  const buf = makeBuffer(0.09);
  const rand = seededNoise(1000 + variant * 197);
  const baseFreq = 190 + variant * 28;
  const metallicFreq = 2650 + variant * 310;
  let prev = 0;
  for (let i = 0; i < buf.length; i += 1) {
    const t = i / SAMPLE_RATE;
    const snapEnv = Math.exp(-t * 240);
    const noise = rand();
    const hpNoise = noise - prev * 0.72;
    prev = noise;
    const thump = Math.sin(2 * Math.PI * (baseFreq + Math.exp(-t * 110) * 140) * t) * Math.exp(-t * 68);
    const ping = Math.sin(2 * Math.PI * metallicFreq * t) * Math.exp(-t * 120) * 0.12;
    const dt = t - 0.021 - variant * 0.002;
    const secondary =
      dt > 0 ? (Math.sin(2 * Math.PI * 1420 * dt) * 0.18 + noise * 0.28) * Math.exp(-dt * 210) : 0;
    buf[i] = hpNoise * snapEnv * 0.62 + thump * 0.45 + ping + secondary * 0.55;
  }
  return buf;
}

function generateCarriageReturn() {
  const buf = makeBuffer(0.36);
  const rand = seededNoise(7731);
  for (let i = 0; i < buf.length; i += 1) {
    const t = i / SAMPLE_RATE;
    const n = rand();
    let sample = 0;
    if (t < 0.15) {
      const pulse = Math.pow(Math.max(0, Math.sin(2 * Math.PI * (92 + t * 180) * t)), 8);
      sample += (n * 0.45 + Math.sin(2 * Math.PI * 1980 * t) * 0.22) * pulse * 0.55;
    }
    sample += n * Math.exp(-Math.pow((t - 0.09) / 0.07, 2)) * 0.12;
    const dt = t - 0.175;
    if (dt > 0) {
      sample += Math.sin(2 * Math.PI * (108 + Math.exp(-dt * 90) * 75) * dt) * Math.exp(-dt * 42) * 0.65;
      sample += n * Math.exp(-dt * 140) * 0.38;
    }
    const dt2 = t - 0.23;
    if (dt2 > 0) {
      sample += (n * 0.35 + Math.sin(2 * Math.PI * 1650 * dt2) * 0.2) * Math.exp(-dt2 * 180) * 0.42;
    }
    buf[i] = sample;
  }
  return buf;
}

function generateMarginBell() {
  const buf = makeBuffer(0.95);
  for (let i = 0; i < buf.length; i += 1) {
    const t = i / SAMPLE_RATE;
    const attack = Math.min(1, t / 0.002);
    const strike =
      (Math.sin(2 * Math.PI * 2460 * t) * 0.5 +
        Math.sin(2 * Math.PI * 4930 * t) * 0.26 * Math.exp(-t * 6.5) +
        Math.sin(2 * Math.PI * 6120 * t) * 0.15 * Math.exp(-t * 11)) *
      Math.exp(-t * 3.8) *
      attack;
    buf[i] = strike * 0.52;
  }
  return buf;
}

function generatePaperFeed() {
  const buf = makeBuffer(0.58);
  const rand = seededNoise(9902);
  let lp = 0;
  let prev = 0;
  for (let i = 0; i < buf.length; i += 1) {
    const t = i / SAMPLE_RATE;
    const n = rand();
    lp = lp * 0.8 + n * 0.2;
    const hp = lp - prev * 0.85;
    prev = lp;
    const swooshEnv = Math.sin(Math.min(1, t / 0.46) * Math.PI);
    let ticks = 0;
    for (let k = 0; k < 5; k += 1) {
      const dt = t - (0.14 + k * 0.068);
      if (dt > 0 && dt < 0.03) {
        ticks += Math.sin(2 * Math.PI * 980 * dt) * Math.exp(-dt * 240) * 0.18;
      }
    }
    buf[i] = hp * swooshEnv * 0.72 + ticks;
  }
  return buf;
}

function generatePaperFold() {
  const buf = makeBuffer(0.65);
  const rand = seededNoise(31415);
  let lp = 0;
  let prev = 0;
  for (let i = 0; i < buf.length; i += 1) {
    const t = i / SAMPLE_RATE;
    const n = rand();
    lp = lp * 0.7 + n * 0.3;
    const crisp = lp - prev * 0.78;
    prev = lp;
    const f1 = Math.exp(-Math.pow((t - 0.13) / 0.045, 2));
    const f2 = Math.exp(-Math.pow((t - 0.38) / 0.05, 2));
    const rustle = Math.exp(-Math.pow((t - 0.56) / 0.04, 2)) * 0.45;
    buf[i] = crisp * (f1 * 0.85 + f2 * 0.92 + rustle) * 0.85;
  }
  return buf;
}

function generatePaperUnfold() {
  const buf = makeBuffer(0.42);
  const rand = seededNoise(27182);
  let lp = 0;
  let prev = 0;
  for (let i = 0; i < buf.length; i += 1) {
    const t = i / SAMPLE_RATE;
    const n = rand();
    lp = lp * 0.76 + n * 0.24;
    const rustle = lp - prev * 0.82;
    prev = lp;
    buf[i] = rustle * Math.sin(Math.min(1, t / 0.4) * Math.PI) * 0.72;
  }
  return buf;
}

function generateLockedKey() {
  const buf = makeBuffer(0.08);
  const rand = seededNoise(5050);
  for (let i = 0; i < buf.length; i += 1) {
    const t = i / SAMPLE_RATE;
    buf[i] =
      (Math.sin(2 * Math.PI * 165 * t) * Math.exp(-t * 95) * 0.55 +
        rand() * Math.exp(-t * 280) * 0.36 +
        Math.sin(2 * Math.PI * 640 * t) * Math.exp(-t * 140) * 0.2) *
      0.75;
  }
  return buf;
}

function generateWaxSealStamp() {
  const buf = makeBuffer(0.22);
  const rand = seededNoise(6161);
  let lp = 0;
  for (let i = 0; i < buf.length; i += 1) {
    const t = i / SAMPLE_RATE;
    const n = rand();
    lp = lp * 0.86 + n * 0.14;
    const thud = Math.sin(2 * Math.PI * (82 + Math.exp(-t * 48) * 60) * t) * Math.exp(-t * 28);
    const press = lp * Math.exp(-t * 22) * 0.36;
    buf[i] = (thud * 0.65 + press) * 0.72;
  }
  return buf;
}

/* ---------------- Ambient Loops ---------------- */

function generateAmbientRain() {
  // 4-second soft seamless rain on windowpane (filtered brown/pink noise + gentle drops)
  const buf = makeBuffer(4.0);
  const rand = seededNoise(88123);
  let lp1 = 0;
  let lp2 = 0;
  for (let i = 0; i < buf.length; i += 1) {
    const n = rand();
    lp1 = lp1 * 0.94 + n * 0.06;
    lp2 = lp2 * 0.72 + n * 0.28;
    const drop = Math.abs(n) > 0.996 ? n * 0.35 : 0;
    buf[i] = (lp1 * 0.52 + lp2 * 0.16 + drop) * 0.55;
  }
  // Short loop crossfade at edges so looping is click-free
  const fade = Math.floor(SAMPLE_RATE * 0.15);
  for (let i = 0; i < fade; i += 1) {
    const w = i / fade;
    buf[i] = buf[i] * w + buf[buf.length - fade + i] * (1 - w);
  }
  return buf;
}

function generateAmbientClock() {
  // 2-second steady mantel clock tick-tock
  const buf = makeBuffer(2.0);
  const rand = seededNoise(33219);
  const stampTick = (startSec, freq) => {
    const startIdx = Math.floor(startSec * SAMPLE_RATE);
    const len = Math.floor(0.055 * SAMPLE_RATE);
    for (let j = 0; j < len && startIdx + j < buf.length; j += 1) {
      const t = j / SAMPLE_RATE;
      const body = Math.sin(2 * Math.PI * freq * t) * Math.exp(-t * 165);
      const click = rand() * Math.exp(-t * 320) * 0.45;
      buf[startIdx + j] += (body * 0.5 + click) * 0.46;
    }
  };
  stampTick(0.12, 1380);
  stampTick(1.12, 1080);
  return buf;
}

function generateAmbientFireplace() {
  // 4.5-second warm hearth rumble + delicate wood crackles
  const buf = makeBuffer(4.5);
  const rand = seededNoise(55441);
  let rumble = 0;
  for (let i = 0; i < buf.length; i += 1) {
    const t = i / SAMPLE_RATE;
    const n = rand();
    rumble = rumble * 0.985 + n * 0.015;
    const swell = 0.72 + Math.sin(2 * Math.PI * 0.44 * t) * 0.18;
    buf[i] = rumble * 2.1 * swell;
  }
  // Sparse tiny crackling ember pops
  for (let k = 0; k < 26; k += 1) {
    const idx = Math.floor(Math.abs(rand()) * (buf.length - 600));
    const popAmp = 0.08 + Math.abs(rand()) * 0.18;
    for (let j = 0; j < 260 && idx + j < buf.length; j += 1) {
      const dt = j / SAMPLE_RATE;
      buf[idx + j] += rand() * Math.exp(-dt * 420) * popAmp;
    }
  }
  const fade = Math.floor(SAMPLE_RATE * 0.2);
  for (let i = 0; i < fade; i += 1) {
    const w = i / fade;
    buf[i] = buf[i] * w + buf[buf.length - fade + i] * (1 - w);
  }
  return buf;
}

class SoundEngine {
  constructor() {
    this.initialized = false;
    this.muted = false;
    this.activeAmbient = 'silent';
    this.sounds = {};
    this.ambientLoops = {};
  }

  init() {
    if (this.initialized) return;
    this.initialized = true;

    const createHowl = (samples, volume = 0.65, loop = false) =>
      new Howl({
        src: [encodeWavBlobUrl(samples)],
        format: ['wav'],
        volume,
        loop,
        preload: true,
      });

    this.sounds = {
      keyPool: new MultiAudioPool(`${AUDIO_BASE}keypress.mp3`, {
        instances: 7,
        volume: 0.95,
        fallback: createHowl(generateKeypress(0), 0.58),
      }),
      returnPool: new MultiAudioPool(`${AUDIO_BASE}return.mp3`, {
        instances: 2,
        volume: 0.85,
        fallback: createHowl(generateCarriageReturn(), 0.62),
      }),
      bell: createHowl(generateMarginBell(), 0.42),
      paperFeed: createHowl(generatePaperFeed(), 0.52),
      paperFold: createHowl(generatePaperFold(), 0.56),
      paperUnfold: createHowl(generatePaperUnfold(), 0.48),
      locked: createHowl(generateLockedKey(), 0.58),
      waxSeal: createHowl(generateWaxSealStamp(), 0.6),
    };

    this.ambientLoops = {
      rain: createHowl(generateAmbientRain(), 0.28, true),
      clock: createHowl(generateAmbientClock(), 0.34, true),
      fireplace: createHowl(generateAmbientFireplace(), 0.32, true),
    };

    if (this.activeAmbient !== 'silent' && !this.muted) {
      this._startAmbientLoop(this.activeAmbient);
    }
  }

  _startAmbientLoop(mode) {
    Object.entries(this.ambientLoops).forEach(([key, howl]) => {
      if (key === mode) {
        if (!howl.playing()) howl.play();
      } else if (howl.playing()) {
        howl.stop();
      }
    });
  }

  setAmbient(mode = 'silent', { autoInit = false } = {}) {
    this.activeAmbient = mode;
    if (!this.initialized) {
      if (autoInit) this.init();
      else return;
    }
    if (this.muted || mode === 'silent') {
      Object.values(this.ambientLoops).forEach((h) => h.stop());
      return;
    }
    this._startAmbientLoop(mode);
  }

  setMuted(muted) {
    this.muted = muted;
    Howler.mute(muted);
    if (this.initialized) {
      if (muted) {
        Object.values(this.ambientLoops).forEach((h) => h.stop());
      } else if (this.activeAmbient !== 'silent') {
        this._startAmbientLoop(this.activeAmbient);
      }
    }
  }

  _play(howl, rateMin = 0.96, rateMax = 1.04) {
    if (this.muted) return;
    this.init();
    if (!howl) return;
    howl.rate(rateMin + Math.random() * (rateMax - rateMin));
    howl.play();
  }

  playKey() {
    if (this.muted) return;
    this.init();
    this.sounds.keyPool?.play();
  }

  playSpace() {
    if (this.muted) return;
    this.init();
    this.sounds.keyPool?.play();
  }

  playCarriageReturn() {
    if (this.muted) return;
    this.init();
    this.sounds.returnPool?.play();
  }

  playBell() {
    this._play(this.sounds.bell, 0.99, 1.01);
  }

  playPaperFeed() {
    this._play(this.sounds.paperFeed, 0.97, 1.03);
  }

  playPaperFold() {
    this._play(this.sounds.paperFold, 0.96, 1.04);
  }

  playPaperUnfold() {
    this._play(this.sounds.paperUnfold, 0.96, 1.04);
  }

  playLocked() {
    this._play(this.sounds.locked, 0.92, 1.06);
  }

  playWaxSeal() {
    this._play(this.sounds.waxSeal, 0.97, 1.03);
  }
}

export const soundEngine = new SoundEngine();
