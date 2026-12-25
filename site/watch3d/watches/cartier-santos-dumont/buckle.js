// The Santos-Dumont's pin buckle: a polished frame like a C, coming to a point in the middle of its front, its two arms high in the middle and curling
// out a little at the bar, and a narrow tongue. Heights are off the strap's base line (families/santos/strapline.js); v is measured from the bar.
// [R] WSSA0046-05, -06 and WSSA0085-02 to -04. No picture shows lettering on it: left plain.
import { groupOf, freeing } from '../../families/santos/case.js';
import { ring } from '../../families/santos/solid.js';
import { works, rounded, dome } from '../../families/santos/plates.js';
import { through, curve } from '../../families/santos/size.js';
import makeLine from '../../families/santos/strapline.js';

const smooth = (t) => { const c = Math.max(0, Math.min(1, t)); return c * c * (3 - 2 * c); };

export default function (size) {
  const { S } = size.part(makeLine), o = S.o, bar = o.at, IN = S.width(bar) / 2 + 0.12;
  // [R] seen from outside: half the frame's outer line from the point to the end of an arm, and its inner line from the middle
  const OUT = [[0, 13.2], [0.5, 12.75], [1.3, 12.1], [2.5, 11.35], [4, 10.5], [5.4, 9.6], [6.7, 8.5], [7.7, 7.1], [8.3, 5.9], [8.55, 4.6], [8.5, 3.2], [8.25, 1.9], [8.08, 0.9], [8.12, 0.1], [8.35, -0.6], [8.45, -1.1]], END = -1.5;
  const INNER = [[0, 8.35], [2, 8.25], [3.7, 7.95], [5.2, 7.35], [6.4, 6.6], [IN, 5.7]];
  const crest = through([[-1.5, 1.95], [-0.7, 1.95], [0.4, 1.75], [1.5, 1.95], [3.5, 2.75], [5.6, 3.35], [7.2, 3.25], [9, 2.85], [11, 2.35], [13.2, 1.9]]);      // [R] the arms' outer edge seen from the side
  const foot = through([[-1.5, -1.45], [0.4, -1.45], [2, -1], [4, -0.3], [6, 0], [7.5, 0.35], [9, 1]]);                                                                // [R] and their inner edge
  const strap = (u) => S.lift(2 * S.half - u) + S.faces(2 * S.half - u).top;

  function buildBuckle({ M, metals, model, report }) {
    const metal = metals.buckle(model.metal), W = works(S.base, ['polished', 'dark']);
    const line = (table, s) => curve(table, 5).map(([x, v]) => [s * x, bar + v]), out = line(OUT, 1), end = [[8.2, bar + END], [IN + 0.15, bar + END], [IN, bar + END + 0.3]];
    const outline = [...out, ...end, ...line(INNER.slice(1), 1).reverse(), [0, bar + 8.35], ...line(INNER.slice(1), -1), ...end.map(([x, u]) => [-x, u]).reverse(), ...line(OUT.slice(1), -1).reverse()];
    // the frame is one piece: between the arms it stays outside the strap, beside it the arms reach down
    const top = (u) => crest(u - bar), low = (u, x) => { const a = foot(u - bar), f = strap(u) + 0.1, t = smooth((Math.abs(x) - IN + 0.05) / 0.1); return Math.min(top(u) - 0.75, f + (a - f) * t * (1 - smooth((u - bar - 7) / 2.2))); };
    W.slab({ outline, top, low, skins: ['polished', 'polished', 'polished'], e: 0.42, round: 5, step: 0.6 });
    for (const s of [1, -1]) {
      const K = W.knobAt(s * 8.16, bar + 0.2, 0.1); ring(W.B.dark, K, 0, 0.32, 0.46, 0.02); W.rod('polished', bar + 0.2, 0.1, [dome(8.1, 0.32, 0.14).map(([x, r]) => [s * x, r])]);
      W.rod('polished', bar, 0, [[[s * 0.6, 0.55], [s * (IN + 0.1), 0.55]]]);
    }
    // the tongue: round the bar, up through a hole of the half at 6, over the frame's front
    const hole = S.long.holes[o.inUse]; let u = bar + 3; while (u < bar + 9 && S.long.lengthAt(2 * S.half - u) > hole) u += 0.02;
    if (Math.abs(u - bar - 6) > 1.2) report?.warnings?.push(`buckle: the hole for the tongue lies ${(u - bar).toFixed(1)} from the bar`);
    const lie = u - bar, mid = S.lift(2 * S.half - u), way = through([[1, 0.55], [2.4, 0.42], [lie - 1.3, 0.05], [lie - 0.2, mid - 0.3], [lie + 0.45, mid + 1.35], [7.55, crest(7.55) + 0.12], [8.35, crest(8.35) + 0.34], [9.3, crest(9.3) + 0.27], [9.75, crest(9.75) + 0.1]].sort((a, b) => a[0] - b[0]));
    // the hole that comes to lie over the bar shows the dark between the two halves, not the tongue's ring
    for (const p of S.long.holes) { let v = bar - 2; while (v < bar + 2 && S.long.lengthAt(2 * S.half - v) > p) v += 0.02; if (Math.abs(v - bar) < 1.9) { const w = 2 * S.half - v, z = S.lift(w) - S.faces(w).under; W.slab({ outline: Array.from({ length: 20 }, (_, i) => [0.85 * Math.cos(i * Math.PI / 10), v + 0.85 * Math.sin(i * Math.PI / 10)]), top: () => z + 0.12, low: () => z - 0.1, skins: ['dark', 'dark', 'dark'], e: 0.02 }); } }
    const loop = Array.from({ length: 15 }, (_, i) => { const a = (90 - 300 * (1 - i / 14)) * Math.PI / 180; return [bar + 0.78 * Math.cos(a), 0.78 * Math.sin(a)]; });
    W.ribbon('polished', [...loop, ...Array.from({ length: 60 }, (_, i) => { const v = 0.5 + (9.75 - 0.5) * (i + 1) / 60; return [bar + v, v < 1 ? 0.66 : way(v)]; })], { half: 0.56, thick: 0.44 });
    return freeing(groupOf('buckle', ...W.meshes('buckle', { polished: metal.polishedAO, dark: M.dark })), []);
  }
  return { buildBuckle };
}
