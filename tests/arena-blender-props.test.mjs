// Blender-authored Metropolis props (blender/build.py → scripts/assets/build-blender-props.mjs): every prop the city
// loads is built, in both tiers, decodes, matches the collision box it dresses, stays inside its budget and is
// recorded with its source file and licence.
import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { NodeIO } from '@gltf-transform/core';
import { ALL_EXTENSIONS } from '@gltf-transform/extensions';
import { validateArenaProp } from '../scripts/assets/validate-arena-prop.mjs';
import { MeshoptDecoder } from 'meshoptimizer';
import { MAPS } from '../shared/arena/maps.mjs';

const HERO = { roofTank: 'tank', roofAC: 'ac', roofVent: 'vent', switchgearBank: 'switchgear', utilityCabinet: 'utility', wasteBin: 'bin', forklift: 'forklift',
  sedanSilver: 'car', sedanRed: 'car', pickup: 'pickup', cityBus: 'bus', boxVan: 'van' };
const lib = readFileSync('src/arena/scene/library.ts', 'utf8');
const manifest = JSON.parse(readFileSync('public/assets/arena/blender.json', 'utf8'));

test('the library loads exactly the props the Blender manifest records', () => {
  const m = lib.match(/HERO_PROPS: HeroPropKey\[\] = \[([^\]]+)\]/);
  assert.ok(m, 'HERO_PROPS declared');
  const keys = m[1].split(',').map(s => s.trim().replace(/'/g, ''));
  assert.deepEqual(keys.sort(), Object.keys(HERO).sort());
  assert.deepEqual(Object.keys(manifest.props).sort(), Object.keys(HERO).sort());
});

test('each Blender prop dresses a collision box type the Metropolis map really has', () => {
  const mats = new Set(MAPS.find(m => m.id === 'metropolis').boxes.map(b => b.mat));
  for (const mat of Object.values(HERO)) assert.ok(mats.has(mat), mat);
});

test('each Blender prop decodes in both tiers, fits its box, and stays within budget', async () => {
  await MeshoptDecoder.ready;
  const io = new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({ 'meshopt.decoder': MeshoptDecoder });
  for (const [key, entry] of Object.entries(manifest.props)) {
    assert.ok(existsSync(entry.source), `${key}: source ${entry.source}`);
    assert.ok(entry.license && entry.author, `${key}: licence recorded`);
    for (const tier of ['', 'mobile/']) {
      const file = `public/assets/arena/${tier}props/${key}.glb`;
      assert.ok(existsSync(file), file);
      const doc = await io.read(file), root = doc.getRoot();
      const triangles = validateArenaProp(doc, entry, file);
      assert.ok(triangles > 500, key);
      assert.equal(root.listMaterials().length, 1, `${key}: one material (one draw call per instance batch)`);
      for (const t of root.listTextures()) assert.equal(t.getMimeType(), 'image/ktx2', `${key}: KTX2 texture`);
    }
  }
});

test('asset intake rejects invalid normals and UVs before compression', async () => {
  await MeshoptDecoder.ready;
  const io = new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({ 'meshopt.decoder': MeshoptDecoder });
  const entry = manifest.props.roofTank;
  const doc = await io.read('public/assets/arena/' + entry.file);
  const primitive = doc.getRoot().listMeshes()[0].listPrimitives()[0];
  const normals = primitive.getAttribute('NORMAL');
  const original = normals.getElement(0, []);
  normals.setElement(0, [0, 0, 0]);
  assert.throws(() => validateArenaProp(doc, entry, 'roofTank'), /invalid vertex normal/);
  normals.setElement(0, original);
  const material = primitive.getMaterial(), normalMap = material.getNormalTexture();
  material.setNormalTexture(null);
  assert.throws(() => validateArenaProp(doc, entry, 'roofTank'), /missing baked PBR texture/);
  material.setNormalTexture(normalMap);
  const uv = primitive.getAttribute('TEXCOORD_0');
  for (let i = 0; i < uv.getCount(); i++) uv.setElement(i, [0, 0]);
  assert.throws(() => validateArenaProp(doc, entry, 'roofTank'), /collapsed atlas UVs/);
  primitive.setAttribute('TEXCOORD_0', null);
  assert.throws(() => validateArenaProp(doc, entry, 'roofTank'), /vertex attributes/);
});
