// The dial of the Cape Cod: its plate with everything printed on it, the numerals' fields of brushed metal, and the wall from its edge
// up to the crystal. The shapes are in numerals.js, the colours in faces.js, the hands in hands.js.
//
// The black is painted on the plate: the numerals' outlines, the words and the minute track. The grey field of a numeral lies on it as a
// thin plate of its own, so that it catches the light when the watch is tipped. The wall is polished and mirrors the rim of the dial: on
// the picture the outermost lines of the numerals stand in it a second time [R]. It is painted so, by taking the dial's own picture
// from as far inside the edge as a reader straight above sees in it.
//
// On the other dials the numerals are polished shapes that stand on the plate, some with a white filling; the plate may be brushed, and
// have a square field in its middle, a date, a raised line round it. A plate that is not nearly white paint has its print on a clear
// sheet of its own over it.
//
// The two dials with the anchor chain are drawn in anchor.js. Every table here is the Small's; dials.js gives the other sizes' and dials'. Places are mm from the hub, +X to 3, +Y to 12.
// [R] measured on the front picture (27.68 px a mm), [E] estimate. NOT IN DIMS, all of them.
import * as THREE from '../../vendor/three.module.js';
import { BRUSH_TILE, gridGeo, lathe, merge, rng, xform } from '../../kit/geo.js';
import { SENT, seenPlate, sent } from '../rolex-sunray.js';
import { chainOf, inlaid, stamped, tablesFor } from './anchor.js';
import { glassOf } from './crystal.js';
import { faceOf } from './faces.js';
import { cardSteel } from './hands.js';
import { PLACES, area, dateFigures, inset, numeral, roundSquare, word } from './numerals.js';

const SMALL = { x: 7.95, y: 8 };      // the half of the Small's dial, which its places are scaled by for a size that gives none
const PX = 4096;                      // the canvas, over the whole opening: 235 px a mm on the Small

export default (size) => {
  const made = new Map(), plan = (dial) => { if (!made.has(dial)) made.set(dial, layout(size, dial)); return made.get(dial); };
  return { buildDial: (kit) => plan(kit.model?.dial || 'silver').build(kit), plan };      // plan: for a check that draws the picture without a browser
};

