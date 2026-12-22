// Case back: a screwed steel ring with the real back's wording and twelve flats for the wrench, a flat sapphire window, and the
// Manufacture Calibre B01 behind it (movement.js).
// Everything here is built facing +Z in a group turned half a turn about Y, so that it faces the
// wrist and its lettering reads the right way round from behind.
import * as THREE from '../../vendor/three.module.js';
import { TAU, DEG, lathe, planarUV, rng } from '../../kit/geo.js';
import { D } from './dims.js';
import { arcLetters } from '../../kit/type.js';
import { buildMovement } from './movement.js';

const DEPTH = -D.backZ;          // 2.0 mm from the mid-case to the lowest point of the back
const BAND = [13.3, 17.0];       // engraved band, inner and outer radius
const RING_HALF = 18;            // half-extent of the engraving texture, mm
const FLATS = 12;                // [P] counted on aBlogtoWatch's and Fratello's pictures of the back

const mesh = (geo, mat, name) => { const m = new THREE.Mesh(geo, mat); m.name = name; return m; };
const texture = (canvas, srgb, aniso) => {
  const t = new THREE.CanvasTexture(canvas);
  t.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace;
  t.anisotropy = aniso;
  return t;
};

// ---------------------------------------------------------------------------------------------
// the steel ring

/**
 * Engraved wording, as on the AB0139's back: the reference and water resistance at 12, the chronometer line down
 * the 3 o'clock side and the origin down the 9 o'clock side, every letter's top toward the glass. Two small jets fly
 * clockwise after the chronometer line. The real back also carries a serial number at 6: each watch's own, so left off.
 * Each line: the text, the clock angle of its middle as seen from behind, and the degrees of band it fills.
 */
const ENGRAVING = {
  top: 'AB0139  ·  3 BAR',
  right: 'CERTIFIE CHRONOMETRE',
  left: 'MANUFACTURE EN SUISSE',
};
const LINES = [['top', 0, 40], ['right', 86, 88], ['left', 268, 95]];
const CAP = 1.15;                // height of the capitals, mm
/** One jet, nose along +X, and where the two fly: [clock angle, radius, degrees off the ring's own direction] [P: aBlogtoWatch's back]. */
const JET = [[0.62, 0], [0.22, 0.08], [-0.12, 0.5], [-0.32, 0.5], [-0.18, 0.1], [-0.42, 0.2], [-0.5, 0.2], [-0.44, 0], [-0.5, -0.2], [-0.42, -0.2], [-0.18, -0.1], [-0.32, -0.5], [-0.12, -0.5], [0.22, -0.08]];
const JETS = [[143.5, 15.5, 6], [145.4, 14.75, 6]];

/**
 * The kit's mmCanvas (millimetres from the centre, +Y up), but drawn by the processor: a canvas kept on the
 * graphics card can come back blank when the card is short of memory, and the wording would be gone.
 */
function mmCanvas(size, half) {
  const c = document.createElement('canvas');
  c.width = c.height = size;
  const x = c.getContext('2d', { willReadFrequently: true });
  const k = size / (2 * half);
  x.setTransform(k, 0, 0, -k, size / 2, size / 2);
  return { c, x, k };
}

function engraving(aniso) {
  const r = (BAND[0] + BAND[1]) / 2;
  const draw = (size, base, cut, grain) => {
    const { c, x } = mmCanvas(size, RING_HALF);
    x.fillStyle = base; x.fillRect(-RING_HALF, -RING_HALF, 2 * RING_HALF, 2 * RING_HALF);
    if (grain) {
      // circular graining
      const rnd = rng(7);
      for (let i = 0; i < 2600; i++) {
        const r = 12.6 + rnd() * 5.2, a = rnd() * TAU, len = 0.2 + rnd() * 0.9, v = rnd();
        x.strokeStyle = v < 0.5 ? `rgba(255,255,255,${0.05 + 0.12 * rnd()})` : `rgba(0,0,0,${0.04 + 0.1 * rnd()})`;
        x.lineWidth = 0.03 + rnd() * 0.04;
        x.beginPath(); x.arc(0, 0, r, a, a + len); x.stroke();
      }
    }
    x.fillStyle = cut;
    for (const [at, far, lean] of JETS) {
      const a = at * DEG, dir = -a - lean * DEG, c = Math.cos(dir), s = Math.sin(dir);   // clockwise along the ring
      x.beginPath();
      JET.forEach(([f, w], i) => x[i ? 'lineTo' : 'moveTo'](far * Math.sin(a) + f * c - w * s, far * Math.cos(a) + f * s + w * c));
      x.closePath(); x.fill();
    }
    for (const [key, at, span] of LINES) arcLetters(x, ENGRAVING[key], r, at, CAP, { weight: 500, inward: true, fit: span * DEG * r });
    return c;
  };
  return {
    map: texture(draw(2048, '#e9eaec', '#4a4d52', true), true, aniso),
    bump: texture(draw(2048, '#ffffff', '#000000', false), false, aniso),
  };
}

function ring(M, aniso) {
  const out = [];
  // twelve flats for the case back wrench: the round outline cut off by a twelve-sided one, a little inside it
  const step = TAU / FLATS;
  const flat = (r, z, phi) => {
    const off = ((phi % step) + step) % step - step / 2, k = Math.min(1, Math.max(0, (z - 0.06) / 0.1));
    return [r - k * Math.max(0, r - 17.02 / Math.cos(off)), z];
  };
  const wall = lathe([[[D.backR, -0.03], [D.backR, 0.7]]], { segs: 360, mod: flat });
  const chamfer = lathe([
    [[D.backR, 0.7], [BAND[1], 1.1]],
    [[BAND[0], 1.86], [BAND[0] - 0.32, DEPTH]],
    [[BAND[0] - 0.32, DEPTH], [D.windowR, DEPTH]],
    [[D.windowR, DEPTH], [D.windowR, 0.9]],
  ], { segs: 360, mod: (r, z, phi) => (r > BAND[1] - 0.01 ? flat(r, z, phi) : [r, z]) });
  out.push(mesh(wall, M.brushed, 'case back wall'), mesh(chamfer, M.polished, 'case back bevels'));

  const tex = engraving(aniso);
  const band = planarUV(lathe([[[BAND[1], 1.1], [BAND[0], 1.86]]], { segs: 240 }), RING_HALF);
  const bandMat = new THREE.MeshPhysicalMaterial({
    color: 0xc9cbce, metalness: 1, roughness: 0.3, map: tex.map, bumpMap: tex.bump, bumpScale: 1.6,
  });
  out.push(mesh(band, bandMat, 'case back engraving'));
  return out;
}

// ---------------------------------------------------------------------------------------------

export function buildBack({ M, report, frozen = false }) {
  const group = new THREE.Group();
  group.name = 'case back';
  group.rotation.y = Math.PI;
  const aniso = M.maxAniso;

  for (const m of ring(M, aniso)) group.add(m);
  const works = buildMovement({ M, frozen });
  group.add(works.group);

  // flat sapphire window
  const glass = mesh(lathe([[[D.windowR, 1.66], [0, 1.66]]], { segs: 96 }), M.crystal, 'case back window');
  glass.renderOrder = 20;
  group.add(glass);

  // The balance beats with the clock, the rotor hangs toward the bottom of the screen, and the chronograph
  // parts follow the stopwatch (`chrono`, from the hands).
  const tick = (date, dt, camera, chrono) => works.tick(date, dt, camera, chrono);

  report.back = { engraving: ENGRAVING, flats: FLATS, movement: works.text };
  return { group, tick, rotor: works.rotor };
}
