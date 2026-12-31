// The sapphire: flat, 0.7 of its edge standing free of the bezel [R] S. That edge is ground, not polished: a gray band that leans outward to its foot,
// seen from the front as a gray ring between the bezel's funnel and the clear rounded rim [R] F and S. No Cyclops here (lens.js).
// The glass itself is two shells that only add light: next to nothing face on, so the dial stays as dark or as white as it is.
import * as THREE from '../../vendor/three.module.js';
import { lathe } from '../../kit/geo.js';
import { coronet } from '../datejust/coronet.js';
import bezel from './bezel.js';
import { FULL, keepLight } from './finish.js';

/** The part file for one size of the Land-Dweller (size.js). */
export default (size) => {
  const { D } = size, { LIP } = size.part(bezel), R = D.glassR, SHOULDER = D.glassTop - 0.22;
  // NOT IN DIMS: the ground band, [r, z] from its foot beside the bezel up to where the glass turns clear. [R] F: its two edges at 0.41 and 0.1 outside
  // glassR on both sizes, read through the camera; [R] S: it leans outward by about half its height.
  const FOOT = [LIP[0] - 0.02, LIP[1] + 0.08], HEAD = [R + 0.09, SHOULDER];
  const GROUND = 0x77787a;                                // [E] by eye: F shows it from 80 of 255 at 4 o'clock to 150 at 12
  const WITHIN = 0xc4c5c7;                                // [R] F: through the glass the same edge is a pale gray band, 200 to 215 of 255
  // What the two faces of the edge send back in the display case, whose own room is dark all round them (keepLight): the ground one is paler toward 12.
  const GROUND_ROOM = 'float room( vec3 d ) { return mix( 1.5, 4.2, smoothstep( - 0.4, 0.8, d.y ) ); }', WITHIN_ROOM = 'float room( vec3 d ) { return 3.0; }';
  const tinted = (from, hex, room) => { const m = from.clone(); m.color.set(hex); m.roughness = 0.62; m.envMap = room; return m; };
  const MARK = { h: 0.75, y: 1.35, z: 0.3, seen: 0.1 };   // [E] the etched coronet: tiny, below 6 in the glass, there only for a reader who looks for it

  const rim = (n) => Array.from({ length: n + 1 }, (_, i) => { const t = Math.PI / 2 * i / n; return [D.glassFlatR + (R - D.glassFlatR) * Math.cos(t), SHOULDER + (D.glassTop - SHOULDER) * Math.sin(t)]; });

  async function buildCrystal({ M, F, report }) {
    const group = new THREE.Group(); group.name = 'crystal';
    let triangles = 0;
    const add = (geo, material, name, order = 0) => { const m = new THREE.Mesh(geo, material); m.name = name; m.renderOrder = order; group.add(m); triangles += (geo.index ? geo.index.count : geo.attributes.position.count) / 3; return m; };
    // Closed all round, for it is seen through the glass from inside too: the band outside, the turn at its head, its inner face, and a floor over the rehaut's edge.
    const ground = keepLight(tinted(M.gasket, GROUND, F.satin.envMap), GROUND_ROOM, 'land-dweller ground edge', FULL), within = keepLight(tinted(M.gasket, WITHIN, F.satin.envMap), WITHIN_ROOM, 'land-dweller edge within', FULL);
    const inside = [R - 0.01, SHOULDER + 0.01], floor = [R - 0.01, LIP[1] - 0.24];
    const ring = add(lathe([[[FOOT[0], LIP[1] - 0.24], FOOT], [FOOT, HEAD], [HEAD, inside]], { segs: 240 }), ground, 'gasket, the crystal\'s ground edge');
    add(lathe([[inside, floor], [floor, [FOOT[0], floor[1]]]], { segs: 240 }), within, 'gasket, the edge from within');
    // A lining in the same pale gray before the bezel's hidden wall: seen across the watch through the date lens, that wall showed past the rehaut, black.
    const back = [LIP[0] + 0.94, LIP[1] - 0.95];
    add(lathe([[[FOOT[0], floor[1]], back], [back, [back[0], D.bezelZ0 + 0.03]]], { segs: 120 }), within, 'gasket, lining behind the rehaut');
    ring.receiveShadow = true;
    const face = M.crystal.clone(), edge = M.crystal.clone(), inner = M.crystalInner.clone();
    face.specularIntensity = 0.03; inner.specularIntensity = 0.006; edge.specularIntensity = 0.6;     // the rounded rim catches a lamp, the flat face hardly
    add(lathe([[[0, D.glassUnder], [0.2, D.glassUnder], [R - 0.03, D.glassUnder]]], { segs: 160 }), inner, 'crystal underside', 19);
    add(lathe([[[D.glassFlatR, D.glassTop], [0.2, D.glassTop], [0, D.glassTop]]], { segs: 240 }), face, 'crystal', 20);
    add(lathe([rim(8)], { segs: 240 }), edge, 'crystal, rounded rim', 20);
    // The coronet Rolex etches into the glass with a laser.
    const { outline, hole } = coronet(MARK.h, 0, 0, 4), shape = new THREE.Shape(outline.map((p) => new THREE.Vector2(...p)));
    shape.holes.push(new THREE.Path(hole.map((p) => new THREE.Vector2(...p))));
    const etched = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 1, metalness: 0, transparent: true, opacity: MARK.seen, depthWrite: false });
    add(new THREE.ShapeGeometry(shape).translate(0, -(R - MARK.y), D.glassTop - MARK.z), etched, 'crystal, etched coronet', 18);
    report.crystal = { top: D.glassTop, triangles };
    return { group };
  }

  return { buildCrystal };
};
