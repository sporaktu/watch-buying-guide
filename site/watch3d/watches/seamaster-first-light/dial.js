// The dial of the Seamaster Diver 300M Chronograph "007 First Light": polished black ceramic with laser-engraved waves, the
// two sunk subdials (small seconds at 9 o'clock; at 3 o'clock the 60-minute and 12-hour counter in a PVD bronze gold ring),
// the date at 6 in a bevelled window, the applied rhodium markers filled with white lume, the white print with the red
// Seamaster, [ZrO2] in grey, the minute track in fifths, and the dark wall up to the crystal.
// Units: the head's (dims.js); the dial faces +Z, 12 o'clock is +Y. Heights are before RAISE: index.js lifts the dial.
// The lettering is script.js's, traced on the three-hand dial that carries the same words, moved to this dial's places.
import * as THREE from '../../vendor/three.module.js';
import { DEG, BRUSH_TILE, lathe } from '../../kit/geo.js';
import { digits, letters, onCircle } from '../../kit/type.js';
import { D, DIAL, PLAN } from './dims.js';
import { COL } from './finish.js';
import { seamaster, omega, smallPrint, moved, paint, raised, heap, plate, oval, bend, lumeSkin, LUME_TILE } from './script.js';

const HALF = 15.6;                  // half-extent of the dial's canvases, mm
const SIZE = 4096, NORMAL = 2048;
const HIGH = { word: 0.035, small: 0.025, script: 0.055, tick: 0.022 };    // [E] how far the print stands off the dial
// [R] fitted to 5000 points of portrait 1: rows 1.20 real apart, one wave 13.5 long, 0.60 either way, a crest on the 12 to 6
// line; each groove 0.33 wide
const WAVE = { pitch: 1.2017 / PLAN, length: 13.5 / PLAN, amp: 0.603 / PLAN, amp2: 0.019 / PLAN, phase: 0.0865, half: 0.135, edge: 14.15 };
const AZURE = 0.115;                // [R] the subdials' concentric grooves, mm apart (crop of the 9 o'clock subdial, 70 px/mm)
const WALL = 0x0b0b0c;
const css = c => '#' + c.toString(16).padStart(6, '0');
const polar = (r, minute) => { const a = minute * 6 * DEG; return [r * Math.sin(a), r * Math.cos(a)]; };
const L = { x: -DIAL.sub.x, R: DIAL.sub.R }, Rt = { x: DIAL.sub.x, R: DIAL.counter.outer };    // the two subdials

/** The minute track as strokes: a tick at each minute, a longer, broader one at each five, four dots between [R]. */
function track() {
  const { r0, r1, five0, one, five } = DIAL.track, out = [];
  for (let k = 0; k < 300; k++) {
    const m = k / 5;
    if (k % 25 === 0) out.push({ line: [polar(five0, m), polar(r1, m)], w: five, butt: true });
    else if (k % 5 === 0) out.push({ line: [polar(r0, m), polar(r1, m)], w: one, butt: true });
    else { const [x, y] = polar(r1 - 0.12, m); out.push({ line: [[x, y], [x * 1.0004, y * 1.0004]], w: 0.085 }); }
  }
  return out;
}

/** The applied markers: [frame's outline, lume's outline] of each. */
function markers() {
  const { frame, pair, stub, six, plot } = DIAL, out = [];
  const box = (wide, long, r) => bend([[-wide / 2, -long / 2], [wide / 2, -long / 2], [wide / 2, long / 2], [-wide / 2, long / 2]], { closed: true, r, steps: 3 });
  const put = (loop, x, y, deg) => { const c = Math.cos(deg * DEG), s = Math.sin(deg * DEG); return loop.map(([a, b]) => [(a + x) * c + (b + y) * s, (b + y) * c - (a + x) * s]); };
  const block = ({ wide, long, r }, x, deg) => out.push([put(box(wide, long, 0.06), x, r, deg), put(box(wide - 2 * frame, long - 2 * frame, 0.1), x, r, deg)]);
  for (const x of [-pair.x, pair.x]) block(pair, x, 0);
  for (const deg of [90, 270]) block(stub, 0, deg);
  block(six, 0, 180);
  for (const h of plot.at) { const [x, y] = polar(plot.r, h * 5); out.push([oval(x, y, plot.frameR, plot.frameR, 0, 360, 72), oval(x, y, plot.R, plot.R, 0, 360, 72)]); }
  return out;
}

