// player.js — Mario physics: movement, variable-height jump, AABB tile collision.
import { CANVAS_HEIGHT, TILE_SIZE, GRAVITY, MAX_FALL_SPEED, RUN_SPEED, JUMP_VELOCITY } from './constants.js';
import { getTile, isSolid } from './level.js';

// Physics tuning constants
const ACCEL = 0.5;
const FRICTION = 0.85;
const AIR_CONTROL = 0.9;
const SPRINT_MULTIPLIER = 1.5;
const COYOTE_TIME = 80; // ms
const JUMP_BUFFER = 100; // ms

const SMALL_WIDTH = 24;
const SMALL_HEIGHT = 30;
const BIG_WIDTH = 24;
const BIG_HEIGHT = 54;

export function createPlayer(startX, startY) {
    return {
        x: startX,
        y: startY,
        vx: 0,
        vy: 0,
        big: false,
        dead: false,
        onGround: false,
        lastGroundTime: 0,
        jumpBufferTime: 0,
        width: SMALL_WIDTH,
        height: SMALL_HEIGHT
    };
}

export function updatePlayer(player, input, level, dt, callbacks) {
    if (player.dead) return;

    // Update dimensions based on big flag
    if (player.big) {
        player.width = BIG_WIDTH;
        player.height = BIG_HEIGHT;
    } else {
        player.width = SMALL_WIDTH;
        player.height = SMALL_HEIGHT;
    }

    // Horizontal movement
    let targetVx = 0;
    if (input.left) {
        targetVx = -RUN_SPEED;
        if (input.sprint) targetVx *= SPRINT_MULTIPLIER;
    } else if (input.right) {
        targetVx = RUN_SPEED;
        if (input.sprint) targetVx *= SPRINT_MULTIPLIER;
    }

    if (targetVx !== 0) {
        player.vx += (targetVx - player.vx) * ACCEL;
    } else {
        player.vx *= FRICTION;
    }

    // Apply air control when not on ground
    if (!player.onGround) {
        player.vx *= AIR_CONTROL;
    }

    // Jump logic with coyote time and jump buffer
    const now = performance.now();
    if (input.jump && now - player.lastGroundTime <= COYOTE_TIME) {
        player.vy = JUMP_VELOCITY;
        player.onGround = false;
    }

    // Variable jump height: cut upward velocity when jump released early
    if (!input.jump && player.vy < 0) {
        player.vy *= 0.5;
    }

    // Apply gravity
    player.vy += GRAVITY;
    if (player.vy > MAX_FALL_SPEED) player.vy = MAX_FALL_SPEED;

    // Move X axis
    player.x += player.vx;

    // X-axis collision
    const tileStartX = Math.floor(player.x / TILE_SIZE);
    const tileEndX = Math.floor((player.x + player.width) / TILE_SIZE);
    const tileStartY = Math.floor(player.y / TILE_SIZE);
    const tileEndY = Math.floor((player.y + player.height) / TILE_SIZE);

    for (let ty = tileStartY; ty <= tileEndY; ty++) {
        for (let tx = tileStartX; tx <= tileEndX; tx++) {
            const tileId = getTile(level, tx, ty);
            if (isSolid(tileId)) {
                const tileX = tx * TILE_SIZE;
                const tileY = ty * TILE_SIZE;
                if (player.vx > 0 && player.x + player.width > tileX && player.x < tileX + TILE_SIZE) {
                    player.x = tileX - player.width;
                    player.vx = 0;
                } else if (player.vx < 0 && player.x < tileX + TILE_SIZE && player.x > tileX) {
                    player.x = tileX + TILE_SIZE;
                    player.vx = 0;
                }
            }
        }
    }

    // Move Y axis
    player.y += player.vy;

    // Y-axis collision
    const tileStartX2 = Math.floor(player.x / TILE_SIZE);
    const tileEndX2 = Math.floor((player.x + player.width) / TILE_SIZE);
    const tileStartY2 = Math.floor(player.y / TILE_SIZE);
    const tileEndY2 = Math.floor((player.y + player.height) / TILE_SIZE);

    player.onGround = false;
    for (let ty = tileStartY2; ty <= tileEndY2; ty++) {
        for (let tx = tileStartX2; tx <= tileEndX2; tx++) {
            const tileId = getTile(level, tx, ty);
            if (isSolid(tileId)) {
                const tileX = tx * TILE_SIZE;
                const tileY = ty * TILE_SIZE;
                if (player.vy > 0 && player.y + player.height > tileY && player.y < tileY + TILE_SIZE) {
                    player.y = tileY - player.height;
                    player.vy = 0;
                    player.onGround = true;
                    player.lastGroundTime = now;
                } else if (player.vy < 0 && player.y < tileY + TILE_SIZE && player.y > tileY) {
                    player.y = tileY + TILE_SIZE;
                    player.vy = 0;
                    if (callbacks && callbacks.onHeadBonk) {
                        callbacks.onHeadBonk(tx, ty, tileId, player);
                    }
                }
            }
        }
    }

    // Check if fallen below canvas
    if (player.y > CANVAS_HEIGHT) {
        player.dead = true;
    }
}