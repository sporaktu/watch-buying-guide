// This watch's own materials. The steel is the kit's (M.polished, M.polishedAO, M.brushed, M.brushedAO, M.satin), unchanged; the
// movement's finishes come from kit/finishes.js (makeFinishes), in the files that use them.
// Colours are sRGB, measured on the maker's press pictures (research/watch3d/portugieser-automatic-42.md).
//
// Lume: none. No picture and no text of the maker's shows any on this watch, so nothing here carries userData.lume.
import * as THREE from '../../vendor/three.module.js';

export const COL = {
  dial: '#e9e9e8',        // a fine-blasted silver under clear lacquer: neutral, the maker's picture gives 228 to 248 on all three channels
  subDial: '#dcdcdb',     // the sunk sub-dials read a little darker
  ink: '#141414',         // all print, on both references
  dateDisc: '#f4f4f2',
  blue: '#1d4079',        // hands and appliques of IW501702: a satin blue, #1f4480 lit, #14305f in shade
  gold: '#edb98a',        // hands and appliques of IW501701: a pinkish yellow, gold-plated
  ceramic: '#17181a',     // the movement's black ceramic
  engravedGold: '#c08a35',// the gold in the bridges' lettering
  medallion: '#d8ab5e',
};

/** What each model wears: the metal of its hands and appliques, and its strap. Keyed by models.js's `hands`. */
export const LOOK = {
  blue: { strap: { top: '#1c2a44', deep: '#0b1220', thread: '#22314e', edge: '#0e1524', lining: '#1a1a1c' } },
  gold: { strap: { top: '#1b1b1c', deep: '#070707', thread: '#1f1f20', edge: '#0d0d0e', lining: '#1a1a1c' } },
};

const lin = (hex) => new THREE.Color(hex);

/** F: made once per build and shared by every part. Clone one before giving it a map. */
export function makeFinish(M) {
  const paint = (hex, roughness) => new THREE.MeshStandardMaterial({ color: lin(hex), roughness, metalness: 0 });
  const F = {
    // Hands and appliques. `blue` is a coat on steel: it holds a soft, wide highlight, not a mirror. `gold` is polished.
    blue: new THREE.MeshPhysicalMaterial({ color: lin(COL.blue), roughness: 0.3, metalness: 0.85, clearcoat: 0.25, clearcoatRoughness: 0.25 }),
    gold: new THREE.MeshPhysicalMaterial({ color: lin(COL.gold), roughness: 0.14, metalness: 1 }),
    ink: paint(COL.ink, 0.5),
    dateDisc: paint(COL.dateDisc, 0.6),
    // The black ceramic of the winding wheel and its pawls: half matt, with a sheen that follows its brushing.
    ceramic: new THREE.MeshPhysicalMaterial({ color: lin(COL.ceramic), roughness: 0.42, metalness: 0.1 }),
    engravedGold: new THREE.MeshPhysicalMaterial({ color: lin(COL.engravedGold), roughness: 0.32, metalness: 1 }),
  };
  F.made = Object.values(F);
  return F;
}