/** One dial of a size: the lines of everything on it, and build(kit). */
function layout(size, dial) {
  const { D } = size, own = tablesFor(size, 'dial', dial), chain = chainOf(dial);
  const fx = D.dialHalfX / SMALL.x, fy = D.dialHalfY / SMALL.y, fit = (at) => at.map(([a, b]) => [a * fx, b * fx]);

  // The numerals: how tall they are over their outlines, the space between two figures, the black line's width, how much thinner every
  // stroke is on each side, and where their middles are. An hour that is not named has none.
  const NUMERALS = own('NUMERALS', {
    h: 2.31 * fx, gap: 0.225 * fx, line: 0.08 * fx, thin: 0,      // [R]
    at: Object.fromEntries(Object.entries({                       // [R]
      12: [-0.15, 6.11], 1: [3.67, 6.18], 2: [6.28, 3.89], 3: [6.29, 0.04], 4: [6.32, -3.78], 5: [3.83, -6.17],
      6: [0.10, -6.17], 7: [-3.56, -6.17], 8: [-6.13, -3.82], 9: [-6.13, -0.04], 10: [-5.64, 3.76], 11: [-3.39, 6.1],
    }).map(([h, [x, y]]) => [h, [x * fx, y * fy]])),
  });
  // The words: where each letter stands [left, right], their foot and top, the width of the strokes, the flat bar over the second E [R]
  const WORDS = own('WORDS', [
    { text: 'HERMES', set: 'slab', s: 0.085 * fx, y: [3.125 * fy, 3.695 * fy], bar: [0.921 * fx, 1.131 * fx, 3.767 * fy, 3.838 * fy],
      at: fit(PLACES.HERMES) },
    { text: 'PARIS', set: 'sans', s: 0.071 * fx, y: [2.478 * fy, 2.825 * fy],
      at: fit(PLACES.PARIS) },
    { text: 'sWIss MADE', set: 'sans', s: 0.055 * fx, y: [-7.85 * fy, -7.532 * fy],
      at: fit(PLACES['sWIss MADE']) },
  ]);
  // The minute track, none on the Small. { r } sets the dashes round a circle, { x, y } on a square with these halves; long and wide are a
  // dash, heavy [long, wide] one at every fifth minute, bare the minutes that have none, pearls those with a round white dot instead.
  const TRACK = own('TRACK', null);
  // What the other dials have besides, see dials.js
  const RAISED = own('RAISED', null), DATE = own('DATE', null), CENTRE = own('CENTRE', null), RIDGE = own('RIDGE', null), LINES = own('LINES', null);

  const FILLS = own('FILLS', null);
  const FIELD_Z = D.printZ + 0.012, COARSE = 0.4;      // [E] the top of the grey fields; their grain is that much coarser than the kit's steel [R]
  const HALF = Math.max(D.openHalfX, D.openHalfY);     // what the canvas covers, from the middle of the dial
  const RING = D.ringW - 0.06;                         // the wall runs on under the grey line round the crystal by the rest
  const UNDER = 0.03;                                  // and ends this far under the crystal
  // What the dial's painted colours are multiplied by, so that the page shows it as the picture does, about (238, 237, 233): the lamps are
  // strong and a little warm, and white paint washed out in them [R]
  const PAPER = [0.688, 0.7, 0.727];
  const MIRROR = 0.33;                                 // [R] how much of the black is left in the wall's mirror
  const SUNRAY = own('SUNRAY', null), RIDGE_METAL = { bright: 1.35, metal: 0.62 };      // [R] the brushed rays; [E] the raised line round them
  const SATIN = { bright: 1.5, metal: 0.35, tint: [1, 1, 0.97] };      // [R] the plate brushed from 12 to 6: about (58, 59, 61)
  const FIELD = { bright: 1.36, metal: 0.6, tint: [1.02, 1, 0.96] };          // [R] the grey fields: against the picture's 153 at the foot of the dial and 200 at its top

  const WIN_Z = D.dialZ - 0.2;                         // [E] the date's disc, this far down in its window
  const SUNK = 0.1;                                    // [E] the black dial's middle, this much lower
  const DOTS = 12;                                     // points on a rounded corner of a window or a field

  const shown = { all: () => true, four: (h) => h % 3 === 0, none: () => false }[(chain?.face || faceOf(dial)).numerals || 'all'];
  const hours = Object.entries(NUMERALS.at).filter(([h]) => shown(+h)).map(([h, [x, y]]) => numeral(h, NUMERALS, x + D.hubX, y + D.hubY)).flat();
  const inner = (d) => hours.map(({ out, holes }) => ({ out: inset(out, d), holes: holes.map((p) => inset(p, d)) }));
  const fields = inner(NUMERALS.line);
  /** A rounded square about x, y from the hub, anticlockwise. */
  const square = ([hx, hy], r, x = 0, y = 0) => roundSquare(hx, hy, r, { corner: DOTS, side: 2 }).p.map(([a, b]) => [a + x + D.hubX, b + y + D.hubY]);
  const window = DATE && square(DATE.half, DATE.corner, ...DATE.at), middle = CENTRE && square(CENTRE.half, CENTRE.corner, 0, CENTRE.y);

  /** The dashes of the minute track as outlines. */
  function dashes() {
    const { r, x, y, long, wide, heavy = [long, wide], bare = [], pearls = [] } = TRACK, out = [];
    for (let i = 0; i < 60; i++) {
      if (bare.includes(i) || pearls.includes(i)) continue;
      const a = i * Math.PI / 30, s = Math.sin(a), c = Math.cos(a), [l, w] = i % 5 ? [long, wide] : heavy;
      const m = r ?? Math.min(x / Math.max(Math.abs(s), 1e-9), y / Math.max(Math.abs(c), 1e-9));
      out.push([[-w, -l], [w, -l], [w, l], [-w, l]].map(([u, v]) => [D.hubX + s * (m + v / 2) + c * u / 2, D.hubY + c * (m + v / 2) - s * u / 2]));
    }
    return out;
  }

  /** The plate's picture on x, a canvas in mm with +Y up. clear: the print alone: 'ink' white on black, for a sheet that lets the
   *  rest through, 'plan' as the shader of the brushed rays reads it. */
  function paint(x, face, clear = false) {
    const css = (c) => `#${c.toString(16).padStart(6, '0')}`;
    const shape = (lines) => { for (const p of lines) { p.forEach(([a, b], i) => (i ? x.lineTo(a, b) : x.moveTo(a, b))); x.closePath(); } };
    const put = (color, lines) => { x.fillStyle = clear ? (clear === 'plan' ? '#00ffff' : '#ffffff') : css(color); x.beginPath(); shape(lines); x.fill('nonzero'); };
    x.fillStyle = clear ? (clear === 'plan' ? '#ffffff' : '#000000') : css(face.ground); x.fillRect(-HALF, -HALF, 2 * HALF, 2 * HALF);
    // the ground turns a light warm grey towards the wall, most of all at 6 [R]
    if (!clear && face.sheen === 'opaline') for (const [cx, cy, h, deep, dark] of [[1, 0, D.dialHalfX, 1.8, 0.1], [-1, 0, D.dialHalfX, 1.8, 0.1], [0, 1, D.dialHalfY, 1.4, 0.08], [0, -1, D.dialHalfY, 4, 0.12]]) {
      const g = x.createLinearGradient(cx * h, cy * h, cx * (h - deep), cy * (h - deep)), shade = (a) => `rgba(84,72,58,${a})`;
      g.addColorStop(0, shade(dark)); g.addColorStop(0.3, shade(dark * 0.5)); g.addColorStop(0.65, shade(dark * 0.16)); g.addColorStop(1, shade(0));
      const from = h - deep, wide = HALF - from;      // the strip alone: the whole canvas four times over takes long
      x.fillStyle = g; x.fillRect(cx > 0 ? from : -HALF, cy > 0 ? from : -HALF, cx ? wide : 2 * HALF, cy ? wide : 2 * HALF);
    }
    if (!clear && CENTRE?.band) {      // [R] the pale band the minutes stand on, with a fine shade round it
      const [hx, hy] = CENTRE.half, b = CENTRE.band, hole = square([hx - b, hy - b], 0.12, 0, CENTRE.y).reverse();
      put(0xcfccc6, [square([hx + 0.04, hy + 0.04], CENTRE.corner + 0.04, 0, CENTRE.y)]); put(0xfaf9f7, [middle]); put(face.ground, [hole.slice().reverse()]);
    } else if (!clear && CENTRE?.cells) {
      put(0xb9b6b0, [middle]); put(0xf8f7f5, [inset(middle, 0.05)]);
    }
    if (!clear && !face.raised && hours.length) { put(face.ink, hours.flatMap(({ out, holes }) => [out, ...holes])); }
    const line = face.print ?? face.ink;
    for (const w of WORDS) put(line, word({ ...w, at: w.at.map((p) => p.map((a) => a + D.hubX)), y: w.y.map((b) => b + D.hubY), bar: w.bar && w.bar.map((b, i) => b + (i < 2 ? D.hubX : D.hubY)) }));
    if (TRACK) put(line, dashes());
    if (DATE?.frame) { const f = DATE.frame, o = square(f.half, f.corner, ...DATE.at); put(line, [o, inset(o, f.line).reverse()]); }
    // the grey under the fields, or the light top of a shape that stands there: for the mirror in the wall
    if (!clear && hours.length) put(face.raised ? (face.metal === 'gold' ? 0xc9a25c : 0x9a9b9d) : face.fill, fields.flatMap(({ out, holes }) => [out, ...holes]));
  }

  let most = PX;      // no larger than this reader's graphics card takes: the kit lowers it on a phone or tablet
  function picture(face, anisotropy, size = PX, clear = false) {
    const px = Math.min(size, most), c = document.createElement('canvas'); c.width = c.height = px;
    const x = c.getContext('2d', { willReadFrequently: true });      // drawn by the processor: a card can leave so large a canvas blank
    x.setTransform(px / (2 * HALF), 0, 0, -px / (2 * HALF), px / 2, px / 2);
    paint(x, face, clear);
    const t = new THREE.CanvasTexture(c);
    t.colorSpace = clear ? THREE.NoColorSpace : THREE.SRGBColorSpace; t.anisotropy = anisotropy;
    return t;
  }
  const seen = (a, b) => [0.5 + a / (2 * HALF), 0.5 + b / (2 * HALF)];      // a place on the dial in its picture

  function geometry(P, N, U, idx) {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); g.setIndex(idx);
    return g;
  }
  /** A flat face at z with holes, looking up. uv(x, y) gives its place in the texture, lean(x, y) a normal that is not quite upright. */
  function sheet({ out, holes }, z, uv, report, lean) {
    const v = (p) => p.map(([a, b]) => new THREE.Vector2(a, b)), all = [out, ...holes].flat();
    const P = [], N = [], U = [], idx = [];
    for (const [a, b] of all) { P.push(a, b, z); N.push(...(lean ? lean(a, b) : [0, 0, 1])); U.push(...uv(a, b)); }
    let covered = 0;
    for (const t of THREE.ShapeUtils.triangulateShape(v(out), holes.map(v))) {
      const s = area(t.map((i) => all[i])); covered += Math.abs(s);
      idx.push(...(s > 0 ? t : [t[0], t[2], t[1]]));
    }
    const should = area(out) + holes.reduce((s, h) => s + area(h), 0);
    if (report && Math.abs(covered - should) > 0.004 * should) report.warnings.push(`dial: a face covers ${covered.toFixed(3)} mm2, not ${should.toFixed(3)}`);
    return geometry(P, N, U, idx);
  }
  /** The same face looking down. */
  function back(face, z) {
    const g = sheet(face, z, () => [0, 0]), i = g.index.array, n = g.attributes.normal;
    for (let k = 0; k < i.length; k += 3) [i[k + 1], i[k + 2]] = [i[k + 2], i[k + 1]];
    for (let k = 0; k < n.count; k++) n.setZ(k, -1);
    return g;
  }
  /** The upright side of a closed line, from z0 to z1, looking away from what is on its left. */
  function side(line, z0, z1, uv) {
    const P = [], N = [], U = [], idx = [];
    line.forEach((a, i) => {
      const b = line[(i + 1) % line.length], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, k = P.length / 3;
      P.push(...a, z0, ...b, z0, ...b, z1, ...a, z1);
      for (let j = 0; j < 4; j++) N.push((b[1] - a[1]) / l, (a[0] - b[0]) / l, 0);
      U.push(...uv(...a), ...uv(...b), ...uv(...b), ...uv(...a));
      idx.push(k, k + 1, k + 2, k, k + 2, k + 3);
    });
    return geometry(P, N, U, idx);
  }

  function wall(under) {
    const loop = { corner: 12, side: 20 }, foot = roundSquare(D.dialHalfX, D.dialHalfY, D.dialR, loop);
    const head = roundSquare(D.openHalfX - RING, D.openHalfY - RING, Math.max(0.2, D.openR - RING), loop), rows = [0, 0.04, 0.12, 0.25, 0.4, 0.55, 0.7, 0.85, 1];
    const top = (j) => under(head.p[j][1]) - UNDER, at = (i, j) => { const t = rows[i], a = foot.p[j], b = head.p[j]; return [a[0] + t * (b[0] - a[0]), a[1] + t * (b[1] - a[1]), D.dialZ + t * (top(j) - D.dialZ)]; };
    const g = gridGeo(rows.length, foot.p.length, (i, j, o) => at(i, j).forEach((v, k) => { o[k] = v; }), (i, j, o) => {
      // straight from above the look goes out at twice the wall's lean and meets the dial that far inside its edge
      const k = j % foot.p.length, [x, y] = foot.p[k], [u, v] = foot.n[k], high = top(k) - D.dialZ, lean = Math.atan2((head.p[k][0] - x) * u + (head.p[k][1] - y) * v, high);
      const far = rows[i] * high * Math.tan(2 * lean); [o[0], o[1]] = seen(x - u * far, y - v * far);
    }, { closedJ: true, color: (i, j, o) => { o[0] = o[1] = o[2] = 0.86 + 0.14 * Math.min(1, rows[i] / 0.12); } });
    // what stands in a mirror has the light of the thing itself: the wall is lit nearly as the dial is, not as an upright side
    const n = g.attributes.normal;
    for (let i = 0; i < n.count; i++) { const u = 0.3 * n.getX(i), v = 0.3 * n.getY(i), l = Math.hypot(u, v, 1); n.setXYZ(i, u / l, v / l, 1 / l); }
    return g;
  }
  /** The wall's paint: the dial's, with the print in it faded towards the bare ground. */
  function mirror(plate, face) {
    const m = plate.clone(), ground = { value: new THREE.Color(face.ground) };
    m.vertexColors = true; m.userData.sparkle = plate.userData.sparkle;
    m.onBeforeCompile = (shader) => {
      shader.uniforms.ground = ground;
      shader.fragmentShader = `uniform vec3 ground;\n${shader.fragmentShader}`.replace('#include <map_fragment>', `vec3 bare = diffuseColor.rgb * ground;
  #include <map_fragment>
  diffuseColor.rgb = mix( bare, diffuseColor.rgb, ${MIRROR.toFixed(3)} );`);
    };
    m.customProgramCacheKey = () => 'cape-cod-wall';
    return m;
  }

  /** A strip round closed lines: rows [in, z] from the outside up, in: how far inside the line. A bend sharper than 35 degrees stays an edge. */
  function moulding(lines, rows, uv = () => [0, 0]) {
    const P = [], N = [], U = [], idx = [], slope = rows.slice(1).map(([d, z], k) => { const a = d - rows[k][0], b = z - rows[k][1], l = Math.hypot(a, b) || 1; return [b / l, a / l]; });
    const tilt = rows.map((_, k) => { const a = slope[Math.max(0, k - 1)], b = slope[Math.min(slope.length - 1, k)], l = Math.hypot(a[0] + b[0], a[1] + b[1]) || 1; return [(a[0] + b[0]) / l, (a[1] + b[1]) / l]; });
    for (const line of lines) {
      const n = line.length, at = rows.map(([d]) => (d ? inset(line, d) : line)), out = line.map((a, i) => { const b = line[(i + 1) % n], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; return [(b[1] - a[1]) / l, (a[0] - b[0]) / l]; });
      const soft = (e, f) => { const c = e[0] * f[0] + e[1] * f[1]; if (c < 0.82) return e; const l = Math.hypot(e[0] + f[0], e[1] + f[1]); return [(e[0] + f[0]) / l, (e[1] + f[1]) / l]; };
      for (let i = 0; i < n; i++) {
        const j = (i + 1) % n, ends = [[i, soft(out[i], out[(i + n - 1) % n])], [j, soft(out[i], out[j])]], base = P.length / 3;
        rows.forEach(([, z], k) => { for (const [v, e] of ends) { P.push(...at[k][v], z); N.push(e[0] * tilt[k][0], e[1] * tilt[k][0], tilt[k][1]); U.push(...uv(...at[k][v])); } });
        for (let k = 0; k < rows.length - 1; k++) { const q = base + 2 * k; idx.push(q, q + 1, q + 3, q, q + 3, q + 2); }
      }
    }
    return geometry(P, N, U, idx);
  }
  const loops = ({ out, holes }) => [out, ...holes];

  /** The numerals that stand on the dial: { metal, white }, the shapes and their filling. */
  function standing(report) {
    // the light runs off the top of a figure from its head to its foot, as over a very low dome [R]
    const domed = ({ out }) => { const ys = out.map((p) => p[1]), lo = Math.min(...ys), hi = Math.max(...ys); return (a, b) => { const t = 0.17 * (2 * (b - lo) / (hi - lo) - 1), l = Math.hypot(t, 1); return [0, t / l, 1 / l]; }; };
    const { high, ease: e, wall, sink } = RAISED, z = D.dialZ - 0.01, zt = D.dialZ + high, lines = hours.flatMap(loops);
    const rise = [[0, z], [0, zt - e], [e * 0.13, zt - e * 0.5], [e * 0.5, zt - e * 0.13], [e, zt]];      // a quarter round
    if (!wall) return { metal: merge([moulding(lines, rise), ...inner(e).map((f) => sheet(f, zt, () => [0, 0], report, domed(f)))]) };
    return {
      metal: moulding(lines, [...rise, [wall, zt], [wall + 0.012, zt - 0.02], [wall + 0.012, zt - sink - 0.02]]),
      white: merge(inner(wall).map((f) => sheet(f, zt - sink, () => [0, 0], report))),
    };
  }

  /** The checkered field: rows of low square studs with flat tops, none under the words. Shaded on the sides to 6 and to 3 [R]. */
  function cells() {
    const { count: [nx, ny], half: [hx, hy], high, bare } = CENTRE.cells, P = [], N = [], U = [], idx = [], C = [], GAP = 0.05, TOP = 0.5, LEAST = 0.3, z = D.dialZ + 0.004;
    const quad = (a, b, c, d, shade) => {
      const u = b.map((v, i) => v - a[i]), v = d.map((w, i) => w - a[i]), n = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]], l = Math.hypot(...n), k = P.length / 3;
      for (const p of [a, b, c, d]) { P.push(...p); N.push(...n.map((w) => w / l)); U.push(...seen(0, -D.dialHalfY * 0.2)); C.push(shade, shade, shade); }
      idx.push(k, k + 1, k + 2, k, k + 2, k + 3);
    };
    for (let i = 0; i < nx; i++) for (let j = 0; j < ny; j++) {
      let x0 = -hx + 2 * hx * i / nx + GAP, x1 = -hx + 2 * hx * (i + 1) / nx - GAP, y0 = -hy + 2 * hy * j / ny + GAP, y1 = -hy + 2 * hy * (j + 1) / ny - GAP;
      for (const [a, b, c, d] of bare) {      // a cell the words' clear field cuts keeps its larger part
        if (x1 <= a || x0 >= b || y1 <= c || y0 >= d) continue;
        const left = a - x0, right = x1 - b, low = c - y0, up = y1 - d, most = Math.max(left, right, low, up);
        if (most === left) x1 = a; else if (most === right) x0 = b; else if (most === low) y1 = c; else y0 = d;
      }
      if (x1 - x0 < LEAST || y1 - y0 < LEAST) continue;
      const s = Math.min(x1 - x0, y1 - y0) * (0.5 - TOP / 2), zt = z + high * Math.min(1, s / 0.3), X = D.hubX, Y = D.hubY + CENTRE.y;
      const o = [[x0, y0], [x1, y0], [x1, y1], [x0, y1]].map(([a, b]) => [a + X, b + Y, z]), t = [[x0 + s, y0 + s], [x1 - s, y0 + s], [x1 - s, y1 - s], [x0 + s, y1 - s]].map(([a, b]) => [a + X, b + Y, zt]);
      for (let k = 0; k < 4; k++) quad(o[k], o[(k + 1) % 4], t[(k + 1) % 4], t[k], [0.8, 0.86, 1.04, 0.99][k]);
      quad(...t, 1);
    }
    const g = geometry(P, N, U, idx); g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3));
    return g;
  }

  /** The lined plate: round-bottomed cuts from side to side, everywhere but in the field in the middle, which lies a little lower. */
  function lined(rim) {
    const { pitch, wide } = LINES, [cx, cy] = CENTRE.half, P = [], N = [], U = [], idx = [], y1 = D.dialHalfY + 0.2, x1 = D.dialHalfX + 0.2, LEAN = 0.5;
    const strip = (a, b, y, h, n0, n1) => {      // from a to b, from y up by h, leaning as its two edges say
      const k = P.length / 3;
      for (const [x, v, n] of [[a, y, n0], [b, y, n0], [b, y + h, n1], [a, y + h, n1]]) { const l = Math.hypot(n, 1); P.push(x, v, D.dialZ); N.push(0, n / l, 1 / l); U.push(...seen(x, v)); }
      idx.push(k, k + 1, k + 2, k, k + 2, k + 3);
    };
    const cut = (y) => { const h = Math.sqrt(Math.max(0, (D.dialR + 0.2) ** 2 - Math.max(0, Math.abs(y) - (y1 - D.dialR - 0.2)) ** 2)); return x1 - (D.dialR + 0.2) + h; };
    for (let i = -Math.floor(y1 / pitch); i * pitch < y1; i++) {
      const y = i * pitch;
      for (const [from, h, n0, n1] of [[y, pitch - wide, 0, 0], [y + pitch - wide, wide / 2, -LEAN, 0], [y + pitch - wide / 2, wide / 2, 0, LEAN]]) {
        if (from + h > y1) continue;
        const e = cut(from + (from > 0 ? h : 0)), inside = from + h > CENTRE.y - cy && from < CENTRE.y + cy;
        if (inside) { strip(-e, -cx, from, h, n0, n1); strip(cx, e, from, h, n0, n1); } else strip(-e, e, from, h, n0, n1);
      }
    }
    return merge([geometry(P, N, U, idx), sheet({ out: rim, holes: [] }, D.dialZ - 0.05, seen), moulding([middle.slice().reverse()], [[-0.07, D.dialZ - 0.05], [0, D.dialZ + 0.004]], seen)]);
  }

  /** The plate brushed in rays from the hub, print and all: a paint whose shader shows the colours read off the pictures (rolex-sunray.js). */
  function rays(face, M, keep) {
    const m = keep(new THREE.MeshPhysicalMaterial({ metalness: 0, roughness: 1, envMapIntensity: 0.6 }));
    m.color.setRGB(0.985, 1.02, 1.06); m.userData.sparkle = { room: 'soft', strength: 0.9 };
    // Two soft light fans across the way to the lamp, at 1:20 and 7:40 on the pictures, with the dark between them; they swing round as the
    // watch turns. Fitted round the Mini's dial at 4.2 mm from the hub [R].
    const glsl = `uniform vec3 uInk; uniform vec3 uDark; uniform vec3 uPale;
    ${SENT}
    vec3 groundAt( vec2 at, vec2 ray, vec3 eye, vec3 lamp ) {
      vec2 lean = normalize( eye + lamp ).xy;
      float across = dot( lean, ray ) / max( length( lean ), 0.12 ), far = min( length( at ) / ${D.dialHalfX.toFixed(2)}, 1.0 );
      return mix( uDark, uPale, 1.0 - min( across * across, 1.0 ) ) * ( 1.0 + 0.04 * far * across );
    }
    `;
    seenPlate(m, {
      map: keep(picture(face, M.maxAniso, PX, 'plan')), sunray: true, dark: new THREE.Color(face.print).g < 0.2, half: HALF, dialZ: D.dialZ, key: `cape-cod rays ${D.dialHalfX}`,
      ground: { name: 'sunray', glsl, uniforms: { uInk: { value: sent(face.print) }, uDark: { value: new THREE.Color(SUNRAY.dark) }, uPale: { value: new THREE.Color(SUNRAY.pale) } } },
      rim: { r: 9 * D.dialHalfX, high: 0, key: 'vec3( 0.0, 0.0, 1.0 )', soft: 0.1, ground: 1, ink: 1 },      // the wall throws no shadow that shows
    });
    const seenBy = m.onBeforeCompile, LAST = 'strokes( turn, far, 0.15, 4.0, dots );';
    m.onBeforeCompile = (s, r) => { seenBy(s, r); s.fragmentShader = s.fragmentShader.replace(LAST, `${LAST} brush *= 0.35;`); };      // [R] single rays hardly show
    return m;
  }

  /** The grain of the black dial's middle, as of fine leather: a picture of leaning normals. */
  function leather(anisotropy) {
    const n = 256, h = new Float32Array(n * n), data = new Uint8Array(n * n * 4), next = rng(11), wrap = (v) => (v + n) % n;
    for (const [cells, amount] of [[34, 1], [64, 0.6], [128, 0.25]]) {
      const g = Float32Array.from({ length: cells * cells }, () => next());
      for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
        const u = x * cells / n, v = y * cells / n, i = Math.floor(u), j = Math.floor(v), s = (t) => t * t * (3 - 2 * t), a = s(u - i), b = s(v - j), c = (p, q) => g[(q % cells) * cells + (p % cells)];
        h[y * n + x] += amount * ((c(i, j) * (1 - a) + c(i + 1, j) * a) * (1 - b) + (c(i, j + 1) * (1 - a) + c(i + 1, j + 1) * a) * b);
      }
    }
    for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
      const dx = (h[y * n + wrap(x + 1)] - h[y * n + wrap(x - 1)]) * 2.2, dy = (h[wrap(y + 1) * n + x] - h[wrap(y - 1) * n + x]) * 2.2, l = Math.hypot(dx, dy, 1), k = 4 * (y * n + x);
      data[k] = 127.5 - 127.5 * dx / l; data[k + 1] = 127.5 - 127.5 * dy / l; data[k + 2] = 127.5 + 127.5 / l; data[k + 3] = 255;
    }
    const t = new THREE.DataTexture(data, n, n);
    t.wrapS = t.wrapT = THREE.RepeatWrapping; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = anisotropy; t.needsUpdate = true;
    return t;
  }

  /** The date: its disc in the window, drawn again when the day changes. */
  function date(face, anisotropy) {
    const [hx, hy] = DATE.half, w = hx + 0.1, h = hy + 0.1, c = document.createElement('canvas'), k = 128; c.width = Math.round(2 * w * k); c.height = Math.round(2 * h * k);
    const x = c.getContext('2d'), t = new THREE.CanvasTexture(c), dark = face.sheen === 'satin', css = (v) => `#${v.toString(16).padStart(6, '0')}`;
    t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = anisotropy;
    const [cx, cy] = [DATE.at[0] + D.hubX, DATE.at[1] + D.hubY], disc = sheet({ out: [[-w, -h], [w, -h], [w, h], [-w, h]].map(([a, b]) => [a + cx, b + cy]), holes: [] }, WIN_Z, (a, b) => [0.5 + (a - cx) / (2 * w), 0.5 + (b - cy) / (2 * h)]);
    let now = 0;
    return { disc, map: t, tick(d) {
      if (d.getDate() === now) return;
      now = d.getDate();
      x.setTransform(1, 0, 0, 1, 0, 0); x.fillStyle = css(dark ? 0x141415 : 0xf6f5f2); x.fillRect(0, 0, c.width, c.height);
      x.setTransform(k, 0, 0, -k, c.width / 2, c.height / 2); x.fillStyle = css(dark ? 0xf0f0ec : 0x16181b); x.beginPath();
      for (const p of dateFigures(now, DATE.figures)) { p.forEach(([a, b], i) => (i ? x.lineTo(a, b) : x.moveTo(a, b))); x.closePath(); }
      x.fill('nonzero'); t.needsUpdate = true;
    } };
  }

  function build({ M, renderer, metals, rooms, report, model, face: ofModel }) {
    most = Math.min(PX, renderer?.capabilities?.maxTextureSize || PX);
    const group = new THREE.Group(), face = chain?.face || ofModel(model), paper = face.sheen === 'opaline', map = chain?.stamped ? null : picture(face, M.maxAniso, paper ? PX : 1024), kept = map ? [map] : [];
    group.name = 'dial';
    const add = (geo, mat, name) => { const m = new THREE.Mesh(geo, mat); m.name = name; m.receiveShadow = true; group.add(m); return m; };
    const keep = (m) => { kept.push(m); return m; };
    // a silver so fine that it is nearly white paint: a little metal in it gives the soft sheen
    const painted = keep(new THREE.MeshPhysicalMaterial({ map, metalness: 0.2, roughness: 0.5, specularIntensity: 0.45 }));
    painted.color.setRGB(...PAPER); painted.userData.sparkle = { room: 'soft', strength: 1 };
    const rim = roundSquare(D.dialHalfX + 0.25, D.dialHalfY + 0.25, D.dialR + 0.25).p, holes = window ? [window.slice().reverse()] : [];
    // partly metal, or what meets a dark part of the room goes black
    const brushed = (color, { bright, metal, tint }) => { const m = keep(metals.brushed.clone()); m.color.set(color).multiplyScalar(bright); if (tint) m.color.multiply(new THREE.Color(...tint)); m.metalness = metal; return m; };
    const grain = (a, b) => [b / BRUSH_TILE, COARSE * a / BRUSH_TILE];
    if (chain?.stamped) for (const [geo, mat, name] of stamped(D, chain, WORDS, { sheet, moulding })) add(geo, keep(mat), name);
    else if (paper) add(LINES ? lined(rim) : sheet({ out: rim, holes }, D.dialZ, seen, report), painted, 'dial plate');
    else if (face.sheen === 'sunburst') add(sheet({ out: rim, holes }, D.dialZ, seen, report), rays(face, M, keep), 'dial plate');
    else {
      add(sheet({ out: rim, holes: [...holes, ...(CENTRE?.grain ? [middle.slice().reverse()] : [])] }, D.dialZ, grain, report), brushed(face.ground, SATIN), 'dial plate');
      const ink = keep(new THREE.MeshStandardMaterial({ color: face.print, alphaMap: keep(picture(face, M.maxAniso, PX, 'ink')), transparent: true, depthWrite: false, metalness: 0, roughness: 0.55 }));
      const over = D.printZ - D.dialZ + 0.006;
      // on the field in the middle the words lie as deep as it does
      add(CENTRE?.grain ? merge([sheet({ out: rim, holes: [...holes, middle.slice().reverse()] }, D.dialZ + over, seen, report), sheet({ out: middle, holes: [] }, D.dialZ - SUNK + over, seen, report)]) : sheet({ out: rim, holes }, D.dialZ + over, seen, report), ink, 'dial print');
    }
    add(merge([back({ out: rim, holes: [] }, D.dialZ - 0.3), side(rim, D.dialZ - 0.3, D.dialZ, () => [0, 0])]), metals.dark, 'dial back');
    const sides = chain?.stamped ? new THREE.MeshPhysicalMaterial({ vertexColors: true, metalness: 0.3, roughness: 0.45 }) : mirror(painted, face);
    if (chain?.stamped) { sides.color.setRGB(0.29, 0.28, 0.275); sides.userData.sparkle = { room: 'soft', strength: 1 }; }      // [R] plain gray steel: no ridge shows in it on the picture
    add(wall(glassOf(size, model).under), keep(sides), 'dial wall').receiveShadow = false;
    if (CENTRE?.grain) {      // the field in the middle: sandblasted, a little lower than the brushed plate
      const m = keep(new THREE.MeshPhysicalMaterial({ color: face.ground, metalness: 0.25, roughness: 0.62, normalMap: keep(leather(M.maxAniso)), normalScale: new THREE.Vector2(0.27, 0.27) })), z = D.dialZ - SUNK;
      m.color.multiply(new THREE.Color(1.14, 1.11, 1.08)); m.userData.sparkle = { room: 'soft', strength: 1 };
      add(merge([sheet({ out: middle, holes: [] }, z, (a, b) => [a / 3.4, b / 3.4], report), moulding([middle.slice().reverse()], [[-0.1, z], [0, D.dialZ]])]), m, 'dial middle');
    }
    if (CENTRE?.cells) { const m = keep(painted.clone()); m.vertexColors = true; add(cells(), m, 'dial cells').castShadow = true; }
    const steel = RAISED || DATE?.bevel || RIDGE ? keep(cardSteel(M, rooms, metals.trim(model), { tone: RAISED?.tone })) : null;
    if (RAISED) {
      const { metal, white } = standing(report);
      if (hours.length) add(metal, steel, 'dial numerals').castShadow = true;
      if (white) { const m = keep(M.lume.clone()); m.color.set(0xa4a5a2); m.userData.lume = { color: '#8fe6d2', strength: 0.7 }; add(white, m, 'dial numerals filling'); }
    } else if (hours.length) {
      const g = merge(fields.flatMap((f) => [sheet(f, FIELD_Z, grain, report), ...loops(f).map((p) => side(p, D.dialZ - 0.01, FIELD_Z, grain))])), m = brushed(face.fill, FIELD);
      if (FILLS) {
        const at = g.attributes.position, c = new Float32Array(at.count * 3);
        for (let i = 0; i < at.count; i++) c.fill(FILLS.foot + (FILLS.top - FILLS.foot) * Math.min(1, Math.max(0, 0.5 + at.getY(i) / (2 * D.dialHalfY))), i * 3, i * 3 + 3);
        g.setAttribute('color', new THREE.BufferAttribute(c, 3)); m.vertexColors = true;
      }
      add(g, m, 'dial numerals');
    }
    if (RIDGE) {
      const r = RIDGE.wide / 2, o = square(RIDGE.half, 0.12), m = brushed(face.ground, RIDGE_METAL);
      add(moulding([o], Array.from({ length: 9 }, (_, i) => { const a = Math.PI * i / 8; return [r - r * Math.cos(a), D.dialZ - 0.004 + RIDGE.high * Math.sin(a)]; })), m, 'dial ridge');
    }
    if (TRACK?.pearls) {
      const r = TRACK.pearl, dome = Array.from({ length: 9 }, (_, i) => { const a = Math.PI / 2 * i / 8; return [r * Math.cos(a), D.dialZ + 0.16 * Math.sin(a)]; }), pearl = keep(new THREE.MeshPhysicalMaterial({ color: 0xe4e2dd, metalness: 0, roughness: 0.3 }));
      add(merge(TRACK.pearls.map((i) => { const a = i * Math.PI / 30; return xform(lathe([dome], { segs: 40 }), { t: [D.hubX + TRACK.r * Math.sin(a), D.hubY + TRACK.r * Math.cos(a), 0] }); })), pearl, 'dial pearls');
    }
    if (chain?.inlaid) for (const [geo, mat, name] of inlaid(D, chain, cardSteel(M, rooms, metals.trim(model), { tone: 0.8, card: 0.6, rough: 0.25, floor: 0.2 }), keep)) add(geo, keep(mat), name);
    let tick;
    if (DATE) {
      const d = date(face, M.maxAniso), b = DATE.bevel || 0.05, look = keep(new THREE.MeshPhysicalMaterial({ map: keep(d.map), metalness: 0.2, roughness: 0.5, specularIntensity: 0.45 }));
      look.color.setRGB(...PAPER); look.userData.sparkle = { room: 'soft', strength: 1 };      // the plate's own paint
      add(d.disc, look, 'dial date'); tick = d.tick; tick(new Date());
      // the window's edge slopes down to the disc, and a wide one stands a little out of the plate
      const lift = DATE.bevel ? 0.05 : 0.004;
      add(moulding([window.slice().reverse()], [[0, WIN_Z], [0, D.dialZ - 0.05], [b * 0.7, D.dialZ + lift], [b * 0.9, D.dialZ + lift], [b, D.dialZ - 0.004]], () => seen(DATE.at[0] + D.hubX - DATE.half[0] - b - 0.4, DATE.at[1] + D.hubY)), paper ? painted : brushed(face.ground, SATIN), 'dial window');
    }
    return { group, tick, dispose() { for (const m of kept) m.dispose(); } };
  }
  return { build, paint, HALF, hours };
}
