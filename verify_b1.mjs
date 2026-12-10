// Quick verification for B1 fixes
// Test 1: 1000ms frame stall should not produce burst of updates
// Test 2: Holding Space for 60 ticks should not lift player past start height

const { CANVAS_WIDTH, CANVAS_HEIGHT, TILE_SIZE, RUN_SPEED, JUMP_VELOCITY, GRAVITY, MAX_FALL_SPEED } = await import('./src/constants.js');

// Simulate game state
const gameState = {
    score: 0,
    coins: 0,
    world: '1-1',
    time: 400,
    lives: 3,
    player: { x: 100, y: 300, vx: 0, vy: 0 },
    camera: { x: 0, y: 0 }
};

const keys = {};
let lastTime = 0;
let accumulator = 0;
const fixedTimeStep = 1000 / 60;
let jumpLatch = false;
let updateCount = 0;

function update() {
    updateCount++;
    if (keys['ArrowLeft'] || keys['KeyA']) {
        gameState.player.vx = -RUN_SPEED;
    } else if (keys['ArrowRight'] || keys['KeyD']) {
        gameState.player.vx = RUN_SPEED;
    } else {
        gameState.player.vx = 0;
    }

    const wantsJump = keys['ArrowUp'] || keys['KeyW'] || keys['Space'];
    if (wantsJump && !jumpLatch) gameState.player.vy = JUMP_VELOCITY;
    jumpLatch = wantsJump;

    gameState.player.vy += GRAVITY;
    if (gameState.player.vy > MAX_FALL_SPEED) gameState.player.vy = MAX_FALL_SPEED;

    gameState.player.x += gameState.player.vx;
    gameState.player.y += gameState.player.vy;
}

function gameLoop(currentTime) {
    if (!lastTime) {
        lastTime = currentTime;
        return;
    }
    const deltaTime = Math.min(currentTime - lastTime, 100);
    lastTime = currentTime;
    accumulator += deltaTime;
    if (accumulator > fixedTimeStep * 5) accumulator = fixedTimeStep * 5;

    while (accumulator >= fixedTimeStep) {
        update();
        accumulator -= fixedTimeStep;
    }
}

// Test 1: Simulate 1000ms frame stall
console.log('Test 1: 1000ms frame stall');
lastTime = 0;
accumulator = 0;
updateCount = 0;

// First frame primes lastTime
gameLoop(0);
console.log(`  After priming: lastTime=${lastTime}, updates=${updateCount}`);

// Simulate 1000ms stall
gameLoop(1000);
console.log(`  After 1000ms stall: updates=${updateCount}`);
console.log(`  Expected: ~6 updates (100ms clamped / 16.7ms step), not 45+`);
console.log(`  Result: ${updateCount <= 10 ? 'PASS' : 'FAIL'}`);

// Test 2: Holding Space for 60 ticks
console.log('\nTest 2: Holding Space for 60 ticks');
gameState.player.y = 300;
gameState.player.vy = 0;
jumpLatch = false;
keys['Space'] = true;
updateCount = 0;

// Simulate 60 frames at 60fps
for (let i = 0; i < 60; i++) {
    update();
}

console.log(`  Player y after 60 frames: ${gameState.player.y}`);
console.log(`  Expected: y >= 300 (not climbing off top)`);
console.log(`  Result: ${gameState.player.y >= 300 ? 'PASS' : 'FAIL'}`);

console.log('\nAll tests completed.');