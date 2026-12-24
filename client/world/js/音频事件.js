import { 设置控制速率 } from './音频合成.js';
import { 脚步材质参数表, 事件音量表, 事件增益 } from '../../../shared/domain/手感参数.js';

const TAU = Math.PI * 2;
const finite = (value, fallback = 0) => Number.isFinite(value) ? value : fallback;
const clamp = (value, low = 0, high = 1) => Math.max(low, Math.min(high, finite(value)));
const smoothstep = (value) => { const x = clamp(value); return x * x * (3 - 2 * x); };

function randomSource(seed) {
  let state = (finite(seed, 1) * 2654435761) >>> 0;
  state = Math.imul(state ^ (state >>> 16), 0x7feb352d);
  state = Math.imul(state ^ (state >>> 15), 0x846ca68b);
  state ^= state >>> 16;
  return () => {
    state = (Math.imul(state, 1664525) + 1013904223) >>> 0;
    return state / 4294967296;
  };
}

function makeBuffer(ctx, duration, synthesize, peak = 0.6) {
  const buffer = ctx.createBuffer(1, Math.ceil(duration * ctx.sampleRate), ctx.sampleRate);
  const samples = buffer.getChannelData(0);
  let maximum = 0, mean = 0;
  for (let i = 0; i < samples.length; i++) {
    samples[i] = synthesize(i / ctx.sampleRate, i);
    mean += samples[i];
  }
  mean /= samples.length;
  for (let i = 0; i < samples.length; i++) {
    const fade = Math.min(1, i / (ctx.sampleRate * 0.002), (samples.length - 1 - i) / (ctx.sampleRate * 0.012));
    samples[i] = (samples[i] - mean) * fade;
    maximum = Math.max(maximum, Math.abs(samples[i]));
  }
  const scale = maximum > 0 ? peak / maximum : 0;
  for (let i = 0; i < samples.length; i++) samples[i] *= scale;
  return buffer;
}

function footstep(ctx, seed, 材质 = 脚步材质参数表.水泥) {
  const random = randomSource(seed);
  const soleTime = 0.024 + random() * 0.035;
  const scuffTime = soleTime + 0.025 + random() * 0.025;
  const contacts = Array.from({ length: 5 }, () => ({
    time: random() * 0.10, decay: (170 + random() * 300) * (材质.衰减 / 60), level: 0.025 + random() * 0.075
  }));
  const coefficients = [材质.低频, 材质.中频, 材质.高频].map((frequency) => 1 - Math.exp(-TAU * Math.min(frequency, ctx.sampleRate * 0.45) / ctx.sampleRate));
  const bands = [0, 0, 0];
  const heelDecay = 材质.衰减 * 1.75;
  const rollDecay = 材质.衰减 * 0.97;
  const scuffDecay = 材质.衰减 * 0.63;
  return makeBuffer(ctx, 0.23, (t) => {
    const noise = random() * 2 - 1;
    for (let i = 0; i < bands.length; i++) bands[i] += (noise - bands[i]) * coefficients[i];
    const body = bands[1] - bands[0], grit = bands[2] - bands[1];
    const heel = (1 - Math.exp(-t * 1900)) * Math.exp(-t * heelDecay);
    const sole = Math.max(0, t - soleTime);
    const roll = (1 - Math.exp(-sole * 1100)) * Math.exp(-sole * rollDecay);
    const scuff = Math.max(0, t - scuffTime);
    const drag = (1 - Math.exp(-scuff * 130)) * Math.exp(-scuff * scuffDecay);
    let fragments = 0;
    for (const contact of contacts) {
      if (t > contact.time) fragments += Math.exp(-(t - contact.time) * contact.decay) * contact.level;
    }
    return (bands[0] * 0.25 * 材质.低频权重 + body * 0.9 * 材质.中频权重 + grit * 0.55 * 材质.高频权重) * heel
      + (bands[0] * 0.3 * 材质.低频权重 + body * 0.65 * 材质.中频权重 + grit * 0.15 * 材质.高频权重) * roll
      + (grit * 0.22 * 材质.高频权重 + (noise - bands[2]) * 0.035) * drag + grit * fragments * 材质.高频权重;
  }, 0.55);
}

