// What the GMT-Master II is sold as in the United States: 13 references on Rolex's list of 7 November 2026, and the two in steel with
// the blue and red bezel that Rolex dropped in April 2026 (the first of them is the watch this model was made after, and still the one
// it opens with). Sources and how sure each is: research/watch3d/gmt-master-ii-range.md. Prices: site/data/watch-prices.json.
export const axes = [
  { id: 'material', name: 'Metal', choices: [
    { id: 'steel', name: 'Steel', phrase: 'Oystersteel' },
    { id: 'steel-everose', name: 'Steel, Everose gold', phrase: 'Oystersteel and Everose gold' },
    { id: 'steel-yellow', name: 'Steel, yellow gold', phrase: 'Oystersteel and yellow gold' },
    { id: 'everose', name: 'Everose gold', phrase: '18 ct Everose gold' },
    { id: 'yellow', name: 'Yellow gold', phrase: '18 ct yellow gold' },
    { id: 'white', name: 'White gold', phrase: '18 ct white gold' },
  ] },
  { id: 'bezel', name: 'Bezel', choices: [
    { id: 'blro', name: 'Blue and red' },
    { id: 'blnr', name: 'Black and blue' },
    { id: 'grnr', name: 'Black and grey' },
    { id: 'chnr', name: 'Black and brown' },
    { id: 'vtnr', name: 'Black and green, crown on the left', phrase: 'black and green bezel with the crown on the left' },
  ] },
  { id: 'bracelet', name: 'Bracelet', choices: [
    { id: 'jubilee', name: 'Jubilee', phrase: 'Jubilee bracelet' },
    { id: 'oyster', name: 'Oyster', phrase: 'Oyster bracelet' },
  ] },
  { id: 'dial', name: 'Dial', choices: [
    { id: 'black', name: 'Black' },
    { id: 'tiger', name: 'Tiger iron' },
    { id: 'green', name: 'Green ceramic' },
  ] },
];

const of = (ref, material, bezel, bracelet, dial = 'black') => ({ ref, material, bezel, bracelet, dial });
// gone: Rolex no longer lists it (kit/options.js: a choice that has to move goes to one still sold first).
export const models = [
  { ...of('126710BLRO-0001', 'steel', 'blro', 'jubilee'), gone: true },
  { ...of('126710BLRO-0002', 'steel', 'blro', 'oyster'), gone: true },
  of('126710BLNR-0002', 'steel', 'blnr', 'jubilee'),
  of('126710BLNR-0003', 'steel', 'blnr', 'oyster'),
  of('126710GRNR-0003', 'steel', 'grnr', 'jubilee'),
  of('126710GRNR-0004', 'steel', 'grnr', 'oyster'),
  of('126720VTNR-0002', 'steel', 'vtnr', 'jubilee'),
  of('126720VTNR-0001', 'steel', 'vtnr', 'oyster'),
  of('126711CHNR-0002', 'steel-everose', 'chnr', 'oyster'),
  of('126713GRNR-0001', 'steel-yellow', 'grnr', 'jubilee'),
  of('126715CHNR-0001', 'everose', 'chnr', 'oyster'),
  of('126715CHNR-0002', 'everose', 'chnr', 'oyster', 'tiger'),
  of('126718GRNR-0001', 'yellow', 'grnr', 'jubilee'),
  of('126718GRNR-0002', 'yellow', 'grnr', 'jubilee', 'tiger'),
  of('126729VTNR-0001', 'white', 'vtnr', 'oyster', 'green'),
];

/** What each metal means for the parts: body, the case and the outer links; gold, everything a two-tone watch has in gold. */
export const METALS = {
  steel: { body: 'steel', gold: 'steel' },
  'steel-everose': { body: 'steel', gold: 'everose' },
  'steel-yellow': { body: 'steel', gold: 'yellow' },
  everose: { body: 'everose', gold: 'everose' },
  yellow: { body: 'yellow', gold: 'yellow' },
  white: { body: 'white', gold: 'white' },
};

/** +1: the crown, the date and its lens at 3 o'clock. -1: at 9, on the watches with the black and green bezel. */
export const crownSide = (model) => (model && model.bezel === 'vtnr' ? -1 : 1);
