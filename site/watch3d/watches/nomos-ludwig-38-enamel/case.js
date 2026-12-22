// The Ludwig's mid-case from z 0 to D.bandTop, polished all over: one upright band that rolls under into a smooth bowl, four straight
// slab lugs that grow out of it, the round boss the crown stands on, the spring bars, and a dark inside that lets no light through.
// Where a lug or the boss meets the bowl a ball is rolled along the corner: it touches both faces, so the skin of its path is a true fillet.
// Read off the side picture of refs. 234 and 235 (55.6 px a mm at the lug), the steel back's picture and detail_2 (the lug's root).
// One lug is worked out and set at all four corners; surf() turns every triangle to agree with its normals, so none is inside out.
import * as THREE from '../../vendor/three.module.js';
import { lathe, merge, TAU } from '../../kit/geo.js';

const mix = (a, b, t) => a + (b - a) * t, clamp = (v, a, b) => Math.min(b, Math.max(a, v)), smooth = (t) => { const c = clamp(t, 0, 1); return c * c * (3 - 2 * c); };
const span = (a, b, n) => Array.from({ length: n + 1 }, (_, i) => mix(a, b, i / n));
const unit = (v) => { const l = Math.hypot(...v) || 1; return v.map((c) => c / l); };

/** A surface from a grid of [point, normal, grey] rows. The normals are given, and each triangle is wound to face the way they point. */
export function surf(rows, { closedI = false, closedJ = false, sx = 1, sy = 1 } = {}) {
  const ni = rows.length, nj = rows[0].length, P = [], N = [], C = [], idx = [];
  for (const row of rows) for (const [p, n, c = 1] of row) { P.push(p[0] * sx, p[1] * sy, p[2]); N.push(...unit([n[0] * sx, n[1] * sy, n[2]])); C.push(c, c, c); }
  const tri = (a, b, c) => {
    const [A, B, D] = [a, b, c].map((k) => k * 3), u = [0, 1, 2].map((k) => P[B + k] - P[A + k]), v = [0, 1, 2].map((k) => P[D + k] - P[A + k]);
    const f = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]];
    if (Math.hypot(...f) < 1e-10) return;
    const s = f[0] * (N[A] + N[B] + N[D]) + f[1] * (N[A + 1] + N[B + 1] + N[D + 1]) + f[2] * (N[A + 2] + N[B + 2] + N[D + 2]);
    if (s >= 0) idx.push(a, b, c); else idx.push(a, c, b);
  };
  for (let i = 0; i < (closedI ? ni : ni - 1); i++) for (let j = 0; j < (closedJ ? nj : nj - 1); j++) {
    const i1 = (i + 1) % ni, j1 = (j + 1) % nj, a = i * nj + j, b = i1 * nj + j, c = i1 * nj + j1, d = i * nj + j1;
    tri(a, b, c); tri(a, c, d);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array(P.length / 3 * 2), 2)); g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3));
  g.setIndex(idx);
  return g;
}

// ------------------------------------------------------------------------------------------ the bowl, and the ball rolled along it

function makeBowl(D) {
  const line = span(0, 1, 160).map((t) => { const z = D.bandTop * t * t; return [D.bowlR(z), z]; }), far = [...line, [line[line.length - 1][0], D.bandTop + 3]];
  const out = far.map((_, i) => { const a = far[Math.max(0, i - 1)], b = far[Math.min(far.length - 1, i + 1)]; return unit([b[1] - a[1], a[0] - b[0]]); });
  /** Signed distance of a point outside the bowl, and the way out from it. */
  const away = (p) => {
    const r = Math.hypot(p[0], p[1]); let best = 1e9, n = null, side = 1;
    for (let i = 0; i + 1 < far.length; i++) {
      const [a, b] = [far[i], far[i + 1]], dx = b[0] - a[0], dz = b[1] - a[1], t = clamp(((r - a[0]) * dx + (p[2] - a[1]) * dz) / (dx * dx + dz * dz), 0, 1);
      const x = a[0] + dx * t, z = a[1] + dz * t, d = Math.hypot(r - x, p[2] - z);
      if (d < best) { best = d; n = unit([mix(out[i][0], out[i + 1][0], t), mix(out[i][1], out[i + 1][1], t)]); side = (r - x) * dz - (p[2] - z) * dx >= 0 ? 1 : -1; }
    }
    return { d: side * best, n: [n[0] * p[0] / r, n[0] * p[1] / r, n[1]] };
  };
  /** The fillet between the bowl and a face at(u, w) -> [point, normal] that leaves it as w grows: rows round u, STEPS across. */
  const STEPS = 10, fillet = (us, at, ball, w0, w1) => us.map((u) => {
    const R = ball(u), centre = (w) => { const [p, n] = at(u, w); return p.map((v, k) => v + R * n[k]); };
    let a = w0, b = w1; for (let k = 0; k < 34; k++) { const m = (a + b) / 2; if (away(centre(m)).d < R) a = m; else b = m; }
    const c = centre(b), from = at(u, b)[1], to = away(c).n;
    return span(0, 1, STEPS).map((t) => { const n = unit(from.map((v, k) => mix(v, to[k], t))); return [c.map((v, k) => v - R * n[k]), n]; });
  });
  return { line, fillet };
}

