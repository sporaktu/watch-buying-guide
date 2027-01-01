// The metal of the head: the middle case with its bulging flank and four lugs, the bezel with its flat slope, the ring and the wall down
// to the dial. The engraved version cuts its pattern (engraving.js) into the same faces. All measures in mm, from the size's dims.js.
import * as THREE from '../../vendor/three.module.js';
import { around, builder, cross, curve, engraved, halfSide, lip, mix, panel, sharpAt, surface, unit } from './shape.js';
import { flankLeaves, slopePanels } from './engraving.js';

// The flank's section, from the back plate's joint up to the edge under the collar: [share of the way in from D.middle to D.line, z]. [R] two
// slanted pictures of H36149710 whose cameras were solved, and its back
const SECTION = [[1.13, 0], [0.85, 0], [0.6, 0.02], [0.36, 0.09], [0.16, 0.24], [0.05, 0.5], [0, 0.95], [0.02, 1.25], [0.1, 1.58], [0.25, 1.86], [0.5, 2.1], [0.9, 2.31]];
const COLLAR = 2.53, GROOVE = 2.6, FOOT = 0.13;      // [R] the collar's top; the bezel's foot, and how far it stands inside D.line
const SEAT = 3.66, LEDGE = 0.2, SEAL = 0.05;         // [E] the ledge under the crystal; the gap for its seal
const LUG_EASE = 0.12, INSIDE_EASE = 0.07, FLARE = 0.26;        // [R] the lug's rounded long edges; the hollow where its outer side leaves the case
const COLLARS = [[2.31, 0.9, 1.39], [2.44, 0.96, 0.9], [2.5, 1, 0.4], [2.53, 1.05, 0.4]];       // the collar: [z, share of the way to D.line, its corner radius]

// NOT IN DIMS: read again on Hamilton's fronts, each scaled and centered on its own minute track, and through the two solved cameras.
const READ = {
  34: { middle: [16.93, 16.65, 18.75], slopeIn: [14.4, 14.4, 16.2], slopeOut: [15.85, 15.85, 17.68], glass: [13.87, 13.87, 15.6], dialOpen: [13.35, 13.35, 15.0], slopeZ: 3.65, recess: { at: 16.3, r: 1.85, lean: 1 } },
  30: { middle: [15.08, 14.87, 17.0], slopeOut: [14.1, 14.12, 15.92], slopeZ: 3.65, recess: { at: 14.42, r: 1.85, lean: 1 } },
};
/** The lines and heights the head is built on: the size's own, with the figures read again. */
export const headOf = (size) => ({ ...size.D, ...READ[size.over.across] });

const steps = (from, to, step) => { const n = Math.max(1, Math.round((to - from) / step)); return Array.from({ length: n + 1 }, (_, i) => from + ((to - from) * i) / n); };
const grow = (L, d) => [L[0] + d, L[1] + d, L[2] + d * 1.12];

