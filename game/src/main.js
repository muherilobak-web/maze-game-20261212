// Pengikat semuanya: membuat gim, memasang input dan suara,
// menjalankan loop gambar, dan menerapkan pose screenshot
// bila parameter query shot diberikan.

import { createGame, updateGame, startRun, showMessage } from "./world.js";
import { drawGame } from "./render.js";
import { attachInput } from "./input.js";
import { createSoundEngine } from "./audio.js";
import { applyShotPose } from "./shots.js";

const canvas = document.getElementById("game-canvas");
const ctx = canvas.getContext("2d");
const sound = createSoundEngine();

const params = new URLSearchParams(window.location.search);
const shotParam = Number(params.get("shot") || 0);
const seedParam = Number(params.get("seed") || 20261212);

const game = createGame(shotParam > 0 ? seedParam : Math.floor(Math.random() * 1e9));
if (shotParam >= 1 && shotParam <= 4) {
  applyShotPose(game, shotParam, seedParam);
}

function drainSoundEvents() {
  for (const event of game.events) {
    if (event.name === "step") sound.playStep();
    else if (event.name === "bump") sound.playBump();
    else if (event.name === "key") sound.playKeyChime(event.detail || 1);
    else if (event.name === "flare") sound.playFlare();
    else if (event.name === "chalk") sound.playChalk();
    else if (event.name === "compass") sound.playCompass();
    else if (event.name === "gate") sound.playGateOpen();
    else if (event.name === "caught") sound.playCaught();
    else if (event.name === "floorclear") sound.playFloorClear();
    else if (event.name === "victory") sound.playVictory();
    else if (event.name === "denied") sound.playDenied();
  }
  game.events = [];
}

attachInput(game, canvas, {
  unlockAudio: () => sound.unlock(),
  toggleMute: () => {
    const muted = sound.toggleMute();
    showMessage(game, muted ? "Suara dimatikan (M untuk menyalakan)." : "Suara menyala.");
  },
  startRun: () => {
    sound.unlock();
    startRun(game, Math.floor(Math.random() * 1e9));
  },
});

// Diekspos untuk playtest otomatis di browser headless.
window.__lentera = { game, startRun: () => startRun(game, seedParam) };

let lastTimestamp = performance.now();
function frame(now) {
  const dt = Math.min(0.05, (now - lastTimestamp) / 1000);
  lastTimestamp = now;
  if (!game.shotMode) {
    updateGame(game, dt);
    drainSoundEvents();
  }
  drawGame(ctx, game);
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
