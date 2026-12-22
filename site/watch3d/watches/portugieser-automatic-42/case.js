// The case of the Portugieser Automatic 42: band, lugs, bezel, crystal, gaskets and spring bars.
//
// Finishes, read on the side pictures (SJX's gold and steel profiles, Watch Advice's lugs):
//   the band and the lugs' outer flanks are ONE brushed skin, the grain running round the case and on along the lug to a point at its tip;
//   the lugs' tops, tips, undersides and inner walls are polished, and so are the thin edges between the two;
//   the band between the lugs is brushed up and down.
// A lug is one closed side profile (top, tip, underside) swept across its width, with a wall on each side and one polished edge
// that runs all the way round each wall. The profile is walked by angle, not by y, because it ends upright at the tip.
import * as THREE from '../../vendor/three.module.js';
import { TAU, BRUSH_TILE, lathe, gridGeo, merge } from '../../kit/geo.js';
import { D, tipY, glassOuter, glassInner } from './dims.js';

// NOT IN DIMS: the lug's side profile. A camera fitted to SJX's gold profile (band edges, all four lugs, crown; 1.5 px, 0.09 mm) gives the flank's
// top and bottom lines. The top falls earlier than lugTop() (0.45 lower at |y| 16 to 18) and meets the underside in a point at
// (25.1, -2.3); the underside is an S, 0.7 deeper than lugUnder() at |y| 23 and level again at the tip.
const LUG_Y0 = 11;              // the flank leaves the band's circle, and its top line the band's height, here
const TOP_END = -2.18;          // where the top has turned upright, just over the tip's rounded lower edge
const TOP_A = 2.25, TOP_B = 0.57;  // z falls as (1 - t^A)^B
const UNDER_Y0 = 14, UNDER_Y1 = 24.6, UNDER_END = -2.36, UNDER_POW = 1.75;   // the underside: one S between these
// NOT IN DIMS: y along the lug's inner edge. The same height lies further out there: the lines of equal height run round the bezel at the
// root and slant like the tip at the end. Fitted to the lug's outline against the sky, 0.1 mm.
const inTop = (t) => 16.5 + 9 * t - 3 * t * t + 3.5 * t ** 3;
const UNDER_IN_Y0 = 17.2;       // the underside stays out of the movement's room (r 20.4)
// NOT IN DIMS: the bezel's crease. On the maker's front it is at r 20.71 (px 2305 of 8000), not 20.4, and on the side pictures the lower step
// is the lower of the two: 0.9 against 0.95.
const CREASE_R = 20.72, CREASE_Z = 7.78;
const EDGE = 0.09;              // [R] the polished edge between brushed flank and polished top
const EDGE_IN = 0.13;           // [R] and between the top and the inner wall: a clear bright line on the maker's front
const CROWNING = 0.17;          // [E] the lug's top is this much proud in the middle of its width
const FILLET = 0.35;            // [R] the corner between inner wall and band, in plan
const OX0 = 9;                  // the flank leaves the band's circle here with the same slope and curvature
const OXC = [0.00756485, -0.00053361, 1.31991e-5];   // fitted to lugOuterX()'s table, 0.05 mm at worst: the table's own steps would show in the brushing
const SHOULDER_IN = 19.65, UNDER_RING = 20.2, WALL_R = 19.6;

const clamp01 = (v) => Math.min(1, Math.max(0, v));
const smooth = (t) => { const c = clamp01(t); return c * c * (3 - 2 * c); };
const lerp = (a, b, t) => a + (b - a) * t;
const unit = (v) => { const l = Math.hypot(...v) || 1; return v.map((c) => c / l); };

/**
 * A copy of the polished steel whose darkest reflections stop at a dark grey. The studio holds two black flags; on a face as large as a
 * lug's top one of them shows as a black hole. Everything brighter than the floor keeps its own light, and at night nothing is added.
 */
