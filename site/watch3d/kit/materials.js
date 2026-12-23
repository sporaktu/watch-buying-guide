// Finishes. Steel comes in two kinds that must read as different at a glance:
//   polished - a near-mirror that shows the studio lamps with hard edges
//   brushed  - a satin with a visible grain that still mirrors the room, softly and drawn out across the grain (brushed.js)
// Brushed parts carry UVs in mm / BRUSH_TILE with U running along the grain.
import * as THREE from '../vendor/three.module.js';
import { rng } from './geo.js';
import { BrushedMaterial } from './brushed.js';

// Only the colours of the shared materials below; a watch's own colours (its dial, its print) live in its folder.
export const COLORS = {
  steel: 0xc9cbce,
  rhodium: 0xdfe1e4,
  ink: 0x15171b,
  red: 0xc8201c,
  lume: 0xf1f0df,
};

// The brushing is laid this many times to a BRUSH_TILE across the grain, once along it: a row of scratches is 9 mm / 512 / 2,
// under a hundredth of a millimetre.
const FINER = 2;

function dataTexture(data, size, srgb) {
  const t = new THREE.DataTexture(data, size, size, THREE.RGBAFormat);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.generateMipmaps = true;
  t.minFilter = THREE.LinearMipmapLinearFilter;
  t.magFilter = THREE.LinearFilter;
  if (srgb) t.colorSpace = THREE.SRGBColorSpace;
  t.needsUpdate = true;
  return t;
}

/** Tileable maps of fine scratches running along U: a normal map and a grey "sheen" map.
 *  Scratches laid at random also bunch up into broad dark and light bands, which show from afar, long after the scratches
 *  themselves have become too small to see: steel then looks like wood. So each row is measured against the rows near it
 *  (LEVEL): the scratches stay and the bands go. TONE is how far the sheen strays from its middle grey, one standard
 *  deviation in levels of 255, and SLOPE how steep the scratches are; a material's normalScale then sets their depth. */
const LEVEL = 10, TONE = 10, SLOPE = 0.35;
function brushMaps(size = 512, seed = 7) {
  const r = rng(seed);
  const raw = new Float32Array(size * size), h = new Float32Array(size * size);
  const streaks = size * 70;
  // How a scratch swells and fades along its length, worked out once for each length: there are millions of steps here and
  // every watch waits for them.
  const swells = [];
  const swell = len => swells[len] || (swells[len] = Float64Array.from({ length: len }, (_, k) => Math.sin(Math.PI * k / len)));
  for (let n = 0; n < streaks; n++) {
    const y = (r() * size) | 0, x0 = (r() * size) | 0;
    const len = ((0.12 + r() * r() * 0.88) * size) | 0;
    const a = (r() - 0.5) * (0.4 + r()), w = swell(len), row = y * size;
    for (let k = 0, x = x0; k < len; k++) {
      raw[row + x] += a * w[k];
      if (++x === size) x = 0;
    }
  }
  // the rows near a row, the nearest counting most
  let weights = 0, tone = 0, steep = 0;
  for (let j = -LEVEL; j <= LEVEL; j++) weights += LEVEL + 1 - Math.abs(j);
  for (let y = 0; y < size; y++) for (let j = -LEVEL; j <= LEVEL; j++) {
    const from = ((y + j + size) % size) * size, w = (j ? 0 : 1) - (LEVEL + 1 - Math.abs(j)) / weights;
    for (let x = 0, to = y * size; x < size; x++) h[to + x] += raw[from + x] * w;
  }
  const nrm = new Uint8Array(size * size * 4);
  const col = new Uint8Array(size * size * 4);
  // The rows above and below a row, and the columns beside a column, round the edge of the tile.
  const up = y => ((y + 1) % size) * size, down = y => ((y + size - 1) % size) * size;
  for (let y = 0; y < size; y++) for (let x = 0, at = y * size, a = up(y), b = down(y); x < size; x++) { tone += h[at + x] ** 2; steep += (h[a + x] - h[b + x]) ** 2; }
  tone = TONE / Math.sqrt(tone / h.length); steep = SLOPE / Math.sqrt(steep / h.length);
  for (let y = 0; y < size; y++) {
    const at = y * size, a = up(y), b = down(y);
    for (let x = 0; x < size; x++) {
      const dx = (h[at + (x + 1 === size ? 0 : x + 1)] - h[at + (x ? x - 1 : size - 1)]) * steep / 2;
      const dy = (h[a + x] - h[b + x]) * steep;
      const l = Math.hypot(dx, dy, 1);
      const k = (at + x) * 4;
      nrm[k] = (-dx / l * 0.5 + 0.5) * 255;
      nrm[k + 1] = (-dy / l * 0.5 + 0.5) * 255;
      nrm[k + 2] = (1 / l * 0.5 + 0.5) * 255;
      nrm[k + 3] = 255;
      col[k] = col[k + 1] = col[k + 2] = Math.max(0, Math.min(255, 222 + h[at + x] * tone)); col[k + 3] = 255;
    }
  }
  const maps = { normal: dataTexture(nrm, size, false), color: dataTexture(col, size, true) };
  for (const t of [maps.normal, maps.color]) t.repeat.set(1, FINER);
  return maps;
}

