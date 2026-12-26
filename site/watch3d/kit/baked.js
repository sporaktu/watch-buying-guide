// Shading worked out ahead of time (?baked=1): how much of the light of the room reaches each corner of each part, from tools/bake.mjs. Fetched only
// when it is asked for, and before any shader is made, since it adds to the text of three.js's own (as kit/sharp.js does, which must come first
// when both are on). docs/watch3d-baked-shading.md tells what it does and does not do.
//
// It dims what comes from all round, the room's light and its reflection, and never a lamp's light or its highlight. A corner without a
// shade reads 0, which is none, so a part that has none can share its material with one that has.
import * as THREE from '../vendor/three.module.js';
import { cut, lengthen, signOf, placeOf, alike, alikeUncut, read, shadeOf, FORMAT } from './baked-shape.js';

const chunk = THREE.ShaderChunk, HERE = new URL(import.meta.url), version = HERE.searchParams.get('v');
chunk.color_pars_vertex += `
#ifdef BAKED_SHADE
	attribute float baked;
	varying float vBaked;
#endif
`;
chunk.color_vertex += `
#ifdef BAKED_SHADE
	vBaked = baked;
#endif
`;
chunk.lights_physical_pars_fragment += `
#ifdef BAKED_SHADE
	varying float vBaked;
	/** What is left of the light where only so much of the room is in sight, with what the walls about it send on: pale and golden ones fill their own corners (Jimenez 2016). */
	vec3 bakedOpen( const in float ao, const in vec3 wall ) {
		return max( vec3( ao ), ( ( ao * ( 2.0404 * wall - 0.3324 ) + ( - 4.7951 * wall + 0.6417 ) ) * ao + ( 2.7552 * wall + 0.6903 ) ) * ao );
	}
	float bakedKept( const in float ao, const in float facing, const in float rough ) { return saturate( pow( facing + ao, exp2( - 16.0 * rough - 1.0 ) ) - 1.0 + ao ); }
#endif
`;
chunk.lights_fragment_maps += `
#if defined( BAKED_SHADE ) && defined( RE_IndirectSpecular )
	if ( vBaked > 0.002 ) {
		float ao = 1.0 - saturate( vBaked ), had = 1.0;
		// A groove some watches paint dark by their corners' color (polishedAO, brushedAO) is not to be dimmed twice, nor one the sharper look found.
		#ifdef USE_COLOR
			if ( max( vColor.r, max( vColor.g, vColor.b ) ) - min( vColor.r, min( vColor.g, vColor.b ) ) < 0.02 ) had = clamp( vColor.r, 0.05, 1.0 );
		#endif
		#ifdef SHARP_HERE
			had *= sharpAO;
		#endif
		ao = min( 1.0, ao / had );
		float facing = saturate( dot( geometryNormal, geometryViewDir ) );
		vec3 wall = material.specularColorBlended, open = bakedOpen( ao, material.diffuseColor );
		radiance *= bakedOpen( bakedKept( ao, facing, material.roughness ), wall );
		#ifdef USE_CLEARCOAT
			clearcoatRadiance *= bakedKept( ao, facing, material.clearcoatRoughness );
		#endif
		iblIrradiance *= open; irradiance *= open;
	}
#endif
`;

async function get(path, how) {
  const u = new URL(`../baked/${path}`, HERE); if (version && how === 'json') u.searchParams.set('v', version);      // the others are named after what is in them
  const r = await fetch(u, AbortSignal.timeout ? { signal: AbortSignal.timeout(8000) } : {}); if (!r.ok) { if (r.status === 404) return null; throw new Error(`${path}: answered ${r.status}`); }
  return how === 'json' ? r.json() : new Uint8Array(await new Response(r.body.pipeThrough(new DecompressionStream('gzip'))).arrayBuffer());
}

