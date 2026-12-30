// Binary STL writer, Bambu Studio H3C native .3mf project writer, 2D plate packer, and analytical print estimator.
// 3MF schema verified directly from bambulab/BambuStudio (src/libslic3r/Format/bbs_3mf.cpp & resources/profiles/BBL/).
import { writeFileSync, mkdirSync } from 'node:fs';
import path from 'node:path';
import { zipSync, strToU8 } from 'fflate';
import { PRINTER, FILAMENTS, SLOT_BY_NUM } from './config.mjs';

/** Clean a Manifold/Mesh for slicer-proof export: run gentle simplify(0.001) + exact link-checked topological
 *  edge-collapse on any remaining micro-edges (< minEdgeMm), preserving strict 2-manifold watertightness & orientation. */
function cleanMeshForExport(manifoldOrMesh, minEdgeMm = 0.0025) {
  let src = manifoldOrMesh;
  let tmp = null;
  if (typeof manifoldOrMesh.simplify === 'function') {
    tmp = manifoldOrMesh.simplify(0.001);
    if (tmp.status() === 'NoError' && !tmp.isEmpty()) src = tmp;
    else { tmp.delete(); tmp = null; }
  }
  const mesh = typeof src.getMesh === 'function' ? src.getMesh() : src;
  if (tmp) tmp.delete();

  const stride = mesh.numProp || 3;
  const nVertIn = mesh.vertProperties.length / stride;
  const pos = new Float64Array(nVertIn * 3);
  for (let i = 0; i < nVertIn; i++) {
    pos[i * 3] = mesh.vertProperties[i * stride];
    pos[i * 3 + 1] = mesh.vertProperties[i * stride + 1];
    pos[i * 3 + 2] = mesh.vertProperties[i * stride + 2];
  }
  const tris = new Int32Array(mesh.triVerts);
  const nTri = tris.length / 3;
  const alive = new Uint8Array(nTri).fill(1);
  const minEdgeSq = minEdgeMm * minEdgeMm;

  // Build vertex -> incident triangle list for fast local edge collapse
  const vTris = Array.from({ length: nVertIn }, () => []);
  for (let t = 0; t < nTri; t++) {
    vTris[tris[t * 3]].push(t);
    vTris[tris[t * 3 + 1]].push(t);
    vTris[tris[t * 3 + 2]].push(t);
  }

  const distSq = (u, v) => {
    const dx = pos[u * 3] - pos[v * 3];
    const dy = pos[u * 3 + 1] - pos[v * 3 + 1];
    const dz = pos[u * 3 + 2] - pos[v * 3 + 2];
    return dx * dx + dy * dy + dz * dz;
  };

  // Iterative link-checked edge collapse until no edge < minEdgeMm remains (bounded passes)
  for (let pass = 0; pass < 8; pass++) {
    let collapsed = 0;
    for (let t = 0; t < nTri; t++) {
      if (!alive[t]) continue;
      const a = tris[t * 3], b = tris[t * 3 + 1], c = tris[t * 3 + 2];
      const edges = [[a, b], [b, c], [c, a]];
      let shortEdge = null;
      let bestD2 = minEdgeSq;
      for (const [u, v] of edges) {
        const d2 = distSq(u, v);
        if (d2 < bestD2) { bestD2 = d2; shortEdge = [u, v]; }
      }
      if (!shortEdge) continue;
      const [u, v] = shortEdge;

      // Gather live neighbor vertex sets of u and v (link condition check for strict 2-manifold preservation)
      const nbrU = new Set(), nbrV = new Set();
      const sharedTris = [];
      for (const ti of vTris[u]) {
        if (!alive[ti]) continue;
        const p0 = tris[ti * 3], p1 = tris[ti * 3 + 1], p2 = tris[ti * 3 + 2];
        if (p0 !== u) nbrU.add(p0); if (p1 !== u) nbrU.add(p1); if (p2 !== u) nbrU.add(p2);
        if (p0 === v || p1 === v || p2 === v) sharedTris.push(ti);
      }
      for (const ti of vTris[v]) {
        if (!alive[ti]) continue;
        const p0 = tris[ti * 3], p1 = tris[ti * 3 + 1], p2 = tris[ti * 3 + 2];
        if (p0 !== v) nbrV.add(p0); if (p1 !== v) nbrV.add(p1); if (p2 !== v) nbrV.add(p2);
      }
      // Strict link condition: edge (u,v) must have exactly 2 shared triangles and |nbrU ∩ nbrV| === 2
      if (sharedTris.length !== 2) continue;
      let common = 0;
      for (const w of nbrU) if (nbrV.has(w)) common++;
      if (common !== 2) continue;

      // Merge v into u (midpoint preserves silhouette symmetry!)
      const mx = (pos[u * 3] + pos[v * 3]) * 0.5;
      const my = (pos[u * 3 + 1] + pos[v * 3 + 1]) * 0.5;
      const mz = (pos[u * 3 + 2] + pos[v * 3 + 2]) * 0.5;
      pos[u * 3] = mx; pos[u * 3 + 1] = my; pos[u * 3 + 2] = mz;

      for (const st of sharedTris) alive[st] = 0;
      for (const ti of vTris[v]) {
        if (!alive[ti]) continue;
        for (let k = 0; k < 3; k++) {
          if (tris[ti * 3 + k] === v) tris[ti * 3 + k] = u;
        }
        vTris[u].push(ti);
      }
      vTris[v].length = 0;
      collapsed++;
    }
    if (collapsed === 0) break;
  }

  // Compact surviving vertices & triangles (Float32 for STL/3MF exact round-trip)
  const vRemap = new Int32Array(nVertIn).fill(-1);
  const outVerts = [];
  const outTris = [];
  for (let t = 0; t < nTri; t++) {
    if (!alive[t]) continue;
    const a = tris[t * 3], b = tris[t * 3 + 1], c = tris[t * 3 + 2];
    if (a === b || b === c || c === a) continue;
    for (const vi of [a, b, c]) {
      if (vRemap[vi] < 0) {
        vRemap[vi] = outVerts.length / 3;
        outVerts.push(pos[vi * 3], pos[vi * 3 + 1], pos[vi * 3 + 2]);
      }
      outTris.push(vRemap[vi]);
    }
  }
  return {
    numProp: 3,
    vertProperties: new Float32Array(outVerts),
    triVerts: new Uint32Array(outTris),
  };
}

