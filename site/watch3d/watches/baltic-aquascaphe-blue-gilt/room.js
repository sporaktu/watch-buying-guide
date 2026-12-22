// What this watch's polished steel and its glass mirror in the studio light: rooms of their own. The kit's studio is dark with
// a few lamps, so the bracelet's beads, the bevels of the clasp and the hands, all small broad mirrors, went navy or black in
// it. On Baltic's pictures a bead is near white along its back and falls to one grey line on each side, and the white
// steel of the hands stays light from every angle. (The display case and the wrist view bring their own rooms.)
//
// Directions are the stage's: +z to the viewer in front, +y up, +x to the right. The rooms stand still, so their
// reflections slide as the watch turns.
import * as THREE from '../../vendor/three.module.js';

const DEG = Math.PI / 180;
const smooth = (a, b, v) => { const t = Math.min(1, Math.max(0, (v - a) / (b - a))); return t * t * (3 - 2 * t); };
const post = (a, at, w) => { const d = Math.abs((a - at + 900) % 360 - 180) / w; return Math.exp(-d * d); };

/** Linear light from a direction: a white tent with four grey posts round the 3-9 axis and a grey seam to either side. */
export function tent(x, y, z) {
  const a = Math.atan2(y, z) / DEG, side = Math.abs(x);
  let v = 0.92 + 0.13 * Math.sin((2 * a + 65) * DEG);
  for (const [at, w, to] of [[31, 6, 0.34], [104, 12, 0.3], [197, 10, 0.4], [318, 8, 0.3]]) v += (to - v) * post(a, at, w);
  const seam = smooth(0.72, 0.8, side) * (1 - smooth(0.9, 0.95, side));      // the grey line down each side of a bead
  v += ((x > 0 ? 0.2 : 0.42) - v) * seam;
  return v + (0.7 - v) * smooth(0.95, 0.99, side);
}
/** The same tent for broad flat faces, whose whole width shows one patch of it: nothing in it is dark. */
export const broad = (x, y, z) => 0.5 + 0.5 * tent(x, y, z);

/** What the crystal and the sapphire insert mirror in the studio light: near nothing, one tall window up on the left and a low
 *  strip on the right, so that the dome shows without a veil over the blue. */
export function window1(x, y, z) {
  const az = Math.atan2(x, z) / DEG, el = Math.asin(Math.max(-1, Math.min(1, y))) / DEG;
  const box = (ax, ay, w, h, s) => (1 - smooth(w, w + s, Math.abs(az - ax))) * (1 - smooth(h, h + s, Math.abs(el - ay)));
  return 0.08 + 2.2 * box(-42, 40, 10, 17, 5) + 0.9 * box(64, -10, 5, 24, 5);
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
