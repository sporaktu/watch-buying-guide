// The folding Oysterclasp of the Datejust 41, closed as worn: everything between the last screws of the two halves, both of
// which it holds. The cover is one curved shell in two pieces, parted by a dark line that swings toward 6 o'clock over the
// centre strip and again on the flanks: the long piece carries the coronet, its balls toward the split; the short one, at the
// 6 o'clock end, is the lift tab. At each end a stub link comes out from under it, made as the bracelet's own links are.
// Inside lie the two long blades, one in the channel of the other. Their hinge stands out beyond the cover, under the last link
// of the 12 o'clock half [R, K and the maker's picture], and is the one thing here that passes a last screw.
//
// Pictures: K a dealer's photograph of one closed 126300 clasp, seen from the 3 o'clock side below; C the maker's closed clasp,
// from the 9 o'clock side; E the dealer's three-quarter picture, which looks into the loop. K was measured with a camera fitted
// to the case back and the clasp together, and scaled so that the screws lie 33 apart (they came out at 34.9).
//
// Frame: x across, + to 9 o'clock; u along the band's own middle line, 0 half way between the last screws and + to 12; h square to
// that line, + away from the wrist. The line is the curve the links would take straight on from screw to screw, so the cover
// follows the loop. lay() turns (x, u, h) into the clasp's flat frame (x, y, o), and one matrix sets that in the watch.
import * as THREE from '../../vendor/three.module.js';
import { BRUSH_TILE, extrude, merge, polyArea } from '../../kit/geo.js';
import { densify, normals2, piece, roundCorners, sideBright, sideHair, smooth } from '../../kit/link.js';
import { DEG, knuckleLink } from '../../kit/knuckle.js';
import band from './band.js';
import { golden, twin } from './finish.js';
import { coronet, coronetSolid } from './coronet.js';

