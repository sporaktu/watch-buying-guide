// What shows in the side of a Tudor bracelet where a pin comes out: a riveted head, the flat end of a pin, or a slotted screw.
import * as THREE from '../../vendor/three.module.js';
import { extrude, lathe, merge } from '../../kit/geo.js';

const CUP_R = 1.08;     // [R] bright ring round a rivet, 2.2 across
const HEAD_R = 0.76;    // [R] the domed head, 1.5 across...
const HEAD_H = 0.46;    // [R] ...and how far it stands out
const FLAT_R = 0.8;     // [R] ring of a flat pin end or a screw

const smooth = (t) => { t = Math.min(1, Math.max(0, t)); return t * t * (3 - 2 * t); };
const paint = (g, grey) => g.setAttribute('color', new THREE.BufferAttribute(new Float32Array(g.attributes.position.count * 3).fill(grey), 3));

/** kind 'dome', 'pin' or 'screw', facing +X from x = 0, its slot turned by `turn`: { steel, dark }, lists of geometries. */
export function pinHead(kind, turn) {
  const opts = (shade) => ({ segs: 24, shade }), steel = [], dark = [];
  const cup = (r, r1) => steel.push(lathe([[[r, -0.03], [r - 0.05, 0.05], [r - 0.12, 0.062]], [[r - 0.12, 0.062], [r1, 0.012]]], opts((q) => (q < r1 + 0.02 ? 0.5 : 1))));
  if (kind === 'dome') {
    cup(CUP_R, HEAD_R - 0.02);
    const run = [];
    for (let i = 0; i <= 7; i++) { const a = Math.PI / 2 * i / 7; run.push([HEAD_R * Math.cos(a), HEAD_H * Math.sin(a)]); }
    run[7][0] = 1e-4;
    steel.push(lathe([run], opts((r, z) => 0.45 + 0.55 * smooth(z / 0.16))));
  } else {
    cup(FLAT_R, 0.58);
    if (kind === 'pin') {   // flat end with a small dimple
      steel.push(lathe([[[0.56, 0], [0.54, 0.045], [0.5, 0.055]], [[0.5, 0.055], [0.26, 0.055]], [[0.26, 0.055], [0.1, 0.02], [1e-4, 0.015]]], opts((r) => (r < 0.27 ? 0.5 : 0.9))));
    } else {                // slotted screw: two half-moons over a dark floor
      const w = 0.1, r = 0.56, a0 = Math.asin(w / r);
      for (const s of [0, Math.PI]) {
        const moon = [];
        for (let i = 0; i <= 16; i++) { const a = a0 + (Math.PI - 2 * a0) * i / 16 + s; moon.push([r * Math.cos(a), r * Math.sin(a)]); }
        const e = extrude(moon, 0.06, { center: 0.03 });
        steel.push(paint(merge([e.skin, e.capA, e.capB]), 0.95).rotateY(-Math.PI / 2).rotateZ(-Math.PI / 2));
      }
      dark.push(paint(lathe([[[0.6, 0.02], [1e-4, 0.02]]], { segs: 24 }), 0.06));
    }
  }
  const lay = (g) => g.rotateZ(turn).rotateY(Math.PI / 2);
  return { steel: steel.map((g) => lay(g)), dark: dark.map(lay) };
}
