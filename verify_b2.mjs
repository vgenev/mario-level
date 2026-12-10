import { createLevel, getTile, setTile, isSolid, getLevelWidth, getTileAt, setTileAt, loadLevel } from './src/level.js';
import { createCamera, updateCamera, getCameraX, getCameraY } from './src/camera.js';

console.log('Testing B2 contract API...');

// Test level API
console.log('getLevelWidth():', getLevelWidth());
console.assert(getLevelWidth() === 180, 'getLevelWidth should return 180');

console.log('getTileAt(0,13):', getTileAt(0, 13));
console.assert(getTileAt(0, 13) === 1, 'getTileAt(0,13) should return GROUND (1)');

console.log('getTileAt(0,0):', getTileAt(0, 0));
console.assert(getTileAt(0, 0) === 0, 'getTileAt(0,0) should return EMPTY (0)');

// Test setTileAt
setTileAt(5, 5, 2);
console.log('After setTileAt(5,5,2), getTileAt(5,5):', getTileAt(5, 5));
console.assert(getTileAt(5, 5) === 2, 'setTileAt should set tile to 2');

// Test loadLevel
const testLevel = {
    width: 10,
    height: 10,
    tiles: new Array(100).fill(0),
    spawns: [],
    flagX: 8
};
const loaded = loadLevel(testLevel);
console.log('loadLevel returned:', loaded.width, 'x', loaded.height);
console.assert(loaded.width === 10 && loaded.height === 10, 'loadLevel should return level with correct dimensions');
console.assert(getLevelWidth() === 10, 'After loadLevel, getLevelWidth should return new width');

// Test camera API
console.log('getCameraX():', getCameraX());
console.assert(getCameraX() === 0, 'Initial camera X should be 0');

console.log('getCameraY():', getCameraY());
console.assert(getCameraY() === 0, 'Initial camera Y should be 0');

// Test updateCamera with player object (contract form)
updateCamera({ x: 1000 });
console.log('After updateCamera({x:1000}), getCameraX():', getCameraX());
console.assert(getCameraX() === 680, 'updateCamera({x:1000}) should set camera.x to 680');

// Test updateCamera with camera object (legacy form)
const cam = createCamera(180 * 32, 800);
updateCamera(cam, 100);
console.log('Legacy updateCamera(cam, 100), cam.x:', cam.x);
console.assert(cam.x === 0, 'Legacy updateCamera should work');

// Test NaN guard
const cam2 = createCamera(180 * 32, 800);
cam2.x = 100; // Set to valid value
updateCamera(cam2, NaN);
console.log('After updateCamera(cam2, NaN), cam2.x:', cam2.x);
console.assert(cam2.x === 100, 'NaN guard should prevent camera.x from becoming NaN');

console.log('All B2 contract API tests passed!');