// ------------------------------------------------------------------------------------------ the lug

const EDGE = 0.13;                       // NOT IN DIMS: [R] detail_2 and the side picture, the soft line along a lug's edges is 0.1 to 0.15 wide
const CROWN = 0.02;                      // NOT IN DIMS: [E] how far a lug's top is higher in the middle

/**
 * The lug's side outline from its root on top, round the tip, to its root below, evenly spaced and evened out: [y, z, ny, nz]. The points in
 * dims.js were read to 0.02, which a mirror would show as ripples, so they are averaged: widely along the lug, narrowly round its tip.
 */
function lugLine(D) {
  const ext = (a, b, y) => [y, a[1] + (b[1] - a[1]) / (b[0] - a[0]) * (y - a[0])], T = D.lugTop, B = D.lugFoot, STEP = 0.04;
  const raw = [ext(T[0], T[2], 13.2), ext(T[0], T[2], 14.4), ...T, ...D.lugEnd.slice(1, -1), ...[...B].reverse(), ext(B[0], B[2], 13.4), ext(B[0], B[2], 12.6)];
  const curve3 = new THREE.CatmullRomCurve3(raw.map(([y, z]) => new THREE.Vector3(y, z, 0)), false, 'centripetal'), n = Math.round(curve3.getLength() / STEP);
  curve3.arcLengthDivisions = 2000; curve3.updateArcLengths();
  let line = curve3.getSpacedPoints(n).map((p) => [p.x, p.y]);
  const wide = line.map(([y, z]) => mix(0.7, 0.13, smooth((y - (z > -0.6 ? 20.4 : 19.9)) / 2.1)));
  line = line.map((p, i) => {
    const s = wide[i] / STEP, m = Math.min(Math.ceil(3 * s), i, n - i); let k = 0, y = 0, z = 0;
    for (let j = -m; j <= m; j++) { const w = Math.exp(-0.5 * (j / s) ** 2); k += w; y += w * line[i + j][0]; z += w * line[i + j][1]; }
    return [y / k, z / k];
  });
  const reach = Math.max(...line.map((p) => p[0])); line = line.map(([y, z]) => [y + (D.lugTip - reach) * smooth((y - 21) / 2.5), z]);
  // fewer points where it is nearly straight
  const out = []; let turn = 1;
  const tilt = (i) => Math.atan2(line[Math.min(n, i + 1)][1] - line[Math.max(0, i - 1)][1], line[Math.min(n, i + 1)][0] - line[Math.max(0, i - 1)][0]);
  let last = 0; for (let i = 0; i <= n; i++) {
    let d = tilt(i) - tilt(last); if (d > Math.PI) d -= TAU; if (d < -Math.PI) d += TAU;
    turn = Math.abs(d); if (i === 0 || i === n || turn > 0.075 || i - last >= 11) { const a = tilt(i); out.push([...line[i], -Math.sin(a), Math.cos(a)]); last = i; }
  }
  // what lies inside the case stays under its top, or it would come up through the dial
  const seen = out.filter(([y, z]) => !(y < 14.9 && z > 2)).map(([y, z, ny, nz]) => [y, Math.min(z, D.bandTop - 0.03), ny, nz]);
  return { line: seen, dense: line, tip: line.reduce((b, p, i) => (p[0] > line[b][0] ? i : b), 0) };
}

