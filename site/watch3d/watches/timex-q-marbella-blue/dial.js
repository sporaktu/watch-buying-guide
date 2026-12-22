// The dial: a blue plate with twelve cut grooves, some of which stop short beside the print; a flat ring round it with the ticks;
// the print; twelve applied markers with lume (a pair at 12). All of it is geometry, so grooves and lettering hold up close.
import * as THREE from '../../vendor/three.module.js';
import { D } from './dims.js';
import { Sheets } from './solids.js';
import { piece, print, stadium, turned } from './applied.js';
import { lay, markQ, timex } from './letters.js';

const G = {
  // [R] each groove's y, and where it stops beside the print (null: it runs right across)
  at: [[10.74, null], [8.86, null], [6.98, 3.73], [4.97, 4.86], [3.23, null], [1.36, null], [-0.94, null], [-2.81, null], [-4.76, 3.8], [-6.64, 2.6], [-8.48, null], [-10.35, null]],
  w: 0.26, floor: 0.14, deep: 0.08, dark: 0.68,   // [R] width off the macro; depth [E]. A groove reads 0.6 to 0.7 of the plate; 0.78 on the flat front picture, darker in the macro
};
const INK = 0.014;   // [E] the print stands this high

/** The grooved plate, in strips between the grooves that run right across; the others are notches in from its edge. */
function plate(S) {
  const R = D.dialR, z = D.dialZ, h = G.w / 2, x = (y) => Math.sqrt(Math.max(0, R * R - y * y));
  const V = (p, dz, n, g) => ({ p: [p[0], p[1], z + dz], n, uv: p, g });
  const arc = (y0, y1, side) => { const n = Math.max(2, Math.ceil(Math.abs(Math.asin(y1 / R) - Math.asin(y0 / R)) * 40)); return Array.from({ length: n + 1 }, (_, i) => { const a = Math.asin(y0 / R) + (Math.asin(y1 / R) - Math.asin(y0 / R)) * i / n; return [side * R * Math.cos(a), R * Math.sin(a)]; }); };
  // a groove's edge from its mouth at the plate's rim round its closed end and back, half width r, on the right side, going up
  const nose = (y, stop, r) => [[x(y - h), y - r], [stop + h, y - r], ...Array.from({ length: 11 }, (_, i) => { const a = -Math.PI / 2 - Math.PI * (i + 1) / 12; return [stop + h + r * Math.cos(a), y + r * Math.sin(a)]; }), [stop + h, y + r], [x(y + h), y + r]];
  const full = G.at.filter(g => g[1] === null).map(g => g[0]), lines = [R, ...full, -R];
  for (let i = 0; i + 1 < lines.length; i++) {
    const top = i ? lines[i] - h : R - 1e-4, low = i + 2 < lines.length ? lines[i + 1] + h : -R + 1e-4, cuts = G.at.filter(g => g[1] !== null && g[0] < top && g[0] > low).sort((a, b) => a[0] - b[0]);
    const right = []; let y = low;
    for (const [c, stop] of cuts) { right.push(...arc(y, c - h, 1), ...nose(c, stop, h)); y = c + h; }
    right.push(...arc(y, top, 1));
    S.face('dial', [...right, ...right.map(([a, b]) => [-a, b]).reverse()].filter((p, k, l) => { const q = l[(k + 1) % l.length]; return Math.hypot(p[0] - q[0], p[1] - q[1]) > 1e-5; }), [], (p) => V(p, 0, [0, 0, 1], 1));
  }
  // walls and floors. The shade is painted (NOTES.md): dark in the depth, a thin light line on the lip that faces 12
  const f = G.floor / 2, slope = h - f, lip = (ny) => (ny > 0 ? 1.45 : 0.8);
  const wall = (outer, inner) => S.grid('dial', outer.length, 3, (i, j) => {
    const a = outer[Math.max(0, i - 1)], b = outer[Math.min(outer.length - 1, i + 1)], l = Math.hypot(b[0] - a[0], b[1] - a[1]), m = [-(b[1] - a[1]) / l, (b[0] - a[0]) / l], t = [0, 0.3, 1][j], p = [outer[i][0] + (inner[i][0] - outer[i][0]) * t, outer[i][1] + (inner[i][1] - outer[i][1]) * t];
    return V(p, -G.deep * t, [m[0] * G.deep, m[1] * G.deep, slope], [lip(m[1]), m[1] > 0 ? 0.9 : 0.72, G.dark][j]);
  });
  for (const [y, stop] of G.at) {
    if (stop === null) {   // each edge runs out to the plate's round rim by itself
      const n = 24, line = (yy, back) => Array.from({ length: n + 1 }, (_, i) => [(back ? -1 : 1) * x(yy) * (2 * i / n - 1), yy]);
      wall(line(y - h), line(y - f)); wall(line(y + h, 1), line(y + f, 1));
      S.grid('dial', 2, 2, (i, j) => { const yy = y + (j ? f : -f); return V([(i ? 1 : -1) * x(yy), yy], -G.deep, [0, 0, 1], G.dark); });
    } else for (const m of [1, -1]) {
      const flip = (l) => (m > 0 ? l : l.map(([a, b]) => [-a, b]).reverse()), outer = flip(nose(y, stop, h)), inner = flip(nose(y, stop, f));
      wall([...outer].reverse(), [...inner].reverse()); S.face('dial', inner, [], (p) => V(p, -G.deep, [0, 0, 1], G.dark));
    }
  }
  // the plate's rim down to the ring
  S.grid('dial', 241, 2, (i, j) => { const a = i / 240 * 2 * Math.PI; return V([R * Math.cos(a), R * Math.sin(a)], j ? D.ringZ - D.dialZ - 0.03 : 0, [Math.cos(a), Math.sin(a), 0.3], j ? 0.3 : 0.8); });
}

