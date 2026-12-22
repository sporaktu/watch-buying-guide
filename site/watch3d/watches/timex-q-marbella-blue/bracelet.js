// The Marbella's bracelet: fifteen H links and the centre plates that hinge them, two halves of closed pieces merged by finish. The loop is
// band.js's, the shapes are links.js's. Synchronous and free of canvas, so tools/watch3d-loopcheck.mjs runs it in node.
import * as THREE from '../../vendor/three.module.js';
import { reportLoop } from '../../kit/loop.js';
import { D } from './dims.js';
import { BAND, solveBand } from './band.js';
import { drawLink, drawPlate } from './links.js';
import { Sheets } from './solids.js';

export const BRACELET = BAND;

/** How far the flat of any outer face strays from the smooth line that runs `up` outside the pins (a spline through them), mm. */
function ripple(H, o) {
  const pins = [H.lugPin, ...H.pins], out = [];
  for (let i = 1; i + 2 < pins.length; i++) for (let k = 0; k <= 8; k++) {
    const t = k / 8, [a, b, c, d] = [pins[i - 1], pins[i], pins[i + 1], pins[i + 2]];
    const at = (j) => 0.5 * (2 * b[j] + (c[j] - a[j]) * t + (2 * a[j] - 5 * b[j] + 4 * c[j] - d[j]) * t * t + (3 * b[j] - a[j] - 3 * c[j] + d[j]) * t ** 3), to = (j) => 0.5 * ((c[j] - a[j]) + 2 * (2 * a[j] - 5 * b[j] + 4 * c[j] - d[j]) * t + 3 * (3 * b[j] - a[j] - 3 * c[j] + d[j]) * t * t);
    const p = [at(0), at(1)], l = Math.hypot(to(0), to(1)), n = [-to(1) / l, to(0) / l];
    for (const q of H.pieces) {
      const ch = Math.cos(q.heading), sh = Math.sin(q.heading), den = -n[0] * sh + n[1] * ch, h = (o.up - (-(p[0] - q.at[0]) * sh + (p[1] - q.at[1]) * ch)) / den;   // up the normal to this piece's outer plane
      const y = (p[0] + n[0] * h - q.at[0]) * ch + (p[1] + n[1] * h - q.at[1]) * sh;
      if (y > q.y0 + o.bevel && y < q.y1 - o.bevel) out.push(h - o.up);
    }
  }
  return [Math.min(...out), Math.max(...out)];
}

export function buildBracelet({ M = {}, F = {}, report = null } = {}) {
  const o = BRACELET, S = solveBand(o), { up, down, failures, summary } = S, group = new THREE.Group();
  if (up) {
    const r = [up, down].map(H => ripple(H, o)), low = Math.min(...r.map(v => v[0])), high = Math.max(...r.map(v => v[1]));
    summary.band.ripple = [low, high].map(v => +v.toFixed(3));
    if (high - low > 0.25) failures.push(`the outer faces ripple ${(high - low).toFixed(3)} about the smooth line, over 0.25`);
    const bars = new Sheets();
    for (const [H, turn, name] of [[up, 1, '12'], [down, -1, '6']]) {
      const sheets = new Sheets();
      H.pieces.forEach((p, i) => (p.kind === 'link' ? drawLink(sheets, p, turn, i + (turn > 0 ? 0 : 23), o) : drawPlate(sheets, p, turn, i + (turn > 0 ? 40 : 61), o, p.k ? null : D.notchHalf)));
      if (sheets.by.polish) { const b = sheets.by.polish, to = bars.by.polish; if (!to) bars.by.polish = b; else { const n = to.P.length / 3; for (const k of ['P', 'N', 'U', 'C']) for (const v of b[k]) to[k].push(v); for (const i of b.I) to.I.push(i + n); } delete sheets.by.polish; }
      const G = sheets.geometries();
      for (const [key, mat, what] of [['steel', M.brushedAO, 'brushed'], ['gap', F.gap, 'dark in the gaps']]) { const mesh = new THREE.Mesh(G[key], mat); mesh.name = `links ${name}, ${what}`; group.add(mesh); }
    }
    const mesh = new THREE.Mesh(bars.geometries().polish, M.polishedAO); mesh.name = 'spring bars, polished'; group.add(mesh);
  }
  if (report) report.bracelet = summary;
  reportLoop(report, 'bracelet', failures);
  return { group };
}
