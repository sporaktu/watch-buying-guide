// The case back: a plate with a wide shallow bevel, brushed from 12 to 6, held by screws in the bevel, and Cartier's words cut into it.
// Built facing +Z in a group turned half a turn about the 12-6 line: +X is on the right as you look at the back with 12 up.
import * as THREE from '../../vendor/three.module.js';
import { gridGeo, merge, roundPoly, bevelPlate, xform, BRUSH_TILE, TAU } from '../../kit/geo.js';
import { script, sans } from './lettering.js';
import { widest } from './finish.js';

// What each back says: [words, foot of the line, cap height, length], mm, for the 25.5 mm case; the 22 mm one carries it at its own scale.
// [R] WSTA0138-6 and WSTA0122-6, flattened by the four screws. OOOOOO## is the maker's own stand-in for the serial number.
const STEEL = [['WATER RESISTANT', -3.12, 0.92, 11.55], ['SWISS MADE', -4.67, 0.92, 8.4], ['STAINLESS STEEL', -6.29, 0.92, 11.45], ['OOOOOO##', -7.85, 0.94, 9.15]];
const WORDS = {
  'must-solar': (large) => [...STEEL, [large ? '4563' : '4564', -9.42, 0.94, 2.95]],
  'must-quartz': () => STEEL,         // no picture shows this back: its case number is not known and is left off
};
const SCRIPT = { y: 7.05, h: 2.25 };  // [R] the same pictures

