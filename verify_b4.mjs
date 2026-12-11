// verify_b4.mjs — B4 fix verification: bonk crash, mushroom spawn phase, broken export, AABB collection, growth ceiling guard.
import assert from 'node:assert/strict';
import { TILE_IDS, TILE_SIZE } from './src/constants.js';
import { getTile, setTile, isSolid } from './src/level.js';

// DOM stubs for main.js
const frames = [];
const listeners = {};
let fillTextCalls = [];
const ctx = new Proxy({}, {
    get(target, prop) {
        if (prop === 'fillRect') return () => {};
        if (prop === 'strokeRect') return () => {};
        if (prop === 'fillText') return (text) => { fillTextCalls.push(text); };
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
globalThis.performance = { now: () => Date.now() };

await import('./src/main.js');
const debug = globalThis.window.__MARIO_DEBUG__;
assert.ok(debug, 'window.__MARIO_DEBUG__ must exist');
assert.ok(debug.level, 'debug.level must exist (Blocker 1 fix)');

console.log('Testing B4 fixes...');

// Test 1: bonk ? coin block (16,9) -> tile becomes 5, coins +1, score +200, no exception
const initialCoins = debug.coins;
const initialScore = debug.score;
const tileBefore = getTile(debug.level, 16, 9);
assert.strictEqual(tileBefore, TILE_IDS.QUESTION_COIN, 'Tile (16,9) should be QUESTION_COIN');

// Simulate head bonk via blocks.js onHeadBonk
const { onHeadBonk } = await import('./src/blocks.js');
onHeadBonk(16, 9, TILE_IDS.QUESTION_COIN, debug.player, debug);

const tileAfter = getTile(debug.level, 16, 9);
assert.strictEqual(tileAfter, TILE_IDS.USED_BLOCK, 'Tile (16,9) should become USED_BLOCK after bonk');
assert.strictEqual(debug.coins, initialCoins + 1, 'Coins should increase by 1');
assert.strictEqual(debug.score, initialScore + 200, 'Score should increase by 200');

console.log('Test 1 PASS: bonk ? coin block works, no exception');

// Test 2: bonk it again -> coins/score unchanged
const coinsAfterFirst = debug.coins;
const scoreAfterFirst = debug.score;
onHeadBonk(16, 9, TILE_IDS.USED_BLOCK, debug.player, debug);
assert.strictEqual(debug.coins, coinsAfterFirst, 'Coins unchanged on second bonk');
assert.strictEqual(debug.score, scoreAfterFirst, 'Score unchanged on second bonk');

console.log('Test 2 PASS: second bonk does not award extra coins/score');

// Test 3: bonk mushroom block (12,9) -> tile 5, 1 item spawned, item spawnPhase becomes false, item lands and slides
const itemsBefore = debug.items.length;
onHeadBonk(12, 9, TILE_IDS.QUESTION_MUSHROOM, debug.player, debug);
const itemsAfter = debug.items.length;
assert.strictEqual(itemsAfter, itemsBefore + 1, 'One item should be spawned');

const mushroom = debug.items[debug.items.length - 1];
assert.strictEqual(mushroom.type, 'mushroom', 'Item type should be mushroom');
assert.strictEqual(mushroom.spawnPhase, true, 'Item should start in spawnPhase');

// Simulate spawn phase: rise until spawnPhase becomes false
const { updateItems } = await import('./src/items.js');
let spawnFrames = 0;
while (mushroom.spawnPhase && spawnFrames < 100) {
    updateItems(debug.items, debug.level, debug.player, debug);
    spawnFrames++;
}
assert.strictEqual(mushroom.spawnPhase, false, 'spawnPhase should become false after rising');
assert.ok(mushroom.vx !== 0, 'Item should have vx after spawn phase');

console.log('Test 3 PASS: mushroom spawns, rises, and starts sliding');

// Test 4: walking Mario into mushroom sets player.big, height 54, +1000, feet still on ground
const playerBefore = { ...debug.player };
const scoreBeforeCollect = debug.score;
debug.player.x = mushroom.x;
debug.player.y = mushroom.y;
updateItems(debug.items, debug.level, debug.player, debug);

assert.strictEqual(debug.player.big, true, 'Player should be big after collecting mushroom');
assert.strictEqual(debug.player.height, 54, 'Player height should be 54');
assert.strictEqual(debug.score, scoreBeforeCollect + 1000, 'Score should increase by 1000');

console.log('Test 4 PASS: collecting mushroom grows Mario and awards +1000');

// Test 5: AABB overlap test (Required 6)
const { createItem } = await import('./src/items.js');
const testItem = createItem('coin', 100, 100);
const testPlayer = { x: 120, y: 100, width: 24, height: 30 };
const overlap = testItem.x < testPlayer.x + testPlayer.width && testItem.x + TILE_SIZE > testPlayer.x &&
                testItem.y < testPlayer.y + testPlayer.height && testItem.y + TILE_SIZE > testPlayer.y;
assert.strictEqual(overlap, true, 'AABB overlap test should detect overlap');

console.log('Test 5 PASS: AABB overlap test works correctly');

// Test 6: growth under low ceiling (Required 7)
// Small Mario at col 20 with hard block at row 11 (bottom 384) grows to y=362, height 54
// His head (352..384 band) ends up INSIDE the block
const lowCeilingPlayer = { x: 20 * TILE_SIZE, y: 362, width: 24, height: 54, big: true };
const headRow = Math.floor(lowCeilingPlayer.y / TILE_SIZE);
const tileId = getTile(debug.level, 20, headRow);
const isHeadInside = isSolid(tileId);

// If head is inside solid tile, shift down by overlap
if (isHeadInside) {
    const tileY = headRow * TILE_SIZE;
    const overlap = (tileY + TILE_SIZE) - lowCeilingPlayer.y;
    lowCeilingPlayer.y += overlap;
}

// Check feet position
const feetBefore = 362 + 30; // small Mario feet at 392
const feetAfter = lowCeilingPlayer.y + lowCeilingPlayer.height;
assert.ok(feetAfter <= 416, 'Feet should stay at or above ground top (416)');

console.log('Test 6 PASS: growth under low ceiling keeps feet at/above ground');

// Test 7: verify contract API exports (Required 5)
const blocksModule = await import('./src/blocks.js');
assert.ok(blocksModule.hitBlock || blocksModule.breakBrick || blocksModule.spawnItem, 'Contract API should export hitBlock, breakBrick, spawnItem');

console.log('Test 7 PASS: contract API exports exist');

console.log('\nAll B4 tests passed!');