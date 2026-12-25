// The two versions Grand Seiko sells, both Spring Drive U.F.A. on the titanium bracelet at one price. Only colors differ: the
// dial's paint, the flange round it, and the ceramic insert. The first is the watch the page is about.
// [R] every color: medians of the maker's front picture of that reference, laid flat (research/watch3d/gs-ushio.md, "Colors").
//   dial: [middle of the disc, its edge, a lit crest, a trough]     flange: the ring that carries the minute track
//   insert: the ceramic in even light
export const MODELS = [
  { ref: 'SLGB023', dial: 'blue', paint: ['#2c364b', '#131a28', '#54668a', '#1c2331'], flange: '#1f2436', insert: 0x0d1930 },
  { ref: 'SLGB025', dial: 'green', paint: ['#5d6863', '#1b2522', '#96a69f', '#454e4a'], flange: '#29312f', insert: 0x25342d },
];
// What the options panel offers (kit/options.js, kit/picker.js): the one choice there is.
export const AXES = [{ id: 'dial', name: 'Dial and bezel', choices: [
  { id: 'blue', name: 'Blue', swatch: '#1f3a72', phrase: 'blue dial and bezel' },
  { id: 'green', name: 'Green', swatch: '#2d5a48', phrase: 'green dial and bezel' },
] }];

export const modelOf = (ref) => MODELS.find((m) => m.ref === ref) || MODELS[0];
