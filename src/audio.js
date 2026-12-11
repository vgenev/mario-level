// audio.js — Zero-asset WebAudio synthesizer for retro Mario SFX.
export let audioCtx = null;
export let muted = false;

// Background music state (looping melody)
let bgMusicOsc = null;
let bgMusicGain = null;
let bgMusicTimer = null;
let bgMusicPlaying = false;

export function initAudio() {
    if (audioCtx) return;
    try {
        audioCtx = new (window.AudioContext || window.webkitAudioContext)();
    } catch (e) {
        audioCtx = null;
    }
}

export function toggleMute() {
    muted = !muted;
}

export function isMuted() {
    return muted;
}

export function playSound(soundName) {
    if (!audioCtx || muted) return;
    if (audioCtx.state === 'suspended') {
        audioCtx.resume().catch(() => {});
    }

    const osc = audioCtx.createOscillator();
    const gain = audioCtx.createGain();
    osc.connect(gain);
    gain.connect(audioCtx.destination);

    const now = audioCtx.currentTime;
    gain.gain.setValueAtTime(0.1, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.1);

    switch (soundName) {
        case 'jump':
            osc.frequency.setValueAtTime(400, now);
            osc.frequency.exponentialRampToValueAtTime(800, now + 0.1);
            break;
        case 'coin':
            osc.frequency.setValueAtTime(800, now);
            osc.frequency.exponentialRampToValueAtTime(1200, now + 0.1);
            break;
        case 'stomp':
            osc.frequency.setValueAtTime(200, now);
            osc.frequency.exponentialRampToValueAtTime(50, now + 0.1);
            break;
        case 'powerup':
            osc.frequency.setValueAtTime(400, now);
            osc.frequency.exponentialRampToValueAtTime(800, now + 0.2);
            break;
        case 'brick':
            osc.frequency.setValueAtTime(100, now);
            osc.frequency.exponentialRampToValueAtTime(50, now + 0.05);
            break;
        case 'hurt':
            osc.frequency.setValueAtTime(300, now);
            osc.frequency.exponentialRampToValueAtTime(100, now + 0.2);
            break;
        case 'death':
            osc.frequency.setValueAtTime(400, now);
            osc.frequency.exponentialRampToValueAtTime(50, now + 0.5);
            break;
        case 'flagpole':
            osc.frequency.setValueAtTime(400, now);
            osc.frequency.exponentialRampToValueAtTime(800, now + 0.3);
            break;
        default:
            break;
    }

    osc.start(now);
    osc.stop(now + 0.5);
}

// Minimal looping background music (classic Mario-ish melody)
export function playBackgroundMusic() {
    if (!audioCtx || bgMusicPlaying) return;
    try {
        bgMusicPlaying = true;
        const melody = [
            // First phrase
            { note: 659, dur: 0.15 }, { note: 659, dur: 0.15 }, { note: 659, dur: 0.15 },
            { note: 523, dur: 0.15 }, { note: 659, dur: 0.15 }, { note: 784, dur: 0.25 }
        ];
        let time = audioCtx.currentTime;

        function playMelody() {
            if (!bgMusicPlaying || !audioCtx) return;
            for (const { note, dur } of melody) {
                const osc = audioCtx.createOscillator();
                const gain = audioCtx.createGain();
                osc.connect(gain);
                gain.connect(audioCtx.destination);
                osc.frequency.setValueAtTime(note, time);
                gain.gain.setValueAtTime(0.08, time);
                gain.gain.exponentialRampToValueAtTime(0.001, time + dur);
                osc.start(time);
                osc.stop(time + dur);
                time += dur;
            }
            // Loop after melody ends
            if (bgMusicPlaying) {
                bgMusicTimer = setTimeout(playMelody, (time - audioCtx.currentTime) * 1000);
            }
        }
        playMelody();
    } catch (e) {
        bgMusicPlaying = false;
    }
}

export function stopBackgroundMusic() {
    bgMusicPlaying = false;
    if (bgMusicTimer) {
        clearTimeout(bgMusicTimer);
        bgMusicTimer = null;
    }
}

