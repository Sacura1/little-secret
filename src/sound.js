let ctx;
let enabled = localStorage.getItem('little-secret-sound') !== 'off';
function context() {
  if (!enabled) return null;
  ctx ||= new (window.AudioContext || window.webkitAudioContext)();
  if (ctx.state === 'suspended') ctx.resume().catch(() => {});
  return ctx;
}
function note(frequency, start, duration, volume = .07, type = 'sine') {
  const c = context(); if (!c) return;
  const osc = c.createOscillator(), amp = c.createGain();
  osc.type = type; osc.frequency.setValueAtTime(frequency, c.currentTime + start);
  amp.gain.setValueAtTime(0, c.currentTime + start);
  amp.gain.linearRampToValueAtTime(volume, c.currentTime + start + .012);
  amp.gain.exponentialRampToValueAtTime(.0001, c.currentTime + start + duration);
  osc.connect(amp).connect(c.destination); osc.start(c.currentTime + start); osc.stop(c.currentTime + start + duration);
}
function rustle(duration = .2, delay = 0) {
  const c = context(); if (!c) return;
  const count = Math.floor(c.sampleRate * duration), buffer = c.createBuffer(1, count, c.sampleRate), data = buffer.getChannelData(0);
  for (let i = 0; i < count; i++) data[i] = (Math.random() * 2 - 1) * Math.sin(Math.PI * i / count) * (.35 + .65 * Math.sin(i / 85) ** 2);
  const source = c.createBufferSource(), filter = c.createBiquadFilter(), gain = c.createGain();
  source.buffer = buffer; filter.type = 'bandpass'; filter.frequency.value = 2100; filter.Q.value = .6; gain.gain.value = .04;
  source.connect(filter).connect(gain).connect(c.destination); source.start(c.currentTime + delay);
}
export const sound = {
  get enabled() { return enabled; },
  toggle() { enabled = !enabled; localStorage.setItem('little-secret-sound', enabled ? 'on' : 'off'); if (enabled) this.click(); return enabled; },
  click() { note(420, 0, .075, .025, 'triangle'); note(840, .025, .09, .012); },
  paper() { rustle(.22); },
  pet() { note(660, 0, .13, .035); note(880, .09, .2, .025); },
  no() { note(392, 0, .3, .05); note(330, .16, .4, .04); },
  yes() { [523, 659, 784, 1047].forEach((n, i) => note(n, i * .105, .6, .045)); },
  wrap() { rustle(.4); rustle(.35, .45); note(880, .8, .4, .04); },
  reveal() {
    rustle(.65); rustle(.5, .45);
    note(196, .8, .8, .045, 'triangle');
    [523, 659, 784, 1047, 1319, 1568, 2093].forEach((n, i) => note(n, 1 + i * .14, 1.6, .035));
    [523, 659, 784].forEach(n => note(n, 2.2, 2.6, .025));
  },
};
