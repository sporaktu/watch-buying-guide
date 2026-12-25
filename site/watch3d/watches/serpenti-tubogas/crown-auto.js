// The automatic's crown: a barrel with seven pairs of V-shaped flutes between seven broad lands, a flat polished end, a rounded collar on it,
// and the pointed pink rubellite standing out of that. Shape and sizes [R] off the maker's side and front pictures of 103903.
import * as THREE from '../../vendor/three.module.js';
import { gridGeo } from '../../kit/geo.js';
import { D } from './dims.js';
import { stoneMaterial } from './crown.js';

const { PI, cos, sin, min, max, abs, sqrt } = Math, TAU = 2 * PI;
// NOT IN DIMS, which has the quartz crown: this one is larger and sits elsewhere. y, z its middle; x0 where the barrel starts, off the flank
const C = { x0: 12.95, y: 0.63, z: 3.8, r: 3.03, end: 2.1 };
const FLUTES = { pairs: 7, apart: 17 / 360 * TAU, half: 7.6 / 360 * TAU, deep: 0.37, turn: 53.5 / 360 * TAU };        // two flutes 17 degrees apart, then a land; how the crown is turned
const COLLAR = { out: 2.13, in: 1.6, high: 0.42 };
const STONE = { r: 1.6, foot: C.end + 0.3, high: 17.0 - C.x0 - C.end - 0.3 };

/** How deep the flutes are cut at angle a: a V with a rounded bottom and rounded shoulders. */
function flute(a) {
  const s = TAU / FLUTES.pairs, q = abs((((a - FLUTES.turn + s / 2) % s) + s) % s - s / 2), t = abs(q - FLUTES.apart / 2) / FLUTES.half;        // 0 in the flute's middle, 1 at its shoulder
  return t >= 1 ? 0 : FLUTES.deep * (1 - sqrt(t * t + 0.012)) / (1 - sqrt(0.012)) * min(1, (1 - t) * 6) ** 0.35;
}
/** The barrel: [radius, height, share of the flutes' depth], from the stem over the rounded ends to the flat. */
const rows = (() => {
  const out = [[2.0, -0.9, 0], [2.0, -0.22, 0], [2.3, -0.2, 0]], a = 0.34, b = 0.24;
  for (let i = 0; i <= 6; i++) { const f = i / 6 * PI / 2; out.push([C.r - a * (1 - sin(f)), -0.2 + a * (1 - cos(f)), 1]); }
  for (let i = 1; i <= 5; i++) out.push([C.r, a - 0.2 + (C.end + 0.2 - a - b) * i / 5, 1]);
  for (let i = 1; i <= 7; i++) { const f = i / 7 * PI / 2; out.push([C.r - b * (1 - cos(f)), C.end - b * (1 - sin(f)), 1]); }
  return out;
})();
const columns = (() => { const per = 44, s = TAU / FLUTES.pairs, e = FLUTES.apart / 2 + FLUTES.half, out = []; for (let k = 0; k < FLUTES.pairs; k++) for (let i = 0; i < per; i++) { const t = i / per; out.push(FLUTES.turn + s * k + (t < 0.82 ? -e + 2 * e * t / 0.82 : e + (s - 2 * e) * (t - 0.82) / 0.18)); } return out; })();

