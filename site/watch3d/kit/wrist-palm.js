// The watch in the hand: puts what wrist-held.js works out on the watch's own meshes and on the open hand (wrist-open.js). wrist.js makes one
// of these when a stop that shows the hand is first asked for, or a little before (layAhead()), and lends it what it knows of a watch: corners(), taken(), faces().
import * as THREE from '../vendor/three.module.js';
import { SIDE, CELL, HALF, sheet, cover, read, blur, spread, stand, put, rest, layBand } from './wrist-held.js';
import { twiceRound } from './wrist-twice.js';

const D = Math.PI / 180;
// Where in the hand the middle of the watch lies (as the first hand is drawn, for a wrist of 193 mm), how far it is turned there, how far the skin
// gives where it carries the head, how far a finger stays off the watch, and how deep the band may lie in the skin, in millimetres.
export const LIES = { hand: { place: [98, -1], turn: 14 }, handback: { place: [98, -1], turn: 14 } };
const GIVES = 0.9, CLEAR = 0.5, SINKS = 0.6;
/** The map of the soft shadow under the watch: how many squares, and over how many millimetres. */
export const SHEET = { side: SIDE, wide: SIDE * CELL };

/** A generator: it yields every few thousand corners, and can be left there as long as the watch has its own shapes again when it goes on.
 *  kit: { corners(o, fn), faces(g, fn, from, to), turns(o, fn): corners() as such a generator }. made: the open arm (makeArm), list: its digits as form.hand.digits, mesh: { position, normal, finger, ranges }
 *  as armMesh() gave them. t: what taken() found of the watch. k: how large the hand is of the one drawn. */
