// Procedural Web Audio API Synthesizer + Haptics for MIVRA Quest

export type MusicMode =
  | 'menu'
  | 'world1'
  | 'world2'
  | 'world3'
  | 'world4'
  | 'boss'
  | 'final_boss';

class SoundEngine {
  private ctx: AudioContext | null = null;
  private sfxEnabled = true;
  private musicEnabled = true;
  private hapticsEnabled = true;

  private musicTimer: number | null = null;
  private musicStep = 0;
  private lastPushSoundTime = 0;

  private unlocked = false;
  private listenersAttached = false;
  private activeMusicMode: MusicMode | null = null;
  private desiredMusicMode: MusicMode | null = null;
  private menuBusGain: GainNode | null = null;

  constructor() {
    this.attachLifecycleListeners();
  }

  private attachLifecycleListeners() {
    if (this.listenersAttached || typeof window === 'undefined') return;
    this.listenersAttached = true;

    const handleGestureUnlock = () => {
      this.unlock();
    };

    window.addEventListener('pointerdown', handleGestureUnlock, { passive: true });
    window.addEventListener('touchstart', handleGestureUnlock, { passive: true });
    window.addEventListener('keydown', handleGestureUnlock, { passive: true });

    if (typeof document !== 'undefined') {
      document.addEventListener('visibilitychange', () => {
        if (document.hidden) {
          this.pauseEngineOnBackground();
        } else {
          this.resumeEngineOnForeground();
        }
      });
    }
  }

  private pauseEngineOnBackground() {
    if (this.musicTimer !== null) {
      window.clearInterval(this.musicTimer);
      this.musicTimer = null;
    }
    this.activeMusicMode = null;
    if (this.ctx && this.ctx.state === 'running') {
      this.ctx.suspend().catch(() => {});
    }
  }

  private resumeEngineOnForeground() {
    if (!this.unlocked) return;
    const ctx = this.ensureContext();
    if (!ctx) return;
    const finishResume = () => {
      if (this.musicEnabled && this.desiredMusicMode) {
        this.syncMusicPlayback();
      }
    };
    if (ctx.state === 'suspended') {
      ctx.resume().then(finishResume).catch(() => {});
    } else {
      finishResume();
    }
  }

  public configure(sfx: boolean, music: boolean, haptics: boolean) {
    const prevMusic = this.musicEnabled;
    this.sfxEnabled = sfx;
    this.musicEnabled = music;
    this.hapticsEnabled = haptics;

    if (!music) {
      this.stopTrackLoopOnly();
    } else if (!prevMusic && this.desiredMusicMode) {
      this.syncMusicPlayback();
    }
  }

