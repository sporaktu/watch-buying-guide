// The back: a mirror-polished steel lid pressed into the case. A short upright wall stands out of the case's underside, a broad slope
// leads in to a fine eased edge, and the disc inside it, a hair domed, carries the etching (engrave.js, globe.js).
//
// Built facing +Z with x to the reader's right and 12 up, in a group turned half a turn about Y: height h here is the watch's -z.
//
// The one real pry place is a step outward in the rim, 22 to 37 degrees clockwise from 12 as you look at the back: it shows at the same
// place in pictures 05 and 06 and on both sister watches. The brushed, stepped shapes in the slope by 12 and 6 are the bracelet
// mirrored in it: those by 6 lie at another angle and are longer in 06 than in 05, as no cut could be, so they are not cut here.
import * as THREE from '../../vendor/three.module.js';
import { DEG } from '../../kit/geo.js';
import { mmCanvas } from '../../kit/type.js';
import { D } from './dims.js';
import { Sheets } from './solids.js';
import { paintEtching } from './engrave.js';

const RIM_R = D.backRimR, DISC_R = D.backFlatR;
const RIM_H = -D.backSlopeZ, DISC_H = -D.backFlatZ;   // the wall's top and the disc's edge
const TAB = [22, 37], TAB_OUT = 0.24;          // the pry step, degrees clockwise from 12, and how far it stands out
const LIFT = 0.025;                            // the lid's lip lies on the underside with this seam
const EASE = 0.05, LEAN = Math.atan((DISC_H - RIM_H) / (RIM_R - DISC_R));
const MIRROR = 0.045, MATT = 0.5;              // roughness of ground and etching
const MATT_METAL = 0.35;                       // the etched, broken surface throws light about: most of it answers as a matt grey
// The mirror's shade beside the etching's white. At 1 the mirror met the etching's own grey and nearly half of the wording was lost in the
// display-case light; at 0.6 the disc went black in the studio. 0.75 keeps both, measured at five angles in each light.
const GROUND = 0.75;

/** Section of the rim, from the disc's edge out and down into the case: runs of [r, h, normal r, normal h, shade]. */
function section(out) {
  const R = RIM_R + out, top = DISC_H - (R - DISC_R) * Math.tan(LEAN), s = Math.sin(LEAN), c = Math.cos(LEAN);
  const ease = (r, h, a0, a1, cr, ch) => Array.from({ length: 5 }, (_, i) => { const a = a0 + (a1 - a0) * i / 4; return [cr + EASE * Math.sin(a), ch + EASE * Math.cos(a), Math.sin(a), Math.cos(a), 1]; });
  // rounds tangent to both faces
  const t1 = EASE * Math.tan(LEAN / 2), t2 = EASE * Math.tan((Math.PI / 2 - LEAN) / 2);
  const inner = ease(0, 0, 0, LEAN, DISC_R - t1, DISC_H - EASE), outer = ease(0, 0, LEAN, Math.PI / 2, R - EASE, top - t2);
  return [
    [...inner],
    [[inner[4][0], inner[4][1], s, c, 1], [outer[0][0], outer[0][1], s, c, 1]],
    [...outer],
    [[R, outer[4][1], 1, 0, 1], [R, 0.2, 1, 0, 0.85], [R, LIFT, 1, 0, 0.3]],
    [[R, LIFT, 0, -1, 0.3], [D.backR - 0.06, LIFT, 0, -1, 0.1]],
    [[D.backR - 0.06, LIFT, 1, 0, 0.1], [D.backR - 0.06, -0.4, 1, 0, 0.1]],
  ];
}

/** The rim all round, with the pry step's two square ends. */
function rim() {
  const S = new Sheets(), at = (deg) => [Math.sin(deg * DEG), Math.cos(deg * DEG)];
  const sweep = (a0, a1, n, out) => {
    for (const run of section(out)) S.grid('rim', run.length, n + 1, (i, j) => {
      const [r, h, nr, nh, g] = run[i], [x, y] = at(a0 + (a1 - a0) * j / n);
      return { p: [r * x, r * y, h], n: [nr * x, nr * y, nh], uv: [r * (a0 + (a1 - a0) * j / n) * DEG, h], g };
    });
  };
  sweep(TAB[0], TAB[1], 16, TAB_OUT); sweep(TAB[1], TAB[0] + 360, 344, 0);
  const wide = section(TAB_OUT)[2], thin = section(0)[2];
  for (const [deg, turn] of [[TAB[0], -1], [TAB[1], 1]]) {
    const [x, y] = at(deg), n = [turn * y, -turn * x, 0], low = thin[0];
    const edge = [[low[0], LIFT], [wide[4][0], LIFT], ...wide.slice().reverse().map(q => [q[0], q[1]]), [low[0], low[1]], [thin[2][0], thin[2][1]]];
    S.face('rim', edge.slice(0, -1), [], ([r, h]) => ({ p: [r * x, r * y, h], n, uv: [r, h], g: 0.75 }));
  }
  return S.geometries().rim;
}

