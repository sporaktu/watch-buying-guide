// Lets a tool that looks inside the 3D view run against the built site as well (https://grayswatchbox.com/, or what tools/build.mjs makes). There three.js and most of
// site/watch3d/kit/ are not files of their own but parts of bundles, under other names, so a tool that imports them finds nothing. After standIn(page, base) it does:
//   watch3d/vendor/three.module.js    is answered with the three.js the site itself runs, taken out of the bundles its stage imports. A second copy would not do:
//                                     the stage would not know its objects, and nothing hooked into it would be called. Only a few classes that do sums and no more
//                                     come from a copy. What is not there says so, by its name, when a tool uses it;
//   watch3d/kit/<file>.js, and fonts/fonts.css, that the site does not have are answered from the commit the site says it was built from (sw.js), so that they work things
//                                     out as the site does; from this checkout when it names none, or git here does not know it, which is said. Such a file gets
//                                     copies of three's shader texts, so it cannot change the site's own;
//   <base>blank                       is an empty page.
// On the site as it lies in site/ only the empty page is stood in for.
import { execFileSync } from 'node:child_process';
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import * as THREE from '../site/watch3d/vendor/three.module.js';

/** All that the tools and the kit take from three.js, read out of their own texts (THREE.Name); its numbers are given anyway. */
const texts = ['.', '../site/watch3d/kit'].flatMap((d) => { const at = new URL(`${d}/`, import.meta.url); return readdirSync(at).filter((f) => /\.m?js$/.test(f)).map((f) => readFileSync(new URL(f, at), 'utf8')); });
const NAMES = [...new Set(texts.flatMap((t) => [...t.matchAll(/\bTHREE\.([A-Z]\w*)/g)].map((m) => m[1])))].filter((n) => ['function', 'object'].includes(typeof THREE[n])).sort();
const BLANK = '<!doctype html><style>html,body{margin:0;height:100%}#s{position:fixed;inset:0}button,select,.w3-wrist{display:none!important}</style><link rel="icon" href="data:,">';

/** The text of a module with those names, found in the bundles: a class by what it says of itself, which the build does not shorten. */
const found = (bundles) => `${bundles.map((b, i) => `import * as b${i} from ${JSON.stringify(b)};`).join('\n')}
const all = [${bundles.map((_, i) => `...Object.values(b${i})`).join(', ')}], things = all.filter((x) => x && typeof x === 'object');
// with each class all that it is made from: a bundle keeps Object3D to itself when nothing outside it makes a bare one, but every mesh comes of it
const classes = [...new Set(all.filter((x) => typeof x === 'function').flatMap((f) => { const line = []; for (let q = f; typeof q === 'function' && q !== Function.prototype; q = Object.getPrototypeOf(q)) line.push(q); return line; }))];
// one that is not there is missed only by a tool that uses it, and then by its name
const none = (name) => { const no = () => { throw new Error('THREE.' + name + ' is not in the bundles of the built site'); }; return new Proxy(function () {}, { construct: no, apply: no, get: no }); };
// these only do sums, and the bundles keep them to themselves: a second copy of them does no harm, as one of anything that is drawn would
const one = window.__THREE__; delete window.__THREE__; const sums = await import('./three.core.js'); window.__THREE__ = one;
const odd = {
  ...Object.fromEntries(['Frustum', 'Line3', 'MathUtils', 'Ray', 'ShapeUtils', 'Triangle'].map((n) => [n, () => sums[n]])),
  Float32BufferAttribute: () => classes.find((f) => /super\\(\\s*new Float32Array/.test(f)), DataUtils: () => classes.find((f) => typeof f.toHalfFloat === 'function'), 
  ShaderChunk: () => { const c = things.find((o) => typeof o.lights_fragment_begin === 'string'); return c && { ...c }; },
  ShaderLib: () => { const l = things.find((o) => o.physical && o.physical.uniforms && o.physical.fragmentShader); return l && Object.fromEntries(Object.entries(l).map(([k, v]) => [k, { ...v, uniforms: { ...v.uniforms } }])); },
};
const get = (name) => {
  const is = 'is' + name, says = new RegExp('this\\\\.(' + is + '\\\\s*=|type\\\\s*=\\\\s*["\\']' + name + '["\\'])');
  const it = odd[name] ? odd[name]() : classes.find((f) => (f.prototype && Object.prototype.hasOwnProperty.call(f.prototype, is)) || says.test(f)); return it || none(name);
};
export const ${NAMES.map((n) => `${n} = get('${n}')`).join(', ')};
export const ${Object.entries(THREE).filter(([, v]) => typeof v === 'number').map(([n, v]) => `${n} = ${v}`).join(', ')};
`;

