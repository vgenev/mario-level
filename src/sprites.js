// sprites.js — Procedural 16x16 NES-style pixel art sprites, tiles, and parallax scenery.
// Lazy-initialised on first draw so headless Node imports have zero DOM side effects.

const TILE_SIZE = 32;

function createSprite(pixelMap, colorMap) {
    if (typeof document === 'undefined' || typeof document.createElement !== 'function') {
        return null;
    }
    const height = pixelMap.length;
    const width = pixelMap[0].length;
    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext('2d');
    if (!ctx) return null;
    ctx.imageSmoothingEnabled = false;

    for (let y = 0; y < height; y++) {
        const row = pixelMap[y];
        for (let x = 0; x < width; x++) {
            const ch = row[x];
            if (ch !== ' ' && ch !== '.' && colorMap[ch]) {
                ctx.fillStyle = colorMap[ch];
                ctx.fillRect(x, y, 1, 1);
            }
        }
    }
    return canvas;
}

let spriteCache = null;

function getSprites() {
    if (spriteCache) return spriteCache;
    if (typeof document === 'undefined' || typeof document.createElement !== 'function') {
        return null;
    }

    const tiles = {};
    const entities = {};
    const scenery = {};

    // 1. Ground block (16x16 cobblestone / brick with mortar + darker base row)
    tiles.ground = createSprite([
        'LLLLLLLLLLLLLLLM',
        'LBBBBBBMLLLLLLBM',
        'LBBBBBBMLBBBBBBM',
        'LBBBBBBMLBBBBBBM',
        'LBBBBBBMLBBBBBBM',
        'LBBBBBBMLBBBBBBM',
        'LBBBBBBMLBBBBBBM',
        'MMMMMMMMMMMMMMMM',
        'LLLMLLLLLLLLLLLM',
        'LBBMLBBBBBBBBBBM',
        'LBBMLBBBBBBBBBBM',
        'LBBMLBBBBBBBBBBM',
        'LBBMLBBBBBBBBBBM',
        'LBBMLBBBBBBBBBBM',
        'DDDMDMMMMMMMMMMM',
        'DDDDDDDDDDDDDDDD',
    ], { L: '#e09050', B: '#b85418', M: '#481c04', D: '#6c2c08' });

    // 2. Breakable brick (16x16 4-row brick courses with mortar gaps)
    tiles.brick = createSprite([
        'MMMMMMMMMMMMMMMM',
        'LBBBBBBMLBBBBBBM',
        'LBBBBBBMLBBBBBBM',
        'MMMMMMMMMMMMMMMM',
        'BBMLBBBBBBMLBBBB',
        'BBMLBBBBBBMLBBBB',
        'MMMMMMMMMMMMMMMM',
        'LBBBBBBMLBBBBBBM',
        'LBBBBBBMLBBBBBBM',
        'MMMMMMMMMMMMMMMM',
        'BBMLBBBBBBMLBBBB',
        'BBMLBBBBBBMLBBBB',
        'MMMMMMMMMMMMMMMM',
        'LBBBBBBMLBBBBBBM',
        'LBBBBBBMLBBBBBBM',
        'MMMMMMMMMMMMMMMM',
    ], { L: '#e87838', B: '#c84c0c', M: '#281004' });

    // 3. Question block — coin (16x16 gold field, dark border, '?' glyph, corner rivets)
    tiles.questionCoin = createSprite([
        'DDDDDDDDDDDDDDDD',
        'DLLLLLLLLLLLLLLD',
        'DLKGGGGGGGGGGKLD',
        'DLGGGGWWWWGGGGGD',
        'DLGGGWWSSWWGGGGD',
        'DLGGGWWGGWWGGGGD',
        'DLGGGGGGGWWSGGGD',
        'DLGGGGGGWWSSGGGD',
        'DLGGGGGGWWGGGGGD',
        'DLGGGGGGWWGGGGGD',
        'DLGGGGGGGGGGGGGD',
        'DLGGGGGGWWGGGGGD',
        'DLGGGGGGWWGGGGGD',
        'DLKGGGGGGGGGGKLD',
        'DSSSSSSSSSSSSSSD',
        'DDDDDDDDDDDDDDDD',
    ], { D: '#381c00', L: '#ffe070', G: '#f8a800', S: '#b85c00', W: '#fff8d8', K: '#5c2c00' });

    // 4. Question block — mushroom (16x16 distinct warm amber gold + red/white cap hint)
    tiles.questionMushroom = createSprite([
        'DDDDDDDDDDDDDDDD',
        'DLLLLLLLLLLLLLLD',
        'DLKGGGGGGGGGGKLD',
        'DLGGGGWWWWGGGGGD',
        'DLGGGWWSSWWGGGGD',
        'DLGGGWWGGWWGGGGD',
        'DLGGGGGGGWWSGGGD',
        'DLGGGGGGWWSSGGGD',
        'DLGGGGGGWWGGGGGD',
        'DLGGGGGGWWGGGGGD',
        'DLGGGGGGGGGGGGGD',
        'DLGGGGGRRWWGGGGD',
        'DLGGGGGRRRRGGGGD',
        'DLKGGGGGGGGGGKLD',
        'DSSSSSSSSSSSSSSD',
        'DDDDDDDDDDDDDDDD',
    ], { D: '#381c00', L: '#ffd060', G: '#e88800', S: '#9c4400', W: '#ffffff', K: '#5c2c00', R: '#e02818' });

    // 5. Used block (16x16 dark riveted plate)
    tiles.used = createSprite([
        'DDDDDDDDDDDDDDDD',
        'DLLLLLLLLLLLLLLD',
        'DLKMMMMMMMMMMKLD',
        'DLMMMMMMMMMMMMMD',
        'DLMMMMMMMMMMMMMD',
        'DLMMMMMMMMMMMMMD',
        'DLMMMMMMMMMMMMMD',
        'DLMMMMMMMMMMMMMD',
        'DLMMMMMMMMMMMMMD',
        'DLMMMMMMMMMMMMMD',
        'DLMMMMMMMMMMMMMD',
        'DLMMMMMMMMMMMMMD',
        'DLMMMMMMMMMMMMMD',
        'DLKMMMMMMMMMMKLD',
        'DSSSSSSSSSSSSSSD',
        'DDDDDDDDDDDDDDDD',
    ], { D: '#1c1814', L: '#a89078', M: '#7c6450', S: '#4c3c2c', K: '#281e16' });

    // 6-9. Green pipes (16x16 distinct TL / TR / BL / BR with collar & left/right shading)
    const pipePalette = { K: '#082808', H: '#98f868', G: '#28b020', D: '#0c680c' };
    tiles.pipeTL = createSprite([
        'KKKKKKKKKKKKKKKK',
        'KHHHHHHHHHHHHHHH',
        'KHGGHHHGGGGGGGGG',
        'KHGGHHHGGGGGGGGG',
        'KHGGHHHGGGGGGGGG',
        'KHGGHHHGGGGGGGGG',
        'KHGGHHHGGGGGGGGG',
        'KHGGHHHGGGGGGGGG',
        'KHGGHHHGGGGGGGGG',
        'KKKKKKKKKKKKKKKK',
        '.KGGHHHGGGGGGGGG',
        '.KGGHHHGGGGGGGGG',
        '.KGGHHHGGGGGGGGG',
        '.KGGHHHGGGGGGGGG',
        '.KGGHHHGGGGGGGGG',
        '.KGGHHHGGGGGGGGG',
    ], pipePalette);

    tiles.pipeTR = createSprite([
        'KKKKKKKKKKKKKKKK',
        'HHHHHHHHHGGDDDDK',
        'GGGGGGGGGDDDDDDK',
        'GGGGGGGGGDDDDDDK',
        'GGGGGGGGGDDDDDDK',
        'GGGGGGGGGDDDDDDK',
        'GGGGGGGGGDDDDDDK',
        'GGGGGGGGGDDDDDDK',
        'GGGGGGGGGDDDDDDK',
        'KKKKKKKKKKKKKKKK',
        'GGGGGGGGDDDDDDK.',
        'GGGGGGGGDDDDDDK.',
        'GGGGGGGGDDDDDDK.',
        'GGGGGGGGDDDDDDK.',
        'GGGGGGGGDDDDDDK.',
        'GGGGGGGGDDDDDDK.',
    ], pipePalette);

    tiles.pipeBL = createSprite([
        '.KGGHHHGGGGGGGGG',
        '.KGGHHHGGGGGGGGG',
        '.KGGHHHGGGGGGGGG',
        '.KGGHHHGGGGGGGGG',
        '.KGGHHHGGGGGGGGG',
        '.KGGHHHGGGGGGGGG',
        '.KGGHHHGGGGGGGGG',
        '.KGGHHHGGGGGGGGG',
        '.KGGHHHGGGGGGGGG',
        '.KGGHHHGGGGGGGGG',
        '.KGGHHHGGGGGGGGG',
        '.KGGHHHGGGGGGGGG',
        '.KGGHHHGGGGGGGGG',
        '.KGGHHHGGGGGGGGG',
        '.KGGHHHGGGGGGGGG',
        '.KGGHHHGGGGGGGGG',
    ], pipePalette);

    tiles.pipeBR = createSprite([
        'GGGGGGGGDDDDDDK.',
        'GGGGGGGGDDDDDDK.',
        'GGGGGGGGDDDDDDK.',
        'GGGGGGGGDDDDDDK.',
        'GGGGGGGGDDDDDDK.',
        'GGGGGGGGDDDDDDK.',
        'GGGGGGGGDDDDDDK.',
        'GGGGGGGGDDDDDDK.',
        'GGGGGGGGDDDDDDK.',
        'GGGGGGGGDDDDDDK.',
        'GGGGGGGGDDDDDDK.',
        'GGGGGGGGDDDDDDK.',
        'GGGGGGGGDDDDDDK.',
        'GGGGGGGGDDDDDDK.',
        'GGGGGGGGDDDDDDK.',
        'GGGGGGGGDDDDDDK.',
    ], pipePalette);

    // 10. Hard stair block (16x16 bevelled stone with corner shading)
    tiles.hard = createSprite([
        'LLLLLLLLLLLLLLLM',
        'LLLLLLLLLLLLLLMM',
        'LLBBBBBBBBBBBBMM',
        'LLBSSSSSSSSSSSMM',
        'LLBSBBBBBBBBSSMM',
        'LLBSBBBBBBBBSSMM',
        'LLBSBBBBBBBBSSMM',
        'LLBSBBBBBBBBSSMM',
        'LLBSBBBBBBBBSSMM',
        'LLBSBBBBBBBBSSMM',
        'LLBSBBBBBBBBSSMM',
        'LLBSBBBBBBBBSSMM',
        'LLBSSSSSSSSSSSMM',
        'LLMMMMMMMMMMMMMM',
        'LMMMMMMMMMMMMMMM',
        'MMMMMMMMMMMMMMMM',
    ], { L: '#f0c090', B: '#b86830', S: '#8c4418', M: '#381808' });

    // 11. Flagpole shaft (16x16 narrow vertical pole centered across full height)
    tiles.flagpole = createSprite([
        '......KPPK......',
        '......KPPK......',
        '......KPPK......',
        '......KPPK......',
        '......KPPK......',
        '......KPPK......',
        '......KPPK......',
        '......KPPK......',
        '......KPPK......',
        '......KPPK......',
        '......KPPK......',
        '......KPPK......',
        '......KPPK......',
        '......KPPK......',
        '......KPPK......',
        '......KPPK......',
    ], { K: '#184818', P: '#98f868' });

    // 12. Flagpole top (16x16 finial ball + distinct triangular pennant)
    tiles.flagTop = createSprite([
        '......KKKK......',
        '.....KGGGGK.....',
        '.....KGGLLK.....',
        '......KKKK......',
        '......KPPK......',
        '....RRKPPK......',
        '..RRRRKPPK......',
        'RRRRRRKPPK......',
        'RRWWWRKPPK......',
        '..RRRRKPPK......',
        '....RRKPPK......',
        '......KPPK......',
        '......KPPK......',
        '......KPPK......',
        '......KPPK......',
        '......KPPK......',
    ], { K: '#184818', G: '#28c020', L: '#d8ff98', P: '#98f868', R: '#e02818', W: '#ffffff' });

    // Entities (all 16x16)
    const marioColors = { R: '#e02818', S: '#fcb880', H: '#683810', B: '#1850c8', Y: '#ffd820', K: '#181008' };

    entities.marioSmallIdle = createSprite([
        '....RRRRRR......',
        '...RRRRRRRRR....',
        '...HHHSSKS......',
        '..HSHSSSKSSS....',
        '..HSHHSSSKSSS...',
        '..HHSSSSKKKK....',
        '....SSSSSSS.....',
        '...RRBRRR.......',
        '..RRRBRRBRRR....',
        '..RRRBBBBBRRR...',
        '..SSBYBBYBSS....',
        '..SSSBBBBSSS....',
        '..SSBBBBBBSS....',
        '....BBB..BBB....',
        '...HHH....HHH...',
        '..HHHH....HHHH..',
    ], marioColors);

    entities.marioSmallRun = createSprite([
        '....RRRRRR......',
        '...RRRRRRRRR....',
        '...HHHSSKS......',
        '..HSHSSSKSSS....',
        '..HSHHSSSKSSS...',
        '..HHSSSSKKKK....',
        '....SSSSSSS.....',
        '...RRRBRR.......',
        '..RRRRBBRRRR....',
        '.SSRRBBBBBRRS...',
        '.SSSBYBBYBSSS...',
        '....BBBBBB......',
        '...BBB..BBB.....',
        '..HHH....BBB....',
        '.HHHH.....HHH...',
        '..........HHHH..',
    ], marioColors);

    entities.marioSmallJump = createSprite([
        '....RRRRRR...SS.',
        '...RRRRRRRRR.SS.',
        '...HHHSSKS..RRR.',
        '..HSHSSSKSSSRRR.',
        '..HSHHSSSKSSRR..',
        '..HHSSSSKKKK....',
        '....SSSSSSS.....',
        '..RRRBRRBRR.....',
        '.SSRRBBBBBRR....',
        '.SSSBYBBYB......',
        '....BBBBBBB.....',
        '...BBBBBBBB.....',
        '..BBB....BBB....',
        '..HHH....HHH....',
        '.HHHH.....HHH...',
        '................',
    ], marioColors);

    // Big Mario (16x16 taller proportions, drawn to 24x54)
    entities.marioBigIdle = createSprite([
        '....RRRRRR......',
        '...RRRRRRRRR....',
        '...HHHSSKS......',
        '..HSHSSSKSSS....',
        '..HHSSSSKKKK....',
        '....SSSSSSS.....',
        '..RRRBRRBRRR....',
        '.RRRRBBBBBRRR...',
        '.SSRRBYBBRRSS...',
        '.SSSBBBBBBSSS...',
        '...BBBBBBBB.....',
        '...BBBBBBBB.....',
        '...BBB..BBB.....',
        '...BBB..BBB.....',
        '..HHHH..HHHH....',
        '..HHHH..HHHH....',
    ], marioColors);

    entities.marioBigRun = createSprite([
        '....RRRRRR......',
        '...RRRRRRRRR....',
        '...HHHSSKS......',
        '..HSHSSSKSSS....',
        '..HHSSSSKKKK....',
        '....SSSSSSS.....',
        '..RRRBRRBRRR....',
        '.SSRRBBBBBRRS...',
        '.SSSBYBBYBSSS...',
        '...BBBBBBBB.....',
        '...BBBBBBBB.....',
        '..BBBB..BBBB....',
        '..BBB....BBB....',
        '.HHHH....BBB....',
        '.HHHH.....HHHH..',
        '..........HHHH..',
    ], marioColors);

    entities.marioBigJump = createSprite([
        '....RRRRRR..SSS.',
        '...RRRRRRRRR.SS.',
        '...HHHSSKS..RRR.',
        '..HSHSSSKSSSRRR.',
        '..HHSSSSKKKK....',
        '....SSSSSSS.....',
        '..RRRBRRBRR.....',
        '.SSRRBBBBBRR....',
        '.SSSBYBBYB......',
        '...BBBBBBBB.....',
        '..BBBBBBBBBB....',
        '..BBB....BBB....',
        '..BBB....BBB....',
        '.HHHH....HHHH...',
        '.HHHH.....HHH...',
        '................',
    ], marioColors);

    // Goomba (16x16 mushroom cap, eyes, stem, two feet)
    entities.goomba = createSprite([
        '......BBBB......',
        '....BBBBBBBB....',
        '...BBBBBBBBBB...',
        '..BBBBBBBBBBBB..',
        '.BBKKBBBBBBKKBB.',
        '.BBKWKBBBBKWKBB.',
        '.BBKWKBBBBKWKBB.',
        '.BBBBBBBBBBBBBB.',
        '..BBBBBBBBBBBB..',
        '....TTTTTTTT....',
        '...TTTTTTTTTT...',
        '...TTTTTTTTTT...',
        '..KKKTTTTTTKKK..',
        '.KKKKKTTTTKKKKK.',
        '.KKKKK....KKKKK.',
        '..KKK......KKK..',
    ], { B: '#a84410', K: '#181008', W: '#ffffff', T: '#f0c898' });

    // Koopa walking (16x16 green shell + yellow head + feet)
    entities.koopa = createSprite([
        '..........YYYY..',
        '.........YYKYY..',
        '.........YYYYYY.',
        '.........YYYYY..',
        '....GGGGGGYYY...',
        '...GLLLLGGYY....',
        '..GLLGGGLGYY....',
        '..GLGGGGGGY.....',
        '..GGGGGGGGW.....',
        '..GGDDDDGGW.....',
        '...GGGGGGWW.....',
        '....WWWWWW......',
        '...YYY..YYY.....',
        '..YYYY..YYYY....',
        '..KKKK..KKKK....',
        '................',
    ], { G: '#20a820', L: '#88f060', D: '#0c600c', Y: '#f8d030', W: '#f8f0c8', K: '#181818' });

    // Koopa retracted shell (16x16 distinct patterned shell)
    entities.koopaShell = createSprite([
        '................',
        '................',
        '................',
        '.....GGGGGG.....',
        '...GGLLLLLLGG...',
        '..GLLGGLLGGLLG..',
        '.GLGGLLLLLLGGLG.',
        '.GGLGLLLLLLGLGG.',
        '.GGGGGGGGGGGGGG.',
        '.GGDDDDDDDDDDGG.',
        '..GWWWWWWWWWWG..',
        '..WWWWWWWWWWWW..',
        '...KKKKKKKKKK...',
        '................',
        '................',
        '................',
    ], { G: '#20a820', L: '#98f868', D: '#0c580c', W: '#fff8d8', K: '#182818' });

    // Super Mushroom (16x16 red cap with white spots + cream stem)
    entities.mushroom = createSprite([
        '....KKKKKKKK....',
        '..KKRRRRRRRRKK..',
        '.KRRWWRRRRWWWRK.',
        '.KRWWWWRRWWWWKK.',
        'KRRWWWWRRWWWRRRK',
        'KRRRWWWRRRWRRRRK',
        'KRRRRRRRRRRRRRRK',
        'KRRWWWRRRRWWWRRK',
        'KKRRRRRRRRRRRRKK',
        '.KKKKKKKKKKKKKK.',
        '...KCCCCCCCCK...',
        '...KCCKCCKCCK...',
        '...KCCCCCCCCK...',
        '...KCCCCCCCCK...',
        '....KKKKKKKK....',
        '................',
    ], { K: '#181008', R: '#e82818', W: '#ffffff', C: '#fce0b0' });

    // Coin (16x16 gold ellipse with inner highlight)
    entities.coin = createSprite([
        '.....KKKKKK.....',
        '....KYYYYYYK....',
        '...KYYLLLLYYK...',
        '..KYYLWWWWLYYK..',
        '..KYYLWSSWLYYK..',
        '..KYYLWSSWLYYK..',
        '..KYYLWSSWLYYK..',
        '..KYYLWSSWLYYK..',
        '..KYYLWSSWLYYK..',
        '..KYYLWSSWLYYK..',
        '..KYYLWSSWLYYK..',
        '..KYYLWWWWLYYK..',
        '...KYYSSSSYYK...',
        '....KSSSSSSK....',
        '.....KKKKKK.....',
        '................',
    ], { K: '#382000', Y: '#f8b800', L: '#ffe868', W: '#fff8c8', S: '#b86800' });

    // Visible fallback sprite (16x16 magenta/black checkerboard — never undefined)
    entities.fallback = createSprite([
        'MMMMKKKKMMMMKKKK',
        'MMMMKKKKMMMMKKKK',
        'MMMMKKKKMMMMKKKK',
        'MMMMKKKKMMMMKKKK',
        'KKKKMMMMKKKKMMMM',
        'KKKKMMMMKKKKMMMM',
        'KKKKMMMMKKKKMMMM',
        'KKKKMMMMKKKKMMMM',
        'MMMMKKKKMMMMKKKK',
        'MMMMKKKKMMMMKKKK',
        'MMMMKKKKMMMMKKKK',
        'MMMMKKKKMMMMKKKK',
        'KKKKMMMMKKKKMMMM',
        'KKKKMMMMKKKKMMMM',
        'KKKKMMMMKKKKMMMM',
        'KKKKMMMMKKKKMMMM',
    ], { M: '#ff00ff', K: '#181818' });

    // Scenery sprites (16x16 pixel art)
    scenery.hills = createSprite([
        '.......GG.......',
        '......GGGG......',
        '.....GLLLLG.....',
        '....GLLLLLLG....',
        '...GGLLDDLLGG...',
        '..GGGLLLLLLGGG..',
        '..GGGGLLLLGGGG..',
        '.GGGGDDGGDDGGGG.',
        '.GGGGGGGGGGGGGG.',
        'GGGGGGDDDDGGGGGG',
        'GGGGGGGGGGGGGGGG',
        'GGGGDDGGGGDDGGGG',
        'GGGGGGGGGGGGGGGG',
        'GGGGGGGGGGGGGGGG',
        'DDDDDDDDDDDDDDDD',
        'DDDDDDDDDDDDDDDD',
    ], { G: '#28a028', L: '#58d048', D: '#187018' });

    scenery.bushes = createSprite([
        '................',
        '................',
        '................',
        '................',
        '................',
        '......GGGG......',
        '....GGLLLLGG....',
        '..GGLLLLLLLLGG..',
        '.GLLLLGGGGLLLLG.',
        '.GLLGGGGGGGGLLG.',
        'GGGGGLLLLLLGGGGG',
        'GGGGGGGGGGGGGGGG',
        'GGDDDDGGGGDDDDGG',
        'GGGGGGGGGGGGGGGG',
        'DDDDDDDDDDDDDDDD',
        'DDDDDDDDDDDDDDDD',
    ], { G: '#28b020', L: '#78e858', D: '#106810' });

    scenery.clouds = createSprite([
        '................',
        '................',
        '.....WWWWWW.....',
        '...WWWWWWWWWW...',
        '..WWWWWWWWWWWW..',
        '.WWWWWWWWWWWWWW.',
        '.WWWWWWWWWWWWWW.',
        'WWWWWWWWWWWWWWWW',
        'WWWWWWWWWWWWWWWW',
        'WSSSSSSSSSSSSSSW',
        '.SSSSSSSSSSSSSS.',
        '..BBBBBBBBBBBB..',
        '................',
        '................',
        '................',
        '................',
    ], { W: '#ffffff', S: '#d8ecff', B: '#98c8f8' });

    spriteCache = { tiles, entities, scenery };
    return spriteCache;
}

