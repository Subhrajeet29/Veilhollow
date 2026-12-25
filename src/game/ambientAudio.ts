/**
 * Stereo 3D Web Audio API procedural soundscape, SFX synthesizer & haptics:
 * - Filtered wind wash & shifting twilight hum (shifts dissonant near threats)
 * - True StereoPannerNode 3D spatial panning for whispers, footsteps, bells, & ambushes
 * - Live Tiered Flute synthesis (Reed Whistle, Bone-Flute, Star-Glass, Choir-Pipe)
 * - Combat, parry, bow, dodge, mimic scream, level mist transition & heartbeat cues
 * - Optional navigator.vibrate() haptics
 */
export class AmbientAudioEngine {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private windFilter: BiquadFilterNode | null = null;
  private windGain: GainNode | null = null;
  private droneOsc1: OscillatorNode | null = null;
  private droneOsc2: OscillatorNode | null = null;
  private droneGain: GainNode | null = null;
  private noiseBuffer: AudioBuffer | null = null;

  private muted = false;
  private started = false;
  private progress = 0;
  private threat = 0;
  private windCut = 0;
  private heartbeatTimer = 0;
  private heartbeatIntervalId: number | null = null;

  private ensureContext(): AudioContext | null {
    if (typeof window === 'undefined') return null;
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return null;
      try {
        this.ctx = new AudioCtx();
        this.masterGain = this.ctx.createGain();
        this.masterGain.gain.value = this.muted ? 0 : 0.78;
        this.masterGain.connect(this.ctx.destination);

        const len = this.ctx.sampleRate * 2;
        this.noiseBuffer = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
        const data = this.noiseBuffer.getChannelData(0);
        for (let i = 0; i < len; i++) {
          data[i] = Math.random() * 2 - 1;
        }
      } catch {
        return null;
      }
    }
    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  public start(): void {
    const ctx = this.ensureContext();
    if (!ctx || !this.masterGain || !this.noiseBuffer) return;
    if (this.started) return;
    this.started = true;

    try {
      const noise = ctx.createBufferSource();
      noise.buffer = this.noiseBuffer;
      noise.loop = true;

      this.windFilter = ctx.createBiquadFilter();
      this.windFilter.type = 'lowpass';
      this.windFilter.frequency.value = 340;
      this.windFilter.Q.value = 0.8;

      this.windGain = ctx.createGain();
      this.windGain.gain.value = 0.08;

      noise.connect(this.windFilter);
      this.windFilter.connect(this.windGain);
      this.windGain.connect(this.masterGain);
      noise.start();

      this.droneOsc1 = ctx.createOscillator();
      this.droneOsc2 = ctx.createOscillator();
      this.droneOsc1.type = 'sine';
      this.droneOsc2.type = 'sine';
      this.droneOsc1.frequency.value = 110;
      this.droneOsc2.frequency.value = 146.83;

      this.droneGain = ctx.createGain();
      this.droneGain.gain.value = 0.024;

      const drone2Gain = ctx.createGain();
      drone2Gain.gain.value = 0.65;

      this.droneOsc1.connect(this.droneGain);
      this.droneOsc2.connect(drone2Gain);
      drone2Gain.connect(this.droneGain);
      this.droneGain.connect(this.masterGain);

      this.droneOsc1.start();
      this.droneOsc2.start();

      this.heartbeatIntervalId = window.setInterval(() => {
        if (!this.ctx || !this.started || this.muted) return;
        const now = this.ctx.currentTime;
        const t = now * 0.2;
        if (this.windFilter && this.windGain) {
          this.windFilter.frequency.setTargetAtTime(280 + Math.sin(t) * 140 + this.threat * 240, now, 0.25);
          const baseWind = Math.max(0.002, (0.065 - this.progress * 0.015 + this.threat * 0.06) * (1 - this.windCut * 0.92));
          this.windGain.gain.setTargetAtTime(baseWind, now, 0.18);
        }
        if (this.droneOsc2 && this.droneGain) {
          const fifthFreq = this.threat > 0.3 ? 116.54 : this.progress > 0.6 ? 164.81 : 146.83;
          this.droneOsc2.frequency.setTargetAtTime(fifthFreq, now, 0.4);
          this.droneGain.gain.setTargetAtTime(0.022 + Math.sin(now * 0.19) * 0.008 + this.threat * 0.032, now, 0.25);
        }
        if (this.threat > 0.14) {
          this.heartbeatTimer += 0.1;
          const interval = Math.max(0.42, Math.min(1.2, 1.18 - this.threat * 0.68));
          if (this.heartbeatTimer >= interval) {
            this.heartbeatTimer = 0;
            this.playTone(54, 0.18, 0.015, 0.14 * this.threat, false, 0, 0);
            this.playTone(46, 0.22, 0.015, 0.11 * this.threat, false, 0.15, 0);
            if (this.threat > 0.55) this.vibrate([18, 70, 14]);
          }
        } else {
          this.heartbeatTimer = 0;
        }
      }, 100);
    } catch {
      this.started = false;
    }
  }

