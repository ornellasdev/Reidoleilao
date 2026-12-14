class SoundEngine {
  private ctx: AudioContext | null = null;
  public muted = false;

  private getContext(): AudioContext | null {
    if (this.muted) return null;
    if (typeof window === 'undefined') return null;
    if (!this.ctx) {
      const Ctor = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (Ctor) this.ctx = new Ctor();
    }
    if (this.ctx && this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  private playTone(freq: number, duration: number, type: OscillatorType = 'sine', gainVal = 0.08, delay = 0) {
    const ctx = this.getContext();
    if (!ctx) return;
    const now = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    gain.gain.setValueAtTime(gainVal, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + duration);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + duration);
  }

  bid() {
    this.playTone(540, 0.09, 'triangle', 0.1);
    this.playTone(720, 0.11, 'triangle', 0.08, 0.05);
  }

  tickUrgent() {
    this.playTone(880, 0.06, 'square', 0.05);
  }

  gavel() {
    this.playTone(180, 0.12, 'sawtooth', 0.12);
    this.playTone(110, 0.18, 'triangle', 0.14, 0.06);
  }

  power() {
    this.playTone(440, 0.1, 'sine', 0.09);
    this.playTone(660, 0.12, 'sine', 0.09, 0.07);
    this.playTone(990, 0.18, 'triangle', 0.1, 0.14);
  }

  goal() {
    this.playTone(523.25, 0.14, 'triangle', 0.12, 0);
    this.playTone(659.25, 0.14, 'triangle', 0.12, 0.11);
    this.playTone(783.99, 0.28, 'triangle', 0.14, 0.22);
    this.playTone(1046.5, 0.4, 'sine', 0.12, 0.34);
  }

  whistle() {
    this.playTone(2200, 0.18, 'sine', 0.06);
    this.playTone(2450, 0.22, 'sine', 0.05, 0.12);
  }

  champion() {
    const notes = [523.25, 659.25, 783.99, 1046.5, 783.99, 1046.5];
    notes.forEach((n, idx) => {
      this.playTone(n, idx === notes.length - 1 ? 0.55 : 0.15, 'triangle', 0.11, idx * 0.12);
    });
  }
}

export const soundEngine = new SoundEngine();
