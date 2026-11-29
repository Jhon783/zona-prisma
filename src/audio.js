(() => {
  class GameAudio {
    constructor() {
      this.context = null;
      this.master = null;
    }

    unlock() {
      const AudioContext = window.AudioContext || window.webkitAudioContext;
      if (!AudioContext) return;
      if (!this.context) {
        this.context = new AudioContext();
        this.master = this.context.createGain();
        this.master.gain.value = .55;
        this.master.connect(this.context.destination);
      }
      if (this.context.state === "suspended") {
        const resume = this.context.resume();
        if (resume && typeof resume.catch === "function") {
          resume.catch(error => console.warn("No se pudo activar el audio:", error));
        }
      }
    }

    tone(startFrequency, endFrequency, duration, waveform = "sine", volume = .12, delay = 0) {
      if (!this.context || this.context.state !== "running") return;
      const now = this.context.currentTime + delay;
      const oscillator = this.context.createOscillator();
      const envelope = this.context.createGain();
      oscillator.type = waveform;
      oscillator.frequency.setValueAtTime(startFrequency, now);
      oscillator.frequency.exponentialRampToValueAtTime(Math.max(1, endFrequency), now + duration);
      envelope.gain.setValueAtTime(.0001, now);
      envelope.gain.exponentialRampToValueAtTime(volume, now + .008);
      envelope.gain.exponentialRampToValueAtTime(.0001, now + duration);
      oscillator.connect(envelope);
      envelope.connect(this.master);
      oscillator.start(now);
      oscillator.stop(now + duration);
      oscillator.addEventListener("ended", () => {
        oscillator.disconnect();
        envelope.disconnect();
      }, { once: true });
    }

    noise(duration, volume, cutoff) {
      if (!this.context || this.context.state !== "running") return;
      const length = Math.max(1, Math.floor(this.context.sampleRate * duration));
      const buffer = this.context.createBuffer(1, length, this.context.sampleRate);
      const samples = buffer.getChannelData(0);
      for (let index = 0; index < samples.length; index++) samples[index] = Math.random() * 2 - 1;
      const source = this.context.createBufferSource();
      const filter = this.context.createBiquadFilter();
      const envelope = this.context.createGain();
      const now = this.context.currentTime;
      filter.type = "lowpass";
      filter.frequency.value = cutoff;
      envelope.gain.setValueAtTime(volume, now);
      envelope.gain.exponentialRampToValueAtTime(.0001, now + duration);
      source.buffer = buffer;
      source.connect(filter);
      filter.connect(envelope);
      envelope.connect(this.master);
      source.start(now);
      source.stop(now + duration);
      source.addEventListener("ended", () => {
        source.disconnect();
        filter.disconnect();
        envelope.disconnect();
      }, { once: true });
    }

    shot(weaponId) {
      const frequencies = { sidearm: [180, 62], carbine: [145, 48], rapid: [240, 85], lance: [105, 38] };
      const [start, end] = frequencies[weaponId] || frequencies.sidearm;
      this.noise(.055, .16, 1800);
      this.tone(start, end, .11, "sawtooth", .1);
    }

    enemyShot() {
      this.noise(.045, .045, 1200);
      this.tone(135, 55, .1, "triangle", .035);
    }

    hit(headshot = false) {
      this.tone(headshot ? 1050 : 720, headshot ? 680 : 410, .09, "triangle", headshot ? .16 : .12);
    }

    kill() {
      this.tone(480, 720, .13, "sine", .12);
      this.tone(720, 980, .16, "sine", .1, .1);
    }

    damage() {
      this.tone(190, 75, .18, "sawtooth", .1);
    }

    reload() {
      this.tone(260, 210, .055, "square", .055);
      this.tone(380, 300, .07, "square", .05, .2);
    }

    pickup() {
      this.tone(620, 820, .09, "sine", .08);
      this.tone(820, 1080, .12, "sine", .075, .08);
    }

    heal() {
      this.tone(420, 610, .16, "sine", .08);
      this.tone(610, 840, .2, "sine", .08, .11);
    }

    purchase() {
      this.tone(520, 640, .08, "triangle", .07);
      this.tone(680, 880, .12, "triangle", .075, .08);
    }

    select() {
      this.tone(460, 580, .055, "sine", .045);
    }

    zone() {
      this.tone(300, 190, .35, "triangle", .075);
    }
  }

  window.GameAudio = GameAudio;
})();
