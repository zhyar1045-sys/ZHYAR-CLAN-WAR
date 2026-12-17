"use client";
// Procedural audio engine for ZHYAR: CLAN WAR (no external assets needed)
type Vol = { master: number; music: number; sfx: number; env: number; ui: number };

class AudioEngine {
  ctx: AudioContext | null = null;
  master!: GainNode; gMusic!: GainNode; gSfx!: GainNode; gEnv!: GainNode; gUi!: GainNode;
  noiseBuf: AudioBuffer | null = null;
  vol: Vol = { master: 0.8, music: 0.5, sfx: 0.9, env: 0.6, ui: 0.8 };
  musicTimer: number | null = null; musicMode: "menu" | "battle" | null = null; mstep = 0;
  envNodes: AudioNode[] = []; envTimer: number | null = null; envKind = "";
  lastStep = 0;

  init() {
    if (this.ctx || typeof window === "undefined") return;
    const AC = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!AC) return;
    try {
      this.ctx = new AC();
      const c = this.ctx;
      this.master = c.createGain(); this.master.connect(c.destination);
      const mk = () => { const g = c.createGain(); g.connect(this.master); return g; };
      this.gMusic = mk(); this.gSfx = mk(); this.gEnv = mk(); this.gUi = mk();
      const len = c.sampleRate * 2; this.noiseBuf = c.createBuffer(1, len, c.sampleRate);
      const d = this.noiseBuf.getChannelData(0); for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
      this.setVolumes(this.vol);
    } catch (e) { console.warn("Audio init failed", e); this.ctx = null; }
  }
  resume() { this.init(); if (this.ctx && this.ctx.state === "suspended") this.ctx.resume().catch(() => {}); }
  setVolumes(v: Vol) {
    this.vol = v;
    if (!this.ctx) return;
    const t = this.ctx.currentTime;
    this.master.gain.setTargetAtTime(v.master, t, 0.05);
    this.gMusic.gain.setTargetAtTime(v.music * 0.6, t, 0.05);
    this.gSfx.gain.setTargetAtTime(v.sfx, t, 0.05);
    this.gEnv.gain.setTargetAtTime(v.env * 0.5, t, 0.05);
    this.gUi.gain.setTargetAtTime(v.ui, t, 0.05);
  }
  private out(ch: "sfx" | "ui" | "music" | "env", pan = 0): AudioNode | null {
    if (!this.ctx) return null;
    const dest = ch === "sfx" ? this.gSfx : ch === "ui" ? this.gUi : ch === "music" ? this.gMusic : this.gEnv;
    if (!pan || !this.ctx.createStereoPanner) return dest;
    const p = this.ctx.createStereoPanner(); p.pan.value = Math.max(-1, Math.min(1, pan)); p.connect(dest); return p;
  }
  noise(ch: "sfx" | "ui" | "music" | "env", dur: number, type: BiquadFilterType, f: number, q: number, gain: number, pan = 0, f2?: number, delay = 0) {
    const c = this.ctx; if (!c || !this.noiseBuf || gain < 0.003) return;
    const t = c.currentTime + delay;
    const s = c.createBufferSource(); s.buffer = this.noiseBuf; s.loop = true;
    const fl = c.createBiquadFilter(); fl.type = type; fl.frequency.setValueAtTime(f, t); if (f2) fl.frequency.exponentialRampToValueAtTime(f2, t + dur); fl.Q.value = q;
    const g = c.createGain(); g.gain.setValueAtTime(gain, t); g.gain.exponentialRampToValueAtTime(0.0008, t + dur);
    s.connect(fl); fl.connect(g); const o = this.out(ch, pan); if (!o) return; g.connect(o);
    s.start(t, Math.random()); s.stop(t + dur + 0.05);
  }
  tone(ch: "sfx" | "ui" | "music" | "env", f: number, dur: number, type: OscillatorType, gain: number, slideTo?: number, pan = 0, delay = 0, attack = 0.004) {
    const c = this.ctx; if (!c || gain < 0.003) return;
    const t = c.currentTime + delay;
    const o = c.createOscillator(); o.type = type; o.frequency.setValueAtTime(f, t);
    if (slideTo) o.frequency.exponentialRampToValueAtTime(slideTo, t + dur);
    const g = c.createGain(); g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(gain, t + attack); g.gain.exponentialRampToValueAtTime(0.0008, t + dur);
    o.connect(g); const out = this.out(ch, pan); if (!out) return; g.connect(out);
    o.start(t); o.stop(t + dur + 0.05);
  }

  // ---- UI ----
  ui(name: "click" | "back" | "buy" | "error" | "confirm" | "tab" | "levelup" | "toggle") {
    if (!this.ctx) return;
    switch (name) {
      case "click": this.tone("ui", 880, 0.07, "triangle", 0.25, 1320); break;
      case "tab": this.tone("ui", 660, 0.05, "sine", 0.2, 990); break;
      case "toggle": this.tone("ui", 520, 0.06, "square", 0.1, 780); break;
      case "back": this.tone("ui", 600, 0.08, "triangle", 0.22, 380); break;
      case "confirm": this.tone("ui", 660, 0.1, "triangle", 0.25); this.tone("ui", 990, 0.16, "triangle", 0.25, undefined, 0, 0.09); break;
      case "buy": this.tone("ui", 1200, 0.08, "sine", 0.25); this.tone("ui", 1600, 0.14, "sine", 0.25, undefined, 0, 0.07); this.noise("ui", 0.2, "highpass", 5000, 1, 0.08, 0, undefined, 0.05); break;
      case "error": this.tone("ui", 180, 0.18, "sawtooth", 0.18, 120); break;
      case "levelup": [523, 659, 784, 1046].forEach((f, i) => this.tone("ui", f, 0.3, "triangle", 0.22, undefined, 0, i * 0.1)); break;
    }
  }
  // ---- SFX ----
  shot(kind: string, gain = 1, pan = 0) {
    if (!this.ctx) return;
    const g = Math.min(1, gain);
    switch (kind) {
      case "sniper": this.noise("sfx", 0.7, "lowpass", 2500, 0.7, 0.9 * g, pan, 150); this.tone("sfx", 110, 0.4, "sine", 0.6 * g, 40, pan); break;
      case "shotgun": this.noise("sfx", 0.35, "lowpass", 3000, 0.7, 0.9 * g, pan, 200); this.tone("sfx", 90, 0.25, "sine", 0.6 * g, 40, pan); break;
      case "pistol": this.noise("sfx", 0.16, "bandpass", 2200, 1, 0.55 * g, pan, 600); this.tone("sfx", 180, 0.1, "square", 0.15 * g, 80, pan); break;
      case "smg": this.noise("sfx", 0.12, "bandpass", 2800, 0.9, 0.5 * g, pan, 800); break;
      case "melee": this.noise("sfx", 0.18, "highpass", 1800, 1, 0.3 * g, pan, 5000); break;
      default: this.noise("sfx", 0.2, "lowpass", 3200, 0.8, 0.7 * g, pan, 400); this.tone("sfx", 140, 0.12, "sine", 0.35 * g, 50, pan);
    }
  }
  reload(gain = 1, phase = 0) {
    if (!this.ctx) return;
    const d = phase * 0.0;
    this.noise("sfx", 0.05, "bandpass", 1800, 4, 0.35 * gain, 0, undefined, d);
    this.noise("sfx", 0.06, "bandpass", 900, 4, 0.4 * gain, 0, undefined, d + 0.45);
    this.noise("sfx", 0.07, "bandpass", 2400, 5, 0.45 * gain, 0, undefined, d + 1.05);
  }
  step(gain = 0.4, pan = 0) { if (this.ctx) this.noise("sfx", 0.09, "lowpass", 500 + Math.random() * 200, 1, 0.5 * gain, pan, 160); }
  impact(gain = 0.5, pan = 0) { if (this.ctx) { this.noise("sfx", 0.1, "bandpass", 2500 + Math.random() * 1500, 2, 0.3 * gain, pan, 900); } }
  hit() { if (this.ctx) this.tone("ui", 1500, 0.06, "square", 0.12, 1800); }
  headshot() { if (!this.ctx) return; this.tone("ui", 2000, 0.12, "sine", 0.35); this.tone("ui", 2800, 0.25, "sine", 0.3, undefined, 0, 0.06); }
  kill() { if (this.ctx) { this.tone("ui", 440, 0.12, "triangle", 0.25); this.tone("ui", 880, 0.2, "triangle", 0.25, undefined, 0, 0.08); } }
  hurt() { if (this.ctx) { this.tone("sfx", 140, 0.2, "sawtooth", 0.25, 70); } }
  explosion(gain = 1, pan = 0) { if (!this.ctx) return; this.noise("sfx", 1.2, "lowpass", 1800, 0.6, 1.0 * Math.min(1, gain), pan, 80); this.tone("sfx", 80, 0.8, "sine", 0.9 * Math.min(1, gain), 25, pan); }
  throwSfx() { if (this.ctx) this.noise("sfx", 0.2, "bandpass", 1200, 1, 0.25, 0, 400); }
  pickup() { if (this.ctx) { this.tone("ui", 700, 0.08, "triangle", 0.25); this.tone("ui", 1050, 0.1, "triangle", 0.25, undefined, 0, 0.06); } }
  heal() { if (this.ctx) { this.tone("ui", 500, 0.3, "sine", 0.2, 900); } }
  beep(final = false) { if (this.ctx) this.tone("ui", final ? 1320 : 880, final ? 0.5 : 0.15, "square", 0.18); }
  victory() { if (!this.ctx) return; [392, 494, 587, 784, 988].forEach((f, i) => { this.tone("ui", f, 0.6, "triangle", 0.25, undefined, 0, i * 0.14); this.tone("ui", f / 2, 0.6, "sawtooth", 0.08, undefined, 0, i * 0.14); }); }
  defeat() { if (!this.ctx) return; [392, 349, 311, 233].forEach((f, i) => { this.tone("ui", f, 0.7, "sawtooth", 0.14, f * 0.97, 0, i * 0.3); }); this.noise("ui", 1.5, "lowpass", 400, 1, 0.2, 0, 60, 0.5); }
  intro() {
    if (!this.ctx) return;
    this.noise("ui", 2.4, "bandpass", 200, 2, 0.5, 0, 3500); // riser
    this.tone("ui", 55, 2.6, "sawtooth", 0.15, 220, 0, 0, 1.2);
    this.tone("ui", 40, 2.2, "sine", 0.9, 28, 0, 2.2);
    this.noise("ui", 1.6, "lowpass", 1200, 0.6, 0.8, 0, 60, 2.2);
    [1568, 2093, 2637, 3136].forEach((f, i) => this.tone("ui", f, 1.4, "sine", 0.09, undefined, i % 2 ? 0.4 : -0.4, 2.4 + i * 0.12, 0.01));
    [220, 277, 330, 440].forEach((f) => this.tone("ui", f, 3, "triangle", 0.08, undefined, 0, 2.3, 0.6));
  }

  // ---- Music ----
  startMusic(mode: "menu" | "battle") {
    if (!this.ctx || this.musicMode === mode) return;
    this.stopMusic(); this.musicMode = mode; this.mstep = 0;
    const bpm = mode === "menu" ? 84 : 118; const spb = 60 / bpm / 2;
    const root = [110, 110, 87.31, 98]; // Am F G progression (A2, A2, F2, G2)
    const minor = [1, 1.2, 1.5, 1.8, 2, 1.5, 1.2, 1];
    this.musicTimer = window.setInterval(() => {
      if (!this.ctx) return;
      const s = this.mstep++; const bar = Math.floor(s / 16) % 4; const r = root[bar];
      if (mode === "menu") {
        if (s % 16 === 0) { [1, 1.5, 2, 3].forEach((m) => this.tone("music", r * m * 2, spb * 15, "triangle", 0.06, undefined, 0, 0, 1.2)); this.tone("music", r, spb * 14, "sine", 0.25, undefined, 0, 0, 0.3); }
        if (s % 2 === 0) this.tone("music", r * 4 * minor[(s / 2) % 8], spb * 1.5, "sine", 0.05, undefined, (s % 4) / 4 - 0.5);
      } else {
        if (s % 4 === 0) this.tone("music", 60, 0.2, "sine", 0.5, 35);
        if (s % 8 === 4) this.noise("music", 0.12, "bandpass", 2000, 1, 0.12);
        if (s % 2 === 0) this.tone("music", r, spb * 1.6, "sawtooth", 0.07, undefined, 0, 0, 0.01);
        if (s % 16 === 0) [1, 1.5, 2].forEach((m) => this.tone("music", r * m * 2, spb * 14, "triangle", 0.04, undefined, 0, 0, 1));
        if (s % 2 === 1) this.noise("music", 0.03, "highpass", 8000, 1, 0.05);
      }
    }, spb * 1000);
  }
  stopMusic() { if (this.musicTimer) clearInterval(this.musicTimer); this.musicTimer = null; this.musicMode = null; }

  // ---- Environment ----
  startEnv(kind: string) {
    if (!this.ctx || !this.noiseBuf || this.envKind === kind) return;
    this.stopEnv(); this.envKind = kind;
    const c = this.ctx;
    const loop = (f: number, q: number, type: BiquadFilterType, gain: number, lfo = 0.1, lfoDepth = 0.5) => {
      const s = c.createBufferSource(); s.buffer = this.noiseBuf; s.loop = true;
      const fl = c.createBiquadFilter(); fl.type = type; fl.frequency.value = f; fl.Q.value = q;
      const g = c.createGain(); g.gain.value = gain;
      const o = c.createOscillator(); o.frequency.value = lfo; const og = c.createGain(); og.gain.value = gain * lfoDepth;
      o.connect(og); og.connect(g.gain);
      s.connect(fl); fl.connect(g); g.connect(this.gEnv); s.start(); o.start();
      this.envNodes.push(s, o, g, fl, og);
    };
    if (kind === "desert") { loop(500, 1.2, "bandpass", 0.35, 0.08, 0.7); loop(180, 0.7, "lowpass", 0.25, 0.05, 0.4); }
    else if (kind === "city") { loop(6000, 0.5, "highpass", 0.18, 0.03, 0.2); loop(120, 0.7, "lowpass", 0.3, 0.04, 0.3); this.envTimer = window.setInterval(() => { if (Math.random() < 0.3) { this.noise("env", 3, "lowpass", 300, 0.7, 0.7, Math.random() - 0.5, 40); } else if (Math.random() < 0.4) this.tone("env", 300, 0.5, "sine", 0.06, 150, Math.random() - 0.5); }, 4000); }
    else { loop(350, 0.8, "bandpass", 0.28, 0.07, 0.6); this.envTimer = window.setInterval(() => { if (Math.random() < 0.7) { const f = 2400 + Math.random() * 1500; const p = Math.random() - 0.5; for (let i = 0; i < 3; i++) this.tone("env", f, 0.1, "sine", 0.06, f * 1.3, p, i * 0.14); } }, 2500); }
  }
  stopEnv() {
    this.envNodes.forEach((n) => { try { if ("stop" in n) (n as AudioScheduledSourceNode).stop(); n.disconnect(); } catch { /* noop */ } });
    this.envNodes = []; if (this.envTimer) clearInterval(this.envTimer); this.envTimer = null; this.envKind = "";
  }
}
export const audio = new AudioEngine();
