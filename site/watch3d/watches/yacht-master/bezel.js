// The turning bezel: one ring of 950 platinum. Its edge is a polished, rounded shoulder with 60 hollows scooped
// out of it for the thumb; its top is a shallow tray whose floor is sand-blasted, and out of that floor the
// 60-minute scale stands in relief, with flat polished tops. Nothing is printed: the scale is read only by the
// difference between blasted and polished metal.
// Everything is inside `ring`, which the watch turns about Z a click at a time; `grip` is the scalloped band.
// Sizes are from dims.js. Estimated here from the photographs (they give no figure): the section of the shoulder,
// the lean and radius of the cutter that makes the hollows, the outlines of the digits, the widths of the bars
// and the grain and tone of the blasted ground.
import * as THREE from '../../vendor/three.module.js';
import { TAU, insetPoly, lathe, merge, polyArea, polyNormals, rng, roundPoly } from '../../kit/geo.js';
import { D, groundZ } from './dims.js';

const G = {
  // LEAD: dims.js puts the ground's inner edge (groundR0) at 15.7, which leaves a polished lip 0.4 wide beside the
  // crystal. In front-1 the blasted ground runs in to about r 15.45 and only a dark line and a sliver of polished
  // metal lie between it and the crystal, so the lip's wall stands here; the cone is dims' cone, carried inwards.
  groundIn: 15.5,
  wallLean: 0.05,     // how far the two tray walls lean back from foot to top
  edge: 0.05,         // the edge break of the rim and the lip
  // the grip
  shoulderZ: 6.3,     // where the rounded shoulder (a quarter ellipse from the rim's edge) becomes the upright side
  cutR: 0.68,         // radius of the round cutter that makes a hollow (the hollows are 1.35 wide in front-1)
  floorLean: 0.187,   // the hollow's floor leans outwards by this much for each mm down from gripZ1 (10.6 degrees)
  floorEnd: 1.4,      // below gripZ0 the floor runs out to the plain band at this slope
  foot: 0.1,          // round at the bottom corner of the plain band
  // the scale
  barLong: 0.95,      // width of a five-minute bar (front-1 and threequarter-1 give 0.95 to 1.0)
  barMinute: 0.45,    // width of a single-minute bar
  triBase: 5.9,       // the triangle's base, along the arc at scaleR1
  digitW: 3.0, oneW: 1.45, digitGap: 0.7, stroke: 0.66,
  midR: 17.2,         // radius at which a pair's width and gap are laid out
  draft: 0.03,        // the relief's walls lean in by this much from foot to top
  breakE: 0.03,       // the edge break round every polished top
  sink: 0.06,         // the walls are carried this far below the ground, so there is no gap at their feet
  // the blasted ground
  grainTile: 2.4,     // mm of ground covered by one repeat of the grain
};

const PLATINUM = 0xd6d7d6;       // whiter and greyer than the case steel (0xc9cbce)
const BLASTED = 0xe4e4e2;        // the blasted ground: a pale, soft grey
const BLAST_ROUGH = 0.5;

function part(geo, mat, name, { cast = true, receive = true } = {}) {
  const m = new THREE.Mesh(geo, mat);
  m.name = name;
  m.castShadow = cast; m.receiveShadow = receive;
  return m;
}

// ---------------------------------------------------------------------------------------------------------------
// Materials