export function makeBaked() {
  const books = new Map(), files = new Map(), dressed = new Map();      // the watch's list; its files, unpacked; mesh -> { plain, worn, part, froms }
  const keep = (map, key, make) => { if (!map.has(key)) { const job = make(); map.set(key, job); job.catch(() => map.delete(key)); } return map.get(key); };
  let report = null;
  const bookOf = (id) => keep(books, id, () => get(`${id}.json`, 'json'));
  /** The shades of one version of a watch, or null when it has not been baked or they cannot be had: it is then shown without. */
  async function fetchFor(id, model, strap) {
    try {
      const book = await bookOf(id), n = book && book.format === FORMAT ? book.versions[`${model || ''}|${strap || ''}`] : undefined;
      if (n === undefined) return null;
      const got = await Promise.all(book.shapes[n].map((f) => keep(files, `${id}/${f}`, () => get(`${id}/${f}.bin`))));
      return got.some((f) => !f) ? null : got.flatMap((f) => read(f));
    } catch (err) { console.warn('watch3d: the baked shading could not be loaded; the watch is drawn without.', err); return null; }
  }

  /** Gives a watch's parts their shade. Before it is bent round a wrist, and again after its strap or its version has changed. */
  function wear(group, parts) {
    const t0 = performance.now(), back = new THREE.Matrix4(), at = new THREE.Matrix4(), left = new Map();
    off();
    const before = new Map(dressed); dressed.clear();
    report = { parts: 0, without: [], added: 0, ms: 0 };
    if (!parts) { for (const { worn } of before.values()) worn.dispose(); return; }
    for (const p of parts) { if (!left.has(p.name)) left.set(p.name, []); left.get(p.name).push(p); }
    group.updateMatrixWorld(true); back.copy(group.matrixWorld).invert();
    group.traverse((o) => {
      for (const m of [].concat(o.material || [])) if (m.isMeshStandardMaterial && !(m.defines && 'BAKED_SHADE' in m.defines)) { m.defines = { ...m.defines, BAKED_SHADE: '' }; m.needsUpdate = true; }
      const mine = o.isMesh && left.get(o.name || ''); if (!mine || !mine.length) return;
      const g = o.geometry, sign = signOf(g.getAttribute('position'), g.index, o.isInstancedMesh ? o.count : 0), place = placeOf(at.multiplyMatrices(back, o.matrixWorld).elements);
      // The one baked in this very place first, then one that moves: a still part must not take the shade of its moving twin.
      const find = (fits) => { const k = mine.findIndex((p) => p.place !== undefined && Math.abs(p.place - place) < 0.05 && fits(p)); return k < 0 ? mine.findIndex((p) => p.place === undefined && fits(p)) : k; };
      let k = find((p) => alike(p.sign, sign)), whole = true;
      if (k < 0) { k = find((p) => alikeUncut(p, sign)); whole = false; } if (k < 0) return;
      const [q] = mine.splice(k, 1), p = whole ? q : uncut(q), had = before.get(o);
      const d = had && had.plain === g && had.part === p ? had : { plain: g, part: p, ...shaded(g, p) }, { worn } = d; o.geometry = worn; dressed.set(o, d); report.parts++; report.added += worn.getAttribute('position').count - g.getAttribute('position').count;
    });
    for (const { worn } of before.values()) if (![...dressed.values()].some((d) => d.worn === worn)) worn.dispose();
    for (const [name, rest] of left) for (let i = 0; i < rest.length; i++) report.without.push(name);
    report.ms = Math.round(performance.now() - t0);
    if (report.without.length) console.info(`watch3d: ${report.without.length} parts are not as they were baked, and are drawn without: ${[...new Set(report.without)].join(', ')}`);
  }
  const plain = new Map(), uncut = (p) => { if (!plain.has(p)) plain.set(p, { ...p, rounds: [] }); return plain.get(p); };
  // The shape with a shade at each corner: the same arrays, unless edges are cut.
  function shaded(g, p) {
    const to = new THREE.BufferGeometry(), froms = []; to.name = g.name; to.userData = g.userData; let index = g.index ? g.index.array : null, n = p.corners;
    for (const marks of p.rounds) { if (!index) { index = new Uint32Array(n); for (let i = 0; i < n; i++) index[i] = i; } const c = cut(index, n, marks); index = c.index; froms.push(c.from); n += marks.length; }
    for (const [name, a] of Object.entries(g.attributes)) {
      if (!froms.length) { to.setAttribute(name, a); continue; }
      let array = a.array; for (const f of froms) array = lengthen(array, a.itemSize, f);
      to.setAttribute(name, new THREE.BufferAttribute(array, a.itemSize, a.normalized));
    }
    if (froms.length) to.setIndex(new THREE.BufferAttribute(n > 65535 ? Uint32Array.from(index) : Uint16Array.from(index), 1)); else if (g.index) to.setIndex(g.index);
    for (const r of g.groups) to.addGroup(r.start, r.count, r.materialIndex);
    to.drawRange = g.drawRange; to.morphAttributes = g.morphAttributes; to.morphTargetsRelative = g.morphTargetsRelative;
    to.boundingBox = g.boundingBox; to.boundingSphere = g.boundingSphere;
    to.setAttribute('baked', new THREE.BufferAttribute(shadeOf(p, froms), 1, true));
    return { worn: to, froms };
  }

  /** The parts as they were built, for the wrist and the hand (kit/wrist.js) to measure and bend: they tell links by their corners, and a cut one has others. */
  function off() { for (const [o, d] of dressed) if (o.geometry === d.worn) o.geometry = d.plain; }
  /** The shade on again, also over what was bent since. traceOf(shape): for one with links put in or taken out, the corner each of its corners was made from. */
  function on(traceOf = () => null) {
    for (const [o, d] of dressed) {
      if (o.geometry === d.plain) o.geometry = d.worn;
      else if (!o.geometry.getAttribute('baked')) o.geometry = follow(o.geometry, d, traceOf(o.geometry)) || o.geometry;
    }
  }
  const KEY = 0x4000000, same = (a, b) => a === b || (!!a && !!b && a.count === b.count && a.array.every((v, i) => v === b.array[i]));
  // A bent shape with the same edges cut, each by the two corners it had before it was bent, copied or moved: the surface is the one the wrist made.
  function follow(g, { plain: was, worn, part, froms }, trace) {
    const n0 = g.getAttribute('position').count, shade = worn.getAttribute('baked').array; if (!trace && n0 !== part.corners) return null;
    let lists = froms, index = g.index, of = trace;
    if (froms.length && !trace && same(g.index, was.index)) index = worn.index;
    else if (froms.length) {
      let ix = g.index ? g.index.array : Uint32Array.from({ length: n0 }, (_, i) => i), n = n0, made = part.corners; of = trace ? Array.from(trace) : Array.from({ length: n0 }, (_, i) => i); lists = [];
      for (const f of froms) {
        const at = new Map(), touched = new Uint8Array(made), marks = [], seen = new Set(); for (let i = 0; i < f.length; i += 2) { at.set(f[i] * KEY + f[i + 1], made + i / 2); touched[f[i]] = touched[f[i + 1]] = 1; }
        for (let t = 0; t < ix.length; t += 3) for (let k = 0; k < 3; k++) {
          const a = ix[t + k], b = ix[t + (k + 1) % 3], p = of[a], q = of[b]; if (a === b || !touched[p] || !touched[q]) continue;
          const c = at.get(Math.min(p, q) * KEY + Math.max(p, q)), key = Math.min(a, b) * KEY + Math.max(a, b); if (c === undefined || seen.has(key)) continue;
          seen.add(key); marks.push(t + k); of.push(c);
        }
        const c = cut(ix, n, marks); ix = c.index; lists.push(c.from); n += marks.length; made += f.length / 2;
      }
      index = new THREE.BufferAttribute(n > 65535 ? Uint32Array.from(ix) : Uint16Array.from(ix), 1);
    }
    const to = new THREE.BufferGeometry(); to.name = g.name; to.userData = g.userData; to.drawRange = g.drawRange; to.morphAttributes = g.morphAttributes; to.morphTargetsRelative = g.morphTargetsRelative;
    for (const [name, a] of Object.entries(g.attributes)) {
      if (!lists.length) { to.setAttribute(name, a); continue; }
      let array = a.array; for (const f of lists) array = lengthen(array, a.itemSize, f);
      to.setAttribute(name, new THREE.BufferAttribute(array, a.itemSize, a.normalized));
    }
    if (index) to.setIndex(index); for (const r of g.groups) to.addGroup(r.start, r.count, r.materialIndex);
    to.setAttribute('baked', new THREE.BufferAttribute(of ? Uint8Array.from(of, (i) => shade[i]) : shade, 1, true));
    return to;
  }
  return {
    off, on, begin: (id) => { bookOf(id).catch(() => {}); }, fetchFor, wear,
    drop: () => { dressed.clear(); report = null; },
    get report() { return report; },
  };
}
