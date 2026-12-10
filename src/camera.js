// camera.js — Horizontal scrolling camera for the Mario level.
import { CANVAS_WIDTH } from './constants.js';

export function createCamera(levelWidthPx, viewWidth) {
    return {
        x: 0,
        y: 0,
        levelWidthPx,
        viewWidth: viewWidth || CANVAS_WIDTH
    };
}

export function updateCamera(camera, targetX) {
    // Keep the player past 40% of the screen width from the left edge.
    const desiredX = targetX - (camera.viewWidth * 0.4);
    camera.x = Math.max(0, Math.min(desiredX, camera.levelWidthPx - camera.viewWidth));
}