/** A fine, even, directionless grain for the blasted ground, as a tiling normal map. */
function grainMap(renderer) {
  const size = 256, r = rng(950);
  const raw = new Float32Array(size * size), h = new Float32Array(size * size);
  for (let i = 0; i < raw.length; i++) raw[i] = r() - 0.5;
  const R = (x, y) => raw[((y + size) % size) * size + ((x + size) % size)];
  // each grain is two or three texels across: a small blur of white noise, plus a little of the noise itself
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      let s = 0;
      for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) s += R(x + dx, y + dy) * (dx === 0 && dy === 0 ? 2 : 1);
      h[y * size + x] = s / 4 + R(x, y) * 0.35;
    }
  }
  const H = (x, y) => h[((y + size) % size) * size + ((x + size) % size)];
  const data = new Uint8Array(size * size * 4);
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const dx = (H(x + 1, y) - H(x - 1, y)) * 0.9, dy = (H(x, y + 1) - H(x, y - 1)) * 0.9;
      const l = Math.hypot(dx, dy, 1), k = (y * size + x) * 4;
      data[k] = (-dx / l * 0.5 + 0.5) * 255; data[k + 1] = (-dy / l * 0.5 + 0.5) * 255;
      data[k + 2] = (1 / l * 0.5 + 0.5) * 255; data[k + 3] = 255;
    }
  }
  const t = new THREE.DataTexture(data, size, size, THREE.RGBAFormat);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.generateMipmaps = true;
  t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter;
  t.anisotropy = renderer ? renderer.capabilities.getMaxAnisotropy() : 1;
  t.needsUpdate = true;
  return t;
}

function materials(M, renderer) {
  const polished = M.polished.clone();
  polished.color.set(PLATINUM);
  polished.name = 'platinum, polished';
  const polishedAO = polished.clone();
  polishedAO.vertexColors = true;
  polishedAO.name = 'platinum, polished, shaded in the hollows';
  const blasted = new THREE.MeshPhysicalMaterial({
    color: BLASTED, metalness: 1, roughness: BLAST_ROUGH,
    normalMap: grainMap(renderer), normalScale: new THREE.Vector2(0.45, 0.45),
  });
  blasted.name = 'platinum, sand-blasted';
  return { polished, polishedAO, blasted };
}

// ---------------------------------------------------------------------------------------------------------------
// The lathe-turned parts: the tray's two rims, the inner wall and the underside (polished) and the ground (blasted)

/** An open section [r, z, radius]: corners with a radius are rounded, with a row just before and after each bend
 *  so the flats beside it keep their own normals. */
function roundPath(pts, steps = 5) {
  const out = [];
  pts.forEach((p, i) => {
    const rad = p[2] || 0;
    if (!rad || i === 0 || i === pts.length - 1) { out.push([p[0], p[1]]); return; }
    const a = pts[i - 1], b = pts[i + 1];
    const la = Math.hypot(a[0] - p[0], a[1] - p[1]), lb = Math.hypot(b[0] - p[0], b[1] - p[1]);
    const da = Math.min(rad, la * 0.4), db = Math.min(rad, lb * 0.4);
    const at = (q, l, d) => [p[0] + (q[0] - p[0]) / l * d, p[1] + (q[1] - p[1]) / l * d];
    const A = at(a, la, da), B = at(b, lb, db);
    out.push(at(a, la, da * 1.15));
    for (let k = 0; k <= steps; k++) {
      const t = k / steps, u = 1 - t;
      out.push([u * u * A[0] + 2 * u * t * p[0] + t * t * B[0], u * u * A[1] + 2 * u * t * p[1] + t * t * B[1]]);
    }
    out.push(at(b, lb, db * 1.15));
  });
  return out;
}

// A section is walked anticlockwise in (r, z): up an outer wall, inwards over a top, down an inner wall, outwards
// along an underside; the kit's lathe then turns its faces outwards.
function turnedPolished() {
  const e = G.edge, gIn = G.groundIn;
  const rim = roundPath([
    [D.rimR1, D.rimZ],
    [D.rimR0, D.rimZ, e],
    [D.rimR0 - G.wallLean, groundZ(D.rimR0 - G.wallLean) - 0.04],
  ]);
  const lip = roundPath([
    [gIn + G.wallLean, groundZ(gIn + G.wallLean) - 0.04],
    [gIn, D.lipZ, e],
    [D.bezelInnerR, D.lipZ, e],
    [D.bezelInnerR, D.bezelZ0, 0.04],
    [D.gripR - G.foot, D.bezelZ0],
  ]);
  return lathe([rim, lip], { segs: 360 });
}

function turnedGround() {
  return lathe([[[D.groundR1 + 0.02, groundZ(D.groundR1 + 0.02)], [G.groundIn - 0.02, groundZ(G.groundIn - 0.02)]]],
    { segs: 360, tile: G.grainTile });
}

