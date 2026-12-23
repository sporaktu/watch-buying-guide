// The folding Oysterlock of the Explorer II: the shared clasp (site/watch3d/kit/oysterlock.js, which says what is where) in this
// watch's finishes. Its figures were read off photographs of this watch and stand there as OYSTERLOCK.
import { oysterlock } from '../../kit/oysterlock.js';
import * as band from './band.js';
import { coronetShapes } from './coronet.js';
import { grey, makeRoom } from './finish.js';

const clamp01 = (t) => Math.min(1, Math.max(0, t));
const smooth = (a, b, v) => { const t = clamp01((v - a) / (b - a)); return t * t * (3 - 2 * t); };

/**
 * A STATED TRICK, as on the crown: the coronet mirrors a small room of its own. Pale straight out (-z) and as far
 * as 55 degrees off that, so its flat top stays the lightest thing on the catch as the watch turns; then a dark ring; and round the sides bright toward 12 and 9 and dark toward 6 and 3, which draws its edges.
 */
function coronetLight(x, y, z) {
  const off = Math.acos(clamp01(-z)) * 180 / Math.PI, side = 0.3 + 0.75 * smooth(-0.35, 0.5, 0.75 * y - 0.55 * x);
  const v = 0.92 - 0.12 * smooth(20, 55, off) - 0.55 * smooth(58, 66, off);
  return v + (side - v) * smooth(76, 88, off);
}

/** The middles of the coronet's five balls, from right to left, out of coronet.js: it gives 25 points of base, then a ball (n + 1) and a valley (6) in turn. */
function ballsAt(h, w, cy) {
  const n = 20, drawn = coronetShapes(h, 0, cy, { w, nBall: n }).body;
  return [0, 1, 2, 3, 4].map((k) => {
    const i = 25 + k * (n + 7), a = drawn[i], b = drawn[i + n / 2], c = drawn[i + n];
    const m = [(a[0] + c[0]) / 2 - b[0], (a[1] + c[1]) / 2 - b[1]], t = ((a[0] - b[0]) ** 2 + (a[1] - b[1]) ** 2) / (2 * (m[0] ** 2 + m[1] ** 2));
    return [b[0] + m[0] * t, b[1] + m[1] * t];
  });
}

const clasp = oysterlock({ band, ballsAt });
export const { CLASP } = clasp;

export async function buildClasp({ M, F, renderer, report }) {
  // In node there is no renderer and no room: the checks then run on the shapes alone.
  const room = renderer && makeRoom(renderer, coronetLight), emblem = room && grey(M.polishedAO.clone(), 0.5);
  if (room) Object.assign(emblem, { name: 'clasp coronet', envMap: room.texture, envMapIntensity: 1, roughness: 0.05 }).color.set(0xe8e9ea);

  // The blade against the wrist: pale, neutral, lengthwise-brushed steel, as photographed through the loop.
  const sheet = M.satin && grey(M.satin.clone(), 0.2, true);
  if (sheet) Object.assign(sheet, { name: 'clasp blades', envMapIntensity: 1.15 });
  // Polished steel as on the links' sides, without the lamps' cream and blue.
  const mirror = F.sideAO && grey(F.sideAO.clone(), 0.4);

  return clasp.buildClasp({
    report,
    parts: (g) => [
      ['clasp cover and catch', M.brushedAO, g.brushed, true], ['clasp cover and catch, edges', mirror, g.edges, true], ['clasp coronet and fine edges', emblem, [g.coronet, g.gleam]],
      ['clasp inside', F.coverInside, g.inside], ['clasp knuckles', M.brushedAO, g.knuckles], ['clasp knuckles, sides', M.polishedAO, g.sides],
      ['clasp blades', sheet, g.satin], ['clasp blades, edges and hinges', mirror, g.polished], ['clasp dark', M.gasket, g.dark],
    ],
    dispose: () => { for (const x of [room, emblem, sheet, mirror]) if (x) x.dispose(); },
  });
}
