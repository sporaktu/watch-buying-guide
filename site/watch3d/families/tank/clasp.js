// The Tank's hidden folding clasp under the middle of the steel bracelet, closed: a long curved base plate that follows the inside of the
// links, on it a frame and in the frame two blades with T-shaped heads, and at both ends a hinge in three barrels. [R] read off WSTA0106-7
// (from inside), WSTA0106-5 and WSTA0107-4 (side); [E] estimate. Every length across follows the centre plates' width.
//
// The Française's (WSTA0105-6, WSTA0129-6, WGTA0344-6) is the same clasp turned half round, on a line of its own: `clasp` in the dims has its
// outer face and whatever else was read otherwise there; it has SWISS MADE alone, on the 12 side, and in yellow gold it is rose gold.
//
// It is drawn on the smooth curve through the links' undersides (outerCurve of bracelet.js, turned inwards): t runs along that curve from
// 12 to 6 with 0 in the middle of the clasp, d goes from there towards the wrist, x across as the watch's.
import * as THREE from '../../vendor/three.module.js';
import { BRUSH_TILE, lathe } from '../../kit/geo.js';
import { densify, roundCorners } from '../../kit/link.js';
import { domed, plate as blank } from '../../kit/finishes.js';
import { Bins, bar, linkOf, onFlank, outerCurve } from './bracelet.js';
import { curve } from './size.js';
import { lifted } from './finish.js';
import { sans } from './lettering.js';

const { PI, sin, cos, hypot, min, max, abs } = Math;
const smooth = (t) => { const c = min(1, max(0, t)); return c * c * (3 - 2 * c); };

/** NOT IN DIMS, mm. */
const C = {
  under: 0.16,           // [E] how far it lies under the smooth curve: the links' flat undersides dip 0.11 past it
  base: 0.45, thick: 1.2, deep: 2.15,      // [R] the base plate; all of it in the middle; and beside the hinges
  eyeR: 1.25, screwR: 0.95, slot: 0.13,    // [R] the hinge and its screw
  rise: 5.2,             // [R] over so much the inside comes down to the hinge
  // along t from the middle: where the slot begins, the blade's head, its stem
  slot0: 1.6, head0: 2.4, head1: 3.15, wide0: 4.3, swell: 1.3,
  seam: 0.11,            // [R] the dark line round the blades
};
/** The Française's plate fans out to its hinges: its depth as a share of the hinge's, by the distance from the hinge as a share of the same [R] side. */
const FAN = [[0, 1], [0.34, 0.81], [0.64, 0.59], [1.13, 0.37], [1.6, 0.23], [2.05, 0.155]];
/** Read off for two widths, and drawn between them for others: the hinges apart (straight across), the clasp's middle towards 12 from the
 *  bracelet's, and the words: [middle, length, height] on the 12 side and the 6 side. */
const READ = [
  { at: 16.05, hinges: 33.4, off: 0.84, steel: [9.8, 7.6, 0.7], swiss: [7.7, 5.4, 0.7] },
  { at: 18.9, hinges: 37.64, off: 1.18, steel: [9.8, 8.2, 0.76], swiss: [9.6, 6.1, 0.76] },
];
const mix = (a, b, f) => (Array.isArray(a) ? a.map((v, i) => mix(v, b[i], f)) : a + (b - a) * f);
const readAt = (w) => { const f = (w - READ[0].at) / (READ[1].at - READ[0].at); return Object.fromEntries(['hinges', 'off', 'steel', 'swiss'].map((k) => [k, mix(READ[0][k], READ[1][k], f)])); };

/** The outer face written in the dims, from 12 to 6. */
function ownLine({ y, lean, line }) { const z = curve(line), S = line[line.length - 1][0] + 3; return Array.from({ length: 161 }, (_, i) => { const s = S * (1 - i / 80); return [y + s, z(s) + lean * s]; }); }
/** Places on the clasp: on(t, d) = [y, z]; dir(t) the band's direction there. */
export function claspLine(B) {
  const o = B.spec, own = o.clasp, R = own ? { hinges: 2 * own.eye, off: 0, swiss: own.swiss } : readAt(o.width), eyeR = own ? own.eyeR : C.eyeR, c = own ? ownLine(own) : outerCurve(B, -(linkOf(o).down * o.padT + C.under)), far = [0]; c.slice(1).forEach((p, i) => far.push(far[i] + hypot(p[0] - c[i][0], p[1] - c[i][1])));
  const s0 = far[(c.length - 1) / 2] - R.off;
  const frame = (t) => { const s = s0 + t; let i = 1; while (i < far.length - 1 && far[i] < s) i++; const f = (s - far[i - 1]) / (far[i] - far[i - 1]), dir = (k) => { const a = c[max(k - 1, 0)], b = c[min(k + 1, c.length - 1)], l = hypot(b[0] - a[0], b[1] - a[1]); return [(b[0] - a[0]) / l, (b[1] - a[1]) / l]; };
    const a = dir(i - 1), b = dir(i), T = [a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f], l = hypot(...T); return { P: [c[i - 1][0] + (c[i][0] - c[i - 1][0]) * f, c[i - 1][1] + (c[i][1] - c[i - 1][1]) * f], T: [T[0] / l, T[1] / l] }; };
  const on = (t, d) => { const { P, T } = frame(t); return [P[0] + T[1] * d, P[1] - T[0] * d]; };   // N = (-T1, T0) looks away from the wrist
  let lo = 10, hi = 30; for (let i = 0; i < 50; i++) { const m = (lo + hi) / 2, a = on(-m, eyeR), b = on(m, eyeR); if (hypot(a[0] - b[0], a[1] - b[1]) < R.hinges) lo = m; else hi = m; }
  return { on, dir: (t) => frame(t).T, end: lo, R };
}