const date = DIAL.date;
/** What a groove stops short of, both sides alike: [half its width, its foot, its top]. The bars, the date and the lettering. */
const STOPS = (() => {
  const mm = (half, y0, y1) => [half / PLAN, y0 / PLAN, y1 / PLAN], bar = ({ wide, long, r, x = 0 }, s) => [x + wide / 2, s * r - long / 2, s * r + long / 2];
  const { y, size } = DIAL.lines, line = (half, i, cap) => [half * size, y[i] - cap / 2, y[i] + cap / 2];
  return [bar(DIAL.pair, 1), bar(DIAL.six, -1), [date.w / 2 + date.frame, date.y - date.h / 2 - date.frame, date.y + date.h / 2 + date.frame],
    mm(0.95, 7.5, 9.2), mm(3.27, 5.95, 7.27), mm(3.68, 4.36, 5.58), mm(3.42, 3.35, 3.9),            // the Omega, OMEGA, Seamaster, PROFESSIONAL
    [1.5, DIAL.zro2.y - 0.45, DIAL.zro2.y + 0.45], line(2.05, 0, 0.5), line(4.25, 1, 0.5), line(3.2, 2, 0.62)];
})();
/** Where a point lies across the rows: 0 in the middle of a groove, up to half a row either way; and that groove's number. */
function row(x, y) {
  const a = 2 * Math.PI * x / WAVE.length, v = (y - WAVE.amp * Math.cos(a) - WAVE.amp2 * Math.cos(2 * a)) / WAVE.pitch - WAVE.phase, n = Math.round(v);
  return { f: v - n, n };
}
const crest = (x, n) => { const a = 2 * Math.PI * x / WAVE.length; return (n + WAVE.phase) * WAVE.pitch + WAVE.amp * Math.cos(a) + WAVE.amp2 * Math.cos(2 * a); };
const GAP = 0.13;
/** How deep the dial is cut at a point: 0 on the polished face, 1 in the floor of a groove. */
function groove(x, y) {
  if (Math.hypot(x, y) > WAVE.edge || Math.hypot(x - L.x, y) < L.R + 0.05 || Math.hypot(x - Rt.x, y) < Rt.R + 0.05) return 0;
  const { f, n } = row(x, y), d = Math.abs(f);
  if (d > WAVE.half) return 0;
  for (const [half, y0, y1] of STOPS) if (Math.abs(x) < half + GAP) { const at = crest(half + GAP, n); if (at > y0 - GAP && at < y1 + GAP) return 0; }
  for (const h of DIAL.plot.at) { const [px, py] = polar(DIAL.plot.r, h * 5); if (Math.hypot(x - px, y - py) < DIAL.plot.frameR + GAP) return 0; }
  const s = DIAL.stub; if (Math.abs(Math.abs(x) - s.r) < s.long / 2 + GAP && Math.abs(y) < s.wide / 2 + GAP) return 0;
  return Math.min(1, (WAVE.half - d) / 0.035);
}
/** The subdials' concentric grooves: 0..1 about either centre, within their inner disc. */
function azure(x, y) {
  for (const [cx, r1] of [[L.x, DIAL.seconds.inner], [Rt.x, DIAL.counter.inner]]) {
    const r = Math.hypot(x - cx, y);
    if (r < r1 - 0.05) return 0.5 + 0.5 * Math.cos(2 * Math.PI * r / AZURE);
  }
  return null;
}

