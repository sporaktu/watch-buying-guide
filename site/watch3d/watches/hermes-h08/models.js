// The 19 versions of the three-hand H08 on the maker's lists on 24 December 2026, the first being the one the page opens with. How they
// were found, their prices and the look-alike references left out: research/watch3d/hermes-h08.md, "Which watch".
//
// A row's first four fields are what the picker offers (AXES); the rest say what the parts wear:
//   shell   the case: 'titanium', 'dlc' (black titanium), 'blue' (blue PVD titanium), 'graphene', 'gold' (rose gold), 'fiber' (glass fiber in
//           a woven pattern), 'slate' (glass fiber with a wavy, marbled one)            finish.js, F.metals
//   crown   'bright', 'dark', 'black' (all polished), 'satin' (black, brushed), 'navy'  finish.js, F.crowns
//   plate   the case back's plate: 'titanium' or 'dlc'
//   bezel   'titanium', 'black', 'white', 'navy' (the last three ceramic)               finish.js, F.bezels
//   line    the color of the thin ring round the crystal on four of them, else null
//   buckle  the strap's buckle and clasp: 'titanium' or 'dlc'
//   mark    the words cut in the back's plate, '' where no picture shows them           back.js, WORDS
const T = { shell: 'titanium', crown: 'bright', plate: 'titanium', bezel: 'titanium', line: null, buckle: 'titanium', mark: '' };
const D = { ...T, shell: 'dlc', crown: 'dark', mark: 'sp741' }, B = { ...T, shell: 'blue', crown: 'black', plate: 'dlc', bezel: 'black', buckle: 'dlc', mark: 'sp744' };
const G = { ...T, shell: 'fiber', crown: 'dark', bezel: 'black' };

export const MODELS = [
  { ref: 'W049427WW00', case: 'titanium', dial: 'black', band: 'bracelet', ...T, mark: 'sp741' },
  { ref: 'W049628WW00', case: 'titanium', dial: 'black', band: 'rubber-orange', ...T, mark: 'sp741' },
  { ref: 'W049627WW00', case: 'titanium', dial: 'black', band: 'rubber-black', ...T, mark: 'sp741' },
  { ref: 'W408200WW00', case: 'titanium', dial: 'gray', band: 'bracelet', ...T },
  { ref: 'W408225WW00', case: 'titanium', dial: 'gray', band: 'rubber-slate', ...T },
  { ref: 'W408230WW00', case: 'titanium-ceramic', dial: 'gray-blue', band: 'rubber-gray', ...T, bezel: 'black' },
  { ref: 'W408231WW00', case: 'titanium-ceramic', dial: 'gray-blue', band: 'rubber-teal', ...T, bezel: 'black' },
  { ref: 'W049430WW00', case: 'dlc', dial: 'black', band: 'rubber-orange', ...D },
  { ref: 'W049432WW00', case: 'dlc', dial: 'black', band: 'webbing-blue', ...D },
  { ref: 'W056950WW00', case: 'blue', dial: 'blue', band: 'rubber-navy', ...B },
  { ref: 'W056988WW00', case: 'blue', dial: 'blue', band: 'webbing-blue', ...B },
  { ref: 'W057303WW00', case: 'graphene', dial: 'black-gold', band: 'rubber-black', ...B, shell: 'graphene', crown: 'dark', mark: '' },
  { ref: 'W060124WW00', case: 'gold', dial: 'anthracite', band: 'rubber-black', ...B, shell: 'gold', crown: 'satin', mark: '' },
  { ref: 'W402990WW00', case: 'fiber', dial: 'black-blue', band: 'rubber-blue', ...G, line: 'blue' },
  { ref: 'W402991WW00', case: 'fiber', dial: 'black-green', band: 'rubber-green', ...G, line: 'green' },
  { ref: 'W402992WW00', case: 'fiber', dial: 'black-orange', band: 'rubber-orange', ...G, line: 'orange' },
  { ref: 'W402993WW00', case: 'fiber', dial: 'black-yellow', band: 'rubber-yellow', ...G, line: 'yellow' },
  { ref: 'W408396WW00', case: 'fiber-white', dial: 'white', band: 'rubber-white', ...G, shell: 'slate', crown: 'bright', bezel: 'white', mark: 'fiber' },
  { ref: 'W408520WW00', case: 'fiber-blue', dial: 'silver', band: 'rubber-malta', ...G, shell: 'slate', crown: 'navy', bezel: 'navy' },
];

