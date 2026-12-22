// Hands: hour and minute are batons with a roof section, one flank lit and one in shade, a sunken channel of lume along the
// ridge and a point beyond it; the seconds hand is a thin blade with a small arrowhead and a leaf-shaped tail.
// Every hand is drawn pointing at 12 (+Y) and turned about Z. Heights and lengths come from dims.js; the widths below were
// read off the maker's front picture with each hand straightened (70 px/mm).
// The time comes from the Date passed to tick(); nothing here moves by dt, so a frozen clock needs no special case.
import * as THREE from '../../vendor/three.module.js';
import { DEG, lathe, bevelPlate, merge } from '../../kit/geo.js';
import { D } from './dims.js';

const BEAT = 8;                 // calibre 5100: 28,800 beats an hour, eight steps of the seconds hand a second
const EDGE = 0.10;              // height of a baton's upright side below its flank [E]
const SINK = 0.07;              // depth of the lume channel below the flank it is cut in [E]
const MIN_AIR = 0.05;
const HOUR = { neck: [0.95, 0.33], full: 2.22, half: D.hourW / 2, shoulder: D.hourShoulder, tip: D.hourTip, tipHalf: 0.06, lume: [2.28, 7.79, 0.235] };
const MINUTE = { neck: [0.85, 0.31], full: 2.22, half: D.minuteW / 2, shoulder: D.minuteShoulder, tip: D.minuteTip, tipHalf: 0.06, lume: [2.30, 11.43, 0.25] };
const SECOND = { hubHalf: 0.185, headY: 13.4, headShaft: 0.10, headHalf: 0.23, tailNeck: 3.0, tailWide: [5.75, 6.1], tailHalf: 0.55 };
const HUB = { hour: 1.30, minute: 1.07, second: 0.75, pin: 0.20 };
// z of each hub: every one starts inside the one below it, so no slit shows from the side.
const HUBZ = { hour: [D.hourZ - 0.06, D.hourTop + 0.02], minute: [D.hourTop - 0.02, D.minuteTop + 0.02], second: [D.minuteTop, D.secondTop + 0.03] };

/** Flat polygons with exact normals, one plane each: a polished facet must not shade across its edge. */
export function facets(polys) {
  const P = [], N = [], U = [], a = new THREE.Vector3(), b = new THREE.Vector3(), n = new THREE.Vector3();
  for (const p of polys) {
    a.set(p[1][0] - p[0][0], p[1][1] - p[0][1], p[1][2] - p[0][2]);
    b.set(p[2][0] - p[0][0], p[2][1] - p[0][1], p[2][2] - p[0][2]);
    n.crossVectors(a, b).normalize();
    for (let i = 1; i < p.length - 1; i++) for (const v of [p[0], p[i], p[i + 1]]) { P.push(...v); N.push(n.x, n.y, n.z); U.push(v[1] / 9, v[0] / 9); }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2));
  return g;
}
const plain = (g) => (g.index ? g.toNonIndexed() : g);

/** One baton: { metal, lume }. z0 underside, z1 the ridge. */
function baton(h, z0, z1) {
  const e = z0 + EDGE, [yn, xn] = h.neck, [l0, l1, c] = h.lume, w = h.half, fall = (z1 - e) / w;
  const zc = z1 - fall * c, floor = zc - SINK;
  // The end facets are true planes through their outer edge and the ridge where the full width stops, so the ridge falls.
  const plane = (A, B, C) => {
    const u = [B[0] - A[0], B[1] - A[1], B[2] - A[2]], v = [C[0] - A[0], C[1] - A[1], C[2] - A[2]];
    const n = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]];
    return (x, y) => A[2] - (n[0] * (x - A[0]) + n[1] * (y - A[1])) / n[2];
  };
  const tipZ = plane([w, h.shoulder, e], [h.tipHalf, h.tip, e], [0, h.shoulder, z1])(0, h.tip);
  const neckZ = plane([xn, yn, e], [w, h.full, e], [0, h.full, z1])(0, yn);
  const right = [
    [[0, yn, neckZ], [xn, yn, e], [w, h.full, e], [0, h.full, z1]],                                   // neck
    [[0, h.full, z1], [w, h.full, e], [w, l0, e], [0, l0, z1]],                                       // short of the channel
    [[c, l0, zc], [w, l0, e], [w, l1, e], [c, l1, zc]],                                               // beside it
    [[0, l1, z1], [w, l1, e], [w, h.shoulder, e], [0, h.shoulder, z1]],
    [[0, h.shoulder, z1], [w, h.shoulder, e], [h.tipHalf, h.tip, e], [0, h.tip, tipZ]],               // point
    [[xn, yn, z0], [w, h.full, z0], [w, h.full, e], [xn, yn, e]],                                     // upright sides
    [[w, h.full, z0], [w, h.shoulder, z0], [w, h.shoulder, e], [w, h.full, e]],
    [[w, h.shoulder, z0], [h.tipHalf, h.tip, z0], [h.tipHalf, h.tip, e], [w, h.shoulder, e]],
    [[h.tipHalf, h.tip, z0], [0, h.tip, z0], [0, h.tip, tipZ], [h.tipHalf, h.tip, e]],
    [[0, yn, z0], [0, h.tip, z0], [h.tipHalf, h.tip, z0], [w, h.shoulder, z0], [w, h.full, z0], [xn, yn, z0]], // underside
    [[c, l0, floor], [c, l0, zc], [c, l1, zc], [c, l1, floor]],                                       // the channel's walls
    [[0, l0, floor], [0, l0, z1], [c, l0, zc], [c, l0, floor]],
    [[c, l1, floor], [c, l1, zc], [0, l1, z1], [0, l1, floor]],
  ];
  const left = right.map(p => p.map(([x, y, z]) => [-x, y, z]).reverse());
  return { metal: facets([...right, ...left]), lume: facets([[[-c, l0, floor], [c, l0, floor], [c, l1, floor], [-c, l1, floor]]]) };
}

