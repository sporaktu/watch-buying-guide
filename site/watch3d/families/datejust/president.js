// The two bracelets of the smallest Datejust that close with the hidden Crownclasp: the five-row Jubilee and the three-row President.
// Both are one unbroken chain of links from end link to end link; crownclasp.js adds the coronet that stands on it and the blades under it.
// Loads in node with no M, no F and no renderer.
// Why not the larger sizes' jubilee.js: that one ends at a visible clasp and solves its loop over it; here the links run on. Its outer and
// inner pieces have one outline; here the outer ones are low loaves and the polished ones between them half rounds that stand 0.65 higher.
// A link is two sets of pieces half a link apart, one pin through all at every half pitch: segment k lies between pins k and k + 1. The odd
// ones are the outer rows (and the Jubilee's middle row), the even ones the rows between them. The end links hold pins 0 and n in the odd set's rows.
// Frames: a piece is built with y from its first pin to its second and z away from the wrist, then set in the watch's axes. Counted from 12
// round under the wrist to 6. The loop is the same at 12 and at 6. Every figure stands in the size's own tables, with where it was read.
import * as THREE from '../../vendor/three.module.js';
import { BRUSH_TILE, merge, polyArea } from '../../kit/geo.js';
import { insetPoly2, normals2, placed, polyGap, roundCorners, smooth } from '../../kit/link.js';
import jubilee from './jubilee.js';
import { golden, toneOf, twin } from './finish.js';

const DEG = Math.PI / 180, INK = 0.06, HAIR = 0.05, EDGE = 0.09;       // grey of the darks; [E] an edge beside a hairline; [R] the bright edge of a polished side
const dirOf = (h) => [Math.cos(h), Math.sin(h)];

/** A smooth open run through points (centripetal Catmull-Rom), `n` steps between two. */
export function through(pts, n = 4) {
  const out = [], P = (i) => (i < 0 ? [2 * pts[0][0] - pts[1][0], 2 * pts[0][1] - pts[1][1]] : i >= pts.length ? [2 * pts.at(-1)[0] - pts.at(-2)[0], 2 * pts.at(-1)[1] - pts.at(-2)[1]] : pts[i]);
  for (let i = 0; i < pts.length - 1; i++) {
    const p = [P(i - 1), P(i), P(i + 1), P(i + 2)], t = [0];
    for (let k = 1; k < 4; k++) t.push(t[k - 1] + Math.max(1e-4, Math.sqrt(Math.hypot(p[k][0] - p[k - 1][0], p[k][1] - p[k - 1][1]))));
    const mix = (a, b, ta, tb, u) => [0, 1].map(c => (a[c] * (tb - u) + b[c] * (u - ta)) / (tb - ta));
    for (let j = 0; j < n; j++) {
      const u = t[1] + (t[2] - t[1]) * j / n, a = mix(p[0], p[1], t[0], t[1], u), b = mix(p[1], p[2], t[1], t[2], u), c = mix(p[2], p[3], t[2], t[3], u);
      out.push(mix(mix(a, b, t[0], t[2], u), mix(b, c, t[1], t[3], u), t[1], t[2], u));
    }
  }
  out.push(pts.at(-1));
  return out;
}

/** Anticlockwise, without doubled points. */
export function clean(poly) {
  const q = poly.filter((p, i) => { const b = poly[(i + 1) % poly.length]; return Math.hypot(p[0] - b[0], p[1] - b[1]) > 2e-3; });
  return polyArea(q) < 0 ? q.reverse() : q;
}

/**
 * A solid of outline poly ([y, z], anticlockwise) from x0(y) to x1(y): { skin, a, b }, the skin with its two long edges rounded by ra and rb (0:
 * left sharp), and the two flat ends. shade(y, z) is the grey of the skin, ends their greys; the grain's U runs along the outline from its point
 * nearest to `ref`, where it is `u`. The ends are cut into triangles from the outline itself, so it may have valleys and slots.
 */
