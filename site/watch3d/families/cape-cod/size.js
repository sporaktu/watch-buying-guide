// A size of the Cape Cod, as the part files of this folder take it: its measurements (D and strap, from the dims.js of its watch), the
// curves of the case that follow from them, and the parts made from them.
//
// What is one for all sizes is written in the part files: how a part is made and its finish. What differs is in D, or in a table of the
// size's own named after the part file (case, dial, buckle ...), which size.own() looks up. A part file's default export is a function
// of the size; size.part() calls it once for each size, so two sizes can stand side by side. No three.js here: node loads this.
//
// Axes: mm, +Z out of the dial, +Y to 12, +X to 3, z 0 the underside of the back plate.
import { solveBand } from './band.js';
import { solveChain } from './chain.js';

/** A table of [y, value] pairs read as a smooth curve of |y| (monotone cubic, so it never swings past its own points). */
export function curve(table) {
  const n = table.length, d = [], m = [];
  for (let i = 0; i < n - 1; i++) d.push((table[i + 1][1] - table[i][1]) / (table[i + 1][0] - table[i][0]));
  m[0] = 0; m[n - 1] = d[n - 2];
  for (let i = 1; i < n - 1; i++) m[i] = d[i - 1] * d[i] <= 0 ? 0 : 2 * d[i - 1] * d[i] / (d[i - 1] + d[i]);
  return (y) => {
    const a = Math.min(table[n - 1][0], Math.max(table[0][0], Math.abs(y)));
    let i = 0; while (i < n - 2 && table[i + 1][0] < a) i++;
    const h = table[i + 1][0] - table[i][0], t = (a - table[i][0]) / h, u = 1 - t;
    return (1 + 2 * t) * u * u * table[i][1] + t * u * u * h * m[i] + t * t * (3 - 2 * t) * table[i + 1][1] - t * t * u * h * m[i + 1];
  };
}

/** The automatics are the versions whose back shows the movement: the two dials with a date at 6. */
export const automatic = (m) => m.dial === 'waffle' || m.dial === 'anthracite';

/** over: what the maker publishes and checkDims() holds the measures to: { across }.
 *  deep: { <dial>: { D, strap, ... } } what the versions with that dial have otherwise: the automatics need a deeper case than the quartz
 *  watch. A part file never sees the difference: its functions are made for each, and the version asked for picks. */
