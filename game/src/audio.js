// Synthesised sound for STARFORGE: every effect and the music loop are built
// with WebAudio oscillators and filtered noise, so the game ships no audio files
// and makes no network request. Audio starts only after a user gesture.
export function createAudio() {
  let ctx = null;
  let master = null;
  let musicGain = null;
  let muted = false;
  let musicTimer = null;
  let beat = 0;

  function ensure() {
    if (ctx) return true;
    try {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return false;
      ctx = new AC();
      master = ctx.createGain();
      master.gain.value = 0.5;
      master.connect(ctx.destination);
      musicGain = ctx.createGain();
      musicGain.gain.value = 0.16;
      musicGain.connect(master);
      return true;
    } catch {
      return false;
    }
  }

  function tone(freq, dur, type, vol, slideTo, when) {
    if (!ctx || muted) return;
    const t0 = ctx.currentTime + (when || 0);
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type || 'square';
    osc.frequency.setValueAtTime(freq, t0);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(Math.max(20, slideTo), t0 + dur);
    gain.gain.setValueAtTime(vol || 0.2, t0);
    gain.gain.exponentialRampToValueAtTime(0.001, t0 + dur);
    osc.connect(gain);
    gain.connect(master);
    osc.start(t0);
    osc.stop(t0 + dur + 0.02);
  }

  function noise(dur, vol, freq) {
    if (!ctx || muted) return;
    const t0 = ctx.currentTime;
    const len = Math.max(1, Math.floor(ctx.sampleRate * dur));
    const buffer = ctx.createBuffer(1, len, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < len; i += 1) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
    const src = ctx.createBufferSource();
    src.buffer = buffer;
    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = freq || 1200;
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(vol || 0.3, t0);
    gain.gain.exponentialRampToValueAtTime(0.001, t0 + dur);
    src.connect(filter);
    filter.connect(gain);
    gain.connect(master);
    src.start(t0);
  }

  function bassNote(freq, dur) {
    if (!ctx || muted) return;
    const t0 = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.value = freq;
    gain.gain.setValueAtTime(0.5, t0);
    gain.gain.exponentialRampToValueAtTime(0.001, t0 + dur);
    osc.connect(gain);
    gain.connect(musicGain);
    osc.start(t0);
    osc.stop(t0 + dur);
  }

  // A driving 132 BPM bass pulse in A minor: A1, A1, C2, E2, G1, A1, F1, E2.
  const BASSLINE = [55, 55, 65.41, 82.41, 49, 55, 43.65, 82.41];
  function startMusic() {
    if (!ensure() || musicTimer) return;
    if (ctx.state === 'suspended') ctx.resume();
    musicTimer = window.setInterval(() => {
      bassNote(BASSLINE[beat % BASSLINE.length], 0.42);
      beat += 1;
    }, 227);
  }

  return {
    unlock() {
      if (ensure() && ctx.state === 'suspended') ctx.resume();
    },
    startMusic,
    shoot() {
      tone(880, 0.09, 'square', 0.1, 220);
    },
    enemyHit() {
      noise(0.08, 0.12, 2400);
    },
    explosion(big) {
      noise(big ? 0.6 : 0.3, big ? 0.5 : 0.3, big ? 700 : 1400);
      tone(big ? 120 : 160, big ? 0.5 : 0.25, 'sawtooth', 0.22, 40);
    },
    pickup() {
      tone(660, 0.07, 'sine', 0.18);
      tone(990, 0.09, 'sine', 0.18, null, 0.06);
    },
    powerup() {
      tone(523, 0.08, 'square', 0.16);
      tone(659, 0.08, 'square', 0.16, null, 0.07);
      tone(784, 0.14, 'square', 0.16, null, 0.14);
    },
    hurt() {
      tone(220, 0.3, 'sawtooth', 0.3, 55);
      noise(0.25, 0.3, 900);
    },
    waveClear() {
      tone(523, 0.1, 'square', 0.16);
      tone(659, 0.1, 'square', 0.16, null, 0.09);
      tone(784, 0.1, 'square', 0.16, null, 0.18);
      tone(1047, 0.22, 'square', 0.16, null, 0.27);
    },
    bossHorn() {
      tone(98, 0.7, 'sawtooth', 0.28, 65);
      tone(147, 0.7, 'sawtooth', 0.18, 98, 0.05);
    },
    gameOver() {
      tone(392, 0.22, 'triangle', 0.25);
      tone(311, 0.22, 'triangle', 0.25, null, 0.2);
      tone(233, 0.5, 'triangle', 0.25, null, 0.4);
    },
    toggleMute() {
      muted = !muted;
      if (master) master.gain.value = muted ? 0 : 0.5;
      return muted;
    },
    isMuted() {
      return muted;
    },
  };
}
