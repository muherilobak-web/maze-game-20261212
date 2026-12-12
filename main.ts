// Program penyerah Lentera Terakhir.
// Menyalin folder game dan screenshots ke folder keluaran
// (MAKEFUN_OUTPUT_DIR bila ada, selain itu /output), lalu menulis
// dossier.json memakai buildDossier dari vendor. Hasil dua kali
// jalan byte-identik dan semua berkas keluaran dapat dibaca umum.

import {
  chmodSync,
  cpSync,
  existsSync,
  readdirSync,
  rmSync,
  statSync,
  writeFileSync,
} from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { buildDossier } from "./vendor/makefun-game.ts";

const repoRoot = dirname(fileURLToPath(import.meta.url));
const outputDir = process.env.MAKEFUN_OUTPUT_DIR || "/output";

const dossierLimits = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};

function copyTreeIntoOutput(sourceName: string): void {
  const source = join(repoRoot, sourceName);
  const destination = join(outputDir, sourceName);
  if (existsSync(destination)) {
    rmSync(destination, { recursive: true, force: true });
  }
  cpSync(source, destination, { recursive: true });
}

function makeWorldReadable(path: string): void {
  // cpSync mempertahankan mode sumber; pastikan seluruh salinan
  // terbaca umum supaya penilai sebagai pengguna lain bisa membaca:
  // folder 0755, berkas 0644.
  const info = statSync(path);
  if (info.isDirectory()) {
    chmodSync(path, 0o755);
    for (const entry of readdirSync(path)) {
      makeWorldReadable(join(path, entry));
    }
  } else {
    chmodSync(path, 0o644);
  }
}

// Folder keluaran akar disediakan penilai dan bisa dimiliki pengguna
// lain, jadi program ini tidak membuat, menghapus, atau mengubah
// modenya; yang dibuat dan diatur modenya hanya entri di dalamnya.
copyTreeIntoOutput("game");
copyTreeIntoOutput("screenshots");
makeWorldReadable(join(outputDir, "game"));
makeWorldReadable(join(outputDir, "screenshots"));

const dossierResult = await buildDossier(outputDir, dossierLimits);
const dossierBytes =
  dossierResult instanceof ArrayBuffer
    ? Buffer.from(dossierResult)
    : (dossierResult as string | Uint8Array);
const dossierPath = join(outputDir, "dossier.json");
writeFileSync(dossierPath, dossierBytes);
chmodSync(dossierPath, 0o644);

console.log(`Lentera Terakhir diserahkan ke ${outputDir}`);
