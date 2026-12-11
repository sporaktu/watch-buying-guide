// The Resolute III's own finishes, beside the kit's steels (M): the gloss white lacquer of its dial, the black of its
// hands and print, the ice-blue Super-LumiNova of its numerals and hands, the burnt orange of its seconds hand, the
// bronze of its crown cap, and the leathers of its straps. One place, so that parts built separately match.
// A part that needs a map of its own (the dial's print, a leather's grain) clones the material here and adds the map;
// it does not change the colour, metalness or roughness. If a finish reads wrong in a part, say so; do not retune it
// in the part.
//
// Lume, for the site's night view: every material of a part that glows in the dark carries
//   userData.lume = { color: '#hex', strength: 0..1 }
// (the colour it glows, and how brightly beside the brightest part). A clone keeps it (three.js copies userData);
// a lume part must always have a lume material of its own, never the paint's or the metal's under it.
import * as THREE from '../../vendor/three.module.js';

// Colours as sRGB hex. Where each was sampled is in the research file (research/watch3d/farer-resolute-iii.md).
export const COL = {
  white: 0xf3f5f6,        // the dial's polished white lacquer
  ink: 0x0f1317,          // black print on the dial, and the black tops of the numerals: matt
  black: 0x0a0e13,        // the hour and minute hands: gloss black, a breath of blue in it
  lumeDay: 0xd4e7ee,      // the hands' lume by day: a very pale ice blue
  lumeBlock: 0xbdd9de,    // the numerals' Lumicast blocks by day, seen as their walls: ice blue, deeper than the hands'
  orange: 0xd64600,       // the seconds hand: burnt orange (deeper than the photo's #ff5a0a: the studio's white washes it)
  bronze: 0xb48c6b,       // the crown's cap: solid bronze, pink-brown
  copper: 0xb9795a,       // the lettering on the rotor: a copper-coloured print
  // The glow, for the night view (Super-LumiNova Grade X2, ice blue): blue-cyan in Farer's own lume picture.
  glowHands: '#62dcf8',
  glowBlocks: '#45d0f0',
  // The straps. petrol: Farer's "Octane Petrol" granolo leather, the strap its own pictures show the watch on.
  petrol: 0x274449, petrolDeep: 0x0a2026, petrolThread: 0x3c524a, petrolEdge: 0x0c252c,
  // black granolo
  blackLeather: 0x212225, blackDeep: 0x09090a, blackThread: 0x1c1d20, blackEdge: 0x0d0d0e,
  // brown suede, as in Farer's side and back pictures
  suede: 0x6f4e3b, suedeDeep: 0x3a2412, suedeThread: 0x7d5a3a, suedeEdge: 0x3c2616, suedeNap: 0xc79a6c,
  // grey suede ("Gull Grey"), the strap the press pictures of the white watch show
  grey: 0x767269, greyDeep: 0x38352f, greyThread: 0x76726a, greyEdge: 0x5e5a52, greyNap: 0xb9b4a8,
  lining: 0x98765e,       // the tan lining of all three, stamped FARER UNIVERSAL and LEATHER
  liningDeep: 0x7d5d49,   // the same in the stamps and the stitch holes
  liningThread: 0xb39a80, // the stitching where it shows on the lining: tan on every strap
};

/** The strap's looks, by id (index.js's STRAPS): the colours strap.js paints between. nap: a suede's sheen at grazing angles. */
export const LEATHERS = {
  petrol: { kind: 'granolo', leather: COL.petrol, deep: COL.petrolDeep, thread: COL.petrolThread, edge: COL.petrolEdge },
  black: { kind: 'granolo', leather: COL.blackLeather, deep: COL.blackDeep, thread: COL.blackThread, edge: COL.blackEdge },
  suede: { kind: 'suede', leather: COL.suede, deep: COL.suedeDeep, thread: COL.suedeThread, edge: COL.suedeEdge, nap: COL.suedeNap },
  grey: { kind: 'suede', leather: COL.grey, deep: COL.greyDeep, thread: COL.greyThread, edge: COL.greyEdge, nap: COL.greyNap },
};

