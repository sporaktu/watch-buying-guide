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
export const GLOW = { color: '#35e08c', strength: 0.9 };

const soft = (a, b, v) => { const t = Math.min(1, Math.max(0, (v - a) / (b - a))); return t * t * (3 - 2 * t); };
const band = (v, at, half, ease) => soft(at - half - ease, at - half, v) * (1 - soft(at + half, at + half + ease, v));

/**
 * What the polished case mirrors. A STATED TRICK: the kit's studio is dark to left and right, which turns this watch's broad
 * flat lug sides and its flank black, where every photograph has them pale with a few soft dark bands. This room is a
 * light grey tent with a grey patch straight ahead of each side, a dark line low down toward the viewer and dark poles.
 */
function caseLight(x, y, z) {
  let v = 0.86 - 0.18 * soft(0.1, 0.9, -z) + 0.12 * soft(0.2, 0.8, y);
  v *= 1 - 0.42 * band(Math.abs(x), 1, 0.012, 0.03) - 0.3 * soft(0.93, 1, Math.abs(z));
  v *= 1 - 0.6 * band(z, 0.3, 0.035, 0.05);
  v *= 1 - 0.55 * band(Math.abs(y), 0.72, 0.05, 0.06);
  return v;
}

/** What the bracelet's polished pads mirror: brighter toward the outside of the loop, one soft dark shape across it. */
function padLight(x, y, z) {
  let v = 0.72 + 0.24 * soft(-0.3, 0.6, z) + 0.1 * soft(0.3, 0.9, Math.abs(x));
  v *= 1 - 0.55 * band(y * 0.8 + x * 0.35, 0.18, 0.08, 0.12);
  return v * (1 - 0.3 * soft(0.55, 0.95, -y));
}

/** A small room painted by light(x, y, z), as a map to mirror. The caller disposes of it. */
function makeRoom(renderer, light) {
  const ball = new THREE.SphereGeometry(10, 128, 64), p = ball.attributes.position, c = new Float32Array(p.count * 3);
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
    return m;
  };
  F.steel = steel(M.polished, 'case');        // polished: mid-case, lugs, guards, crown, the bezel ring, the crystal's ring
  F.steelAO = steel(M.polishedAO, 'case');    // the same with vertex colours as shading (needs a color attribute)
  F.pad = steel(M.polishedAO, 'pad');         // polished centre links, and every small polished edge of bracelet and clasp
  F.pad.roughness = 0.05;
  F.insert = new THREE.MeshPhysicalMaterial({ color: COL.insert, metalness: 0.25, roughness: 0.42, clearcoat: 0.35, clearcoatRoughness: 0.25 });
  F.dial = new THREE.MeshPhysicalMaterial({ color: 0xf8fbff, metalness: 0, roughness: 0.6, specularIntensity: 0.4, clearcoat: 0.28, clearcoatRoughness: 0.04, envMapIntensity: 0.62 });
  F.wheel = new THREE.MeshStandardMaterial({ color: 0xffffff, metalness: 0, roughness: 0.75, envMapIntensity: 0.62 });   // day and date discs
  F.black = new THREE.MeshPhysicalMaterial({ color: COL.black, metalness: 0, roughness: 0.42, specularIntensity: 0.5, clearcoat: 0.25, clearcoatRoughness: 0.3 });
  F.lume = M.lume.clone();
  F.lume.color.set(COL.lume);
  F.lume.userData.lume = { ...GLOW };
  F.dispose = () => { for (const r of Object.values(rooms)) r.dispose(); };
  return F;
}
