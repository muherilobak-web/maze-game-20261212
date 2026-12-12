// Papan ketik dan mouse: panah/WASD bergerak (ditahan berjalan
// terus), klik sel tetangga atau klik arah untuk melangkah,
// klik tombol panel untuk flare, kapur, dan kompas.

import { ACTION_BUTTONS, START_BUTTON, AGAIN_BUTTON, VIEW_WIDTH, VIEW_HEIGHT } from "./config.js";
import { boardGeometry } from "./render.js";
import { tryStep, useFlare, useChalk, useCompass, restartFloor } from "./world.js";

const KEY_DIRECTIONS = {
  ArrowUp: 0,
  KeyW: 0,
  ArrowRight: 1,
  KeyD: 1,
  ArrowDown: 2,
  KeyS: 2,
  ArrowLeft: 3,
  KeyA: 3,
};

function pointInRect(x, y, rect) {
  return x >= rect.x && x <= rect.x + rect.w && y >= rect.y && y <= rect.y + rect.h;
}

export function attachInput(game, canvas, hooks) {
  const heldKeys = new Set();

  function refreshHeldDirection() {
    let direction = -1;
    for (const code of heldKeys) {
      if (code in KEY_DIRECTIONS) direction = KEY_DIRECTIONS[code];
    }
    game.heldDirection = direction;
  }

  window.addEventListener("keydown", (event) => {
    if (event.code in KEY_DIRECTIONS) {
      event.preventDefault();
      hooks.unlockAudio();
      if (!heldKeys.has(event.code)) {
        heldKeys.add(event.code);
        game.queuedDirection = KEY_DIRECTIONS[event.code];
      }
      refreshHeldDirection();
      return;
    }
    switch (event.code) {
      case "Enter":
      case "Space":
        event.preventDefault();
        hooks.unlockAudio();
        if (game.state === "title" || game.state === "victory") hooks.startRun();
        break;
      case "KeyF":
        hooks.unlockAudio();
        useFlare(game);
        break;
      case "KeyC":
        hooks.unlockAudio();
        useChalk(game);
        break;
      case "KeyQ":
        hooks.unlockAudio();
        useCompass(game);
        break;
      case "KeyR":
        if (game.state === "playing" || game.state === "paused") restartFloor(game);
        break;
      case "KeyP":
        if (game.state === "playing") game.state = "paused";
        else if (game.state === "paused") game.state = "playing";
        break;
      case "KeyM":
        hooks.toggleMute();
        break;
      default:
        break;
    }
  });

  window.addEventListener("keyup", (event) => {
    heldKeys.delete(event.code);
    refreshHeldDirection();
  });

  canvas.addEventListener("pointerdown", (event) => {
    hooks.unlockAudio();
    const bounds = canvas.getBoundingClientRect();
    const x = ((event.clientX - bounds.left) / bounds.width) * VIEW_WIDTH;
    const y = ((event.clientY - bounds.top) / bounds.height) * VIEW_HEIGHT;

    if (game.state === "title" && pointInRect(x, y, START_BUTTON)) {
      hooks.startRun();
      return;
    }
    if (game.state === "victory" && pointInRect(x, y, AGAIN_BUTTON)) {
      hooks.startRun();
      return;
    }
    if (game.state !== "playing") return;

    for (const button of ACTION_BUTTONS) {
      if (pointInRect(x, y, button)) {
        if (button.id === "flare") useFlare(game);
        if (button.id === "chalk") useChalk(game);
        if (button.id === "compass") useCompass(game);
        return;
      }
    }

    // Klik di papan: melangkah ke sel tetangga yang diklik,
    // atau ke arah dominan dari posisi pemain bila klik lebih jauh.
    const geo = boardGeometry(game);
    const cellX = Math.floor((x - geo.x) / geo.cell);
    const cellY = Math.floor((y - geo.y) / geo.cell);
    const dx = cellX - game.player.x;
    const dy = cellY - game.player.y;
    if (dx === 0 && dy === 0) return;
    let direction;
    if (Math.abs(dx) >= Math.abs(dy)) direction = dx > 0 ? 1 : 3;
    else direction = dy > 0 ? 2 : 0;
    game.queuedDirection = direction;
    tryStep(game, direction);
  });
}