export function neverBlack(steel, floor) {
  const m = steel.clone();
  m.onBeforeCompile = (s) => {
    s.fragmentShader = s.fragmentShader.replace('#include <opaque_fragment>', `
      #ifdef USE_ENVMAP
      { float light = max( dot( outgoingLight, vec3( 0.2126, 0.7152, 0.0722 ) ), 1e-4 );
        float least = ${floor.toFixed(3)} * smoothstep( 0.03, 0.16, envMapIntensity );
        outgoingLight = ( outgoingLight + vec3( 1e-4 ) ) * pow( pow( light, 4.0 ) + pow( least, 4.0 ), 0.25 ) / ( light + 1e-4 ); }
      #endif
      #include <opaque_fragment>`);
  };
  m.customProgramCacheKey = () => `portugieser never black ${floor}`;
  return m;
}

function part(geo, mat, name, { cast = true, receive = true } = {}) {
  const m = new THREE.Mesh(geo, mat);
  m.name = name; m.castShadow = cast; m.receiveShadow = receive;
  return m;
}

/** Turn a whole sheet to face the way its normals point: all its triangles or none, so that it never tears. */
function fixWinding(g) {
  const P = g.attributes.position, N = g.attributes.normal, ix = g.index.array;
  const a = new THREE.Vector3(), b = new THREE.Vector3(), c = new THREE.Vector3(), n = new THREE.Vector3();
  let sum = 0;
  for (let k = 0; k < ix.length; k += 3) {
    a.fromBufferAttribute(P, ix[k]); b.fromBufferAttribute(P, ix[k + 1]); c.fromBufferAttribute(P, ix[k + 2]);
    b.sub(a); c.sub(a); b.cross(c);
    n.fromBufferAttribute(N, ix[k]).add(a.fromBufferAttribute(N, ix[k + 1])).add(a.fromBufferAttribute(N, ix[k + 2]));
    sum += b.dot(n);
  }
  if (sum < 0) for (let k = 0; k < ix.length; k += 3) { const t = ix[k + 1]; ix[k + 1] = ix[k + 2]; ix[k + 2] = t; }
  return g;
}

/** A sheet from rows of { p, n, uv }, each row the same length. */
function sheet(rows) {
  const nj = rows[0].length, P = [], N = [], U = [], idx = [];
  for (const row of rows) for (const v of row) { P.push(...v.p); N.push(...v.n); U.push(...(v.uv || [v.p[0] / BRUSH_TILE, v.p[1] / BRUSH_TILE])); }
  for (let i = 0; i < rows.length - 1; i++) for (let j = 0; j < nj - 1; j++) {
    const a = i * nj + j, b = a + nj;
    idx.push(a, b, a + 1, b, b + 1, a + 1);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2));
  g.setIndex(idx);
  return fixWinding(g);
}

/** A copy mirrored into another quarter of the watch. */
function mirrored(g, sx, sy) {
  const out = g.clone(), P = out.attributes.position, N = out.attributes.normal;
  for (let k = 0; k < P.count; k++) { P.setXY(k, sx * P.getX(k), sy * P.getY(k)); N.setXY(k, sx * N.getX(k), sy * N.getY(k)); }
  return fixWinding(out);
}

/** A rounded edge: from w[k] on one face, round the corner e[k], to t[k] on the other; each is { p, n } but e, a bare point. */
function edge(w, e, t, steps = 4) {
  return sheet(w.map((a, k) => {
    const row = [];
    for (let i = 0; i <= steps; i++) {
      const u = i / steps, q0 = (1 - u) ** 2, q1 = 2 * u * (1 - u), q2 = u * u;
      row.push({ p: a.p.map((c, d) => q0 * c + q1 * e[k][d] + q2 * t[k].p[d]), n: unit(a.n.map((c, d) => (1 - u) * c + u * t[k].n[d])) });
    }
    return row;
  }));
}