/** The leather of one strap, made afresh for each so a strap swap frees its own. look: a key of LEATHERS. */
export function leatherFinish(look) {
  const L = LEATHERS[look] || LEATHERS.petrol, suede = L.kind === 'suede';
  return {
    // Granolo: a pebble-grained calf with a soft sheen. Suede: no shine at all, and a nap that lightens a little at
    // grazing angles. (specularIntensity: the studio is white all round, and a full mirror-like 4% of it would put a
    // grey veil over leathers this dark.)
    leather: suede
      ? new THREE.MeshPhysicalMaterial({ color: L.leather, metalness: 0, roughness: 0.96, specularIntensity: 0.3, sheen: 0.3, sheenRoughness: 0.6, sheenColor: new THREE.Color(L.nap) })
      : new THREE.MeshPhysicalMaterial({ color: L.leather, metalness: 0, roughness: 0.58, specularIntensity: 0.35, clearcoat: 0.06, clearcoatRoughness: 0.5 }),
    leatherEdge: new THREE.MeshPhysicalMaterial({ color: L.edge, metalness: 0, roughness: suede ? 0.95 : 0.5, specularIntensity: suede ? 0.3 : 0.5 }),
    lining: new THREE.MeshStandardMaterial({ color: COL.lining, metalness: 0, roughness: 0.88 }),
    thread: new THREE.MeshPhysicalMaterial({ color: L.thread, metalness: 0, roughness: 0.85, specularIntensity: 0.4 }),
    liningThread: new THREE.MeshStandardMaterial({ color: COL.liningThread, metalness: 0, roughness: 0.85 }),
  };
}

export function makeFinish(M) {
  const F = {};
  // The dial: white lacquer polished to a gloss. The colour is the lacquer; the clear coat is the polish, which shows
  // the lamps as soft bright patches without washing the white out.
  F.lacquer = new THREE.MeshPhysicalMaterial({
    color: COL.white, metalness: 0, roughness: 0.5, clearcoat: 1, clearcoatRoughness: 0.035, envMapIntensity: 0.9,
  });
  // Matt black: the dial's print where it is built rather than painted, and the black tops printed on the numerals.
  F.ink = new THREE.MeshPhysicalMaterial({ color: COL.ink, metalness: 0, roughness: 0.7, specularIntensity: 0.35 });
  // The hour and minute hands: gloss black lacquer over metal.
  F.black = new THREE.MeshPhysicalMaterial({
    color: COL.black, metalness: 0, roughness: 0.34, clearcoat: 0.55, clearcoatRoughness: 0.08,
  });
  // The hands' lume: a matt pale fill.
  F.lume = new THREE.MeshStandardMaterial({ color: COL.lumeDay, metalness: 0, roughness: 0.7 });
  F.lume.userData.lume = { color: COL.glowHands, strength: 1 };
  // The numerals' blocks: ceramic mixed with Super-LumiNova, smooth and faintly glassy.
  F.lumeBlock = new THREE.MeshPhysicalMaterial({ color: COL.lumeBlock, metalness: 0, roughness: 0.5, clearcoat: 0.25, clearcoatRoughness: 0.3 });
  F.lumeBlock.userData.lume = { color: COL.glowBlocks, strength: 0.85 };
  // The seconds hand: orange lacquer, semi-gloss.
  F.orange = new THREE.MeshPhysicalMaterial({ color: COL.orange, metalness: 0, roughness: 0.6, specularIntensity: 0.4 });
  // Bronze: the crown cap's field is fine satin, the raised A on it polished.
  F.bronze = new THREE.MeshPhysicalMaterial({ color: COL.bronze, metalness: 1, roughness: 0.4 });
  F.bronzeBright = new THREE.MeshPhysicalMaterial({ color: COL.bronze, metalness: 1, roughness: 0.14 });
  // The white ring under the crystal's upright wall (see dims.js, seat): the box crystal's edge shows the dial's white.
  F.seat = new THREE.MeshStandardMaterial({ color: 0xe6eaec, metalness: 0, roughness: 0.6 });
  // Leather, for a part built without a strap's own (index.js gives each strap leatherFinish(look) over these).
  Object.assign(F, leatherFinish('petrol'));
  return F;
}
