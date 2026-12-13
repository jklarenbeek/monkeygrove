const voices = {
  wood: [.004, .15, [1, .09, .04, .32]], harp: [.007, .25, [1, .35, .13, .06]], pick: [.003, .17, [1, .51, .28, .14, .08]],
  flute: [.032, .77, [1, .16, .05]], reed: [.041, .72, [1, .24, .14, .035]], box: [.018, .72, [1, .35, .15, .12, .06]],
  pan: [.006, .26, [1, .22, .025, .17, .08]], star: [.006, .28, [1, .27, .12, .07]], bass: [.009, .42, [1, .42, .09]],
  answer: [.012, .81, [1, .25, .07]], felt: [.014, .23, [1, .13, .06]], cloud: [.085, .8, [1, .05]],
};

export function band(context, bus, buffer) {
  const shapes = {};
  function note(n, t, d, level, key = 'felt') {
    const [a, body, overtones] = voices[key];
    if (!shapes[key]) {
      shapes[key] = context.createPeriodicWave(new Float32Array(overtones.length + 1), new Float32Array([0, ...overtones]));
    }
    const source = context.createOscillator(), amp = context.createGain();
    source.setPeriodicWave(shapes[key]);
    source.frequency.value = 440 * 2 ** ((n - 69) / 12);
    if (['flute', 'reed', 'box'].includes(key)) {
      source.detune.setValueAtTime(-13, t);
      source.detune.linearRampToValueAtTime(1, t + .048);
      for (let i = 0; i < d - .17; i += .106)source.detune.linearRampToValueAtTime(4 * Math.sin(i * 31), t + .16 + i);
    }
    const peak = Math.min(a, d * .15);
    amp.gain.setValueAtTime(.00001, t);
    amp.gain.exponentialRampToValueAtTime(level, t + peak);
    amp.gain.exponentialRampToValueAtTime(body * level, t + d * .72);
    amp.gain.exponentialRampToValueAtTime(.00001, t + d);
    source.connect(amp); amp.connect(bus);
    source.start(t); source.stop(t + d + .008);
  }
  function knock(t, f, d, v, end = f) {
    const source = context.createOscillator(), amp = context.createGain();
    source.frequency.setValueAtTime(f, t); source.frequency.exponentialRampToValueAtTime(end, t + d * .62);
    amp.gain.setValueAtTime(.00001, t); amp.gain.linearRampToValueAtTime(v, t + .004);
    amp.gain.exponentialRampToValueAtTime(.00001, t + d);
    source.connect(amp); amp.connect(bus); source.start(t); source.stop(t + d);
  }
  function brush(t, f, d, v) {
    const source = context.createBufferSource(), amp = context.createGain(), filter = context.createBiquadFilter();
    source.buffer = buffer; filter.type = 'bandpass'; filter.frequency.value = f; filter.Q.value = 1.1;
    amp.gain.setValueAtTime(.00001, t); amp.gain.linearRampToValueAtTime(v, t + Math.min(.03, d * .2));
    amp.gain.exponentialRampToValueAtTime(.00001, t + d);
    source.connect(filter); filter.connect(amp); amp.connect(bus);
    source.start(t, 0, d);
  }
  return {note, knock, brush};
}
