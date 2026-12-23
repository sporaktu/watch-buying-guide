// The dial, two layers: a pink plate with a leathery skin and the small seconds sunk in it, and over it one smooth green layer that is
// both the ring with the tachymeter and the minute counter. Its cut edge is a real wall and throws a real shadow. The seeds are solid drops.
// Colours, print and skin are painted in dial-paint.js.
import * as THREE from '../../vendor/three.module.js';
import { flatRing, gridGeo, lathe, merge, planarUV } from '../../kit/geo.js';
import { plate } from '../../kit/finishes.js';
import { kept } from '../../kit/kept.js';
import { D } from './dims.js';
import { HALF, SKIN_HALF, paintColour, paintSkin } from './dial-paint.js';

const TAU = Math.PI * 2, SOFT = 0.03;
const ringOf = (r, n, cx = 0) => Array.from({ length: n }, (_, i) => [cx + r * Math.cos(i / n * TAU), r * Math.sin(i / n * TAU)]);

// NOT IN DIMS: [R] a seed is 1.0 long and 0.61 wide on both of the maker's fronts, the brief's 0.95 by 0.55 a little small; 0.12 high [E].
const SEED = { long: 1.0, wide: 0.61, high: 0.12, ridge: 0.016 };
const seedAt = (t) => { const a = t * TAU, s = Math.sin(a); return [SEED.wide / 2 * s * Math.abs(Math.sin(a / 2)) ** 0.42 / 0.885, -SEED.long / 2 * Math.cos(a)]; };   // the pointed end is down
const HOURS = [1, 2, 4, 5, 6, 7, 8, 9, 10, 11, 12];
const turned = (h) => ([x, y]) => { const a = h * Math.PI / 6, r = D.seedR + y; return [r * Math.sin(a) + x * Math.cos(a), r * Math.cos(a) - x * Math.sin(a)]; };
function seed(h) {
  const RINGS = [0, 0.16, 0.34, 0.52, 0.68, 0.8, 0.89, 0.95, 0.985, 1, 1], n = 44, put = turned(h);
  return gridGeo(RINGS.length, n, (i, j, o) => {
    const [x, y] = seedAt(j / n), k = RINGS[i], [px, py] = put([x * k, y * k]);
    o[0] = px; o[1] = py;
    o[2] = i === RINGS.length - 1 ? D.plateZ - 0.05 : D.plateZ + SEED.high * (1 - k ** 2.6) ** 0.6 + SEED.ridge * Math.exp(-((x * k / 0.05) ** 2)) * (1 - k * k);
  }, null, { closedJ: true });
}