export function sizeOf({ deep = {}, ...given }) {
  const { D, strap, over, ...tables } = given;
  const railTop = curve(D.railTop), railUnder = curve(D.railUnder);
  /** The rail's outer edge seen from the front, as a positive x at y: straight, then round to the tip. */
  const railX = curve([[0, D.half], [D.railBendY, D.half], ...D.lug.map(([x, y]) => [y, x])]);
  /** The polished face of the body between the rails, on the 12-6 line: a low arch, then over the end. The crystal follows the arch. */
  const faceZ = (y) => {
    const a = Math.abs(y), z = D.faceZ - a * a / (2 * D.faceR);
    if (a <= D.faceEndY) return z;
    const t = Math.min(1, (a - D.faceEndY) / (D.bodyY - D.faceEndY));     // a quarter of an ellipse, down to the end wall
    return z - D.endDrop * (1 - Math.sqrt(1 - t * t));
  };
  /** Top and underside of the crystal over the point y. */
  const glassTop = (y) => D.glassZ - y * y / (2 * D.faceR), glassUnder = (y) => glassTop(y) - D.glassThick;

  function checkDims() {
    const bad = [];
    const need = (ok, text) => { if (!ok) bad.push(text); };
    need(Math.abs(D.half * 2 - over.across) < 0.05, `the case is ${(D.half * 2).toFixed(2)} across, not ${over.across}`);
    need(Math.abs(D.bodyY * 2 - over.across) < 0.6, `the body is ${(D.bodyY * 2).toFixed(2)} from 12 to 6: it should be square, ${over.across}`);
    need(D.creaseX < D.half - 0.5 && D.openHalfX < D.creaseX - 0.3 && D.dialHalfX <= D.openHalfX, 'rail, crease, opening and dial are out of order from side to side');
    need(D.openHalfY < D.faceEndY && D.faceEndY < D.bodyY && D.dialHalfY <= D.openHalfY, 'opening, face and end are out of order from 12 to 6');
    need(D.gapX + D.gapChamfer < D.creaseX, 'the gap between the lugs runs into the rails');
    need(strap.half0 < D.gapX, `the strap (${(strap.half0 * 2).toFixed(1)}) does not go between the lugs (${(D.gapX * 2).toFixed(1)})`);
    need(strap.barY - strap.thick0 > D.bodyY + 0.1, 'the strap runs into the end of the body');
    need(D.stubY > D.bodyY + 1 && D.stubHalf < D.gapX / 2, 'the stub is out of place');
    for (let y = 0; y <= D.lug[D.lug.length - 1][1]; y += 0.25) if (railTop(y) - railUnder(y) < 0.4 && y < D.lug[0][1]) { bad.push(`the rail is thin at y ${y}`); break; }
    if (!D.flush) for (let y = 0; y <= D.openHalfY; y += 0.5) if (railTop(y) < faceZ(y) + 0.05) { bad.push(`the rail does not stand above the face at y ${y}`); break; }
    need(glassTop(0) > faceZ(0) - 0.3 && (D.flush ? glassUnder(0) < railTop(0) : glassTop(0) < railTop(0)), 'the crystal is not in its place in the case');
    need(D.dialZ < D.hourZ - 0.15 && D.hourZ < D.minuteZ - 0.15 && D.minuteZ < D.capZ - 0.1, 'dial and hands are out of order');
    if (D.secondsZ) need(D.minuteZ < D.secondsZ - 0.15 && D.secondsZ < D.capZ - 0.05, 'the seconds hand is out of order');
    need(glassUnder(0) - D.capZ >= 0.2, `under 0.2 mm between the hands and the crystal (${(glassUnder(0) - D.capZ).toFixed(2)})`);
    need(glassUnder(D.minuteLen) - D.minuteZ >= 0.2, 'the minute hand touches the crystal at its tip');
    if (D.secondsZ) need(glassUnder(D.secondsLen) - D.secondsZ - 0.1 >= 0.2, `the seconds hand is ${(glassUnder(D.secondsLen) - D.secondsZ - 0.1).toFixed(2)} from the crystal at its tip`);
    need(D.minuteLen < Math.min(D.dialHalfX, D.dialHalfY) && D.hourLen < D.minuteLen, 'a hand is longer than it may be');
    need(D.plateHalfX < D.half && D.plateHalfY <= D.bodyY + 0.1 && D.screwX < D.plateHalfX - 0.5 && D.screwY < D.plateHalfY - 0.5, 'the back plate or its screws are out of place');
    need(D.medalR < Math.min(D.screwX, D.screwY), 'the medallion runs into the screws');
    need(D.crownX0 > D.half - 0.6 && D.crownX1 > D.crownX0 + 1 && D.crownZ - D.crownR > 0, 'the crown is out of place');
    for (const tour of ['single', 'double']) if (strap[tour]) for (const f of size.band(tour).failures) bad.push(`${tour} tour: ${f}`);
    if (tables.links) for (const f of size.chain().failures) bad.push(`bracelet: ${f}`);
    for (const [dial, other] of Object.entries(others)) for (const f of other.checkDims()) bad.push(`${dial}: ${f}`);
    return bad;
  }

  /** A measured figure or table of a part file: the size's own where its watch gives one (tables[part][name]), else the one in the part file. */
  function own(part, name, value) {
    const given = tables[part]?.[name];
    if (given === undefined) return value;
    return typeof value === 'object' && !Array.isArray(value) ? { ...value, ...given } : given;
  }

  const made = new Map(), bands = {};
  /** The part file made for this size: make is its default export. */
  const part = (make) => {
    if (made.has(make)) return made.get(make);
    const mine = make(size), theirs = Object.fromEntries(Object.entries(others).map(([dial, other]) => [dial, other.part(make)]));
    const all = Object.fromEntries(Object.entries(mine).map(([name, f]) =>
      [name, typeof f === 'function' ? (kit, ...rest) => (theirs[kit?.model?.dial] || mine)[name](kit, ...rest) : f]));
    made.set(make, all);
    return all;
  };
  /** The strap's path (band.js), once or twice round. */
  const band = (tour) => (bands[tour] ??= solveBand(strap, tour));
  /** The bracelet's way (chain.js), for a size that has one. */
  let links; const chain = () => (links ??= solveChain(size, tables.links.CHAIN));
  const others = Object.fromEntries(Object.entries(deep).map(([dial, own]) =>
    [dial, sizeOf({ ...tables, over, ...own, D: { ...D, ...own.D }, strap: { ...strap, ...own.strap } })]));
  const size = { D, strap, over, own, railTop, railUnder, railX, faceZ, glassTop, glassUnder, band, chain, checkDims, part };
  /** The size as a version has it. */
  size.of = (m) => others[m.dial] || size;
  return size;
}
