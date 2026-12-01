// Verdant Seasons — tiny WebAudio blips, no audio files.
// Every sound is one oscillator note, so the game ships no media at all.

let ctx = null;

function audioContext() {
  if (ctx) return ctx;
  try {
    const AC = window.AudioContext || window.webkitAudioContext;
    ctx = AC ? new AC() : null;
  } catch {
    ctx = null;
  }
  return ctx;
}

function blip(game, freq, dur, type, gain) {
  if (game.muted) return;
  const ac = audioContext();
  if (!ac) return;
  try {
    if (ac.state === 'suspended') void ac.resume();
    const osc = ac.createOscillator();
    const g = ac.createGain();
    osc.type = type || 'sine';
    osc.frequency.value = freq;
    g.gain.setValueAtTime(gain || 0.08, ac.currentTime);
    g.gain.exponentialRampToValueAtTime(0.001, ac.currentTime + dur);
    osc.connect(g);
    g.connect(ac.destination);
    osc.start();
    osc.stop(ac.currentTime + dur);
  } catch {
    // Sound is garnish: never let it break the game.
  }
}

export const sfx = {
  plant(game) {
    blip(game, 520, 0.12, 'triangle', 0.07);
    setTimeout(() => blip(game, 780, 0.1, 'triangle', 0.05), 70);
  },
  water(game) {
    blip(game, 880, 0.08, 'sine', 0.05);
    setTimeout(() => blip(game, 660, 0.1, 'sine', 0.05), 60);
    setTimeout(() => blip(game, 990, 0.12, 'sine', 0.04), 130);
  },
  harvest(game) {
    blip(game, 523, 0.1, 'triangle', 0.08);
    setTimeout(() => blip(game, 659, 0.1, 'triangle', 0.08), 80);
    setTimeout(() => blip(game, 784, 0.16, 'triangle', 0.08), 160);
  },
  coin(game) {
    blip(game, 1320, 0.09, 'square', 0.03);
    setTimeout(() => blip(game, 1760, 0.14, 'square', 0.03), 70);
  },
  error(game) {
    blip(game, 180, 0.16, 'sawtooth', 0.04);
  },
  day(game) {
    blip(game, 392, 0.12, 'sine', 0.05);
    setTimeout(() => blip(game, 523, 0.18, 'sine', 0.05), 110);
  },
};
