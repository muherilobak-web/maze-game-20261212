// Pose screenshot deterministik lewat parameter query shot dan seed.
// Empat pose: sampul tengah run lantai satu, layar judul, lantai
// tiga dengan flare dan penjaga, dan layar akhir kemenangan.
// Animasi dibekukan pada waktu tetap supaya gambar selalu sama.

import { KEYS_PER_FLOOR } from "./config.js";
import { bfsDistances, bfsPath, cellIndex } from "./maze.js";
import { createSeededRandom } from "./random.js";
import {
  setupFloor,
  revealAroundPlayer,
  rankForRun,
  showMessage,
} from "./world.js";

const FROZEN_ANIM_TIME = 1.35;

// Tandai sel terjelajahi menurut jarak BFS dari pintu masuk
// sampai fraksi yang diminta, meniru peta yang terisi sambil jalan.
function exploreFraction(game, fraction) {
  const distances = bfsDistances(game.maze, game.start.x, game.start.y);
  const cellsByDistance = game.maze.cells
    .map((cell) => ({ cell, distance: distances[cellIndex(game.maze, cell.x, cell.y)] }))
    .sort((a, b) => a.distance - b.distance);
  const wanted = Math.floor(cellsByDistance.length * fraction);
  game.explored = new Set();
  for (let i = 0; i < wanted; i += 1) {
    const { cell } = cellsByDistance[i];
    game.explored.add(cell.y * game.maze.width + cell.x);
  }
  for (const key of game.keys) {
    if (game.explored.has(key.y * game.maze.width + key.x)) key.seen = true;
  }
  return cellsByDistance;
}

// Peta terisi mengikuti jalur yang benar-benar dilewati pemain:
// cakram cahaya lentera di sepanjang jalur utama menuju gerbang,
// radius dipilih agar fraksi terjelajahi mendekati target pose.
function exploreAlongMainPath(game, targetFraction, pathFraction) {
  const path = bfsPath(game.maze, game.start.x, game.start.y, game.exit.x, game.exit.y);
  let bestSet = null;
  let bestGap = Infinity;
  for (let walkedFraction = Math.max(0.12, pathFraction - 0.4); walkedFraction <= pathFraction; walkedFraction += 0.04) {
  const walked = path.slice(0, Math.max(2, Math.ceil(path.length * walkedFraction)));
  for (let radius = 0.7; radius <= 2.8; radius += 0.1) {
    const explored = new Set();
    for (const step of walked) {
      const reach = Math.ceil(radius);
      for (let y = step.y - reach; y <= step.y + reach; y += 1) {
        for (let x = step.x - reach; x <= step.x + reach; x += 1) {
          if (x < 0 || y < 0 || x >= game.maze.width || y >= game.maze.height) continue;
          const dx = x - step.x;
          const dy = y - step.y;
          if (dx * dx + dy * dy <= radius * radius) explored.add(y * game.maze.width + x);
        }
      }
    }
    const gap = Math.abs(explored.size / (game.maze.width * game.maze.height) - targetFraction);
    if (gap < bestGap) {
      bestGap = gap;
      bestSet = explored;
    }
  }
  }
  game.explored = bestSet;
  for (const key of game.keys) {
    if (game.explored.has(key.y * game.maze.width + key.x)) key.seen = true;
  }
  return path;
}

// Sel jalur yang paling dekat ke tengah papan, supaya pemain
// menjadi titik fokus sampul, bukan terjepit di tepi.
function centralPathCell(game, path, fromFraction, toFraction) {
  const centerX = (game.maze.width - 1) / 2;
  const centerY = (game.maze.height - 1) / 2;
  let best = path[Math.floor(path.length / 2)];
  let bestScore = Infinity;
  const from = Math.floor(path.length * fromFraction);
  const to = Math.max(from + 1, Math.floor(path.length * toFraction));
  for (let i = from; i < to && i < path.length; i += 1) {
    const cell = path[i];
    const score = Math.hypot(cell.x - centerX, cell.y - centerY) - i * 0.04;
    if (score < bestScore) {
      bestScore = score;
      best = cell;
    }
  }
  return best;
}

function placePlayer(game, cell) {
  game.player.x = cell.x;
  game.player.y = cell.y;
  game.player.px = cell.x;
  game.player.py = cell.y;
  game.player.tx = cell.x;
  game.player.ty = cell.y;
  game.player.moving = false;
  game.player.facing = 1;
}

function collectKeys(game, count) {
  game.keysCollected = 0;
  game.keys.forEach((key, i) => {
    key.taken = i < count;
    if (key.taken) game.keysCollected += 1;
  });
  game.gateOpen = game.keysCollected >= KEYS_PER_FLOOR;
}

// Confetti beku untuk layar akhir: posisi tetap dari benih tetap,
// digambar melayang di atas papan.
function frozenConfetti(game, seed, count) {
  const random = createSeededRandom(seed + 4242);
  const colors = ["#f4c542", "#35d07f", "#ff9d2e", "#f6ead0", "#c93b47", "#63b8d6"];
  game.confetti = [];
  for (let i = 0; i < count; i += 1) {
    game.confetti.push({
      x: random() * game.maze.width,
      y: random() * game.maze.height * 0.85,
      vx: 0,
      vy: 0,
      size: 0.08 + random() * 0.1,
      spin: random() * Math.PI * 2,
      spinSpeed: 0,
      color: colors[i % colors.length],
      life: 3,
    });
  }
}

