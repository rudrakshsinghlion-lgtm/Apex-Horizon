// Procedural Web Audio engine & collision sound synthesizer.
// Distinct voice per car type (V8 exotic, twin-turbo GT, deep 4x4 diesel rumble),
// surface tire noise (asphalt screech, gravel crunch, snow hiss, water splash),
// wind rush, gearshift pop, and material-aware collision crashes!

export function createAudioSystem() {
  let ctx = null;
  let master = null;
  let engOsc1 = null;
  let engOsc2 = null;
  let engSub = null;
  let engFilter = null;
  let engGain = null;
  let screechGain = null;
  let gravelGain = null;
  let waterGain = null;
  let windGain = null;
  let noiseBuf = null;
  let enabled = true;
  let ready = false;
  let lastGear = 'N';

  function init() {
    if (ready) {
      if (ctx && ctx.state === 'suspended') ctx.resume();
      return;
    }
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    ctx = new AC();
    master = ctx.createGain();
    master.gain.value = enabled ? 0.34 : 0;
    master.connect(ctx.destination);

    // Engine bank
    engFilter = ctx.createBiquadFilter();
    engFilter.type = 'lowpass';
    engFilter.frequency.value = 300;
    engFilter.Q.value = 2.6;
    engGain = ctx.createGain();
    engGain.gain.value = 0.22;

    engOsc1 = ctx.createOscillator(); engOsc1.type = 'sawtooth'; engOsc1.frequency.value = 50;
    engOsc2 = ctx.createOscillator(); engOsc2.type = 'triangle'; engOsc2.frequency.value = 100;
    engSub = ctx.createOscillator(); engSub.type = 'sine'; engSub.frequency.value = 25;
    const subGain = ctx.createGain(); subGain.gain.value = 0.5;
    engSub.connect(subGain); subGain.connect(engFilter);
    engOsc1.connect(engFilter);
    engOsc2.connect(engFilter);
    engFilter.connect(engGain);
    engGain.connect(master);
    engOsc1.start(); engOsc2.start(); engSub.start();

    // Shared white noise buffer (2s loop)
    const len = ctx.sampleRate * 2;
    noiseBuf = ctx.createBuffer(1, len, ctx.sampleRate);
    const data = noiseBuf.getChannelData(0);
    for (let i = 0; i < len; i++) data[i] = Math.random() * 2 - 1;

    function makeNoiseLoop(type, freq, q) {
      const src = ctx.createBufferSource();
      src.buffer = noiseBuf; src.loop = true;
      const filt = ctx.createBiquadFilter();
      filt.type = type; filt.frequency.value = freq; filt.Q.value = q;
      const g = ctx.createGain(); g.gain.value = 0;
      src.connect(filt); filt.connect(g); g.connect(master);
      src.start();
      return g;
    }

    screechGain = makeNoiseLoop('bandpass', 1520, 5.2);
    gravelGain = makeNoiseLoop('bandpass', 680, 1.2);
    waterGain = makeNoiseLoop('bandpass', 980, 0.9);
    windGain = makeNoiseLoop('lowpass', 420, 0.8);
    ready = true;
  }

  function playCollision(matId = 0, intensity = 0.5) {
    if (!ready || !ctx || !enabled) return;
    const now = ctx.currentTime;
    const amt = Math.min(1, Math.max(0.1, intensity));

    // Sub-bass body thump (all materials)
    const thump = ctx.createOscillator();
    const tGain = ctx.createGain();
    thump.type = 'sine';
    thump.frequency.setValueAtTime(matId === 0 ? 115 : matId === 1 ? 92 : 145, now);
    thump.frequency.exponentialRampToValueAtTime(28, now + 0.22);
    tGain.gain.setValueAtTime(amt * 0.58, now);
    tGain.gain.exponentialRampToValueAtTime(0.001, now + 0.24);
    thump.connect(tGain); tGain.connect(master);
    thump.start(now); thump.stop(now + 0.26);

    if (matId === 3) {
      // Big water splash!
      const src = ctx.createBufferSource();
      src.buffer = noiseBuf;
      const bp = ctx.createBiquadFilter();
      bp.type = 'bandpass'; bp.frequency.setValueAtTime(1400, now);
      bp.frequency.exponentialRampToValueAtTime(380, now + 0.65);
      bp.Q.value = 0.7;
      const g = ctx.createGain();
      g.gain.setValueAtTime(amt * 0.55, now);
      g.gain.exponentialRampToValueAtTime(0.001, now + 0.70);
      src.connect(bp); bp.connect(g); g.connect(master);
      src.start(now); src.stop(now + 0.72);
      return;
    }

    // Impact crunch noise burst tailored to material
    const src = ctx.createBufferSource();
    src.buffer = noiseBuf;
    const filt = ctx.createBiquadFilter();
    filt.type = matId === 2 ? 'highpass' : 'bandpass';
    filt.frequency.value = matId === 2 ? 950 : matId === 1 ? 420 : 620;
    filt.Q.value = matId === 2 ? 1.8 : 2.2;
    const nGain = ctx.createGain();
    nGain.gain.setValueAtTime(amt * (matId === 2 ? 0.45 : 0.36), now);
    nGain.gain.exponentialRampToValueAtTime(0.001, now + (matId === 2 ? 0.28 : 0.20));
    src.connect(filt); filt.connect(nGain); nGain.connect(master);
    src.start(now); src.stop(now + 0.30);

    // Metallic ring clang for cars / steel guardrails / signs!
    if (matId === 2) {
      const clang = ctx.createOscillator();
      const cGain = ctx.createGain();
      clang.type = 'square';
      clang.frequency.setValueAtTime(310 + Math.random() * 140, now);
      clang.frequency.exponentialRampToValueAtTime(115, now + 0.16);
      cGain.gain.setValueAtTime(amt * 0.22, now);
      cGain.gain.exponentialRampToValueAtTime(0.001, now + 0.18);
      clang.connect(cGain); cGain.connect(master);
      clang.start(now); clang.stop(now + 0.20);
    }
  }

  return {
    init,
    update(rpm, gas, slipNorm, speedNorm, surf, gear, soundType = 'v8_exotic') {
      if (!ready || !ctx || !enabled) return;
      const now = ctx.currentTime;
      const isDiesel = soundType === 'v8_diesel';
      const isTT = soundType === 'tt_gt';
      const isBoat = soundType === 'boat_v8';
      const isShip = soundType === 'ship_sail';
      const isDrone = soundType === 'drone';
      const isHuman = soundType === 'none';
      if (isHuman) {
        engGain.gain.setTargetAtTime(0, now, 0.05);
        screechGain.gain.setTargetAtTime(0, now, 0.05);
        gravelGain.gain.setTargetAtTime(0, now, 0.05);
        waterGain.gain.setTargetAtTime(surf === 7 ? Math.min(0.18, speedNorm * 0.25) : 0, now, 0.06);
        windGain.gain.setTargetAtTime(Math.min(0.06, speedNorm * 0.08), now, 0.08);
        lastGear = gear;
        return;
      }
      const baseFreq = isDrone
        ? 110 + rpm * 165
        : isShip
          ? 24 + rpm * 18
          : isBoat
            ? 28 + rpm * 92
            : isDiesel
              ? 30 + rpm * 105
              : isTT
                ? 40 + rpm * 155
                : 46 + rpm * 182;
      engOsc1.frequency.setTargetAtTime(baseFreq, now, 0.05);
      engOsc2.frequency.setTargetAtTime(baseFreq * (isDrone ? 2.0 : isShip ? 1.5 : isBoat ? 1.25 : isDiesel ? 1.333 : 1.498), now, 0.05);
      engSub.frequency.setTargetAtTime(baseFreq * (isDrone ? 0.25 : 0.5), now, 0.05);
      engFilter.frequency.setTargetAtTime(
        isDrone ? 520 + rpm * 1200 : isShip ? 95 + speedNorm * 120 : (isBoat ? 170 : isDiesel ? 190 : 250) + rpm * (isDiesel ? 760 : 1320) + gas * 540,
        now,
        0.042
      );
      engGain.gain.setTargetAtTime(
        isDrone ? 0.06 + rpm * 0.08 : isShip ? 0.02 + speedNorm * 0.04 : 0.14 + gas * 0.16 + rpm * 0.12,
        now,
        0.055
      );

      const onDirtOrSnow = !isDrone && !isShip && surf >= 2 && surf <= 6;
      const inWater = !isDrone && (surf === 7 || isBoat || isShip);
      screechGain.gain.setTargetAtTime((isDrone || isBoat || isShip || onDirtOrSnow || inWater) ? 0 : Math.min(0.28, slipNorm * 0.26), now, 0.04);
      gravelGain.gain.setTargetAtTime(onDirtOrSnow ? Math.min(0.28, speedNorm * 0.28) : 0, now, 0.05);
      waterGain.gain.setTargetAtTime(
        inWater ? Math.min(isShip ? 0.34 : isBoat ? 0.36 : 0.32, (isShip ? 0.10 : 0) + speedNorm * (isShip ? 0.30 : isBoat ? 0.55 : 0.45)) : 0,
        now,
        0.06
      );
      windGain.gain.setTargetAtTime(
        Math.min(0.30, (isShip ? 0.08 : 0) + speedNorm * (isShip ? 0.22 : speedNorm * (isDrone ? 0.28 : 0.22))),
        now,
        0.07
      );

      // Gearshift exhaust pop (land cars only)
      if (!isDrone && !isBoat && !isShip && gear !== lastGear && gear.startsWith('D') && lastGear.startsWith('D')) {
        const pop = ctx.createOscillator();
        const pg = ctx.createGain();
        pop.type = 'triangle';
        pop.frequency.setValueAtTime(isDiesel ? 72 : 102, now);
        pop.frequency.exponentialRampToValueAtTime(32, now + 0.09);
        pg.gain.setValueAtTime(0.13, now);
        pg.gain.exponentialRampToValueAtTime(0.001, now + 0.10);
        pop.connect(pg); pg.connect(master);
        pop.start(now); pop.stop(now + 0.11);
      }
      lastGear = gear;
    },
    playCollision,
    setEnabled(on) {
      enabled = on;
      if (master && ctx) master.gain.setTargetAtTime(enabled ? 0.34 : 0, ctx.currentTime, 0.05);
      return enabled;
    },
    isEnabled: () => enabled,
  };
}