/** The disc's colour: the black, the engraved grooves matt and a little lighter, the subdials, the bronze ring, and the print. */
function paintDisc(size, white, red) {
  const c = document.createElement('canvas');
  c.width = c.height = size;
  const x = c.getContext('2d', { willReadFrequently: true }), k = size / (2 * HALF);
  // the ground at half the size, enlarged: the rows are broad enough, and it halves the time
  const n = size / 2, g = document.createElement('canvas'); g.width = g.height = n;
  const gx = g.getContext('2d'), img = gx.createImageData(n, n), d = img.data, kn = n / (2 * HALF), base = [11, 12, 13];
  for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) {
    const px = (i + 0.5) / kn - HALF, py = HALF - (j + 0.5) / kn, o = (j * n + i) * 4;
    let v = base;
    const g1 = groove(px, py);
    if (g1 > 0) v = g1 < 1 ? [92, 93, 97] : [44, 45, 48];     // the cut's edge catches the light
    else {
      const a = azure(px, py);
      if (a !== null) { const q = 14 + 16 * a; v = [q, q, q + 1]; }
    }
    d[o] = v[0]; d[o + 1] = v[1]; d[o + 2] = v[2]; d[o + 3] = 255;
  }
  gx.putImageData(img, 0, 0);
  x.imageSmoothingEnabled = true; x.drawImage(g, 0, 0, size, size);
  x.setTransform(k, 0, 0, -k, size / 2, size / 2);
  x.fillStyle = x.strokeStyle = css(COL.print); paint(x, white, 0.012);
  x.fillStyle = x.strokeStyle = css(COL.red); paint(x, red, 0.02);
  subPrint(x);
  zro2(x);
  return { c, x, k };
}

/** [ZrO2] in grey: brackets, Z r O, and a small 2 [R]. */
function zro2(x) {
  const { y, cap } = DIAL.zro2;
  x.save(); x.translate(0, y); x.fillStyle = css(COL.grey);
  const w = letters(x, 'ZrO', cap, { weight: 400, tracking: 0.06 });
  x.save(); x.translate(w / 2 + 0.2, -cap * 0.32); letters(x, '2', cap * 0.6, { weight: 400 }); x.restore();
  x.lineWidth = 0.05; x.strokeStyle = css(COL.grey);
  for (const s of [-1, 1]) {
    const bx = s < 0 ? -w / 2 - 0.35 : w / 2 + 0.55;
    x.beginPath(); x.moveTo(bx + s * -0.15, cap * 0.7); x.lineTo(bx, cap * 0.7); x.lineTo(bx, -cap * 0.7); x.lineTo(bx + s * -0.15, -cap * 0.7); x.stroke();
  }
  x.restore();
}

/** A subdial's scale about its own centre [R], portrait 1: a dot under each numeral, a long bar at the odd fives, a short
 *  stroke at each other minute, and six numerals with their tops outward. */
function subScale(x, numerals) {
  const s = DIAL.scale;
  x.lineCap = 'butt';
  for (let m = 0; m < 60; m++) {
    const a = m * 6 * DEG, sn = Math.sin(a), cs = Math.cos(a), bar = m % 10 === 5;
    if (m % 10 === 0) { x.beginPath(); x.arc(sn * s.dotR, cs * s.dotR, s.dot, 0, 2 * Math.PI); x.fill(); continue; }
    const [r0, r1] = bar ? s.bar : s.tick;
    x.lineWidth = bar ? 0.085 : 0.075; x.beginPath(); x.moveTo(sn * r0, cs * r0); x.lineTo(sn * r1, cs * r1); x.stroke();
  }
  numerals.forEach((n, i) => onCircle(x, s.numeral, i * 60, () => { x.lineWidth = 0.075; digits(x, String(n), 0.63, { weight: 0.115, gap: 0.21 }); }));
}
/** The small seconds' white scale at 9 o'clock. */
function subPrint(x) {
  x.save(); x.translate(L.x, 0); x.fillStyle = x.strokeStyle = css(COL.print);
  subScale(x, [60, 10, 20, 30, 40, 50]);
  x.restore();
}

/** A subdial's marking ring: the side of a shallow bowl, level at its inner edge and curving up to the dial at its outer. */
function bowl(cx, r0, r1, lift = 0) {
  const g = new THREE.RingGeometry(r0, r1, 128, 9), p = g.attributes.position, n = g.attributes.normal, deep = D.dialZ - 0.02 - D.subZ, wide = r1 - r0, curve = 1.6;
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), y = p.getY(i), r = Math.hypot(x, y), t = Math.min(1, Math.max(0, (r - r0) / wide));
    const s = curve * deep / wide * Math.pow(t, curve - 1), l = Math.hypot(s, 1);
    p.setZ(i, D.subZ + deep * Math.pow(t, curve) + lift); n.setXYZ(i, -s * x / r / l, -s * y / r / l, 1 / l);
  }
  return g.translate(cx, 0, 0);
}

