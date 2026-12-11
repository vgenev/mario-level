// level.js — Level 1-1 layout (180x15 tiles) and tile access helpers.
import { TILE_IDS } from './constants.js';

const { EMPTY, GROUND, BRICK, QUESTION_COIN, QUESTION_MUSHROOM, USED_BLOCK,
    PIPE_TL, PIPE_TR, PIPE_BL, PIPE_BR, HARD_BLOCK, FLAGPOLE, FLAG_TOP } = TILE_IDS;

const LEVEL_WIDTH = 180;
const LEVEL_HEIGHT = 15;
const FLAG_X = 168; // flagpole column near the end of the level

// Solid tiles: everything except empty, flagpole and flag_top.
const SOLID_IDS = new Set([GROUND, BRICK, QUESTION_COIN, QUESTION_MUSHROOM,
    USED_BLOCK, PIPE_TL, PIPE_TR, PIPE_BL, PIPE_BR, HARD_BLOCK]);

export function isSolid(id) {
    return SOLID_IDS.has(id);
}

export function getTile(level, tx, ty) {
    if (tx < 0 || tx >= level.width || ty < 0 || ty >= level.height) return EMPTY;
    return level.tiles[ty * level.width + tx];
}

export function setTile(level, tx, ty, id) {
    if (tx < 0 || tx >= level.width || ty < 0 || ty >= level.height) return;
    level.tiles[ty * level.width + tx] = id;
}

// Module-level active level binding (contract API uses this).
let activeLevel = null;

export function getLevelWidth() {
    return activeLevel.width;
}

export function getActiveLevel() {
    return activeLevel;
}

export function getTileAt(x, y) {
    return getTile(activeLevel, x, y);
}

export function setTileAt(x, y, id) {
    setTile(activeLevel, x, y, id);
}

export function loadLevel(levelData) {
    const { width, height, tiles, spawns, flagX } = levelData;
    if (!tiles || tiles.length !== width * height) {
        throw new Error('loadLevel: tiles.length must equal width*height');
    }
    activeLevel = { width, height, tiles, spawns: spawns || [], flagX: flagX || 0 };
    return activeLevel;
}

// Place a pipe of the given height (2..4 tiles tall) at column tx.
function placePipe(level, tx, height) {
    const topY = LEVEL_HEIGHT - 1 - height; // height counts body tiles below the top
    setTile(level, tx, topY, PIPE_TL);
    setTile(level, tx + 1, topY, PIPE_TR);
    for (let y = topY + 1; y < LEVEL_HEIGHT - 1; y++) {
        setTile(level, tx, y, PIPE_BL);
        setTile(level, tx + 1, y, PIPE_BR);
    }
}

export function createLevel() {
    const tiles = new Array(LEVEL_WIDTH * LEVEL_HEIGHT).fill(EMPTY);
    const level = { width: LEVEL_WIDTH, height: LEVEL_HEIGHT, tiles, spawns: [], flagX: FLAG_X };
    activeLevel = level;

    // Ground floor: solid under the start (cols 0..20) and under the flagpole
    // area (cols 160..179). Two jumpable pits (3 tiles wide each) at cols 46-48
    // and 82-84 break the floor in between.
    for (let x = 0; x < LEVEL_WIDTH; x++) {
        const inPit1 = x >= 46 && x <= 48;
        const inPit2 = x >= 82 && x <= 84;
        if (!inPit1 && !inPit2) {
            setTile(level, x, LEVEL_HEIGHT - 2, GROUND);
            setTile(level, x, LEVEL_HEIGHT - 1, GROUND);
        }
    }

    // Early ? blocks: one mushroom block plus coin blocks.
    setTile(level, 12, 9, QUESTION_MUSHROOM);
    setTile(level, 16, 9, QUESTION_COIN);
    setTile(level, 17, 9, QUESTION_COIN);
    setTile(level, 16, 7, QUESTION_COIN);

    // Brick rows with a used block in the middle.
    setTile(level, 24, 9, BRICK);
    setTile(level, 25, 9, BRICK);
    setTile(level, 26, 9, USED_BLOCK);
    setTile(level, 27, 9, BRICK);
    setTile(level, 28, 9, BRICK);
    setTile(level, 26, 7, BRICK);

    // Three green pipes of increasing height (2, 3, 4 tiles tall).
    placePipe(level, 34, 2);
    placePipe(level, 40, 3);
    placePipe(level, 52, 4);

    // Elevated brick/coin platform (hard-block base, bricks and coins on top).
    for (let x = 60; x <= 68; x++) setTile(level, x, 11, HARD_BLOCK);
    setTile(level, 62, 10, BRICK);
    setTile(level, 63, 10, QUESTION_COIN);
    setTile(level, 64, 10, BRICK);
    setTile(level, 66, 10, QUESTION_COIN);

    // Final staircase (classic ascending steps) before the flagpole.
    for (let step = 0; step < 4; step++) {
        const col = 150 + step * 2;
        for (let y = LEVEL_HEIGHT - 3 - step; y < LEVEL_HEIGHT - 1; y++) {
            setTile(level, col, y, HARD_BLOCK);
            setTile(level, col + 1, y, HARD_BLOCK);
        }
    }

    // Flagpole + castle marker at the end.
    setTile(level, FLAG_X, 6, FLAG_TOP);
    for (let y = 7; y <= 12; y++) setTile(level, FLAG_X, y, FLAGPOLE);
    setTile(level, 174, 12, HARD_BLOCK); // castle marker block
    setTile(level, 174, 11, HARD_BLOCK);
    setTile(level, 175, 12, HARD_BLOCK);
    setTile(level, 175, 11, HARD_BLOCK);

    // Initial enemy spawn points on flat sections.
    level.spawns = [
        { type: 'goomba', x: 22 * 32, y: 12 * 32 },
        { type: 'goomba', x: 30 * 32, y: 12 * 32 },
        { type: 'koopa', x: 38 * 32, y: 12 * 32 },
        { type: 'goomba', x: 70 * 32, y: 12 * 32 },
        { type: 'koopa', x: 90 * 32, y: 12 * 32 }
    ];

    return level;
}

// Initialize the active level after the createLevel declaration.
activeLevel = createLevel();