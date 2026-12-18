// The two emblems of this watch, as this model's own drawings (not traced logos): a plain heraldic shield (dial and
// clasp) and a five-petalled rose (crown end). One drawing each, used by every part that shows it.
// Pure maths, no three.js: shapes are closed polygons, anticlockwise, in a box 1 tall centred on the origin, +Y up.

const TAU = Math.PI * 2;

// The shield: a flat top whose corners flare a little, straight sides, and a base drawn in to a point.
const SHIELD_W = 0.84;        // width over the top corners, as a share of the height
const SHIELD_FLARE = 0.05;    // each side stands in from its corner by this share of the width...
const SHIELD_NECK = 0.14;     // ...once it is this far below the top
const SHIELD_SHOULDER = 0.5;  // the sides run straight down to here (from the top), then curve to the point
const SHIELD_PULL = 0.3;      // how far below the shoulder the curve is still pulled outward

/**
 * The shield's outline `h` tall, centred on (cx, cy). `n` is the number of points on each curve of the base.
 * With `inset` the outline is drawn that far inside (for the inner edge of a border): the shield is a border
 * between shield(h) and shield(h, ..., inset) when it is shown as an outline, as on the dial.
 */
export function shield(h = 1, cx = 0, cy = 0, n = 18, inset = 0) {
  const w = SHIELD_W, a = w / 2, top = 0.5, xs = a - SHIELD_FLARE * w, y1 = top - SHIELD_NECK, y2 = top - SHIELD_SHOULDER;
  const right = [[a, top]];
  for (let k = 1; k <= 6; k++) { const t = k / 6; right.push([a - (a - xs) * (1 - (1 - t) * (1 - t)), top - SHIELD_NECK * t]); }
  right.push([xs, y2]);
  // A quadratic curve from the shoulder to the point, pulled out so the base is full and the point sharp.
  for (let k = 1; k <= n; k++) {
    const t = k / n, u = 1 - t;
    right.push([u * u * xs + 2 * u * t * xs, u * u * y2 + 2 * u * t * (y2 - SHIELD_PULL) + t * t * -top]);
  }
  void y1;
  // Anticlockwise: up the right side from the point, along the top, down the left side.
  const up = right.slice().reverse();              // the point first, the top right corner last
  const down = right.slice(0, -1).map(p => [-p[0], p[1]]);   // the top left corner first, stops short of the point
  let poly = up.concat(down);
  if (inset > 0) poly = insetShield(poly, inset / h);
  return poly.map(([x, y]) => [cx + x * h, cy + y * h]);
}

// Inset of the shield's outline by d (in the unit box), mitred, with the long mitres at the point and the top
// corners held to twice d so a thick border does not close up there.
function insetShield(poly, d) {
  const n = poly.length, out = [];
  for (let i = 0; i < n; i++) {
    const a = poly[(i + n - 1) % n], p = poly[i], b = poly[(i + 1) % n];
    let ux = p[0] - a[0], uy = p[1] - a[1], vx = b[0] - p[0], vy = b[1] - p[1];
    const lu = Math.hypot(ux, uy) || 1, lv = Math.hypot(vx, vy) || 1;
    ux /= lu; uy /= lu; vx /= lv; vy /= lv;
    const k = d / Math.max(0.5, 1 + (ux * vx + uy * vy));
    // The top edge stays flat: a mitre at a flared corner would otherwise stand above it.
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

/**
 * The rose `d` across, centred on (cx, cy): a list of closed polygons, anticlockwise. Five broad outer petals with a
 * dimple in each rim, five small pointed leaves showing between them, five inner petals, and a round centre.
 * Returns { petals, leaves, inner, centre } so a part can give each ring its own height.
 */
export function rose(d = 1, cx = 0, cy = 0, n = 20) {
  const R = d / 2, place = (poly) => poly.map(([x, y]) => [cx + x * R, cy + y * R]);
  const petal = (ang, r0, r1, half, dimple) => {
    // A petal from radius r0 to r1, `half` wide at its widest (as an angle), its outer rim dipped by `dimple`.
    const pts = [];
    for (let k = 0; k <= n; k++) {
      const u = -1 + 2 * k / n, a = ang + half * u;
      const rim = r1 * (1 - dimple * Math.pow(1 - Math.abs(u), 3)) * (0.9 + 0.1 * Math.cos(u * Math.PI / 2));
      pts.push([rim * Math.sin(a), rim * Math.cos(a)]);
    }
    // back to the foot: two points near the centre, narrower
    pts.push([r0 * Math.sin(ang + half * 0.55), r0 * Math.cos(ang + half * 0.55)]);
    pts.push([r0 * Math.sin(ang - half * 0.55), r0 * Math.cos(ang - half * 0.55)]);
    return pts.reverse();
  };
  const petals = [], leaves = [], inner = [];
  for (let i = 0; i < 5; i++) {
    const a = TAU * i / 5;
    petals.push(place(petal(a, 0.4, 1, TAU / 10 * 0.9, 0.1)));
    inner.push(place(petal(a + TAU / 10, 0.16, 0.52, TAU / 10 * 0.86, 0.08)));
    const b = a + TAU / 10, w = 0.15;
    leaves.push(place([[0.62 * Math.sin(b - w), 0.62 * Math.cos(b - w)], [0.62 * Math.sin(b + w), 0.62 * Math.cos(b + w)], [0.98 * Math.sin(b), 0.98 * Math.cos(b)]]));
  }
  const centre = [];
  for (let k = 0; k < n; k++) { const a = TAU * k / n; centre.push([0.2 * Math.cos(a), 0.2 * Math.sin(a)]); }
  return { petals, leaves, inner, centre: place(centre) };
}
