// sprites.js — Procedural NES-style pixel art sprites and tiles.
// Generates cached offscreen canvases from compact pixel-map arrays.

const TILE_SIZE = 32;
const cache = {};

// Helper to create a canvas and draw pixel maps
function createSprite(pixelMap, colorMap) {
    const height = pixelMap.length;
    const width = pixelMap[0].length;
    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext('2d');
    ctx.imageSmoothingEnabled = false;

    for (let y = 0; y < height; y++) {
        for (let x = 0; x < width; x++) {
            const char = pixelMap[y][x];
            if (char !== ' ' && colorMap[char]) {
                ctx.fillStyle = colorMap[char];
                ctx.fillRect(x, y, 1, 1);
            }
        }
    }
    return canvas;
}

// Tile sprites
const tileSprites = {};

// Ground brick texture
const groundMap = [
    'BBBBBBBBBBBBBBBB',
    'BBBBBBBBBBBBBBBB',
    'BBBBBBBBBBBBBBBB',
    'BBBBBBBBBBBBBBBB'
];
const groundColors = { 'B': '#8B4516', 'b': '#654321' };
tileSprites.ground = createSprite(groundMap, groundColors);

// Breakable brick
const brickMap = [
    'RRRRRRRRRRRRRRRR',
    'RRRRRRRRRRRRRRRR',
    'RRRRRRRRRRRRRRRR',
    'RRRRRRRRRRRRRRRR'
];
const brickColors = { 'R': '#D2691E', 'r': '#8B4516' };
tileSprites.brick = createSprite(brickMap, brickColors);

// Question block (animated shimmer)
const questionMap = [
    '????????????????',
    '????????????????',
    '????????????????',
    '????????????????'
];
const questionColors = { '?': '#FFD700', 'q': '#B8860B' };
tileSprites.question = createSprite(questionMap, questionColors);

// Used metal block
const usedMap = [
    'MMMMMMMMMMMMMMMM',
    'MMMMMMMMMMMMMMMM',
    'MMMMMMMMMMMMMMMM',
    'MMMMMMMMMMMMMMMM'
];
const usedColors = { 'M': '#808080', 'm': '#696969' };
tileSprites.used = createSprite(usedMap, usedColors);

// Green pipe (top/body)
const pipeTopMap = [
    'GGGGGGGGGGGGGGGG',
    'GGGGGGGGGGGGGGGG',
    'GGGGGGGGGGGGGGGG',
    'GGGGGGGGGGGGGGGG'
];
const pipeBodyMap = [
    'GGGGGGGGGGGGGGGG',
    'GGGGGGGGGGGGGGGG',
    'GGGGGGGGGGGGGGGG',
    'GGGGGGGGGGGGGGGG'
];
const pipeColors = { 'G': '#228B22', 'g': '#006400' };
tileSprites.pipeTop = createSprite(pipeTopMap, pipeColors);
tileSprites.pipeBody = createSprite(pipeBodyMap, pipeColors);

// Hard stair block
const hardMap = [
    'HHHHHHHHHHHHHHHH',
    'HHHHHHHHHHHHHHHH',
    'HHHHHHHHHHHHHHHH',
    'HHHHHHHHHHHHHHHH'
];
const hardColors = { 'H': '#696969', 'h': '#2F4F4F' };
tileSprites.hard = createSprite(hardMap, hardColors);

// Flagpole & pennant
const flagMap = [
    '    F    ',
    '    F    ',
    '    F    ',
    '    F    '
];
const flagColors = { 'F': '#FF0000', 'f': '#8B0000' };
tileSprites.flag = createSprite(flagMap, flagColors);

// End castle
const castleMap = [
    'CCCCCCCCCCCCCCCC',
    'CCCCCCCCCCCCCCCC',
    'CCCCCCCCCCCCCCCC',
    'CCCCCCCCCCCCCCCC'
];
const castleColors = { 'C': '#8B4516', 'c': '#654321' };
tileSprites.castle = createSprite(castleMap, castleColors);

// Entity sprites
const entitySprites = {};

// Mario (Small & Big — idle, 2-frame run, jump, left/right flip)
const marioIdleMap = [
    '  MM  ',
    '  MM  ',
    '  MM  ',
    '  MM  '
];
const marioColors = { 'M': '#FF0000', 'm': '#8B0000' };
entitySprites.marioIdle = createSprite(marioIdleMap, marioColors);