// ---------------------------------------------------------------------------------------------------------------
// The grip: a rounded shoulder and an upright side, out of which a leaning round cutter has scooped 60 hollows.
// At each height the surface is the lesser of the ring's own radius and the cutter's, and every vertex carries the
// true normal of whichever of the two it lies on, so the polished metal reflects without facets. A crest stands on
// each minute and a hollow half-way between.

function gripSkin() {
  const N = D.grips, pitch = TAU / N, C = G.cutR;
  const a = D.gripR - D.rimR1, b = D.rimZ - G.shoulderZ, q = G.foot, zLow = D.bezelZ0 + q;

  // the ring's own section, u from 0 (the rim's edge) to 3 (the underside): [r, z, normal r, normal z]
  const prof = (u) => {
    if (u <= 1) {
      const f = u * Math.PI / 2, nr = b * Math.sin(f), nz = a * Math.cos(f), l = Math.hypot(nr, nz);
      return [D.rimR1 + a * Math.sin(f), G.shoulderZ + b * Math.cos(f), nr / l, nz / l];
    }
    if (u <= 2) return [D.gripR, G.shoulderZ - (u - 1) * (G.shoulderZ - zLow), 1, 0];
    const f = (u - 2) * Math.PI / 2;
    return [D.gripR - q + q * Math.cos(f), zLow - q * Math.sin(f), Math.cos(f), -Math.sin(f)];
  };
  const uOfZ = (z) => 1 + (G.shoulderZ - z) / (G.shoulderZ - zLow);

  // the radius of the hollow's floor at a height: a straight lean from gripValleyR at gripZ1, then a short run-out
  const lean0 = D.gripValleyR + (D.gripZ1 - D.gripZ0) * G.floorLean;
  const floorAt = (z) => {
    const lean = D.gripValleyR + (D.gripZ1 - z) * G.floorLean, end = lean0 + (D.gripZ0 - z) * G.floorEnd;
    const k = 0.06, h = Math.max(k - Math.abs(lean - end), 0) / k;
    return Math.max(lean, end) + h * h * k / 4;
  };
  // the cutter's radius at an angle from the hollow's middle
  const cutAt = (dth, z) => {
    const c = floorAt(z) + C, s = c * Math.sin(dth);
    return c * Math.cos(dth) - Math.sqrt(Math.max(0, C * C - s * s));
  };
  // half the angle a hollow takes at a height where the ring's radius is R (0 where the cutter does not reach)
  const halfAt = (R, z) => {
    const v = floorAt(z);
    if (R <= v + 1e-5) return 0;
    const c = v + C;
    return Math.acos(Math.min(1, (R * R + c * c - C * C) / (2 * R * c)));
  };

  // rows: one exactly at the hollows' tips and one exactly where they run out, and close rows just inside both
  let lo = 0, hi = 1;
  for (let i = 0; i < 50; i++) { const m = (lo + hi) / 2, p = prof(m); if (p[0] > floorAt(p[1])) hi = m; else lo = m; }
  const uTip = hi, zEnd = D.gripZ0 - (D.gripR - lean0) / G.floorEnd;
  const us = [0, uTip * 0.5, uTip];
  for (let i = 1; i <= 22; i++) us.push(uTip + (1 - uTip) * Math.pow(i / 22, 1.7));
  for (const dz of [1.6, 1.1, 0.75, 0.5, 0.32, 0.2, 0.12, 0.06, 0.02, 0]) us.push(uOfZ(zEnd + dz));
  us.push(2, 2.25, 2.5, 2.75, 3);

  const nL = 4, nIn = 24, cols = 2 * nL + nIn + 2, rows = us.length, count = rows * N * cols;
  const P = new Float32Array(count * 3), Nn = new Float32Array(count * 3), Cc = new Float32Array(count * 3);
  let deepest = Infinity, widest = 0, tipZ = 0;
  for (let i = 0; i < rows; i++) {
    const [R, z, nr, nz] = prof(us[i]);
    const E = us[i] > uTip && z > zEnd ? halfAt(R, z) : 0;
    if (i === 2) tipZ = z;
    // one pitch of columns: [angle from the hollow's middle, on the cutter?]
    const one = [];
    for (let k = 0; k < nL; k++) one.push([-pitch / 2 + (k / nL) * (pitch / 2 - E), false]);
    one.push([-E, false]);
    for (let k = 0; k <= nIn; k++) one.push([-E * Math.cos(Math.PI * k / nIn), E > 0]);
    one.push([E, false]);
    for (let k = 1; k < nL; k++) one.push([E + (k / nL) * (pitch / 2 - E), false]);
    for (let g = 0; g < N; g++) {
      const mid = (g + 0.5) * pitch;   // angle from 12 o'clock, clockwise
      for (let j = 0; j < cols; j++) {
        const [dth, cut] = one[j];
        const th = mid + dth, sn = Math.sin(th), cs = Math.cos(th);   // radial (sn, cs), tangent (cs, -sn)
        let r = R, n0 = nr, n1 = 0, n2 = nz, shade = 1;
        if (cut) {
          r = Math.min(R, cutAt(dth, z));
          const hT = 2e-5, hZ = 1e-4;
          const rT = (cutAt(dth + hT, z) - cutAt(dth - hT, z)) / (2 * hT);
          const rZ = (cutAt(dth, z + hZ) - cutAt(dth, z - hZ)) / (2 * hZ);
          const l = Math.hypot(r, rT, r * rZ) || 1;
          n0 = r / l; n1 = -rT / l; n2 = -r * rZ / l;
          const d = Math.min(1, (R - r) / 0.55);
          shade = 1 - 0.3 * d * d * (3 - 2 * d);
          if (r < deepest) deepest = r;
        }
        if (r > widest) widest = r;
        const k = ((i * N + g) * cols + j) * 3;
        P[k] = r * sn; P[k + 1] = r * cs; P[k + 2] = z;
        Nn[k] = n0 * sn + n1 * cs; Nn[k + 1] = n0 * cs - n1 * sn; Nn[k + 2] = n2;
        Cc[k] = Cc[k + 1] = Cc[k + 2] = shade;
      }
    }
  }
  const around = N * cols, idx = [];
  for (let i = 0; i < rows - 1; i++) {
    for (let j = 0; j < around; j++) {
      const j1 = (j + 1) % around;
      const p00 = i * around + j, p01 = i * around + j1, p10 = (i + 1) * around + j, p11 = (i + 1) * around + j1;
      // rows run downwards and columns clockwise seen from the dial side: this order faces outwards
      idx.push(p00, p10, p01, p01, p10, p11);
    }
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(P, 3));
  geo.setAttribute('normal', new THREE.BufferAttribute(Nn, 3));
  geo.setAttribute('color', new THREE.BufferAttribute(Cc, 3));
  geo.setIndex(idx);
  return { geo, deepest, widest, tipZ, zEnd };
}

