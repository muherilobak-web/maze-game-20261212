# Lentera Terakhir

[![make.fun](https://make.fun/badge/best-maze-game-20261212-1200.svg)](https://make.fun/bounty/best-maze-game-20261212-1200)
[![rank](https://make.fun/badge/best-maze-game-20261212-1200/muherilobak-web/maze-game-20261212/rank.svg)](https://make.fun/bounty/best-maze-game-20261212-1200)
[![reward](https://make.fun/badge/best-maze-game-20261212-1200/muherilobak-web/maze-game-20261212/reward.svg)](https://make.fun/bounty/best-maze-game-20261212-1200)

Gim labirin tiga lantai tentang penjaga arsip kecil bertopi kuning yang membawa
lentera oranye menyusuri arsip batu teal yang perlahan tenggelam. Di tiap lantai
kumpulkan **tiga kunci kuningan** yang tersebar jauh dari pintu masuk, lalu buka
**gerbang KELUAR** hijau yang terkunci. Peta arsip di panel kanan terisi sel demi
sel seiring penjelajahan, dan setiap run terhitung waktu serta langkahnya.

## Cara main

- Jelajahi labirin prosedural yang berubah tiap run; semua sel terhubung dan
  kunci serta gerbang selalu dapat dicapai.
- Tiga lantai makin besar dan makin berliku: Arsip Kering, Ruang Baca Gelap,
  lalu Arsip Tenggelam yang berair.
- **Flare** menerangi area luas sesaat dan mencatatnya di peta. **Kapur**
  menandai persimpangan. **Kompas** berdenyut ke arah kunci terdekat dengan
  biaya +5 detik.
- Di lantai dua dan tiga, **penjaga bayangan** berpatroli; disentuh berarti
  kembali ke pintu masuk lantai dengan penalti +15 detik.
- Selesaikan tiga lantai untuk melihat total waktu, total langkah, dan
  peringkat penjagamu — dari Penjaga Magang sampai Penjaga Legendaris.

## Kontrol

| Tombol | Aksi |
| --- | --- |
| Panah / WASD | Bergerak (tahan untuk berjalan terus) |
| Klik sel / arah | Melangkah ke arah itu |
| F | Flare |
| C | Tanda kapur |
| Q | Denyut kompas (+5 detik) |
| R | Ulang lantai |
| P | Jeda |
| M | Bisukan / nyalakan suara |
| Enter | Mulai dari layar judul |

Tombol Flare, Kapur, dan Kompas di panel kanan juga bisa diklik.

## Menjalankan lokal

Butuh Node.js. Dari akar repo:

```sh
node serve.ts
```

Lalu buka `http://localhost:8080/` di browser. Semua gambar dan suara dibuat
dari kode di kanvas dan WebAudio — tanpa aset luar, tanpa pustaka, tanpa
jaringan, tanpa font luar.

Struktur sumber di `game/src/`: `config.js` konstanta dan palet, `random.js`
generator berbenih, `maze.js` pembuatan labirin dan penempatan kunci,
`world.js` keadaan dan aturan gim, `input.js` papan ketik dan mouse,
`render.js` menggambar labirin dan panel, `audio.js` suara sintesis,
`shots.js` pose screenshot deterministik, `main.js` pengikat semuanya.
