// The dials the Tsuyosa Automatic 40 mm is sold with on the plain steel case, read from citizenwatch.com/us on 2026-12-22. One
// row a reference; the first is the watch the page opens with. A swatch is the dial's mean colour on Citizen's own picture.
// Left out, because their case or dial is another one: the two-tone and gold-tone watches (NJ0152 and others), the Disney dials
// (NJ0156), the leather-strap NJ0157, the printed and ombre dials no longer listed (NJ0151-53W, -53X, -53Z), and the 37 mm (NJ0200).
export const axes = [
  { id: 'dial', name: 'Dial', choices: [
    { id: 'turquoise', name: 'Turquoise', swatch: '#97c4ca' },
    { id: 'yellow', name: 'Yellow', swatch: '#f1ab23' },
    { id: 'green', name: 'Green', swatch: '#05582d' },
    { id: 'blue', name: 'Blue', swatch: '#19325b' },
    { id: 'black', name: 'Black', swatch: '#2d2d2d' },
    { id: 'white', name: 'White', swatch: '#edeeef' },
    { id: 'burgundy', name: 'Burgundy', swatch: '#641221' },
  ] },
];
export const models = [
  { ref: 'NJ0151-53M', dial: 'turquoise' },
  { ref: 'NJ0150-56Z', dial: 'yellow' },
  { ref: 'NJ0150-56X', dial: 'green' },
  { ref: 'NJ0150-56L', dial: 'blue' },
  { ref: 'NJ0150-56E', dial: 'black' },
  { ref: 'NJ0150-56A', dial: 'white' },
  { ref: 'NJ0150-56W', dial: 'burgundy' },
];