// ---------------------------------------------------------------------------------------------------------------
// The flank's outline from above.
const OX_X = Math.sqrt(D.bandR ** 2 - OX0 ** 2), OX_M = -OX0 / OX_X, OX_K = -(D.bandR ** 2) / OX_X ** 3;
/** x of the brushed flank at y: the band's circle, then the lug's outer edge. */
function flankX(y) {
  const a = Math.abs(y);
  if (a <= OX0) return Math.sqrt(D.bandR ** 2 - a * a);
  const d = a - OX0;
  return OX_X + OX_M * d + OX_K / 2 * d * d + d ** 3 * (OXC[0] + d * (OXC[1] + d * OXC[2]));
}
const flankSlope = (y) => (flankX(y + 1e-3) - flankX(y - 1e-3)) / 2e-3;
const flankNormal = (y) => unit([1, -flankSlope(y), 0]);

const TIP_OUT = (() => { let y = 25; for (let k = 0; k < 30; k++) y = tipY(flankX(y)); return y; })();   // the tip's outer corner

const underZ = (y) => UNDER_END * smooth(clamp01((y - UNDER_Y0) / (UNDER_Y1 - UNDER_Y0)) ** UNDER_POW);

// ---------------------------------------------------------------------------------------------------------------
// The lug at 1 o'clock. t runs from its root (0) to its tip (1), f from the inner wall (0) to the flank (1).
const yOut = (t) => lerp(LUG_Y0, TIP_OUT, t);
// Slanted like the tip along most of the lug, and bent away from the movement at the root.
const inUnder = (() => {
  const q = (t) => { const g = yOut(t) + (D.lugTipY - TIP_OUT) - UNDER_IN_Y0; return 0.5 * (g + Math.sqrt(g * g + 1.2)); };
  const q0 = q(0), q1 = q(1) - (D.lugTipY - UNDER_IN_Y0);
  return (t) => UNDER_IN_Y0 + q(t) - q0 * (1 - t) - q1 * t;
})();
/** tipY() run on past the tip's own width: its flat end would leave a crease along the wider part of the lug. */
const tipLine = (x) => { const u = (x - D.lugX) / 2.4; return D.lugTipY - 0.78 * u - 0.12 * u * u; };
/** Where (t, f) lies from above; at the tip the line across is tipY(). Its outer end is drawn towards that line too, and must stay on the flank. */
function plan(t, f, inner) {
  const yi = inner(t), yo = yOut(t), k = t ** 3;
  let ye = yo;
  for (let i = 0; i < 24; i++) ye = yo + (tipLine(flankX(ye)) - yo) * k;
  const x = lerp(D.lugX, flankX(ye), f), straight = lerp(yi, yo, f);
  return [x, straight + (tipLine(x) - straight) * k];
}
const topZ = (t) => TOP_END + (D.bandTop - TOP_END) * Math.pow(Math.max(0, 1 - Math.max(0, t) ** TOP_A), TOP_B);

const NT = 60, NR = 7, NU = 44, NF = 16;   // steps along the top, round the tip's lower edge, along the underside, and across
const PROFILE = (() => {
  const out = [];
  for (let k = 0; k <= NT; k++) { const t = Math.sin(Math.PI / 2 * k / NT); out.push({ t, z: topZ(t), inner: inTop, top: true }); }
  const t2 = 1 - 0.16 / (TIP_OUT - LUG_Y0), z2 = underZ(yOut(t2));
  for (let k = 1; k <= NR; k++) {
    const u = k / NR, q0 = (1 - u) ** 2, q1 = 2 * u * (1 - u), q2 = u * u;
    out.push({ t: q0 + q1 + q2 * t2, z: q0 * TOP_END + q1 * z2 + q2 * z2, inner: inUnder });
  }
  for (let k = 1; k <= NU; k++) { const t = t2 * (1 - k / NU); out.push({ t, z: underZ(yOut(t)), inner: inUnder }); }
  return out;
})();

