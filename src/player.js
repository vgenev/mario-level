// player.js — Mario physics: movement, variable-height jump, AABB tile collision.
import { CANVAS_HEIGHT, TILE_SIZE, GRAVITY, MAX_FALL_SPEED, RUN_SPEED, JUMP_VELOCITY } from './constants.js';
import { getTile, isSolid, getActiveLevel } from './level.js';

// Physics tuning constants
const ACCEL = 0.5;
const FRICTION = 0.85;
const AIR_CONTROL = 0.9;
const SPRINT_MULTIPLIER = 1.5;
const COYOTE_TIME = 100; // ms (6 frames at 60Hz; still < 130ms)
const MIN_JUMP_VY = -7; // tap jump: clears one 32px block (57px = 1.78 tiles)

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
        jumpHeld: false,
        width: SMALL_WIDTH,
        height: SMALL_HEIGHT
    };
}

export function updatePlayer(player, input, level, dt, callbacks) {
    if (player.dead) return;

    const lvl = level || getActiveLevel();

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

    // Jump logic: edge-triggered with coyote time consumed on use
    const now = performance.now();
    if (input.jump && !player.jumpHeld) {
        // Rising edge: stamp jump buffer and attempt jump
        player.jumpBufferTime = now;
        player.jumpHeld = true;
    } else if (!input.jump) {
        player.jumpHeld = false;
    }

    if (player.jumpBufferTime && now - player.jumpBufferTime <= 100) {
        if (player.onGround || (now - player.lastGroundTime <= COYOTE_TIME)) {
            player.vy = JUMP_VELOCITY;
            player.onGround = false;
            player.lastGroundTime = -Infinity; // consume coyote time
            player.jumpBufferTime = 0; // consume buffer
            if (callbacks && callbacks.onSound) callbacks.onSound('jump');
        }
    }

    // Variable jump height: single clamp when jump released early
    if (!input.jump && player.vy < MIN_JUMP_VY && player.vy < 0) {
        player.vy = MIN_JUMP_VY;
    }

    // Apply gravity
    player.vy += GRAVITY;
    if (player.vy > MAX_FALL_SPEED) player.vy = MAX_FALL_SPEED;

    // Move X axis
    const prevX = player.x;
    player.x += player.vx;

    // X-axis collision: scan interior of box, only resolve crossed tiles
    const tileStartY = Math.floor((player.y + 1) / TILE_SIZE);
    const tileEndY = Math.floor((player.y + player.height - 1) / TILE_SIZE);

    for (let ty = tileStartY; ty <= tileEndY; ty++) {
        if (player.vx > 0) {
            // Moving right: check if we crossed into a tile
            const tileX = Math.floor((player.x + player.width) / TILE_SIZE) * TILE_SIZE;
            const tx = Math.floor((player.x + player.width) / TILE_SIZE);
            const tileId = getTile(lvl, tx, ty);
            if (isSolid(tileId) && prevX + player.width <= tileX) {
                player.x = tileX - player.width;
                player.vx = 0;
            }
        } else if (player.vx < 0) {
            // Moving left: check if we crossed into a tile
            const tx = Math.floor(player.x / TILE_SIZE);
            const tileX = tx * TILE_SIZE;
            const tileId = getTile(lvl, tx, ty);
            if (isSolid(tileId) && prevX >= tileX + TILE_SIZE) {
                player.x = tileX + TILE_SIZE;
                player.vx = 0;
            }
        }
    }

    // Move Y axis
    const prevY = player.y;
    player.y += player.vy;
    player.onGround = false;

    // Y-axis collision with previous-position test
    const tileStartX = Math.floor(player.x / TILE_SIZE);
    const tileEndX = Math.floor((player.x + player.width - 1) / TILE_SIZE);
    const vyFrame = player.vy;
    const bonkTiles = [];

    // Scan Y range: include the row the feet are in (for landing) and the row the head is in (for bonk)
    const yStart = Math.floor(player.y / TILE_SIZE);
    const yEnd = Math.floor((player.y + player.height - 1) / TILE_SIZE);
    // When falling, also check the row below feet for landing
    const yEndWithFeet = vyFrame > 0 ? Math.floor((player.y + player.height) / TILE_SIZE) : yEnd;

    for (let tx = tileStartX; tx <= tileEndX; tx++) {
        for (let ty = yStart; ty <= yEndWithFeet; ty++) {
            const tileId = getTile(lvl, tx, ty);
            if (isSolid(tileId)) {
                const tileX = tx * TILE_SIZE;
                const tileY = ty * TILE_SIZE;

                // Landing: falling and crossing tile top
                if (vyFrame > 0 && player.y + player.height > tileY && prevY + player.height <= tileY) {
                    player.y = tileY - player.height;
                    player.vy = 0;
                    player.onGround = true;
                    player.lastGroundTime = now;
                }
                // Head bonk: rising and crossing tile bottom
                else if (vyFrame < 0 && player.y < tileY + TILE_SIZE && prevY >= tileY + TILE_SIZE) {
                    bonkTiles.push({ tx, ty, tileId });
                }
                // Depenetration: player grew while standing
                else if (vyFrame >= 0 && prevY + player.height > tileY && player.y < tileY) {
                    player.y = tileY - player.height;
                    player.vy = 0;
                    player.onGround = true;
                    player.lastGroundTime = now;
                }
            }
        }
    }

    // Resolve head bonk after loop (all tiles fire)
    if (bonkTiles.length > 0) {
        player.y = Math.max(...bonkTiles.map(b => (b.ty + 1) * TILE_SIZE));
        player.vy = 0;
        if (callbacks && callbacks.onHeadBonk) {
            const unique = new Set();
            for (const b of bonkTiles) {
                const key = `${b.tx},${b.ty}`;
                if (!unique.has(key)) {
                    unique.add(key);
                    callbacks.onHeadBonk(b.tx, b.ty, b.tileId, player);
                }
            }
        }
    }

    // Check if fallen below canvas
    if (player.y > CANVAS_HEIGHT) {
        player.dead = true;
    }
}