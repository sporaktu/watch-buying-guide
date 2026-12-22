// The mid-case: body, four lugs, six guards, four notches, three buttons. It is cut from convex solids (solids.js) that meet
// at hidden faces. Everything is drawn once for the quarter towards 1 o'clock and mirrored plane by plane.
// Faces that run on from one solid to the next (the brushed lug fronts, the mirror flanks, the underside) take their shading
// from their place on the watch, not from the solid, so the joints do not show.
import * as THREE from '../../vendor/three.module.js';
import { lathe, gridGeo, arc } from '../../kit/geo.js';
import { D, TIER, tier, lugTop } from './dims.js';
import { plane, solid, collector } from './solids.js';

const EDGE = 0.1;
const OUT = D.bodyX - TIER.foot[0];          // the body stands this far outside the bezel's foot all round: a fine ledge
const BODY = tier('foot', OUT);
const [CX, CY] = [BODY[1][0], BODY[1][1]];   // the corner where the body's straight side turns into the cut
const CUT = Math.atan2(BODY[1][0] - BODY[2][0], BODY[2][1] - BODY[1][1]);   // the cut's normal, up from 3 o'clock: 24 degrees
const N = [Math.cos(CUT), Math.sin(CUT), 0];
const off = (x, y) => x * N[0] + y * N[1], CUT_D = off(CX, CY);
const bodyAt = (y) => (y <= CY ? CX : (CUT_D - y * N[1]) / N[0]);           // half the body's width at y

const GO = D.guardOut, TILT = D.btnTilt * Math.PI / 180;
const BTN = { x: D.btnX - D.btnR * Math.sin(TILT) + 0.04, y: D.btnY + 0.05, cap: 0.78, stem: 0.98 };
const NOTCH_R = 2.5;                         // [E] the notch's floor turns the corner in a round, not in a crease
const Y0 = 12.0;                             // the lug blocks begin here, inside the outer guards
// The lugs' lower edge, side picture 78123 [R]: level to the guard's end, then an arch down to lugLowZ.
const under = (y) => (y <= GO.flankY ? 0 : D.lugLowZ * ((y - GO.flankY) / (D.lugLowY - GO.flankY)) ** 1.5);
const underSlope = (y) => (y <= GO.flankY ? 0 : 1.5 * D.lugLowZ * Math.sqrt(y - GO.flankY) / (D.lugLowY - GO.flankY) ** 1.5);

const CROWN = [-0.02, 0.34];
const unit = (a) => { const l = Math.hypot(...a); return a.map(v => v / l); };
/** A face whose normals lean outwards evenly from the point c, `k` radians a millimetre: a hand polished flat. */
const leaning = (p, c, k) => { p.shade = (q) => unit(p.n.map((v, i) => v + k * (q[i] - c[i]))); return p; };

/** solid() for the quarter (sx, sy), with each face's own shading. */
function cut(out, planes, sx, sy, edge = EDGE) {
  const m = [sx, sy, 1], turned = planes.map((p, i) => ({ ...p, n: p.n.map((v, c) => v * m[c]), finish: p.finish && p.shade ? `${p.finish}|${i}` : p.finish }));
  const parts = solid(turned, { edge });
  for (const [name, g] of Object.entries(parts)) {
    const [finish, i] = name.split('|');
    if (i !== undefined) {
      const P = g.attributes.position, Q = g.attributes.normal;
      for (let v = 0; v < P.count; v++) Q.setXYZ(v, ...planes[i].shade([P.getX(v) * sx, P.getY(v) * sy, P.getZ(v)]).map((c, k) => c * m[k]));
    }
    out.add({ [finish]: g });
  }
}
const hidden = (n, p) => plane(n, p, null);
/** A wall standing on the line a to b, the steel on the left of travel. */
const wall = (a, b, finish, opts) => plane([b[1] - a[1], a[0] - b[0], 0], [...a, 0], finish, opts);
const top = () => plane([0, 0, 1], [0, 0, D.ledgeZ]);
const bottom = () => plane([0, 0, -1], [0, 0, 0], 'brushed');
/** The three outer faces of a guard: n is its direction, at `face` from the middle; `body` the distance of the body behind it. */
function guardFaces(n, face, body, mid, along) {
  const run = face - body, at = (d, z) => [n[0] * d, n[1] * d, z], up = D.ledgeZ - D.guardHigh;
  // The upper bevel is slightly crowned, or from the front it mirrors one point of the room and turns one flat grey or black.
  // CROWN [E]: how far its normal turns towards the reader at the satin face and at the ledge; `along`: radians a millimetre.
  const bevel = plane([n[0] * up, n[1] * up, run], at(face, D.guardHigh), 'guard'), rise = unit([-n[0] * run, -n[1] * run, up]);
  bevel.shade = (q) => {
    const f = CROWN[0] + (CROWN[1] - CROWN[0]) * (q[2] - D.guardHigh) / up, g = along * ((q[1] - mid[1]) * n[0] - (q[0] - mid[0]) * n[1]);
    return unit(bevel.n.map((v, i) => v + f * rise[i] + g * [-n[1], n[0], 0][i]));
  };
  return [
    leaning(plane(n, at(face, 0), 'satin', { grain: [0, 0, 1] }), [...mid, 1.65], 0.018),
    bevel,
    leaning(plane([n[0] * D.guardLow, n[1] * D.guardLow, -run], at(face, D.guardLow)), [...mid, 0.4], 0.036),
  ];
}