function lugSolid() {
  const n = PROFILE.length, yc = Math.sqrt((D.bandR + FILLET) ** 2 - (D.lugX - FILLET) ** 2);   // the fillet's centre, and where the inner wall begins
  const at = (r, f) => { const [x, y] = plan(r.t, f, r.inner); return [x, y, r.z]; };
  const E = [0, 1].map((f) => PROFILE.map((r) => at(r, f)));
  const wide = PROFILE.map((r, k) => Math.hypot(E[1][k][0] - E[0][k][0], E[1][k][1] - E[0][k][1]));
  // Round the tip's sharp lower edge the polished edges narrow, or they would fold over themselves.
  const tight = PROFILE.map((r, k) => { const off = Math.max(0, NT - k, k - NT - NR); return lerp(0.3, 1, smooth(off / 7)); });
  const bIn = E[0].map((p, k) => EDGE_IN * tight[k] * smooth((p[1] - yc) / 0.6)), bOut = PROFILE.map((r, k) => {   // measured square to the flank, though it is laid off along the slanted line
    const n = flankNormal(E[1][k][1]);
    return EDGE * tight[k] * wide[k] / Math.abs((E[1][k][0] - E[0][k][0]) * n[0] + (E[1][k][1] - E[0][k][1]) * n[1]);
  });
  // The swept face, a little crowned across its width so that a reflection bends towards the edges.
  const swept = gridGeo(n, NF + 1, (i, j, out) => {
    const r = PROFILE[i], f = lerp(bIn[i] / wide[i], 1 - bOut[i] / wide[i], j / NF), p = at(r, f);
    const a = PROFILE[Math.max(0, i - 1)], b = PROFILE[Math.min(n - 1, i + 1)];
    const dy = yOut(b.t) - yOut(a.t), dz = b.z - a.z, l = Math.hypot(dy, dz) || 1;
    const s = 2 * f - 1, c = CROWNING * (1 - 0.8 * s * s - 0.2 * s ** 4) * smooth(r.t / 0.4) * (1 - smooth((r.t - 0.9) / 0.1)) * (r.top ? 1 : 0.5);
    out[0] = p[0]; out[1] = p[1] - dz / l * c; out[2] = p[2] + dy / l * c;
  }, (i, j, out) => { out[0] = i / 12; out[1] = j / 12; }, { flip: true });
  const sP = swept.attributes.position, sN = swept.attributes.normal;
  const face = (i, j) => { const k = i * (NF + 1) + j; return { p: [sP.getX(k), sP.getY(k), sP.getZ(k)], n: [sN.getX(k), sN.getY(k), sN.getZ(k)] }; };

  // Each wall's border: the profile, drawn in by the edge's width within the wall.
  const border = (side) => E[side].map((p, k) => {
    const a = E[side][Math.max(0, k - 1)], b = E[side][Math.min(n - 1, k + 1)];
    const run = side ? Math.hypot(1, flankSlope(p[1])) : 1, dy = (b[1] - a[1]) * run, dz = b[2] - a[2], l = Math.hypot(dy, dz) || 1;
    const w = side ? EDGE * tight[k] : bIn[k], y = p[1] + dz / l * w / run, z = p[2] - dy / l * w;
    return { p: [side ? flankX(y) : D.lugX, y, z], n: side ? flankNormal(y) : [-1, 0, 0] };
  });
  const W = [border(0), border(1)];
  // A wall as upright columns: its top border out to the furthest point, over the height of the lower border at the same y.
  const columns = (side) => {
    const w = W[side];
    let far = 0;
    w.forEach((v, k) => { if (v.p[1] > w[far].p[1]) far = k; });
    const low = w.slice(far), under = (y) => {
      let k = 0;
      while (k < low.length - 2 && low[k + 1].p[1] > y) k++;
      const a = low[k].p, b = low[k + 1].p;
      return lerp(a[2], b[2], clamp01((a[1] - y) / ((a[1] - b[1]) || 1)));
    };
    const cols = [];
    for (let k = 0; k <= far; k++) {
      const [x, y, z] = w[k].p;
      if (cols.length && (y <= cols[cols.length - 1].y + 1e-5 || z > cols[cols.length - 1].z1 + 1e-3)) continue;
      cols.push({ x, y, z1: z, z0: Math.min(z, under(y)) });
    }
    return cols;
  };

  // The inner wall, and the hollow corner between it and the band.
  const inner = columns(0), first = inner.findIndex((c) => c.y > yc + 0.02), a = inner[first - 1], b = inner[first], h = (yc - a.y) / (b.y - a.y);
  const start = { x: D.lugX, y: yc, z1: lerp(a.z1, b.z1, h), z0: lerp(a.z0, b.z0, h) };
  const wall = sheet([start, ...inner.slice(first)].map((c) => [0, 0.5, 1].map((v) => {
    const z = lerp(c.z0, c.z1, v);
    return { p: [c.x, c.y, z], n: [-1, 0, 0], uv: [c.y / BRUSH_TILE, z / BRUSH_TILE] };
  })));
  const cx = D.lugX - FILLET, a1 = Math.atan2(yc, cx) + Math.PI, corner = [];   // from the wall (angle 0) back to the band
  for (let k = 0; k <= 10; k++) {
    const u = k / 10, q = lerp(0, a1 - TAU, u);
    corner.push({ x: cx + FILLET * Math.cos(q), y: yc + FILLET * Math.sin(q), n: [-Math.cos(q), -Math.sin(q), 0], z1: lerp(start.z1, D.bandTop, smooth(u)), z0: lerp(start.z0, 0, smooth(u)) });
  }
  const hollow = sheet(corner.map((c) => [c.z0, (c.z0 + c.z1) / 2, c.z1].map((z) => ({ p: [c.x, c.y, z], n: c.n }))));

  const edges = [edge(W[1], E[1], PROFILE.map((r, k) => face(k, NF)), 8)];
  // the inner edge exists only outside the band
  const from = E[0].findIndex((p) => p[1] > yc - 0.2), to = n - E[0].slice().reverse().findIndex((p) => p[1] > yc - 0.2);
  edges.push(edge(W[0].slice(from, to), E[0].slice(from, to), PROFILE.map((r, k) => face(k, 0)).slice(from, to)));
  return { swept, wall, hollow, edges, flank: columns(1), corner, start, face, n };
}