function speechFragment(ctx, speaker, seed, 短句 = false) {
  const random = randomSource(seed);
  const vowels = [[600, 1170, 2380], [470, 1740, 2460], [340, 2010, 2650], [470, 890, 2300], [420, 1450, 2350]];
  const duration = 短句 ? 0.24 + random() * 0.16 : 0.57 + random() * 0.28;
  const count = 短句 ? 1 + Math.floor(random() * 2) : 2 + Math.floor(random() * 3);
  const segments = Array.from({ length: count }, () => ({
    vowel: vowels[Math.floor(random() * vowels.length)], weight: 0.65 + random() * 0.7,
    consonant: Math.floor(random() * 5), transition: 0.028 + random() * 0.038,
    stress: 0.62 + random() * 0.38, pitch: 0.96 + random() * 0.1
  }));
  const weight = segments.reduce((sum, segment) => sum + segment.weight, 0);
  let cursor = 0;
  for (const segment of segments) {
    segment.start = cursor;
    segment.duration = duration * segment.weight / weight;
    cursor += segment.duration;
  }
  const resonators = [95, 135, 190].map((bandwidth, i) => {
    const radius = Math.exp(-Math.PI * bandwidth / ctx.sampleRate);
    return {
      radius, a: 0, b: radius * radius, gain: (1 - radius) * [1, 0.8, 0.36][i],
      frequency: segments[0].vowel[i] * speaker.formants, y1: 0, y2: 0
    };
  });
  const pitchFall = 0.08 + random() * 0.10;
  const open = 0.52 + speaker.breath * 0.5, closing = 0.19;
  const breathCoefficient = 1 - Math.exp(-TAU * 1600 / ctx.sampleRate);
  const outputCoefficient = 1 - Math.exp(-TAU * 2900 / ctx.sampleRate);
  const formantSmoothing = 1 - Math.exp(-32 / (ctx.sampleRate * 0.022));
  const prosodySmoothing = 1 - Math.exp(-1 / (ctx.sampleRate * 0.025));
  const nasal = [250, 1180, 2250];
  let phase = random(), lastFlow = 0, breath = 0, low = 0, output = 0;
  let segmentIndex = 0, jitter = 1, shimmer = 1, pitch = speaker.pitch, stress = segments[0].stress;
  return makeBuffer(ctx, duration, (t, sample) => {
    while (segmentIndex + 1 < count && t >= segments[segmentIndex + 1].start) segmentIndex++;
    const segment = segments[segmentIndex], previous = segments[Math.max(0, segmentIndex - 1)];
    const local = t - segment.start;
    const articulation = smoothstep(local / segment.transition);
    const voiced = segment.consonant === 0 ? 0.35 + articulation * 0.65
      : segment.consonant === 1 ? 0.7 + articulation * 0.3 : articulation;
    if (sample % 32 === 0) {
      for (let i = 0; i < resonators.length; i++) {
        const r = resonators[i];
        const from = segment.consonant === 0 ? nasal[i] : previous.vowel[i];
        const target = (from + (segment.vowel[i] - from) * articulation) * speaker.formants;
        r.frequency += (target - r.frequency) * formantSmoothing;
        r.a = 2 * r.radius * Math.cos(TAU * r.frequency / ctx.sampleRate);
      }
    }
    const noise = random() * 2 - 1;
    breath += (noise - breath) * breathCoefficient;
    low += (noise - low) * 0.025;
    pitch += (speaker.pitch * segment.pitch * (1.06 - pitchFall * t / duration) - pitch) * prosodySmoothing;
    stress += (segment.stress - stress) * prosodySmoothing;
    const fundamental = pitch * jitter * (1 + 0.014 * Math.sin(t * 21) + 0.008 * Math.sin(t * 37));
    phase += fundamental / ctx.sampleRate;
    if (phase >= 1) {
      phase -= 1;
      jitter = 0.991 + random() * 0.018;
      shimmer = 0.94 + random() * 0.12;
    }
    const flow = phase < open ? 0.5 - 0.5 * Math.cos(Math.PI * phase / open)
      : phase < open + closing ? Math.cos(Math.PI * 0.5 * (phase - open) / closing) : 0;
    const pulse = (flow - lastFlow) * ctx.sampleRate / (speaker.pitch * 8);
    lastFlow = flow;
    const excitation = pulse * shimmer * voiced + breath * speaker.breath * voiced;
    let vowel = 0;
    for (const r of resonators) {
      const y = excitation + r.a * r.y1 - r.b * r.y2;
      r.y2 = r.y1;
      r.y1 = y;
      vowel += y * r.gain;
    }
    const fricative = segment.consonant === 2 ? (breath - low) * 0.10 * (1 - articulation)
      : segment.consonant === 3 ? (noise - breath) * 0.10 * Math.exp(-Math.max(0, local - 0.012) * 180)
      : segment.consonant === 4 ? breath * 0.055 * (1 - articulation) : 0;
    const envelope = smoothstep(t / 0.025) * smoothstep((duration - t) / 0.085);
    output += ((vowel * stress + fricative) * envelope - output) * outputCoefficient;
    return output;
  }, 0.5);
}

function horn(ctx, duration, seed) {
  const random = randomSource(seed);
  const frequencies = [365 + random() * 45, 465 + random() * 55];
  const phases = [random(), random()];
  const delay = 0.006 + random() * 0.009;
  const harmonics = [0.52, 1, 0.65, 0.37, 0.24, 0.14, 0.085];
  let flutter = 0, air = 0;
  return makeBuffer(ctx, duration, (t) => {
    const noise = random() * 2 - 1;
    flutter += (noise - flutter) * 0.008;
    air += (noise - air) * 0.24;
    let tone = 0;
    for (let reed = 0; reed < 2; reed++) {
      const local = Math.max(0, t - reed * delay);
      const attack = 1 - Math.exp(-local * (reed ? 160 : 230));
      const settling = 1 - 0.065 * Math.exp(-local * 65);
      phases[reed] += frequencies[reed] * (settling + flutter * 0.045 + Math.sin(local * 71 + reed) * 0.0025) / ctx.sampleRate;
      let buzz = 0;
      for (let i = 0; i < harmonics.length; i++) buzz += Math.sin(TAU * phases[reed] * (i + 1)) * harmonics[i];
      tone += buzz * attack * (reed ? 0.83 : 1);
    }
    const release = smoothstep((duration - t) / 0.045);
    const chatter = (noise - air) * Math.exp(-t * 55) * 0.6;
    return (tone * (0.95 + flutter * 0.6) + air * 0.17 + chatter) * release;
  }, 0.7);
}

function crashBody(ctx, seed) {
  const random = randomSource(seed);
  const coefficients = [35, 200 + random() * 60, 800].map((frequency) => 1 - Math.exp(-TAU * frequency / ctx.sampleRate));
  const bands = [0, 0, 0];
  const rebound = 0.022 + random() * 0.028;
  const decay = 0.055 + random() * 0.020;
  return makeBuffer(ctx, 0.42, (t) => {
    const noise = random() * 2 - 1;
    for (let i = 0; i < bands.length; i++) bands[i] += (noise - bands[i]) * coefficients[i];
    const contact = (1 - Math.exp(-t * 1600)) * Math.exp(-t / decay);
    const second = Math.max(0, t - rebound);
    const compression = (1 - Math.exp(-second * 700)) * Math.exp(-second / 0.045);
    return (bands[1] - bands[0]) * (contact * 2.1 + compression * 0.8)
      + (bands[2] - bands[1]) * (contact * 0.75 + compression * 0.28);
  }, 0.7);
}

