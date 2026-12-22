// Case back: the sapphire one of reference 1-39-11-09-61-70. A brushed steel ring that slopes outward in one cone, with
// six half-round key notches and sunk lettering, a grey gasket, the glass, and calibre 39-11 under it (movement.js).
// Angles and radii are read off three straightened press pictures (NOTES.md). Drawn as you see it from behind, 12 up,
// x to the right and z toward you, in a group that is then turned half a turn about Y.
// The closed, engraved back of 1-39-11-09-81-70 is in back.js; the watch does not use it now.
import * as THREE from '../../vendor/three.module.js';
import { TAU, DEG, BRUSH_TILE, gridGeo, lathe, merge } from '../../kit/geo.js';
import { D } from './dims.js';
import { RING } from './back-glyphs.js';
import { SANS } from './movement-glyphs.js';
import { buildMovement, engraved } from './movement.js';

const FACE = -D.backZ, FOOT = -D.bandZ;                                   // the cone's height at its inner and outer edge
const cone = (r) => (r <= D.glassRingR ? FACE : FACE + (FOOT - FACE) * (r - D.glassRingR) / (D.backR - D.glassRingR));
const TILT = Math.atan((FACE - FOOT) / (D.backR - D.glassRingR));

// text, clock angles it runs from and to, height of the capitals, radius of the feet, clear space between letters (in capitals)
const WORDS = [
  ['GLASHÜTTE', 278, 323, 1.5, 15.95], ['ORIGINAL', 342.5, 381, 1.5, 15.95], ['DIN8306', 50.5, 75, 1.05, 16.1],
  ['20 bar', 112, 130, 1.05, 16.1], ['MADE IN GERMANY', 155.5, 207, 1.05, 16.1], ['M1 6320', 228, 254, 1.3, 16.1],
];
/** A word round the ring, read clockwise with its tops outward; the letters are drawn a little wider or narrower to fill the angle. */
function word([text, a0, a1, cap, foot]) {
  const mid = foot + cap / 2, want = (a1 - a0) * DEG * mid / cap;
  const list = [...text].map(ch => {
    if (ch === ' ') return { w: 0.3, air: true };
    const loops = (RING[ch] || SANS[ch])[1], xs = loops.flat().map(p => p[0]), lo = Math.min(...xs), hi = Math.max(...xs);
    return { loops, c: (lo + hi) / 2, w: hi - lo };
  });
  const gap = 0.2, ink = list.reduce((n, l) => n + (l.air ? 0 : l.w), 0), air = list.reduce((n, l) => n + (l.air ? l.w : 0), 0);
  const sx = Math.min(1.2, Math.max(0.88, (want - air - gap * (list.length - 1)) / ink)), step = (want - air - ink * sx) / (list.length - 1);
  let x = 0; const out = [];
  for (const l of list) {
    const w = l.air ? l.w : l.w * sx, a = (a0 * DEG) + (x + w / 2) * cap / mid; x += w + step;
    if (l.air) continue;
    const c = Math.cos(-a), s = Math.sin(-a), o = [foot * Math.sin(a), foot * Math.cos(a)];
    out.push(l.loops.map(p => p.map(([px, y]) => { const u = (px - l.c) * sx * cap, v = y * cap; return [o[0] + u * c - v * s, o[1] + u * s + v * c]; })));
  }
  return out;
}
/** Bend flat lettering onto the cone: heights follow it and the normals lean with it. */
function onCone(g) {
  const p = g.attributes.position, n = g.attributes.normal, c = Math.cos(TILT), s = Math.sin(TILT);
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), y = p.getY(i), r = Math.hypot(x, y), ux = x / r, uy = y / r, nr = n.getX(i) * ux + n.getY(i) * uy, nt = -n.getX(i) * uy + n.getY(i) * ux, nz = n.getZ(i);
    p.setZ(i, p.getZ(i) + cone(r));
    const a = nr * c + nz * s; n.setXYZ(i, a * ux - nt * uy, a * uy + nt * ux, nz * c - nr * s);
  }
  return g;
}

