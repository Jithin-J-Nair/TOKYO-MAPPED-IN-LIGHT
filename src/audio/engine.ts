"use client";

import { sceneRefs } from "@/lib/store";

let ctx: AudioContext | null = null;
let master: GainNode | null = null;
let compressor: DynamicsCompressorNode | null = null;
let ambientGain: GainNode | null = null;
let started = false;

export function isAudioStarted() {
  return started;
}

export async function startAudio() {
  if (started) return;
  ctx = new AudioContext();
  master = ctx.createGain();
  master.gain.value = 0.7;
  compressor = ctx.createDynamicsCompressor();
  compressor.threshold.value = -24;
  compressor.knee.value = 18;
  compressor.ratio.value = 4;
  master.connect(compressor);
  compressor.connect(ctx.destination);

  ambientGain = ctx.createGain();
  ambientGain.gain.value = 0.22;
  ambientGain.connect(master);

  // two detuned oscillators
  const o1 = ctx.createOscillator();
  o1.type = "sine";
  o1.frequency.value = 55; // A1
  const o2 = ctx.createOscillator();
  o2.type = "triangle";
  o2.frequency.value = 82.41; // E2
  const lp = ctx.createBiquadFilter();
  lp.type = "lowpass";
  lp.frequency.value = 400;
  o1.connect(lp);
  o2.connect(lp);
  lp.connect(ambientGain);
  o1.start();
  o2.start();

  // brown noise city hum
  const bufferSize = ctx.sampleRate * 2;
  const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
  const data = buffer.getChannelData(0);
  let last = 0;
  for (let i = 0; i < bufferSize; i++) {
    const white = Math.random() * 2 - 1;
    last = (last + 0.02 * white) / 1.02;
    data[i] = last * 3.5;
  }
  const noise = ctx.createBufferSource();
  noise.buffer = buffer;
  noise.loop = true;
  const noiseGain = ctx.createGain();
  noiseGain.gain.value = 0.03; // ~-30dB-ish
  noise.connect(noiseGain);
  noiseGain.connect(ambientGain);
  noise.start();

  // LFO on ambient
  const lfo = ctx.createOscillator();
  lfo.frequency.value = 0.05;
  const lfoGain = ctx.createGain();
  lfoGain.gain.value = 0.05;
  lfo.connect(lfoGain);
  lfoGain.connect(ambientGain.gain);
  lfo.start();

  (ctx as AudioContext & { __lp?: BiquadFilterNode }).__lp = lp;
  started = true;
}

export function setMasterMuted(muted: boolean) {
  if (!master || !ctx) return;
  master.gain.cancelScheduledValues(ctx.currentTime);
  master.gain.linearRampToValueAtTime(muted ? 0 : 0.7, ctx.currentTime + 0.4);
}

export function updateAudioFromCamera(
  pos: { x: number; y: number; z: number },
  forward: { x: number; y: number; z: number },
  up: { x: number; y: number; z: number },
) {
  if (!ctx) return;
  const listener = ctx.listener;
  if (listener.positionX) {
    listener.positionX.value = pos.x;
    listener.positionY.value = pos.y;
    listener.positionZ.value = pos.z;
    listener.forwardX.value = forward.x;
    listener.forwardY.value = forward.y;
    listener.forwardZ.value = forward.z;
    listener.upX.value = up.x;
    listener.upY.value = up.y;
    listener.upZ.value = up.z;
  }
  const lp = (ctx as AudioContext & { __lp?: BiquadFilterNode }).__lp;
  if (lp) {
    const cutoff = 400 + sceneRefs.progress * 1800;
    lp.frequency.value = cutoff;
  }
}

export function playChime(x: number, y: number, z: number, seed = 0) {
  if (!ctx || !master) return;
  const freqs = [523.25, 587.33, 659.25, 783.99, 880]; // pentatonic-ish
  const f = freqs[Math.floor(seed * freqs.length) % freqs.length];
  const osc = ctx.createOscillator();
  const mod = ctx.createOscillator();
  const modGain = ctx.createGain();
  const gain = ctx.createGain();
  const panner = ctx.createPanner();
  panner.panningModel = "HRTF";
  panner.distanceModel = "inverse";
  panner.refDistance = 50;
  panner.positionX.value = x;
  panner.positionY.value = y;
  panner.positionZ.value = z;
  osc.frequency.value = f;
  mod.frequency.value = f * 2.01;
  modGain.gain.value = 40;
  mod.connect(modGain);
  modGain.connect(osc.frequency);
  osc.connect(gain);
  gain.connect(panner);
  panner.connect(master);
  const t = ctx.currentTime;
  gain.gain.setValueAtTime(0.0001, t);
  gain.gain.exponentialRampToValueAtTime(0.18, t + 0.02);
  gain.gain.exponentialRampToValueAtTime(0.0001, t + 0.8);
  osc.start(t);
  mod.start(t);
  osc.stop(t + 0.85);
  mod.stop(t + 0.85);
}

export function playWhoosh(speed: number) {
  if (!ctx || !master || sceneRefs.reducedMotion) return;
  if (speed < 0.002) return;
  const noise = ctx.createBufferSource();
  const buffer = ctx.createBuffer(1, ctx.sampleRate * 0.3, ctx.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
  noise.buffer = buffer;
  const bp = ctx.createBiquadFilter();
  bp.type = "bandpass";
  bp.frequency.value = 400 + speed * 20000;
  const g = ctx.createGain();
  g.gain.value = Math.min(0.08, speed * 2);
  noise.connect(bp);
  bp.connect(g);
  g.connect(master);
  noise.start();
  noise.stop(ctx.currentTime + 0.25);
}

export function playThump() {
  if (!ctx || !master) return;
  const osc = ctx.createOscillator();
  osc.type = "sine";
  osc.frequency.value = 60;
  const g = ctx.createGain();
  const t = ctx.currentTime;
  g.gain.setValueAtTime(0.4, t);
  g.gain.exponentialRampToValueAtTime(0.0001, t + 0.4);
  osc.connect(g);
  g.connect(master);
  osc.start(t);
  osc.stop(t + 0.45);
}

export function pauseAudioHidden(hidden: boolean) {
  if (!ctx) return;
  if (hidden) void ctx.suspend();
  else void ctx.resume();
}
