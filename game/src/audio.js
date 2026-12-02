// Synthesised Web Audio sound effects — no audio files, no network.
// One job: small bright reef sounds with stereo placement and a mute toggle.

export function createAudio() {
  let context = null;
  let master = null;
  let muted = false;

  function ensureContext() {
    if (context) {
      if (context.state === 'suspended') context.resume();
      return true;
    }
    const AudioCtor = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtor) return false;
    context = new AudioCtor();
    master = context.createGain();
    master.gain.value = 0.35;
    master.connect(context.destination);
    return true;
  }

  // pan: -1 (far left) .. 1 (far right), from the sound's world x position.
  function tone(frequency, seconds, type, pan, volume, slideTo) {
    if (muted || !ensureContext()) return;
    const now = context.currentTime;
    const oscillator = context.createOscillator();
    const gain = context.createGain();
    oscillator.type = type;
    oscillator.frequency.setValueAtTime(frequency, now);
    if (slideTo) oscillator.frequency.exponentialRampToValueAtTime(slideTo, now + seconds);
    gain.gain.setValueAtTime(volume, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + seconds);
    let node = gain;
    if (context.createStereoPanner) {
      const panner = context.createStereoPanner();
      panner.pan.value = Math.max(-1, Math.min(1, pan));
      gain.connect(panner);
      node = panner;
    }
    oscillator.connect(gain);
    node.connect(master);
    oscillator.start(now);
    oscillator.stop(now + seconds + 0.02);
  }

  return {
    unlock: ensureContext,
    toggleMute() { muted = !muted; return muted; },
    isMuted: () => muted,
    shoot(pan) { tone(880, 0.09, 'square', pan, 0.10, 440); },
    motePop(pan) { tone(320, 0.16, 'triangle', pan, 0.22, 90); },
    wardenHit(pan) { tone(180, 0.12, 'sawtooth', pan, 0.16, 120); },
    shard(pan) { tone(1320, 0.14, 'sine', pan, 0.20, 1760); },
    hurt() { tone(140, 0.35, 'sawtooth', 0, 0.28, 55); },
    waveClear() { tone(660, 0.3, 'sine', 0, 0.2, 990); },
    gameOver() { tone(392, 0.7, 'triangle', 0, 0.22, 130); },
  };
}
