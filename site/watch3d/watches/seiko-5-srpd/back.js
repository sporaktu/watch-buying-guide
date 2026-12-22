// The screwed case back: a polished steel ring with six key notches, the flat glass with its print, the black plastic ring that
// holds the movement, and calibre 4R36 (movement.js). Built facing +Z with 12 up, in a group turned half round about Y.
// Left out: the serial number engraved on the real cone, since it belongs to one watch.
import * as THREE from '../../vendor/three.module.js';
import { D } from './dims.js';
import { DEG, TAU, arc, lathe, merge } from '../../kit/geo.js';
import { arcLetters, mmCanvas, onCircle, letters } from '../../kit/type.js';
import { buildMovement, flat, jay, quiet } from './movement.js';
import { GLASS_WORD, SHOE } from './back-glyphs.js';

// Heights here run toward the eye: minus the watch's z.
const FOOT = -D.underZ, CREST = -D.backZ, PANE = -D.paneZ, INNER = -D.paneIn;
// NOT IN DIMS: the notches. ref/ww/ww-21.jpg and work/back-zoom.png: 2.2 wide against the 25.8 of the glass, cut from the cone's foot to
// three quarters of its height; one lies 30 degrees to each side of the print's SEIKO, the rest every 60.
const NOTCH = { half: 4.2 * DEG, wall: 14.74, floor: FOOT + 0.14, first: 0 };
const RIM = { feet: 11.42, cap: 0.76 };      // the print round the edge: the letters' feet and height, from the unrolled ww-21.jpg

/** The cone's surface: radius at a height, a hair fuller than straight so it mirrors a sweep of the room and not one tone. */
const TOP = CREST - 0.13, OUT = D.backCrestR + 0.12;
const cone = z => { const t = (z - FOOT) / (TOP - FOOT); return D.backR + (OUT - D.backR) * t + 0.05 * Math.sin(Math.PI * Math.max(0, t)); };
const heights = (a, b, n) => Array.from({ length: n + 1 }, (_, i) => { const z = a + (b - a) * i / n; return [cone(z), z]; });

function steelRing() {
  const parts = [], N = D.notches, step = TAU / N, over = NOTCH.half;
  let zw = FOOT; while (cone(zw) > NOTCH.wall) zw += 0.002;                 // where the notch's back wall leaves the cone
  const e = 0.06, turn = (phi0, phiLen, runs, segs) => parts.push(lathe(runs, { segs, phi0, phiLen }));
  // everything above the notches goes all the way round: cone, crest with a slight crown, the slope down to the glass
  const crest = Array.from({ length: 9 }, (_, i) => { const t = i / 8, r = D.backCrestR - 0.02 + (13.42 - D.backCrestR) * t; return [r, CREST - 0.035 * (2 * t - 1) ** 2]; });
  parts.push(lathe([[...heights(zw + e, TOP, 8), [OUT - 0.05, CREST - 0.07], ...crest, [13.36, CREST - 0.07], [13.02, PANE + 0.005], [12.965, PANE - 0.06], [12.95, INNER - 0.25]]], { segs: 288 }));
  for (let i = 0; i < N; i++) {
    const at = NOTCH.first + i * step;
    turn(at + over + e / 15, step - 2 * over - 2 * e / 15, [heights(FOOT - 0.05, zw + e + 0.001, 8)], 40);
    const zf = NOTCH.floor, rf = cone(zf);
    turn(at - over - e / 15, 2 * over + 2 * e / 15, [[...heights(FOOT - 0.05, zf - e, 3), [rf - 0.02, zf - 0.015], [rf - e, zf]], [[rf - e, zf], [NOTCH.wall + 0.04, zf]], [[NOTCH.wall + 0.04, zf], [NOTCH.wall + 0.01, zf + 0.02], [NOTCH.wall, zf + 0.06], [NOTCH.wall, zw - e * .6], [NOTCH.wall - 0.02, zw - 0.01], [cone(zw + e), zw + e + 0.001]]], 10);
    for (const s of [-1, 1]) { // the two cheeks, and the eased edge where each meets the cone
      const a = at + s * over, t = [-Math.sin(a), Math.cos(a)], P = [], NN = [], xy = (r, z, d = 0) => [r * Math.cos(a) + t[0] * d, r * Math.sin(a) + t[1] * d, z];
      const add = (q, n) => { P.push(...q); NN.push(...n); }, into = [-s * t[0], -s * t[1], 0], tri = (l, n) => { const o = s > 0 ? l : [l[0], l[2], l[1]], m = s > 0 ? n : [n[0], n[2], n[1]]; o.forEach((q, k) => add(q, m[k])); };
      const H = heights(zf, zw, 8), lean = [Math.cos(a) * .77, Math.sin(a) * .77, .64];
      for (let k = 0; k < 8; k++) {
        const [r0, z0] = H[k], [r1, z1] = H[k + 1], A = xy(r0 - e, z0 - .0), B = xy(r1 - e, z1), C = xy(NOTCH.wall - .02, z1), Dd = xy(NOTCH.wall - .02, z0);
        tri([A, Dd, B], [into, into, into]); tri([Dd, C, B], [into, into, into]);
        const E = xy(r0, z0 + .01, s * e), G = xy(r1, z1 + .01, s * e); tri([A, B, E], [into, into, lean]); tri([B, G, E], [into, lean, lean]);
      }
      const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(NN, 3)); g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(P.length / 3 * 2), 2));
      parts.push(g);
    }
  }
  return merge(parts.map(g => (g.index ? g.toNonIndexed() : g)));
}