// ---------------------------------------------------------------------------------------------------------------
function steel(M, report) {
  const lug = lugSolid(), shine = [lug.swept, lug.wall, lug.hollow, ...lug.edges], brushed = [];
  const top = D.bandTop;

  // The brushed skin of one side, from the 5 o'clock lug's tip past the crown to the 1 o'clock lug's.
  const mid = [];
  for (let k = 1; k < 80; k++) { const y = lerp(-LUG_Y0, LUG_Y0, k / 80); mid.push({ x: flankX(y), y, z0: EDGE, z1: top - EDGE }); }
  const skin = [...lug.flank.slice().reverse().map((c) => ({ ...c, y: -c.y })), ...mid, ...lug.flank];
  let s = 0;
  brushed.push(sheet(skin.map((c, i) => {
    if (i) s += Math.hypot(c.x - skin[i - 1].x, c.y - skin[i - 1].y);
    const u = s / BRUSH_TILE, n = flankNormal(c.y);
    return [0, 0.5, 1].map((v) => { const z = lerp(c.z0, c.z1, v); return { p: [c.x, c.y, z], n, uv: [u, z / BRUSH_TILE] }; });
  })));

  // Its two polished edges along the band. Towards the lug the edge's inner line swings from square to the band to the lug's own.
  const rim = [], rimUnder = [];
  const line = (up, k0) => {
    const e0 = [flankX(LUG_Y0), LUG_Y0], t0 = lug.face(k0, NF).p, iso = unit([t0[0] - e0[0], t0[1] - e0[1]]), reach = Math.hypot(t0[0] - e0[0], t0[1] - e0[1]);
    const w = [], e = [], t = [], z = up ? top : 0, sg = up ? 1 : -1;
    for (let k = 0; k <= 40; k++) {
      const y = lerp(0, LUG_Y0, k / 40), x = flankX(y), n = flankNormal(y), m = smooth((y - 8) / 3);
      const d = unit([lerp(-n[0], iso[0], m), lerp(-n[1], iso[1], m)]), l = lerp(EDGE, reach, m);
      w.push({ p: [x, y, z - sg * EDGE], n }); e.push([x, y, z]); t.push({ p: [x + d[0] * l, y + d[1] * l, z], n: [0, 0, sg] });
      (up ? rim : rimUnder).push([x + d[0] * l, y + d[1] * l, z]);
    }
    shine.push(edge(w, e, t));
  };
  line(true, 0); line(false, lug.n - 1);

  // The band between the lugs, brushed up and down, from the hollow corner to 12 o'clock.
  const R = D.bandR, end = lug.corner[lug.corner.length - 1], q0 = Math.atan2(end.y, end.x), between = [], bw = [], be = [], bt = [], uw = [], ue = [], ut = [];
  for (let k = 0; k <= 40; k++) {
    const q = lerp(q0, Math.PI / 2, k / 40), c = Math.cos(q), v = Math.sin(q), n = [c, v, 0], b = 0.07 * smooth((q - q0) * R / 0.8);
    between.push([0, 0.5, 1].map((h) => { const z = lerp(b, top - b, h); return { p: [R * c, R * v, z], n, uv: [z / BRUSH_TILE, q * R / BRUSH_TILE] }; }));
    bw.push({ p: [R * c, R * v, top - b], n }); be.push([R * c, R * v, top]); bt.push({ p: [(R - b) * c, (R - b) * v, top], n: [0, 0, 1] });
    uw.push({ p: [R * c, R * v, b], n }); ue.push([R * c, R * v, 0]); ut.push({ p: [(R - b) * c, (R - b) * v, 0], n: [0, 0, -1] });
  }
  const inBand = sheet(between);
  shine.push(edge(bw, be, bt), edge(uw, ue, ut));

  // The flat shoulder under the bezel and its fellow under the case: each closes the steel from a ring inside to every border above.
  const ringTo = (border, r0, z, up) => sheet(border.map((p) => {
    const l = Math.hypot(p[0], p[1]), n = [0, 0, up ? 1 : -1];
    return [{ p: [p[0] / l * r0, p[1] / l * r0, z], n }, { p, n }];
  }));
  const root = (i) => { const out = []; for (let j = NF; j >= 0; j--) out.push(lug.face(i, j).p); return out; };
  const inside = (list) => list.filter((p) => p[1] < lug.start.y - 0.01);
  const topSide = [], underSide = [];
  for (let k = 0; k < NT; k++) topSide.push(lug.face(k, 0).p);
  for (let k = lug.n - 1; k > NT + NR; k--) underSide.push(lug.face(k, 0).p);
  shine.push(ringTo([...rim, ...root(0), ...inside(topSide).slice(1), ...lug.corner.map((c) => [c.x, c.y, c.z1]), ...bt.map((v) => v.p)], SHOULDER_IN, top, true));
  shine.push(ringTo([...rimUnder, ...root(lug.n - 1), ...inside(underSide).slice(1), ...lug.corner.map((c) => [c.x, c.y, c.z0]), ...ut.map((v) => v.p)], UNDER_RING, 0, false));

  const four = (g) => [[1, 1], [-1, 1], [1, -1], [-1, -1]].map(([sx, sy]) => mirrored(g, sx, sy));
  const skins = [brushed[0], mirrored(brushed[0], -1, 1), ...four(inBand)];

  // Checks of this file's own.
  const warn = (text) => report.warnings.push(`case: ${text}`);
  const near = lug.flank[lug.flank.length - 1];
  if (Math.abs(near.y - TIP_OUT) > 0.2) warn(`the flank ends at ${near.y.toFixed(2)}, not at the tip`);
  for (let k = 1; k < lug.flank.length; k++) if (lug.flank[k].z1 > lug.flank[k - 1].z1 + 2e-3) { warn(`the lug's top line rises at y ${lug.flank[k].y.toFixed(2)}: ${lug.flank[k - 1].z1.toFixed(4)} to ${lug.flank[k].z1.toFixed(4)}`); break; }
  if (lug.flank.some((c) => c.z1 - c.z0 < 0)) warn('the flank is turned inside out');
  if (Math.abs(tipLine(13) - tipY(13)) > 1e-6) warn('the tip\'s line is not dims\' any more');
  let t = 0; while (inUnder(t) < D.barY && t < 1) t += 0.002;
  if (underZ(yOut(t)) > D.barZ - D.barR) warn('the spring bar shows under the lug');
  return [part(merge(skins), M.brushed, 'band and lug flanks'), part(merge(shine.flatMap(four)), neverBlack(M.polished, 0.1), 'lugs and edges')];
}

