// The case back of the automatics: a brushed plate with a wide bevel all round, four slotted screws in the bevel's corners, and a round
// sapphire window in a polished ring that stands out of it.
//
// [R] from two press pictures of the titanium watch, solved together (see movement.js). No picture shows the steel one: it has the
// same plate, its bevels polished instead of blasted [E], and no words, because nobody has shown what stands on it.
// Everything is thought from behind (u = -x to the right, v = y up, w = -z towards the viewer) and turned at the end.
import * as THREE from '../../vendor/three.module.js';
import { BRUSH_TILE, merge, polyArea } from '../../kit/geo.js';
import { ringPts, screw } from '../../kit/finishes.js';
import { inset } from './numerals.js';
import { fromCorners } from './case-parts.js';
import { RIM, along, sheet, slab, slopes as cutWalls, turned } from './movement.js';

// NOT IN DIMS
const FOOT_X = 1.65;                                    // [R] height of the bevel's foot at 3 and 9: the corners' mitres run 1.45 up for 1 out
const FOOT_Y = 2.05;                                    // [R] and at 12 and 6
const INTO = 2.4;                                       // [E] the plate goes on this far up inside the case
const ROUND = 0.05;                                     // [E] the easing between the face and the bevels
const RING = { foot: 12.66, lip: 12.33, inner: 12.05 }; // [R] the window's ring: where it meets the plate, its rim, the glass
const GLASS = { top: 0.1, thick: 0.9 };                 // [E] a little below the rim, so that it never touches the skin
const HOLE = 0.7, SLOTS = [90, 78, 100, 8];             // [R] degrees, seen from behind: upper left, upper right, lower left, lower right
// [R] what is cut into the titanium one: [words, from, to in degrees, middle radius, height, stroke, tops outward]
const WORDS = [['CC5.841', 146.8, 119.1, 14.07, 1.24, 0.27, true], ['3815124', 60.8, 32.4, 14.12, 1.23, 0.27, true], ['TITANIUM', 213.4, 240.1, 13.95, 1.08, 0.24, false], ['P', 309.8, 313.9, 14.04, 1.26, 0.29, false]];
const DEEP = 0.06;                                      // [E]
const FIGURES = { ...RIM,
  1: [['/', [0.76, 0], [0.76, 1]], ['|', [0.12, 0.72], [0.36, 0.78, 0.5, 0.86, 0.62, 0.97]]], '.': [[[0.5, 0], [0.5, 0.05]]],
  3: [[[0, 0.8], ['v', 0.48, 1], ['h', 0.94, 0.76], ['v', 0.42, 0.54]], [[0.42, 0.54], ['h', 1, 0.27], ['v', 0.48, 0], ['h', 0, 0.2]]],
  5: [[[0.92, 1], [0.18, 1], [0.1, 0.6]], [[0.32, 0.61], [0.38, 0.63, 0.44, 0.64, 0.52, 0.64], ['h', 1, 0.32], ['v', 0.48, 0], ['h', 0, 0.2]]],
  N: [[[0, 0], [0, 1]], [[1, 0], [1, 1]], ['/', [0.16, 1], [0.84, 0]]], kern: { TA: -0.15 } };
const WIDE = { C: 0.87, 1: 0.44, 2: 0.73, 3: 0.71, 4: 0.73, 5: 0.69, 8: 0.68, '.': 0.24, T: 0.84, I: 0.24, A: 0.94, N: 0.8, U: 0.76, M: 0.95, P: 0.79 };

