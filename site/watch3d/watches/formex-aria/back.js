// Case back: a cushion of brushed titanium that rises in a step to a ring round the glass, four slotted screws each in a
// flat cut into its corner, the polished rim of the glass, the sapphire, and calibre FX01 under it (movement.js). No
// engraving: none shows in any picture. Built as you look at it from behind, 12 up, x to the right and z toward you, in a
// group that is then turned half a turn about Y.
import * as THREE from '../../vendor/three.module.js';
import { TAU, DEG, BRUSH_TILE, gridGeo, lathe, merge } from '../../kit/geo.js';
import { screw } from '../../kit/finishes.js';
import { D } from './dims.js';
import { buildMovement } from './movement.js';

const TOP = -D.backZ, SEAT = -D.backPlateZ;
// NOT IN DIMS: the steps, read off the square-on picture's right-hand side
const RING_R = 17.3, STEP_R = 17.75, STEP_Z = 1.5, EDGE_Z = SEAT + 0.06, FLAT_R = 1.32;
const SLOTS = [[-1, 1, 6], [1, 1, 28], [-1, -1, 52], [1, -1, 8]];      // corner, and the slot's angle as on the square-on picture

/** The cushion's outline: distance from the middle at angle a. Flat sides, a tighter turn round each screw. */
export function outlineR(a) {
  const n = 2.6, c = Math.abs(Math.cos(a)) / D.backX, s = Math.abs(Math.sin(a)) / D.backY, base = (c ** n + s ** n) ** (-1 / n);
  const mid = (2 * (Math.SQRT1_2 / 19.1) ** n) ** (-1 / n), off = (((a / DEG) % 90 + 90) % 90 - 45) / 10;
  return base + (D.backCorner * Math.SQRT2 - mid) * Math.exp(-off * off);
}
/** The plate's height outside the step: it falls to its edge. */
const slope = (r, edge) => STEP_Z + (EDGE_Z - STEP_Z) * Math.max(0, Math.min(1, (r - STEP_R) / (edge - STEP_R)));

function plateGeo() {
  const d = D.screwXY * Math.SQRT2, half = Math.asin(FLAT_R / d), inner = (t) => d * Math.cos(t) - Math.sqrt(Math.max(0, FLAT_R ** 2 - (d * Math.sin(t)) ** 2));
  const cuts = [45, 135, 225, 315].map(c => ({ c: c * DEG, list: Array.from({ length: 25 }, (_, j) => { const t = half * Math.sin(Math.PI * (j / 24 - 0.5)); return [c * DEG + t, inner(t)]; }) }));
  const cols = [];
  cuts.forEach(({ c, list }) => {
    const a = c + half, b = c + 90 * DEG - half;
    cols.push([c - half, outlineR(c - half)], ...list);
    for (let j = 0; j <= 56; j++) { const t = a + (b - a) * j / 56; if (j < 56) cols.push([t, outlineR(t)]); }
  });
  cols.push([cols[0][0] + TAU, cols[0][1]]);
  const uv = (a, r, o) => { o[0] = a / TAU * 13; o[1] = r / BRUSH_TILE; }, at = (a, r, z, o) => { o[0] = r * Math.cos(a); o[1] = r * Math.sin(a); o[2] = z; };
  const face = gridGeo(13, cols.length, (i, j, o) => { const [a, lim] = cols[j], r = STEP_R + (lim - STEP_R) * i / 12; at(a, r, slope(r, outlineR(a)), o); }, (i, j, o) => { const [a, lim] = cols[j]; uv(a, STEP_R + (lim - STEP_R) * i / 12, o); });
  const walls = cuts.map(({ c, list }) => {
    const e = [[c - half, outlineR(c - half)], ...list, [c + half, outlineR(c + half)]];
    return gridGeo(2, e.length, (i, j, o) => { const [a, r] = e[j]; at(a, r, i ? slope(r, outlineR(a)) : SEAT - 0.02, o); }, (i, j, o) => { o[0] = j / 20; o[1] = i / 20; }, { flip: true });
  });
  const floors = cuts.map(({ c }) => gridGeo(9, 13, (i, j, o) => { const a = c + half * 1.02 * (j / 6 - 1), r0 = inner(0) - 0.05; at(a, r0 + (outlineR(a) - r0) * i / 8, SEAT, o); }, (i, j, o) => { const a = c + half * (j / 6 - 1); uv(a, 18 + i / 3, o); }));
  const N = 360, rim = gridGeo(4, N, (i, j, o) => { const a = TAU * j / N, [dr, z] = [[0, 0.3], [0, SEAT - 0.08], [-0.02, SEAT - 0.03], [-0.07, SEAT]][i]; at(a, outlineR(a) + dr, z, o); }, (i, j, o) => { o[0] = j / N * 13; o[1] = i / 30; }, { closedJ: true, flip: true });
  return { face, walls: merge(walls), floors: merge(floors), rim };
}

