// A size of the Santos de Cartier, as the part files of this folder take it: its measurements (D, from the dims.js of its watch),
// the curves and surfaces every part is cut to, and the parts made from them. No three.js here: node loads this.
//
// Axes: mm, the dial faces +Z, 12 is +Y, 3 is +X; z = 0 is the edge of the back plate on the 3-9 line.
//
// The whole watch is bent about the 3-9 line, like a wrist: the case's top, its flank, the bezel and the crystal all fall towards
// 12 and 6. So a height is a function of y alone, read off the maker's side pictures:
//   bezelTop(y), bezelLow(y)    the bezel's top face, and its lower edge where it meets the case
//   satinTop(y)                 the case's brushed top, between the bezel and the polished bevel
//   flankTop(y), flankLow(y)    the edges of the brushed flank: under the bevel, and above the polished lower edge
//   under(y)                    the underside of the case and of the lugs
//   backEdge(y), backFlat(y)    the back plate's edge, and its raised panel (the large's are hollowed, the medium's straight)
// and the outlines seen from above are tables of points in the quarter x > 0, y > 0:
//   D.out     the body from (half width, 0) to the inside corner of the lug's tip; the guard at 3 replaces its first part
//   D.guard   the crown guard from where it leaves D.out to the notch
//   D.bezel   the bezel from (half width, 0) to its corner at the band, from where it runs straight across

/** A smooth curve through a table [[u, v], ...] with rising u that never overshoots it (monotone cubic); held at both ends. */
export function through(table) {
  const n = table.length, u = table.map((p) => p[0]), v = table.map((p) => p[1]), d = [], m = [];
  for (let i = 0; i < n - 1; i++) d.push((v[i + 1] - v[i]) / (u[i + 1] - u[i]));
  for (let i = 0; i < n; i++) m.push(i === 0 ? d[0] : i === n - 1 ? d[n - 2] : d[i - 1] * d[i] <= 0 ? 0 : 2 * d[i - 1] * d[i] / (d[i - 1] + d[i]));
  return (x) => {
    if (x <= u[0]) return v[0] + m[0] * 0;
    if (x >= u[n - 1]) return v[n - 1];
    let i = 0; while (x > u[i + 1]) i++;
    const h = u[i + 1] - u[i], t = (x - u[i]) / h, t2 = t * t, t3 = t2 * t;
    return (2 * t3 - 3 * t2 + 1) * v[i] + (t3 - 2 * t2 + t) * h * m[i] + (-2 * t3 + 3 * t2) * v[i + 1] + (t3 - t2) * h * m[i + 1];
  };
}

/** A smooth outline through points in order (centripetal Catmull-Rom), n steps a span; the first and last spans stay straight. */
export function curve(points, n = 6) {
  const P = points, out = [[...P[0]]], at = (i) => P[Math.max(0, Math.min(P.length - 1, i))];
  for (let i = 0; i < P.length - 1; i++) {
    const [a, b, c, d] = [at(i - 1), at(i), at(i + 1), at(i + 2)];
    const k = (p, q) => Math.max(1e-6, Math.sqrt(Math.hypot(q[0] - p[0], q[1] - p[1]))), t1 = k(a, b), t2 = t1 + k(b, c), t3 = t2 + k(c, d);
    for (let j = 1; j <= n; j++) {
      const t = t1 + (t2 - t1) * j / n;
      out.push([0, 1].map((x) => {
        if (i === 0) return b[x] + (c[x] - b[x]) * j / n;
        const A1 = (t1 - t) / t1 * a[x] + t / t1 * b[x], A2 = (t2 - t) / (t2 - t1) * b[x] + (t - t1) / (t2 - t1) * c[x], A3 = i + 2 < P.length ? (t3 - t) / (t3 - t2) * c[x] + (t - t2) / (t3 - t2) * d[x] : c[x];
        const B1 = (t2 - t) / t2 * A1 + t / t2 * A2, B2 = (t3 - t) / (t3 - t1) * A2 + (t - t1) / (t3 - t1) * A3;
        return (t2 - t) / (t2 - t1) * B1 + (t - t1) / (t2 - t1) * B2;
      }));
    }
  }
  return out;
}

/** A rounded rectangle of half sides hx, hy and corner radius r, counterclockwise from (hx, 0); seg steps a corner, side steps a straight. */
export function roundRect(hx, hy, r, seg = 12, side = 8) {
  const out = [], q = [[1, 1], [-1, 1], [-1, -1], [1, -1]];
  const line = (a, b) => { for (let i = 0; i < side; i++) out.push([a[0] + (b[0] - a[0]) * i / side, a[1] + (b[1] - a[1]) * i / side]); };
  q.forEach(([sx, sy], k) => {
    const a0 = k * Math.PI / 2, c = [sx * (hx - r), sy * (hy - r)], p0 = [c[0] + r * Math.cos(a0), c[1] + r * Math.sin(a0)];
    if (k === 0) line([hx, 0], p0);
    for (let i = 0; i < seg; i++) { const a = a0 + (Math.PI / 2) * i / seg; out.push([c[0] + r * Math.cos(a), c[1] + r * Math.sin(a)]); }
    const a1 = a0 + Math.PI / 2, p1 = [c[0] + r * Math.cos(a1), c[1] + r * Math.sin(a1)], n = q[(k + 1) % 4];
    line(p1, k === 3 ? [hx, 0] : [n[0] * (hx - r) + r * Math.cos(a1), n[1] * (hy - r) + r * Math.sin(a1)]);
  });
  return out;
}

