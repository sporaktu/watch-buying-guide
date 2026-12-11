// This watch's own materials: the ivory lume dial, the navy print and hands, the reds and blues of the date scale, the
// bronze crown cap, and the straps. The steel is the kit's (M.polished, M.brushed, M.satin), unchanged.
// Colours are sRGB, measured on the maker's renders (research/watch3d/farer-pembroke-iii.md).
//
// Lume. Every part that glows on the real watch has its OWN material, apart from the paint beside or under it, and
// that material carries userData.lume = { color, strength }: the colour of its glow and how bright it is, 0 to 1.
// The site's night view reads it; nothing here lights anything. On this watch, by the maker's lume picture: the whole
// flat face of the dial (Super-LumiNova X1, green), the hour and minute hands' panels (brighter), and the seconds
// hand's disc (BGW9, blue-white). The print, the sloped date ring, the date hand and the emblem are paint.
import * as THREE from '../../vendor/three.module.js';

export const COL = {
  // The first six are set so that the model, in the kit's studio and under its crystal, reads as the maker's render
  // does at the same places (the render gives ivory #dfcbb2, ink #002842, hand frames #070e16, panels #c6b29d): the
  // render's own values, used as paint, came out about a tenth too light.
  ivory: '#d1bea7',        // the dial's flat face
  ivoryRing: '#e3d4c0',    // the sloped ring reads lighter than the face
  navy: '#001a30',         // all print on the flat face
  navyHand: '#06121f',     // the hands' frames and hubs: nearer black
  dateBlue: '#01508d',     // date numerals 1 to 27
  dateRed: '#bd0103',      // date numerals 28 to 31
  tipRed: '#ce0207',       // the date hand's A
  tipBlue: '#1a5fae',      // the seconds hand's painted tip
  lumePanel: '#cbbba6',    // hour and minute hands' panels by day: a little greyer than the dial
  lumeDisc: '#e0d2bd',     // the seconds hand's disc by day: the dial's colour
  bronze: '#b98b6b',       // the crown's cap: a pale, pinkish frosted bronze on the press pictures
  // glow colours, from the lume render
  glowDial: '#2fe39a',
  glowHands: '#b4ffd9',
  glowDisc: '#a9ecff',
};

/** The straps' looks. cloth/leather/suede decide the surface strap.js bakes; colours are measured on the renders. */
export const STRAP_COL = {
  sailcloth: { kind: 'cloth', top: '#1b2532', deep: '#0d141d', thread: '#34435a', edge: '#0c1118', lining: '#141a22' },
  tan: { kind: 'leather', top: '#97543c', deep: '#6e3a28', thread: '#c89a72', edge: '#5a2f20', lining: '#b08a68' },
};

const lin = (hex) => new THREE.Color(hex);

/** The finish of one strap: its top surface, painted edge, lining and thread. strap.js clones these to add its maps. */
export function strapFinish(look) {
  const c = STRAP_COL[look] || STRAP_COL.sailcloth;
  const cloth = c.kind === 'cloth';
  return {
    strapKind: c.kind,
    strapTop: new THREE.MeshPhysicalMaterial({
      color: lin(c.top), roughness: cloth ? 0.72 : 0.5, metalness: 0,
      sheen: cloth ? 0.5 : 0, sheenRoughness: 0.5, sheenColor: lin(cloth ? '#5a6f8f' : '#000000'),
      clearcoat: cloth ? 0 : 0.18, clearcoatRoughness: 0.5,
    }),
    strapEdge: new THREE.MeshStandardMaterial({ color: lin(c.edge), roughness: 0.55, metalness: 0 }),
    strapLining: new THREE.MeshStandardMaterial({ color: lin(c.lining), roughness: 0.8, metalness: 0 }),
    strapThread: new THREE.MeshStandardMaterial({ color: lin(c.thread), roughness: 0.7, metalness: 0 }),
  };
}

/** F: this watch's materials, made once per build. Parts clone one before giving it a map of their own. */
export function makeFinish(M) {
  const matte = (hex, roughness = 0.8) => new THREE.MeshStandardMaterial({ color: lin(hex), roughness, metalness: 0 });
  const F = {
    // The dial's flat face: lume all over. dial.js gives a clone its grain; the print lies on it as its own layer.
    dialLume: matte(COL.ivory, 0.86),
    // The sloped date ring: the same ivory as paint, no lume.
    ringPaint: matte(COL.ivoryRing, 0.8),
    // Navy: print (matte, a little raised) and the hands' lacquer (smoother, it takes a soft highlight).
    navyPrint: matte(COL.navy, 0.6),
    navyHand: new THREE.MeshPhysicalMaterial({ color: lin(COL.navyHand), roughness: 0.42, metalness: 0, clearcoat: 0.25, clearcoatRoughness: 0.35 }),
    dateBlue: matte(COL.dateBlue, 0.6),
    dateRed: matte(COL.dateRed, 0.6),
    tipRed: matte(COL.tipRed, 0.55),
    tipBlue: matte(COL.tipBlue, 0.5),
    ivoryHand: matte(COL.ivory, 0.7),          // the date hand's needle and washer: paint, the dial's colour
    handLume: matte(COL.lumePanel, 0.78),      // hour and minute hands' panels
    discLume: matte(COL.lumeDisc, 0.75),       // the seconds hand's disc
    bronze: new THREE.MeshPhysicalMaterial({ color: lin(COL.bronze), roughness: 0.3, metalness: 1 }),
  };
  F.dialLume.userData.lume = { color: COL.glowDial, strength: 0.7 };
  F.handLume.userData.lume = { color: COL.glowHands, strength: 1 };
  F.discLume.userData.lume = { color: COL.glowDisc, strength: 1 };
  for (const [k, m] of Object.entries(F)) m.name = `pembroke ${k}`;
  // The bronze takes the room from the kit's steel, so it is lit as the steel is.
  if (M && M.polished && M.polished.envMapIntensity !== undefined) F.bronze.envMapIntensity = M.polished.envMapIntensity;
  return F;
}
