// Cinder Clash — audio.js
// Every sound is synthesised with WebAudio on first user gesture: no audio
// files, no network. A quiet arena ambience hums underneath the fight.

export function createAudio() {
  let ctx = null;
  let master = null;
  let muted = false;
  let ambienceStarted = false;

  function ensure() {
    if (ctx) {
      if (ctx.state === 'suspended') ctx.resume();
      return true;
    }
    try {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return false;
      ctx = new AC();
      master = ctx.createGain();
      master.gain.value = muted ? 0 : 0.5;
      master.connect(ctx.destination);
      startAmbience();
      return true;
    } catch {
      return false;
    }
  }

  function startAmbience() {
    if (ambienceStarted || !ctx) return;
    ambienceStarted = true;
    // Looping brown-ish noise through a lowpass: distant wind in the courtyard.
    const len = ctx.sampleRate * 2;
    const buffer = ctx.createBuffer(1, len, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    let last = 0;
    for (let i = 0; i < len; i++) {
      const white = Math.random() * 2 - 1;
      last = (last + 0.02 * white) / 1.02;
      data[i] = last * 3.2;
    }
    const source = ctx.createBufferSource();
    source.buffer = buffer;
    source.loop = true;
    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = 320;
    const gain = ctx.createGain();
    gain.gain.value = 0.05;
    source.connect(filter);
    filter.connect(gain);
    gain.connect(master);
    source.start();
  }

  function tone(freq, dur, type, vol, slideTo) {
    if (!ctx || muted) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(Math.max(20, slideTo), now + dur);
    gain.gain.setValueAtTime(vol, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + dur);
    osc.connect(gain);
    gain.connect(master);
    osc.start(now);
    osc.stop(now + dur + 0.02);
  }

  function noise(dur, vol, filterFreq, type = 'lowpass') {
    if (!ctx || muted) return;
    const now = ctx.currentTime;
    const len = Math.max(1, Math.floor(ctx.sampleRate * dur));
    const buffer = ctx.createBuffer(1, len, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
    const source = ctx.createBufferSource();
    source.buffer = buffer;
    const filter = ctx.createBiquadFilter();
    filter.type = type;
    filter.frequency.value = filterFreq;
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(vol, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + dur);
    source.connect(filter);
    filter.connect(gain);
    gain.connect(master);
    source.start(now);
  }

  return {
    ensure,
    setMuted(value) {
      muted = value;
      if (master) master.gain.value = muted ? 0 : 0.5;
    },
    isMuted() {
      return muted;
    },
    playLight() {
      ensure();
      tone(180, 0.09, 'sine', 0.5, 70);
      noise(0.06, 0.35, 1200);
    },
    playHeavy() {
      ensure();
      tone(120, 0.22, 'sine', 0.8, 40);
      noise(0.18, 0.6, 700);
    },
    playSpecial() {
      ensure();
      tone(90, 0.4, 'sawtooth', 0.4, 45);
      noise(0.35, 0.7, 2400, 'bandpass');
    },
    playBlock() {
      ensure();
      tone(1250, 0.07, 'square', 0.18, 900);
      tone(1900, 0.05, 'square', 0.1, 1400);
    },
    playWhoosh() {
      ensure();
      noise(0.16, 0.3, 1800, 'bandpass');
    },
    playJump() {
      ensure();
      tone(300, 0.12, 'sine', 0.2, 520);
    },
    playBell() {
      ensure();
      tone(880, 0.7, 'sine', 0.35);
      tone(1318, 0.6, 'sine', 0.18);
      tone(1760, 0.5, 'sine', 0.1);
    },
    playKO() {
      ensure();
      tone(70, 0.8, 'sine', 0.9, 28);
      noise(0.7, 0.8, 400);
    },
    playLand() {
      ensure();
      noise(0.08, 0.25, 500);
    },
  };
}
