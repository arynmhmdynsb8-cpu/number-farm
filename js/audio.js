'use strict';
/* سیستم صدا و موسیقی بازی مزرعه اعداد — ساخته‌شده با Web Audio API، بدون هیچ فایل صوتی */
const AudioSys = (() => {
  let ctx = null, master = null, musicGain = null;
  let musicTimer = null, mStep = 0;
  let sfxOn = true, musicOn = true;

  /* ملودی شاد و ساده در گام پنتاتونیک */
  const MELODY = [
    [523.25, .5], [659.25, .5], [783.99, .5], [659.25, .5],
    [880.00, .5], [783.99, .5], [659.25, .5], [587.33, .5],
    [523.25, .5], [587.33, .5], [659.25, 1.0], [493.88, .5],
    [523.25, 1.5], [0, .5]
  ];

  function ensure() {
    if (!ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return null;
      ctx = new AC();
      master = ctx.createGain();
      master.gain.value = 0.5;
      master.connect(ctx.destination);
      musicGain = ctx.createGain();
      musicGain.gain.value = 0.14;
      musicGain.connect(master);
    }
    if (ctx.state === 'suspended') ctx.resume();
    return ctx;
  }

  function tone(freq, dur, opts) {
    if (!ctx) return;
    const o = opts || {};
    const t = ctx.currentTime + (o.when || 0);
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = o.type || 'sine';
    osc.frequency.value = freq;
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(o.vol || 0.2, t + 0.015);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    osc.connect(g);
    g.connect(o.dest || master);
    osc.start(t);
    osc.stop(t + dur + 0.05);
  }

  const canSfx = () => sfxOn && ensure() !== null;

  const S = {
    click()   { if (canSfx()) tone(660, .08, { type: 'triangle', vol: .14 }); },
    correct() { if (canSfx()) [523.25, 659.25, 783.99].forEach((f, i) => tone(f, .16, { when: i * .09, type: 'triangle', vol: .22 })); },
    wrong()   { if (canSfx()) { tone(196, .28, { type: 'sawtooth', vol: .16 }); tone(185, .30, { type: 'sawtooth', vol: .10, when: .02 }); } },
    coin()    { if (canSfx()) { tone(987.77, .09, { type: 'square', vol: .11 }); tone(1318.51, .14, { type: 'square', vol: .09, when: .07 }); } },
    harvest() { if (canSfx()) { tone(392, .10, { type: 'triangle', vol: .20 }); tone(523.25, .14, { type: 'triangle', vol: .18, when: .08 }); } },
    plant()   { if (canSfx()) tone(293.66, .12, { type: 'sine', vol: .18 }); },
    levelup() { if (canSfx()) [523.25, 659.25, 783.99, 1046.50].forEach((f, i) => tone(f, .22, { when: i * .12, type: 'triangle', vol: .22 })); },
    ach()     { if (canSfx()) { tone(880, .12, { type: 'sine', vol: .18 }); tone(1174.66, .20, { type: 'sine', vol: .15, when: .10 }); } }
  };

  function musicStep() {
    if (!ctx || !musicOn) return;
    const note = MELODY[mStep % MELODY.length];
    if (note[0] > 0) tone(note[0], note[1] * 0.9, { type: 'triangle', vol: .5, dest: musicGain });
    if (mStep % 4 === 0 && note[0] > 0) tone(note[0] / 4, 1.2, { type: 'sine', vol: .5, dest: musicGain });
    mStep++;
  }

  function startMusic() {
    ensure();
    if (!ctx || !musicOn || musicTimer) return;
    musicStep();
    musicTimer = setInterval(musicStep, 340);
  }

  function stopMusic() {
    if (musicTimer) { clearInterval(musicTimer); musicTimer = null; }
  }

  function setMusic(on) { musicOn = on; if (on) startMusic(); else stopMusic(); }
  function setSfx(on) { sfxOn = on; }

  return { ensure, startMusic, stopMusic, setMusic, setSfx, S };
})();