// ---------------------------------------------------------------------------------------------------------------
// The scale. Every figure is drawn flat as closed outlines in (u, v): u to the right as the figure is read, v up
// it, which on the bezel is outwards, so the tops of the numerals are towards the rim. v = 0 is at scaleR0.

const DEF_R = 0.06;   // the corner of anything not given a radius of its own

function digitOutlines(ch) {
  const H = D.scaleR1 - D.scaleR0, s = G.stroke, m = H / 2;
  const W = ch === '1' ? G.oneW : G.digitW, x0 = -W / 2, x1 = W / 2;
  const ro = 0.72, ri = 0.14;
  switch (ch) {
    case '0': return {
      w: W,
      loops: [
        roundPoly([[x0, 0], [x1, 0], [x1, H], [x0, H]], 0.8, 8),
        roundPoly([[x0 + s, s], [x0 + s, H - s], [x1 - s, H - s], [x1 - s, s]], 0.3, 6),
      ],
    };
    case '1': return {
      w: W,
      loops: [roundPoly([[x1 - s, 0], [x1, 0], [x1, H], [x1 - s - 0.05, H], [x0, H - 0.62], [x0, H - 1.2], [x1 - s, H - 0.74]], DEF_R, 4)],
    };
    case '2': return {
      w: W,
      loops: [roundPoly([[x0, 0], [x1, 0], [x1, s], [x0 + s, s], [x0 + s, m - s / 2, ri], [x1, m - s / 2, ro], [x1, H, ro],
        [x0, H], [x0, H - s], [x1 - s, H - s, ri], [x1 - s, m + s / 2, ri], [x0, m + s / 2, ro]], DEF_R, 6)],
    };
    case '3': return {
      w: W,
      loops: [roundPoly([[x0, 0], [x1, 0, ro], [x1, m - 0.14, 0.3], [x1 - 0.2, m, 0.1], [x1, m + 0.14, 0.3], [x1, H, ro],
        [x0, H], [x0, H - s], [x1 - s, H - s, ri], [x1 - s, m + s / 2, ri], [x0 + 0.95, m + s / 2], [x0 + 0.95, m - s / 2],
        [x1 - s, m - s / 2, ri], [x1 - s, s, ri], [x0, s]], DEF_R, 6)],
    };
    case '4': {
      const xv1 = x1 - 0.5, xv0 = xv1 - s, yb = 0.55, yt = yb + s;
      const A = [x0, yt + 0.1], B = [xv0 - 0.15, H];
      const dx = B[0] - A[0], dy = B[1] - A[1], l = Math.hypot(dx, dy), d = s * 0.92;
      const ax = A[0] + (dy / l) * d, ay = A[1] - (dx / l) * d;   // a point on the diagonal's inner edge
      const hx = ax + ((yt - ay) / dy) * dx, hy = ay + ((xv0 - ax) / dx) * dy;
      return {
        w: W,
        loops: [
          roundPoly([[xv0, 0], [xv1, 0], [xv1, yb], [x1, yb], [x1, yt], [xv1, yt], [xv1, H], [B[0], H], [A[0], A[1]], [x0, yb], [xv0, yb]], DEF_R, 4),
          roundPoly([[hx, yt], [xv0, hy], [xv0, yt]], 0.08, 4),
        ],
      };
    }
    case '5': return {
      w: W,
      loops: [roundPoly([[x0, 0], [x1, 0, ro], [x1, m + s / 2, ro], [x0 + s, m + s / 2, ri], [x0 + s, H - s], [x1, H - s], [x1, H],
        [x0, H], [x0, m - s / 2], [x1 - s, m - s / 2, ri], [x1 - s, s, ri], [x0, s]], DEF_R, 6)],
    };
    default: throw new Error(`no outline for the digit ${ch}`);
  }
}