  public stop(): void {
    if (this.heartbeatIntervalId !== null) {
      window.clearInterval(this.heartbeatIntervalId);
      this.heartbeatIntervalId = null;
    }
    try {
      this.droneOsc1?.stop();
      this.droneOsc2?.stop();
    } catch {
      // ignore
    }
    this.started = false;
    this.ctx?.close().catch(() => {});
    this.ctx = null;
    this.masterGain = null;
  }

  public vibrate(pattern: number | number[]): void {
    try {
      if (typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function') {
        navigator.vibrate(pattern);
      }
    } catch {
      // ignore
    }
  }

  public setMuted(isMuted: boolean): void {
    this.muted = isMuted;
    if (this.masterGain && this.ctx) {
      this.masterGain.gain.setTargetAtTime(isMuted ? 0 : 0.78, this.ctx.currentTime, 0.05);
    }
  }

  public setProgress(p: number): void {
    this.progress = Math.max(0, Math.min(1, p));
  }

  public setHorrorThreat(level: number): void {
    this.threat = Math.max(0, Math.min(1, level));
  }

  public setWindCut(cut: number): void {
    this.windCut = Math.max(0, Math.min(1, cut));
  }

  private playTone(
    freq: number,
    duration: number,
    attack: number,
    gain: number,
    shimmer = false,
    delaySec = 0,
    pan = 0,
    wave: OscillatorType = 'sine',
  ): void {
    if (this.muted) return;
    const ctx = this.ensureContext();
    if (!ctx || !this.masterGain) return;

    const start = ctx.currentTime + delaySec;
    const env = ctx.createGain();
    env.gain.setValueAtTime(0.0001, start);
    env.gain.linearRampToValueAtTime(gain, start + attack);
    env.gain.exponentialRampToValueAtTime(0.0001, start + duration);

    if (typeof ctx.createStereoPanner === 'function' && Math.abs(pan) > 0.01) {
      const panner = ctx.createStereoPanner();
      panner.pan.value = Math.max(-1, Math.min(1, pan));
      env.connect(panner);
      panner.connect(this.masterGain);
    } else {
      env.connect(this.masterGain);
    }

    const osc = ctx.createOscillator();
    osc.type = wave;
    osc.frequency.setValueAtTime(freq, start);
    osc.connect(env);
    osc.start(start);
    osc.stop(start + duration + 0.02);

    if (shimmer) {
      const h2 = ctx.createOscillator();
      const h2g = ctx.createGain();
      h2.type = 'sine';
      h2.frequency.setValueAtTime(freq * 2, start);
      h2g.gain.value = 0.28;
      h2.connect(h2g);
      h2g.connect(env);
      h2.start(start);
      h2.stop(start + duration + 0.02);
    }
  }