const front = () => {
  const y0 = TIER.foot[1], dz = lugTop(y0) - lugTop(D.lugTipY), dy = D.lugTipY - y0;
  // the lean across the case is slight: the face is flat, but a belt never leaves it dead flat
  const p = plane([0, dz, dy], [0, y0, D.ledgeZ], 'brushed'), n = p.n;
  p.shade = (q) => unit([0.008 * q[0], n[1] + 0.012 * (q[1] - 17.8), n[2]]);
  return p;
};
const flank = () => leaning(plane(N, [CX, CY, 0]), [bodyAt(16), 16, 1.6], 0.028);

/** The hollow round where a guard's end runs into the notch's floor: a: the corner, u and w: unit directions along the two walls. */
function hollow(out, a, u, w, r, sx, sy, zTop, zLow) {
  const half = Math.acos(u[0] * w[0] + u[1] * w[1]) / 2, t = r / Math.tan(half), m = unit([u[0] + w[0], u[1] + w[1]]);
  const c = [a[0] + m[0] * r / Math.sin(half), a[1] + m[1] * r / Math.sin(half)], K = 8;
  const p0 = [a[0] + u[0] * t, a[1] + u[1] * t], p1 = [a[0] + w[0] * t, a[1] + w[1] * t];
  const a0 = Math.atan2(p0[1] - c[1], p0[0] - c[0]);
  let da = Math.atan2(p1[1] - c[1], p1[0] - c[0]) - a0;
  if (da > Math.PI) da -= 2 * Math.PI; if (da < -Math.PI) da += 2 * Math.PI;
  const at = (i) => [c[0] + r * Math.cos(a0 + da * i / K), c[1] + r * Math.sin(a0 + da * i / K)];
  const zs = (i, j) => (j ? zTop(at(i)) : zLow(at(i)));
  const flip = (da > 0) !== (sx * sy < 0);
  out.add({ polished: gridGeo(K + 1, 2, (i, j, o) => { const p = at(i); o[0] = p[0] * sx; o[1] = p[1] * sy; o[2] = zs(i, j); }, null, { flip }) });
  // its two ends: flat webs from the corner
  const P = [], Q = [], U = [];
  for (const j of [0, 1]) for (let i = 0; i < K; i++) {
    const tri = [a, at(i), at(i + 1)].map((p, k) => [p[0] * sx, p[1] * sy, k ? zs(i + k - 1, j) : (j ? zTop(a) : zLow(a))]);
    const area = (tri[1][0] - tri[0][0]) * (tri[2][1] - tri[0][1]) - (tri[2][0] - tri[0][0]) * (tri[1][1] - tri[0][1]);
    if ((area > 0) !== (j === 1)) tri.reverse();
    const [e, f] = [1, 2].map(k => tri[k].map((v, c) => v - tri[0][c]));
    const n = unit([e[1] * f[2] - e[2] * f[1], e[2] * f[0] - e[0] * f[2], e[0] * f[1] - e[1] * f[0]]);
    for (const p of tri) { P.push(...p); Q.push(...n); U.push(0, 0); }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(Q, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2));
  out.add({ polished: g });
}

