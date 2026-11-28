export class HorrorAudio {
  constructor() {
    this.ctx = null;
    this.master = null;
    this.volume = 0.7;
    this.droneOsc1 = null;
    this.droneOsc2 = null;
    this.droneGain = null;
    this.mode = "silent";
    this.heartbeatTimer = 0;
    this.birdTimer = 0;
  }

  init() {
    if (this.ctx) {
      if (this.ctx.state === "suspended") this.ctx.resume();
      return;
    }
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    this.ctx = new AudioCtx();
    this.master = this.ctx.createGain();
    this.master.gain.value = this.volume;
    this.master.connect(this.ctx.destination);

    this._setupDrone();
  }

  setVolume(v) {
    this.volume = Math.max(0, Math.min(1, v));
    if (this.master) {
      this.master.gain.setTargetAtTime(this.volume, this.ctx.currentTime, 0.05);
    }
  }

  _setupDrone() {
    const now = this.ctx.currentTime;
    this.droneGain = this.ctx.createGain();
    this.droneGain.gain.value = 0.0;

    const filter = this.ctx.createBiquadFilter();
    filter.type = "lowpass";
    filter.frequency.value = 140;

    this.droneOsc1 = this.ctx.createOscillator();
    this.droneOsc1.type = "sawtooth";
    this.droneOsc1.frequency.value = 48;

    this.droneOsc2 = this.ctx.createOscillator();
    this.droneOsc2.type = "triangle";
    this.droneOsc2.frequency.value = 51.5;

    this.droneOsc1.connect(filter);
    this.droneOsc2.connect(filter);
    filter.connect(this.droneGain);
    this.droneGain.connect(this.master);

    this.droneOsc1.start(now);
    this.droneOsc2.start(now);
  }

  setAmbientMode(mode) {
    this.mode = mode;
    if (!this.ctx || !this.droneGain) return;
    const now = this.ctx.currentTime;
    if (mode === "dark") {
      this.droneOsc1.frequency.setTargetAtTime(48, now, 0.4);
      this.droneOsc2.frequency.setTargetAtTime(51.5, now, 0.4);
      this.droneGain.gain.setTargetAtTime(0.11, now, 0.6);
    } else if (mode === "chase") {
      this.droneOsc1.frequency.setTargetAtTime(62, now, 0.2);
      this.droneOsc2.frequency.setTargetAtTime(66.5, now, 0.2);
      this.droneGain.gain.setTargetAtTime(0.24, now, 0.2);
    } else if (mode === "morning") {
      this.droneGain.gain.setTargetAtTime(0.0, now, 0.8);
      this._playMorningChord();
    } else {
      this.droneGain.gain.setTargetAtTime(0.0, now, 0.3);
    }
  }

  update(dt, tension = 0) {
    if (!this.ctx || this.ctx.state !== "running") return;

    if (this.mode === "chase" || tension > 0.25) {
      const rate = this.mode === "chase" ? 0.42 : Math.max(0.55, 1.3 - tension * 0.7);
      this.heartbeatTimer -= dt;
      if (this.heartbeatTimer <= 0) {
        this.heartbeatTimer = rate;
        this.playHeartbeat(this.mode === "chase" ? 1.0 : tension);
      }
    }

    if (this.mode === "morning") {
      this.birdTimer -= dt;
      if (this.birdTimer <= 0) {
        this.birdTimer = 1.6 + Math.random() * 2.4;
        this._playBirdChirp();
      }
    }
  }

  _noiseBuffer(duration = 0.5) {
    const sampleRate = this.ctx.sampleRate;
    const length = Math.floor(sampleRate * duration);
    const buffer = this.ctx.createBuffer(1, length, sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < length; i++) {
      data[i] = Math.random() * 2 - 1;
    }
    return buffer;
  }

  playHeartbeat(intensity = 0.6) {
    if (!this.ctx) return;
    const now = this.ctx.currentTime;
    const beats = [0, 0.16];
    beats.forEach((offset, idx) => {
      const osc = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      osc.type = "sine";
      osc.frequency.setValueAtTime(idx === 0 ? 68 : 54, now + offset);
      osc.frequency.exponentialRampToValueAtTime(28, now + offset + 0.12);

      const peak = (idx === 0 ? 0.38 : 0.26) * Math.max(0.3, intensity);
      g.gain.setValueAtTime(0.001, now + offset);
      g.gain.linearRampToValueAtTime(peak, now + offset + 0.02);
      g.gain.exponentialRampToValueAtTime(0.001, now + offset + 0.16);

      osc.connect(g);
      g.connect(this.master);
      osc.start(now + offset);
      osc.stop(now + offset + 0.18);
    });
  }

  playFootstep(sprinting = false) {
    if (!this.ctx) return;
    const now = this.ctx.currentTime;
    const src = this.ctx.createBufferSource();
    src.buffer = this._noiseBuffer(0.09);

    const filter = this.ctx.createBiquadFilter();
    filter.type = "lowpass";
    filter.frequency.value = sprinting ? 360 : 240;

    const g = this.ctx.createGain();
    g.gain.setValueAtTime(sprinting ? 0.28 : 0.14, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.085);

    src.connect(filter);
    filter.connect(g);
    g.connect(this.master);
    src.start(now);
  }

  playPopup(corrupted = false) {
    if (!this.ctx) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = corrupted ? "sawtooth" : "square";
    osc.frequency.setValueAtTime(corrupted ? 190 : 880, now);
    osc.frequency.setValueAtTime(corrupted ? 132 : 660, now + 0.07);
    if (corrupted) {
      osc.frequency.linearRampToValueAtTime(85, now + 0.28);
    }

    g.gain.setValueAtTime(0.18, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + (corrupted ? 0.32 : 0.18));

    osc.connect(g);
    g.connect(this.master);
    osc.start(now);
    osc.stop(now + (corrupted ? 0.34 : 0.2));
  }

  playGlitch() {
    if (!this.ctx) return;
    const now = this.ctx.currentTime;
    const src = this.ctx.createBufferSource();
    src.buffer = this._noiseBuffer(0.26);

    const filter = this.ctx.createBiquadFilter();
    filter.type = "bandpass";
    filter.frequency.setValueAtTime(1400, now);
    filter.frequency.linearRampToValueAtTime(220, now + 0.25);

    const g = this.ctx.createGain();
    g.gain.setValueAtTime(0.32, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.25);

    src.connect(filter);
    filter.connect(g);
    g.connect(this.master);
    src.start(now);
  }

  playFluorescentBuzz(intensity = 0.5) {
    if (!this.ctx) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = "sawtooth";
    osc.frequency.value = 120;

    const filter = this.ctx.createBiquadFilter();
    filter.type = "bandpass";
    filter.frequency.value = 1900;
    filter.Q.value = 3;

    g.gain.setValueAtTime(0.06 * intensity, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.08);

    osc.connect(filter);
    filter.connect(g);
    g.connect(this.master);
    osc.start(now);
    osc.stop(now + 0.085);
  }

  playDoorKnock() {
    if (!this.ctx) return;
    const now = this.ctx.currentTime;
    [0, 0.28, 0.54].forEach((offset) => {
      const osc = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      osc.type = "triangle";
      osc.frequency.setValueAtTime(125, now + offset);
      osc.frequency.exponentialRampToValueAtTime(42, now + offset + 0.11);

      g.gain.setValueAtTime(0.45, now + offset);
      g.gain.exponentialRampToValueAtTime(0.001, now + offset + 0.13);

      osc.connect(g);
      g.connect(this.master);
      osc.start(now + offset);
      osc.stop(now + offset + 0.14);
    });
  }

  playDoorCreak() {
    if (!this.ctx) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = "sawtooth";
    osc.frequency.setValueAtTime(210, now);
    osc.frequency.linearRampToValueAtTime(340, now + 0.2);
    osc.frequency.linearRampToValueAtTime(160, now + 0.45);

    const filter = this.ctx.createBiquadFilter();
    filter.type = "bandpass";
    filter.frequency.value = 500;
    filter.Q.value = 6;

    g.gain.setValueAtTime(0.08, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.45);

    osc.connect(filter);
    filter.connect(g);
    g.connect(this.master);
    osc.start(now);
    osc.stop(now + 0.46);
  }

  playIntercom() {
    if (!this.ctx) return;
    const now = this.ctx.currentTime;
    [0, 0.26].forEach((offset, i) => {
      const osc = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      osc.type = "sine";
      osc.frequency.value = i === 0 ? 784 : 659;
      g.gain.setValueAtTime(0.22, now + offset);
      g.gain.exponentialRampToValueAtTime(0.001, now + offset + 0.35);
      osc.connect(g);
      g.connect(this.master);
      osc.start(now + offset);
      osc.stop(now + offset + 0.36);
    });
  }

  playBoiling() {
    if (!this.ctx) return;
    const now = this.ctx.currentTime;
    const src = this.ctx.createBufferSource();
    src.buffer = this._noiseBuffer(1.1);
    const filter = this.ctx.createBiquadFilter();
    filter.type = "bandpass";
    filter.frequency.value = 1800;
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(0.001, now);
    g.gain.linearRampToValueAtTime(0.16, now + 0.2);
    g.gain.exponentialRampToValueAtTime(0.001, now + 1.05);
    src.connect(filter);
    filter.connect(g);
    g.connect(this.master);
    src.start(now);
  }

  playGunCock() {
    if (!this.ctx) return;
    const now = this.ctx.currentTime;
    [0, 0.09].forEach((offset, i) => {
      const src = this.ctx.createBufferSource();
      src.buffer = this._noiseBuffer(0.04);
      const filter = this.ctx.createBiquadFilter();
      filter.type = "highpass";
      filter.frequency.value = i === 0 ? 2200 : 3200;
      const g = this.ctx.createGain();
      g.gain.setValueAtTime(0.28, now + offset);
      g.gain.exponentialRampToValueAtTime(0.001, now + offset + 0.04);
      src.connect(filter);
      filter.connect(g);
      g.connect(this.master);
      src.start(now + offset);
    });
  }

  playGunshot() {
    if (!this.ctx) return;
    const now = this.ctx.currentTime;

    // Loud noise crack
    const src = this.ctx.createBufferSource();
    src.buffer = this._noiseBuffer(0.95);
    const filter = this.ctx.createBiquadFilter();
    filter.type = "lowpass";
    filter.frequency.setValueAtTime(3800, now);
    filter.frequency.exponentialRampToValueAtTime(180, now + 0.85);

    const g = this.ctx.createGain();
    g.gain.setValueAtTime(0.95, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.9);

    src.connect(filter);
    filter.connect(g);
    g.connect(this.master);
    src.start(now);

    // Sub punch
    const osc = this.ctx.createOscillator();
    const og = this.ctx.createGain();
    osc.type = "sine";
    osc.frequency.setValueAtTime(150, now);
    osc.frequency.exponentialRampToValueAtTime(28, now + 0.32);
    og.gain.setValueAtTime(0.7, now);
    og.gain.exponentialRampToValueAtTime(0.001, now + 0.35);
    osc.connect(og);
    og.connect(this.master);
    osc.start(now);
    osc.stop(now + 0.36);
  }

  playJumpscare(cute = false) {
    if (!this.ctx) return;
    const now = this.ctx.currentTime;

    if (cute) {
      // Playful cartoon "boo!" chime instead of scary shriek
      const notes = [523.25, 659.25, 783.99];
      notes.forEach((f, idx) => {
        const osc = this.ctx.createOscillator();
        const g = this.ctx.createGain();
        osc.type = "sine";
        osc.frequency.setValueAtTime(f, now + idx * 0.06);
        g.gain.setValueAtTime(0.16, now + idx * 0.06);
        g.gain.exponentialRampToValueAtTime(0.001, now + idx * 0.06 + 0.25);
        osc.connect(g);
        g.connect(this.master);
        osc.start(now + idx * 0.06);
        osc.stop(now + idx * 0.06 + 0.26);
      });
      return;
    }

    // Layered dissonant shriek
    const freqs = [295, 417, 622, 880, 1244];
    freqs.forEach((f) => {
      const osc = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      osc.type = "sawtooth";
      osc.frequency.setValueAtTime(f, now);
      osc.frequency.exponentialRampToValueAtTime(f * 0.65, now + 0.72);
      g.gain.setValueAtTime(0.22, now);
      g.gain.exponentialRampToValueAtTime(0.001, now + 0.75);
      osc.connect(g);
      g.connect(this.master);
      osc.start(now);
      osc.stop(now + 0.76);
    });

    // Harsh noise slam
    const src = this.ctx.createBufferSource();
    src.buffer = this._noiseBuffer(0.7);
    const ng = this.ctx.createGain();
    ng.gain.setValueAtTime(0.65, now);
    ng.gain.exponentialRampToValueAtTime(0.001, now + 0.68);
    src.connect(ng);
    ng.connect(this.master);
    src.start(now);
  }

  playWakeUpGasp() {
    if (!this.ctx) return;
    const now = this.ctx.currentTime;
    const src = this.ctx.createBufferSource();
    src.buffer = this._noiseBuffer(0.45);
    const filter = this.ctx.createBiquadFilter();
    filter.type = "bandpass";
    filter.frequency.setValueAtTime(450, now);
    filter.frequency.linearRampToValueAtTime(1600, now + 0.25);
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(0.001, now);
    g.gain.linearRampToValueAtTime(0.28, now + 0.12);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.42);
    src.connect(filter);
    filter.connect(g);
    g.connect(this.master);
    src.start(now);
  }

  playPillRattle() {
    if (!this.ctx) return;
    const now = this.ctx.currentTime;
    [0, 0.09, 0.17, 0.27, 0.34].forEach((offset) => {
      const src = this.ctx.createBufferSource();
      src.buffer = this._noiseBuffer(0.035);
      const filter = this.ctx.createBiquadFilter();
      filter.type = "bandpass";
      filter.frequency.value = 2600 + Math.random() * 900;
      filter.Q.value = 4;
      const g = this.ctx.createGain();
      g.gain.setValueAtTime(0.22, now + offset);
      g.gain.exponentialRampToValueAtTime(0.001, now + offset + 0.035);
      src.connect(filter);
      filter.connect(g);
      g.connect(this.master);
      src.start(now + offset);
    });
  }

  playSwallow() {
    if (!this.ctx) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = "sine";
    osc.frequency.setValueAtTime(180, now);
    osc.frequency.exponentialRampToValueAtTime(75, now + 0.22);
    g.gain.setValueAtTime(0.001, now);
    g.gain.linearRampToValueAtTime(0.24, now + 0.06);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.24);
    osc.connect(g);
    g.connect(this.master);
    osc.start(now);
    osc.stop(now + 0.26);
  }

  playFlatline() {
    if (!this.ctx) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = "sine";
    osc.frequency.value = 1046;
    g.gain.setValueAtTime(0.001, now);
    g.gain.linearRampToValueAtTime(0.14, now + 0.4);
    g.gain.exponentialRampToValueAtTime(0.001, now + 3.2);
    osc.connect(g);
    g.connect(this.master);
    osc.start(now);
    osc.stop(now + 3.3);
  }

  _playMorningChord() {
    if (!this.ctx) return;
    const now = this.ctx.currentTime;
    const notes = [261.63, 329.63, 392.0, 493.88];
    notes.forEach((n) => {
      const osc = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      osc.type = "sine";
      osc.frequency.value = n;
      g.gain.setValueAtTime(0.001, now);
      g.gain.linearRampToValueAtTime(0.06, now + 1.4);
      g.gain.exponentialRampToValueAtTime(0.001, now + 6.5);
      osc.connect(g);
      g.connect(this.master);
      osc.start(now);
      osc.stop(now + 6.6);
    });
  }

  _playBirdChirp() {
    if (!this.ctx) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = "sine";
    const base = 2400 + Math.random() * 900;
    osc.frequency.setValueAtTime(base, now);
    osc.frequency.exponentialRampToValueAtTime(base * 1.35, now + 0.08);
    osc.frequency.exponentialRampToValueAtTime(base * 0.9, now + 0.16);
    g.gain.setValueAtTime(0.001, now);
    g.gain.linearRampToValueAtTime(0.06, now + 0.03);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.18);
    osc.connect(g);
    g.connect(this.master);
    osc.start(now);
    osc.stop(now + 0.2);
  }
}

