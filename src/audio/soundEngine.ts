class SoundEngine {
  private ctx: AudioContext | null = null;
  private enabled = true;

  public setEnabled(val: boolean) {
    this.enabled = val;
  }

  public isEnabled(): boolean {
    return this.enabled;
  }

  private ensureCtx(): AudioContext | null {
    if (!this.enabled || typeof window === 'undefined') return null;
    if (!this.ctx) {
      const AudioCtx =
        window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return null;
      this.ctx = new AudioCtx();
    }
    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  private tone(
    freq: number,
    duration: number,
    type: OscillatorType = 'triangle',
    gainPeak = 0.06,
    delay = 0,
    endFreq?: number
  ) {
    const ctx = this.ensureCtx();
    if (!ctx) return;
    const now = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    if (endFreq) {
      osc.frequency.exponentialRampToValueAtTime(endFreq, now + duration);
    }
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.exponentialRampToValueAtTime(gainPeak, now + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);

    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + duration + 0.02);
  }

  public playHover() {
    this.tone(420, 0.035, 'sine', 0.02, 0, 520);
  }

  public playSwipe() {
    const ctx = this.ensureCtx();
    if (!ctx) return;
    const bufferSize = Math.floor(ctx.sampleRate * 0.075);
    const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < bufferSize; i++) {
      const env = Math.sin((i / bufferSize) * Math.PI);
      data[i] = (Math.random() * 2 - 1) * env * 0.35;
    }
    const noise = ctx.createBufferSource();
    noise.buffer = buffer;

    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(950, ctx.currentTime);
    filter.Q.setValueAtTime(1.4, ctx.currentTime);

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.08, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.075);

    noise.connect(filter);
    filter.connect(gain);
    gain.connect(ctx.destination);
    noise.start();
  }

  public playConfirm() {
    this.tone(240, 0.06, 'triangle', 0.07, 0, 320);
    this.tone(480, 0.08, 'sine', 0.04, 0.03, 540);
  }

  public playCoins() {
    this.tone(587.33, 0.09, 'triangle', 0.055, 0);
    this.tone(880.0, 0.14, 'triangle', 0.055, 0.065);
    this.tone(1174.66, 0.18, 'sine', 0.04, 0.125);
  }

  public playDanger() {
    this.tone(190, 0.16, 'sawtooth', 0.045, 0, 125);
    this.tone(145, 0.2, 'triangle', 0.055, 0.09, 105);
  }

  public playRelic() {
    const notes = [440, 554.37, 659.25, 880];
    notes.forEach((n, idx) => {
      this.tone(n, 0.22, 'triangle', 0.05, idx * 0.055);
    });
  }

  public playTactic() {
    this.tone(330, 0.07, 'sine', 0.06, 0, 660);
    this.tone(660, 0.14, 'triangle', 0.05, 0.06, 990);
  }

  public playVictory() {
    const notes = [523.25, 659.25, 783.99, 1046.5];
    notes.forEach((n, idx) => {
      this.tone(n, 0.35, 'triangle', 0.06, idx * 0.08);
    });
  }

  public playGameOver() {
    const notes = [329.63, 293.66, 261.63, 196.0];
    notes.forEach((n, idx) => {
      this.tone(n, 0.32, 'sawtooth', 0.035, idx * 0.11);
    });
  }
}

export const soundEngine = new SoundEngine();
