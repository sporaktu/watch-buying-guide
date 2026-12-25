// The case back. The quartz sizes are closed: a wide polished ring, domed at its edge, with "Constellation" run round its top, the
// stamped globe at the crown's side and "Stainless Steel" opposite; inside it a brushed ring and the sunk, sandblasted medallion on which
// the observatory and its eight stars stand up polished. The 29 has a sapphire in a polished ring with the same word and six satin discs;
// its globe and its "Stainless Steel" are on the case itself (case.js).
//
// Everything is built facing +Z in an inner group turned half round about Y, so nothing is mirrored: there x runs to the right as seen
// from behind, 12 is up, and a height h is minus the watch's own z. Radii and places [R] from the maker's straight back pictures
// (portrait1 of 131.10.28.60.05.001 at 27.9 px/mm, 131.10.25.60.02.002 at 29.1, 131.20.29.20.02.002 at 27.3); depths [E].
import * as THREE from '../../vendor/three.module.js';
import { lathe, flatRing, planarUV, merge, rng, DEG, TAU } from '../../kit/geo.js';
import { mmCanvas, onCircle } from '../../kit/type.js';
import { STAR, strokeScript } from './letters.js';
import { FIELD, PLATES, SKY, paintGlobe } from './marks.js';
import { copyOf } from './finish.js';

const area = (p) => p.reduce((s, a, i) => { const b = p[(i + 1) % p.length]; return s + a[0] * b[1] - b[0] * a[1]; }, 0) / 2;
const ccw = (p) => (area(p) < 0 ? [...p].reverse() : p);

/** A raised plate with a sloping edge and maybe a hole: top at z1, foot at z0 set out by `slope`. */
function plate(out, z0, z1, slope, hole = null) {
  const outer = ccw(out).filter((p, i, a) => { const q = a[(i + 1) % a.length]; return Math.hypot(p[0] - q[0], p[1] - q[1]) > 1e-4; });
  const inner = hole ? ccw(hole).reverse() : null, P = [], U = [];
  const tri = (...v) => { for (const p of v) { P.push(...p); U.push(p[0], p[1]); } };
  // each ring's points moved `slope` away from the metal, along the mean of the two edges' normals
  const foot = (ring) => ring.map((p, i) => {
    const a = ring[(i + ring.length - 1) % ring.length], b = ring[(i + 1) % ring.length];
    const n = (u, v) => { const l = Math.hypot(v[0] - u[0], v[1] - u[1]) || 1; return [(v[1] - u[1]) / l, -(v[0] - u[0]) / l]; };
    const s = n(a, p), t = n(p, b), m = [s[0] + t[0], s[1] + t[1]], l = Math.hypot(...m) || 1;
    return [p[0] + m[0] / l * slope, p[1] + m[1] / l * slope];
  });
  const v2 = (r) => r.map((p) => new THREE.Vector2(...p));
  const all = inner ? [...outer, ...inner] : outer;
  for (const f of THREE.ShapeUtils.triangulateShape(v2(outer), inner ? [v2(inner)] : [])) {
    const [a, b, c] = f.map((i) => all[i]), up = (b[0] - a[0]) * (c[1] - a[1]) - (c[0] - a[0]) * (b[1] - a[1]) > 0;
    tri([...a, z1], [...(up ? b : c), z1], [...(up ? c : b), z1]);
  }
  for (const ring of inner ? [outer, inner] : [outer]) {
    const low = foot(ring);
    ring.forEach((p, i) => { const j = (i + 1) % ring.length, q = ring[j], a = low[i], b = low[j]; tri([...a, z0], [...b, z0], [...q, z1]); tri([...a, z0], [...q, z1], [...p, z1]); });
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2));
  g.computeVertexNormals();
  return g;
}

