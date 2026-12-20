// The Jubilee bracelet: five rows of bars, one per row, joined by pins at every joint, plus the two end links.
// The loop itself is band.js's (solveBand); the clasp, from pin N of one half to pin N of the other, is clasp.js's.
// Outer rows are Oystersteel, the inner three are yellow gold. Each bar is a flat lozenge in side view, extruded
// across its row; a dark backing plate behind each link stops daylight showing through the joints.
import * as THREE from '../../vendor/three.module.js';
import { extrude, merge } from '../../kit/geo.js';
import { BAND, barsOf, rowsAt, solveBand } from './band.js';
import { lugTop } from './dims.js';
import { makeGold } from './finish.js';

export const BRACELET = BAND;

const B = BAND;
const UP = B.thicknessUp, DOWN = B.thicknessDown;
const ROLL = 0.8; // corner radius of a bar in side view

function mesh(geo, mat, name) {
  const m = new THREE.Mesh(geo, mat);
  m.name = name; m.castShadow = true; m.receiveShadow = true;
  return m;
}

function arcPts(cy, cz, r, a0, a1, n, out) {
  for (let i = 0; i <= n; i++) { const a = a0 + (a1 - a0) * i / n; out.push([cy + r * Math.cos(a), cz + r * Math.sin(a)]); }
}

/** Side profile of a bar from y0 to y1, screw line at z = 0: flat top and underside, rounded ends. */
function barProfile(y0, y1) {
  const q = Math.PI / 2, pts = [];
  for (let i = 1; i < 8; i++) pts.push([y0 + ROLL + (y1 - y0 - 2 * ROLL) * i / 8, -DOWN]);
  arcPts(y1 - ROLL, -DOWN + ROLL, ROLL, -q, 0, 8, pts);
  arcPts(y1 - ROLL, UP - ROLL, ROLL, 0, q, 8, pts);
  for (let i = 1; i < 8; i++) pts.push([y1 - ROLL - (y1 - y0 - 2 * ROLL) * i / 8, UP]);
  arcPts(y0 + ROLL, UP - ROLL, ROLL, q, 2 * q, 8, pts);
  arcPts(y0 + ROLL, -DOWN + ROLL, ROLL, 2 * q, 3 * q, 8, pts);
  return pts;
}

/** One bar, extruded across [x0, x1] (its own frame: +Y along the link, +Z outward). */
function barGeo(y0, y1, x0, x1) {
  const e = extrude(barProfile(y0, y1), x1 - x0, { edge: 0.1, x0: () => x0, x1: () => x1 });
  return merge([e.skin, e.capA, e.capB]);
}

/** A pin through all five rows at a joint: a short cylinder along X, with flat heads on the outer rows. */
function pinGeo(w) {
  const g = new THREE.CylinderGeometry(0.55, 0.55, w + 0.1, 20);
  g.rotateZ(Math.PI / 2);
  return g;
}

/** The end link: five bars from the case wall to pin 0, their tops following the lug-top curve. */
function endLink(sign, mats) {
  const g = new THREE.Group();
  const yIn = 14.2, yOut = B.pin0[0];
  const zTopIn = lugTop(yIn) - B.topGap, zTopOut = lugTop(yOut) - B.topGap;
  const zBotIn = zTopIn - 3.0, zBotOut = zTopOut - 3.0; // a thin link, not the lug's full height
  const rows = rowsAt(B.widthLug);
  for (const row of rows) {
    const mat = row.finish === 'gold' ? mats.gold.brushed : mats.steel.brushed;
    const prof = [[yIn, zBotIn], [yOut, zBotOut], [yOut, zTopOut], [yIn, zTopIn]];
    const e = extrude(prof, row.x1 - row.x0, { edge: 0.1, x0: () => row.x0, x1: () => row.x1 });
    const m = mesh(merge([e.skin, e.capA, e.capB]), mat, 'end link');
    m.scale.set(1, sign, 1);
    if (sign < 0) m.position.y = 0;
    g.add(m);
  }
  return g;
}

export function buildBracelet({ M, report }) {
  const { L, failures, summary } = solveBand();
  if (report) {
    report.bracelet = summary;
    if (!Array.isArray(report.warnings)) report.warnings = [];
    report.warnings.push(...failures.map(f => `bracelet: ${f}`));
  }
  const group = new THREE.Group();
  group.name = 'bracelet';
  if (!M || !M.polished) return { group }; // node loop check: the loop above is the check, no geometry needed
  const gold = makeGold(M);
  const mats = { steel: { brushed: M.brushed, polished: M.polished }, gold };
  const N = B.segments;
  for (const sign of [1, -1]) {
    for (let k = 0; k < N; k++) {
      const pin = L.pins[k];
      const y = sign * pin[0], z = pin[1];
      const heading = sign > 0 ? L.heading[k] : Math.PI - L.heading[k];
      const link = new THREE.Group();
      link.position.set(0, y, z);
      link.rotation.x = heading;
      const w = B.widthLug + (B.widthClasp - B.widthLug) * Math.min(1, (k * B.pitch) / B.taperLength);
      const rows = rowsAt(w);
      const { bar } = barsOf(k);
      const parts = [];
      for (const row of rows) {
        const mat = row.finish === 'gold' ? gold.brushed : M.brushed;
        parts.push(mesh(barGeo(bar[0] - k * B.pitch, bar[1] - k * B.pitch, row.x0, row.x1), mat, 'jubilee link'));
      }
      // Dark backing plate just under the bars, so no daylight shows through the joints.
      const back = mesh(new THREE.BoxGeometry(w - 0.2, B.pitch - 0.3, 0.12), M.dark, 'link backing');
      back.position.set(0, B.pitch / 2, -DOWN + 0.05); // hidden inside the bars; only shows through row gaps
      link.add(back, ...parts);
      group.add(link);
    }
    // Pins at every joint of this half.
    for (let k = 0; k <= N; k++) {
      const pin = L.pins[k];
      const w = k === N ? B.widthClasp : B.widthLug + (B.widthClasp - B.widthLug) * Math.min(1, (k * B.pitch) / B.taperLength);
      const p = mesh(pinGeo(w), M.polished, 'jubilee pin');
      p.position.set(0, sign * pin[0], pin[1]);
      group.add(p);
    }
    group.add(endLink(sign, mats));
  }
  return { group };
}