function crashMetal(ctx, seed) {
  const random = randomSource(seed);
  const creases = Array.from({ length: 10 }, () => ({
    time: 0.008 + random() ** 1.25 * 0.22,
    decay: 0.010 + random() * 0.026,
    level: 0.25 + random() * 0.65
  }));
  const modes = [180, 350, 650, 1050].map((frequency, i) => {
    const radius = Math.exp(-1 / (ctx.sampleRate * (0.004 + random() * 0.005)));
    const angle = TAU * frequency * (0.85 + random() * 0.3) / ctx.sampleRate;
    return { a: 2 * radius * Math.cos(angle), b: radius * radius,
      gain: 2 * (1 - radius) * Math.sin(angle) * [1, 0.85, 0.6, 0.3][i], y1: 0, y2: 0 };
  });
  const lowCoefficient = 1 - Math.exp(-TAU * 140 / ctx.sampleRate);
  const highCoefficient = 1 - Math.exp(-TAU * 2400 / ctx.sampleRate);
  let low = 0, high = 0;
  return makeBuffer(ctx, 0.43, (t) => {
    const noise = random() * 2 - 1;
    low += (noise - low) * lowCoefficient;
    high += (noise - high) * highCoefficient;
    let pressure = (1 - Math.exp(-t * 1800)) * Math.exp(-t / 0.025);
    for (const crease of creases) {
      const local = t - crease.time;
      if (local > 0) pressure += (1 - Math.exp(-local * 2200)) * Math.exp(-local / crease.decay) * crease.level;
    }
    const excitation = noise * pressure;
    let panel = 0;
    for (const mode of modes) {
      const y = excitation + mode.a * mode.y1 - mode.b * mode.y2;
      mode.y2 = mode.y1;
      mode.y1 = y;
      panel += y * mode.gain;
    }
    return panel * 0.35 + Math.tanh((high - low) * 2.4) * pressure * 0.75;
  }, 0.65);
}

function crashDebris(ctx, seed) {
  const random = randomSource(seed);
  const grains = Array.from({ length: 14 }, () => {
    const time = 0.015 + random() ** 1.7 * 0.51;
    return { time, frequency: 1400 + random() * 4300, decay: 0.003 + random() * 0.010,
      level: (0.25 + random() * 0.75) * (1 - time * 0.9) };
  });
  const coefficient = 1 - Math.exp(-TAU * 1100 / ctx.sampleRate);
  let low = 0;
  return makeBuffer(ctx, 0.67, (t) => {
    const noise = random() * 2 - 1;
    low += (noise - low) * coefficient;
    let fragments = 0;
    for (const grain of grains) {
      const local = t - grain.time;
      if (local <= 0 || local > grain.decay * 7) continue;
      const envelope = (1 - Math.exp(-local * 3500)) * Math.exp(-local / grain.decay) * grain.level;
      const ring = Math.sin(TAU * grain.frequency * local) + Math.sin(TAU * grain.frequency * 1.71 * local) * 0.3;
      fragments += ((noise - low) * 0.7 + ring * 0.16) * envelope;
    }
    return fragments;
  }, 0.55);
}

function shellTick(ctx, seed) {
  const random = randomSource(seed);
  const grains = Array.from({ length: 3 }, (_, i) => ({
    time: i * (0.016 + random() * 0.022),
    frequency: 2500 + random() * 3400,
    decay: 0.005 + random() * 0.009,
    level: (1 - i * 0.28) * (0.7 + random() * 0.3)
  }));
  return makeBuffer(ctx, 0.18, (t) => {
    let ring = 0;
    for (const grain of grains) {
      const local = t - grain.time;
      if (local <= 0 || local > grain.decay * 9) continue;
      const envelope = (1 - Math.exp(-local * 7000)) * Math.exp(-local / grain.decay) * grain.level;
      ring += (Math.sin(TAU * grain.frequency * local) + Math.sin(TAU * grain.frequency * 2.37 * local) * 0.32) * envelope;
    }
    return ring;
  }, 0.42);
}

function reloadSequence(ctx, seed) {
  const random = randomSource(seed);
  const steps = [
    { time: 0.015, frequency: 2100, decay: 0.007, level: 1.0, thump: 150 },
    { time: 0.13, frequency: 1200, decay: 0.012, level: 0.62, thump: 96 },
    { time: 0.31, frequency: 900, decay: 0.016, level: 1.05, thump: 120, scrape: true },
    { time: 0.42, frequency: 2400, decay: 0.006, level: 0.72, thump: 140 },
    { time: 0.57, frequency: 1750, decay: 0.012, level: 1.0, thump: 110, scrape: true }
  ];
  return makeBuffer(ctx, 0.78, (t) => {
    let out = 0;
    for (const step of steps) {
      const local = t - step.time;
      if (local <= 0) continue;
      const click = (1 - Math.exp(-local * 5200)) * Math.exp(-local / step.decay) * step.level;
      const noise = random() * 2 - 1;
      out += noise * click * 0.55;
      out += Math.sin(TAU * step.frequency * local) * click * 0.42;
      out += Math.sin(TAU * step.thump * local) * Math.exp(-local / 0.035) * step.level * 0.30;
      if (step.scrape) {
        const scrape = Math.max(0, local - 0.006);
        out += noise * Math.exp(-scrape / 0.018) * Math.exp(-scrape * 60) * 0.18;
      }
    }
    return out;
  }, 0.68);
}

function doorBuffer(ctx, seed, 开 = true) {
  const random = randomSource(seed);
  const squeakStart = 开 ? 0.03 : 0.16;
  const squeakDuration = 0.22 + random() * 0.09;
  const hinge = 320 + random() * 130;
  let phase = 0, low = 0, band = 0;
  const lowCoefficient = 1 - Math.exp(-TAU * 90 / ctx.sampleRate);
  const bandCoefficient = 1 - Math.exp(-TAU * 1500 / ctx.sampleRate);
  return makeBuffer(ctx, 0.52, (t) => {
    const noise = random() * 2 - 1;
    low += (noise - low) * lowCoefficient;
    band += (noise - band) * bandCoefficient;
    const local = t - squeakStart;
    let creak = 0;
    if (local > 0 && local < squeakDuration) {
      const progress = local / squeakDuration;
      const frequency = hinge * (1.05 - progress * 0.3) * (1 + Math.sin(local * 37) * 0.02);
      phase += frequency / ctx.sampleRate;
      const grain = Math.sin(TAU * phase) + Math.sin(TAU * phase * 2.03) * 0.4 + Math.sin(TAU * phase * 3.11) * 0.18;
      const envelope = Math.sin(Math.PI * progress) ** 1.4;
      creak = grain * envelope * (0.5 + (band - low) * 0.4);
    }
    const latchTime = 开 ? 0.01 : 0.4;
    const latch = Math.max(0, t - latchTime);
    const thud = (1 - Math.exp(-latch * 1600)) * Math.exp(-latch / 0.045);
    const latchClick = Math.exp(-Math.max(0, latch - 0.02) / 0.006) * (noise * 0.5 + Math.sin(TAU * 1900 * latch) * 0.5);
    return low * thud * 1.4 + creak * 0.6 + latchClick * 0.28 * (latch > 0.02 ? 1 : 0);
  }, 0.6);
}