  private ensureContext(): AudioContext | null {
    if (typeof window === 'undefined') return null;
    if (!this.ctx) {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return null;
      this.ctx = new AudioCtx();
    }
    if (this.ctx.state === 'suspended' && this.unlocked) {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  public unlock() {
    this.unlocked = true;
    const ctx = this.ensureContext();
    if (!ctx) return;

    const startIfReady = () => {
      if (this.musicEnabled && this.desiredMusicMode && this.activeMusicMode !== this.desiredMusicMode) {
        this.syncMusicPlayback();
      }
    };

    if (ctx.state === 'suspended') {
      ctx.resume().then(startIfReady).catch(() => {});
    } else {
      startIfReady();
    }
  }

  public vibrate(pattern: number | number[]) {
    if (!this.hapticsEnabled) return;
    try {
      const ua = (navigator as unknown as { userActivation?: { hasBeenActive?: boolean } }).userActivation;
      if (ua && !ua.hasBeenActive) return;
      navigator.vibrate?.(pattern);
    } catch {
      // Ignore unsupported vibrate
    }
  }

  private playTone(
    freqStart: number,
    freqEnd: number,
    duration: number,
    type: OscillatorType = 'sine',
    gainPeak = 0.14,
    delay = 0
  ) {
    if (!this.sfxEnabled || !this.unlocked) return;
    const ctx = this.ensureContext();
    if (!ctx || ctx.state !== 'running') return;

    const now = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(Math.max(40, freqStart), now);
    if (freqEnd !== freqStart) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(40, freqEnd), now + duration);
    }
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(gainPeak, now + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);

    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + duration + 0.02);
  }

  private playNoise(duration: number, gainPeak = 0.08, highpassHz = 600) {
    if (!this.sfxEnabled || !this.unlocked) return;
    const ctx = this.ensureContext();
    if (!ctx || ctx.state !== 'running') return;

    const sampleCount = Math.floor(ctx.sampleRate * duration);
    const buffer = ctx.createBuffer(1, sampleCount, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < sampleCount; i++) {
      data[i] = Math.random() * 2 - 1;
    }

    const source = ctx.createBufferSource();
    source.buffer = buffer;

    const filter = ctx.createBiquadFilter();
    filter.type = 'highpass';
    filter.frequency.value = highpassHz;

    const gain = ctx.createGain();
    const now = ctx.currentTime;
    gain.gain.setValueAtTime(gainPeak, now);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);

    source.connect(filter);
    filter.connect(gain);
    gain.connect(ctx.destination);
    source.start(now);
  }

  private playBandNoise(
    duration: number,
    gainPeak: number,
    freqStart: number,
    freqEnd: number,
    q = 1.6,
    delay = 0
  ) {
    if (!this.sfxEnabled || !this.unlocked) return;
    const ctx = this.ensureContext();
    if (!ctx || ctx.state !== 'running') return;

    const sampleCount = Math.max(128, Math.floor(ctx.sampleRate * duration));
    const buffer = ctx.createBuffer(1, sampleCount, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < sampleCount; i++) {
      data[i] = Math.random() * 2 - 1;
    }

    const source = ctx.createBufferSource();
    source.buffer = buffer;

    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.Q.value = q;
    const now = ctx.currentTime + delay;
    filter.frequency.setValueAtTime(Math.max(80, freqStart), now);
    if (freqEnd !== freqStart) {
      filter.frequency.exponentialRampToValueAtTime(Math.max(80, freqEnd), now + duration);
    }

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(gainPeak, now + 0.01);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);

    source.connect(filter);
    filter.connect(gain);
    gain.connect(ctx.destination);
    source.start(now);
  }

  // Rhythmic running footsteps synced to Dot's stride peak
  public playFootstep(surface: 'grass' | 'stone' | 'paper' | 'ink' = 'grass') {
    if (!this.sfxEnabled || !this.unlocked) return;
    const jitter = 0.88 + Math.random() * 0.24;
    if (surface === 'stone') {
      this.playTone(155 * jitter, 88 * jitter, 0.048, 'triangle', 0.055);
      this.playBandNoise(0.036, 0.035, 1300 * jitter, 900 * jitter, 2.0);
    } else if (surface === 'paper') {
      this.playTone(210 * jitter, 130 * jitter, 0.045, 'sine', 0.045);
      this.playBandNoise(0.055, 0.042, 2200 * jitter, 1450 * jitter, 1.3);
    } else if (surface === 'ink') {
      this.playTone(170 * jitter, 95 * jitter, 0.055, 'sine', 0.055);
      this.playBandNoise(0.05, 0.038, 1000 * jitter, 650 * jitter, 1.5);
    } else {
      // Soft natural grass/earth tap
      this.playTone(135 * jitter, 76 * jitter, 0.052, 'triangle', 0.052);
      this.playBandNoise(0.048, 0.042, 1650 * jitter, 1050 * jitter, 1.4);
    }
  }

  // Subtle dirt/grass scuff on sudden turn-around
  public playSkid() {
    if (!this.sfxEnabled || !this.unlocked) return;
    const jitter = 0.92 + Math.random() * 0.16;
    this.playBandNoise(0.075, 0.045, 1900 * jitter, 850 * jitter, 1.8);
  }

  // Layered Hornet-style jump: swift cloak air-whoosh + Dot's crisp cute vocal chirp ("Hop!")
  public playJump() {
    const jitter = 0.94 + Math.random() * 0.14;
    // Swift fabric/cloak air-whoosh
    this.playBandNoise(0.14, 0.068, 550 * jitter, 2400 * jitter, 1.3);
    // Crisp determined cute vocal chirp
    this.playTone(355 * jitter, 690 * jitter, 0.125, 'triangle', 0.13);
    this.playTone(540 * jitter, 880 * jitter, 0.085, 'sine', 0.075, 0.015);
  }

  // Soft cloth-thud landing scaled by impact fall velocity
  public playLand(impactSpeed = 300, surface: 'grass' | 'stone' | 'paper' | 'ink' = 'grass') {
    if (!this.sfxEnabled || !this.unlocked) return;
    const norm = Math.max(0.25, Math.min(1, (impactSpeed - 120) / 680));
    const jitter = 0.92 + Math.random() * 0.16;
    const baseHz = surface === 'stone' ? 145 : surface === 'paper' ? 175 : 120;
    this.playTone(baseHz * jitter, 52 * jitter, 0.07 + norm * 0.04, 'triangle', 0.055 + norm * 0.065);
    this.playBandNoise(0.065 + norm * 0.04, 0.03 + norm * 0.05, 950 * jitter, 420 * jitter, 1.2);
  }

  // Soft effort hum when Dot pushes crates
  public playPushEffort() {
    const now = performance.now();
    if (now - this.lastPushSoundTime < 280) return;
    this.lastPushSoundTime = now;
    this.playTone(145, 165, 0.11, 'triangle', 0.05);
  }

  // Crunchy pixel burst on stomping Glitch Cube
  public playStomp() {
    this.playTone(220, 72, 0.14, 'square', 0.13);
    this.playTone(480, 680, 0.1, 'triangle', 0.1, 0.04);
    this.playNoise(0.11, 0.09, 900);
    this.vibrate(25);
  }

  // Cute cartoon "ouch" pitch-drop on damage
  public playHurt() {
    this.playTone(460, 140, 0.22, 'sawtooth', 0.13);
    this.playTone(310, 110, 0.2, 'triangle', 0.1, 0.03);
    this.vibrate([45, 35, 65]);
  }

  // Ascending combo chime for MIVRA pixels
  public playPixelPickup(combo = 0, isStar = false) {
    const semitones = Math.min(12, combo);
    const base = (isStar ? 587 : 523) * Math.pow(2, semitones / 12);
    this.playTone(base, base * 1.25, 0.12, 'sine', 0.12);
    if (isStar) {
      this.playTone(base * 1.5, base * 2, 0.18, 'triangle', 0.1, 0.06);
      this.vibrate(18);
    }
  }

  // Energetic sparkle chime when activating Miv's Spirit Shield
  public playCompanionShield() {
    this.playTone(523.25, 659.25, 0.14, 'sine', 0.12, 0);
    this.playTone(659.25, 783.99, 0.14, 'triangle', 0.11, 0.06);
    this.playTone(1046.5, 1318.5, 0.24, 'sine', 0.11, 0.12);
    this.vibrate([15, 20, 25]);
  }

  public playSpring() {
    this.playTone(210, 740, 0.22, 'sine', 0.14);
    this.playTone(320, 960, 0.18, 'triangle', 0.08, 0.03);
    this.vibrate(20);
  }

  public playGateUnlock() {
    this.playTone(392, 523.25, 0.12, 'triangle', 0.11, 0);
    this.playTone(523.25, 659.25, 0.16, 'sine', 0.11, 0.08);
  }

  public playCheckpoint() {
    this.playTone(440, 440, 0.14, 'sine', 0.1, 0);
    this.playTone(554.37, 554.37, 0.14, 'sine', 0.1, 0.07);
    this.playTone(659.25, 880, 0.26, 'triangle', 0.12, 0.14);
    this.vibrate(30);
  }

  public playBossSlam() {
    this.playTone(115, 38, 0.28, 'sawtooth', 0.18);
    this.playNoise(0.2, 0.12, 180);
    this.vibrate([50, 30, 50]);
  }

  public playStoryCue(mood: 'calm' | 'ominous' | 'action' | 'resolve') {
    if (!this.sfxEnabled) return;
    if (mood === 'calm') {
      this.playTone(440, 523.25, 0.25, 'sine', 0.06);
    } else if (mood === 'ominous') {
      this.playTone(130, 88, 0.35, 'sawtooth', 0.08);
    } else if (mood === 'action') {
      this.playTone(330, 220, 0.22, 'square', 0.07);
    } else {
      this.playTone(523.25, 783.99, 0.3, 'triangle', 0.08);
    }
  }

  public playRafifFlight() {
    this.playTone(480, 880, 0.2, 'triangle', 0.11, 0);
    this.playTone(640, 1120, 0.22, 'sine', 0.1, 0.05);
    this.playNoise(0.14, 0.04, 1400);
    this.vibrate(20);
  }

  public playMeroShockwave() {
    this.playTone(180, 62, 0.24, 'sawtooth', 0.15, 0);
    this.playTone(392, 784, 0.2, 'triangle', 0.12, 0.04);
    this.playNoise(0.15, 0.08, 450);
    this.vibrate([30, 20, 35]);
  }

  public playPixelRewrite() {
    const chord = [523.25, 659.25, 783.99, 1046.5, 1318.5];
    chord.forEach((f, i) => {
      this.playTone(f, f * 1.12, 0.34, i % 2 === 0 ? 'sine' : 'triangle', 0.1, i * 0.04);
    });
    this.vibrate([25, 20, 45]);
  }

  public playPaperCollapse() {
    this.playNoise(0.14, 0.07, 1100);
    this.playTone(280, 140, 0.14, 'triangle', 0.08);
  }

  public playPaperFlutter() {
    this.playBandNoise(0.08, 0.045, 1900, 1100, 1.4);
  }

  public playPaperclipBoing() {
    this.playTone(280, 880, 0.2, 'triangle', 0.13);
    this.playTone(540, 1120, 0.15, 'sine', 0.08, 0.025);
    this.vibrate(18);
  }

  public playInkSplash() {
    this.playTone(210, 92, 0.12, 'sine', 0.09);
    this.playBandNoise(0.1, 0.055, 700, 1600, 1.3);
  }

  public playPendulumWhoosh() {
    this.playBandNoise(0.14, 0.04, 340, 780, 1.5);
  }

  public playLaserZap() {
    this.playTone(760, 210, 0.16, 'sawtooth', 0.09);
  }

  public playLoreWhisper() {
    this.playTone(587.33, 880, 0.28, 'sine', 0.08, 0);
    this.playTone(880, 1174.66, 0.32, 'triangle', 0.06, 0.08);
  }

  public playSecretWallShatter() {
    this.playTone(170, 58, 0.24, 'sawtooth', 0.14, 0);
    this.playTone(320, 640, 0.18, 'triangle', 0.1, 0.05);
    this.playNoise(0.22, 0.11, 380);
    this.vibrate([25, 20, 35]);
  }

  public playSecretPing() {
    this.playTone(1046.5, 1318.5, 0.14, 'sine', 0.055, 0);
    this.playTone(1567.98, 1567.98, 0.16, 'sine', 0.04, 0.06);
  }

  public playCrystalShimmer() {
    const f = 987.77 + Math.random() * 260;
    this.playTone(f, f * 1.18, 0.16, 'sine', 0.035, 0);
  }

  public playGrandEndingFanfare() {
    const notes = [523.25, 659.25, 783.99, 1046.5, 987.77, 1046.5, 1318.5];
    notes.forEach((n, idx) => {
      this.playTone(n, n * 1.01, 0.36, idx % 2 === 0 ? 'triangle' : 'sine', 0.13, idx * 0.12);
    });
    this.vibrate([35, 30, 60]);
  }

  public playVictory() {
    const notes = [523.25, 659.25, 783.99, 1046.5];
    notes.forEach((n, idx) => {
      this.playTone(n, n * 1.02, 0.24, 'triangle', 0.12, idx * 0.09);
    });
    this.vibrate([25, 35, 50]);
  }

  public playDefeat() {
    this.playTone(340, 220, 0.2, 'triangle', 0.11, 0);
    this.playTone(220, 130, 0.32, 'sawtooth', 0.1, 0.16);
  }

  public playHeartbeat() {
    if (!this.sfxEnabled || !this.unlocked) return;
    this.playTone(64, 46, 0.11, 'sine', 0.085, 0);
    this.playTone(54, 40, 0.14, 'sine', 0.065, 0.16);
  }

  public playBossIntro() {
    if (!this.sfxEnabled || !this.unlocked) return;
    this.playTone(98, 73.42, 0.55, 'sawtooth', 0.07, 0);
    this.playTone(146.83, 146.83, 0.65, 'triangle', 0.08, 0.06);
    this.playTone(220, 293.66, 0.55, 'sine', 0.065, 0.16);
    this.vibrate([25, 20, 40]);
  }

  // Dedicated calm, atmospheric, crystalline MIVRA ambient loop for MainMenu & WorldSelect
  public playMenuMusic() {
    if (this.desiredMusicMode === 'menu' && this.activeMusicMode === 'menu' && this.musicTimer !== null) {
      return;
    }
    this.desiredMusicMode = 'menu';
    if (!this.musicEnabled || !this.unlocked) return;
    this.syncMusicPlayback();
  }

  public startMusic(mode: MusicMode = 'world1') {
    if (this.desiredMusicMode === mode && this.activeMusicMode === mode && this.musicTimer !== null) {
      return;
    }
    this.desiredMusicMode = mode;
    if (!this.musicEnabled || !this.unlocked) return;
    this.syncMusicPlayback();
  }

  public stopMusic(clearIntent = false) {
    if (clearIntent) {
      this.desiredMusicMode = null;
    }
    this.stopTrackLoopOnly();
  }

  private fadeOutMenuBus() {
    if (!this.menuBusGain || !this.ctx) {
      this.menuBusGain = null;
      return;
    }
    const bus = this.menuBusGain;
    const now = this.ctx.currentTime;
    this.menuBusGain = null;
    try {
      bus.gain.cancelScheduledValues(now);
      bus.gain.setValueAtTime(Math.max(0.0001, bus.gain.value), now);
      bus.gain.exponentialRampToValueAtTime(0.0001, now + 0.18);
      window.setTimeout(() => {
        try {
          bus.disconnect();
        } catch {
          // Ignore already disconnected node
        }
      }, 220);
    } catch {
      // Ignore AudioContext state transitions
    }
  }

  private stopTrackLoopOnly() {
    if (this.musicTimer !== null) {
      window.clearInterval(this.musicTimer);
      this.musicTimer = null;
    }
    this.fadeOutMenuBus();
    this.activeMusicMode = null;
  }

  private syncMusicPlayback() {
    const mode = this.desiredMusicMode;
    if (!mode || !this.musicEnabled || !this.unlocked) return;
    if (typeof document !== 'undefined' && document.hidden) return;
    if (this.activeMusicMode === mode && this.musicTimer !== null) return;

    const ctx = this.ensureContext();
    if (!ctx || ctx.state !== 'running') return;

    this.stopTrackLoopOnly();
    this.activeMusicMode = mode;

    if (mode === 'menu') {
      this.startMenuAmbientLoop(ctx);
    } else {
      this.startGameplayScaleLoop(ctx, mode);
    }
  }

  private startMenuAmbientLoop(ctx: AudioContext) {
    const bus = ctx.createGain();
    bus.gain.setValueAtTime(0.0001, ctx.currentTime);
    bus.gain.linearRampToValueAtTime(1.0, ctx.currentTime + 0.35);
    bus.connect(ctx.destination);
    this.menuBusGain = bus;

    // Warm MIVRA chord pads (Dmaj9 -> Gmaj7 -> Bm7 -> A6) + crystalline bell arpeggio
    const chords: number[][] = [
      [146.83, 220.0, 329.63, 369.99],
      [196.0, 246.94, 293.66, 369.99],
      [123.47, 220.0, 293.66, 369.99],
      [110.0, 220.0, 277.18, 329.63],
    ];
    const bells = [
      587.33, 739.99, 880.0, 1108.73, 880.0, 739.99,
      587.33, 739.99, 987.77, 1174.66, 987.77, 739.99,
      493.88, 739.99, 880.0, 1174.66, 880.0, 659.25,
      554.37, 659.25, 880.0, 1108.73, 880.0, 659.25,
    ];

    const triggerMenuTick = () => {
      if (!this.musicEnabled || this.activeMusicMode !== 'menu' || !this.menuBusGain) return;
      if (ctx.state !== 'running') return;

      const step = this.musicStep++;
      const now = ctx.currentTime;

      // Soft warm pad every 6 steps (~3.1s)
      if (step % 6 === 0) {
        const chord = chords[Math.floor(step / 6) % chords.length];
        for (const freq of chord) {
          const padOsc = ctx.createOscillator();
          const padGain = ctx.createGain();
          padOsc.type = 'sine';
          padOsc.frequency.setValueAtTime(freq, now);
          padGain.gain.setValueAtTime(0.0001, now);
          padGain.gain.linearRampToValueAtTime(0.015, now + 0.75);
          padGain.gain.exponentialRampToValueAtTime(0.0001, now + 3.25);
          padOsc.connect(padGain);
          padGain.connect(this.menuBusGain);
          padOsc.start(now);
          padOsc.stop(now + 3.3);
        }
      }

      // Gentle crystalline bell arpeggio
      const bellFreq = bells[step % bells.length];
      const bellOsc = ctx.createOscillator();
      const bellGain = ctx.createGain();
      bellOsc.type = 'sine';
      bellOsc.frequency.setValueAtTime(bellFreq, now);
      bellGain.gain.setValueAtTime(0.0001, now);
      bellGain.gain.linearRampToValueAtTime(0.032, now + 0.018);
      bellGain.gain.exponentialRampToValueAtTime(0.0001, now + 1.05);
      bellOsc.connect(bellGain);
      bellGain.connect(this.menuBusGain);
      bellOsc.start(now);
      bellOsc.stop(now + 1.1);

      // Subtle harmonic shimmer on alternate beats
      if (step % 2 === 0) {
        const shimOsc = ctx.createOscillator();
        const shimGain = ctx.createGain();
        shimOsc.type = 'triangle';
        shimOsc.frequency.setValueAtTime(bellFreq * 2, now);
        shimGain.gain.setValueAtTime(0.0001, now);
        shimGain.gain.linearRampToValueAtTime(0.0065, now + 0.012);
        shimGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.52);
        shimOsc.connect(shimGain);
        shimGain.connect(this.menuBusGain);
        shimOsc.start(now);
        shimOsc.stop(now + 0.55);
      }
    };

    triggerMenuTick();
    this.musicTimer = window.setInterval(triggerMenuTick, 520);
  }

  private startGameplayScaleLoop(ctx: AudioContext, mode: Exclude<MusicMode, 'menu'>) {
    const scales: Record<Exclude<MusicMode, 'menu'>, number[]> = {
      world1: [293.66, 369.99, 440.0, 523.25, 440.0, 369.99, 329.63, 392.0],
      world2: [329.63, 392.0, 493.88, 392.0, 349.23, 440.0, 523.25, 493.88],
      world3: [246.94, 329.63, 392.0, 493.88, 587.33, 493.88, 392.0, 329.63],
      world4: [220.0, 293.66, 349.23, 440.0, 523.25, 440.0, 329.63, 293.66],
      boss: [196.0, 233.08, 261.63, 196.0, 293.66, 261.63, 233.08, 174.61],
      final_boss: [164.81, 220.0, 261.63, 246.94, 293.66, 329.63, 261.63, 196.0],
    };
    const tempo =
      mode === 'final_boss'
        ? 230
        : mode === 'boss'
          ? 280
          : mode === 'world2'
            ? 320
            : mode === 'world4'
              ? 340
              : mode === 'world3'
                ? 400
                : 460;
    const notes = scales[mode];

    this.musicTimer = window.setInterval(() => {
      if (!this.musicEnabled || this.activeMusicMode !== mode) return;
      if (ctx.state !== 'running') return;

      const step = this.musicStep++;
      const freq = notes[step % notes.length];
      const now = ctx.currentTime;

      if (mode === 'world2') {
        // World 2: Crisp staccato parchment-harp pluck + subtle tense low pulse
        const harpOsc = ctx.createOscillator();
        const harpGain = ctx.createGain();
        harpOsc.type = 'triangle';
        harpOsc.frequency.setValueAtTime(freq, now);
        harpGain.gain.setValueAtTime(0.0001, now);
        harpGain.gain.linearRampToValueAtTime(0.036, now + 0.012);
        harpGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.21);
        harpOsc.connect(harpGain);
        harpGain.connect(ctx.destination);
        harpOsc.start(now);
        harpOsc.stop(now + 0.23);

        if (step % 2 === 0) {
          const pulseOsc = ctx.createOscillator();
          const pulseGain = ctx.createGain();
          pulseOsc.type = 'sine';
          pulseOsc.frequency.setValueAtTime(step % 4 === 0 ? 110 : 123.47, now);
          pulseGain.gain.setValueAtTime(0.0001, now);
          pulseGain.gain.linearRampToValueAtTime(0.022, now + 0.02);
          pulseGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.28);
          pulseOsc.connect(pulseGain);
          pulseGain.connect(ctx.destination);
          pulseOsc.start(now);
          pulseOsc.stop(now + 0.3);
        }
        return;
      }

      if (mode === 'world3') {
        // World 3: Flowing aquatic electric-piano arpeggio + soft wave-pad swells
        const epOsc = ctx.createOscillator();
        const epGain = ctx.createGain();
        epOsc.type = 'sine';
        epOsc.frequency.setValueAtTime(freq, now);
        epGain.gain.setValueAtTime(0.0001, now);
        epGain.gain.linearRampToValueAtTime(0.032, now + 0.03);
        epGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.56);
        epOsc.connect(epGain);
        epGain.connect(ctx.destination);
        epOsc.start(now);
        epOsc.stop(now + 0.58);

        if (step % 4 === 0) {
          const padOsc = ctx.createOscillator();
          const padGain = ctx.createGain();
          padOsc.type = 'triangle';
          padOsc.frequency.setValueAtTime(freq * 0.5, now);
          padGain.gain.setValueAtTime(0.0001, now);
          padGain.gain.linearRampToValueAtTime(0.015, now + 0.45);
          padGain.gain.exponentialRampToValueAtTime(0.0001, now + 1.55);
          padOsc.connect(padGain);
          padGain.connect(ctx.destination);
          padOsc.start(now);
          padOsc.stop(now + 1.6);
        }
        return;
      }

      if (mode === 'world4') {
        // World 4: Rising Solar-Gold synth arpeggio + deep clockwork spire pulse
        const leadOsc = ctx.createOscillator();
        const leadGain = ctx.createGain();
        leadOsc.type = 'sawtooth';
        leadOsc.frequency.setValueAtTime(freq, now);
        const filter = ctx.createBiquadFilter();
        filter.type = 'lowpass';
        filter.frequency.setValueAtTime(1450, now);
        leadGain.gain.setValueAtTime(0.0001, now);
        leadGain.gain.linearRampToValueAtTime(0.024, now + 0.02);
        leadGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.32);
        leadOsc.connect(filter);
        filter.connect(leadGain);
        leadGain.connect(ctx.destination);
        leadOsc.start(now);
        leadOsc.stop(now + 0.34);

        // Golden octave shimmer
        const bellOsc = ctx.createOscillator();
        const bellGain = ctx.createGain();
        bellOsc.type = 'sine';
        bellOsc.frequency.setValueAtTime(freq * 2, now);
        bellGain.gain.setValueAtTime(0.0001, now);
        bellGain.gain.linearRampToValueAtTime(0.016, now + 0.015);
        bellGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.25);
        bellOsc.connect(bellGain);
        bellGain.connect(ctx.destination);
        bellOsc.start(now);
        bellOsc.stop(now + 0.27);

        if (step % 2 === 0) {
          const clkOsc = ctx.createOscillator();
          const clkGain = ctx.createGain();
          clkOsc.type = 'triangle';
          clkOsc.frequency.setValueAtTime(step % 4 === 0 ? 110 : 146.83, now);
          clkGain.gain.setValueAtTime(0.0001, now);
          clkGain.gain.linearRampToValueAtTime(0.028, now + 0.015);
          clkGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.26);
          clkOsc.connect(clkGain);
          clkGain.connect(ctx.destination);
          clkOsc.start(now);
          clkOsc.stop(now + 0.28);
        }
        return;
      }

      if (mode === 'final_boss') {
        // Final Boss: Multi-layered King Null synth bass + high tension lead
        const bassOsc = ctx.createOscillator();
        const bassGain = ctx.createGain();
        bassOsc.type = 'sawtooth';
        bassOsc.frequency.setValueAtTime(freq * 0.5, now);
        const lp = ctx.createBiquadFilter();
        lp.type = 'lowpass';
        lp.frequency.setValueAtTime(620, now);
        bassGain.gain.setValueAtTime(0.0001, now);
        bassGain.gain.linearRampToValueAtTime(0.044, now + 0.018);
        bassGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.21);
        bassOsc.connect(lp);
        lp.connect(bassGain);
        bassGain.connect(ctx.destination);
        bassOsc.start(now);
        bassOsc.stop(now + 0.22);

        const leadOsc = ctx.createOscillator();
        const leadGain = ctx.createGain();
        leadOsc.type = step % 2 === 0 ? 'square' : 'triangle';
        leadOsc.frequency.setValueAtTime(freq * (step % 4 === 3 ? 2 : 1), now);
        leadGain.gain.setValueAtTime(0.0001, now);
        leadGain.gain.linearRampToValueAtTime(0.022, now + 0.014);
        leadGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.19);
        leadOsc.connect(leadGain);
        leadGain.connect(ctx.destination);
        leadOsc.start(now);
        leadOsc.stop(now + 0.21);
        return;
      }

      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = mode === 'boss' ? 'triangle' : 'sine';
      osc.frequency.setValueAtTime(freq, now);
      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.linearRampToValueAtTime(
        mode === 'boss' ? 0.045 : 0.032,
        now + 0.04
      );
      gain.gain.exponentialRampToValueAtTime(0.0001, now + (tempo / 1000) * 0.9);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + tempo / 1000);
    }, tempo);
  }
}

export const soundEngine = new SoundEngine();