function makeLug(D, bowl) {
  const { line, dense, tip } = lugLine(D), half = (D.lugOut - D.lugIn) / 2, mid = (D.lugOut + D.lugIn) / 2, flat = half - EDGE;
  // --- the skin: round the outline, across the width with both edges rolled over
  const across = [...span(-Math.PI / 2, 0, 5).map((a) => [-flat + EDGE * Math.sin(a), EDGE * (1 - Math.cos(a)), a]), ...span(-flat, flat, 6).slice(1, -1).map((x) => [x, 0, 0]), ...span(0, Math.PI / 2, 5).map((a) => [flat + EDGE * Math.sin(a), EDGE * (1 - Math.cos(a)), a])];
  const skin = line.map(([y, z, ny, nz]) => across.map(([x, d, a]) => {
    const f = clamp(x / flat, -1, 1), up = CROWN * (1 - f * f), lean = Math.abs(x) < flat + 1e-6 ? 2 * CROWN * f / flat : 0, s = Math.sin(a) + lean;
    return [[mid + x, y + ny * (up - d), z + nz * (up - d)], [s, ny * Math.cos(a), nz * Math.cos(a)]];
  }));
  // --- the flanks, flat, from the outline in to the hole; their normals fan out by a hair, as a hand-polished face's do
  const inset = line.map(([y, z, ny, nz]) => [y - ny * EDGE, z - nz * EDGE]), HOLE = D.barHole + 0.05, about = (r, a) => [D.barY + r * Math.cos(a), D.barZ + r * Math.sin(a)];
  const on2 = (side, [y, z], up = 0) => [[mid + side * (half + up), y, z], [side, 0.006 * (y - 19.5), 0.012 * (z + 0.45 * (y - 19.5))]], round = span(0, TAU, 64).slice(0, -1);
  const flank = (side) => inset.map(([y, z]) => { const h = about(HOLE + 0.08, Math.atan2(z - D.barZ, y - D.barY)); return [0, 0.12, 0.28, 0.46, 0.66, 0.84, 1].map((t) => on2(side, [mix(y, h[0], t), mix(z, h[1], t)])); });
  // --- the hole right through: a round collar over the flank's coarse inner edge, the mouth broken by 0.05, and the dark bore
  const collar = [HOLE + 0.2, HOLE].map((r) => round.map((a) => on2(1, about(r, a), 0.002)));
  const mouth = span(0, 1, 5).map((t) => { const q = t * Math.PI / 2; return round.map((a) => [[mid + half + 0.002 - 0.05 * (1 - Math.cos(q)), ...about(HOLE - 0.05 * Math.sin(q), a)], [Math.cos(q), -Math.sin(q) * Math.cos(a), -Math.sin(q) * Math.sin(a)]]); });
  const bore = [half - 0.045, -half].map((x) => round.map((a) => [[mid + x, ...about(D.barHole, a)], [0, -Math.cos(a), -Math.sin(a)]]));
  // --- the root. The lug's own section at y, walked round from the middle of its top: outside, below, inside
  const upper = dense.slice(0, tip + 1), lower = dense.slice(tip).reverse(), on = (list, y) => {
    let a = 0, b = list.length - 1; while (b - a > 1) { const m = (a + b) >> 1; if (list[m][0] < y) a = m; else b = m; }
    const t = (y - list[a][0]) / (list[b][0] - list[a][0]), s = (list[b][1] - list[a][1]) / (list[b][0] - list[a][0]), l = Math.hypot(1, s); return [mix(list[a][1], list[b][1], t), -s / l, 1 / l];
  };
  const section = [];         // [kind, place]: 0 top, 1 an edge's round, 2 a flank, 3 the underside
  const put = (kind, list, side) => list.forEach((t) => section.push({ kind, t, side }));
  put('face', span(0, 1, 5).slice(0, -1), 1); put('edge', span(0, 1, 8).slice(0, -1), [1, 1]); put('flank', span(0, 1, 24).slice(0, -1), 1); put('edge', span(1, 0, 8).slice(0, -1), [1, -1]);
  put('face', span(1, -1, 10).slice(0, -1), -1); put('edge', span(0, 1, 8).slice(0, -1), [-1, -1]); put('flank', span(1, 0, 40).slice(0, -1), -1); put('edge', span(1, 0, 8).slice(0, -1), [-1, 1]); put('face', span(-1, 0, 5).slice(0, -1), 1);
  const at = (u, y) => {
    const { kind, t, side } = section[u], [zt, ty, tz] = on(upper, y), [zf, fy, fz] = on(lower, y);
    if (kind === 'flank') return [[mid + side * half, y, mix(zt - EDGE, zf + EDGE, t)], [side, 0, 0]];
    const top = (kind === 'face' ? side : side[1]) > 0, z = top ? zt : zf, ny = top ? ty : -fy, nz = top ? tz : -fz;
    if (kind === 'face') { const c = CROWN * (1 - t * t); return [[mid + t * flat, y + ny * c, z + nz * c], [0, ny, nz]]; }
    const a = t * Math.PI / 2, d = EDGE * (1 - Math.cos(a)); return [[mid + side[0] * (flat + EDGE * Math.sin(a)), y - ny * d, z - nz * d], [side[0] * Math.sin(a), ny * Math.cos(a), nz * Math.cos(a)]];
  };
  // NOT IN DIMS: the fillets' radii. [R] detail_2 and the back's picture: 0.35 in the corner towards the strap, hardly any (0.05 to 0.1) elsewhere
  const ball = section.map(({ kind, t, side }) => {
    if (kind === 'flank') return side > 0 ? 0.09 : 0.11 + 0.24 * smooth(Math.min(t, 1 - t) / 0.4);
    return kind === 'edge' ? mix(0.06, side[0] > 0 ? 0.09 : 0.11, smooth(t)) : 0.06;
  });
  const root = bowl.fillet(section.map((_, i) => i), at, (u) => ball[u], 13.4, 19);
  return { skin, flanks: [flank(1), flank(-1)], rings: [collar, mouth], bore, root };
}

