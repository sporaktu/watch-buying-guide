// The Jubilee bracelet: five rows of bars, one per row, joined by pins at every joint, plus the two end links.
// The loop itself is band.js's (solveBand); the clasp, from pin N of one half to pin N of the other, is clasp.js's.
// Outer rows are Oystersteel, the inner three are yellow gold. Each bar is a flat lozenge in side view, extruded
// across its row; overlapping rounded ends close the joints, with no backing plate behind them.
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

/** One bar, extruded across [x0, x1] (its own frame: +Y along the link, +Z outward).
 *  crown domes the bar across its top: the gold centre rows are domed, the steel outer rows barely. */
function barGeo(y0, y1, x0, x1, crown = 0) {
  const e = extrude(barProfile(y0, y1), x1 - x0, { edge: 0.1, crown, x0: () => x0, x1: () => x1 });
  return merge([e.skin, e.capA, e.capB]);
}

/** A pin through all five rows at a joint: a short cylinder along X, with flat heads on the outer rows. */
function pinGeo(w) {
  const g = new THREE.CylinderGeometry(0.55, 0.55, w + 0.1, 20);
  g.rotateZ(Math.PI / 2);
  return g;
}

/** The end link: five bars from the case wall to pin 0, their tops following the lug-top curve.
 *  Geometries are pushed into out.steel / out.gold in the watch frame (sign flips Y). */
function endLink(sign, out) {
  const yIn = 14.2, yOut = B.pin0[0];
  const rows = rowsAt(B.widthLug);
  // Mirror Y in the profile itself: a negative scale would flip the winding and leave the
  // 6 o'clock end link inside-out. extrude() re-orients a clockwise profile, so this is safe.
  const sy = (y) => sign * y;
  // Top edge follows the lug-top curve at several stations, not a straight chord; the underside
  // runs 3.0 mm below it (a thin link, not the lug's full height).
  const prof = [];
  for (let i = 0; i <= 6; i++) { const y = yIn + (yOut - yIn) * i / 6; prof.push([sy(y), lugTop(y) - B.topGap - 3.0]); }
  for (let i = 6; i >= 0; i--) { const y = yIn + (yOut - yIn) * i / 6; prof.push([sy(y), lugTop(y) - B.topGap]); }
  for (const row of rows) {
    const e = extrude(prof, row.x1 - row.x0, { edge: 0.1, x0: () => row.x0, x1: () => row.x1 });
    (row.finish === 'gold' ? out.gold : out.steel).push(merge([e.skin, e.capA, e.capB]));
  }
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
  // One mesh per material: every link bar, pin and end link is baked into a shared geometry list
  // and merged, so the band costs four draw calls instead of one per bar.
  const steel = [], goldGeos = [], pinGeos = [];
  const N = B.segments;
  const atPin = (sign, pin, heading) => new THREE.Matrix4().compose(
    new THREE.Vector3(0, sign * pin[0], pin[1]),
    new THREE.Quaternion().setFromEuler(new THREE.Euler(heading, 0, 0)),
    new THREE.Vector3(1, 1, 1));
  for (const sign of [1, -1]) {
    for (let k = 0; k < N; k++) {
      const pin = L.pins[k];
      const heading = sign > 0 ? L.heading[k] : Math.PI - L.heading[k];
      const m = atPin(sign, pin, heading);
      const w = B.widthLug + (B.widthClasp - B.widthLug) * Math.min(1, (k * B.pitch) / B.taperLength);
      const { bar } = barsOf(k);
      // Outer rows: wide brushed-steel bars on the pins.
      for (const row of rowsAt(w)) {
        if (row.finish !== 'steel') continue;
        const geo = barGeo(bar[0] - k * B.pitch, bar[1] - k * B.pitch, row.x0, row.x1, 0.1);
        geo.applyMatrix4(m);
        steel.push(geo);
      }
      // Centre rows: narrow, short, domed polished-gold bars offset by half a link, centred
      // between pins k and k + 1, so their joints fall between the outer rows' joints.
      const next = L.pins[k + 1];
      const mid = [(pin[0] + next[0]) / 2, (pin[1] + next[1]) / 2];
      const wm = B.widthLug + (B.widthClasp - B.widthLug) * Math.min(1, ((k + 0.5) * B.pitch) / B.taperLength);
      const mm = atPin(sign, mid, heading);
      for (const row of rowsAt(wm)) {
        if (row.finish !== 'gold') continue;
        const geo = barGeo(-B.pitch / 2 - 1.0, B.pitch / 2 + 1.0, row.x0, row.x1, 0.35); // overlaps neighbours by 1.0, as the outer bars do
        geo.applyMatrix4(mm);
        goldGeos.push(geo);
      }
      // No backing plate: the overlapping rounded ends close the joints, and a plate under the
      // domed centre rows pokes out between them as black bands from below.
    }
    // Pins at every joint of this half.
    for (let k = 0; k <= N; k++) {
      const pin = L.pins[k];
      const w = k === N ? B.widthClasp : B.widthLug + (B.widthClasp - B.widthLug) * Math.min(1, (k * B.pitch) / B.taperLength);
      const pg = pinGeo(w);
      pg.translate(0, sign * pin[0], pin[1]);
      pinGeos.push(pg);
    }
    endLink(sign, { steel, gold: goldGeos });
  }
  if (steel.length) group.add(mesh(merge(steel), M.brushed, 'band steel'));
  if (goldGeos.length) group.add(mesh(merge(goldGeos), gold.polished, 'band gold')); // centre rows are polished, outer rows brushed
  if (pinGeos.length) group.add(mesh(merge(pinGeos), M.polished, 'band pins'));

  return { group };
}