/** The bezel: a low bulging step, a crease, and a wider step that leans in to a thin lip round the glass. */
function bezel(M) {
  const low = [], high = [], Z0 = D.bezelZ0, R = D.bezelR;
  low.push([R - 0.13, Z0], [R - 0.07, Z0 + 0.02], [R - 0.03, Z0 + 0.07], [R - 0.012, Z0 + 0.15]);
  for (let k = 0; k <= 16; k++) { const a = Math.PI / 2 * k / 16; low.push([CREASE_R + (R - CREASE_R) * Math.cos(a), 7.2 + (CREASE_Z - 7.2) * Math.sin(a) ** 1.1]); }
  const r1 = CREASE_R - 0.05, r2 = D.bezelInnerR + 0.12, z2 = D.bezelTop - 0.07;
  high.push([r1, CREASE_Z - 0.02]);
  for (let k = 0; k <= 22; k++) { const a = Math.PI / 2 * k / 22; high.push([r2 + (r1 - r2) * Math.cos(a) ** 0.95, CREASE_Z + 0.03 + (z2 - CREASE_Z - 0.03) * Math.sin(a)]); }
  const lip = [], lr = 0.05;
  for (let k = 0; k <= 8; k++) { const a = Math.PI * k / 8; lip.push([D.bezelInnerR + 0.05 + lr * Math.cos(a), D.bezelTop - lr + lr * Math.sin(a)]); }
  return part(lathe([
    [[20.3, Z0], [R - 0.13, Z0]],
    low,
    [[CREASE_R, CREASE_Z], [r1, CREASE_Z - 0.02]],
    high,
    [[r2, z2], ...lip],
    [[D.bezelInnerR, D.bezelTop - lr], [D.bezelInnerR, D.bezelTop - 0.2]],
  ], { segs: 256 }), neverBlack(M.polished, 0.05), 'bezel');
}