/** Every figure of the scale as { minute (may be fractional), loops }, outer loop first. */
function scaleFigures() {
  const H = D.scaleR1 - D.scaleR0, figs = [];
  const bar = (w, len) => [roundPoly([[-w / 2, 0], [w / 2, 0], [w / 2, len], [-w / 2, len]], 0.07, 4)];
  // the triangle at 60: apex towards the centre, its base following the arc at scaleR1
  {
    const half = G.triBase / 2, R = D.scaleR1, pts = [[0, 0, 0.12]], n = 12;
    for (let k = 0; k <= n; k++) {
      const x = half - (2 * half * k) / n;
      const p = [-x, Math.sqrt(R * R - x * x) - D.scaleR0];
      if (k === 0 || k === n) p.push(0.1); else p.push(0);
      pts.push(p);
    }
    // pts runs apex, then the base from left to right: clockwise, so turn it round
    figs.push({ minute: 0, loops: [roundPoly(pts.reverse(), 0, 5)], name: 'triangle' });
  }
  for (let mn = 1; mn < 60; mn++) {
    if (mn % 10 === 0) {
      const text = String(mn), outs = [...text].map(digitOutlines);
      const total = outs.reduce((sum, o) => sum + o.w, 0) + G.digitGap * (outs.length - 1);
      let x = -total / 2;
      for (const o of outs) {
        const centre = x + o.w / 2;   // mm along the arc at midR; each digit stands radially at its own angle
        figs.push({ minute: mn + (centre / G.midR) / (TAU / 60), loops: o.loops, name: text });
        x += o.w + G.digitGap;
      }
    } else if (mn % 5 === 0) figs.push({ minute: mn, loops: bar(G.barLong, H), name: 'bar' });
    else if (mn < 15) figs.push({ minute: mn, loops: bar(G.barMinute, D.scaleMinuteR1 - D.scaleR0), name: 'minute bar' });
  }
  return figs;
}