export function makeMaterials(renderer) {
  const maxAniso = renderer.capabilities.getMaxAnisotropy();
  const { normal: brushN, color: brushC } = brushMaps();
  brushN.anisotropy = brushC.anisotropy = maxAniso;

  const M = { maxAniso, brushN, brushC };

  M.polished = new THREE.MeshPhysicalMaterial({ color: COLORS.steel, metalness: 1, roughness: 0.055 });

  // Grain runs along U; the highlight is stretched across it, hence the quarter-turn.
  M.brushed = new BrushedMaterial({
    color: COLORS.steel, metalness: 1, roughness: 0.24,
    anisotropy: 0.56, anisotropyRotation: Math.PI / 2,
    map: brushC, normalMap: brushN, normalScale: new THREE.Vector2(0.28, 0.28),
    userData: { sparkle: { room: 'sharp', strength: 0.8 } },
  });
  // Same finish with vertex-colour shading, for parts that fake occlusion in their grooves.
  M.polishedAO = M.polished.clone(); M.polishedAO.vertexColors = true;
  M.brushedAO = M.brushed.clone(); M.brushedAO.vertexColors = true;

  // Finer satin for the clasp blades and small hardware.
  M.satin = new BrushedMaterial({
    color: COLORS.steel, metalness: 1, roughness: 0.2,
    anisotropy: 0.48, anisotropyRotation: Math.PI / 2,
    map: brushC, normalMap: brushN, normalScale: new THREE.Vector2(0.2, 0.2),
    userData: { sparkle: { room: 'sharp', strength: 0.8 } },
  });

  // Rhodium-plated dial furniture and hands: whiter and cleaner than the case steel.
  M.rhodium = new THREE.MeshPhysicalMaterial({ color: COLORS.rhodium, metalness: 1, roughness: 0.045 });

  M.lume = new THREE.MeshStandardMaterial({ color: COLORS.lume, metalness: 0, roughness: 0.62 });
  M.red = new THREE.MeshPhysicalMaterial({ color: COLORS.red, metalness: 0, roughness: 0.42, clearcoat: 0.3, clearcoatRoughness: 0.3 });
  M.ink = new THREE.MeshStandardMaterial({ color: COLORS.ink, metalness: 0, roughness: 0.5 });
  M.gasket = new THREE.MeshStandardMaterial({ color: 0x08090a, metalness: 0, roughness: 0.8 });
  M.dark = new THREE.MeshStandardMaterial({ color: 0x1a1b1e, metalness: 0.6, roughness: 0.5 });
  // The bezel's inner wall, seen through the edge of the crystal: steel in shadow.
  M.rehaut = new THREE.MeshPhysicalMaterial({ color: 0x8f9499, metalness: 1, roughness: 0.22, envMapIntensity: 0.7 });

  // Sapphire: the dial is drawn crisp underneath and the crystal only adds its reflections on top
  // (additive), with the weak, blue-tinted return of an anti-reflective coating.
  M.crystal = new THREE.MeshPhysicalMaterial({
    color: 0x000000, metalness: 0, roughness: 0.0, ior: 1.77,
    specularIntensity: 0.2, specularColor: new THREE.Color(0.72, 0.84, 1.0),
    envMapIntensity: 1.0,
    transparent: true, blending: THREE.AdditiveBlending, depthWrite: false,
  });
  M.crystalInner = M.crystal.clone();
  M.crystalInner.side = THREE.BackSide;
  M.crystalInner.specularIntensity = 0.09;

  return M;
}