/** What shows of the glass's own body: its upright wall, a pale veil that thickens at a glancing angle. The kit's glass only adds reflections. */
function glassBody() {
  return new THREE.ShaderMaterial({
    name: 'glassBody',
    uniforms: { tint: { value: new THREE.Color(0x9fb0bb) } },
    vertexShader: `varying vec3 vN; varying vec3 vV;
      void main() { vec4 mv = modelViewMatrix * vec4(position, 1.0); vN = normalMatrix * normal; vV = -mv.xyz; gl_Position = projectionMatrix * mv; }`,
    fragmentShader: `uniform vec3 tint; varying vec3 vN; varying vec3 vV;
      void main() {
        float f = 1.0 - abs(dot(normalize(vN), normalize(vV)));
        gl_FragColor = vec4(tint, 0.06 + 0.5 * f * f * f);
        #include <colorspace_fragment>
      }`,
    transparent: true, depthWrite: false, side: THREE.DoubleSide, toneMapped: false,
  });
}

function crystal(M) {
  const dome = [], shoulder = [[D.glassR, D.seatZ], [D.glassR, D.glassWallZ - 0.02]], under = [], RS = D.glassShoulderR;
  for (let k = 0; k <= 12; k++) { const r = lerp(RS, D.glassR, Math.cos(Math.PI / 2 * k / 12)); shoulder.push([r, glassOuter(r)]); }
  for (let k = 0; k <= 12; k++) { const r = RS * (1 - k / 12); dome.push([r, glassOuter(r)]); }
  // The inside is a box too: a wall, a rounded corner and the dome.
  const ri = 18.75, rc = 18.2, zc = glassInner(rc);
  under.push([0, glassInner(0)]);
  for (let k = 1; k <= 10; k++) under.push([rc * k / 10, glassInner(rc * k / 10)]);
  for (let k = 1; k <= 8; k++) { const a = Math.PI / 2 * k / 8; under.push([rc + (ri - rc) * Math.sin(a), zc - (ri - rc) * (1 - Math.cos(a))]); }
  under.push([ri, D.seatZ]);
  // At a glancing angle the additive glass would wash out hands and dial, so its light is taken back there.
  const glass = (from, strength, glancing = 1) => {
    const m = from.clone(); m.specularIntensity = strength;
    m.onBeforeCompile = (s) => {
      s.fragmentShader = s.fragmentShader.replace('#include <opaque_fragment>', `
        outgoingLight *= mix( ${glancing.toFixed(2)}, 1.0, smoothstep( 0.1, 0.55, abs( dot( normalize( normal ), normalize( vViewPosition ) ) ) ) );
        #include <opaque_fragment>`);
    };
    m.customProgramCacheKey = () => `portugieser glass ${glancing}`;
    return m;
  };
  const off = { cast: false, receive: false }, segs = 192;
  const list = [
    part(lathe([under], { segs }), glass(M.crystalInner, 0.05, 0.2), 'crystal underside', off),
    part(lathe([[[D.glassR - 0.02, D.bezelTop - 0.1], ...shoulder.slice(2, 10).map(([r, z]) => [r - 0.02, z - 0.02])]], { segs }), glassBody(), 'crystal wall', off),
    part(lathe([dome], { segs }), glass(M.crystal, 0.08, 0.2), 'crystal', off),
    part(lathe([shoulder], { segs }), glass(M.crystal, 0.16, 0.5), 'crystal shoulder', off),
  ];
  list.forEach((m, k) => { m.renderOrder = 18 + k; });
  return list;
}

