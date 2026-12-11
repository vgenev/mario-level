// enemies.js — Goombas & Koopas: patrol, stomp, shell kick, player damage.
import { CANVAS_WIDTH, CANVAS_HEIGHT, TILE_SIZE, GRAVITY, MAX_FALL_SPEED } from './constants.js';
import { getTile, isSolid } from './level.js';

const ENEMY_WIDTH = 30;
const ENEMY_HEIGHT = 30;
const GOOMBA_SPEED = 1;
const KOOPA_SPEED = 1;
const SHELL_SPEED = 6;
const SHELL_GRACE_MS = 1000; // brief grace so kicked shell doesn't hurt Mario
const INVINCIBILITY_MS = 1500; // 1.5s i-frames after damage

export function createEnemies(spawns) {
    return spawns.map(s => ({
        type: s.type,
        x: s.x,
        y: s.y,
        vx: s.type === 'goomba' ? -GOOMBA_SPEED : s.type === 'koopa' ? -KOOPA_SPEED : 0,
        vy: 0,
        width: ENEMY_WIDTH,
        height: ENEMY_HEIGHT,
        active: false,
        stomped: false,
        shell: false, // Koopa retracted into shell
        shellKickTime: 0 // timestamp of last shell kick
    }));
}

export function updateEnemies(enemies, player, level, camera, dt, callbacks) {
    const now = performance.now();
    const viewWidth = CANVAS_WIDTH;

    for (let i = enemies.length - 1; i >= 0; i--) {
        const enemy = enemies[i];

        // Camera-proximity wake: activate once within view + 96px buffer
        if (!enemy.active && enemy.x <= camera.x + viewWidth + 96) {
            enemy.active = true;
        }

        if (!enemy.active) continue;

        // Apply gravity
        enemy.vy += GRAVITY;
        if (enemy.vy > MAX_FALL_SPEED) enemy.vy = MAX_FALL_SPEED;

        // Move X
        enemy.x += enemy.vx;

        // X-axis collision: reverse on walls/pipes
        const tileStartY = Math.floor((enemy.y + 1) / TILE_SIZE);
        const tileEndY = Math.floor((enemy.y + enemy.height - 1) / TILE_SIZE);
        for (let ty = tileStartY; ty <= tileEndY; ty++) {
            if (enemy.vx > 0) {
                const tx = Math.floor((enemy.x + enemy.width) / TILE_SIZE);
                const tileId = getTile(level, tx, ty);
                if (isSolid(tileId)) {
                    enemy.x = tx * TILE_SIZE - enemy.width;
                    enemy.vx = -enemy.vx;
                }
            } else if (enemy.vx < 0) {
                const tx = Math.floor(enemy.x / TILE_SIZE);
                const tileId = getTile(level, tx, ty);
                if (isSolid(tileId)) {
                    enemy.x = (tx + 1) * TILE_SIZE;
                    enemy.vx = -enemy.vx;
                }
            }
        }

        // Move Y
        enemy.y += enemy.vy;

        // Remove enemy if fallen below canvas
        if (enemy.y > CANVAS_HEIGHT) {
            enemies.splice(i, 1);
            continue;
        }

        // Y-axis collision: land on blocks
        const tileStartX = Math.floor(enemy.x / TILE_SIZE);
        const tileEndX = Math.floor((enemy.x + enemy.width - 1) / TILE_SIZE);
        for (let tx = tileStartX; tx <= tileEndX; tx++) {
            const txBelow = Math.floor((enemy.y + enemy.height) / TILE_SIZE);
            const tileId = getTile(level, tx, txBelow);
            if (isSolid(tileId)) {
                const tileY = txBelow * TILE_SIZE;
                if (enemy.y + enemy.height > tileY && enemy.y + enemy.height - enemy.vy <= tileY) {
                    enemy.y = tileY - enemy.height;
                    enemy.vy = 0;
                }
            }
        }

        // Player collision: stomp or damage
        if (!enemy.stomped && player.x < enemy.x + enemy.width && player.x + player.width > enemy.x &&
            player.y < enemy.y + enemy.height && player.y + player.height > enemy.y) {
            // Generous top-half stomp check when vy > 0
            if (player.vy > 0 && player.y + player.height <= enemy.y + enemy.height / 2) {
                // Stomp!
                if (callbacks && callbacks.onSound) callbacks.onSound('stomp');
                if (enemy.type === 'goomba') {
                    enemy.stomped = true;
                    callbacks.onScore(100);
                    player.vy = -8; // bounce up
                } else if (enemy.type === 'koopa') {
                    if (!enemy.shell) {
                        // First stomp: retract into shell
                        enemy.shell = true;
                        enemy.vx = 0;
                        enemy.vy = 0;
                        player.vy = -8; // bounce up
                    } else {
                        // Stomp on shell
                        if (Math.abs(enemy.vx) > 0) {
                            enemy.vx = 0;              // stomping a moving shell stops it
                        } else {
                            // Resting shell: kick it away from the player
                            enemy.vx = enemy.x < player.x ? -SHELL_SPEED : SHELL_SPEED;
                        }
                        enemy.shellKickTime = now;     // grace covers the bounce-out frames
                        callbacks.onScore(200);
                        player.vy = -8;                // bounce, so no repeat award next frame
                    }
                }
                if (enemy.type === 'goomba') {
                    enemies.splice(i, 1);
                }
            } else {
                // Side/bottom collision: damage player
                const graceActive = enemy.shell && (now - enemy.shellKickTime < SHELL_GRACE_MS);
                if (enemy.shell && enemy.vx === 0 && !graceActive) {
                    // Side-touch on resting shell: kick it away from player
                    enemy.vx = enemy.x < player.x ? -SHELL_SPEED : SHELL_SPEED;
                    enemy.shellKickTime = now;
                    callbacks.onScore(200);
                } else if (!graceActive && !player.invincible) {
                    if (player.big) {
                        // Shrink to Small
                        player.big = false;
                        player.height = 30;
                        player.y += (54 - 30); // adjust y to keep feet planted
                        player.invincible = true;
                        if (callbacks && callbacks.onSound) callbacks.onSound('hurt');
                        setTimeout(() => { player.invincible = false; }, INVINCIBILITY_MS);
                    } else {
                        player.dead = true;
                    }
                }
            }
        }

        // Shell kick kills other enemies
        if (enemy.shell && Math.abs(enemy.vx) > 0) {
            const victims = [];
            for (let j = 0; j < enemies.length; j++) {
                const other = enemies[j];
                if (other !== enemy && other.active && !other.stomped) {
                    if (enemy.x < other.x + other.width && enemy.x + enemy.width > other.x &&
                        enemy.y < other.y + other.height && enemy.y + enemy.height > other.y) {
                        other.stomped = true;
                        callbacks.onScore(200);
                        victims.push(other);
                    }
                }
            }
            if (victims.length) {
                for (const v of victims) {
                    const k = enemies.indexOf(v);
                    if (k > -1) enemies.splice(k, 1);
                }
                i = enemies.indexOf(enemy); // re-anchor; loop's i-- then moves one earlier
            }
        }
    }
}

export function renderEnemies(ctx, enemies, camera) {
    for (const enemy of enemies) {
        if (!enemy.active || enemy.stomped) continue;
        const x = enemy.x - camera.x;
        const y = enemy.y;

        if (enemy.type === 'goomba') {
            ctx.fillStyle = '#8B4516'; // brown
            ctx.fillRect(x, y, enemy.width, enemy.height);
        } else if (enemy.type === 'koopa') {
            if (enemy.shell) {
                ctx.fillStyle = '#FFD700'; // gold shell
                ctx.fillRect(x, y, enemy.width, enemy.height);
            } else {
                ctx.fillStyle = '#228B22'; // green Koopa
                ctx.fillRect(x, y, enemy.width, enemy.height);
            }
        }
    }
}