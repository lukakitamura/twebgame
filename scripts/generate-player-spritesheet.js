// Generates public/assets/player.png — 128×16 spritesheet, 8 frames of 16×16.
// Colors sampled from reference sprite (16x16_All_Animations-Sheet.png).
//
// Frame order (matches game.js animations):
//   0: down-A   1: down-B   2: left-A   3: left-B
//   4: right-A  5: right-B  6: up-A     7: up-B
//
// Run: node scripts/generate-player-spritesheet.js

const { createCanvas } = require('canvas');
const fs   = require('fs');
const path = require('path');

// ── Palette ────────────────────────────────────────────────────────────────────
// Key → hex color.  '.' = transparent (skip drawing).
const PAL = {
  '.': null,
  'o': '#040303',   // outline / hair
  's': '#ffe5bb',   // skin
  'e': '#5b5555',   // eyes
  'l': '#d19da7',   // lips
  't': '#56a2ff',   // shirt blue
  'i': '#99c7ff',   // shirt highlight
  'd': '#413e3c',   // belt / shirt shadow
  'p': '#1a3a6e',   // pants
  'k': '#5a4641',   // shoes
};

// ── Frame pixel grids (16 rows × 16 cols) ─────────────────────────────────────
// Each string must be exactly 16 characters.

// Shared head rows (down-facing)
const HD = [         //  0123456789ABCDEF
  '................', // row 0
  '....oooooooo....', // row 1  hair top
  '...oossssssoo...', // row 2  hair sides + face
  '...osssssssso...', // row 3  face
  '...osesssseso...', // row 4  eyes at cols 5,9
  '...osssssssso...', // row 5  face
  '...ossslssso....', // row 6  lips at col 6 (FIXED: 16 chars)
  '....osssssso....', // row 7  chin
];

// Shared body rows (facing camera or away)
const BD = [
  '..ottttttttto...', // row 8  shoulders
  '.otttttttttttto.', // row 9  shirt + arm start
  '.stttitttttttts.', // row 10 highlight + arms (skin at edges)
  '.stttttttttttts.', // row 11 arms
  '..odddddddddo...', // row 12 belt
  '...opppppppo....', // row 13 pants top  (FIXED: 16 chars)
];

// Shared head rows (up-facing — see back of head)
const HU = [
  '................', // row 0
  '....oooooooo....', // row 1  hair top
  '...oooooooooo...', // row 2  hair
  '...oooooooooo...', // row 3  hair
  '...oooooooooo...', // row 4  hair
  '...oooooooooo...', // row 5  hair
  '...ossssssso....', // row 6  neck/collar (FIXED: 16 chars)
  '....ossssso.....', // row 7  neck
];

// Left-facing head rows (profile; eye/lips on left side)
const HL = [
  '................', // row 0
  '....oooooooo....', // row 1
  '...oossssssoo...', // row 2
  '...osssssssso...', // row 3
  '...oesssssso....', // row 4  eye col 4 (FIXED: 16 chars)
  '...osssssssso...', // row 5
  '...oslsssssso...', // row 6  lips col 4 (FIXED: 16 chars)
  '....osssssso....', // row 7
];

// Right-facing head rows (profile; eye/lips on right side)
const HR = [
  '................', // row 0
  '....oooooooo....', // row 1
  '...oossssssoo...', // row 2
  '...osssssssso...', // row 3
  '...osssssseso...', // row 4  eye col 10 (FIXED: 16 chars)
  '...osssssssso...', // row 5
  '...ossssslso....', // row 6  lips col 9 (FIXED: 16 chars)
  '....osssssso....', // row 7
];

// Leg rows per phase.  Phase 0 = left leg forward, phase 1 = right leg forward.
const LEGS = {
  downA: [
    '...oppo..oppo...', // row 14  both legs
    '...oko..........', // row 15  left shoe (forward)
  ],
  downB: [
    '...oppo..oppo...', // row 14
    '.........oko....', // row 15  right shoe (forward) (FIXED: 16 chars)
  ],
  sideA: [              // left/right facing, A phase (back leg left, forward right)
    '..oppo...oppo...', // row 14  legs (FIXED: 16 chars)
    '..oko...........', // row 15  left shoe forward
  ],
  sideB: [              // left/right facing, B phase
    '..oppo...oppo...', // row 14 (FIXED: 16 chars)
    '.........oko....', // row 15  right shoe forward (FIXED: 16 chars)
  ],
  upA: [
    '...oppo..oppo...', // row 14
    '...oko..........', // row 15  left shoe
  ],
  upB: [
    '...oppo..oppo...', // row 14
    '.........oko....', // row 15  right shoe (FIXED: 16 chars)
  ],
};

const FRAMES = [
  [...HD, ...BD, ...LEGS.downA],   // 0: down-A
  [...HD, ...BD, ...LEGS.downB],   // 1: down-B
  [...HL, ...BD, ...LEGS.sideA],   // 2: left-A
  [...HL, ...BD, ...LEGS.sideB],   // 3: left-B
  [...HR, ...BD, ...LEGS.sideA],   // 4: right-A
  [...HR, ...BD, ...LEGS.sideB],   // 5: right-B
  [...HU, ...BD, ...LEGS.upA],     // 6: up-A
  [...HU, ...BD, ...LEGS.upB],     // 7: up-B
];

// ── Render ─────────────────────────────────────────────────────────────────────
const canvas = createCanvas(128, 16);
const ctx    = canvas.getContext('2d');

// Transparent background
ctx.clearRect(0, 0, 128, 16);

FRAMES.forEach((grid, fi) => {
  if (grid.length !== 16) {
    throw new Error(`Frame ${fi} has ${grid.length} rows (expected 16)`);
  }
  grid.forEach((row, y) => {
    if (row.length !== 16) {
      throw new Error(`Frame ${fi} row ${y} has ${row.length} chars (expected 16): "${row}"`);
    }
    for (let x = 0; x < 16; x++) {
      const ch = row[x];
      const color = PAL[ch];
      if (color === undefined) throw new Error(`Unknown palette char '${ch}' at frame ${fi} [${y},${x}]`);
      if (color === null) continue; // transparent
      ctx.fillStyle = color;
      ctx.fillRect(fi * 16 + x, y, 1, 1);
    }
  });
});

// ── Save ───────────────────────────────────────────────────────────────────────
const outPath = path.join(__dirname, '..', 'public', 'assets', 'player.png');
fs.writeFileSync(outPath, canvas.toBuffer('image/png'));
console.log(`Wrote ${outPath}  (128×16, 8 frames)`);
console.log('Frame layout:');
['down-A','down-B','left-A','left-B','right-A','right-B','up-A','up-B']
  .forEach((n, i) => console.log(`  ${i}: ${n}`));
