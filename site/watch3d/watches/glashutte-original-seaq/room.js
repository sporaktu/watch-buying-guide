// What the bracelet's polished steel mirrors: a pale room of this watch's own. The kit's studio is a dark room with a few
// lamps, and a centre link is a broad, nearly flat mirror, so from behind and below it showed only the dark walls and
// looked like a black inlay. On the maker's picture the centre links run from near white to mid grey along their length,
// with a soft dark reflection here and there, and are black only down in the gaps (the vertex greys do that).
//
// A centre link faces some way round the band's own circle and hardly ever to 3 or 9, so the light depends on the
// angle a round the 3-9 axis. A link is bowed by about 20 degrees and so mirrors about 40 of this circle: the reflections
// stand 40 to 75 apart, and a link shows one or none. The room stands still, so they slide as the watch turns. The night
// view and the display-case light handle it like any other reflection.
import * as THREE from '../../vendor/three.module.js';

const DEG = Math.PI / 180;
const DARK = [[24, 9], [92, 12], [150, 8], [206, 11], [262, 9], [325, 12]];      // [angle, half width], degrees
const LIGHT = 0.92, SWING = 0.2, DEEP = 0.34;       // linear light: the walls, their slow rise and fall, the darkest reflection
const PLAIN = 0.8;                                  // toward 3 and 9, where the circle closes up to a point

function level(x, y, z) {
  const a = (Math.atan2(y, z) / DEG + 360) % 360;
  let v = LIGHT + SWING * Math.cos(3 * a * DEG + 0.6);
  for (const [at, w] of DARK) {
    const d = Math.abs((a - at + 540) % 360 - 180) / w;
    v += (DEEP - v) * Math.exp(-d * d);
  }
  const t = Math.min(1, Math.max(0, (Math.abs(x) - 0.75) / 0.2)), k = t * t * (3 - 2 * t);
  return v + (PLAIN - v) * k;
}

/** The room, blurred for every roughness, as a texture for a material's envMap. It is freed with the texture. */
export function paleRoom(renderer) {
  const W = 512, H = 256, data = new Uint16Array(W * H * 4), half = THREE.DataUtils.toHalfFloat, one = half(1);
  for (let j = 0; j < H; j++) {
    const el = ((j + 0.5) / H - 0.5) * Math.PI, c = Math.cos(el);
    for (let i = 0; i < W; i++) {
      const az = ((i + 0.5) / W - 0.5) * 2 * Math.PI, v = half(level(c * Math.cos(az), Math.sin(el), c * Math.sin(az)));
      data.set([v, v, v, one], (j * W + i) * 4);
    }
  }
  const flat = new THREE.DataTexture(data, W, H, THREE.RGBAFormat, THREE.HalfFloatType);
  flat.mapping = THREE.EquirectangularReflectionMapping;
  flat.colorSpace = THREE.LinearSRGBColorSpace;
  flat.minFilter = flat.magFilter = THREE.LinearFilter;
  flat.needsUpdate = true;
  const maker = new THREE.PMREMGenerator(renderer), target = maker.fromEquirectangular(flat);
  maker.dispose(); flat.dispose();
  target.texture.addEventListener('dispose', () => target.dispose());
  return target.texture;
}
