// Lentera Terakhir — konstanta, palet warna, dan tata letak layar.
// Semua angka ukuran layar tinggal di sini supaya berkas lain
// tidak perlu menebak-nebak posisi panel atau papan labirin.

export const VIEW_WIDTH = 1280;
export const VIEW_HEIGHT = 720;

// Bilah atas: lantai, waktu, langkah, kunci, flare.
export const TOP_BAR = { x: 16, y: 14, w: 1248, h: 60 };

// Papan labirin besar di kiri-tengah.
export const BOARD = { x: 16, y: 88, w: 856, h: 616 };

// Panel kanan: peta mini yang terisi, tujuan, dan tombol aksi.
export const PANEL = { x: 888, y: 88, w: 376, h: 616 };

// Kotak peta mini di dalam panel kanan.
export const MINIMAP = { x: 912, y: 148, w: 328, h: 292 };

// Tiga tombol aksi di panel kanan; juga bisa diklik mouse.
export const ACTION_BUTTONS = [
  { id: "flare", label: "Flare", keyHint: "F", x: 912, y: 520, w: 100, h: 56 },
  { id: "chalk", label: "Kapur", keyHint: "C", x: 1024, y: 520, w: 100, h: 56 },
  { id: "compass", label: "Kompas", keyHint: "Q", x: 1136, y: 520, w: 104, h: 56 },
];

// Tombol mulai di layar judul dan tombol main lagi di layar akhir.
export const START_BUTTON = { x: 470, y: 548, w: 340, h: 64 };
export const AGAIN_BUTTON = { x: 470, y: 566, w: 340, h: 64 };

// Tiga lantai: makin besar, makin berliku, penjaga mulai lantai dua.
export const FLOORS = [
  { name: "Arsip Kering", width: 15, height: 11, guardians: 0, braid: 0.10 },
  { name: "Ruang Baca Gelap", width: 19, height: 13, guardians: 1, braid: 0.13 },
  { name: "Arsip Tenggelam", width: 23, height: 15, guardians: 2, braid: 0.16 },
];

export const KEYS_PER_FLOOR = 3;
export const STARTING_FLARES = 3;
export const STARTING_CHALK = 8;
export const COMPASS_TIME_COST = 5; // detik, dibayar ke waktu run
export const CAUGHT_TIME_PENALTY = 15; // detik bila disentuh penjaga
export const PLAYER_SPEED = 6.4; // sel per detik, meluncur halus
export const LANTERN_RADIUS = 4.6; // sel yang tercatat di peta mini
export const FLARE_RADIUS = 9.5;
export const FLARE_SECONDS = 4.5;

// Palet: batu teal, pasir hangat, lentera oranye, keluar hijau.
export const PALETTE = {
  ink: "#0b2429",
  deepTeal: "#0e343b",
  wallDark: "#124e54",
  wall: "#17646a",
  wallLight: "#2b8f8f",
  wallEdge: "#7fd1c0",
  sandLight: "#eed9a8",
  sand: "#e3c98f",
  sandDark: "#cfa96e",
  carpet: "#a8323e",
  carpetDark: "#7e2430",
  water: "#2e7fa8",
  waterLight: "#63b8d6",
  lantern: "#ff9d2e",
  lanternCore: "#ffd166",
  brass: "#e0a83c",
  brassDark: "#9c6b1e",
  exitGreen: "#35d07f",
  exitDeep: "#0d5c38",
  paper: "#f6ead0",
  paperDim: "#d8c49a",
  shadowBody: "#1b1f33",
  shadowEye: "#b18cff",
  hatYellow: "#f4c542",
  scarfRed: "#c93b47",
  cloak: "#1f6f6b",
};