export async function buildCase({ F }) {
  const group = new THREE.Group(), out = collector(), buttons = {};
  const [gy, gy1, gx, gx1] = D.guardMid;
  // where the middle guard's oblique end meets the body
  const midEnd = [CX, gy + (gx - CX) * (gy1 - gy) / (gx - gx1)];

  for (const sx of [1, -1]) {
    // the middle guard, whole: symmetrical about 3 o'clock
    cut(out, [
      ...guardFaces([1, 0, 0], gx, CX, [gx - 0.7, 0], 0.028), top(), bottom(), hidden([-1, 0, 0], [14, 0, 0]),
      leaning(wall([gx, gy], midEnd), [18.2, 4, 2], 0.05), leaning(wall([midEnd[0], -midEnd[1]], [gx, -gy]), [18.2, -4, 2], 0.05),
    ], sx, 1);

    for (const sy of [1, -1]) {
      // the outer guard, along the cut
      const nIn = [bodyAt(GO.notchY), GO.notchY], lIn = [bodyAt(GO.flankY), GO.flankY], mid = [16.2, 10.1];
      cut(out, [
        ...guardFaces(N, off(...GO.a), CUT_D, mid, 0.1), top(), bottom(), hidden([-N[0], -N[1], 0], [N[0] * 15.15, N[1] * 15.15, 0]),
        leaning(wall(nIn, GO.a), [16.8, 8, 2], 0.05), leaning(wall(GO.b, lIn), [15, 12.1, 2], 0.05),
      ], sx, sy);

      // the notch's floor, from inside one guard to inside the next, turning the corner in a round
      const tl = NOTCH_R * Math.tan(CUT / 2), c = [CX - NOTCH_R, CY - tl], steps = 6, floor = [];
      for (let i = 0; i <= steps; i++) {
        const a = CUT * i / steps, n = [Math.cos(a), Math.sin(a), 0], p = plane(n, [c[0] + NOTCH_R * n[0], c[1] + NOTCH_R * n[1], 0]);
        p.shade = (q) => { const b = Math.max(0, Math.min(CUT, Math.atan2(q[1] - c[1], q[0] - c[0]))); return unit([Math.cos(b), Math.sin(b), 0.03 * (q[2] - 2)]); };
        floor.push(p);
      }
      cut(out, [...floor, top(), bottom(), hidden([0, -1, 0], [0, 4.4, 0]), hidden([0, 1, 0], [0, 8.3, 0]), hidden([-1, 0, 0], [14, 0, 0])], sx, sy);

      // the hollows either side of the floor
      const slope = (D.ledgeZ - D.guardHigh), low = D.guardLow;
      const zs = (d0, run) => [(p) => D.ledgeZ - 0.03 - slope * Math.max(0, d0(p)) / run, (p) => 0.03 + low * Math.max(0, d0(p)) / run];
      hollow(out, midEnd, unit([gx - midEnd[0], gy - midEnd[1]]), [0, 1], 0.35, sx, sy, ...zs(p => p[0] - CX, gx - CX));
      hollow(out, nIn, unit([GO.a[0] - nIn[0], GO.a[1] - nIn[1]]), [N[1], -N[0]], 0.35, sx, sy, ...zs(p => off(...p) - CUT_D, off(...GO.a) - CUT_D));

      // the corner of the body with the root of the lug, above z = 0.5
      const nx = D.notchX, ny = D.notchY, join = 0.5;
      // The ledge and the sloping front are cut apart at the bezel's foot: a rounded edge there would show as a line of light
      // under the bezel.
      const foot = TIER.foot[1], side = [flank(), hidden([0, 0, -1], [0, 0, join]), hidden([-1, 0, 0], [nx, 0, 0])];
      cut(out, [top(), ...side, hidden([0, -1, 0], [0, Y0, 0]), hidden([0, 1, 0], [0, foot, 0])], sx, sy);
      cut(out, [front(), ...side, hidden([0, -1, 0], [0, foot, 0]), hidden([0, 1, 0], [0, ny, 0])], sx, sy);
      // under it, the arch of the underside in short pieces with one smooth shading
      const arch = [Y0, GO.flankY, 13.2, 14, 14.8, 15.6, 16.4, 17.2, ny];
      const archFace = (y0, y1) => {
        const a = under(y0), b = under(y1), p = plane([0, b - a, -(y1 - y0)], [0, y0, a], 'brushed');
        p.shade = (q) => unit([0.012 * (q[0] - 11), underSlope(q[1]), -1]);
        return p;
      };
      for (let i = 1; i < arch.length; i++) {
        cut(out, [flank(), archFace(arch[i - 1], arch[i]), hidden([0, 0, 1], [0, 0, join]), hidden([0, -1, 0], [0, arch[i - 1], 0]), hidden([0, 1, 0], [0, arch[i], 0]),
          plane([-1, 0, 0], [nx, 0, 0])], sx, sy);
      }
      // the free end of the lug beside the end bar
      const tip = plane([0, D.lugTipZ - D.lugLowZ, -(D.lugTipY - D.lugLowY)], [0, D.lugTipY, D.lugTipZ], 'satin');
      cut(out, [front(), flank(), leaning(tip, [11, 19.4, -0.6], 0.03), archFace(ny, D.lugLowY), leaning(plane([-1, 0, 0], [nx, 0, 0]), [nx, 18.9, 0.3], 0.05), hidden([0, -1, 0], [0, ny, 0])], sx, sy);

      if (sx > 0) {      // the bar of steel between the lugs, above and below the bezel
        const ends = [bottom(), hidden([1, 0, 0], [nx + 0.1, 0, 0]), hidden([-1, 0, 0], [-nx - 0.1, 0, 0])];
        cut(out, [top(), ...ends, hidden([0, -1, 0], [0, Y0 + 0.2, 0]), hidden([0, 1, 0], [0, foot, 0])], 1, sy);
        cut(out, [front(), ...ends, hidden([0, -1, 0], [0, foot, 0]), leaning(plane([0, 1, 0], [0, ny, 0]), [0, ny, 1], 0.012)], 1, sy);
      }
    }
  }

  // The buttons. Each hangs in a holder turned to its own direction, so sliding the button along x slides it along its axis.
  const deep = 2.2, R = D.btnR, b = 0.13, dome = 0.09;
  for (const [name, [sx, sy]] of Object.entries(D.btnAt)) {
    const holder = new THREE.Group(), button = new THREE.Group();
    holder.position.set(sx * BTN.x, sy * BTN.y, D.btnZ);
    holder.rotation.z = sx * sy * TILT;
    const turn = (g) => { g.rotateY(Math.PI / 2); if (sx < 0) g.rotateZ(Math.PI); return g; };      // the lathe's axis, +z, to the outside
    const rim = R - b, end = []; for (let i = 0; i <= 8; i++) { const r = rim * (1 - i / 8); end.push([r, dome * (1 - (r / rim) ** 2)]); }
    const cap = lathe([
      [[BTN.stem, -deep], [BTN.stem, -BTN.cap]],
      [[BTN.stem, -BTN.cap], [R - 0.06, -BTN.cap]],
      arc(R - 0.06, -BTN.cap + 0.06, 0.06, -Math.PI / 2, 0, 4),
      [[R, -BTN.cap + 0.06], [R, -b - 0.03]],
      arc(R - 0.03, -b - 0.03, 0.03, 0, Math.PI / 4, 3),
      [[R - 0.0088, -b - 0.0088], [rim, 0]],
      end,
    ], { segs: 56 });
    const mesh = new THREE.Mesh(turn(cap), F.polished);
    mesh.name = `button ${name}`;
    button.add(mesh); holder.add(button); group.add(holder); buttons[name] = button;
  }

  group.add(out.meshes({ polished: F.polished, guard: F.guard, edge: F.edge, brushed: F.brushed, satin: F.satin }));
  return { group, buttons };
}