export async function buildCase({ M, report }) {
  const group = new THREE.Group();
  group.name = 'case';
  group.add(...steel(M, report), bezel(M), ...crystal(M));

  // Black in the hairline gap over the band, and the thin gasket between glass and bezel.
  const g0 = D.glassR + 0.01, g1 = D.bezelInnerR + 0.01;
  group.add(part(lathe([
    [[20.72, 6.4], [20.72, D.bezelZ0 + 0.05]],
    [[g1, D.bezelTop - 0.13], [g0, D.bezelTop - 0.13]],
  ], { segs: 192 }), M.gasket, 'gap and gasket', { cast: false }));
  // The inside wall of the band: no daylight past the movement.
  group.add(part(lathe([[[WALL_R, 8.2], [WALL_R, 0]], [[WALL_R, 0], [UNDER_RING + 0.1, 0.02]]], { segs: 160 }), M.dark, 'band inside', { cast: false }));

  // Spring bars: a tube with a thinner pin at each end.
  const half = D.lugX - 0.35, r = D.barR, p = 0.5;
  const bar = lathe([
    [[p, -D.lugX - 0.3], [p, -half]], [[p, -half], [r - 0.08, -half]], [[r - 0.08, -half], [r, -half + 0.08]],
    [[r, -half + 0.08], [r, half - 0.08]], [[r, half - 0.08], [r - 0.08, half]], [[r - 0.08, half], [p, half]], [[p, half], [p, D.lugX + 0.3]],
  ], { segs: 28 }).rotateY(Math.PI / 2);
  // Under the glass's rim, a satin funnel from the bezel's lip to the dial's ring, and the wall behind that ring: polished, they would
  // mirror the dark side of the room and stand round the dial as a black band.
  const funnel = [];
  for (let k = 0; k <= 8; k++) { const a = Math.PI / 2 * k / 8; funnel.push([19.42 + (D.bezelInnerR - 19.42) * Math.cos(a), 8.24 + 0.33 * (1 - Math.sin(a))]); }
  group.add(part(merge([bar.clone().translate(0, D.barY, D.barZ), bar.translate(0, -D.barY, D.barZ),
    lathe([funnel, [[WALL_R - 0.01, 8.22], [WALL_R - 0.01, 6.1]]], { segs: 160 })]), M.satin, 'spring bars and glass seat'));

  return { group };
}
