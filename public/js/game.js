// ─── Constants ───────────────────────────────────────────────────────────────

const TILE = 16;
const MAP_W = 80;
const MAP_H = 60;
const PLAYER_SPEED = 120;

// ─── Interactable zone entrances ─────────────────────────────────────────────
// Each entry covers one special map object.  The player must overlap
// proximityRect to see the "Press E to enter" prompt, then press E to travel.
// glowTile drives the pulsing colour indicator rendered in the world.
const DOORS = [
  {
    name: 'Forest of Cooking',
    url: '/zone1',
    // special_door tiles at buildings (40-41, 2). Prox = 2 rows below door.
    proximityRect: new Phaser.Geom.Rectangle(38*16,  2*16, 6*16, 4*16),
  },
  {
    name: 'Sunken Ruins',
    url: '/zone2',
    // special_barracade tiles at objects (39-41, 56). Prox = 2 rows above.
    proximityRect: new Phaser.Geom.Rectangle(37*16, 54*16, 6*16, 4*16),
  },
  {
    name: 'Crystal Highlands',
    url: '/zone3',
    // cop_car tiles at structures (74-75, 29-31). Prox = 3 cols to the left.
    proximityRect: new Phaser.Geom.Rectangle(72*16, 28*16, 5*16, 5*16),
  },
  {
    name: 'Ember Reach',
    url: '/zone4',
    // special_bridge tiles at structures (0-2, 28-32). No collision — walkable.
    // Prox covers the bridge + 2 cols east so the player doesn't need to reach x=0.
    proximityRect: new Phaser.Geom.Rectangle(0,     27*16, 5*16, 7*16),
  },
];


// ─── WorldScene ──────────────────────────────────────────────────────────────

class WorldScene extends Phaser.Scene {
  constructor() {
    super({ key: 'WorldScene' });
  }

  preload() {
    this.load.on('loaderror', (file) => {
      console.error('[Preload] Failed to load:', file.type, file.key, file.url);
    });

    this.load.tilemapTiledJSON('map', '/assets/world.json');

    // Load every tileset image keyed by its tileset name (matches world.json
    // after embed-tilesets.js has been run — no external .tsx references remain).
    this.load.image('Tilled_Dirt_v2',            '/assets/Tilled_Dirt_v2.png');
    this.load.image('Basic Grass Biom things 1', '/assets/Basic Grass Biom things 1.png');
    this.load.image('Cliff_Tile',                '/assets/Cliff_Tile.png');
    this.load.image('Grass_Middle',              '/assets/Grass_Middle.png');
    this.load.image('Grass',                     '/assets/Grass.png');
    this.load.image('Interiors_free_16x16',      '/assets/Interiors_free_16x16.png');
    this.load.image('Path_Tile',                 '/assets/Path_Tile.png');
    this.load.image('Room_Builder_free_16x16',   '/assets/Room_Builder_free_16x16.png');
    this.load.image('Water',                     '/assets/Water.png');
    this.load.image('tileset',                   '/assets/tileset.png');
    this.load.image('Water_Tile',                '/assets/Water_Tile.png');
    this.load.image('Water_Middle',              '/assets/Water_Middle.png');
    this.load.spritesheet('CP_V1.0.4', '/assets/CP_V1.0.4.png', { frameWidth: 16, frameHeight: 16 });
    this.load.image('Beach_Tile',                '/assets/Beach_Tile.png');
    this.load.image('Bridge_Wood',               '/assets/Bridge_Wood.png');
    this.load.image('Oak_Tree_Small',            '/assets/Oak_Tree_Small.png');
    // Spritesheet so individual frames can be used for NPC tile-objects
    this.load.spritesheet('Chicken', '/assets/Chicken.png', { frameWidth: 16, frameHeight: 16 });
    // Player spritesheet (96×32, 6 cols × 2 rows, 16×16 each)
    // Row 0: [0,1,2]=walk-down  [3,4,5]=walk-up
    // Row 1: [6,7,8]=walk-right [9,10,11]=walk-left
    this.load.spritesheet('player', '/assets/spire_sheet1.png', { frameWidth: 16, frameHeight: 16 });
  }

