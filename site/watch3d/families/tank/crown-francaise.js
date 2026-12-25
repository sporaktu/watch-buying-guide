// The Tank Française's crown: a prism with seven flat sides in the flank's recess, a round collar, a domed stone. It turns about +X.
// [M] maker, [R] read off a picture, [E] estimate.
import * as THREE from '../../vendor/three.module.js';
import { lathe, xform, TAU } from '../../kit/geo.js';
import { skin, lerp, steps, unit } from './case.js';
import { cabochon } from './crown.js';
import { softened } from './case-francaise.js';

const { PI, sin, cos } = Math;

// NOT IN DIMS, all in mm [R] WSTA0105-3, WSTA0129-4, WSTA0067-1:
const CORNER = 0.2;            // the round of the prism's long edges
const EDGE = 0.18;             // the round of its front edge; the back one is half of it
const BOW = 0.13;              // [E] how far the normal turns over a flat side to each of its four edges: the soft light along them in WSTA0129-4 and WGTA0344-4
const RISE = 0.12;             // the front face climbs this much to the collar
const LIP = 0.07;              // the steel shown round the stone
const DEEP = 2.2;              // [R] WSTA0067-7, WSTA0105-4: seen end on, the flat stone is deep blue with a dark middle
const TUBE = 0.8;              // [E] the tube behind it, as a share of its radius

export default (size) => ({
  buildCrown({ metal, model }) {
    const D = size.of(model), F = metal(model), group = new THREE.Group(), s = skin(), N = D.crownSides, half = PI / N, X0 = D.crownX0, X1 = D.crownX1, X2 = D.crownX2, lip = D.stoneR + LIP, flare = !!D.collarFlare; group.name = 'crown';
    const add = (g, m, name) => { const o = new THREE.Mesh(g, m); o.name = name; o.castShadow = o.receiveShadow = true; group.add(o); };
    /** The prism's outline drawn in by d: [y, z from the axis, the normal's angle from +Z]. A corner points to the front. */
    const ring = (d) => {
      const c = CORNER, core = D.crownR - c - d / cos(half), out = [];
      for (let k = 0; k <= N; k++) {
        const a = k * TAU / N, at = (b) => [core * sin(a) + c * sin(a + b), core * cos(a) + c * cos(a + b)];
        for (const t of steps(6, (t) => 2 * t - 1)) out.push([...at(t * half), a + t * (half - BOW)]);
        const b = (k + 1) * TAU / N, p = at(half), q = [core * sin(b) + c * sin(b - half), core * cos(b) + c * cos(b - half)];
        if (k < N) for (const t of steps(9, (t) => t).slice(1, -1)) out.push([lerp(p[0], q[0], t), lerp(p[1], q[1], t), a + half + (2 * t - 1) * BOW]);
      }
      return out;
    };
    const level = (d, x, up) => ring(d).map(([y, z, a]) => ({ p: [x, y, D.crownZ + z], n: [sin(up), sin(a) * cos(up), cos(a) * cos(up)] }));
    const e = EDGE, b = EDGE / 2, foot = flare ? D.collarR + 0.62 * (D.crownR * cos(half) - e - D.collarR) : D.collarR + 0.06, top = X1 + (flare ? 0.03 : RISE);
    s.grid([
      ...steps(3, (t) => level(b * (1 - sin(t * PI / 2)), X0 + b * (1 - cos(t * PI / 2)), lerp(-PI / 2, -BOW, t))),
      ...steps(4, (t) => level(0, lerp(X0 + b, X1 - e, t), lerp(-BOW, BOW, t))).slice(1, -1),
      ...steps(5, (t) => level(e * (1 - cos(t * PI / 2)), X1 - e * (1 - sin(t * PI / 2)), lerp(BOW, PI / 2 - 0.1, t))),
    ]);
    // its faces: behind, and in front climbing to the foot of the collar
    const face = (d, x, r, x1, dir, lean) => s.grid(steps(4, (t) => ring(d).map(([y, z]) => { const l = Math.hypot(y, z), o = [y / l, z / l], q = lerp(l, r, t), k = lean * (1 - 0.6 * t); return { p: [lerp(x, x1, t * (2 - t) * 0.5 + t * 0.5), q * o[0], D.crownZ + q * o[1]], n: unit([dir, k * o[0], k * o[1]]) }; })));
    face(b, X0, TUBE * D.crownR - 0.05, X0, -1, 0); face(e, X1, foot, top, 1, flare ? 0.1 : 0.26);
    add(s.geo(), softened(F, 0.2), 'crown prism');

    // --- the collar and the tube, turned
    const round = (A, C, B, n = 8) => steps(n, (t) => [0, 1].map((i) => (1 - t) ** 2 * A[i] + 2 * t * (1 - t) * C[i] + t * t * B[i]));
    const collar = flare
      ? [[[foot + 0.004, top - 0.003], ...round([foot - 0.02, top], [D.collarR + 0.05, top + 0.02], [D.collarR - 0.06, X2 - 0.16], 12), ...round([D.collarR - 0.07, X2 - 0.13], [lip + 0.12, X2], [lip + 0.03, X2], 7)]]
      : [[[foot + 0.004, top - 0.003], [D.collarR - 0.05, top - 0.04]], [[D.collarR - 0.05, top - 0.04], ...round([D.collarR - 0.03, top + 0.02], [D.collarR + 0.02, top + 0.1], [D.collarR - 0.03, lerp(top, X2, 0.42)], 6), ...round([D.collarR - 0.04, lerp(top, X2, 0.46)], [D.collarR - 0.14, X2 - 0.06], [lip + 0.03, X2], 9)]];
    const lay = (g) => xform(g, { ry: PI / 2, t: [0, 0, D.crownZ] }), r = TUBE * D.crownR;
    add(lay(lathe([...collar, [[lip + 0.03, X2], [D.stoneR + 0.02, X2 - 0.01]], [[D.stoneR + 0.02, X2 - 0.01], [D.stoneR - 0.02, X2 - 0.12]]], { segs: 112 })), F.polished, 'crown collar');

    // the tube is dark, so that the gap behind the prism reads as a dark line [R]
    add(lay(lathe([[[r, X0 - 0.2], [r, X0 + 0.02]]], { segs: 64 })), F.dark, 'crown tube');

    // --- the stone [R]: its outline over the length, within 0.03
    const L = D.crownX3 - X2, line = [[D.stoneR, X2 - 0.1], ...steps(32, (k) => { const t = 1 - (1 - k) ** 2; return [k === 1 ? 0 : D.stoneR * (1 - t ** 1.3) ** 0.6, X2 + L * t]; })];
    const stone = cabochon(model.stone || 'spinel', X2, D.crownZ, L, D.stoneR, DEEP);
    add(lay(lathe([line], { segs: 72 })), stone, 'crown stone');
    return { group, dispose() { stone.dispose(); } };
  },
});