export default (size) => ({
  buildBack({ M, metals, model, report }) {
    const { D } = size, steel = metals.of(model), own = (name, value) => size.own('window', name, value), titanium = !!steel.blasted;
    const group = new THREE.Group(); group.name = 'back';
    const made = [], ring = own('RING', RING), glass = own('GLASS', GLASS), hx = D.plateFaceX, hy = D.plateFaceY, HX = D.plateHalfX, HY = D.plateHalfY, w0 = -D.plateZ;
    const footX = own('FOOT_X', FOOT_X), footY = own('FOOT_Y', FOOT_Y), kx = (footX - D.plateZ) / (HX - hx), ky = (footY - D.plateZ) / (HY - hy), into = -own('INTO', INTO), e = ROUND, ev = e * kx / ky;
    const brushed = (g) => { const p = g.attributes.position, uv = g.attributes.uv; for (let i = 0; i < p.count; i++) uv.setXY(i, p.getY(i) / BRUSH_TILE, p.getX(i) / BRUSH_TILE); return g; };
    const clean = (g) => { const o = g.index ? g.toNonIndexed() : g; for (const k of Object.keys(o.attributes)) if (!['position', 'normal', 'uv'].includes(k)) o.deleteAttribute(k); return o; };
    const add = (name, list, m) => { const g = merge(list.map(clean)); g.rotateY(Math.PI); const o = new THREE.Mesh(g, m); o.name = name; group.add(o); return o; };
    const corners = [[-1, 1], [1, 1], [-1, -1], [1, -1]], at = corners.map(([a, b]) => [a * D.screwX, b * D.screwY]);

    // --- the brushed face, with what is cut into it
    const letters = titanium ? WORDS.flatMap(([t, a, b, r, h, s, tops]) => along(t, FIGURES, WIDE, r, a, b, h, s, tops)) : [], cut = letters.filter((l) => polyArea(l) > 0), isles = letters.filter((l) => polyArea(l) < 0).map((l) => l.slice().reverse());
    const face = [[-hx + e, -hy + e], [hx - e, -hy + e], [hx - e, hy - e], [-hx + e, hy - e]], p = slab(face, { holes: [ringPts(ring.foot - 0.03, 200), ...cut], z0: w0 - DEEP - 0.02, z1: w0, bevel: 0 });
    const area = (g) => { const q = g.attributes.position; let s = 0; for (let i = 0; i < q.count; i += 3) s += Math.abs((q.getX(i + 1) - q.getX(i)) * (q.getY(i + 2) - q.getY(i)) - (q.getX(i + 2) - q.getX(i)) * (q.getY(i + 1) - q.getY(i))) / 2; return s; };
    const want = polyArea(face) - Math.abs(polyArea(ringPts(ring.foot - 0.03, 200))) - cut.reduce((s, l) => s + polyArea(l), 0); if (Math.abs(area(p.top) - want) > 0.5) report.warnings.push(`back: the plate's face is ${area(p.top).toFixed(1)} mm2, not ${want.toFixed(1)}`);
    add('plate', [brushed(p.top), ...isles.map((l) => brushed(slab(l, { z0: w0 - DEEP, z1: w0, bevel: 0 }).top))], steel.satin);

    // --- the bevels: two slopes that meet on the corners' mitres, the screws' holes through the ones at 12 and 6
    const high = (u, v) => w0 - Math.max(0, kx * (Math.abs(u) - hx), ky * (Math.abs(v) - hy)), lx = Math.hypot(1, kx), ly = Math.hypot(1, ky), r = own('ROUND_CORNER', 0.6);
    const mv = hy + (HX - hx) * kx / ky;                // where a mitre comes to the edge at 3 and 9
    const arc = Array.from({ length: 9 }, (_, i) => { const a = Math.PI / 2 * i / 8; return [HX - r + r * Math.cos(a), HY - r + r * Math.sin(a)]; }), slopes = [], tri = [];
    const lifted = (outline, holes, n) => { const g = slab(outline, { holes, z0: -9, z1: 0, bevel: 0 }).top, q = g.attributes.position, N = g.attributes.normal; for (let i = 0; i < q.count; i++) { q.setZ(i, high(q.getX(i), q.getY(i))); N.setXYZ(i, ...n); } return g; };
    for (const s of [1, -1]) {
      const turn = (l) => { const o = l.map(([u, v]) => [u, s * v]); return s > 0 ? o : o.reverse(); }, half = [[hx + e, hy + ev], [HX, mv], ...arc];
      slopes.push(lifted(turn([...half, ...half.slice().reverse().map(([u, v]) => [-u, v])]), at.filter((c) => c[1] * s > 0).map((c) => ringPts(HOLE, 40, ...c)), [0, s * ky / ly, 1 / ly]));
      const side = [[hx + e, -hy - ev], [HX, -mv], [HX, mv], [hx + e, hy + ev]].map(([u, v]) => [s * u, v]); slopes.push(lifted(s > 0 ? side : side.reverse(), [], [s * kx / lx, 0, 1 / lx]));
    }
    // the easing between face and bevels
    const quad = (a, b, c, d) => { const f = (b[0][0] - a[0][0]) * (c[0][1] - a[0][1]) - (b[0][1] - a[0][1]) * (c[0][0] - a[0][0]) > 0 ? [a, b, c, a, c, d] : [a, c, b, a, d, c]; tri.push(...f.map(([q, n]) => [q, n])); };
    const inU = hx - e, inV = hy - e, outU = hx + e, outV = hy + ev, up = [0, 0, 1];
    for (const s of [1, -1]) {
      const n = [0, s * ky / ly, 1 / ly], m = [s * kx / lx, 0, 1 / lx], p3 = (u, v) => [u, v, high(u, v)];
      quad([p3(-inU, s * inV), up], [p3(inU, s * inV), up], [p3(outU, s * outV), n], [p3(-outU, s * outV), n]); quad([p3(s * inU, -inV), up], [p3(s * inU, inV), up], [p3(s * outU, outV), m], [p3(s * outU, -outV), m]);
    }
    // the edge from the bevels' foot up into the case, and the inner face that closes the plate
    const quarter = [[HX, mv], ...arc], all = [...quarter, ...quarter.slice().reverse().map(([u, v]) => [-u, v]), ...quarter.map(([u, v]) => [-u, -v]), ...quarter.slice().reverse().map(([u, v]) => [u, -v])].filter((q, i, l) => { const t = l[(i + 1) % l.length]; return Math.hypot(q[0] - t[0], q[1] - t[1]) > 1e-6; });
    all.forEach((a, i) => { const b = all[(i + 1) % all.length], way = (q) => { const du = Math.max(0, Math.abs(q[0]) - HX + r), dv = Math.max(0, Math.abs(q[1]) - HY + r), l = Math.hypot(du, dv); return Math.abs(q[1]) <= mv + 1e-6 || !l ? [Math.sign(q[0]) * (Math.abs(q[1]) <= HY - r ? 1 : 0), Math.abs(q[1]) <= HY - r ? 0 : Math.sign(q[1]), 0] : [Math.sign(q[0]) * du / l, Math.sign(q[1]) * dv / l, 0]; }, A = [...a, high(...a)], B = [...b, high(...b)], C = [...b, into], F = [...a, into]; for (const [q, n] of [[F, a], [C, b], [B, b], [F, a], [B, b], [A, a]]) tri.push([q, way(n)]); });
    add('plate bevels', [...slopes, fromCorners(tri)], steel.blasted ?? steel.polish);

    // --- the screws in their holes
    const heads = [], dark = [], gray = [];
    at.forEach((c, i) => {
      const s = screw(c, D.screwR, -D.screwZ - 0.4, -D.screwZ, SLOTS[i], { slot: 0.2, bevel: 0.05 }), hole = ringPts(HOLE, 40, ...c), low = -D.screwZ - 0.5; heads.push(s.head);
      // under the slot the head is hollow: a wall, so that nobody looks in along the slot
      dark.push(s.slot, turned([[[D.screwR * 0.97, low], [D.screwR * 0.97, -D.screwZ - 0.14]]], c, 32), sheet(ringPts(HOLE + 0.02, 40, ...c), low));
      const wall = []; hole.forEach((q, j) => { const t = hole[(j + 1) % 40], n = (o) => [(c[0] - o[0]) / HOLE, (c[1] - o[1]) / HOLE, 0]; for (const [o, z] of [[q, low], [q, high(...q)], [t, high(...t)], [q, low], [t, high(...t)], [t, low]]) wall.push([[...o, z], n(o)]); }); dark.push(fromCorners(wall));
    });
    add('screws', heads, steel.polish);

    // --- the window: a polished ring sloping up out of the plate, a dark wall down to the movement, the glass and its seal
    const { foot, lip, inner } = ring, tube = into - 0.1;
    add('window ring', [turned([[[foot, w0 - 0.03], [lip + 0.03, -0.045]], [[lip + 0.03, -0.045], [lip + 0.01, -0.013], [lip - 0.03, 0]], [[lip - 0.03, 0], [inner + 0.05, 0]], [[inner + 0.05, 0], [inner + 0.015, -0.013], [inner, -0.05]], [[inner, -0.05], [inner, -glass.top - 0.12]]], [0, 0], 240)], steel.polish);
    dark.push(turned([[[inner + 0.004, -glass.top - 0.1], [inner + 0.004, tube]], [[foot + 0.05, tube], [inner + 0.004, tube]].reverse()], [0, 0], 160));
    // the letters are cut in the metal: a matt gray floor, walls that slope and take a little light; the same gray lines the window's well
    gray.push(...cut.map((l) => sheet(inset(l, -0.03), w0 - DEEP)), ...isles.map((l) => slab(l, { z0: w0 - DEEP, z1: w0, bevel: 0 }).edge)); if (cut.length) gray.push(cutWalls(cut, w0, DEEP, 0.045));
    gray.push(dark.pop());
    const pit = new THREE.MeshPhysicalMaterial({ color: own('PIT', 0x454443), metalness: 1, roughness: 0.5 }); pit.userData.sparkle = { room: 'sharp', strength: 0.8 }; made.push(pit);
    add('plate shadows', dark, steel.dark); add('plate cuts', gray, pit);
    add('plate inside', [sheet(all, into, [ringPts(foot + 0.02, 96)], true)], steel.dark);
    const gt = -glass.top, gb = gt - glass.thick, face_ = M.crystal.clone(), under = M.crystalInner.clone(); made.push(face_, under);
    face_.specularIntensity = own('SHINE', 0.06); under.specularIntensity = 0.012;
    const pane = (name, g, m, order) => { const o = add(name, [g], m); o.renderOrder = order; };
    pane('crystal back', turned([[[inner - 0.005, gt - 0.06], [inner - 0.07, gt]], [[inner - 0.07, gt], [0, gt]]], [0, 0], 160), face_, 20);
    pane('crystal back inner', turned([[[inner - 0.005, gb], [0, gb]]], [0, 0], 96), under, 19);
    add('gasket back', [turned([[[inner + 0.002, gb + 0.12], [inner - 0.1, gb + 0.12]], [[inner - 0.1, gb + 0.12], [inner - 0.1, gb - 0.12]]], [0, 0], 160)], M.gasket);
    return { group, dispose() { for (const m of made) m.dispose(); } };
  },
});
