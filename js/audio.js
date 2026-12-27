class BilliardsAudio {
  constructor() {
    this.ctx = null;
    this.muted = false;
  }

  ensure() {
    if (this.muted) return null;
    if (!this.ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return null;
      this.ctx = new AC();
    }
    if (this.ctx.state === 'suspended') this.ctx.resume().catch(() => {});
    return this.ctx;
  }

  setMuted(m) {
    this.muted = m;
  }

  tone(freq, dur, type = 'sine', vol = 0.14, endFreq = null, delay = 0) {
    const ctx = this.ensure();
    if (!ctx) return;
    const t = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t);
    if (endFreq) osc.frequency.exponentialRampToValueAtTime(Math.max(40, endFreq), t + dur);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.linearRampToValueAtTime(vol, t + 0.004);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    osc.connect(g);
    g.connect(ctx.destination);
    osc.start(t);
    osc.stop(t + dur + 0.02);
  }

  cueStrike(power = 0.7) {
    const v = 0.09 + power * 0.14;
    this.tone(420 + power * 260, 0.06, 'triangle', v, 140);
    this.tone(1850, 0.025, 'sine', v * 0.65, 900);
  }

  ballClack(speed = 300) {
    // Crisp phenolic resin billiard ball click!
    const norm = Math.min(1, speed / 750);
    const v = 0.04 + norm * 0.18;
    this.tone(2400 + Math.random() * 550, 0.032, 'sine', v, 1100);
    this.tone(920, 0.028, 'triangle', v * 0.7, 380);
  }

  railThud(speed = 250) {
    const norm = Math.min(1, speed / 650);
    this.tone(155, 0.075, 'sine', 0.04 + norm * 0.13, 62);
  }

  pocketDrop() {
    this.tone(360, 0.08, 'triangle', 0.14, 150, 0);
    this.tone(220, 0.12, 'sine', 0.13, 95, 0.07);
    this.tone(523.25, 0.1, 'sine', 0.09, 659.25, 0.11);
  }

  foul() {
    this.tone(240, 0.18, 'sawtooth', 0.1, 140, 0);
  }

  winFanfare() {
    [523.25, 659.25, 783.99, 1046.5].forEach((f, i) => this.tone(f, 0.22, 'triangle', 0.16, null, i * 0.08));
  }
}

export const audio = new BilliardsAudio();