/** Cut any side longer than `max` into equal pieces, so a long edge follows the cone. */
function densify(loop, max = 0.45) {
  const out = [];
  loop.forEach((p, i) => {
    const q = loop[(i + 1) % loop.length], n = Math.max(1, Math.ceil(Math.hypot(q[0] - p[0], q[1] - p[1]) / max));
    for (let k = 0; k < n; k++) out.push([p[0] + (q[0] - p[0]) * k / n, p[1] + (q[1] - p[1]) * k / n]);
  });
  return out;
}

/** Drop points that repeat their neighbour (rounded corners that meet end to end). */
function clean(loop) {
  return loop.filter((p, i) => { const q = loop[(i + loop.length - 1) % loop.length]; return Math.hypot(p[0] - q[0], p[1] - q[1]) > 1e-4; });
}

/**
 * The figures as solids standing on the cone: walls from just under the ground up to the edge break (given to the
 * blasted metal, as the walls are in bezel-macro-1), then the break and the flat top (polished). Built flat and
 * then lifted by the ground's height at each point, so feet meet the ground and tops follow its slope.
 */
function reliefGeo(figs) {
  const slope = (D.groundZ1 - D.groundZ0) / (D.groundR1 - D.groundR0);
  const mk = () => ({ P: [], N: [], U: [], I: [] });
  const top = mk(), wall = mk();
  let rMin = Infinity, rMax = 0;
  const hTop = D.reliefH, hMid = D.reliefH - G.breakE, hFoot = -G.sink;
  const wallTilt = G.draft / (hMid - hFoot);

  for (const fig of figs) {
    const th = fig.minute * (TAU / 60), sn = Math.sin(th), cs = Math.cos(th);
    // (u, v, height above the ground, normal in u, v, z) to a vertex on the cone
    const put = (buf, u, v, h, nu, nv, nz) => {
      const vr = v + D.scaleR0;
      const x = vr * sn + u * cs, y = vr * cs - u * sn, r = Math.hypot(x, y);
      let nx = nv * sn + nu * cs, ny = nv * cs - nu * sn;
      // lifting by the cone's height shears the solid: normals shear the other way
      nx -= nz * slope * (x / r); ny -= nz * slope * (y / r);
      const l = Math.hypot(nx, ny, nz) || 1;
      buf.P.push(x, y, groundZ(r) + h); buf.N.push(nx / l, ny / l, nz / l); buf.U.push(x / G.grainTile, y / G.grainTile);
      if (h > 0) { if (r < rMin) rMin = r; if (r > rMax) rMax = r; }
      return buf.P.length / 3 - 1;
    };
    const tops = [];
    fig.loops.forEach((raw, li) => {
      let loop = clean(raw.map(p => [p[0], p[1]]));
      // the outer loop anticlockwise, holes clockwise: the metal is then always on the left of travel
      if ((polyArea(loop) > 0) !== (li === 0)) loop.reverse();
      loop = densify(loop);
      const n = loop.length, nrm = polyNormals(loop);
      const foot = insetPoly(loop, -G.draft), cap = insetPoly(loop, G.breakE);
      const wf = [], wm = [], bm = [], bt = [];
      for (let i = 0; i < n; i++) {
        const [nu, nv] = nrm[i], wl = Math.hypot(1, wallTilt);
        wf.push(put(wall, foot[i][0], foot[i][1], hFoot, nu / wl, nv / wl, wallTilt / wl));
        wm.push(put(wall, loop[i][0], loop[i][1], hMid, nu / wl, nv / wl, wallTilt / wl));
        bm.push(put(top, loop[i][0], loop[i][1], hMid, nu * Math.SQRT1_2, nv * Math.SQRT1_2, Math.SQRT1_2));
        bt.push(put(top, cap[i][0], cap[i][1], hTop, nu * Math.SQRT1_2, nv * Math.SQRT1_2, Math.SQRT1_2));
      }
      for (let i = 0; i < n; i++) {
        const j = (i + 1) % n;
        wall.I.push(wf[i], wf[j], wm[j], wf[i], wm[j], wm[i]);
        top.I.push(bm[i], bm[j], bt[j], bm[i], bt[j], bt[i]);
      }
      tops.push(cap);
    });
    // the flat top, with its holes
    const flat = tops.flat(), base = [];
    for (const p of flat) base.push(put(top, p[0], p[1], hTop, 0, 0, 1));
    const v2 = (l) => l.map(p => new THREE.Vector2(p[0], p[1]));
    for (const [a, b, c] of THREE.ShapeUtils.triangulateShape(v2(tops[0]), tops.slice(1).map(v2))) {
      const A = flat[a], B = flat[b], C = flat[c];
      const ccw = (B[0] - A[0]) * (C[1] - A[1]) - (C[0] - A[0]) * (B[1] - A[1]) > 0;
      // (u, v) to (x, y) is a turn, not a mirror, so anticlockwise there is anticlockwise here: facing +Z
      if (ccw) top.I.push(base[a], base[b], base[c]); else top.I.push(base[a], base[c], base[b]);
    }
  }
  const geo = (b) => {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(b.P, 3));
    g.setAttribute('normal', new THREE.Float32BufferAttribute(b.N, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(b.U, 2));
    g.setIndex(b.I);
    return g;
  };
  return { top: geo(top), wall: geo(wall), rMin, rMax };
}

