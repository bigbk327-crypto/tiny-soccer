// Harbor Cup — every sound the game makes, synthesized live with WebAudio.
// No audio files, no network: oscillators and filtered noise, shaped by hand.
import { BALL } from './config.js';

// A tiny helper: an oscillator that slides from one pitch to another while its
// gain fades out. Every effect below is one or two of these, plus noise.
function tone(ctx, destination, type, fromHz, toHz, seconds, peak) {
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  const now = ctx.currentTime;
  osc.type = type;
  osc.frequency.setValueAtTime(fromHz, now);
  osc.frequency.exponentialRampToValueAtTime(Math.max(1, toHz), now + seconds);
  gain.gain.setValueAtTime(peak, now);
  gain.gain.exponentialRampToValueAtTime(0.0001, now + seconds);
  osc.connect(gain);
  gain.connect(destination);
  osc.start(now);
  osc.stop(now + seconds + 0.02);
}

// White noise through a low-pass filter, for kicks, whistles and the crowd.
function noise(ctx, destination, seconds, peak, filterHz) {
  const length = Math.max(1, Math.floor(ctx.sampleRate * seconds));
  const buffer = ctx.createBuffer(1, length, ctx.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < length; i += 1) data[i] = Math.random() * 2 - 1;
  const source = ctx.createBufferSource();
  source.buffer = buffer;
  const filter = ctx.createBiquadFilter();
  filter.type = 'lowpass';
  filter.frequency.value = filterHz;
  const gain = ctx.createGain();
  const now = ctx.currentTime;
  gain.gain.setValueAtTime(peak, now);
  gain.gain.exponentialRampToValueAtTime(0.0001, now + seconds);
  source.connect(filter);
  filter.connect(gain);
  gain.connect(destination);
  source.start(now);
  source.stop(now + seconds + 0.02);
}

// One shared AudioContext, built lazily on the first real sound so the page
// never asks the browser for audio before the player has touched it.
export const SoundFX = {
  ctx: null,
  master: null,
  crowdSource: null,
  crowdGain: null,
  muted: false,

  ensure() {
    if (this.ctx) return this.ctx;
    try {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return null;
      this.ctx = new AC();
      this.master = this.ctx.createGain();
      this.master.gain.value = 0.5;
      this.master.connect(this.ctx.destination);
      this.startCrowdBed();
    } catch {
      this.ctx = null;
    }
    return this.ctx;
  },

  resume() {
    const ctx = this.ensure();
    if (ctx && ctx.state === 'suspended') ctx.resume().catch(() => {});
  },

  // The crowd bed: looped filtered noise, quiet, so the stands always murmur.
  startCrowdBed() {
    const ctx = this.ctx;
    const length = ctx.sampleRate * 2;
    const buffer = ctx.createBuffer(1, length, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    let last = 0;
    for (let i = 0; i < length; i += 1) {
      const white = Math.random() * 2 - 1;
      last = (last + 0.02 * white) / 1.02;
      data[i] = last * 3.2;
    }
    const source = ctx.createBufferSource();
    source.buffer = buffer;
    source.loop = true;
    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.value = 420;
    filter.Q.value = 0.6;
    this.crowdGain = ctx.createGain();
    this.crowdGain.gain.value = 0.05;
    source.connect(filter);
    filter.connect(this.crowdGain);
    this.crowdGain.connect(this.master);
    source.start();
    this.crowdSource = source;
  },

  // The crowd swells with the excitement value (0..1) the match hands over.
  setCrowd(excitement) {
    if (!this.ctx || !this.crowdGain) return;
    const target = 0.04 + excitement * 0.22;
    this.crowdGain.gain.setTargetAtTime(target, this.ctx.currentTime, 0.4);
  },

  kick(power) {
    const ctx = this.ensure();
    if (!ctx || this.muted) return;
    tone(ctx, this.master, 'sine', 150, 55, 0.09, 0.25 + power * 0.35);
    noise(ctx, this.master, 0.05, 0.12 + power * 0.1, 900);
  },

  pass() {
    const ctx = this.ensure();
    if (!ctx || this.muted) return;
    tone(ctx, this.master, 'triangle', 520, 340, 0.07, 0.14);
  },

  bounce() {
    const ctx = this.ensure();
    if (!ctx || this.muted) return;
    tone(ctx, this.master, 'sine', 120, 70, 0.05, 0.08);
  },

  whistle(times) {
    const ctx = this.ensure();
    if (!ctx || this.muted) return;
    for (let i = 0; i < times; i += 1) {
      const at = ctx.currentTime + i * 0.28;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'square';
      osc.frequency.value = 2350;
      gain.gain.setValueAtTime(0.0001, at);
      gain.gain.linearRampToValueAtTime(0.11, at + 0.02);
      gain.gain.setValueAtTime(0.11, at + 0.18);
      gain.gain.linearRampToValueAtTime(0.0001, at + 0.24);
      osc.connect(gain);
      gain.connect(this.master);
      osc.start(at);
      osc.stop(at + 0.26);
    }
  },

  // A goal: the crowd roars (noise swell) under a little rising fanfare.
  goalCheer() {
    const ctx = this.ensure();
    if (!ctx || this.muted) return;
    noise(ctx, this.master, 1.6, 0.5, 1400);
    const notes = [523, 659, 784, 1046];
    notes.forEach((hz, i) => {
      const at = ctx.currentTime + i * 0.09;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.value = hz;
      gain.gain.setValueAtTime(0.0001, at);
      gain.gain.linearRampToValueAtTime(0.16, at + 0.03);
      gain.gain.exponentialRampToValueAtTime(0.0001, at + 0.5);
      osc.connect(gain);
      gain.connect(this.master);
      osc.start(at);
      osc.stop(at + 0.55);
    });
  },

  click() {
    const ctx = this.ensure();
    if (!ctx || this.muted) return;
    tone(ctx, this.master, 'triangle', 880, 660, 0.05, 0.1);
  },

  // How hard the last kick was, 0..1, for the kick sound's weight.
  kickPower(speed) {
    return Math.min(1, speed / BALL.shootSpeed);
  },
};