  private playNoiseGrind(duration: number, cutoff: number, gain: number, delaySec = 0, pan = 0): void {
    if (this.muted) return;
    const ctx = this.ensureContext();
    if (!ctx || !this.masterGain || !this.noiseBuffer) return;

    const start = ctx.currentTime + delaySec;
    const src = ctx.createBufferSource();
    src.buffer = this.noiseBuffer;

    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(cutoff, start);

    const env = ctx.createGain();
    env.gain.setValueAtTime(0.0001, start);
    env.gain.linearRampToValueAtTime(gain, start + Math.min(0.12, duration * 0.2));
    env.gain.exponentialRampToValueAtTime(0.0001, start + duration);

    src.connect(filter);
    filter.connect(env);
    if (typeof ctx.createStereoPanner === 'function' && Math.abs(pan) > 0.01) {
      const panner = ctx.createStereoPanner();
      panner.pan.value = Math.max(-1, Math.min(1, pan));
      env.connect(panner);
      panner.connect(this.masterGain);
    } else {
      env.connect(this.masterGain);
    }
    src.start(start);
    src.stop(start + duration + 0.02);
  }

  // === Classic SFX ===
  public playRelicChime(): void {
    [261.63, 329.63, 392.0, 523.25, 659.25].forEach((f, i) => this.playTone(f, 3.0, 0.04, 0.09, true, i * 0.11));
  }
  public playShardChime(): void {
    [587.33, 880.0, 1174.66].forEach((f, i) => this.playTone(f, 1.3, 0.018, 0.075, true, i * 0.06));
  }
  public playStoneGrind(duration = 2.0): void {
    this.playNoiseGrind(duration, 180, 0.22, 0);
    this.playTone(64, duration * 0.9, 0.12, 0.14, false, 0);
  }
  public playSwitchTone(order: number): void {
    const base = order === 1 ? 293.66 : order === 2 ? 369.99 : 440.0;
    this.playTone(base, 1.5, 0.02, 0.1, true, 0);
    this.playTone(base * 1.5, 1.7, 0.02, 0.07, true, 0.05);
  }
  public playLoreTone(): void {
    this.playTone(392, 1.6, 0.03, 0.075, true, 0);
    this.playTone(493.88, 1.8, 0.03, 0.06, true, 0.09);
  }
  public playBeaconPulse(): void {
    this.playTone(293.66, 1.4, 0.08, 0.085, true, 0);
    this.playTone(440.0, 1.5, 0.09, 0.065, true, 0.06);
    this.playTone(587.33, 1.7, 0.12, 0.05, true, 0.14);
  }
  public playHorrorSting(): void {
    this.playTone(92.5, 2.0, 0.04, 0.16, true, 0);
    this.playTone(98.0, 2.1, 0.05, 0.14, true, 0.03);
    this.playNoiseGrind(1.6, 140, 0.2, 0);
    this.vibrate([45, 30, 80]);
  }
  public playFootstep(): void {
    this.playTone(78 + Math.random() * 18, 0.11, 0.008, 0.04, false, 0);
  }
  public playPiranhaBite(): void {
    this.playNoiseGrind(0.22, 420, 0.18, 0);
    this.playTone(320, 0.14, 0.005, 0.1, false, 0.02);
    this.playTone(92, 0.28, 0.01, 0.15, true, 0);
    this.vibrate(40);
  }
  public playHuntStrike(): void {
    this.playNoiseGrind(0.18, 460, 0.14, 0);
    this.playTone(349.23, 0.55, 0.02, 0.075, true, 0.06);
    this.playTone(523.25, 0.65, 0.03, 0.065, true, 0.14);
  }
  public playDrinkWater(): void {
    [280, 420, 560].forEach((f, i) => this.playTone(f, 0.25, 0.03, 0.07, true, i * 0.12));
  }
  public playWaterSplash(): void {
    this.playNoiseGrind(0.18, 600, 0.09, 0);
  }
  public playCastLine(): void {
    this.playTone(520, 0.12, 0.008, 0.055, false, 0);
    this.playNoiseGrind(0.22, 500, 0.08, 0.1);
  }
  public playFishBite(): void {
    this.playTone(740, 0.18, 0.01, 0.11, true, 0);
    this.playTone(987.77, 0.24, 0.01, 0.1, true, 0.07);
    this.vibrate(25);
  }
  public playCatchFish(): void {
    [440, 554.37, 659.25, 880].forEach((f, i) => this.playTone(f, 1.1, 0.018, 0.085, true, i * 0.065));
  }
  public playHealChime(): void {
    [329.63, 440, 523.25, 659.25].forEach((f, i) => this.playTone(f, 1.5, 0.06, 0.08, true, i * 0.07));
  }
  public playCampfireCook(): void {
    this.playNoiseGrind(0.65, 380, 0.1, 0);
    this.playTone(392, 1.2, 0.04, 0.08, true, 0.15);
    this.playTone(493.88, 1.4, 0.04, 0.075, true, 0.25);
  }
  public playBellResonance(pan = 0): void {
    this.playTone(220, 3.6, 0.015, 0.15, true, 0, pan);
    this.playTone(440, 3.0, 0.015, 0.09, true, 0, pan);
    this.playTone(659.25, 2.4, 0.02, 0.065, true, 0, pan);
  }
  public playToolFound(): void {
    [392, 523.25, 659.25, 783.99].forEach((f, i) => this.playTone(f, 1.6, 0.02, 0.095, true, i * 0.08));
  }
  public playVictorySwell(): void {
    [196, 246.94, 293.66, 392, 493.88, 587.33, 783.99].forEach((f, i) =>
      this.playTone(f, 4.8, 0.35, 0.075, true, i * 0.16),
    );
  }