// ------------------------------------------------------------------------------------------ the part

export async function buildCase({ F, D, report }) {
  const group = new THREE.Group(), bowl = makeBowl(D), steel = [], shaded = [], dark = []; group.name = 'case';
  // --- the bowl, from the lip beside the back's seam up to the joint under the bezel, both edges just broken
  const LIP = D.backR + 0.07, TOP = D.bandTop, R = D.caseR, up = bowl.line.filter((_, i) => i % 4 === 0 || i < 12).filter(([, z]) => z < TOP - 0.05);
  steel.push(lathe([[[LIP, 0.06], [LIP + 0.02, 0.018], [LIP + 0.06, 0], ...up, [R, TOP - 0.04]], [[R, TOP - 0.04], [R - 0.012, TOP - 0.012], [R - 0.04, TOP]], [[R - 0.04, TOP], [R - 0.7, TOP]]], { segs: 288, shade: () => 1 }));
  dark.push(lathe([[[LIP, 0.5], [LIP, 0.055]]], { segs: 288, shade: () => 1 }));

  // --- the lugs
  const lug = makeLug(D, bowl);
  for (const sx of [1, -1]) for (const sy of [1, -1]) {
    const o = { sx, sy };
    steel.push(surf(lug.skin, o), surf(lug.root, { ...o, closedI: true }), ...lug.flanks.map((f) => surf(f, { ...o, closedI: true })), ...lug.rings.map((f) => surf(f, { ...o, closedJ: true })));
    dark.push(surf(lug.bore, { ...o, closedJ: true }));
  }

  // --- the crown's boss: a round post as wide as D.bossR whose end is rolled over, level with the band's widest
  const END = R + 0.03, SOFT = 0.34;     // NOT IN DIMS: [R] the back's picture, crown side: the boss ends 18.77 out, its edge rolled over by 0.3 to 0.4
  const LOW = 1.56;                      // NOT IN DIMS: [R] the same picture: the boss fades into the bowl at radius 16.7, where the bowl is 0.15 up, so it reaches only this far below its middle
  const s0 = END - SOFT - 14, s1 = s0 + SOFT * Math.PI / 2, post = (u, w) => {          // w: the way along it from x 14, round the edge and in over the end
    const back = clamp((s0 - w) / 1.5, 0, 1.4), a = clamp((w - s0) / SOFT, 0, Math.PI / 2), r = D.bossR - 0.08 * back * back - SOFT * (1 - Math.cos(a)) - Math.max(0, w - s1), x = 14 + Math.min(w, s0) + SOFT * Math.sin(a);
    const c = Math.cos(u), s = Math.sin(u), k = s < 0 ? LOW / D.bossR : 1, l = Math.hypot(c, s / k), lean = back > 0 && back < 1.4 ? -0.16 * back / 1.5 : Math.sin(a);
    return [[x, r * c, D.crownZ + k * r * s], [lean, Math.cos(a) * c / l, Math.cos(a) * s / k / l]];
  };
  const turn = span(0, TAU, 128).slice(0, -1), ways = [2.05, 2.3, ...span(2.6, s0, 9), ...span(s0, s1, 8).slice(1), s1 + 0.3, s1 + 0.75];
  steel.push(surf(ways.map((w) => turn.map((u) => post(u, w))), { closedJ: true }));
  const under = (u) => mix(0.12, 0.9, smooth(-Math.sin(u)));                             // NOT IN DIMS: [R] the same picture: a soft fading below; [E] a corner of 0.12 beside and above
  steel.push(surf(bowl.fillet(turn, post, under, 0.5, s1 + 0.2), { closedI: true }));

  // --- the spring bars: a tube between the lugs, stepped down to the ends that stand in the holes
  const pin = 0.44, end = D.lugOut - 0.16, body = D.lugIn - 0.12, r = D.barR;  // NOT IN DIMS: [R] side picture: the end is 0.45 in radius, domed and polished; [E] 0.16 below the flank
  const side = [span(0, 1, 9).map((t) => { const a = t * Math.PI / 2; return [pin * Math.sin(a), end - 0.12 * (1 - Math.cos(a))]; }), [[pin, end - 0.12], [pin, body]], [[pin, body], [r - 0.08, body]], [[r - 0.08, body], [r - 0.02, body - 0.03], [r, body - 0.1]], [[r, body - 0.1], [r, 0]]];
  for (const sy of [1, -1]) for (const sx of [1, -1]) {
    const g = lathe(side.map((run) => [...run].reverse()), { segs: 48, shade: (q, z) => (z > body && z < end - 0.13 ? 0.45 : 1) }); g.rotateY(sx * Math.PI / 2); g.translate(0, sy * D.barY, D.barZ); shaded.push(g);
  }

  // --- the dark inside: a floor over the back, a well round the movement, a ceiling under the dial, and the wall behind it
  const well = D.windowR + 0.1, roof = D.dialTop - D.dialT - 0.06, wall = R - 0.7;
  dark.push(lathe([[[well, 0.3], [LIP + 0.2, 0.3]].reverse(), [[well, roof], [well, 0.3]], [[wall, roof], [well, roof]], [[wall, TOP], [wall, roof]]], { segs: 160, shade: () => 1 }));

  const add = (list, m, name) => { const o = new THREE.Mesh(merge(list), m); o.name = name; o.castShadow = o.receiveShadow = true; group.add(o); };
  add(steel, F.steel, 'case polished'); add(shaded, F.steelAO, 'spring bars'); add(dark, F.dark, 'case inside');

  const triangles = group.children.reduce((n, m) => n + m.geometry.index.count / 3, 0), box = new THREE.Box3().setFromObject(group), low = Math.min(...D.lugEnd.map((p) => p[1]));
  const need = (ok, text) => { if (!ok) report.warnings.push(`case: ${text}`); };
  need(triangles <= 110000, `${triangles} triangles, over 110000`);
  need(Math.abs(box.max.y - D.lugTip) < 0.03 && Math.abs(box.min.y + D.lugTip) < 0.03, `the lugs reach y ${box.max.y.toFixed(2)}`);
  need(Math.abs(box.min.z - low) < 0.08 && Math.abs(box.max.z - TOP) < 0.02, `the case runs from z ${box.min.z.toFixed(2)} to ${box.max.z.toFixed(2)}`);
  report.case = { triangles };
  return { group };
}
