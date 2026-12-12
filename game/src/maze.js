// Pembuatan labirin prosedural dan penempatan kunci serta gerbang.
// Generator recursive-backtracker menjamin semua sel terhubung,
// lalu sebagian dinding dibobol (braid) supaya ada jalan memutar
// dan pemain bisa menghindar dari penjaga bayangan.

import { shuffleInPlace } from "./random.js";

// Arah: 0 utara, 1 timur, 2 selatan, 3 barat.
export const DIRECTIONS = [
  { dx: 0, dy: -1, opposite: 2, name: "utara" },
  { dx: 1, dy: 0, opposite: 3, name: "timur" },
  { dx: 0, dy: 1, opposite: 0, name: "selatan" },
  { dx: -1, dy: 0, opposite: 1, name: "barat" },
];

export function cellIndex(maze, x, y) {
  return y * maze.width + x;
}

export function isInside(maze, x, y) {
  return x >= 0 && y >= 0 && x < maze.width && y < maze.height;
}

export function hasWall(maze, x, y, direction) {
  return maze.cells[cellIndex(maze, x, y)].walls[direction];
}

export function generateMaze(random, width, height, braidChance) {
  const cells = [];
  for (let y = 0; y < height; y += 1) {
    for (let x = 0; x < width; x += 1) {
      cells.push({ x, y, walls: [true, true, true, true], visited: false });
    }
  }
  const maze = { width, height, cells };

  // Recursive backtracker iteratif dari sudut kiri bawah (pintu masuk).
  const stack = [{ x: 0, y: height - 1 }];
  cells[cellIndex(maze, 0, height - 1)].visited = true;
  while (stack.length > 0) {
    const current = stack[stack.length - 1];
    const options = [];
    for (let d = 0; d < 4; d += 1) {
      const nx = current.x + DIRECTIONS[d].dx;
      const ny = current.y + DIRECTIONS[d].dy;
      if (isInside(maze, nx, ny) && !cells[cellIndex(maze, nx, ny)].visited) {
        options.push(d);
      }
    }
    if (options.length === 0) {
      stack.pop();
      continue;
    }
    const direction = options[Math.floor(random() * options.length)];
    const nx = current.x + DIRECTIONS[direction].dx;
    const ny = current.y + DIRECTIONS[direction].dy;
    cells[cellIndex(maze, current.x, current.y)].walls[direction] = false;
    cells[cellIndex(maze, nx, ny)].walls[DIRECTIONS[direction].opposite] = false;
    cells[cellIndex(maze, nx, ny)].visited = true;
    stack.push({ x: nx, y: ny });
  }

  // Braid: bobol sebagian dinding buntu agar ada rute alternatif.
  for (const cell of cells) {
    const openCount = cell.walls.filter((w) => !w).length;
    if (openCount === 1 && random() < braidChance * 3) {
      const closed = [];
      for (let d = 0; d < 4; d += 1) {
        const nx = cell.x + DIRECTIONS[d].dx;
        const ny = cell.y + DIRECTIONS[d].dy;
        if (cell.walls[d] && isInside(maze, nx, ny)) closed.push(d);
      }
      if (closed.length > 0) {
        const d = closed[Math.floor(random() * closed.length)];
        const nx = cell.x + DIRECTIONS[d].dx;
        const ny = cell.y + DIRECTIONS[d].dy;
        cell.walls[d] = false;
        cells[cellIndex(maze, nx, ny)].walls[DIRECTIONS[d].opposite] = false;
      }
    }
  }
  return maze;
}

// Jarak BFS dari satu sel ke semua sel; -1 bila tak terjangkau.
export function bfsDistances(maze, startX, startY) {
  const distances = new Array(maze.width * maze.height).fill(-1);
  const queue = [{ x: startX, y: startY }];
  distances[cellIndex(maze, startX, startY)] = 0;
  for (let head = 0; head < queue.length; head += 1) {
    const current = queue[head];
    const here = distances[cellIndex(maze, current.x, current.y)];
    for (let d = 0; d < 4; d += 1) {
      if (hasWall(maze, current.x, current.y, d)) continue;
      const nx = current.x + DIRECTIONS[d].dx;
      const ny = current.y + DIRECTIONS[d].dy;
      if (!isInside(maze, nx, ny)) continue;
      if (distances[cellIndex(maze, nx, ny)] !== -1) continue;
      distances[cellIndex(maze, nx, ny)] = here + 1;
      queue.push({ x: nx, y: ny });
    }
  }
  return distances;
}

