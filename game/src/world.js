// Keadaan gim dan aturannya: tiga lantai, tiga kunci per lantai,
// gerbang terkunci, flare, kapur, kompas, penjaga bayangan,
// waktu dan langkah yang terhitung sejak langkah pertama.

import {
  FLOORS,
  KEYS_PER_FLOOR,
  STARTING_FLARES,
  STARTING_CHALK,
  COMPASS_TIME_COST,
  CAUGHT_TIME_PENALTY,
  PLAYER_SPEED,
  LANTERN_RADIUS,
  FLARE_RADIUS,
  FLARE_SECONDS,
} from "./config.js";
import { createSeededRandom } from "./random.js";
import {
  DIRECTIONS,
  generateMaze,
  placeExitAndKeys,
  bfsDistances,
  bfsPath,
  hasWall,
  cellIndex,
} from "./maze.js";

export function createGame(seed) {
  const game = {
    seed,
    state: "title", // title | playing | paused | floorclear | victory
    floorIndex: 0,
    maze: null,
    start: { x: 0, y: 0 },
    exit: { x: 0, y: 0 },
    keys: [],
    keysCollected: 0,
    gateOpen: false,
    player: null,
    guardians: [],
    explored: new Set(),
    chalkMarks: new Set(),
    time: 0,
    totalTime: 0,
    steps: 0,
    totalSteps: 0,
    penalties: 0,
    flares: STARTING_FLARES,
    chalk: STARTING_CHALK,
    timerStarted: false,
    flareT: 0,
    compassT: 0,
    compassTarget: null,
    heldDirection: -1,
    queuedDirection: -1,
    bumpCooldown: 0,
    bumpShake: 0,
    invulnerableT: 0,
    message: "",
    messageT: 0,
    confetti: [],
    floorClearT: 0,
    animT: 0,
    shotMode: false,
    rank: "",
    events: [],
  };
  setupFloor(game, 0);
  return game;
}

function emit(game, eventName, detail) {
  game.events.push({ name: eventName, detail });
}

export function setupFloor(game, floorIndex) {
  const floor = FLOORS[floorIndex];
  game.floorIndex = floorIndex;
  const random = createSeededRandom(game.seed + floorIndex * 7919);
  game.floorRandom = random;
  game.maze = generateMaze(random, floor.width, floor.height, floor.braid);
  game.start = { x: 0, y: floor.height - 1 };
  const placed = placeExitAndKeys(random, game.maze, game.start, KEYS_PER_FLOOR);
  game.exit = placed.exit;
  game.keys = placed.keys;
  game.keysCollected = 0;
  game.gateOpen = false;
  game.explored = new Set();
  game.chalkMarks = new Set();
  game.time = 0;
  game.steps = 0;
  game.timerStarted = false;
  game.flareT = 0;
  game.compassT = 0;
  game.compassTarget = null;
  game.heldDirection = -1;
  game.queuedDirection = -1;
  game.invulnerableT = 0;
  game.player = {
    x: game.start.x,
    y: game.start.y,
    px: game.start.x,
    py: game.start.y,
    tx: game.start.x,
    ty: game.start.y,
    facing: 1,
    moving: false,
    stepPhase: 0,
  };
  game.guardians = [];
  for (let i = 0; i < floor.guardians; i += 1) {
    const spawn = farCellFrom(game, game.start, 0.55 + i * 0.15);
    game.guardians.push({
      x: spawn.x,
      y: spawn.y,
      px: spawn.x,
      py: spawn.y,
      tx: spawn.x,
      ty: spawn.y,
      path: [],
      speed: floorIndex === 1 ? 2.1 : 2.45 + i * 0.25,
      wobbleSeed: random() * 10,
    });
  }
  // Karpet merah sesekali di jalur utama menuju gerbang.
  game.carpetCells = new Set();
  const mainPath = bfsPath(game.maze, game.start.x, game.start.y, game.exit.x, game.exit.y);
  mainPath.forEach((cell, i) => {
    if (i % 5 === 2) game.carpetCells.add(cell.y * game.maze.width + cell.x);
  });
  revealAroundPlayer(game, LANTERN_RADIUS);
}

