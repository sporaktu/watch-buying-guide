// The Oris H-link bracelet, 8 19 06: two solid end links, seven H-links a half, the short link beside the clasp, and the
// polished plates that bridge every joint. The chain, the widths and the curve of a link's top are band.js's; the pieces
// are made in links.js; the butterfly clasp is clasp.js.
//
// The end link. Its top is the line of the lugs' inner edges (dims.js, lugTop) carried straight across from lug to lug, so
// that it lies flush with both, and rises in a hollow to just under the bezel along the case. It is cut open for the plate
// over the first joint. Underneath, as on the maker's picture: a brushed bar as wide as the plates, and beside it two flat
// corners engraved 7776 and 7786 with a notch each for the quick-release pin.
import * as THREE from '../../vendor/three.module.js';
import { bothSides } from '../../kit/both-sides.js';
import { merge } from '../../kit/geo.js';
import { mmCanvas } from '../../kit/type.js';
import { D, flankR, lugTop, lugTopHeading, lugUnder } from './dims.js';
import { BAND, solveBand, linkWidth, topAt, plateTop, plateFrame, barSpan } from './band.js';
import { clamp, mix, span, deep, surf, face, darkBox, outline, greys, skin, flank, hLink, plate, innerWall } from './links.js';

export const BRACELET = BAND;
const B = BAND, W = B.openW / 2, PW = B.plateW / 2;
export const lists = () => ({ brushed: [], polished: [], small: [], dark: [] });
/** The dark steel buried in the links across a joint, in the plate's frame: no light comes through the gaps beside a plate. */
export const filler = (out, half, from = -B.plateLen / 2 - 0.55, to = B.plateLen / 2 + 0.55) => {
  out.dark.push(darkBox(-W - 0.2, W + 0.2, from, to, -0.42, -0.12), darkBox(-half + 0.45, -W, -0.85, 0.85, -0.5, 0.3), darkBox(W, half - 0.45, -0.85, 0.85, -0.5, 0.3));
};
/** The plate over a joint of the chain, in plateFrame's frame. */
export function jointPlate(out, { from = -B.plateLen / 2, to = B.plateLen / 2, u0 = 0, facet = null, blockFrom = from + 0.5, blockTo = to - 0.5, clip } = {}) {
  plate({ top: plateTop, from, to, half: PW, thick: B.plateThick, out, facet, u0, clip, block: [blockFrom, blockTo, B.down - 0.14] });
}

// ---------------------------------------------------------------------------------------------------------------------
// The end link, in the watch's own axes on the 12 o'clock side
// ---------------------------------------------------------------------------------------------------------------------

export const END = {
  rim: 19.07,         // it stands this far from the axis along the case: a hairline off the bezel's edge
  rimZ: 2.22,         // [R] and rises to here all along it, just under the bezel (the maker's picture of the bracelet)
  hollow: 1.9,        // [E] over how much of its length it rises
  side: 9.5,          // half its width: 0.05 of air to each lug
  corner: 0.33,       // [R] the round of its two corners by the case
  rollY: 0.75, rollZ: 0.62,   // [R] its end rolls over towards the first link
  cut: 0.2,           // [R] between the plate and the back of its opening
  under: -4.32,       // [R] the flat corners underneath, level with the lugs' undersides
  barDown: 0.42,      // [R] the bar between them stands this much nearer the wrist
};