/** The relief as a normal map: the waves' rows and the subdials' grooves. */
function relief(size) {
  const k = size / (2 * HALF), H = new Float32Array(size * size);
  for (let j = 0; j < size; j++) for (let i = 0; i < size; i++) {
    const px = (i + 0.5) / k - HALF, py = HALF - (j + 0.5) / k;
    let h = 0;
    const a = azure(px, py);
    if (a !== null) h = a * 0.35; else h = -1.6 * groove(px, py);
    H[j * size + i] = h;
  }
  const d = new Uint8Array(size * size * 4), at = (i, j) => H[Math.min(size - 1, Math.max(0, j)) * size + Math.min(size - 1, Math.max(0, i))];
  for (let j = 0; j < size; j++) for (let i = 0; i < size; i++) {
    const dx = (at(i + 1, j) - at(i - 1, j)) * 0.5, dy = -(at(i, j + 1) - at(i, j - 1)) * 0.5, l = Math.hypot(dx, dy, 1), o = (j * size + i) * 4;
    d[o] = 127.5 - 127.5 * dx / l; d[o + 1] = 127.5 - 127.5 * dy / l; d[o + 2] = 127.5 + 127.5 / l; d[o + 3] = 255;
  }
  const t = new THREE.DataTexture(d, size, size, THREE.RGBAFormat);
  t.flipY = true;            // rows were written from the top, as the colour canvas's
  t.generateMipmaps = true; t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter; t.needsUpdate = true;
  return t;
}

/** The date disc's window: black, white numerals (the front picture), drawn again when the day changes. */
function dateWindow(M) {
  const c = document.createElement('canvas'); c.width = 256; c.height = 320;
  const x = c.getContext('2d'), w = date.w + 0.3, h = date.h + 0.3, k = 256 / w;
  const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = M.maxAniso;
  let shown = -1;
  const draw = (day) => {
    if (day === shown) return; shown = day;
    x.setTransform(1, 0, 0, 1, 0, 0); x.fillStyle = '#0d0d0e'; x.fillRect(0, 0, 256, 320);
    x.setTransform(k * (day > 9 ? 0.54 : 0.94), 0, 0, -320 / h, 128, 160); x.fillStyle = css(COL.print);
    letters(x, String(day), 2.08, { weight: day > 9 ? 500 : 400 });      // 2.18 real tall [R]; two figures are drawn in to fit the window [E]
    tex.needsUpdate = true;
  };
  const geo = new THREE.PlaneGeometry(w, h);
  const mesh = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ map: tex, roughness: 0.5, metalness: 0 }));
  mesh.name = 'date disc'; mesh.position.set(0, date.y, D.dialZ - 0.32); mesh.receiveShadow = true;
  return { mesh, draw };
}

