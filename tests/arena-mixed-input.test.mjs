import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { createServer } from 'vite';
import { B } from '../shared/arena/sim.mjs';

test('touch and controller hold their own buttons and unplugging clears the controller', async t => {
  const cacheDir = await mkdtemp(join(tmpdir(), 'arena-input-test-'));
  const server = await createServer({ cacheDir, configFile: false, optimizeDeps: { noDiscovery: true }, server: { middlewareMode: true, hmr: false, watch: null } });
  t.after(async () => {
    await server.close();
    await rm(cacheDir, { recursive: true, force: true });
  });
  const { hold, buttons, pollGamepad } = await server.ssrLoadModule('/src/arena/input.ts');
  const pad = { connected: true, buttons: Array.from({ length: 16 }, () => ({ pressed: false, value: 0 })), axes: [0, 0, 0, 0] };
  let pads = [pad];
  Object.defineProperty(navigator, 'getGamepads', { configurable: true, value: () => pads });
  t.after(() => { delete navigator.getGamepads; });

  hold(B.FIRE, true);
  buttons(); // Consume the touch-down latch.
  pollGamepad(.016, 0, 1);
  assert.ok(buttons() & B.FIRE, 'idle gamepad preserves a touch hold');
  pad.buttons[7].pressed = true;
  pollGamepad(.016, 0, 1);
  hold(B.FIRE, false);
  assert.ok(buttons() & B.FIRE, 'releasing touch preserves the controller trigger');
  pads = [];
  pollGamepad(.016, 0, 1);
  assert.equal(buttons() & B.FIRE, 0, 'unplugged controller releases the trigger');
});
