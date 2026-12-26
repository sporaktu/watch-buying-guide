// The case, one piece of metal: the flat satin top, broken along a straight line at |y| = breakY and running down to the bracelet; the polished
// chamfer all along its outer edge; the polished flank; the round ends that the first outer links meet; the brushed underside; and at 12 and 6 a
// notch in which the first pieces of the three polished inner rows are fixed.
//
// One quarter (x > 0, y > 0) is worked out and mirrored to the other three. Every face is a formula, its normals too, and faces that meet share the
// points of their seam, so there is no crack and no ripple in the polish. Where two polished faces meet, both take the mean of their normals at
// the edge itself: it catches the light like the broken edge it is.
//
// The end is not a shape of its own: it is the end of an outer link, mirrored in the seam between them (band.js). [R] S: case and link show the same
// round there, a hairline apart. The heights and widths are dims.js's.
import * as THREE from '../../vendor/three.module.js';
import { BRUSH_TILE, merge } from '../../kit/geo.js';
import { polyGap } from '../../kit/link.js';
import { clean, solid, through } from '../datejust/president.js';
import band from './band.js';

const DEG = Math.PI / 180, H = 0.02;
export const unit = (v) => { const l = Math.hypot(...v) || 1; return v.map((q) => q / l); };
export const smooth = (t) => { const v = Math.min(1, Math.max(0, t)); return v * v * (3 - 2 * v); };
const mix = (a, b, t) => a + (b - a) * t, between = (a, b) => unit(a.map((v, i) => v + b[i])), range = (n) => Array.from({ length: n + 1 }, (_, i) => i / n);

/**
 * Rows of { p, n, c, u, v } as one face, wound to agree with its normals and mirrored to the quarter (sx, sy). c: its grey, 1 if not given. u, v: along
 * and across the brushing in mm; if not given the grain runs from 12 to 6.
 */
export function skin(rows, sx = 1, sy = 1) {
  const w = rows[0].length, P = [], N = [], C = [], U = [], idx = [];
  for (const row of rows) for (const { p, n, c = 1, u = p[1], v = p[0] } of row) { P.push(sx * p[0], sy * p[1], p[2]); N.push(sx * n[0], sy * n[1], n[2]); C.push(c, c, c); U.push(u / BRUSH_TILE, v / BRUSH_TILE); }
  const tri = (a, b, c) => {
    const e = [0, 1, 2].map((k) => P[3 * b + k] - P[3 * a + k]), f = [0, 1, 2].map((k) => P[3 * c + k] - P[3 * a + k]), x = [e[1] * f[2] - e[2] * f[1], e[2] * f[0] - e[0] * f[2], e[0] * f[1] - e[1] * f[0]];
    if (Math.hypot(...x) < 1e-9) return;
    let s = 0; for (const q of [a, b, c]) for (let k = 0; k < 3; k++) s += x[k] * N[3 * q + k];
    if (s >= 0) idx.push(a, b, c); else idx.push(a, c, b);
  };
  for (let i = 0; i + 1 < rows.length; i++) for (let j = 0; j + 1 < w; j++) { const a = i * w + j, b = a + w; tri(a, b, b + 1); tri(a, b + 1, a + 1); }
  const g = new THREE.BufferGeometry();
  for (const [name, list, size] of [['position', P, 3], ['normal', N, 3], ['color', C, 3], ['uv', U, 2]]) g.setAttribute(name, new THREE.Float32BufferAttribute(list, size));
  g.setIndex(idx);
  return g;
}