export async function buildDial({ M, F, renderer, report }) {
  const group = new THREE.Group();
  group.name = 'dial';
  const t0 = performance.now();
  const add = (g, m, name, cast = false, into = group) => { const o = new THREE.Mesh(g, m); o.name = name; o.castShadow = cast; o.receiveShadow = true; into.add(o); return o; };
  const planarUV = (g) => { const p = g.attributes.position, uv = g.attributes.uv; for (let i = 0; i < p.count; i++) uv.setXY(i, 0.5 + p.getX(i) / (2 * HALF), 0.5 + p.getY(i) / (2 * HALF)); return g; };

  const blocks = markers(), ticks = track();
  const up = DIAL.upper, word = moved(omega(), 0, up), small = smallPrint({ upper: up, lines: DIAL.lines, swissR: DIAL.swissR }), red = moved(seamaster(), 0, up);
  const size = Math.min(SIZE, renderer.capabilities.maxTextureSize);
  const { c, x, k } = paintDisc(size, [...word, ...small, ...ticks], red);
  const probe = x.getImageData(Math.round(c.width / 2 - 1.9 * k), Math.round(c.width / 2 - (5.92 + up) * k), 1, 1).data;   // the O of OMEGA
  const map = new THREE.CanvasTexture(c);
  map.colorSpace = THREE.SRGBColorSpace; map.anisotropy = M.maxAniso;
  const normalMap = relief(Math.min(NORMAL, renderer.capabilities.maxTextureSize));
  normalMap.anisotropy = M.maxAniso;
  const paintMs = performance.now() - t0;

  // the disc: polished black ceramic, the colour and the relief painted on, with holes for the subdials and the date
  const skin = F.dial.clone(); skin.name = 'dial disc'; skin.color.set(0xffffff); skin.map = map; skin.normalMap = normalMap; skin.normalScale.setScalar(0.9);
  const shape = new THREE.Shape(); shape.absarc(0, 0, D.dialR + 0.05, 0, 2 * Math.PI, false);
  for (const s of [L, Rt]) { const h = new THREE.Path(); h.absarc(s.x, 0, s.R, 0, 2 * Math.PI, true); shape.holes.push(h); }
  const win = new THREE.Path(); 
  const fw = date.w / 2 + date.frame, fh = date.h / 2 + date.frame;
  win.moveTo(-fw, date.y - fh); win.lineTo(-fw, date.y + fh); win.lineTo(fw, date.y + fh); win.lineTo(fw, date.y - fh); win.closePath();
  shape.holes.push(win);
  add(planarUV(new THREE.ShapeGeometry(shape, 96)).translate(0, 0, D.dialZ), skin, 'dial disc');

  // the subdials: sunk floors with the same painted canvas, each inside a curved ring that carries its scale: black at 9 o'clock, bronze at 3
  const floor = skin.clone(); floor.name = 'dial subdials'; floor.normalScale.setScalar(0.5);
  add(planarUV(new THREE.CircleGeometry(DIAL.seconds.inner + 0.02, 128).translate(L.x, 0, D.subZ)), floor, 'dial subdial 9');
  const satin = skin.clone(); satin.name = 'dial seconds ring'; satin.roughness = 0.55; satin.normalMap = null;
  if (satin.clearcoat !== undefined) satin.clearcoat = 0;
  add(planarUV(bowl(L.x, DIAL.seconds.inner, L.R)), satin, 'dial seconds ring');
  add(planarUV(new THREE.CircleGeometry(DIAL.counter.inner + 0.02, 128).translate(Rt.x, 0, D.subZ)), floor, 'dial subdial 3');
  const bronze = F.bronze.clone(); bronze.name = 'dial bronze ring';
  const ring = planarUV(bowl(Rt.x, DIAL.counter.inner, Rt.R, 0.015));
  add(ring, bronze, 'dial bronze ring');
  // the counter's black print, its own see-through layer on the bronze: an alpha map, white where the print is
  const pc = document.createElement('canvas'); pc.width = pc.height = 1024;
  const px = pc.getContext('2d'), pk = 1024 / (2 * Rt.R + 0.4);
  px.fillStyle = '#000'; px.fillRect(0, 0, 1024, 1024); px.setTransform(pk, 0, 0, -pk, 512, 512);
  counterPrint(px);
  const alpha = new THREE.CanvasTexture(pc); alpha.anisotropy = M.maxAniso;
  const inkOn = new THREE.MeshStandardMaterial({ color: 0x141414, roughness: 0.6, transparent: true, alphaMap: alpha, depthWrite: false });
  inkOn.name = 'dial bronze print';
  const inkGeo = bowl(0, DIAL.counter.inner, Rt.R, 0.024), ip = inkGeo.attributes.position, iu = inkGeo.attributes.uv;
  for (let i = 0; i < ip.count; i++) iu.setXY(i, 0.5 + ip.getX(i) / (2 * Rt.R + 0.4), 0.5 + ip.getY(i) / (2 * Rt.R + 0.4));
  add(inkGeo.translate(Rt.x, 0, 0), inkOn, 'dial bronze print');
  const wallMat = new THREE.MeshPhysicalMaterial({ color: WALL, metalness: 0, roughness: 0.35, clearcoat: 0.5 });
  wallMat.name = 'dial subdial walls';
  for (const s of [L, Rt]) add(lathe([[[s.R, D.dialZ + 0.005], [s.R, D.dialZ - 0.06]]], { segs: 128 }).translate(s.x, 0, 0), wallMat, 'dial subdial wall');

  // the dial's wall round the edge, as dark as the dial
  const wall = new THREE.MeshPhysicalMaterial({ color: WALL, metalness: 0, roughness: 0.5, specularIntensity: 0.4 });
  wall.name = 'dial wall';
  add(lathe([[[D.glassR + 0.05, D.rehautZ], [D.rehautR, D.rehautZ]], [[D.rehautR, D.rehautZ], [D.dialR - 0.04, D.dialZ - 0.05]]], { segs: 180 }), wall, 'dial wall');

  // applied markers: rhodium frames, white lume
  const frames = heap(), lume = heap();
  for (const [outer, inner] of blocks) {
    plate(frames, outer, [inner.map(q => [q[0], q[1], 'well'])], D.dialZ - 0.05, D.markerTop, { bevel: 0.05, well: D.lumeTop - 0.06 });
    plate(lume, inner, [], D.lumeTop - 0.05, D.lumeTop, { bevel: 0.03 });
  }
  add(frames.build((a, b, z) => [(b + z / 2) / BRUSH_TILE, (a + z) / BRUSH_TILE]), M.rhodium, 'dial marker frames', true);
  add(lume.build((a, b) => [a / LUME_TILE, b / LUME_TILE]), lumeSkin(M, F.lume), 'dial marker lume');

  // the date: a bevel cut in the black ceramic down to the window, and the disc under it
  const df = heap(), [iw, ih] = [date.w / 2, date.h / 2], low = D.dialZ - 0.2, disc = D.dialZ - 0.34, q = Math.SQRT1_2;
  for (const [sx, sy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
    const at = (w, h, e, z) => [sx ? sx * w : e * w, date.y + (sy ? sy * h : e * h), z], n = [-sx * q, -sy * q, q], m = [-sx, -sy, 0];
    df.quad(at(fw, fh, -1, D.dialZ), at(fw, fh, 1, D.dialZ), at(iw, ih, 1, low), at(iw, ih, -1, low), n, n, n, n);
    df.quad(at(iw, ih, -1, low), at(iw, ih, 1, low), at(iw, ih, 1, disc), at(iw, ih, -1, disc), m, m, m, m);
  }
  const bevel = new THREE.MeshPhysicalMaterial({ color: 0x17181a, metalness: 0, roughness: 0.45, clearcoat: 0.3 }); bevel.name = 'dial date bevel';
  add(df.build(() => [0, 0]), bevel, 'dial date bevel');
  const day = dateWindow(M); group.add(day.mesh);

  // the print raised a hair off the dial, over the same print painted on it
  const z = D.dialZ, none = () => [0, 0], print = heap();
  raised(word, z - 0.01, z + HIGH.word, { bevel: 0.015 }, print);
  raised(small, z - 0.01, z + HIGH.small, { bevel: 0.012 }, print);
  raised(ticks, z - 0.01, z + HIGH.tick, { bevel: 0.01 }, print);
  add(print.build(none), F.print, 'dial print');
  add(raised(red, z - 0.01, z + HIGH.script, { flat: false }).build(none), F.red, 'dial Seamaster');

  let triangles = 0;
  group.traverse((o) => { if (o.isMesh) triangles += (o.geometry.index ? o.geometry.index.count : o.geometry.attributes.position.count) / 3; });
  report.dial = { triangles, pxPerMm: +k.toFixed(1), paintMs: Math.round(paintMs) };
  if (triangles > 60000) report.warnings.push(`dial: ${triangles} triangles, over 60000`);
  if (probe[0] < 180) report.warnings.push('dial: the print did not reach the canvas');
  if (paintMs > 2000) report.warnings.push(`dial: painting took ${Math.round(paintMs)} ms, over 2000`);

  const tick = (now) => day.draw(now.getDate());
  return { group, tick };
}

/** The counter at 3 o'clock, drawn white about its own centre (for the alpha map of its black print). */
function counterPrint(x) {
  x.save(); x.fillStyle = x.strokeStyle = '#ffffff';
  subScale(x, [12, 2, 4, 6, 8, 10]);
  x.restore();
}
