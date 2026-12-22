// The beads-of-rice bracelet: seven columns, a brushed link on each edge and five polished beads between them. Two kinds
// of rigid row take turns down the band, half a link apart: the edges with beads 2 and 4 (row A), and beads 1, 3 and 5
// (row B). Every piece spans one joint-to-joint step of the chain solved in dims.js and overlaps its neighbours.
//
// One half is built and drawn twice, the second turned half a turn about the watch's axis. The pieces are merged by
// finish: brushed skins, polished beads and edges, and a dark core behind the gaps.
import * as THREE from '../../vendor/three.module.js';
import { merge } from '../../kit/geo.js';
import { linkProfile, piece, sideBright, sideHair } from '../../kit/link.js';
import { checkBand, placeLink } from '../../kit/knuckle.js';
import { DEG } from '../../kit/loop.js';
import { BAND, D, END, edgeX, endTop, pieces, solveBand } from './dims.js';
import { part } from './shapes.js';

const B = BAND, HAIR = 0.02, MIDS = [-2, -1, 0, 1, 2].map(k => k * B.bead);
const mid = B.pitch / 2;

/** Side profiles in a piece's own frame: y along the band from its first joint, z away from the wrist. */
export const PROFILE = {
  edge: linkProfile({ y0: mid - B.edgeLen / 2, y1: mid + B.edgeLen / 2, up: B.up, down: B.down, crown: 0.2, endAlong: 1.75, endDown: 1.35, sq: 2.15, underR: 1.3, nEnd: 10, nUnder: 6, step: 0.8 }),
  bead: linkProfile({ y0: mid - B.beadLen / 2, y1: mid + B.beadLen / 2, up: B.beadUp, down: B.beadDown, crown: 0.02, endAlong: B.beadLen / 2 - 0.02, endDown: 1.25, sq: 2.45, underR: 1.1, nEnd: 16, nUnder: 5, step: 0.7 }),
};

/** Light reaching a point of a link's skin: less deep in the gaps between links, full on both faces. */
const shade = (prof, zTop, zLow) => prof.map(([, z]) => { const t = (z - zLow) / (zTop - zLow); return 0.34 + 0.66 * Math.min(1, Math.max((t - 0.42) / 0.4, (0.16 - t) / 0.14, 0)); });

function place(L, j, geos) {
  // local (x, y, z) -> the band's place on the watch: y along the chain, z outward
  const a = L.heading[j], c = Math.cos(a), s = Math.sin(a), p = L.pins[j];
  const m = new THREE.Matrix4().set(1, 0, 0, 0, 0, c, -s, p[0], 0, s, c, p[1], 0, 0, 0, 1);
  return geos.map(g => g.applyMatrix4(m));
}