/** Marker outline: a bar with cut corners. */
const batten = (w, y0, y1) => { const h = w / 2, c = 0.25, e = 0.23; return [[h, y0 + c], [h, y1 - c], [h - e, y1], [-h + e, y1], [-h, y1 - c], [-h, y0 + c], [-h + e, y0], [h - e, y0]]; };

export async function buildDial({ F }) {
  const group = new THREE.Group(), S = new Sheets(), z = D.ringZ + INK;
  plate(S);
  // the ring, with a fine raised line by its outer edge
  const ring = [[D.dialR - 0.05, D.ringZ], [14.98, D.ringZ], [15.03, D.ringZ + 0.03], [15.1, D.ringZ + 0.03], [15.15, D.ringZ], [D.ringOut + 0.1, D.ringZ]];
  for (let k = 0; k + 1 < ring.length; k++) { const [r0, z0] = ring[k], [r1, z1] = ring[k + 1]; S.grid('ring', 2, 193, (i, j) => { const a = -j / 192 * 2 * Math.PI, r = i ? r1 : r0; return { p: [r * Math.cos(a), r * Math.sin(a), i ? z1 : z0], n: [-(z1 - z0) * Math.cos(a), -(z1 - z0) * Math.sin(a), r1 - r0], uv: [a * 14, r] }; }); }
  // ticks: a fine line a minute, a block an hour; 59 and 1 show only beyond the pair of markers at 12
  const block = (m, r0, r1, w) => { const t = turned(m * 6); S.face('print', [[w / 2, r0], [w / 2, r1], [-w / 2, r1], [-w / 2, r0]], [], (p) => t({ p: [p[0], p[1], z], n: [0, 0, 1], uv: p })); };
  for (let m = 0; m < 60; m++) if (m % 5) block(m, m === 1 || m === 59 ? D.squareIn : D.tickIn, D.tickOut, D.tickW); else block(m, D.squareIn, D.squareOut, D.squareW);
  // print [R]
  const y = D.dialZ + INK, line = (L, x, yy) => print(S, 'print', L, x, yy, y);
  line(markQ(1.9, 1.69, 0.21), 0.03, 6.98);
  line(timex(1.27, 0.165), 0.02, 5.115);
  line(lay('QUARTZ', 0.77, { weight: 0.165, tracking: 0.2, wide: true }), 0.04, -5.435);
  line(lay('SINCE 1972', 0.53, { weight: 0.15, tracking: 0.17 }), 0.04, -6.585);
  // markers
  const put = (at, w) => piece(S, { outline: batten(w, D.markIn, D.markOut), z0: D.ringZ - 0.02, z1: D.markTopZ, cut: 0.12, drop: 0.17, slot: stadium(0, D.markIn + 0.17, D.markOut - 0.17, 0.44), sunk: 0.03, at, metal: 'flat', facet: 'bevel' });
  for (let h = 1; h < 12; h++) put(turned(h * 30), D.markW);
  for (const s of [1, -1]) put(turned(0, s * D.mark12, 0), D.mark12W);

  for (const [key, g] of Object.entries(S.geometries())) {
    const m = new THREE.Mesh(g, { dial: F.dial, ring: F.ring, print: F.print, flat: F.flat, bevel: F.bevel, lume: F.lume }[key]);
    m.name = { dial: 'grooved plate', ring: 'minute ring', print: 'print', flat: 'marker flats', bevel: 'marker bevels', lume: 'marker lume' }[key];
    m.castShadow = key === 'flat' || key === 'bevel'; m.receiveShadow = true; group.add(m);
  }
  return { group };
}
