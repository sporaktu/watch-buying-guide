// Tudor's hybrid strap: a black leather top pressed with small pyramids like technical cloth, cream stitches along both edges, on a smooth black
// rubber body that shows as a ledge at both sides, with straight ends between the lugs. Two keepers in the same leather, seven holes (four
// show), and the shared folding clasp (folding-clasp.js) on the strap's own line. All figures and their sources: hybrid-line.js.
//
// buildStrap: 'strap 12, ...' is the long piece, 'strap 6, ...' the short one with its keepers. Those first words are read by the wrist view,
// which slides everything that belongs to the short piece as one; buildClasp names the clasp's meshes 'strap 6, ...' for the same reason.
import * as THREE from '../../vendor/three.module.js';
import { gridGeo, merge, rng } from '../../kit/geo.js';
import { foldingClasp } from './folding-clasp.js';
import hybrid from './hybrid-line.js';

// [R] band and keepers: tips repeat at (39, 0), (19, 18) and (-19, 18) px, 41.8 px a mm: pyramids 0.65 on a side, their rows at 45 degrees to the strap
const GRAIN = 0.65, CELLS = 8, PX = 768;        // a pyramid's side; cells and pixels of the repeating tile
const TILE = GRAIN * CELLS;
const THREAD = [204, 196, 162];                 // [R] the stitches' middle tone on the band picture
const ROUND = 0.3;                              // [E] the leather's edge
const mix = (a, b, t) => a + (b - a) * t;

/** The leather: rows of four-sided pyramids with soft tips, uneven like pressed leather, with a fine pore. Colour and normals. */
function paintGrain() {
  const n = PX * PX, H = new Float32Array(n), R = rng(79470), q = PX / CELLS, colour = new Uint8Array(4 * n), normal = new Uint8Array(4 * n);
  const cell = Array.from({ length: CELLS * CELLS }, () => [0.86 + 0.28 * R(), (R() - 0.5) * 0.16, (R() - 0.5) * 0.16]);
  const coarse = Float32Array.from({ length: 128 * 128 }, () => R()), pore = (x, y) => {       // smooth noise that repeats with the tile
    const fx = x / PX * 128, fy = y / PX * 128, i = Math.floor(fx), j = Math.floor(fy), u = fx - i, v = fy - j, g = (a, b) => coarse[((b + 128) % 128) * 128 + (a + 128) % 128];
    return mix(mix(g(i, j), g(i + 1, j), u), mix(g(i, j + 1), g(i + 1, j + 1), u), v) - 0.5;
  };
  for (let y = 0; y < PX; y++) for (let x = 0; x < PX; x++) {
    const cx = Math.floor(x / q), cy = Math.floor(y / q), [tall, ox, oy] = cell[cy * CELLS + cx], u = (x / q - cx) * 2 - 1, v = (y / q - cy) * 2 - 1;
    const slope = (t, o) => (t < o ? (t + 1) / (1 + o) : (1 - t) / (1 - o)), p = Math.min(slope(u, ox), slope(v, oy));   // 0 in the groove, 1 at the tip
    H[y * PX + x] = 0.15 * tall * (p < 0.8 ? p : 0.8 + 0.1 * (1 - ((1 - p) / 0.2) ** 2)) + 0.018 * pore(x, y);
  }
  const k = PX / TILE / 2;
  for (let y = 0; y < PX; y++) for (let x = 0; x < PX; x++) {
    const i = y * PX + x, nx = -(H[y * PX + (x + 1) % PX] - H[y * PX + (x + PX - 1) % PX]) * k, ny = -(H[((y + 1) % PX) * PX + x] - H[((y + PX - 1) % PX) * PX + x]) * k, l = 1 / Math.hypot(nx, ny, 1);
    normal[4 * i] = 127.5 + 127.5 * nx * l; normal[4 * i + 1] = 127.5 + 127.5 * ny * l; normal[4 * i + 2] = 127.5 + 127.5 * l; normal[4 * i + 3] = 255;
    const v = 16 + 30 * Math.min(1, H[i] / 0.1);        // dark in the grooves. [R] median 34, brightest tenth 75, darkest 0
    colour[4 * i] = v; colour[4 * i + 1] = v; colour[4 * i + 2] = v + 1; colour[4 * i + 3] = 255;
  }
  return { colour, normal };
}
function texture(data, aniso, srgb) {
  const t = new THREE.DataTexture(data, PX, PX, THREE.RGBAFormat);
  t.wrapS = t.wrapT = THREE.RepeatWrapping; t.generateMipmaps = true; t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter; t.anisotropy = aniso;
  if (srgb) t.colorSpace = THREE.SRGBColorSpace;
  t.rotation = Math.PI / 4;                     // the rows' slant
  t.needsUpdate = true;
  return t;
}