function endLink(L, out, marks) {
  const h = lugTopHeading(), c = Math.cos(h), s = Math.sin(h), [py, pz] = L.pins[0], X = END.side, e = 0.09;
  const toWatch = (t, n) => [py + t * c - n * s, pz + t * s + n * c], along = (y, z) => (y - py) * c + (z - pz) * s, off = (y, z) => -(y - py) * s + (z - pz) * c;
  const rimY = (x) => { const q = Math.max(0, Math.abs(x) - (X - END.corner)), r = END.corner; return Math.sqrt(END.rim ** 2 - x * x) + (q ? r - Math.sqrt(Math.max(0, r * r - q * q)) : 0); };
  const edge = (y) => lugTop(Math.min(y, D.lugTipY)) + Math.max(0, y - D.lugTipY) * Math.tan(h);
  const H = (x, y) => { const d = Math.max(0, Math.hypot(x, y) - END.rim), yr = Math.sqrt(END.rim ** 2 - x * x); return edge(y) + Math.max(0, END.rimZ - edge(yr)) * Math.max(0, 1 - d / END.hollow) ** 2; };
  const normal = (x, y) => { const q = 1e-3; return [-(H(x + q, y) - H(x - q, y)) / (2 * q), -(H(x, y + q) - H(x, y - q)) / (2 * q), 1]; };
  // where the top reaches a given distance before the joint
  const yAt = (x, t) => { let a = 16, b = 25; for (let i = 0; i < 40; i++) { const m = (a + b) / 2; if (along(m, H(x, m)) < t) a = m; else b = m; } return (a + b) / 2; };
  const t1 = -B.gap / 2, t0 = t1 - END.rollY, tCut = -B.plateLen / 2 - END.cut;
  // one lengthwise run of the top at x, from the case to `end`: [y, z, normal, u, grey]
  const run = (x, end, roll) => {
    const y0 = rimY(x), y1 = yAt(x, end), R = [];
    for (const t of [0, 0.02, 0.06, 0.12, 0.2, 0.3, 0.42, 0.55, 0.7, 0.85, 1]) { const y = mix(y0, y1, t), z = H(x, y); R.push([y, z, normal(x, y), y, clamp(0.55 + (y - y0) / 0.5 * 0.45)]); }
    if (roll) {
      const n0 = off(y1, H(x, y1));
      for (const a of [8, 18, 28, 39, 50, 61, 72, 82, 90]) {
        const p = a * Math.PI / 180, t = t0 + END.rollY * Math.sin(p), n = n0 - END.rollZ * (1 - Math.cos(p)), tn = Math.sin(p) / END.rollY, nn = Math.cos(p) / END.rollZ, l = Math.hypot(tn, nn), q = toWatch(t, n);
        R.push([...q, [0, (tn * c - nn * s) / l, (tn * s + nn * c) / l], y1 + a * 0.011, mix(1, 0.62, a / 90)]);
      }
    }
    return R;
  };
  const sheet = (xs, end, roll) => { const runs = xs.map(x => run(x, end, roll)); out.brushed.push(surf(runs[0].length, xs.length, (i, j) => { const [y, z, n, u, g] = runs[j][i]; return [xs[j], y, z, ...n, u, xs[j], g]; })); return runs; };
  const bottom = -B.down, nEnd = off(yAt(X, t0), H(X, yAt(X, t0))) - END.rollZ;
  for (const q of [1, -1]) {
    const xs = [W, 5.6, 6.6, 7.6, 8.5, X - END.corner, X - 0.3, X - 0.18, X - e].map(x => q * x), runs = sheet(xs, t0, true), last = runs[runs.length - 1];
    // the long edge beside the lug: a fine round, then the side in shade
    out.brushed.push(surf(last.length, 4, (i, j) => { const a = j * Math.PI / 6, [y, z, n, u, g] = last[i]; return [q * (X - e + e * Math.sin(a)), y - n[1] * e * (1 - Math.cos(a)), z - n[2] * e * (1 - Math.cos(a)), q * Math.sin(a), n[1] * Math.cos(a), n[2] * Math.cos(a), u, X, g * (1 - 0.6 * Math.sin(a))]; }));
    out.brushed.push(surf(last.length, 3, (i, j) => [q * X, last[i][0], mix(last[i][1] - e, Math.max(END.under, -4.32), j / 2), q, 0, 0, last[i][3], 60 + j, [0.3, 0.1, 0.1][j]]));
    // the end face towards the first link
    out.brushed.push(surf(2, 5, (i, j) => { const n = mix(nEnd, bottom + 0.35, j / 4), p = toWatch(t1, n); return [q * (i ? X : W), ...p, 0, c, s, i ? X : W, 70 + n, deep(nEnd - n + 0.25, 0.6, 0.05, 1.1)]; }));
    out.brushed.push(surf(2, 6, (i, j) => { const a = j * Math.PI / 10, p = toWatch(t1 - 0.35 + 0.35 * Math.cos(a), bottom + 0.35 - 0.35 * Math.sin(a)); return [q * (i ? X : W), ...p, 0, Math.cos(a) * c + Math.sin(a) * s, Math.cos(a) * s - Math.sin(a) * c, i ? X : W, 72 + j * 0.1, 0.5]; }));
    // the opening's side wall
    const ys = span(yAt(q * W, tCut), yAt(q * W, t0), 6), rim = [...ys.map(y => [y, H(W, y)]), ...last.slice(-8).map(r => [r[0], r[1]])], ds = [0, 0.12, 0.4, 0.9, 1.9];
    out.brushed.push(surf(rim.length, ds.length, (i, j) => { const [y, z] = rim[i]; return [q * W, y + ds[j] * s, z - ds[j] * c, -q, 0, 0, y, 80 + ds[j], deep(ds[j], 0.5, 0.03, 1)]; }));
  }
  const mid = sheet(span(-W - 0.02, W + 0.02, 12), tCut, false), ds = [0, 0.1, 0.3, 0.7, 1.7];
  out.brushed.push(surf(mid.length, ds.length, (i, j) => { const r = mid[i][mid[i].length - 1]; return [mix(-W, W, i / 12), r[0] + ds[j] * s, r[1] - ds[j] * c, 0, c, s, i, 90 + ds[j], deep(ds[j], 0.45, 0.03, 0.9)]; }));

  // towards the case: a wall that follows the flank, a hairline off it
  const zs = span(END.rimZ, END.under, 8), xs = span(-X, X, 24);
  out.brushed.push(surf(xs.length, zs.length, (i, j) => { const x = xs[i], z = zs[j], r = Math.min(END.rim, (z > D.caseTop ? END.rim : flankR(z)) + 0.1), y = Math.max(j ? 0 : rimY(x), Math.sqrt(r * r - x * x)), top = H(x, rimY(x)); return [x, y, Math.min(z, top), -x, -y, 0, x, z, 0.25]; }));

  // underneath: the bar between the flat corners, and the corners with their notches
  const yIn = (x) => Math.sqrt((flankR(END.under) + 0.1) ** 2 - x * x), yOut = toWatch(t1 - 0.35, bottom)[0], zOut = toWatch(t1 - 0.35, bottom)[1];
  const bar = [[yIn(0) + 0.15, END.under + 0.3], [yIn(0) + 0.15, END.under - END.barDown + 0.25]];
  for (let i = 1; i <= 6; i++) { const a = i * Math.PI / 12; bar.push([yIn(0) + 0.4 - 0.25 * Math.cos(a), END.under - END.barDown + 0.25 - 0.25 * Math.sin(a)]); }
  for (let i = 0; i <= 8; i++) { const a = i * Math.PI / 16 * 1.5; bar.push([yOut - 0.9 + 0.9 * Math.sin(a), END.under - END.barDown + 0.9 - 0.9 * Math.cos(a)]); }
  bar.push([yOut - 0.4, END.under + 0.8]);
  const bn = bar.map((p, i) => { const a = bar[Math.max(0, i - 1)], b = bar[Math.min(bar.length - 1, i + 1)], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; return [(b[1] - a[1]) / l, -(b[0] - a[0]) / l]; });
  const bx = [-PW, -PW, PW, PW], bs = [-1, 0, 0, 1];
  out.brushed.push(surf(bar.length, 2, (i, j) => [(j ? 1 : -1) * (PW - 0.02), ...bar[i], 0, ...bn[i], bar[i][0], j ? PW : -PW, i < 2 ? 0.4 : 0.92]));
  for (const q of [1, -1]) {
    out.brushed.push(face([...bar.map(p => [p[0], p[1]])], [], ([y, z]) => [q * (PW - 0.02), y, z], [q, 0, 0], ([y, z]) => [y, z], 0.4));
    // the corner: a flat plate with a square notch open to the lug's side, the release pin standing in it
    const x1 = X, x0 = PW - 0.3, nx = 7.35, ny0 = D.barY - 0.85, ny1 = D.barY + 0.75, arcN = 6, P = [];
    for (let i = 0; i <= arcN; i++) { const x = mix(x0, x1 - 0.1, i / arcN); P.push([x, yIn(x)]); }
    P.push([x1, yIn(x1) + 0.1], [x1, ny0], [nx, ny0], [nx, ny1], [x1, ny1], [x1, yOut], [x0, yOut]);
    out.brushed.push(face(P, [], ([x, y]) => [q * x, y, END.under], [0, 0, -1], ([x, y]) => [x, y], 0.9));
    out.brushed.push(surf(2, 2, (i, j) => { const y = j ? yOut : yOut - 0.01; return [q * (i ? x1 : W), y, j ? zOut : END.under, 0, 0.5, -0.85, i, j, 0.7]; }));
    const deepZ = END.under + 1.5;
    for (const [a, b, n] of [[[nx, ny0], [nx, ny1], [q, 0, 0]], [[nx, ny0], [x1, ny0], [0, 1, 0]], [[nx, ny1], [x1, ny1], [0, -1, 0]]]) out.brushed.push(surf(2, 3, (i, j) => { const p = i ? b : a; return [q * p[0], p[1], mix(END.under, deepZ, j / 2), ...n, i, j, [0.5, 0.15, 0.05][j]]; }));
    out.dark.push(surf(2, 2, (i, j) => [q * (i ? x1 : nx), j ? ny1 : ny0, deepZ - 0.05, 0, 0, -1, 0, 0, 1]));
    // the pin and its small knob
    for (const [xa, xb, r] of [[nx, x1, 0.3], [nx + 0.35, nx + 0.95, 0.46]]) out.polished.push(surf(2, 21, (i, j) => { const a = j * Math.PI / 10; return [q * (i ? xb : xa), D.barY - 0.05 + r * Math.cos(a), D.barZ - 0.4 + r * Math.sin(a), 0, Math.cos(a), Math.sin(a), 0, 0, clamp(0.55 - 0.4 * Math.sin(a), 0.1, 0.9)]; }),
      ...[xa, xb].map((x, i) => surf(2, 21, (k, j) => { const a = j * Math.PI / 10; return [q * x, D.barY - 0.05 + (k ? r : 0.01) * Math.cos(a), D.barZ - 0.4 + (k ? r : 0.01) * Math.sin(a), q * (i ? 1 : -1), 0, 0, 0, 0, 0.4]; })));
    marks.push({ x: q * 6.1, y: (yIn(6.1) + ny0) / 2 + 0.35, z: END.under - 0.012, text: q > 0 ? '7776' : '7786' });
  }
}

