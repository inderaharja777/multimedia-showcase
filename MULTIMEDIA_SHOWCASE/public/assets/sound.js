const preferenceKey = "indera-site-sound";

function storedPreference() {
  try {
    return localStorage.getItem(preferenceKey) === "on";
  } catch {
    return false;
  }
}

let enabled = storedPreference();
let context;
let activeTone;
let unlocked = false;
let lastSound = 0;
let lastHover = 0;

const tones = {
  press: { frequencies: [420, 540], duration: 0.075, volume: 0.025 },
  hover: { frequencies: [570, 690], duration: 0.045, volume: 0.012 },
  carousel: { frequencies: [440, 660], duration: 0.105, volume: 0.026 },
  filter: { frequencies: [590, 470], duration: 0.08, volume: 0.023 },
  quick: { frequencies: [540, 720], duration: 0.12, volume: 0.027 },
  random: { frequencies: [690, 460, 740], duration: 0.14, volume: 0.027 },
  open: { frequencies: [390, 570, 790], duration: 0.15, volume: 0.028 },
  close: { frequencies: [720, 510, 370], duration: 0.11, volume: 0.022 },
  success: { frequencies: [540, 760], duration: 0.11, volume: 0.019 },
  error: { frequencies: [330, 270], duration: 0.13, volume: 0.025 },
};

function getContext() {
  if (!context) {
    const AudioContext = window.AudioContext || window.webkitAudioContext;
    if (!AudioContext) return;
    context = new AudioContext();
  }
  return context;
}

export function soundEnabled() {
  return enabled;
}

export function soundAvailable() {
  return Boolean(window.AudioContext || window.webkitAudioContext);
}

export async function setSoundEnabled(value) {
  if (value) {
    try {
      const audio = getContext();
      if (!audio) return false;
      await audio.resume();
      if (audio.state !== "running") return false;
    } catch {
      return false;
    }
  }

  enabled = value;
  unlocked = value;
  if (!value) activeTone?.stop();
  try {
    localStorage.setItem(preferenceKey, value ? "on" : "off");
  } catch {
    // The current page keeps the chosen state when storage is unavailable.
  }
  return enabled;
}

export function playSound(name) {
  if (!enabled || !unlocked || !tones[name]) return;
  const now = performance.now();
  if (now - lastSound < (name === "success" ? 190 : 65) ||
      (name === "hover" && now - lastHover < 240)) return;

  try {
    const audio = getContext();
    if (!audio || audio.state !== "running") return;
    activeTone?.stop();

    const voice = tones[name];
    const oscillator = audio.createOscillator();
    const gain = audio.createGain();
    const start = audio.currentTime;
    oscillator.type = "sine";
    voice.frequencies.forEach((frequency, index) => {
      const time = start + (voice.duration * index) / (voice.frequencies.length - 1);
      oscillator.frequency.linearRampToValueAtTime(frequency, time);
    });
    gain.gain.setValueAtTime(0.0001, start);
    gain.gain.exponentialRampToValueAtTime(voice.volume, start + 0.009);
    gain.gain.exponentialRampToValueAtTime(0.0001, start + voice.duration);
    oscillator.connect(gain).connect(audio.destination);
    oscillator.start(start);
    oscillator.stop(start + voice.duration + 0.01);
    activeTone = oscillator;
    oscillator.onended = () => {
      if (activeTone === oscillator) activeTone = undefined;
      oscillator.disconnect();
      gain.disconnect();
    };
    lastSound = now;
    if (name === "hover") lastHover = now;
  } catch {
    // Unsupported audio never blocks navigation or a project interaction.
  }
}

function unlockStoredPreference() {
  if (!enabled || unlocked) return;
  try {
    const audio = getContext();
    audio?.resume().then(() => {
      unlocked = audio.state === "running";
    }).catch(() => {});
  } catch {
    // A blocked audio device leaves the website fully interactive.
  }
}

addEventListener("pointerdown", unlockStoredPreference, { capture: true });
addEventListener("keydown", unlockStoredPreference, { capture: true });
