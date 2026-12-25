// The Santos's bezel, held by eight screws, the ring between it and the dial, and the crystal.
//
// The bezel is one long mirror bent about the 3-9 line, so its height comes from one even curve fitted to the readings (they carry
// a few hundredths of a millimeter of error, which would show as waves), and its normals from that curve. The crystal follows the same curve.
// [M] maker, [R] read off a picture, [E] estimate.
import * as THREE from '../../vendor/three.module.js';
import { BRUSH_TILE } from '../../kit/geo.js';
import { roundRect } from './size.js';
import { Skin, sheet, smooth, allRound, screw, stand, slope, groupOf, freeing } from './case.js';

/** The two sides of the crystal: the kit's, without its blue tint and never adding more than `most` to what lies under them (1 is white), so that a pale dial does not burn out when tipped. */
export function glasses(M) {
  return [[M.crystal, 0.12, 0.06], [M.crystalInner, 0.05, 0.025]].map(([kit, strength, most]) => {
    const m = kit.clone(); m.specularColor.setRGB(1, 1, 1); m.specularIntensity = strength;
    m.onBeforeCompile = (s) => { s.fragmentShader = s.fragmentShader.replace('#include <lights_fragment_end>', `#include <lights_fragment_end>
      reflectedLight.indirectSpecular /= 1.0 + dot( reflectedLight.indirectSpecular, vec3( 0.2126, 0.7152, 0.0722 ) ) / ${most.toFixed(3)};`); };
    m.customProgramCacheKey = () => `santos glass ${most}`;
    return m;
  });
}

/** The even polynomial of the given number of terms that comes nearest to a table [[y, z], ...]: a curve with no waves in it. */
export function fitted(table, terms = 3) {
  const e = table[table.length - 1][0], A = Array.from({ length: terms }, () => Array(terms + 1).fill(0));
  for (const [y, z] of table) { const p = Array.from({ length: terms }, (_, k) => (y / e) ** (2 * k)); for (let i = 0; i < terms; i++) { for (let j = 0; j < terms; j++) A[i][j] += p[i] * p[j]; A[i][terms] += p[i] * z; } }
  for (let i = 0; i < terms; i++) {
    let m = i; for (let r = i; r < terms; r++) if (Math.abs(A[r][i]) > Math.abs(A[m][i])) m = r;
    [A[i], A[m]] = [A[m], A[i]];
    for (let r = 0; r < terms; r++) if (r !== i) { const f = A[r][i] / A[i][i]; for (let c = i; c <= terms; c++) A[r][c] -= f * A[i][c]; }
  }
  const c = A.map((r, i) => r[terms] / r[i]);
  const off = table[0][1] - c[0];   // the height on the 3-9 line is kept to the hundredth: the watch's thickness hangs on it
  return (y) => { const t = Math.min(1.02, Math.abs(y) / e) ** 2; let s = 0; for (let k = terms - 1; k >= 0; k--) s = s * t + c[k]; return s + off * Math.max(0, 1 - t) ** 2; };
}