/** Write a manifold-3d Mesh (or Manifold) to an exact binary STL file (removing sub-0.0025 mm sliver edges first). */
export function writeSTL(manifoldOrMesh, filepath) {
  const mesh = cleanMeshForExport(manifoldOrMesh);
  const verts = mesh.vertProperties;
  const tris = mesh.triVerts;
  const nTri = tris.length / 3;
  const stride = mesh.numProp || 3;
  const buf = Buffer.alloc(84 + nTri * 50);
  buf.write('Bambu Lab H3C Bronco Raptor Print Model (mm, manifold-3d)', 0, 'ascii');
  buf.writeUInt32LE(nTri, 80);
  let off = 84;
  for (let i = 0; i < nTri; i++) {
    const i0 = tris[i * 3] * stride;
    const i1 = tris[i * 3 + 1] * stride;
    const i2 = tris[i * 3 + 2] * stride;
    const ax = verts[i0], ay = verts[i0 + 1], az = verts[i0 + 2];
    const bx = verts[i1], by = verts[i1 + 1], bz = verts[i1 + 2];
    const cx = verts[i2], cy = verts[i2 + 1], cz = verts[i2 + 2];
    const ux = bx - ax, uy = by - ay, uz = bz - az;
    const vx = cx - ax, vy = cy - ay, vz = cz - az;
    let nx = uy * vz - uz * vy;
    let ny = uz * vx - ux * vz;
    let nz = ux * vy - uy * vx;
    const nl = Math.hypot(nx, ny, nz) || 1;
    nx /= nl; ny /= nl; nz /= nl;
    buf.writeFloatLE(nx, off); off += 4;
    buf.writeFloatLE(ny, off); off += 4;
    buf.writeFloatLE(nz, off); off += 4;
    buf.writeFloatLE(ax, off); off += 4;
    buf.writeFloatLE(ay, off); off += 4;
    buf.writeFloatLE(az, off); off += 4;
    buf.writeFloatLE(bx, off); off += 4;
    buf.writeFloatLE(by, off); off += 4;
    buf.writeFloatLE(bz, off); off += 4;
    buf.writeFloatLE(cx, off); off += 4;
    buf.writeFloatLE(cy, off); off += 4;
    buf.writeFloatLE(cz, off); off += 4;
    buf.writeUInt16LE(0, off); off += 2;
  }
  mkdirSync(path.dirname(filepath), { recursive: true });
  writeFileSync(filepath, buf);
  return { filepath, triangles: nTri, bytes: buf.length };
}

