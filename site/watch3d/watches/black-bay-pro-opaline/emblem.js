// Tudor's two emblems: the shield (dial, clasp, case back) and the rose (crown). One drawing each, used by every part
// that shows it. Pure maths, no three.js: closed polygons, anticlockwise, +Y up. The brand's marks, as drawn for the Black Bay 58 GMT.
// Checked against this model: shield on the dial close-up and the clasp, rose on the maker's crown close-up.

const TAU = Math.PI * 2;

const SHIELD_W = 0.76;        // [R] width as a share of the height (1.25 x 1.66 on the dial)
const SHIELD_FLARE = 0.05, SHIELD_NECK = 0.14, SHIELD_SHOULDER = 0.5, SHIELD_PULL = 0.3;

/** The shield's outline `h` tall, centred on (cx, cy); `inset` draws it that far inside, for the inner edge of a border. */
export function shield(h = 1, cx = 0, cy = 0, n = 18, inset = 0) {
  const w = SHIELD_W, a = w / 2, top = 0.5, xs = a - SHIELD_FLARE * w, y2 = top - SHIELD_SHOULDER;
  const right = [[a, top]];
  for (let k = 1; k <= 6; k++) { const t = k / 6; right.push([a - (a - xs) * (1 - (1 - t) * (1 - t)), top - SHIELD_NECK * t]); }
  right.push([xs, y2]);
  for (let k = 1; k <= n; k++) {
    const t = k / n, u = 1 - t;
    right.push([u * u * xs + 2 * u * t * xs, u * u * y2 + 2 * u * t * (y2 - SHIELD_PULL) + t * t * -top]);
  }
  let poly = right.slice().reverse().concat(right.slice(0, -1).map(p => [-p[0], p[1]]));
  if (inset > 0) poly = insetShield(poly, inset / h);
  return poly.map(([x, y]) => [cx + x * h, cy + y * h]);
}

// Mitred inset, with the long mitres at the point and the top corners held so a thick border does not close up there.
function insetShield(poly, d) {
  const n = poly.length, out = [];
  for (let i = 0; i < n; i++) {
    const a = poly[(i + n - 1) % n], p = poly[i], b = poly[(i + 1) % n];
    let ux = p[0] - a[0], uy = p[1] - a[1], vx = b[0] - p[0], vy = b[1] - p[1];
    const lu = Math.hypot(ux, uy) || 1, lv = Math.hypot(vx, vy) || 1;
    ux /= lu; uy /= lu; vx /= lv; vy /= lv;
    const k = d / Math.max(0.5, 1 + (ux * vx + uy * vy));
    out.push([p[0] + (-uy - vy) * k, Math.min(0.5 - d, p[1] + (ux + vx) * k)]);
  }
  return out;
}

/** Fill the shield as a border `t` thick on a 2D canvas context in mm with +Y up (kit/type.js mmCanvas). Uses fillStyle. */
export function drawShield(x, cx, cy, h, t) {
  const trace = (poly) => { poly.forEach((p, i) => (i ? x.lineTo(p[0], p[1]) : x.moveTo(p[0], p[1]))); x.closePath(); };
  x.beginPath();
  trace(shield(h, cx, cy, 24));
  if (t > 0) trace(shield(h, cx, cy, 24, t));
  x.fill('evenodd');
}

/** A band `w` wide along a polyline (closed or open), as one closed polygon, or as [outer, inner] when closed. */
function stroke(line, w, closed) {
  const n = line.length, L = [], R = [];
  for (let i = 0; i < n; i++) {
    const a = line[closed ? (i + n - 1) % n : Math.max(0, i - 1)], b = line[closed ? (i + 1) % n : Math.min(n - 1, i + 1)];
    const l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, nx = -(b[1] - a[1]) / l * w / 2, ny = (b[0] - a[0]) / l * w / 2;
    L.push([line[i][0] + nx, line[i][1] + ny]); R.push([line[i][0] - nx, line[i][1] - ny]);
  }
  return closed ? { outer: R, inner: L } : R.concat(L.reverse());
}

/**
 * Tudor's rose as it stands on the crown's end: thin raised lines on a flat disc. `d` is the width over the thorns.
 *   rim    - the five-lobed outline { outer, inner } with a thorn's point where two lobes meet
 *   dashes - five short curved dashes, one inside each lobe
 *   heart  - the inner ring { outer, inner }: a circle with five small thorns, each towards the middle of a lobe
 *   centre - the dot in the middle
 * One lobe points up (+Y).
 */
export function rose(d = 1, line = 0.045, n = 16) {
  const R = d / 2, w = line * d;
  const rimAt = (a) => {                         // a from a lobe's middle; +-36 degrees is the junction
    const u = Math.abs(a) / (TAU / 10), lobe = 0.84 + 0.05 * Math.cos(u * Math.PI / 2) - 0.13 * Math.pow(u, 5);
    return lobe;
  };
  const line1 = [];
  for (let i = 0; i < 5; i++) {
    const mid = Math.PI / 2 + TAU * i / 5;
    for (let k = -n; k < n; k++) { const a = (k / n) * (TAU / 10); line1.push([Math.cos(mid + a) * rimAt(a) * R, Math.sin(mid + a) * rimAt(a) * R]); }
  }
  const thorns = [], dashes = [], heart = { outer: [], inner: [] }, centre = [];
  for (let i = 0; i < 5; i++) {
    const j = Math.PI / 2 + TAU * (i + 0.5) / 5, at = (r, a) => [Math.cos(a) * r * R, Math.sin(a) * r * R];
    thorns.push([at(0.74, j - 0.1), at(0.8, j - 0.085), at(1, j), at(0.8, j + 0.085), at(0.74, j + 0.1)]);
    const mid = Math.PI / 2 + TAU * i / 5, arcLine = [];
    for (let k = -6; k <= 6; k++) arcLine.push(at(0.64, mid + (k / 6) * 0.26));
    dashes.push(stroke(arcLine, w, false));
  }
  // The inner ring is a true circle on its inside; on the outside five short thorns stand on it.
  for (let k = 0; k < 160; k++) {
    const a = Math.PI / 2 + TAU * k / 160, u = Math.abs(((k / 32) % 1 + 1) % 1 - 0.5) * 2;    // 1 on a lobe's middle
    const at = (r) => [Math.cos(a) * r * R, Math.sin(a) * r * R];
    heart.outer.push(at(0.375 + 2 * line + 0.125 * Math.pow(u, 5))); heart.inner.push(at(0.375));
  }
  for (let k = 0; k < 24; k++) centre.push([Math.cos(TAU * k / 24) * 0.1 * R, Math.sin(TAU * k / 24) * 0.1 * R]);
  return { rim: stroke(line1, w, true), thorns, dashes, heart, centre };
}
