// camera.js — Horizontal scrolling camera for the Mario level.
import { CANVAS_WIDTH } from './constants.js';

// Module-level active camera binding (contract API uses this).
let activeCamera = null;

export function createCamera(levelWidthPx, viewWidth) {
    const cam = {
        x: 0,
        y: 0,
        levelWidthPx,
        viewWidth: viewWidth || CANVAS_WIDTH
    };
    activeCamera = cam;
    return cam;
}

// Initialize the active camera after the createCamera declaration.
activeCamera = createCamera(180 * 32, CANVAS_WIDTH);

export function updateCamera(cameraOrPlayer, targetX) {
    // Contract form: updateCamera(player) — use the module's active camera.
    let camera = cameraOrPlayer;
    let target = targetX;
    if (targetX === undefined && cameraOrPlayer && typeof cameraOrPlayer.x === 'number') {
        camera = activeCamera;
        target = cameraOrPlayer.x;
    }
    if (!Number.isFinite(target)) return; // NaN guard: don't poison camera.x
    // Keep the player past 40% of the screen width from the left edge.
    const desiredX = target - (camera.viewWidth * 0.4);
    camera.x = Math.max(0, Math.min(desiredX, camera.levelWidthPx - camera.viewWidth));
}

export function getCameraX() {
    return activeCamera.x;
}

export function getCameraY() {
    return activeCamera.y;
}