// ---------------------------------------------------------------------------------------------------------------

export function buildBezel({ M, renderer, frozen, report }) {
  void frozen;
  const group = new THREE.Group();
  group.name = 'bezel';
  const ring = new THREE.Group();
  ring.name = 'bezel ring';
  group.add(ring);

  const mats = materials(M, renderer);
  const skin = gripSkin();
  const figs = scaleFigures();
  const relief = reliefGeo(figs);

  const grip = part(skin.geo, mats.polishedAO, 'bezel grip');
  const polished = part(merge([turnedPolished(), relief.top]), mats.polished, 'bezel rims and scale');
  const ground = part(merge([turnedGround(), relief.wall]), mats.blasted, 'bezel ground');
  ring.add(grip, polished, ground);

  let triangles = 0, drawCalls = 0;
  ring.traverse((o) => { if (o.isMesh) { triangles += o.geometry.index.count / 3; drawCalls++; } });
  report.bezel = {
    triangles, drawCalls, grips: D.grips, figures: figs.length,
    gripDeepestR: +skin.deepest.toFixed(3), gripWidestR: +skin.widest.toFixed(3),
    hollowTipZ: +skin.tipZ.toFixed(3), hollowEndZ: +skin.zEnd.toFixed(3),
    scaleR: [+relief.rMin.toFixed(3), +relief.rMax.toFixed(3)],
  };
  const warn = (ok, msg) => { if (!ok) report.warnings.push(`bezel: ${msg}`); };
  warn(Math.abs(skin.widest - D.gripR) < 1e-3, `the grip's crests are at r ${skin.widest.toFixed(3)}, not gripR ${D.gripR}`);
  warn(skin.deepest > D.rimR1 + 0.05, `the hollows reach in to r ${skin.deepest.toFixed(3)}, into the rim (rimR1 ${D.rimR1})`);
  warn(skin.zEnd > D.bezelZ0 + G.foot, `the hollows run out at z ${skin.zEnd.toFixed(3)}, below the plain band`);
  warn(relief.rMin > G.groundIn + G.wallLean + 0.05, `the scale reaches in to r ${relief.rMin.toFixed(3)}, into the lip`);
  warn(relief.rMax < D.groundR1 - G.wallLean - 0.05, `the scale reaches out to r ${relief.rMax.toFixed(3)}, into the rim`);
  warn(figs.length === 29, `the scale has ${figs.length} figures, not 29`);
  warn(triangles < 350000, `${triangles} triangles, over the bezel's share of 350,000`);
  return { group, ring, grip };
}