// Swatches are the medians of patches of the maker's own pictures.
const rubber = (id, name, swatch, phrase) => ({ id: `rubber-${id}`, name, swatch, group: 'Rubber strap', phrase });
export const AXES = [
  { id: 'case', name: 'Case and bezel', choices: [
    { id: 'titanium', name: 'Titanium', phrase: 'titanium' },
    { id: 'titanium-ceramic', name: 'Titanium, black ceramic bezel', phrase: 'titanium with a black ceramic bezel' },
    { id: 'dlc', name: 'Black titanium, gray bezel', phrase: 'black-coated titanium with a gray bezel' },
    { id: 'blue', name: 'Blue titanium, black ceramic bezel', phrase: 'blue-coated titanium with a black ceramic bezel' },
    { id: 'graphene', name: 'Black graphene, black ceramic bezel', phrase: 'black graphene composite with a black ceramic bezel' },
    { id: 'gold', name: 'Rose gold, black ceramic bezel', phrase: 'rose gold with a black ceramic bezel' },
    { id: 'fiber', name: 'Glass fiber, black ceramic bezel', phrase: 'glass fiber with a black ceramic bezel' },
    { id: 'fiber-white', name: 'Glass fiber, white ceramic bezel', phrase: 'glass fiber with a white ceramic bezel' },
    { id: 'fiber-blue', name: 'Glass fiber, blue ceramic bezel', phrase: 'glass fiber with a blue ceramic bezel' },
  ] },
  { id: 'dial', name: 'Dial', choices: [
    { id: 'black', name: 'Black', swatch: '#3b3b3b', phrase: 'black dial' },
    { id: 'gray', name: 'Light gray', swatch: '#c1c1c1', phrase: 'light gray dial' },
    { id: 'gray-blue', name: 'Light gray, blue numerals', swatch: '#8fc3da', phrase: 'light gray dial with blue numerals' },
    { id: 'blue', name: 'Blue, orange markers', swatch: '#26425f', phrase: 'blue dial with orange markers' },
    { id: 'black-gold', name: 'Black gold', swatch: '#4c4743', phrase: 'black gold dial' },
    { id: 'anthracite', name: 'Anthracite, rose gold numerals', swatch: '#e0ac82', phrase: 'anthracite dial with rose gold numerals' },
    { id: 'black-blue', name: 'Black, blue seconds hand', swatch: '#1c7fd6', phrase: 'black dial with a blue seconds hand' },
    { id: 'black-green', name: 'Black, green seconds hand', swatch: '#0c9150', phrase: 'black dial with a green seconds hand' },
    { id: 'black-orange', name: 'Black, orange seconds hand', swatch: '#f07a2a', phrase: 'black dial with an orange seconds hand' },
    { id: 'black-yellow', name: 'Black, yellow seconds hand', swatch: '#efb91a', phrase: 'black dial with a yellow seconds hand' },
    { id: 'white', name: 'White', swatch: '#f0f0f0', phrase: 'white dial' },
    { id: 'silver', name: 'Silver-white, blue numerals', swatch: '#2c5384', phrase: 'silver-white dial with blue numerals' },
  ] },
  { id: 'band', name: 'Bracelet or strap', choices: [
    { id: 'bracelet', name: 'Titanium bracelet', group: 'Metal', phrase: 'titanium bracelet' },
    rubber('orange', 'Orange', '#da5e1e', 'orange rubber strap'),
    rubber('black', 'Black', '#232323', 'black rubber strap'),
    rubber('gray', 'Dark gray', '#3c3c3c', 'dark gray rubber strap'),
    rubber('slate', 'Slate blue', '#4d5f7d', 'slate blue rubber strap'),
    rubber('navy', 'Dark blue', '#2a445d', 'dark blue rubber strap'),
    rubber('blue', 'Bright blue', '#0a62a8', 'bright blue rubber strap'),
    rubber('malta', 'Blue', '#335a8a', 'blue rubber strap'),
    rubber('teal', 'Teal', '#3d7e89', 'teal rubber strap'),
    rubber('green', 'Green', '#5a6850', 'green rubber strap'),
    rubber('yellow', 'Yellow', '#ddb209', 'yellow rubber strap'),
    rubber('white', 'White', '#e2e2e0', 'white rubber strap'),
    { id: 'webbing-blue', name: 'Blue webbing', swatch: '#0f2f50', group: 'Webbing strap', phrase: 'blue webbing strap' },
  ] },
];
export const modelOf = (ref) => MODELS.find((m) => m.ref === (ref && ref.ref ? ref.ref : ref)) || null;

// What the straps are made of, by the band's id. color is the rubber's own, lifted a little from the sampled value for the kit's light.
export const BANDS = Object.fromEntries(AXES[2].choices.map((c) => [c.id, { kind: c.id.split('-')[0], color: c.swatch || null }]));