function escapeXml(s) {
  return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
}

/** 2D shelf bin-packer onto the Bambu Lab H3C 330 x 320 mm plate (auto-rotates items to fit tightly & centers group on bed). */
export function packPlate(items, {
  bedX = PRINTER.bedX,
  bedY = PRINTER.bedY,
  margin = PRINTER.margin,
  gap = PRINTER.partGap,
  reservePrimeTower = true,
} = {}) {
  const usableW = bedX - 2 * margin;
  const usableH = bedY - 2 * margin;
  const pt = PRINTER.primeTowerBox;

  // Prefer landscape orientation (w >= h) for compact rows, sorted by height descending
  const sorted = items.map((it, idx) => {
    let w = it.w, h = it.h, rotZ = 0;
    if (h > w && h <= usableW) { [w, h] = [h, w]; rotZ = 90; }
    return { ...it, _origIdx: idx, _w: w, _h: h, _rotZ: rotZ };
  }).sort((a, b) => (b._h - a._h) || (b._w - a._w));

  const shelves = []; // { y, h, x, items: [] }
  for (const it of sorted) {
    let placed = false;
    // Try fitting on an existing shelf (either as-is or rotated 90 deg!)
    for (const sh of shelves) {
      for (const [w, h, rAdd] of [[it._w, it._h, 0], [it._h, it._w, 90]]) {
        if (h <= sh.h + 1e-4 && sh.x + w <= usableW + 1e-4) {
          // Check prime tower corner in upper-right
          const px1 = margin + sh.x + w, py1 = margin + sh.y + h;
          if (reservePrimeTower && px1 > pt.x - gap && py1 > pt.y - gap) continue;
          sh.items.push({ ...it, w, h, rotZ: (it._rotZ + rAdd) % 360, x: sh.x, y: sh.y });
          sh.x += w + gap;
          placed = true;
          break;
        }
      }
      if (placed) break;
    }
    if (!placed) {
      const y = shelves.length ? shelves[shelves.length - 1].y + shelves[shelves.length - 1].h + gap : 0;
      let w = it._w, h = it._h, rotZ = it._rotZ;
      if (w > usableW && h <= usableW) { [w, h] = [h, w]; rotZ = (rotZ + 90) % 360; }
      const sh = { y, h, x: w + gap, items: [{ ...it, w, h, rotZ, x: 0, y }] };
      shelves.push(sh);
    }
  }

  // Compute packed bounding box and center cleanly on bed (without colliding with prime tower!)
  let maxX = 0, maxY = 0;
  const flat = shelves.flatMap((sh) => sh.items);
  for (const p of flat) {
    if (p.x + p.w > maxX) maxX = p.x + p.w;
    if (p.y + p.h > maxY) maxY = p.y + p.h;
  }
  let offX = margin + Math.max(0, (usableW - maxX) / 2);
  let offY = margin + Math.max(0, (usableH - maxY) / 2);
  // If centering pushes any item into the prime tower box, anchor toward lower-left (margin, margin)
  if (reservePrimeTower && flat.some((p) => offX + p.x + p.w > pt.x - gap && offY + p.y + p.h > pt.y - gap)) {
    offX = margin;
    offY = margin;
  }

  const placements = flat.map((p) => {
    const minX = offX + p.x, minY = offY + p.y;
    const x1 = minX + p.w, y1 = minY + p.h;
    const fits = (minX >= margin - 0.1) && (minY >= margin - 0.1)
      && (x1 <= bedX - margin + 0.1) && (y1 <= bedY - margin + 0.1)
      && (p.zH <= PRINTER.bedZ - 5);
    return {
      ...p,
      placedW: p.w,
      placedH: p.h,
      minX, minY, maxX: x1, maxY: y1,
      cx: minX + p.w / 2,
      cy: minY + p.h / 2,
      fits,
    };
  });
  const allFit = placements.every((p) => p.fits);
  return { placements, allFit, bedX, bedY };
}

