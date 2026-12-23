// Tudor's folding clasp for a strap, closed: a satin shield over the strap, the polished bar engraved TUDOR, the frame whose two
// sides run on to the short piece's end, a satin plate with a scalloped edge inside the frame, and the blades folded under it all.
// The Black Bay Pro's hybrid strap and the Black Bay Chrono's brown leather strap both close with it.
//
// It is a function of figures and knows nothing of any watch or strap. A strap hands over:
//   width   the strap's width where the clasp sits, mm (Pro 16, Chrono about 17.7). Everything across follows from it.
//   place   (a, o) => [y, z]  a point of the clasp in the watch's own axes. a runs along the strap: 0 at the lower edge of the lettered bar,
//           growing towards the short piece (the one with the keepers), so the shield points to -a. o is the height off the skin:
//           0 where the straps' inside faces lie before and after the clasp. Every plate is bent along this line, as the real one is
//           curved for the wrist, so it must be smooth from CLASP.reach[0] to CLASP.reach[1].
//   low     the height of the long piece's inside face while it runs through the clasp, at least CLASP.room: the blades lie under it.
//   top     the height of its outside face there. The steel stands on it.
//   steel   { satin, shine } two steels that take vertex colours; M.brushedAO and M.polishedAO if left out
//   name    put before each mesh's name with a comma. The wrist view slides whatever shares the first word(s) of its name with the
//           short piece, so give the short piece's mesh name: the clasp then goes with it, as it does in life.
// WHERE THE STRAP MEETS IT: the short piece ends at a = CLASP.end, wrapped round the hinge bar (height CLASP.barO); the long piece lies
// between low and top from a = CLASP.level[0] to CLASP.level[1], and passes over the short one after that.
//
//   const { group, failures, triangles } = foldingClasp({ M, width: 16, place, low: 2.6, top: 4.9, name: 'strap 6' });
//
// Marks: [R] read off Tudor's band pictures (m79470-0003 and 79363n-0002, 28.4 px a mm, both at the same scale), [E] estimate. No picture
// of its inside was found: the blades are the plain pair such a clasp has, all [E].
import * as THREE from '../../vendor/three.module.js';
import { BRUSH_TILE, gridGeo, merge } from '../../kit/geo.js';
import { wordmark } from './marks.js';

export const CLASP = {
  rim: 1.65,                  // [R] the bar stands out this far beyond the strap each side: 19.3 on 16, 20.7 on 17.7
  bar: 4.6,                   // [R] the lettered bar's height
  frame: 10.0,                // [R] the frame's sides end here
  side: 0.88,                 // [R] and are this wide
  corner: 0.9,                // [R]
  plate: [4.72, 7.64, 8.2, 8.9],   // [R] the scalloped plate: lower edge, bottom of the two scoops, the point between them, its shoulders
  shield: [[-0.35, 1], [-1.6, 0.975], [-3.2, 0.905], [-4.2, 0.835], [-6.2, 0.672], [-8.1, 0.446], [-9.4, 0.25], [-10.1, 0.12], [-10.45, 0.03]],   // [R] a, half width as a share
  shieldIn: 1.0,              // [R] the shield's half width is this much less than the bar's
  scoop: [3.0, 1.25],         // [R] the polished thumb notch in the shield's upper edge: half its width, its depth
  text: [2.07, 11.7, 2.4],    // [R] cap height, width, middle of TUDOR
  rise: { bar: 1.2, plate: 0.75, shield: 1.0 },   // [E] heights of the outside faces over the strap
  sole: 0.55,                 // [E] the frame's sides reach down to here
  end: 9.0, barO: 0.95, barR: 0.75,               // [E] the hinge at the short piece's end
  far: -26.5,                 // [E] the hinge at the blades' other end
  room: 2.0,                  // [E] what the two blades take up
  level: [-12, 10.5], reach: [-28, 11],
};
const T = BRUSH_TILE;
const mix = (a, b, t) => a + (b - a) * t;
const curve = (P, x) => { let i = 0; while (i < P.length - 2 && x < P[i + 1][0]) i++; return mix(P[i][1], P[i + 1][1], Math.min(1, Math.max(0, (x - P[i][0]) / (P[i + 1][0] - P[i][0])))); };