  create() {

    // ── Tilemap ──────────────────────────────────────────────────────────────
    const map = this.make.tilemap({ key: 'map' });

    // Build the tilesets array by iterating map.tilesets — the names Phaser
    // parsed from world.json are used directly, so this is always in sync with
    // the JSON regardless of how the tileset was defined (embedded or TSX).
    // The image key must match what was passed to this.load.image() above.
    const nameToImageKey = {
      'Tilled_Dirt_v2':            'Tilled_Dirt_v2',
      'Basic Grass Biom things 1': 'Basic Grass Biom things 1',
      'Cliff_Tile':                'Cliff_Tile',
      'Grass_Middle':              'Grass_Middle',
      'Grass':                     'Grass',
      'Interiors_free_16x16':      'Interiors_free_16x16',
      'Path_Tile':                 'Path_Tile',
      'Room_Builder_free_16x16':   'Room_Builder_free_16x16',
      'Water':                     'Water',
      'tileset':                   'tileset',
      'Water_Tile':                'Water_Tile',
      'Water_Middle':              'Water_Middle',
      'CP_V1.0.4':                 'CP_V1.0.4',
      'Beach_Tile':                'Beach_Tile',
      'Bridge_Wood':               'Bridge_Wood',
      'Oak_Tree_Small':            'Oak_Tree_Small',
      'Chicken':                   'Chicken',
    };

    const tilesets = map.tilesets
      .map(tsd => {
        const imageKey = nameToImageKey[tsd.name];
        if (!imageKey) {
          console.warn('[Create] No image key for tileset name:', JSON.stringify(tsd.name),
            '— add it to nameToImageKey');
          return null;
        }
        const ts = map.addTilesetImage(tsd.name, imageKey);
        if (!ts) {
          console.error('[Create] addTilesetImage failed for:', JSON.stringify(tsd.name),
            'with image key:', JSON.stringify(imageKey),
            '— texture exists?', this.textures.exists(imageKey));
        }
        return ts;
      })
      .filter(Boolean);

    // ── Layers (names must match Tiled layer names exactly) ──────────────────
    const groundLayer     = map.createLayer('ground',     tilesets, 0, 0).setDepth(0);
    const buildingsLayer  = map.createLayer('buildings',  tilesets, 0, 0).setDepth(1);
    const structuresLayer = map.createLayer('structures', tilesets, 0, 0).setDepth(2);
    const objectsLayer    = map.createLayer('objects',    tilesets, 0, 0).setDepth(3);
    const overlayLayer    = map.createLayer('overlay',    tilesets, 0, 0).setDepth(10);

    // ── Collision via tile property ──────────────────────────────────────────
    const collidableLayers = [groundLayer, buildingsLayer, structuresLayer, objectsLayer, overlayLayer];
    collidableLayers.forEach(layer => layer.setCollisionByProperty({ collides: true }));

    // ── Player ───────────────────────────────────────────────────────────────
    this.player = this.physics.add.sprite(640, 480, 'player', 0);
    this.player.setCollideWorldBounds(true);
    this.player.setDepth(5);
    this.player.body.setSize(10, 12);
    this.player.body.setOffset(3, 4);

    collidableLayers.forEach(layer => this.physics.add.collider(this.player, layer));
    this.physics.world.setBounds(0, 0, MAP_W * TILE, MAP_H * TILE);

    // ── Camera ───────────────────────────────────────────────────────────────
    this.cameras.main
      .setZoom(2.5)
      .startFollow(this.player, true, 0.08, 0.08)
      .setBounds(0, 0, MAP_W * TILE, MAP_H * TILE);
    this.cameras.main.roundPixels = true;

    this.createAnimations();
    this.spawnThings(map);
    this.spawnNPCs(map);

    // ── Input ────────────────────────────────────────────────────────────────
    this.cursors = this.input.keyboard.createCursorKeys();
    this.wasd    = this.input.keyboard.addKeys({ up: 'W', down: 'S', left: 'A', right: 'D' });
    this.keyE    = this.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.E);
    this.keyM    = this.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.M);
    this.keyEsc  = this.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.ESC);

    // ── Map overlay wiring ───────────────────────────────────────────────────
    this.isMapOpen   = false;
    this.mapOverlay  = document.getElementById('map-overlay');
    document.getElementById('map-btn').addEventListener('click', () => this.toggleMap());
    document.getElementById('map-close').addEventListener('click', () => this.toggleMap(false));
    // Click backdrop to close
    this.mapOverlay.addEventListener('click', (e) => {
      if (e.target === this.mapOverlay) this.toggleMap(false);
    });

    this.lastDir    = 'down';
    this.navigating = false;
    this.activeDoor = null;
    this.activeNPC  = null;

    this.doorPrompt     = document.getElementById('door-prompt');
    this.doorPromptName = document.getElementById('door-prompt-name');
    this.npcPrompt      = document.getElementById('npc-prompt');
    this.npcPromptName  = document.getElementById('npc-prompt-name');
  }

  toggleMap(open) {
    this.isMapOpen = (open !== undefined) ? open : !this.isMapOpen;
    this.mapOverlay.classList.toggle('visible', this.isMapOpen);
    this.mapOverlay.setAttribute('aria-hidden', String(!this.isMapOpen));
    if (this.isMapOpen) {
      // Stop the player while the map is open
      this.player.body.setVelocity(0, 0);
      this.player.anims.play('idle-' + this.lastDir, true);
    }
  }

  update() {
    // Map toggle — checked before any early-return so M always works
    if (Phaser.Input.Keyboard.JustDown(this.keyM)) this.toggleMap();
    if (this.isMapOpen && Phaser.Input.Keyboard.JustDown(this.keyEsc)) this.toggleMap(false);

    if (this.navigating || this.isMapOpen) return;

    const { cursors, wasd, player } = this;
    const up    = cursors.up.isDown    || wasd.up.isDown;
    const down  = cursors.down.isDown  || wasd.down.isDown;
    const left  = cursors.left.isDown  || wasd.left.isDown;
    const right = cursors.right.isDown || wasd.right.isDown;

    let vx = 0, vy = 0;
    if (left)  vx -= PLAYER_SPEED;
    if (right) vx += PLAYER_SPEED;
    if (up)    vy -= PLAYER_SPEED;
    if (down)  vy += PLAYER_SPEED;

    if (vx !== 0 && vy !== 0) { vx *= 0.7071; vy *= 0.7071; }

    player.body.setVelocity(vx, vy);

    const moving = vx !== 0 || vy !== 0;
    if (moving) {
      if (Math.abs(vx) >= Math.abs(vy)) {
        this.lastDir = vx < 0 ? 'left' : 'right';
      } else {
        this.lastDir = vy < 0 ? 'up' : 'down';
      }
      player.anims.play('walk-' + this.lastDir, true);
    } else {
      player.anims.play('idle-' + this.lastDir, true);
    }

    // ── Door proximity + E-key interaction ───────────────────────────────────
    const bounds = player.getBounds();
    let nearDoor = null;
    for (const door of DOORS) {
      if (Phaser.Geom.Intersects.RectangleToRectangle(bounds, door.proximityRect)) {
        nearDoor = door;
        break;
      }
    }

    if (nearDoor !== this.activeDoor) {
      this.activeDoor = nearDoor;
      if (nearDoor) {
        this.doorPromptName.textContent = nearDoor.name;
        this.doorPrompt.classList.add('visible');
      } else {
        this.doorPrompt.classList.remove('visible');
      }
    }

    // ── NPC proximity (only when not near a door) ─────────────────────────────
    let nearNPC = null;
    if (!nearDoor && this.chickens) {
      for (const npc of this.chickens) {
        if (Phaser.Math.Distance.Between(player.x, player.y, npc.px, npc.py) < 20) {
          nearNPC = npc;
          break;
        }
      }
    }

    if (nearNPC !== this.activeNPC) {
      this.activeNPC = nearNPC;
      if (nearNPC) {
        this.npcPromptName.textContent = nearNPC.npcName;
        this.npcPrompt.classList.add('visible');
      } else {
        this.npcPrompt.classList.remove('visible');
      }
    }

    // ── E key — door takes priority over NPC ─────────────────────────────────
    const eDown = Phaser.Input.Keyboard.JustDown(this.keyE);

    if (nearDoor && eDown) {
      this.navigating = true;
      this.doorPrompt.classList.remove('visible');
      this.cameras.main.fadeOut(600, 0, 0, 0);
      this.cameras.main.once(
        Phaser.Cameras.Scene2D.Events.FADE_OUT_COMPLETE,
        () => { window.location.href = nearDoor.url; }
      );
    } else if (nearNPC && eDown) {
      nearNPC.count++;
      const msg = (nearNPC.count % 5 === 0) ? nearNPC.message2 : nearNPC.message;
      nearNPC.bubble.setText(msg).setVisible(true);

      if (nearNPC.hideTimer) nearNPC.hideTimer.remove();
      nearNPC.hideTimer = this.time.delayedCall(3000, () => {
        nearNPC.bubble.setVisible(false);
        nearNPC.hideTimer = null;
      });
    }
  }

  createAnimations() {
    const defs = [
      { key: 'walk-down',  frames: [0, 1, 2],    frameRate: 16, repeat: -1 },
      { key: 'walk-up',    frames: [3, 4, 5],    frameRate: 16, repeat: -1 },
      { key: 'walk-right', frames: [6, 7, 8],    frameRate: 16, repeat: -1 },
      { key: 'walk-left',  frames: [9, 10, 11],  frameRate: 16, repeat: -1 },
      { key: 'idle-down',  frames: [0],  frameRate: 1, repeat: -1 },
      { key: 'idle-up',    frames: [3],  frameRate: 1, repeat: -1 },
      { key: 'idle-right', frames: [6],  frameRate: 1, repeat: -1 },
      { key: 'idle-left',  frames: [9], frameRate: 1, repeat: -1 },
    ];
    for (const d of defs) {
      if (this.anims.exists(d.key)) continue;
      this.anims.create({
        key: d.key,
        frames: d.frames.map(f => ({ key: 'player', frame: f })),
        frameRate: d.frameRate,
        repeat: d.repeat,
      });
    }
  }

  spawnThings(map) {
    const layer = map.getObjectLayer('things');
    if (!layer) return;

    for (const obj of layer.objects) {
      if (!obj.visible || !obj.gid) continue;

      // Resolve which tileset this gid belongs to
      let ts = null;
      for (let i = map.tilesets.length - 1; i >= 0; i--) {
        if (map.tilesets[i].firstgid <= obj.gid) { ts = map.tilesets[i]; break; }
      }
      if (!ts) continue;

      const frame = obj.gid - ts.firstgid;
      // Tiled tile-objects: x = left edge, y = bottom edge — convert to center
      const px = obj.x + obj.width  / 2;
      const py = obj.y - obj.height / 2;

      this.add.image(px, py, ts.name, frame).setDepth(4);
    }
  }

  spawnNPCs(map) {
    const npcLayer = map.getObjectLayer('npc');
    if (!npcLayer) return;

    const chickenTs       = map.tilesets.find(ts => ts.name === 'Chicken');
    const chickenFirstGid = chickenTs ? chickenTs.firstgid : 6304;

    this.chickens = [];

    for (const obj of npcLayer.objects) {
      if (!obj.visible) continue;

      const frame = obj.gid - chickenFirstGid;
      // Tiled tile-objects: x = left edge, y = bottom edge — convert to center
      const px = obj.x + obj.width  / 2;
      const py = obj.y - obj.height / 2;

      this.add.image(px, py, 'Chicken', frame).setDepth(4);

      // Read Tiled properties
      const props    = obj.properties || [];
      const getProp  = name => (props.find(p => p.name === name) || {}).value ?? '';
      const message  = getProp('message');
      const message2 = getProp('message2');
      const npcName  = getProp('name') || 'NPC';

      if (!message && !message2) continue;

      // Speech bubble — rendered at camera-zoom scale for crisp text, then
      // scaled back down so it occupies the same world-space size.
      // Camera zoom = 2.5, so render at 2.5× and scale object to 1/2.5.
      const ZOOM = 2.5;
      const bubble = this.add.text(px, py - 10, '', {
        fontFamily: "'Space Grotesk', Arial, sans-serif",
        fontSize: `${6 * ZOOM}px`,
        color: '#07070e',
        backgroundColor: '#f1f5f9',
        padding: { x: 3 * ZOOM, y: 2 * ZOOM },
      }).setOrigin(0.5, 1).setScale(1 / ZOOM).setDepth(20).setVisible(false);

      this.chickens.push({ px, py, npcName, message, message2, count: 0, bubble, hideTimer: null });
    }
  }
}

// ─── Phaser Config ───────────────────────────────────────────────────────────

const config = {
  type: Phaser.AUTO,
  parent: 'game-container',
  transparent: true,
  pixelArt: true,
  physics: {
    default: 'arcade',
    arcade: { gravity: { y: 0 }, debug: false },
  },
  scale: {
    mode: Phaser.Scale.RESIZE,
    autoCenter: Phaser.Scale.CENTER_BOTH,
  },
  scene: WorldScene,
};

window.addEventListener('load', () => new Phaser.Game(config));
