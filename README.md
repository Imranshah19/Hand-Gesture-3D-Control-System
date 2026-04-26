# 🖐️ Hand Gesture 3D Control System

A real-time hand gesture recognition system built with **MediaPipe Hands** and **Three.js**. Detects 9 different hand gestures via webcam and displays them live with a 3D visual scene.

## ✨ Features

- 📷 Real-time webcam hand tracking
- 🤏 Detects 9 gestures: Pinch, Fist, Open Hand, Peace, Thumbs Up, Pointing, Rock On, Call Me, OK Sign
- 🖼️ Hand skeleton overlay on video feed
- 🎮 3D cube controlled by wrist movement
- 🔄 OrbitControls fallback when no hand detected
- ↺ Reset button to center the cube

## 🖐️ Gestures Detected

| Gesture | Emoji | How To |
|---------|-------|--------|
| Pinch | 🤏 | Thumb + index finger touch |
| Fist | ✊ | All fingers closed |
| Open Hand | 🖐️ | All fingers extended |
| Peace | ✌️ | Index + middle finger up |
| Thumbs Up | 👍 | Only thumb up |
| Pointing | ☝️ | Only index finger up |
| Rock On | 🤘 | Index + pinky up |
| Call Me | 🤙 | Thumb + pinky extended |
| OK Sign | 👌 | Thumb + index circle |

## 🛠️ Tech Stack

- [MediaPipe Hands](https://mediapipe.dev/) — hand landmark detection
- [Three.js](https://threejs.org/) — 3D rendering
- Vanilla JavaScript (ES Modules)
- No bundler required

## 🚀 How To Run

> ⚠️ Must run via local server — webcam does not work over `file://`

**Option 1 — Node.js:**
```bash
npx serve .
```
Then open http://localhost:3000

**Option 2 — Python:**
```bash
python -m http.server 8080
```
Then open http://localhost:8080

**Option 3 — VS Code Live Server extension:**
Right-click `index.html` → Open with Live Server

## 📁 Project Structure

```
Hand-Gesture-3D-Control-System/
├── index.html          # Entry point — loads MediaPipe CDN, import map, and app module
├── style.css           # Full UI styling (dark theme, gesture display, status, reset button)
└── js/
    ├── main.js         # Bootstrapper — initialises scene, UI, MediaPipe, and animation loop
    ├── scene.js        # Three.js scene, cube, camera, lighting, OrbitControls
    ├── mediapipe.js    # MediaPipe Hands setup, webcam capture loop, skeleton overlay
    ├── gesture.js      # Gesture detection logic (9 gestures) + cube position update
    └── ui.js           # Reset button handler
```