function barrel() {
  const J = columns.length, last = rows.length - 1;
  const skin = gridGeo(rows.length, J, (i, j, out) => { const [r, z, k] = rows[i], a = columns[j], q = r - k * flute(a); out[0] = q * cos(a); out[1] = q * sin(a); out[2] = z; }, null, { closedJ: true, flip: true });
  // the flat end, very slightly dished, from the fluted edge in under the collar
  const flat = gridGeo(5, J, (i, j, out) => { const a = columns[j], edge = rows[last][0] - flute(a), t = i / 4, r = edge + (COLLAR.out - 0.05 - edge) * t; out[0] = r * cos(a); out[1] = r * sin(a); out[2] = C.end - 0.03 * t * t; }, null, { closedJ: true, flip: true });
  return [skin, flat];
}
function collar() {
  const { out: R, in: r, high } = COLLAR, line = [[R, C.end - 0.1], [R, C.end + 0.1]], m = 10, w = 0.2;
  for (let i = 1; i <= m; i++) { const f = i / m * PI / 2; line.push([R - w * (1 - cos(f)), C.end + 0.1 + (high - 0.1) * sin(f)]); }
  for (let i = 1; i <= 6; i++) { const t = i / 6; line.push([R - w + (r + 0.06 - R + w) * t, C.end + high - 0.05 * t * t]); }
  line.push([r + 0.02, C.end + high - 0.08], [r - 0.03, C.end + high - 0.2]);
  return gridGeo(line.length, 96, (i, j, p) => { const a = TAU * j / 96; p[0] = line[i][0] * cos(a); p[1] = line[i][0] * sin(a); p[2] = line[i][1]; }, null, { closedJ: true, flip: true });
}

/** The stone: a sugar loaf, half as wide again near its foot as near its point. Its light is the quartz crown's (crown.js), whose sums are for
 *  an ellipsoid: every point here lends itself the point of that ellipsoid that faces the same way. */
const loaf = (t) => STONE.r * max(0, 1 - max(0, t) ** 1.35) ** 0.62;
function stone() {
  const N = 40, J = 72, g = gridGeo(N + 1, J, (i, j, out) => { const q = i / N, t = i === N ? 1 : -0.12 + 1.12 * (1 - (1 - q) ** 1.7), a = TAU * j / J, r = i === N ? 0 : loaf(t); out[0] = r * cos(a); out[1] = r * sin(a); out[2] = STONE.foot + STONE.high * t; }, null, { closedJ: true, flip: true });
  const E = { r: D.crown.stoneR + 0.03, foot: 1.25, high: D.crown.tip - D.crown.x0 - 1.25 }, n = g.getAttribute('normal'), like = new Float32Array(n.count * 3);       // crown.js: STONE
  // over the point the surface closes in a small round, not a corner
  for (let i = 0; i < n.count; i++) if (g.getAttribute('position').getZ(i) > STONE.foot + STONE.high * 0.9999) n.setXYZ(i, 0, 0, 1);
  for (let i = 0; i < n.count; i++) { const x = n.getX(i) * E.r, y = n.getY(i) * E.r, z = n.getZ(i) * E.high, l = Math.hypot(x, y, z) || 1; like[3 * i] = E.r * x / l; like[3 * i + 1] = E.r * y / l; like[3 * i + 2] = E.foot + E.high * z / l; }
  g.setAttribute('like', new THREE.BufferAttribute(like, 3));
  const m = stoneMaterial(), base = m.onBeforeCompile;
  m.onBeforeCompile = (s) => { base(s); s.vertexShader = `attribute vec3 like;\n${s.vertexShader.replace('vStone = position;', 'vStone = like;')}`;
    // the display case's soft room is grainy in a mirror; there the stone is given a softer face than in the studio
    s.fragmentShader = s.fragmentShader.replace('#include <roughnessmap_fragment>', `#include <roughnessmap_fragment>\n#ifdef USE_ENVMAP\n  roughnessFactor = mix( 0.2, roughnessFactor, smoothstep( 0.45, 0.7, envMapIntensity ) );\n#endif`); };
  m.customProgramCacheKey = () => 'serpenti cabochon, pointed';
  return [g, m];
}

function buildCrownAuto({ model, trim }) {
  const group = new THREE.Group(); group.name = 'crown'; const { metal } = trim(model);
  const add = (g, m, name) => { const o = new THREE.Mesh(g, m); o.name = name; group.add(o); };
  const [skin, flat] = barrel(), [gem, clear] = stone();
  add(skin, metal, 'crown barrel'); add(flat, metal, 'crown end'); add(collar(), metal, 'crown collar'); add(gem, clear, 'crown cabochon');
  group.rotation.y = PI / 2; group.position.set(C.x0, C.y, C.z);
  return { group, dispose() { clear.dispose(); } };
}
export default { buildCrownAuto };
