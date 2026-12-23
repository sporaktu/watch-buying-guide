// The Ranger's dials: the domed matt plate and its flat print, the raised numerals and batons, the hour marks on the minute
// track and the satin rehaut. "Dune white" has black numerals that do not glow and twelve small lume dots; black has numerals
// and batons of thick cream lume and twelve short printed bars. Nothing here moves.
// Millimetres; the dial faces +Z, 12 o'clock is +Y, 3 o'clock is +X.
import * as THREE from '../../vendor/three.module.js';
import { TAU, DEG, gridGeo, lathe, planarUV, merge, rng } from '../../kit/geo.js';
import { polar } from '../../kit/type.js';
import { RANGER_COLORS, lumeTag } from './finish.js';
import { PRINT, NUMERAL_PEN, NUMERAL_AT, numeral, drawShield, drawText, drawArcText } from './emblem.js';

export default (size) => {
  const { D, dialAt, own } = size;
  const LINES = own('dial', 'PRINT', PRINT), PLACE = own('dial', 'NUMERAL_AT', NUMERAL_AT);
  const BIG = own('dial', 'NUMERALS', 1);   // the numerals of the 39 times this
  const PEN = NUMERAL_PEN * BIG;

  // What is a dial's own. paint is the plate's, set on rendered pixels: dune comes out as RANGER_COLORS.dialShown. edge is the
  // shade the rehaut throws on the last millimetre, as [colour, [share of the way out, strength] ...]. track is how far the
  // minute marks run in and out and how wide they are; bars is the width of the twelve printed bars, null where dots stand.
  // pen thins the lettering (1 as on the Dune dial), mottle is how strongly the paint's own grain shows.
  // Black is read off Tudor's fronts of M79950-0001 and M79930-0001 (plate 33 33 33, print 241 235 193, lume 247 244 214) and the
  // press's macros; its numerals, batons and hands glow and its bars do not, as Fratello and Teddy Baldassarre photographed them.
  const DIALS = {
    dune: {
      paint: '#cfc1ac', ink: RANGER_COLORS.ink, grain: 26, base: 'rgb(90,235,0)', print: 'rgb(190,150,0)', bump: 0.35, sheen: 0,
      edge: ['104,84,60', [[0, 0], [0.39, 0.03], [0.68, 0.17], [0.88, 0.42], [1, 0.62]]],
      track: [D.trackR0, D.trackR1, D.tickW], bars: null, glow: null,
      rehaut: { steel: [[0, '#857c70'], [0.35, '#958c80'], [1, '#9a9288']], marks: '40,34,28', strength: 0.13 },
    },
    black: {
      paint: RANGER_COLORS.blackDial, ink: RANGER_COLORS.blackInk, grain: 44, base: 'rgb(90,215,0)', print: 'rgb(200,170,0)', bump: 0.5, sheen: 0.3,
      edge: ['0,0,0', [[0, 0], [0.55, 0.02], [0.72, 0.1], [0.88, 0.25], [1, 0.45]]],
      track: [D.trackR0, own('dial', 'BLACK_R1', 15.17), 0.09], bars: 0.42, pen: 0.87, mottle: 0.18, glow: RANGER_COLORS.blackLume,
      rehaut: { steel: [[0, '#181818'], [0.36, '#0e0e0e'], [0.5, '#6a6a6a'], [1, '#747474']], marks: '236,226,180', strength: 0.3 },
      lines: own('dial', 'BLACK_PRINT', { RANGER: { ...PRINT.RANGER, cy: -6.85 } }),   // on the 39 RANGER stands 0.28 higher than on the Dune dial
    },
  };
  // NOT IN DIMS: SWISS and MADE, read off Tudor's front picture in polar steps of 0.01 mm and 0.02 degrees:
  // SWISS 187.40 to 196.22 degrees, MADE 163.28 to 171.98, both from r 13.12 (heads) to 13.67 (feet)
  const SWISS_MADE = own('dial', 'SWISS_MADE', { r: 13.67, cap: 0.54, v: 0.17, h: 0.15, words: [['SWISS', 191.81, 0.07], ['MADE', 167.63, 0.14]] });
  // NOT IN DIMS: the dots' paint, set like PAINT so that they come out as RANGER_COLORS.dotLume
  const DOT = '#b8ae99';
  const DOT_RISE = 0.17;      // NOT IN DIMS: height of a lume dot, an estimate from the tipped pictures
  const SINK = 0.25;          // the plate's edge and the rehaut's foot run on this far past the line where they meet

  const HALF = D.dialR + SINK + 0.05;   // half the width of the dial's canvases
  const SURFACE_SIZE = 2048;
  let COLOUR_SIZE = 4096;   // less on a phone: set by buildDial

  // ---------------------------------------------------------------------------------------------------------------
  // paint

  /** A canvas in millimetres, +Y up. Drawn by the processor: a large one on the graphics card can come back blank. */
  function canvas(size) {
    const c = document.createElement('canvas');
    c.width = c.height = size;
    const x = c.getContext('2d', { willReadFrequently: true }), k = size / (2 * HALF);
    x.setTransform(k, 0, 0, -k, size / 2, size / 2);
    return { c, x, k };
  }

  /** The flat print, in the current fill. Run once for colour and once for the surface, so the two cannot drift. */
  function paintPrint(x, dial) {
    const [r0, r1, thin] = dial.track, P = { ...LINES, ...dial.lines };
    for (let i = 0; i < 60; i++) {
      const w = i % 5 ? thin : dial.bars;
      if (!w) continue;
      x.save();
      x.rotate(-i * 6 * DEG);
      x.fillRect(-w / 2, r0, w, r1 - r0);
      x.restore();
    }
    drawShield(x, P.shield.h, P.shield.cx, P.shield.cy);
    const line = (face, word) => { const l = P[word], pen = dial.pen || 1; drawText(x, face, word, 0, l.cy, l.cap, { ...l, v: l.v * pen, h: l.h * pen }); };
    line('slab', 'TUDOR'); line('grot', 'GENEVE'); line('grot', 'RANGER');
    const m = SWISS_MADE;
    for (const [word, deg, gap] of m.words) drawArcText(x, 'grot', word, m.r, deg, m.cap, { v: m.v, h: m.h, gap, inward: true });
  }

  function colourCanvas(dial) {
    const { c, x, k } = canvas(COLOUR_SIZE);
    x.fillStyle = dial.paint;
    x.fillRect(-HALF, -HALF, 2 * HALF, 2 * HALF);
    if (dial.mottle) {   // the grain of the black paint, about 0.05 mm across, light specks as strong as dark ones, so that it does not lift the paint
      const t = document.createElement('canvas'), n = 512, wide = Math.max(2, Math.round(6 * COLOUR_SIZE / 4096)); t.width = t.height = n;
      const y = t.getContext('2d', { willReadFrequently: true }), img = y.createImageData(n, n), rnd = rng(79930), raw = Float32Array.from({ length: n * n }, () => rnd() - 0.5);
      for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) {
        let s = 0;
        for (let v = 0; v < wide; v++) for (let u = 0; u < wide; u++) s += raw[((j + v) % n) * n + (i + u) % n];
        const o = (j * n + i) * 4; img.data[o] = img.data[o + 1] = img.data[o + 2] = s > 0 ? 100 : 0; img.data[o + 3] = Math.min(255, Math.abs(s) / wide * dial.mottle * 255 * 2);
      }
      y.putImageData(img, 0, 0);
      x.save(); x.setTransform(1, 0, 0, 1, 0, 0); x.fillStyle = x.createPattern(t, 'repeat'); x.fillRect(0, 0, COLOUR_SIZE, COLOUR_SIZE); x.restore();
    }
    // The rehaut keeps light off the last millimetre of the dial; the stage's lamps do not know that.
    const g = x.createRadialGradient(0, 0, D.dialR - 2.05, 0, 0, D.dialR), [shade, stops] = dial.edge;
    for (const [t, a] of stops) g.addColorStop(t, `rgba(${shade},${a})`);
    x.fillStyle = g;
    x.fillRect(-HALF, -HALF, 2 * HALF, 2 * HALF);
    x.fillStyle = dial.ink;
    paintPrint(x, dial);
    return { c, x, k };
  }

  /** Red is height (grain, and the print standing a little proud), green is roughness. */
  function surfaceCanvas(dial) {
    const { c, x } = canvas(SURFACE_SIZE);
    x.fillStyle = dial.base;
    x.fillRect(-HALF, -HALF, 2 * HALF, 2 * HALF);
    x.fillStyle = dial.print;
    paintPrint(x, dial);
    const N = 256, raw = new Float32Array(N * N), rnd = rng(79950);
    for (let i = 0; i < raw.length; i++) raw[i] = rnd() - 0.5;
    const soft = new Float32Array(N * N);   // each grain two or three pixels across, about 0.04 mm
    for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) {
      let s = 0;
      for (let v = -1; v <= 1; v++) for (let u = -1; u <= 1; u++) s += raw[((j + v + N) % N) * N + (i + u + N) % N];
      soft[j * N + i] = s * dial.grain;
    }
    const img = x.getImageData(0, 0, SURFACE_SIZE, SURFACE_SIZE), d = img.data;
    for (let j = 0; j < SURFACE_SIZE; j++) for (let i = 0; i < SURFACE_SIZE; i++) {
      d[(j * SURFACE_SIZE + i) * 4] += soft[(j % N) * N + i % N];
    }
    x.putImageData(img, 0, 0);
    return c;
  }

  function texture(c, aniso, srgb) {
    const t = new THREE.CanvasTexture(c);
    t.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace;
    t.anisotropy = aniso;
    return t;
  }

  // ---------------------------------------------------------------------------------------------------------------
  // raised paint

  const segDist2 = (px, py, s) => {
    const ex = s[2] - s[0], ey = s[3] - s[1], l = ex * ex + ey * ey;
    const t = l ? Math.max(0, Math.min(1, ((px - s[0]) * ex + (py - s[1]) * ey) / l)) : 0;
    const dx = px - s[0] - ex * t, dy = py - s[1] - ey * t;
    return dx * dx + dy * dy;
  };
  const nearest = (px, py, list) => { let m = Infinity; for (const s of list) m = Math.min(m, segDist2(px, py, s)); return Math.sqrt(m); };

  const CORNER = 0.06;        // radius of the square ends' corners
  const SHOULDER = 0.14;      // width of the rounding along an edge
  const RIDGE = PEN / 2;   // the paint is highest this far from its edge and level beyond
  const LEVELS = [0, 0.012, 0.04, 0.085, SHOULDER, Infinity];   // faces are cut along these depths, so the rounding is even

  /** Height of the paint `d` in from its edge, and its slope. */
  function relief(d) {
    const at = (e) => {
      const t = Math.min(1, e / SHOULDER), u = Math.min(1, e / RIDGE);
      return D.markerH * (0.35 + 0.65 * Math.sqrt(1 - (1 - t) ** 2)) * (1 - 0.24 * (1 - u) ** 2);
    };
    const e = 1e-4;
    return [at(d), (at(d + e) - at(Math.max(0, d - e))) / (d > e ? 2 * e : d + e)];
  }

  /**
   * One raised shape from strokes (lines of points) of one pen, cut square at their ends. The strokes are joined first
   * and the relief is taken from the depth inside the joined outline, so there is no seam where they cross or meet.
   */
  function paintSolid(strokes, pen, cell) {
    const r = pen / 2, bones = [], joints = [], edge = [];
    for (const s of strokes) {
      for (let i = 1; i < s.length; i++) {
        const dx = s[i][0] - s[i - 1][0], dy = s[i][1] - s[i - 1][1], l = Math.hypot(dx, dy);
        bones.push({ x: s[i - 1][0], y: s[i - 1][1], ux: dx / l, uy: dy / l, l });
        if (i > 1) { const q = bones[bones.length - 2]; joints.push([...s[i - 1], q.ux, q.uy, dx / l, dy / l]); }
      }
    }
    const covered = (px, py) => {
      for (const b of bones) {
        const a = (px - b.x) * b.ux + (py - b.y) * b.uy;
        if (a >= 0 && a <= b.l && Math.abs((py - b.y) * b.ux - (px - b.x) * b.uy) < r) return true;
      }
      // only the open wedge between two pieces: a whole disc would run past a square end close by
      for (const j of joints) {
        const x = px - j[0], y = py - j[1];
        if (x * x + y * y < r * r && x * j[2] + y * j[3] >= 0 && x * j[4] + y * j[5] <= 0) return true;
      }
      return false;
    };
    // the outline: both sides and both ends of every stroke, less what lies inside another part of the shape
    const run = (pts) => {   // [x, y, outward x, outward y]
      let last = null;
      for (let i = 1; i < pts.length; i++) {
        const a = pts[i - 1], b = pts[i], n = Math.max(1, Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / 0.03));
        for (let k = i > 1 ? 1 : 0; k <= n; k++) {
          const p = a.map((v, q) => v + (b[q] - v) * k / n);
          const open = !covered(p[0] + p[2] * 0.008, p[1] + p[3] * 0.008);
          if (open && last) edge.push([last[0], last[1], p[0], p[1]]);
          last = open ? p : null;
        }
      }
    };
    for (const s of strokes) {
      const n = s.length;
      for (const side of [1, -1]) {
        run(s.map((p, i) => {
          const a = s[Math.max(0, i - 1)], b = s[Math.min(n - 1, i + 1)], l = Math.hypot(b[0] - a[0], b[1] - a[1]);
          const nx = -(b[1] - a[1]) / l * side, ny = (b[0] - a[0]) / l * side;
          return [p[0] + nx * r, p[1] + ny * r, nx, ny];
        }));
      }
      for (const [p, q] of [[s[0], s[1]], [s[n - 1], s[n - 2]]]) {
        const l = Math.hypot(p[0] - q[0], p[1] - q[1]), ox = (p[0] - q[0]) / l, oy = (p[1] - q[1]) / l;
        run([[p[0] - oy * r, p[1] + ox * r, ox, oy], [p[0] + oy * r, p[1] - ox * r, ox, oy]]);
      }
    }
    let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
    for (const s of edge) { x0 = Math.min(x0, s[0]); x1 = Math.max(x1, s[0]); y0 = Math.min(y0, s[1]); y1 = Math.max(y1, s[1]); }
    x0 -= 2.4 * cell; y0 -= 2.4 * cell;
    const nx = Math.ceil((x1 - x0) / cell) + 4, ny = Math.ceil((y1 - y0) / cell) + 4;
    const X = i => x0 + i * cell, Y = j => y0 + j * cell;
    const deep = new Float64Array(nx * ny);
    for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) {
      deep[j * nx + i] = nearest(X(i), Y(j), edge) * (covered(X(i), Y(j)) ? 1 : -1);
    }
    // round the corners: everything within CORNER of the line that lies CORNER inside
    const core = [];
    const cross = (a, b, pa, pb) => { const t = (CORNER - a) / (b - a); return [pa[0] + (pb[0] - pa[0]) * t, pa[1] + (pb[1] - pa[1]) * t]; };
    const eachTri = (fn) => {
      for (let j = 0; j < ny - 1; j++) for (let i = 0; i < nx - 1; i++) {
        const a = j * nx + i, b = a + 1, c = a + nx + 1, d = a + nx;
        if ((i + j) % 2) { fn(a, b, c); fn(a, c, d); } else { fn(a, b, d); fn(b, c, d); }
      }
    };
    const P = k => [X(k % nx), Y((k / nx) | 0)];
    eachTri((a, b, c) => {
      const hit = [];
      for (const [u, v] of [[a, b], [b, c], [c, a]]) if ((deep[u] >= CORNER) !== (deep[v] >= CORNER)) hit.push(cross(deep[u], deep[v], P(u), P(v)));
      if (hit.length === 2) core.push([...hit[0], ...hit[1]]);
    });
    const d = deep.map((v, k) => (v < CORNER ? CORNER - nearest(...P(k), core) : v));
    // the slope's direction, from a slightly blurred copy, so the paint flows round corners and through joints
    let soft = d;
    for (let pass = 0; pass < 2; pass++) {
      const src = soft;
      soft = src.map((v, k) => {
        const i = k % nx, j = (k / nx) | 0;
        if (!i || !j || i === nx - 1 || j === ny - 1) return v;
        return (4 * v + 2 * (src[k - 1] + src[k + 1] + src[k - nx] + src[k + nx]) + src[k - nx - 1] + src[k - nx + 1] + src[k + nx - 1] + src[k + nx + 1]) / 16;
      });
    }
    const node = (k) => {
      const i = Math.min(nx - 2, Math.max(1, k % nx)), j = Math.min(ny - 2, Math.max(1, (k / nx) | 0)), q = j * nx + i;
      return [...P(k), d[k], (soft[q + 1] - soft[q - 1]) / (2 * cell), (soft[q + nx] - soft[q - nx]) / (2 * cell)];
    };
    const tris = [], walls = [];   // corners as [x, y, depth, slope x, slope y]
    const clip = (poly, level, above) => {
      const out = [];
      poly.forEach((p, i) => {
        const q = poly[(i + 1) % poly.length], a = above ? p[2] - level : level - p[2], b = above ? q[2] - level : level - q[2];
        if (a >= 0) out.push(p);
        if ((a > 0 && b < 0) || (a < 0 && b > 0)) { const m = p.map((v, n) => v + (q[n] - v) * a / (a - b)); m[2] = level; out.push(m); }
      });
      return out;
    };
    eachTri((a, b, c) => {
      if (d[a] <= 0 && d[b] <= 0 && d[c] <= 0) return;
      const tri = [node(a), node(b), node(c)];
      for (let n = 0; n < LEVELS.length - 1; n++) {
        let poly = clip(tri, LEVELS[n], true);
        if (poly.length > 2 && LEVELS[n + 1] < Infinity) poly = clip(poly, LEVELS[n + 1], false);
        if (poly.length < 3) continue;
        for (let i = 2; i < poly.length; i++) tris.push(poly[0], poly[i - 1], poly[i]);
        if (!n) poly.forEach((p, i) => { const q = poly[(i + 1) % poly.length]; if (!p[2] && !q[2]) walls.push([p, q]); });
      }
    });
    return { tris, walls };
  }

  /** Puts a painted shape on the dial, turned `deg` clockwise about its own middle, and follows the dial's dome. */
  function setDown({ tris, walls }, cx, cy, deg, out) {
    const c = Math.cos(deg * DEG), s = Math.sin(deg * DEG);
    const put = (p, foot) => {
      const x = cx + p[0] * c + p[1] * s, y = cy - p[0] * s + p[1] * c, [h, slope] = relief(p[2]);
      const g = Math.hypot(p[3], p[4]) || 1, side = foot === undefined ? slope : 1e3;
      const flat = foot === undefined ? 1 : g;
      const a = -p[3] / flat * side, b = -p[4] / flat * side, l = Math.hypot(a, b, 1);
      out.P.push(x, y, dialAt(Math.hypot(x, y)) + (foot ? -0.05 : h));
      out.N.push((a * c + b * s) / l, (-a * s + b * c) / l, 1 / l);
      out.U.push(x, y);
    };
    for (const p of tris) put(p);
    for (const [p, q] of walls) { put(p, true); put(q, true); put(q, false); put(p, true); put(q, false); put(p, false); }
  }

  function markers() {
    const out = { P: [], N: [], U: [] };
    // 40 points a curve: with fewer, the last piece of the 2 is tilted enough for its corner to show under the foot
    for (const h of [12, 3, 6, 9]) setDown(paintSolid(numeral(h, 40).map((s) => s.map((p) => p.map((v) => v * BIG))), PEN, 0.065), ...PLACE[h], 0, out);
    const half = (D.batonR1 - D.batonR0) / 2, baton = paintSolid([[[0, -half], [0, half]]], D.batonW, 0.085);
    for (const h of [1, 2, 4, 5, 7, 8, 10, 11]) setDown(baton, ...polar((D.batonR0 + D.batonR1) / 2, h * 30), h * 30, out);
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(out.P, 3));
    g.setAttribute('normal', new THREE.Float32BufferAttribute(out.N, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(out.U, 2));
    return g;
  }

  function dots() {
    const r = D.dotD / 2, R = (r * r + DOT_RISE * DOT_RISE) / (2 * DOT_RISE), a = Math.asin(r / R), run = [[r, -0.04]];
    for (let i = 0; i <= 10; i++) run.push([R * Math.sin(a * (1 - i / 10)), DOT_RISE - R + R * Math.cos(a * (1 - i / 10))]);
    const one = lathe([run.slice(0, 2), run.slice(1)], { segs: 40 }), z = dialAt(D.dotR);
    return merge(Array.from({ length: 12 }, (_, h) => { const [x, y] = polar(D.dotR, h * 30); return one.clone().translate(x, y, z); }));
  }

  // ---------------------------------------------------------------------------------------------------------------
  // the rehaut

  // A STATED TRICK: the studio's reflections know nothing of the dial, so what satin steel would pick up from it (its
  // warmth and a blurred image of the minute marks) is painted on, very faintly.
  function rehautCanvas({ steel, marks, strength }) {
    const c = document.createElement('canvas');
    c.width = COLOUR_SIZE; c.height = 64;
    const x = c.getContext('2d', { willReadFrequently: true }), g = x.createLinearGradient(0, 64, 0, 0);
    for (const [t, colour] of steel) g.addColorStop(t, colour);
    x.fillStyle = g;
    x.fillRect(0, 0, COLOUR_SIZE, 64);
    for (let i = 0; i < 60; i++) {
      if (i % 5 === 0) continue;
      const u = i / 60 * COLOUR_SIZE, w = 13 * COLOUR_SIZE / 4096, s = x.createLinearGradient(u - w, 0, u + w, 0);
      s.addColorStop(0, `rgba(${marks},0)`); s.addColorStop(0.5, `rgba(${marks},${strength})`); s.addColorStop(1, `rgba(${marks},0)`);
      x.fillStyle = s;
      x.fillRect(u - w, 14, 2 * w, 34);
    }
    return c;
  }
  const REHAUT_LEAN = 0.75;    // share by which the shading normal is tipped to face the viewer, so the ring never goes black
  function rehautGeo() {
    const z0 = dialAt(D.dialR), rise = D.rehautZ - z0, wide = D.rehautR - D.dialR, foot = -SINK / rise, rows = 7;
    const g = gridGeo(rows, 193, (i, j, o) => {
      const t = foot + (1 - foot) * i / (rows - 1), r = D.dialR + wide * t, a = TAU * j / 192;
      o[0] = r * Math.cos(a); o[1] = r * Math.sin(a); o[2] = z0 + rise * t;
    }, (i, j, o) => { o[0] = j / 192; o[1] = Math.max(0, foot + (1 - foot) * i / (rows - 1)); });
    const l = Math.hypot(rise, wide), nr = -rise / l * (1 - REHAUT_LEAN), nz = wide / l * (1 - REHAUT_LEAN) + REHAUT_LEAN, m = Math.hypot(nr, nz);
    const n = g.attributes.normal;
    for (let i = 0; i < rows; i++) for (let j = 0; j <= 192; j++) {
      const a = TAU * j / 192;
      n.setXYZ(i * 193 + j, nr / m * Math.cos(a), nr / m * Math.sin(a), nz / m);
    }
    return g;
  }

  // ---------------------------------------------------------------------------------------------------------------

  async function buildDial({ M, renderer, report, model }) {
    const dial = DIALS[model.dial];
    COLOUR_SIZE = Math.min(4096, renderer.capabilities.maxTextureSize || 4096);
    const group = new THREE.Group();
    group.name = 'dial';
    const aniso = M.maxAniso ?? renderer.capabilities.getMaxAnisotropy();
    const own = [];
    const add = (name, geometry, material) => {
      const m = new THREE.Mesh(geometry, material);
      m.name = name;
      m.receiveShadow = true;
      group.add(m);
      own.push(geometry);
      return m;
    };

    const t0 = performance.now(), col = colourCanvas(dial), t1 = performance.now(), map = texture(col.c, aniso, true);
    const surf = texture(surfaceCanvas(dial), aniso, false), t2 = performance.now();
    const pixel = (px, py) => col.x.getImageData(Math.round(COLOUR_SIZE / 2 + px * col.k), Math.round(COLOUR_SIZE / 2 - py * col.k), 1, 1).data[1];
    const [tx, ty] = polar((dial.track[0] + dial.track[1]) / 2, 48);
    if (Math.abs(pixel(tx, ty) - pixel(0, 3.5)) < 90) report.warnings.push('dial: the print did not reach the canvas');

    // A matt paint: next to no sheen, or the studio's soft boxes turn it white when it is tipped. The black one keeps a trace,
    // which its grain breaks up as in the press's macros.
    const paint = new THREE.MeshPhysicalMaterial({
      map, roughnessMap: surf, roughness: 1, bumpMap: surf, bumpScale: dial.bump, metalness: 0, specularIntensity: dial.sheen,
    });
    // The display case gives a matt part 0.56 of its room, which left this dial a tan 213 193 166. All of it gives 241 220 191,
    // Tudor's beige within 5% a channel, and level with the hands' fill as on the real watch. The studio's light is untouched.
    paint.userData.sparkle = { room: 'soft', strength: 1 };
    const rings = [];
    for (let i = 0; i <= 24; i++) { const r = (D.dialR + SINK) * (1 - i / 24); rings.push([r, dialAt(r)]); }
    add('dial plate', planarUV(lathe([rings], { segs: 192 }), HALF), paint);

    // Matt enough to stay black where the key lamp mirrors (az 30, el -35), with a trace of the soft highlight from the front.
    const black = new THREE.MeshPhysicalMaterial({ color: RANGER_COLORS.ink, roughness: 0.5, metalness: 0, specularIntensity: 0.55 });
    const cream = lumeTag(new THREE.MeshPhysicalMaterial({ color: dial.glow || DOT, roughness: 0.8, metalness: 0, specularIntensity: 0.3 }));
    cream.userData.sparkle = { room: 'soft', strength: 1 };
    const t3 = performance.now(), raised = add('dial numerals and batons', markers(), dial.glow ? cream : black), t4 = performance.now();
    raised.castShadow = true;

    const lume = lumeTag(new THREE.MeshPhysicalMaterial({ color: DOT, roughness: 0.75, metalness: 0, specularIntensity: 0.4 }));
    lume.userData.sparkle = { room: 'soft', strength: 1 };
    if (!dial.bars) add('dial hour dots', dots(), lume).castShadow = true;

    const band = texture(rehautCanvas(dial.rehaut), aniso, true);
    band.wrapS = THREE.RepeatWrapping;
    const steel = new THREE.MeshPhysicalMaterial({ map: band, metalness: 0.75, roughness: 0.48 });
    add('dial rehaut', rehautGeo(), steel);

    let triangles = 0;
    for (const g of own) triangles += (g.index ? g.index.count : g.attributes.position.count) / 3;
    report.dial = {
      triangles, meshes: own.length, pxPerMm: +col.k.toFixed(1),
      ms: { colour: Math.round(t1 - t0), surface: Math.round(t2 - t1), raised: Math.round(t4 - t3) },
    };
    if (triangles > 110000) report.warnings.push(`dial: ${triangles} triangles, over its 110000`);
    if (!group.children.every(m => Number.isFinite(m.geometry.attributes.position.array.reduce((a, b) => a + b, 0)))) report.warnings.push('dial: a shape has a broken point');
    return {
      group,
      dispose() {
        for (const t of [map, surf, band]) t.dispose();
        for (const m of [paint, black, cream, lume, steel]) m.dispose();
        for (const g of own) g.dispose();
      },
    };
  }

  return { buildDial };
};
