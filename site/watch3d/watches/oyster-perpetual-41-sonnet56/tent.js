// A reflection map of this watch's own for its mirror-polished parts: a stated trick, as the GMT-Master II's rehaut
// has one. The kit's studio is a dim room with a few lamps, so a smooth dome mirrors mostly grey walls. A polished
// watch is photographed inside a white tent with a few black cards, and reads as bright steel crossed by sharp dark
// crescents. This map is that tent. It is fixed in the world, so the crescents slide as the watch turns.
import * as THREE from '../../vendor/three.module.js';

const W = 1024, H = 512;
const DEG = Math.PI / 180;

const smooth = (a, b, x) => {
  const t = Math.min(1, Math.max(0, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
};
/** 1 within `half` of c, falling to 0 over `soft` beyond it. */
const band = (x, c, half, soft) => 1 - smooth(half, half + soft, Math.abs(x - c));
const mix = (a, b, t) => a + (b - a) * t;

// All levels are linear light. The stage's tone mapping needs about 3 to show a mirror as white.
const WHITE = 2.4, FLOOR = 1.1, CARD = 0.015, BEHIND = 0.07;

// Two black cards, traced from the crescents on the maker's front picture of the bezel: for each clock angle psi,
// the range of theta the card covers. Rows of [psi, from, to], degrees.
const RIGHT_CARD = [[58, 118, 118], [70, 78, 134], [84, 36, 122], [100, 28, 104], [116, 20, 62], [130, 18, 34], [142, 22, 22]];
// The lower-left card starts well off the axis (seen face on: the outer half of the dome, where the maker's front has
// its crescent). Where it reached in to the axis, the three-quarter view mirrored it in the crest of the dome and drew
// one black ring between the bezel and the rehaut.
const LOW_CARD = [[168, 70, 70], [184, 62, 86], [202, 54, 108], [218, 50, 122], [228, 50, 126], [240, 54, 114], [256, 56, 92], [272, 52, 68], [288, 46, 46]];

/** How much of the card `rows` covers the direction (theta, psi), 0..1. */
function card(rows, theta, psi, soft = 3.5) {
  if (psi <= rows[0][0] || psi >= rows[rows.length - 1][0]) return 0;
  let k = 1;
  while (rows[k][0] < psi) k++;
  const [p0, a0, b0] = rows[k - 1], [p1, a1, b1] = rows[k], t = (psi - p0) / (p1 - p0);
  const from = mix(a0, a1, t), to = mix(b0, b1, t);
  return smooth(from - soft, from + soft, theta) * (1 - smooth(to - soft, to + soft, theta)) * smooth(0, 9, to - from);
}

/** 1 within `half` degrees of clock angle c, falling to 0 over `soft` beyond it. */
const arc = (psi, c, half, soft) => 1 - smooth(half, half + soft, Math.abs(((psi - c) % 360 + 540) % 360 - 180));

/**
 * The light seen in one direction. theta is the angle from the dial's axis (0 = back at the viewer of a face-on
 * watch), psi the clock angle round it from 12, clockwise, both in degrees. A dome seen face on mirrors theta from
 * its crest (0) to its foot (about 160), at the same clock angle as the point on the dome.
 */
function light(theta, psi) {
  // white tent, a little greyer low down, with two broad soft greys so that no flat mirror is one even tone
  let v = mix(WHITE, FLOOR, arc(psi, 180, 40, 80) * smooth(40, 120, theta) * 0.45);
  v = mix(v, 0.72, band(theta, 76, 14, 34) * arc(psi, 18, 34, 40));
  v = mix(v, 0.6, band(theta, 55, 8, 26) * arc(psi, 318, 16, 26));
  v = mix(v, 0.85, band(theta, 45, 8, 22) * arc(psi, 156, 12, 22));
  // a thin grey card high up, the fine line just outside the crystal
  v = mix(v, 0.16, band(theta, 17, 4, 4) * arc(psi, 345, 50, 30));
  v = mix(v, CARD, card(RIGHT_CARD, theta, psi));
  v = mix(v, CARD, card(LOW_CARD, theta, psi));
  // beyond the side of the tent: the dim table and the dark behind the watch. This draws the outline of the rim.
  v = mix(v, BEHIND, smooth(114, 128, theta) * (1 - 0.85 * arc(psi, 165, 20, 30)));
  return v;
}

/**
 * The second map, for the satin-polished sides of the bracelet: an even pale room with no lamp or card in it, a
 * little brighter from above and darker from below. The maker's side picture shows those sides as one even pale grey;
 * in the studio they mirrored its lamps and walls and drew a bright line round every link.
 */
function softLight(theta, psi) {
  const side = smooth(20, 90, theta) * (1 - 0.5 * smooth(90, 160, theta));
  let v = mix(0.86, 1.18, arc(psi, 0, 30, 90) * side);
  v = mix(v, 0.62, arc(psi, 180, 30, 90) * side);
  return mix(v, 0.62, smooth(100, 160, theta));
}

/** A map of `level`, blurred for every roughness here and now so the first frame's counts are whole. */
function bake(renderer, level) {
  const data = new Uint16Array(W * H * 4);
  const one = THREE.DataUtils.toHalfFloat(1);
  for (let j = 0; j < H; j++) {
    // the same directions three reads an equirectangular map in: u from atan2(z, x), v from asin(y)
    const el = ((j + 0.5) / H - 0.5) * Math.PI, y = Math.sin(el), ce = Math.cos(el);
    for (let i = 0; i < W; i++) {
      const az = ((i + 0.5) / W - 0.5) * 2 * Math.PI, x = ce * Math.cos(az), z = ce * Math.sin(az);
      const theta = Math.acos(Math.min(1, Math.max(-1, z))) / DEG;
      const psi = (Math.atan2(x, y) / DEG + 360) % 360;
      const v = THREE.DataUtils.toHalfFloat(level(theta, psi));
      data.set([v, v, v, one], (j * W + i) * 4);
    }
  }
  const flat = new THREE.DataTexture(data, W, H, THREE.RGBAFormat, THREE.HalfFloatType);
  flat.mapping = THREE.EquirectangularReflectionMapping;
  flat.colorSpace = THREE.LinearSRGBColorSpace;
  flat.minFilter = flat.magFilter = THREE.LinearFilter;
  flat.needsUpdate = true;
  const pmrem = new THREE.PMREMGenerator(renderer);
  const target = pmrem.fromEquirectangular(flat);
  pmrem.dispose(); flat.dispose();
  target.texture.addEventListener('dispose', () => target.dispose());
  return target.texture;
}

/**
 * The third map, for the polished case sides: a dark card above the horizon and pale below it. On the dealer's
 * side picture the upper flank is one dark grey band from lug tip to lug tip, about a quarter of its height, and the
 * rest is pale.
 */
function flankLight(theta) {
  // below the dark band: a bright line, then a steady fall to grey, so the curve of the flank reads from any side
  let v = mix(0.9, 1.5, smooth(68, 82, theta));
  v = mix(v, 1.0, smooth(88, 104, theta));
  v = mix(v, 0.56, smooth(108, 134, theta));
  v = mix(v, 0.34, smooth(136, 165, theta));
  return mix(v, 0.07, band(theta, 59, 9, 7));
}

export const flankRoom = (renderer) => bake(renderer, flankLight);
export const polishTent = (renderer) => bake(renderer, light);
export const softRoom = (renderer) => bake(renderer, softLight);

/**
 * M.polished (or `base`) mirroring the tent instead of the studio. A clone, so night still dims it (kit/night.js
 * lowers envMapIntensity on a material with a map of its own).
 */
export function tentSteel(M, name, tent, intensity = 1, base = M.polished, roughness = null) {
  if (!base?.clone || !tent) return base;   // tools/watch3d-loopcheck.mjs builds the bracelet in node with no materials
  const mat = base.clone();
  if (roughness !== null) mat.roughness = roughness;
  mat.name = name;
  mat.color.setHex(0xe9ebee);
  mat.envMap = tent;
  mat.envMapIntensity = intensity;
  return mat;
}
