import { processGestures } from './gesture.js';

export function initMediaPipe() {
    const video = document.getElementById('webcam');
    const landmarkCanvas = document.getElementById('landmark-canvas');
    const ctx = landmarkCanvas.getContext('2d');

    const hands = new Hands({
        locateFile: (file) => `https://cdn.jsdelivr.net/npm/@mediapipe/hands/${file}`
    });

    hands.setOptions({
        maxNumHands: 1,
        modelComplexity: 1,
        minDetectionConfidence: 0.5,
        minTrackingConfidence: 0.3
    });

    hands.onResults((results) => {
        landmarkCanvas.width  = video.videoWidth  || 640;
        landmarkCanvas.height = video.videoHeight || 480;
        ctx.clearRect(0, 0, landmarkCanvas.width, landmarkCanvas.height);

        if (results.multiHandLandmarks?.length > 0) {
            for (const landmarks of results.multiHandLandmarks) {
                drawConnectors(ctx, landmarks, HAND_CONNECTIONS, {
                    color: 'rgba(0,255,255,0.8)', lineWidth: 3
                });
                drawLandmarks(ctx, landmarks, {
                    color: '#00ffff',
                    fillColor: 'rgba(0,200,200,0.6)',
                    lineWidth: 1,
                    radius: 4
                });
            }
        }

        processGestures(results.multiHandLandmarks ?? []);
    });

    // Use getUserMedia directly instead of Camera utility
    // This gives more control and avoids mirroring issues
    navigator.mediaDevices.getUserMedia({
        video: {
            width: { ideal: 1280 },
            height: { ideal: 720 },
            facingMode: 'user'
        }
    })
    .then(async (stream) => {
        video.srcObject = stream;
        video.onloadedmetadata = () => {
            video.play();
            // Send frames to MediaPipe manually
            const sendFrame = async () => {
                if (video.readyState >= 2) {
                    await hands.send({ image: video });
                }
                requestAnimationFrame(sendFrame);
            };
            sendFrame();

            const s = document.getElementById('status');
            if (s) s.textContent = '✅ Camera ready — show your hand!';
            setTimeout(() => s?.classList.add('hidden'), 3000);
        };
    })
    .catch((err) => {
        console.error('Camera error:', err);
        showError('❌ Camera blocked! Use localhost not file://');
    });
}

function showError(msg) {
    const s = document.getElementById('status');
    if (!s) return;
    s.textContent = msg;
    s.style.borderColor = 'rgba(255,50,50,0.6)';
    s.style.color = '#ff6666';
}