export default function (size) {
  const { D, satinTop, bezelLow } = size;
  const top = fitted(D.bezelTopZ), dTop = slope(top), END = D.bezel[D.bezel.length - 1][1];
  const unit = (v) => { const l = Math.hypot(...v) || 1; return v.map((x) => x / l); };
  const HOLE = D.screwR + 0.06, LIP = 0.05;   // [E] the holes the screws sit in, and their turned edge
  const OUT = Math.min(0.35, D.bezel[0][0] - D.screwB[0] - HOLE - LIP - 0.03), IN = 0.25;   // [R] the roundings of the outer edge, which stops short of the screws, and of the opening
  const GLASS_GAP = 0.03, GLASS_EDGE = 0.12, over = D.glassTop - D.bezelTopZ[0][1];   // [E]
  // NOT IN DIMS: [R] slots of the eight screws, degrees counterclockwise from 3 o'clock, read off WSSA0018-04: clockwise from the one left of 12
  const TURNED = [-34, 5, -38, -49, 3, -21, -44, -80];

  /** A rounded rectangle about the opening, each point with its normal out of the opening's middle. */
  const ringOf = (hx, hy, r) => { const p = roundRect(hx, hy, r, 20, 10), n = p.length; return p.map((q, i) => { const [a, b] = [p[(i + n - 1) % n], p[(i + 1) % n]], t = unit([b[0] - a[0], b[1] - a[1]]); return { p: q, n: [t[1], -t[0]] }; }); };

  function buildBezel({ M, metals, model, report }) {
    const face = new Skin(), dark = new Skin(), heads = new Skin(), slots = new Skin(), ring = new Skin(), wrap = (i, n) => i % n;
    const line = smooth(size.bezelLine, 0.25, 0.4, true), last = line[line.length - 1], xEnd = last.p[0];
    // the corner by the band, where the side meets the straight end: both edges are carried to the line that halves it
    const inset = (c, d) => { if (c !== last) { const p = [c.p[0] - c.n[0] * d, c.p[1] - c.n[1] * d]; return [p[0], Math.min(p[1], END - d)]; } return [c.p[0] - (d + c.n[1] * -d) / Math.max(0.3, c.n[0]), END - d]; };
    const thin = (y) => Math.min(OUT, 0.75 * (top(y) - Math.min(bezelLow(y), satinTop(y))));   // the plate thins to a quarter of a millimeter at the band
    const foot = (y) => Math.min(bezelLow(y), satinTop(y)) - 0.15;
    const STEPS = 7;
    /** One point of the edge: q the outline, o its normal, at(d) the line d inside it, j the row. Rows: the rounding, the wall, a lip under it. */
    const edge = (q, o, at, rad, bottom, j) => {
      if (j <= STEPS) {
        const f = Math.PI / 2 * j / STEPS, p = at(rad * (1 - Math.sin(f))), z = top(p[1]) - rad * (1 - Math.cos(f)), t = unit([0, -dTop(p[1]), 1]);
        return { p: [...p, z], n: unit([o[0] * Math.sin(f), o[1] * Math.sin(f) + t[1] * Math.cos(f), t[2] * Math.cos(f)]) };
      }
      return { p: [...q, bottom(q[1])], n: [...o, 0] };
    };
    for (const sx of [1, -1]) for (const sy of [1, -1]) face.grid(line.length, STEPS + 2, (i, j) => edge(line[i].p, line[i].n, (d) => inset(line[i], d), thin(line[i].p[1]), foot, j), sx, sy);
    for (const sy of [1, -1]) {
      face.grid(2, STEPS + 2, (i, j) => { const s = i ? -1 : 1; return edge([s * xEnd, END], [0, 1], (d) => { const p = inset(last, d); return [s * p[0], p[1]]; }, thin(END), foot, j); }, 1, sy);
      face.grid(2, 2, (i, j) => ({ p: [(i ? -1 : 1) * (xEnd - (j ? 0.3 : 0)), END - (j ? 0.3 : 0), foot(END)], n: [0, 0, -1] }), 1, sy);
    }
    // the top, with the opening and the eight holes left out
    const hole = HOLE, lip = LIP, spots = [];
    for (const [k, [x, y]] of [[-D.screwA[0], D.screwA[1]], D.screwA, D.screwB, [D.screwB[0], -D.screwB[1]], [D.screwA[0], -D.screwA[1]], [-D.screwA[0], -D.screwA[1]], [-D.screwB[0], -D.screwB[1]], [-D.screwB[0], D.screwB[1]]].entries()) spots.push({ x, y, turn: TURNED[k] });
    const round = (s, r, n = 40) => Array.from({ length: n }, (_, i) => { const a = 2 * Math.PI * i / n; return [s.x + r * Math.cos(a), s.y + r * Math.sin(a)]; });
    const quarter = line.map((c) => inset(c, thin(c.p[1])));
    const open = ringOf(D.openX, D.openY, D.openR), wide = open.map(({ p, n }) => [p[0] + IN * n[0], p[1] + IN * n[1]]);
    const off = sheet(face, allRound(quarter, quarter), [wide, ...spots.map((s) => round(s, hole + lip))], top);
    if (off > 1e-3 && report?.warnings) report.warnings.push(`the bezel's top: ${(100 * off).toFixed(1)}% of the surface is missing`);
    // the opening's rounding and its wall, down past the crystal
    const N = open.length, glassLow = (y) => top(y) + over - D.glassT;
    face.grid(N + 1, STEPS + 2, (i, j) => { const { p, n } = open[wrap(i, N)]; return edge(p, [-n[0], -n[1]], (d) => [p[0] + n[0] * d, p[1] + n[1] * d], IN, (y) => glassLow(y) - 0.1, j); });
    // the holes and the screws in them, square to the bent top
    const S = metals.of(model.metal), one = screw({ r: D.screwR, wide: 0.24, deep: 0.17, high: -0.03 });
    for (const s of spots) {
      const m = 40, rim = (i) => { const a = 2 * Math.PI * i / m; return [Math.cos(a), Math.sin(a)]; };
      face.grid(m + 1, 4, (i, j) => { const [c, d] = rim(i), f = j * Math.PI / 6, r = hole + lip * (1 - Math.sin(f)), y = s.y + r * d; return { p: [s.x + r * c, y, top(y) - lip * (1 - Math.cos(f))], n: unit([-c * Math.sin(f), -d * Math.sin(f) - dTop(y) * Math.cos(f), Math.cos(f)]) }; });
      dark.grid(m + 1, 2, (i, j) => { const [c, d] = rim(i), y = s.y + hole * d; return { p: [s.x + hole * c, y, top(y) - (j ? 0.5 : lip)], n: [-c, -d, 0] }; });
      dark.grid(m + 1, 2, (i, j) => { const [c, d] = rim(i), r = j ? 0.5 : hole, y = s.y + r * d; return { p: [s.x + r * c, y, top(y) - 0.24], n: [0, 0, 1] }; });
      const at = stand(s.x, s.y, top(s.y), [0, -dTop(s.y), 1], s.turn); heads.add(one.head, at); slots.add(one.slot, at);
    }
    // the ring from under the crystal down to the dial's edge
    const low = ringOf(D.dialX - 0.08, D.dialY - 0.08, D.dialR - 0.08), high = open.map(({ p, n }) => [p[0] + 0.12 * n[0], p[1] + 0.12 * n[1]]);
    ring.grid(N + 1, 5, (i, j) => {
      const a = high[wrap(i, N)], b = low[wrap(i, N)].p, t = j / 4, za = glassLow(a[1]) - 0.06, zb = D.dialZ + 0.03, w = Math.hypot(a[0] - b[0], a[1] - b[1]), n = open[wrap(i, N)].n, h = za - zb;
      return { p: [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, za + (zb - za) * t], n: unit([-n[0] * h, -n[1] * h, w]), u: [i * 0.4 / BRUSH_TILE, t / BRUSH_TILE] };
    });
    // a thin dark line where the bezel stands on the brushed top [R]
    for (const sx of [1, -1]) for (const sy of [1, -1]) dark.grid(line.length, 2, (i, j) => { const { p, n } = line[i], d = j ? 0.07 : -0.05, y = Math.min(p[1] + n[1] * d, END - 0.2); return { p: [p[0] + n[0] * d, y, satinTop(y) + 0.02], n: [0, 0, 1] }; }, sx, sy);

    // fine blasted steel on every version, the case's color on the gold ones
    const gold = model.metal === 'yellow' || model.metal === 'rose', from = metals.of('titanium').satin, dull = from.clone();
    dull.onBeforeCompile = from.onBeforeCompile; dull.customProgramCacheKey = from.customProgramCacheKey;   // clone() leaves these behind
    dull.color.set(0xc4c5c6); if (gold) dull.color.copy(S.satin.color);
    return freeing(groupOf('bezel', face.mesh('bezel', S.bezel), heads.mesh('bezel screws', S.screw), slots.mesh('bezel screw slots', S.slot), ring.mesh('ring at the dial', dull), dark.mesh('bezel gaps', M.dark)), [dull]);
  }

  function buildCrystal({ M, report }) {
    const glass = glasses(M);
    const outer = new Skin(), inner = new Skin(), gasket = new Skin(), G = GLASS_GAP, E = GLASS_EDGE;
    const rim = ringOf(D.openX - G, D.openY - G, D.openR - G), N = rim.length, z = (y) => top(y) + over, dz = slope(z), low = (y) => z(y) - D.glassT;
    const flat = rim.map(({ p, n }) => [p[0] - E * n[0], p[1] - E * n[1]]), uv = (x, y) => [x / 30, y / 30];
    const off = Math.max(sheet(outer, flat, [], z, { uv }), sheet(inner, flat, [], low, { up: -1, uv }));
    if (off > 1e-3 && report?.warnings) report.warnings.push('the crystal has a hole in it');
    outer.grid(N + 1, 6, (i, j) => {
      const { p, n } = rim[i % N]; if (j === 5) return { p: [...p, low(p[1])], n: [...n, 0] };
      const f = Math.PI / 8 * j, r = E * (1 - Math.sin(f)), y = p[1] - n[1] * r;
      return { p: [p[0] - n[0] * r, y, z(y) - E * (1 - Math.cos(f))], n: unit([n[0] * Math.sin(f), n[1] * Math.sin(f) - dz(y) * Math.cos(f), Math.cos(f)]) };
    });
    // the seal under the crystal's edge: only a hairline of it shows
    gasket.grid(N + 1, 2, (i, j) => { const { p, n } = rim[i % N], d = j ? -0.02 : 0.08; return { p: [p[0] + n[0] * d, p[1] + n[1] * d, low(p[1]) - 0.03], n: [0, 0, 1] }; });
    return freeing(groupOf('crystal', outer.mesh('crystal top', glass[0], false), inner.mesh('crystal underside', glass[1], false), gasket.mesh('gasket', M.gasket, false)), glass);
  }
  return { buildBezel, buildCrystal };
}