export function solid(poly, x0, x1, { ra = HAIR, rb = HAIR, shade = () => 1, ends = [0.35, 0.35], ref = [0, 9], u = 0, n = 3 } = {}) {
  const f0 = typeof x0 === 'function' ? x0 : () => x0, f1 = typeof x1 === 'function' ? x1 : () => x1, m = poly.length, nor = normals2(poly), len = [0];
  for (let i = 1; i <= m; i++) len.push(len[i - 1] + Math.hypot(poly[i % m][0] - poly[i - 1][0], poly[i % m][1] - poly[i - 1][1]));
  let at = 0;
  poly.forEach((p, i) => { if (Math.hypot(p[0] - ref[0], p[1] - ref[1]) < Math.hypot(poly[at][0] - ref[0], poly[at][1] - ref[1])) at = i; });
  const way = Math.sign(poly[(at + 1) % m][0] - poly[(at + m - 1) % m][0]) || 1, cols = [];
  const side = (r, s) => (r > 0 ? Array.from({ length: n + 1 }, (_, i) => { const a = Math.PI / 2 * i / n; return { s, dx: r * (1 - Math.cos(a)), d: r * (1 - Math.sin(a)), nx: s * Math.cos(a), nn: Math.sin(a) }; }) : [{ s, dx: 0, d: 0, nx: 0, nn: 1 }]);
  cols.push(...side(ra, -1), ...(ra > 0 ? [{ s: -1, dx: ra + 0.05, d: 0, nx: 0, nn: 1 }] : []), ...(rb > 0 ? [{ s: 1, dx: rb + 0.05, d: 0, nx: 0, nn: 1 }] : []), ...side(rb, 1).reverse());
  const w = cols.length, pos = [], nrm = [], uv = [], col = [], idx = [];
  for (let i = 0; i <= m; i++) {
    const p = poly[i % m], q = nor[i % m], g = shade(p[0], p[1]), a = f0(p[0]), b = f1(p[0]);
    for (const c of cols) {
      const x = c.s < 0 ? a + c.dx : b - c.dx;
      pos.push(x, p[0] - q[0] * c.d, p[1] - q[1] * c.d); nrm.push(c.nx, q[0] * c.nn, q[1] * c.nn);
      uv.push((u + way * (len[i] - len[at])) / BRUSH_TILE, x / BRUSH_TILE);
      const e = c.nx ? (c.s < 0 ? ends[0] : ends[1]) : g, v = c.nx ? g + (e - g) * Math.abs(c.nx) : g; col.push(v, v, v);
    }
    if (i < m) for (let j = 0; j < w - 1; j++) { const k = i * w + j; idx.push(k, k + w, k + 1, k + w, k + w + 1, k + 1); }
  }
  const geo = (P, N, U, C, I) => {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(P), 3)); g.setAttribute('normal', new THREE.BufferAttribute(new Float32Array(N), 3));
    g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(U), 2)); g.setAttribute('color', new THREE.BufferAttribute(new Float32Array(C), 3)); g.setIndex(I);
    return g;
  };
  const cap = (s) => {
    const r = s < 0 ? ra : rb, f = s < 0 ? f0 : f1, q = r > 0 ? insetPoly2(poly, r) : poly, e = s < 0 ? ends[0] : ends[1];
    const I = THREE.ShapeUtils.triangulateShape(q.map(p => new THREE.Vector2(p[0], p[1])), []).flatMap(([i, j, k]) => {
      const up = (q[j][0] - q[i][0]) * (q[k][1] - q[i][1]) - (q[k][0] - q[i][0]) * (q[j][1] - q[i][1]) > 0; return up === s > 0 ? [i, j, k] : [i, k, j];
    });
    return geo(q.flatMap(p => [f(p[0]), p[0], p[1]]), q.flatMap(p => { const d = -s * (f(p[0] + 0.05) - f(p[0] - 0.05)) / 0.1, l = Math.hypot(1, d); return [s / l, s * d / l, 0]; }), q.flatMap(p => [p[0] / BRUSH_TILE, p[1] / BRUSH_TILE]), q.flatMap(() => [e, e, e]), I);
  };
  return { skin: geo(pos, nrm, uv, col, idx), a: cap(-1), b: cap(1) };
}

/** Splits a skin's faces: those whose normal points more than `lim` along `down` [y, z], and the rest. */
function split(g, down, lim = 0.45) {
  const n = g.attributes.normal, I = g.index.array, yes = [], no = [];
  for (let t = 0; t < I.length; t += 3) {
    let s = 0;
    for (let k = 0; k < 3; k++) s += n.getY(I[t + k]) * down[0] + n.getZ(I[t + k]) * down[1];
    (s / 3 > lim ? yes : no).push(I[t], I[t + 1], I[t + 2]);
  }
  const part = (list) => { const q = g.clone(); q.setIndex(list); return q; };
  return [part(yes), part(no)];
}

