/**
 * Zero-asset Web Audio API synthesizer for subtle station arrival chimes
 * and a gentle ocean-breeze shimmer. Always opt-in.
 */
class SeaTrainAudio {
  private ctx: AudioContext | null = null;
  private enabled = false;
  private ambientGain: GainNode | null = null;
  private noiseSource: AudioBufferSourceNode | null = null;

  public isEnabled(): boolean {
    return this.enabled;
  }

  public toggle(): boolean {
    if (this.enabled) {
      this.disable();
    } else {
      this.enable();
    }
    return this.enabled;
  }

  private ensureContext(): AudioContext | null {
    if (typeof window === 'undefined') return null;
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return null;
      this.ctx = new AudioCtx();
    }
    if (this.ctx.state === 'suspended') {
      void this.ctx.resume();
    }
    return this.ctx;
  }

  public enable() {
    const ctx = this.ensureContext();
    if (!ctx) return;
    this.enabled = true;
    this.startAmbient(ctx);
    this.playStationChime(0);
  }

  public disable() {
    this.enabled = false;
    if (this.ambientGain && this.ctx) {
      this.ambientGain.gain.setTargetAtTime(0, this.ctx.currentTime, 0.15);
    }
  }

  private startAmbient(ctx: AudioContext) {
    if (this.noiseSource) {
      if (this.ambientGain) {
        this.ambientGain.gain.setTargetAtTime(0.035, ctx.currentTime, 0.4);
      }
      return;
    }

    const bufferSize = ctx.sampleRate * 3;
    const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    let lastOut = 0;
    for (let i = 0; i < bufferSize; i++) {
      const white = Math.random() * 2 - 1;
      // Brownish soft wave noise
      data[i] = (lastOut + 0.02 * white) / 1.02;
      lastOut = data[i];
      data[i] *= 2.4;
    }

    const source = ctx.createBufferSource();
    source.buffer = buffer;
    source.loop = true;

    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = 420;

    const gain = ctx.createGain();
    gain.gain.value = 0.035;

    source.connect(filter);
    filter.connect(gain);
    gain.connect(ctx.destination);
    source.start();

    this.noiseSource = source;
    this.ambientGain = gain;
  }

  public playStationChime(stationIndex: number) {
    if (!this.enabled) return;
    const ctx = this.ensureContext();
    if (!ctx) return;

    // Gentle pentatonic Japanese station bell intervals
    const notes = [523.25, 587.33, 659.25, 783.99, 880.0, 1046.5];
    const root = notes[stationIndex % notes.length];
    const harmonic = root * 1.5;

    [root, harmonic].forEach((freq, idx) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, ctx.currentTime + idx * 0.12);

      const start = ctx.currentTime + idx * 0.12;
      gain.gain.setValueAtTime(0.0001, start);
      gain.gain.exponentialRampToValueAtTime(0.055 / (idx + 1), start + 0.03);
      gain.gain.exponentialRampToValueAtTime(0.0001, start + 1.35);

      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(start);
      osc.stop(start + 1.4);
    });
  }
}

export const seaAudio = new SeaTrainAudio();
