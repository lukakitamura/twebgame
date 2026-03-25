// Renders the same tileset as generateTilesetTexture() and saves it as a PNG.
// Run: node scripts/export-tileset.js
// Output: public/assets/tileset.png

const { createCanvas } = require('canvas');
const path = require('path');
const fs   = require('fs');

const canvas = createCanvas(128, 128);
const ctx    = canvas.getContext('2d');

// Helper: convert Phaser-style 0xRRGGBB integer to CSS hex string
function hex(n) {
  return '#' + n.toString(16).padStart(6, '0');
}

// Wrapper that mirrors Phaser Graphics API used in generateTilesetTexture()
const gfx = {
  _fill: '#000000',
  fillStyle(color) { this._fill = hex(color); },
  fillRect(x, y, w, h) {
    ctx.fillStyle = this._fill;
    ctx.fillRect(x, y, w, h);
  },
};

// ─── Tile drawing functions (verbatim port of generateTilesetTexture) ─────────

const tiles = [
  // 0: Grass
  (px, py) => {
    gfx.fillStyle(0x2d6a2d); gfx.fillRect(px, py, 16, 16);
    gfx.fillStyle(0x3a8a3a);
    [[2,2],[5,7],[8,3],[11,9],[3,12],[7,5],[13,11],[1,8],[14,4],[9,14]].forEach(([dx,dy]) => gfx.fillRect(px+dx, py+dy, 2, 1));
  },
  // 1: Grass variant
  (px, py) => {
    gfx.fillStyle(0x256325); gfx.fillRect(px, py, 16, 16);
    gfx.fillStyle(0x1e521e);
    [[1,1,4,3],[6,5,4,3],[10,8,4,3],[2,11,5,3]].forEach(([x,y,w,h]) => gfx.fillRect(px+x, py+y, w, h));
  },
  // 2: Dirt/path
  (px, py) => {
    gfx.fillStyle(0x8b6914); gfx.fillRect(px, py, 16, 16);
    gfx.fillStyle(0xa07820);
    [[3,3],[7,1],[11,5],[1,9],[5,13],[9,7],[13,11],[2,6],[14,2],[6,10]].forEach(([dx,dy]) => gfx.fillRect(px+dx, py+dy, 2, 2));
  },
  // 3: Water
  (px, py) => {
    gfx.fillStyle(0x1a5276); gfx.fillRect(px, py, 16, 16);
    gfx.fillStyle(0x2980b9);
    gfx.fillRect(px, py+4, 16, 1);
    gfx.fillRect(px, py+10, 16, 1);
    gfx.fillStyle(0x1a5276);
    [[2,4],[6,4],[10,4],[4,10],[8,10],[12,10]].forEach(([dx,dy]) => gfx.fillRect(px+dx, py+dy, 2, 1));
  },
  // 4: Forest floor
  (px, py) => {
    gfx.fillStyle(0x1a3a1a); gfx.fillRect(px, py, 16, 16);
    gfx.fillStyle(0x2a5a2a);
    [[1,2],[4,6],[8,1],[12,5],[2,10],[7,13],[11,9],[5,14],[14,3],[9,7]].forEach(([dx,dy]) => gfx.fillRect(px+dx, py+dy, 2, 2));
  },
  // 5: Volcanic ground
  (px, py) => {
    gfx.fillStyle(0x1a0a00); gfx.fillRect(px, py, 16, 16);
    gfx.fillStyle(0x7c1a00);
    [[2,3],[5,8],[9,2],[12,11],[1,14],[7,6],[13,4],[4,12]].forEach(([dx,dy]) => gfx.fillRect(px+dx, py+dy, 2, 2));
    gfx.fillStyle(0xff6600);
    [[3,4],[10,3],[6,9],[14,12]].forEach(([dx,dy]) => gfx.fillRect(px+dx, py+dy, 1, 1));
  },
  // 6: Crystal floor
  (px, py) => {
    gfx.fillStyle(0xc8b4e8); gfx.fillRect(px, py, 16, 16);
    gfx.fillStyle(0xeeddff);
    [[1,1],[4,5],[8,2],[12,7],[2,11],[7,14],[11,4],[5,9],[14,1],[9,12]].forEach(([dx,dy]) => gfx.fillRect(px+dx, py+dy, 2, 2));
    gfx.fillStyle(0x9b7fc8);
    [[3,3],[9,8],[13,12],[6,6]].forEach(([dx,dy]) => gfx.fillRect(px+dx, py+dy, 2, 2));
  },
  // 7: Ruins stone
  (px, py) => {
    gfx.fillStyle(0x3a3a3a); gfx.fillRect(px, py, 16, 16);
    gfx.fillStyle(0x2a2a2a);
    gfx.fillRect(px, py+5, 16, 1);
    gfx.fillRect(px, py+11, 16, 1);
    gfx.fillRect(px+4, py, 1, 5);
    gfx.fillRect(px+10, py, 1, 5);
    gfx.fillRect(px+7, py+6, 1, 5);
    gfx.fillRect(px+13, py+6, 1, 5);
  },
  // 8: Sand/transition
  (px, py) => {
    gfx.fillStyle(0xb5a642); gfx.fillRect(px, py, 16, 16);
    gfx.fillStyle(0xc8b855);
    [[2,2],[6,5],[10,1],[3,9],[8,13],[13,7],[1,13],[11,10]].forEach(([dx,dy]) => gfx.fillRect(px+dx, py+dy, 2, 1));
  },
  // 9: Tree trunk (collision)
  (px, py) => {
    gfx.fillStyle(0x0d2b0d); gfx.fillRect(px, py, 16, 16);
    gfx.fillStyle(0x5c3a1e);
    gfx.fillRect(px+6, py, 4, 16);
    gfx.fillStyle(0x7a4e2a);
    gfx.fillRect(px+7, py+2, 2, 12);
  },
  // 10: Rock (collision)
  (px, py) => {
    gfx.fillStyle(0x5a5a5a); gfx.fillRect(px, py, 16, 16);
    gfx.fillStyle(0x8a8a8a);
    gfx.fillRect(px+2, py+2, 12, 5);
    gfx.fillStyle(0x2a2a2a);
    gfx.fillRect(px+2, py+11, 12, 3);
  },
  // 11: Flower patch (no collision)
  (px, py) => {
    gfx.fillStyle(0x2d6a2d); gfx.fillRect(px, py, 16, 16);
    [[2,3,0xffd700],[6,8,0xff69b4],[10,5,0xffffff],[3,12,0xffd700],[13,10,0xff69b4],[8,2,0xffffff]].forEach(([dx,dy,c]) => {
      gfx.fillStyle(c); gfx.fillRect(px+dx, py+dy, 2, 2);
    });
  },
  // 12: Ruins pillar (collision)
  (px, py) => {
    gfx.fillStyle(0x4a4040); gfx.fillRect(px, py, 16, 16);
    gfx.fillStyle(0x6a6060);
    gfx.fillRect(px+4, py, 8, 16);
    gfx.fillStyle(0x2a1a1a);
    gfx.fillRect(px+7, py+3, 2, 10);
  },
  // 13: Crystal shard (collision)
  (px, py) => {
    gfx.fillStyle(0x9b7fcb); gfx.fillRect(px, py, 16, 16);
    gfx.fillStyle(0xeeddff);
    [[1,1,4,8],[8,3,3,6],[3,11,5,3]].forEach(([x,y,w,h]) => gfx.fillRect(px+x, py+y, w, h));
    gfx.fillStyle(0x6a4a9b);
    gfx.fillRect(px+6, py, 2, 16);
  },
  // 14: Ember rock (collision)
  (px, py) => {
    gfx.fillStyle(0x2a0a00); gfx.fillRect(px, py, 16, 16);
    gfx.fillStyle(0xcc3300);
    gfx.fillRect(px+3, py+2, 1, 12);
    gfx.fillRect(px+8, py+5, 1, 8);
    gfx.fillRect(px+12, py+3, 1, 9);
    gfx.fillRect(px+2, py+7, 12, 1);
    gfx.fillStyle(0xff6600);
    [[3,2],[8,5],[12,3],[2,8],[11,10]].forEach(([dx,dy]) => gfx.fillRect(px+dx, py+dy, 1, 1));
  },
  // 15: Tree crown (no collision, overlay)
  (px, py) => {
    gfx.fillStyle(0x1a4a1a); gfx.fillRect(px, py, 16, 16);
    gfx.fillStyle(0x2a6a2a);
    gfx.fillRect(px+2, py+2, 12, 12);
    gfx.fillStyle(0x3a8a3a);
    [[3,3,5,3],[9,6,4,3],[3,10,4,3]].forEach(([x,y,w,h]) => gfx.fillRect(px+x, py+y, w, h));
  },
];

// ─── Render each tile at its grid position ────────────────────────────────────
tiles.forEach((drawFn, i) => {
  const px = (i % 8) * 16;
  const py = Math.floor(i / 8) * 16;
  drawFn(px, py);
});

// ─── Save PNG ─────────────────────────────────────────────────────────────────
const outPath = path.join(__dirname, '..', 'public', 'assets', 'tileset.png');
const buffer  = canvas.toBuffer('image/png');
fs.writeFileSync(outPath, buffer);
console.log(`Wrote ${outPath}  (${buffer.length} bytes)`);
console.log('Tile layout (GID = index + 1):');
const names = [
  'Grass','Grass variant','Dirt/path','Water','Forest floor','Volcanic','Crystal','Ruins stone',
  'Sand','Tree trunk','Rock','Flower patch','Ruins pillar','Crystal shard','Ember rock','Tree crown',
];
names.forEach((n, i) => {
  const col = i % 8, row = Math.floor(i / 8);
  console.log(`  GID ${String(i+1).padStart(2)}: [${row},${col}]  ${n}`);
});
