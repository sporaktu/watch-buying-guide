// The enamel-white dial: a flat plate under a deep, glossy white lacquer, with the seconds dial sunk into it over a soft step, and all
// print in black, laid on thick enough that its edges catch the light (the maker's detail_2). One canvas holds the colour; the same
// canvas, read as a height, lifts the print. The words are lettering.js's.
import * as THREE from '../../vendor/three.module.js';
import { lathe, merge } from '../../kit/geo.js';
import { mmCanvas } from '../../kit/type.js';
import { kept } from '../../kit/kept.js';
import { nomos, town, monoArc } from './lettering.js';

const SIZE = 4096, REACH = 17, STEP = 0.17;       // the canvas's half width in mm; half the width of the seconds dial's soft step [E: detail_2]
const RAD = Math.PI / 180;

// Numerals in their own frame: u to the right looking outward, r outward; every stroke one width. [R] front, and detail_3 flattened to
// 40 px a mm, which agree on every spacing. XII, II, IIII and X are read with their tops outward, VIII with its tops to the centre.
const NUMERALS = (i, o) => ({
  0: [[-0.915, i, -0.045, o], [-0.045, i, -0.915, o], [0.31, i, 0.31, o], [0.9, i, 0.9, o]],
  2: [[-0.3, i, -0.3, o], [0.3, i, 0.3, o]],
  4: [-0.885, -0.295, 0.295, 0.885].map((u) => [u, i, u, o]),
  8: [[-1.2, i, -1.2, o], [-0.605, i, -0.605, o], [-0.01, i, -0.01, o], [0.287, i, 0.715, o], [1.2, i, 0.735, o]],
  10: [[-0.435, i, 0.435, o], [0.435, i, -0.435, o]],
});

function paint(x, D, ink) {
  const line = (x0, y0, x1, y1, w, cap = 'butt') => { x.lineWidth = w; x.lineCap = cap; x.beginPath(); x.moveTo(x0, y0); x.lineTo(x1, y1); x.stroke(); };
  /** A straight stroke with its corners slightly rounded, as the print's are. */
  const bar = (x0, y0, x1, y1, w) => {
    const l = Math.hypot(x1 - x0, y1 - y0), a = Math.atan2(y1 - y0, x1 - x0);
    x.save(); x.translate(x0, y0); x.rotate(a); x.beginPath(); x.roundRect(0, -w / 2, l, w, w * 0.22); x.fill(); x.restore();
  };
  const at = (deg, fn) => { x.save(); x.rotate(-deg * RAD); fn(); x.restore(); };
  x.fillStyle = x.strokeStyle = ink;
  // the railway minute track
  for (const r of [D.trackIn, D.trackOut]) { x.lineWidth = D.trackW; x.beginPath(); x.arc(0, 0, r, 0, 2 * Math.PI); x.stroke(); }
  for (let m = 0; m < 60; m++) at(m * 6, () => line(0, D.trackIn, 0, D.trackOut, m % 5 ? D.tick : D.tick5));
  // hours: numerals at 12, 2, 4, 8 and 10, a line at the odd hours, nothing at 6
  const N = NUMERALS(D.hourIn, D.hourOut);
  for (let h = 0; h < 12; h++) {
    if (h === 6) continue;
    at(h * 30, () => (N[h] || [[0, D.hourIn, 0, D.hourOut]]).forEach((s) => bar(...s, D.hourW)));
  }
  // the seconds dial's twelve marks
  x.save(); x.translate(0, D.subY);
  for (let k = 0; k < 12; k++) at(k * 30, () => bar(0, D.subIn, 0, D.subOut, k % 3 ? D.subW : D.subW3));
  x.restore();
  // words
  x.save(); x.translate(0, D.nameY); nomos(x, D.nameCap, { weight: 0.155 }); x.restore();
  x.save(); x.translate(0, D.townY); town(x, D.townCap, { weight: 0.155 }); x.restore();
  monoArc(x, 'MADE IN GERMANY', D.madeR, 180, D.madeCap, { inward: true, span: 2 * D.madeHalf, weight: 0.175 });
}

