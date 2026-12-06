'use strict';
/* ==================== Tactical Procedural WebAudio Engine ==================== */
const AudioSys = {
  ctx: null, nbuf: null,
  init() {
    if (this.ctx) { if (this.ctx.state === 'suspended') this.ctx.resume(); return; }
    const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return;
    try { this.ctx = new AC(); } catch (e) { return; }
    const len = this.ctx.sampleRate * 1.2;
    this.nbuf = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
    const d = this.nbuf.getChannelData(0); for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
  },
  vol() { const s = SaveSys.data && SaveSys.data.settings; return (!s || s.muted) ? 0 : s.sfxVol; },
  tone(f, dur, type = 'sawtooth', v = 0.14, slide = 1, delay = 0) {
    const gv = this.vol(); if (!this.ctx || gv <= 0) return;
    const c = this.ctx, t = c.currentTime + delay, o = c.createOscillator(), g = c.createGain();
    o.type = type; o.frequency.setValueAtTime(f, t);
    if (slide !== 1) o.frequency.exponentialRampToValueAtTime(Math.max(24, f * slide), t + dur);
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(v * gv, t + 0.004); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g); g.connect(c.destination); o.start(t); o.stop(t + dur + 0.04);
  },
  noise(dur, v = 0.25, freq = 1400, type = 'bandpass', slide = 0.25, delay = 0) {
    const gv = this.vol(); if (!this.ctx || gv <= 0) return;
    const c = this.ctx, t = c.currentTime + delay, s = c.createBufferSource(); s.buffer = this.nbuf;
    const f = c.createBiquadFilter(); f.type = type; f.frequency.setValueAtTime(freq, t);
    f.frequency.exponentialRampToValueAtTime(Math.max(50, freq * slide), t + dur);
    const g = c.createGain(); g.gain.setValueAtTime(v * gv, t); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    s.connect(f); f.connect(g); g.connect(c.destination); s.start(t); s.stop(t + dur + 0.04);
  },
  shoot(cat, distMul = 1) {
    const m = Math.max(0.15, distMul);
    if (cat === 'Sniper') { this.noise(0.42, 0.55 * m, 1100, 'lowpass', 0.12); this.tone(95, 0.35, 'sawtooth', 0.32 * m, 0.28); }
    else if (cat === 'Shotgun') { this.noise(0.32, 0.5 * m, 900, 'lowpass', 0.15); this.tone(110, 0.24, 'triangle', 0.3 * m, 0.3); }
    else if (cat === 'SMG') { this.noise(0.09, 0.26 * m, 2400, 'bandpass', 0.4); this.tone(240, 0.06, 'square', 0.12 * m, 0.45); }
    else if (cat === 'Pistol') { this.noise(0.11, 0.24 * m, 2800, 'highpass', 0.5); this.tone(320, 0.07, 'triangle', 0.12 * m, 0.4); }
    else if (cat === 'DMR') { this.noise(0.22, 0.4 * m, 1600, 'bandpass', 0.22); this.tone(150, 0.16, 'sawtooth', 0.2 * m, 0.35); }
    else { this.noise(0.15, 0.34 * m, 1800, 'bandpass', 0.28); this.tone(175, 0.11, 'sawtooth', 0.18 * m, 0.35); }
  },
  reload() { this.tone(620, 0.05, 'square', 0.08, 0.7); this.tone(940, 0.06, 'square', 0.08, 1.2, 0.28); this.noise(0.07, 0.12, 3200, 'highpass', 0.7, 0.52); },
  hit(hs) { this.tone(hs ? 1680 : 1050, hs ? 0.11 : 0.055, 'triangle', hs ? 0.22 : 0.14, hs ? 1.2 : 0.8); if (hs) this.tone(2200, 0.09, 'sine', 0.18, 1, 0.03); },
  kill() { this.tone(660, 0.08, 'sine', 0.14, 1.3); this.tone(990, 0.16, 'sine', 0.14, 1.1, 0.07); },
  step() { this.noise(0.045, 0.08, 500, 'lowpass', 0.5); },
  ui() { this.tone(740, 0.04, 'sine', 0.07, 1.15); },
  tick() { this.tone(1100, 0.025, 'square', 0.06, 0.8); },
  reveal(rare) { [440, 554, 659, 880].forEach((f, i) => this.tone(f, rare ? 0.35 : 0.18, 'triangle', 0.13, 1, i * 0.07)); }
};