// Jalur terpendek sebagai daftar sel, untuk patroli penjaga
// dan untuk menandai karpet jalur utama sesekali.
export function bfsPath(maze, startX, startY, goalX, goalY) {
  const cameFrom = new Map();
  const seen = new Set([startY * maze.width + startX]);
  const queue = [{ x: startX, y: startY }];
  for (let head = 0; head < queue.length; head += 1) {
    const current = queue[head];
    if (current.x === goalX && current.y === goalY) break;
    for (let d = 0; d < 4; d += 1) {
      if (hasWall(maze, current.x, current.y, d)) continue;
      const nx = current.x + DIRECTIONS[d].dx;
      const ny = current.y + DIRECTIONS[d].dy;
      if (!isInside(maze, nx, ny)) continue;
      const key = ny * maze.width + nx;
      if (seen.has(key)) continue;
      seen.add(key);
      cameFrom.set(key, current);
      queue.push({ x: nx, y: ny });
    }
  }
  const path = [{ x: goalX, y: goalY }];
  let cursor = { x: goalX, y: goalY };
  while (!(cursor.x === startX && cursor.y === startY)) {
    const previous = cameFrom.get(cursor.y * maze.width + cursor.x);
    if (!previous) return [];
    path.push(previous);
    cursor = previous;
  }
  return path.reverse();
}

// Gerbang keluar di sel terjauh dari pintu masuk; tiga kunci
// kuningan tersebar jauh dari pintu masuk dan satu sama lain,
// sehingga pemain wajib menyimpang dari rute keluar.
export function placeExitAndKeys(random, maze, start, keyCount) {
  const fromStart = bfsDistances(maze, start.x, start.y);
  let exit = { x: maze.width - 1, y: 0 };
  let bestDistance = -1;
  for (const cell of maze.cells) {
    const distance = fromStart[cellIndex(maze, cell.x, cell.y)];
    // Sedikit bias ke kanan-atas supaya gerbang terasa "di seberang".
    const score = distance + cell.x * 0.35 - cell.y * 0.35;
    if (score > bestDistance) {
      bestDistance = score;
      exit = { x: cell.x, y: cell.y };
    }
  }

  const candidates = maze.cells
    .filter((cell) => {
      const distance = fromStart[cellIndex(maze, cell.x, cell.y)];
      const isExit = cell.x === exit.x && cell.y === exit.y;
      const isStart = cell.x === start.x && cell.y === start.y;
      return distance >= Math.floor((maze.width + maze.height) * 0.55) && !isExit && !isStart;
    })
    .map((cell) => ({ x: cell.x, y: cell.y }));
  shuffleInPlace(random, candidates);

  const keys = [];
  const distanceMaps = [fromStart];
  while (keys.length < keyCount && candidates.length > 0) {
    let chosen = null;
    let chosenScore = -1;
    for (const candidate of candidates) {
      // Skor = jarak terdekat ke pintu masuk / kunci lain / gerbang.
      let nearest = fromStart[cellIndex(maze, candidate.x, candidate.y)];
      for (const map of distanceMaps.slice(1)) {
        nearest = Math.min(nearest, map[cellIndex(maze, candidate.x, candidate.y)]);
      }
      const toExit = Math.abs(candidate.x - exit.x) + Math.abs(candidate.y - exit.y);
      const score = Math.min(nearest, toExit * 1.4) + random() * 2;
      if (score > chosenScore) {
        chosenScore = score;
        chosen = candidate;
      }
    }
    keys.push({ x: chosen.x, y: chosen.y, taken: false, seen: false });
    distanceMaps.push(bfsDistances(maze, chosen.x, chosen.y));
    const at = candidates.indexOf(chosen);
    candidates.splice(at, 1);
  }
  return { exit, keys };
}
