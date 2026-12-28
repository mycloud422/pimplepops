// Procedural relaxing spa + tactile extraction Web Audio engine

class SpaAudio {
  constructor() {
    this.ctx = null;
    this.muted = false;
    this.ambientOn = true;
    this.ambientGain = null;
    this.vacuumGain = null;
    this.vacuumOsc = null;
    this.initialized = false;
  }

  ensure() {
    if (this.initialized) {
      if (this.ctx && this.ctx.state === 'suspended') {
        this.ctx.resume().catch(() => {});
      }
      return;
    }
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    this.ctx = new AC();
    this.initialized = true;

    // Soft warm ambient spa pad (low-volume major 9th shimmer)
    this.ambientGain = this.ctx.createGain();
    this.ambientGain.gain.value = this.ambientOn && !this.muted ? 0.032 : 0;
    const filter = this.ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = 520;
    this.ambientGain.connect(filter);
    filter.connect(this.ctx.destination);

    [196, 293.66, 369.99, 440].forEach((freq, idx) => {
      const osc = this.ctx.createOscillator();
      osc.type = idx % 2 === 0 ? 'sine' : 'triangle';
      osc.frequency.value = freq;
      const g = this.ctx.createGain();
      g.gain.value = idx === 0 ? 0.35 : 0.16;
      osc.connect(g);
      g.connect(this.ambientGain);
      osc.start();
    });

    // Vacuum continuous soft suction hum
    this.vacuumGain = this.ctx.createGain();
    this.vacuumGain.gain.value = 0;
    const vacFilter = this.ctx.createBiquadFilter();
    vacFilter.type = 'bandpass';
    vacFilter.frequency.value = 260;
    vacFilter.Q.value = 1.6;

    this.vacuumOsc = this.ctx.createOscillator();
    this.vacuumOsc.type = 'sawtooth';
    this.vacuumOsc.frequency.value = 88;
    this.vacuumOsc.connect(vacFilter);
    vacFilter.connect(this.vacuumGain);
    this.vacuumGain.connect(this.ctx.destination);
    this.vacuumOsc.start();
  }

  setMuted(muted) {
    this.muted = muted;
    if (!this.ctx) return;
    if (this.ambientGain) {
      this.ambientGain.gain.setTargetAtTime(
        !muted && this.ambientOn ? 0.032 : 0,
        this.ctx.currentTime,
        0.15
      );
    }
    if (muted && this.vacuumGain) {
      this.vacuumGain.gain.setTargetAtTime(0, this.ctx.currentTime, 0.06);
    }
  }

  toggleAmbient() {
    this.ambientOn = !this.ambientOn;
    if (this.ambientGain && this.ctx) {
      this.ambientGain.gain.setTargetAtTime(
        !this.muted && this.ambientOn ? 0.032 : 0,
        this.ctx.currentTime,
        0.2
      );
    }
    return this.ambientOn;
  }

  setVacuumActive(active) {
    if (!this.ctx || !this.vacuumGain) return;
    const target = active && !this.muted ? 0.045 : 0;
    this.vacuumGain.gain.setTargetAtTime(target, this.ctx.currentTime, 0.05);
    if (active) {
      this.vacuumOsc.frequency.setTargetAtTime(102, this.ctx.currentTime, 0.12);
    }
  }

  playPop(pitch = 1.0) {
    this.ensure();
    if (this.muted || !this.ctx) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(220 * pitch, now);
    osc.frequency.exponentialRampToValueAtTime(620 * pitch, now + 0.045);
    osc.frequency.exponentialRampToValueAtTime(180 * pitch, now + 0.11);
    g.gain.setValueAtTime(0.001, now);
    g.gain.linearRampToValueAtTime(0.18, now + 0.012);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.13);
    osc.connect(g);
    g.connect(this.ctx.destination);
    osc.start(now);
    osc.stop(now + 0.14);

    // Subtle spa chime reward
    const chime = this.ctx.createOscillator();
    const cg = this.ctx.createGain();
    chime.type = 'sine';
    chime.frequency.setValueAtTime(784 * (0.95 + pitch * 0.08), now + 0.04);
    cg.gain.setValueAtTime(0.001, now + 0.04);
    cg.gain.linearRampToValueAtTime(0.045, now + 0.06);
    cg.gain.exponentialRampToValueAtTime(0.001, now + 0.42);
    chime.connect(cg);
    cg.connect(this.ctx.destination);
    chime.start(now + 0.04);
    chime.stop(now + 0.44);
  }

  playClick(freq = 1200) {
    this.ensure();
    if (this.muted || !this.ctx) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(freq, now);
    osc.frequency.exponentialRampToValueAtTime(freq * 0.45, now + 0.04);
    g.gain.setValueAtTime(0.06, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.045);
    osc.connect(g);
    g.connect(this.ctx.destination);
    osc.start(now);
    osc.stop(now + 0.05);
  }

  playLancet() {
    this.ensure();
    if (this.muted || !this.ctx) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(1650, now);
    osc.frequency.exponentialRampToValueAtTime(720, now + 0.055);
    g.gain.setValueAtTime(0.075, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.065);
    osc.connect(g);
    g.connect(this.ctx.destination);
    osc.start(now);
    osc.stop(now + 0.07);
  }

  playOuch() {
    this.ensure();
    if (this.muted || !this.ctx) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(195, now);
    osc.frequency.exponentialRampToValueAtTime(118, now + 0.16);
    const f = this.ctx.createBiquadFilter();
    f.type = 'lowpass';
    f.frequency.value = 540;
    g.gain.setValueAtTime(0.09, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.2);
    osc.connect(f);
    f.connect(g);
    g.connect(this.ctx.destination);
    osc.start(now);
    osc.stop(now + 0.22);
  }

  playSoothe() {
    this.ensure();
    if (this.muted || !this.ctx) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(520, now);
    osc.frequency.exponentialRampToValueAtTime(880, now + 0.18);
    g.gain.setValueAtTime(0.001, now);
    g.gain.linearRampToValueAtTime(0.035, now + 0.04);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.22);
    osc.connect(g);
    g.connect(this.ctx.destination);
    osc.start(now);
    osc.stop(now + 0.24);
  }

  playComplete() {
    this.ensure();
    if (this.muted || !this.ctx) return;
    const now = this.ctx.currentTime;
    [523.25, 659.25, 783.99, 1046.5].forEach((freq, i) => {
      const osc = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      osc.type = 'sine';
      osc.frequency.value = freq;
      const t = now + i * 0.11;
      g.gain.setValueAtTime(0.001, t);
      g.gain.linearRampToValueAtTime(0.075, t + 0.03);
      g.gain.exponentialRampToValueAtTime(0.001, t + 0.72);
      osc.connect(g);
      g.connect(this.ctx.destination);
      osc.start(t);
      osc.stop(t + 0.75);
    });
  }
}

export const spaAudio = new SpaAudio();
