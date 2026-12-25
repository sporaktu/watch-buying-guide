// The H08's crown: a barrel with twelve narrow flutes between broad lands, a smaller boss on it, and on the boss a slightly domed disc with the
// H of Hermès sunk in it. The letter is sunk, not raised: on 408200WW00_detail_104 its walls stand in the polished disc round a matte floor.
// It is upright when the dial faces up. Read off 049628WW00_front_101 (40.03 px/mm), 049430WW00_side_105 and 060124WW00_side_105.
import * as THREE from '../../vendor/three.module.js';
import { mergeGeometries } from '../../vendor/BufferGeometryUtils.js';
import { TAU, DEG } from '../../kit/geo.js';
import { D } from './dims.js';
import { sheet, steps } from './case.js';

// NOT IN DIMS, all [R] unless marked
const R = D.crownR, X0 = D.crownX0, STEP_X = 22.0, ROUND = 0.25;      // the barrel ends at 22.0; its rounded shoulders
const FLUTE = 0.29, FLUTE_DEEP = 0.15;                                // a flute's half width; its depth [E]
const BOSS_R = 2.47, BOSS_X = 22.37, DISC_R = 2.15, DOME = 0.12;      // boss and disc; how far the disc is domed [E]
const H = { w: 2.96, h: 2.82, serifW: 1.23, serifH: 0.45, stem: 0.49, bar: 0.4, round: 0.07, deep: 0.1 };    // the letter; depth [E]
const COLLAR_R = 2.6;                                                 // [R] 060124WW00_side_105: a collar of the case's own metal behind the crown

/** A point at radius r and angle a from +z towards +y, and a direction there with parts along x, outwards and round. */
const at = (x, r, a) => [x, r * Math.sin(a), D.crownZ + r * Math.cos(a)];
const dir = (nx, nr, a, nt = 0) => [nx, nr * Math.sin(a) + nt * Math.cos(a), nr * Math.cos(a) - nt * Math.sin(a)];
/** Turned about the crown's axis, smooth along `run` ([x, r]), which goes from the case outwards and then in to the axis. */
const turned = (run, n = 96, g = 1) => sheet(steps(0, TAU, n).map((a) => run.map(([x, r], j) => {
  const p = run[Math.max(0, j - 1)], q = run[Math.min(run.length - 1, j + 1)];
  return { p: at(x, r, a), n: dir(p[1] - q[1], q[0] - p[0], a), uv: [a * R, x], g };
})));

function barrel() {
  const g = [], rho = (FLUTE ** 2 + FLUTE_DEEP ** 2) / (2 * FLUTE_DEEP), w = FLUTE / R, pitch = TAU / D.crownScallops;
  const depth = (s) => Math.sqrt(rho * rho - s * s) - (rho - FLUTE_DEEP);
  // a shoulder's round at angle f, 0 at the end face, 90 degrees on the barrel; end -1 towards the case, +1 outwards
  const lip = (f, a, end) => { const c = Math.cos(f), s = Math.sin(f); return { p: at(end > 0 ? STEP_X - ROUND * (1 - c) : X0 + ROUND * (1 - c), R - ROUND + ROUND * s, a), n: dir(end * c, s, a), uv: [a * R, end * ROUND * f] }; };
  for (let k = 0; k < D.crownScallops; k++) {
    const mid = k * pitch, cols = steps(-w, w, 10).map((b) => ({ a: mid + b, s: b * R })), land = steps(w, pitch - w, 8).map((b) => mid + b);
    const full = cols.map(({ s }) => Math.asin(1 - Math.max(0, depth(s)) / ROUND));       // where the flute cuts the shoulder off
    for (const end of [-1, 1]) {
      g.push(sheet(land.map((a) => steps(0, Math.PI / 2, 6).map((f) => lip(f, a, end)))));
      g.push(sheet(cols.map(({ a }, i) => steps(0, full[i], 6).map((f) => lip(f, a, end)))));
    }
    g.push(sheet(land.map((a) => [X0 + ROUND, STEP_X - ROUND].map((x) => ({ p: at(x, R, a), n: dir(0, 1, a), uv: [a * R, x] })))));
    g.push(sheet(cols.map(({ a, s }, i) => { const e = ROUND * (1 - Math.cos(full[i])); return [X0 + e, STEP_X - e].map((x) => ({ p: at(x, R - Math.max(0, depth(s)), a), n: dir(0, Math.sqrt(rho * rho - s * s), a, -s), uv: [a * R, x] })); })));
  }
  return g;
}