/** Tileable maps for satin titanium: the marks of a fine belt, short, shallow and close together, over the faint tooth
 *  the metal has everywhere. Nothing in them is long or strong enough to read as a streak. */
function titaniumMaps(size = 512, seed = 23) {
  const r = rng(seed), h = new Float32Array(size * size);
  for (let n = 0; n < size * 170; n++) {
    const y = (r() * size) | 0, x0 = (r() * size) | 0, len = 14 + ((r() * r() * 52) | 0), a = (r() - 0.5) * 0.9;
    for (let k = 0; k < len; k++) h[y * size + ((x0 + k) % size)] += a * Math.sin(Math.PI * k / len);
  }
  // a sixth of the variance is an even tooth without direction
  let sum = 0; for (const v of h) sum += v * v;
  const rms = Math.sqrt(sum / h.length);
  for (let i = 0; i < h.length; i++) { h[i] = h[i] / rms * 0.91 + (r() - 0.5) * 1.42; }
  const nrm = new Uint8Array(size * size * 4), col = new Uint8Array(size * size * 4);
  const H = (x, y) => h[((y + size) % size) * size + ((x + size) % size)];
  for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) {
    const dx = (H(x + 1, y) - H(x - 1, y)) * 0.12, dy = (H(x, y + 1) - H(x, y - 1)) * 0.24, l = Math.hypot(dx, dy, 1), k = (y * size + x) * 4;
    nrm[k] = (-dx / l * 0.5 + 0.5) * 255; nrm[k + 1] = (-dy / l * 0.5 + 0.5) * 255; nrm[k + 2] = (1 / l * 0.5 + 0.5) * 255;
    col[k] = col[k + 1] = col[k + 2] = Math.max(0, Math.min(255, 232 + H(x, y) * 8)); nrm[k + 3] = col[k + 3] = 255;
  }
  return { normal: dataTexture(nrm, size, false), color: dataTexture(col, size, true) };
}

/** The even pits of bead blasting, about 0.035 mm across, without direction: a tileable normal map. */
function toothMap(size = 256, seed = 31) {
  const r = rng(seed), h = Float32Array.from({ length: size * size }, () => r() + r() - 1), d = new Uint8Array(size * size * 4);
  const H = (x, y) => h[((y + size) % size) * size + ((x + size) % size)];
  for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) {
    const dx = (H(x + 1, y) - H(x - 1, y)) * 0.3, dy = (H(x, y + 1) - H(x, y - 1)) * 0.3, l = Math.hypot(dx, dy, 1), k = (y * size + x) * 4;
    d[k] = (-dx / l * 0.5 + 0.5) * 255; d[k + 1] = (-dy / l * 0.5 + 0.5) * 255; d[k + 2] = (1 / l * 0.5 + 0.5) * 255; d[k + 3] = 255;
  }
  return dataTexture(d, size, false);
}

/** Satin grade 2 titanium, for watches made of it. Darker and warmer than the steel above, and matt: broad soft highlights
 *  that stay grey, and a grain seen only as a sheen. Call it once in build() and share what it returns:
 *    satin     brushed parts: links, flanks, clasp. Coordinates as for M.brushed: mm / BRUSH_TILE, U along the grain
 *    satinAO   the same with vertex-colour shading
 *    blasted   bead-blasted parts and the grounds of engravings; needs no coordinates
 *    tooth     a normal map of the pits blasting leaves: give a clone of blasted normalMap = tooth, on parts with
 *              coordinates; a normalScale of 0.3 to 0.4 is enough close up
 *  Its textures are made on the call, so other watches pay nothing for them, and are freed with the watch. */
export function makeTitanium(M) {
  const { normal, color } = titaniumMaps(), tooth = toothMap();
  normal.anisotropy = color.anisotropy = tooth.anisotropy = M.maxAniso;
  const satin = new THREE.MeshPhysicalMaterial({
    color: 0x938f89, metalness: 0.82, roughness: 0.48,
    anisotropy: 0.55, anisotropyRotation: Math.PI / 2,
    map: color, normalMap: normal, normalScale: new THREE.Vector2(0.4, 0.4),
  });
  const satinAO = satin.clone(); satinAO.vertexColors = true;
  const blasted = new THREE.MeshStandardMaterial({ color: 0x908c86, metalness: 0.82, roughness: 0.62 });
  return { satin, satinAO, blasted, tooth };
}