function vehicleDoor(ctx, seed) {
  const random = randomSource(seed);
  let low = 0;
  const coefficient = 1 - Math.exp(-TAU * 70 / ctx.sampleRate);
  return makeBuffer(ctx, 0.42, (t) => {
    const noise = random() * 2 - 1;
    low += (noise - low) * coefficient;
    const close = Math.max(0, t - 0.10);
    const thud = (1 - Math.exp(-close * 900)) * Math.exp(-close / 0.075);
    const rattle = (1 - Math.exp(-close * 2200)) * Math.exp(-close / 0.02);
    const latch = Math.exp(-Math.max(0, t - 0.12) / 0.007) * (noise * 0.6 + Math.sin(TAU * 2400 * t) * 0.4);
    return low * thud * 2.1 + (noise - low) * rattle * 0.35 + latch * 0.22;
  }, 0.66);
}

function brakeSqueal(ctx, seed) {
  const random = randomSource(seed);
  const base = 1080 + random() * 340;
  let low = 0, band = 0;
  const lowCoefficient = 1 - Math.exp(-TAU * 260 / ctx.sampleRate);
  const bandCoefficient = 1 - Math.exp(-TAU * base / 220);
  let phase = 0;
  return makeBuffer(ctx, 0.62, (t) => {
    const noise = random() * 2 - 1;
    low += (noise - low) * lowCoefficient;
    band += (noise - band) * bandCoefficient;
    const slip = 0.18 + Math.min(0.72, t * 6);
    const wobble = 1 + Math.sin(t * 26 + Math.sin(t * 7) * 2) * 0.06;
    phase += base * wobble / ctx.sampleRate;
    const tone = Math.sin(TAU * phase) * 0.5 + Math.sin(TAU * phase * 1.5) * 0.22;
    const attack = 1 - Math.exp(-t * 90);
    const release = Math.exp(-t * 4.2) * smoothstep((0.62 - t) / 0.1);
    return ((band - low) * 0.9 + tone * 0.55) * slip * attack * release;
  }, 0.58);
}

function sirenWail(ctx, seed) {
  const random = randomSource(seed);
  const base = 1050 + random() * 120;
  const duration = 1.85;
  let phase = 0, air = 0;
  return makeBuffer(ctx, duration, (t) => {
    const noise = random() * 2 - 1;
    air += (noise - air) * 0.06;
    const progress = t / duration;
    const sweep = Math.sin(Math.PI * Math.min(1, progress * 1.15)) ** 0.7;
    const frequency = base * (0.86 + sweep * 0.28);
    phase += frequency / ctx.sampleRate;
    const tone = Math.sin(TAU * phase) + Math.sin(TAU * phase * 2) * 0.16 + Math.sin(TAU * phase * 3) * 0.05;
    const envelope = smoothstep(t / 0.28) * smoothstep((duration - t) / 0.42);
    return (tone * 0.8 + air * 0.35) * envelope;
  }, 0.5);
}

function chime(ctx, seed) {
  const random = randomSource(seed);
  const notes = [523.25, 659.25, 783.99].map((frequency, i) => ({ frequency, time: i * 0.13, level: 1 - i * 0.12 }));
  return makeBuffer(ctx, 1.1, (t) => {
    let out = 0;
    for (const note of notes) {
      const local = t - note.time;
      if (local <= 0) continue;
      const envelope = (1 - Math.exp(-local * 260)) * Math.exp(-local / 0.34) * note.level;
      out += (Math.sin(TAU * note.frequency * local) + Math.sin(TAU * note.frequency * 2.01 * local) * 0.3
        + Math.sin(TAU * note.frequency * 3.02 * local) * 0.12) * envelope;
    }
    return out + (random() * 2 - 1) * Math.exp(-t * 60) * 0.02;
  }, 0.62);
}

function missionStart(ctx, seed) {
  const random = randomSource(seed);
  const notes = [{ frequency: 659.25, time: 0, length: 0.16 }, { frequency: 880, time: 0.135, length: 0.24 }];
  return makeBuffer(ctx, 0.55, (t) => {
    let out = 0;
    for (const note of notes) {
      const local = t - note.time;
      if (local <= 0 || local > note.length) continue;
      const envelope = (1 - Math.exp(-local * 520)) * Math.exp(-local / (note.length * 0.5));
      out += (Math.sin(TAU * note.frequency * local) + Math.sin(TAU * note.frequency * 2 * local) * 0.26) * envelope;
    }
    return out + (random() * 2 - 1) * Math.exp(-t * 90) * 0.02;
  }, 0.55);
}

function missionFailed(ctx, seed) {
  const random = randomSource(seed);
  const notes = [{ frequency: 440, time: 0, length: 0.22 }, { frequency: 349.23, time: 0.16, length: 0.34 }];
  return makeBuffer(ctx, 0.8, (t) => {
    let out = 0;
    for (const note of notes) {
      const local = t - note.time;
      if (local <= 0 || local > note.length) continue;
      const envelope = (1 - Math.exp(-local * 300)) * Math.exp(-local / (note.length * 0.55));
      out += (Math.sin(TAU * note.frequency * local) + Math.sin(TAU * note.frequency * 1.5 * local) * 0.22) * envelope;
    }
    return out + (random() * 2 - 1) * Math.exp(-t * 60) * 0.03;
  }, 0.6);
}

function punchThud(ctx, seed) {
  const random = randomSource(seed);
  const coefficient = 1 - Math.exp(-TAU * (620 + random() * 320) / ctx.sampleRate);
  let band = 0;
  return makeBuffer(ctx, 0.24, (t) => {
    const noise = random() * 2 - 1;
    band += (noise - band) * coefficient;
    const contact = (1 - Math.exp(-t * 2400)) * Math.exp(-t / 0.035);
    const body = Math.sin(TAU * (124 - t * 96) * t) * Math.exp(-t * 44);
    const slap = band * Math.exp(-t / 0.015) * 0.42;
    return body * contact * 0.92 + slap;
  }, 0.62);
}