const stood = new WeakMap();
/** Makes the page answer for what a built site lacks, from now on. Gives true for a built site, false for site/ as it is. base ends in a slash. */
export async function standIn(page, base) {
  if (stood.has(page)) return stood.get(page);
  const stage = `${base}watch3d/kit/stage.js`, r = await fetch(stage), text = await r.text(); if (!r.ok) throw new Error(`${stage} answers ${r.status}`);
  const built = !text.includes('vendor/three.module.js'), three = built && found([...new Set([...text.matchAll(/(?:from|import)\s*["'](\.[^"']+)["']/g)].map((m) => new URL(m[1], stage).href))]), kit = new Map();
  const missing = async (url) => { if (!kit.has(url)) kit.set(url, (await fetch(url, { method: 'HEAD' })).status === 404); return kit.get(url); };
  const [, commit] = (built && /VERSION\s*=\s*["']b-([0-9a-f]{40})["']/.exec(await (await fetch(`${base}sw.js`)).text())) || []; let told = false;
  const ours = (name) => {
    if (commit) try { return execFileSync('git', ['show', `${commit}:site/${name}`], { cwd: import.meta.dirname, stdio: ['ignore', 'pipe', 'ignore'], maxBuffer: 1e8 }); } catch { if (!told) console.log(`the site was built from ${commit.slice(0, 9)}, which git here does not have (git fetch): ${name} and its like are taken from this checkout`); told = true; }
    return readFileSync(new URL(`../site/${name}`, import.meta.url));
  };
  const answer = async ({ requestId, request }) => {
    const url = request.url.replace(/[?#].*/, ''), give = (body, type) => page.send('Fetch.fulfillRequest', { requestId, responseCode: 200, responseHeaders: [{ name: 'Content-Type', value: type }, { name: 'Cache-Control', value: 'no-store' }], body: Buffer.from(body).toString('base64') });
    if (url === `${base}blank`) return give(BLANK, 'text/html');
    if (url === `${base}watch3d/vendor/three.module.js`) return give(three, 'text/javascript');
    const name = url.slice(base.length); if (name === 'watch3d/vendor/three.core.js') return give(ours(name), 'text/javascript');
    if (existsSync(new URL(`../site/${name}`, import.meta.url)) && await missing(url)) return give(ours(name), name.endsWith('.css') ? 'text/css' : 'text/javascript');
    return page.send('Fetch.continueRequest', { requestId });
  };
  page.on('Fetch.requestPaused', (p) => { answer(p).catch((e) => /Invalid InterceptionId/.test(e.message) || page.messages.push({ kind: 'error', text: `standing in for ${p.request.url}: ${e.message}` })); });
  if (built) await page.send('Network.setBypassServiceWorker', { bypass: true });      // it would answer before this does
  await page.send('Fetch.enable', { patterns: [`${base}blank*`, ...(built ? [`${base}watch3d/vendor/*.js*`, `${base}watch3d/kit/*`, `${base}fonts/fonts.css*`] : [])].map((urlPattern) => ({ urlPattern })) });
  stood.set(page, built); return built;
}