const cylinder = (r, x0, x1, n = 14, grey = 0.4) => {
  const g = new THREE.CylinderGeometry(r, r, x1 - x0, n, 1, true).rotateZ(Math.PI / 2).translate((x0 + x1) / 2, 0, 0);
  return tint(g, grey);
};
const slab = (x0, x1, y0, y1, z0, z1, grey) => tint(new THREE.BoxGeometry(x1 - x0, y1 - y0, z1 - z0).translate((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2), grey);
function tint(g, grey) { g.setAttribute('color', new THREE.Float32BufferAttribute(new Float32Array(g.attributes.position.count * 3).fill(grey), 3)); return g; }
const KEEP = ['position', 'normal', 'uv', 'color'];
const strip = (list) => list.map((g) => { for (const k of Object.keys(g.attributes)) if (!KEEP.includes(k)) g.deleteAttribute(k); return g; });

/** One true plane for a link's side: the kit's rounded edge bleeds its slope into the face's normals. */
function flat(g, side, xo, slope) {
  const p = g.attributes.position, n = g.attributes.normal, l = Math.hypot(1, slope);
  for (let i = 0; i < p.count; i++) if (Math.abs(Math.abs(p.getX(i)) - xo(p.getY(i))) < 0.004) n.setXYZ(i, side / l, -slope / l, 0);
  return g;
}

function halfBand(L) {
  const S = { brushed: [], polished: [], sides: [], core: [] };
  const beadSide = { ...sideHair(0.62), n: 6, rings: 1 }, xIn = B.beadsX + HAIR;
  const bead = (k) => { const m = MIDS[k], w = B.bead / 2 - HAIR; return piece(PROFILE.bead, shade(PROFILE.bead, B.beadUp, -B.beadDown), () => m - w, () => m + w, { a: beadSide, b: beadSide, crown: 0.4, nTop: 8, hairGrey: 0.4 }).skin; };
  for (const { j, row } of pieces()) {
    const here = { brushed: [], polished: [], sides: [], core: [] }, s0 = j * B.pitch;
    if (row === 'A') {
      for (const side of [-1, 1]) {
        const y0 = mid - B.edgeLen / 2, y1 = mid + B.edgeLen / 2, x0 = edgeX(s0 + y0 + 0.2), x1 = edgeX(s0 + y1 - 0.2);
        const slope = (x1 - x0) / (y1 - y0), xo = (y) => x0 + slope * (y - y0), inn = sideHair(0.12), out = sideBright(0.16, 0, { n: 3, rings: 1 });
        const opts = side > 0 ? { a: inn, b: out } : { a: out, b: inn };
        const xa = side > 0 ? () => xIn : (y) => -xo(y), xb = side > 0 ? (y) => xo(y) : () => -xIn;
        const e = piece(PROFILE.edge, shade(PROFILE.edge, B.up, -B.down), xa, xb, { ...opts, nTop: 3, uRef: [mid, B.up, s0 + mid] });
        here.brushed.push(...e.skin, ...e.under); here.sides.push(...e.polished.map(g => flat(g, side, xo, slope)));
      }
      here.polished.push(...bead(1), ...bead(3));
    } else here.polished.push(...bead(0), ...bead(2), ...bead(4));
    // the pins and the bodies they run through, seen only in the gaps
    here.core.push(slab(-B.beadsX, B.beadsX, -0.1, B.pitch + 0.1, -0.62, 0.42, 0.3), cylinder(0.72, -B.beadsX, B.beadsX));
    for (const side of [-1, 1]) here.core.push(slab(side > 0 ? xIn : -edgeX(s0) + 0.7, side > 0 ? edgeX(s0) - 0.7 : -xIn, -0.2, B.pitch + 0.2, -0.7, 0.35, 0.26));
    for (const k of Object.keys(S)) S[k].push(...place(L, j, here[k]));
  }
  return S;
}

/** The end link between the lugs: two brushed pads, two polished tongues, three short polished stubs, a dark block below. */
function endLink() {
  const S = { brushed: [], polished: [], core: [] }, y0 = D.slotY + 0.08, zb = END.underZ;
  const prof = (y1, drop, along, down) => {
    const pts = [[y0, zb], [y1 - 0.35, zb], [y1, zb + 0.35]], top = (y) => endTop(y) - drop, yk = y1 - along;
    const zk = top(yk), tan = -(top(yk + 0.01) - zk) / 0.01, n = 8;
    for (let i = 0; i <= n; i++) {                         // the far end rolls down in a quarter turn from the slope
      const t = Math.PI / 2 * i / n, y = yk + along * Math.cos(t);
      pts.push([y, zk - tan * (y - yk) * 0.9 - down * (1 - Math.sin(t))]);
    }
    const m = Math.ceil((yk - y0) / 0.6);
    for (let k = 1; k <= m; k++) { const y = yk - (yk - y0) * k / m; if (k === m) pts.push([y0 + 0.4, top(y0 + 0.4)], [y0 + 0.2, top(y0 + 0.2)], [y0 + 0.07, top(y0 + 0.07)]); pts.push([y, top(y) - (k === m ? 0.06 : 0)]); }
    const long = [];                                       // cut the long flat runs
    pts.forEach((p, i) => { const q = pts[(i + 1) % pts.length], l = Math.hypot(q[0] - p[0], q[1] - p[1]), c = Math.ceil(l / 0.8); for (let k = 0; k < c; k++) long.push([p[0] + (q[0] - p[0]) * k / c, p[1] + (q[1] - p[1]) * k / c]); });
    return long;
  };
  const grey = (p) => p.map(([y, z]) => (z > endTop(y) - 2.2 ? 1 : 0.5));
  const pad = prof(END.y1, 0, 0.9, 0.55), tongue = prof(END.y1, 0.02, 0.9, 0.7), stub = prof(END.stubY, 0.05, 0.4, 0.4);
  const R = 0.75, xo = (y) => 10.09 - (y < y0 + R ? R - Math.sqrt(Math.max(0, R * R - (y0 + R - y) ** 2)) : 0);
  for (const side of [-1, 1]) {
    const o = sideHair(0.14), xa = side > 0 ? () => B.beadsX + HAIR : (y) => -xo(y), xb = side > 0 ? xo : () => -B.beadsX - HAIR;
    const q = piece(pad, grey(pad), xa, xb, { a: o, b: o, nTop: 3, hairGrey: 0.45, uRef: [20, endTop(20), 0] });
    S.brushed.push(...q.skin, ...q.under); S.polished.push(...q.polished);
  }
  MIDS.forEach((m, k) => {
    const p = k % 2 ? tongue : stub, w = B.bead / 2 - HAIR, o = { ...sideHair(0.3), n: 4 };
    const q = piece(p, grey(p), () => m - w, () => m + w, { a: o, b: o, crown: 0.05, nTop: 3, hairGrey: 0.4 });
    S.polished.push(...q.skin, ...q.under, ...q.polished);
  });
  S.core.push(slab(-B.beadsX, B.beadsX, y0, END.stubY - 0.1, zb + 0.1, endTop(END.stubY) - 0.9, 0.3));
  return S;
}

/** The holes of the pins that hold the five links nearest the clasp, on the crown's side of each half [R]. */
function pinHoles(L, side) {
  return pieces().filter(p => p.row === 'A').slice(-5).map(({ j }) => {
    const g = new THREE.CircleGeometry(0.36, 20).rotateY(side * Math.PI / 2).translate(side * (edgeX(j * B.pitch) + 0.015), 0, 0);
    return place(L, j, [g])[0];
  });
}

export function buildBracelet({ F = {}, report }) {
  report.warnings = report.warnings || [];
  const group = new THREE.Group(); group.name = 'bracelet';
  const { L, failures } = solveBand();
  for (const f of failures) report.warnings.push(`bracelet: ${f}`);
  // smooth to the eye: the tops of the edges and of the beads against the line through the joints
  const rows = pieces(), polys = (row, prof) => rows.filter(r => r.row === row).map(r => placeLink(L, r.j, prof));
  const band = checkBand(L, { outer: polys('A', PROFILE.edge), centre: [...polys('A', PROFILE.bead), ...polys('B', PROFILE.bead)], thickness: B.up + B.down, from: 1.2 });
  for (const f of band.failures) report.warnings.push(`bracelet: ${f}`);
  report.bracelet = {
    failures: [...failures, ...band.failures], links: 2 * B.rows, pin0: L.pins[0], pins: 2 * L.pins.length, seam: L.seam, length: 2 * L.length,
    maxTurnDeg: Math.max(...L.turns.map(Math.abs)) / DEG, widthAtLug: 2 * edgeX(0), widthAtClasp: 2 * edgeX(999),
    ripple: band.ripple.worst, step: band.step, mismatch: band.mismatch,
  };

  const S = halfBand(L), E = endLink();
  for (const k of Object.keys(E)) S[k].push(...E[k]);
  const geos = { brushed: [merge(strip(S.brushed)), F.satinAO], polished: [merge(strip(S.polished)), F.bead], sides: [merge(strip(S.sides)), F.side], core: [merge(strip(S.core)), F.core] };
  for (const [name, turn] of [['12', 0], ['6', Math.PI]]) {
    const half = new THREE.Group(); half.name = `half ${name}`; half.rotation.z = turn;
    for (const [k, [g, m]] of Object.entries(geos)) half.add(part(g, m, `bracelet ${k}`));
    half.add(part(merge(pinHoles(L, turn ? -1 : 1)), F.gap, 'bracelet pin holes', { cast: false }));
    group.add(half);
  }
  return { group };
}
