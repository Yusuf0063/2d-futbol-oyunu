let audioCtx = null;
let sesAcik = true;
let sonCarpmaSesiZamani = 0;
const CARPMA_SESI_COOLDOWN = 50;

export const initAudio = () => {
  try {
    audioCtx = new (window.AudioContext || window.webkitAudioContext)();
  } catch (e) {
    console.warn("Ses sistemi başlatılamadı:", e);
  }
};

export const carpmaSesi = () => {
  if (!sesAcik || !audioCtx) return;

  const now = Date.now();
  if (now - sonCarpmaSesiZamani < CARPMA_SESI_COOLDOWN) return;
  sonCarpmaSesiZamani = now;

  try {
    const osc = audioCtx.createOscillator();
    const gain = audioCtx.createGain();
    osc.connect(gain);
    gain.connect(audioCtx.destination);
    osc.frequency.value = 300;
    osc.type = "square";
    gain.gain.setValueAtTime(0.2, audioCtx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, audioCtx.currentTime + 0.1);
    osc.start(audioCtx.currentTime);
    osc.stop(audioCtx.currentTime + 0.1);
  } catch (e) {
    console.warn("Ses çalınamadı:", e);
  }
};

export const golSesi = () => {
  if (!sesAcik || !audioCtx) return;

  try {
    const osc = audioCtx.createOscillator();
    const gain = audioCtx.createGain();
    osc.connect(gain);
    gain.connect(audioCtx.destination);
    osc.frequency.value = 220;
    osc.type = "sine";
    gain.gain.setValueAtTime(0.25, audioCtx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, audioCtx.currentTime + 0.3);
    osc.start(audioCtx.currentTime);
    osc.stop(audioCtx.currentTime + 0.3);
  } catch (e) {
    console.warn("Ses çalınamadı:", e);
  }
};
