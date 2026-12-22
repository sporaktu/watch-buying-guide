// This watch's own materials. All of it is resin and paint but for the buttons, screws, back and buckle, which are the kit's
// steel, and the hands' cap. Colours are sRGB. -1A1 is black on black: what tells the parts apart is how grey and how glossy each is.
//
// Lume: only the panels of the hour and minute hands glow, and weakly: G-Central quotes Casio that the -1A1 does not have Neobrite,
// and found "some sort of lume" on its hands. No picture of the glow was found; its green is inferred from the panels' colour by day.
import * as THREE from '../../vendor/three.module.js';
import { rng } from '../../kit/geo.js';

export const COL = {
  resin: '#25262c',        // bezel, cover and strap [R: 45 49 61 on Casio's front picture, 55 55 55 on its dark one]
  core: '#2c2d30',         // the carbon-filled case seen round the back
  dial: '#393a42',         // the plate: greyer than the bezel [R]
  trough: '#26272c',       // the ring one step down
  ring: '#2b2c32',         // the notched ring
  block: '#23252d',        // the hour blocks: nearer black, a little glossy [R]
  blockEnd: '#6d6f77',     // the grey plate on the ring at every hour [R]
  dayFace: '#2c2c32',      // the day dial's disc
  dayRing: '#202127',      // the grooved half ring the days are printed on
  print: '#a3a6b2',        // G-SHOCK and CASIO on the dial [R]
  printDim: '#8b8e9a',     // WR 20BAR, DST, HND, MUTE ALM SIG, the days [R]
  hand: '#060708',         // the hands' frames: gloss black
  lume: '#929d94',         // the hands' panels by day [R]
  dayHand: '#7f8d94',      // the day hand's middle facet [R]
  lcd: '#17171c',          // the display's ground: reversed, light on dark [R]
  lcdInk: '#9ba39e',       // its digits [R]
  glow: '#8df0b0',         // the lume at night: inferred
};
/** The light: a white-blue LED behind the display and one under the ring between 4 and 5 [M, CATALOG light picture]. */
export const LED = { ground: '#3468b4', ink: '#c9f0ff', spill: '#a9b8e6' };

/** The fine even grain of moulded resin: a tileable normal map (its tile is TILE mm). */
export const GRAIN_TILE = 5;
function grainMap(size = 512, seed = 21) {
  const r = rng(seed), h = new Float32Array(size * size), H = (x, y) => h[((y + size) % size) * size + ((x + size) % size)];
  for (let n = 0; n < size * size / 7; n++) {
    const cx = r() * size | 0, cy = r() * size | 0, a = r() - 0.5, R = 1.4 + r() * 1.6;
    for (let j = -3; j <= 3; j++) for (let i = -3; i <= 3; i++) { const d = Math.hypot(i, j) / R; if (d < 1) h[((cy + j + size) % size) * size + ((cx + i + size) % size)] += a * (1 - d * d); }
  }
  const px = new Uint8Array(size * size * 4);
  for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) {
    const dx = (H(x + 1, y) - H(x - 1, y)) * 0.5, dy = (H(x, y + 1) - H(x, y - 1)) * 0.5, l = Math.hypot(dx, dy, 1), k = (y * size + x) * 4;
    px[k] = (-dx / l * 0.5 + 0.5) * 255; px[k + 1] = (-dy / l * 0.5 + 0.5) * 255; px[k + 2] = (1 / l * 0.5 + 0.5) * 255; px[k + 3] = 255;
  }
  const t = new THREE.DataTexture(px, size, size, THREE.RGBAFormat);
  t.wrapS = t.wrapT = THREE.RepeatWrapping; t.generateMipmaps = true; t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter; t.needsUpdate = true;
  return t;
}

/** F: the watch's materials, made once a build. The moulded ones (resin, core, dial, block...) carry the grain: give their meshes
 *  uv = mm / GRAIN_TILE. Clone one before giving it a map of its own. */
export function makeFinish(M) {
  const grain = grainMap(); grain.anisotropy = M && M.maxAniso ? M.maxAniso : 8;
  const moulded = (color, roughness, depth, more = {}) => new THREE.MeshPhysicalMaterial({ color, roughness, metalness: 0, normalMap: grain, normalScale: new THREE.Vector2(depth, depth), specularIntensity: 0.9, ...more });
  const paint = (color, roughness = 0.6) => new THREE.MeshStandardMaterial({ color, roughness, metalness: 0 });
  const F = {
    grain,
    resin: moulded(COL.resin, 0.56, 0.5),
    resinSmooth: moulded(COL.resin, 0.42, 0.2),        // the smoother edges, the strap's loop
    core: moulded(COL.core, 0.62, 0.7),
    dial: moulded(COL.dial, 0.5, 0.16),
    trough: moulded(COL.trough, 0.55, 0.3),
    ring: moulded(COL.ring, 0.45, 0.25),
    block: moulded(COL.block, 0.34, 0.25),
    blockEnd: moulded(COL.blockEnd, 0.4, 0.2),
    dayFace: moulded(COL.dayFace, 0.5, 0.16),
    dayRing: moulded(COL.dayRing, 0.36, 0.1),
    print: paint(COL.print), printDim: paint(COL.printDim),
    hand: new THREE.MeshPhysicalMaterial({ color: COL.hand, roughness: 0.2, metalness: 0, clearcoat: 0.6, clearcoatRoughness: 0.12 }),
    lume: paint(COL.lume, 0.7),
    dayHand: new THREE.MeshPhysicalMaterial({ color: COL.dayHand, roughness: 0.34, metalness: 0.65 }),
    white: paint('#d9dede', 0.5),
  };
  F.lume.userData.lume = { color: COL.glow, strength: 0.18 };
  for (const [k, m] of Object.entries(F)) if (m.isMaterial) m.name = `ga2100 ${k}`;
  return F;
}