/** The engraved numbers under the end links, 7776 and 7786 by turns [R]: one small canvas a number. Needs a page. */
function numbers(marks, F, parent) {
  const made = {};
  for (const m of marks) {
    const mat = made[m.text] ||= (() => {
      const { c, x } = mmCanvas(256, 1.3);
      x.fillStyle = '#fff'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.save(); x.scale(1, -1); x.font = '500 0.92px Jost, sans-serif'; x.fillText(m.text, 0, 0.04); x.restore();
      const t = new THREE.CanvasTexture(c); t.anisotropy = 8;
      const k = F.engrave.clone(); k.alphaMap = t; k.transparent = true; k.depthWrite = false; return k;
    })();
    // seen from the wrist with the case at the bottom: right is -x here, up is away from the case
    const g = new THREE.PlaneGeometry(2.6, 2.6).applyMatrix4(new THREE.Matrix4().makeBasis(new THREE.Vector3(-1, 0, 0), new THREE.Vector3(0, 1, 0), new THREE.Vector3(0, 0, -1)).setPosition(m.x, m.y, m.z));
    const mesh = new THREE.Mesh(g, mat); mesh.name = `end-link-${m.text}`; parent.add(mesh);
  }
}

// ---------------------------------------------------------------------------------------------------------------------

/** How a plate lies among its neighbours, checked in its own frame at every joint: clear of both crossbars, down in the V. */
function checkPlates(L) {
  const bad = [], [b0, b1] = barSpan();
  for (let k = 0; k < B.segments; k++) {
    const f = plateFrame(L, k), c = Math.cos(f.heading), s = Math.sin(f.heading), into = (i, y, z) => { const a = L.heading[i], q = [L.pins[i][0] + y * Math.cos(a) - z * Math.sin(a) - f.at[0], L.pins[i][1] + y * Math.sin(a) + z * Math.cos(a) - f.at[1]]; return [q[0] * c + q[1] * s, -q[0] * s + q[1] * c]; };
    for (const z of [0.2, topAt(b0)]) { const room = into(k, b0, z)[0] - B.plateLen / 2; if (room < 0.03 || room > 0.75) bad.push(`plate ${k} stands ${room.toFixed(2)} from the crossbar after it at height ${z.toFixed(2)}`); }
    if (k) for (const z of [0.2, topAt(b1)]) { const room = -B.plateLen / 2 - into(k - 1, b1, z)[0]; if (room < 0.03 || room > 0.75) bad.push(`plate ${k} stands ${room.toFixed(2)} from the crossbar before it at height ${z.toFixed(2)}`); }
    const proud = plateTop(B.plateLen / 2) - into(k, b0, topAt(b0))[1];
    if (proud > 0.45 || proud < -0.35) bad.push(`plate ${k}'s end stands ${proud.toFixed(2)} above the crossbar`);
  }
  return bad;
}

