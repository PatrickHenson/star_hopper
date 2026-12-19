// Sound effects are synthesised here; spoken lines are mp3 files made by build_audio.py.
"use strict";

const Sound = (() => {
  const MASTER = 0.5, VOICE = 0.8;
  let ctx = null, master, voiceGain, jetGain, speaking = null, muted = false, request = 0;
  const clips = {};

  function init() {
    if (ctx) { ctx.resume(); return; }
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    ctx = new AC();
    master = ctx.createGain(); master.gain.value = muted ? 0 : MASTER; master.connect(ctx.destination);
    voiceGain = ctx.createGain(); voiceGain.gain.value = muted ? 0 : VOICE; voiceGain.connect(ctx.destination);
    // jetpack: filtered noise, faded in while flying
    const noise = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate);
    const data = noise.getChannelData(0);
    for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
    const src = ctx.createBufferSource(); src.buffer = noise; src.loop = true;
    const filter = ctx.createBiquadFilter(); filter.type = "lowpass"; filter.frequency.value = 600;
    jetGain = ctx.createGain(); jetGain.gain.value = 0;
    src.connect(filter).connect(jetGain).connect(master); src.start();
  }

  function tone(from, to, length, { type = "square", gain = 0.12, delay = 0 } = {}) {
    if (!ctx) return;
    const start = ctx.currentTime + delay;
    const osc = ctx.createOscillator(), g = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(from, start);
    osc.frequency.exponentialRampToValueAtTime(to, start + length);
    g.gain.setValueAtTime(gain, start);
    g.gain.exponentialRampToValueAtTime(0.001, start + length);
    osc.connect(g).connect(master); osc.start(start); osc.stop(start + length);
  }
  const notes = (list, gap, opts) => list.forEach((f, i) => tone(f, f, gap * 1.8, { ...opts, delay: i * gap }));
  const effects = {
    jump: () => tone(260, 520, 0.15),
    bounce: () => tone(200, 800, 0.25, { type: "sine", gain: 0.3 }),
    star: () => notes([988, 1319], 0.07),
    part: () => notes([523, 659, 784, 1047], 0.09),
    key: () => notes([784, 988, 1175], 0.08),
    fuel: () => notes([392, 523, 659], 0.07, { type: "triangle", gain: 0.25 }),
    flag: () => notes([659, 880], 0.1, { type: "triangle", gain: 0.25 }),
    door: () => tone(90, 220, 0.6, { type: "sawtooth" }),
    nudge: () => tone(330, 180, 0.18, { type: "sine", gain: 0.3 }),
    poof: () => tone(500, 120, 0.3, { type: "triangle", gain: 0.2 }),
    splash: () => tone(400, 60, 0.5, { type: "sine", gain: 0.3 }),
    lever: () => notes([300, 450], 0.05, { type: "square", gain: 0.12 }),
    warp: () => { tone(300, 1400, 0.35, { type: "sine", gain: 0.25 }); tone(1047, 1568, 0.2, { type: "triangle", gain: 0.15, delay: 0.25 }); },
    win: () => notes([523, 659, 784, 1047, 784, 1047], 0.16, { gain: 0.15 }),
  };

  // Only one voice line at a time; a newer one replaces it.
  function say(id) {
    if (!ctx) return;
    const mine = ++request;
    clips[id] = clips[id] || fetch("voice/" + id + ".mp3")
      .then(r => { if (!r.ok) throw new Error(r.status + " voice/" + id + ".mp3"); return r.arrayBuffer(); })
      .then(b => ctx.decodeAudioData(b))
      .catch(err => { console.warn("voice line unavailable:", err); return null; });
    clips[id].then(buffer => {
      if (!buffer || mine !== request) return;
      if (speaking) speaking.stop();
      speaking = ctx.createBufferSource(); speaking.buffer = buffer;
      speaking.connect(voiceGain); speaking.start();
    });
  }

  return {
    init, say,
    play: name => effects[name] && effects[name](),
    jet: on => { if (jetGain) jetGain.gain.setTargetAtTime(on ? 0.16 : 0, ctx.currentTime, 0.05); },
    get muted() { return muted; },
    setMuted(m) {
      muted = m;
      if (ctx) { master.gain.value = m ? 0 : MASTER; voiceGain.gain.value = m ? 0 : VOICE; }
    },
  };
})();
