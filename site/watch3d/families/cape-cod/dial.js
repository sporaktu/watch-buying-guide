// The dial of the Cape Cod: its plate with everything printed on it, the numerals' fields of brushed metal, and the wall from its edge
// up to the crystal. The shapes are in numerals.js, the colours in faces.js, the hands in hands.js.
//
// The black is painted on the plate: the numerals' outlines, the words and the minute track. The grey field of a numeral lies on it as a
// thin plate of its own, so that it catches the light when the watch is tipped. The wall is polished and mirrors the rim of the dial: on
// the picture the outermost lines of the numerals stand in it a second time [R]. It is painted so, by taking the dial's own picture
// from as far inside the edge as a reader straight above sees in it.
//
// Every table here is the Small's; another size gives its own through size.own('dial', NAME). Places are mm from the hub, +X to 3, +Y to
// 12. [R] measured on the front picture (27.68 px a mm), [E] estimate. NOT IN DIMS, all of them.
import * as THREE from '../../vendor/three.module.js';
import { BRUSH_TILE, gridGeo, merge } from '../../kit/geo.js';
import { area, inset, numeral, roundSquare, word } from './numerals.js';

const SMALL = { x: 7.95, y: 8 };      // the half of the Small's dial, which its places are scaled by for a size that gives none
const PX = 4096;                      // the canvas, over the whole opening: 235 px a mm on the Small

