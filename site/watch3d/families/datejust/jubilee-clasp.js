// The folding Oysterclasp of the Datejust 41 on its Jubilee bracelet, closed as worn: everything between the last pins of the two
// halves, both of which it holds. Two dealers' pictures show it (C: a 126300 and a 126334): the cover is the one the Oyster
// bracelet has, so its shape and the way it is built are those of clasp.js, whose tools are repeated here because that file gives none
// of them out. What is the Jubilee's own is how the links meet it. At 6 o'clock three lugs stand out from under the cover in
// rows 1, 3 and 5 and hold the last pin between the beads of rows 2 and 4, before the bowed end of the strip. At 12 o'clock the last pin
// lies inside the cover: the last link shows almost whole, the last two beads are half under the lid. The blades' hinge stands
// out under the links there, as on the Oyster [C].
//
// Frame: x across, + to 9 o'clock; u along the pins' line, 0 where the two halves' reckoning meets, + to 12; h square to that line, + away
// from the wrist. Between its pins the clasp is one stiff arc; past the 12 o'clock one the line runs on through the links' pins.
// lay() turns (x, u, h) into the clasp's flat frame (x, y, o), and one matrix sets that in the watch.
import * as THREE from '../../vendor/three.module.js';
import { BRUSH_TILE, extrude, merge } from '../../kit/geo.js';
import { smooth } from '../../kit/link.js';
import { coronet, coronetSolid } from './coronet.js';
import jubilee from './jubilee.js';