/** over: what the maker publishes and checkDims() holds the measures to: { across, thick, lugToLug }. */
export function sizeOf({ D, over, ...tables }) {
  const even = (table) => { const f = through(table); return (y) => f(Math.abs(y)); };
  const flankTop = even(D.flankTopZ), flankLow = even(D.flankLowZ), bezelTop = even(D.bezelTopZ), bezelLow = even(D.bezelLowZ), under = even(D.underZ);
  const satinTop = (y) => flankTop(y) + D.bevelRise;
  const hollow = (y) => (D.backHollowR ? D.backHollowR - Math.sqrt(D.backHollowR * D.backHollowR - y * y) : 0);
  const backEdge = (y) => -hollow(y), backFlat = (y) => D.backZ - hollow(y);

  /** The body's outline in the quarter x > 0, y > 0, from the 3-9 line to the inside corner of the lug's tip. */
  const outline = curve(D.out), bezelLine = curve(D.bezel);
  /** The same at 3 o'clock on the crown's side: the guard from the notch out, then the body. */
  const guardLine = curve([...D.guard, ...D.out.filter((p) => p[1] > D.guard[D.guard.length - 1][1] + 0.3)]);

  /** Checks of the height stack and the seams between parts. Returns a list of failures (empty when all hold). */
  function checkDims() {
    const bad = [], need = (ok, text) => { if (!ok) bad.push(text); }, f = (v) => v.toFixed(2);
    const wide = D.out[0][0] + D.guard[0][0], long = 2 * D.out[D.out.length - 1][1], thick = D.glassTop - D.backZ;
    need(Math.abs(wide - over.across) < 0.05, `the case is ${f(wide)} wide, not ${over.across}`);
    need(Math.abs(long - over.lugToLug) < 0.35, `lug to lug is ${f(long)}, not ${over.lugToLug}`);
    need(Math.abs(thick - over.thick) < 0.05, `thickness is ${f(thick)}, not ${over.thick}`);
    const end = D.bezel[D.bezel.length - 1][1], tip = D.out[D.out.length - 1][1];
    for (let y = 0; y <= end; y += 0.25) {
      if (bezelTop(y) - bezelLow(y) < 0.1) { bad.push(`the bezel has no thickness at y ${f(y)}`); break; }
      if (bezelLow(y) - satinTop(y) < -0.35 || bezelLow(y) - satinTop(y) > 0.45) { bad.push(`the bezel's edge leaves the case top at y ${f(y)} by ${f(bezelLow(y) - satinTop(y))}`); break; }
    }
    for (let y = 0; y <= tip; y += 0.25) if (flankTop(y) - flankLow(y) < 1) { bad.push(`the flank is under 1 mm high at y ${f(y)}`); break; }
    for (let y = 0; y <= tip; y += 0.25) if (flankLow(y) - under(y) < 0.1) { bad.push(`the lower edge is upside down at y ${f(y)}`); break; }
    // the bezel stands inside the brushed top all round
    for (const [x, y] of bezelLine) {
      const near = outline.reduce((s, q) => Math.min(s, Math.hypot(q[0] - x, q[1] - y)), 99);
      if (near < D.bevelW + 0.3) { bad.push(`the bezel comes within ${f(near)} of the outline at y ${f(y)}`); break; }
    }
    need(D.openX < D.bezel[0][0] - 2 && D.openY < end - 2, 'the crystal opening leaves no bezel');
    need(D.dialX < D.openX && D.dialY < D.openY, 'the dial is wider than the opening');
    need(D.lugX > D.bandW / 2 && D.lugX - D.bandW / 2 < 0.2, 'the band does not fill the gap between the lugs');
    need(D.crownX0 > D.notchX && D.crownR < D.notchY && D.crownX1 > D.guard[0][0], 'the crown runs into its notch or hides behind the guards');
    need(D.backX < D.out[0][0] - D.lowW && D.backPanelX < D.backScrewA[0] - D.backScrewR, 'the back plate, its screws and its panel overlap');
    // hands: 0.1 mm of air at least between two of them, 0.2 under the crystal, which is lowest at the longest hand's tip
    const z = [D.dialZ + D.markerH, D.hourZ, D.hourZ + D.handT, D.minuteZ, D.minuteZ + D.handT, D.secondsZ, D.secondsZ + D.secondsT];
    need(z[1] - z[0] >= 0.1 && z[3] - z[2] >= 0.1 && z[5] - z[4] >= 0.1, 'two layers of the dial and hands are closer than 0.1 mm');
    need(bezelTop(0) - D.glassT - D.capZ >= 0.2, 'under 0.2 mm between the cap and the crystal');
    need(bezelTop(D.secondsLen) - D.glassT - z[6] >= 0.2, `the seconds hand's tip is ${f(bezelTop(D.secondsLen) - D.glassT - z[6])} under the crystal`);
    need(D.minuteLen < D.dialY && D.secondsLen < D.dialY, 'a hand is longer than the dial');
    return bad;
  }

  /** A measured figure or table of a part file: the size's own where its watch gives one (tables[part][name]), else the large's. */
  function own(part, name, value) {
    const given = tables[part]?.[name];
    if (given === undefined) return value;
    return typeof value === 'object' && !Array.isArray(value) ? { ...value, ...given } : given;
  }
  const made = new Map();
  /** The part file made for this size: make is its default export. */
  const part = (make) => { if (!made.has(make)) made.set(make, make(size)); return made.get(make); };
  const size = { D, over, own, outline, bezelLine, guardLine, flankTop, flankLow, satinTop, bezelTop, bezelLow, under, backEdge, backFlat, checkDims, part };
  return size;
}
