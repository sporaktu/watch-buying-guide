// PROVISIONAL until the research is in: the versions that are certain.
export const axes = [
  { id: 'metal', name: 'Metal', choices: [
    { id: 'rolesium', name: 'Steel and platinum', phrase: 'steel with a platinum bezel' },
    { id: 'rolesor', name: 'Steel and Everose gold', phrase: 'steel and Everose gold' },
  ] },
  { id: 'bracelet', name: 'Bracelet', choices: [{ id: 'oyster', name: 'Oyster', phrase: 'Oyster bracelet' }] },
  { id: 'dial', name: 'Dial', choices: [
    { id: 'slate', name: 'Slate', swatch: '#6a6a6d', phrase: 'slate dial' },
    { id: 'blue', name: 'Blue', swatch: '#1c3f7a', phrase: 'blue dial' },
    { id: 'chocolate', name: 'Chocolate', swatch: '#4a3024', phrase: 'chocolate dial' },
  ] },
];
export const models = [
  { ref: '126622-0001', metal: 'rolesium', bracelet: 'oyster', dial: 'slate' },
  { ref: '126622-0002', metal: 'rolesium', bracelet: 'oyster', dial: 'blue' },
  { ref: '126621-0001', metal: 'rolesor', bracelet: 'oyster', dial: 'chocolate' },
];
