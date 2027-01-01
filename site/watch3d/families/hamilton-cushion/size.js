// A size of Hamilton's American Classic Cushion, as the part files of this folder take it: its measures (D, from the dims.js of its
// watch), the cushion outline that every closed line of the case and dial follows, and the parts made from them. No three.js here, so
// node can load it for checks.
//
// The cushion: four bowed sides that meet in a corner on the diagonals. Each side is one circular arc [R], so a line is given by three
// figures in mm from the middle: how far its sides stand at 3 and 9, at 12 and 6, and how far its corners stand.
//
// Heights: z 0 is where the back plate meets the middle case. Up is towards the eye.

/** over: what the maker states, to hold the measures to: { across, lugToLug, thick, gap }. */
export function sizeOf({ D, over, ...tables }) {
  /**
   * A closed cushion line, counterclockwise from the middle of the 3 o'clock side: [[x, y], ...]. sides = [at 3 and 9, at 12 and 6, corner].
   * n points for each half side. round: the corners' radius (0 leaves them sharp). Lines with the same n and the same kind of corner have
   * the same number of points, so a wall can be drawn between them.
   */
  function cushion([side, top, corner], { n = 24, round = 0, grow = 0 } = {}) {
    const c = (corner + grow * 1.12) / Math.SQRT2, out = [], k = 8;
    for (let q = 0; q < 4; q++) {
      const m = (q % 2 ? top : side) + grow, R = ((m - c) ** 2 + c * c) / (2 * (m - c)), x0 = m - R, full = Math.asin(c / R);
      // a round corner: a circle of radius `round` that touches this side's arc and the diagonal's mirror of it
      let end = full;
      if (round) { let lo = 0, hi = full; for (let i = 0; i < 40; i++) { end = (lo + hi) / 2; const x = x0 + (R - round) * Math.cos(end), y = (R - round) * Math.sin(end); if (y < x) lo = end; else hi = end; } }
      const at = (t, r = R) => { const x = x0 + r * Math.cos(t), y = r * Math.sin(t), a = (q * Math.PI) / 2; return [x * Math.cos(a) - y * Math.sin(a), x * Math.sin(a) + y * Math.cos(a)]; };
      for (let i = 0; i <= 2 * n; i++) out.push(at(-end + (end * i) / n));
      if (!round) { out.pop(); continue; }
      const o = at(end, R - round), a0 = (q * Math.PI) / 2 + end, m1 = ((q + 1) % 2 ? top : side) + grow, R1 = ((m1 - c) ** 2 + c * c) / (2 * (m1 - c));
      let e1 = Math.asin(c / R1); { let lo = 0, hi = e1; for (let i = 0; i < 40; i++) { e1 = (lo + hi) / 2; const x = m1 - R1 + (R1 - round) * Math.cos(e1), y = (R1 - round) * Math.sin(e1); if (y < x) lo = e1; else hi = e1; } }
      const a1 = ((q + 1) * Math.PI) / 2 - e1;
      for (let i = 1; i < k; i++) { const a = a0 + ((a1 - a0) * i) / k; out.push([o[0] + round * Math.cos(a), o[1] + round * Math.sin(a)]); }
    }
    return out.slice(n).concat(out.slice(0, n));
  }

  /** How far a cushion line stands from the middle in the direction a (radians from 3 o'clock). */
  function reach([side, top, corner], a) {
    const q = Math.round(a / (Math.PI / 2)), m = Math.abs(q) % 2 ? top : side, t = a - (q * Math.PI) / 2, c = corner / Math.SQRT2;
    const R = ((m - c) ** 2 + c * c) / (2 * (m - c)), x0 = m - R, b = x0 * Math.cos(t);
    return b + Math.sqrt(b * b + R * R - x0 * x0);
  }

  /** The crystal's outer and inner face at a distance r from the middle. */
  const domeTop = (r) => D.glassTop - (D.domeR - Math.sqrt(D.domeR ** 2 - r * r));
  const domeUnder = (r) => D.glassTop - D.glassThick - (D.domeR - Math.sqrt(D.domeR ** 2 - r * r));

  /** The seen outline of the watch from the front, lugs and crown included, for the flat picture. */
  function outline() {
    const line = cushion(D.middle, { n: 24, round: D.middleRound }), lug = D.lug, out = [];
    const tip = [[lug.base, lug.baseY], [lug.tipOut + 0.25, D.lugTip - 2.2], [lug.tipOut, D.lugTip - 0.6], [lug.tipOut - 0.35, D.lugTip], [-lug.tipOut + 0.35, D.lugTip], [-lug.tipOut, D.lugTip - 0.6], [-lug.tipOut - 0.25, D.lugTip - 2.2], [-lug.base, lug.baseY]];
    const edge = D.crownX1, crown = [[D.middle[0], -D.crownR], [edge, -D.crownR], [edge, D.crownR], [D.middle[0], D.crownR]];
    out.push(...crown);
    for (const [x, y] of line) {
      if (x > 0 && Math.abs(y) < D.crownR + 0.1) continue;
      if (Math.abs(x) < lug.base && Math.abs(y) > lug.baseY) { if (y > 0 && !out.top) { out.push(...tip); out.top = true; } if (y < 0 && !out.low) { out.push(...tip.map(([a, b]) => [-a, -b])); out.low = true; } continue; }
      out.push([x, y]);
    }
    return out.map(([x, y]) => [x, y]);
  }

  /** Checks of the outlines and of the height stack. A list of failures, empty when all hold. */
  function checkDims() {
    const bad = [], need = (ok, text) => { if (!ok) bad.push(text); };
    const inside = (a, b, name) => need(a.every((v, i) => v < b[i] - 0.03), `${name} is not inside the line round it`);
    need(Math.abs(D.middle[0] * 2 - over.across) < 0.3, `the case is ${(D.middle[0] * 2).toFixed(2)} across, not ${over.across}`);
    need(Math.abs(D.lugTip * 2 - over.lugToLug) < 0.05, `lug to lug is ${(D.lugTip * 2).toFixed(2)}, not ${over.lugToLug}`);
    need(Math.abs(D.lug.inner * 2 - over.gap) < 0.25, `the lugs stand ${(D.lug.inner * 2).toFixed(2)} apart, not ${over.gap}`);
    const thick = D.glassTop - D.backZ;
    need(Math.abs(thick - over.thick) < 0.005, `the watch is ${thick.toFixed(3)} thick, not ${over.thick}`);
    const stack = [D.glassThick, D.glassTop - D.glassThick - D.dialZ, D.dialThick, D.movementThick, D.dialZ - D.dialThick - D.movementThick - (D.backZ + D.backGlass), D.backGlass];
    need(stack.every((v) => v > 0) && Math.abs(stack.reduce((s, v) => s + v, 0) - over.thick) < 0.005, `the stack ${stack.map((v) => v.toFixed(2)).join(' + ')} does not add up`);
    const lines = ['middle', 'line', 'slopeOut', 'slopeIn', 'glass', 'dialOpen', 'trackOut', 'trackIn'];
    for (let i = 1; i < lines.length; i++) inside(D[lines[i]], D[lines[i - 1]], lines[i]);
    need(0 < D.middleTop && D.middleTop < D.slopeZ && D.slopeZ < D.ringZ && D.ringZ < domeTop(D.glass[2]) + 0.35, 'the levels of the case are out of order');
    need(domeTop(D.glass[2]) > D.ringZ - 0.02, `the crystal's corner is ${(D.ringZ - domeTop(D.glass[2])).toFixed(2)} below the ring`);
    need(D.dialZ + 0.15 < D.hourZ && D.hourZ + D.handThick + 0.1 <= D.minuteZ + 1e-9, 'the hour hand has no air');
    need(D.pinZ <= domeUnder(0) - 0.2, 'the middle of the hands touches the crystal');
    need(D.minuteZ + D.handThick + 0.15 < domeUnder(D.minuteLen), 'the minute hand touches the crystal at its tip');
    need(D.secondsZ + D.handThick + 0.1 < D.hourZ, 'the small seconds hand touches the hour hand');
    need(D.windowR < 11.6 && D.backPlate[0] < D.middle[0], 'the back window or plate is too large');
    need(D.dialZ - D.dialThick - D.movementThick > D.backZ + D.backGlass + 0.3, 'the movement touches the back glass');
    need(D.crownZ + D.crownR < D.ringZ && D.crownZ - D.crownR > D.backZ + 0.02, 'the crown stands over the case or under the back');
    const line = cushion(D.middle); let area = 0; for (let i = 0; i < line.length; i++) { const [x, y] = line[i], [u, v] = line[(i + 1) % line.length]; area += (x * v - u * y) / 2; }
    need(area > 0, 'the outline runs the wrong way round');
    for (const a of [0, 0.5, 1, 2, 4]) { const r = reach(D.line, a), x = r * Math.cos(a), y = r * Math.sin(a), near = Math.min(...cushion(D.line, { n: 200 }).map((p) => Math.hypot(p[0] - x, p[1] - y))); need(near < 0.08, `reach() leaves the line at ${a}`); }
    return bad;
  }

  /** A measured figure of a part file: the size's own where its watch gives one (tables[part][name]), else the one in the part file. */
  function own(part, name, value) {
    const given = tables[part]?.[name];
    if (given === undefined) return value;
    return value && typeof value === 'object' && !Array.isArray(value) ? { ...value, ...given } : given;
  }

  const made = new Map();
  const part = (make) => { if (!made.has(make)) made.set(make, make(size)); return made.get(make); };
  const size = { D, over, own, part, cushion, reach, domeTop, domeUnder, outline, checkDims };
  return size;
}