/** The disc, a shallow dome; the texture lies flat over it. */
function disc() {
  const S = new Sheets(), R = DISC_R - EASE * Math.tan(LEAN / 2), rise = -D.backZ - DISC_H, rings = 10, n = 240;
  S.grid('disc', rings + 1, n + 1, (i, j) => {
    const r = R * i / rings, a = 2 * Math.PI * j / n, x = r * Math.cos(a), y = r * Math.sin(a), k = 2 * rise / (R * R);
    return { p: [x, y, DISC_H + rise * (1 - (r / R) ** 2)], n: [k * x, k * y, 1] };
  });
  const g = S.geometries().disc, p = g.attributes.position, uv = g.attributes.uv;
  for (let i = 0; i < p.count; i++) uv.setXY(i, 0.5 + p.getX(i) / (2 * DISC_R), 0.5 + p.getY(i) / (2 * DISC_R));
  return g;
}

export async function buildBack({ M, report, renderer }) {
  const group = new THREE.Group(); group.name = 'back';
  const turned = new THREE.Group(); turned.rotation.y = Math.PI; group.add(turned);

  // One texture for the surface: green is the roughness, blue the share of metal (three.js reads them there); one for its shade
  const most = renderer ? renderer.capabilities.maxTextureSize : 4096;   // the kit lowers this on phones
  const t0 = performance.now(), { c, x } = mmCanvas(Math.min(3072, most), DISC_R), tone = (rough, metal) => `rgb(0,${Math.round(rough * 255)},${Math.round(metal * 255)})`;
  const ground = tone(MIRROR, 1); x.fillStyle = ground; x.fillRect(-DISC_R, -DISC_R, 2 * DISC_R, 2 * DISC_R);
  paintEtching(x, tone(MATT, MATT_METAL), ground);
  const etched = new THREE.CanvasTexture(c); etched.anisotropy = M.maxAniso || 8;
  const { c: c2, x: x2 } = mmCanvas(Math.min(2048, most), DISC_R), grey = Math.round(255 * GROUND), shade = `rgb(${grey},${grey},${grey})`;
  x2.fillStyle = shade; x2.fillRect(-DISC_R, -DISC_R, 2 * DISC_R, 2 * DISC_R); paintEtching(x2, '#fff', shade);
  const tint = new THREE.CanvasTexture(c2); tint.colorSpace = THREE.SRGBColorSpace; tint.anisotropy = etched.anisotropy;
  const ms = performance.now() - t0; if (ms > 1000 && report) report.warnings.push(`back: painting took ${Math.round(ms)} ms`);
  const face = M.polished.clone(); face.map = tint; face.roughness = 1; face.metalness = 1; face.roughnessMap = face.metalnessMap = etched;

  const parts = [[rim(), M.polishedAO, 'case back rim'], [disc(), face, 'case back disc']];
  let triangles = 0;
  for (const [geo, mat, name] of parts) { const m = new THREE.Mesh(geo, mat); m.name = name; m.castShadow = m.receiveShadow = true; turned.add(m); triangles += geo.index.count / 3; }
  if (report) {
    report.back = { triangles, meshes: parts.length };
    if (parts.some(([g]) => [...g.attributes.position.array, ...g.attributes.normal.array].some(v => !Number.isFinite(v)))) report.warnings.push('back: broken coordinates');
    if (triangles > 25000) report.warnings.push(`back: over budget, ${triangles} triangles`);
  }
  return { group, dispose() { for (const [g] of parts) g.dispose(); face.dispose(); etched.dispose(); tint.dispose(); c.width = c.height = c2.width = c2.height = 0; } };
}
