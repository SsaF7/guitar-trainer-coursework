// Планировщик с забеганием вперёд: setInterval только решает, ЧТО ставить в очередь,
// а время каждого щелчка задаётся часами AudioContext. Иначе таймер плывёт и играть невозможно.

const LOOKAHEAD_MS = 25;
const SCHEDULE_AHEAD_S = 0.12;

class Scheduler {
  constructor(onStep) {
    this.onStep = onStep; // (time) => длительность шага в секундах
    this.ctx = null;
    this.timer = null;
    this.nextStepTime = 0;
    this.playing = false;
  }

  ensureContext() {
    if (!this.ctx) {
      const Ctx = window.AudioContext || window.webkitAudioContext;
      this.ctx = new Ctx();
      this.master = this.ctx.createGain();
      this.master.gain.value = 0.9;
      this.master.connect(this.ctx.destination);
    }
    if (this.ctx.state === 'suspended') this.ctx.resume();
    return this.ctx;
  }

  start() {
    const ctx = this.ensureContext();
    this.playing = true;
    this.nextStepTime = ctx.currentTime + 0.1;
    this.timer = setInterval(() => this._tick(), LOOKAHEAD_MS);
  }

  stop() {
    this.playing = false;
    clearInterval(this.timer);
    this.timer = null;
  }

  get now() {
    return this.ctx ? this.ctx.currentTime : 0;
  }

  _tick() {
    // В фоновой вкладке setInterval душат до ~1 Гц, и планировщик отстаёт от часов
    // звука. Без ресинка все пропущенные шаги выстрелят разом пулемётной очередью.
    if (this.nextStepTime < this.ctx.currentTime - 0.2) {
      this.nextStepTime = this.ctx.currentTime + 0.05;
      if (this.onResync) this.onResync();
    }
    while (this.nextStepTime < this.ctx.currentTime + SCHEDULE_AHEAD_S) {
      const duration = this.onStep(this.nextStepTime);
      if (!duration || duration <= 0) { this.stop(); return; }
      this.nextStepTime += duration;
    }
  }

  click(time, { freq = 900, gain = 0.5, decay = 0.05, type = 'square' } = {}) {
    const ctx = this.ctx;
    const osc = ctx.createOscillator();
    const env = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, time);
    env.gain.setValueAtTime(0, time);
    env.gain.linearRampToValueAtTime(gain, time + 0.002);
    env.gain.exponentialRampToValueAtTime(0.0001, time + decay);
    osc.connect(env).connect(this.master);
    osc.start(time);
    osc.stop(time + decay + 0.02);
  }

  noise(time, { gain = 0.35, decay = 0.05 } = {}) {
    const ctx = this.ctx;
    const frames = Math.ceil(ctx.sampleRate * decay);
    const buffer = ctx.createBuffer(1, frames, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < frames; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / frames);
    const src = ctx.createBufferSource();
    src.buffer = buffer;
    const hp = ctx.createBiquadFilter();
    hp.type = 'highpass';
    hp.frequency.value = 2000;
    const env = ctx.createGain();
    env.gain.value = gain;
    src.connect(hp).connect(env).connect(this.master);
    src.start(time);
  }
}
