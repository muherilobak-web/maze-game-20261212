// Generator acak berbenih: run normal berubah tiap kali,
// mode screenshot memakai benih tetap sehingga pose-nya persis sama.

export function createSeededRandom(seed) {
  let state = (seed >>> 0) || 1;
  return function nextRandom() {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function randomInt(random, exclusiveMax) {
  return Math.floor(random() * exclusiveMax);
}

export function pickRandom(random, list) {
  return list[randomInt(random, list.length)];
}

export function shuffleInPlace(random, list) {
  for (let i = list.length - 1; i > 0; i -= 1) {
    const j = randomInt(random, i + 1);
    const held = list[i];
    list[i] = list[j];
    list[j] = held;
  }
  return list;
}

// Hash kecil yang stabil untuk dekorasi sel (karpet, genangan air),
// supaya gambar tidak berkedip berubah antar frame.
export function cellHash(x, y, salt) {
  let h = (x * 374761393 + y * 668265263 + salt * 2246822519) >>> 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}