export function drawScenery(ctx, camera = { x: 0, y: 0 }) {
    if (!ctx) return;
    const sprites = getSprites();
    if (!sprites) return;
    ctx.imageSmoothingEnabled = false;

    const camX = (camera && typeof camera.x === 'number') ? camera.x : 0;
    const parallax = Math.floor(camX * 0.5);
    const span = 320;
    const startX = -((parallax % span) + span) % span;

    ctx.save();
    for (let x = startX - span; x < 960; x += span) {
        if (sprites.scenery.clouds) {
            ctx.drawImage(sprites.scenery.clouds, x + 40, 56, 96, 48);
            ctx.drawImage(sprites.scenery.clouds, x + 200, 88, 80, 40);
        }
        if (sprites.scenery.hills) {
            ctx.drawImage(sprites.scenery.hills, x, 320, 160, 96);
        }
        if (sprites.scenery.bushes) {
            ctx.drawImage(sprites.scenery.bushes, x + 180, 368, 96, 48);
        }
    }
    ctx.restore();
}

export function drawTile(ctx, tileId, x, y) {
    if (!ctx) return;
    ctx.imageSmoothingEnabled = false;
    const sprites = getSprites();
    if (!sprites) {
        // Headless fallback (no document.createElement)
        if (tileId > 0) {
            ctx.fillStyle = '#8b4513';
            ctx.fillRect(x, y, TILE_SIZE, TILE_SIZE);
        }
        return;
    }

    let sprite = null;
    switch (tileId) {
        case 1: sprite = sprites.tiles.ground; break;
        case 2: sprite = sprites.tiles.brick; break;
        case 3: sprite = sprites.tiles.questionCoin; break;
        case 4: sprite = sprites.tiles.questionMushroom; break;
        case 5: sprite = sprites.tiles.used; break;
        case 6: sprite = sprites.tiles.pipeTL; break;
        case 7: sprite = sprites.tiles.pipeTR; break;
        case 8: sprite = sprites.tiles.pipeBL; break;
        case 9: sprite = sprites.tiles.pipeBR; break;
        case 10: sprite = sprites.tiles.hard; break;
        case 11: sprite = sprites.tiles.flagpole; break;
        case 12: sprite = sprites.tiles.flagTop; break;
        default: return;
    }
    if (!sprite) return;
    ctx.drawImage(sprite, x, y, TILE_SIZE, TILE_SIZE);
}

