// Generates a Tiled-compatible JSON from the current map data
// Run: node scripts/export-map.js
// Output: public/assets/world.json

const path = require('path');
const fs   = require('fs');

// ─── PRNG (must match game.js) ───────────────────────────────────────────────
function mulberry32(seed) {
  return function () {
    seed |= 0; seed = seed + 0x6D2B79F5 | 0;
    let t = Math.imul(seed ^ seed >>> 15, 1 | seed);
    t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t;
    return ((t ^ t >>> 14) >>> 0) / 4294967296;
  };
}

// ─── Map constants (must match game.js) ──────────────────────────────────────
const MAP_W = 80;
const MAP_H = 60;

// ─── generateMapData (copied verbatim from game.js) ─────────────────────────
function generateMapData() {
  const rng = mulberry32(0xDEADBEEF);

  const ground  = Array.from({ length: MAP_H }, () => new Array(MAP_W).fill(0));
  const objects = Array.from({ length: MAP_H }, () => new Array(MAP_W).fill(0));
  const overlay = Array.from({ length: MAP_H }, () => new Array(MAP_W).fill(0));

  // 1. Fill ground with GID 1
  for (let y = 0; y < MAP_H; y++)
    for (let x = 0; x < MAP_W; x++)
      ground[y][x] = 1;

  // 2. Water border
  for (let y = 0; y < MAP_H; y++)
    for (let x = 0; x < MAP_W; x++)
      if (y < 2 || y >= 58 || x < 2 || x >= 78)
        ground[y][x] = 4;

  // 3. North zone
  for (let y = 2; y < 22; y++)
    for (let x = 28; x < 52; x++) {
      ground[y][x] = 5;
      if ((x < 36 || x > 44) && rng() < 0.30) {
        objects[y][x] = 10;
        if (y - 1 >= 0) overlay[y - 1][x] = 16;
      }
    }

  // 4. South zone
  for (let y = 38; y < 58; y++)
    for (let x = 28; x < 52; x++) {
      ground[y][x] = 8;
      if (rng() < 0.18) {
        ground[y][x] = 4;
      } else if ((x < 36 || x > 44) && rng() < 0.12) {
        objects[y][x] = 13;
      }
    }

  // 5. East zone
  for (let y = 22; y < 38; y++)
    for (let x = 54; x < 78; x++) {
      ground[y][x] = 7;
      if (rng() < 0.15) objects[y][x] = 14;
    }

  // 6. West zone
  for (let y = 22; y < 38; y++)
    for (let x = 2; x < 26; x++) {
      ground[y][x] = 6;
      if (rng() < 0.15) objects[y][x] = 15;
    }

  // 7. Clear hub
  for (let y = 22; y < 38; y++)
    for (let x = 28; x < 52; x++) {
      ground[y][x] = 1;
      objects[y][x] = 0;
      overlay[y][x] = 0;
    }

  // 8. Vertical path (x:38-42)
  for (let y = 2; y < 58; y++)
    for (let x = 38; x <= 42; x++) {
      ground[y][x] = 3;
      objects[y][x] = 0;
      overlay[y][x] = 0;
    }

  // 9. Horizontal path (y:28-32)
  for (let y = 28; y <= 32; y++)
    for (let x = 2; x < 78; x++) {
      ground[y][x] = 3;
      objects[y][x] = 0;
      overlay[y][x] = 0;
    }

  // 10. Hub decoration
  for (let y = 22; y < 38; y++)
    for (let x = 28; x < 52; x++) {
      if ((x >= 38 && x <= 42) || (y >= 28 && y <= 32)) continue;
      if (rng() < 0.20) ground[y][x] = 2;
      if (rng() < 0.08) objects[y][x] = 12;
    }

  // 11. Hub-edge trees
  for (let y = 22; y < 38; y++) {
    if (y >= 28 && y <= 32) continue;
    for (const x of [28, 29, 51, 52]) {
      if (x >= 38 && x <= 42) continue;
      objects[y][x] = 10;
      if (y - 1 >= 0) overlay[y - 1][x] = 16;
    }
  }

  return { ground, objects, overlay };
}

// ─── Flatten 2D → 1D (Tiled row-major order) ─────────────────────────────────
function flatten(grid) {
  const out = [];
  for (let y = 0; y < MAP_H; y++)
    for (let x = 0; x < MAP_W; x++)
      out.push(grid[y][x]);
  return out;
}

// ─── Build Tiled JSON ─────────────────────────────────────────────────────────
const { ground, objects, overlay } = generateMapData();

const tiledMap = {
  height:       MAP_H,
  width:        MAP_W,
  tilewidth:    16,
  tileheight:   16,
  infinite:     false,
  orientation:  "orthogonal",
  renderorder:  "right-down",
  tiledversion: "1.10.2",
  type:         "map",
  version:      "1.10",
  nextlayerid:  5,
  nextobjectid: 1,
  tilesets: [
    {
      firstgid:   1,
      name:       "tileset",
      tilewidth:  16,
      tileheight: 16,
      spacing:    0,
      margin:     0,
      columns:    8,
      tilecount:  64,
      imagewidth: 128,
      imageheight: 128,
      // Relative path from the JSON file location (public/assets/)
      // Replace with your actual tileset PNG filename when ready
      image:      "tileset.png",
    }
  ],
  layers: [
    {
      id:      1,
      name:    "ground",
      type:    "tilelayer",
      visible: true,
      opacity: 1,
      x:       0,
      y:       0,
      width:   MAP_W,
      height:  MAP_H,
      data:    flatten(ground),
    },
    {
      id:      2,
      name:    "objects",
      type:    "tilelayer",
      visible: true,
      opacity: 1,
      x:       0,
      y:       0,
      width:   MAP_W,
      height:  MAP_H,
      data:    flatten(objects),
    },
    {
      id:      3,
      name:    "overlay",
      type:    "tilelayer",
      visible: true,
      opacity: 1,
      x:       0,
      y:       0,
      width:   MAP_W,
      height:  MAP_H,
      data:    flatten(overlay),
    },
  ],
};

const outPath = path.join(__dirname, '..', 'public', 'assets', 'world.json');
fs.writeFileSync(outPath, JSON.stringify(tiledMap, null, 2));
console.log(`Wrote ${outPath}`);
console.log(`Map: ${MAP_W}×${MAP_H} tiles, 3 layers (ground / objects / overlay)`);
console.log(`Tileset: 128×128px, 16×16 tiles, 8 columns`);
console.log(`Remember to place your tileset PNG at: public/assets/tileset.png`);
