// What this watch's polished steel mirrors in the studio light: a pale room of its own. The kit's studio is dark with a few
// lamps, and Doxa's beads, flanks and link sides are broad mirrors that then went navy or black. On the maker's pictures
// a bead is near white along its back with one dark line down the side turned to 3 o'clock, and the flanks run from
// white to mid grey. (The display case and the wrist view bring their own rooms.)
//
// Directions are the stage's: +z to the viewer in front, +y up, +x to the right. The room stands still, so its reflections
// slide as the watch turns.
import * as THREE from '../../vendor/three.module.js';

const DEG = Math.PI / 180;
const BARS = [[38, 7], [126, 10], [214, 8], [301, 9]];         // darker posts round the 3-9 axis: [angle, half width], degrees
const smooth = (a, b, v) => { const t = Math.min(1, Math.max(0, (v - a) / (b - a))); return t * t * (3 - 2 * t); };

/** Linear light from a direction. line: how light the dark line down a bead is on the 3 o'clock side. */
export function level(x, y, z, line = 0.1) {
  const a = Math.atan2(y, z) / DEG;
  let v = 0.88 + 0.15 * Math.sin((2 * a + 40) * DEG);
  for (const [at, w] of BARS) { const d = Math.abs((a - at + 900) % 360 - 180) / w; v += (0.3 - v) * Math.exp(-d * d); }
  const side = Math.abs(x), ring = smooth(0.78, 0.84, side) * (1 - smooth(0.93, 0.975, side));   // the dark line down a bead
  v += ((x > 0 ? line : Math.max(line, 0.34)) - v) * ring;
  return v + (0.66 - v) * smooth(0.95, 0.985, side);          // straight out at 3 and 9: what a flat link side shows
}

/** The same room for the broad flat faces: that line is mid grey here, as a flank or a link side shows it as a wide black band. */
export const broad = (x, y, z) => level(x, y, z, 0.45);

/** What the crystal mirrors in the studio light: near nothing, a tall window up on the left and a low strip on the right.
 *  The tall dome meets the eye at a glancing angle from every low view, and there the studio's lamps bleached it white. */
export function glass(x, y, z) {
  const box = (ax, ay, w, h, soft) => { const a = Math.atan2(x, z) / DEG, e = Math.asin(y) / DEG; return (1 - smooth(w, w + soft, Math.abs(a - ax))) * (1 - smooth(h, h + soft, Math.abs(e - ay))); };
  return 0.1 + 2.4 * box(-48, 38, 9, 20, 5) + 1.1 * box(62, -12, 4, 26, 4);
}

/** A room, blurred for every roughness, for a material's envMap. Freed with the texture. */
export function drawnRoom(renderer, level) {
  const W = 512, H = 256, data = new Uint16Array(W * H * 4), half = THREE.DataUtils.toHalfFloat, one = half(1);
  for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) {
    const el = ((j + 0.5) / H - 0.5) * Math.PI, az = ((i + 0.5) / W - 0.5) * 2 * Math.PI, c = Math.cos(el);
    const v = half(level(c * Math.cos(az), Math.sin(el), c * Math.sin(az)));
    data.set([v, v, v, one], (j * W + i) * 4);
  }
  const flat = new THREE.DataTexture(data, W, H, THREE.RGBAFormat, THREE.HalfFloatType);
  flat.mapping = THREE.EquirectangularReflectionMapping; flat.colorSpace = THREE.LinearSRGBColorSpace;
  flat.minFilter = flat.magFilter = THREE.LinearFilter; flat.needsUpdate = true;
  const maker = new THREE.PMREMGenerator(renderer), target = maker.fromEquirectangular(flat);
  maker.dispose(); flat.dispose();
  target.texture.addEventListener('dispose', () => target.dispose());
  return target.texture;
}
