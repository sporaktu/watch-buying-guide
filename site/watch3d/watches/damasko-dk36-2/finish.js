// The DK36/2's own finishes, beside the kit's materials (M). All its steel is bead-blasted ("bead-blasted", Damasko's
// words for links and clasp; "matte" for the case), a finish the kit has only for titanium: an even frost with no
// direction that mirrors the room as wide soft bands. The flanks show faint upright lines under the frost (F.flank).
// Parts carry coordinates in mm / BRUSH_TILE as for M.brushed; on F.flank, U runs along the lines.
import * as THREE from '../../vendor/three.module.js';
import { rng } from '../../kit/geo.js';

// Colours as sRGB hex; where each was read is in research/watch3d/damasko-dk36-2.md.
export const COL = {
  steel: 0xc4c4c6,      // neutral grey, as in every picture of the maker's
  dial: '#161617',      // matt black, (22, 22, 22) to (28, 28, 28) on the front picture
  scale: '#1b1b1c',     // the sunken scale ring, a touch lighter there
  print: '#e9ebec',     // white print
  lume: 0xeff2f0,       // the raised blocks and numerals by day: white
  glow: '#35e29c',      // their glow: blue-green, (86, 194, 155) on the brochure's night photograph; stronger here, as the halo pales it
  disc: '#1a1a1b',      // day and date discs
};

/** Tileable normal map of a frost of pits, with upright lines (along U) mixed in by `lines`, 0 to 1. */
function frostMap(seed, lines, size = 512) {
  const r = rng(seed), h = new Float32Array(size * size), pit = new Float32Array(size * size), d = new Uint8Array(size * size * 4);
  for (let i = 0; i < pit.length; i++) pit[i] = r() + r() - 1;
  const P = (x, y) => pit[((y + size) % size) * size + ((x + size) % size)];
  // each pit is a little wider than one texel (9 mm / 512)
  for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) h[y * size + x] = P(x, y) * 0.5 + (P(x + 1, y) + P(x - 1, y) + P(x, y + 1) + P(x, y - 1)) * 0.22;
  if (lines) for (let n = 0; n < size * 40; n++) {
    const y = (r() * size) | 0, x0 = (r() * size) | 0, len = size * (0.15 + 0.6 * r()) | 0, a = (r() - 0.5) * 0.5 * lines;
    for (let k = 0; k < len; k++) h[y * size + ((x0 + k) % size)] += a * Math.sin(Math.PI * k / len);
  }
  const H = (x, y) => h[((y + size) % size) * size + ((x + size) % size)];
  for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) {
    const dx = (H(x + 1, y) - H(x - 1, y)) * 0.4, dy = (H(x, y + 1) - H(x, y - 1)) * 0.4, l = Math.hypot(dx, dy, 1), k = (y * size + x) * 4;
    d[k] = (-dx / l * 0.5 + 0.5) * 255; d[k + 1] = (-dy / l * 0.5 + 0.5) * 255; d[k + 2] = (1 / l * 0.5 + 0.5) * 255; d[k + 3] = 255;
  }
  const t = new THREE.DataTexture(d, size, size, THREE.RGBAFormat);
  t.wrapS = t.wrapT = THREE.RepeatWrapping; t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter; t.generateMipmaps = true; t.needsUpdate = true;
  return t;
}

/** A smooth face that mirrors a dark corner still picks up the room around it: at least `share` of the light that reaches it
 *  from all sides. It follows the room, so it fades with it at night. */
export function leastLight(m, share) {
  m.onBeforeCompile = (sh) => { sh.fragmentShader = sh.fragmentShader.replace('#include <lights_fragment_end>', `#include <lights_fragment_end>
      #if defined( USE_ENVMAP ) && defined( RE_IndirectDiffuse )
        { vec3 least = ${share.toFixed(3)} * RECIPROCAL_PI * iblIrradiance * diffuseColor.rgb; reflectedLight.indirectSpecular = sqrt(reflectedLight.indirectSpecular * reflectedLight.indirectSpecular + least * least); }
      #endif`); };
  m.customProgramCacheKey = () => `dk36-2-least-${share}`;
  return m;
}

