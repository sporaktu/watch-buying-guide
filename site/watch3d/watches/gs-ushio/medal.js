// The medallion sunk in the case back: a raised lion, "Grand Seiko" on an arc and three stars on a pebbled ground, inside a
// bright sloping rim. The lion was read point by point off the maker's picture of the back, laid flat (scale from the six
// key notches); the letters are the dial's own blackletter (emblem.js), set one by one at the angles read off the same
// picture. Seen from behind with 12 up: x right, y up, z out of the back towards the reader.
import * as THREE from '../../vendor/three.module.js';
import { lathe, merge } from '../../kit/geo.js';
import { mmCanvas } from '../../kit/type.js';
import { plate } from '../../kit/finishes.js';
import { D } from './dims.js';
import { WORD } from './emblem.js';
import { pebbleMap, PEBBLE_MM } from './pebble.js';

/** Each piece [outline, ...holes], hundredths of a mm from the medallion's middle, y up. */
const LION = [
  // head
  [[-104,271,-93,272,-68,268,-36,270,-20,268,-3,262,36,260,64,257,64,252,44,221,46,215,77,192,75,186,64,176,20,165,11,159,-11,133,-32,115,-64,102,-103,97,-118,100,-139,110,-164,117,-161,137,-156,144,-139,146,-130,140,-116,135,-100,136,-84,144,-81,150,-89,156,-103,157,-136,160,-157,166,-186,177,-207,193,-218,205,-218,214,-211,221,-196,225,-178,223,-168,216,-186,212,-193,207,-194,199,-188,190,-171,182,-136,177,-100,178,-80,184,-78,190,-84,197,-103,203,-115,202,-118,208,-121,216,-126,225,-125,239,-118,253], [-60,248,-49,252,-50,259,-43,263,-32,259,-22,248,-29,240,-45,237,-55,240]],
  // mane
  [[-168,94,-161,93,-139,87,-114,80,-93,79,-64,84,-36,93,-11,109,14,132,32,146,68,153,89,166,100,184,98,198,89,210,75,221,86,250,93,260,107,263,122,255,136,237,147,209,147,200,132,169,130,123,122,80,113,27,104,-13,91,-52,82,-75,82,-96,88,-125,86,-150,75,-177,39,-178,25,-184,-3,-198,-61,-205,-100,-216,-125,-223,-143,-222,-155,-214,-175,-198,-207,-189,-239,-175,-253,-153,-271,-132,-278,-118,-273,-96,-286,-73,-282,-74,-257,-56,-186,27,-180,41,-187,55,-200,66]],
  // raised paw
  [[-271,152,-266,144,-268,128,-268,91,-253,77,-218,57,-209,37,-216,27,-286,-45,-288,-34,-289,12,-293,27,-303,37,-334,52,-331,73,-334,91,-343,100,-353,105,-348,109,-336,115,-323,109,-313,104,-310,109,-316,118,-328,128,-321,133,-300,130,-291,132,-290,137,-300,144,-315,152,-303,159,-289,162,-278,158]],
  // fore leg
  [[-270,-178,-257,-194,-218,-218,-187,-223,-207,-236,-253,-264,-309,-296,-311,-303,-305,-321,-291,-336,-291,-361,-277,-375,-296,-380,-303,-364,-309,-359,-314,-362,-309,-391,-325,-394,-334,-389,-337,-368,-343,-361,-348,-362,-353,-378,-352,-389,-362,-382,-366,-371,-362,-357,-352,-339,-355,-321,-368,-300,-366,-275,-343,-243,-300,-200]],
  // far leg
  [[-84,-284,-55,-289,-21,-300,7,-303,22,-325,43,-353,22,-364,13,-386,11,-414,11,-461,-21,-470,-64,-487,-78,-507,-82,-528,-93,-530,-102,-525,-99,-500,-105,-491,-116,-498,-121,-518,-132,-514,-141,-503,-130,-484,-137,-477,-152,-486,-159,-491,-164,-482,-162,-468,-146,-452,-128,-448,-107,-453,-64,-444,-66,-418,-75,-396,-89,-371,-96,-336,-102,-309]],
  // chip
  [[36,-303,54,-307,70,-346,54,-332]],
  // haunch and tail
  [[-96,-237,-64,-232,-3,-225,22,-209,50,-198,68,-200,82,-211,93,-200,107,-164,111,-136,113,-116,109,-106,136,-125,174,-150,204,-188,219,-218,231,-245,240,-250,261,-254,295,-267,329,-275,367,-273,383,-266,400,-248,404,-231,396,-207,375,-180,337,-150,284,-114,257,-85,238,-51,229,-9,231,18,240,48,261,71,280,78,305,80,322,94,356,98,386,94,405,78,416,64,371,71,369,62,379,52,400,25,386,25,358,35,351,31,356,18,369,-1,356,4,326,25,307,44,299,56,284,59,269,54,253,37,246,14,246,-17,253,-47,276,-81,314,-115,356,-146,398,-180,417,-207,421,-231,413,-258,390,-283,371,-291,329,-288,284,-279,238,-274,233,-279,229,-298,223,-319,231,-338,261,-366,266,-378,263,-389,250,-412,242,-438,238,-511,212,-516,189,-528,162,-556,151,-560,136,-552,144,-535,138,-533,122,-542,111,-537,117,-522,109,-519,94,-529,86,-520,96,-503,115,-497,136,-507,174,-495,176,-389,147,-383,117,-372,101,-355,90,-332,81,-298,76,-280,33,-278,-14,-275,-53,-268,-75,-255]],
];
const LETTERS_R = 5.15, LETTERS_K = 1.42;     // [R] radius of the letters' middle line; their size against the dial's
const LETTERS_AT = [-72.9, -59.6, -44.5, -31.8, -13.3, 19.5, 35.9, 46.9, 46.9, 58.7, 72.4];   // [R] clock angle of each glyph of WORD (the i is two)
const STARS_AT = [-90, 0, 90], STAR = { at: 5.03, r: 0.42, in: 0.17 };                         // [R]
const DEG = Math.PI / 180;

