// The filters a pick belongs to that are read from what it says rather than listed in its tags (data/picks.json).
// Shared by picks.js and tools/data.mjs, which builds the search from the same tags.
// Case width in mm, from the case spec ("41 mm steel" is 41). 41mm and up is for larger wrists. A pick with a Chronograph chip is a chronograph, and one with a GMT chip shows a second time zone.
export function tagPick(p, steel){
  p.mm = parseFloat((p.specs||{}).case) || 0; if (p.mm >= 41 && !(p.tags||[]).includes('big')) (p.tags = p.tags || []).push('big');
  if ((p.chips||[]).some(c => /chronograph/i.test(c)) && !(p.tags||[]).includes('chrono')) (p.tags = p.tags || []).push('chrono');
  if ((p.chips||[]).some(c => /\bGMT\b/.test(c)) && !(p.tags||[]).includes('travel')) (p.tags = p.tags || []).push('travel');
  // Hand-wound, and a see-through case back, are read from the movement and crystal specs.
  const sp = p.specs || {}, add = t => { if (!(p.tags = p.tags || []).includes(t)) p.tags.push(t); };
  if (/^hand-wound/i.test(sp.movementNote || '')) add('manual');
  if (/see-through|display back|front and back/i.test(sp.crystal || '')) add('caseback');
  // 904L steel comes from data/steel.json (js/steel.js) for picks whose 3D watch is confirmed 904L.
  if (steel && p.watch3d && steel.of(p.watch3d, p.watch3dRef)) add('904l');
}