function pickupBlip(ctx, seed) {
  const random = randomSource(seed);
  const notes = [{ frequency: 880, time: 0, length: 0.08 }, { frequency: 1320, time: 0.075, length: 0.10 }];
  return makeBuffer(ctx, 0.3, (t) => {
    let out = 0;
    for (const note of notes) {
      const local = t - note.time;
      if (local <= 0 || local > note.length) continue;
      const envelope = (1 - Math.exp(-local * 900)) * Math.exp(-local / (note.length * 0.32));
      out += (Math.sin(TAU * note.frequency * local) + Math.sin(TAU * note.frequency * 2 * local) * 0.22) * envelope;
    }
    return out + (random() * 2 - 1) * Math.exp(-t * 120) * 0.03;
  }, 0.5);
}

function heavyThud(ctx, seed) {
  const random = randomSource(seed);
  const coefficient = 1 - Math.exp(-TAU * (260 + random() * 140) / ctx.sampleRate);
  let band = 0;
  return makeBuffer(ctx, 0.38, (t) => {
    const noise = random() * 2 - 1;
    band += (noise - band) * coefficient;
    const contact = (1 - Math.exp(-t * 1700)) * Math.exp(-t / 0.07);
    const body = Math.sin(TAU * (86 - t * 52) * t) * Math.exp(-t * 26);
    const crunch = band * Math.exp(-t / 0.024) * 0.55;
    return body * contact * 1.05 + crunch;
  }, 0.7);
}

function blockClank(ctx, seed) {
  const random = randomSource(seed);
  const modes = [1180, 1760, 2630].map((frequency, i) => ({
    frequency: frequency * (0.94 + random() * 0.12),
    decay: 0.035 + random() * 0.03,
    level: [1, 0.6, 0.35][i]
  }));
  return makeBuffer(ctx, 0.32, (t) => {
    const noise = random() * 2 - 1;
    let ring = 0;
    for (const mode of modes) {
      const envelope = (1 - Math.exp(-t * 3200)) * Math.exp(-t / mode.decay) * mode.level;
      ring += Math.sin(TAU * mode.frequency * t) * envelope;
    }
    return ring * 0.7 + noise * Math.exp(-t / 0.008) * 0.5;
  }, 0.55);
}

function perfectRing(ctx, seed) {
  const random = randomSource(seed);
  const notes = [1318.5, 1760, 2637].map((frequency, i) => ({ frequency, time: i * 0.035, decay: 0.16 + i * 0.04, level: 1 - i * 0.18 }));
  return makeBuffer(ctx, 0.62, (t) => {
    let out = 0;
    for (const note of notes) {
      const local = t - note.time;
      if (local <= 0) continue;
      const envelope = (1 - Math.exp(-local * 1400)) * Math.exp(-local / note.decay) * note.level;
      out += (Math.sin(TAU * note.frequency * local) + Math.sin(TAU * note.frequency * 2.01 * local) * 0.25) * envelope;
    }
    return out + (random() * 2 - 1) * Math.exp(-t * 90) * 0.02;
  }, 0.6);
}

function hurtThump(ctx, seed) {
  const random = randomSource(seed);
  const coefficient = 1 - Math.exp(-TAU * 420 / ctx.sampleRate);
  let band = 0;
  return makeBuffer(ctx, 0.3, (t) => {
    const noise = random() * 2 - 1;
    band += (noise - band) * coefficient;
    const contact = (1 - Math.exp(-t * 1200)) * Math.exp(-t / 0.055);
    const body = Math.sin(TAU * (108 - t * 70) * t) * Math.exp(-t * 34);
    return body * contact * 0.9 + band * Math.exp(-t / 0.02) * 0.4;
  }, 0.58);
}

function carjackRip(ctx, seed) {
  const random = randomSource(seed);
  const scrape = Array.from({ length: 5 }, (_, i) => ({
    time: 0.02 + i * 0.045 + random() * 0.02,
    decay: 0.02 + random() * 0.02,
    level: 0.5 + random() * 0.5
  }));
  let low = 0;
  const coefficient = 1 - Math.exp(-TAU * 120 / ctx.sampleRate);
  return makeBuffer(ctx, 0.72, (t) => {
    const noise = random() * 2 - 1;
    low += (noise - low) * coefficient;
    const yank = Math.max(0, t - 0.16);
    const thud = (1 - Math.exp(-yank * 900)) * Math.exp(-yank / 0.09);
    let grit = 0;
    for (const grain of scrape) {
      const local = t - grain.time;
      if (local <= 0) continue;
      grit += (noise - low) * Math.exp(-local / grain.decay) * grain.level;
    }
    return low * thud * 1.8 + grit * 0.35 + Math.sin(TAU * 240 * t) * Math.exp(-t * 18) * 0.12;
  }, 0.66);
}

function missionUpdateBlip(ctx, seed) {
  const random = randomSource(seed);
  const notes = [{ frequency: 783.99, time: 0, length: 0.09 }, { frequency: 1046.5, time: 0.085, length: 0.14 }];
  return makeBuffer(ctx, 0.36, (t) => {
    let out = 0;
    for (const note of notes) {
      const local = t - note.time;
      if (local <= 0 || local > note.length) continue;
      const envelope = (1 - Math.exp(-local * 700)) * Math.exp(-local / (note.length * 0.4));
      out += (Math.sin(TAU * note.frequency * local) + Math.sin(TAU * note.frequency * 2 * local) * 0.18) * envelope;
    }
    return out + (random() * 2 - 1) * Math.exp(-t * 110) * 0.02;
  }, 0.42);
}

function achievementFanfare(ctx, seed) {
  const random = randomSource(seed);
  const notes = [523.25, 659.25, 783.99, 1046.5].map((frequency, i) => ({ frequency, time: i * 0.11, length: 0.5 - i * 0.04, level: 1 - i * 0.08 }));
  return makeBuffer(ctx, 1.25, (t) => {
    let out = 0;
    for (const note of notes) {
      const local = t - note.time;
      if (local <= 0 || local > note.length) continue;
      const envelope = (1 - Math.exp(-local * 420)) * Math.exp(-local / (note.length * 0.45));
      out += (Math.sin(TAU * note.frequency * local) + Math.sin(TAU * note.frequency * 2.01 * local) * 0.28 + Math.sin(TAU * note.frequency * 3.02 * local) * 0.1) * envelope;
    }
    return out + (random() * 2 - 1) * Math.exp(-t * 70) * 0.02;
  }, 0.62);
}