function poseCover(game) {
  setupFloor(game, 0);
  game.state = "playing";
  const path = exploreAlongMainPath(game, 0.45, 0.62);
  // Pemain di tengah run dan tengah papan, lentera menyala.
  placePlayer(game, centralPathCell(game, path, 0.34, 0.78));
  revealAroundPlayer(game, 4.6);
  // Gerbang terlihat bercahaya di kejauhan pada peta dan papan,
  // dan kunci terakhir sudah terlihat di peta mini.
  game.explored.add(game.exit.y * game.maze.width + game.exit.x);
  const lastKey = game.keys[2];
  game.explored.add(lastKey.y * game.maze.width + lastKey.x);
  lastKey.seen = true;
  collectKeys(game, 2);
  game.time = 83.4;
  game.steps = 47;
  game.timerStarted = true;
  game.flares = 2;
  game.chalk = 6;
  // Dua tanda kapur lama di persimpangan yang sudah dilewati.
  const early = path[Math.floor(path.length * 0.16)];
  const middle = path[Math.floor(path.length * 0.38)];
  game.chalkMarks.add(early.y * game.maze.width + early.x);
  game.chalkMarks.add(middle.y * game.maze.width + middle.x);
  showMessage(game, "Kunci kuningan 2 dari 3 terkumpul.");
  game.messageT = 3;
}

function poseTitle(game) {
  setupFloor(game, 0);
  game.state = "title";
  const path = exploreAlongMainPath(game, 0.34, 0.46);
  placePlayer(game, centralPathCell(game, path, 0.2, 0.5));
  revealAroundPlayer(game, 3.4);
  game.messageT = 0;
}

function poseThirdFloor(game) {
  setupFloor(game, 2);
  game.state = "playing";
  exploreFraction(game, 0.92);
  // Pemain dekat tengah papan lantai tiga, flare menerangi sekitarnya.
  const centerX = (game.maze.width - 1) / 2;
  const centerY = (game.maze.height - 1) / 2;
  const frontier = game.maze.cells
    .filter((cell) => !(cell.x === game.exit.x && cell.y === game.exit.y))
    .sort(
      (a, b) =>
        Math.hypot(a.x - centerX, a.y - centerY) - Math.hypot(b.x - centerX, b.y - centerY),
    )[0];
  placePlayer(game, frontier);
  collectKeys(game, 2);
  // Kunci terakhir terlihat dekat pemain, belum diambil.
  const lastKey = game.keys[2];
  const nearCells = game.maze.cells
    .filter((cell) => {
      const gap = Math.abs(cell.x - frontier.x) + Math.abs(cell.y - frontier.y);
      return gap >= 2 && gap <= 4 && !(cell.x === game.exit.x && cell.y === game.exit.y);
    })
    .sort(
      (a, b) =>
        Math.abs(a.x - frontier.x) + Math.abs(a.y - frontier.y) -
        (Math.abs(b.x - frontier.x) + Math.abs(b.y - frontier.y)),
    );
  if (nearCells.length > 0) {
    lastKey.x = nearCells[0].x;
    lastKey.y = nearCells[0].y;
    lastKey.seen = true;
  }
  game.explored.add(game.exit.y * game.maze.width + game.exit.x);
  game.flareT = 3.8;
  revealAroundPlayer(game, 9.5);
  // Penjaga bayangan dekat pemain, satu lagi lebih jauh.
  game.guardians.forEach((guardian, i) => {
    const spot = nearCells[Math.min(nearCells.length - 1, 3 + i * 6)] || frontier;
    guardian.x = spot.x;
    guardian.y = spot.y;
    guardian.px = spot.x;
    guardian.py = spot.y;
    guardian.tx = spot.x;
    guardian.ty = spot.y;
    guardian.path = [];
  });
  game.time = 214.7;
  game.steps = 168;
  game.timerStarted = true;
  game.flares = 1;
  game.chalk = 4;
  showMessage(game, "Flare menyala — penjaga bayangan terlihat!");
  game.messageT = 3;
}

function poseVictory(game, seed) {
  setupFloor(game, 2);
  exploreFraction(game, 0.97);
  game.explored.add(game.exit.y * game.maze.width + game.exit.x);
  placePlayer(game, game.exit);
  collectKeys(game, KEYS_PER_FLOOR);
  game.state = "victory";
  game.time = 186.2;
  game.steps = 154;
  game.totalTime = 512.6;
  game.totalSteps = 431;
  game.penalties = 25;
  game.rank = rankForRun(game.totalTime, game.totalSteps);
  game.flares = 1;
  frozenConfetti(game, seed, 210);
  game.messageT = 0;
}

export function applyShotPose(game, shot, seed) {
  game.shotMode = true;
  game.seed = seed;
  if (shot === 1) poseCover(game);
  else if (shot === 2) poseTitle(game);
  else if (shot === 3) poseThirdFloor(game);
  else if (shot === 4) poseVictory(game, seed);
  game.animT = FROZEN_ANIM_TIME;
  game.bumpShake = 0;
  game.events = [];
}