/** The part file for one size of the Datejust (size.js): what it exports is made from that size's measurements. */
export default (size) => {
  const { BAND, rowsAt, solveBand } = size.part(band);

  const PIN = BAND.head, R = BAND.thicknessUp, Q = Math.PI / 2, ROWS = rowsAt(BAND.widthClasp);

  /** The cover, mm. NOT IN DIMS: all of it, read off K through the fitted camera unless marked. */
  const COVER = size.own('clasp', 'COVER', {
    half: 8.87,          // half its width: 17.75 across, by plain ratio to the links on K and on C. It is wider than the links (15.6)
    strip: 4.4,          // half the raised centre strip: as wide as the centre row, within 0.1
    top: 2.3,            // [R] 2.38: the outer bands' tops, 0.75 over the links'
    step: 0.27,          // [R] 0.31: the strip above them
    rim: [-1.6, -1.8],   // the walls' edge toward the wrist, on the short piece and on the long one
    ceiling: 1.66,       // [E] underside of the lid, just over the stub links
    wall: 0.93,          // [R] E: thickness of the side walls
    end12: 13.2,         // the long piece's end
    end6: -15.05,        // the short piece's end, beside the strip, whose own end is a bow that stands out further...
    bow6: [0.35, 0.75],  // ...by this at its sides, and by as much again in its middle
    splitLong: -8.35, splitShort: -8.76,   // the two edges at the split, on the outer bands
    bowLong: 0.46, bowShort: 0.6,          // how far the strip's middle swings toward 6 there
    swingLong: 1.22, swingShort: 1.12, swingDeep: 2.2,   // and how far the flanks' edges do, over this depth below the top
  });
  const TOP = COVER.top + COVER.step, W = COVER.half, G = COVER.strip;
  const CORONET = size.own('clasp', 'CORONET', { h: 4.75, at: -3.6, up: 0.4, ball: 1.32, grow: 0 });   // NOT IN DIMS: K, 4.85 by 4.45; its balls are bolder than the dial's
  /** [E] the blades: heights by K (-1.9 to -2.9 beyond the cover) if they are 12.4 wide, the rest after E. */
  const BLADE = size.own('clasp', 'BLADE', { half: 6.2, rail: 0.66, u0: -13.5, u1: 26.1, h: -2.45, high: -1.8, low: -3.0, hinge: 0.8 });

  // The stub links: the figures of bracelet.js, which stops at the last screw.
  const LIP_TOP = size.own('bracelet', 'LIP_TOP', 1.3), LIP_UNDER = size.own('bracelet', 'LIP_UNDER', 1.45), CENTRE_GAP = size.own('bracelet', 'CENTRE_GAP', 0.5), EDGE = 0.09, HAIR = size.own('bracelet', 'HAIR', 0.10), HAIR_CENTRE = size.own('bracelet', 'HAIR_CENTRE', 0.12), BURY = 0.3, INK = 0.06;
  const PIN_R = size.own('bracelet', 'PIN_R', 0.18), PINS = size.own('bracelet', 'PINS', [[1.78, 0.5], [1.87, -0.5]]), FLANK_DOME = 0.006;
  const HEAD_R = size.own('bracelet', 'HEAD_R', 1.02), PIN_END_R = size.own('bracelet', 'PIN_END_R', 0.68), SLOT_HALF = size.own('bracelet', 'SLOT_HALF', 0.19), HEAD_RIM = 0.05, HEAD_TOP = 0.055, HEAD_FLOOR = 0.022;
  const STUB_IN = size.own('clasp', 'STUB_IN', 12.3);          // [E] the stubs end here, under the cover

  /** [E] what lies inside the cover: the lining behind the split (its top, its lower edge, and along the clasp its near end and its far
   *  end above and below), the core, the Easylink (half its width, both ends, underside, top; its pins' places, half length and radius), and the
   *  hinge (half its middle barrel, half the tongue on it, the radius of its pin). */
  const INSIDE = size.own('clasp', 'INSIDE', {
    sill: { h: 1.95, low: -1.5, u: [-10.5, -7.6, -8.6] }, core: [5.9, -12.0, 7.7, -1.74, 1.4],
    easy: [6.6, 8.5, 12.0, -1.45, 1.1], easyPins: [9.6, 11.0], easyHalf: 6.85, easyR: 0.5, middle: 2.65, tongue: 2.6, pinR: 0.66,
  });

  const clamp01 = (t) => Math.min(1, Math.max(0, t)), lerp = (a, b, t) => a + (b - a) * t;
  const range = (a, b, step) => { const n = Math.max(1, Math.ceil(Math.abs(b - a) / step)); return Array.from({ length: n + 1 }, (_, i) => lerp(a, b, i / n)); };

  // ---------------------------------------------------------------------------------------------------------------------
  // The band's middle line, and what is laid on it
  // ---------------------------------------------------------------------------------------------------------------------

  /**
   * The middle line in the clasp's flat frame: at(u) -> { y, o, c, s }, a point and the direction there. Between the screws it is
   * the curve of a link 33 long; past the 12 o'clock screw it runs on through that half's last link to the screw before it.
   */
  function middleLine({ halves, tilt }) {
    const turn = halves.map(h => Math.abs(h.turns[h.turns.length - 1]));     // at the clasp's 12 and 6 o'clock screws
    const own = knuckleLink({ pitch: 2 * PIN, r: R, gap: BAND.endGap, bendA: turn[1], bendB: turn[0] });
    const L = halves[0], N = L.pins.length - 1, before = Math.abs(L.turns[N - 2]);
    const last = knuckleLink({ pitch: BAND.pitch, r: R, gap: BAND.endGap, bendA: before, bendB: turn[0] });
    const mid = (f) => (v) => (f.top(v) + f.under(v)) / 2, a = mid(own), b = mid(last), ct = Math.cos(tilt), st = Math.sin(tilt);
    const raw = (u) => {
      if (u <= PIN) return [u, a(u + PIN)];
      const v = BAND.pitch - (u - PIN), c = Math.cos(L.heading[N - 1]), s = Math.sin(L.heading[N - 1]), p = L.pins[N - 1], z = b(v);
      const dy = p[0] + v * c - z * s - L.seam[0], dz = p[1] + v * s + z * c - L.seam[1];
      return [dy * ct + dz * st, dy * st - dz * ct];
    };
    const at = (u) => {
      const e = 0.01, m = Math.min(u, PIN + BAND.pitch - e), p = raw(m - e), q = raw(m + e), l = Math.hypot(q[0] - p[0], q[1] - p[1]), w = raw(m);
      const c = (q[0] - p[0]) / l, s = (q[1] - p[1]) / l;
      return { y: w[0] + (u - m) * c, o: w[1] + (u - m) * s, c, s };
    };
    return { at, turn };
  }

  /** The bins, one for each finish, and the two ways to fill them. */
  function workshop(line) {
    const bins = {}, seen = { low: 0, high: 0 };
    const now = { piece: 'cover', joint: false };      // which piece of the clasp is being made, and whether it only closes a joint: for the clasp taken apart (apart.js)
    const put = (name, ...list) => { for (const g of list.flat(Infinity)) { Object.assign(g.userData, now); (bins[name] ||= []).push(g); } };
    const lay = (u, h) => { const p = line.at(u); return [p.y - h * p.s, p.o + h * p.c]; };

    /** A grid of ni by nj points, at(i, j) -> [x, u, h, nx, nu, nh, grey]. The triangles are wound to agree with the normals. */
    function sheet(name, ni, nj, at) {
      const n = ni * nj, pos = new Float32Array(n * 3), nor = new Float32Array(n * 3), uv = new Float32Array(n * 2), col = new Float32Array(n * 3), idx = [];
      for (let i = 0, k = 0; i < ni; i++) for (let j = 0; j < nj; j++, k++) {
        const [x, u, h, nx, nu, nh, grey = 1] = at(i, j), p = line.at(u), l = Math.hypot(nx, nu, nh) || 1;
        pos.set([x, p.y - h * p.s, p.o + h * p.c], k * 3);
        nor.set([nx / l, (nu * p.c - nh * p.s) / l, (nu * p.s + nh * p.c) / l], k * 3);
        uv.set([u / BRUSH_TILE, (Math.abs(nx) > 0.7 * l ? h : x) / BRUSH_TILE], k * 2);
        col.fill(grey, k * 3, k * 3 + 3);
        seen.low = Math.min(seen.low, h); seen.high = Math.max(seen.high, h);
      }
      const tri = (a, b, c) => {
        const d = (k, q, m) => pos[k * 3 + q] - pos[m * 3 + q], u = [0, 1, 2].map(q => d(b, q, a)), v = [0, 1, 2].map(q => d(c, q, a));
        const m = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]];
        if (Math.hypot(...m) < 1e-9) return;
        const s = [0, 1, 2].reduce((t, q) => t + m[q] * (nor[a * 3 + q] + nor[b * 3 + q] + nor[c * 3 + q]), 0);
        if (s >= 0) idx.push(a, b, c); else idx.push(a, c, b);
      };
      for (let i = 0; i < ni - 1; i++) for (let j = 0; j < nj - 1; j++) { const a = i * nj + j; tri(a, a + nj, a + nj + 1); tri(a, a + nj + 1, a + 1); }
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
      g.setAttribute('normal', new THREE.BufferAttribute(nor, 3));
      g.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
      g.setAttribute('color', new THREE.BufferAttribute(col, 3));
      g.setIndex(idx);
      put(name, g);
    }

    /** A pin or barrel across the clasp about (u, h), its ends eased. */
    function barrel(name, x0, x1, u, h, r, { grey = 1, segs = 32, ease = 0.1 } = {}) {
      const e = Math.min(ease, r / 3), end = (s) => range(0, 1, 0.25).map(t => [s < 0 ? x0 + e * (1 - Math.sin(Q * t)) : x1 - e * (1 - Math.sin(Q * t)), r - e * (1 - Math.cos(Q * t)), s * Math.sin(Q * t), Math.cos(Q * t)]);
      const run = [[x0, 0, -1, 0], ...end(-1).reverse(), ...end(1), [x1, 0, 1, 0]];
      sheet(name, run.length, segs + 1, (i, j) => { const a = 2 * Math.PI * j / segs, [x, q, nx, nr] = run[i]; return [x, u + q * Math.cos(a), h + q * Math.sin(a), nx, nr * Math.cos(a), nr * Math.sin(a), typeof grey === 'function' ? grey(a) : grey]; });
    }

    /**
     * A flat bar along the clasp: x to +-half, u0 to u1, h0 to h1, its plan corners rounded by rc, every edge by r.
     * face: the bin of its two broad faces; edge: of its sides and ends. grey(x, u, nh) or a number.
     */
    function plate(face, edge, half, u0, u1, h0, h1, { rc = 0.8, r = 0.1, grey = 1, x = 0 } = {}) {
      const hm = (h0 + h1) / 2, t = (h1 - h0) / 2, rows = [], nc = 6, tone = typeof grey === 'function' ? grey : () => grey;
      const arc = range(0, 1, 1 / nc).map(f => ({ d: rc * (1 - Math.cos(Q * f)), i: rc * (1 - Math.sin(Q * f)), a: Q * (1 - f) }));
      const mid = range(u0 + rc, u1 - rc, 0.9).slice(1, -1).map(u => ({ u, i: 0, a: 0 }));
      rows.push(...arc.map(q => ({ u: u0 + q.d, i: q.i, a: -q.a })), ...mid, ...arc.map(q => ({ u: u1 - q.d, i: q.i, a: q.a })).reverse());
      const cs = range(0, 1, 1 / 4).map(f => Q * f);
      for (const s of [-1, 1]) {
        sheet(face, rows.length, 5, (i, j) => { const q = rows[i], w = half - q.i - r, xx = x + w * (j / 2 - 1), u = q.u - r * Math.sin(q.a); return [xx, u, hm + s * t, 0, 0, s, tone(xx, u, s)]; });
        for (const side of [-1, 1]) sheet(edge, rows.length, cs.length + 1, (i, j) => {
          const q = rows[i], b = j < cs.length ? cs[cs.length - 1 - j] : 0, inn = r * (1 - Math.cos(b)), cx = Math.cos(q.a), su = Math.sin(q.a);
          const h = j < cs.length ? hm + s * (t - r + r * Math.sin(b)) : hm, xx = x + side * (half - q.i - inn * cx), u = q.u - inn * su;
          return [xx, u, h, side * cx * Math.cos(b), su * Math.cos(b), s * Math.sin(b), tone(xx, u, 0)];
        });
        // the straight middle of each end, between its two rounded corners
        for (const [row, dir] of [[rows[0], -1], [rows[rows.length - 1], 1]]) sheet(edge, 2, cs.length + 1, (i, j) => {
          const b = j < cs.length ? cs[cs.length - 1 - j] : 0, xx = x + (i ? 1 : -1) * (half - rc), h = j < cs.length ? hm + s * (t - r + r * Math.sin(b)) : hm;
          return [xx, row.u - dir * r * (1 - Math.cos(b)), h, 0, dir * Math.cos(b), s * Math.sin(b), tone(xx, row.u, 0)];
        });
      }
    }
    return { bins, seen, now, put, lay, sheet, barrel, plate };
  }

  // ---------------------------------------------------------------------------------------------------------------------
  // The cover
  // ---------------------------------------------------------------------------------------------------------------------

  /** An open run through the corners [x, h, radius]: points with the direction of travel; the steel lies to the right of it. */
  function route(pts, n = 5) {
    const out = [], add = (p, d, k) => out.push({ x: p[0], h: p[1], tx: d[0], th: d[1], nx: -d[1], nh: d[0], k });
    const dir = (p, q) => { const l = Math.hypot(q[0] - p[0], q[1] - p[1]); return [(q[0] - p[0]) / l, (q[1] - p[1]) / l]; };
    pts.forEach((p, i) => {
      if (i === 0) return add(p, dir(p, pts[1]), 0);
      const u = dir(pts[i - 1], p);
      if (i === pts.length - 1) return add(p, u, i);
      const v = dir(p, pts[i + 1]), a = Math.atan2(u[0] * v[1] - u[1] * v[0], u[0] * v[0] + u[1] * v[1]), sg = Math.sign(a), r = p[2], l = r * Math.tan(Math.abs(a) / 2);
      const from = [p[0] - u[0] * l, p[1] - u[1] * l], m = [from[0] - sg * u[1] * r, from[1] + sg * u[0] * r];
      for (let k = 0; k <= n; k++) {
        const c = Math.cos(a * k / n), s = Math.sin(a * k / n), e = [from[0] - m[0], from[1] - m[1]];
        add([m[0] + e[0] * c - e[1] * s, m[1] + e[0] * s + e[1] * c], [u[0] * c - u[1] * s, u[0] * s + u[1] * c], i);
      }
    });
    return out;
  }

  /** Points put into the straight runs of a route: ticks(a, b) gives the shares of the way between two of its points. */
  function fill(run, ticks) {
    const out = [run[0]];
    for (let i = 1; i < run.length; i++) {
      const a = run[i - 1], b = run[i];
      if (Math.hypot(b.x - a.x, b.h - a.h) > 0.45) for (const t of ticks(a, b)) out.push({ ...a, x: lerp(a.x, b.x, t), h: lerp(a.h, b.h, t), k: a.k + 0.5 });   // k tells the corners from what lies between
      out.push(b);
    }
    return out;
  }

  const bowed = (x) => 1 - Math.min(1, Math.abs(x) / G) ** 2;
  const onStrip = (x) => 1 - smooth((Math.abs(x) - G) / 0.3);
  /** The swing of a side wall's edge, through its whole thickness, below the top edge, 0 to 1: a quarter of an ellipse, then straight on toward the wrist. */
  const swing = (x, h) => smooth((Math.abs(x) - W + COVER.wall + 0.6) / 0.5) * Math.sqrt(1 - (1 - clamp01((COVER.top - h) / COVER.swingDeep)) ** 2);
  /** A round of radius r at a wall's lower corner: how far the end is drawn in at h. */
  const corner = (h, rim, r) => { const t = clamp01((rim + r - h) / r) * 0.985; return r * (1 - Math.sqrt(1 - t * t)); };

  /** The two pieces. a, b: their ends as u(x, h), toward 6 and toward 12. roll: [on the outer bands and flanks, on the strip], how far
   *  each edge is rolled, along and down. dark: the end faces the other piece. */
  const PIECES = [
    { name: 'tab', rim: COVER.rim[0],
      a: { at: (x, h) => COVER.end6 - onStrip(x) * (COVER.bow6[0] + COVER.bow6[1] * bowed(x)) + corner(h, COVER.rim[0], 0.6), roll: [[0.12, 0.1], [0.55, 0.42]] },
      b: { at: (x, h) => COVER.splitShort - onStrip(x) * COVER.bowShort * bowed(x) - COVER.swingShort * swing(x, h) - corner(h, COVER.rim[0], 0.12), roll: [[0.07, 0.06], [0.1, 0.08]], dark: true } },
    { name: 'long', rim: COVER.rim[1],
      a: { at: (x, h) => COVER.splitLong - onStrip(x) * COVER.bowLong * bowed(x) - COVER.swingLong * swing(x, h) + corner(h, COVER.rim[1], 0.5), roll: [[0.14, 0.12], [0.5, 0.3]], dark: true },
      b: { at: (x, h) => COVER.end12 - corner(h, COVER.rim[1], 0.6), roll: [[0.12, 0.1], [0.16, 0.12]] } },
  ];

  function buildCover(S) {
    const { ceiling, wall } = COVER;
    for (const part of PIECES) {
      // Half the cross-section, from the middle of the strip out over its step, down the flank, round the rim and back under the lid.
      const pts = [[0, TOP], [G, TOP, 0.06], [G + 0.05, COVER.top - 0.1, 0.03], [G + 0.32, COVER.top, 0.08], [W, COVER.top, 0.1], [W, part.rim, 0.16], [W - wall, part.rim, 0.16], [W - wall, ceiling, 0.3], [0, ceiling]];
      const even = (n) => Array.from({ length: n - 1 }, (_, i) => (i + 1) / n), early = (n) => even(n).map(t => t ** 1.7);
      const half = fill(route(pts), (a, b) => (Math.abs(a.th) > 0.9 && a.x > W - 0.1 ? early(16) : even(Math.max(2, Math.ceil(Math.hypot(b.x - a.x, b.h - a.h) / 0.4)))));
      // The strip and the bands are not dead flat across: a hair of a crown, or a whole face mirrors one spot of the room.
      for (const p of half) if (p.x < G - 0.1 && p.h > TOP - 0.01) { p.h += 0.05 * bowed(p.x); p.nx = 0.1 * p.x / (G * G); }
      const cut = (k) => half.findIndex(p => p.k === k), kStrip = cut(1), kBand = half.map(p => p.k).lastIndexOf(3), kEdge = cut(4), kRim = cut(5), kInner = half.map(p => p.k).lastIndexOf(6);
      for (const sg of [1, -1]) {
        const sec = half.map(p => ({ ...p, x: sg * p.x, nx: sg * p.nx, tx: sg * p.tx }));
        const ends = sec.map((p, i) => {
          const inside = i > kInner, w = onStrip(p.x) * (p.h > COVER.top - 0.2 ? 1 : 0);
          return ['a', 'b'].map((e) => {
            const f = part[e].at, d = 0.004, slope = (f(p.x + d * p.tx, p.h + d * p.th) - f(p.x - d * p.tx, p.h - d * p.th)) / (2 * d);
            const [o, s] = part[e].roll, roll = [0, 1].map(k => (inside ? 0.03 : lerp(o[k], s[k], w)));
            return { u: f(p.x, p.h), slope: Math.max(-6, Math.min(6, slope)), roll };
          });
        });
        const nr = 6, nm = part.name === 'long' ? 26 : 10, rows = nr * 2 + 2 + nm - 1;
        const at = (i, j) => {
          const p = sec[i], [a, b] = ends[i], low = j <= nr, high = j >= nr + nm;
          if (!low && !high) { const t = (j - nr) / nm; return [p.x, lerp(a.u + a.roll[0], b.u - b.roll[0], t), p.h, p.nx, 0, p.nh]; }
          const e = low ? a : b, dir = low ? -1 : 1, f = Q * (low ? 1 - j / nr : (j - nr - nm) / nr), [w, d] = e.roll, l = Math.hypot(1, e.slope);
          const inn = d * (1 - Math.cos(f)), out = Math.sin(f) / w, up = Math.cos(f) / d, along = -dir * e.slope / l;   // the end's own outward direction lies square to its edge
          return [p.x - p.nx * inn, e.u - dir * w * (1 - Math.sin(f)), p.h - p.nh * inn, p.nx * up + p.tx * along * out, dir * out / l, p.nh * up + p.th * along * out];
        };
        const shade = (i, j) => (part[j < nr ? 'a' : 'b'].dark && (j === 0 || j === rows - 1) ? 0.5 : 1);
        const strips = [['strip', 0, kStrip + 2], ['edges', kStrip + 2, kBand], ['brushed', kBand, kEdge], ['flank', kEdge, kRim], ['edges', kRim, kInner], ['inside', kInner, sec.length - 1]];
        for (const [bin, i0, i1] of strips) S.sheet(bin, i1 - i0 + 1, rows, (i, j) => {
          const p = sec[i0 + i], q = at(i0 + i, j);
          return [...q, bin === 'inside' ? lerp(0.85, 0.5, clamp01((p.h - part.rim) / 2)) : shade(i0 + i, j)];
        });
        // The end faces: the section itself, closed along the middle, on the end's own surface.
        for (const [e, j] of [['a', 0], ['b', rows - 1]]) {
          const ring = sec.map((_, i) => at(i, j)), flat = ring.map(p => new THREE.Vector2(p[0], p[2])), f = part[e].at, dir = e === 'a' ? -1 : 1, d = 0.01;
          for (const t of THREE.ShapeUtils.triangulateShape(flat, [])) S.sheet(part[e].dark ? 'dark' : 'edges', 2, 2, (a, b) => {
            const [x, u, h] = ring[t[a ? 1 + b : 0]], sx = clamp01(1) * (f(x + d, h) - f(x - d, h)) / (2 * d);
            return [x, u, h, -dir * Math.max(-2, Math.min(2, sx)), dir, 0, part[e].dark ? INK : 0.8];
          });
        }
      }
    }
    // What the split shows: a dark sheet inside the lid and the walls themselves, so that no light comes through it from any side [K];
    // toward the wrist that is lined with steel.
    const sill = [[0, INSIDE.sill.h], [W - 0.17, INSIDE.sill.h, 0.12], [W - 0.17, INSIDE.sill.low]], lined = sill.map(([x, h, r]) => [x ? x - 0.08 : 0, h - 0.08 * (h > 0 ? 1 : 0), r]);
    for (const sg of [1, -1]) for (const [bin, pts, face, grey] of [['dark', sill, 1, INK], ['inside', lined, -1, 0.5]]) {
      const run = route(pts);
      S.sheet(bin, run.length, 5, (i, j) => { const p = run[i], low = smooth((1.6 - p.h) / 1.2); return [sg * p.x, lerp(INSIDE.sill.u[0], lerp(INSIDE.sill.u[1], INSIDE.sill.u[2], low), j / 4), p.h, sg * face * p.nx, 0, face * p.nh, grey]; });
    }
  }

  /** The coronet in relief on the long piece's strip, laid on its curve, balls toward the split. */
  function buildCoronet(S, line) {
    const flat = coronetSolid({ h: CORONET.h, z0: -0.06, z1: CORONET.up, shoulder: 0.05, grow: CORONET.grow, n: 12 }), geos = [flat];
    for (const [x, y, r0] of coronet(CORONET.h, 0, 0, 4).balls) {
      const r = r0 * CORONET.ball;
      geos.push(new THREE.SphereGeometry(r, 26, 14, 0, 2 * Math.PI, 0, Q * 1.25).rotateX(Q).translate(x, y, CORONET.up - r * 0.62).toNonIndexed());
    }
    for (const g of geos) {
      const p = g.attributes.position, n = g.attributes.normal;
      for (let i = 0; i < p.count; i++) {      // half a turn about its own axis, then onto the strip
        const x = -p.getX(i), u = CORONET.at - p.getY(i), h = TOP + 0.05 * bowed(x) + p.getZ(i), q = line.at(u), nu = -n.getY(i), nh = n.getZ(i);
        p.setXYZ(i, x, q.y - h * q.s, q.o + h * q.c);
        n.setXYZ(i, -n.getX(i), nu * q.c - nh * q.s, nu * q.s + nh * q.c);
      }
      g.setAttribute('color', new THREE.BufferAttribute(new Float32Array(p.count * 3).fill(1), 3));
    }
    S.put('coronet', geos);
  }

  // ---------------------------------------------------------------------------------------------------------------------
  // The stub links: bracelet.js's own construction, from the last screw in under the cover
  // ---------------------------------------------------------------------------------------------------------------------

  /** Flat triangles, three [x, y, z] corners each, in one grey. */
  function facets(tris, grey = 1) {
    const n = tris.length, g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(tris.flat()), 3));
    g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(n * 2), 2));
    g.setAttribute('color', new THREE.BufferAttribute(new Float32Array(n * 3).fill(grey), 3));
    g.computeVertexNormals();
    g.setIndex(Array.from({ length: n }, (_, i) => i));
    return g;
  }

  /** The walls and ends of a [y, o] polygon pushed from xa to xb: a dark filler. */
  function filler(poly, xa, xb) {
    const q = polyArea(poly) < 0 ? poly.slice().reverse() : poly, t = [];
    q.forEach((a, i) => {
      const b = q[(i + 1) % q.length];
      t.push([xa, ...a], [xb, ...a], [xb, ...b], [xa, ...a], [xb, ...b], [xa, ...b]);
      if (i > 0 && i < q.length - 1) t.push([xb, ...q[0]], [xb, ...a], [xb, ...b], [xa, ...q[0]], [xa, ...b], [xa, ...a]);
    });
    return facets(t, INK);
  }

  const quad = (list, a, b, c, d) => list.push(a, b, c, a, c, d);
  const spot = (r, t, x) => [x, r * Math.cos(t), r * Math.sin(t)];

  /** The hairline round a pin's end, a dark ring from r out, on the plane x = 0 and facing +X. */
  function ringLine(dark, r, w, segs) {
    for (let i = 0; i < segs; i++) {
      const a = 2 * Math.PI * i / segs, b = 2 * Math.PI * (i + 1) / segs;
      quad(dark, spot(r + w, a, -0.02), spot(r + w, b, -0.02), spot(r, b, 0.02), spot(r, a, 0.02));
    }
  }

  /** A slotted screw head on the plane x = 0, facing +X, its slot at `turn` from the band's direction. */
  function screwHead(turn, segs = 48) {
    const steel = [], dark = [], r1 = HEAD_R - HEAD_RIM, a0 = Math.asin(SLOT_HALF / r1), c = Math.cos(turn), s = Math.sin(turn);
    const at = (u, v, x) => [x, u * c - v * s, u * s + v * c], n = segs / 2;
    for (const sg of [1, -1]) {
      const rim = Array.from({ length: n + 1 }, (_, i) => { const a = (sg > 0 ? 0 : Math.PI) + a0 + (Math.PI - 2 * a0) * i / n; return [Math.cos(a), Math.sin(a)]; });
      for (let i = 0; i < n; i++) {
        const p = rim[i], q = rim[i + 1], on = (k, r, x) => at(r * k[0], r * k[1], x);
        steel.push(at(0, sg * SLOT_HALF, HEAD_TOP), on(p, r1, HEAD_TOP), on(q, r1, HEAD_TOP));
        quad(steel, on(p, HEAD_R, HEAD_FLOOR), on(q, HEAD_R, HEAD_FLOOR), on(q, r1, HEAD_TOP), on(p, r1, HEAD_TOP));
        quad(steel, on(p, HEAD_R, -0.1), on(q, HEAD_R, -0.1), on(q, HEAD_R, HEAD_FLOOR), on(p, HEAD_R, HEAD_FLOOR));
      }
      const u = r1 * Math.cos(a0), v = sg * SLOT_HALF;
      quad(dark, at(-u, v, HEAD_FLOOR), at(u, v, HEAD_FLOOR), at(u, v, HEAD_TOP), at(-u, v, HEAD_TOP));
    }
    const l = HEAD_R - 0.01;
    quad(dark, at(-l, -SLOT_HALF, HEAD_FLOOR), at(l, -SLOT_HALF, HEAD_FLOOR), at(l, SLOT_HALF, HEAD_FLOOR), at(-l, SLOT_HALF, HEAD_FLOOR));
    ringLine(dark, HEAD_R, 0.05, segs);
    return { steel: facets(steel), dark: facets(dark, INK) };
  }

  /** The other end of the same screw, a plain round flush with the side. */
  function pinEnd(segs = 40) {
    const steel = [], dark = [], r = PIN_END_R, top = 0.04;
    for (let i = 0; i < segs; i++) {
      const a = 2 * Math.PI * i / segs, b = 2 * Math.PI * (i + 1) / segs;
      steel.push([top, 0, 0], spot(r - 0.04, a, top), spot(r - 0.04, b, top));
      quad(steel, spot(r, a, 0), spot(r, b, 0), spot(r - 0.04, b, top), spot(r - 0.04, a, top));
    }
    ringLine(dark, r, 0.05, segs);
    return { steel: facets(steel), dark: facets(dark, INK) };
  }

  /** Grey along the centre piece where its polish rolls over into the open gap: black just past the edge, deep shade below. */
  function rolled(poly, d, up) {
    const nor = normals2(poly), [a, b] = [34, 50];
    return poly.map((_, i) => {
      const out = nor[i][0] * d[0] + nor[i][1] * d[1], t = Math.atan2(out, nor[i][0] * up[0] + nor[i][1] * up[1]) / DEG;
      if (t < a - 5 || out < 0) return 1;
      return 1 - (1 - (0.03 + 0.27 * smooth((t - b) / 6))) * smooth((t - a + 5) / 5) * (1 - smooth((t - 105) / 60));
    });
  }

  /** The stub at one end: e = 1 at 12 o'clock, -1 at 6. */
  function buildStub(S, line, e) {
    const p = line.at(e * PIN), lay = (u, h) => S.lay(e * u, h), turned = (poly) => (polyArea(poly) < 0 ? poly.reverse() : poly);
    // Outer bars: a round about the screw, then a link's thickness along the line to a square end out of sight.
    const a0 = Math.atan2(p.c, -p.s), us = range(PIN, STUB_IN, 0.4), outer = [];
    for (const u of us) outer.push(lay(u, R));
    for (const u of [...us].reverse()) outer.push(lay(u, -R));
    for (let i = 1; i < 28; i++) { const a = a0 - e * (Math.PI - Math.PI * i / 28); outer.push([p.y + R * Math.cos(a), p.o + R * Math.sin(a)]); }
    const bar = turned(outer.slice());
    // Centre piece: crisp a gap past the round of the last link's centre bar, its corners rolled as a link's are.
    const start = PIN - R - CENTRE_GAP, cu = range(start, STUB_IN, 0.5);
    const centre = turned(densify(roundCorners([...cu.map((u, i) => [...lay(u, R), i ? 0 : LIP_TOP, 22]), ...[...cu].reverse().map((u, i) => [...lay(u, -R), i === cu.length - 1 ? LIP_UNDER : 0, 22])]), 0.4));
    const q = line.at(e * start), shade = rolled(centre, [e * q.c, e * q.s], [-q.s, q.c]), uRef = [...lay(PIN - 2, R), e * (PIN - 2)];
    const x0 = (i) => () => ROWS[i].x0, x1 = (i) => () => ROWS[i].x1, bright = sideBright(EDGE, 0, { n: 5, rings: 7 }), down = [q.s, -q.c];
    const c = piece(centre, shade, x0(1), x1(1), { a: sideHair(HAIR_CENTRE), b: sideHair(HAIR_CENTRE), crown: 0.02, nTop: 4, hairGrey: 0.42, uRef, satinUnder: down });
    S.put('centre', c.skin); S.put(S.centreUnder, c.under); S.put('shadow', c.polished);
    for (const i of [0, 2]) {
      const out = i - 1, g = piece(bar.map(v => v.slice()), bar.map(() => 1), x0(i), x1(i), { a: out < 0 ? bright : sideHair(HAIR), b: out > 0 ? bright : sideHair(HAIR), crown: out < 0 ? [0.03, 0.02] : [0.02, 0.03], nTop: 4, hairGrey: 0.42, uRef });
      S.put('brushed', g.skin);
      g.polished.forEach((side, k) => {
        if ((k ? 1 : -1) !== out) { S.put('shadow', side); return; }
        // A flat side with the links' faint dome in its normals, so that it takes the same light as theirs.
        const pos = side.attributes.position, nor = side.attributes.normal, cols = pos.count / g.G.rows, first = out < 0 ? 0 : g.G.m - cols;
        for (let v = 0; v < pos.count; v++) {
          side.attributes.color.setXYZ(v, 1, 1, 1);
          if (!g.G.kinds[first + v % cols].cap) continue;
          const dy = pos.getY(v) - p.y, dz = pos.getZ(v) - p.o, along = Math.min(0, e * (dy * p.c + dz * p.s)), y = dy - e * along * p.c, z = dz - e * along * p.s;
          const fall = 4 * FLANK_DOME / (R * R) * Math.max(0, 1 - (y * y + z * z) / (R * R)), l = Math.hypot(1, fall * y, fall * z);
          nor.setXYZ(v, out / l, fall * y / l, fall * z / l);
        }
        S.put('side', side);
      });
      // Slotted heads on the watch's 9 o'clock side above and its 3 o'clock side below, as on the two joints before this one.
      // Their slots lie as photographed: along the band on K (6 o'clock half), across it on C (12 o'clock half).
      const end = out === e ? screwHead(e > 0 ? 1.45 : 0.1 + Math.atan2(p.s, p.c)) : pinEnd(), x = out * BAND.widthClasp / 2;
      const seat = (geo) => geo.rotateZ(out < 0 ? Math.PI : 0).translate(x, p.y, p.o);
      S.put('side', seat(end.steel)); S.put('dark', seat(end.dark));
    }
    // The pin in the open gap before the centre piece, a dark sheet through its middle, and dark behind the lines between the rows.
    S.now.joint = true;
    for (const [v, h] of PINS) S.barrel(S.centreUnder, ROWS[1].x0 - BURY, ROWS[1].x1 + BURY, e * (PIN - v), h, PIN_R, { grey: 0.9, segs: 20 });
    const slab = (ua, ub, h) => [lay(ua, -h), lay(ub, -h), lay(ub, h), lay(ua, h)];
    S.put('dark', filler(slab(PIN - R + 0.4, start - 0.4, 0.05), ROWS[1].x0 - BURY, ROWS[1].x1 + BURY));
    const disc = Array.from({ length: 24 }, (_, i) => { const a = 2 * Math.PI * i / 24; return [p.y + (R - 0.17) * Math.cos(a), p.o + (R - 0.17) * Math.sin(a)]; });
    for (const s of [-1, 1]) for (const poly of [disc, slab(start - 0.9, STUB_IN + 0.1, 1.05)]) S.put('dark', filler(poly, s * (ROWS[1].x1 - BURY), s * (ROWS[2].x0 + BURY)));
    S.now.joint = false;
  }

  // ---------------------------------------------------------------------------------------------------------------------
  // Inside
  // ---------------------------------------------------------------------------------------------------------------------

  function buildInside(S) {
    const B = BLADE, I = INSIDE, o = B.low + 3.0, tint = (g, grey) => g.setAttribute('color', new THREE.BufferAttribute(new Float32Array(g.attributes.position.count * 3).fill(grey), 3));
    // The outer blade: a channel, open toward the wrist. Its two rails carry the hinge pin in an eye that stands out a little [R] K,
    // and end in a round at 6 o'clock [R] E.
    const eye = 0.95, near = 3.2, lowAt = (u) => B.low - 0.35 * smooth((u - B.u1 + near) / (near - 0.4)), us = range(B.u0, B.u1, 0.45), rail = [];
    for (const u of us) rail.push(S.lay(u, B.high));
    for (let i = 1; i < 12; i++) { const a = Q - Math.PI * i / 12, m = (B.high + lowAt(B.u1)) / 2, r = (B.high - lowAt(B.u1)) / 2; rail.push(S.lay(B.u1 + eye * Math.cos(a), m + r * Math.sin(a))); }
    for (const u of [...us].reverse()) rail.push(S.lay(u, lowAt(u)));
    for (let i = 1; i < 12; i++) { const a = -Q - Math.PI * i / 12, m = (B.high + B.low) / 2, r = (B.high - B.low) / 2; rail.push(S.lay(B.u0 + r * Math.cos(a), m + r * Math.sin(a))); }
    S.now.piece = 'outer blade';
    for (const s of [-1, 1]) {
      const g = extrude(rail, B.rail, { edge: 0.1, center: s * (B.half - B.rail / 2) });
      for (const q of [g.skin, g.capA, g.capB]) S.put('edges', tint(q, 1));
    }
    const inner = B.half - B.rail;
    S.plate('blade', 'edges', inner + 0.1, B.u0, B.u1 - 0.6, -2.12 + o, B.high - 0.02, { rc: 0.3, r: 0.06 });
    // The inner blade, which lies in the channel against the wrist.
    S.now.piece = 'inner blade';
    S.plate('blade', 'edges', inner - 0.12, B.u0 + 1.5, B.u1 - 1.9, -2.78 + o, -2.24 + o, { rc: 1.0, r: 0.14 });
    // The hinge between them, under the last link: three barrels on one pin, whose round heads show in the rails.
    const h = (B.high + lowAt(B.u1)) / 2;
    S.now.piece = 'outer blade';
    for (const [a, b] of [[-inner + 0.05, -I.middle - 0.1], [-I.middle, I.middle], [I.middle + 0.1, inner - 0.05]]) S.barrel('edges', a, b, B.u1, h, B.hinge);
    S.barrel('edges', -B.half - 0.2, B.half + 0.2, B.u1, h, I.pinR, { ease: 0.2 });
    S.now.piece = 'inner blade';
    S.plate('blade', 'edges', I.tongue, B.u1 - 2.3, B.u1 - 0.3, h - 0.3, h + 0.25, { rc: 0.2, r: 0.08 });
    // And the bar at the fold by the 6 o'clock end.
    S.now.piece = 'outer blade';
    S.barrel('edges', -inner + 0.05, inner - 0.05, B.u0 + 0.15, -2.42 + o, 0.56);
    S.plate('blade', 'edges', I.tongue, B.u0 + 0.2, B.u0 + 2.2, -2.62 + o, -2.2 + o, { rc: 0.2, r: 0.08 });
    // The core between the blades and the lid: steel, a little in the shade.
    S.now.piece = 'cover';
    S.plate('inside', 'inside', ...I.core, { rc: 0.4, r: 0.12, grey: 0.6 });
    // The Easylink, folded away by the 12 o'clock stub: a plain link on two pins.
    S.now.piece = 'Easylink';
    S.plate('blade', 'edges', ...I.easy, { rc: 0.5, r: 0.5 });
    for (const u of I.easyPins) S.barrel('edges', -I.easyHalf, I.easyHalf, u, -0.2, I.easyR);
    S.now.piece = 'cover';
  }

  // ---------------------------------------------------------------------------------------------------------------------

  async function buildClasp({ M, F, report, model = null }) {
    const loop = solveBand(), { halves, tilt } = loop, seam = halves[0].seam, line = middleLine(loop);
    const warn = (t) => { if (report) (report.warnings ||= []).push(`clasp: ${t}`); };
    // the centre pieces' wrist side and pins, in the metal of the row where that is gold right through (bracelet.js)
    const gold = size.own('bracelet', 'SOLID_ROW', false) && M?.brushedAO && (model?.material === 'yellow' || model?.material === 'everose');
    const filled = () => {
      const S = workshop(line);
      S.centreUnder = gold ? 'gold' : 'brushed';
      buildCover(S);
      const high = S.seen.high;
      buildStub(S, line, 1);
      buildStub(S, line, -1);
      buildInside(S);
      buildCoronet(S, line);
      return { S, high };
    };
    const { S, high } = filled();

    // The clasp's two screws have to be the last screws of the two halves.
    halves.forEach((L, k) => {
      const pin = L.pins[L.pins.length - 1], e = k ? -1 : 1, p = line.at(e * PIN);
      const y = seam[0] + p.y * Math.cos(tilt) + p.o * Math.sin(tilt), z = seam[1] + p.y * Math.sin(tilt) - p.o * Math.cos(tilt), off = Math.hypot(y - e * pin[0], z - pin[1]);
      if (!(off < 0.02)) warn(`the ${k ? 6 : 12} o'clock half misses its screw by ${off.toFixed(3)}`);
    });
    if (high - R > 1.1) warn(`the cover stands ${(high - R).toFixed(2)} outside the links' line, over 1.1`);
    if (-S.seen.low - R > 2.0) warn(`the blades reach ${(-S.seen.low - R).toFixed(2)} inside the links' line, over 2.0`);

    const dark = new THREE.MeshStandardMaterial({ color: 0x585858, metalness: 0, roughness: 0.95, envMapIntensity: 0.25, vertexColors: true, side: THREE.DoubleSide });
    const finishes = {
      brushed: [M?.brushedAO, 'brushed bands and stub links'], strip: [F?.claspTop, 'polished centre strip'], flank: [F?.linkSide, 'polished flanks of the cover'],
      edges: [F?.claspEdge, 'polished edges and hinges'],
      coronet: [F?.claspTop, 'coronet'], centre: [F?.linkTop, 'stub links, polished centre'], side: [F?.linkSide, 'stub links, polished sides and screws'],
      gold: [gold && golden(twin(M.brushedAO), model.material, null, size.own('finish', 'GOLD', {})[model.material]), 'stub links, brushed gold'],
      blade: [F?.claspBlade, 'blades'], inside: [F?.claspInside, 'inside of the cover'], shadow: [dark, 'sides between the rows'], dark: [dark, 'joint shadows'],
    };
    const group = new THREE.Group(), set = new THREE.Matrix4().makeTranslation(0, seam[0], seam[1]).multiply(new THREE.Matrix4().makeRotationX(tilt)).multiply(new THREE.Matrix4().makeRotationY(Math.PI));
    group.name = 'clasp';
    // Nothing but the screws may lie where the two last links go. al runs along the link away from the clasp, b across it.
    let hits = 0, broken = 0, triangles = 0;
    const m = 0.03, ends = [1, -1].map((e, k) => ({ e, p: line.at(e * PIN), a: line.turn[k] / 2 }));
    const trespass = (x, y, o) => ends.some(({ e, p, a }) => {
      const dy = (y - p.y) * e, dz = o - p.o, d = Math.atan2(e * p.s, p.c) - a, al = dy * Math.cos(d) + dz * Math.sin(d), q = line.at(PIN + al);
      const b = e > 0 ? (o - q.o) * q.c - (y - q.y) * q.s : dz * Math.cos(d) - dy * Math.sin(d);     // the 12 o'clock link's own bow counts: the blades run close under it
      if (Math.abs(x) < ROWS[1].x1 - 0.02) return Math.hypot(dy, dz) < R + m || (al > 0 && al < 4 && Math.abs(b) < R - 0.1);
      return Math.abs(x) < ROWS[2].x1 - 0.1 && al > R + BAND.endGap && al < 4 && Math.abs(b) < R - 0.1;
    });
    for (const [name, list] of Object.entries(S.bins)) {
      const [material, what] = finishes[name];
      if (!material && M && F) warn(`finish.js has no material for the ${what}`);
      const geo = merge(list.map(g => (g.index ? g.toNonIndexed() : g))), p = geo.attributes.position;
      for (let i = 0; i < p.count; i++) {
        const x = p.getX(i), y = p.getY(i), o = p.getZ(i);
        if (!Number.isFinite(x + y + o + geo.attributes.normal.getX(i))) broken++;
        else if (name !== 'dark' && name !== 'side' && trespass(x, y, o)) hits++;
      }
      triangles += p.count / 3;
      const mesh = new THREE.Mesh(geo.applyMatrix4(set), material);
      mesh.name = `clasp: ${what}`;
      mesh.castShadow = name !== 'dark'; mesh.receiveShadow = true;
      group.add(mesh);
    }
    if (broken) warn(`${broken} points are not numbers`);
    if (hits) warn(`${hits} points sit where a last link goes`);
    if (triangles > 150000) warn(`${triangles} triangles, over 150000`);
    if (report) report.clasp = {
      size: { length: +(COVER.end12 - PIECES[0].a.at(0, 2)).toFixed(2), width: 2 * W, thickness: +(high - S.seen.low).toFixed(2), pinToPin: 2 * PIN },
      triangles, meshes: group.children.length, outsideLinks: +(high - R).toFixed(2),
    };
    /** For the watch taken apart (apart.js): the clasp in pieces, made anew, each shape with the material it wears here. */
    const apart = () => ({ at: set, shapes: Object.entries(filled().S.bins).flatMap(([name, list]) => list.map((g) => [g, finishes[name][0]])) });
    return { group, apart };
  }

  return { buildClasp };
};