export function buildBracelet({ M = {}, F = {}, report } = {}) {
  const { L, failures, summary } = solveBand(), N = B.segments, [b0, b1] = barSpan();
  const mine = checkPlates(L);
  if (report) { report.bracelet = { ...summary, failures: [...failures, ...mine] }; (report.warnings ||= []).push(...[...failures, ...mine].map(f => `bracelet: ${f}`)); }
  const group = new THREE.Group(), all = lists(), marks = [];
  const put = (into, at, heading, make) => {
    const out = lists(), m = new THREE.Matrix4().makeRotationX(heading).setPosition(0, at[0], at[1]);
    make(out);
    for (const k of Object.keys(out)) for (const g of out[k]) into[k].push(g.applyMatrix4(m));
  };
  const O = outline((y) => topAt(y), { a: B.gap / 2, b: B.pitch - B.gap / 2, rn: B.endR, rf: B.endR, down: B.down, hn: B.heelR, hf: B.heelR });
  // One half in the frame of the 12 o'clock side; the other is the same steel turned half a turn about the watch's axis.
  const half = lists();
  endLink(L, half, marks);
  for (let k = 0; k < N; k++) put(half, L.pins[k], L.heading[k], (out) => hLink({ O, half: (y) => linkWidth(k, y) / 2, open: W, bar: [b0, b1], holes: [[B.holeY, B.holeZ, B.holeR]], u0: k * B.pitch, out }));
  for (let k = 0; k < N; k++) {
    const f = plateFrame(L, k);
    put(half, f.at, f.heading, (out) => { jointPlate(out, k ? { u0: k * B.pitch } : { facet: [B.facetLen, B.facetDrop, null], blockFrom: 0.4 }); filler(out, linkWidth(k, 0) / 2, k ? undefined : -0.6); });
  }
  const turned = new THREE.Matrix4().makeRotationZ(Math.PI);
  for (const k of Object.keys(all)) for (const g of half[k]) all[k].push(g, g.clone().applyMatrix4(turned));

  // The last joint of the 12 o'clock half: its plate meets the next one over the middle of the short link, which has no
  // crossbar in sight. At 6 o'clock the clasp's cover link follows straight away, so there the plate is whole.
  const f = plateFrame(L, N), S = B.shortLink, topS = (y) => topAt(y, S) - 0.06, hs = () => B.widthClasp / 2, flat = L.headHeading;
  put(all, f.at, f.heading, (out) => { jointPlate(out, { to: S / 2 - 0.09, u0: N * B.pitch, clip: 0.02, blockTo: S / 2 - 0.4 }); filler(out, B.widthClasp / 2, undefined, S / 2); });
  const OS = outline(topS, { a: B.gap / 2, b: S - B.gap / 2, rn: B.endR, rf: B.endR, down: B.down, hn: 0.8, hf: 0.8 });
  put(all, L.pins[N], flat, (out) => {
    for (const q of [1, -1]) out.brushed.push(innerWall(topS, q * W, -q, B.gap / 2, S - B.gap / 2, 0));
    hLink({ O: OS, half: hs, open: W, bar: [S / 2 - 0.3, S / 2 + 0.3], holes: [[S * 0.42, B.holeZ, B.holeR]], u0: N * B.pitch, out: { ...out, brushed: out.brushed }, nearWall: false, farWall: false });
  });
  const turnedHalf = lists();
  put(turnedHalf, f.at, f.heading, (out) => { jointPlate(out, { u0: N * B.pitch }); filler(out, B.widthClasp / 2); });
  for (const k of Object.keys(all)) for (const g of turnedHalf[k]) all[k].push(g.applyMatrix4(turned));

  for (const [k, mat] of [['brushed', M.brushedAO], ['polished', M.polishedAO], ['small', F.small], ['dark', F.dark]]) {
    const m = new THREE.Mesh(merge(all[k]), mat); m.name = `bracelet-${k}`; m.castShadow = m.receiveShadow = k !== 'dark'; group.add(m);
  }
  if (typeof document !== 'undefined' && F.engrave) {
    numbers(marks, F, group);
    const other = new THREE.Group(); other.rotation.z = Math.PI; numbers(marks, F, other); group.add(other);
  }
  bothSides(group, 'bracelet-brushed');      // the links are open at their ends
  return { group };
}