export function* layIn({ kit, made, list, mesh, t, k, back, lies, bare }) {
  const s = back ? -1 : 1, { corners, faces, turns } = kit, INF = Infinity, MANY = 6000;      // MANY: how many corners or triangles at a time
  const skin0 = { position: mesh.position, index: mesh.index };

  // ---- The band: its two halves, from the lug to where they part. s is how far along a half a place is, from its lug.
  const { W, did } = t, has = W.has, all = t.parts.flatMap((p) => p.pieces).filter((q) => q.n), strap = did.how === 'strap';
  const twice = twiceRound(t.parts, corners, s, has);      // a strap that goes round the wrist twice, laid out straight (wrist-twice.js), whether it slides through its buckle or is sold in lengths; null for every other band
  const named = (o, is) => { for (; o && o !== t.group; o = o.parent) if (is.test(o.name)) return true; return false; }, isClasp = (o) => named(o, /clasp|buckle/i);
  const own = all.filter((q) => (q.clasp = isClasp(q.part.o))), u0 = own.length ? Math.min(...own.map((q) => q.u0)) : has / 2, u1 = own.length ? Math.max(...own.map((q) => q.u1)) : has / 2;
  // A bracelet parts at one end of its clasp, which stays whole on the half from 6. A strap comes out of its buckle, which stays on its short half;
  // lengthen() has told the two apart: what belongs to the long one has a `tip`. half: 0 the one from 6, 1 the one from 12, -1 both (one piece: it is cut).
  const body = all.filter((q) => q.long > 25 && !q.clasp), six = twice ? twice.half === 0 : strap && body.some((q) => q.u1 > has - 10 && q.tip), tip = strap ? (body.find((q) => q.tip) || {}).tip : null;
  for (const q of all) { const m = q.body.u; q.half = strap ? (!!q.tip === six ? 0 : 1) : q.clasp || m > u0 + 1 ? 0 : 1; if (!strap && !q.clasp && q.u0 < u0 - 12 && q.u1 > u1 + 12) q.half = -1; }
  if (twice) for (const q of all) q.half = twice.parts.has(q.part) ? twice.half : 1 - twice.half;
  const halfOf = (q, u) => (q.half < 0 ? (u > (u0 + u1) / 2 ? 0 : 1) : q.half), alongOf = (h, u) => (h ? u : has - u), clamped = (v, a, b) => Math.max(a, Math.min(b, v));
  // Where a half's first joint is, often before the loop leaves the lugs (below 0). A strap turns round its bar, 2 mm from its end, and so does a mesh,
  // which is all small pieces there. A bracelet's first link begins there; what is before it is an end piece, part of the case, and stays (still).
  // Rubber modelled in pieces is a strap all the same: its name says so.
  const rubber = all.filter((q) => !q.clasp && named(q.part.o, /\bstrap\b/i)).length > 4 && !all.some((q) => named(q.part.o, /bracelet/i));
  const links = did.how === 'links' && !rubber, pitch = links ? did.pitch : 6, middle = (q) => alongOf(halfOf(q, q.body.u), q.body.u);      // of the link it is a part of: a link's finishes are pieces of their own, and go together
  const ofCase = (q) => named(q.part.o, /\blugs?\b/i);      // lugs drawn with the strap
  const roots = [0, 1].map((h) => {
    if (twice && h === twice.half) return twice.root;
    const mine = all.filter((q) => !q.clasp && (q.half === h || q.half < 0)), end = (q) => alongOf(h, h ? q.u0 : q.u1), root = mine.filter((q) => (links ? middle(q) < -0.25 * pitch : !ofCase(q))), least = Math.min(...root.map(end));
    if (root.length && (!links || (root.length > 40 && root.every((q) => q.long < pitch * 0.9)))) return { bar: true, least, start: clamped(least + 2, -6, 3), tongue: least < -8.5, near: [] };      // tongue: it goes on under the case, and that stays there
    const mids = links ? mine.filter((q) => q.long > pitch * 0.6 && q.long < pitch * 1.8).map((q) => alongOf(h, (q.u0 + q.u1) / 2)).filter((l) => l > -0.25 * pitch) : [];      // each piece's own middle, not its link's: a strip of shade joined to the first link moves the link's middle back, and it would pass for an end piece
    return { bar: false, start: links ? clamped((mids.length ? Math.min(...mids) : 3 + pitch / 2) - pitch / 2, -8, 10) : 0 };
  }), still = (q) => { const r = roots[Math.max(0, q.half < 0 ? halfOf(q, q.body.u) : q.half)]; return r.bar && !(links && q.body.tied) ? !links && ofCase(q) : links && (middle(q) < r.start || q.body.tied) && q.body.long < pitch * 1.8; };

  // A strap that goes on in a part of the case (a pad that lies under the back and whose ends lie under the strap) is held there: it leaves the
  // case bit by bit, over EASE mm, and what is sewn to it (the same name but for the last word) with it. from: where that begins, along its half.
  const EASE = 5, sewn = (q) => q.part.o.name.replace(/\s*\S+$/, ''), ties = all.filter((q) => q.body.tied && q.half >= 0 && !still(q)).map((q) => ({ half: q.half, name: sewn(q), from: alongOf(q.half, q.half ? q.u0 : q.u1) }));
  if (ties.length) for (const q of all) q.tie = still(q) ? null : ties.find((e) => e.half === q.half && e.name === sewn(q)) || null;

  // ---- The head: its underside, and its top for the fingers
  const under = sheet(INF), over = sheet(-INF), P = [];
  const lay = function* (o, map, own = () => true) { P.length = 0; yield* turns(o, (x, y, z) => P.push(x, y, s * z)); const g = o.geometry, per = g.getAttribute('position').count, copies = P.length / 3 / per, n = g.index ? g.index.count : per; let done = 0; for (let c = 0; c < copies; c++) for (let from = 0; from < n; from += MANY) { faces(g, ([a, b, d]) => { if (!own(a, c)) return; a = 3 * (a + c * per); b = 3 * (b + c * per); d = 3 * (d + c * per); for (const [m, w] of map) cover(m, w, P[a], P[a + 1], P[a + 2], P[b], P[b + 1], P[b + 2], P[d], P[d + 1], P[d + 2]); }, from, from + MANY); if ((done += Math.min(MANY, n - from)) >= MANY) { done = 0; yield; } } };
  const parts = new Map(t.parts.map((p) => [p.o, p])), solid = (o) => { const m = [].concat(o.material)[0]; return m && m.visible !== false; };
  for (const { o } of t.meshes) if (!parts.has(o) && solid(o)) yield* lay(o, [[under, -1], [over, 1]]);
  // what of the band is part of the case and never moves: its end pieces
  const ends = (part) => { const held = part.pieces.map((q) => q.n && still(q)); return (i, c) => { const e = part.of ? part.of[i] : c; return e >= 0 && held[e]; }; };
  for (const { o } of t.meshes) if (parts.has(o) && solid(o)) yield* lay(o, [[under, -1], [over, 1]], ends(parts.get(o)));

  // With the dial up the band sets off from the lugs over the rim of the palm, and can only rise so steeply: the head lies as level as that asks
  const carried = under.slice(), RISE = Math.tan(20 * D);
  if (!back) for (const h of [0, 1]) {
    const w = 8, side = h ? 1 : -1, b = t.W.built(h ? 1 : t.W.has - 1), y0 = Math.abs(b[0]), z0 = b[1];
    for (let j = 0; j < SIDE; j++) for (let i = 0; i < SIDE; i++) { const x = i * CELL - HALF, y = (j * CELL - HALF) * side, o = j * SIDE + i; if (Math.abs(x) > w || y < y0 || y > y0 + 26) continue; carried[o] = Math.min(carried[o], z0 + (y - y0) * RISE); }
  }

  // ---- The hand under it: three times over, as leaning it changes what lies highest
  const palm = function* (at) { const map = sheet(-INF), p = skin0.position, ix = skin0.index, q = new Float32Array(p.length), v = [0, 0, 0]; for (let i = 0; i < p.length; i += 3) { if (i % (3 * MANY) === 0) yield; if (p[i] < 10) { q[i] = 1e4; continue; } put(at, p[i] * k, p[i + 1] * k, p[i + 2] * k, v); q[i] = v[0]; q[i + 1] = v[1]; q[i + 2] = v[2]; }
    for (let i = 0; i < ix.length; i += 3) { if (i % (3 * MANY) === 0) yield; const [a, b, c] = [3 * ix[i], 3 * ix[i + 1], 3 * ix[i + 2]]; if (q[a] > 200 || q[b] > 200 || q[c] > 200) continue; cover(map, 1, q[a], q[a + 1], q[a + 2], q[b], q[b + 1], q[b + 2], q[c], q[c + 1], q[c + 2]); } return map; };
  let lean = [0, 0], up = 0, at; const [L, B] = made.size, place = [(24 + (lies.place[0] - 24) * L) * k, lies.place[1] * B * k];
  // the fingers are left out of it: they close round the head once it lies
  for (let n = 0; n < 3; n++) { at = stand(back, place, lies.turn, lean, up); const [a, b, h] = yield* rest(yield* palm(at), carried, GIVES * k); lean = [lean[0] + a, lean[1] + b]; up += h; at = stand(back, place, lies.turn, lean, up); }
  { const map = yield* palm(at); let m = -1e9; for (let i = 0; i < under.length; i++) if (Number.isFinite(under[i]) && map[i] > -60) m = Math.max(m, map[i] - under[i]); up += m - GIVES * k; } at = stand(back, place, lies.turn, lean, up);
  const inv = [0, 1, 2].map((j) => [0, 1, 2].map((i) => at.m[i][j])), home = (x, y, u) => { const p = x - at.at[0], q = y - at.at[1], r = u - at.at[2]; return inv.map((m) => (m[0] * p + m[1] * q + m[2] * r) / k); };

  // ---- The fingers: each as far closed as leaves it clear of the head
  // They close round a small watch further than round a large one, and then open again as far as they must.
  let x0 = SIDE, x1 = 0; for (let j = Math.floor((HALF - 8) / CELL); j < (HALF + 8) / CELL; j++) for (let i = 0; i < SIDE; i++) if (Number.isFinite(under[j * SIDE + i])) { x0 = Math.min(x0, i); x1 = Math.max(x1, i); }
  const width = (x1 - x0) * CELL, round = Math.max(0.75, Math.min(1.3, 1 + (40 - width / k / B) * 0.025));
  const four = list.slice(0, 4), low = [0, 0, 0, 0], bend = (d, c) => ({ ...d, bend: d.bend.map((b, i) => b * (i ? 0.45 + 0.55 * c : 0.7 + 0.3 * c)) });
  const digitsAt = (c) => [...four.map((d, i) => (c[i] === 1 ? d : bend(d, c[i]))), list[4]];
  const hits = (f) => { const v = [0, 0, 0]; for (let q = f.knots[1] * 0.75; q < f.L; q += 2.5) { const c = f.at(q, f.C), u = f.at(q, f.U), e = f.at(q, f.E); for (const a of [-1.3, -0.85, -0.4, 0, 0.4, 0.85, 1.3]) { const sn = Math.sin(a), cs = -Math.cos(a), r = f.reach(q, sn, cs, true) + CLEAR / k; put(at, (c[0] + r * (cs * u[0] + sn * e[0])) * k, (c[1] + r * (cs * u[1] + sn * e[1])) * k, (c[2] + r * (cs * u[2] + sn * e[2])) * k, v); const lo = read(under, v[0], v[1]), hi = read(over, v[0], v[1]); if (v[2] > lo && v[2] < hi + CLEAR) return true; } } return false; };
  const hi = [round, round, round, round]; yield; { const d = made.hands(digitsAt(hi)); yield; for (let i = 0; i < 4; i++) { if (!hits(d[i])) low[i] = round; yield; } }
  for (let n = 0; n < 5; n++) { if (low.every((q, i) => q === hi[i])) break; const m = low.map((q, i) => (q + hi[i]) / 2), d = made.hands(digitsAt(m)); yield; for (let i = 0; i < 4; i++) if (low[i] !== hi[i]) { if (hits(d[i])) hi[i] = m[i]; else low[i] = m[i]; yield; } }
  const now = yield* made.rebend(digitsAt(low), bare), position = mesh.position.slice(), normal = mesh.normal.slice(), finger = mesh.finger.slice();
  now.corners.forEach((c, i) => { if (!c) return; const [a] = mesh.ranges[i]; position.set(c.position, 3 * a); normal.set(c.normal, 3 * a); finger.set(c.finger, 4 * a); });

  // ---- The band's shape: how high its underside was at u where its long half climbs over the buckle
  // where the long half climbs over the buckle it is brought down again: how high its underside was at u, and how it sloped
  const low_ = (q, u) => (q.tip ? q.tip(clamped(u, 2, has - 2))[0] : 0), slope = (q, u) => (q.tip ? Math.atan((low_(q, u + 1) - low_(q, u - 1)) / 2) : 0);
  // how thick it is along each half, from O before the lug: the least and the greatest height off the inside line, and how wide
  const O = 10, N = Math.ceil(has) + 30 + O, bins = [0, 1].map(() => ({ lo: new Float32Array(N).fill(INF), hi: new Float32Array(N).fill(-INF), end: 0, wide: 0 }));
  const flatY = (q, u, y, z) => { const lift = low_(q, u); if (!lift && !q.tip) return [y, z]; const b = W.built(u), a = -slope(q, u), c = Math.cos(a), d = Math.sin(a), py = b[0] + b[2] * lift, pz = b[1] + b[3] * lift, dy = y - py, dz = z - pz; return [b[0] + dy * c - dz * d, b[1] + dy * d + dz * c]; };
  for (const p of t.parts) if (twice && twice.parts.has(p)) twice.fill(p, bins[twice.half], O, N); else yield* turns(p.o, (x, y, z, i, c) => {
    const q = p.pieces[p.of ? p.of[i] : c]; if (!q || !q.n) return; const u = p.us ? p.us[i] : (q.u0 + q.u1) / 2, h = halfOf(q, u), l = alongOf(h, u), b = bins[h], r = roots[h]; if (r.bar && l < r.least + 8 && (links || !still(q))) r.near.push([y, z, l]);
    if (l < -O || l >= N - O || still(q)) return;
    const [fy, fz] = flatY(q, u, y, z), g = W.height(fy, fz, u), j = Math.round(l) + O; b.lo[j] = Math.min(b.lo[j], g); b.hi[j] = Math.max(b.hi[j], g); if (l > b.end) b.end = l; if (l > 12 && !q.clasp) b.wide = Math.max(b.wide, Math.abs(x));
  });
  const thickness = (() => { const v = bins.flatMap((b) => [...b.hi].filter((q, i) => Number.isFinite(q) && i > 8 + O && i < 55 + O)).sort((a, b) => a - b); return clamped(v[v.length >> 1] || 3, 1.5, 7); })();
  // the bar of a strap: half its thickness in from the end that is furthest from its middle a little way on
  const barOf = ({ near, least }) => { const on = near.filter((q) => q[2] > least + 5), c = [0, 1].map((i) => (Math.min(...on.map((q) => q[i])) + Math.max(...on.map((q) => q[i]))) / 2), far_ = (q) => Math.hypot(q[0] - c[0], q[1] - c[1]), tip_ = near.reduce((b, q) => (far_(q) > far_(b) ? q : b), near[0]), f = Math.min(2, thickness / 2) / far_(tip_); return [0, 1].map((i) => tip_[i] + (c[i] - tip_[i]) * f); };
  const halves = [0, 1].map((h) => {
    const b = bins[h]; if (b.end < 15) return null; const side = h ? 1 : -1, m = thickness / 2;
    const near = (map, i, f, bad) => { let v = bad; for (let j = i - 2; j <= i + 2; j++) if (Number.isFinite(map[j])) v = f(v, map[j]); return v; };
    const holds = !own.length ? INF : strap || twice ? (h === (six ? 1 : 0) ? alongOf(h, h ? u0 : u1) : INF) : h ? INF : has - u1;
    const root = roots[h], { start, bar } = root, zero = Math.floor(Math.min(start, 0)) - (bar ? 0 : 1), pin = bar && !root.tongue ? barOf(root).map((q, i) => q * (i ? s : side)) : null;      // zero: from where it is reckoned
    return { side, end: b.end, wide: b.wide, zero, links: links && !bar, from: start - zero, length: b.end - zero, rigid: holds - zero, pitch: bar ? 6 : pitch, whole: !!pin,
      built: (i) => { if (pin && i <= 0) return pin; if (twice && h === twice.half) return twice.line(i + zero, m); const u = clamped(alongOf(h, i + zero), -10, has + 10), q = W.built(u); return [(q[0] + q[2] * m) * side, (q[1] + q[3] * m) * s]; },
      bends: links && !bar ? { first: 26, least: -9, most: 34, own: 0, stiff: 0.00002 } : { first: 22, least: -7, most: 13, own: 0.42, stiff: 0.0016 },
      thick: (i_) => { const i = i_ + zero + O, lo = near(b.lo, i, Math.min, INF), hi = near(b.hi, i, Math.max, -INF); return lo > hi ? [-m, m] : [Math.max(lo, -4) - m, Math.min(hi, 16) - m]; } };
  });
  // the distance to the hand: its own form, and the fingers and the thumb by the lines of their bones
  const far = (x, y, u) => { const [a, b, c] = home(x, y, u); let d = a < -40 ? 40 : made.skinAt(a, b, c); for (const f of now.digits) d = Math.min(d, f.near(a, b, c)); return d * k; };
  let band = yield* layBand(halves, back, far), raised = 0;
  // The first links are stiff: where they would lie deeper in the skin than it gives, the watch stands on them, and its head comes up by as much
  for (let n = 0; n < 5; n++) { const deep = Math.max(...band.map((b) => (b ? b.deep : 0))); if (deep < SINKS * k) break; raised += deep - 0.6 * SINKS * k; at = stand(back, place, lies.turn, lean, up + raised); band = yield* layBand(halves, back, far); }
  up += raised;

  // ---- The band's own meshes. A link moves whole, with the place its middle lies at; a strap bends corner by corner; the clasp moves whole.
  const fitted = [], M = new THREE.Matrix4(), v = new THREE.Vector3();
  const move = (h, l, whole) => { const b = band[h]; l -= b.zero; const g = whole ? Math.min(l, b.rigid) : l, i = clamped(g, 0, b.n), [y, u, a] = b.at(i), j = Math.floor(Math.min(i, b.n - 1e-3)), f = i - j, p = b.built[j], q = b.built[j + 1]; return { y0: p[0] + (q[0] - p[0]) * f, u0: p[1] + (q[1] - p[1]) * f, y, u, a }; };
  const lay2 = (m, h, y, z) => { const side = h ? 1 : -1, dy = y * side - m.y0, du = z * s - m.u0, c = Math.cos(m.a), d = Math.sin(m.a); return [(m.y + dy * c - du * d) * side, (m.u + dy * d + du * c) * s]; };
  for (const part of t.parts) {
    yield; const o = part.o, rigid = part.pieces.map((q) => { if (!q.n || q.half < 0) return null; if (!q.clasp && (!links || q.body.long > did.pitch * 1.8)) return null; return band[q.half] && move(q.half, alongOf(q.half, q.body.u), true); });
    if (o.isInstancedMesh) {
      const was = o.instanceMatrix, matrix = was.clone(), inv_ = o.matrixWorld.clone().invert();
      part.pieces.forEach((q, i) => {
        if (!q.n || still(q)) return; const h = q.half < 0 ? 1 : q.half, u = q.body.u, r = rigid[i] || (band[h] && move(h, alongOf(h, u), q.clasp)); if (!r) return;
        const [y, z] = lay2(r, h, 0, 0), a = r.a * (h ? 1 : -1) * s; o.getMatrixAt(i, M); M.premultiply(o.matrixWorld).premultiply(new THREE.Matrix4().makeRotationX(a)).premultiply(new THREE.Matrix4().makeTranslation(0, y, z)).premultiply(inv_); M.toArray(matrix.array, 16 * i);
      });
      o.instanceMatrix = matrix; o.boundingSphere = null; o.boundingBox = null; fitted.push({ o, matrices: was, count: o.count, tint: o.instanceColor }); continue;
    }
    const was = o.geometry, g = was.clone(), p = g.getAttribute('position'), n = g.getAttribute('normal'), inv_ = o.matrixWorld.clone().invert(), i3 = new THREE.Matrix3().setFromMatrix4(inv_), w3 = new THREE.Matrix3().setFromMatrix4(o.matrixWorld), side_ = new Int8Array(p.count).fill(-1); g.deleteAttribute('give');
    const straight = twice && twice.parts.get(part);
    yield; yield* turns(o, (x, y, z, i) => {
      const e = part.of[i], q = part.pieces[e]; if (e < 0 || !q) return; const u = part.us[i], h = halfOf(q, u), y1 = y, z1 = z; side_[i] = h; if (!band[h] || still(q)) return;
      let r = rigid[e], turned = 0, flat = null; if (straight) { flat = straight(i); ({ x, y, z } = flat); r = move(h, flat.l, false); } else if (!r) { r = move(h, alongOf(h, u), q.clasp); if (q.tip) { [y, z] = flatY(q, u, y, z); turned = -slope(q, u); } }
      let [yy, zz] = lay2(r, h, y, z), a = r.a * (h ? 1 : -1) * s + turned;
      if (q.tie) { const f = clamped((alongOf(h, u) - q.tie.from) / EASE, 0, 1), k_ = f * f * (3 - 2 * f); yy = y1 + (yy - y1) * k_; zz = z1 + (zz - z1) * k_; a *= k_; }
      v.set(x, yy, zz).applyMatrix4(inv_); p.setXYZ(i, v.x, v.y, v.z);
      if (n) { if (flat) v.fromArray(flat.n); else v.fromBufferAttribute(n, i).applyMatrix3(w3); const c = Math.cos(a), d = Math.sin(a), ny = v.y, nz = v.z; v.y = ny * c - nz * d; v.z = ny * d + nz * c; v.applyMatrix3(i3).normalize(); n.setXYZ(i, v.x, v.y, v.z); }
    });
    if (part.pieces.some((q) => q.half < 0)) { const ix = g.index ? g.index.array.slice() : Uint32Array.from({ length: p.count }, (_, i) => i); for (let i = 0; i < ix.length; i += 3) if (side_[ix[i]] !== side_[ix[i + 1]] || side_[ix[i]] !== side_[ix[i + 2]]) ix[i + 1] = ix[i + 2] = ix[i]; g.setIndex(new THREE.BufferAttribute(ix, 1)); }
    g.boundingSphere = null; g.boundingBox = null; o.geometry = g; fitted.push({ o, was });
  }

  // ---- The skin gives where the watch lies on it, and swells to nothing a little way off
  let skin = yield* palm(at); const low2 = sheet(INF); for (const { o } of t.meshes) if (parts.has(o) && solid(o)) yield* lay(o, [[low2, -1]]);
  const all_ = under.map((q, i) => Math.min(q, low2[i]));
  // The band was laid by its outline, a little thicker than it is: whatever carries the watch now goes down until it presses the skin (where that is not steep, nor the band already hanging beside the hand)
  { let room = INF; for (let j = 1; j < SIDE - 1; j++) for (let i = 1; i < SIDE - 1; i++) { const o = j * SIDE + i, r = all_[o] - skin[o]; if (r < room && r > -3 && Math.hypot(skin[o + 1] - skin[o - 1], skin[o + SIDE] - skin[o - SIDE]) < 1.4) room = r; }
    const down = Math.min(3, room + 0.8 * GIVES * k); if (down > 0.05) { up -= down; at = stand(back, place, lies.turn, lean, up); skin = yield* palm(at); } }
  const dent = skin.map((q, i) => { const d = q - all_[i]; return Number.isFinite(d) && d > 0 && d < 5 ? d : 0; }), soft = yield* blur(spread(dent, 3), 1.1);
  const q = [0, 0, 0], e = [0, 0, 0], ne = 1; let deepest = 0, worst = [0, 0];
  for (let i = 0; i < position.length; i += 3) {
    if (i % (3 * MANY) === 0) yield; if (position[i] < 10) continue; put(at, position[i] * k, position[i + 1] * k, position[i + 2] * k, q); if (Math.abs(q[0]) > HALF - 2 || Math.abs(q[1]) > HALF - 2) continue;
    for (let j = 0; j < 3; j++) e[j] = at.m[j][0] * normal[i] + at.m[j][1] * normal[i + 1] + at.m[j][2] * normal[i + 2];
    if (e[2] < 0.05 || q[2] < read(skin, q[0], q[1]) - 3) continue; const d = read(soft, q[0], q[1]); if (d < 0.004) continue;
    const by = d * Math.min(1, e[2] * 3), dx = (read(soft, q[0] + ne, q[1]) - read(soft, q[0] - ne, q[1])) / (2 * ne), dy = (read(soft, q[0], q[1] + ne) - read(soft, q[0], q[1] - ne)) / (2 * ne), m = [e[0] + dx * e[2], e[1] + dy * e[2], e[2]], l = Math.hypot(...m); if (by * e[2] > deepest) { deepest = by * e[2]; worst = [q[0], q[1]]; }
    for (let j = 0; j < 3; j++) { position[i + j] -= at.m[2][j] * by / k; normal[i + j] = (at.m[0][j] * m[0] + at.m[1][j] * m[1] + at.m[2][j] * m[2]) / l; }
  }
  // the soft shadow round it: how little room there is over each square of skin, spread out twice, close and wide
  const gap = all_.map((b, i) => (Number.isFinite(b) && skin[i] > -80 ? Math.max(0, b - skin[i]) : 99)), close = yield* blur(gap.map((h) => Math.exp(-h / 1.6)), 0.9), wide = yield* blur(gap.map((h) => Math.exp(-h / 13)), 4.2), wider = yield* blur(gap.map((h) => Math.exp(-h / 26)), 9), shade = new Uint8Array(SIDE * SIDE);
  for (let i = 0; i < shade.length; i++) shade[i] = Math.round(255 * Math.min(1, 0.42 * close[i] + 0.6 * wide[i] + 0.34 * wider[i]));
  // the hand's way into the watch's axes
  const m = at.m, matrix = new THREE.Matrix4().set(m[0][0], m[0][1], m[0][2], at.at[0], m[1][0], m[1][1], m[1][2], at.at[1], s * m[2][0], s * m[2][1], s * m[2][2], s * at.at[2], 0, 0, 0, 1);
  return { matrix, position, normal, finger, ring: now.ring, digits: now.digits, fitted, shade, report: { up, raised, lean: lean.map((q_) => Math.atan(q_) / D), closed: low, width, dent: deepest, at: [...worst, read(under, ...worst) <= read(low2, ...worst) ? 'head' : 'band'], band: band.map((b) => b && { deep: b.deep, end: b.end, joints: b.K, rigid: b.rigid, wide: b.wide }), thickness, how: did.how } };
}