  // === New Spatial Horror, Combat, Flute & Transition SFX ===
  public playSpatialFootstep(pan: number): void {
    this.playTone(84 + Math.random() * 14, 0.14, 0.01, 0.08, false, 0, pan);
    this.playTone(72, 0.15, 0.01, 0.06, false, 0.32, pan * 0.85);
  }
  public playSpatialWhisper(pan: number): void {
    this.playNoiseGrind(0.95, 1100, 0.1, 0, pan);
    this.playTone(415, 0.8, 0.2, 0.022, true, 0.05, pan);
  }
  public playMimicScream(): void {
    this.playTone(680, 0.5, 0.01, 0.14, true, 0, 0, 'sawtooth');
    this.playTone(230, 0.65, 0.01, 0.14, false, 0.05, 0, 'sawtooth');
    this.playNoiseGrind(0.6, 950, 0.22, 0);
    this.vibrate([50, 20, 90]);
  }
  public playSlash(): void {
    this.playNoiseGrind(0.14, 1400, 0.14, 0);
    this.playTone(185, 0.1, 0.005, 0.06, false, 0, 0, 'triangle');
  }
  public playParryClang(): void {
    this.playTone(980, 0.45, 0.005, 0.12, true, 0);
    this.playTone(1480, 0.35, 0.005, 0.09, true, 0.02);
    this.vibrate(35);
  }
  public playDodge(): void {
    this.playNoiseGrind(0.2, 720, 0.09, 0);
  }
  public playBowRelease(): void {
    this.playTone(240, 0.12, 0.004, 0.08, false, 0, 0, 'triangle');
    this.playNoiseGrind(0.1, 1800, 0.08, 0);
  }
  public playArrowHit(): void {
    this.playTone(150, 0.11, 0.004, 0.1, false, 0);
    this.vibrate(18);
  }
  public playLanternToggle(on: boolean): void {
    this.playNoiseGrind(0.16, on ? 1600 : 420, 0.09, 0);
    this.playTone(on ? 520 : 190, 0.18, 0.01, 0.06, true, 0);
  }
  public playFluteNote(freq: number, tier = 1): void {
    const wave: OscillatorType = tier >= 4 ? 'sawtooth' : tier >= 3 ? 'triangle' : 'sine';
    const dur = tier >= 4 ? 1.4 : 0.72;
    this.playTone(freq, dur, 0.05, tier >= 4 ? 0.075 : 0.095, tier >= 2, 0, 0, wave);
  }
  public playLevelTransition(): void {
    [130.81, 196.0, 261.63, 392.0].forEach((f, i) => this.playTone(f, 2.2, 0.4, 0.065, true, i * 0.12));
    this.playNoiseGrind(1.5, 420, 0.12, 0);
  }
  public playFallbackReject(): void {
    this.playTone(98, 1.8, 0.04, 0.15, true, 0, 0, 'sawtooth');
    this.playNoiseGrind(1.4, 240, 0.22, 0);
    this.vibrate([80, 40, 120]);
  }
}