/** The part file for one size of the Datejust (size.js): what it exports is made from that size's measurements. */
export default (size) => {
  const { JUB, bar, filler, halfWidth, pinEnd, pinsOf, rowsAt, solveJubilee } = size.part(jubilee);

  const [U12, U6] = JUB.claspEnds, UP = JUB.pinUp, CREST = JUB.rise - UP + JUB.radius, Q = Math.PI / 2;   // CREST: the beads' tops over the pin line
  const ROWS = rowsAt(halfWidth(pinsOf(1) * JUB.pitch));

  /** The cover, mm. Its plan is clasp.js's, measured there; its heights are over the pins, which lie lower in a Jubilee's links. */
  const COVER = size.own('jubilee-clasp', 'COVER', {
    half: 8.87,          // half its width: 17.75 across. It is wider than the links (15.6)
    strip: 4.4,          // half the raised centre strip: as wide as the three inner rows [C]
    top: 2.6,            // [E] the outer bands' tops, 0.6 over the beads'
    step: 0.27,          // the strip above them
    rim: [-1.3, -1.5],   // [E] the walls' edge toward the wrist, on the short piece and on the long one
    ceiling: 2.09,       // [E] underside of the lid, just over the beads
    wall: 0.93,          // thickness of the side walls
    end12: 13.2,         // the long piece's end
    end6: -15.05,        // the short piece's end, beside the strip, whose own end is a bow that stands out further...
    bow6: [0.35, 0.75],  // ...by this at its sides, and by as much again in its middle
    splitLong: -8.35, splitShort: -8.76,   // the two edges at the split, on the outer bands
    bowLong: 0.46, bowShort: 0.6,          // how far the strip's middle swings toward 6 there
    swingLong: 1.22, swingShort: 1.12, swingDeep: 2.2,   // and how far the flanks' edges do, over this depth below the top
  });
  const TOP = COVER.top + COVER.step, W = COVER.half, G = COVER.strip;
  const CORONET = size.own('jubilee-clasp', 'CORONET', { h: 4.75, at: -3.6, up: 0.4, ball: 1.32 });   // as on the Oyster's
  /** [R] C: how far the hinge stands out. [E] the rest, after the Oyster's; close under the links, which are flat there. */
  const BLADE = size.own('jubilee-clasp', 'BLADE', { half: 6.2, rail: 0.66, u0: -13.5, u1: 26.1, high: -1.1, low: -2.3, hinge: 0.8 });
  /** The lugs that hold the last pins. [R] C: a round of 1.25 to 1.35 that reaches 1.4 past the pin; [E] how high its middle lies. */
  const LUG = size.own('jubilee-clasp', 'LUG', { r: 1.3, at: [0.06, 1.3 - UP], back: 3.4, corner: 0.3 });
  const INK = 0.06;

  const clamp01 = (t) => Math.min(1, Math.max(0, t)), lerp = (a, b, t) => a + (b - a) * t;
  const range = (a, b, step) => { const n = Math.max(1, Math.ceil(Math.abs(b - a) / step)); return Array.from({ length: n + 1 }, (_, i) => lerp(a, b, i / n)); };

  /** The pins' line in the clasp's flat frame: at(u) -> { y, o, c, s }, a point and the direction there. */
  function claspLine({ halves, tilt }) {
    const long = U12 + U6, um = (U12 - U6) / 2, rr = long / 2 / Math.sin(JUB.claspBow), low = Math.sqrt(rr * rr - long * long / 4);
    const arc = (u) => [u, Math.sqrt(rr * rr - (u - um) ** 2) - low];
    const L = halves[0], ct = Math.cos(tilt), st = Math.sin(tilt), P = JUB.pitch;
    const pins = L.pins.slice(-9).reverse().map(([y, z]) => { const dy = y - L.seam[0], dz = z - L.seam[1]; return [dy * ct + dz * st, dy * st - dz * ct]; });
    // A curve through the pins, its direction at each the mean of the two links it joins; at the clasp's own pin the arc's.
    const way = pins.map((p, i) => { const a = pins[Math.max(0, i - 1)], b = pins[Math.min(pins.length - 1, i + 1)], l = Math.hypot(b[0] - a[0], b[1] - a[1]); return i ? [(b[0] - a[0]) / l, (b[1] - a[1]) / l] : [Math.cos(JUB.claspBow), -Math.sin(JUB.claspBow)]; });
    const raw = (u) => {
      if (u <= U12) return arc(u);
      const v = Math.min(pins.length - 1.0001, (u - U12) / P), i = Math.floor(v), t = v - i, t2 = t * t, t3 = t2 * t;
      return [0, 1].map(k => (2 * t3 - 3 * t2 + 1) * pins[i][k] + (t3 - 2 * t2 + t) * P * way[i][k] + (3 * t2 - 2 * t3) * pins[i + 1][k] + (t3 - t2) * P * way[i + 1][k]);
    };
    const at = (u) => { const e = 0.01, p = raw(u - e), q = raw(u + e), l = Math.hypot(q[0] - p[0], q[1] - p[1]), w = raw(u); return { y: w[0], o: w[1], c: (q[0] - p[0]) / l, s: (q[1] - p[1]) / l }; };
    return { at };
  }

  /** The bins, one for each finish, and the two ways to fill them. */
  function workshop(line) {
    const bins = {}, seen = { low: 0, high: 0 };
    const now = { piece: 'cover', joint: false };      // which piece of the clasp is being made, and whether it only closes a joint: for the clasp taken apart (apart.js)
    const put = (name, ...list) => { for (const g of list.flat(Infinity)) { Object.assign(g.userData, { piece: now.piece, joint: now.joint || !!g.userData.joint }); (bins[name] ||= []).push(g); } };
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
  // The cover, as clasp.js has it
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
            const [x, u, h] = ring[t[a ? 1 + b : 0]], sx = (f(x + d, h) - f(x - d, h)) / (2 * d);
            return [x, u, h, -dir * Math.max(-2, Math.min(2, sx)), dir, 0, part[e].dark ? INK : 0.8];
          });
        }
      }
    }
    // What the split shows: a dark sheet inside the lid and the walls themselves, so that no light comes through it from any side [K];
    // toward the wrist that is lined with steel.
    const sill = [[0, 2.34], [W - 0.17, 2.34, 0.12], [W - 0.17, -1.2]], lined = sill.map(([x, h, r]) => [x ? x - 0.08 : 0, h - 0.08 * (h > 0 ? 1 : 0), r]);
    for (const sg of [1, -1]) for (const [bin, pts, face, grey] of [['dark', sill, 1, INK], ['inside', lined, -1, 0.5]]) {
      const run = route(pts);
      S.sheet(bin, run.length, 5, (i, j) => { const p = run[i], low = smooth((1.9 - p.h) / 1.2); return [sg * p.x, lerp(-10.5, lerp(-7.6, -8.6, low), j / 4), p.h, sg * face * p.nx, 0, face * p.nh, grey]; });
    }
  }

  /** The coronet in relief on the long piece's strip, laid on its curve, balls toward the split. */
  function buildCoronet(S, line) {
    const flat = coronetSolid({ h: CORONET.h, z0: -0.06, z1: CORONET.up, shoulder: 0.05, n: 12 }), geos = [flat];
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
    S.put('strip', geos);
  }

  // ---------------------------------------------------------------------------------------------------------------------
  // The lugs that hold the last pins, and the dark behind them
  // ---------------------------------------------------------------------------------------------------------------------

  /** A lug's outline [y, z] about its pin, +y out toward the links: a round end, a flat top and underside, square under the cover. */
  function lugOutline() {
    const { r, at: [y, z], back } = LUG, turn = (a0, a1, n) => Array.from({ length: n + 1 }, (_, i) => { const a = a0 + (a1 - a0) * i / n; return [y + r * Math.cos(a), z + r * Math.sin(a)]; });
    return [...range(-back, y - 0.3, 0.6).map(v => [v, z - r]), ...turn(-Q, Q, 24), ...range(y - 0.3, -back, 0.6).map(v => [v, z + r])];
  }

  const joint = (g) => { g.userData.joint = true; return g; };
  function buildLugs(S, line, e) {
    const p = line.at(e > 0 ? U12 : -U6), poly = lugOutline(), out = { brushed: [], side: [], inner: [], under: [], dark: [] };
    const shade = poly.map(([y]) => (y < -0.9 ? 0.45 : 1)), uRef = [0, LUG.at[1] + LUG.r, 0];      // in the cover's shade
    for (const i of [0, 2, 4]) bar(i, poly.map(q => q.slice()), shade, () => ROWS[i].x0, () => ROWS[i].x1, uRef, out);
    // The last pin's slotted head, on the 3 o'clock side as on the links before it, its plain end on the other [C]. At 12 both are out of sight.
    if (e < 0) for (const to of [-1, 1]) {
      const end = pinEnd(to > 0, 0.4), seat = (g) => g.rotateZ(to < 0 ? Math.PI : 0).translate(to * ROWS[4].x1, 0, 0);
      out.side.push(seat(end.steel)); out.dark.push(seat(end.dark));
    }
    // Dark from the pin in under the cover, through all five rows.
    const w = ROWS[4].x1 - 0.25;
    out.dark.push(joint(filler([[-LUG.back + 0.2, -0.48], [0.1, -0.48], [0.1, -0.36], [-LUG.back + 0.2, -0.36]], -w, w)));
    const set = new THREE.Matrix4().makeTranslation(0, p.y, p.o).multiply(new THREE.Matrix4().makeRotationX(Math.atan2(p.s, p.c))).multiply(new THREE.Matrix4().makeRotationZ(e < 0 ? Math.PI : 0));
    for (const [key, bin] of [['brushed', 'brushed'], ['side', 'flank'], ['inner', 'strip'], ['under', 'edges'], ['dark', 'dark']]) S.put(bin, out[key].map(g => g.applyMatrix4(set)));
  }

  // ---------------------------------------------------------------------------------------------------------------------
  // Inside
  // ---------------------------------------------------------------------------------------------------------------------

  function buildInside(S) {
    const B = BLADE, tint = (g, grey) => g.setAttribute('color', new THREE.BufferAttribute(new Float32Array(g.attributes.position.count * 3).fill(grey), 3));
    // The outer blade: a channel, open toward the wrist. Its two rails carry the hinge pin in an eye that stands out a little,
    // and end in a round at 6 o'clock.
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
    S.plate('blade', 'edges', inner + 0.1, B.u0, B.u1 - 0.6, B.high - 0.32, B.high - 0.02, { rc: 0.3, r: 0.06 });
    // The inner blade, which lies in the channel against the wrist.
    S.now.piece = 'inner blade';
    S.plate('blade', 'edges', inner - 0.12, B.u0 + 1.5, B.u1 - 1.9, B.high - 0.98, B.high - 0.44, { rc: 1.0, r: 0.14 });
    // The hinge between them, under the links: three barrels on one pin, whose round heads show in the rails.
    const h = (B.high + lowAt(B.u1)) / 2;
    S.now.piece = 'outer blade';
    for (const [a, b] of [[-inner + 0.05, -2.75], [-2.65, 2.65], [2.75, inner - 0.05]]) S.barrel('edges', a, b, B.u1, h, Math.min(B.hinge, B.high - 0.02 - h));
    S.barrel('edges', -B.half - 0.2, B.half + 0.2, B.u1, h, 0.66, { ease: 0.2 });
    S.now.piece = 'inner blade';
    S.plate('blade', 'edges', 2.6, B.u1 - 2.3, B.u1 - 0.3, h - 0.3, h + 0.25, { rc: 0.2, r: 0.08 });
    // And the bar at the fold by the 6 o'clock end.
    S.now.piece = 'outer blade';
    S.barrel('edges', -inner + 0.05, inner - 0.05, B.u0 + 0.15, B.high - 0.62, 0.56);
    S.plate('blade', 'edges', 2.6, B.u0 + 0.2, B.u0 + 2.2, B.high - 0.82, B.high - 0.4, { rc: 0.2, r: 0.08 });
    // The core between the blades and the lid: steel, a little in the shade.
    S.now.piece = 'cover';
    S.plate('inside', 'inside', 5.9, -13.0, 4.6, B.high + 0.06, 1.8, { rc: 0.4, r: 0.12, grey: 0.6 });
    // The Easylink [R: Rolex's page has it on this clasp], folded away before the 12 o'clock pin: [E] a plain link on two pins.
    S.now.piece = 'Easylink';
    S.plate('blade', 'edges', 6.6, 4.9, 8.0, -0.75, 1.7, { rc: 0.5, r: 0.5 });
    for (const u of [5.8, 7.1]) S.barrel('edges', -6.85, 6.85, u, 0.4, 0.5);
    S.now.piece = 'cover';
  }

  // ---------------------------------------------------------------------------------------------------------------------

  async function buildJubileeClasp({ M, F, report } = {}) {
    const loop = solveJubilee(), { halves, tilt } = loop, seam = halves[0].seam, line = claspLine(loop);
    const warn = (t) => { if (report) (report.warnings ||= []).push(`clasp: ${t}`); };
    const filled = () => {
      const S = workshop(line);
      buildCover(S);
      const high = S.seen.high;
      buildInside(S);
      buildCoronet(S, line);
      buildLugs(S, line, 1);
      buildLugs(S, line, -1);
      return { S, high };
    };
    const { S, high } = filled();

    // The clasp's two pins have to be the last pins of the two halves.
    halves.forEach((L, k) => {
      const pin = L.pins[L.pins.length - 1], e = k ? -1 : 1, p = line.at(k ? -U6 : U12);
      const y = seam[0] + p.y * Math.cos(tilt) + p.o * Math.sin(tilt), z = seam[1] + p.y * Math.sin(tilt) - p.o * Math.cos(tilt), off = Math.hypot(y - e * pin[0], z - pin[1]);
      if (!(off < 0.02)) warn(`the ${k ? 6 : 12} o'clock half misses its pin by ${off.toFixed(3)}`);
    });
    if (high - CREST > 1.1) warn(`the cover stands ${(high - CREST).toFixed(2)} outside the links' line, over 1.1`);
    if (-S.seen.low - UP > 2.0) warn(`the blades reach ${(-S.seen.low - UP).toFixed(2)} inside the links' line, over 2.0`);

    const dark = new THREE.MeshStandardMaterial({ color: 0x585858, metalness: 0, roughness: 0.95, envMapIntensity: 0.25, vertexColors: true, side: THREE.DoubleSide });
    const finishes = {
      brushed: [M?.brushedAO, 'brushed bands and lugs'], strip: [F?.claspTop, 'polished centre strip and coronet'], flank: [F?.linkSide, 'polished flanks and screws'],
      edges: [F?.claspEdge, 'polished edges and hinges'], blade: [F?.claspBlade, 'blades'], inside: [F?.claspInside, 'inside of the cover'], dark: [dark, 'joint shadows'],
    };
    const group = new THREE.Group(), set = new THREE.Matrix4().makeTranslation(0, seam[0], seam[1]).multiply(new THREE.Matrix4().makeRotationX(tilt)).multiply(new THREE.Matrix4().makeRotationY(Math.PI));
    group.name = 'clasp';
    let broken = 0, triangles = 0;
    for (const [name, list] of Object.entries(S.bins)) {
      const [material, what] = finishes[name];
      if (!material && M && F) warn(`finish.js has no material for the ${what}`);
      const geo = merge(list.map((g) => {
        const q = g.index ? g.toNonIndexed() : g;
        if (!q.attributes.uv) q.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(q.attributes.position.count * 2), 2));
        return q;
      }));
      const p = geo.attributes.position, n = geo.attributes.normal;
      for (let i = 0; i < p.count; i++) if (!Number.isFinite(p.getX(i) + p.getY(i) + p.getZ(i) + n.getX(i) + n.getY(i) + n.getZ(i))) broken++;
      triangles += p.count / 3;
      const mesh = new THREE.Mesh(geo.applyMatrix4(set), material || undefined);
      mesh.name = `clasp: ${what}`;
      mesh.castShadow = name !== 'dark'; mesh.receiveShadow = true;
      group.add(mesh);
    }
    if (broken) warn(`${broken} points are not numbers`);
    if (report) report.clasp = {
      size: { length: +(COVER.end12 - PIECES[0].a.at(0, 2)).toFixed(2), width: 2 * W, thickness: +(high - S.seen.low).toFixed(2), pinToPin: +(U12 + U6).toFixed(2) },
      triangles, meshes: group.children.length, outsideLinks: +(high - CREST).toFixed(2),
    };
    /** For the watch taken apart (apart.js): the clasp in pieces, made anew, each shape with the material it wears here. */
    const apart = () => ({ at: set, shapes: Object.entries(filled().S.bins).flatMap(([name, list]) => list.map((g) => [g, finishes[name][0]])) });
    return { group, apart, dispose() { dark.dispose(); } };
  }

  return { claspLine, lugOutline, buildJubileeClasp };
};
