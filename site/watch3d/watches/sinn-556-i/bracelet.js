// The solid H-link bracelet, satin all over: the end links between the lugs, six H links and seven centre pieces in each
// half, hinged as on the watch (band.js), and the screws at the joints. Not async and no canvas: node runs it for the
// loop check (tools/watch3d-loopcheck.mjs).
import * as THREE from '../../vendor/three.module.js';
import { merge } from '../../kit/geo.js';
import { reportLoop } from '../../kit/loop.js';
import { BAND, solveBand, widthAt, bow } from './band.js';
import { profile, bar, pillow, place, triangles, ROLL } from './links.js';
import { D } from './dims.js';

export const BRACELET = BAND;

const T = BAND.thickness / 2;
const LEAN = 36 * Math.PI / 180;           // the first centre piece's slope, near enough
const CORNER = 1.0;                 // [R] radius of a centre piece's corners, and of the cut-outs', seen from above
const SOFT = 0.5;                          // [R] photographs: the edge of a cut-out rolls over softly
const SHOULDER = 1.3, HEEL = 0.6;          // [R] side picture: how a link's outer and wrist corners are rounded
const mesh = (list, m, name) => { const o = new THREE.Mesh(merge(list.map(g => (g.index ? g.toNonIndexed() : g))), m); o.name = name; o.castShadow = o.receiveShadow = true; return o; };

/** A centre piece in its own frame, its two pins on y = -1.5 and 1.5. */
function centrePiece(o, sOff) {
  return pillow({ hw: o.centre / 2, L: o.lenC / 2, r: CORNER, up: T + o.proud, down: T - 0.1, eTop: 0.5, eBot: 0.3, R: o.archR, lift: -bow(o.spanC / 2, 0, o.archR), sOff });
}

/** The cut-out a centre piece sits in, from s = a to s = b, with the points its rounded corners need. */
export function cutOut(o, a, b, open) {
  const r = CORNER, marks = [], way = open > 0 ? 1 : -1, at = open > 0 ? a : b;
  for (const u of [0, 0.03, 0.12, 0.25, 0.42, 0.62, 0.82, 1]) marks.push(at + way * u * r);
  for (const u of ROLL.slice(1)) marks.push(at - way * u * SOFT);
  return { gap: { a: open > 0 ? a : a - 1, b: open > 0 ? b + 1 : b, half: o.cut / 2, r }, marks };
}

function hLink(o, sOff) {
  const L = o.lenH / 2, B = o.bridge / 2, g1 = cutOut(o, B, L, 1), g0 = cutOut(o, -L, -B, -1);
  const P = profile({ s0: -L, s1: L, up: T, down: T, rTop: SHOULDER, rBot: HEEL, R: o.archR, lift: -bow(o.spanH / 2, 0, o.archR), marks: [...g0.marks, ...g1.marks], nc: 7 });
  return bar(P, { out: (s) => widthAt(sOff + s, o) / 2, gaps: [g0.gap, g1.gap], edge: 0.28, inner: SOFT, sOff });
}

// The end link's face [R by eye, photographs of the real one]: level with the lugs under the bezel, then falling away below
// them to the round end about the spring bar.
const FACE = (() => {
  const T = [[15.8, 4.84], [16.8, 4.8], [17.8, 4.45], [18.8, 3.76], [19.8, 2.86], [20.8, 1.88], [21.6, 1.05], [22.28, 0.36]], out = [];
  const m = T.map((p, i) => { const a = T[Math.max(0, i - 1)], c = T[Math.min(T.length - 1, i + 1)]; return (c[1] - a[1]) / (c[0] - a[0]); }); m[0] = 0;
  for (let i = 0; i < T.length - 1; i++) for (let k = 0; k < 8; k++) { const h = T[i + 1][0] - T[i][0], t = k / 8, t2 = t * t, t3 = t2 * t; out.push([T[i][0] + h * t, T[i][1] * (2 * t3 - 3 * t2 + 1) + m[i] * h * (t3 - 2 * t2 + t) + T[i + 1][1] * (3 * t2 - 2 * t3) + m[i + 1] * h * (t3 - t2)]); }
  out.push(T[T.length - 1]); return out;
})();

