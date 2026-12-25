// The versions Cartier sells of the Tank 16.5 mm wide, the first is the default. Where each was found: research/watch3d/cartier-tank.md.
// The fields are the ones of ../cartier-tank-25-5/models.js. A choice two widths share has the same id and name in both.
export const axes = [
  { id: 'model', name: 'Model', choices: [
    { id: 'louis', name: 'Tank Louis Cartier', phrase: 'Tank Louis Cartier' },
  ] },
  { id: 'metal', name: 'Metal', choices: [
    { id: 'yellow', name: 'Yellow gold', swatch: '#e3bf7c', phrase: '18K yellow gold' },
  ] },
  { id: 'movement', name: 'Movement', choices: [
    { id: 'quartz', name: 'Quartz', phrase: 'quartz' },
  ] },
  { id: 'dial', name: 'Dial', choices: [
    { id: 'grained', name: 'Silvered, grained', swatch: '#ede4d9', phrase: 'grained silvered dial' },
  ] },
  { id: 'band', name: 'Bracelet or strap', choices: [
    { id: 'alligator-shiny', name: 'Black alligator, shiny', swatch: '#101012', phrase: 'shiny black alligator strap' },
    { id: 'pebbled-black', name: 'Black leather, hammered look', swatch: '#1c1c1e', phrase: 'black leather strap with a hammered look' },
    { id: 'brushed-navy', name: 'Navy leather, brushed', swatch: '#35424f', phrase: 'brushed navy leather strap' },
  ] },
];

const louis = { line: 'louis', model: 'louis', metal: 'yellow', movement: 'quartz', dial: 'grained', back: 'louis-quartz', no: '4567', stone: 'sapphire', loops: 'flat', release: true };
export const models = [
  { ref: 'WGTA0352', ...louis, band: 'alligator-shiny' },
  { ref: 'WGTA0336', ...louis, band: 'pebbled-black' },
  { ref: 'WGTA0336-navy', ...louis, band: 'brushed-navy' },      // the page's text names one strap, its third picture shows this one too
];