const pairs = (l, k) => { const out = []; for (let i = 0; i < l.length; i += 2) out.push([l[i] * k, l[i + 1] * k]); return out; };
const round = (p, r, deg) => { const c = Math.cos(deg * DEG), s = Math.sin(deg * DEG); return p.map(([x, y]) => [x * c + (y + r) * s, (y + r) * c - x * s]); };

const HALF = 6.5, GRAIN = 0.62 * PEBBLE_MM;   // half the square of the ground's shading, mm; [R] the ground's grains are finer than the lume's

/** { top, edge, ground, rim, outlines }: geometries, the relief's tops at `top` and the ground at `floor`. */
export function medalParts({ face, top, floor }) {
  const outlines = LION.map((piece) => piece.map((l) => pairs(l, 0.01)));   // each [outline, ...holes]
  const relief = LION.map((piece) => plate(pairs(piece[0], 0.01), { holes: piece.slice(1).map((h) => pairs(h, 0.01)), z0: floor - 0.02, z1: top, bevel: 0.035, holeBevel: 0.03, steps: 1 }));
  WORD.forEach((glyph, i) => {
    const x = pairs(glyph[0], 1).map((p) => p[0]), stem = i === 8 ? pairs(WORD[7][0], 1).map((p) => p[0]) : x;     // the point stays over its stem
    const mid = (Math.min(...stem) + Math.max(...stem)) / 2, put = (l) => round(pairs(l, 1).map(([a, b]) => [(a - mid) * 0.001 * LETTERS_K, b * 0.001 * LETTERS_K]), LETTERS_R, LETTERS_AT[i]);
    outlines.push(glyph.map(put));
    relief.push(plate(put(glyph[0]), { holes: glyph.slice(1).map(put), z0: floor - 0.02, z1: top, bevel: 0.03, holeBevel: 0.03, steps: 1 }));
  });
  for (const a of STARS_AT) {
    const p = Array.from({ length: 10 }, (_, i) => { const q = i % 2 ? STAR.in : STAR.r, t = i * 36 * DEG; return [q * Math.sin(t), q * Math.cos(t)]; });
    outlines.push([round(p, STAR.at, a)]);
    relief.push(plate(round(p, STAR.at, a), { z0: floor - 0.02, z1: top, bevel: 0.03, steps: 1 }));
  }
  const ground = new THREE.CircleGeometry(D.backMedalR + 0.02, 96), p = ground.attributes.position;
  ground.setAttribute('uv1', ground.attributes.uv.clone());
  for (let i = 0; i < p.count; i++) {
    ground.attributes.uv.setXY(i, p.getX(i) / GRAIN, p.getY(i) / GRAIN);
    ground.attributes.uv1.setXY(i, 0.5 + p.getX(i) / (2 * HALF), 0.5 + p.getY(i) / (2 * HALF));
  }
  ground.translate(0, 0, floor);
  return {
    top: merge(relief.map((r) => r.top)), edge: merge(relief.map((r) => r.edge)), ground, outlines,
    rim: lathe([[[D.backRimR, face], [D.backRimR - 0.1, face - 0.02]], [[D.backRimR - 0.1, face - 0.02], [D.backMedalR + 0.1, floor + 0.12]], [[D.backMedalR + 0.1, floor + 0.12], [D.backMedalR, floor - 0.02]]], { segs: 160 }),
  };
}

/** The pebbled ground: bright metal, blasted, that glitters grain by grain, dark where the relief stands on it. */
export function pebbledGround(F, outlines) {
  const m = F.again(F.tiBlast.clone(), 'ti'), { c, x, k } = mmCanvas(1024, HALF);
  x.fillStyle = '#fff'; x.fillRect(-HALF, -HALF, 2 * HALF, 2 * HALF);
  for (const [blur, a] of [[0.34, 0.5], [0.1, 0.75]]) {
    x.fillStyle = '#1b1a18'; x.shadowColor = `rgba(16,15,14,${a})`; x.shadowBlur = blur * k; x.shadowOffsetX = 0.03 * k; x.shadowOffsetY = 0.05 * k;
    for (const o of outlines) { x.beginPath(); for (const l of o) { l.forEach((q, i) => (i ? x.lineTo(...q) : x.moveTo(...q))); x.closePath(); } x.fill('evenodd'); }
  }
  const map = new THREE.CanvasTexture(c); map.colorSpace = THREE.SRGBColorSpace; map.channel = 1; map.anisotropy = 8;
  m.name = 'pebbled ground'; m.color.set(0xaba8a2); m.roughness = 0.5; m.metalness = 1; m.map = map;
  m.normalMap = pebbleMap(11); m.normalScale = new THREE.Vector2(0.55, 0.55);
  return m;
}

/** The relief's tops: lapped, but not a mirror, so they stay paler than the ground. */
export function reliefTop(F) {
  const m = F.again(F.tiMirror.clone(), 'ti'); m.envMap = F.room;      // the pale room: these tops face straight back
  m.name = 'lapped relief'; m.color.set(0xd9d6d0); m.roughness = 0.2;
  return m;
}
