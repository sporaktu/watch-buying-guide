// The Sinn 556's own finishes, beside the kit's steels (M): its black dials, gloss and matte, the white of print and markers,
// the matt black of its hands, and its satin steel, which covers all of case and bracelet: finer and quieter lines than
// the kit's M.brushed, so that the lamps show in it as wide soft bands. Coordinates as for M.brushed.
// A part that needs a map of its own clones the material here and adds the map.
import * as THREE from '../../vendor/three.module.js';
import { rng } from '../../kit/geo.js';

// Colours as sRGB hex; where each was read is in research/watch3d/sinn-556-i.md.
export const COL = {
  gloss: '#050506',     // the 556 I's black lacquer
  matte: '#28292a',     // the 556 A's matte black, never quite black: 23 to 30 of 255 on photographs, 43 on Sinn's drawing
  print: '#eef1f1',     // white print: the script, the minute marks, the lines of text
  lume: 0xf0f4f2,       // the hour markers and hands by day: white, a breath of green in it
  glow: '#1fd88f',      // their glow: green, (7, 208, 139) on the press picture of the lit dial, (50, 158, 120) on Sinn's own
  red: 0xa50a24,        // the 556 A RS's seconds hand: (192, 12, 48) on Sinn's picture
  black: 0x0c0c0d,      // the hands' middles: matt black
};

/** Tileable maps of a fine satin: many faint lines along U, long ones over short ones. Returns a normal map and a grey map. */
function satinMaps(size = 512, seed = 556) {
  const r = rng(seed), h = new Float32Array(size * size);
  for (let n = 0; n < size * 120; n++) {
    const y = (r() * size) | 0, x0 = (r() * size) | 0, long = r() < 0.3, len = long ? size * (0.3 + 0.6 * r()) | 0 : 20 + 70 * r() | 0, a = (r() - 0.5) * (long ? 0.7 : 1);
    for (let k = 0; k < len; k++) h[y * size + ((x0 + k) % size)] += a * Math.sin(Math.PI * k / len);
  }
  let sum = 0; for (const v of h) sum += v * v;
  const rms = Math.sqrt(sum / h.length), nrm = new Uint8Array(size * size * 4), col = new Uint8Array(size * size * 4);
  const H = (x, y) => h[((y + size) % size) * size + ((x + size) % size)] / rms;
  for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) {
    const dx = (H(x + 1, y) - H(x - 1, y)) * 0.1, dy = (H(x, y + 1) - H(x, y - 1)) * 0.2, l = Math.hypot(dx, dy, 1), k = (y * size + x) * 4;
    nrm[k] = (-dx / l * 0.5 + 0.5) * 255; nrm[k + 1] = (-dy / l * 0.5 + 0.5) * 255; nrm[k + 2] = (1 / l * 0.5 + 0.5) * 255;
    col[k] = col[k + 1] = col[k + 2] = Math.max(0, Math.min(255, 233 + H(x, y) * 9)); nrm[k + 3] = col[k + 3] = 255;
  }
  const tex = (d, srgb) => {
    const t = new THREE.DataTexture(d, size, size, THREE.RGBAFormat);
    t.wrapS = t.wrapT = THREE.RepeatWrapping; t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter; t.generateMipmaps = true;
    if (srgb) t.colorSpace = THREE.SRGBColorSpace; t.needsUpdate = true; return t;
  };
  return { normal: tex(nrm, false), color: tex(col, true) };
}

/**
 * Coated sapphire. The kit's glass mirrors the studio's softbox sharply and at full strength, so a tipped dial went grey
 * behind a panel with a jagged edge. Sinn coats this crystal on both sides: the room is blurred a little here and never
 * adds more than `most` (as light, 1 is white), and the lamps' own glint is left to the dial's lacquer.
 */
function coated(kit, name, most) {
  const m = kit.clone();
  m.name = name; m.roughness = 0.16;
  m.onBeforeCompile = (sh) => {
    sh.fragmentShader = sh.fragmentShader.replace('#include <lights_fragment_end>', `#include <lights_fragment_end>
      reflectedLight.indirectSpecular /= 1.0 + dot(reflectedLight.indirectSpecular, vec3(0.2126, 0.7152, 0.0722)) / ${most.toFixed(4)};
      reflectedLight.directSpecular *= 0.02;`);
  };
  m.customProgramCacheKey = () => `sinn-556-i-glass-${most}`;
  return m;
}