export default (size) => {
  const D = headOf(size), run = around(D.middle, D.middleRound), sec = curve(SECTION, [D.middle[0] - D.line[0], 1]), W = sec.length;
  const level = (f) => mix(D.middle, D.line, f), round = (f) => D.middleRound - 0.9 * f;
  /** The flank: s along the case from the middle of side q, h up its section. */
  const flankAt = (q) => surface((s, h) => { const [f, z] = sec.at(h); return [...run.at(level(f), round(f), q, s), z]; }, { b: [0, W] });
  const bound = [run.S[0] + run.K + 2.7, run.S[1] + run.K - 2.7 + 0];          // the seams between the four sides lie under the lugs
  bound[1] = run.S[0] + run.S[1] + run.K - bound[0];

  // ---- bezel: rows across it, each a function of side and place, with rounded edges between flat faces
  /** knots: [[line, z, tangent length of the round edge]]; gives the rows of every flat face and of every round edge in turn. */
  function profile(knots) {
    const at = (k, q, t) => [...sharpAt(knots[k][0], q, t), knots[k][1]], sub = (a, b) => a.map((v, i) => v - b[i]);
    const off = (k, to, q, t) => { const a = at(k, q, t), d = unit(sub(at(to, q, t), a)); return a.map((v, i) => v + d[i] * (knots[k][2] || 0)); };
    const face = (k) => { const d = (q, t) => sub(at(k + 1, q, t), at(k, q, t)); return [{ p: (q, t) => off(k, k + 1, q, t), d }, { p: (q, t) => off(k + 1, k, q, t), d }]; };
    const edge = (k, n = 5) => Array.from({ length: n + 1 }, (_, i) => {
      const u = i / n, p = (q, t) => { const a = off(k, k - 1, q, t), b = at(k, q, t), c = off(k, k + 1, q, t), d0 = unit(sub(b, a)), d1 = unit(sub(c, b)), w = Math.sqrt((1 + d0[0] * d1[0] + d0[1] * d1[1] + d0[2] * d1[2]) / 2), A = (1 - u) ** 2, B = 2 * w * u * (1 - u), C = u * u; return a.map((v, j) => (A * v + B * b[j] + C * c[j]) / (A + B + C)); };
      return { p, d: (q, t) => { const d0 = unit(sub(at(k, q, t), at(k - 1, q, t))), d1 = unit(sub(at(k + 1, q, t), at(k, q, t))), m = Math.acos(Math.min(1, d0[0] * d1[0] + d0[1] * d1[1] + d0[2] * d1[2])), a = Math.sin((1 - u) * m), b = Math.sin(u * m); return d0.map((v, j) => v * a + d1[j] * b); } };
    });
    return { face, edge, off };
  }
  const T32 = steps(-1, 1, 1 / 16);
  const band = (out, rows) => { for (let q = 0; q < 4; q++) out.grid(rows.map(({ p, d }) => T32.map((t) => { const e = 1e-3, a = p(q, Math.max(-1, t - e)), b = p(q, Math.min(1, t + e)); return { p: p(q, t), n: unit(cross(b.map((v, i) => v - a[i]), d(q, t))) }; }))); };

  function bezel(model, trim, black) {
    const cut = model.case === 'engraved', foot = grow(D.line, -FOOT), mouth = grow(D.glass, SEAL), lipLine = grow(D.glass, -LEDGE);
    const K = profile([[grow(D.line, -0.75), GROOVE, 0], [foot, GROOVE, 0.06], [D.slopeOut, D.slopeZ, cut ? 0.05 : 0.3], [D.slopeIn, D.ringZ, 0.04], [mouth, D.ringZ, 0.05], [mouth, SEAT, 0], [lipLine, SEAT, 0.03], [D.dialOpen, D.dialZ - 0.05, 0]]);
    const wall = builder(), slope = builder(), ring = builder(), inner = builder();
    for (const r of [K.face(0), K.edge(1), K.face(1), K.edge(2)]) band(wall, r);
    for (const r of [K.edge(3), K.face(3), K.edge(4), K.face(4)]) band(ring, r);
    for (const r of [K.face(5), K.edge(6), K.face(6)]) band(inner, r);
    if (!cut) band(slope, K.face(2));
    else {
      const half = [0, 1].map((q) => (halfSide(D.slopeOut, q) + halfSide(D.slopeIn, q)) / 2), a = K.off(3, 2, 0, 0), b = K.off(2, 3, 0, 0), wide = Math.hypot(a[0] - b[0], a[2] - b[2]);
      for (let q = 0; q < 4; q++) {
        const L = half[q & 1], surf = surface((x, y) => mix(K.off(3, 2, q, x / L), K.off(2, 3, q, x / L), y / wide), { a: [-L, L], flip: true });
        engraved({ steel: slope, black, surf, flip: true, outer: [[-L, 0], [L, 0], [L, wide], [-L, wide]], cuts: slopePanels(L, wide), lines: [T32.map((t) => t * L), [0, wide]] });
      }
    }
    return { wall, slope, ring, inner };
  }

  // ---- middle case
  /** The cone bored into the flank for the crown: its edge on the flank as a closed loop in (s, h), and the far point of each on its flat seat. */
  function recess() {
    const { at, r, lean } = D.recess, surf = flankAt(0), cz = D.crownZ, reach = (s, h) => { const p = surf(s, h).p; return p[0] - at - Math.max(0, (Math.hypot(p[1], p[2] - cz) - r) * lean); };
    const root = (f, lo, hi) => { const up = f(lo) > 0; for (let i = 0; i < 40; i++) { const m = (lo + hi) / 2; if (f(m) > 0 === up) lo = m; else hi = m; } return (lo + hi) / 2; };
    const mid = W * 0.5, low = (s) => Math.max(0.03, root((h) => reach(s, h), mid, 0)), high = (s) => Math.min(W - 0.03, root((h) => reach(s, h), mid, W)), wide = (h) => root((s) => reach(s, h), 0, 4);
    const h0 = low(0) + 0.02, h1 = high(0) - 0.02, side = steps(h0, h1, 0.11).map((h) => [wide(h), h]), flat = (h, s) => steps(-1, 1, 0.25).slice(1, -1).map((k) => k * s).map((x) => [x, h(x)]);
    const loop = [...flat(low, side[0][0]), ...side, ...flat(high, side[side.length - 1][0]).reverse(), ...side.map(([s, h]) => [-s, h]).reverse()];
    const far = loop.map(([s, h]) => { const p = surf(s, h).p, y = p[1], z = p[2] - cz, l = Math.hypot(y, z), k = Math.min(1, r / l); return [at - 0.002, y * k, cz + z * k]; });
    return { loop, far };
  }

  function middle(model, black) {
    const flank = builder(), collar = builder(), groove = builder(), seat = builder(), hole = recess(), cut = model.case === 'engraved';
    const H = [0, W * 0.1, ...steps(W * 0.17, W * 0.41, W * 0.04), ...steps(W * 0.41, W, W * 0.085).slice(1)];
    for (let q = 0; q < 4; q++) {
      const B = bound[q & 1], flat = run.S[q & 1] - 0.15, bend = run.S[q & 1] + run.K + 0.15, s = bend < B ? [...steps(-B, -bend, 1), ...steps(-bend, -flat, 0.25).slice(1), ...steps(-flat, flat, 1).slice(1), ...steps(flat, bend, 0.25).slice(1), ...steps(bend, B, 1).slice(1)] : steps(-B, B, 1), surf = flankAt(q), lines = [s, H], holes = q ? [] : [hole.loop];
      engraved({ steel: flank, black, surf, outer: [[-B, 0], [B, 0], [B, W], [-B, W]], holes, cuts: cut ? flankLeaves(q, hole.loop, B) : [], lines });
      if (!q) { const edge = lip(seat, surf, hole.loop, lines, hole.far, { flip: false }); panel(seat, edge, (p) => [p[1], p[2]], [1, 0, 0]); }
      const row = (f, z, r, n) => s.map((x) => { const p = run.at(level(f), r, q, x), a = run.at(level(f), r, q, x - 2e-3), b = run.at(level(f), r, q, x + 2e-3), o = unit([b[1] - a[1], a[0] - b[0], 0]); return { p: [...p, z], n: unit([o[0] * n[0], o[1] * n[0], n[1]]) }; });
      const slope = 0.1 * (D.middle[0] - D.line[0]) / (COLLAR - SECTION[SECTION.length - 1][1]);
      collar.grid([row(0.9, SECTION[SECTION.length - 1][1], round(0.9), [1, slope]), row(0.96, COLLAR - 0.09, 0.9, [1, slope]), row(1, COLLAR - 0.03, 0.4, [1, slope]), row(1.02, COLLAR - 0.009, 0.4, [0.7, 0.7]), row(1.05, COLLAR, 0.4, [0, 1]), row(1.9, COLLAR, 0.4, [0, 1])]);
      collar.grid([row(1.7, 0.06, 1.2, [0, -1]), row(1.13, 0, round(1.13), [0, -1])]);
      groove.grid([row(1.75, COLLAR - 0.05, 0.4, [1, 0]), row(1.75, GROOVE + 0.05, 0.4, [1, 0])]);
    }
    return { flank, collar, groove, seat };
  }

  // ---- lugs: one is built, at 1 o'clock; the others are its mirror images
  function lugs() {
    const out = builder(), { inner, tipOut } = D.lug, tip = D.lugTip, y0 = D.lug.baseY - 0.5, rootZ = D.lugTop[0][0];
    const gap = D.lugTop[1][0];                        // [R] the top runs level to the bezel's joint, the under side merges with the case's own
    const upper = [[y0, 2.575], [gap - 0.45, 2.57], [gap + 0.35, 2.52], ...D.lugTop.slice(2)], under = [...D.lugUnder.slice(2)].reverse().concat([[D.lugUnder[1][0] + 0.15, 0.17], [rootZ + 0.5, 0.13], [y0, 0.07]]);
    const side = curve([...upper, ...under]), mid = side.stops[upper.length - 1] + 0.28;
    // plan: straight outer side leaning out towards the case
    const x1 = D.lug.tipOut, lean = (D.lug.base - 0.3 - x1) / (tip - 0.6 - (D.lug.baseY + 1.05)), corner = 0.4;
    const line = (y) => x1 + lean * (tip - 0.6 - y), xIn = () => inner;
    const xOut = (y) => { const over = y - (tip - corner); return line(y) - (over > 0 ? corner - Math.sqrt(Math.max(1e-6, corner ** 2 - Math.min(over, corner) ** 2)) : 0); };
    const tan = (f, y, z, s) => { const e = 2e-3; return unit([s, (-s * (f(y + e, z) - f(y - e, z))) / (2 * e), (-s * (f(y, z + e) - f(y, z - e))) / (2 * e)]); };
    const half = (from, to) => {                      // places along the profile, closer together where the lug leaves the case and at the tip
      const all = [from]; let d = from; const dir = Math.sign(to - from);
      for (;;) { const [y] = side.at(d); d += dir * (y > gap - 0.5 && y < gap + 0.85 ? 0.085 : y > tip - 0.6 ? 0.075 : y < gap ? 0.16 : 0.17); if ((to - d) * dir <= 0.03) break; all.push(d); } all.push(to); return all;
    };
    const topD = half(0, mid), lowRaw = half(side.length, mid), lowD = topD.map((_, i) => { const t = (i / (topD.length - 1)) * (lowRaw.length - 1), k = Math.min(Math.floor(t), lowRaw.length - 2); return lowRaw[k] + (lowRaw[k + 1] - lowRaw[k]) * (t - k); });
    const arcs = [0, 0.25, 0.5, 0.75, 1].map((k) => (k * Math.PI) / 2);
    const row = (d) => {                               // across the lug from its inner side to its outer side
      const [y, z] = side.at(d), a = side.at(Math.max(0, d - 1e-3)), b = side.at(Math.min(side.length, d + 1e-3)), n = unit([0, -(b[1] - a[1]), b[0] - a[0]]);
      const edge = (X, s, ease) => arcs.map((g) => { const k = ease * (1 - Math.cos(g)), yy = y - n[1] * k, zz = z - n[2] * k, f = tan(X, yy, zz, s); return { p: [X(yy, zz) - s * ease * (1 - Math.sin(g)), yy, zz], n: unit([f[0] * Math.sin(g), n[1] * Math.cos(g) + f[1] * Math.sin(g), n[2] * Math.cos(g) + f[2] * Math.sin(g)]) }; });
      const i = edge(xIn, -1, INSIDE_EASE).reverse(), o = edge(xOut, 1, LUG_EASE); return [...i, { p: mix(i[i.length - 1].p, o[0].p, 0.5), n }, ...o];
    };
    const topRows = topD.map(row), lowRows = lowD.map(row);
    out.grid(topRows); out.grid(lowRows, { flip: true });
    for (const [X, s, k] of [[xIn, -1, 0], [xOut, 1, topRows[0].length - 1]]) out.grid(Array.from({ length: 9 }, (_, j) => topRows.map((r, i) => {
      const a = r[k].p, b = lowRows[i][k].p; if (!j) return r[k]; if (j === 8) return lowRows[i][k]; const y = a[1] + ((b[1] - a[1]) * j) / 8, z = a[2] + ((b[2] - a[2]) * j) / 8; return { p: [X(y, z), y, z], n: tan(X, y, z, s) };
    })), { flip: s > 0 });
    // where a side of the lug leaves the case: a hollow of one radius that touches both, level by level from the under side to the collar
    const edgeOf = (k, z) => { const t = COLLARS.findIndex((c) => c[0] >= z), [z0, f0, r0] = COLLARS[t - 1], [z1, f1, r1] = COLLARS[t], u = (z - z0) / (z1 - z0); return k ? r0 + (r1 - r0) * u : f0 + (f1 - f0) * u; };
    const level2 = (z) => { if (z > 2.31) return [edgeOf(0, z), edgeOf(1, z)]; let lo = W * 0.04, hi = W; for (let i = 0; i < 30; i++) { const m = (lo + hi) / 2; if (sec.at(m)[1] < z) lo = m; else hi = m; } const f = sec.at(lo)[0]; return [f, round(f)]; };
    const hollow = (away, r, ease, zTop, zLow, from, to, flip) => {        // away: unit vector from the lug's side into the open; from, to: where to look for the case
      const A = away[0] > 0 ? [line(0), 0] : [inner, 0], arcAt = (z) => {
        const [f, rr] = level2(z), L = level(f), dig = (d) => (d < ease ? ease - Math.sqrt(Math.max(0, ease ** 2 - (ease - Math.max(0, d)) ** 2)) : 0), inset = dig(zTop - z) + dig(z - zLow);
        const P = (m) => run.at(L, rr, 1, -m), C = (m) => { const p = P(m), a = P(m - 1e-3), b = P(m + 1e-3), o = unit([a[1] - b[1], b[0] - a[0]]); return [p[0] + o[0] * r, p[1] + o[1] * r]; };
        const off = (m) => { const c = C(m); return (c[0] - A[0]) * away[0] + (c[1] - A[1]) * away[1] + inset - r; };
        let lo = from, hi = to; const up = off(lo) > 0; for (let i = 0; i < 40; i++) { const m = (lo + hi) / 2; if (off(m) > 0 === up) lo = m; else hi = m; }
        const c = C(lo), p = P(lo), a0 = Math.atan2(-away[1], -away[0]), a1 = Math.atan2(p[1] - c[1], p[0] - c[0]); let d = a1 - a0; while (d > Math.PI) d -= 2 * Math.PI; while (d < -Math.PI) d += 2 * Math.PI;
        return (t) => [c[0] + r * Math.cos(a0 + d * t), c[1] + r * Math.sin(a0 + d * t), z];
      };
      const zs = [...steps(0.07, 0.35, 0.035), ...steps(0.35, 2.1, 0.11).slice(1), ...steps(2.1, 2.515, 0.035).slice(1)], e = 2e-3;
      out.grid(zs.map((z) => { const g = arcAt(z), lo = arcAt(z - e), hi = arcAt(z + e); return steps(0, 1, 0.1).map((t) => { const a = g(t - e), b = g(t + e), c = lo(t), d = hi(t), n = unit(cross(b.map((v, i) => v - a[i]), d.map((v, i) => v - c[i]))); return { p: g(t), n: flip ? n.map((v) => -v) : n }; }); }), { flip });
    };
    const k = Math.hypot(1, lean); hollow([1 / k, lean / k], FLARE, LUG_EASE, 2.573, 0.135, 8, run.S[1] + run.K + 4, false); hollow([-1, 0], 0.2, INSIDE_EASE, 2.525, 0.15, 3, run.S[1] - 0.2, true);
    out.fourfold();
    return out;
  }

  async function buildCase({ trim, model, M }) {
    const group = new THREE.Group(), T = trim(model), made = []; group.name = 'case';
    const add = (name, part, material, shadow = true) => { if (part.empty) return null; const m = new THREE.Mesh(part.geometry(), material); m.name = name; m.castShadow = shadow; m.receiveShadow = true; group.add(m); return m; };
    // the fill of the engraving: a hard black lacquer with a wet shine
    const lacquer = new THREE.MeshPhysicalMaterial({ color: 0x060607, metalness: 0, roughness: 0.16, specularIntensity: 0.8 }); made.push(lacquer);
    const inSlope = builder(), inFlank = builder(), B = bezel(model, trim, inSlope), C = middle(model, inFlank);
    add('case flank', C.flank, T.flank).userData.caseEnd = D.middle[1];       // the wrist and hand views read from it where the strap begins
    add('case collar', C.collar, T.polished); add('case groove', C.groove, M.gasket, false); add('case crown seat', C.seat, T.polished);
    add('case lugs', lugs(), T.lug);
    add('bezel wall', B.wall, T.polished); add('bezel slope', B.slope, T.slope); add('bezel ring', B.ring, T.polished); add('case inner wall', B.inner, T.inner);
    add('bezel lacquer', inSlope, lacquer, false); add('case lacquer', inFlank, lacquer, false);
    return { group, dispose() { for (const m of made) m.dispose(); } };
  }

  return { buildCase };
};
