// The one reader of a watch's shapes for tools/bake.mjs, for its bridge to Blender, and for the check in tools/data.mjs. It runs
// in the browser and in plain node (where tools/bake/node-page.mjs stands in for the page), and must give the same answer in both.
//
//   versionsOf(about)             every version of a watch: [{ key, model, strap }]; key is `<reference>|<strap>`, either part may be ''
//   buildAt(THREE, mod, how)      one version, built as the stage builds it, its clock at MOMENT
//   meshesOf(group)               its meshes, in the order the viewer will find them, and what each is for the bake
//   shapeOf(mesh, place)          what its shape comes to, for the check that a bake is of the shapes the watch has now

export const MOMENT = [2026, 10, 26, 10, 8, 30];      // the shots' own: 10:08:30 on 26 November 2026
export const moment = () => new Date(...MOMENT);

export function versionsOf(about) {
  const models = about.options ? [...about.options.models, ...(about.options.reimagined || [])] : [null], straps = about.straps ? about.straps.map((s) => s.id) : [''];
  return models.flatMap((m) => straps.map((s) => ({ key: `${m ? m.ref : ''}|${s}`, model: m, strap: s })));
}

/** kit: { makeMaterials, clearGlass?, renderer, camera }. frozen: as for a picture; false lets everything move that can. */
export async function buildAt(mod, version, { makeMaterials, renderer, camera, frozen = true }) {
  const built = await mod.build({ M: makeMaterials(renderer), renderer, frozen,
    ...(version.strap ? { strap: version.strap } : {}), ...(version.model ? { model: version.model } : {}) });
  built.tick(moment(), 0, camera);
  built.group.updateMatrixWorld(true);
  return built;
}

// A copy of a part that its own shader moves (what a date lens shows) is not where its shape says; the same rule as kit/sharp.js.
const moved = (o, m) => /, magnified$/.test(o.name) || (Object.prototype.hasOwnProperty.call(m, 'onBeforeCompile')
  && /replace\(\s*['"`]#include <(project_vertex|begin_vertex)>['"`][^;]*(gl_Position|transformed\s*[+*-]?=)/.test(String(m.onBeforeCompile)));
/** Whether it keeps light from what is behind it: opaque and drawn where it is. Glass does not, nor does print with clear edges. */
const blocks = (o, m) => m.visible && m.depthWrite && m.depthTest && m.colorWrite && !m.transparent && !m.isShaderMaterial && !moved(o, m);
/** Whether it takes the room's light, and so its shade. Glass adds its reflections over what is under it (additive), and takes none. */
const takes = (o, m) => m.visible && !!m.isMeshStandardMaterial && m.blending !== 2 && !(m.transmission > 0) && !moved(o, m);

export function meshesOf(group) {
  const list = [];
  const walk = (o, seen) => {
    seen = seen && o.visible;
    const g = o.geometry, p = o.isMesh && o.name !== 'glints' && g && g.getAttribute('position');
    if (p) {
      const ms = [].concat(o.material);
      list.push({ o, name: o.name || '', corners: p.count, index: g.index ? g.index.count : 0, copies: o.isInstancedMesh ? o.count : 0,
        casts: seen && ms.some((m) => blocks(o, m)), takes: ms.some((m) => takes(o, m)),
        mask: ms.map((m) => blocks(o, m)) });      // by material, for a mesh with several
    }
    for (const c of o.children) walk(c, seen);
  };
  walk(group, true);
  return list;
}

/** What a part's shape comes to: its area, its middle, and how it is spread about it (six numbers, mm2). It is the same however flat faces are
 *  cut into triangles and in whatever order they come, which differs a little from one JavaScript engine to the next. place: 16 numbers, or null. */
export function shapeOf(o, place) {
  const g = o.geometry, p = g.getAttribute('position'), x = g.index, n = x ? x.count : p.count, E = place || [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1], many = o.isInstancedMesh ? o.count : 1, I = o.isInstancedMesh ? o.instanceMatrix.array : null;
  let A = 0; const m = [0, 0, 0], s = [0, 0, 0, 0, 0, 0], c = new Float64Array(9), e = new Float64Array(16);
  for (let k = 0; k < many; k++) {
    if (I) for (let r = 0; r < 4; r++) for (let q = 0; q < 4; q++) { let v = 0; for (let j = 0; j < 4; j++) v += E[4 * j + r] * I[16 * k + 4 * q + j]; e[4 * q + r] = v; } else e.set(E);
    for (let t = 0; t + 2 < n; t += 3) {
      for (let j = 0; j < 3; j++) { const i = x ? x.getX(t + j) : t + j, X = p.getX(i), Y = p.getY(i), Z = p.getZ(i); for (let r = 0; r < 3; r++) c[3 * j + r] = e[r] * X + e[4 + r] * Y + e[8 + r] * Z + e[12 + r]; }
      const a = c[3] - c[0], b = c[4] - c[1], d = c[5] - c[2], u = c[6] - c[0], v = c[7] - c[1], w = c[8] - c[2], S = Math.hypot(b * w - d * v, d * u - a * w, a * v - b * u) / 2; if (!(S > 0)) continue;
      A += S; const M = [(c[0] + c[3] + c[6]) / 3, (c[1] + c[4] + c[7]) / 3, (c[2] + c[5] + c[8]) / 3]; for (let r = 0; r < 3; r++) m[r] += S * M[r];
      let q = 0; for (const [r, h] of [[0, 0], [1, 1], [2, 2], [0, 1], [1, 2], [2, 0]]) s[q++] += S * (9 * M[r] * M[h] + c[r] * c[h] + c[3 + r] * c[3 + h] + c[6 + r] * c[6 + h]) / 12;
    }
  }
  if (!A) return [0, 0, 0, 0, 0, 0, 0, 0, 0, 0];
  for (let r = 0; r < 3; r++) m[r] /= A;
  [[0, 0], [1, 1], [2, 2], [0, 1], [1, 2], [2, 0]].forEach(([r, h], q) => { s[q] = s[q] / A - m[r] * m[h]; });
  return [A, ...m, ...s].map((v) => +v.toPrecision(9));
}
/** Whether two parts, each { c: corners, q: a sum over them in their order, s: shapeOf }, are one, as the viewer must find it again: corner for corner. Where an engine rounds
 *  otherwise a flat face may get a few corners more or less, and then all else must be the same to the last figures. */
export const samePart = (a, b) => (a.c === b.c ? Math.abs(a.q - b.q) < 0.05 + 1e-8 * Math.abs(a.q) && sameShape(a.s, b.s) : Math.abs(a.c - b.c) <= 12 && a.s.every((v, i) => Math.abs(v - b.s[i]) <= 1e-7 * Math.abs(i ? a.s[4] + a.s[5] + a.s[6] : v) + 1e-6));
/** Whether two such lists of numbers are one shape: a hundredth of a millimetre on a watch-sized part is more than this lets by. */
export const sameShape = (a, b) => Math.abs(a[0] - b[0]) <= 1e-4 * Math.max(a[0], b[0]) + 1e-4 && [1, 2, 3].every((i) => Math.abs(a[i] - b[i]) < 2e-3) && [4, 5, 6, 7, 8, 9].every((i) => Math.abs(a[i] - b[i]) < 2e-3 + 2e-4 * (a[4] + a[5] + a[6]));
