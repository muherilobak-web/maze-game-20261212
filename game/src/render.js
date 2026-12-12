// Menggambar seluruh layar di kanvas: papan labirin besar di kiri,
// panel peta mini yang terisi di kanan, bilah atas berisi lantai,
// waktu, langkah, kunci, dan flare — terbaca sekilas walau kecil.
// Semua gambar dari kode; tidak ada aset atau font luar.

import {
  VIEW_WIDTH,
  VIEW_HEIGHT,
  TOP_BAR,
  BOARD,
  PANEL,
  MINIMAP,
  ACTION_BUTTONS,
  START_BUTTON,
  AGAIN_BUTTON,
  FLOORS,
  KEYS_PER_FLOOR,
  PALETTE,
} from "./config.js";
import { DIRECTIONS } from "./maze.js";
import { cellHash } from "./random.js";
import { exploredFraction, formatClock } from "./world.js";

const FONT = '"Segoe UI", system-ui, sans-serif';

export function boardGeometry(game) {
  const cell = Math.min(BOARD.w / game.maze.width, BOARD.h / game.maze.height);
  const width = cell * game.maze.width;
  const height = cell * game.maze.height;
  return {
    cell,
    x: BOARD.x + (BOARD.w - width) / 2,
    y: BOARD.y + (BOARD.h - height) / 2,
    width,
    height,
  };
}

function cellCenter(geo, cellX, cellY) {
  return {
    x: geo.x + (cellX + 0.5) * geo.cell,
    y: geo.y + (cellY + 0.5) * geo.cell,
  };
}

function roundedRect(ctx, x, y, w, h, radius) {
  ctx.beginPath();
  ctx.moveTo(x + radius, y);
  ctx.arcTo(x + w, y, x + w, y + h, radius);
  ctx.arcTo(x + w, y + h, x, y + h, radius);
  ctx.arcTo(x, y + h, x, y, radius);
  ctx.arcTo(x, y, x + w, y, radius);
  ctx.closePath();
}

function drawBackdrop(ctx) {
  const gradient = ctx.createLinearGradient(0, 0, 0, VIEW_HEIGHT);
  gradient.addColorStop(0, "#10383f");
  gradient.addColorStop(0.55, "#0b2a30");
  gradient.addColorStop(1, "#071e23");
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, VIEW_WIDTH, VIEW_HEIGHT);
  // Butiran kertas arsip yang samar, stabil antar frame.
  ctx.fillStyle = "rgba(246,234,208,0.05)";
  for (let i = 0; i < 130; i += 1) {
    const x = cellHash(i, 7, 31) * VIEW_WIDTH;
    const y = cellHash(3, i, 47) * VIEW_HEIGHT;
    ctx.fillRect(x, y, 2.2, 2.2);
  }
}

function drawKeyIcon(ctx, x, y, size, collected) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(-0.6);
  ctx.strokeStyle = collected ? PALETTE.brass : "rgba(216,196,154,0.35)";
  ctx.fillStyle = collected ? PALETTE.brass : "rgba(216,196,154,0.35)";
  ctx.lineWidth = size * 0.16;
  ctx.beginPath();
  ctx.arc(-size * 0.32, 0, size * 0.3, 0, Math.PI * 2);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(-size * 0.05, 0);
  ctx.lineTo(size * 0.62, 0);
  ctx.stroke();
  ctx.fillRect(size * 0.34, 0, size * 0.13, size * 0.34);
  ctx.fillRect(size * 0.55, 0, size * 0.13, size * 0.26);
  ctx.restore();
}

