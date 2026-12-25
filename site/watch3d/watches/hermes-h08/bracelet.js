// The titanium bracelet: an end piece at each lug, six full links and a short one a side, and the pieces that join them, on the loop band.js
// solves. The clasp link and the folding clasp are clasp.js. No canvas: tools/watch3d-loopcheck.mjs runs it in node without materials.
//
// Read off 049427WW00_side_105, _back_106 and 408200WW00_back_wm_106: the piece between the last full link and the short one is satin and
// ends in a hollow round the next piece; that one, beside the clasp link, is polished like all the others.
import * as THREE from '../../vendor/three.module.js';
import { reportLoop } from '../../kit/loop.js';
import { D, curve, lugTopZ } from './dims.js';
import { BAND, checkBracelet, solveBand, frameOf } from './band.js';
import { HALF, NOTCH, LINK, mesher, plate, notched, block, pillow, dark, screw, barrel, bow, under, through, link, shade, frame, plain } from './bracelet-shapes.js';

// The loop check changes BRACELET.segments to prove that it can fail; the band calls the same figure `links`.
export const BRACELET = { ...BAND, segments: BAND.links };

const PILLOW = { up: 1.62, end: 0.6, dome: 0.16, edge: 0.28, curl: 1.2 };   // [R] crest and ends over the pins' line; [E] the fall across, the soft edge
const FIRST = { short: 0.35, end: 0.4 };    // NOT IN DIMS: [R] the first piece stops 1.35 short of the end piece's inner edge (049427WW00_front_104), so its case end is shorter and lower
const SCREWS = { 0: -1, 3: 1, 4: 1, 5: 1, 6: 1 };   // [R] the links with a screw on the 12 o'clock half, crown side, and at which end: 1 towards the clasp. None on the 6 o'clock half
const GAP = 0.1;                            // [R] the dark line between the end piece and the case

/** A polished piece at seam j, in its own frame. */
function polished(K, j) {
  const h = BAND.piece / 2, t0 = -h + (j ? 0 : FIRST.short), e0 = j ? PILLOW.end : FIRST.end;
  plate(K, {
    ...pillow({ t0, t1: h, edge: PILLOW.edge }), q: 4, topMat: 'polished', sideMat: 'polished', botMat: 'satin',
    top: bow(PILLOW.up, 0, t0, e0, h, PILLOW.end), bot: under(BAND.down, t0, PILLOW.curl, h, PILLOW.curl),
    dome: (x) => { const k = x / (BAND.pieceW / 2); return [-PILLOW.dome * k * k, -2 * PILLOW.dome * k / (BAND.pieceW / 2)]; },
    side: (kind, low, r, s) => 1 - (low ? 0.6 : 0.12) * s,
  });
}

/** The end piece, in the half's own plane: its top is the lug's line, and runs on to the first seam. */
const [Y0, Z0] = BAND.start, c0 = Math.cos(BAND.heading0), s0 = Math.sin(BAND.heading0), seam0 = (l, h) => [Y0 + l * c0 - h * s0, Z0 + l * s0 + h * c0];
const END = (() => {
  const y0 = D.endY + GAP, floor = 1.35, len = 5.4, lug = (t, y) => [t, y, lugTopZ(y) - 0.03];
  return {
    len, floor, half: D.lugIn - 0.04,
    top: through([lug(0, y0), lug(0.65, y0 + 0.65), lug(floor, 20.45), lug(2.3, 21.25), lug(3.3, 22), lug(4.1, 22.55), [len, ...seam0(-BAND.seam / 2, LINK.end)]], curve, 1),
    bot: through([[0, y0, 0.35], [floor, 19.65, 0.38], [2.6, 20.9, 0.6], [3.7, 21.9, 1.05], [4.7, 22.8, 1.55], [len, ...seam0(-BAND.seam / 2, 0)]], curve, -1),
  };
})();
function endPiece(K) {
  plate(K, { ...notched({ half: END.half, t0: 0, t1: END.len, r0: 0, r1: 0, n1: END.floor }), top: END.top, bot: END.bot, side: shade });
  // the bar behind it, seen beside the case back, cut short at its corners (049427WW00_back_106, 408200WW00_back_wm_106)
  const y0 = D.endY + GAP, y1 = 21.5;
  plate(K, { ...block({ x0: -8.9, x1: 8.9, t0: y0, t1: y1 }), top: (t) => [t, 1.0, 0, 1], bot: (t) => [t, -0.35, 0, -1], side: shade });
  for (const s of [-1, 1]) {      // in each corner the spring bar's end, going into the lug (its bore is at y 20.9, z 0.6 in case.js), and the dark over it
    barrel(K, 'polished', 0.42, s > 0 ? 8.7 : -10.7, s > 0 ? 10.7 : -8.7, 20.9, 0.6);
    dark(K, [s > 0 ? 8.8 : -10.3, s > 0 ? 10.3 : -8.8, y0 + 0.1, 21.4, 1.1, 1.3]);
  }
}