export default (size) => {
  const { D } = size, own = (name, value) => size.own('dial', name, value);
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
      at: fit([[-1.702, -1.189], [-1.116, -0.679], [-0.553, -0.04], [0.033, 0.697], [0.791, 1.232], [1.369, 1.77]]) },
    { text: 'PARIS', set: 'sans', s: 0.071 * fx, y: [2.478 * fy, 2.825 * fy],
      at: fit([[-1.008, -0.654], [-0.549, -0.173], [-0.036, 0.325], [0.502, 0.564], [0.726, 1.077]]) },
    { text: 'sWIss MADE', set: 'sans', s: 0.06 * fx, y: [-7.85 * fy, -7.532 * fy],
      at: fit([[-1.557, -1.29], [-1.246, -0.86], [-0.791, -0.73], [-0.658, -0.394], [-0.322, -0.054], [0.173, 0.542], [0.621, 0.936], [1.015, 1.308], [1.42, 1.673]]) },
  ]);
  // The minute track, none on the Small. { r } sets the dashes round a circle, { x, y } on a square with these halves; long and wide are a
  // dash, heavy [long, wide] one at every fifth minute, bare the minutes that have none.
  const TRACK = own('TRACK', null);

  const FIELD_Z = D.printZ + 0.012, COARSE = 0.4;      // [E] the top of the grey fields; their grain is that much coarser than the kit's steel [R]
  const HALF = Math.max(D.openHalfX, D.openHalfY);     // what the canvas covers, from the middle of the dial
  const RING = D.ringW - 0.06;                         // the wall runs on under the grey line round the crystal by the rest
  const UNDER = 0.03;                                  // and ends this far under the crystal
  // What the dial's painted colours are multiplied by, so that the page shows it as the picture does, about (238, 237, 233): the lamps are
  // strong and a little warm, and white paint washed out in them [R]
  const PAPER = [0.688, 0.7, 0.727];
  const MIRROR = 0.33;                                 // [R] how much of the black is left in the wall's mirror
  const FIELD = { bright: 1.15, metal: 0.6 };          // [R] the grey fields: against the picture's 153 at the foot of the dial and 200 at its top

  const hours = Object.entries(NUMERALS.at).map(([h, [x, y]]) => numeral(h, NUMERALS, x + D.hubX, y + D.hubY)).flat();
  const fields = hours.map(({ out, holes }) => ({ out: inset(out, NUMERALS.line), holes: holes.map((p) => inset(p, NUMERALS.line)) }));

  /** The dashes of the minute track as outlines. */
  function dashes() {
    const { r, x, y, long, wide, heavy = [long, wide], bare = [] } = TRACK, out = [];
    for (let i = 0; i < 60; i++) {
      if (bare.includes(i)) continue;
      const a = i * Math.PI / 30, s = Math.sin(a), c = Math.cos(a), [l, w] = i % 5 ? [long, wide] : heavy;
      const m = r ?? Math.min(x / Math.max(Math.abs(s), 1e-9), y / Math.max(Math.abs(c), 1e-9));
      out.push([[-w, -l], [w, -l], [w, l], [-w, l]].map(([u, v]) => [D.hubX + s * (m + v / 2) + c * u / 2, D.hubY + c * (m + v / 2) - s * u / 2]).reverse());
    }
    return out;
  }

  /** The plate's picture on x, a canvas in mm with +Y up. */
  function paint(x, face) {
    const css = (c) => `#${c.toString(16).padStart(6, '0')}`;
    const shape = (lines) => { for (const p of lines) { p.forEach(([a, b], i) => (i ? x.lineTo(a, b) : x.moveTo(a, b))); x.closePath(); } };
    x.fillStyle = css(face.ground); x.fillRect(-HALF, -HALF, 2 * HALF, 2 * HALF);
    // the ground turns a light warm grey towards the wall, most of all at 6 [R]
    for (const [cx, cy, h, deep, dark] of [[1, 0, D.dialHalfX, 1.8, 0.1], [-1, 0, D.dialHalfX, 1.8, 0.1], [0, 1, D.dialHalfY, 1.4, 0.08], [0, -1, D.dialHalfY, 4, 0.12]]) {
      const g = x.createLinearGradient(cx * h, cy * h, cx * (h - deep), cy * (h - deep)), shade = (a) => `rgba(84,72,58,${a})`;
      g.addColorStop(0, shade(dark)); g.addColorStop(0.3, shade(dark * 0.5)); g.addColorStop(0.65, shade(dark * 0.16)); g.addColorStop(1, shade(0));
      const from = h - deep, wide = HALF - from;      // the strip alone: the whole canvas four times over takes long
      x.fillStyle = g; x.fillRect(cx > 0 ? from : -HALF, cy > 0 ? from : -HALF, cx ? wide : 2 * HALF, cy ? wide : 2 * HALF);
    }
    x.fillStyle = css(face.ink);
    x.beginPath(); for (const { out, holes } of hours) shape([out, ...holes]); x.fill('nonzero');
    for (const w of WORDS) { x.beginPath(); shape(word({ ...w, at: w.at.map((p) => p.map((a) => a + D.hubX)), y: w.y.map((b) => b + D.hubY), bar: w.bar && w.bar.map((b, i) => b + (i < 2 ? D.hubX : D.hubY)) })); x.fill('nonzero'); }
    if (TRACK) { x.beginPath(); shape(dashes()); x.fill('nonzero'); }
    x.fillStyle = css(face.fill);      // under the fields, for the mirror in the wall
    x.beginPath(); for (const { out, holes } of fields) shape([out, ...holes]); x.fill('nonzero');
  }

  function picture(face, anisotropy) {
    const c = document.createElement('canvas'); c.width = c.height = PX;
    const x = c.getContext('2d', { willReadFrequently: true });      // drawn by the processor: a card can leave so large a canvas blank
    x.setTransform(PX / (2 * HALF), 0, 0, -PX / (2 * HALF), PX / 2, PX / 2);
    paint(x, face);
    const t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = anisotropy;
    return t;
  }
  const seen = (a, b) => [0.5 + a / (2 * HALF), 0.5 + b / (2 * HALF)];      // a place on the dial in its picture

  function geometry(P, N, U, idx) {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); g.setIndex(idx);
    return g;
  }
  /** A flat face at z with holes, looking up. uv(x, y) gives its place in the texture. */
  function sheet({ out, holes }, z, uv, report) {
    const v = (p) => p.map(([a, b]) => new THREE.Vector2(a, b)), all = [out, ...holes].flat();
    const P = [], N = [], U = [], idx = [];
    for (const [a, b] of all) { P.push(a, b, z); N.push(0, 0, 1); U.push(...uv(a, b)); }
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

  function wall() {
    const loop = { corner: 12, side: 20 }, foot = roundSquare(D.dialHalfX, D.dialHalfY, D.dialR, loop);
    const head = roundSquare(D.openHalfX - RING, D.openHalfY - RING, Math.max(0.2, D.openR - RING), loop), rows = [0, 0.04, 0.12, 0.25, 0.4, 0.55, 0.7, 0.85, 1];
    const top = (j) => size.glassUnder(head.p[j][1]) - UNDER, at = (i, j) => { const t = rows[i], a = foot.p[j], b = head.p[j]; return [a[0] + t * (b[0] - a[0]), a[1] + t * (b[1] - a[1]), D.dialZ + t * (top(j) - D.dialZ)]; };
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

  function buildDial({ M, metals, report, model, face: faceOf }) {
    const group = new THREE.Group(), face = faceOf(model), map = picture(face, M.maxAniso);
    group.name = 'dial';
    const add = (geo, mat, name) => { const m = new THREE.Mesh(geo, mat); m.name = name; m.receiveShadow = true; group.add(m); return m; };
    // a silver so fine that it is nearly white paint: a little metal in it gives the soft sheen
    const plate = new THREE.MeshPhysicalMaterial({ map, metalness: 0.2, roughness: 0.5, specularIntensity: 0.45 });
    plate.color.setRGB(...PAPER); plate.userData.sparkle = { room: 'soft', strength: 1 };
    const rim = roundSquare(D.dialHalfX + 0.25, D.dialHalfY + 0.25, D.dialR + 0.25);
    add(sheet({ out: rim.p, holes: [] }, D.dialZ, seen, report), plate, 'dial plate');
    add(merge([back({ out: rim.p, holes: [] }, D.dialZ - 0.3), side(rim.p, D.dialZ - 0.3, D.dialZ, () => [0, 0])]), metals.dark, 'dial back');
    add(wall(), mirror(plate, face), 'dial wall').receiveShadow = false;
    // partly metal, or a field that meets a dark part of the room goes black
    const field = metals.brushed.clone(); field.color.set(face.fill).multiplyScalar(FIELD.bright); field.metalness = FIELD.metal;
    const grain = (a, b) => [b / BRUSH_TILE, COARSE * a / BRUSH_TILE];
    add(merge(fields.flatMap((f) => [sheet(f, FIELD_Z, grain, report), ...[f.out, ...f.holes].map((p) => side(p, D.dialZ - 0.01, FIELD_Z, grain))])), field, 'dial numerals');
    return { group };
  }
  return { buildDial, paint, HALF };      // the last two for a check that draws the picture without a browser
};
