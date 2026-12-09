// Validate a Blender static prop before compression and after decoding either delivery tier.
// The Blender collision box uses Z up. The exported glTF uses Y up, with its origin on the floor.
import { getBounds } from '@gltf-transform/functions';

export function validateArenaProp(doc, entry, name) {
  const check = (ok, message) => { if (!ok) throw new Error(name + ': ' + message); };
  const root = doc.getRoot(), scenes = root.listScenes();
  check(scenes.length === 1, 'expected one export scene');
  const box = entry.collisionBox;
  check(Array.isArray(box) && box.length === 3 && box.every(n => Number.isFinite(n) && n > 0), 'invalid collision box');
  const { min, max } = getBounds(scenes[0]);
  for (const [axis, expected] of [box[0], box[2], box[1]].entries()) {
    check(Math.abs((max[axis] - min[axis]) / expected - 1) < .1, 'dimensions disagree with collision box');
  }
  check(Math.abs(min[1]) < .01, 'origin must be at floor level');
  let triangles = 0;
  for (const mesh of root.listMeshes()) for (const primitive of mesh.listPrimitives()) {
    check(primitive.getMode() === 4, 'expected triangles');
    const pos = primitive.getAttribute('POSITION');
    const norm = primitive.getAttribute('NORMAL');
    const uv = primitive.getAttribute('TEXCOORD_0');
    check(pos && norm && uv && pos.getCount() === norm.getCount() && pos.getCount() === uv.getCount(), 'missing or mismatched vertex attributes');
    const material = primitive.getMaterial();
    check(material?.getBaseColorTexture() && material.getNormalTexture() && material.getMetallicRoughnessTexture() && material.getOcclusionTexture(), 'missing baked PBR texture');
    const v = [], n = [], t = [];
    let minU = Infinity, maxU = -Infinity, minV = Infinity, maxV = -Infinity;
    for (let i = 0; i < pos.getCount(); i++) {
      pos.getElement(i, v); norm.getElement(i, n); uv.getElement(i, t);
      check(v.every(Number.isFinite) && t.every(Number.isFinite), 'non-finite position or UV');
      minU = Math.min(minU, t[0]); maxU = Math.max(maxU, t[0]);
      minV = Math.min(minV, t[1]); maxV = Math.max(maxV, t[1]);
      check(Math.abs(Math.hypot(...n) - 1) < .02, 'invalid vertex normal');
    }
    check(minU < maxU && minV < maxV, 'collapsed atlas UVs');
    const indices = primitive.getIndices();
    if (indices) for (const index of indices.getArray()) check(index < pos.getCount(), 'index outside vertex buffer');
    const count = indices?.getCount() ?? pos.getCount();
    check(count % 3 === 0, 'incomplete triangle');
    triangles += count / 3;
  }
  const cap = entry.family === 'Vehicles' ? 14000 : 8000;
  check(triangles > 0 && triangles <= cap, 'triangle budget exceeded or mesh empty');
  return triangles;
}
