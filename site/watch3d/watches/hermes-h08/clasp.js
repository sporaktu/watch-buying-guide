// The folding clasp of the titanium bracelet: the clasp link with the word and its two push-buttons, and under it, closed, the long blade
// that lies along the wrist with a hinge at each end and the two arms folded into it. Read off 049427WW00_side_105 (41.9 px/mm),
// 049427WW00_back_106 and 408200WW00_back_wm_106. No picture shows it open: the arms' ends, the feet and the catch are [E].
import * as THREE from '../../vendor/three.module.js';
import { BAND, solveBand, frameOf } from './band.js';
import { curve } from './dims.js';
import { engraveWord } from './word.js';
import { HALF, LINK, mesher, plate, notched, block, dark, screw, button, barrel, bow, through, link, shade, frame, plain, surf } from './bracelet-shapes.js';

const LID = { up: 1.95, down: 2.2, end: 0.7, curl: 1.5 };             // NOT IN DIMS: [R] the clasp link is 4.15 thick, a link 2.75; side picture turned level
const PUSH = { t: -0.15, h: -0.5, r: 1.12, tall: 1.0, collar: 1.36 };  // [R] 94 px across; [E] how far it stands out
const BLADE = { half: 8.5, slot: 4.4, thick: 1.35, hinge: 0.95, pin: 0.62, bridge: 4.2 };   // [R] thickness and hinge; width good to 1 mm; [E] the arms' width and the bridge
const WORD = { wide: 11.7, tall: 1.55, line: 0.085 };                  // [R] both back pictures

export function buildClasp({ F, report = {} }) {
  const group = new THREE.Group(), L = solveBand(), lid = L.links.at(-1), last = L.links.at(-3), K = mesher();
  K.set(frame(lid, 0));
  link(K, lid.len, LID);
  const e = lid.len / 2 - BAND.seam / 2;
  const lid0 = bow(LID.up, 0, -e, LID.end, e, LID.end);      // read from behind with 12 up
  engraveWord(K, { ...WORD, put: (a, b, h) => { const q = lid0(-b); return [-a, q[0], q[1] + h]; } });
  screw(K, 1, -(lid.len / 2 - BAND.pinOff));
  for (const s of [1, -1]) button(K, s, PUSH.t, PUSH.h, PUSH);

  // The blade's middle line, solved from two readings: 0.12 under the lid, and the hinge 1.45 under the last full link, a quarter from its far end.
  const hinge = frameOf(last)(-3, -LINK.down - 1.45), z0 = lid.at[1] + LID.down + 0.12 + BLADE.thick / 2, yh = hinge[0], dz = hinge[1] - z0;
  const half = curve([[-0.24 * yh, z0 + 0.03 * dz], [0, z0], [0.24 * yh, z0 + 0.03 * dz], [0.42 * yh, z0 + 0.12 * dz], [0.62 * yh, z0 + 0.32 * dz], [0.82 * yh, z0 + 0.64 * dz], [yh, hinge[1]]]);
  const mid = (y) => { const z = (v) => half(Math.abs(v)), d = 0.1, a = Math.max(-yh, y - d), b = Math.min(yh, y + d), s = (z(b) - z(a)) / (b - a), l = Math.hypot(s, 1); return [y, z(y), s / l, -1 / l]; };
  const face = (off) => (y) => { const [a, b, n, m] = mid(y), s = Math.sign(off); return [a + n * off, b + m * off, n * s, m * s]; };    // + away from the wrist
  const h = BLADE.thick / 2;
  K.set(plain(0));
  plate(K, { ...notched({ half: BLADE.half, wide: BLADE.slot, r: 0.9, n: 48, t0: -yh, t1: yh, r0: 0, r1: 0, n0: -BLADE.bridge, n1: BLADE.bridge }), top: face(h), bot: face(-h), side: (k, low, r, s) => (k === 'notch' ? 1 - 0.7 * s : 1) });
  for (const s of [1, -1]) {
    const y = s * yh, z = hinge[1], a = BLADE.slot - 0.12, t = [s * (BLADE.bridge + 0.25), y].sort((p, q) => p - q);
    // the blade's two knuckles, the arm's between them, the pin through all three
    barrel(K, 'satin', BLADE.hinge, BLADE.slot + 0.02, BLADE.half, y, z); barrel(K, 'satin', BLADE.hinge, -BLADE.half, -BLADE.slot - 0.02, y, z);
    barrel(K, 'satin', BLADE.hinge, -a, a, y, z);
    barrel(K, 'polished', BLADE.pin, -BLADE.half - 0.12, BLADE.half + 0.12, y, z, 0.16);
    // the arm, let in by 0.12 on the wrist side, and the line down its middle where its two leaves lie side by side
    for (const [x0, x1] of [[-a, -1.35], [-1.29, a]]) plate(K, { ...block({ x0, x1, t0: t[0], t1: t[1], edge: 0.08, n: 24 }), top: face(h - 0.02), bot: face(-h + 0.12), side: shade });
    dark(K, [-1.5, -1.1, Math.min(s * 5, s * 7), Math.max(s * 5, s * 7), half(6) - 0.1, half(6) + 0.1]);
    // the foot that joins the arm to the last full link
    const f = [s * 12.6, s * 15].sort((p, q) => p - q), low = (v) => frameOf(last)((Math.abs(v) - last.at[0]) / Math.cos(last.heading), -LINK.down + 0.25);
    plate(K, { ...block({ x0: -3.2, x1: 3.2, t0: f[0], t1: f[1] }), top: (v) => [v, low(v)[1], 0, -1], bot: (v) => [v, half(Math.abs(v)) - h + 0.2, 0, 1], side: () => 0.7 });
    // the catch: a hook on the bridge that goes up into the lid, through a slot that shows on the wrist side
    plate(K, { ...block({ x0: s * 2.6 - 0.9, x1: s * 2.6 + 0.9, t0: -0.7, t1: 0.7 }), top: (v) => [v, lid.at[1] + LID.down - 0.4, 0, -1], bot: (v) => [v, z0 - h + 0.1, 0, 1], topMat: 'polished', botMat: 'polished', sideMat: 'polished' });
    K.add('shadow', surf(25, 5, (i, j) => { const v = -1.03 * Math.cos(Math.PI * i / 24), w = 0.28 * Math.sqrt(Math.max(0, 1 - (Math.max(0, Math.abs(v) - 0.75) / 0.28) ** 2)); return [s * 2.6 + w * (j / 2 - 1), v, half(Math.abs(v)) + h + 0.03, 0, 0, 1]; }));
  }
  for (const m of K.meshes(F, 'clasp')) group.add(m);
  return { group };
}
