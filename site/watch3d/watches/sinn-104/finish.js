// The Sinn 104's own finishes, beside the kit's (M): made once by index.js and handed to every part as F, so that parts built
// separately match. A part that needs a map of its own clones a material here; it does not change colour or roughness.
// Brushed steel is the kit's: M.brushed / M.brushedAO (links, end links, clasp, back). It needs uv = mm / BRUSH_TILE, u along the grain.
// Colours are medians off the maker's front picture (research/watch3d/sinn-104.md).
import * as THREE from '../../vendor/three.module.js';

export const COL = {
  dial: 0xf1f0f2,       // glossy white: 241, 239, 242 on the maker's picture
  ink: 0x17161a,        // dial print, day and date
  insert: 0x12100f,     // 17, 14, 11
  numeral: 0xc6c9ce,    // the insert's silver-grey print
  lume: 0xd8e2d8,       // by day it shows as 232, 235, 226: on the maker's picture 232, 235, 230 on the dial, greener in the hands
  black: 0x131214,      // the hands
};
export const css = c => '#' + c.toString(16).padStart(6, '0');

/** Night: every lume field glows the same green (the maker's night picture and a photograph): indices, hands, triangle. */
export const GLOW = { color: '#26e08a', strength: 0.3 };

const soft = (a, b, v) => { const t = Math.min(1, Math.max(0, (v - a) / (b - a))); return t * t * (3 - 2 * t); };
const band = (v, at, half, ease) => soft(at - half - ease, at - half, v) * (1 - soft(at + half, at + half + ease, v));

/**
 * What the polished case mirrors. A STATED TRICK: the kit's studio is dark to left and right, which turns this watch's broad
 * flat lug sides and its flank black, where every photograph has them pale with soft dark bands. This room is a light grey
 * tent: darker behind the watch, so that a lug's side stands off from its top; a grey patch straight out to each side, which
 * draws the dark band down the middle of the flank and the dark flat of the crown guards; a dark line low down toward the
 * viewer; and dark poles. It is nowhere black.
 */
function caseLight(x, y, z) {
  let v = 0.9 - 0.48 * soft(0.25, 0.85, -z) + 0.08 * soft(0.2, 0.8, y);
  v *= 1 - 0.76 * soft(0.75, 0.95, Math.abs(x)) * band(y, 0, 0.12, 0.28);
  v *= 1 - 0.66 * band(z, 0.3, 0.035, 0.05);
  v *= 1 - 0.55 * band(Math.abs(y), 0.72, 0.05, 0.06);
  return v;
}

/**
 * What the bracelet's polished pads mirror: slanting light and dark bands round the watch, 60 degrees from one to the next,
 * so that every pad shows a pale part and a dark part with an edge between them, as in the photographs.
 */
function padLight(x, y, z) {
  const u = (Math.atan2(z, y) / (Math.PI / 3) + 0.62 * x + 6.3) % 1;
  return 0.17 + 0.78 * soft(0.02, 0.12, u) * (1 - 0.35 * soft(0.12, 0.6, u)) * (1 - soft(0.62, 0.84, u));
}

/** A small room painted by light(x, y, z), as a map to mirror. The caller disposes of it. */
function makeRoom(renderer, light) {
  const ball = new THREE.SphereGeometry(10, 384, 192), p = ball.attributes.position, c = new Float32Array(p.count * 3);
  for (let i = 0; i < p.count; i++) c.fill(light(p.getX(i) / 10, p.getY(i) / 10, p.getZ(i) / 10), i * 3, i * 3 + 3);
  ball.setAttribute('color', new THREE.BufferAttribute(c, 3));
  const paint = new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.BackSide, toneMapped: false });
  const scene = new THREE.Scene();
  scene.add(new THREE.Mesh(ball, paint));
  const pmrem = new THREE.PMREMGenerator(renderer), target = pmrem.fromScene(scene, 0, 0.1, 50, { size: 256 });
  pmrem.dispose(); ball.dispose(); paint.dispose();
  return target;
}

/** The materials. renderer may be missing (node): then the polished steels mirror the studio like the kit's. */
export function makeFinish(M, renderer) {
  const F = {}, rooms = renderer ? { case: makeRoom(renderer, caseLight), pad: makeRoom(renderer, padLight) } : {};
  const steel = (base, room) => {
    const m = base.clone();
    if (rooms[room]) { m.envMap = rooms[room].texture; m.envMapIntensity = 1; }
    m.color.set(0xeeeff0); m.roughness = 0.04;
    m.userData.sparkle = { room: 'sharp', strength: 1.6 };   // in the display case: enough of its dim room that no lug goes black
    return m;
  };
  F.steel = steel(M.polished, 'case');        // polished: mid-case, lugs, guards, crown, the bezel ring, the crystal's ring
  F.steelAO = steel(M.polishedAO, 'case');    // the same with vertex colours as shading (needs a color attribute)
  F.pad = steel(M.polishedAO, 'pad');         // polished centre links, and every small polished edge of bracelet and clasp
  F.pad.roughness = 0.05;
  F.insert = new THREE.MeshPhysicalMaterial({ color: COL.insert, metalness: 0, roughness: 0.5, specularIntensity: 0.45, clearcoat: 0.22, clearcoatRoughness: 0.25 });
  F.dial = new THREE.MeshPhysicalMaterial({ color: 0xf8f9f8, metalness: 0, roughness: 0.6, specularIntensity: 0.4, clearcoat: 0.28, clearcoatRoughness: 0.04, envMapIntensity: 0.62 });
  F.wheel = new THREE.MeshStandardMaterial({ color: 0xffffff, metalness: 0, roughness: 0.75, envMapIntensity: 0.62 });   // day and date discs
  F.black = new THREE.MeshPhysicalMaterial({ color: COL.black, metalness: 0, roughness: 0.42, specularIntensity: 0.5, clearcoat: 0.25, clearcoatRoughness: 0.3 });
  F.lume = M.lume.clone();
  F.lume.color.set(COL.lume);
  F.lume.userData.lume = { ...GLOW };
  F.dispose = () => { for (const r of Object.values(rooms)) r.dispose(); };
  return F;
}
