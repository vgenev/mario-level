// main.js — Mario game main loop and rendering.
import { CANVAS_WIDTH, CANVAS_HEIGHT, TILE_SIZE, RUN_SPEED, JUMP_VELOCITY, GRAVITY, MAX_FALL_SPEED, TILE_IDS } from './constants.js';
import { createLevel, getTile, setTile, isSolid } from './level.js';
import { createCamera, updateCamera } from './camera.js';
import { createPlayer, updatePlayer } from './player.js';
import { onHeadBonk, updateBlocks, renderBlocks } from './blocks.js';
import { createItem, updateItems } from './items.js';
import { createEnemies, updateEnemies, renderEnemies } from './enemies.js';
import { initAudio, playSound, toggleMute } from './audio.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');

// Keyboard input tracker
const keys = {};
window.addEventListener('keydown', (e) => {
    keys[e.code] = true;
    if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(e.code)) e.preventDefault();
    if (e.code === 'KeyM') toggleMute();
});
window.addEventListener('keyup', (e) => keys[e.code] = false);

// Initialize level and camera
const level = createLevel();
const camera = createCamera(level.width * TILE_SIZE, CANVAS_WIDTH);

// Game state
const gameState = {
    score: 0,
    coins: 0,
    world: '1-1',
    time: 400,
    lives: 3,
    level,
    player: createPlayer(100, 300),
    camera,
    items: [], // active items (mushrooms, coins)
    enemies: createEnemies(level.spawns),
    spawnMushroom: (tileX, tileY) => {
        gameState.items.push(createItem('mushroom', tileX, tileY));
    }
};

// Expose debug interface
window.__MARIO_DEBUG__ = gameState;
window.__MARIO_DEBUG__.itemsCount = () => gameState.items.length;
window.__MARIO_DEBUG__.enemiesAlive = () => gameState.enemies.filter(e => e.active && !e.stomped).length;

// Fixed 60Hz game loop
let lastTime = 0;
let accumulator = 0;
const fixedTimeStep = 1000 / 60; // 60 FPS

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
    // Player input state
    const input = {
        left: keys['ArrowLeft'] || keys['KeyA'],
        right: keys['ArrowRight'] || keys['KeyD'],
        jump: keys['ArrowUp'] || keys['KeyW'] || keys['Space'],
        sprint: keys['ShiftLeft'] || keys['ShiftRight']
    };

    // Update player physics
    updatePlayer(gameState.player, input, level, 1, {
        onHeadBonk: (tx, ty, tileId, player) => {
            onHeadBonk(tx, ty, tileId, player, gameState);
        }
    });

    // Update blocks (animations, popups, particles)
    updateBlocks(1);

    // Update items (mushrooms, coins)
    updateItems(gameState.items, level, gameState.player, gameState);

    // Update enemies (Goombas, Koopas)
    updateEnemies(gameState.enemies, gameState.player, level, camera, 1, {
        onScore: (points) => { gameState.score += points; }
    });

    // Update camera
    updateCamera(camera, gameState.player.x);
}

function render() {
    // Clear with sky blue background
    ctx.fillStyle = '#5c94fc';
    ctx.fillRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);

    // Draw visible tiles
    const startCol = Math.floor(camera.x / TILE_SIZE);
    const endCol = startCol + Math.ceil(CANVAS_WIDTH / TILE_SIZE) + 1;

    for (let col = startCol; col < endCol; col++) {
        for (let row = 0; row < level.height; row++) {
            const tileId = getTile(level, col, row);
            if (tileId !== TILE_IDS.EMPTY) {
                const x = col * TILE_SIZE - camera.x;
                const y = row * TILE_SIZE;
                drawTile(ctx, tileId, x, y);
            }
        }
    }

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
    if (!gameState.player.invincible || Math.floor(performance.now() / 100) % 2 === 0) {
        ctx.fillStyle = '#ff0000';
        ctx.fillRect(gameState.player.x - camera.x, gameState.player.y - camera.y, gameState.player.width || TILE_SIZE, gameState.player.height || TILE_SIZE);
    }

    // Draw items (mushrooms, coins)
    for (const item of gameState.items) {
        if (item.type === 'mushroom') {
            ctx.fillStyle = '#FF0000';
            ctx.fillRect(item.x - camera.x, item.y, TILE_SIZE, TILE_SIZE);
        } else if (item.type === 'coin') {
            ctx.fillStyle = '#FFD700';
            ctx.fillRect(item.x - camera.x, item.y, TILE_SIZE, TILE_SIZE);
        }
    }

    // Draw enemies (Goombas, Koopas)
    renderEnemies(ctx, gameState.enemies, camera);

    // Draw block animations, popups, particles
    renderBlocks(ctx, camera);
}

function drawTile(ctx, tileId, x, y) {
    // Simple colored rectangles with borders for now
    let color = '#000';
    let border = '#fff';

    switch (tileId) {
        case TILE_IDS.GROUND: color = '#8B4516'; border = '#654321'; break;
        case TILE_IDS.BRICK: color = '#D2691E'; border = '#8B4516'; break;
        case TILE_IDS.QUESTION_COIN: color = '#FFD700'; border = '#B8860B'; break;
        case TILE_IDS.QUESTION_MUSHROOM: color = '#FFD700'; border = '#B8860B'; break;
        case TILE_IDS.USED_BLOCK: color = '#808080'; border = '#696969'; break;
        case TILE_IDS.PIPE_TL: color = '#228B22'; border = '#006400'; break;
        case TILE_IDS.PIPE_TR: color = '#228B22'; border = '#006400'; break;
        case TILE_IDS.PIPE_BL: color = '#228B22'; border = '#006400'; break;
        case TILE_IDS.PIPE_BR: color = '#228B22'; border = '#006400'; break;
        case TILE_IDS.HARD_BLOCK: color = '#696969'; border = '#2F4F4F'; break;
        case TILE_IDS.FLAGPOLE: color = '#FF0000'; border = '#8B0000'; break;
        case TILE_IDS.FLAG_TOP: color = '#FF0000'; border = '#8B0000'; break;
        default: return;
    }

    ctx.fillStyle = color;
    ctx.fillRect(x, y, TILE_SIZE, TILE_SIZE);
    ctx.strokeStyle = border;
    ctx.lineWidth = 2;
    ctx.strokeRect(x, y, TILE_SIZE, TILE_SIZE);
}

// Start the game loop
requestAnimationFrame(gameLoop);