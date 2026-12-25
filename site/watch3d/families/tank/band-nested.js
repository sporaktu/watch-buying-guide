// The Tank Française's bracelet as numbers: links whose round end lies in the hollow end of the next one, from the case to a flat joint in the
// middle of the wrist. Pure maths (no three.js), so node loads and checks it. The plane and the angles are the ones of band.js.
import { DEG } from './band.js';

/**
 * spec: { pitch (pin to pin of a whole link), start [y, z] (the first pin, in the case's end piece), headings (degrees, of every link from the
 * case to the middle, read off the maker's side picture), short (pin to pin of the last link but one, where it is a short one), last (from
 * the last pin to the flat joint) }. One small smooth correction turns the headings until the two halves meet at y = 0; `off` says by how
 * many degrees at most, and that is checked, so a wrong length or a wrong count cannot hide in it.
 */
export function solveNested(D, spec) {
  const n = spec.headings.length, failures = [], need = (ok, text) => { if (!ok) failures.push(text); };
  const length = (i) => (i === n - 1 ? spec.last : i === n - 2 && spec.short ? spec.short : spec.pitch);
  const run = (k) => {
    const th = spec.headings.map((d, i) => (d + k * Math.sin(Math.PI * (i + 0.5) / n)) * DEG), pins = [spec.start.slice()];
    for (let i = 0; i < n; i++) { const a = pins[i], l = length(i); pins.push([a[0] + l * Math.cos(th[i]), a[1] + l * Math.sin(th[i])]); }
    return { th, pins };
  };
  const miss = (k) => run(k).pins[n][0];
  let lo = -15, hi = 15; need(miss(lo) * miss(hi) < 0, `the bracelet cannot close: ${miss(lo).toFixed(1)} to ${miss(hi).toFixed(1)}`);
  for (let i = 0; i < 60; i++) { const m = (lo + hi) / 2; if (miss(m) * miss(lo) <= 0) hi = m; else lo = m; }
  const off = (lo + hi) / 2, { th, pins } = run(off);
  need(Math.abs(off) <= 4, `the links had to be turned ${off.toFixed(1)} degrees from the picture to close`);
  need(Math.abs(pins[n][0]) < 1e-6, 'the two halves do not meet in the middle');
  for (let i = 1; i < n; i++) { const t = (th[i] - th[i - 1]) / DEG; need(t < 1 && t > -28, `pin ${i} turns ${t.toFixed(1)} degrees`); }

  /** Each link's own frame: P the middle between its pins, the unit T from 12 round to 6, N out from the wrist, all (y, z); `out` is 1 where T points to the clasp. */
  const links = [];
  for (let i = 0; i < n; i++) {
    const a = pins[i], b = pins[i + 1], c = Math.cos(th[i]), s = Math.sin(th[i]);
    links.push({ side: 12, i, len: length(i), kind: i === n - 1 ? 'last' : i === n - 2 && spec.short ? 'short' : 'whole', P: [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2], T: [c, s], N: [-s, c], th: th[i], out: 1 });
  }
  const other = links.map((f) => ({ ...f, side: 6, P: [-f.P[0], f.P[1]], T: [f.T[0], -f.T[1]], N: [-f.N[0], f.N[1]], th: -2 * Math.PI - f.th, out: -1 })).reverse();
  const summary = { off: +off.toFixed(2), links: 2 * n, widest: +(2 * Math.max(...pins.map((p) => p[0]))).toFixed(1), bottomZ: +pins[n][1].toFixed(1) };
  return { spec, n, pins, links: [...links, ...other], failures, summary };
}
