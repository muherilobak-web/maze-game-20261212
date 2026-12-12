// Peladen statis lokal untuk playtest: menyajikan folder game
// sebagai akar di port 8080. Tanpa jaringan keluar, tanpa pustaka.

import { createServer } from "node:http";
import { readFile } from "node:fs/promises";
import { extname, join, normalize } from "node:path";
import { dirname } from "node:path";
import { fileURLToPath } from "node:url";

const repoRoot = dirname(fileURLToPath(import.meta.url));
const gameRoot = join(repoRoot, "game");
const port = 8080;

const contentTypes: Record<string, string> = {
  ".html": "text/html; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".png": "image/png",
  ".svg": "image/svg+xml",
};

const server = createServer(async (request, response) => {
  try {
    const url = new URL(request.url || "/", "http://localhost");
    let pathname = decodeURIComponent(url.pathname);
    if (pathname === "/") pathname = "/index.html";
    const safePath = normalize(pathname).replace(/^(\.\.[/\\])+/, "");
    const filePath = join(gameRoot, safePath);
    if (!filePath.startsWith(gameRoot)) {
      response.writeHead(403, { "Content-Type": "text/plain" });
      response.end("Terlarang");
      return;
    }
    const body = await readFile(filePath);
    response.writeHead(200, {
      "Content-Type": contentTypes[extname(filePath)] || "application/octet-stream",
      "Cache-Control": "no-store",
    });
    response.end(body);
  } catch {
    response.writeHead(404, { "Content-Type": "text/plain" });
    response.end("Tidak ditemukan");
  }
});

server.listen(port, () => {
  console.log(`Lentera Terakhir di http://localhost:${port}/`);
});
