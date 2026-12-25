// A size of the Heure H, as the part files of this folder take it: its measurements (D, from the dims.js of its watch), the outline
// of the H that follows from them, and the parts made from them. Same idea as the Tudor Royal's size.js. No three.js here: node loads it.
//
// The H seen from the front is a square body with a foot at each corner. A foot has an upright end, a hollow curve out to it from the
// body's flank, and another on the inside down to the bar over the glass. The strap runs in the gap between two feet.

/** over: what the maker's names and the pictures hold the measures to: { body, feet, tall }. */
export function sizeOf({ D, over, ...tables }) {
  const quarter = (cx, cy, rx, ry, a0, a1, n) => Array.from({ length: n + 1 }, (_, i) => {
    const a = a0 + ((a1 - a0) * i) / n; return [cx + rx * Math.cos(a), cy + ry * Math.sin(a)];
  });

  /**
   * The outline of the corner at +x +y, from the flank (bodyX, 0) round the foot to the middle of the bar (0, barY): [[x, y], ...].
   * grow moves the line outwards (or inwards when negative), for the soft edge between the front face and the flank.
   */
  function corner(n = 10, grow = 0) {
    const g = grow, footLow = D.footY - D.footEnd, H = Math.PI / 2, line = [[D.bodyX + g, 0]];
    // out of the flank to the foot's lower outer corner: a hollow quarter, its centre outside the steel
    line.push(...quarter(D.footX1 + g, D.hollowY - g, D.footX1 - D.bodyX, footLow - D.hollowY, Math.PI, H, n));
    line.push([D.footX1 + g, D.footY + g], [D.footX0 - g, D.footY + g]);
    // back under the foot on the strap's side, then down to the bar
    line.push(...quarter(D.footX0 - g, D.notchY - g, D.notchX - D.footX0, footLow - D.notchY, H, 0, n));
    line.push(...quarter(D.notchX - D.notchR - g, D.barY + D.notchR + g, D.notchR, D.notchR, 0, -H, Math.max(3, n >> 1)));
    line.push([0, D.barY + g]);
    return line;
  }

  /** The whole H as one closed line, counterclockwise from the flank at 3 o'clock. */
  function outline(n = 10, grow = 0) {
    const a = corner(n, grow), rev = (p) => p.slice().reverse();
    const all = [...a, ...rev(a).map(([x, y]) => [-x, y]), ...a.map(([x, y]) => [-x, -y]), ...rev(a).map(([x, y]) => [x, -y])];
    return all.filter(([x, y], i) => { const [p, q] = all[(i + all.length - 1) % all.length]; return Math.hypot(x - p, y - q) > 1e-6; });
  }

  /** Checks of the outline, the glass and the height stack. Returns a list of failures (empty when all hold). */
  function checkDims() {
    const bad = [], need = (ok, text) => { if (!ok) bad.push(text); };
    const line = outline(), xs = line.map((p) => p[0]), ys = line.map((p) => p[1]);
    const wide = Math.max(...xs) - Math.min(...xs), tall = Math.max(...ys) - Math.min(...ys);
    need(Math.abs(D.bodyX * 2 - over.body) < 0.01, `the body is ${(D.bodyX * 2).toFixed(2)} across, not ${over.body}`);
    need(Math.abs(wide - over.feet) < 0.15, `the feet span ${wide.toFixed(2)}, not ${over.feet}`);
    need(Math.abs(tall - over.tall) < 0.15, `the H is ${tall.toFixed(2)} high, not ${over.tall}`);
    need(D.footX0 < D.notchX && D.notchX < D.bodyX - 1 && D.bodyX < D.footX1, 'the foot and the notch are out of order');
    need(D.barY < D.notchY && D.notchY < D.footY - D.footEnd && D.hollowY < D.footY - D.footEnd, 'a hollow curve leaves the foot');
    need(D.strapW / 2 < D.notchX - 0.05 && D.strapW / 2 > D.footX0, 'the strap does not fill the gap behind the feet');
    need(D.rimX < D.bodyX - 1 && D.rimX < D.barY - 1 && D.openX < D.rimX && D.frameX < D.openX && D.frameY < D.openX, 'glass, dial and frame are out of order');
    need(D.backZ < 0 && D.dialZ > 0 && D.dialZ < D.hourZ && D.hourZ < D.minuteZ && D.minuteZ < D.pinZ, 'dial and hands are out of order');
    need(D.minuteZ - D.hourZ >= 0.2 && D.glassUnder - D.pinZ >= 0.2, 'less than 0.2 mm of air at the hands');
    need(D.secondsLen === undefined || (D.secondsZ - D.minuteZ >= 0.2 && D.secondsZ < D.pinZ), 'the seconds hand has no room');
    need(D.glassUnder < D.glassTop && D.glassTop >= D.topZ, 'the crystal is below the steel');
    need(Math.hypot(D.minuteLen * 0.7, D.minuteLen * 0.7) < D.openX * 1.3 && D.hourLen < D.minuteLen, 'a hand is longer than it may be');
    let area = 0; for (let i = 0; i < line.length; i++) { const [x, y] = line[i], [u, v] = line[(i + 1) % line.length]; area += (x * v - u * y) / 2; }
    need(area > 0, 'the outline runs the wrong way round');
    return bad;
  }

  /** A measured figure of a part file: the size's own where its watch gives one (tables[part][name]), else the one in the part file. */
  function own(part, name, value) {
    const given = tables[part]?.[name];
    if (given === undefined) return value;
    return typeof value === 'object' && !Array.isArray(value) ? { ...value, ...given } : given;
  }

  const made = new Map();
  const part = (make) => { if (!made.has(make)) made.set(make, make(size)); return made.get(make); };
  const size = { D, over, own, corner, outline, checkDims, part };
  return size;
}