/** The part file for one size (size.js): what it exports is made from that size's measurements. */
export default (size) => {
  const { D, own } = size;
  const H = -D.backZ, SEAT = -0.25;          // the lowest point of the watch; where the ring ends inside the case
  const OPEN = own('back', 'OPEN', null);    // the 29's glass: { r, pins: { r, size } }
  const RING = own('back', 'RING', 9.15);    // [R] inner edge of the polished ring
  const SATIN = own('back', 'SATIN', [9.0, 7.5]);   // [R] the brushed ring round the medallion
  const K = own('back', 'K', 1);             // [R] the medallion against the 28's
  const WORD = own('back', 'WORD', { r: 10.05, long: 9.95 });   // [R] radius of the script's feet, length along it
  const GLOBE = own('back', 'GLOBE', { x: -11.13, y: 0.05, r: 1.245 });    // [R]
  const STEEL = own('back', 'STEEL', { r: 10.47, long: 5.62, at: 91.2 });  // [R] feet, length, degrees clockwise from 12
  const DOME = own('back', 'DOME', 2.6);     // [E] how squarely the ring's edge is rounded
  const HALF = D.backR + 0.1;

  /** The ring's section, from the case inwards and up. */
  function section() {
    const foot = 0.1, top = H - 0.035, p = [[D.backR, SEAT], [D.backR, foot]], n = 18;
    for (let i = 1; i <= n; i++) { const t = i / n, s = 1 - (1 - t) ** 1.6; p.push([D.backR - (D.backR - RING) * s, foot + (top - foot) * (1 - (1 - s) ** DOME)]); }
    return p;
  }

  /** Colour, roughness and height of the ring's engraving in one canvas: white metal, grey cuts. */
  function engraving(maxAniso, most) {
    const { c, x } = mmCanvas(Math.min(3072, most), HALF);
    x.fillStyle = '#ffffff'; x.fillRect(-HALF, -HALF, 2 * HALF, 2 * HALF);
    const bend = ([a, b]) => { const r = WORD.r + b, t = a / (WORD.r + 0.5); return [r * Math.sin(t), r * Math.cos(t)]; };
    const cut = (tone, grow) => {
      x.strokeStyle = x.fillStyle = tone;
      strokeScript(x, WORD.long, 0, 0, { pen: 0.0105 + grow, bend: (a, b) => bend([a, b]) });
      if (OPEN) return;
      paintGlobe(x, GLOBE.x, GLOBE.y, GLOBE.r);
      // "Stainless Steel" reads upward, its tops toward the middle
      x.textBaseline = 'alphabetic'; x.textAlign = 'center'; x.font = '400 100px Jost';
      const text = [...'Stainless Steel'], w = text.map((ch) => x.measureText(ch).width), k = STEEL.long / w.reduce((a, b) => a + b, 0);
      let along = -STEEL.long / 2;
      text.forEach((ch, i) => {
        const mid = along + w[i] * k / 2; along += w[i] * k;
        onCircle(x, STEEL.r, STEEL.at - mid / (STEEL.r - 0.3) / DEG, () => { x.scale(k, -k); x.fillText(ch, 0, 0); }, true);
      });
    };
    cut('#4c4d50', 0.0035); cut('#85868a', 0);     // [R] a dark line down each side of a grey floor
    const t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = maxAniso || 8;
    return t;
  }

  /** Sand-blasted steel: grey, matt, with a fine grain. */
  function blasted(from) {
    const n = 256, c = document.createElement('canvas'); c.width = c.height = n;
    const x = c.getContext('2d'), im = x.createImageData(n, n), next = rng(41);
    for (let i = 0; i < n * n; i++) { const v = 128 + (next() + next() + next() - 1.5) * 105; im.data.set([v, v, v, 255], i * 4); }
    x.putImageData(im, 0, 0);
    const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(0.3, 0.3);
    const m = new THREE.MeshPhysicalMaterial({ color: 0xa2a3a5, metalness: 0.8, roughness: 0.62, bumpMap: t, bumpScale: 0.8, map: t });
    m.color.multiplyScalar(1.7);
    m.name = 'blasted'; if (from.envMapIntensity !== undefined) m.envMapIntensity = from.envMapIntensity;
    return { m, t };
  }

  function buildBack({ M, renderer, metals, report }) {
    const group = new THREE.Group(), inner = new THREE.Group(), mine = [];
    group.name = 'back'; inner.rotation.y = Math.PI; group.add(inner);
    const S = metals.steel, keep = (x) => { mine.push(x); return x; };
    const add = (geo, mat, name) => { const m = new THREE.Mesh(geo, mat); m.name = name; m.castShadow = m.receiveShadow = true; inner.add(m); return m; };

    const edge = keep(copyOf(S.polished)), words = keep(engraving(M.maxAniso, renderer ? renderer.capabilities.maxTextureSize : 3072));
    edge.map = words; edge.roughness = 0.11;
    const top = section(), rim = top[top.length - 1];
    add(planarUV(lathe([top], { segs: 256 }), HALF), edge, 'back ring');

    if (OPEN) {
      const line = OPEN.r + 0.08, low = H - 1.35;
      add(lathe([[rim, [line, H - 0.02]], [[line, H - 0.02], [OPEN.r, H - 0.1], [OPEN.r, low]]], { segs: 224 }), S.polished, 'back lip');
      add(lathe([[[OPEN.r, low], [OPEN.r - 0.35, low]], [[OPEN.r - 0.35, low], [OPEN.r - 0.35, SEAT]]], { segs: 192 }), M.dark, 'back wall');
      // the satin discs that close the six holes: each lies in the dome's slope
      const at = (r) => { let i = 1; while (i < top.length - 1 && top[i][0] > r) i++; const [a, b] = [top[i - 1], top[i]], u = (r - a[0]) / (b[0] - a[0]); return [a[1] + (b[1] - a[1]) * u, Math.atan2(b[1] - a[1], a[0] - b[0])]; };
      const [z, tilt] = at(OPEN.pins.r), discs = [], wells = [];
      for (let i = 0; i < 6; i++) {
        const a = (30 + 60 * i) * DEG, set = (g, up) => { g.rotateX(-tilt); g.translate(0, OPEN.pins.r, z + up); g.rotateZ(-a); return g; };
        discs.push(set(flatRing(0, OPEN.pins.size, 0, { segs: 40, tile: 9 }), 0.03)); wells.push(set(flatRing(OPEN.pins.size - 0.01, OPEN.pins.size + 0.045, 0, { segs: 40 }), 0.02));
      }
      add(merge(discs), S.satin, 'back pins'); add(merge(wells), M.dark, 'back pin wells');
      const face = keep(M.crystal.clone()); face.specularIntensity = 0.06;
      const glass = add(lathe([[[OPEN.r + 0.02, H - 0.2], [OPEN.r - 0.12, H - 0.08]], [[OPEN.r - 0.12, H - 0.08], [0.2, H - 0.08], [0, H - 0.08]]], { segs: 192 }), face, 'crystal back');
      glass.castShadow = glass.receiveShadow = false; glass.renderOrder = 20;
    } else {
      const field = SATIN[1] - 0.12, low = H - 0.3, up = H - 0.13;     // [E] the medallion lies 0.3 under the brushed ring
      add(lathe([[rim, [RING - 0.02, H - 0.09]], [[RING - 0.02, H - 0.09], [SATIN[0] + 0.03, H - 0.09]], [[SATIN[0] + 0.03, H - 0.09], [SATIN[0], H]]], { segs: 224 }), S.polished, 'back groove');
      add(lathe([[[SATIN[0], H], [(SATIN[0] + SATIN[1]) / 2, H], [SATIN[1], H]]], { segs: 224 }), S.satin, 'back brushed ring');
      add(lathe([[[SATIN[1], H], [field, H - 0.12]], [[field, H - 0.12], [field, low]]], { segs: 224 }), S.polished, 'back medallion wall');
      const { m, t } = blasted(S.satin); mine.push(m, t);
      add(planarUV(flatRing(0, field + 0.02, low, { segs: 128 }), 0.5), m, 'back medallion ground');
      const fit = (p) => p.map(([a, b]) => [a * K, b * K]), raised = [];
      for (const { out, hole, island } of PLATES) {
        raised.push(plate(fit(out), low, up, 0.05, hole && fit(hole)));
        if (island) raised.push(plate(fit(island), low, up, 0.05));
      }
      for (const [x, y, r, turn] of SKY) {
        const a = turn * DEG, c = Math.cos(a) * r, s = Math.sin(a) * r;
        raised.push(plate(fit(STAR.map(([p, q]) => [x + p * c - q * s, y + p * s + q * c])), low, up, 0.045));
      }
      add(merge(raised), S.polished, 'back observatory');
      if (Math.abs(field - FIELD * K) > 0.1) report.warnings.push(`back: the medallion's field is ${field.toFixed(2)}, its picture ${(FIELD * K).toFixed(2)}`);
    }
    return { group, dispose() { for (const x of mine) x.dispose(); } };
  }
  return { buildBack };
};
