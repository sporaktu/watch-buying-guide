// The Marlin's crown: thirty straight teeth with flat crests and narrow valleys, both ends turned off at a slant, then a smaller plain cap with
// a domed mirror face. No mark on it. Built looking along +Z and set on the watch's +X. Read off slenderwrist-4, maker 0002, 0003 and quillandpad-1.
import * as THREE from '../../vendor/three.module.js';
import { sheet, geometry, rounded, turned, span, mix } from './case.js';

const TEETH = 30;                        // NOT IN DIMS: [R] slenderwrist-4 unrolled: 30 crests round; quillandpad-1: 0.50 mm from tooth to tooth in the middle, which makes 31
const DEEP = 0.12;                       // NOT IN DIMS: [R] the same two pictures: a valley lies 0.09 to 0.13 under the crests
const CREST = 0.66;                      // NOT IN DIMS: [R] quillandpad-1: the flat of a crest takes two thirds of the pitch
const RIM = 17.75, SLANT = 0.11;         // NOT IN DIMS: [R] maker front 17.7, quillandpad-1 17.62, slenderwrist-4 17.9: the teeth end here; [R] quillandpad-1: both ends of each tooth are cut back by about 0.1
const DOME = 0.34;                       // NOT IN DIMS: [R] maker 0002, maker front: the cap stands 0.6 out of the teeth, its dome a third of that

export async function buildCrown({ F, D, report }) {
  const group = new THREE.Group(), R = D.crownR, V = R - DEEP, pitch = 2 * Math.PI / TEETH, h = pitch * CREST / 2; group.name = 'crown';
  // --- the outline: [angle, radius, normal angle], the flat crest a touch round so that it catches a gradient
  const ring = [];
  for (let k = 0; k < TEETH; k++) {
    const c = k * pitch, side = Math.atan2(DEEP, (pitch / 2 - h) * R), turn = Math.PI / 2 - side;
    ring.push([c - pitch / 2, V, c - turn], [c - h - 0.006, R - 0.012, c - turn], [c - h + 0.008, R, c - 0.12], [c, R + 0.004, c], [c + h - 0.008, R, c + 0.12], [c + h + 0.006, R - 0.012, c + turn], [c + pitch / 2, V, c + turn]);
  }
  const x0 = D.crownX0, x1 = RIM, low = V - 0.01, cutAt = (r) => SLANT * Math.max(0, r - low) / (R - low), P = (a, r, z) => [r * Math.cos(a), r * Math.sin(a), z], grey = (r) => mix(0.5, 1, Math.min(1, (r - V) / (DEEP * 0.6)));
  const rows = (fn) => ring.map(fn);
  const teeth = sheet([0, 0.5, 1].map((t) => rows(([a, r, n]) => [P(a, r, mix(x0 + cutAt(r), x1 - cutAt(r), t)), [Math.cos(n), Math.sin(n), 0], grey(r)])));
  const slant = (z, s) => sheet([rows(([a]) => [P(a, low, z), [Math.cos(a), Math.sin(a), s * 1.1], 0.8]), rows(([a, r]) => [P(a, r, z - s * cutAt(r)), [Math.cos(a), Math.sin(a), s * 1.1], 1])]);
  const face = sheet(span(D.crownCapR - 0.05, low, 3).map((r, i) => rows(([a]) => [P(a, r, x1), [0.05 * Math.cos(a), 0.05 * Math.sin(a), 1], i ? 1 : 0.35])));
  const under = sheet([1.2, low].map((r) => rows(([a]) => [P(a, r, x0), [0, 0, -1], 0.5])));
  // --- the cap: a groove, a short upright wall, a small round and the dome
  const C = D.crownCapR, top = D.crownX1, ball = ((C - 0.1) ** 2 + DOME ** 2) / (2 * DOME), wall = top - DOME;
  const dome = span(C - 0.1, 0, 22).map((r) => [r, top - ball + Math.sqrt(ball * ball - r * r), r / ball, Math.sqrt(1 - (r / ball) ** 2)]);
  const cap = turned([...rounded([[C, x1 - 0.06], [C, wall - 0.03, 0.12], [C - 0.1, wall]], 5).slice(0, -1), ...dome], 96);
  // --- the neck down to the pocket's floor
  const neck = turned([[1.25, 15.6, 1, 0], [1.25, x0 + 0.1, 1, 0]], 48);

  const mesh = new THREE.Mesh(geometry([teeth, slant(x0, -1), slant(x1, 1), face, under, cap]), F.steelAO), dark = new THREE.Mesh(geometry(neck), F.dark);
  mesh.name = 'crown steel'; dark.name = 'crown neck';
  for (const m of [mesh, dark]) { m.geometry.applyMatrix4(new THREE.Matrix4().set(0, 0, 1, 0, 1, 0, 0, 0, 0, 1, 0, D.crownZ, 0, 0, 0, 1)); m.castShadow = m.receiveShadow = true; group.add(m); }      // its z along the watch's x, its x along y
  report.crown = { triangles: mesh.geometry.index.count / 3 };
  return { group };
}