/** A hub: a turned disc with a chamfered shoulder. */
const hub = (r, z0, z1, ch) => plain(lathe([
  [[r, z0], [r, z1 - ch]], [[r, z1 - ch], [r - ch * 1.6, z1]], [[r - ch * 1.6, z1], [0, z1]],
], { segs: 96 }));

function secondHand() {
  const z0 = D.secondZ, z1 = D.secondTop, S = SECOND, half = [
    [0.02, -D.secondTail], [S.tailHalf, -S.tailWide[1]], [S.tailHalf * 0.98, -S.tailWide[0]], [S.hubHalf, -S.tailNeck], [S.hubHalf, 0], [S.headShaft, S.headY + 0.05],
  ];
  const outline = [...half, ...half.slice().reverse().map(([x, y]) => [-x, y])];
  const blade = bevelPlate(outline, z0, z1, 0.03, { drop: 0.03, under: true });
  // The arrowhead: two flanks that meet on a ridge and run out at the point.
  const b = S.headHalf, y0 = S.headY, y1 = D.secondTip, e = z0 + 0.03, r = z1 + 0.05;
  const flank = [
    [[0, y0, r], [b, y0, e], [0.015, y1, e], [0, y1, e + 0.01]],
    [[b, y0, z0], [0.015, y1, z0], [0.015, y1, e], [b, y0, e]],
    [[0, y0, z0], [b, y0, z0], [b, y0, e], [0, y0, r]],
    [[0, y0, z0], [0, y1, z0], [0.015, y1, z0], [b, y0, z0]],
  ];
  const head = facets([...flank, ...flank.map(p => p.map(([x, y, z]) => [-x, y, z]).reverse())]);
  return merge([plain(blade), head, hub(HUB.second, ...HUBZ.second, 0.05)]);
}

export async function buildHands({ M, F, report }) {
  const group = new THREE.Group();
  const metal = F.whiteGold, count = { triangles: 0 };
  const hand = (name, parts) => {
    const g = new THREE.Group();
    g.name = name;
    for (const [geo, mat, cast] of parts) {
      const m = new THREE.Mesh(geo, mat);
      m.name = `${name} hand ${mat === M.lume ? 'lume' : mat === metal ? 'metal' : 'pivot'}`;
      m.castShadow = cast; m.receiveShadow = true;
      g.add(m);
      count.triangles += (geo.index ? geo.index.count : geo.attributes.position.count) / 3;
    }
    group.add(g);
    return g;
  };
  const h = baton(HOUR, D.hourZ, D.hourTop), m = baton(MINUTE, D.minuteZ, D.minuteTop);
  const pipe = plain(lathe([[[0.62, D.dialZ - 0.05], [0.62, HUBZ.hour[0] + 0.03]]], { segs: 48 }));
  const hour = hand('hour', [[merge([h.metal, hub(HUB.hour, ...HUBZ.hour, 0.08), pipe]), metal, true], [h.lume, M.lume, false]]);
  const minute = hand('minute', [[merge([m.metal, hub(HUB.minute, ...HUBZ.minute, 0.06)]), metal, true], [m.lume, M.lume, false]]);
  // The seconds hand rides on its pivot: a dark ring round a small bright domed pin.
  const zs = HUBZ.second[1];
  const well = lathe([[[HUB.pin, zs - 0.02], [HUB.pin, zs + 0.008]], [[HUB.pin, zs + 0.008], [0, zs + 0.008]]], { segs: 32 });
  const pin = plain(lathe([[[0.12, zs - 0.02], [0.12, D.postTop - 0.05]], [[0.12, D.postTop - 0.05], [0.08, D.postTop - 0.015], [0, D.postTop]]], { segs: 32 }));
  const second = hand('second', [[merge([secondHand(), pin]), metal, true], [well, F.dark, false]]);

  // The air between things that pass each other, from the real undersides and tops.
  const gaps = {
    'hour hand over the markers': D.hourZ - (D.dialZ + D.markTop),
    'minute hand over the hour hub': D.minuteZ - HUBZ.hour[1],
    'seconds hand over the minute hub': D.secondZ - HUBZ.minute[1],
    'pivot under the crystal': D.glassUnder - D.postTop,
  };
  const shown = { hour: 0, minute: 0, second: 0, triangles: count.triangles, gaps };
  if (report) {
    report.hands = shown;
    for (const [what, gap] of Object.entries(gaps)) if (gap < MIN_AIR) report.warnings.push(`hands: ${what}: ${gap.toFixed(3)} mm, under ${MIN_AIR}`);
  }
  const step = (s) => Math.floor(s * BEAT + 1e-6) / BEAT;
  /** Local time: hour and minute move smoothly, the seconds hand in eighths of a second. */
  function tick(now) {
    const s = now.getSeconds() + now.getMilliseconds() / 1000, mi = now.getMinutes() + s / 60, hr = (now.getHours() % 12) + mi / 60;
    shown.hour = hr * 30; shown.minute = mi * 6; shown.second = step(s) * 6;
    hour.rotation.z = -shown.hour * DEG; minute.rotation.z = -shown.minute * DEG; second.rotation.z = -shown.second * DEG;
  }
  return { group, tick };
}