export function makeFinish(M) {
  const F = {}, frost = frostMap(362, 0), lined = frostMap(36, 1);
  frost.anisotropy = lined.anisotropy = M.maxAniso;
  frost.repeat.set(3, 3); lined.repeat.set(2, 2);      // pits of about 0.02 mm: at 30 mm the steel is an even frost, not leather
  // Blasted steel. blastAO: the same with vertex-colour shading, for links and anything that lies in a groove.
  F.blast = new THREE.MeshPhysicalMaterial({ name: 'blasted steel', color: COL.steel, metalness: 1, roughness: 0.5, normalMap: frost, normalScale: new THREE.Vector2(0.62, 0.62) });
  F.blastAO = F.blast.clone(); F.blastAO.vertexColors = true;
  F.flank = F.blast.clone(); F.flank.name = 'blasted steel, lined'; F.flank.normalMap = lined; F.flank.normalScale = new THREE.Vector2(0.26, 0.26);
  // a surface without coordinates of its own, or too small for the pits to show
  F.plain = F.blast.clone(); F.plain.normalMap = null;
  // the same steel where it lies deep and sees little of the room: floors of engravings and slots
  F.shade = F.plain.clone(); F.shade.color.set(0x77777a); F.shade.roughness = 0.5;
  // grade 5 titanium: the bracelet's screws and sockets, turned, a little warmer and brighter at the edge
  F.screw = new THREE.MeshPhysicalMaterial({ name: 'titanium screw', color: 0xb9b5b0, metalness: 1, roughness: 0.24 });
  F.deep = new THREE.MeshStandardMaterial({ name: 'deep shadow', color: 0x040404, metalness: 0, roughness: 0.9 });
  F.seam = new THREE.MeshStandardMaterial({ name: 'seam', color: 0x131314, metalness: 0.3, roughness: 0.7 });
  // hands: "polished silver"
  F.hand = new THREE.MeshPhysicalMaterial({ name: 'polished hands', color: 0xdcdde0, metalness: 1, roughness: 0.1 });
  leastLight(F.hand, 0.2);
  F.lume = new THREE.MeshStandardMaterial({ name: 'lume', color: COL.lume, metalness: 0, roughness: 0.6 });
  F.lume.userData.lume = { color: COL.glow, strength: 0.27 };   // at 0.5 the middle of a block clips to cyan
  F.print = new THREE.MeshStandardMaterial({ name: 'print', color: COL.print, metalness: 0, roughness: 0.6 });
  // Sapphire coated on both sides: the room is blurred a little and never adds more than `most` (1 is white).
  const coated = (kit, name, most) => {
    const m = kit.clone(); m.name = name; m.roughness = 0.14;
    m.onBeforeCompile = (sh) => { sh.fragmentShader = sh.fragmentShader.replace('#include <lights_fragment_end>', `#include <lights_fragment_end>
      reflectedLight.indirectSpecular /= 1.0 + dot(reflectedLight.indirectSpecular, vec3(0.2126, 0.7152, 0.0722)) / ${most.toFixed(4)};
      // a lamp's own mirror image: a faint sheen, never a white spot over the lume
      reflectedLight.directSpecular *= 0.04 / (1.0 + dot(reflectedLight.directSpecular, vec3(0.2126, 0.7152, 0.0722)) * 0.04 / 0.018);`); };
    m.customProgramCacheKey = () => `dk36-2-glass-${most}`;
    return m;
  };
  F.glass = coated(M.crystal, 'coated sapphire', 0.016); F.glassInner = coated(M.crystalInner, 'coated sapphire, inside', 0.007);
  return F;
}
