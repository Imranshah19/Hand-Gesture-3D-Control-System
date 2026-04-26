import { updateCube, disableOrbitControls, enableOrbitControls } from './scene.js';

let lastGesture = null;
let gestureHoldStart = 0;
const GESTURE_DEBOUNCE_MS = 300;

function isUp(hand, tip, mcp) {
    return hand[tip].y < hand[mcp].y;
}

function detectGesture(hand) {
    const thumbTip  = hand[4];
    const indexTip  = hand[8];
    const middleTip = hand[12];

    const indexUp  = isUp(hand, 8,  5);
    const middleUp = isUp(hand, 12, 9);
    const ringUp   = isUp(hand, 16, 13);
    const pinkyUp  = isUp(hand, 20, 17);

    // Pinch
    const pinchDist = Math.hypot(thumbTip.x - indexTip.x, thumbTip.y - indexTip.y, thumbTip.z - indexTip.z);
    if (pinchDist < 0.06) return { name: 'Pinch', emoji: '🤏' };

    // OK Sign
    const okDist = Math.hypot(thumbTip.x - indexTip.x, thumbTip.y - indexTip.y);
    if (okDist < 0.07 && middleUp && ringUp && pinkyUp) return { name: 'OK Sign', emoji: '👌' };

    // Fist
    if (!indexUp && !middleUp && !ringUp && !pinkyUp) return { name: 'Fist', emoji: '✊' };

    // Open Hand
    if (indexUp && middleUp && ringUp && pinkyUp) return { name: 'Open Hand', emoji: '🖐️' };

    // Thumbs Up
    if (!indexUp && !middleUp && !ringUp && !pinkyUp && hand[4].y < hand[3].y)
        return { name: 'Thumbs Up', emoji: '👍' };

    // Pointing
    if (indexUp && !middleUp && !ringUp && !pinkyUp) return { name: 'Pointing', emoji: '☝️' };

    // Peace
    if (indexUp && middleUp && !ringUp && !pinkyUp) return { name: 'Peace', emoji: '✌️' };

    // Rock On
    if (indexUp && !middleUp && !ringUp && pinkyUp) return { name: 'Rock On', emoji: '🤘' };

    // Call Me
    if (!indexUp && !middleUp && !ringUp && pinkyUp && hand[4].y < hand[2].y)
        return { name: 'Call Me', emoji: '🤙' };

    // Three Fingers
    if (indexUp && middleUp && ringUp && !pinkyUp) return { name: 'Three', emoji: '🖖' };

    return { name: 'Unknown', emoji: '🤔' };
}

function updateDisplay(emoji, name) {
    const emojiEl = document.getElementById('gesture-emoji');
    const nameEl  = document.getElementById('gesture-name');
    if (emojiEl) emojiEl.textContent = emoji;
    if (nameEl)  nameEl.textContent  = name;
}

export function processGestures(landmarks) {
    if (!landmarks || !Array.isArray(landmarks) || landmarks.length === 0) {
        enableOrbitControls();
        updateDisplay('🖐️', 'Show your hand...');
        return;
    }

    disableOrbitControls();

    const hand = landmarks[0];
    const wrist = hand[0];
    const gesture = detectGesture(hand);

    updateDisplay(gesture.emoji, gesture.name);

    const x = (wrist.x - 0.5) * 8;
    const y = -(wrist.y - 0.5) * 6;
    const z = (wrist.z || 0) * 4;

    updateCube({ x, y, z });
}