export function drawPlayer(ctx, player, camera = { x: 0, y: 0 }) {
    if (!ctx || !player) return;
    const sprites = getSprites();
    if (!sprites) return;
    ctx.imageSmoothingEnabled = false;

    const moving = Math.abs(player.vx || 0) > 0.2;
    const runFrame = moving && (Math.floor((typeof performance !== 'undefined' ? performance.now() : 0) / 120) % 2 === 1);
    const airborne = player.onGround === false;

    let sprite;
    if (player.big) {
        sprite = airborne ? sprites.entities.marioBigJump
            : (runFrame ? sprites.entities.marioBigRun : sprites.entities.marioBigIdle);
    } else {
        sprite = airborne ? sprites.entities.marioSmallJump
            : (runFrame ? sprites.entities.marioSmallRun : sprites.entities.marioSmallIdle);
    }
    sprite = sprite || sprites.entities.fallback;
    if (!sprite) return;

    const camX = (camera && typeof camera.x === 'number') ? camera.x : 0;
    const camY = (camera && typeof camera.y === 'number') ? camera.y : 0;
    const w = player.width || 24;
    const h = player.height || (player.big ? 54 : 30);
    const flip = player.facing === 'left' || (player.vx || 0) < 0;

    ctx.save();
    ctx.translate(player.x - camX, player.y - camY);
    if (flip) {
        ctx.translate(w, 0);
        ctx.scale(-1, 1);
    }
    ctx.drawImage(sprite, 0, 0, w, h);
    ctx.restore();
}

