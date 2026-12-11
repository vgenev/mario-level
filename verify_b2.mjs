import assert from 'node:assert/strict';
import { createLevel, getTile, setTile, isSolid, getLevelWidth, getTileAt, setTileAt, loadLevel } from './src/level.js';
import { createCamera, updateCamera, getCameraX, getCameraY } from './src/camera.js';

console.log('Testing B2 contract API...');

// Test level API
assert.strictEqual(getLevelWidth(), 180, 'getLevelWidth should return 180');
assert.strictEqual(getTileAt(0, 13), 1, 'getTileAt(0,13) should return GROUND (1)');
assert.strictEqual(getTileAt(0, 0), 0, 'getTileAt(0,0) should return EMPTY (0)');

// Test setTileAt
setTileAt(5, 5, 2);
assert.strictEqual(getTileAt(5, 5), 2, 'setTileAt should set tile to 2');

// Test loadLevel
const testLevel = {
    width: 10,
    height: 10,
    tiles: new Array(100).fill(0),
    spawns: [],
    flagX: 8
};
const loaded = loadLevel(testLevel);
assert.strictEqual(loaded.width, 10, 'loadLevel width');
assert.strictEqual(loaded.height, 10, 'loadLevel height');
assert.strictEqual(getLevelWidth(), 10, 'After loadLevel, getLevelWidth should return new width');

// Test camera API (isolated)
assert.strictEqual(getCameraX(), 0, 'Initial camera X should be 0');
assert.strictEqual(getCameraY(), 0, 'Initial camera Y should be 0');

updateCamera({ x: 100 });
assert.strictEqual(getCameraX(), 0, 'updateCamera({x:100}) -> 0');
updateCamera({ x: 332 });
assert.strictEqual(getCameraX(), 12, 'updateCamera({x:332}) -> 12');
updateCamera({ x: 780 });
assert.strictEqual(getCameraX(), 460, 'updateCamera({x:780}) -> 460');
updateCamera({ x: 1000 });
assert.strictEqual(getCameraX(), 680, 'updateCamera({x:1000}) -> 680');
updateCamera({ x: 99999 });
assert.strictEqual(getCameraX(), 4960, 'updateCamera clamps at max 4960');
updateCamera({ x: -100 });
assert.strictEqual(getCameraX(), 0, 'updateCamera clamps at min 0');

// Legacy updateCamera + NaN guard + view wider than level
const cam = createCamera(180 * 32, 800);
updateCamera(cam, 100);
assert.strictEqual(cam.x, 0, 'Legacy updateCamera(cam, 100) -> 0');

const cam2 = createCamera(180 * 32, 800);
cam2.x = 100;
updateCamera(cam2, NaN);
assert.strictEqual(cam2.x, 100, 'NaN guard should leave cam.x untouched');

const wideCam = createCamera(400, 800);
updateCamera(wideCam, 350);
assert.strictEqual(wideCam.x, 0, 'View wider than level -> 0');

// Live facade binding verification (Repro A & Repro B)
const frames = [];
const listeners = {};
let fillRectCalls = [];
const ctx = new Proxy({}, {
    get(target, prop) {
        if (prop === 'fillRect') return (x, y, w, h) => { fillRectCalls.push({ x, y, w, h }); };
        if (prop === 'strokeRect' || prop === 'fillText') return () => {};
        return target[prop];
    },
    set(target, prop, value) {
        target[prop] = value;
        return true;
    }
});

globalThis.document = { getElementById: () => ({ getContext: () => ctx }) };
globalThis.window = {
    addEventListener: (ev, fn) => { (listeners[ev] ||= []).push(fn); },
    __MARIO_DEBUG__: null
};
globalThis.requestAnimationFrame = (cb) => { frames.push(cb); return frames.length; };

await import('./src/main.js');
const debug = globalThis.window.__MARIO_DEBUG__;
assert.ok(debug && debug.camera, 'window.__MARIO_DEBUG__.camera must exist');

// Repro A: drive 200 frames with ArrowRight held
(listeners.keydown || []).forEach(fn => fn({ code: 'ArrowRight', preventDefault() {} }));
let t = 1000;
frames[0](t);
for (let i = 0; i < 200; i++) {
    t += 1000 / 60;
    frames[0](t);
}
assert.ok(debug.camera.x > 0, `Expected live camera.x > 0, got ${debug.camera.x}`);
assert.strictEqual(getCameraX(), debug.camera.x, 'Contract getCameraX() must equal live camera.x');
assert.strictEqual(getCameraY(), 0, 'Contract getCameraY() must equal 0');

// Repro B: reset player & camera to 0, mutate tile (2,2) via contract setTileAt, verify rendered 32x32 at (64,64)
(listeners.keyup || []).forEach(fn => fn({ code: 'ArrowRight', preventDefault() {} }));
debug.player.x = 0;
updateCamera(debug.camera, 0);
fillRectCalls = [];
t += 1000 / 60;
frames[0](t);
const beforeCount = fillRectCalls.filter(c => c.x === 64 && c.y === 64 && c.w === 32 && c.h === 32).length;
assert.strictEqual(beforeCount, 0, 'Expected 0 draws at (64,64) before setTileAt');

setTileAt(2, 2, 10);
fillRectCalls = [];
t += 1000 / 60;
frames[0](t);
const afterCount = fillRectCalls.filter(c => c.x === 64 && c.y === 64 && c.w === 32 && c.h === 32).length;
assert.strictEqual(afterCount, 1, 'Expected 1 draw at (64,64) after setTileAt(2,2,10)');

console.log(`All B2 contract + live-binding tests passed! (live camera.x=${debug.camera.x}, setTileAt draws=${afterCount})`);
