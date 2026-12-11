// blocks.js — Interactive block behavior: head bonks, coin popups, brick particles.
import { TILE_IDS, TILE_SIZE } from './constants.js';
import { getTile, setTile } from './level.js';
import { createItem } from './items.js';

// Active bump animations (visual feedback when player hits a block)
const bumpAnimations = [];

// Floating score/coin popups (rising text animations)
const popups = [];

// Brick particle bursts (when big Mario breaks a brick)
const particles = [];

export function resetBlocks() {
    bumpAnimations.length = 0;
    popups.length = 0;
    particles.length = 0;
}

export function onHeadBonk(tx, ty, tileId, player, state) {
    const level = state.level;
    const tileX = tx * TILE_SIZE;
    const tileY = ty * TILE_SIZE;

    if (tileId === TILE_IDS.QUESTION_COIN) {
        // Convert to used block, award coin + score, spawn popup
        setTile(level, tx, ty, TILE_IDS.USED_BLOCK);
        state.coins += 1;
        state.score += 200;
        if (state.onSound) state.onSound('coin');
        popups.push({
            x: tileX + TILE_SIZE / 2,
            y: tileY,
            text: '+200',
            life: 30,
            vy: -2
        });
        bumpAnimations.push({ x: tileX, y: tileY, life: 10 });
    } else if (tileId === TILE_IDS.QUESTION_MUSHROOM) {
        // Convert to used block, spawn mushroom item above block
        setTile(level, tx, ty, TILE_IDS.USED_BLOCK);
        if (player.big) {
            // Already big: give coin instead
            state.coins += 1;
            state.score += 200;
            if (state.onSound) state.onSound('coin');
            popups.push({
                x: tileX + TILE_SIZE / 2,
                y: tileY,
                text: '+200',
                life: 30,
                vy: -2
            });
        } else {
            // Spawn mushroom item (will be handled by items.js)
            if (state.spawnMushroom) {
                state.spawnMushroom(tileX, tileY);
            }
        }
        bumpAnimations.push({ x: tileX, y: tileY, life: 10 });
    } else if (tileId === TILE_IDS.BRICK) {
        if (player.big) {
            // Big Mario breaks the brick
            setTile(level, tx, ty, TILE_IDS.EMPTY);
            state.score += 50;
            if (state.onSound) state.onSound('brick');
            // Spawn brick particles (4 fragments)
            for (let i = 0; i < 4; i++) {
                particles.push({
                    x: tileX + TILE_SIZE / 2,
                    y: tileY + TILE_SIZE / 2,
                    vx: (i % 2 === 0 ? -2 : 2) + (Math.random() - 0.5),
                    vy: -3 + Math.random() * 2,
                    life: 20
                });
            }
        } else {
            // Small Mario: bump animation only
            bumpAnimations.push({ x: tileX, y: tileY, life: 10 });
        }
    }
}

export function spawnItem(tileX, tileY, state) {
    state.items.push(createItem('mushroom', tileX, tileY));
}

export function hitBlock(tileX, tileY, player, state) {
    const level = state.level;
    const tileId = getTile(level, tileX, tileY);
    onHeadBonk(tileX, tileY, tileId, player, state);
}

export function breakBrick(tileX, tileY, player, state) {
    const level = state.level;
    const tileId = getTile(level, tileX, tileY);
    if (tileId === TILE_IDS.BRICK && player.big) {
        setTile(level, tileX, tileY, TILE_IDS.EMPTY);
        state.score += 50;
        if (state.onSound) state.onSound('brick');
        const tileXpx = tileX * TILE_SIZE;
        const tileYpx = tileY * TILE_SIZE;
        for (let i = 0; i < 4; i++) {
            particles.push({
                x: tileXpx + TILE_SIZE / 2,
                y: tileYpx + TILE_SIZE / 2,
                vx: (i % 2 === 0 ? -2 : 2) + (Math.random() - 0.5),
                vy: -3 + Math.random() * 2,
                life: 20
            });
        }
    }
}

export function updateBlocks(dt) {
    // Update bump animations
    for (let i = bumpAnimations.length - 1; i >= 0; i--) {
        bumpAnimations[i].life--;
        if (bumpAnimations[i].life <= 0) {
            bumpAnimations.splice(i, 1);
        }
    }

    // Update popups (rising text)
    for (let i = popups.length - 1; i >= 0; i--) {
        popups[i].y += popups[i].vy;
        popups[i].life--;
        if (popups[i].life <= 0) {
            popups.splice(i, 1);
        }
    }

    // Update particles (brick fragments)
    for (let i = particles.length - 1; i >= 0; i--) {
        particles[i].x += particles[i].vx;
        particles[i].y += particles[i].vy;
        particles[i].vy += 0.3; // gravity
        particles[i].life--;
        if (particles[i].life <= 0) {
            particles.splice(i, 1);
        }
    }
}

export function renderBlocks(ctx, camera) {
    // Render bump animations (white flash)
    for (const bump of bumpAnimations) {
        ctx.fillStyle = 'rgba(255, 255, 255, 0.8)';
        ctx.fillRect(bump.x - camera.x, bump.y, TILE_SIZE, TILE_SIZE);
    }

    // Render popups (floating text)
    ctx.font = '14px Arial';
    ctx.fillStyle = '#fff';
    for (const popup of popups) {
        ctx.fillText(popup.text, popup.x - camera.x, popup.y);
    }

    // Render particles (brick fragments)
    ctx.fillStyle = '#D2691E';
    for (const particle of particles) {
        ctx.fillRect(particle.x - camera.x, particle.y, 6, 6);
    }
}

// drawTile is now imported from sprites.js in main.js