function wantedSting(ctx, seed) {
  const random = randomSource(seed);
  const duration = 0.95;
  let phase = 0, air = 0;
  return makeBuffer(ctx, duration, (t) => {
    const noise = random() * 2 - 1;
    air += (noise - air) * 0.05;
    const sweep = Math.sin(Math.PI * Math.min(1, t / duration)) ** 0.6;
    const frequency = 620 + sweep * 320 + Math.sin(t * 34) * 18;
    phase += frequency / ctx.sampleRate;
    const tone = Math.sin(TAU * phase) + Math.sin(TAU * phase * 2) * 0.2 + Math.sin(TAU * phase * 3) * 0.08;
    const envelope = smoothstep(t / 0.08) * smoothstep((duration - t) / 0.22);
    return (tone * 0.72 + air * 0.3) * envelope;
  }, 0.55);
}

function gustBuffer(ctx) {
  const sampleRate = 8000, duration = 24;
  const buffer = ctx.createBuffer(1, sampleRate * duration, sampleRate);
  const data = buffer.getChannelData(0), random = randomSource(349);
  const fast = Array.from({ length: 48 }, () => random()), slow = Array.from({ length: 12 }, () => random());
  const interpolate = (knots, position) => {
    const index = Math.floor(position), t = position - index;
    const a = knots[(index + knots.length - 1) % knots.length], b = knots[index % knots.length];
    const c = knots[(index + 1) % knots.length], d = knots[(index + 2) % knots.length];
    return 0.5 * ((2 * b) + (-a + c) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (-a + 3 * b - 3 * c + d) * t * t * t);
  };
  for (let i = 0; i < data.length; i++) {
    const phase = i / data.length;
    data[i] = 0.38 + 0.54 * clamp(interpolate(fast, phase * fast.length) * 0.36 + interpolate(slow, phase * slow.length) * 0.64);
  }
  return buffer;
}

function signal(ctx, walk) {
  const random = randomSource(84);
  return makeBuffer(ctx, walk ? 0.5 : 0.09, (t) => {
    const local = walk ? t % 0.125 : t;
    if (local > 0.055) return 0;
    const attack = 1 - Math.exp(-local * 2500);
    const tone = Math.sin(TAU * 880 * local) + Math.sin(TAU * 1760 * local) * 0.27;
    return (tone * 0.8 + (random() * 2 - 1) * 0.15) * attack * Math.exp(-local * (walk ? 105 : 85));
  }, 0.45);
}

export function 创建事件音频资源(ctx, resources) {
  const speakers = [
    { pitch: 99, formants: 0.88, breath: 0.06 }, { pitch: 119, formants: 0.94, breath: 0.10 },
    { pitch: 143, formants: 1.00, breath: 0.08 }, { pitch: 166, formants: 1.04, breath: 0.12 },
    { pitch: 191, formants: 1.10, breath: 0.09 }, { pitch: 216, formants: 1.14, breath: 0.13 }
  ];
  const 闲聊音高 = [
    { pitch: 92, formants: 0.9, breath: 0.09 },
    { pitch: 132, formants: 1.0, breath: 0.1 },
    { pitch: 188, formants: 1.12, breath: 0.11 }
  ];
  return {
    ...resources,
    footsteps: Array.from({ length: 4 }, (_, i) => footstep(ctx, i + 1)),
    footstepsByMaterial: Object.fromEntries(Object.values(脚步材质参数表).map(参数 => [
      参数.材质, Array.from({ length: 4 }, (_, i) => footstep(ctx, i + 1, 参数))
    ])),
    syllables: speakers.map((speaker, voice) => Array.from({ length: 4 }, (_, i) => speechFragment(ctx, speaker, i + voice * 4 + 20))),
    chatter: 闲聊音高.map((speaker, tier) => Array.from({ length: 3 }, (_, i) => speechFragment(ctx, speaker, 64 + tier * 3 + i, true))),
    horns: [0.22, 0.37, 0.55].map((duration, i) => horn(ctx, duration, 17 + i)),
    crashes: {
      body: Array.from({ length: 3 }, (_, i) => crashBody(ctx, i + 301)),
      metal: Array.from({ length: 3 }, (_, i) => crashMetal(ctx, i + 401)),
      debris: Array.from({ length: 3 }, (_, i) => crashDebris(ctx, i + 501))
    },
    shells: Array.from({ length: 3 }, (_, i) => shellTick(ctx, i + 601)),
    reloads: [reloadSequence(ctx, 701), reloadSequence(ctx, 702)],
    doors: [doorBuffer(ctx, 801, true), doorBuffer(ctx, 802, false)],
    vehicleDoors: [vehicleDoor(ctx, 811), vehicleDoor(ctx, 812)],
    brakes: [brakeSqueal(ctx, 901), brakeSqueal(ctx, 902)],
    sirens: [sirenWail(ctx, 951), sirenWail(ctx, 952)],
    chimes: [chime(ctx, 971)],
    missionStarts: [missionStart(ctx, 991)],
    missionFailures: [missionFailed(ctx, 992)],
    pickups: [pickupBlip(ctx, 981)],
    punches: Array.from({ length: 2 }, (_, i) => punchThud(ctx, i + 1001)),
    heavyHits: Array.from({ length: 2 }, (_, i) => heavyThud(ctx, i + 1101)),
    blocks: Array.from({ length: 2 }, (_, i) => blockClank(ctx, i + 1201)),
    perfectBlocks: [perfectRing(ctx, 1301)],
    hurts: Array.from({ length: 2 }, (_, i) => hurtThump(ctx, i + 1401)),
    carjacks: [carjackRip(ctx, 1501)],
    missionUpdates: [missionUpdateBlip(ctx, 1601)],
    achievements: [achievementFanfare(ctx, 1701)],
    wanteds: [wantedSting(ctx, 1801)],
    gusts: gustBuffer(ctx),
    signalTick: signal(ctx, false),
    signalWalk: signal(ctx, true),
    gunshots: [0.16, 0.22, 0.3].map((duration, index) => makeBuffer(ctx, duration, (t) => {
      const random = randomSource(700 + index);
      const attack = Math.exp(-t * 95);
      const body = Math.sin(TAU * (105 - t * 160) * t) * Math.exp(-t * 26);
      const crack = (random() * 2 - 1) * Math.exp(-t * 150);
      const tail = (random() * 2 - 1) * Math.exp(-t * 18) * 0.18;
      return (body * 0.85 + crack * 0.7 + tail) * attack;
    }, 0.85))
  };
}