/** The part file for one size of the Land-Dweller (size.js). */
export default (size) => {
  const { D, flankX } = size, { P, outer, inner, rowsAt, at, atFixed } = size.part(band), own = (k, v) => size.own('case', k, v);
  const a = D.endSlope * DEG, cs = Math.cos(a), sn = Math.sin(a), tan = Math.tan(a);

  // NOT IN DIMS: the chamfer seen from above, [|y|, width]. [R] F: from the outline to where the grain begins, each at its own height (dims has 0.62 to |y| 17, then 0.8).
  const CHAMFER = own('CHAMFER', [[0, 0.64], [10.5, 0.66], [13, 0.67], [15, 0.7], [17.2, 0.77], [18.7, 0.85], [19.9, 0.86], [21.5, 0.8], [25, 0.8]]);
  const BREAK_R = 0.5;            // [R] F: the break is a small round: a bright line 0.28 high across the top
  // How far the flank's upper and lower edge lie inside its widest line. [R] F: a black line 0.09 wide outside the chamfer as far as the break, 0.03 beyond it; the lower one [E].
  const BOW = own('BOW', { top: 0.1, end: 0.03, foot: 0.1, high: 1.9 });
  const wide = through(CHAMFER, 6), chamferW = (y) => { let i = 1; while (i < wide.length - 1 && wide[i][0] < y) i++; const [p, q] = [wide[i - 1], wide[i]]; return mix(p[1], q[1], (y - p[0]) / (q[0] - p[0])); };

  // --- the top's line, seen from the side ---
  const cut = BREAK_R * Math.tan(a / 2), y0 = D.breakY - cut, y1 = D.breakY + cut * cs;
  const topZ = (y) => (y <= y0 ? D.caseTop : y < y1 ? D.caseTop - BREAK_R + Math.sqrt(BREAK_R ** 2 - (y - y0) ** 2) : D.caseTop - tan * (y - D.breakY));
  const leanOf = (y) => (y <= y0 ? 0 : y < y1 ? Math.asin((y - y0) / BREAK_R) : a), topN = (y) => [0, Math.sin(leanOf(y)), Math.cos(leanOf(y))];

  // --- the end: the first outer link's own round, mirrored in the seam. [y, z] from the top's edge down to where it meets the underside ---
  const line = (() => {
    const high = Math.max(...outer.map((p) => p[1])), first = Math.min(...outer.filter((p) => p[1] > high - 0.004).map((p) => p[0])), J = D.endJoint;
    const half = outer.filter(([s, t]) => (t > 0 ? s < first - 1e-6 : s < P / 2 - 1)).sort((p, q) => q[1] - p[1]), t0 = (topZ(J[0]) - J[1]) * cs;
    const set = [[first, t0], ...half.map(([s, t]) => [s, Math.min(t, t0 - 1e-4)])].map(([s, t]) => { const b = -(s + P / 2); return [J[0] + b * cs + t * sn, J[1] - b * sn + t * cs]; });
    const out = [set[0]];
    for (let i = 1; i < set.length; i++) {
      const [p, q] = [set[i - 1], set[i]], over = (v) => v[1] - size.underZ(v[0]);
      if (over(q) > 0.1 || (over(q) > 0 && over(q) < over(p) && set[i + 1] && over(set[i + 1]) <= 0)) { out.push(q); continue; }
      if (over(q) > 0) { out.push(q); break; }                              // the 36's round stops just short of the lower edge: the foot is lifted to it
      let lo = 0, hi = 1; for (let k = 0; k < 40; k++) { const m = (lo + hi) / 2; if (over([mix(p[0], q[0], m), mix(p[1], q[1], m)]) > 0) lo = m; else hi = m; }
      out.push([mix(p[0], q[0], lo), mix(p[1], q[1], lo)]); break;
    }
    return out;
  })();
  const len = [0]; for (let i = 1; i < line.length; i++) len.push(len[i - 1] + Math.hypot(line[i][0] - line[i - 1][0], line[i][1] - line[i - 1][1]));
  const whole = len.at(-1), onEnd = (l) => { let i = 1; while (i < len.length - 1 && len[i] < l) i++; const t = Math.min(1, Math.max(0, (l - len[i - 1]) / (len[i] - len[i - 1]))); return [mix(line[i - 1][0], line[i][0], t), mix(line[i - 1][1], line[i][1], t)]; };
  const endN = (l) => { const p = onEnd(Math.max(0, l - 0.09)), q = onEnd(Math.min(whole, l + 0.09)); return unit([0, p[1] - q[1], q[0] - p[0]]); };
  const TIP = line.at(-1)[0];

  // --- the faces as formulas, for x > 0 and y >= 0 ---
  const bowTop = (y) => mix(BOW.top, BOW.end, smooth((y - D.breakY + 1.3) / 1.6)), bowFoot = (y) => BOW.foot * (1 - smooth((y - TIP + 4) / 3));
  const lift = line.at(-1)[1] - size.underZ(TIP), footZ = (y) => size.underZ(Math.min(y, TIP)) + lift * smooth((y - TIP + 2.4) / 2.4);
  /** The flank: widest in the middle of its height, on the line dims.js gives. */
  function flankAt(y, z) {
    const q = Math.max(0, 1 - (topZ(y) - D.chamferDeep - z) / BOW.high), e = Math.max(0, 1 - (z - footZ(y)) / BOW.high);
    return flankX(y) - bowTop(y) * Math.min(1, q) ** 2 - bowFoot(y) * Math.min(1, e) ** 2;
  }
  // The outer face was read every 2 mm: its direction is taken over 1.8 mm, so that the mirror runs without a wave.
  const wideDX = (y) => (flankX(y + 0.9) - flankX(y - 0.9)) / 1.8;
  const flankN = (y, z) => { const bow = (v, w) => flankAt(v, w) - flankX(v); return unit([1, -wideDX(y) - (bow(y + H, z) - bow(Math.max(0, y - H), z)) / (2 * H), -(flankAt(y, z + H) - flankAt(y, z - H)) / (2 * H)]); };
  /** The chamfer, w from 0 at the satin to 1 at the flank. */
  const chamferAt = (y, w) => [mix(flankX(y) - chamferW(y), flankX(y) - bowTop(y), w), y, topZ(y) - D.chamferDeep * w];
  const chamferN = (y) => { const wx = chamferW(y) - bowTop(y), dx = wideDX(y) - (chamferW(y + 0.5) - chamferW(Math.max(0, y - 0.5))) / 2; return unit([D.chamferDeep, -D.chamferDeep * dx + wx * Math.tan(leanOf(y)), wx]); };
  const underN = (y) => unit([0, (footZ(Math.min(TIP, y + 0.1)) - footZ(Math.max(0, y - 0.1))) / (Math.min(TIP, y + 0.1) - Math.max(0, y - 0.1)), -1]);

  // --- where the rows of points lie ---
  const FAN = own('FAN', D.breakY - 4), CROSS = [0, 0.1, 0.9, 1];       // from FAN outward the rows fan out to the end's round
  /** How far along the end's round the chamfer's line w ends. */
  const chamferEnd = CROSS.map((w) => { let lo = 0, hi = whole; for (let k = 0; k < 40; k++) { const m = (lo + hi) / 2, [y, z] = onEnd(m); if (topZ(y) - z < D.chamferDeep * w) lo = m; else hi = m; } return w ? lo : 0; });
  const DOWN = [0, 0.02, ...range(18).slice(1, -1), 0.98, 1];           // from the chamfer down the flank to its foot
  const flankEnd = DOWN.map((v) => mix(chamferEnd.at(-1), whole, v));
  const arcYs = range(6).map((t) => mix(y0, y1, t)), topYs = [...range(16).map((t) => FAN * t), ...range(6).slice(1, -1).map((t) => mix(FAN, y0, t)), ...arcYs], OUT = [...range(12).slice(1, -1), 0.975, 1];
  const NOTCH_Y = D.openR + 0.8, RECESS_R = Math.hypot(flankX(8), 8);   // [E] the notch's inner wall, under the bezel; [R] U: the flat round the back is turned to this radius, the ends stand a step below it
  const recessY = Math.sqrt(RECESS_R ** 2 - D.notchX ** 2);

  /** One quarter: lists of rows by finish. */
  function quarter() {
    const satin = [], polish = [], under = [], yOut = (w, t) => mix(y1, onEnd(chamferEnd[w])[0], t);
    // the top: over the hole, over the wall behind the notch, beside the notch
    const edge = (y) => chamferAt(y, 0)[0], strip = (ys, from, c = 1) => satin.push(ys.map((y) => { const x0 = from(y), n = topN(y); return range(6).map((t) => ({ p: [mix(x0, edge(y), t), y, topZ(y)], n, c, u: y <= D.breakY ? y : D.breakY + (y - D.breakY) / cs })); }));
    const hole = (y) => Math.sqrt(Math.max(0, D.openR ** 2 - y * y)), endTop = OUT.map((t) => yOut(0, t));
    const inside = [...topYs.filter((y) => y < D.openR - 0.01), ...range(18).map((t) => D.openR * Math.sin((0.7 + 0.3 * t) * Math.PI / 2))].sort((p, q) => p - q);
    strip(inside, hole); strip([D.openR, NOTCH_Y], () => 0);
    strip([NOTCH_Y, ...topYs.filter((y) => y > NOTCH_Y + 0.01), ...endTop], () => D.notchX);

    // the chamfer, every line of it out to its own place on the end's round
    const chamfer = [...new Set([...inside, D.openR, NOTCH_Y, ...topYs])].sort((p, q) => p - q).map((y) => CROSS.map(() => y)).concat(OUT.map((t) => CROSS.map((_, w) => yOut(w, t))));
    polish.push(chamfer.map((row, i) => row.map((y, j) => {
      const p = chamferAt(y, CROSS[j]), n = chamferN(y), last = i === chamfer.length - 1;
      return { p, n: last ? between(n, endN(chamferEnd[j])) : j === 0 ? between(n, topN(y)) : j === CROSS.length - 1 ? between(n, flankN(y, p[2])) : n };
    })));

    // the flank: upright rows as far as FAN, from there spread between the chamfer's edge, the foot and the end's round
    const spread = [...topYs, ...OUT.map((t) => yOut(CROSS.length - 1, t))].filter((y) => y > FAN + 1e-6), yEnd = spread.at(-1), edgeY = (y) => mix(FAN, TIP, (y - FAN) / (yEnd - FAN));
    const upper = chamfer.map((row) => row.at(-1)), upright = (y, v) => [y, mix(topZ(y) - D.chamferDeep, footZ(y), v)];
    polish.push(upper.map((yt, i) => DOWN.map((v, j) => {
      let q;
      if (yt <= FAN + 1e-6) q = upright(yt, v);
      else {
        const s = (yt - FAN) / (yEnd - FAN), yb = edgeY(yt), T = [yt, topZ(yt) - D.chamferDeep], B = [yb, footZ(yb)], L = upright(FAN, v), R = onEnd(flankEnd[j]), c = [upright(FAN, 0), upright(FAN, 1), onEnd(flankEnd[0]), onEnd(whole)];
        q = [0, 1].map((k) => mix(T[k], B[k], v) + mix(L[k], R[k], s) - mix(mix(c[0][k], c[1][k], v), mix(c[2][k], c[3][k], v), s));
      }
      const n = flankN(...q), last = i === upper.length - 1;
      return { p: [flankAt(...q), ...q], n: last ? between(n, endN(flankEnd[j])) : j === 0 ? between(n, chamferN(yt)) : j === DOWN.length - 1 ? between(n, underN(q[0])) : n, c: j === DOWN.length - 1 ? 0.4 : 1 };
    })));

    // the end's round, brushed over from its top to its foot
    const ends = [...chamferEnd.slice(0, -1).map((l, w) => [l, chamferAt(onEnd(l)[0], CROSS[w])[0]]), ...flankEnd.map((l) => [l, flankAt(...onEnd(l))])];
    satin.push(ends.map(([l, x]) => { const q = onEnd(l), n = endN(l); return range(8).map((t) => ({ p: [mix(D.notchX, x, t), ...q], n, u: l, v: mix(D.notchX, x, t), c: mix(1, 0.62, smooth(l / 1.4)) })); }));

    // the underside: turned flat round the back, and from the recess's edge out the ends, which stand lower
    const recess = (y) => Math.sqrt(Math.max(0, RECESS_R ** 2 - y * y)), footX = (y) => flankAt(y, footZ(y)), footYs = upper.map((y) => (y <= FAN + 1e-6 ? y : edgeY(y))), bed = (y, x0, x1, z, n = 6) => range(n).map((t) => ({ p: [mix(x0, x1, t), y, z], n: z === 0 ? [0, 0, -1] : underN(y) }));
    const flats = [...new Set([...inside, D.openR, NOTCH_Y, ...footYs])].sort((p, q) => p - q), falls = flats.filter((y) => y > 0 && footZ(y) < -1e-4), dry = flats.filter((y) => footZ(y) >= -1e-4);
    const inner = (y) => (y < D.openR ? hole(y) : y < NOTCH_Y ? 0 : D.notchX), rowsOf = (ys, x0, x1, z) => ys.length > 1 && under.push(ys.map((y) => bed(y, x0(y), x1(y), z(y))));
    const low = [dry.at(-1), ...falls];
    rowsOf(dry, inner, footX, () => 0);
    for (const [from, to] of [[0, D.openR], [D.openR, NOTCH_Y], [NOTCH_Y, recessY]]) { const ys = [Math.max(from, low[0]), ...low.filter((y) => y > Math.max(from, low[0]) + 1e-6 && y < to - 1e-6), to]; if (to > low[0]) rowsOf(ys, from === 0 ? hole : from === D.openR ? () => 0 : () => D.notchX, recess, () => 0); }
    const beyond = [low[0], ...falls.filter((y) => y < recessY - 1e-6), recessY, ...falls.filter((y) => y > recessY + 1e-6)];
    rowsOf(beyond, (y) => (y <= recessY ? recess(y) : D.notchX), footX, (y) => Math.min(-1e-6, footZ(y)));
    under.push(beyond.filter((y) => y <= recessY).map((y) => [0, footZ(y)].map((z) => ({ p: [recess(y), y, z], n: [-recess(y) / RECESS_R, -y / RECESS_R, 0], c: 0.5 }))));

    // the walls: the hole, the notch's inner end, the notch's side
    satin.push(inside.map((y) => [0, D.caseTop].map((z) => ({ p: [hole(y), y, z], n: [-hole(y) / D.openR, -y / D.openR, 0], c: 0.12, u: z, v: Math.asin(Math.min(1, y / D.openR)) * D.openR }))));
    satin.push([0, D.notchX].map((x) => [0, D.caseTop].map((z) => ({ p: [x, NOTCH_Y, z], n: [0, 1, 0], c: 0.12 }))));
    const side = clean([...[NOTCH_Y, ...topYs.filter((y) => y > NOTCH_Y + 0.01), ...endTop].map((y) => [y, topZ(y)]), ...ends.slice(1).map(([l]) => onEnd(l)), ...beyond.filter((y) => y > recessY + 1e-6).reverse().slice(1).map((y) => [y, footZ(y)]), [recessY, footZ(recessY)], [recessY, 0], [NOTCH_Y, 0]]);
    return { satin, polish, under, side };
  }

  /** The flat side of the notch, from its outline. */
  function wall(poly, sx, sy) {
    const I = THREE.ShapeUtils.triangulateShape(poly.map((p) => new THREE.Vector2(...p)), []), g = new THREE.BufferGeometry(), idx = [];
    for (const [i, j, k] of I) { const up = (poly[j][0] - poly[i][0]) * (poly[k][1] - poly[i][1]) - (poly[k][0] - poly[i][0]) * (poly[j][1] - poly[i][1]) > 0; idx.push(...(up === (sx * sy < 0) ? [i, j, k] : [i, k, j])); }
    // [y, z] seen from +x turns anticlockwise for a face that looks to +x; sy mirrors it once more
    g.setAttribute('position', new THREE.Float32BufferAttribute(poly.flatMap(([y, z]) => [sx * D.notchX, sy * y, z]), 3));
    g.setAttribute('normal', new THREE.Float32BufferAttribute(poly.flatMap(() => [-sx, 0, 0]), 3));
    g.setAttribute('color', new THREE.Float32BufferAttribute(poly.flatMap(([y, z]) => { const v = mix(0.3, 0.75, smooth((z - topZ(y) + 1.2) / 1.2)); return [v, v, v]; }), 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(poly.flatMap(([y, z]) => [y / BRUSH_TILE, z / BRUSH_TILE]), 2));
    g.setIndex(idx);
    return g;
  }

  // --- the fixed pieces of the inner rows, at 12: outlines in [y, z] ---
  const slopeTop = (y, t) => D.endJoint[1] + (t - (y - D.endJoint[0]) * sn) / cs;      // the line t above the pins' line
  /** The middle piece: the row's own round toward the link and toward the bezel; below it goes down behind the back, flush with the underside [R] U. */
  function middlePiece() {
    const ring = inner.map(([s, t]) => ({ s, t, q: atFixed(1, s, t) })), start = ring.findIndex((p, i) => p.s > P / 2 + 2.05 && p.t < -1.3 && !(ring.at(i - 1).s > P / 2 + 2.05 && ring.at(i - 1).t < -1.3));
    const run = [...ring.slice(start), ...ring.slice(0, start)].filter((p) => p.s > P / 2 + 2.05 || (p.t > 0.2 && p.s > -9)), y9 = NOTCH_Y + 0.12, last = run[0].q[0];
    return clean([...run.map((p) => p.q), [y9, run.at(-1).q[1] - 0.6], [y9, 0.1], ...range(8).map((t) => mix(y9 + 0.2, last - 0.15, t)).map((y) => [y, size.underZ(y) + 0.08])]);
  }
  /** The two beside it: from the link along the slope, over a soft bend and level in under the bezel. [R] F, at 6: grey, black and white over that bend. */
  const BEND_R = 1.5, LEVEL = D.bezelZ0 - 0.09;
  function sidePiece() {
    const t = Math.max(...inner.map((p) => p[1])), ring = inner.map(([s, v]) => ({ s, v, q: atFixed(2, s, v) })), yc = D.endJoint[0] + (t - (LEVEL - D.endJoint[1]) * cs) / sn, l = BEND_R * Math.tan(a / 2);
    const bend = range(10).map((k) => { const b = a * k; return [yc - l + BEND_R * Math.sin(b), LEVEL - BEND_R + BEND_R * Math.cos(b)]; }), y9 = NOTCH_Y - 0.55, far = bend.at(-1)[0];
    const start = ring.findIndex((p, i) => p.s > P / 2 && p.v < -1.3 && !(ring.at(i - 1).s > P / 2 && ring.at(i - 1).v < -1.3)), run = [...ring.slice(start), ...ring.slice(0, start)].filter((p) => p.s > P / 2 && (p.v < 0 || p.q[0] > far + 0.05));
    return clean([...run.map((p) => p.q), ...bend.reverse(), [y9, LEVEL], [y9, Math.min(run[0].q[1] + 0.4, LEVEL - 0.8)]]);
  }

  function fixedPieces() {
    const [, l, m, r] = rowsAt(0), rows = [], dark = [], ends = [0.3, 0.3], shade = (t) => (y, z) => 0.22 + 0.78 * smooth((z - Math.min(LEVEL, slopeTop(y, t)) + 1.7) / 1.1), t = Math.max(...inner.map((p) => p[1]));
    for (const [poly, [x0, x1]] of [[middlePiece(), m], [sidePiece(), l], [sidePiece(), r]]) { const s = solid(poly, x0, x1, { shade: shade(t), ends }); rows.push(s.skin, s.a, s.b); }
    // the ledge under the two, part of the case [R] U, and behind every seam something dark
    const y9 = NOTCH_Y - 0.1, ledge = solid(clean([[y9, 0.35], [NOTCH_Y + 1.4, 0.35], [NOTCH_Y + 1.4, 1.9], [y9, 1.9]]), -D.notchX - 0.05, D.notchX + 0.05, { shade: (y, z) => (z < 1 ? 0.6 : 0.1), ends: [0.1, 0.1] });
    const q = [atFixed(1, -0.4, -0.25), atFixed(1, P + 0.1, -0.25), atFixed(1, P + 0.1, 0.25), atFixed(1, -0.4, 0.25)], sheet = solid(clean(q), -D.notchX + 0.02, D.notchX - 0.02, { ra: 0, rb: 0 });
    dark.push(sheet.skin, sheet.a, sheet.b);
    return { rows, ledge: [ledge.skin, ledge.a, ledge.b], dark };
  }

  /** The ends of the pins that hold the first links, three on the underside [R] U: beside the fourth is a hallmark, left out (not to be read on a steel one). */
  const PIN = own('PIN', { in: 2.7, back: 2.35, r: 0.48 });
  function pins() {
    const steel = [], dark = [], y = TIP - PIN.back, n = underN(y), x = flankX(y) - PIN.in, z = size.underZ(y);
    for (const [sx, sy] of [[1, 1], [1, -1], [-1, 1]]) {
      const lay = (r0, r1, up) => { const g = new THREE.RingGeometry(r0, r1, 28, 1), b = Math.atan2(n[1], -n[2]); g.rotateX(Math.PI + b).translate(x, y - n[1] * -up, z + n[2] * up);
        if (sx * sy < 0) { const I = g.index.array; for (let i = 0; i < I.length; i += 3) [I[i + 1], I[i + 2]] = [I[i + 2], I[i + 1]]; }
        g.scale(sx, sy, 1); const nn = g.attributes.normal; for (let i = 0; i < nn.count; i++) nn.setXYZ(i, 0, sy * n[1], n[2]); g.setAttribute('color', new THREE.Float32BufferAttribute(new Float32Array(3 * nn.count).fill(0.8), 3)); return g; };
      steel.push(lay(0, PIN.r - 0.07, 0.02)); dark.push(lay(PIN.r - 0.09, PIN.r, 0.022));
    }
    return { steel, dark };
  }

  async function buildCase({ M, F, report }) {
    const warn = (text) => (report.warnings ||= []).push(`case: ${text}`), q = quarter(), bins = { satin: [], polish: [], under: [], rows: [], dark: [] };
    for (const sx of [1, -1]) for (const sy of [1, -1]) { for (const key of ['satin', 'polish', 'under']) bins[key].push(...q[key].map((r) => skin(r, sx, sy))); bins.satin.push(wall(q.side, sx, sy)); }
    const fixed = fixedPieces(), round = (g) => g.clone().rotateZ(Math.PI), pin = pins();
    for (const [key, list] of [['rows', fixed.rows], ['under', fixed.ledge], ['dark', fixed.dark]]) bins[key].push(...list, ...list.map(round));
    bins.under.push(...pin.steel); bins.dark.push(...pin.dark);

    const group = new THREE.Group(), names = { satin: [F.satinAO, 'case, satin top and ends'], polish: [F.polishAO, 'case, polished chamfer and flank'], under: [F.underAO, 'case, brushed underside'], rows: [F.rowsAO, 'case, fixed pieces of the inner rows'], dark: [M.dark, 'case, dark behind the seams'] };
    group.name = 'case';
    let triangles = 0;
    for (const [key, list] of Object.entries(bins)) {
      const m = new THREE.Mesh(merge(list), names[key][0]); m.name = names[key][1]; m.castShadow = m.receiveShadow = true; group.add(m); triangles += m.geometry.index.count / 3;
      for (const k of ['position', 'normal']) if (m.geometry.attributes[k].array.some((v) => !Number.isFinite(v))) warn(`${m.name} has a ${k} that is not a number`);
    }
    // The end must clear the first outer link, at the angle the loop gives it, and nothing may stand up into the bezel.
    const end = [...line, [TIP - 1, line.at(-1)[1] + 1], [line[0][0] - 1, line[0][1]]], gap = polyGap(clean(end), clean(outer.map(([s, t]) => at(1, s, t))));
    if (!(gap > 0.02)) warn(`the end and the first link are ${gap.toFixed(3)} apart`);
    const box = new THREE.Box3().setFromObject(group), across = box.max.x - box.min.x, long = box.max.y - box.min.y;
    if (box.max.z > D.bezelZ0 - 0.02) warn(`it stands up to ${box.max.z.toFixed(2)}, into the bezel`);
    if (Math.abs(across - size.over.across) > 0.06) warn(`it is ${across.toFixed(2)} across, not ${size.over.across}`);
    if (Math.abs(long - size.over.lugToLug) > 0.15) warn(`it is ${long.toFixed(2)} from tip to tip, not ${size.over.lugToLug}`);
    report.case = { across: +across.toFixed(3), tipToTip: +long.toFixed(3), gapToLink: +gap.toFixed(3), triangles };
    return { group };
  }

  return { buildCase, topLine: topZ, endLine: line, chamferAt, NOTCH_Y };
};