export async function buildDial({ D, F, renderer, frozen, report }) {
  const group = new THREE.Group(), began = performance.now(); group.name = 'dial';
  const [c] = await kept('nomos-ludwig-38-enamel', 'dial', [], () => {
    const { c: cv, x } = mmCanvas(SIZE, REACH);
    x.fillStyle = '#ffffff'; x.fillRect(-REACH, -REACH, 2 * REACH, 2 * REACH);
    // the sunk floor is a shade greyer than the dial (244 against 247 on front), a little more under the step's upper edge
    const floor = x.createLinearGradient(-2.2, D.subY + D.subR, 1.2, D.subY - D.subR);
    floor.addColorStop(0, '#eeeef0'); floor.addColorStop(0.22, '#f6f6f7'); floor.addColorStop(1, '#fafafa');
    x.fillStyle = floor; x.beginPath(); x.arc(0, D.subY, D.subR, 0, 2 * Math.PI); x.fill();
    paint(x, D, `#${F.COL.ink.toString(16).padStart(6, '0')}`);
    return [cv];
  });
  const map = new THREE.CanvasTexture(c);
  map.colorSpace = THREE.SRGBColorSpace; map.anisotropy = renderer ? Math.min(16, renderer.capabilities.getMaxAnisotropy()) : 8;
  const lacquer = new THREE.MeshPhysicalMaterial({
    color: F.COL.dial, map, roughness: 0.5, metalness: 0, clearcoat: 0.28, clearcoatRoughness: 0.03, specularIntensity: 0.5,     // a full mirror washed the print out under the lamps
    bumpMap: map, bumpScale: -0.6,          // black is high: the print stands on the lacquer
  });

  // seen from low down a real lacquer turns into a mirror; here that hid the print, which the maker's low pictures (detail_3, detail_4) still show. The
  // print lies on the lacquer and is duller than it: without that a lamp mirrored in the dial greyed the print too
  lacquer.onBeforeCompile = (s) => { s.fragmentShader = s.fragmentShader.replace('#include <lights_physical_fragment>', '#include <lights_physical_fragment>\nmaterial.clearcoatF90 = 0.22; material.specularF90 = 0.15;\nfloat bare = smoothstep( 0.15, 0.8, diffuseColor.g ); material.clearcoat *= mix( 0.12, 1.0, bare ); material.specularColorBlended *= mix( 0.3, 1.0, bare ); material.specularF90 *= mix( 0.3, 1.0, bare );'); };
  lacquer.customProgramCacheKey = () => 'ludwig lacquer';

  const outer = D.dialR - 0.06, rim = D.subR + STEP, z = D.dialTop;
  const planar = (g) => { const p = g.attributes.position, uv = new Float32Array(p.count * 2); for (let i = 0; i < p.count; i++) { uv[2 * i] = 0.5 + p.getX(i) / (2 * REACH); uv[2 * i + 1] = 0.5 + p.getY(i) / (2 * REACH); } g.setAttribute('uv', new THREE.BufferAttribute(uv, 2)); return g; };
  // the flat, with the hole the seconds dial's step begins in
  const shape = new THREE.Shape(); shape.absarc(0, 0, outer, 0, 2 * Math.PI, false);
  const hole = new THREE.Path(); hole.absarc(0, D.subY, rim, 0, 2 * Math.PI, true); shape.holes.push(hole);
  const flat = new THREE.ShapeGeometry(shape, 180); flat.translate(0, 0, z);
  // the step rolls over and into the sunk floor
  const roll = []; for (let i = 0; i <= 18; i++) { const t = i / 18; roll.push([D.subR - STEP + 2 * STEP * t, D.subFloor + D.subDepth * (0.5 - 0.5 * Math.cos(Math.PI * t))]); }
  const sunk = lathe([[...roll].reverse().concat([[0.001, D.subFloor]])], { segs: 144 }); sunk.translate(0, D.subY, 0);
  // the plate's own rounded edge
  const edge = lathe([[[D.dialR, z - D.dialT], [D.dialR, z - 0.06], [D.dialR - 0.02, z - 0.02], [outer, z]]], { segs: 160 });
  const clean = (g) => { const h = g.index ? g : g; for (const k of Object.keys(h.attributes)) if (!['position', 'normal', 'uv'].includes(k)) h.deleteAttribute(k); return planar(h); };
  const face = new THREE.Mesh(merge([flat, sunk, edge].map(clean)), lacquer);
  face.name = 'dial face'; face.receiveShadow = true;
  group.add(face);
  report.dial = { texture: SIZE, pixelsPerMm: +(SIZE / (2 * REACH)).toFixed(1), paintedInMs: frozen ? null : Math.round(performance.now() - began) };
  return { group, dispose: () => map.dispose() };
}