export default (size) => {
  const { D } = size, { solveHybrid } = size.part(hybrid);

  /** A piece of the strap: u and the lift of its line at s, and which way it runs. */
  const pieces = (L) => [
    { name: 'strap 12', long: true, len: L.lenLong, u: (s) => s, lift: (s) => L.lift(s), holes: L.o.holes.map((a) => L.uClasp + a) },
    { name: 'strap 6', long: false, len: L.lenShort, u: (s) => 2 * L.half - s, lift: () => 0, holes: [] },
  ];

  /** Light that reaches the outside at s: less in under the bezel, and under the clasp. */
  const lit = (L, P, s) => { const [y] = L.at(P.u(s), 0), t = Math.min(1, Math.max(0, (Math.abs(y) - 18.9) / 4)); return s < 30 ? 0.5 + 0.5 * t * t * (3 - 2 * t) : 1; };

  /**
   * A body along a piece: section(s) -> closed list of [x, h], anticlockwise seen towards growing s on the long piece, the same count at every
   * s. pairs: [index of the side that runs from x = -1.1 to 1.1 on top, the same below], cut out at the holes.
   */
  function sweep(L, P, st, section, tone, { closeA = true, closeB = true, pairs = [] } = {}) {
    const rows = st.map(section), n = rows[0].length, point = (s, x, h, o) => { const p = L.at(P.u(s), h + P.lift(s)); o[0] = x; o[1] = p[0]; o[2] = p[1]; };
    const g = gridGeo(st.length, n, (i, j, o) => point(st[i], rows[i][j][0], rows[i][j][1], o), (i, j, o) => { const [x] = rows[i][j % n]; o[0] = x / TILE; o[1] = st[i] / TILE; },
      { closedJ: true, flip: !P.long, color: (i, j, o) => { o[0] = o[1] = o[2] = tone(st[i], rows[i][j]); } });
    if (P.holes.length) {
      const gone = new Set(), r = 1.1;
      st.forEach((s, i) => { if (i < st.length - 1 && P.holes.some((c) => s > c - r - 1e-6 && st[i + 1] < c + r + 1e-6)) for (const j of pairs) gone.add(i * n + j); });
      const ix = g.index.array, keep = [];
      for (let q = 0; q < ix.length; q += 6) if (!gone.has(q / 6)) for (let k = 0; k < 6; k++) keep.push(ix[q + k]);
      g.setIndex(keep);
    }
    const list = [g];
    for (const [i, on, flip] of [[0, closeA, P.long], [st.length - 1, closeB, !P.long]]) if (on) {
      const mx = 0, mh = rows[i].reduce((t, p) => t + p[1], 0) / n;
      list.push(gridGeo(2, n, (a, j, o) => point(st[i], mix(mx, rows[i][j][0], a ? 1 : 0.02), mix(mh, rows[i][j][1], a ? 1 : 0.02), o), (a, j, o) => { const [x, h] = rows[i][j % n]; o[0] = x * a / TILE; o[1] = h * a / TILE; },
        { closedJ: true, flip: !flip, color: (a, j, o) => { o[0] = o[1] = o[2] = tone(st[i], rows[i][j]) * 0.8; } }));
    }
    return list;
  }

  /** The face round a hole, from the square that was cut out to the round edge, and the hole's wall. */
  function hole(L, P, c, hOut, hIn, wall) {
    const n = 32, R = L.o.holeR, sq = (w) => { const x = Math.cos(w), y = Math.sin(w), k = 1.1 / Math.max(Math.abs(x), Math.abs(y)); return [x * k, y * k]; }, list = [];
    const put = (x, s, h, o) => { const p = L.at(P.u(s), h + P.lift(s)); o[0] = x; o[1] = p[0]; o[2] = p[1]; }, uv = (p, o) => { o[0] = p[0] / TILE; o[1] = (c + p[1]) / TILE; };
    const spot = (i, j) => { const w = 2 * Math.PI * (i % n) / n, a = sq(w), b = [R * Math.cos(w), R * Math.sin(w)]; return [mix(a[0], b[0], j / 2), mix(a[1], b[1], j / 2)]; };
    for (const [h, flip] of [[hOut, false], [hIn, true]]) if (h) list.push(gridGeo(n, 3, (i, j, o) => { const p = spot(i, j); put(p[0], c + p[1], h(p[0], c) - (j === 2 ? 0.05 * (flip ? -1 : 1) : 0), o); }, (i, j, o) => uv(spot(i, j), o),
      { closedI: true, flip, color: (i, j, o) => { o[0] = o[1] = o[2] = j === 2 ? 0.6 : 0.95; } }));
    if (wall) list.push(gridGeo(n, 2, (i, j, o) => { const p = spot(i, 2); put(p[0], c + p[1], mix(wall[0], wall[1], j), o); }, (i, j, o) => { o[0] = i / n; o[1] = j * 0.3; }, { closedI: true, flip: false, color: (i, j, o) => { o[0] = o[1] = o[2] = j ? 0.45 : 0.25; } }));
    return list;
  }

  /** Rows along a piece: close on the bends, at both ends, over the ramp, and one each side of every hole. */
  function stations(L, P, from, to) {
    const at = new Set(), cuts = P.holes.flatMap((c) => [c - 1.1, c + 1.1]);
    const span = (a, b, d) => { if (b <= a) return; const n = Math.max(1, Math.ceil((b - a) / d)); for (let k = 0; k <= n; k++) at.add(+(a + (b - a) * k / n).toFixed(4)); };
    for (const k of [0, 0.06, 0.16, 0.3, 0.45]) { at.add(+(from + k).toFixed(4)); at.add(+(to - k).toFixed(4)); }
    span(from + 0.45, 3, 0.35); span(3, to - (P.long ? L.o.tail : 0.45), 0.8); if (P.long) { span(to - L.o.tail, to - 2, 0.7); span(to - 2, to - 0.45, 0.2); }
    return [...at].filter((s) => s >= from && s <= to && !cuts.some((c) => Math.abs(c - s) < 0.12)).concat(cuts).sort((a, b) => a - b).filter((s, i, all) => !i || s - all[i - 1] > 0.02);
  }
  const eased = (d, r) => (d >= r ? 0 : r - Math.sqrt(Math.max(0, r * r - (r - d) ** 2)));        // how far an edge has rounded off, d from the end

  function rubber(L, P) {
    const o = L.o, r = 0.35, arc = (cx, ch, w0, rr) => [0, 1, 2, 3].map((k) => { const w = w0 + Math.PI / 2 * k / 3; return [cx + rr * Math.cos(w), ch + rr * Math.sin(w)]; });
    const section = (s) => {
      const d = Math.min(s + o.reach, P.len - s), off = eased(d, 0.45), w = Math.max(0.4, L.halfAt(Math.max(0, s), P.long) - off * 0.5), h0 = -o.down + off, h1 = L.top(Math.max(0, s)) - o.step - off;
      return [[-1.1, h0], [1.1, h0], ...arc(w - r, h0 + r, -Math.PI / 2, r), ...arc(w - r, h1 - r, 0, r), [1.1, h1], [-1.1, h1], ...arc(-w + r, h1 - r, Math.PI / 2, r), ...arc(-w + r, h0 + r, Math.PI, r)];
    };
    const list = sweep(L, P, stations(L, P, -o.reach, P.len), section, (s, [, h]) => (h < 0 ? 0.9 : 1) * lit(L, P, s), { pairs: [0, 10] });
    for (const c of P.holes) list.push(...hole(L, P, c, null, () => -o.down, [L.top(c) + L.crown(c) - 0.05, -o.down + 0.02]));
    return merge(list);
  }

  function leather(L, P) {
    const o = L.o, X = [0.55, 0.8], out = (s) => Math.max(0.3, L.halfAt(Math.max(0, s), P.long) - o.ledge);
    const topAt = (s, x, w) => L.top(Math.max(0, s)) + L.crown(Math.max(0, s)) * (1 - (x / w) ** 2);
    const section = (s) => {
      const d = Math.min(s + o.reach - 0.2, P.len - o.ledge - s), off = eased(d, 0.5), w = out(s), f = w - ROUND, low = L.top(Math.max(0, s)) - o.step - 0.15, t = (x) => topAt(s, x, w) - off, ks = [0, 1, 2, 3, 4], xs = [f, ...X.slice().reverse().map((k) => f * k), 1.1];
      const edge = ks.map((k) => { const a = Math.PI / 2 * k / 4; return [f + ROUND * Math.cos(a), t(f) - ROUND + ROUND * Math.sin(a)]; });
      return [[w, low], ...edge, ...xs.slice(1).map((x) => [x, t(x)]), ...xs.slice(1).reverse().map((x) => [-x, t(x)]), ...edge.slice().reverse().map(([x, h]) => [-x, h]), [-w, low]];
    };
    const st = stations(L, P, -o.reach + 0.2, P.len - (P.long ? o.ledge : 0.2)), j = 1 + 5 + 2;
    const list = sweep(L, P, st, section, (s, [x, h]) => (h < L.top(Math.max(0, s)) - o.step + 0.05 ? 0.35 : 1) * lit(L, P, s) * (P.long ? 1 : under(L, s, x)), { pairs: [j] });
    for (const c of P.holes) list.push(...hole(L, P, c, (x) => topAt(c, x, out(c)), null, null));
    return merge(list);
  }
  /** The short piece is dark where the long one lies on it. */
  const under = (L, s, x) => { const d = L.lenLong - (2 * L.half - s); return d < 0 || Math.abs(x) > L.halfAt(L.lenLong - d, true) + 0.4 ? 1 : 0.35; };

  /** Stitches along a line of [s, x]: each two plies twisted round each other, its ends diving into the leather. */
  function stitches(L, P, path, out) {
    const o = L.o.stitch, len = [0]; for (let i = 1; i < path.length; i++) len.push(len[i - 1] + Math.hypot(path[i][0] - path[i - 1][0], path[i][1] - path[i - 1][1]));
    const all = len[len.length - 1], n = Math.max(1, Math.round(all / o.pitch)), step = all / n, long = o.len * step / o.pitch;
    const at = (q) => { let i = 0; while (i < len.length - 2 && len[i + 1] < q) i++; const f = (q - len[i]) / (len[i + 1] - len[i] || 1); return [mix(path[i][0], path[i + 1][0], f), mix(path[i][1], path[i + 1][1], f)]; };
    const R = rng(Math.round(all * 100) + (P.long ? 1 : 2)), m = 11, sides = 6, ply = o.r * 0.66, turn = o.r * 0.42;
    for (let k = 0; k < n; k++) {
      const c = (k + 0.5) * step, lean = 0.07 + 0.05 * R(), phase = R() * 6;
      for (const side of [0, Math.PI]) out.push(gridGeo(m, sides, (i, j, q) => {
        const t = i / (m - 1) * 2 - 1, [s, x] = at(Math.min(all, Math.max(0, c + t * long / 2))), [s2, x2] = at(Math.min(all, c + t * long / 2 + 0.05)), [s1, x1] = at(Math.max(0, c + t * long / 2 - 0.05)), l = Math.hypot(s2 - s1, x2 - x1) || 1, ds = (s2 - s1) / l, dx = (x2 - x1) / l;
        const end = Math.abs(t) ** 7, w = phase + side + t * 4.2, a = 2 * Math.PI * j / sides, rr = ply * (1 - 0.45 * end), across = turn * Math.cos(w) + rr * Math.cos(a) + lean * t * long * 0.5, up = turn * Math.sin(w) + rr * Math.sin(a) + o.r * 0.7 - 0.42 * end;
        const S = s - dx * across, X = x + ds * across, half = L.halfAt(Math.max(0, S), P.long) - L.o.ledge, h = L.top(Math.max(0, S)) + L.crown(Math.max(0, S)) * (1 - Math.min(1, (X / half) ** 2)) + up, p = L.at(P.u(S), h + P.lift(S));
        q[0] = X; q[1] = p[0]; q[2] = p[1];
      }, (i, j, q) => { q[0] = j / sides; q[1] = i / m; }, { closedJ: true, flip: !P.long, color: (i, j, q) => { const t = Math.abs(i / (m - 1) * 2 - 1), a = Math.sin(2 * Math.PI * j / sides); q[0] = q[1] = q[2] = (1 - 0.5 * t ** 5) * (0.78 + 0.22 * a) * lit(L, P, Math.max(0, at(c)[0])); } }));
    }
  }
  function sewn(L, P) {
    const o = L.o.stitch, list = [], edge = (s) => L.halfAt(s, P.long) - o.inset, line = (a, b, f) => { const q = []; for (let k = 0, n = Math.ceil(Math.abs(b - a)); k <= n; k++) { const s = mix(a, b, k / n); q.push([s, f(s)]); } return q; };
    if (P.long) {
      const end = P.len - 1.9;                             // up one side, across the tip, down the other
      stitches(L, P, line(o.from, end, edge), list); stitches(L, P, line(o.from, end, (s) => -edge(s)), list);
      stitches(L, P, [[end, -edge(end) + 0.2], [end, edge(end) - 0.2]], list);
      for (const q of [1, -1]) stitches(L, P, line(L.uClasp + o.innerA[0], L.uClasp + o.innerA[1], () => q * o.inner), list);
    } else for (const q of [1, -1]) stitches(L, P, line(o.from, P.len - 2, (s) => q * edge(s)), list);
    return merge(list);
  }

  /** The two keepers: bands of the same leather round both pieces. */
  function keepers(L) {
    const o = L.o, list = [];
    for (const [a0, a1] of o.keepers) {
      const u0 = L.uClasp + a0, u1 = L.uClasp + a1, um = (u0 + u1) / 2, hi = L.lift(um) + L.top(um) + L.crown(um) + 0.12, lo = -o.down - 0.06, w = o.keeperHalf - o.keeperT, r = 0.9, n = 7;
      // the inside line, anticlockwise with x to the right and h up, and its outward direction
      const line = [];
      for (const [cx, ch, w0] of [[w - r, lo + r, -Math.PI / 2], [w - r, hi - r, 0], [-w + r, hi - r, Math.PI / 2], [-w + r, lo + r, Math.PI]]) for (let k = 0; k <= n; k++) { const a = w0 + Math.PI / 2 * k / n; line.push([cx + r * Math.cos(a), ch + r * Math.sin(a), Math.cos(a), Math.sin(a)]); }
      const run = [0]; for (let k = 1; k < line.length; k++) run.push(run[k - 1] + Math.hypot(line[k][0] - line[k - 1][0], line[k][1] - line[k - 1][1]) + o.keeperT * Math.hypot(line[k][2] - line[k - 1][2], line[k][3] - line[k - 1][3]));
      const L1 = run[run.length - 1] + 2 * (w - r), t = o.keeperT, e = 0.4, cross = [[0, 0], [0, t - e], [0.12, t - 0.12], [e, t], ...[0.25, 0.5, 0.75].map((f) => [mix(e, a1 - a0 - e, f), t + 0.1]), [a1 - a0 - e, t], [a1 - a0 - 0.12, t - 0.12], [a1 - a0, t - e], [a1 - a0, 0], [0, 0]];
      // thin where it lies against the wrist
      const d = (k, c) => c * (line[k][3] < -0.3 ? mix(1, 0.5, Math.min(1, (-line[k][3] - 0.3) / 0.6)) : 1);
      list.push(gridGeo(cross.length, line.length, (i, j, q) => { const k = d(j, cross[i][1]), p = L.at(u0 + cross[i][0], line[j][1] + line[j][3] * k); q[0] = line[j][0] + line[j][2] * k; q[1] = p[0]; q[2] = p[1]; },
        (i, j, q) => { q[0] = (j < line.length ? run[j] : L1) / TILE; q[1] = (cross[i][0] + cross[i][1]) / TILE; }, { closedJ: true, color: (i, j, q) => { q[0] = q[1] = q[2] = cross[i][1] < 0.1 ? 0.3 : 1; } }));
    }
    return merge(list);
  }

  async function buildStrap({ M, report }) {
    const L = solveHybrid(), group = new THREE.Group(), t0 = performance.now(), grain = paintGrain(), paintMs = Math.round(performance.now() - t0);
    group.name = 'strap';
    const top = new THREE.MeshPhysicalMaterial({ color: 0xffffff, roughness: 0.62, metalness: 0, specularIntensity: 0.4,     // pressed leather this black has little gloss of its own
      vertexColors: true, map: texture(grain.colour, M.maxAniso, true), normalMap: texture(grain.normal, M.maxAniso, false) });
    const body = new THREE.MeshStandardMaterial({ color: 0x17181a, roughness: 0.6, metalness: 0, vertexColors: true });
    const thread = new THREE.MeshStandardMaterial({ color: new THREE.Color().setRGB(...THREAD.map((v) => v / 255), THREE.SRGBColorSpace), roughness: 0.8, metalness: 0, vertexColors: true });
    top.name = 'strap leather'; body.name = 'strap rubber'; thread.name = 'strap thread';
    const add = (g, m, name) => { const mesh = new THREE.Mesh(g, m); mesh.name = name; mesh.castShadow = mesh.receiveShadow = true; group.add(mesh); };
    for (const P of pieces(L)) { add(rubber(L, P), body, `${P.name}, rubber`); add(leather(L, P), top, `${P.name}, leather`); add(sewn(L, P), thread, `${P.name}, stitches`); }
    add(keepers(L), top, 'strap 6, keepers');
    const bar = (q) => { const g = new THREE.CylinderGeometry(L.o.barR, L.o.barR, D.lugGap + 0.3, 24, 1); g.rotateZ(Math.PI / 2); g.translate(0, q * L.o.bar[0], L.o.bar[1]); g.setAttribute('color', new THREE.BufferAttribute(new Float32Array(3 * g.attributes.position.count).fill(0.2), 3)); return g; };
    add(merge([bar(1), bar(-1)]), M.brushedAO, 'spring bars');
    let triangles = 0; group.traverse((o) => { if (o.isMesh) triangles += o.geometry.index.count / 3; });
    report.strap = { ...L.summary, triangles, draws: group.children.length, paintMs };
    for (const f of L.failures) report.warnings.push(`strap: ${f}`);
    return { group };
  }

  /** The folding clasp on this strap's line. steel: the watch's own two steels, if it has any for the display case. */
  async function buildClasp({ M, report, steel }) {
    const L = solveHybrid(), c = foldingClasp({ M, width: 2 * L.halfAt(L.uClasp, true), place: L.place, low: L.low, top: L.claspTop, steel, name: 'strap 6' });
    report.clasp = { triangles: c.triangles, engraving: 'TUDOR', inside: 'estimate' };
    for (const f of c.failures) report.warnings.push(`clasp: ${f}`);
    return { group: c.group };
  }
  return { buildStrap, buildClasp };
};