export function drawEnemy(ctx, enemy, camera = { x: 0, y: 0 }) {
    if (!ctx || !enemy) return;
    const sprites = getSprites();
    if (!sprites) return;
    ctx.imageSmoothingEnabled = false;

    let sprite = sprites.entities.fallback;
    if (enemy.type === 'goomba') {
        sprite = sprites.entities.goomba || sprites.entities.fallback;
    } else if (enemy.type === 'koopa') {
        sprite = (enemy.shell ? sprites.entities.koopaShell : sprites.entities.koopa) || sprites.entities.fallback;
    }
    if (!sprite) return;

    const camX = (camera && typeof camera.x === 'number') ? camera.x : 0;
    const camY = (camera && typeof camera.y === 'number') ? camera.y : 0;
    const w = enemy.width || TILE_SIZE;
    const h = enemy.height || TILE_SIZE;
    const flip = (enemy.vx || 0) < 0;

    ctx.save();
    ctx.translate(enemy.x - camX, enemy.y - camY);
    if (flip) {
        ctx.translate(w, 0);
        ctx.scale(-1, 1);
    }
    ctx.drawImage(sprite, 0, 0, w, h);
    ctx.restore();
}

export function drawItem(ctx, item, camera = { x: 0, y: 0 }) {
    if (!ctx || !item) return;
    const sprites = getSprites();
    if (!sprites) return;
    ctx.imageSmoothingEnabled = false;

    let sprite = sprites.entities.fallback;
    if (item.type === 'mushroom') {
        sprite = sprites.entities.mushroom || sprites.entities.fallback;
    } else if (item.type === 'coin') {
        sprite = sprites.entities.coin || sprites.entities.fallback;
    }
    if (!sprite) return;

    const camX = (camera && typeof camera.x === 'number') ? camera.x : 0;
    const camY = (camera && typeof camera.y === 'number') ? camera.y : 0;
    const w = item.width || TILE_SIZE;
    const h = item.height || TILE_SIZE;

    ctx.save();
    ctx.translate(item.x - camX, item.y - camY);
    ctx.drawImage(sprite, 0, 0, w, h);
    ctx.restore();
}