/** The ring with its notches: columns run from the inner edge out to where the metal ends. */
function ringGeo() {
  const w = D.glassNotchW / 2, rc = D.glassNotchR + w, half = Math.asin(w / rc), k = rc * rc - w * w;
  const inner = (t) => { const c = Math.cos(t); return rc * c - Math.sqrt(Math.max(0, rc * rc * c * c - k)); };
  const N = Array.from({ length: 6 }, (_, i) => Math.PI / 2 - (D.glassNotchA0 + 60 * i) * DEG).sort((a, b) => a - b).map(c => ({ c, list: Array.from({ length: 27 }, (_, j) => { const t = half * Math.sin(-Math.PI / 2 + Math.PI * j / 26); return [c + t, inner(t)]; }) }));
  const cols = [];
  N.forEach(({ c, list }, i) => {
    const next = i < 5 ? N[i + 1].c : N[0].c + TAU, a = c + half, b = next - half;
    cols.push([c - half, D.backR], ...list, [a, D.backR]);
    for (let j = 1; j < 36; j++) cols.push([a + (b - a) * j / 36, D.backR]);
  });
  cols.push([cols[0][0] + TAU, cols[0][1]]);
  const r0 = D.glassRingR, rows = 10;
  const face = gridGeo(rows + 1, cols.length, (i, j, o) => { const [a, lim] = cols[j], r = r0 + (lim - r0) * i / rows; o[0] = r * Math.cos(a); o[1] = r * Math.sin(a); o[2] = cone(r); },
    (i, j, o) => { o[0] = cols[j][0] * 16 / BRUSH_TILE; o[1] = (r0 + (cols[j][1] - r0) * i / rows) / BRUSH_TILE; });
  const floor = D.glassNotchZ, meets = r0 + (FACE - floor) / (FACE - FOOT) * (D.backR - r0);
  const walls = N.map(({ c, list }) => { const e = [[c - half, D.backR], ...list, [c + half, D.backR]]; return gridGeo(2, e.length, (i, j, o) => { const [a, r] = e[j]; o[0] = r * Math.cos(a); o[1] = r * Math.sin(a); o[2] = i ? Math.max(cone(r), Math.min(floor, cone(r))) : Math.min(floor, cone(r)) - 0.02; }, (i, j, o) => { o[0] = j / 8; o[1] = i / 8; }); });
  // flat until the cone has come down to it, then along the cone, or the page would show under it from the side
  const at = [D.glassNotchR - 0.1, meets, D.backR];
  const floors = N.map(({ c }) => gridGeo(3, 9, (i, j, o) => { const a = c + (half + 0.012) * (j / 4 - 1), r = at[i]; o[0] = r * Math.cos(a); o[1] = r * Math.sin(a); o[2] = i === 2 ? cone(r) : floor; }, (i, j, o) => { o[0] = j / 8; o[1] = i / 4; }));
  return { face, walls: merge(walls), floors: merge(floors) };
}

export async function buildBack({ M, F, frozen, report }) {
  const group = new THREE.Group(); group.name = 'back'; group.rotation.y = Math.PI;
  const add = (geo, mat, name, cast = true) => { const m = new THREE.Mesh(geo, mat); m.name = name; m.castShadow = cast; m.receiveShadow = true; group.add(m); return m; };

  const ring = ringGeo(), r0 = D.glassRingR;
  add(ring.face, M.brushed, 'case back ring');
  const matt = F.grain.clone(); matt.color.set(0x94979b); matt.side = THREE.DoubleSide;
  add(merge([ring.walls, ring.floors]), matt, 'case back notches');
  add(lathe([[[D.backR, FOOT - 0.4], [D.backR, FOOT]]], { segs: 256 }), M.polished, 'case back edge');
  // the ring's polished inner edge, the gasket, and below the glass the bright ring that holds the movement
  add(lathe([[[r0, FACE], [r0 - 0.05, FACE - 0.02], [r0 - 0.15, FACE - 0.16]]], { segs: 256 }), M.polished, 'case back inner edge');
  add(lathe([[[r0 - 0.13, FACE - 0.14], [D.paneR - 0.05, FACE - 0.2]]], { segs: 200 }), new THREE.MeshPhysicalMaterial({ color: 0x6d7074, roughness: 0.55, specularIntensity: 0.4 }), 'gasket', false);
  add(lathe([[[D.paneR + 0.1, FACE - 0.17], [D.paneR + 0.1, 1.5]], [[D.paneR + 0.1, 1.5], [13.75, 1.5]], [[13.38, 1.45], [13.36, 0.4]]], { segs: 200 }), F.shadow, 'gap round the movement', false);
  add(lathe([[[13.76, 1.5], [13.74, 1.66], [13.66, 1.72], [13.44, 1.72], [13.38, 1.66], [13.37, 1.45]], [[13.37, 0.5], [13.37, -1.95]]], { segs: 200 }), M.polished, 'movement ring', false);

  const cut = engraved(WORDS.flatMap(word), 0.008, 0.05);
  add(onCone(merge(cut.floor)), new THREE.MeshPhysicalMaterial({ color: 0x4e5257, metalness: 1, roughness: 0.5 }), 'case back lettering', false);
  add(onCone(merge(cut.wall)), new THREE.MeshPhysicalMaterial({ color: 0x9a9ea4, metalness: 1, roughness: 0.35 }), 'case back lettering edges', false);

  const bright = (F.bright || M.polished).clone(); bright.vertexColors = false;   // the links' steel, without their painted-in shade
  const movement = buildMovement({ M, frozen, bright });
  group.add(movement.group);

  const pane = new THREE.CircleGeometry(D.paneR, 180); pane.translate(0, 0, D.paneZ);
  add(pane, M.crystal, 'back glass', false).renderOrder = 20;

  if (report) {
    const count = (g) => { let n = 0; g.traverse(o => { if (o.isMesh) n += (o.geometry.index ? o.geometry.index.count : o.geometry.attributes.position.count) / 3; }); return Math.round(n); };
    report.back = { triangles: count(group), movement: count(movement.group) };
    let bad = 0; group.traverse(o => { if (o.isMesh) for (const k of ['position', 'normal', 'uv']) { const a = o.geometry.attributes[k]; if (!a) { if (k !== 'uv' || o.material.map) bad++; continue; }   // the hairspring has no uv and needs none
      for (const v of a.array) if (!Number.isFinite(v)) bad++; } });
    if (bad) report.warnings.push(`back: ${bad} broken or missing coordinates`);
  }
  return { group, tick: (date, dt, camera) => movement.tick(date, dt, camera, group), moving: movement.moving };
}
