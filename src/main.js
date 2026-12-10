import { CANVAS_WIDTH, CANVAS_HEIGHT, TILE_SIZE, RUN_SPEED, JUMP_VELOCITY, GRAVITY, MAX_FALL_SPEED } from './constants.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');

// Keyboard input tracker
const keys = {};
window.addEventListener('keydown', (e) => { keys[e.code] = true; if (['ArrowUp','ArrowDown','ArrowLeft','ArrowRight','Space'].includes(e.code)) e.preventDefault(); });
window.addEventListener('keyup', (e) => keys[e.code] = false);

// Game state
const gameState = {
    score: 0,
    coins: 0,
    world: '1-1',
    time: 400,
    lives: 3,
    player: { x: 100, y: 300, vx: 0, vy: 0 },
    camera: { x: 0, y: 0 }
};

// Expose debug interface
window.__MARIO_DEBUG__ = gameState;

// Fixed 60Hz game loop
let lastTime = 0;
let accumulator = 0;
const fixedTimeStep = 1000 / 60; // 60 FPS
let jumpLatch = false;

function gameLoop(currentTime) {
    if (!lastTime) {
        lastTime = currentTime;
        requestAnimationFrame(gameLoop);
        return;
    }
    const deltaTime = Math.min(currentTime - lastTime, 100);
    lastTime = currentTime;
    accumulator += deltaTime;
    if (accumulator > fixedTimeStep * 5) accumulator = fixedTimeStep * 5;

    // Fixed timestep updates
    while (accumulator >= fixedTimeStep) {
        update();
        accumulator -= fixedTimeStep;
    }

    // Render
    render();
    requestAnimationFrame(gameLoop);
}

function update() {
    // Simple player movement for testing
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

    // Apply gravity
    gameState.player.vy += GRAVITY;
    if (gameState.player.vy > MAX_FALL_SPEED) gameState.player.vy = MAX_FALL_SPEED;

    // Update position
    gameState.player.x += gameState.player.vx;
    gameState.player.y += gameState.player.vy;

    // Simple camera follow
    gameState.camera.x = gameState.player.x - CANVAS_WIDTH / 2;
    if (gameState.camera.x < 0) gameState.camera.x = 0;
}

function render() {
    // Clear with sky blue background
    ctx.fillStyle = '#5c94fc';
    ctx.fillRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);

    // Draw HUD bar
    ctx.fillStyle = '#000';
    ctx.fillRect(0, 0, CANVAS_WIDTH, 30);
    
    ctx.fillStyle = '#fff';
    ctx.font = '16px Arial';
    ctx.fillText(`SCORE: ${gameState.score}`, 20, 20);
    ctx.fillText(`COINS: ${gameState.coins}`, 150, 20);
    ctx.fillText(`WORLD ${gameState.world}`, 300, 20);
    ctx.fillText(`TIME: ${gameState.time}`, 450, 20);
    ctx.fillText(`LIVES: ${gameState.lives}`, 600, 20);

    // Draw player (simple rectangle for now)
    ctx.fillStyle = '#ff0000';
    ctx.fillRect(gameState.player.x - gameState.camera.x, gameState.player.y - gameState.camera.y, TILE_SIZE, TILE_SIZE);
}

// Start the game loop
requestAnimationFrame(gameLoop);