const USUAL = C;
export default (size) => ({
  buildClasp({ metal, model, renderer }) {
    const B = size.bracelet(model), o = B.spec, own = o.clasp, C = { ...USUAL, ...own }, G = metal(model), F = own && G.name === 'yellow' ? metal({ ...model, metal: 'rose' }) : G, L = claspLine(B), p = L.end, out = new Bins(), group = new THREE.Group(); group.name = 'clasp';
    const plateW = own ? own.wide : o.plateW, k = plateW / 12.3, W = 0.4 * plateW, W1 = 0.374 * plateW, W0 = 0.341 * plateW, stem = 1.75 * k, head = 3.0 * k, hinge = own ? own.hinge : 0.415 * plateW;
    // back from a height y to t, and the grain laid along t so that it runs on from piece to piece
    const table = Array.from({ length: 121 }, (_, i) => { const t = (i / 60 - 1) * 1.2 * p; return [L.on(t, 0.8)[0], t]; }), tAt = (y) => { let i = 1; while (i < 120 && table[i][0] > y) i++; const [a, b] = [table[i - 1], table[i]]; return a[1] + (b[1] - a[1]) * (y - a[0]) / (b[0] - a[0]); };
    const same = (q) => { const P = q.attributes.position, U = q.attributes.uv; for (let i = 0; i < P.count; i++) U.setXY(i, tAt(P.getY(i)) / BRUSH_TILE, P.getX(i) / BRUSH_TILE); return q; };
    const E = 2 * C.eyeR, share = (t) => max(0, p - abs(t)) / E, fan = own && curve(FAN);
    const base = own ? (t) => max(C.base, E * fan(min(share(t), 2.05))) : C.base, plus = (d) => (own ? (t) => base(t) + d : C.base + d);
    const inner = own ? (t) => base(t) + (C.thick - C.base) * smooth((share(t) - 0.1) / 1.1) : (t) => C.thick + (C.deep - C.thick) * smooth((abs(t) - (p - C.rise)) / (C.rise - 0.9));
    // a slab between two depths from t0 to t1, seen from the side; r: the round of its inner corners at the two ends
    const slab = (t0, t1, d0, d1, r0 = 0.1, r1 = r0, swell = false) => {
      // the points stand closer where the inside bends down to the hinge, and where the rails swell out
      const ts = [t0]; for (let t = t0; typeof d1 === 'function' && t < t1;) { t += swell && abs(abs(t) - C.wide0 - C.swell / 2 + 0.05) < C.swell / 2 + 0.3 ? 0.26 : abs(t) > p - C.rise - 0.6 ? 0.62 : 1; if (t < t1 - 0.3) ts.push(t); } if (typeof d1 !== 'function') { const m = Math.ceil((t1 - t0) / 1.5); for (let i = 1; i < m; i++) ts.push(t0 + (t1 - t0) * i / m); } ts.push(t1);
      if (own && typeof d1 === 'function') { ts.splice(1, 0, t0 + 0.13); ts.push(t1 - 0.13); ts.sort((a, b) => a - b); }      // polished: level right up to its rounded ends
      const n = ts.length - 1, at = (i, d) => { const t = ts[i]; return L.on(t, typeof d === 'function' ? d(t) : d); }, pts = [];
      for (let i = 0; i <= n; i++) pts.push([...at(n - i, d1), i === 0 ? r1 : i === n ? r0 : 0, 3]);
      for (let i = 0; i <= n; i++) pts.push([...at(i, d0), 0, 0]);
      let a = 0; pts.forEach((q, i) => { const s = pts[(i + 1) % pts.length]; a += q[0] * s[1] - s[0] * q[1]; }); if (a < 0) pts.reverse();
      return densify(roundCorners(pts), 99, 0.05, 1.6);
    };
    const edge = (r = 0.1) => ({ r, n: 2, bright: true }), cut = { r: 0, n: 1, grey: 1 }, seam = { r: 0.035, n: 1, bright: true }, satin = { top: 'satin', under: 'satin', nTop: 1 };
    const both = (prof, x0, x1, a, b) => { const back = typeof x1 === 'function' ? (y) => -x1(y) : -x1; bar(out, same, prof, x0, x1, a, b, satin); bar(out, same, prof, back, -x0, b, a, satin); };
    // the base plate, polished at its edges, and dark in the slots and seams on it
    bar(out, same, slab(-p, p, 0, base, 0.02), -W, W, { ...edge(0.12), finish: 'polished' }, { ...edge(0.12), finish: 'polished' }, satin);
    const low = plus(-0.06), dark = own ? 0.36 * E : 0.6;
    for (const [t0, t1] of [[-p + dark, -C.slot0 + 0.1], [C.slot0 - 0.1, p - dark]]) bar(out, same, slab(t0, t1, low, plus(0.06), 0), -head - 0.1, head + 0.1, cut, cut, { top: 'dark', under: 'dark', nTop: 1 });
    // the frame: the bridge in the middle, and at both sides rails that grow wider past the bridge
    const g = C.seam;
    bar(out, same, slab(-C.slot0, C.slot0, low, inner, 0.08), -head - g - 0.004, head + g + 0.004, cut, cut, satin);
    // [R] past the bridge its rails swell out in a soft S
    const wide = (y) => W0 + (W1 - W0) * smooth((abs(tAt(y)) - C.wide0) / C.swell);
    both(slab(-p + 0.5, p - 0.5, low, inner, 0.1, 0.1, true), head + g, wide, cut, edge());
    for (const s of [-1, 1]) {
      const run = (a, b, r0, r1) => (s > 0 ? slab(a, b, low, inner, r0, r1) : slab(-b, -a, low, inner, r1, r0));
      both(run(C.head1 + g, p - 0.5, 0.05, 0.05), stem + g, head + g + 0.004, seam, cut);
      // the blade: its head in the slot, its stem out to the hinge
      const h = { r: 0.06, n: 2, bright: true };
      both(run(C.head0, C.head1, 0.1, 0.05), stem - 0.2, head, cut, h);
      bar(out, same, run(C.head0, p - 0.5, 0.1, 0.05), -stem, stem, seam, seam, satin);
      // the hinge: three barrels, and a screw head at either end
      const [ey, ez] = L.on(s * p, C.eyeR), third = 2 * hinge / 3, turn = s > 0 ? 8 : -5;
      for (const i of [-1, 0, 1]) {
        const a = third / 2 - 0.025, r = C.eyeR, e = i === 0 ? 0.1 : 0.16, q = lathe([[[0, -a], [r - e, -a]], Array.from({ length: 4 }, (_, j) => [r - e + e * sin(j * PI / 6), -a + e - e * cos(j * PI / 6)]), [[r, -a + e], [r, a - e]], Array.from({ length: 4 }, (_, j) => [r - e + e * cos(j * PI / 6), a - e + e * sin(j * PI / 6)]), [[r - e, a], [0, a]]], { segs: 28 });
        q.rotateY(PI / 2); q.translate(i * third, ey, ez); out.add('soft', q);
      }
      for (const side of [1, -1]) {
        const on = (q) => onFlank(q, side, hinge - 0.025, ey, ez), r = C.screwR, slotted = C.slots ?? o.width > 17;   // NOT IN DIMS: [R] the 25.5 has slotted screws, the 22 plain domes
        const rim = lathe([[[r + 0.07, 0.012], [r - 0.02, 0.012]]], { segs: 28 }); out.add('dark', on(rim));
        if (slotted) {
          const a0 = Math.asin(C.slot / r), half = Array.from({ length: 13 }, (_, i) => { const a = a0 + (PI - 2 * a0) * i / 12; return [r * cos(a), r * sin(a)]; });
          for (const t of [0, PI]) { const h = blank(half, { z0: -0.1, z1: 0.1, bevel: 0.06, steps: 2 }); for (const q of [domed(h.top, [0, 0], r, 0.35), h.edge]) { q.rotateZ(t + PI / 2 + turn * PI / 180); out.add('soft', on(q)); } }
          const floor = new THREE.PlaneGeometry(2 * C.slot + 0.02, 2 * r); floor.rotateZ(turn * PI / 180); floor.translate(0, 0, 0.02); out.add('engraved', on(floor));
        } else {
          const R = 2.4, zc = 0.24 - R, a1 = Math.asin(r / R), cap = Array.from({ length: 7 }, (_, i) => { const a = a1 * (1 - i / 6); return [R * sin(a), zc + R * cos(a)]; });
          out.add('soft', on(lathe([[[r, -0.05], cap[0]], cap], { segs: 28 })));
        }
      }
    }
    if (own) for (const s of [-1, 1]) {
      // the lug that carries the hinge, up into the link over it [E]: hidden in the pictures
      const a = L.on(s * p, C.eyeR), b = L.on(s * p, 0), n = [0, 1].map((i) => (b[i] - a[i]) / C.eyeR), T = L.dir(s * p), v = (h) => max(...B.links.map((f) => { const y = a[0] + n[0] * h - f.P[0], z = a[1] + n[1] * h - f.P[1]; return abs(y * f.T[0] + z * f.T[1]) < f.len / 2 ? y * f.N[0] + z * f.N[1] : -9; }));
      let h = C.eyeR; while (h < 6 && v(h) < -0.6) h += 0.05;
      const at = (u, e) => [a[0] + T[0] * u + n[0] * e, a[1] + T[1] * u + n[1] * e], q = [at(-0.45, 0.5), at(0.45, 0.5), at(0.45, h), at(-0.45, h)]; let turn = 0; q.forEach((c, i) => { const e = q[(i + 1) % 4]; turn += c[0] * e[1] - e[0] * c[1]; }); if (turn < 0) q.reverse();
      bar(out, same, densify(q, 99, 0.05, 1), 0.3 - stem, stem - 0.3, cut, cut, { top: 'engraved', under: 'engraved', wall: 'engraved', nTop: 1 });
    }
    const face = own && o.pads === 'polished' ? F.polished : F.satin;      // [R] WSTA0129-6, WGTA0344-6: the small one is polished inside too
    group.add(...out.meshes({ satin: face, polished: F.polished, soft: F.soft, engraved: F.engraved, dark: F.dark }, 'clasp'));

    // the words, cut into the blades' insides: they read from 12 to 6 with their feet towards 9 o'clock. The solar clasps are plain (WSTA0122-7, WSTA0121-7).
    const ours = [];
    if (model.back !== 'must-solar') {
      const words = (text, mid, [, len, cap], turned = false) => {
        const H = cap * 1.7, wide = len + cap, W2 = 1024, H2 = Math.round(W2 * H / wide), c = document.createElement('canvas'); c.width = W2; c.height = H2;
        const x = c.getContext('2d'), u = W2 / wide; x.clearRect(0, 0, W2, H2); x.setTransform(u, 0, 0, -u, W2 / 2, H2 / 2);
        // a light lower lip, then the cut itself
        x.strokeStyle = 'rgba(255,255,255,0.4)'; sans(x, text, 0.03, -cap / 2 - 0.035, cap, len, 0.13); x.strokeStyle = own ? `#${F.engraved.color.clone().multiplyScalar(0.3).getHexString()}` : '#333437'; sans(x, text, 0, -cap / 2, cap, len, 0.135);
        const map = new THREE.CanvasTexture(c); map.colorSpace = THREE.SRGBColorSpace; map.anisotropy = min(8, renderer?.capabilities?.getMaxAnisotropy?.() || 1);
        const m = lifted(F.engraved.clone(), 0.12, 0.1); m.color.set(0xffffff); m.map = map; m.transparent = true; m.depthWrite = false; ours.push(map, m);
        const n = 16, P = [], N = [], U = [], I = [];
        for (let i = 0; i <= n; i++) { const t = mid + (i / n - 0.5) * wide, [y, z] = L.on(t, inner(t) + 0.02), T = L.dir(t); for (const j of [0, 1]) { P.push((j - 0.5) * H, y, z); N.push(0, T[1], -T[0]); U.push(turned ? 1 - i / n : i / n, turned ? 1 - j : j); } }
        for (let i = 0; i < n; i++) { const a = 2 * i; I.push(a, a + 2, a + 3, a, a + 3, a + 1); }
        const q = new THREE.BufferGeometry(); q.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); q.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); q.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); q.setIndex(I);
        const mesh = new THREE.Mesh(q, m); mesh.name = `clasp, ${text.toLowerCase()}`; mesh.renderOrder = 2; group.add(mesh);
      };
      if (own) words('SWISS MADE', -L.R.swiss[0], L.R.swiss, true);
      else { words('STAINLESS STEEL', -L.R.steel[0], L.R.steel); words('SWISS MADE', L.R.swiss[0], L.R.swiss); }
    }
    return { group, dispose() { for (const m of ours) m.dispose(); } };
  },
});