/** The end link: from under the bezel along the lugs' own line to a round end about its pin, cut out for the first centre piece. */
function endLink(o) {
  // The cut-out's far wall lies square to the first centre piece, which slopes down from the case, so places along the
  // end link are counted on lines leaning with it: s = y - k (z - pz).
  const [py, pz] = o.pin0, P = [], r = 1.5, k = Math.tan(LEAN), notch = py - ((o.lenC - o.spanC) / 2 + 0.22) / Math.cos(LEAN);
  const up = (y) => { let i = 1; while (i < FACE.length - 1 && y > FACE[i][0]) i++; const [a, b] = [FACE[i - 1], FACE[i]]; return a[1] + (b[1] - a[1]) * (y - a[0]) / (b[0] - a[0]); }, low = (y) => -0.75 - (y - 15.8) * 0.27;
  const put = (y, z) => P.push({ y, z, s: y - k * (z - pz) });
  const marks = [...ROLL.slice(1).reverse().map(u => notch - u * SOFT), ...[0, 0.03, 0.12, 0.25, 0.42, 0.62, 0.82, 1].map(u => notch + u * CORNER)];
  const places = (f, plain) => {      // the y of each mark on a face, among some plain ones
    const m = marks.map(s => { let a = 15.8, b = 22.2; for (let i = 0; i < 50; i++) { const y = (a + b) / 2; if (y - k * (f(y) - pz) < s) a = y; else b = y; } return (a + b) / 2; });
    return [...plain.filter(y => y < m[0] - 0.2 || y > m[m.length - 1] + 0.2), ...m].sort((p, q) => p - q);
  };
  for (const y of places(low, [15.8, 16.6, 17.4, 18.2, 19, 19.8, 20.6])) put(y, low(y));
  for (let i = 0; i <= 14; i++) { const a = (-75 + 119 * i / 14) * Math.PI / 180; put(py + r * Math.cos(a), pz + r * Math.sin(a)); }
  for (const y of places(up, [15.8, 16.2, 16.6, 17, 17.4, 17.8, 18.2, 18.6, 19, 19.4, 19.8, 20.2, 20.6, 21, 21.4, 21.8, 22.1]).reverse()) put(y, up(y));
  // the marks must hold to the last digit, or the cut-out's edge would be missed
  for (const p of P) for (const m of marks) if (Math.abs(p.s - m) < 1e-7) p.s = m;
  return bar(P, { out: () => o.widthLug / 2, gaps: [{ a: notch, b: 30, half: o.cut / 2, r: CORNER }], edge: 0.1, inner: SOFT, sOff: -D.barY, endGrey: 0.55 });
}

/** Something dark inside every joint, so no daylight shows between two links, and the pins themselves. */
function joint(o, W) {
  const s = o.spanC / 2, L = [];
  const sheet = new THREE.BoxGeometry(W - 0.5, o.spanC + 0.6, 0.7).toNonIndexed(); L.push(sheet);
  // and a tongue under the centre piece, its ends sunk in the H links' bridges: the cut-outs are longer than the pins are apart
  const reach = 2 * ((o.spanH - o.bridge) / 2 + o.spanC / 2) + 0.7;
  L.push(new THREE.BoxGeometry(o.cut + 0.5, reach, 0.5).toNonIndexed());
  for (const y of [-s, s]) { const g = new THREE.CylinderGeometry(0.55, 0.55, W - 0.5, 14).toNonIndexed(); g.rotateZ(Math.PI / 2); g.translate(0, y, 0); L.push(g); }
  return L;
}

/** A screw's head in the side of a link: a round face with a hexagon socket [R, the maker's picture of the open clasp]. */
function screwHead(x, y) {
  const face = new THREE.RingGeometry(0.3, 0.66, 24, 1).toNonIndexed(), hex = new THREE.CircleGeometry(0.34, 6).toNonIndexed(), rim = new THREE.RingGeometry(0.66, 0.74, 24, 1).toNonIndexed();
  const turn = (g, d) => { g.rotateY(-Math.PI / 2); g.translate(-x - d, y, 0); return g; };
  return { face: turn(face, 0.012), dark: [turn(hex, 0.008), turn(rim, 0.006)] };
}

export function buildBracelet({ M, F, report }) {
  const o = BAND, { L, failures, summary } = solveBand(o);
  if (report) report.bracelet = summary;
  const group = new THREE.Group(); group.name = 'bracelet';
  if (L) {
    const H = [], C = [], dark = [], heads = [], socket = [];
    for (const half of L.halves) {
      const side = half.side;
      H.push(...endLink(o).map(g => (side ? g.rotateZ(Math.PI) : g)));
      half.pieces.forEach((p) => {
        const mid = [(p.a[0] + p.b[0]) / 2, (p.a[1] + p.b[1]) / 2], set = g => place(g, mid, p.h, side);
        if (p.kind === 'H') {
          H.push(...hLink(o, p.s).map(set));
          for (const y of [-o.spanH / 2, o.spanH / 2]) {
            // the screws go in from the 9 o'clock side: the side pictured from 3 o'clock shows none
            const s = screwHead(widthAt(p.s + y, o) / 2 + 0.002, y);
            const flip = g => (side ? turnFaces(g.scale(-1, 1, 1)) : g);   // the 6 o'clock half is turned round, so its 9 is the other way
            heads.push(set(flip(s.face))); socket.push(...s.dark.map(flip).map(set));
          }
        } else {
          C.push(...centrePiece(o, p.s).map(set));
          dark.push(...joint(o, widthAt(p.s, o)).map(set));
        }
      });
    }
    const AO = F && F.steelAO;
    group.add(mesh(H, AO, 'H links'), mesh(C, AO, 'centre pieces'), mesh(dark, M && M.gasket, 'bracelet joints'), mesh(heads, M && M.satin, 'bracelet screws'), mesh(socket, M && M.gasket, 'bracelet sockets'));
    summary.triangles = triangles(group);
  }
  reportLoop(report, 'bracelet', failures);
  return { group };
}

/** Turn a mirrored piece's triangles the right way out again. */
function turnFaces(g) {
  for (const a of Object.values(g.attributes)) for (let i = 0; i < a.count; i += 3) for (let k = 0; k < a.itemSize; k++) { const t = a.array[(i + 1) * a.itemSize + k]; a.array[(i + 1) * a.itemSize + k] = a.array[(i + 2) * a.itemSize + k]; a.array[(i + 2) * a.itemSize + k] = t; }
  g.computeVertexNormals();
  return g;
}