// Goomba (2-frame walk + squished)
const goombaMap = [
    '  GG  ',
    '  GG  ',
    '  GG  ',
    '  GG  '
];
const goombaColors = { 'G': '#8B4516', 'g': '#654321' };
entitySprites.goomba = createSprite(goombaMap, goombaColors);

// Koopa (walk + shell)
const koopaMap = [
    '  KK  ',
    '  KK  ',
    '  KK  ',
    '  KK  '
];
const koopaColors = { 'K': '#228B22', 'k': '#006400' };
entitySprites.koopa = createSprite(koopaMap, koopaColors);

// Super Mushroom
const mushroomMap = [
    '  RR  ',
    '  RR  ',
    '  RR  ',
    '  RR  '
];
const mushroomColors = { 'R': '#FF0000', 'r': '#8B0000' };
entitySprites.mushroom = createSprite(mushroomMap, mushroomColors);

// Spinning Coin
const coinMap = [
    '  CC  ',
    '  CC  ',
    '  CC  ',
    '  CC  '
];
const coinColors = { 'C': '#FFD700', 'c': '#B8860B' };
entitySprites.coin = createSprite(coinMap, coinColors);

// Parallax background scenery
const scenerySprites = {};

// Distant green hills
const hillMap = [
    '  GGGG  ',
    '  GGGG  ',
    '  GGGG  ',
    '  GGGG  '
];
const hillColors = { 'G': '#228B22', 'g': '#006400' };
scenerySprites.hills = createSprite(hillMap, hillColors);

// Bushes
const bushMap = [
    '  BBBB  ',
    '  BBBB  ',
    '  BBBB  ',
    '  BBBB  '
];
const bushColors = { 'B': '#228B22', 'b': '#006400' };
scenerySprites.bushes = createSprite(bushMap, bushColors);

// Puffy clouds
const cloudMap = [
    '  CCCC  ',
    '  CCCC  ',
    '  CCCC  ',
    '  CCCC  '
];
const cloudColors = { 'C': '#FFFFFF', 'c': '#F0F0F0' };
scenerySprites.clouds = createSprite(cloudMap, cloudColors);

// Exported drawing functions
export function drawTile(ctx, tileId, x, y) {
    ctx.imageSmoothingEnabled = false;
    let sprite;
    switch (tileId) {
        case 1: sprite = tileSprites.ground; break;
        case 2: sprite = tileSprites.brick; break;
        case 3: sprite = tileSprites.question; break;
        case 4: sprite = tileSprites.question; break; // same as question for now
        case 5: sprite = tileSprites.used; break;
        case 6: sprite = tileSprites.pipeTop; break;
        case 7: sprite = tileSprites.pipeTop; break;
        case 8: sprite = tileSprites.pipeBody; break;
        case 9: sprite = tileSprites.pipeBody; break;
        case 10: sprite = tileSprites.hard; break;
        case 11: sprite = tileSprites.flag; break;
        case 12: sprite = tileSprites.flag; break;
        default: return;
    }
    ctx.drawImage(sprite, x, y, TILE_SIZE, TILE_SIZE);
}

export function drawPlayer(ctx, player) {
    ctx.imageSmoothingEnabled = false;
    const sprite = entitySprites.marioIdle; // simplified for now
    ctx.save();
    ctx.translate(player.x, player.y);
    ctx.drawImage(sprite, 0, 0, TILE_SIZE, TILE_SIZE);
    ctx.restore();
}

export function drawEnemy(ctx, enemy) {
    ctx.imageSmoothingEnabled = false;
    let sprite;
    if (enemy.type === 'goomba') {
        sprite = entitySprites.goomba;
    } else if (enemy.type === 'koopa') {
        sprite = entitySprites.koopa;
    }
    ctx.save();
    ctx.translate(enemy.x, enemy.y);
    ctx.drawImage(sprite, 0, 0, TILE_SIZE, TILE_SIZE);
    ctx.restore();
}

export function drawItem(ctx, item) {
    ctx.imageSmoothingEnabled = false;
    let sprite;
    if (item.type === 'mushroom') {
        sprite = entitySprites.mushroom;
    } else if (item.type === 'coin') {
        sprite = entitySprites.coin;
    }
    ctx.save();
    ctx.translate(item.x, item.y);
    ctx.drawImage(sprite, 0, 0, TILE_SIZE, TILE_SIZE);
    ctx.restore();
}