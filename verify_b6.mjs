// verify_b6.mjs — B6 fix verification: resetGame, state machine, timer, lives, flagpole victory, audio wiring.
import assert from 'node:assert/strict';
import { TILE_IDS, TILE_SIZE } from './src/constants.js';
import { getTile, setTile } from './src/level.js';
import { playBackgroundMusic, stopBackgroundMusic } from './src/audio.js';

let fakeNow = 10000;
let audioCtxCreated = 0;
let oscStartCount = 0;
const listeners = {};
let rafCb = null;

const ctx = new Proxy({}, {
    get(target, prop) {
        if (prop === 'fillRect' || prop === 'strokeRect' || prop === 'fillText') return () => {};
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
    __MARIO_DEBUG__: null,
    AudioContext: class {
        constructor() {
            audioCtxCreated++;
            this.state = 'running';
            this.currentTime = 0;
            this.destination = {};
        }
        createOscillator() {
            return {
                connect: () => {},
                start: () => { oscStartCount++; },
                stop: () => {},
                frequency: { setValueAtTime: () => {}, exponentialRampToValueAtTime: () => {} }
            };
        }
        createGain() {
            return {
                connect: () => {},
                gain: { setValueAtTime: () => {}, exponentialRampToValueAtTime: () => {} }
            };
        }
        resume() { return Promise.resolve(); }
    }
};
globalThis.requestAnimationFrame = (cb) => { rafCb = cb; return 1; };
globalThis.performance = { now: () => fakeNow };

const DT = 1000 / 60;
function stepFrames(n) {
    for (let i = 0; i < n; i++) {
        fakeNow += DT;
        const cb = rafCb;
        rafCb = null;
        assert.ok(cb, 'requestAnimationFrame loop must stay alive');
        cb(fakeNow);
    }
}
function fireKey(type, code) {
    for (const fn of (listeners[type] || [])) fn({ code, preventDefault() {} });
}

await import('./src/main.js');
const debug = globalThis.window.__MARIO_DEBUG__;
assert.ok(debug && debug.level && typeof debug.resetGame === 'function', '__MARIO_DEBUG__ + resetGame must exist');
assert.strictEqual(typeof playBackgroundMusic, 'function', 'playBackgroundMusic export required');
assert.strictEqual(typeof stopBackgroundMusic, 'function', 'stopBackgroundMusic export required');

// a) 5 frames before any gesture -> no throw, AudioContext count still 0
stepFrames(6);
assert.strictEqual(audioCtxCreated, 0, 'AudioContext must not be created at module load');
console.log('PASS a: 0 AudioContext at module load');

// b) real keydown gesture -> AudioContext >= 1 and jump emits >= 1 oscillator.start()
stepFrames(40); // land player on ground
const oscBeforeJump = oscStartCount;
fireKey('keydown', 'Space');
stepFrames(2);
fireKey('keyup', 'Space');
assert.ok(audioCtxCreated >= 1, `Expected AudioContext >= 1 after keydown, got ${audioCtxCreated}`);
assert.ok(oscStartCount > oscBeforeJump, `Expected jump oscillator.start() > ${oscBeforeJump}, got ${oscStartCount}`);
console.log(`PASS b: AudioContext=${audioCtxCreated}, jump osc starts=${oscStartCount - oscBeforeJump}`);

// c) fall into pit -> lives 3->2, respawn at (100,300) playing after ~2s; lives=1 -> gameover
debug.player.x = 46 * TILE_SIZE + 4;
debug.player.y = 490;
stepFrames(2);
assert.strictEqual(debug.lives, 2, 'Lives should drop 3 -> 2 once');
assert.strictEqual(debug.state, 'dead', 'State should enter dead');
stepFrames(119);
assert.strictEqual(debug.state, 'playing', 'State should return to playing after ~2s');
assert.strictEqual(debug.player.x, 100, 'Respawn x=100');
assert.strictEqual(debug.player.y, 300, 'Respawn y=300');

debug.lives = 1;
debug.player.dead = true;
stepFrames(2);
assert.strictEqual(debug.lives, 0, 'Lives should drop 1 -> 0');
stepFrames(125);
assert.strictEqual(debug.state, 'gameover', 'State should become gameover when lives reach 0');

// Restart via KeyR from gameover
fireKey('keydown', 'KeyR');
fireKey('keyup', 'KeyR');
assert.strictEqual(debug.state, 'playing', 'KeyR from gameover should restart to playing');
assert.strictEqual(debug.lives, 3, 'KeyR restart resets lives to 3');
console.log('PASS c: pit death -> respawn -> gameover -> KeyR restart');

// d) timer decrements while playing
const timeBefore = debug.time;
stepFrames(50);
assert.ok(debug.time < timeBefore, `Expected time to decrement from ${timeBefore}, got ${debug.time}`);
console.log(`PASS d: timer decremented ${timeBefore} -> ${debug.time}`);

// e) flagpole victory
const scoreBefore = debug.score;
debug.player.x = debug.level.flagX * TILE_SIZE;
stepFrames(2);
assert.strictEqual(debug.state, 'victory', 'Reaching flagX must set state=victory');
assert.ok(debug.score >= scoreBefore + 2000, 'Victory must award +2000 score');
console.log(`PASS e: flagpole victory score ${scoreBefore} -> ${debug.score}`);

// f) dirty state + resetGame()
debug.score = 500;
debug.coins = 3;
debug.time = 123;
debug.lives = 1;
debug.player.x = 200;
debug.player.y = 400;
debug.player.big = true;
debug.items.push({ type: 'coin', x: 100, y: 100 });
debug.enemies[0].stomped = true;
setTile(debug.level, 16, 9, TILE_IDS.EMPTY);

debug.resetGame();
assert.strictEqual(debug.score, 0);
assert.strictEqual(debug.coins, 0);
assert.strictEqual(debug.time, 400);
assert.strictEqual(debug.lives, 3);
assert.strictEqual(debug.state, 'playing');
assert.strictEqual(debug.player.x, 100);
assert.strictEqual(debug.player.y, 300);
assert.strictEqual(debug.player.big, false);
assert.strictEqual(debug.items.length, 0);
assert.strictEqual(debug.enemies.length, debug.level.spawns.length);
assert.strictEqual(getTile(debug.level, 16, 9), TILE_IDS.QUESTION_COIN, 'Broken tile must be restored');
console.log('PASS f: resetGame restores all state & tiles');

// g) after death + resetGame, 30 frames keep player inside canvas
debug.player.dead = true;
stepFrames(5);
debug.resetGame();
stepFrames(30);
assert.ok(debug.player.y < 480, `Player must stay in canvas after reset, y=${debug.player.y}`);
console.log(`PASS g: player stays inside canvas after reset (y=${debug.player.y})`);

console.log('ALL B6 ACCEPTANCE TESTS PASSED (a-g)');