function drawTopBar(ctx, game) {
  ctx.save();
  ctx.shadowColor = "rgba(0,0,0,0.45)";
  ctx.shadowBlur = 14;
  ctx.shadowOffsetY = 4;
  roundedRect(ctx, TOP_BAR.x, TOP_BAR.y, TOP_BAR.w, TOP_BAR.h, 14);
  ctx.fillStyle = "#123f46";
  ctx.fill();
  ctx.restore();
  roundedRect(ctx, TOP_BAR.x, TOP_BAR.y, TOP_BAR.w, TOP_BAR.h, 14);
  ctx.strokeStyle = "rgba(224,168,60,0.55)";
  ctx.lineWidth = 2;
  ctx.stroke();

  ctx.textBaseline = "middle";
  ctx.fillStyle = PALETTE.lanternCore;
  ctx.font = `800 25px ${FONT}`;
  ctx.textAlign = "left";
  ctx.fillText("LENTERA TERAKHIR", TOP_BAR.x + 22, TOP_BAR.y + 31);

  const stats = [
    { label: "LANTAI", value: `${game.floorIndex + 1} / ${FLOORS.length}`, x: 392 },
    { label: "WAKTU · TIME", value: formatClock(game.time), x: 540 },
    { label: "LANGKAH · STEPS", value: String(game.steps), x: 700 },
  ];
  for (const stat of stats) {
    ctx.fillStyle = PALETTE.paperDim;
    ctx.font = `700 13px ${FONT}`;
    ctx.fillText(stat.label, stat.x, TOP_BAR.y + 18);
    ctx.fillStyle = PALETTE.paper;
    ctx.font = `800 29px ${FONT}`;
    ctx.fillText(stat.value, stat.x, TOP_BAR.y + 42);
  }

  ctx.fillStyle = PALETTE.paperDim;
  ctx.font = `700 13px ${FONT}`;
  ctx.fillText("KUNCI", 862, TOP_BAR.y + 18);
  for (let i = 0; i < KEYS_PER_FLOOR; i += 1) {
    drawKeyIcon(ctx, 886 + i * 44, TOP_BAR.y + 42, 26, i < game.keysCollected);
  }
  ctx.fillStyle = PALETTE.paper;
  ctx.font = `800 24px ${FONT}`;
  ctx.fillText(`${game.keysCollected}/${KEYS_PER_FLOOR}`, 1012, TOP_BAR.y + 42);

  ctx.fillStyle = PALETTE.paperDim;
  ctx.font = `700 13px ${FONT}`;
  ctx.fillText("FLARE", 1108, TOP_BAR.y + 18);
  ctx.fillStyle = PALETTE.lantern;
  ctx.beginPath();
  ctx.arc(1124, TOP_BAR.y + 42, 10, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = PALETTE.lanternCore;
  ctx.beginPath();
  ctx.arc(1124, TOP_BAR.y + 42, 4.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = PALETTE.paper;
  ctx.font = `800 24px ${FONT}`;
  ctx.fillText(`× ${game.flares}`, 1144, TOP_BAR.y + 42);
}

function drawFloorTiles(ctx, game, geo) {
  const { maze } = game;
  for (let y = 0; y < maze.height; y += 1) {
    for (let x = 0; x < maze.width; x += 1) {
      const px = geo.x + x * geo.cell;
      const py = geo.y + y * geo.cell;
      const checker = (x + y) % 2 === 0;
      ctx.fillStyle = checker ? PALETTE.sandLight : PALETTE.sand;
      ctx.fillRect(px, py, geo.cell + 0.5, geo.cell + 0.5);
      // Retakan batu kecil yang stabil per sel.
      const crack = cellHash(x, y, game.floorIndex + 3);
      if (crack > 0.72) {
        ctx.strokeStyle = "rgba(150,116,64,0.35)";
        ctx.lineWidth = 1.2;
        ctx.beginPath();
        ctx.moveTo(px + geo.cell * crack * 0.6, py + geo.cell * 0.25);
        ctx.lineTo(px + geo.cell * 0.55, py + geo.cell * 0.55);
        ctx.lineTo(px + geo.cell * 0.8, py + geo.cell * 0.62);
        ctx.stroke();
      }
      if (game.carpetCells.has(y * maze.width + x)) {
        // Karpet jalur dibuat memanjang dan pudar seperti keset
        // koridor, tanpa bingkai kuningan, agar terbaca dekorasi
        // lantai — bukan objek yang bisa diambil.
        const rugW = geo.cell * 0.8;
        const rugH = geo.cell * 0.44;
        const rugX = px + (geo.cell - rugW) / 2;
        const rugY = py + (geo.cell - rugH) / 2;
        ctx.fillStyle = "rgba(168,50,62,0.45)";
        roundedRect(ctx, rugX, rugY, rugW, rugH, 4);
        ctx.fill();
        ctx.strokeStyle = "rgba(126,36,48,0.4)";
        ctx.lineWidth = 1.2;
        roundedRect(ctx, rugX, rugY, rugW, rugH, 4);
        ctx.stroke();
      }
      // Genangan air biru di sudut-sudut lantai tiga yang tenggelam.
      if (game.floorIndex === 2 && cellHash(x, y, 91) > 0.93) {
        ctx.fillStyle = "rgba(46,127,168,0.6)";
        ctx.beginPath();
        ctx.ellipse(
          px + geo.cell / 2,
          py + geo.cell / 2,
          geo.cell * 0.37,
          geo.cell * 0.25,
          cellHash(x, y, 92) * 0.8,
          0,
          Math.PI * 2,
        );
        ctx.fill();
        ctx.strokeStyle = "rgba(99,184,214,0.8)";
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.arc(px + geo.cell / 2, py + geo.cell / 2, geo.cell * 0.2, 0.3, 2.4);
        ctx.stroke();
      }
      if (game.chalkMarks.has(y * maze.width + x)) {
        ctx.strokeStyle = "rgba(255,255,255,0.92)";
        ctx.lineWidth = Math.max(2.4, geo.cell * 0.07);
        ctx.lineCap = "round";
        const m = geo.cell * 0.26;
        ctx.beginPath();
        ctx.moveTo(px + m, py + m);
        ctx.lineTo(px + geo.cell - m, py + geo.cell - m);
        ctx.moveTo(px + geo.cell - m, py + m);
        ctx.lineTo(px + m, py + geo.cell - m);
        ctx.stroke();
      }
    }
  }
  // Pintu masuk ditandai keset hijau tua.
  const startPx = geo.x + game.start.x * geo.cell;
  const startPy = geo.y + game.start.y * geo.cell;
  ctx.fillStyle = "rgba(13,92,56,0.85)";
  roundedRect(ctx, startPx + 4, startPy + geo.cell * 0.62, geo.cell - 8, geo.cell * 0.3, 4);
  ctx.fill();
  ctx.fillStyle = PALETTE.paper;
  ctx.font = `800 ${Math.max(9, geo.cell * 0.2)}px ${FONT}`;
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText("MASUK", startPx + geo.cell / 2, startPy + geo.cell * 0.78);
}

function drawExitGate(ctx, game, geo) {
  const center = cellCenter(geo, game.exit.x, game.exit.y);
  const cell = geo.cell;
  const pulse = 0.5 + 0.5 * Math.sin(game.animT * 3.2);
  // Cahaya hijau selalu menandai gerbang, terkunci atau terbuka.
  const glowRadius = cell * (game.gateOpen ? 1.9 : 1.45) + pulse * cell * 0.18;
  const glow = ctx.createRadialGradient(center.x, center.y, 2, center.x, center.y, glowRadius);
  glow.addColorStop(0, game.gateOpen ? "rgba(53,208,127,0.75)" : "rgba(53,208,127,0.5)");
  glow.addColorStop(1, "rgba(53,208,127,0)");
  ctx.fillStyle = glow;
  ctx.beginPath();
  ctx.arc(center.x, center.y, glowRadius, 0, Math.PI * 2);
  ctx.fill();

  const w = cell * 0.86;
  const h = cell * 1.0;
  const x = center.x - w / 2;
  const y = center.y - h / 2;
  // Lengkung gerbang.
  ctx.fillStyle = PALETTE.exitDeep;
  ctx.beginPath();
  ctx.moveTo(x, y + h);
  ctx.lineTo(x, y + h * 0.34);
  ctx.quadraticCurveTo(center.x, y - h * 0.16, x + w, y + h * 0.34);
  ctx.lineTo(x + w, y + h);
  ctx.closePath();
  ctx.fill();
  const inner = ctx.createLinearGradient(0, y, 0, y + h);
  inner.addColorStop(0, game.gateOpen ? "#b8ffd9" : "#1d7a4c");
  inner.addColorStop(1, game.gateOpen ? "#35d07f" : "#0d5c38");
  ctx.fillStyle = inner;
  const iw = w * 0.72;
  ctx.beginPath();
  ctx.moveTo(center.x - iw / 2, y + h);
  ctx.lineTo(center.x - iw / 2, y + h * 0.38);
  ctx.quadraticCurveTo(center.x, y + h * 0.02, center.x + iw / 2, y + h * 0.38);
  ctx.lineTo(center.x + iw / 2, y + h);
  ctx.closePath();
  ctx.fill();

  if (!game.gateOpen) {
    // Jeruji dan gembok selama kunci belum lengkap.
    ctx.strokeStyle = "rgba(8,40,26,0.85)";
    ctx.lineWidth = Math.max(2.4, cell * 0.07);
    for (let i = -1; i <= 1; i += 1) {
      ctx.beginPath();
      ctx.moveTo(center.x + i * iw * 0.28, y + h * 0.3);
      ctx.lineTo(center.x + i * iw * 0.28, y + h);
      ctx.stroke();
    }
    const lockSize = cell * 0.34;
    ctx.fillStyle = PALETTE.brass;
    roundedRect(ctx, center.x - lockSize / 2, center.y - lockSize * 0.1, lockSize, lockSize * 0.82, 4);
    ctx.fill();
    ctx.strokeStyle = PALETTE.brassDark;
    ctx.lineWidth = Math.max(2.4, cell * 0.07);
    ctx.beginPath();
    ctx.arc(center.x, center.y - lockSize * 0.08, lockSize * 0.3, Math.PI, 0);
    ctx.stroke();
    ctx.fillStyle = "#5c3d08";
    ctx.beginPath();
    ctx.arc(center.x, center.y + lockSize * 0.28, lockSize * 0.11, 0, Math.PI * 2);
    ctx.fill();
  }

  // Label KELUAR · EXIT terbaca walau screenshot diperkecil;
  // papan dilebarkan secukupnya untuk sub-label Inggrisnya.
  const labelW = Math.max(146, cell * 2.2);
  const labelH = 24;
  const labelX = Math.min(Math.max(center.x - labelW / 2, geo.x + 2), geo.x + geo.width - labelW - 2);
  const labelY = Math.max(geo.y + 3, y - labelH - 7);
  ctx.fillStyle = PALETTE.exitDeep;
  roundedRect(ctx, labelX, labelY, labelW, labelH, 7);
  ctx.fill();
  ctx.strokeStyle = PALETTE.exitGreen;
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.fillStyle = "#d9ffe9";
  ctx.font = `900 15px ${FONT}`;
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText(
    game.gateOpen ? "KELUAR · EXIT ▸" : "🔒 KELUAR · EXIT",
    labelX + labelW / 2,
    labelY + labelH / 2 + 1,
  );
}

function drawKeysOnBoard(ctx, game, geo) {
  for (const key of game.keys) {
    if (key.taken) continue;
    const center = cellCenter(geo, key.x, key.y);
    const bob = Math.sin(game.animT * 3 + key.x) * geo.cell * 0.05;
    const glow = ctx.createRadialGradient(center.x, center.y + bob, 2, center.x, center.y + bob, geo.cell * 0.72);
    glow.addColorStop(0, "rgba(255,209,102,0.65)");
    glow.addColorStop(1, "rgba(255,209,102,0)");
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(center.x, center.y + bob, geo.cell * 0.72, 0, Math.PI * 2);
    ctx.fill();
    drawKeyIcon(ctx, center.x, center.y + bob, geo.cell * 0.62, true);
  }
}

function drawWalls(ctx, game, geo) {
  const { maze } = game;
  const thickness = Math.max(7, geo.cell * 0.24);
  ctx.lineCap = "round";
  // Bayangan dinding dulu, lalu badan teal, lalu tepi terang di atas.
  const passes = [
    { color: "rgba(4,26,30,0.4)", width: thickness, offset: 3 },
    { color: PALETTE.wallDark, width: thickness, offset: 0 },
    { color: PALETTE.wall, width: thickness * 0.72, offset: -thickness * 0.1 },
  ];
  for (const pass of passes) {
    ctx.strokeStyle = pass.color;
    ctx.lineWidth = pass.width;
    ctx.beginPath();
    for (let y = 0; y < maze.height; y += 1) {
      for (let x = 0; x < maze.width; x += 1) {
        const cell = maze.cells[y * maze.width + x];
        const px = geo.x + x * geo.cell;
        const py = geo.y + y * geo.cell;
        // Utara dan barat saja per sel; tepi kanan/bawah papan menyusul.
        if (cell.walls[0]) {
          ctx.moveTo(px, py + pass.offset);
          ctx.lineTo(px + geo.cell, py + pass.offset);
        }
        if (cell.walls[3]) {
          ctx.moveTo(px + pass.offset, py);
          ctx.lineTo(px + pass.offset, py + geo.cell);
        }
        if (x === maze.width - 1 && cell.walls[1]) {
          ctx.moveTo(px + geo.cell + pass.offset, py);
          ctx.lineTo(px + geo.cell + pass.offset, py + geo.cell);
        }
        if (y === maze.height - 1 && cell.walls[2]) {
          ctx.moveTo(px, py + geo.cell + pass.offset);
          ctx.lineTo(px + geo.cell, py + geo.cell + pass.offset);
        }
      }
    }
    ctx.stroke();
  }
  // Tepi terang tipis supaya dinding terbaca sebagai batu.
  ctx.strokeStyle = "rgba(127,209,192,0.55)";
  ctx.lineWidth = 2;
  ctx.beginPath();
  for (let y = 0; y < maze.height; y += 1) {
    for (let x = 0; x < maze.width; x += 1) {
      const cell = maze.cells[y * maze.width + x];
      const px = geo.x + x * geo.cell;
      const py = geo.y + y * geo.cell;
      if (cell.walls[0]) {
        ctx.moveTo(px + 2, py - thickness * 0.34);
        ctx.lineTo(px + geo.cell - 2, py - thickness * 0.34);
      }
      if (cell.walls[3]) {
        ctx.moveTo(px - thickness * 0.34, py + 2);
        ctx.lineTo(px - thickness * 0.34, py + geo.cell - 2);
      }
    }
  }
  ctx.stroke();
}

function drawGuardian(ctx, game, geo, guardian) {
  const center = cellCenter(geo, guardian.px, guardian.py);
  const cell = geo.cell;
  const wobble = Math.sin(game.animT * 4.2 + guardian.wobbleSeed) * cell * 0.045;
  const r = cell * 0.39;
  const aura = ctx.createRadialGradient(center.x, center.y, 2, center.x, center.y, cell * 0.95);
  aura.addColorStop(0, "rgba(80,60,140,0.5)");
  aura.addColorStop(1, "rgba(80,60,140,0)");
  ctx.fillStyle = aura;
  ctx.beginPath();
  ctx.arc(center.x, center.y, cell * 0.95, 0, Math.PI * 2);
  ctx.fill();
  // Badan bayangan dengan ekor bergerigi.
  ctx.fillStyle = PALETTE.shadowBody;
  ctx.beginPath();
  ctx.arc(center.x, center.y - r * 0.25 + wobble, r, Math.PI, 0);
  ctx.lineTo(center.x + r, center.y + r * 0.75 + wobble);
  for (let i = 0; i < 4; i += 1) {
    const spikeX = center.x + r - ((i + 0.5) * (r * 2)) / 4;
    ctx.lineTo(spikeX, center.y + r * (0.45 + (i % 2) * 0.3) + wobble);
    ctx.lineTo(center.x + r - ((i + 1) * (r * 2)) / 4, center.y + r * 0.75 + wobble);
  }
  ctx.closePath();
  ctx.fill();
  // Mata ungu menyala.
  ctx.fillStyle = PALETTE.shadowEye;
  for (const side of [-1, 1]) {
    ctx.beginPath();
    ctx.ellipse(
      center.x + side * r * 0.36,
      center.y - r * 0.3 + wobble,
      r * 0.13,
      r * 0.2,
      0,
      0,
      Math.PI * 2,
    );
    ctx.fill();
  }
}

function drawPlayer(ctx, game, geo) {
  const player = game.player;
  const center = cellCenter(geo, player.px, player.py);
  const cell = geo.cell;
  const bob = player.moving ? Math.abs(Math.sin(player.stepPhase)) * cell * 0.07 : Math.sin(game.animT * 2.2) * cell * 0.015;
  const facingLeft = player.facing === 3;
  const blink = game.invulnerableT > 0 && Math.floor(game.animT * 10) % 2 === 0;
  ctx.save();
  ctx.translate(center.x, center.y);
  ctx.scale(1.16, 1.16);
  ctx.translate(-center.x, -center.y);
  if (blink) ctx.globalAlpha = 0.45;
  // Bayangan tanah.
  ctx.fillStyle = "rgba(60,40,10,0.35)";
  ctx.beginPath();
  ctx.ellipse(center.x, center.y + cell * 0.36, cell * 0.3, cell * 0.11, 0, 0, Math.PI * 2);
  ctx.fill();
  const bodyY = center.y - bob;
  // Jubah teal.
  ctx.fillStyle = PALETTE.cloak;
  ctx.beginPath();
  ctx.moveTo(center.x - cell * 0.26, bodyY + cell * 0.36);
  ctx.quadraticCurveTo(center.x - cell * 0.3, bodyY - cell * 0.08, center.x, bodyY - cell * 0.14);
  ctx.quadraticCurveTo(center.x + cell * 0.3, bodyY - cell * 0.08, center.x + cell * 0.26, bodyY + cell * 0.36);
  ctx.closePath();
  ctx.fill();
  // Syal merah.
  ctx.fillStyle = PALETTE.scarfRed;
  roundedRect(ctx, center.x - cell * 0.2, bodyY - cell * 0.16, cell * 0.4, cell * 0.13, cell * 0.06);
  ctx.fill();
  // Wajah.
  ctx.fillStyle = "#f2c79b";
  ctx.beginPath();
  ctx.arc(center.x, bodyY - cell * 0.3, cell * 0.21, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = "#2b2118";
  for (const side of [-1, 1]) {
    ctx.beginPath();
    ctx.arc(center.x + side * cell * 0.08 + (facingLeft ? -cell * 0.03 : cell * 0.03), bodyY - cell * 0.3, cell * 0.028, 0, Math.PI * 2);
    ctx.fill();
  }
  // Topi kuning penjaga arsip.
  ctx.fillStyle = PALETTE.hatYellow;
  ctx.beginPath();
  ctx.ellipse(center.x, bodyY - cell * 0.46, cell * 0.34, cell * 0.1, 0, 0, Math.PI * 2);
  ctx.fill();
  roundedRect(ctx, center.x - cell * 0.2, bodyY - cell * 0.72, cell * 0.4, cell * 0.3, cell * 0.08);
  ctx.fill();
  ctx.fillStyle = PALETTE.scarfRed;
  ctx.fillRect(center.x - cell * 0.2, bodyY - cell * 0.52, cell * 0.4, cell * 0.09);
  // Lentera oranye di tangan, titik fokus layar.
  const handX = center.x + (facingLeft ? -cell * 0.42 : cell * 0.42);
  const handY = bodyY + cell * 0.08 + Math.sin(game.animT * 3.4) * cell * 0.02;
  const flicker = 0.9 + Math.sin(game.animT * 11) * 0.06 + Math.sin(game.animT * 23) * 0.04;
  const lanternGlow = ctx.createRadialGradient(handX, handY, 2, handX, handY, cell * 0.92 * flicker);
  lanternGlow.addColorStop(0, "rgba(255,157,46,0.34)");
  lanternGlow.addColorStop(1, "rgba(255,157,46,0)");
  ctx.fillStyle = lanternGlow;
  ctx.beginPath();
  ctx.arc(handX, handY, cell * 0.92 * flicker, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = "#5c3d08";
  ctx.lineWidth = Math.max(2, cell * 0.05);
  ctx.beginPath();
  ctx.arc(handX, handY - cell * 0.16, cell * 0.11, Math.PI, 0);
  ctx.stroke();
  ctx.fillStyle = "#7a4d10";
  roundedRect(ctx, handX - cell * 0.14, handY - cell * 0.16, cell * 0.28, cell * 0.36, 4);
  ctx.fill();
  ctx.fillStyle = PALETTE.lanternCore;
  roundedRect(ctx, handX - cell * 0.09, handY - cell * 0.1, cell * 0.18, cell * 0.24, 3);
  ctx.fill();
  ctx.fillStyle = PALETTE.lantern;
  ctx.beginPath();
  ctx.ellipse(handX, handY + cell * 0.03, cell * 0.045, cell * 0.09 * flicker, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawDarknessAndGlow(ctx, game, geo) {
  const playerCenter = cellCenter(geo, game.player.px, game.player.py);
  const flaring = game.flareT > 0;
  const radius = geo.cell * (flaring ? 10.5 : 5.4);
  ctx.save();
  roundedRect(ctx, geo.x - 6, geo.y - 6, geo.width + 12, geo.height + 12, 16);
  ctx.clip();
  // Sel jauh meredup tetapi labirin tetap terbaca di screenshot.
  const darkness = ctx.createRadialGradient(
    playerCenter.x,
    playerCenter.y,
    radius * 0.32,
    playerCenter.x,
    playerCenter.y,
    radius,
  );
  darkness.addColorStop(0, "rgba(6,24,32,0)");
  darkness.addColorStop(0.62, flaring ? "rgba(6,24,32,0.05)" : "rgba(6,24,32,0.16)");
  darkness.addColorStop(1, flaring ? "rgba(6,24,32,0.22)" : "rgba(6,24,32,0.46)");
  ctx.fillStyle = darkness;
  ctx.fillRect(geo.x - 6, geo.y - 6, geo.width + 12, geo.height + 12);
  // Hangat lentera di sekitar pemain.
  const warm = ctx.createRadialGradient(
    playerCenter.x,
    playerCenter.y,
    4,
    playerCenter.x,
    playerCenter.y,
    geo.cell * (flaring ? 6.4 : 3.1),
  );
  warm.addColorStop(0, flaring ? "rgba(255,209,102,0.34)" : "rgba(255,157,46,0.22)");
  warm.addColorStop(1, "rgba(255,157,46,0)");
  ctx.fillStyle = warm;
  ctx.fillRect(geo.x - 6, geo.y - 6, geo.width + 12, geo.height + 12);
  ctx.restore();
}

function drawCompassPulse(ctx, game, geo) {
  if (game.compassT <= 0 || !game.compassTarget) return;
  const from = cellCenter(geo, game.player.px, game.player.py);
  const to = cellCenter(geo, game.compassTarget.x, game.compassTarget.y);
  const angle = Math.atan2(to.y - from.y, to.x - from.x);
  const progress = 1 - game.compassT / 2.6;
  for (let ring = 0; ring < 3; ring += 1) {
    const t = (progress * 1.6 + ring / 3) % 1;
    ctx.strokeStyle = `rgba(255,209,102,${0.75 * (1 - t)})`;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(from.x, from.y, geo.cell * (0.5 + t * 2.6), 0, Math.PI * 2);
    ctx.stroke();
  }
  // Panah kompas menunjuk arah tujuan.
  const arrowX = from.x + Math.cos(angle) * geo.cell * 1.05;
  const arrowY = from.y + Math.sin(angle) * geo.cell * 1.05;
  ctx.save();
  ctx.translate(arrowX, arrowY);
  ctx.rotate(angle);
  ctx.fillStyle = PALETTE.lanternCore;
  ctx.beginPath();
  ctx.moveTo(geo.cell * 0.34, 0);
  ctx.lineTo(-geo.cell * 0.2, -geo.cell * 0.2);
  ctx.lineTo(-geo.cell * 0.08, 0);
  ctx.lineTo(-geo.cell * 0.2, geo.cell * 0.2);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

function drawConfetti(ctx, game, geo) {
  for (const piece of game.confetti) {
    const x = geo.x + piece.x * geo.cell;
    const y = geo.y + piece.y * geo.cell;
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(piece.spin);
    ctx.globalAlpha = Math.min(1, piece.life);
    ctx.fillStyle = piece.color;
    ctx.fillRect(-piece.size * geo.cell, -piece.size * geo.cell * 0.55, piece.size * geo.cell * 2, piece.size * geo.cell * 1.1);
    ctx.restore();
  }
}

function drawBoard(ctx, game) {
  const geo = boardGeometry(game);
  ctx.save();
  const shake = game.bumpShake > 0 ? Math.sin(game.animT * 70) * game.bumpShake * 3.2 : 0;
  ctx.translate(shake, 0);
  ctx.shadowColor = "rgba(0,0,0,0.5)";
  ctx.shadowBlur = 22;
  ctx.shadowOffsetY = 8;
  roundedRect(ctx, geo.x - 8, geo.y - 8, geo.width + 16, geo.height + 16, 18);
  ctx.fillStyle = "#0d3941";
  ctx.fill();
  ctx.restore();

  ctx.save();
  const shakeX = game.bumpShake > 0 ? Math.sin(game.animT * 70) * game.bumpShake * 3.2 : 0;
  ctx.translate(shakeX, 0);
  roundedRect(ctx, geo.x - 4, geo.y - 4, geo.width + 8, geo.height + 8, 14);
  ctx.clip();
  drawFloorTiles(ctx, game, geo);
  drawExitGate(ctx, game, geo);
  drawKeysOnBoard(ctx, game, geo);
  for (const guardian of game.guardians) drawGuardian(ctx, game, geo, guardian);
  drawWalls(ctx, game, geo);
  drawPlayer(ctx, game, geo);
  ctx.restore();

  drawDarknessAndGlow(ctx, game, geo);
  // Pemain, penjaga, dan kunci digambar ulang di atas redup
  // supaya tetap menjadi titik fokus yang terbaca sekilas.
  drawKeysOnBoard(ctx, game, geo);
  for (const guardian of game.guardians) drawGuardian(ctx, game, geo, guardian);
  drawPlayer(ctx, game, geo);
  drawCompassPulse(ctx, game, geo);
  drawConfetti(ctx, game, geo);
  // Gerbang dan labelnya digambar ulang di atas redup supaya
  // KELUAR selalu paling mudah ditemukan di layar.
  drawExitGate(ctx, game, geo);
  return geo;
}

function drawMinimap(ctx, game) {
  const { maze } = game;
  ctx.fillStyle = "#081e24";
  roundedRect(ctx, MINIMAP.x - 6, MINIMAP.y - 6, MINIMAP.w + 12, MINIMAP.h + 12, 12);
  ctx.fill();
  ctx.strokeStyle = "rgba(224,168,60,0.4)";
  ctx.lineWidth = 1.6;
  ctx.stroke();
  const cell = Math.min(MINIMAP.w / maze.width, MINIMAP.h / maze.height);
  const originX = MINIMAP.x + (MINIMAP.w - cell * maze.width) / 2;
  const originY = MINIMAP.y + (MINIMAP.h - cell * maze.height) / 2;
  for (let y = 0; y < maze.height; y += 1) {
    for (let x = 0; x < maze.width; x += 1) {
      const explored = game.explored.has(y * maze.width + x);
      ctx.fillStyle = explored ? ((x + y) % 2 === 0 ? "#e8d3a2" : "#dec28c") : "#10262c";
      ctx.fillRect(originX + x * cell, originY + y * cell, cell + 0.4, cell + 0.4);
    }
  }
  // Dinding yang sudah terjelajahi digambar teal di peta.
  ctx.strokeStyle = PALETTE.wall;
  ctx.lineWidth = Math.max(2, cell * 0.22);
  ctx.lineCap = "round";
  ctx.beginPath();
  for (let y = 0; y < maze.height; y += 1) {
    for (let x = 0; x < maze.width; x += 1) {
      if (!game.explored.has(y * maze.width + x)) continue;
      const cellData = maze.cells[y * maze.width + x];
      const px = originX + x * cell;
      const py = originY + y * cell;
      for (let d = 0; d < 4; d += 1) {
        if (!cellData.walls[d]) continue;
        const dir = DIRECTIONS[d];
        const nx = x + dir.dx;
        const ny = y + dir.dy;
        // Gambar tiap dinding sekali saja dari sisi utara/barat,
        // kecuali tepi papan.
        if ((d === 2 && ny < maze.height) || (d === 1 && nx < maze.width)) continue;
        if (d === 0) { ctx.moveTo(px, py); ctx.lineTo(px + cell, py); }
        if (d === 3) { ctx.moveTo(px, py); ctx.lineTo(px, py + cell); }
        if (d === 1) { ctx.moveTo(px + cell, py); ctx.lineTo(px + cell, py + cell); }
        if (d === 2) { ctx.moveTo(px, py + cell); ctx.lineTo(px + cell, py + cell); }
      }
    }
  }
  ctx.stroke();
  // Tanda kapur, kunci terlihat, gerbang, dan pemain berdenyut.
  ctx.fillStyle = "#ffffff";
  for (const mark of game.chalkMarks) {
    const mx = mark % maze.width;
    const my = Math.floor(mark / maze.width);
    ctx.beginPath();
    ctx.arc(originX + (mx + 0.5) * cell, originY + (my + 0.5) * cell, Math.max(2, cell * 0.16), 0, Math.PI * 2);
    ctx.fill();
  }
  for (const key of game.keys) {
    if (key.taken || !key.seen) continue;
    ctx.fillStyle = PALETTE.brass;
    ctx.beginPath();
    ctx.arc(originX + (key.x + 0.5) * cell, originY + (key.y + 0.5) * cell, Math.max(3, cell * 0.26), 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = "#fff3d6";
    ctx.lineWidth = 1.4;
    ctx.stroke();
  }
  const exitSeen = game.explored.has(game.exit.y * maze.width + game.exit.x);
  if (exitSeen || game.gateOpen) {
    const ex = originX + (game.exit.x + 0.5) * cell;
    const ey = originY + (game.exit.y + 0.5) * cell;
    ctx.fillStyle = PALETTE.exitGreen;
    ctx.beginPath();
    ctx.arc(ex, ey, Math.max(4, cell * 0.34), 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = "#d9ffe9";
    ctx.lineWidth = 2;
    ctx.stroke();
  }
  const playerX = originX + (game.player.px + 0.5) * cell;
  const playerY = originY + (game.player.py + 0.5) * cell;
  const pulse = 1 + Math.sin(game.animT * 5) * 0.25;
  ctx.fillStyle = "rgba(255,157,46,0.4)";
  ctx.beginPath();
  ctx.arc(playerX, playerY, Math.max(6, cell * 0.5) * pulse, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = PALETTE.lantern;
  ctx.beginPath();
  ctx.arc(playerX, playerY, Math.max(3.6, cell * 0.3), 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = "#fff3d6";
  ctx.lineWidth = 1.8;
  ctx.stroke();
}

function drawPanel(ctx, game) {
  ctx.save();
  ctx.shadowColor = "rgba(0,0,0,0.45)";
  ctx.shadowBlur = 16;
  ctx.shadowOffsetY = 6;
  roundedRect(ctx, PANEL.x, PANEL.y, PANEL.w, PANEL.h, 16);
  ctx.fillStyle = "#123f46";
  ctx.fill();
  ctx.restore();
  roundedRect(ctx, PANEL.x, PANEL.y, PANEL.w, PANEL.h, 16);
  ctx.strokeStyle = "rgba(224,168,60,0.45)";
  ctx.lineWidth = 2;
  ctx.stroke();

  ctx.textAlign = "left";
  ctx.textBaseline = "middle";
  ctx.fillStyle = PALETTE.lanternCore;
  ctx.font = `900 18px ${FONT}`;
  ctx.fillText("PETA ARSIP · MAP", PANEL.x + 24, PANEL.y + 30);
  ctx.fillStyle = PALETTE.paper;
  ctx.font = `800 20px ${FONT}`;
  ctx.textAlign = "right";
  ctx.fillText(`${Math.round(exploredFraction(game) * 100)}% terjelajahi`, PANEL.x + PANEL.w - 24, PANEL.y + 30);
  ctx.textAlign = "left";

  drawMinimap(ctx, game);

  const objectiveY = MINIMAP.y + MINIMAP.h + 34;
  ctx.fillStyle = PALETTE.paper;
  ctx.font = `800 19px ${FONT}`;
  const objective = game.gateOpen
    ? "Gerbang terbuka — capai KELUAR!"
    : `Cari ${KEYS_PER_FLOOR - game.keysCollected} kunci kuningan lagi`;
  ctx.fillText(objective, PANEL.x + 24, objectiveY);
  ctx.fillStyle = PALETTE.paperDim;
  ctx.font = `600 15.5px ${FONT}`;
  ctx.fillText(
    game.floorIndex === 0
      ? "Lantai 1 · Arsip Kering — tanpa penjaga."
      : game.floorIndex === 1
        ? "Lantai 2 · Penjaga bayangan berpatroli!"
        : "Lantai 3 · Arsip Tenggelam — dua penjaga!",
    PANEL.x + 24,
    objectiveY + 26,
  );

  // Tombol aksi yang bisa diklik.
  const counts = { flare: game.flares, chalk: game.chalk, compass: "+5 dtk" };
  for (const button of ACTION_BUTTONS) {
    const active = button.id === "flare" && game.flareT > 0;
    roundedRect(ctx, button.x, button.y, button.w, button.h, 12);
    ctx.fillStyle = active ? "#8a5410" : "#1a525a";
    ctx.fill();
    ctx.strokeStyle = active ? PALETTE.lanternCore : "rgba(127,209,192,0.6)";
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.fillStyle = PALETTE.paper;
    ctx.font = `800 18px ${FONT}`;
    ctx.textAlign = "center";
    ctx.fillText(button.label, button.x + button.w / 2, button.y + 19);
    ctx.fillStyle = PALETTE.paperDim;
    ctx.font = `700 14px ${FONT}`;
    ctx.fillText(`[${button.keyHint}] · ${counts[button.id]}`, button.x + button.w / 2, button.y + 41);
  }
  ctx.textAlign = "left";
  ctx.fillStyle = "rgba(216,196,154,0.85)";
  ctx.font = `600 14.5px ${FONT}`;
  ctx.fillText("Panah / WASD bergerak · klik arah melangkah", PANEL.x + 24, PANEL.y + PANEL.h - 44);
  ctx.fillText("R ulang lantai · P jeda · M suara", PANEL.x + 24, PANEL.y + PANEL.h - 20);
}

function drawMessage(ctx, game) {
  if (game.messageT <= 0 || !game.message) return;
  ctx.font = `700 19px ${FONT}`;
  const width = Math.min(820, ctx.measureText(game.message).width + 44);
  const x = BOARD.x + (BOARD.w - width) / 2;
  const y = BOARD.y + BOARD.h - 52;
  ctx.save();
  ctx.globalAlpha = Math.min(1, game.messageT);
  roundedRect(ctx, x, y, width, 40, 12);
  ctx.fillStyle = "rgba(8,30,36,0.88)";
  ctx.fill();
  ctx.strokeStyle = "rgba(255,209,102,0.7)";
  ctx.lineWidth = 1.6;
  ctx.stroke();
  ctx.fillStyle = PALETTE.paper;
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText(game.message, x + width / 2, y + 21);
  ctx.restore();
}

function drawBigButton(ctx, rect, label, game) {
  const pulse = 0.5 + 0.5 * Math.sin(game.animT * 3.4);
  ctx.save();
  ctx.shadowColor = "rgba(255,157,46,0.55)";
  ctx.shadowBlur = 18 + pulse * 12;
  roundedRect(ctx, rect.x, rect.y, rect.w, rect.h, 16);
  const gradient = ctx.createLinearGradient(0, rect.y, 0, rect.y + rect.h);
  gradient.addColorStop(0, "#ffb347");
  gradient.addColorStop(1, "#e07b16");
  ctx.fillStyle = gradient;
  ctx.fill();
  ctx.restore();
  ctx.fillStyle = "#3a2104";
  ctx.font = `900 28px ${FONT}`;
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText(label, rect.x + rect.w / 2, rect.y + rect.h / 2 + 1);
}

function drawTitleOverlay(ctx, game) {
  ctx.fillStyle = "rgba(5,22,27,0.62)";
  ctx.fillRect(0, 0, VIEW_WIDTH, VIEW_HEIGHT);
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillStyle = PALETTE.lanternCore;
  ctx.font = `900 92px ${FONT}`;
  ctx.save();
  ctx.shadowColor = "rgba(255,157,46,0.65)";
  ctx.shadowBlur = 34;
  ctx.fillText("LENTERA TERAKHIR", VIEW_WIDTH / 2, 196);
  ctx.restore();
  ctx.fillStyle = PALETTE.paper;
  ctx.font = `700 27px ${FONT}`;
  ctx.fillText("Labirin arsip yang tenggelam — tiga lantai, tiga kunci, satu gerbang hijau.", VIEW_WIDTH / 2, 262);

  const card = { x: 350, y: 306, w: 580, h: 216 };
  roundedRect(ctx, card.x, card.y, card.w, card.h, 18);
  ctx.fillStyle = "rgba(10,38,45,0.92)";
  ctx.fill();
  ctx.strokeStyle = "rgba(224,168,60,0.6)";
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.fillStyle = PALETTE.paper;
  ctx.font = `700 20px ${FONT}`;
  const lines = [
    "★  Kumpulkan 3 kunci kuningan di tiap lantai",
    "🟢  Buka gerbang KELUAR, hindari penjaga bayangan",
    "➤  Panah / WASD bergerak · klik arah untuk melangkah",
    "🔥  F flare · C kapur · Q kompas · R ulang · P jeda",
  ];
  lines.forEach((line, i) => {
    ctx.fillText(line, VIEW_WIDTH / 2, card.y + 44 + i * 46);
  });
  drawBigButton(ctx, START_BUTTON, "▶  MULAI MENJELAJAH", game);
  ctx.fillStyle = PALETTE.paperDim;
  ctx.font = `600 17px ${FONT}`;
  ctx.fillText("atau tekan Enter", VIEW_WIDTH / 2, START_BUTTON.y + START_BUTTON.h + 26);
}

function drawPauseOverlay(ctx) {
  ctx.fillStyle = "rgba(5,22,27,0.66)";
  ctx.fillRect(0, 0, VIEW_WIDTH, VIEW_HEIGHT);
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillStyle = PALETTE.lanternCore;
  ctx.font = `900 64px ${FONT}`;
  ctx.fillText("JEDA", VIEW_WIDTH / 2, 320);
  ctx.fillStyle = PALETTE.paper;
  ctx.font = `700 23px ${FONT}`;
  ctx.fillText("Lentera tetap menyala. Tekan P untuk lanjut.", VIEW_WIDTH / 2, 386);
}

function drawFloorClearBanner(ctx, game) {
  ctx.fillStyle = "rgba(5,22,27,0.45)";
  ctx.fillRect(0, 0, VIEW_WIDTH, VIEW_HEIGHT);
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillStyle = "#b8ffd9";
  ctx.font = `900 62px ${FONT}`;
  ctx.save();
  ctx.shadowColor = "rgba(53,208,127,0.7)";
  ctx.shadowBlur = 28;
  ctx.fillText(`LANTAI ${game.floorIndex + 1} SELESAI!`, VIEW_WIDTH / 2, 330);
  ctx.restore();
  ctx.fillStyle = PALETTE.paper;
  ctx.font = `700 25px ${FONT}`;
  ctx.fillText(
    `Waktu ${formatClock(game.time)} · ${game.steps} langkah · bonus +1 flare`,
    VIEW_WIDTH / 2,
    398,
  );
}

function drawVictoryOverlay(ctx, game) {
  ctx.fillStyle = "rgba(5,22,27,0.58)";
  ctx.fillRect(0, 0, VIEW_WIDTH, VIEW_HEIGHT);
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillStyle = "#b8ffd9";
  ctx.font = `900 78px ${FONT}`;
  ctx.save();
  ctx.shadowColor = "rgba(53,208,127,0.75)";
  ctx.shadowBlur = 34;
  ctx.fillText("ARSIP SELAMAT!", VIEW_WIDTH / 2, 168);
  ctx.restore();
  ctx.fillStyle = PALETTE.paper;
  ctx.font = `700 27px ${FONT}`;
  ctx.fillText("Ketiga lantai ditaklukkan, lentera tetap menyala.", VIEW_WIDTH / 2, 228);

  const card = { x: 390, y: 272, w: 500, h: 252 };
  roundedRect(ctx, card.x, card.y, card.w, card.h, 18);
  ctx.fillStyle = "rgba(10,38,45,0.94)";
  ctx.fill();
  ctx.strokeStyle = "rgba(53,208,127,0.65)";
  ctx.lineWidth = 2;
  ctx.stroke();
  const rows = [
    ["Total waktu", formatClock(game.totalTime)],
    ["Total langkah", String(game.totalSteps)],
    ["Penalti waktu", `${Math.round(game.penalties)} detik`],
  ];
  rows.forEach((row, i) => {
    ctx.textAlign = "left";
    ctx.fillStyle = PALETTE.paperDim;
    ctx.font = `700 22px ${FONT}`;
    ctx.fillText(row[0], card.x + 48, card.y + 52 + i * 52);
    ctx.textAlign = "right";
    ctx.fillStyle = PALETTE.paper;
    ctx.font = `900 30px ${FONT}`;
    ctx.fillText(row[1], card.x + card.w - 48, card.y + 52 + i * 52);
  });
  ctx.textAlign = "center";
  ctx.fillStyle = PALETTE.lanternCore;
  ctx.font = `900 34px ${FONT}`;
  ctx.fillText(`🏆 ${game.rank}`, VIEW_WIDTH / 2, card.y + card.h - 34);
  drawBigButton(ctx, AGAIN_BUTTON, "↻  MAIN LAGI", game);
}

export function drawGame(ctx, game) {
  drawBackdrop(ctx);
  drawTopBar(ctx, game);
  drawBoard(ctx, game);
  drawPanel(ctx, game);
  if (game.state === "playing" || game.state === "paused") drawMessage(ctx, game);
  if (game.state === "title") drawTitleOverlay(ctx, game);
  if (game.state === "paused") drawPauseOverlay(ctx);
  if (game.state === "floorclear") drawFloorClearBanner(ctx, game);
  if (game.state === "victory") {
    drawVictoryOverlay(ctx, game);
    drawConfetti(ctx, game, boardGeometry(game));
  }
}