/** The part file for one size of the Datejust (size.js): what it exports is made from that size's measurements. */
export default (size) => {
  const { D } = size, { flat, filler, pinEnd } = size.part(jubilee);

  /** One of the two bracelets' figures, with what follows from them; null for a size that has none. */
  function kindOf(name) {
    const C = size.own(name, 'CHAIN');
    if (!C) return null;
    const own = (k, v) => size.own(name, k, v), n = 2 * C.links + 1, P = C.pitch, R = own('ROUND'), loaf = own('LOAF');
    const shift = (pts) => clean(pts.map(([y, z]) => [y + P / 2, z - C.pin * -1]));      // from the middle of a side face to the first pin
    const arcs = Array.from({ length: 33 }, (_, i) => { const a = (4 + 172 * i / 32) * DEG; return [R.r * Math.cos(a), R.at + R.r * Math.sin(a)]; });
    const e = Math.sqrt(R.r ** 2 - (C.low + R.at) ** 2);
    const round = shift(roundCorners([[-1.2, -C.low], [0, -C.low], [1.2, -C.low], [e, -C.low, R.corner, 5], ...arcs, [-e, -C.low, R.corner, 5]]));
    const half = loaf && through(loaf, 3), low = loaf && shift([...half, ...half.slice(1, -1).reverse().map(([y, z]) => [-y, z])]);
    const seams = own('ROWS'), five = seams.length > 2;
    return { name, C, n, P, five, ROUND: R, seams, round, outer: low || round, crest: R.at + R.r + C.pin, END: own('END'), HEADS: own('HEADS'),
      BRACELET: { pitch: P, links: C.links, pin: C.pin, inner: C.inner, half: C.half, heading0: C.heading0 } };
  }

  /** Half the bracelet's width s mm along the chain from pin 0 at either end. */
  function halfWidth(K, s) {
    const [w0, a, b, w1] = K.C.half, soft = (x, e) => (x + Math.sqrt(x * x + e * e)) / 2;
    return w0 - soft(w0 - (w1 + soft(a - b * s - w1, 0.12)), 0.05);
  }
  const widthOf = (K, s) => halfWidth(K, Math.min(s, K.n * K.P - s));

  /** The rows at half width w: [x0, x1], from 9 o'clock to 3. */
  function rowsAt(K, w) {
    const g = K.C.gap / 2, x = [-w, ...K.seams.map(v => v * K.C.inner), w];
    return x.slice(0, -1).map((v, i) => [v + (i ? g : 0), x[i + 1] - (i < x.length - 2 ? g : 0)]);
  }

  /**
   * The closed chain: { pins, base, heading (rad), turns (deg, at pins 1 to n - 1), failures, summary }. It starts as the maker's side view shows it; the
   * joints after the seventh are eased by two smooth corrections until the middle piece lies level under the middle of the watch.
   */
  function solve(K) {
    const { C, n, P } = K, m = (n - 1) / 2, h1 = C.start.heading * DEG, d = dirOf(h1), h0 = C.heading0 * DEG, d0 = dirOf(h0), [cy, cz] = C.start.at;
    const pin1 = [cy - P / 2 * d[0] + C.pin * d[1], cz - P / 2 * d[1] - C.pin * d[0]], pin0 = [pin1[0] - P * d0[0], pin1[1] - P * d0[1]];
    const ease = (k) => smooth((k - 6) / 5), bow = (k) => ease(k) * Math.cos(Math.PI * (k - 6) / (m - 6));
    const turnsOf = (a, b) => Array.from({ length: n - 1 }, (_, i) => { const k = Math.min(i + 1, n - 1 - i); return C.turns[Math.min(k, C.turns.length) - 1] + a * ease(k) + b * bow(k); });
    const slack = (k) => (k >= C.slack.from && k <= C.slack.to ? C.slack.by : 0);
    const walk = (turns) => { const pins = [pin0], heading = [h0]; for (let k = 0; k < n; k++) { const q = dirOf(heading[k]), p = pins[k], l = P + slack(k); pins.push([p[0] + l * q[0], p[1] + l * q[1]]); if (k < n - 1) heading.push(heading[k] - turns[k] * DEG); } return { pins, heading }; };
    const miss = (a, b) => { const w = walk(turnsOf(a, b)); return [(w.heading[m] + Math.PI) / DEG, (w.pins[m][0] + w.pins[m + 1][0]) / 2]; };
    let a = 0, b = 0;
    for (let i = 0; i < 40; i++) {
      const f = miss(a, b), e = 1e-4, fa = miss(a + e, b), fb = miss(a, b + e), J = [(fa[0] - f[0]) / e, (fb[0] - f[0]) / e, (fa[1] - f[1]) / e, (fb[1] - f[1]) / e], q = J[0] * J[3] - J[1] * J[2];
      const da = -(f[0] * J[3] - f[1] * J[1]) / q, db = -(J[0] * f[1] - J[2] * f[0]) / q;
      a += da; b += db;
      if (Math.hypot(da, db) < 1e-10) break;
    }
    const turns = turnsOf(a, b), { pins, heading } = walk(turns), base = pins.slice(0, n).map((p, k) => { const q = dirOf(heading[k]), l = slack(k) / 2; return [p[0] + l * q[0], p[1] + l * q[1]]; }), failures = [], end = pins[n];
    const off = Math.hypot(end[0] + pin0[0], end[1] - pin0[1]), lean = Math.abs(heading[n - 1] + 2 * Math.PI + h0) / DEG;
    if (!(off < 0.01)) failures.push(`the chain misses the 6 o'clock end link by ${off.toFixed(4)} mm`);
    if (!(lean < 0.01)) failures.push(`the last piece meets the 6 o'clock end link ${lean.toFixed(3)} degrees askew`);
    turns.forEach((t, k) => { if (!(t > 0.5 && t < 11)) failures.push(`joint ${k + 1} turns ${t.toFixed(1)} degrees`); });
    pins.forEach(([y, z], k) => { if (k > 1 && k < n - 1 && z + 1.2 > D.backZ && Math.abs(y) < D.backRingR) failures.push(`pin ${k} sits inside the case back`); });
    // Round the inside: along the undersides, and straight across under the end links.
    const under = heading.map((h, k) => { const q = dirOf(h), t = C.low - C.pin; return [pins[k][0] + t * q[1], pins[k][1] - t * q[0]]; });
    let inside = 2 * under[0][0];
    for (let k = 1; k < n; k++) inside += Math.hypot(under[k][0] - under[k - 1][0], under[k][1] - under[k - 1][1]);
    inside += P;
    const summary = {
      failures, pin0: pin0.map(v => +v.toFixed(3)), seam: pins[m].map((v, i) => +((v + pins[m + 1][i]) / 2).toFixed(4)), pins: n + 1, links: C.links, linkLength: 2 * P,
      length: +(heading.reduce((v, _, k) => v + P + slack(k), 0) + 2 * pin0[0]).toFixed(1), inside: +inside.toFixed(1), turnsDeg: turns.map(v => +v.toFixed(1)), maxTurnDeg: +Math.max(...turns).toFixed(1),
      widthAtLug: 2 * C.half[0], widthAtClasp: +(2 * widthOf(K, m * P)).toFixed(2), deepest: +Math.min(...pins.map(p => p[1])).toFixed(2), widest: +Math.max(...pins.map(p => p[0])).toFixed(2),
    };
    return { pins, base, heading, turns, failures, summary };      // base: where each piece's own first pin hole lies, the piece in the middle between its pins
  }

  /** The end link's outlines in the watch's own [y, z], for the half at 12. slot: with the spring bar's opening cut into its underside from y0 to y1. */
  function endProfile(K, which, slot = null) {
    const E = K.END[which], stop = E.bead.at(-1)[0], floor = K.END.floor.filter(p => p[0] < stop - 0.2), under = [...floor];
    const at = (y) => { const f = K.END.floor; for (let i = 1; i < f.length; i++) if (y >= f[i][0]) return f[i][1] + (f[i - 1][1] - f[i][1]) * (y - f[i][0]) / (f[i - 1][0] - f[i][0]); return f.at(-1)[1]; };
    if (slot) { const [y0, y1] = slot, up = at((y0 + y1) / 2) + K.C.slot.deep; under.push([y1, at(y1)], [y1, up], [y0, up], [y0, at(y0)]); under.sort((p, q) => q[0] - p[0] || 0);
      const cut = under.filter(p => p[0] < y0 - 1e-6 || p[0] > y1 + 1e-6), i = cut.findIndex(p => p[0] < y0); cut.splice(i, 0, [y1, at(y1)], [y1 - 0.01, up], [y0 + 0.01, up], [y0, at(y0)]); return clean([...through(E.top, 3).slice(0, -1), ...through(E.bead, 3), ...cut]); }
    return clean([...through(E.top, 3).slice(0, -1), ...through(E.bead, 3), ...under]);
  }

  // ---------------------------------------------------------------------------------------------------------------
  // What the polished rows mirror. A STATED TRICK like those of rooms.js: a room written as a brightness for every direction, read off the maker's
  // own fronts: the tone of each place on a piece, set down at the direction that place mirrors there. [from, to, brightness], degrees from
  // straight ahead, + toward the clasp, black between them; the two halves are lit from different sides. What a flank mirrors is not the room
  // but its neighbour: on the fronts that goes with the piece, whichever way it lies, so it is in the grey of the skin (valley).
  const TONES = size.own('jubilee-28', 'TONES');
  const valley = (K) => (y, z) => { const a = Math.abs(Math.atan2(y - K.P / 2, z - (K.C.pin + K.ROUND.at))) / DEG; return a < 90 ? 1 - 0.95 * smooth((a - 42) / 6) + 0.42 * smooth((a - 60) / 5) - 0.32 * smooth((a - 72) / 14) : 0.9; };
  function paintRoom(pmrem, half) {
    const t = Array.from({ length: 120 }, (_, i) => { const a = 3 * i - 178.5, line = TONES[half]; if (line[0].length === 2) { const j = Math.max(1, line.findIndex(p => p[0] >= a)), [p, q] = [line[j - 1], line[j]]; return p[1] + (q[1] - p[1]) * (a - p[0]) / (q[0] - p[0]); } return (TONES[half].find(([from, to]) => a >= from && a < to) || [0, 0, 0.03])[2]; });
    const scene = new THREE.Scene(), geo = new THREE.SphereGeometry(50, 48, 32), mat = new THREE.ShaderMaterial({
      side: THREE.BackSide, toneMapped: false, depthWrite: false,
      vertexShader: 'varying vec3 vDir; void main() { vDir = position; gl_Position = projectionMatrix * modelViewMatrix * vec4( position, 1.0 ); }',
      fragmentShader: `varying vec3 vDir;
const float TONE[ 120 ] = float[ 120 ]( ${t.map(v => v.toFixed(3)).join(', ')} );
void main() { vec3 d = normalize( vDir ); float a = degrees( atan( ${/12/.test(half) ? '' : '- '}d.y, d.z ) ) / 3.0 + 59.5, f = floor( a ); int i = int( f );
  float v = mix( TONE[ ( i + 120 ) % 120 ], TONE[ ( i + 121 ) % 120 ], smoothstep( 0.25, 0.75, a - f ) );
  v = mix( v, 0.5, 0.5 * smoothstep( 0.8, 0.98, abs( d.x ) ) ); gl_FragColor = vec4( vec3( 1.0, 0.997, 0.99 ) * v, 1.0 ); }`,
    });
    scene.add(new THREE.Mesh(geo, mat));
    const target = pmrem.fromScene(scene, 0, 0.1, 100, { size: 512 });
    geo.dispose(); mat.dispose();
    return target;
  }

  // ---------------------------------------------------------------------------------------------------------------

  function build(K, { M, F, renderer, report, model } = {}) {
    const { C, n, P, HEADS } = K, band = solve(K), failures = [...band.failures], all = { 'outer 12': [], 'outer 6': [], side: [], 'inner 12': [], 'inner 6': [], 'end 12': [], 'end 6': [], under: [], beneath: [], dark: [] };
    const last = K.seams.length, kc = C.coronet, turnOf = (k) => new THREE.Matrix4().makeTranslation(0, band.base[k][0], band.base[k][1]).multiply(new THREE.Matrix4().makeRotationX(band.heading[k]));
    const ends = [new THREE.Matrix4(), new THREE.Matrix4().makeRotationZ(Math.PI)];
    const E = { outer: endProfile(K, 'outer'), middle: endProfile(K, 'middle'), between: K.END.between && endProfile(K, 'between') };

    // No piece may cut into the next of its row, at the angles the loop gives them.
    let near = Infinity;
    const place = (poly, k) => placed(poly, band.base[k], band.heading[k]);
    const apart = (a, b, what) => { const d = polyGap(a, b); near = Math.min(near, d); if (!(d > 0.008)) failures.push(`${what} are ${d.toFixed(3)} apart`); };
    for (const [poly, odd] of [[K.outer, 1], [K.round, 0], ...(K.five ? [[K.round, 1]] : [])]) for (let k = odd; k + 2 < n; k += 2) apart(place(poly, k), place(poly, k + 2), `pieces ${k} and ${k + 2}`);
    apart(E.outer, place(K.outer, 1), 'the end link and the first outer link');
    apart(K.five ? E.between : E.middle, place(K.round, 0), 'the end link and the first piece between');
    if (K.five) apart(E.middle, place(K.round, 1), 'the end link and the first middle piece');
    if (C.half[0] > D.lugGap / 2 - 0.02) failures.push('the end link is wider than the lugs');

    const flank = valley(K), edgeOf = (y) => 2.46 - Math.abs(y - P / 2), brushedGrey = (y) => 0.34 + 0.66 * smooth((edgeOf(y) - (K.five ? 0.25 : 0.4)) / 0.8);      // [R] F: darker at each joint, where a link comes out from behind the next; [R] K: seen from the side its ends are not black
    /** One piece of row i in the bins, set by the matrix m. half: 12 or 6. */
    const put = (i, poly, x0, x1, m, half, o = {}, down = [0, -1]) => {
      const open = o.open ?? (i === 0 ? -1 : i === last ? 1 : 0), polished = i > 0 && i < last;
      const s = solid(poly, x0, x1, { ra: open < 0 ? EDGE : HAIR, rb: open > 0 ? EDGE : HAIR, ends: [open < 0 ? 1 : 0.35, open > 0 ? 1 : 0.35], ...o }), inner = `${o.end ? 'end' : 'inner'} ${half}`;
      if (polished) { const [a, b] = split(s.skin, down); all.under.push(a.applyMatrix4(m)); all[inner].push(b.applyMatrix4(m)); } else { const [a, b] = split(s.skin, down, 0.7); all.beneath.push(a.applyMatrix4(m)); all[`outer ${half}`].push(b.applyMatrix4(m)); }
      for (const [g, side] of [[s.a, -1], [s.b, 1]]) (open === side ? all.side : polished ? all[inner] : all[`outer ${half}`]).push(g.applyMatrix4(m));
    };

    for (let k = 0; k < n; k++) {
      const s0 = k * P, half = k < n / 2 ? 12 : 6, m = turnOf(k), odd = k % 2, at = (y) => rowsAt(K, widthOf(K, s0 + y));
      for (let i = 0; i <= last; i++) {
        if (i % 2 === odd) continue;                                         // rows 1, 3 and 5 are the odd pieces
        const outer = i === 0 || i === last;
        if (K.five && i === 2 && k === kc + 1) continue;                     // under the coronet the middle row has no piece
        put(i, outer ? K.outer : K.round, (y) => at(y)[i][0], (y) => at(y)[i][1], m, half, { shade: outer ? brushedGrey : flank, ref: [P / 2, 9], u: s0 + P / 2 });
      }
      const w = widthOf(K, s0 + P) - 0.25, z = C.pin - 0.55;
      all.dark.push(filler([[-0.1, z - 0.1], [P + 0.1, z - 0.1], [P + 0.1, z + 0.1], [-0.1, z + 0.1]], -w, w).applyMatrix4(m));
    }
    // The piece that carries the coronet: on the Jubilee it fills the middle row too, up to a slit before the next piece there; on the President a tongue lies in it. [R] K
    {
      const m = turnOf(kc), g = C.gap / 2, x = K.five ? C.inner / 3 : 0.86, top = K.crest;
      // Its wall toward 12 stands at y 1.05; below, it is hollowed round the flank of the next piece, whose middle lies a pitch further back.
      const yc = -P / 2, zc = C.pin + K.ROUND.at, rr = K.ROUND.r + 0.07, wall = 1.05, y0 = 1.62, [cy, cz] = [P / 2, zc];
      const topAt = (y) => cz + Math.sqrt(K.ROUND.r ** 2 - (y - cy) ** 2), flankAt = (y) => zc + Math.sqrt(Math.max(0, rr * rr - (y - yc) ** 2));
      const hollow = Array.from({ length: 7 }, (_, i) => wall + (yc + rr - wall) * i / 6);
      const block = clean([[y0, C.pin - C.low], ...K.round.filter(p => p[0] > y0 + 0.05 && p[1] < zc), ...K.round.filter(p => p[0] > wall + 0.05 && p[1] >= zc), [wall, topAt(wall)], ...hollow.map(y => [y, flankAt(y)]), [y0, zc]]);
      if (K.five) put(2, block, -x - g, x + g, m, 6, { ra: 0, rb: 0 });
      else {
        put(1, clean([[-1.0, 0.9], [1.0, 0.9], [1.0, top + 0.035], [0.4, top + 0.03], [-0.3, top - 0.18], [-1.0, top - 0.72]]), -x, x, m, 6, { ra: 0.03, rb: 0.03 });
        all.dark.push(filler([[1.0, 1], [1.08, 1], [1.08, top + 0.012], [1.0, top + 0.012]], -x - 0.06, x + 0.06).applyMatrix4(m));
        for (const s of [-1, 1]) all.dark.push(filler([[-0.55, 1], [1.08, 1], [1.08, top + 0.012], [0.4, top - 0.01], [-0.3, top - 0.42], [-0.55, top - 0.6]], s * x - 0.03, s * x + 0.03).applyMatrix4(m));
      }
    }
    // Pins' ends in the side faces.
    const seatPin = (k, first, to, slotted, r) => {
      const e = pinEnd(slotted, 0.5 + 1.9 * k), q = r / (slotted ? 0.7 : 0.57), y = first ? 0 : P;
      const set = turnOf(k).multiply(new THREE.Matrix4().makeTranslation(to * widthOf(K, k * P + y), y, 0)).multiply(new THREE.Matrix4().makeRotationZ(to < 0 ? Math.PI : 0)).multiply(new THREE.Matrix4().makeScale(1, q, q));
      all.side.push(e.steel.applyMatrix4(set)); all.dark.push(e.dark.applyMatrix4(set));
    };
    for (const k of HEADS.loose) seatPin(k, false, 1, true, HEADS.slot);
    for (let k = HEADS.over[0]; k <= HEADS.over[1]; k += 2) { if (HEADS.plain && k < HEADS.over[1]) seatPin(k, true, 1, false, HEADS.plain); seatPin(k, true, -1, true, HEADS.slot); }

    // End links. The outer rows are cut in slices across, so that the spring bar's opening has a round end.
    ends.forEach((m, h) => {
      const rows = rowsAt(K, C.half[0]), half = h ? 6 : 12, S = C.slot, r = (S.y1 - S.y0) / 2, mid = (S.y0 + S.y1) / 2, down = [-0.45, -0.89];
      const deep = (which) => { const v = K.END[which].bead[0]; return (y, z) => { if (which === 'outer' && y > S.y0 + 0.005 && y < S.y1 - 0.005 && z > -0.5 && z < 1.2) return 0.12;
        // [R] F: on the Jubilee's middle rows a black line and a darker step lie past the pale crest, toward 6 in both halves.
        if (K.five && which === 'middle') { if (half === 6 && y > 17.15 && y < 18) return y < 17.4 ? 0.05 : 0.38; if (half === 12 && y < 15.55 && y > 15.02) return 0.05; }
        if (which === 'between' && half === 12 && y < 14.9) return y > 14.5 ? 0.05 : 0.4;
        const d = Math.hypot(y - v[0], z - v[1]), f = Math.hypot(y - 18.7, z + 1.3); return Math.min((0.25 + 0.75 * smooth(d / (which === 'outer' ? 0.9 : 0.45))) * (which === 'outer' ? 0.1 + 0.9 * smooth(d / 0.3) : 1), which === 'between' && z < 2.6 && y > 16 ? 0.4 : 0.45 + 0.55 * smooth(f / 0.8)); }; };
      rows.forEach(([a, b], i) => {
        const which = i === 0 || i === last ? 'outer' : i % 2 === 0 || !K.five ? 'middle' : 'between', o = { end: true, shade: deep(which), ref: [16.5, 9], u: -3 };
        if (which !== 'outer') return put(i, E[which], a, b, m, half, o, down);
        const sg = i ? 1 : -1, cuts = [C.inner + C.gap / 2, ...Array.from({ length: 12 }, (_, j) => S.x + r * (1 - Math.cos(Math.PI / 2 * j / 12))), S.x + r, C.half[0]];
        for (let j = 0; j < cuts.length - 1; j++) {
          const x = (cuts[j] + cuts[j + 1]) / 2, wide = j === 0 ? 0 : x > S.x + r ? r : Math.sqrt(Math.max(0, r * r - (S.x + r - x) ** 2)), end = j === cuts.length - 2, q = wide ? endProfile(K, 'outer', [mid - wide, mid + wide]) : E.outer;
          const [x0, x1] = sg > 0 ? [cuts[j], cuts[j + 1]] : [-cuts[j + 1], -cuts[j]], first = j ? 0 : HAIR, fin = end ? EDGE : 0;
          put(i, q, x0, x1, m, half, { ...o, open: end ? sg : 0, ra: sg > 0 ? first : fin, rb: sg > 0 ? fin : first });
        }
        // The spring bar in its opening, and the dark behind it.
        const zb = K.END.floor.reduce((v, p) => (Math.abs(p[0] - mid) < Math.abs(v[0] - mid) ? p : v))[1] + 0.42;
        for (const [rr, xa, xb] of [[S.bar, S.x + 0.3, C.half[0] - 0.03], [S.bar + 0.13, S.x + 1.0, S.x + 1.3]]) {
          const g = new THREE.CylinderGeometry(rr, rr, xb - xa, 20, 1).rotateZ(-Math.PI / 2).translate(sg * (xa + xb) / 2, mid, zb);
          g.setAttribute('color', new THREE.BufferAttribute(new Float32Array(g.attributes.position.count * 3).fill(0.7), 3)); all.side.push(g.applyMatrix4(m));
        }
        const zt = zb - 0.42 + S.deep - 0.03, sh = [[S.x + 0.02, S.y0, zt], [C.half[0] - 0.12, S.y0, zt], [C.half[0] - 0.12, S.y1, zt], [S.x + 0.02, S.y1, zt]].map(p => [sg * p[0], p[1], p[2]]);
        const face = sg < 0 ? [sh[0], sh[1], sh[2], sh[0], sh[2], sh[3]] : [sh[0], sh[2], sh[1], sh[0], sh[3], sh[2]];
        all.dark.push(flat(face, INK).applyMatrix4(m));
      });
      const p0 = band.pins[0];
      all.dark.push(filler([[11.4, 0.5], [16.3, -0.4], [p0[0], p0[1] - 0.2], [p0[0], p0[1] + 0.1], [16.2, 0.6], [14.6, 2.4], [11.4, 4.2]], -C.half[0] + 0.25, C.half[0] - 0.25).applyMatrix4(m));
    });

    const made = [];
    let inner = [null, null, null, null, null, null], under = null;
    if (F?.linkTop && M?.brushedAO) {
      const rooms = [null, null, null, null, null, null];
      if (renderer) {
        const pmrem = new THREE.PMREMGenerator(renderer);
        [12, 6, 'end 12', 'end 6', 'outer 12', 'outer 6'].forEach((half, i) => { rooms[i] = paintRoom(pmrem, half); });
        pmrem.dispose(); made.push(...rooms);
      }
      inner = rooms.map((r, i) => Object.assign(twin(i < 4 ? F.linkTop : M.brushedAO), r ? { envMap: r.texture } : {}));
      made.push(...inner);
      // Toward the wrist the polished rows are brushed, in their own metal. On solid gold M is that already.
      const metal = toneOf(model?.material);
      if (!F.solid && (metal === 'yellow' || metal === 'everose')) made.push(under = golden(twin(M.brushedAO), metal, null, size.own('finish', 'GOLD', {})[metal])); else under = M.brushedAO;
    }
    const dark = new THREE.MeshStandardMaterial({ color: 0x585858, metalness: 0, roughness: 0.95, envMapIntensity: 0.25, vertexColors: true });
    made.push(dark);
    const finishes = {
      'outer 12': [inner[4], 'outer rows, brushed, 12 o\'clock half'], 'outer 6': [inner[5], 'outer rows, brushed, 6 o\'clock half'], side: [F?.linkSide, 'polished sides and pins'], 'inner 12': [inner[0], 'polished rows, 12 o\'clock half'],
      'inner 6': [inner[1], 'polished rows, 6 o\'clock half'], 'end 12': [inner[2], 'end link, polished rows, 12 o\'clock'], 'end 6': [inner[3], 'end link, polished rows, 6 o\'clock'], under: [under, 'polished rows, toward the wrist'], beneath: [M?.brushedAO, 'outer rows, toward the wrist'], dark: [dark, 'joint shadows'],
    };
    const group = new THREE.Group();
    group.name = 'bracelet';
    let triangles = 0;
    for (const [key, list] of Object.entries(all)) {
      const mesh = new THREE.Mesh(merge(list), finishes[key][0] || undefined);
      mesh.name = `bracelet: ${finishes[key][1]}`; mesh.castShadow = key !== 'dark'; mesh.receiveShadow = true;
      triangles += mesh.geometry.index.count / 3; group.add(mesh);
    }
    if (report) {
      report.bracelet = { ...band.summary, failures, nearest: +near.toFixed(3), triangles, drawCalls: group.children.length };
      (report.warnings ||= []).push(...failures.map(f => `bracelet: ${f}`));
    }
    return { group, dispose() { for (const x of made) x.dispose(); } };
  }

  const J = kindOf('jubilee-28'), Q = kindOf('president-28');
  return {
    JUBILEE: J?.BRACELET, PRESIDENT: Q?.BRACELET, kinds: { jubilee: J, president: Q }, solve, widthOf, rowsAt, endProfile,
    buildJubilee28: (o) => build(J, o), buildPresident: (o) => build(Q, o),
  };
};
