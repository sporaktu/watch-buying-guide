// The two dials with Roman numerals: applied metal ones with a railroad track, and the slate dial's black ones with a green rim, which keep
// the baton dials' minute figures and one lumed baton, at 9. Read off Rolex's bare dials 126303-0023, 126300-0027 and 126301-0015 at
// 30.1 px a mm, each numeral turned upright and enlarged. There is no XII (the coronet) and no III (the date); four is IIII.
// A numeral is drawn along the circle: `t` mm clockwise from its hour, `r` from the dial's centre, tops outward.
import diamondsOf from './diamonds.js';
import * as THREE from '../../vendor/three.module.js';
import { DEG, bevelPlate, insetPoly, merge, polyArea, roundPoly } from '../../kit/geo.js';
import { calm } from './finish.js';

/** The part file for one size of the Datejust (size.js): what it exports is made from that size's measurements. */
export default (size) => {
  const { diamonds } = size.part(diamondsOf);
  const { D } = size;

  /** A polygon of one hour, in the dial's own mm, anticlockwise. */
  const placed = (poly, hour) => {
    const c = Math.cos(hour * 30 * DEG), s = Math.sin(hour * 30 * DEG), out = poly.map(([t, r]) => [t * c + r * s, r * c - t * s]);
    return polyArea(out) < 0 ? out.reverse() : out;
  };
  /** A stroke from the foot to the top of a letter: middles and widths, measured along the circle; `cut`: how much its outer corner is lower. */
  const leg = (foot, top, w0, w1, r0, r1, cut = 0) => {
    const lean = Math.sign(top - foot), a = lean < 0 ? cut : 0, b = lean > 0 ? cut : 0;
    return [[foot - w0 / 2, r0], [foot + w0 / 2, r0], [top + w1 / 2, r1 - b], [top - w1 / 2, r1 - a]];
  };

  // ------------------------------------------------------------------------------------------------------- the plain numerals
  // [R] all of it, mm. Each letter: the middle of its width at half height, and how many degrees it leans clockwise.
  const PLAIN = size.own('roman', 'PLAIN', {
    r0: 10.65, r1: 13.44, bar: 0.555, slant: 0.5, foot: 0.5, fork: 0.87, spreadV: 1.02, spreadX: 1.0, cut: 0.07, high: 0.34, bevel: 0.05,
    at: {
      1: [['I', -0.01, 0]], 2: [['I', -0.55, 0], ['I', 0.54, 0]], 4: [['I', -1.6, 0], ['I', -0.52, 0], ['I', 0.54, 0], ['I', 1.59, 0]],
      5: [['V', 0.05, 0]], 6: [['V', -0.53, -2.9], ['I', 1.11, 1.5]], 7: [['V', -1.18, -4.7], ['I', 0.43, 1], ['I', 1.46, 1]],
      8: [['V', -1.62, -5], ['I', -0.05, 1.5], ['I', 0.99, 1.5], ['I', 2.06, 1.5]], 9: [['I', -0.91, 0], ['X', 0.82, 0]],
      10: [['X', 0.02, 0]], 11: [['X', -0.68, 0], ['I', 1.09, 0]],
    },
  });
  function plain(letter) {
    const P = PLAIN, V = P.spreadV, X = P.spreadX;
    if (letter === 'I') return [leg(0, 0, P.bar, P.bar, P.r0, P.r1)];
    // one outline, blunt at the foot: two crossed strokes would each stick out past the other there
    if (letter === 'V') return [[[-P.foot / 2, P.r0], [P.foot / 2, P.r0], [V + P.slant / 2, P.r1 - P.cut], [V - P.slant / 2, P.r1], [0, P.r0 + P.fork], [P.slant / 2 - V, P.r1], [-V - P.slant / 2, P.r1 - P.cut]]];
    return [leg(X, -X, P.slant, P.slant, P.r0, P.r1, P.cut), leg(-X, X, P.slant, P.slant, P.r0, P.r1, P.cut)];
  }
  const plainSets = Object.entries(PLAIN.at).map(([hour, letters]) => letters.flatMap(([letter, t, lean]) => {
    const c = Math.cos(lean * DEG), s = Math.sin(lean * DEG), mid = (PLAIN.r0 + PLAIN.r1) / 2;
    return plain(letter).map((p) => placed(p.map(([a, r]) => [t + a * c + (r - mid) * s, mid + (r - mid) * c - a * s]), Number(hour)));
  }));

  // Their tops are one pale even tone, the edges toward 11 bright and the ones toward 5 black [R].
  const NUMERAL_ROOM = 'float side = dot( d.xy, vec2( - 0.34, 0.94 ) ); return mix( mix( 0.05, 1.15, smoothstep( - 0.25, 0.35, side ) ), 1.08 + 0.1 * side, smoothstep( 0.72, 0.8, d.z ) );';
  // On the white dial a bright edge would be lost on the ground: there the ones toward 11 are a grey line, 125 to 145 of 255 against 66 to 80 [R].
  const NUMERAL_ON_WHITE = 'float side = dot( d.xy, vec2( - 0.34, 0.94 ) ); return mix( mix( 0.05, 0.24, smoothstep( - 0.25, 0.35, side ) ), 1.02 + 0.1 * side, smoothstep( 0.72, 0.8, d.z ) );';

  // The coronet, how far ROLEX to DATEJUST stand higher than on the baton dials, and the track round the numerals.
  const AROUND = size.own('roman', 'AROUND', { crest: [10.2, 13.5], raise: 1.0, track: { inner: 14.13, outer: 14.6, line: 0.075, bar: 0.08, five: 0.125 } });     // [R] the 41
  const numeralRoom = (face) => (face.finish === 'lacquer' ? { room: NUMERAL_ON_WHITE, share: 0.95, name: 'numeral on white' } : { room: NUMERAL_ROOM, share: 0.9, name: 'numeral' });
  const plainRoman = {
    bars: null, crest: AROUND.crest, raise: AROUND.raise,     // [R] on the 41 a smaller coronet, higher up, and ROLEX to DATEJUST with it
    track: (x, { railroad }) => railroad(x, { ...AROUND.track }),
    outlines: plainSets,
    make: ({ F, relief, face }) => [[
      merge(plainSets.flat().map((p) => bevelPlate(p, D.dialZ - 0.02, D.dialZ + PLAIN.high, PLAIN.bevel))),
      relief(F.gold, numeralRoom(face)), 'marker numerals',
    ]],
  };

  // -------------------------------------------------------------------------------------------------- the joined, rolled numerals
  // A size whose Roman dials have numerals with serifs, each cast in one piece with rounded flanks: { at, r1, u1, u0, r0, round, wide, wall, rise }.
  // `at`: for each hour its outline and then its openings, points going round. A point is [t, r]: r the height over the dial's centre, or one of the
  // four letters that stand for circles, 'T' the top of the serifs, 't' their underside, 'b' and 'B' the same at the foot. A third number is its corner's own radius. Two neighbours on one
  // circle are joined along it. The 41 and the 36 have none.
  const SERIFED = size.own('roman', 'SERIFED', null);
  // The top is flat but shades like a low dome: at its edge it leans as the roll ends there, and 0.14 further in not at all.
  const EDGE_LEAN = SERIFED ? Math.cos(Math.atan2(Math.sin(SERIFED.end * DEG) / SERIFED.rise, Math.cos(SERIFED.end * DEG) / SERIFED.wide)) : 0;
  function leaning([x, y], rings) {
    let near = Infinity, nx = 0, ny = 0;
    for (const ring of rings) for (let i = 0; i < ring.length; i++) {
      const [ax, ay] = ring[i], [bx, by] = ring[(i + 1) % ring.length], dx = bx - ax, dy = by - ay;
      const t = Math.min(1, Math.max(0, ((x - ax) * dx + (y - ay) * dy) / (dx * dx + dy * dy || 1))), ox = ax + t * dx - x, oy = ay + t * dy - y, d = Math.hypot(ox, oy);
      if (d < near) { near = d; nx = ox / (d || 1); ny = oy / (d || 1); }
    }
    const l = EDGE_LEAN * Math.max(0, 1 - near / 0.14) ** 1.5;
    return [nx * l, ny * l, Math.sqrt(1 - l * l)];
  }
  function serifed() {
    const S = SERIFED, R = { T: S.r1, t: S.u1, b: S.u0, B: S.r0 }, LEVELS = 4, STRAY = 0.07, FINEST = 0.085;
    /** The points of a ring, corners marked with their radius and the points between them on a circle with none. */
    const ring = (list) => {
      const out = [], n = list.length, y = (t, q) => (typeof q === 'string' ? Math.sqrt(R[q] ** 2 - t * t) : q);
      list.forEach(([t, q, own], i) => {
        const [u, p] = list[(i + 1) % n];
        out.push([t, y(t, q), own ?? S.round]);
        if (typeof q !== 'string' || p !== q) return;
        const m = Math.floor(Math.abs(u - t) / 0.28);
        for (let k = 1; k < m; k++) { const v = t + (u - t) * k / m; out.push([v, y(v, q), 0]); }
      });
      return polyArea(out) < 0 ? out.reverse() : out;
    };
    const mm = ([t, r], hour) => { const c = Math.cos(hour * 30 * DEG), s = Math.sin(hour * 30 * DEG); return [t * c + r * s, r * c - t * s]; };
    /** The ring drawn in by d toward the metal, its corners rounded: tighter where the metal stands out, wider where it is hollow. */
    const drawn = (pts, d, hole) => {
      const moved = insetPoly(pts, hole ? -d : d), n = pts.length;
      return roundPoly(moved.map((p, i) => {
        if (!pts[i][2]) return [...p, 0];
        const a = pts[(i + n - 1) % n], b = pts[(i + 1) % n], q = pts[i], out = (q[0] - a[0]) * (b[1] - q[1]) - (q[1] - a[1]) * (b[0] - q[0]) > 0;
        return [...p, out !== hole ? Math.max(0.006, pts[i][2] - d) : pts[i][2] + d];
      }), 0, 2);
    };
    const outlines = [], geos = [];
    for (const [hour, sets] of Object.entries(S.at)) {
      const h = Number(hour), P = [], N = [], rings = sets.map(ring);
      const put = (p, z, n) => { P.push(...mm(p, h), z); const l = Math.hypot(...n), [a, b] = mm(n, h); N.push(a / l, b / l, n[2] / l); };
      const bands = [], spots = [], lean = [];
      const tops = rings.map((pts, r) => {
        const hole = r > 0, rows = [{ p: drawn(pts, 0, hole), z: D.dialZ - 0.02, up: 0 }];
        for (let k = 0; k <= LEVELS; k++) {
          const a = S.end * DEG * k / LEVELS;
          rows.push({ p: drawn(pts, S.wide * (1 - Math.cos(a)), hole), z: D.dialZ + S.wall + S.rise * Math.sin(a), up: Math.sin(a) / S.rise, out: Math.cos(a) / S.wide });
        }
        const foot = rows[0].p, n = foot.length;
        const way = foot.map((_, i) => { const a = foot[(i + n - 1) % n], b = foot[(i + 1) % n], x = b[1] - a[1], y = a[0] - b[0], l = Math.hypot(x, y) || 1; return hole ? [-x / l, -y / l] : [x / l, y / l]; });
        const normal = (row, i) => [way[i][0] * (row.out ?? 1), way[i][1] * (row.out ?? 1), row.up];
        for (let k = 1; k < rows.length - 1; k++) for (let i = 0; i < n; i++) {
          const j = (i + 1) % n, A = rows[k - 1], B = rows[k], q = [[A, i], [A, j], [B, j], [A, i], [B, j], [B, i]];
          for (const [row, v] of hole ? q.reverse() : q) put(row.p[v], row.z, normal(row, v));
        }
        if (hole) foot.reverse();
        const [low, last] = rows.slice(-2);
        bands.push((i, over) => {        // the roll's last band, ending on every point the top has along its edge
          const j = (i + 1) % n, q = [[low.p[i], low.z, normal(low, i)], [low.p[j], low.z, normal(low, j)]], line = over.map((v) => [spots[v], last.z, lean[v]]);
          const tri = (a, b, c) => { for (const v of hole ? [c, b, a] : [a, b, c]) put(...v); };
          tri(q[0], q[1], line.at(-1)); for (let m = line.length - 1; m > 0; m--) tri(q[0], line[m], line[m - 1]);
        });
        return last.p.map((p, i) => ({ p, lean: normal(last, i) }));
      });
      outlines.push(rings.map((pts, r) => { const q = drawn(pts, 0, r > 0).map((p) => mm(p, h)); return r ? q.reverse() : q; }));
      // The top: an edge is halved for both its triangles at once, where the lean along it strays from the one that is meant, and with it the longest
      // edge of each triangle it touches. So there is no crack, and the flat middle takes few.
      const edges = tops.map((t) => t.map((v) => v.p)), V = (l) => l.map((p) => new THREE.Vector2(p[0], p[1])), z = D.dialZ + S.wall + S.rise * Math.sin(S.end * DEG);
      spots.push(...edges.flat()); lean.push(...tops.flat().map((v) => { const l = Math.hypot(...v.lean); return v.lean.map((q) => q / l); }));
      const key = (a, b) => (a < b ? a * 65536 + b : b * 65536 + a), long = (a, b) => Math.hypot(spots[a][0] - spots[b][0], spots[a][1] - spots[b][1]), halves = new Map(), known = new Map(), rim = new Set();
      const sides = (t) => [[t[0], t[1]], [t[1], t[2]], [t[2], t[0]]];
      const strays = (a, b) => {
        const k = key(a, b);
        if (!known.has(k)) known.set(k, long(a, b) > FINEST && !rim.has(k) && [0.2, 0.35, 0.5, 0.65, 0.8].some((t) => {
          const n = leaning([spots[a][0] * (1 - t) + spots[b][0] * t, spots[a][1] * (1 - t) + spots[b][1] * t], edges);
          return Math.hypot(lean[a][0] * (1 - t) + lean[b][0] * t - n[0], lean[a][1] * (1 - t) + lean[b][1] * t - n[1]) > STRAY; }));
        return known.get(k);
      };
      const halve = (a, b) => {
        const k = key(a, b), m = [(spots[a][0] + spots[b][0]) / 2, (spots[a][1] + spots[b][1]) / 2], n = [0, 1, 2].map((q) => lean[a][q] + lean[b][q]), l = Math.hypot(...n);
        spots.push(m); lean.push(rim.has(k) ? n.map((q) => q / l) : leaning(m, edges)); halves.set(k, spots.length - 1);
        if (rim.has(k)) { rim.add(key(a, spots.length - 1)); rim.add(key(b, spots.length - 1)); }
      };
      let from = 0; const starts = edges.map((t) => { const at = from; t.forEach((_, i) => rim.add(key(at + i, at + (i + 1) % t.length))); from += t.length; return at; });
      let todo = THREE.ShapeUtils.triangulateShape(V(edges[0]), edges.slice(1).map((t) => V(t))).map(([a, b, c]) => {
        const [p, q, r] = [spots[a], spots[b], spots[c]]; return (q[0] - p[0]) * (r[1] - p[1]) - (q[1] - p[1]) * (r[0] - p[0]) > 0 ? [a, b, c] : [a, c, b]; });
      for (;;) {
        for (const t of todo) for (const [a, b] of sides(t)) if (!halves.has(key(a, b)) && strays(a, b)) halve(a, b);
        for (let more = true; more;) {
          more = false;
          for (const t of todo) {
            const E = sides(t); if (!E.some(([a, b]) => halves.has(key(a, b)))) continue;
            const [a, b] = E.reduce((x, y) => (long(...y) > long(...x) + 1e-9 ? y : x)); if (!halves.has(key(a, b))) { halve(a, b); more = true; }
          }
        }
        const next = todo.flatMap((t) => {
          const m = sides(t).map(([a, b]) => halves.get(key(a, b))), n = m.filter((v) => v !== undefined).length;
          if (!n) return [t];
          if (n === 3) return [[t[0], m[0], m[2]], [m[0], t[1], m[1]], [m[2], m[1], t[2]], [m[0], m[1], m[2]]];
          const k = n === 1 ? m.findIndex((v) => v !== undefined) : (m.indexOf(undefined) + 1) % 3, [u, v, w] = [t[k], t[(k + 1) % 3], t[(k + 2) % 3]], f = m[k], g = m[(k + 1) % 3];
          return n === 1 ? [[u, f, w], [f, v, w]] : [[f, v, g], ...(long(u, g) < long(f, w) ? [[u, f, g], [u, g, w]] : [[u, f, w], [f, g, w]])];
        });
        if (next.length === todo.length) break;
        todo = next;
      }
      for (const t of todo) for (const v of t) put(spots[v], z, lean[v]);
      const along = (a, b) => { const m = halves.get(key(a, b)); return m === undefined ? [a, b] : [...along(a, m), ...along(m, b).slice(1)]; };
      edges.forEach((t, r) => t.forEach((_, i) => bands[r](i, along(starts[r] + i, starts[r] + (i + 1) % t.length))));
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3));
      g.setAttribute('uv', new THREE.Float32BufferAttribute(P.filter((_, i) => i % 3 !== 2), 2));
      geos.push(g);
    }
    return { outlines, geometry: () => merge(geos) };
  }
  // Their tops are white, a black line runs along the flanks that look down or aside, thinnest toward 12, with a pale lip outside it [R].
  const ROLLED_ROOM = `vec3 n = normalize( d + vec3( 0.0, 0.0, 1.0 ) ); vec2 way = n.xy / max( length( n.xy ), 0.001 );
float up = dot( way, vec2( - 0.26, 0.966 ) ), low = 1.0 - smoothstep( 0.35, 0.95, up );
float line = smoothstep( 0.22, 0.4, n.z ) * ( 1.0 - smoothstep( 0.62, 0.84, n.z ) ) * mix( 0.25, 1.0, low );
float lean = length( n.xy );
return mix( mix( 0.95 + 0.55 * lean * up, 0.03, line ), 0.72, low * ( 1.0 - smoothstep( 0.18, 0.3, n.z ) ) );`;
  const cast = SERIFED && serifed();
  const roman = !cast ? plainRoman : {
    ...plainRoman, track: AROUND.track ? plainRoman.track : () => {}, edge: AROUND.edge, outlines: cast.outlines,
    make: ({ F, relief }) => [[cast.geometry(), relief(F.gold, { room: ROLLED_ROOM, share: 0.95, name: 'rolled numeral' }), 'marker numerals']],
  };

  // ------------------------------------------------------------------------------------------------- the numerals set with diamonds
  // [R] VI and IX on the set dials of the 36 (126234-0071 and 0065): frames of the case's white or coloured gold, broader and a little taller
  // than the plain numerals, each a run of round stones held by beads. 11 stones in VI and 13 in IX: the 24 Rolex names.
  // `frames`: polygons of [t, r]; `runs`: stones at [t, r]. The 41 has no such dial.
  const SETS = size.own('roman', 'SETS', {
    stone: 0.29, high: 0.26, bead: 0.085,
    6: {
      frames: [
        [[-2.36, 12.3], [-1.58, 12.3], [-0.6, 10.62], [0.2, 12.3], [0.97, 12.3], [-0.24, 9.12], [-0.92, 9.12]],
        [[0.93, 9.12], [1.81, 9.12], [1.81, 12.3], [0.93, 12.3]],
      ],
      stones: [[-0.58, 9.55], [-0.98, 10.27], [-1.38, 11.0], [-1.79, 11.8], [-0.21, 10.27], [0.16, 11.0], [0.55, 11.8], [1.37, 9.55], [1.37, 10.32], [1.37, 11.1], [1.37, 11.87]],
    },
    9: {
      frames: [
        [[-1.84, 9.23], [-0.92, 9.23], [-0.92, 12.5], [-1.84, 12.5]],
        leg(-0.42, 1.9, 1.04, 1.04, 9.23, 12.5), leg(1.7, -0.45, 1.04, 1.04, 9.23, 12.5),
      ],
      stones: [[-1.38, 9.66], [-1.38, 10.47], [-1.38, 11.28], [-1.38, 12.08],
        [1.45, 9.7], [1.08, 10.28], [0.63, 10.9], [0.13, 11.55], [-0.27, 12.08],
        [-0.12, 9.66], [0.27, 10.25], [1.15, 11.48], [1.57, 12.06]],
    },
  });
  const setHours = [6, 9];
  const framed = setHours.map((h) => SETS[h].frames.map((p) => placed(p, h)));
  const setOutlines = [...plainSets.filter((_, i) => !setHours.includes(Number(Object.keys(PLAIN.at)[i]))), ...framed];
  const romanSet = {
    ...roman, outlines: setOutlines,
    make: ({ M, F, relief, face }) => {
      const plain = setOutlines.slice(0, -framed.length), top = D.dialZ + SETS.high;
      // beads at the four corners of each stone
      const bead = new THREE.SphereGeometry(SETS.bead, 10, 6).scale(1, 1, 0.8), beads = [], stones = [];
      for (const h of setHours) for (const [t, r] of SETS[h].stones) {
        const [[x, y]] = placed([[t, r]], h);
        stones.push(new THREE.Matrix4().makeTranslation(x, y, top - 0.01).multiply(new THREE.Matrix4().makeRotationZ(-h * 30 * DEG)));
        for (let q = 0; q < 4; q++) {
          const [[a, b]] = placed([[t + SETS.stone * 0.98 * (q < 2 ? -1 : 1) * 0.72, r + SETS.stone * 0.98 * (q % 2 ? -1 : 1) * 0.72]], h);
          beads.push(bead.clone().translate(a, b, top + 0.02));
        }
      }
      return [
        [merge(plain.flat().map((p) => bevelPlate(p, D.dialZ - 0.02, D.dialZ + PLAIN.high, PLAIN.bevel))), relief(F.gold, numeralRoom(face)), 'marker numerals'],
        [merge(framed.flat().map((p) => bevelPlate(p, D.dialZ - 0.02, top, 0.045))), relief(F.gold, { room: NUMERAL_ROOM, share: 0.9, name: 'numeral' }), 'marker settings'],
        [merge(beads), F.gold, 'marker beads'],
        [diamonds.roundStone(SETS.stone), diamonds.stoneMaterial(M), 'marker stones', stones],
      ];
    },
  };

  // -------------------------------------------------------------------------------------------------- the green-rimmed numerals
  // [R] mm, the black part; the green rim goes round it. Serifs are strips of the circle, so a numeral's serifs run together in one bow.
  const RIMMED = size.own('roman', 'RIMMED', {
    r0: 10.17, r1: 12.76, stem: 0.68, slant: 0.6, serif: 0.17, reach: 0.6, rim: 0.1, topV: 1.2, footV: 0.15, serifV: 1.09, topX: 1.36, serifX: 1.1, reachX: 0.6,
    highRim: 0.1, high: 0.17, edge: 0.055, green: '#0c9f5c', gloss: '#808080',
    at: {
      1: [['I', 0.03]], 2: [['I', -0.52], ['I', 0.6]], 4: [['I', -1.63], ['I', -0.53], ['I', 0.57], ['I', 1.66]],
      5: [['V', 0.03]], 6: [['V', -0.53], ['I', 1.14]], 7: [['V', -1.14], ['I', 0.42], ['I', 1.54]],
      8: [['V', -1.62], ['I', -0.03], ['I', 1.05], ['I', 2.15]], 10: [['X', 0]], 11: [['X', -0.65], ['I', 1.19]],
    },
  });
  /** A strip of the circle from t0 to t1 (along the radius r) between two radii. */
  const bow = (t0, t1, r, a, b, n = 6) => {
    const at = (i, q) => { const f = (t0 + (t1 - t0) * i / n) / r; return [q * Math.sin(f), q * Math.cos(f)]; };
    return [...Array.from({ length: n + 1 }, (_, i) => at(i, a)), ...Array.from({ length: n + 1 }, (_, i) => at(n - i, b))];
  };
  function rimmed(letter, t) {
    const R = RIMMED, up = (x, in_) => Math.sqrt(R.r1 ** 2 - x * x) - in_, down = (x, in_) => Math.sqrt(R.r0 ** 2 - x * x) + in_;
    // a slanted stroke ends lower inside its serif, or the corner of its rim would stick out over it
    const slab = (foot, top, w, in_ = R.serif * (foot === top ? 0.5 : 0.9)) => leg(t + foot, t + top, w, w, down(t + foot, in_), up(t + top, in_));
    const head = (x, half) => bow(t + x - half, t + x + half, R.r1, R.r1 - R.serif, R.r1), sole = (x, half) => bow(t + x - half, t + x + half, R.r0, R.r0, R.r0 + R.serif), k = R.reach / 0.6;    // the V's serifs go with the I's
    if (letter === 'I') return [slab(0, 0, R.stem), head(0, R.reach), sole(0, R.reach)];
    if (letter === 'V') return [slab(R.footV, -R.topV, R.slant), slab(-R.footV, R.topV, R.slant), head(-R.serifV, 0.55 * k), head(R.serifV, 0.57 * k), sole(0, 0.56 * k)];
    return [slab(R.topX, -R.topX, R.slant), slab(-R.topX, R.topX, R.slant), ...[-1, 1].flatMap((e) => [head(e * R.serifX, R.reachX), sole(e * R.serifX, R.reachX + 0.05)])];
  }
  const rimmedSets = Object.entries(RIMMED.at).map(([hour, letters]) => letters.flatMap(([letter, t]) => rimmed(letter, t).map((p) => placed(p, Number(hour)))));
  const grown = rimmedSets.map((set) => set.map((p) => insetPoly(p, -RIMMED.rim)));

  // The black is glossy: its flat top mirrors the dark, its edges the light, the ones toward 11 most [R]. Shares of the grey `gloss`.
  const GLOSS_ROOM = 'float side = dot( d.xy, vec2( - 0.34, 0.94 ) ); return mix( mix( 0.12, 1.3, smoothstep( - 0.2, 0.8, side ) ), 0.02, smoothstep( 0.8, 0.95, d.z ) );';

  const GREEN = size.own('roman', 'GREEN', { crest: [D.crestY0, D.crestY1], bar: { r0: 8.74, r1: 12.95, w: 1.62, lume0: 9.02, lume1: 12.67, lumeW: 1.14 } });   // [R] the 41
  const greenRoman = {
    bars: { hours: [9], ...GREEN.bar },                       // [R] shorter of the edge and broader than the other dials'
    crest: GREEN.crest, raise: 0, track: null, outlines: grown,
    make: ({ relief, paint }) => {
      const matt = (hex, roughness) => calm(new THREE.MeshPhysicalMaterial({ color: paint(hex), metalness: 0, roughness, specularIntensity: 0.6, envMapIntensity: 1 }), 0.7, ' numeral');
      const plates = (sets, low, high, bevel) => merge(sets.flat().map((p) => bevelPlate(p, D.dialZ + low, D.dialZ + high, bevel)));
      // overlapping strokes lie in one plane and are one colour, so where they cross nothing shows
      return [[plates(grown, -0.02, RIMMED.highRim, 0.02), matt(RIMMED.green, 0.6), 'marker rims'], [plates(rimmedSets, 0, RIMMED.high, RIMMED.edge), relief(matt(RIMMED.gloss, 0.35), { room: GLOSS_ROOM, share: 1, name: 'gloss' }), 'marker fills']];
    },
  };

  return { roman, romanSet, greenRoman };
};
