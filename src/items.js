// items.js — Super Mushroom entity: rises, slides, falls, and grows Mario.
import { TILE_SIZE, GRAVITY, MAX_FALL_SPEED } from './constants.js';
import { getTile, isSolid } from './level.js';
import { drawItem } from './sprites.js';

export function createItem(type, x, y) {
    return {
        type, // 'mushroom' or 'coin'
        x,
        y,
        spawnY: y, // baseline for spawn phase rise
        vx: 0,
        vy: 0,
        collected: false,
        spawnPhase: true // rises out of block first
    };
}

export function updateItems(items, level, player, state) {
    for (let i = items.length - 1; i >= 0; i--) {
        const item = items[i];
        if (item.collected) continue;

        // Spawn phase: rise out of block
        if (item.spawnPhase) {
            item.y -= 2;
            if (item.y <= item.spawnY - TILE_SIZE) {
                item.spawnPhase = false;
                item.vx = 2; // slide right after spawning
                item.vy = 0;
            }
            continue;
        }

        // Apply gravity
        item.vy += GRAVITY;
        if (item.vy > MAX_FALL_SPEED) item.vy = MAX_FALL_SPEED;

        // Move X
        item.x += item.vx;

        // X-axis collision: reverse on walls/pipes
        const tileStartY = Math.floor((item.y + 1) / TILE_SIZE);
        const tileEndY = Math.floor((item.y + TILE_SIZE - 1) / TILE_SIZE);
        for (let ty = tileStartY; ty <= tileEndY; ty++) {
            if (item.vx > 0) {
                const tx = Math.floor((item.x + TILE_SIZE) / TILE_SIZE);
                const tileId = getTile(level, tx, ty);
                if (isSolid(tileId)) {
                    item.x = tx * TILE_SIZE - TILE_SIZE;
                    item.vx = -item.vx; // reverse direction
                }
            } else if (item.vx < 0) {
                const tx = Math.floor(item.x / TILE_SIZE);
                const tileId = getTile(level, tx, ty);
                if (isSolid(tileId)) {
                    item.x = (tx + 1) * TILE_SIZE;
                    item.vx = -item.vx; // reverse direction
                }
            }
        }

        // Move Y
        item.y += item.vy;

        // Y-axis collision: land on blocks
        const tileStartX = Math.floor(item.x / TILE_SIZE);
        const tileEndX = Math.floor((item.x + TILE_SIZE - 1) / TILE_SIZE);
        for (let tx = tileStartX; tx <= tileEndX; tx++) {
            const txBelow = Math.floor((item.y + TILE_SIZE) / TILE_SIZE);
            const tileId = getTile(level, tx, txBelow);
            if (isSolid(tileId)) {
                const tileY = txBelow * TILE_SIZE;
                if (item.y + TILE_SIZE > tileY && item.y + TILE_SIZE - item.vy <= tileY) {
                    item.y = tileY - TILE_SIZE;
                    item.vy = 0;
                }
            }
        }

        // Collect item if player touches it (AABB overlap test)
        if (item.x < player.x + player.width && item.x + TILE_SIZE > player.x &&
            item.y < player.y + player.height && item.y + TILE_SIZE > player.y) {
            item.collected = true;
            if (item.type === 'mushroom') {
                // Grow Mario: adjust y so feet stay planted
                const oldHeight = player.height;
                player.big = true;
                player.height = 54; // BIG_HEIGHT
                player.y -= (player.height - oldHeight); // keep feet at same position

                // Ceiling check: scan tiles overlapped by new head row(s)
                const headRow = Math.floor(player.y / TILE_SIZE);
                let solidOverlap = false;
                let overlapAmount = 0;
                for (let tx = Math.floor(player.x / TILE_SIZE); tx <= Math.floor((player.x + player.width - 1) / TILE_SIZE); tx++) {
                    const tileId = getTile(level, tx, headRow);
                    if (isSolid(tileId)) {
                        const tileY = headRow * TILE_SIZE;
                        const overlap = (tileY + TILE_SIZE) - player.y;
                        if (overlap > overlapAmount) overlapAmount = overlap;
                        solidOverlap = true;
                    }
                }

                if (solidOverlap) {
                    // Shift player down by overlap
                    player.y += overlapAmount;
                    // Check if feet would be inside solid tile
                    const feetRow = Math.floor((player.y + player.height) / TILE_SIZE);
                    let feetInside = false;
                    for (let tx = Math.floor(player.x / TILE_SIZE); tx <= Math.floor((player.x + player.width - 1) / TILE_SIZE); tx++) {
                        const tileId = getTile(level, tx, feetRow);
                        if (isSolid(tileId)) {
                            feetInside = true;
                            break;
                        }
                    }
                    if (feetInside) {
                        // Do NOT grow (leave him small), still consume item and award +1000
                        player.big = false;
                        player.height = 30; // SMALL_HEIGHT
                        player.y += (54 - 30); // revert y adjustment
                    }
                }

                state.score += 1000;
                if (state.onSound) state.onSound('powerup');
            } else if (item.type === 'coin') {
                state.coins += 1;
                state.score += 200;
                if (state.onSound) state.onSound('coin');
            }
            items.splice(i, 1);
        }
    }
}

export function collectItem(player, item, state) {
    if (item.type === 'mushroom') {
        const oldHeight = player.height;
        player.big = true;
        player.height = 54;
        player.y -= (player.height - oldHeight);
        state.score += 1000;
    } else if (item.type === 'coin') {
        state.coins += 1;
        state.score += 200;
    }
    item.collected = true;
}