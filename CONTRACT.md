# CONTRACT.md — Mario-Level Game Interface Contract

## Canvas & Dimensions
- Canvas size: 800x480 pixels
- Tile size: 32x32 pixels
- Grid height: 15 tiles (480px total)
- Grid width: dynamic based on level length

## Tile IDs
- 0: empty (passable air)
- 1: ground (solid floor blocks)
- 2: brick (breakable blocks)
- 3: question_coin (gives coins when hit)
- 4: question_mushroom (gives mushroom powerup)
- 5: used_block (previously hit question block)
- 6: pipe_tl (pipe top-left corner)
- 7: pipe_tr (pipe top-right corner)
- 8: pipe_bl (pipe bottom-left corner)
- 9: pipe_br (pipe bottom-right corner)
- 10: hard_block (unbreakable blocks)
- 11: flagpole (level end flagpole)
- 12: flag_top (flagpole top decoration)

## Module APIs

### constants.js
- CANVAS_WIDTH: 800
- CANVAS_HEIGHT: 480
- TILE_SIZE: 32
- GRID_HEIGHT: 15
- GRAVITY: 0.5
- MAX_FALL_SPEED: 10
- RUN_SPEED: 4
- JUMP_VELOCITY: -12
- TILE_IDS: object with tile type constants

### level.js
- loadLevel(levelData): loads level configuration
- getTileAt(x, y): returns tile ID at grid position
- setTileAt(x, y, tileId): sets tile at grid position
- getLevelWidth(): returns level width in tiles

### camera.js
- updateCamera(player): follows player horizontally
- getCameraX(): returns camera offset X
- getCameraY(): returns camera offset Y

### player.js
- createPlayer(startX, startY): creates player object
- updatePlayer(player, input): updates player physics
- player.x, player.y: position coordinates
- player.vx, player.vy: velocity components

### blocks.js
- hitBlock(tileX, tileY): handles block collision
- breakBrick(tileX, tileY): breaks brick blocks
- spawnItem(tileX, tileY): creates powerup items

### items.js
- createItem(type, x, y): creates coin or mushroom
- updateItems(items): updates item physics
- collectItem(player, item): handles item collection

### enemies.js
- createEnemy(type, x, y): creates enemy object
- updateEnemies(enemies): updates enemy AI
- enemy.x, enemy.y: position coordinates

### audio.js
- playSound(soundName): plays audio effect
- playBackgroundMusic(): starts level music
- stopBackgroundMusic(): stops music

### sprites.js
- drawTile(ctx, tileId, x, y): renders tile sprite
- drawPlayer(ctx, player, camera): renders player sprite
- drawEnemy(ctx, enemy, camera): renders enemy sprite
- drawItem(ctx, item, camera): renders item sprite
- drawScenery(ctx, camera): renders parallax background scenery

## Debug Interface
- window.__MARIO_DEBUG__: object containing:
  - player: current player state
  - camera: camera position
  - score: current score
  - coins: collected coins count
  - lives: remaining lives
  - time: level timer
  - world: current world string (e.g., "1-1")

## Game Loop
- Fixed 60Hz update rate using requestAnimationFrame
- Delta time accumulation for consistent physics
- Input tracking for keyboard controls
- Render pipeline: background → tiles → entities → HUD