function farCellFrom(game, origin, fraction) {
  const distances = bfsDistances(game.maze, origin.x, origin.y);
  let farthest = 0;
  for (const d of distances) farthest = Math.max(farthest, d);
  const wanted = Math.floor(farthest * fraction);
  const options = game.maze.cells.filter((cell) => {
    const d = distances[cellIndex(game.maze, cell.x, cell.y)];
    return d >= wanted && !(cell.x === game.exit.x && cell.y === game.exit.y);
  });
  if (options.length === 0) return { x: game.maze.width - 1, y: game.maze.height - 1 };
  const chosen = options[Math.floor(game.floorRandom() * options.length)];
  return { x: chosen.x, y: chosen.y };
}

export function startRun(game, newSeed) {
  if (typeof newSeed === "number") game.seed = newSeed;
  game.totalTime = 0;
  game.totalSteps = 0;
  game.penalties = 0;
  game.flares = STARTING_FLARES;
  game.chalk = STARTING_CHALK;
  game.confetti = [];
  setupFloor(game, 0);
  game.state = "playing";
  showMessage(game, "Kumpulkan 3 kunci kuningan, lalu buka gerbang KELUAR.");
}

export function restartFloor(game) {
  const keptFlares = game.flares;
  const keptChalk = game.chalk;
  setupFloor(game, game.floorIndex);
  game.flares = keptFlares;
  game.chalk = keptChalk;
  game.state = "playing";
  showMessage(game, "Lantai diulang dari pintu masuk.");
}

export function showMessage(game, text) {
  game.message = text;
  game.messageT = 3.4;
}

export function revealAroundPlayer(game, radius) {
  const { px, py } = game.player;
  const reach = Math.ceil(radius);
  for (let y = Math.floor(py) - reach; y <= Math.floor(py) + reach; y += 1) {
    for (let x = Math.floor(px) - reach; x <= Math.floor(px) + reach; x += 1) {
      if (x < 0 || y < 0 || x >= game.maze.width || y >= game.maze.height) continue;
      const dx = x - px;
      const dy = y - py;
      if (dx * dx + dy * dy <= radius * radius) {
        game.explored.add(y * game.maze.width + x);
      }
    }
  }
  for (const key of game.keys) {
    if (game.explored.has(key.y * game.maze.width + key.x)) key.seen = true;
  }
}

export function exploredFraction(game) {
  return game.explored.size / (game.maze.width * game.maze.height);
}

// Satu langkah ke arah tertentu; menabrak dinding terasa:
// getaran kecil, bunyi benturan, dan pemain tidak berpindah.
export function tryStep(game, direction) {
  if (game.state !== "playing" || game.player.moving) return false;
  const player = game.player;
  player.facing = direction;
  if (hasWall(game.maze, player.x, player.y, direction)) {
    if (game.bumpCooldown <= 0) {
      game.bumpCooldown = 0.28;
      game.bumpShake = 1;
      emit(game, "bump");
    }
    return false;
  }
  player.tx = player.x + DIRECTIONS[direction].dx;
  player.ty = player.y + DIRECTIONS[direction].dy;
  player.moving = true;
  if (!game.timerStarted) game.timerStarted = true;
  return true;
}

function arriveAtCell(game) {
  const player = game.player;
  player.x = player.tx;
  player.y = player.ty;
  player.px = player.x;
  player.py = player.y;
  player.moving = false;
  game.steps += 1;
  game.totalSteps += 1;
  emit(game, "step");
  revealAroundPlayer(game, game.flareT > 0 ? FLARE_RADIUS : LANTERN_RADIUS);

  for (const key of game.keys) {
    if (!key.taken && key.x === player.x && key.y === player.y) {
      key.taken = true;
      game.keysCollected += 1;
      emit(game, "key", game.keysCollected);
      if (game.keysCollected >= KEYS_PER_FLOOR) {
        game.gateOpen = true;
        emit(game, "gate");
        burstConfetti(game, game.exit.x, game.exit.y, 46);
        showMessage(game, "Ketiga kunci terkumpul — gerbang KELUAR terbuka!");
      } else {
        showMessage(game, `Kunci kuningan ${game.keysCollected} dari ${KEYS_PER_FLOOR} terkumpul.`);
      }
    }
  }

  if (player.x === game.exit.x && player.y === game.exit.y) {
    if (game.gateOpen) {
      completeFloor(game);
    } else {
      const missing = KEYS_PER_FLOOR - game.keysCollected;
      emit(game, "denied");
      showMessage(game, `Gerbang terkunci. Masih butuh ${missing} kunci kuningan.`);
    }
  }
}