export default (size) => ({
  buildBack({ metal, model, renderer, report }) {
    const D = size.of(model), F = metal(model), group = new THREE.Group(), own = []; group.name = 'back'; group.rotation.y = Math.PI;
    const add = (g, m, name) => { const o = new THREE.Mesh(g, m); o.name = name; o.castShadow = o.receiveShadow = true; group.add(o); return o; };
    const EDGE = -D.backEdgeZ, TOP = -D.backZ, B = D.backBevel, ix = D.backX - B, iy = D.backY - B, r = D.backScrewR, sx = D.backScrewX, sy = D.backScrewY;
    const height = (x, y) => TOP - (TOP - EDGE) / B * Math.max(0, Math.abs(x) - ix, Math.abs(y) - iy);

    // --- plate. Each side of the bevel is a flat face that ends on the corner's mitre, and each screw's hole is cut half out of two of them.
    const rim = roundPoly([[-D.backX, -D.backY], [D.backX, -D.backY], [D.backX, D.backY], [-D.backX, D.backY]], D.backR, 16);
    const face = (points, nx, ny) => {
      const tri = THREE.ShapeUtils.triangulateShape(points.map(([a, b]) => new THREE.Vector2(a, b)), []), g = new THREE.BufferGeometry(), l = Math.hypot(nx, ny, 1);
      g.setAttribute('position', new THREE.Float32BufferAttribute(points.flatMap(([a, b]) => [a, b, height(a, b)]), 3));
      g.setAttribute('normal', new THREE.Float32BufferAttribute(points.flatMap(() => [nx / l, ny / l, 1 / l]), 3));
      g.setAttribute('uv', new THREE.Float32BufferAttribute(points.flatMap(([a, b]) => [b / BRUSH_TILE, a / BRUSH_TILE]), 2));
      const area = (t) => { const [p, q, s] = t.map((i) => points[i]); return (q[0] - p[0]) * (s[1] - p[1]) - (q[1] - p[1]) * (s[0] - p[0]); };
      g.setIndex(tri.flatMap((t) => (area(t) > 0 ? t : [t[0], t[2], t[1]]))); return g;
    };
    /** From the bevel's inner corner out along the mitre, round the screw's hole on the side where keep(x, y) holds, to the rim. */
    const mitre = (qx, qy, keep) => {
      const cx = qx * sx, cy = qy * sy, on = (t) => [qx * (ix + t), qy * (iy + t)], hit = [];
      for (let i = 0, was = null; i <= 4000; i++) { const t = B * i / 4000, p = on(t), now = Math.hypot(p[0] - cx, p[1] - cy) < r; if (was !== null && now !== was) hit.push(p); was = now; }
      const [a, b] = hit.map((p) => Math.atan2(p[1] - cy, p[0] - cx)), way = (s) => { let d = (b - a) % TAU; if (s > 0 && d < 0) d += TAU; if (s < 0 && d > 0) d -= TAU; return d; };
      const round = (d) => Array.from({ length: 19 }, (_, i) => [cx + r * Math.cos(a + d * i / 18), cy + r * Math.sin(a + d * i / 18)]), one = round(way(1)), two = round(way(-1));
      let end = B; while (!(Math.hypot(Math.max(0, ix + end - D.backX + D.backR), Math.max(0, iy + end - D.backY + D.backR)) <= D.backR)) end -= 0.002;
      return [on(0), ...(keep(...one[9]) ? one : two), on(end)];
    };
    const slope = (TOP - EDGE) / B, plate = [], outer = (keep, by) => rim.filter(([x, y]) => keep(x, y)).sort(by);
    for (const s of [1, -1]) {
      const kx = (x, y) => s * x - ix > Math.abs(y) - iy, ky = (x, y) => s * y - iy > Math.abs(x) - ix;
      plate.push(face([...mitre(s, -1, kx), ...outer(kx, (p, q) => p[1] - q[1]), ...mitre(s, 1, kx).reverse()], s * slope, 0));
      plate.push(face([...mitre(-1, s, ky), ...outer(ky, (p, q) => p[0] - q[0]), ...mitre(1, s, ky).reverse()], 0, s * slope));
    }
    plate.push(face([[-ix, -iy], [ix, -iy], [ix, iy], [-ix, iy]], 0, 0));
    add(merge(plate), F.brushed, 'back plate');
    // the upright edge, with a fine polished break where the bevel starts, up into the case
    const n = rim.length, wall = [[0, -0.25], [0, null, 0.05], [0.012, null, 0.015], [0.04, null, -0.004]];
    const cen = rim.map((p, i) => { const a = rim[(i + n - 1) % n], b = rim[(i + 1) % n], l = Math.hypot(b[0] - a[0], b[1] - a[1]); return [(b[1] - a[1]) / l, -(b[0] - a[0]) / l]; });
    add(gridGeo(wall.length, n, (i, j, o) => { const [inn, z, under] = wall[i], p = rim[j], q = cen[j]; o[0] = p[0] - q[0] * inn; o[1] = p[1] - q[1] * inn; o[2] = z ?? height(o[0], o[1]) - under; }, (i, j, o) => { o[0] = j / 12; o[1] = i / 8; }, { closedJ: true, flip: true }), F.polished, 'back edge');

    // --- screws [R]: flat polished heads with three short slots from the rim, in round holes; each has come to rest at its own angle
    const heads = [], cups = [], floors = [], R = r - 0.05;
    [[1, 1, 0.4], [-1, 1, 1.3], [-1, -1, 2.2], [1, -1, 0.9]].forEach(([qx, qy, turn]) => {
      const x = qx * sx, y = qy * sy, z = height(x, y) - 0.03, t = [x, y, 0], out = [];
      for (let k = 0; k < 3; k++) {     // the outline: an arc, then a slot running in from the rim
        const a = turn + k * TAU / 3, half = Math.asin(0.13 / R), c = Math.cos(a), s = Math.sin(a), at = (u, v) => [c * u - s * v, s * u + c * v];
        out.push(at(R * Math.cos(half), -0.13), at(R * 0.46, -0.13), at(R * 0.46, 0.13), at(R * Math.cos(half), 0.13));
        for (let i = 1; i < 12; i++) { const q = a + half + (TAU / 3 - 2 * half) * i / 12; out.push([R * Math.cos(q), R * Math.sin(q)]); }
      }
      heads.push(xform(bevelPlate(out, z - 0.35, z, 0.035), { t }));
      cups.push(xform(gridGeo(2, 40, (i, j, o) => { const q = TAU * j / 40, u = x + r * Math.cos(q), v = y + r * Math.sin(q); o[0] = u - x; o[1] = v - y; o[2] = i ? height(u, v) + 0.002 : z - 0.4; }, (i, j, o) => { o[0] = j / 8; o[1] = i; }, { closedJ: true }), { t }));
      floors.push(xform(new THREE.CircleGeometry(r + 0.01, 32), { t: [x, y, z - 0.2] }));
    });
    add(merge(heads), F.polished, 'back screws'); add(merge(cups), F.soft, 'back screw holes'); add(merge(floors), F.dark, 'back screw floors');

    // --- the words, a hair above the plate: frosted floors with one side of each cut in shade and the other catching light
    const K = D.backX / 11.95, V = D.backY / 12.85, W = 2 * ix - 0.4, H = 2 * iy - 0.4, wide = widest(renderer, 2048), px = wide / H, list = (WORDS[model.back] || WORDS['must-quartz'])(K > 0.95);
    const canvas = () => { const c = document.createElement('canvas'); c.width = Math.round(W * px); c.height = Math.round(H * px); return c; };
    const words = (x, grow = 0) => {
      script(x, 0.1 * K, SCRIPT.y * V, SCRIPT.h * K, grow);
      for (const [t, y, cap, w] of list) sans(x, t, 0, y * V - grow / 2, cap * K + grow, w * K + grow, 0.115 + grow);
    };
    const draw = (c, color, dx = 0, dy = 0, grow = 0) => { const x = c.getContext('2d'); x.setTransform(px, 0, 0, -px, c.width / 2 + dx * px, c.height / 2 - dy * px); x.fillStyle = x.strokeStyle = color; words(x, grow); };
    const color = canvas(), relief = canvas(), b = relief.getContext('2d');
    draw(color, 'rgb(255,255,255)', 0.018, -0.018, 0.03); draw(color, 'rgb(92,92,94)', -0.014, 0.014, 0.02); draw(color, 'rgb(206,206,208)');
    b.fillStyle = '#fff'; b.fillRect(0, 0, relief.width, relief.height); draw(relief, '#000');
    const map = new THREE.CanvasTexture(color), bumpMap = new THREE.CanvasTexture(relief); map.colorSpace = THREE.SRGBColorSpace; map.anisotropy = bumpMap.anisotropy = 8;
    const cut = new THREE.MeshPhysicalMaterial({ color: F.base, map, bumpMap, bumpScale: 1.2, metalness: 1, roughness: 0.42, transparent: true, depthWrite: false }); own.push(map, bumpMap, cut);
    const layer = add(new THREE.PlaneGeometry(W, H), cut, 'back words'); layer.position.z = TOP + 0.02; layer.castShadow = false; layer.renderOrder = 2;

    report.back = { triangles: group.children.reduce((s, m) => s + (m.geometry.index || m.geometry.attributes.position).count / 3, 0) };
    return { group, dispose() { for (const o of own) o.dispose(); } };
  },
});
