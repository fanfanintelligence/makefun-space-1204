// audio.js — procedural WebAudio sting bank: thrust hum, scan chime, alarm,
// flare roar, warp chord. No audio files, no network: every sound is
// synthesised at runtime and mutable with M.

import { AUDIO } from './config.js';

export function createAudio(muted) {
  return { ctx: null, master: null, muted: Boolean(muted), hum: null };
}

function ensureCtx(audio) {
  if (audio.ctx) return audio.ctx;
  if (typeof AudioContext === 'undefined') return null;
  audio.ctx = new AudioContext();
  audio.master = audio.ctx.createGain();
  audio.master.gain.value = audio.muted ? 0 : AUDIO.masterGain;
  audio.master.connect(audio.ctx.destination);
  return audio.ctx;
}

export function setMuted(audio, muted) {
  audio.muted = muted;
  if (audio.master) audio.master.gain.value = muted ? 0 : AUDIO.masterGain;
}

function tone(audio, freq, dur, type, gain, slide) {
  const ctx = ensureCtx(audio);
  if (!ctx || audio.muted) return;
  const osc = ctx.createOscillator();
  const env = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, ctx.currentTime);
  if (slide) osc.frequency.exponentialRampToValueAtTime(Math.max(30, freq + slide), ctx.currentTime + dur);
  env.gain.setValueAtTime(0.0001, ctx.currentTime);
  env.gain.exponentialRampToValueAtTime(gain, ctx.currentTime + 0.015);
  env.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + dur);
  osc.connect(env).connect(audio.master);
  osc.start();
  osc.stop(ctx.currentTime + dur + 0.02);
}

export function playScanTick(audio) {
  tone(audio, 620, 0.08, 'sine', 0.12, 140);
}

export function playDiscovery(audio, rarity) {
  const base = { common: 440, uncommon: 520, rare: 580, legendary: 660 }[rarity] ?? 440;
  tone(audio, base, 0.5, 'triangle', 0.2, 210);
  tone(audio, base * 1.5, 0.6, 'sine', 0.12, 320);
}

export function playRefuel(audio) {
  tone(audio, 300, 0.35, 'square', 0.08, 260);
}

export function playHit(audio) {
  tone(audio, 140, 0.3, 'sawtooth', 0.25, -60);
}

export function playAlarm(audio) {
  tone(audio, 880, 0.16, 'square', 0.1, -220);
  setTimeout(() => tone(audio, 820, 0.16, 'square', 0.1, -220), 190);
}

export function playWarp(audio) {
  tone(audio, 180, 1.4, 'sine', 0.22, 640);
  tone(audio, 270, 1.6, 'triangle', 0.16, 900);
}

export function playGameOver(audio) {
  tone(audio, 320, 1.1, 'triangle', 0.2, -180);
  setTimeout(() => tone(audio, 220, 1.4, 'sine', 0.18, -120), 240);
}

export function startThrustHum(audio) {
  const ctx = ensureCtx(audio);
  if (!ctx || audio.hum) return;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = 'sawtooth';
  osc.frequency.value = 52;
  gain.gain.value = 0;
  osc.connect(gain).connect(audio.master);
  osc.start();
  audio.hum = { osc, gain };
}

export function setThrustLevel(audio, level) {
  if (!audio.hum) return;
  const target = audio.muted ? 0 : 0.03 + level * 0.05;
  audio.hum.gain.gain.value += (target - audio.hum.gain.gain.value) * 0.2;
  audio.hum.osc.frequency.value = 46 + level * 34;
}