/** Polygons (closed, of [y, z]) that touch or cross: the least distance, 0 when they cross. */
function apart(P, Q) {
  let m = Infinity;
  const seg = (p, a, b) => { const vx = b[0] - a[0], vy = b[1] - a[1], k = Math.max(0, Math.min(1, ((p[0] - a[0]) * vx + (p[1] - a[1]) * vy) / (vx * vx + vy * vy || 1))); return Math.hypot(p[0] - a[0] - k * vx, p[1] - a[1] - k * vy); };
  const inside = (p, B) => { let c = false; for (let i = 0, j = B.length - 1; i < B.length; j = i++) if ((B[i][1] > p[1]) !== (B[j][1] > p[1]) && p[0] < (B[j][0] - B[i][0]) * (p[1] - B[i][1]) / (B[j][1] - B[i][1]) + B[i][0]) c = !c; return c; };
  for (const [A, B] of [[P, Q], [Q, P]]) for (const p of A) { if (inside(p, B)) return 0; for (let i = 0; i < B.length; i++) m = Math.min(m, seg(p, B[i], B[(i + 1) % B.length])); }
  return m;
}
/** A link's side outline on the loop. */
export function outline(l, { up, down, end, curl } = LINK) {
  const e = l.len / 2 - BAND.seam / 2, at = frameOf(l), a = bow(up, 0, -e, end, e, end), b = under(down, -e, curl, e, curl), n = 60;
  const ts = Array.from({ length: n + 1 }, (_, i) => -e * Math.cos(Math.PI * i / n));
  return [...ts.map((t) => at(...b(t).slice(0, 2))), ...ts.reverse().map((t) => at(...a(t).slice(0, 2)))];
}

export function buildBracelet({ F, report }) {
  const over = BRACELET.segments === BAND.links ? {} : { links: BRACELET.segments };
  const group = new THREE.Group(), { failures, solved, summary } = checkBracelet(over);
  const sides = solved.links.slice(0, -1).map((l) => outline(l));
  sides.forEach((P, k) => { if (k) { const d = apart(sides[k - 1], P); if (d < 0.05) failures.push(`the flanks of links ${k} and ${k + 1} are ${d.toFixed(2)} apart`); } });
  report.bracelet = summary; reportLoop(report, 'bracelet', failures);

  const K = mesher(), n = solved.links.length - 1;              // links a side without the clasp link
  for (const side of [0, 1]) {
    K.set(plain(side)); endPiece(K);
    solved.links.slice(0, -1).forEach((l, k) => {
      K.set(frame(l, side));
      if (l.kind === 'link') link(K, l.len);
      else {                                                    // the short link: two blocks, the satin piece lies between them
        const e = l.len / 2 - BAND.seam / 2, { up, down, end, curl } = LINK;
        for (const s of [-1, 1]) plate(K, { ...block({ x0: s > 0 ? NOTCH : -HALF, x1: s > 0 ? HALF : -NOTCH, t0: -e, t1: e, r0: curl, r1: curl }), top: bow(up, 0, -e, end, e, end), bot: under(down, -e, curl, e, curl), side: shade });
      }
      if (!side && SCREWS[k]) screw(K, 1, SCREWS[k] * (l.len / 2 - BAND.pinOff));
    });
    solved.pieces.forEach((p, j) => {
      K.set(frame(p, side));
      if (j === n - 1) {                                        // the satin piece, hollowed round the last one
        const t0 = -BAND.piece / 2, floor = BAND.short - BAND.notch;
        plate(K, { ...pillow({ t0, t1: floor, edge: 0.14, floor }), top: bow(1.62, 0.9, t0, 1.05, 6.2, 1.1), bot: under(BAND.down, t0, PILLOW.curl, floor + 2.2, 0), side: shade });
      } else polished(K, j);
      // [E] what keeps daylight out: a dark bar in every seam, a dark sheet under the piece and its gaps
      const h = j ? 0.2 : -0.2;
      dark(K, [-HALF + 0.15, HALF - 0.15, -0.95, 0.95, -0.9, 0.55]);
      dark(K, [-NOTCH - 0.6, NOTCH + 0.6, j ? -5 : -4.35, 5, h - 0.1, h + 0.1]);
    });
  }
  for (const m of K.meshes(F, 'bracelet')) group.add(m);
  return { group };
}