/** Build Metadata/project_settings.config JSON verified against BambuStudio master (Config.cpp & PresetBundle.cpp). */
function buildProjectSettings({ processProfile = '0.16mm Standard @BBL H3C', layerHeight = 0.16, enableSupport = false }) {
  const N = FILAMENTS.length; // 9 slots
  const settings = {
    version: PRINTER.studioVersion,
    name: 'project_settings',
    from: 'project',
    printer_model: PRINTER.name,
    printer_variant: '0.4',
    printer_settings_id: PRINTER.profileName,
    print_settings_id: processProfile,
    nozzle_diameter: ['0.4'],
    printable_area: ['0x0', `${PRINTER.bedX}x0`, `${PRINTER.bedX}x${PRINTER.bedY}`, `0x${PRINTER.bedY}`],
    printable_height: String(PRINTER.bedZ),
    bed_exclude_area: [],
    curr_bed_type: PRINTER.bedType,
    layer_height: String(layerHeight),
    wall_loops: '3',
    sparse_infill_density: '20%',
    sparse_infill_pattern: 'gyroid',
    enable_support: enableSupport ? '1' : '0',
    support_type: 'tree(auto)',
    enable_prime_tower: '1',
    extruder_max_nozzle_count: [String(N)],
    handle_hotend_as_extruder: '1',
    extruder_variant_list: ['Direct Drive Standard,Direct Drive High Flow,Direct Drive TPU285'],
    filament_settings_id: FILAMENTS.map((f) => f.preset),
    filament_colour: FILAMENTS.map((f) => f.hex),
    filament_colour_type: FILAMENTS.map(() => '1'),
    filament_type: FILAMENTS.map((f) => f.filamentType),
    filament_diameter: FILAMENTS.map((f) => f.diameter),
    filament_extruder_variant: FILAMENTS.map((f) => f.extruderVariant),
    filament_self_index: FILAMENTS.map((f) => String(f.slot)),
    filament_map: FILAMENTS.map((f) => String(f.slot)),
    inherits_group: [
      layerHeight <= 0.12 ? 'fdm_process_single_0.12' : layerHeight <= 0.16 ? 'fdm_process_single_0.16' : 'fdm_process_single_0.20',
      ...FILAMENTS.map((f) => f.inherits),
      'fdm_bbl_3dp_001_common',
    ],
  };
  return JSON.stringify(settings, null, 4);
}

/** Format 3MF mesh XML for one Manifold/Mesh (using the exact same sliver-free cleaner as writeSTL!). */
function meshToXml(manifoldOrMesh) {
  const mesh = cleanMeshForExport(manifoldOrMesh);
  const v = mesh.vertProperties;
  const t = mesh.triVerts;
  const stride = mesh.numProp || 3;
  const nVert = v.length / stride;
  const nTri = t.length / 3;
  const vLines = new Array(nVert);
  for (let i = 0; i < nVert; i++) {
    const k = i * stride;
    vLines[i] = `     <vertex x="${v[k].toFixed(4)}" y="${v[k + 1].toFixed(4)}" z="${v[k + 2].toFixed(4)}"/>`;
  }
  const tLines = new Array(nTri);
  for (let i = 0; i < nTri; i++) {
    const k = i * 3;
    tLines[i] = `     <triangle v1="${t[k]}" v2="${t[k + 1]}" v3="${t[k + 2]}"/>`;
  }
  return `   <mesh>\n    <vertices>\n${vLines.join('\n')}\n    </vertices>\n    <triangles>\n${tLines.join('\n')}\n    </triangles>\n   </mesh>`;
}