export async function buildDial({ M, F, renderer, report }) {
  const group = new THREE.Group(), own = [], bare = (g) => (g.index ? g.toNonIndexed() : g);
  const add = (g, m, name) => { const o = new THREE.Mesh(g, m); o.name = name; o.castShadow = o.receiveShadow = true; group.add(o); return o; };
  const most = renderer ? renderer.capabilities.maxTextureSize : 4096, N = Math.min(4096, most), S = Math.min(2048, most);

  const [colour, skinNormal, skinRough] = await kept('studio-underd0g-watermel0n', 'dial', [N, S], () => {
    const seeds = HOURS.map((h) => Array.from({ length: 32 }, (_, i) => turned(h)(seedAt(i / 32)))), skin = paintSkin(S, seeds);
    return [paintColour(N, skin.shade), skin.normal, skin.rough];
  });
  const tex = (c, srgb) => { const t = new THREE.CanvasTexture(c); t.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace; t.anisotropy = M.maxAniso; own.push(t); return t; };
  // the skin's canvas covers the pink alone, so it lies closer on the same coordinates than the colour's
  const close = (t) => { const k = HALF / SKIN_HALF; t.repeat.set(k, k); t.offset.set((1 - k) / 2, (1 - k) / 2); return t; };
  const map = tex(colour, true), mat = (o) => { const m = new THREE.MeshPhysicalMaterial({ metalness: 0, ...o }); own.push(m); return m; };
  const pink = mat({ map, normalMap: close(tex(skinNormal)), roughnessMap: close(tex(skinRough)), roughness: 1, specularIntensity: 0.55 });
  const green = mat({ map, roughness: 0.52, specularIntensity: 0.5 });
  const black = mat({ color: 0x0c0d0e, roughness: 0.24, clearcoat: 0.6, clearcoatRoughness: 0.12 });

  // --- the pink plate, its holes, and the small seconds' floor with a chamfered wall round it
  const z = D.plateZ, { top, edge } = plate(ringOf(14.65, 240), { holes: [ringOf(0.72, 48), ringOf(D.secondsR, 180, -D.subX)], z0: D.secondsZ - 0.1, z1: z, bevel: 0, holeBevel: 0.06 });
  const floor = flatRing(0.33, D.secondsR + 0.1, D.secondsZ, { segs: 120 }); floor.translate(-D.subX, 0, 0);
  add(planarUV(merge([top, edge, bare(floor)]), HALF), pink, 'dial plate');

  // --- the green layer: the ring runs in under the steel ring by 0.2; the counter stands clear of it
  const t = D.ringZ, foot = z - 0.05, turn = (r, way) => [0, 1, 2, 3, 4].map((i) => { const a = i / 4 * Math.PI / 2; return [r + way * SOFT * (1 - Math.cos(a)), t - SOFT + SOFT * Math.sin(a)]; });
  const ring = lathe([[[D.ringR + 0.2, t], [D.plateSeenR + SOFT, t]], turn(D.plateSeenR, 1).reverse()], { segs: 256 });
  const counter = lathe([turn(D.counterR, -1), [[D.counterR - SOFT, t], [0.34, t]]], { segs: 160 }); counter.translate(D.subX, 0, 0);
  // the two layers share one canvas: the rolled edge takes its colour from just inside, so that nothing of the pink shows on it
  const inked = (g, cx, lim) => { planarUV(g, HALF); const p = g.attributes.position, uv = g.attributes.uv; for (let i = 0; i < p.count; i++) { const x = p.getX(i) - cx, y = p.getY(i), r = Math.hypot(x, y), k = lim(r) / r; uv.setXY(i, 0.5 + (cx + x * k) / (2 * HALF), 0.5 + y * k / (2 * HALF)); } return g; };
  add(merge([inked(ring, 0, (r) => Math.max(r, D.plateSeenR + 0.045)), inked(counter, D.subX, (r) => Math.min(r, D.counterR - 0.045))]), green, 'dial ring and minute counter');

  // the cut edge, a wall without a texture: the canvas has nothing to give an upright face. [R] a deep green in the maker's pictures
  const across = (g) => { g.translate(D.subX, 0, 0); return g; }, cut = mat({ color: 0x4c8a34, roughness: 0.6, specularIntensity: 0.4 });
  add(merge([lathe([[[D.plateSeenR, t - SOFT], [D.plateSeenR, foot]]], { segs: 256 }), across(lathe([[[D.counterR, foot], [D.counterR, t - SOFT]]], { segs: 160 }))]), cut, 'dial cut edge').receiveShadow = false;   // light grazes it: a shadow map would stripe it
  add(merge(HOURS.map(seed)), black, 'dial seeds');
  // what closes the dial from the movement's side, and is seen dark down the holes
  add(merge([across(lathe([[[0.34, t], [0.34, D.moveFace + 0.05]]], { segs: 96 })), lathe([[[0, D.moveFace + 0.03], [17, D.moveFace + 0.03]], [[17, D.moveFace + 0.03], [17, t - 0.04]], [[16.9, D.moveFace + 0.07], [0, D.moveFace + 0.07]]], { segs: 96 })]), F.dark, 'dial body');

  const triangles = group.children.reduce((n, m) => n + (m.geometry.index ? m.geometry.index.count : m.geometry.attributes.position.count) / 3, 0);
  if (report) { report.dial = { triangles, texture: N, skin: S }; if (triangles > 60000) report.warnings.push(`dial: ${triangles} triangles, over 60000`); }
  return { group, dispose() { for (const o of own) o.dispose(); } };
}
