// The seven dials of the Tsuyosa Automatic 40 mm: everything that tells one from another. The ids are those of models.js.
//
// A sunray dial is brushed from the middle outward, so a lamp shows on it as two pale fans, one across the other from the middle, with
// dark ground between, and the fans swing round as the watch turns. Its colours are the fit of dial.js's fan to 540 to 630 spots of
// ground on Citizen's own front of each dial (ref/maker/<ref>_Catalog.png), clear of hands, print and markers [R]. The fit is within
// 3 to 6 of 255. All fans on those pictures stand alike: darkest near 40 and 225 degrees clockwise from 12.
//   dark, pale   the ground between the fans, and in the middle of one
//   fan          how fast a fan fades to its sides: under 1 a broad one
//   side         how much more light the half toward the lamp has than the other, at the dial's edge
//   edge         how much light the ground loses toward the rim: only burgundy, which falls to #200d10 there on Citizen's front
//   grain        how strongly the brushing's strokes differ in tone
//   print        names and minute strokes
//   lume         the lume by day where it is not the white of the others; `framed`: its printed squares have a dark frame
export const FACES = {
  turquoise: { dark: '#6cacb4', pale: '#aed2d6', fan: 0.6, side: 0, grain: 0.3, print: '#070a0b' },
  yellow: { dark: '#ea9a1d', pale: '#f7b229', fan: 0.5, side: 0, grain: 0.2, print: '#0c0a07' },
  green: { dark: '#014724', pale: '#0f6c3a', fan: 1.0, side: -0.1, grain: 0.36, print: '#f2f3f2' },
  blue: { dark: '#0f2143', pale: '#1d4171', fan: 1.0, side: 0.1, grain: 0.36, print: '#f2f3f4' },
  black: { dark: '#1c1c1c', pale: '#3c3c3c', fan: 1.0, side: 0.1, grain: 0.36, print: '#f2f2f2' },
  // Citizen's front of the white dial shows no fan at all: a pale silver white, even from edge to edge, so its two tones are nearly one.
  white: { dark: '#ebecee', pale: '#f0f0f2', fan: 1.0, side: 0, grain: 0.03, print: '#0c0e10', lume: '#d3dddd', framed: true },
  burgundy: { dark: '#451118', pale: '#7c1b2f', fan: 0.5, side: 0.65, edge: 0.5, grain: 0.36, print: '#f4f1f1' },
};
/** The row of a model of models.js; turquoise for none. */
export const faceOf = (model) => FACES[(model && model.dial) || 'turquoise'] || FACES.turquoise;
