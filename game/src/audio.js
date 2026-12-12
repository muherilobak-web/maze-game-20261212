// Suara seluruhnya disintesis dari kode: langkah, benturan dinding,
// denting kunci, desis flare, gerbang terbuka, kemenangan, dan
// dengung lentera pelan. Tanpa berkas suara, tanpa jaringan.

export function createSoundEngine() {
  let context = null;
  let masterGain = null;
  let humNodes = null;
  let muted = false;

  function ensureContext() {
    if (context) {
      if (context.state === "suspended") context.resume();
      return true;
    }
    const AudioCtor = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtor) return false;
    context = new AudioCtor();
    masterGain = context.createGain();
    masterGain.gain.value = muted ? 0 : 0.5;
    masterGain.connect(context.destination);
    return true;
  }

  function tone(frequency, seconds, type, volume, slideTo) {
    if (!ensureContext()) return;
    const start = context.currentTime;
    const oscillator = context.createOscillator();
    const gain = context.createGain();
    oscillator.type = type;
    oscillator.frequency.setValueAtTime(frequency, start);
    if (slideTo) {
      oscillator.frequency.exponentialRampToValueAtTime(slideTo, start + seconds);
    }
    gain.gain.setValueAtTime(volume, start);
    gain.gain.exponentialRampToValueAtTime(0.0001, start + seconds);
    oscillator.connect(gain);
    gain.connect(masterGain);
    oscillator.start(start);
    oscillator.stop(start + seconds + 0.02);
  }

  function noiseBurst(seconds, volume, filterFrequency) {
    if (!ensureContext()) return;
    const start = context.currentTime;
    const length = Math.max(1, Math.floor(context.sampleRate * seconds));
    const buffer = context.createBuffer(1, length, context.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < length; i += 1) {
      data[i] = (Math.random() * 2 - 1) * (1 - i / length);
    }
    const source = context.createBufferSource();
    source.buffer = buffer;
    const filter = context.createBiquadFilter();
    filter.type = "bandpass";
    filter.frequency.value = filterFrequency;
    const gain = context.createGain();
    gain.gain.setValueAtTime(volume, start);
    gain.gain.exponentialRampToValueAtTime(0.0001, start + seconds);
    source.connect(filter);
    filter.connect(gain);
    gain.connect(masterGain);
    source.start(start);
  }

  function startLanternHum() {
    if (!ensureContext() || humNodes) return;
    const oscillator = context.createOscillator();
    const gain = context.createGain();
    oscillator.type = "sine";
    oscillator.frequency.value = 92;
    gain.gain.value = 0.012;
    const wobble = context.createOscillator();
    const wobbleGain = context.createGain();
    wobble.frequency.value = 0.7;
    wobbleGain.gain.value = 0.005;
    wobble.connect(wobbleGain);
    wobbleGain.connect(gain.gain);
    oscillator.connect(gain);
    gain.connect(masterGain);
    oscillator.start();
    wobble.start();
    humNodes = { oscillator, wobble };
  }

  return {
    unlock() {
      if (ensureContext()) startLanternHum();
    },
    toggleMute() {
      muted = !muted;
      if (masterGain) masterGain.gain.value = muted ? 0 : 0.5;
      return muted;
    },
    isMuted() {
      return muted;
    },
    playStep() {
      noiseBurst(0.05, 0.05, 700);
    },
    playBump() {
      tone(96, 0.14, "sine", 0.22, 58);
      noiseBurst(0.07, 0.08, 320);
    },
    playKeyChime(collected) {
      const base = 880 + collected * 160;
      tone(base, 0.16, "triangle", 0.2);
      setTimeout(() => tone(base * 1.5, 0.24, "triangle", 0.18), 70);
    },
    playFlare() {
      noiseBurst(0.55, 0.16, 2400);
      tone(320, 0.4, "sawtooth", 0.04, 900);
    },
    playChalk() {
      noiseBurst(0.12, 0.09, 1800);
    },
    playCompass() {
      tone(660, 0.18, "sine", 0.14, 990);
    },
    playGateOpen() {
      [392, 523, 659, 784].forEach((note, i) => {
        setTimeout(() => tone(note, 0.5, "triangle", 0.18), i * 110);
      });
      noiseBurst(0.8, 0.06, 1200);
    },
    playCaught() {
      tone(220, 0.45, "sawtooth", 0.14, 82);
    },
    playFloorClear() {
      [523, 659, 784].forEach((note, i) => {
        setTimeout(() => tone(note, 0.4, "triangle", 0.18), i * 120);
      });
    },
    playVictory() {
      [523, 659, 784, 1047, 784, 1047].forEach((note, i) => {
        setTimeout(() => tone(note, 0.55, "triangle", 0.2), i * 160);
      });
    },
    playDenied() {
      tone(180, 0.16, "square", 0.07, 140);
    },
  };
}
