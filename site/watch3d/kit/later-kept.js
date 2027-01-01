// The parts of a movement that a picture of the front needs, by their names, for kit/later.js: they are in the watch from the first picture on.
// Nearly all of them show through cracks a pixel or two wide, between a case and its bezel or beside the crown. `true`: the whole movement
// shows, through a dial that is cut open. Found by taking each part out of each view of the front, by itself and on the wrist, at three sizes
// of the window. tools/later-check.mjs fails on a name that no part has and, in a browser, when the front is not the same picture before the
// rest has come and after.
export const KEPT = {
  'alpine-eagle-41': ['movement-edge', 'movement-holder', 'movement-shadow', 'rotor-bevel', 'rotor-polished'],
  'anordain-model-1-porcelain': ['movement blue', 'movement drum'],
  'cape-cod-41': ['movement hold'],
  'formex-aria': ['hairspring', 'movement bevel', 'movement wall', 'rotor wall'],
  'formex-essence-39-white': ['rotor'],
  'hermes-h08': ['balance', 'balance spring', 'caliber edge', 'caliber frost', 'caliber gold', 'rotor edge', 'rotor ray'],
  'horage-decaflux': ['movement wall', 'rotor edges'],
  'horage-supersede': ['movement-floor', 'movement-holder', 'movement-screw', 'movement-wall'],
  'horage-supersede-dual-time': ['movement-floor', 'movement-wall'],
  'navitimer': ['movement polish', 'movement ring', 'rotor edges'],
  'nomos-ludwig-38-enamel': ['movement drum'],
  'octo-finissimo': ['movement wall'],
  'oris-propilot-x-115': true,
  'patek-5172g': ['hammers, calibre polish', 'plate, calibre polish'],
  'serpenti-tubogas': ['movement wall', 'rotor wall'],
  'sinn-104': ['rotor edges'],
  'sinn-903-jubilaeum': ['movement dark', 'movement steel'],
  'stowa-marine-41': ['movement, blue', 'movement, dark', 'movement, edge'],
};