/** The glass's print: the small lines on a clear film; SEIKO and the horseshoe are outlines. Everything reads from outside, feet to the middle. */
function rimPrint(ink, size) {
  const half = 12.6, { c, x } = mmCanvas(size, half), r = RIM.feet + RIM.cap / 2; x.fillStyle = ink; x.strokeStyle = ink;
  const line = (s, deg, span, o = {}) => arcLetters(x, s, r, deg, RIM.cap, { weight: 500, fit: span * DEG * r, ...o });
  line('WATER RESISTANT', 75.6, 55.5); line('BAR', 122.6, 11.4); arcLetters(x, '10', RIM.feet + .47, 111.4, .94, { weight: 400, fit: 6.6 * DEG * r });
  line('STAINLESS STEEL', 163.6, 55.5); line('4R36-07G0', 212.6, 32.5); line('MOVEMENT', 276.3, 33.5); jay(x, r, 296.9, RIM.cap, .14); line('APAN', 306.7, 15.3);
  onCircle(x, r - .03, 239.8, () => { x.lineWidth = .09; x.strokeRect(-.84, -.52, 1.68, 1.04); letters(x, 'A0', .66, { weight: 500, fit: 1.2 }); });
  return { c, half };
}

export async function buildBack({ M, F, renderer = null, frozen = false, report = null }) {
  const most = renderer?.capabilities?.maxTextureSize ?? 4096;      // the kit lowers it on phones
  const group = new THREE.Group(), back = new THREE.Group(); back.rotation.y = Math.PI; group.add(back);
  const own = [], add = (g, mat, name) => { const m = new THREE.Mesh(g, mat); m.name = name; back.add(m); return m; };
  add(steelRing(), M.polished, 'case back ring');

  // ---- the black plastic ring round the movement, stepped, with its small clips
  const black = new THREE.MeshStandardMaterial({ color: 0x0e0f11, metalness: 0, roughness: .62 }); own.push(black);
  const holder = [lathe([[[15.55, -3.3], [15.55, 2.02]], [[15.55, 2.02], [14.72, 2.02]], [[14.72, 2.02], [14.66, 1.96], [14.66, 1.16]], [[14.66, 1.16], [13.84, 1.16], [13.78, 1.1], [13.78, -3.3]]], { segs: 144 })];
  for (const [deg, wide] of [[8, 9], [47, 6], [79, 9], [118, 6], [151, 10], [196, 6], [228, 8], [262, 6], [297, 9], [333, 6]]) {
    const a = (deg - wide / 2) * DEG, l = wide * DEG; holder.push(lathe([[[14.7, 1.1], [14.7, 1.62]], [[14.7, 1.62], [14.02, 1.62], [13.96, 1.56], [13.96, 1.1]]], { segs: 8, phi0: a, phiLen: l }));
    for (const s of [a, a + l]) { const g = new THREE.PlaneGeometry(.74, .52); g.rotateX(Math.PI / 2); if (s === a + l) g.rotateX(Math.PI); g.translate(14.33, 0, 1.36); g.rotateZ(s); holder.push(g); }
  }
  add(merge(holder.map(g => (g.index ? g.toNonIndexed() : g))), black, 'movement ring');

  // ---- the movement
  const movement = buildMovement({ M, F, renderer, frozen }); back.add(movement.group);

  // ---- the glass, its dark seal, and the print on its inner side
  add(lathe([[[12.98, PANE - .02], [12.9, PANE - .012], [12.82, PANE - .03]], [[12.86, PANE - .03], [12.86, INNER - .1]]], { segs: 160 }), M.gasket, 'back gasket');
  const pane = (from, z, strength, name) => { const m = quiet(from.clone(), 1, 40); m.specularIntensity = strength;      // the room's reflection stays, a lamp's image is held down
     own.push(m); const g = new THREE.CircleGeometry(D.paneR, 96); g.translate(0, 0, z); const p = add(g, m, name); p.renderOrder = 20; };
  pane(M.crystal, PANE - .015, .05, 'back crystal'); pane(M.crystalInner, INNER, .03, 'back crystal inside');
  const ink = new THREE.MeshStandardMaterial({ color: 0x1b1c1f, metalness: 0, roughness: .55 }); own.push(ink);
  const outlines = [];
  for (const [deg, wide, parts] of GLASS_WORD.letters) for (const { loop, hole } of parts) { const g = flat(loop, INNER - .03, hole ? [hole] : []); g.translate(-wide / 2, GLASS_WORD.base, 0); g.rotateZ(-deg * DEG); outlines.push(g); }
  for (const { loop } of SHOE) { const g = flat(loop, INNER - .03); g.translate(0, RIM.feet, 0); g.rotateZ(-252.5 * DEG); outlines.push(g); }
  add(merge(outlines), ink, 'back print word');
  const film = (canvas, half, z, name, opacity, order) => {
    const map = new THREE.CanvasTexture(canvas); map.colorSpace = THREE.SRGBColorSpace; map.anisotropy = M.maxAniso ?? 8;
    const m = new THREE.MeshStandardMaterial({ map, transparent: true, depthWrite: false, roughness: .55, opacity }); own.push(m, map); const p = add(new THREE.PlaneGeometry(2 * half, 2 * half), m, name); p.position.z = z; p.renderOrder = order; return p;
  };
  const text = rimPrint('#1b1c1f', Math.min(3072, most)); film(text.c, text.half, INNER - .03, 'back print', 1, 8);

  // the print's faint shadow on what lies below it
  { const size = Math.min(1024, most), { c, x, k } = mmCanvas(size, text.half), far = size * 4;       // only the blurred shadow falls on the canvas, what casts it is off to the side
    x.shadowColor = '#1b1c1f'; x.shadowBlur = .12 * k; x.shadowOffsetX = far; x.fillStyle = '#000'; x.setTransform(1, 0, 0, 1, -far, 0); x.drawImage(text.c, 0, 0, size, size); x.setTransform(k, 0, 0, -k, size / 2 - far, size / 2);
    for (const [deg, wide, parts] of GLASS_WORD.letters) onCircle(x, GLASS_WORD.base, deg, () => { for (const { loop, hole } of parts) { x.beginPath(); for (const l of hole ? [loop, hole] : [loop]) { l.forEach((p, i) => (i ? x.lineTo(p[0] - wide / 2, p[1]) : x.moveTo(p[0] - wide / 2, p[1]))); x.closePath(); } x.fill('evenodd'); } });
    const s = film(c, text.half, 2.1, 'back print shadow', .2, 7); s.position.x = .1; s.position.y = -.14; }

  // ---- what the part checks of itself
  let triangles = 0, calls = 0; const warn = t => report?.warnings?.push(`back: ${t}`);
  back.traverse(o => { const p = o.geometry?.attributes.position; if (!p) return; calls++; triangles += (o.geometry.index ? o.geometry.index.count : p.count) / 3;
    const u = o.geometry.attributes; if (!u.normal || (!u.uv && o.name !== 'hairspring')) warn(`${o.name} lacks normals or uv`); for (let i = 0; i < p.array.length; i++) if (!Number.isFinite(p.array[i])) { warn(`${o.name} has a broken point`); break; } });
  let far = 0; movement.group.getObjectByName('rotor').traverse(o => { const p = o.geometry?.attributes.position; if (p && o.name.startsWith('rotor ')) for (let i = 0; i < p.count; i++) far = Math.max(far, Math.hypot(p.getX(i), p.getY(i))); });
  if (far > 13.7) warn('the rotor touches the movement ring');
  if (triangles > 260000 || calls > 60) warn(`${Math.round(triangles)} triangles in ${calls} calls, over 260000 / 60`);
  if (report) report.back = { triangles: Math.round(triangles), calls };
  movement.tick(new Date(), 0, null);
  return { group, tick: movement.tick, dispose() { movement.dispose(); back.traverse(o => o.geometry?.dispose()); for (const m of own) m.dispose(); } };
}
