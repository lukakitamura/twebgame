# twebgame

A personal web portal styled as a top-down RPG. Log in, walk around a pixel-art world, and enter zones that hold your own photos, memories, and places.

Built with Node.js, Express, and Phaser 3. No database — everything is driven by JSON files you fill in yourself.

---

## What it looks like

- **Login screen** — password-protected entry
- **World map** — a top-down Phaser 3 game you walk around with WASD. Four doors lead to four zones
- **Zone 1 (North)** — horizontal photo timeline, scrollable with arrow keys or trackpad
- **Zones 2–4** — placeholder pages, ready for whatever you want to build
- **Map overlay** — press `M` to open a Leaflet map pinned with your own locations

---

## Getting started

### 1. Clone and install

```bash
git clone https://github.com/your-username/twebgame.git
cd twebgame
npm install
```

### 2. Set up credentials

Copy the example env file and fill in your own values:

```bash
cp .env.example .env
```

Edit `.env`:

```
AUTH_USERNAME=yourname
AUTH_PASSWORD=yourpassword
SESSION_SECRET=paste_a_long_random_string_here
NODE_ENV=development
```

To generate a secure session secret:
```bash
openssl rand -hex 32
```

### 3. Add your data

Copy the example files and fill them in:

```bash
cp public/data/timeline.json.example public/data/timeline.json
cp public/data/locations.json.example public/data/locations.json
```

- **`public/data/timeline.json`** — your photo timeline entries for Zone 1
- **`public/data/locations.json`** — map pins for the Leaflet overlay

### 4. Add your images

Put photos in these folders (create them if they don't exist):

```
public/assets/images/for_timeline/   ← timeline photos
public/assets/images/for_map/        ← map popup photos
```

Reference them in your JSON as `/assets/images/for_timeline/yourphoto.jpg`.
Leave the `image` field empty (`""`) to show a grey placeholder instead.

### 5. Run

```bash
npm start          # production
npm run dev        # auto-restart on file changes (nodemon)
```

Open `http://localhost:3000`.

---

## How the system works

```
twebgame/
├── server.js                   — Express server, auth, all routes
├── .env                        — your credentials (never committed)
├── views/
│   ├── login.html              — login screen
│   ├── landing.html            — Phaser world map
│   ├── zone1.html              — photo timeline
│   └── zone2–4.html            — placeholder zones
├── public/
│   ├── js/
│   │   ├── game.js             — Phaser scene: player, NPCs, doors, map toggle
│   │   ├── map.js              — Leaflet map, lazy-initialised on first open
│   │   ├── timeline.js         — fetches timeline.json and renders the timeline
│   │   └── login.js            — login form behaviour and transitions
│   ├── css/
│   │   ├── landing.css         — world + map overlay styles
│   │   ├── zone1.css           — timeline styles
│   │   ├── login.css           — login screen styles
│   │   └── site.css            — shared styles (zones 2–4)
│   ├── assets/                 — tilesets, spritesheets, world.json
│   └── data/                   — your JSON files (not committed)
```

### Authentication

Single-user, session-based. Username and password live in `.env`. The session is regenerated on login to prevent session fixation. Login attempts are rate-limited to 20 per 15 minutes per IP.

### The world map (Phaser)

`game.js` loads `world.json` (a Tiled map) and its tilesets. The player sprite is `spire_sheet1.png` — a 96×32 spritesheet with 6 columns and 2 rows of 16×16 frames:

```
Row 0:  [walk-down ×3]  [walk-up ×3]
Row 1:  [walk-right ×3] [walk-left ×3]
```

To swap the player sprite, replace `public/assets/spire_sheet1.png` with your own sheet in the same layout, or update the `load.spritesheet` call and `createAnimations()` in `game.js`.

The four zone doors are defined in `DOORS` at the top of `game.js`. Each has a `proximityRect` (the area that triggers the "Press E to enter" prompt) and a `url` to navigate to.

### Zone 1 — photo timeline

`timeline.js` fetches `/data/timeline.json` at page load and renders a horizontally scrollable strip. Items are displayed in array order — you control the sequence by reordering entries in the JSON. Scroll with the trackpad, mouse wheel, or arrow keys.

### Map overlay

`map.js` fetches `/data/locations.json` and plots each entry as a marker on a Leaflet map. Clicking a marker shows a popup with the name, optional photo, and description. The map initialises lazily — tiles only load the first time you open it.

---

## Customising zones 2–4

Zones 2–4 (`/zone2`, `/zone3`, `/zone4`) are currently placeholder pages. To build them out, edit the corresponding files in `views/` and add a stylesheet in `public/css/`. The routes are already protected by `requireAuth` in `server.js`.

---

## Security notes

- `.env` is gitignored — never commit it
- `public/data/` is gitignored — your personal JSON stays local
- `public/assets/images/` is gitignored — your photos stay local
- Session cookies are `httpOnly` and `sameSite: lax`; set `NODE_ENV=production` for `secure: true` over HTTPS
