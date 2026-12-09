// Exercise the actual Arena materials on a small WebGL target so roof masking and resource disposal
// can be verified independently of frame rate and map streaming.
import assert from 'node:assert/strict';
import { createServer } from 'vite';
import { launch } from './support/browser.mjs';

const server = await createServer({ server: { host: '127.0.0.1', port: 0 }, logLevel: 'warn' });
await server.listen();
const browser = await launch();
try {
  const page = await browser.newPage();
  // Load modules via Vite without starting the campus render loop.
  await page.route('**/snow-test.html', route => route.fulfill({ contentType: 'text/html', body: '<canvas></canvas>' }));
  await page.goto(server.resolvedUrls.local[0] + 'snow-test.html');
  const result = await page.evaluate(async () => {
    const { createSnow, heightfield } = await import('/src/arena/scene/city/weather.ts');
    const { addLayers, cityWeather } = await import('/src/arena/scene/city/surfaces.ts');
    const T = await import('/node_modules/.vite/deps/three.js');
    const renderer = new T.WebGLRenderer({ canvas: document.querySelector('canvas') });
    const target = new T.WebGLRenderTarget(32, 32);
    renderer.setRenderTarget(target);
    const scene = new T.Scene();
    const camera = new T.OrthographicCamera(-2, 2, 2, -2, .1, 30);
    camera.position.set(0, 10, 0); camera.up.set(0, 0, -1); camera.lookAt(0, 0, 0);
    const field = heightfield([{ min: [-2, 2, -2], max: [0, 3, 2], mat: 'roof' }], [-2, -2, 2, 2], 0);
    cityWeather.uHeight.value = field.tex; cityWeather.uHeightBox.value.copy(field.origin);
    const floor = new T.Mesh(new T.PlaneGeometry(4, 4), addLayers(new T.MeshStandardMaterial({ color: '#202020' }), 'wet'));
    floor.rotation.x = -Math.PI / 2;
    scene.add(floor, new T.AmbientLight(0xffffff, 2));
    const pixels = new Uint8Array(32 * 32 * 4);
    const surface = cover => {
      cityWeather.uSnow.value = cover;
      renderer.render(scene, camera);
      renderer.readRenderTargetPixels(target, 0, 0, 32, 32, pixels);
      const sum = [0, 0];
      for (let y = 0; y < 32; y++) for (let x = 0; x < 32; x++) sum[Number(x >= 16)] += pixels[(y * 32 + x) * 4];
      return sum.map(v => v / 512);
    };
    const dry = surface(0), fresh = surface(.65), winter = surface(1);
    const baseline = renderer.info.memory.geometries;
    const snow = createSnow(field, 0, 1000);
    snow.update(4, camera.position, 1 / 32);
    scene.add(snow.points); renderer.render(scene, camera);
    const calls = renderer.info.render.calls, points = renderer.info.render.points;
    scene.remove(snow.points); snow.dispose();
    const released = renderer.info.memory.geometries === baseline;
    field.tex.dispose(); floor.material.dispose(); floor.geometry.dispose(); target.dispose(); renderer.dispose();
    return { dry, fresh, winter, calls, points, released };
  });
  assert.ok(result.dry[0] > 0);
  assert.equal(result.winter[0], result.dry[0], 'sheltered floor stays dry');
  assert.ok(result.winter[1] > result.dry[1] + 10, 'exposed floor accumulates snow');
  assert.equal(result.fresh[0], result.dry[0]);
  assert.ok(result.dry[1] < result.fresh[1] && result.fresh[1] < result.winter[1]);
  assert.equal(result.calls, 2); assert.equal(result.points, 1000); assert.ok(result.released);
  console.log(result);
} finally {
  await browser.close();
  await server.close();
}
