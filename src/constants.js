// Canvas and tile dimensions
export const CANVAS_WIDTH = 800;
export const CANVAS_HEIGHT = 480;
export const TILE_SIZE = 32;
export const GRID_HEIGHT = 15;

// Physics constants
export const GRAVITY = 0.5;
export const MAX_FALL_SPEED = 10;
export const RUN_SPEED = 4;
export const JUMP_VELOCITY = -12;

// Tile ID enum
export const TILE_IDS = {
    EMPTY: 0,
    GROUND: 1,
    BRICK: 2,
    QUESTION_COIN: 3,
    QUESTION_MUSHROOM: 4,
    USED_BLOCK: 5,
    PIPE_TL: 6,
    PIPE_TR: 7,
    PIPE_BL: 8,
    PIPE_BR: 9,
    HARD_BLOCK: 10,
    FLAGPOLE: 11,
    FLAG_TOP: 12
};