export async function buildBack({ M, F, frozen, report }) {
  const group = new THREE.Group(); group.name = 'back'; group.rotation.y = Math.PI;
  const own = [], add = (geo, mat, name, cast = true) => { const m = new THREE.Mesh(geo, mat); m.name = name; m.castShadow = cast; m.receiveShadow = true; group.add(m); own.push(geo); return m; };

  const p = plateGeo(), segs = 256;
  add(merge([p.face, p.floors, p.rim]), F.ti, 'case back plate');
  add(p.walls, F.pol, 'case back flats');
  add(lathe([[[STEP_R + 0.02, STEP_Z - 0.01], [STEP_R - 0.06, STEP_Z + 0.02], [STEP_R - 0.16, STEP_Z + 0.08], [RING_R + 0.14, TOP - 0.05], [RING_R, TOP]], [[RING_R, TOP], [D.backGlassR, TOP]]], { segs }), F.ti, 'case back ring');
  add(lathe([[[D.backGlassR, TOP], [D.backGlassR - 0.05, TOP - 0.02], [D.backGlassR - 0.28, TOP - 0.17]], [[D.backGlassR - 0.28, TOP - 0.17], [D.windowR + 0.1, TOP - 0.24], [D.windowR, TOP - 0.36], [D.windowR, 0.95]]], { segs }), F.pol, 'case back glass rim', false);
  add(lathe([[[D.windowR + 0.02, 0.97], [D.windowR - 0.02, 0.6], [D.windowR - 0.04, -0.4], [D.windowR - 0.04, -1.62]]], { segs }), F.gap, 'ring round the movement', false);
  add(lathe([[[D.windowR + 0.02, -1.6], [15.2, -1.6]]], { segs }), F.gap, 'gap round the movement', false);

  const s = SLOTS.map(([x, y, deg]) => screw([x * D.screwXY, y * D.screwXY], D.screwR, SEAT - 0.05, SEAT + 0.3, deg, { slot: 0.12, bevel: 0.14 }));
  add(merge(s.map(v => v.head)), M.polished, 'case back screws'); add(merge(s.map(v => v.slot)), F.gap, 'case back screw slots', false);

  const movement = buildMovement({ M, tooth: F.tooth, frozen });
  group.add(movement.group);

  // A flat pane mirrors the whole soft box behind the watch at once and hides what is under it: this one keeps less of it.
  const outer = M.crystal.clone(), inner = M.crystalInner.clone(); outer.specularIntensity = 0.035; inner.specularIntensity = 0.015;
  const pane = new THREE.CircleGeometry(D.backGlassR - 0.05, 160), inside = pane.clone();
  pane.translate(0, 0, TOP - 0.01); inside.rotateY(Math.PI); inside.translate(0, 0, TOP - D.backGlassT);
  add(inside, inner, 'crystal back inner', false).renderOrder = 19;
  add(pane, outer, 'crystal back outer', false).renderOrder = 20;

  if (report) {
    const count = (g) => { let n = 0; g.traverse(o => { if (o.isMesh) n += (o.geometry.index ? o.geometry.index.count : o.geometry.attributes.position.count) / 3; }); return Math.round(n); };
    let meshes = 0, bad = 0; group.traverse(o => { if (!o.isMesh) return; meshes++; for (const k of ['position', 'normal']) for (const v of o.geometry.attributes[k].array) if (!Number.isFinite(v)) bad++; });
    report.back = { triangles: count(group), movement: count(movement.group), meshes };
    if (bad) report.warnings.push(`back: ${bad} broken coordinates`);
    if (report.back.movement > 330000 || report.back.triangles - report.back.movement > 40000 || meshes > 70) report.warnings.push(`back: over budget (${JSON.stringify(report.back)})`);
    group.updateMatrixWorld(true);
    const box = new THREE.Box3().setFromObject(movement.group);      // in the back's frame turned with it: the watch's own z
    if (box.min.z < D.movementLow - 0.01 || box.max.z > D.movementTop + 0.01) report.warnings.push(`back: the movement runs from ${box.min.z.toFixed(2)} to ${box.max.z.toFixed(2)}, outside its room`);
  }
  return { group, tick: (date, dt, camera) => movement.tick(date, dt, camera, group), dispose: () => { own.forEach(g => g.dispose()); outer.dispose(); inner.dispose(); movement.dispose(); }, moving: movement.moving };
}
