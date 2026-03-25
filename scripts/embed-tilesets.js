/**
 * Reads world.json and inlines all external .tsx tileset references.
 * After running this, world.json has no `source` fields — every tileset
 * is fully embedded, so Phaser can load it without auto-fetching .tsx files.
 *
 * Run after every Tiled save:  node scripts/embed-tilesets.js
 */

const fs   = require('fs');
const path = require('path');

const ASSETS  = path.join(__dirname, '..', 'public', 'assets');
const MAP_SRC = path.join(ASSETS, 'world.json');

// ─── Minimal XML parser for Tiled TSX files ──────────────────────────────────

function parseTSX(xml) {
  const result = {};

  // <tileset name="..." tilewidth="..." tileheight="..." spacing="..." margin="..."
  //          tilecount="..." columns="...">
  const tsMatch = xml.match(/<tileset([^>]*)>/);
  if (!tsMatch) throw new Error('No <tileset> element found');

  const attrs = tsMatch[1];
  const attr  = (name) => {
    const m = attrs.match(new RegExp(`${name}="([^"]+)"`));
    return m ? m[1] : undefined;
  };

  result.name       = attr('name');
  result.tilewidth  = parseInt(attr('tilewidth')  || '16', 10);
  result.tileheight = parseInt(attr('tileheight') || '16', 10);
  result.spacing    = parseInt(attr('spacing')    || '0',  10);
  result.margin     = parseInt(attr('margin')     || '0',  10);
  result.tilecount  = parseInt(attr('tilecount')  || '0',  10);
  result.columns    = parseInt(attr('columns')    || '0',  10);

  // <image source="..." width="..." height="..."/>
  const imgMatch = xml.match(/<image([^>]*)\/>/);
  if (imgMatch) {
    const ia = imgMatch[1];
    const ia_attr = (name) => { const m = ia.match(new RegExp(`${name}="([^"]+)"`)); return m ? m[1] : undefined; };
    result.image       = ia_attr('source');
    result.imagewidth  = parseInt(ia_attr('width')  || '0', 10);
    result.imageheight = parseInt(ia_attr('height') || '0', 10);
  }

  // <tile id="..." ...> blocks → tile properties
  const tiles = [];
  const tileRe = /<tile([^>]*)>([\s\S]*?)<\/tile>/g;
  let tm;
  while ((tm = tileRe.exec(xml)) !== null) {
    const tileAttrs = tm[1];
    const tileBody  = tm[2];
    const idMatch   = tileAttrs.match(/id="([^"]+)"/);
    if (!idMatch) continue;
    const tile = { id: parseInt(idMatch[1], 10) };

    // <properties> block
    const propsMatch = tileBody.match(/<properties>([\s\S]*?)<\/properties>/);
    if (propsMatch) {
      const propRe = /<property([^>]*)\/>/g;
      let pm;
      const props = [];
      while ((pm = propRe.exec(propsMatch[1])) !== null) {
        const pattrs = pm[1];
        const p_attr = (n) => { const m = pattrs.match(new RegExp(`${n}="([^"]+)"`)); return m ? m[1] : undefined; };
        const name_  = p_attr('name');
        const type_  = p_attr('type') || 'string';
        let   value  = p_attr('value') ?? '';
        if (type_ === 'bool')  value = (value === 'true');
        if (type_ === 'int')   value = parseInt(value, 10);
        if (type_ === 'float') value = parseFloat(value);
        props.push({ name: name_, type: type_, value });
      }
      if (props.length) tile.properties = props;
    }

    // objectgroup / animation blocks kept as-is (Phaser doesn't use them)
    tiles.push(tile);
  }

  if (tiles.length) result.tiles = tiles;

  return result;
}

// ─── Main ─────────────────────────────────────────────────────────────────────

const map = JSON.parse(fs.readFileSync(MAP_SRC, 'utf8'));
let changed = 0;

for (let i = 0; i < map.tilesets.length; i++) {
  const ts = map.tilesets[i];
  if (!ts.source) continue;    // already embedded

  const tsxPath = path.join(ASSETS, ts.source);
  if (!fs.existsSync(tsxPath)) {
    console.warn(`SKIP  ${ts.source}  (file not found)`);
    continue;
  }

  const xml  = fs.readFileSync(tsxPath, 'utf8');
  const data = parseTSX(xml);

  // Merge TSX data into the tileset entry, keeping firstgid
  const firstgid = ts.firstgid;
  map.tilesets[i] = { firstgid, ...data };

  console.log(`OK    ${ts.source}  →  name="${data.name}"  image="${data.image}"`);
  changed++;
}

fs.writeFileSync(MAP_SRC, JSON.stringify(map, null, 1));
console.log(`\nEmbedded ${changed} external tileset(s) into world.json`);