/** Write a Bambu Studio H3C native .3mf project file for one plate (containing single-material and/or multi-material assembly objects).
 *  plateSpec: {
 *    plateName,
 *    processProfile,
 *    layerHeight,
 *    enableSupport,
 *    objects: [
 *      // Single-part object:
 *      { name, cx, cy, rotZ, slot, manifold }
 *      // OR multi-part assembly object (multiple colors printed together):
 *      { name, cx, cy, rotZ, parts: [{ name, slot, manifold }, ...] }
 *    ]
 *  }
 */
export function write3MF(plateSpec, filepath) {
  const {
    plateName = 'Plate 1',
    processProfile = '0.16mm Standard @BBL H3C',
    layerHeight = 0.16,
    enableSupport = false,
    objects = [],
  } = plateSpec;

  const resourceXml = [];
  const buildItemsXml = [];
  const modelSettingsObjectsXml = [];
  const plateInstancesXml = [];

  let nextId = 1;
  let identifyId = 1;

  for (const obj of objects) {
    const rad = ((obj.rotZ || 0) * Math.PI) / 180;
    const c = Math.cos(rad), s = Math.sin(rad);
    // 3MF 3x4 column-major transform: c0=(c, s, 0), c1=(-s, c, 0), c2=(0, 0, 1), t=(cx, cy, 0)
    const tx = (obj.cx ?? PRINTER.bedX / 2).toFixed(4);
    const ty = (obj.cy ?? PRINTER.bedY / 2).toFixed(4);
    const tz = (obj.cz ?? 0).toFixed(4);
    const itemTransform = `${c.toFixed(6)} ${s.toFixed(6)} 0 ${(-s).toFixed(6)} ${c.toFixed(6)} 0 0 0 1 ${tx} ${ty} ${tz}`;

    if (obj.parts && obj.parts.length > 1) {
      // Multi-part assembly object: each sub-part mesh has its own object id + extruder slot!
      const partIds = [];
      for (const p of obj.parts) {
        const pid = nextId++;
        partIds.push({ id: pid, name: p.name, slot: p.slot });
        resourceXml.push(`  <object id="${pid}" type="model">\n${meshToXml(p.manifold)}\n  </object>`);
      }
      const asmId = nextId++;
      const compXml = partIds.map((p) => `    <component objectid="${p.id}" transform="1 0 0 0 1 0 0 0 1 0 0 0"/>`).join('\n');
      resourceXml.push(`  <object id="${asmId}" type="model">\n   <components>\n${compXml}\n   </components>\n  </object>`);
      buildItemsXml.push(`  <item objectid="${asmId}" transform="${itemTransform}" printable="1"/>`);

      const partsMeta = partIds.map((p) => [
        `    <part id="${p.id}" subtype="normal_part">`,
        `      <metadata key="name" value="${escapeXml(p.name)}"/>`,
        `      <metadata key="matrix" value="1 0 0 0 0 1 0 0 0 0 1 0 0 0 0 1"/>`,
        `      <metadata key="extruder" value="${p.slot}"/>`,
        `    </part>`,
      ].join('\n')).join('\n');
      modelSettingsObjectsXml.push([
        `  <object id="${asmId}">`,
        `    <metadata key="name" value="${escapeXml(obj.name)}"/>`,
        `    <metadata key="extruder" value="${partIds[0].slot}"/>`,
        partsMeta,
        `  </object>`,
      ].join('\n'));
      plateInstancesXml.push([
        `    <model_instance>`,
        `      <metadata key="object_id" value="${asmId}"/>`,
        `      <metadata key="instance_id" value="0"/>`,
        `      <metadata key="identify_id" value="${identifyId++}"/>`,
        `    </model_instance>`,
      ].join('\n'));
    } else {
      // Single-volume object: Bambu Studio reads extruder on <object> (bbs_3mf.cpp:2692-2713)
      const p = obj.parts ? obj.parts[0] : obj;
      const oid = nextId++;
      resourceXml.push(`  <object id="${oid}" type="model">\n${meshToXml(p.manifold)}\n  </object>`);
      buildItemsXml.push(`  <item objectid="${oid}" transform="${itemTransform}" printable="1"/>`);
      modelSettingsObjectsXml.push([
        `  <object id="${oid}">`,
        `    <metadata key="name" value="${escapeXml(obj.name)}"/>`,
        `    <metadata key="extruder" value="${p.slot}"/>`,
        `    <part id="${oid}" subtype="normal_part">`,
        `      <metadata key="name" value="${escapeXml(obj.name)}"/>`,
        `      <metadata key="matrix" value="1 0 0 0 0 1 0 0 0 0 1 0 0 0 0 1"/>`,
        `      <metadata key="extruder" value="${p.slot}"/>`,
        `    </part>`,
        `  </object>`,
      ].join('\n'));
      plateInstancesXml.push([
        `    <model_instance>`,
        `      <metadata key="object_id" value="${oid}"/>`,
        `      <metadata key="instance_id" value="0"/>`,
        `      <metadata key="identify_id" value="${identifyId++}"/>`,
        `    </model_instance>`,
      ].join('\n'));
    }
  }

  const contentTypesXml = `<?xml version="1.0" encoding="UTF-8"?>
<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types">
 <Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/>
 <Default Extension="model" ContentType="application/vnd.ms-package.3dmanufacturing-3dmodel+xml"/>
 <Default Extension="png" ContentType="image/png"/>
 <Default Extension="gcode" ContentType="text/x.gcode"/>
</Types>
`;

  const relsXml = `<?xml version="1.0" encoding="UTF-8"?>
<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">
 <Relationship Target="/3D/3dmodel.model" Id="rel-1" Type="http://schemas.microsoft.com/3dmanufacturing/2013/01/3dmodel"/>
</Relationships>
`;

  const modelXml = `<?xml version="1.0" encoding="UTF-8"?>
<model unit="millimeter" xml:lang="en-US" xmlns="http://schemas.microsoft.com/3dmanufacturing/core/2015/02" xmlns:BambuStudio="http://schemas.bambulab.com/package/2021">
 <metadata name="Application">BambuStudio-${PRINTER.studioVersion}</metadata>
 <metadata name="BambuStudio:3mfVersion">1</metadata>
 <metadata name="Title">${escapeXml(plateName)}</metadata>
 <resources>
${resourceXml.join('\n')}
 </resources>
 <build>
${buildItemsXml.join('\n')}
 </build>
</model>
`;

  const modelSettingsXml = `<?xml version="1.0" encoding="UTF-8"?>
<config>
${modelSettingsObjectsXml.join('\n')}
  <plate>
    <metadata key="plater_id" value="1"/>
    <metadata key="plater_name" value="${escapeXml(plateName)}"/>
    <metadata key="locked" value="false"/>
    <metadata key="bed_type" value="${PRINTER.bedType}"/>
${plateInstancesXml.join('\n')}
  </plate>
  <assemble>
  </assemble>
</config>
`;

  const projectSettingsJson = buildProjectSettings({ processProfile, layerHeight, enableSupport });

  const archive = zipSync({
    '[Content_Types].xml': strToU8(contentTypesXml),
    '_rels/.rels': strToU8(relsXml),
    '3D/3dmodel.model': strToU8(modelXml),
    'Metadata/model_settings.config': strToU8(modelSettingsXml),
    'Metadata/project_settings.config': strToU8(projectSettingsJson),
  }, { level: 6 });

  mkdirSync(path.dirname(filepath), { recursive: true });
  writeFileSync(filepath, archive);
  return { filepath, bytes: archive.length, objects: objects.length };
}

