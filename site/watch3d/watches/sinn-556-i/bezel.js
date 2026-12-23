// The fixed bezel, the sapphire flush with its top, and the steel ring between the dial and the glass.
import * as THREE from '../../vendor/three.module.js';
import { TAU, lathe, arc, flatRing, merge, gridGeo } from '../../kit/geo.js';
import { D } from './dims.js';
import { widest } from './finish.js';

const mesh = (g, m, name, shadow = true) => { const o = new THREE.Mesh(g, m); o.name = name; o.castShadow = o.receiveShadow = shadow; return o; };

/** The brushed ring round the dial mirrors every mark beside it as a pale bar [R]. The studio's steel cannot mirror the
 *  dial, so the bars are painted on it: a strip of colour, and beside it how metallic each place is. */
function ringMaps(aniso, mark, hour, w) {
  const h = 8, paint = (base, bar) => {
    const c = document.createElement('canvas'); c.width = w; c.height = h;
    const x = c.getContext('2d'); x.fillStyle = base; x.fillRect(0, 0, w, h); x.fillStyle = bar;
    for (let k = 0; k < 60; k++) {
      const wide = (k % 5 ? mark.w - 0.02 : hour.w) / (TAU * D.dialR) * w, at = k / 60 * w;
      for (const o of [0, w]) x.fillRect(at + o - wide / 2, 0, wide, h);
    }
    const t = new THREE.CanvasTexture(c); t.wrapS = THREE.RepeatWrapping; t.anisotropy = aniso; return t;
  };
  const map = paint('#6f6b67', '#cfccc6'); map.colorSpace = THREE.SRGBColorSpace;
  return { map, metalnessMap: paint('#ffffff', '#555555') };
}

export async function buildBezel({ M, F, look, renderer }) {
  const group = new THREE.Group();
  group.name = 'bezel';
  const t = D.glassTop, e = 0.07;
  // from the inner edge over the flat ring, down the slope and the upright band: circular satin all the way
  const steel = lathe([
    [[D.bezelIn, t - 1.2], [D.bezelIn, t - e]], arc(D.bezelIn + e, t - e, e, Math.PI, Math.PI / 2, 4),
  ].map(r => r.slice().reverse()).concat([
    [[D.bezelFlat, t], [D.bezelIn + e, t]],
    [[D.bezelR - 0.03, D.bezelSlopeZ + 0.02], [D.bezelFlat + 0.04, t - 0.035], [D.bezelFlat, t]],
    [[D.bezelR, D.bezelZ0 + 0.06], [D.bezelR, D.bezelSlopeZ - 0.04], [D.bezelR - 0.03, D.bezelSlopeZ + 0.02]],
    [[16.0, D.bezelZ0], [D.bezelR - 0.06, D.bezelZ0], [D.bezelR, D.bezelZ0 + 0.06]],
  ]), { segs: 720 });     // fine steps: the satin's highlight is worked out a triangle at a time
  group.add(mesh(steel, F.steel, 'bezel ring'));

  // the ring round the dial, leaning out as it rises
  const aniso = M.maxAniso || 8, segs = 240, H = 6;
  const ring = gridGeo(H + 1, segs, (i, j, o) => {
    const a = TAU * j / segs, f = i / H, r = D.dialR - 0.03 + (D.rehautR - D.dialR + 0.03) * f;
    o[0] = r * Math.sin(a); o[1] = r * Math.cos(a); o[2] = D.dialZ - 0.05 + (D.rehautZ - D.dialZ + 0.05) * f;
  }, (i, j, o) => { o[0] = j / segs; o[1] = i / H; }, { closedJ: true, flip: true });
  const rehaut = new THREE.MeshPhysicalMaterial({ color: 0xffffff, metalness: 1, roughness: 0.4, envMapIntensity: 0.8, ...ringMaps(aniso, look.mark, look.hour, widest(renderer)) });
  group.add(mesh(ring, rehaut, 'dial ring', false));

  // the crystal's seat: a thin bright line, then the dark seal seen through the crystal's edge
  group.add(mesh(merge([flatRing(D.rehautR - 0.01, 15.97, D.rehautZ, { segs: 200, planar: false }), lathe([[[15.97, D.rehautZ - 0.1], [15.97, D.rehautZ]]], { segs: 200 })]), M.polished, 'dial seat', false));
  const seal = lathe([[[D.bezelIn + 0.02, 5.2], [D.bezelIn + 0.02, t - 0.22], [16.2, t - 0.22]].reverse(), [[15.96, 5.6], [D.bezelIn + 0.03, 5.6]].reverse()], { segs: 160 });
  const dark = F.deep.clone(); dark.side = THREE.DoubleSide;
  group.add(mesh(seal, dark, 'dial seal', false));
  // the crystal's edge shows each hour marker once more, as a short white bar [R]
  const bars = [];
  for (let k = 0; k < 12; k++) {
    const a = k * TAU / 12, half = 0.75 / 16.3;
    bars.push(gridGeo(2, 9, (i, j, o) => { const r = 16.2 + 0.13 * i, b = a - half + 2 * half * j / 8; o[0] = r * Math.sin(b); o[1] = r * Math.cos(b); o[2] = t - 0.2; }, (i, j, o) => { o[0] = i; o[1] = j / 8; }, { flip: false }));
  }
  const glint = F.white.clone(); glint.side = THREE.DoubleSide;
  group.add(mesh(merge(bars), glint, 'marker glints', false));

  // sapphire, flat, coated on both sides: only its reflections are drawn
  const r = D.glassR, c = 0.12;
  const outer = lathe([[[r, t - 0.5], [r, t - c]], [[r, t - c], [r - c, t]], [[r - c, t], [0, t]]], { segs: 120 });
  const inner = lathe([[[D.rehautR, t - D.glassThick], [0, t - D.glassThick]]], { segs: 96 });
  const o1 = mesh(outer, F.glass, 'crystal', false), o2 = mesh(inner, F.glassInner, 'crystal inside', false);
  o1.renderOrder = 11; o2.renderOrder = 10;
  group.add(o1, o2);
  return { group };
}