export function 播放事件音(ctx, resources, kind, output, options = {}) {
  const random = randomSource(options.seed);
  const start = Math.max(ctx.currentTime, finite(options.when, ctx.currentTime));
  const intensity = clamp(finite(options.intensity, 1));
  if (!Object.hasOwn(事件音量表, kind) || intensity === 0) return { endTime: start, dispose() {} };
  const gain = ctx.createGain();
  gain.gain.value = 事件增益(kind, intensity);
  gain.connect(output);
  const sources = new Map();
  let disposed = false;
  const release = (source) => {
    const envelope = sources.get(source);
    if (!envelope) return;
    source.onended = null;
    source.disconnect();
    envelope.disconnect();
    sources.delete(source);
    if (!sources.size) {
      disposed = true;
      gain.disconnect();
    }
  };
  const event = {
    endTime: start,
    dispose(immediate = false) {
      if (disposed) return;
      disposed = true;
      const now = ctx.currentTime;
      const fade = !immediate && ctx.state === 'running' ? 0.04 : 0;
      event.endTime = Math.min(event.endTime, now + fade);
      gain.gain.cancelScheduledValues(now);
      gain.gain.setTargetAtTime(0, now, 0.008);
      for (const source of sources.keys()) source.stop(now + fade);
      if (!fade) for (const source of sources.keys()) release(source);
    }
  };
  const play = (buffer, when, rate = 1, volume = 1) => {
    const source = ctx.createBufferSource();
    const envelope = ctx.createGain();
    source.buffer = buffer;
    source.playbackRate.value = rate;
    envelope.gain.value = volume;
    source.connect(envelope).connect(gain);
    sources.set(source, envelope);
    source.onended = () => release(source);
    const end = when + buffer.duration / rate;
    event.endTime = Math.max(event.endTime, end);
    source.start(when);
    source.stop(end);
    return end;
  };

  if (kind === 'footstep') {
    const 参数 = 脚步材质参数表[options.材质] ?? 脚步材质参数表.水泥;
    const 库 = resources.footstepsByMaterial?.[参数.材质] ?? resources.footsteps;
    const speed = clamp(Math.abs(finite(options.speed)) / 8);
    play(库[Math.floor(random() * 库.length)], start, 参数.步频 * (0.9 + random() * 0.17 + speed * 0.13), 参数.音量);
  } else if (kind === 'talk') {
    const identity = randomSource(finite(options.voiceSeed, finite(options.seed, 1)));
    const voice = resources.syllables[Math.floor(identity() * resources.syllables.length)];
    const pitch = 0.95 + identity() * 0.1;
    const count = random() < 0.65 ? 2 : 1;
    let when = start;
    let variant = Math.floor(random() * voice.length);
    for (let i = 0; i < count; i++) {
      const buffer = voice[variant];
      const end = play(buffer, when, pitch * (0.985 + random() * 0.03), 0.78 + random() * 0.22);
      when = end + 0.065 + random() * 0.13;
      variant = (variant + 1 + Math.floor(random() * (voice.length - 1))) % voice.length;
    }
  } else if (kind === 'chatter') {
    const tier = Math.floor(clamp(finite(options.tier, random())) * resources.chatter.length) % resources.chatter.length;
    const voice = resources.chatter[tier];
    const pitch = 0.96 + random() * 0.09;
    let when = start;
    const count = random() < 0.55 ? 2 : 1;
    for (let i = 0; i < count; i++) {
      const end = play(voice[Math.floor(random() * voice.length)], when, pitch * (0.98 + random() * 0.05), 0.72 + random() * 0.28);
      when = end + 0.05 + random() * 0.11;
    }
  } else if (kind === 'horn') {
    play(resources.horns[Math.floor(random() * resources.horns.length)], start, 0.94 + random() * 0.12);
  } else if (kind === 'crash') {
    const severity = clamp(finite(options.severity, intensity));
    const variant = Math.floor(random() * resources.crashes.body.length);
    const rate = (1.16 - severity * 0.24) * (0.96 + random() * 0.08);
    play(resources.crashes.body[variant], start, rate, 0.9 + severity * 0.1);
    play(resources.crashes.metal[variant], start + 0.003, rate, 0.04 + severity ** 1.4 * 0.56);
    if (severity > 0.6) {
      play(resources.crashes.debris[variant], start + 0.012, rate, (severity - 0.6) / 0.4 * 0.24);
    }
  } else if (kind === 'gunshot') {
    play(resources.gunshots[Math.floor(random() * resources.gunshots.length)], start, 0.94 + random() * 0.12);
  } else if (kind === 'shell') {
    play(resources.shells[Math.floor(random() * resources.shells.length)], start, 0.9 + random() * 0.24);
  } else if (kind === 'reload') {
    play(resources.reloads[Math.floor(random() * resources.reloads.length)], start, 0.96 + random() * 0.09);
  } else if (kind === 'door') {
    const index = options.开 === false ? 1 : 0;
    play(resources.doors[index], start, 0.95 + random() * 0.1);
  } else if (kind === 'enterVehicle' || kind === 'exitVehicle') {
    play(resources.vehicleDoors[kind === 'exitVehicle' ? 1 : 0], start, 0.96 + random() * 0.08);
  } else if (kind === 'brake') {
    play(resources.brakes[Math.floor(random() * resources.brakes.length)], start, clamp(finite(options.speed, 20) / 24, 0.72, 1.16));
  } else if (kind === 'sirenNear' || kind === 'sirenFar') {
    play(resources.sirens[Math.floor(random() * resources.sirens.length)], start, 0.94 + random() * 0.1);
  } else if (kind === 'mission') {
    play(resources.chimes[0], start);
  } else if (kind === 'missionStart') {
    play(resources.missionStarts[0], start);
  } else if (kind === 'missionFailed') {
    play(resources.missionFailures[0], start);
  } else if (kind === 'pickup') {
    play(resources.pickups[0], start, 0.97 + random() * 0.08);
  } else if (kind === 'punch') {
    play(resources.punches[Math.floor(random() * resources.punches.length)], start, 0.94 + random() * 0.12);
  } else if (kind === 'hitHeavy') {
    play(resources.heavyHits[Math.floor(random() * resources.heavyHits.length)], start, 0.94 + random() * 0.12);
  } else if (kind === 'block') {
    play(resources.blocks[Math.floor(random() * resources.blocks.length)], start, 0.96 + random() * 0.1);
  } else if (kind === 'perfectBlock') {
    play(resources.perfectBlocks[0], start, 0.98 + random() * 0.06);
  } else if (kind === 'hurt') {
    play(resources.hurts[Math.floor(random() * resources.hurts.length)], start, 0.95 + random() * 0.1);
  } else if (kind === 'carjack') {
    play(resources.carjacks[0], start, 0.96 + random() * 0.08);
  } else if (kind === 'missionUpdate') {
    play(resources.missionUpdates[0], start, 0.98 + random() * 0.05);
  } else if (kind === 'achievement') {
    play(resources.achievements[0], start);
  } else if (kind === 'wanted') {
    play(resources.wanteds[0], start, 0.97 + random() * 0.06);
  } else {
    play(options.walk ? resources.signalWalk : resources.signalTick, start);
  }
  return event;
}