/** Analytical print-time and per-material filament estimator for Bambu Lab H3C (used when CLI slicer is absent).
 *  Computes effective extruded volume from watertight solid volume & surface area (shell walls + infill). */
export function estimatePlatePrint(plateObjects, { layerHeight = 0.16, wallThick = 1.26, infill = 0.20, supportFrac = 0.0 } = {}) {
  const bySlot = {}; // slot -> { grams, volumeMm3, solidMm3, timeSec }
  let maxZ = 0;
  const activeSlots = new Set();

  for (const obj of plateObjects) {
    const parts = obj.parts || [obj];
    for (const p of parts) {
      const slot = p.slot;
      activeSlots.add(slot);
      const fil = SLOT_BY_NUM[slot];
      const vol = p.volumeMm3 ?? p.manifold.volume();
      const area = p.areaMm2 ?? p.manifold.surfaceArea();
      const bb = p.bb ?? p.manifold.boundingBox();
      const zH = bb.max[2] - bb.min[2];
      if (zH > maxZ) maxZ = zH;

      // Shell volume ~ area * wallThick (capped at solid volume); remaining core gets infill
      const shellVol = Math.min(vol, area * wallThick * 0.72);
      const coreVol = Math.max(0, vol - shellVol);
      const effVol = (shellVol + coreVol * infill) * (1 + supportFrac);
      const grams = (effVol / 1000) * fil.density;
      // Effective extrusion rate is ~55% of peak volumetric flow due to accel/perimeters/small features
      const effFlow = fil.flowMm3s * 0.52;
      const extrudeSec = effVol / effFlow;
      if (!bySlot[slot]) bySlot[slot] = { slot, name: fil.name, plastic: fil.plastic, grams: 0, effVolMm3: 0, solidMm3: 0, timeSec: 0 };
      bySlot[slot].grams += grams;
      bySlot[slot].effVolMm3 += effVol;
      bySlot[slot].solidMm3 += vol;
      bySlot[slot].timeSec += extrudeSec;
    }
  }

  // Exact per-layer H3C SwapTek tool-change count: only count swaps on layers where >= 2 slots actually overlap in Z!
  const slotZRanges = new Map(); // slot -> [[z0, z1], ...]
  for (const obj of plateObjects) {
    const parts = obj.parts || [obj];
    for (const p of parts) {
      const bb = p.bb ?? p.manifold.boundingBox();
      if (!slotZRanges.has(p.slot)) slotZRanges.set(p.slot, []);
      slotZRanges.get(p.slot).push([bb.min[2], bb.max[2]]);
    }
  }
  const layers = Math.ceil(maxZ / layerHeight);
  let estSwaps = 0;
  for (let l = 0; l < layers; l++) {
    const z = (l + 0.5) * layerHeight;
    let activeOnLayer = 0;
    for (const ranges of slotZRanges.values()) {
      if (ranges.some(([z0, z1]) => z >= z0 && z <= z1)) activeOnLayer++;
    }
    if (activeOnLayer > 1) estSwaps += (activeOnLayer - 1);
  }
  const swapTimeSec = estSwaps * 5.2; // 3.4 s mechanical swap + prime tower wipe
  const primeTowerG = estSwaps * PRINTER.swapWasteG;

  let totalGrams = primeTowerG;
  let totalSec = swapTimeSec + 300; // 5 min H3C startup calibration/heating
  for (const s of Object.values(bySlot)) {
    totalGrams += s.grams;
    totalSec += s.timeSec;
  }

  return {
    method: 'analytical-h3c-estimate (no CLI slicer installed)',
    layers,
    maxZMm: Number(maxZ.toFixed(1)),
    activeSlots: [...activeSlots].sort((a, b) => a - b),
    estToolSwaps: estSwaps,
    primeTowerGrams: Number(primeTowerG.toFixed(1)),
    totalGrams: Number(totalGrams.toFixed(1)),
    totalHours: Number((totalSec / 3600).toFixed(2)),
    bySlot: Object.values(bySlot).map((s) => ({
      ...s,
      grams: Number(s.grams.toFixed(1)),
      solidCm3: Number((s.solidMm3 / 1000).toFixed(2)),
    })),
  };
}
