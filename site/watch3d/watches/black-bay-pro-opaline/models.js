// What the Black Bay Pro is sold as: two dials on three bands, read from Tudor's own pages (Internet Archive copies of January to
// December 2026). The first is the one the watch opens with. A swatch is the dial's median on Tudor's own upright front.
export const axes = [
  { id: 'dial', name: 'Dial', choices: [
    { id: 'black', name: 'Black', swatch: '#212426', phrase: 'black dial' },
    { id: 'opaline', name: 'Opaline', swatch: '#e6e6e6', phrase: 'opaline dial' },
  ] },
  { id: 'band', name: 'Bracelet or strap', choices: [
    { id: 'bracelet', name: 'Riveted steel bracelet', phrase: 'riveted steel bracelet' },
    // Come with their straps, together with M79470-0002, -0003, -0005 and -0006 (a choice nothing is sold with is an error):
    // { id: 'fabric', name: 'Black fabric strap', phrase: 'black fabric strap' },
    // { id: 'hybrid', name: 'Hybrid leather and rubber strap', phrase: 'hybrid leather and rubber strap' },
  ] },
];
export const models = [
  { ref: 'M79470-0004', dial: 'opaline', band: 'bracelet' },
  { ref: 'M79470-0001', dial: 'black', band: 'bracelet' },
];
