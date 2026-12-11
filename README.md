# Super Mario 1-1 — Local Qwen4 + DeepSeek Overnight Kanban Build

A single-level Super Mario HTML5 Canvas platformer built autonomously via **Hermes Agent Kanban**, where:
- **Every build card** (`B1`–`B7` + `FIX` rounds) was implemented by **local Qwen4-35B-A3B** (`llama.cpp` on Apple Silicon, 65k context, lean `qwen4-coder` profile).
- **Every review card** (`R1`–`R7` + `RE-REVIEW` rounds) was audited by **DeepSeek v4.1 Flash 1017**, which bounced defects back to Qwen4 until each stage passed.
- **Final sign-off** (`FINAL`) was a **live Chromium browser playtest** driven by DeepSeek v4.1 Flash 1017 with real keyboard inputs, state telemetry (`window.__MARIO_DEBUG__`), and visual screenshot inspection.

### Play Live on GitHub Pages
**[Play Super Mario 1-1](https://vgenev.github.io/mario-level/)**

### Controls
| Key | Action |
|---|---|
| `←` / `→` or `A` / `D` | Move left / right |
| `Shift` | Sprint |
| `Space` / `↑` / `W` | Jump (variable height — hold for higher jump) |
| `M` | Mute / unmute procedural WebAudio chiptune SFX |
| `R` / `Enter` | Restart after Victory or Game Over |

### Run Locally
Zero build step, zero npm dependencies — vanilla HTML5 Canvas + ES Modules:
```bash
python3 -m http.server 8765
# open http://127.0.0.1:8765/
```

### Architecture
- [`PLAN.md`](./PLAN.md) — full card breakdown, Qwen4 small-context strategy, and review-bounce DAG.
- [`CONTRACT.md`](./CONTRACT.md) — shared module interface contract (`tile IDs`, exports, `window.__MARIO_DEBUG__`) that kept local Qwen4 consistent across small-context cards.
- `src/` — `constants.js`, `level.js`, `camera.js`, `player.js`, `blocks.js`, `items.js`, `enemies.js`, `audio.js`, `sprites.js`, `main.js`.
- `verify_b*.mjs` — headless Node verification scripts (`node verify_b2.mjs`, `node verify_b4.mjs`, `node verify_b6.mjs`).

### Final Browser Playtest Summary (DeepSeek v4.1 Flash 1017, commit `7d0990c`)
- **0 console errors / 0 exceptions**, all assets HTTP 200.
- Verified with real CDP keyboard input in Chromium: run (`240 px/s`), variable jump, walk animation, mushroom `?` block (`4 → 5` + mushroom spawn), coin `?` block (`3 → 5`, `+1` coin, `+200` score + popup), Goomba stomp (`+100`), damage & respawn, both 3-tile pits crossed, all 3 pipes cleared, staircase climbed, flagpole → `YOU WIN` (`+2000`), and `R` full reset.
- Known non-blocking polish notes from playtest: boots directly into gameplay (no title screen), death respawns player without resetting remaining enemies, and viewports smaller than `800×480` clip the HUD edges.