/** How wide a painted canvas may be: 4096, or less where the page has lowered the renderer's limit for a phone or tablet. */
export const widest = (renderer) => Math.min(4096, (renderer && renderer.capabilities && renderer.capabilities.maxTextureSize) || 4096);

export function makeFinish(M) {
  const F = {};
  const { normal, color } = satinMaps(); normal.anisotropy = color.anisotropy = M.maxAniso;
  // the kit's brushed steel, which mirrors the room, with this watch's finer lines and Sinn's slightly warm grey
  F.steel = M.brushed.clone();
  F.steel.map = color; F.steel.normalMap = normal; F.steel.normalScale.set(0.42, 0.42); F.steel.color.set(0xc2bfb9);
  F.steelAO = F.steel.clone(); F.steelAO.vertexColors = true;
  // the crown's domed end and its letter: a small ball gathers the whole room, so a rougher satin keeps it from looking polished
  F.crown = F.steel.clone(); F.crown.roughness = 0.36; F.crown.anisotropy = 0.3;
  // the same steel where it lies deep and sees little of the room: floors of slots, ends of pins
  F.shade = F.steel.clone(); F.shade.color.set(0x6e6a65); F.shade.roughness = 0.36;
  // Black lacquer under a polished coat. The studio is white all round, so the coat's mirror is turned down: enough to
  // see the lamps in it, not enough to grey the black. The coat is smooth, so that the main lamp shows as a small bright
  // spot: at 0.14 its glare spread over the whole dial seen from below. All the gloss is the coat's.
  F.dial = new THREE.MeshPhysicalMaterial({ color: 0xffffff, metalness: 0, roughness: 0.7, specularIntensity: 0, clearcoat: 0.5, clearcoatRoughness: 0.05 });
  // The room in the coat is turned down in the shader: envMapIntensity does nothing while the room is the scene's own, and
  // at full strength a softbox lay over the tipped dial as a grey panel. (clone() drops this, so dial.js uses F.dial itself.)
  F.dial.onBeforeCompile = (sh) => { sh.fragmentShader = sh.fragmentShader.replace('#include <lights_fragment_end>', '#include <lights_fragment_end>\n  clearcoatSpecularIndirect *= 0.08;'); };
  F.dial.customProgramCacheKey = () => 'sinn-556-i-lacquer';
  // The matte dial: a flat paint with no coat, so it spreads the lamps into an even, very dark grey and mirrors nothing.
  F.matte = new THREE.MeshPhysicalMaterial({ color: 0xffffff, metalness: 0, roughness: 0.94, specularIntensity: 0.18 });
  F.glass = coated(M.crystal, 'coated sapphire', 0.014); F.glassInner = coated(M.crystalInner, 'coated sapphire, inside', 0.006);
  F.lume = new THREE.MeshStandardMaterial({ color: COL.lume, metalness: 0, roughness: 0.62 });
  // Full strength drives green and blue both to the top of the screen's range, and the green turns cyan.
  F.lume.userData.lume = { color: COL.glow, strength: 0.42 };
  F.white = new THREE.MeshStandardMaterial({ color: 0xe9ecec, metalness: 0, roughness: 0.55 });
  // little gloss, or the lamps wash it to pink when the watch is tipped
  F.red = new THREE.MeshPhysicalMaterial({ color: COL.red, metalness: 0, roughness: 0.72, specularIntensity: 0.3 });
  F.black = new THREE.MeshPhysicalMaterial({ color: COL.black, metalness: 0, roughness: 0.62, specularIntensity: 0.5 });
  F.pin = new THREE.MeshPhysicalMaterial({ color: 0x3a3b3d, metalness: 1, roughness: 0.3 });
  F.deep = new THREE.MeshStandardMaterial({ color: 0x030303, metalness: 0, roughness: 0.9 });
  return F;
}