function completeFloor(game) {
  game.totalTime += game.time;
  if (game.floorIndex >= FLOORS.length - 1) {
    game.state = "victory";
    game.rank = rankForRun(game.totalTime, game.totalSteps);
    burstConfetti(game, game.player.x, game.player.y, 130);
    emit(game, "victory");
  } else {
    game.state = "floorclear";
    game.floorClearT = 1.7;
    game.flares += 1;
    burstConfetti(game, game.exit.x, game.exit.y, 70);
    emit(game, "floorclear");
  }
}

export function rankForRun(totalSeconds, totalSteps) {
  const score = totalSeconds + totalSteps * 0.6;
  if (score < 330) return "Penjaga Legendaris";
  if (score < 520) return "Penjaga Agung";
  if (score < 780) return "Penjaga Lentera";
  return "Penjaga Magang";
}

export function burstConfetti(game, cellX, cellY, count) {
  const colors = ["#f4c542", "#35d07f", "#ff9d2e", "#f6ead0", "#c93b47", "#63b8d6"];
  for (let i = 0; i < count; i += 1) {
    game.confetti.push({
      x: cellX + 0.5,
      y: cellY + 0.5,
      vx: (Math.random() - 0.5) * 5.2,
      vy: -Math.random() * 4.6 - 1.2,
      size: 0.07 + Math.random() * 0.1,
      spin: Math.random() * Math.PI * 2,
      spinSpeed: (Math.random() - 0.5) * 9,
      color: colors[i % colors.length],
      life: 2.6 + Math.random() * 1.4,
    });
  }
}

export function useFlare(game) {
  if (game.state !== "playing") return;
  if (game.flares <= 0) {
    emit(game, "denied");
    showMessage(game, "Flare habis. Lentera saja yang tersisa.");
    return;
  }
  game.flares -= 1;
  game.flareT = FLARE_SECONDS;
  revealAroundPlayer(game, FLARE_RADIUS);
  emit(game, "flare");
  showMessage(game, "Flare menyala — area luas terlihat dan tercatat di peta.");
}

export function useChalk(game) {
  if (game.state !== "playing") return;
  const mark = game.player.y * game.maze.width + game.player.x;
  if (game.chalkMarks.has(mark)) {
    showMessage(game, "Persimpangan ini sudah ditandai kapur.");
    return;
  }
  if (game.chalk <= 0) {
    emit(game, "denied");
    showMessage(game, "Kapur habis.");
    return;
  }
  game.chalk -= 1;
  game.chalkMarks.add(mark);
  emit(game, "chalk");
  showMessage(game, "Tanda kapur ditinggalkan di sini.");
}

// Denyut kompas menunjuk kunci terdekat, dibayar dengan waktu.
export function useCompass(game) {
  if (game.state !== "playing") return;
  const remaining = game.keys.filter((key) => !key.taken);
  if (remaining.length === 0) {
    game.compassTarget = { x: game.exit.x, y: game.exit.y };
  } else {
    const distances = bfsDistances(game.maze, game.player.x, game.player.y);
    remaining.sort(
      (a, b) =>
        distances[cellIndex(game.maze, a.x, a.y)] - distances[cellIndex(game.maze, b.x, b.y)],
    );
    game.compassTarget = { x: remaining[0].x, y: remaining[0].y };
  }
  game.time += COMPASS_TIME_COST;
  game.penalties += COMPASS_TIME_COST;
  game.compassT = 2.6;
  if (!game.timerStarted) game.timerStarted = true;
  emit(game, "compass");
  showMessage(game, `Kompas berdenyut ke arah tujuan (+${COMPASS_TIME_COST} detik).`);
}

function updatePlayer(game, dt) {
  const player = game.player;
  if (!player.moving) {
    const wanted = game.queuedDirection >= 0 ? game.queuedDirection : game.heldDirection;
    if (wanted >= 0) {
      game.queuedDirection = -1;
      tryStep(game, wanted);
    }
  }
  if (player.moving) {
    const dx = player.tx - player.px;
    const dy = player.ty - player.py;
    const distance = Math.hypot(dx, dy);
    const travel = PLAYER_SPEED * dt;
    player.stepPhase += dt * 11;
    if (travel >= distance) {
      arriveAtCell(game);
    } else {
      player.px += (dx / distance) * travel;
      player.py += (dy / distance) * travel;
      revealAroundPlayer(game, game.flareT > 0 ? FLARE_RADIUS : LANTERN_RADIUS);
    }
  }
}