/** The letter's outline in (across, up), anticlockwise, its corners a little rounded. */
function letter() {
  const { w, h, serifW: s, serifH: t, stem, bar } = H, x0 = w / 2, x1 = x0 - s, m = x0 - s / 2, a = m + stem / 2, b = m - stem / 2, y0 = h / 2, y1 = y0 - t, c = bar / 2;
  const quarter = [[b, c], [b, y1], [x1, y1], [x1, y0], [x0, y0], [x0, y1], [a, y1]], inner = new Set([0, 1, 6]);        // inner corners stay sharp
  const P = [], q = quarter.map((p, i) => ({ p, sharp: inner.has(i) })), flip = (l, sx, sy) => l.map(({ p, sharp }) => ({ p: [sx * p[0], sy * p[1]], sharp }));
  const loop = [...q, ...flip(q, 1, -1).reverse(), ...flip(q, -1, -1), ...flip(q, -1, 1).reverse()].reverse();
  loop.forEach(({ p, sharp }, i) => {
    if (sharp) { P.push(p); return; }
    const u = loop[(i + loop.length - 1) % loop.length].p, v = loop[(i + 1) % loop.length].p, to = (o) => { const l = Math.hypot(o[0] - p[0], o[1] - p[1]); return [p[0] + (o[0] - p[0]) * H.round / l, p[1] + (o[1] - p[1]) * H.round / l]; };
    const e = to(u), f = to(v);
    for (const k of steps(0, 1, 3)) P.push([0, 1].map((c2) => (1 - k) ** 2 * e[c2] + 2 * k * (1 - k) * p[c2] + k * k * f[c2]));
  });
  return P;
}
const SPHERE = (DISC_R ** 2 + DOME ** 2) / (2 * DOME), domeX = (y, u) => D.crownX1 - SPHERE + Math.sqrt(SPHERE ** 2 - y * y - u * u);
/** A piece of the dome, `down` below it, from an outline and holes: cut into small triangles so that it is really round. */
function cap(outline, holes, down) {
  const v2 = (l) => l.map((p) => new THREE.Vector2(...p)), all = [outline, ...holes].flat();
  let tris = THREE.ShapeUtils.triangulateShape(v2(outline), holes.map(v2)).map((t) => t.map((i) => all[i]));
  const half = (a, b) => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
  for (let k = 0; k < 2; k++) tris = tris.flatMap(([a, b, c]) => { const d = half(a, b), e = half(b, c), f = half(c, a); return [[a, d, f], [d, b, e], [f, e, c], [d, e, f]]; });
  const vert = ([y, u]) => ({ p: [domeX(y, u) - down, y, D.crownZ + u], n: [Math.sqrt(SPHERE ** 2 - y * y - u * u), y, u], uv: [y, u] });
  return mergeGeometries(tris.map(([a, b, c]) => sheet([[vert(a), vert(b)], [vert(c), vert(c)]])), false);
}

export function buildCrown({ F, look }) {
  const group = new THREE.Group(), { body, face } = F.crowns[look.crown], h = letter(), rim = steps(0, TAU, 96).slice(0, -1).map((a) => [DISC_R * Math.cos(a), DISC_R * Math.sin(a)]);
  const add = (list, material, name) => { const m = new THREE.Mesh(mergeGeometries(list, false), material); m.name = name; m.castShadow = m.receiveShadow = true; group.add(m); };
  const arc = steps(0, 90, 6).map((a) => [BOSS_X - 0.2 + 0.2 * Math.sin(a * DEG), BOSS_R - 0.2 + 0.2 * Math.cos(a * DEG)]), rimX = D.crownX1 - DOME;
  const boss = [turned([[STEP_X, R - ROUND], [STEP_X, BOSS_R - 0.05]]), turned([[STEP_X - 0.05, BOSS_R], ...arc, [BOSS_X, DISC_R + 0.08]]), turned([[BOSS_X, DISC_R + 0.08], [BOSS_X - 0.05, DISC_R + 0.03], [BOSS_X - 0.05, DISC_R]]), turned([[BOSS_X - 0.06, DISC_R], [rimX, DISC_R]])];
  add([...barrel(), ...boss], body, 'crown');
  const loop = [...h, h[0]], walls = loop.slice(0, -1).map((p, i) => { const q = loop[i + 1], n = [0, -(q[1] - p[1]), q[0] - p[0]]; return sheet([p, q].map(([y, u]) => [0, H.deep].map((d) => ({ p: [domeX(y, u) - d, y, D.crownZ + u], n, uv: [y, u] })))); });
  // The disc is smooth on every crown, the brushed black one too (060124WW00_side_105), and a little softer than the barrel's polish.
  const disc = face.clone(); disc.map = disc.normalMap = null; if (disc.anisotropy) disc.anisotropy = 0; disc.roughness = 0.2; F.dark(disc, 0.15);      // a clone starts without its least reflection (finish.js)
  add([cap(rim, [h], 0), ...walls], disc, 'crown face');
  // The letter's floor is etched: matte, and about half as bright as the disc on every version (titanium 110 to 220, DLC 95 to 155) [R].
  const matte = disc.clone(); matte.color.multiplyScalar(0.5); matte.roughness = 0.5; F.dark(matte, 0.06);
  matte.normalMap = F.tooth; matte.normalScale = new THREE.Vector2(0.3, 0.3);
  add([cap(h, [], H.deep)], matte, 'crown letter');
  add([turned([[19.2, COLLAR_R], [X0 - 0.08, COLLAR_R]]), turned([[X0 - 0.08, COLLAR_R], [X0 - 0.08, 1]])], F.metals[look.shell].satin, 'crown collar');
  const back = sheet(steps(0, TAU, 48).map((a) => [1, R - ROUND].map((r) => ({ p: at(X0, r, a), n: [-1, 0, 0] }))));
  add([back], F.shadow, 'crown gap');
  return { group };
}