function smoothParameter(parameter, timeConstant, epsilon = 0.0001) {
  let target = NaN;
  return (value, now) => {
    if (Math.abs(value - target) < epsilon) return;
    parameter.cancelScheduledValues(now);
    parameter.setTargetAtTime(value, now, timeConstant);
    target = value;
  };
}

export function 创建风声部(ctx, resources, output) {
  const master = ctx.createGain();
  master.gain.setValueAtTime(0, ctx.currentTime);
  master.gain.setTargetAtTime(1, ctx.currentTime, 0.8);
  master.connect(output);
  const nodes = [master], sources = [], channels = [];
  let disposed = false, remaining = 4;
  const disconnect = () => {
    for (const node of nodes) node.disconnect();
  };
  for (let i = 0; i < 2; i++) {
    const noise = ctx.createBufferSource();
    noise.buffer = resources.noise;
    noise.loop = true;
    const highpass = ctx.createBiquadFilter();
    设置控制速率(highpass.frequency, highpass.detune, highpass.Q, highpass.gain);
    highpass.type = 'highpass';
    highpass.frequency.value = 80;
    highpass.Q.value = 0.5;
    const lowpass = ctx.createBiquadFilter();
    设置控制速率(lowpass.frequency, lowpass.detune, lowpass.Q, lowpass.gain);
    lowpass.type = 'lowpass';
    lowpass.frequency.value = 1550;
    lowpass.Q.value = 0.4;
    const air = ctx.createGain();
    air.gain.value = 0.010;
    const rumbleFilter = ctx.createBiquadFilter();
    设置控制速率(rumbleFilter.frequency, rumbleFilter.detune, rumbleFilter.Q, rumbleFilter.gain);
    rumbleFilter.type = 'lowpass';
    rumbleFilter.frequency.value = 480;
    rumbleFilter.Q.value = 0.5;
    const rumble = ctx.createGain();
    rumble.gain.value = 0.006;
    const pan = ctx.createStereoPanner();
    pan.pan.value = i ? 0.7 : -0.7;
    const gust = ctx.createBufferSource();
    gust.buffer = resources.gusts;
    gust.loop = true;
    gust.playbackRate.value = i ? 0.79 : 1;
    const modulation = ctx.createGain();
    modulation.gain.value = 0;
    noise.connect(highpass).connect(lowpass).connect(air).connect(modulation).connect(pan).connect(master);
    highpass.connect(rumbleFilter).connect(rumble).connect(modulation);
    gust.connect(modulation.gain);
    channels.push({
      air: smoothParameter(air.gain, 0.6),
      rumble: smoothParameter(rumble.gain, 1),
      cutoff: smoothParameter(lowpass.frequency, 0.8, 1)
    });
    sources.push(noise, gust);
    nodes.push(noise, highpass, lowpass, air, rumbleFilter, rumble, pan, gust, modulation);
    for (const source of [noise, gust]) source.onended = () => { if (--remaining === 0) disconnect(); };
    noise.start(ctx.currentTime, i * resources.noise.duration * 0.43);
    gust.start(ctx.currentTime, i * resources.gusts.duration * 0.37);
  }
  return {
    update({ speed = 0, altitude = 0, night = 0, traffic = 0, enclosure = 0, weather = 0, coastal = 0 } = {}, now = ctx.currentTime) {
      if (disposed) return;
      now = Math.max(ctx.currentTime, finite(now, ctx.currentTime));
      const motion = clamp(Math.abs(finite(speed)) / 55);
      const exposure = Math.sqrt(clamp(altitude / 300));
      const quiet = 1 - clamp(Number(night)) * 0.3;
      const shelter = 1 - clamp(enclosure) * 0.65;
      const 天气 = clamp(weather);
      const 海滨 = clamp(coastal);
      for (const channel of channels) {
        channel.air((0.010 * shelter + motion * 0.012 + exposure * 0.015 + 天气 * 0.012 + 海滨 * 0.006) * quiet, now);
        channel.cutoff(1550 + motion * 700 + exposure * 850 + 天气 * 600 - 海滨 * 250, now);
        channel.rumble((0.003 + clamp(traffic) * 0.020 + 天气 * 0.006) * quiet * (1 - exposure * 0.5), now);
      }
    },
    dispose(immediate = false) {
      if (disposed) return;
      disposed = true;
      const now = ctx.currentTime;
      const fade = !immediate && ctx.state === 'running' ? 0.08 : 0;
      master.gain.cancelScheduledValues(now);
      master.gain.setTargetAtTime(0, now, 0.015);
      for (const source of sources) source.stop(now + fade);
      if (!fade) disconnect();
    }
  };
}
