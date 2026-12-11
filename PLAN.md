# Overnight Kanban Build Plan — Super Mario 1-1

## Goal
Build a complete, playable single-level Super Mario HTML5 Canvas game using a strict two-model Hermes Kanban pipeline:
1. **Builder (`qwen4-coder`)**: Local **Qwen4-35B-A3B** (`qwen4-local` via `llama.cpp`, 65k context, thinking off) running in a stripped-down profile (`terminal`, `file`, `kanban` toolsets only; zero plugins; `tool_loop_guardrails.hard_stop_enabled: true`).
2. **Reviewer & Playtester (`default`)**: **DeepSeek v4.1 Flash 1017** (`nous` provider) reviewing every build card and bouncing defects back to `qwen4-coder` until clear, then playing the finished game in real Chromium before signing off.

## Small-Context Design Rules
- **Vanilla HTML5 Canvas + ES Modules** — zero npm, zero bundler, 10 small focused modules (`~80–200` LOC each).
- **`CONTRACT.md` anchor** — created in `B1` so every downstream Qwen4 card only reads `CONTRACT.md` + the 1–2 files it edits.
- **Strict sequential DAG** (`B1 → R1 → B2 → R2 → … → B7 → R7 → FINAL`) — guarantees at most one Qwen4 worker hits the local single-slot (`-np 1`) GPU server at a time and zero git conflicts.
- **Ready-lane review bounce loop** — when a reviewer (`R1`–`R7`) finds defects, it does not edit code; instead it creates `FIX` (`qwen4-coder`) → `RE-REVIEW` (DeepSeek) and links `RE-REVIEW` as a parent of the next build card so downstream work stays gated until every defect is fixed and re-verified (capped at 3 rounds per stage).

## Card Pipeline

| Stage | Build Card (`qwen4-coder` / local Qwen4) | Review Gate (DeepSeek v4.1 Flash 1017) |
|---|---|---|
| **1** | **B1:** Scaffold `index.html`, `style.css`, `CONTRACT.md`, `src/constants.js`, `src/main.js` (60Hz fixed-timestep loop, input, HUD, `window.__MARIO_DEBUG__`) | **R1:** Syntax, fixed-step accumulator clamp, jump latch, `CONTRACT.md` completeness (1 bounce round → cleared) |
| **2** | **B2:** `src/level.js` (180×15 SMB 1-1 layout: ground, ≤3-tile pits, `?` blocks, pipes, stairs, flagpole) + `src/camera.js` | **R2:** Tile dimensions, pit reachability, camera clamp & contract facade binding (2 bounce rounds → cleared) |
| **3** | **B3:** `src/player.js` (run/sprint, variable jump, coyote time, jump buffer, X-then-Y AABB tile collision, Small/Big hitboxes, `onHeadBonk`) | **R3:** Collision axis separation, ceiling bonk vs tunneling, coyote window, pit/pipe clearance (2 bounce rounds → cleared) |
| **4** | **B4:** `src/blocks.js` & `src/items.js` (`?` coin/mushroom blocks, breakable bricks, Super Mushroom slide & growth with ceiling guard, popups) | **R4:** Block state transitions, mushroom spawn/collection, growth ceiling guard (1 bounce round → cleared) |
| **5** | **B5:** `src/enemies.js` (Goombas, Koopa + kickable shell, camera-proximity wake, stomp vs side-damage, Big Mario shrink + i-frames) | **R5:** Patrol, shell survival/kick/stop, stomp fairness, corpse guard, i-frame blink (3 bounce rounds → cleared) |
| **6** | **B6:** `src/audio.js` (zero-asset procedural WebAudio chiptune SFX) + win/lose/lives/timer/restart state machine in `src/main.js` | **R6:** Lazy `AudioContext`, full SFX wiring, timer/lives/flagpole victory, clean `resetGame()` (1 bounce round → cleared) |
| **7** | **B7:** `src/sprites.js` (27 procedural 16×16 NES pixel-art sprites, animated Mario/enemies, parallax clouds/hills/bushes) | **R7:** Camera offsets, lazy headless init, 16×16 pixel-art visual inspection via PNG sprite sheet, travel-direction flips (2 bounce rounds → cleared) |
| **8** | **FINAL:** Live Browser Playtest & Visual Sign-off (DeepSeek v4.1 Flash 1017) | Served over HTTP, played in real Chromium with real keyboard input, 0 console errors, 16 screenshots + state telemetry verified → **PASS** |
