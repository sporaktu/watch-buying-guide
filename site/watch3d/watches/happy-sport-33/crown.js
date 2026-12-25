// The Happy Sport's crown: a round barrel with ten flats cut slantwise into its outer shoulder, the turned end with the stone in a collar,
// and the taper behind it down to the stem. Built along +Z and laid down to point at 3 o'clock. The stone is a cut one in every version, as in Chopard's
// _05 pictures (its text calls the ruby of 275378-5011 a cabochon; the picture shows facets): gem.js.
// Trick: a flat is a plane, so the barrel's radius is the lesser of its own round and the plane's; the oval ends of the flats follow.
import * as THREE from '../../vendor/three.module.js';
import { lathe, TAU } from '../../kit/geo.js';
import { D, curve } from './dims.js';
import { buildGem, gemMaterial, gemHeights } from './gem.js';

const R = 2.69;                  // NOT IN DIMS: [R] front 252 px at 46.25 px/mm, side 218 px at 40.5
const N = D.crownFlats, TURN = 2 * Math.PI / 180;       // [R] side: ten, one straight up but for 2 degrees
const X0 = 16.5, X1 = 18.98, TAIL = 15.66;     // NOT IN DIMS (crownX0 16.35, crownX1 18.95): [R] front: the barrel's back edge 2417 px, the end 2536
// [R] front and side: the barrel before the flats are cut, [along, radius]; the flats' own line through their middles
const ROUND = [[X0, R - 0.03], [X0 + 0.04, R], [17.45, R], [17.8, 2.675], [18.1, 2.625], [18.4, 2.55], [18.6, 2.475], [18.75, 2.385], [18.86, 2.29], [18.93, 2.18], [X1, 2.07]];
const FLAT = (x) => R - 0.335 * (x - 17.48);
const SOFT = 0.055;              // the flats' edges are polished over

const barrel = (() => { const c = new THREE.CatmullRomCurve3(ROUND.map(([x, r]) => new THREE.Vector3(x, r, 0)), false, 'centripetal'); return c.getPoints(240).map((p) => [p.x, p.y]); })();
const cut = (r, x, phi) => {
  const a = ((phi - TURN) % (TAU / N) + 1.5 * TAU / N) % (TAU / N) - TAU / N / 2, f = FLAT(x) / Math.cos(a);
  const h = Math.max(0, SOFT - Math.abs(r - f)) / SOFT;
  return Math.min(r, f) - h * h * SOFT / 4;
};

function buildCrown({ F, metals, model }) {
  const group = new THREE.Group(), lay = new THREE.Group(), { trim } = metals(model); group.name = 'crown';
  lay.rotation.y = Math.PI / 2; lay.position.z = D.crownZ; group.add(lay);
  const add = (geo, mat, name) => { const m = new THREE.Mesh(geo, mat); m.name = name; m.castShadow = m.receiveShadow = true; lay.add(m); };
  const spans = (list) => list.slice(1).map((b, i) => [list[i], b]);

  const xs = [X0, X0 + 0.02, X0 + 0.05, 17, ...Array.from({ length: 21 }, (_, i) => 17.4 + (X1 - 17.4) * (1 - (1 - i / 20) ** 1.25))];
  add(lathe([xs.map((x) => [curve(barrel, x), x])], { segs: 240, mod: (r, z, phi) => [cut(r, z, phi), z] }), trim.polished, 'crown barrel');
  // the end, from the rim inwards [R] side: a fine step, a bright ring, a hollow, and the collar that holds the stone
  add(lathe([...spans([[2.07, X1], [2.05, 18.92], [1.94, 18.93], [1.92, 18.88]]), [[1.92, 18.88], [1.78, 18.79], [1.63, 18.75]],
    [[1.63, 18.75], [1.62, 18.86], [1.59, 18.9], [1.54, 18.91], [1.51, 18.89], [1.49, 18.7]], [[1.49, 18.7], [1.3, 18.3], [0.4, 17.6]]], { segs: 80 }), trim.polished, 'crown end');
  add(lathe([[[1.94, 18.9], [1.9, 18.9]]], { segs: 72 }), F.dark, 'crown groove');
  // [R] back: behind the barrel the crown tapers to 3.8 across, a hair from the case
  const tail = lathe([[[1, TAIL], [1.88, TAIL]], [[1.88, TAIL], [1.9, TAIL + 0.03], [2.3, 16.08], [R - 0.03, X0]]], { segs: 80 }), z = tail.attributes.position;
  tail.setAttribute('color', new THREE.Float32BufferAttribute(Array.from({ length: z.count * 3 }, (_, i) => 0.4 + 0.5 * (z.getZ(Math.floor(i / 3)) - TAIL) / (X0 - TAIL)), 3));      // it stands in the case's shade
  add(tail, trim.polishedAO, 'crown tail');
  add(lathe([[[1.2, 15.2], [1.2, TAIL + 0.02]]], { segs: 48 }), F.dark, 'crown stem');

  const r = D.crownStoneR + 0.05 /* the girdle, under the collar */, gem = gemMaterial(F, model.crown === 'ruby' ? 'crownRuby' : model.crown, { cup: trim.polished.color }), stone = buildGem(r, gem);
  stone.position.z = 19.03 - gemHeights().top * r;       // [R] front: its table stands 3 px, 0.06 mm, over the rim
  stone.rotation.z = 0.2; stone.castShadow = stone.receiveShadow = true; lay.add(stone);
  return { group, dispose() { gem.dispose(); } };
}
export default { buildCrown };