function updateGuardians(game, dt) {
  for (const guardian of game.guardians) {
    if (guardian.px === guardian.tx && guardian.py === guardian.ty) {
      guardian.x = guardian.tx;
      guardian.y = guardian.ty;
      if (guardian.path.length === 0) {
        // Patroli: sesekali mendekati pemain, selebihnya berkelana.
        const hunt = game.floorRandom() < 0.42;
        const goal = hunt
          ? { x: game.player.x, y: game.player.y }
          : farCellFrom(game, guardian, 0.35);
        guardian.path = bfsPath(game.maze, guardian.x, guardian.y, goal.x, goal.y).slice(1);
      }
      const next = guardian.path.shift();
      if (next) {
        guardian.tx = next.x;
        guardian.ty = next.y;
      }
    }
    const dx = guardian.tx - guardian.px;
    const dy = guardian.ty - guardian.py;
    const distance = Math.hypot(dx, dy);
    if (distance > 0) {
      const travel = Math.min(distance, guardian.speed * dt);
      guardian.px += (dx / distance) * travel;
      guardian.py += (dy / distance) * travel;
    }
    const toPlayer = Math.hypot(guardian.px - game.player.px, guardian.py - game.player.py);
    if (toPlayer < 0.45 && game.invulnerableT <= 0 && game.state === "playing") {
      catchPlayer(game, guardian);
    }
  }
}

function catchPlayer(game, guardian) {
  game.time += CAUGHT_TIME_PENALTY;
  game.penalties += CAUGHT_TIME_PENALTY;
  const player = game.player;
  player.x = game.start.x;
  player.y = game.start.y;
  player.px = player.x;
  player.py = player.y;
  player.tx = player.x;
  player.ty = player.y;
  player.moving = false;
  game.invulnerableT = 2.5;
  const exile = farCellFrom(game, game.start, 0.7);
  guardian.x = exile.x;
  guardian.y = exile.y;
  guardian.px = exile.x;
  guardian.py = exile.y;
  guardian.tx = exile.x;
  guardian.ty = exile.y;
  guardian.path = [];
  revealAroundPlayer(game, LANTERN_RADIUS);
  emit(game, "caught");
  showMessage(game, `Penjaga bayangan menangkapmu! Kembali ke pintu masuk (+${CAUGHT_TIME_PENALTY} detik).`);
}

function updateConfetti(game, dt) {
  for (const piece of game.confetti) {
    piece.life -= dt;
    piece.vy += 5.4 * dt;
    piece.vx *= 0.985;
    piece.x += piece.vx * dt;
    piece.y += piece.vy * dt;
    piece.spin += piece.spinSpeed * dt;
  }
  game.confetti = game.confetti.filter((piece) => piece.life > 0);
}

export function updateGame(game, dt) {
  game.animT += dt;
  if (game.messageT > 0) game.messageT -= dt;
  if (game.bumpCooldown > 0) game.bumpCooldown -= dt;
  if (game.bumpShake > 0) game.bumpShake = Math.max(0, game.bumpShake - dt * 5);
  if (game.invulnerableT > 0) game.invulnerableT -= dt;
  if (game.flareT > 0) game.flareT -= dt;
  if (game.compassT > 0) game.compassT -= dt;
  updateConfetti(game, dt);

  if (game.state === "floorclear") {
    game.floorClearT -= dt;
    if (game.floorClearT <= 0) {
      setupFloor(game, game.floorIndex + 1);
      game.state = "playing";
      showMessage(game, `Lantai ${game.floorIndex + 1}: ${FLOORS[game.floorIndex].name}. Tiga kunci lagi.`);
    }
    return;
  }
  if (game.state !== "playing") return;
  if (game.timerStarted) game.time += dt;
  updatePlayer(game, dt);
  updateGuardians(game, dt);
}

export function formatClock(totalSeconds) {
  const whole = Math.max(0, Math.floor(totalSeconds));
  const minutes = Math.floor(whole / 60);
  const seconds = whole % 60;
  return `${String(minutes).padStart(2, "0")}:${String(seconds).padStart(2, "0")}`;
}