export function foldingClasp({ M, width, place, low, top, steel = {}, name = 'clasp' }) {
  const C = CLASP, H = width / 2 + C.rim, grow = Math.sqrt((H - C.shieldIn) / 8.65), satin = [], shine = [], failures = [];
  const need = (ok, text) => { if (!ok) failures.push(text); };
  need(low >= C.room, `the strap lies ${low.toFixed(2)} off the skin in the clasp, the blades need ${C.room}`);
  need(top - low >= 1, `the strap is only ${(top - low).toFixed(2)} thick in the clasp`);
  for (let a = C.reach[0]; a < C.reach[1]; a += 0.5) {
    const p = place(a, 0), q = place(a + 0.5, 0), r = place(a, 1), d = Math.hypot(q[0] - p[0], q[1] - p[1]);
    if (Math.abs(d - 0.5) > 0.05 || Math.abs(Math.hypot(r[0] - p[0], r[1] - p[1]) - 1) > 1e-6) { failures.push(`the strap's line is not even at ${a.toFixed(1)}`); break; }
    if ((q[0] - p[0]) * (r[1] - p[1]) - (q[1] - p[1]) * (r[0] - p[0]) < 0) { failures.push('the clasp would be inside out: o must point away from the wrist'); break; }
  }

  const put = (list, ni, nj, at, flip = false, tone = 1) => list.push(gridGeo(ni, nj, (i, j, o) => { const [x, a, h] = at(i, j), p = place(a, h); o[0] = x; o[1] = p[0]; o[2] = p[1]; },
    (i, j, o) => { const [x, a, h] = at(i, j); o[0] = a / T; o[1] = (x + h) / T; }, { flip, color: (i, j, o) => { o[0] = o[1] = o[2] = tone; } }));
  /**
   * A plate: dom(s, t) -> [x, a], s and t 0 to 1, x growing with s and a with t. It stands from height o0 to o1, its edge cut back
   * by `cut` over `drop`, the cut in polished steel. under: its lower face's tone, 0 to leave it out.
   */
  const plate = (list, dom, o0, o1, { cut = 0.12, drop = cut, ns = 12, nt = 10, under = 0.6, wall = 0.8, edge = shine } = {}) => {
    const span = (p, q) => Math.hypot(q[0] - p[0], q[1] - p[1]);
    const inner = (s, t) => {
      const es = Math.min(0.42, cut / Math.max(1e-6, span(dom(0, t), dom(1, t)))), et = Math.min(0.42, cut / Math.max(1e-6, span(dom(s, 0), dom(s, 1))));
      return dom(es + s * (1 - 2 * es), et + t * (1 - 2 * et));
    };
    put(list, ns + 1, nt + 1, (i, j) => [...inner(i / ns, j / nt), o1]);
    if (under) put(list, ns + 1, nt + 1, (i, j) => [...dom(i / ns, j / nt), o0], true, under);
    for (const [n, st] of [[ns, (k) => [k, 0]], [nt, (k) => [1, k]], [ns, (k) => [1 - k, 1]], [nt, (k) => [0, 1 - k]]]) {   // anticlockwise from outside
      put(list, n + 1, 2, (i, j) => [...dom(...st(i / n)), j ? o1 - drop : o0], false, wall);
      put(edge, n + 1, 2, (i, j) => (j ? [...inner(...st(i / n)), o1] : [...dom(...st(i / n)), o1 - drop]));
    }
  };
  const box = (x0, x1, a0, a1) => (s, t) => [mix(x0, x1, s), mix(a0, a1, t)];
  /** A round bar across, from x0 to x1, with flat ends. */
  const rod = (list, a, o, r, x0, x1, tone = 0.8) => {
    const n = 20, at = (i) => [a + r * Math.cos(2 * Math.PI * i / n), o + r * Math.sin(2 * Math.PI * i / n)];
    put(list, n + 1, 2, (i, j) => [j ? x1 : x0, ...at(i)], false, tone);
    for (const [x, flip] of [[x1, true], [x0, false]]) put(list, n + 1, 2, (i, j) => [x, mix(a, at(i)[0], j ? 1 : 0.01), mix(o, at(i)[1], j ? 1 : 0.01)], flip, tone);
  };

  // --- outside: the bar, the frame's sides, the plate between them, the shield
  const face = top + C.rise.bar, r = C.corner, foot = (x) => { const d = Math.abs(x) - (H - r); return d > 0 ? r - Math.sqrt(Math.max(0, r * r - d * d)) : 0; };
  const across = (s) => { const q = 2 * s - 1; return H * Math.sign(q) * (1 - (1 - Math.abs(q)) ** 1.6); };     // closer together at the corners
  plate(shine, (s, t) => { const x = across(s); return [x, mix(foot(x), C.bar, t)]; }, top + 0.08, face, { ns: 32, nt: 8, cut: 0.16 });
  for (const q of [-1, 1]) {
    const x = [q * H, q * (H - C.side)].sort((a, b) => a - b), y = [q * (H - 0.02), q * (H - C.side)].sort((a, b) => a - b);
    plate(shine, box(...x, C.bar + 0.01, C.frame), C.sole, face - 0.02, { ns: 2, nt: 10, cut: 0.14 });
    plate(shine, box(...y, r * 0.75, C.bar + 0.02), C.sole, top + 0.1, { ns: 2, nt: 8, cut: 0.02 });
    rod(shine, C.end + 0.15, top - 0.1, 0.72, ...[q * (H - C.side - 0.06), q * (H - C.side - 0.66)].sort((a, b) => a - b), 0.9);     // [R] the knuckles beside the frame's ends
  }
  const [p0, pDip, pMid, pSide] = C.plate, W = H - C.side - 0.1;
  const scallop = (x) => { const u = Math.abs(x) / W; return u < 0.43 ? pDip + (pMid - pDip) * (1 - u / 0.43) ** 1.5 : pDip + (pSide - pDip) * Math.min(1, (u - 0.43) / 0.52) ** 1.9; };
  plate(satin, (s, t) => { const x = mix(-W, W, s); return [x, mix(p0, scallop(x), t)]; }, top + 0.05, top + C.rise.plate, { ns: 40, nt: 8, cut: 0.08 });
  const S = C.shield.map(([a, w]) => [a * (a < -0.5 ? grow : 1), w * (H - C.shieldIn)]), tip = S[S.length - 1][0];
  const shieldA = (t) => mix(tip, S[0][0], 1 - (1 - t) ** 1.0), wing = (t) => { const a = shieldA(t); let i = 0; while (i < S.length - 2 && a < S[i + 1][0]) i++;
    // a smooth curve through the readings (Catmull-Rom), so the edge shows no corners
    const [q0, q1, q2, q3] = [S[Math.max(0, i - 1)], S[i], S[i + 1], S[Math.min(S.length - 1, i + 2)]], u = (a - q1[0]) / (q2[0] - q1[0]), h = q2[0] - q1[0];
    const m1 = (q2[1] - q0[1]) / (q2[0] - q0[0]) * h, m2 = (q3[1] - q1[1]) / (q3[0] - q1[0]) * h, u2 = u * u, u3 = u2 * u;
    return Math.max(0.2, (2 * u3 - 3 * u2 + 1) * q1[1] + (u3 - 2 * u2 + u) * m1 + (3 * u2 - 2 * u3) * q2[1] + (u3 - u2) * m2); };
  const ease = (t) => 1 - Math.cos(t * Math.PI / 2);              // rows close together at the point
  plate(satin, (s, t) => { const v = ease(t), w = wing(v); return [mix(-w, w, s), shieldA(v)]; }, top + 0.06, top + C.rise.shield, { ns: 16, nt: 36, cut: 0.17 });
  // the dark line between bar and shield is the space between them; the thumb notch is a polished hollow, drawn on the satin face
  put(shine, 25, 4, (i, j) => { const u = i / 12 - 1, a1 = S[0][0] - 0.17; return [u * C.scoop[0], a1 - C.scoop[1] * (1 - u * u) * (1 - j / 3) + 0.0, top + C.rise.shield + 0.014]; });

  // TUDOR, cut into the bar: shown as its satin floor, a hair over the polished face
  const words = wordmark(C.text[0], C.text[1]).map((g) => {
    const p = g.attributes.position, n = g.attributes.normal, uv = g.attributes.uv, c = new Float32Array(3 * p.count).fill(0.42), up = face + 0.02;
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i), a = p.getY(i) + C.text[2], q = place(a, up), o = place(a, up + 1);
      p.setXYZ(i, x, q[0], q[1]); n.setXYZ(i, 0, o[0] - q[0], o[1] - q[1]); uv.setXY(i, a / T, x / T);
    }
    g.setAttribute('color', new THREE.BufferAttribute(c, 3));
    return g;
  });

  // --- inside, all [E]: the long blade against the wrist, the short arm folded on it, a hinge bar at each end
  const wide = width / 2 - 1.5;
  plate(satin, box(-wide, wide, C.far, C.end), 0.05, 0.95, { ns: 4, nt: 44, cut: 0.15, under: 1 });
  plate(satin, box(-wide + 0.9, wide - 0.9, C.far + 0.4, 3.5), 1.03, 1.85, { ns: 4, nt: 36, cut: 0.1, under: 0.4 });
  rod(shine, C.end, C.barO, C.barR, -H + 0.12, H - 0.12);
  rod(shine, C.far, C.barO, C.barR, -wide - 0.35, wide + 0.35);

  const group = new THREE.Group(), add = (list, mat, what) => { const m = new THREE.Mesh(merge(list), mat); m.name = `${name}, ${what}`; m.castShadow = m.receiveShadow = true; group.add(m); return m; };
  group.name = 'clasp';
  add(satin, steel.satin || M.brushedAO, 'clasp satin');
  add(shine, steel.shine || M.polishedAO, 'clasp polished');
  add(words, steel.satin || M.brushedAO, 'clasp lettering').castShadow = false;
  let triangles = 0;
  group.traverse((o) => { if (o.isMesh) triangles += o.geometry.index.count / 3; });
  return { group, failures, triangles };
}
