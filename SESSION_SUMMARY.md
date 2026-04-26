# Hand Gesture 3D Control System — Project Audit Report

**Date:** 2026-04-27  
**Audited by:** Claude Code (claude-sonnet-4-6)  
**Method:** Static code audit of all project files. No git history exists — this repo was never initialised with `git init`, so no changelog can be reconstructed from commits.

---

## 1. Project Overview

A browser-based app that uses your webcam and Google MediaPipe Hands to track hand landmarks in real time, then maps wrist position to move a 3D cube rendered with Three.js. The cube lives in a full-screen WebGL scene; a small camera preview with a hand-skeleton overlay sits in the bottom-right corner.

**Intended flow:**
1. Browser opens `index.html`
2. MediaPipe loads from CDN and starts the webcam
3. Each video frame is sent to MediaPipe; it returns 21 normalised landmark coordinates
4. Wrist position (landmark 0) is mapped to XYZ and used to move the cube
5. A pinch gesture (thumb tip ↔ index tip distance < 0.06) is detected
6. The gesture name and emoji are displayed on screen

**Current reality:** The app **will not run at all** in its present state due to several critical wiring errors described below.

---

## 2. Current Architecture

```
e:\Hand-Gesture-3D-Control-System\
├── index.html          ← Entry point / shell
├── style.css           ← Visual styling
└── js\
    ├── main.js         ← Module bootstrapper (imports + calls init functions)
    ├── scene.js        ← Three.js scene, cube, camera, OrbitControls
    ├── mediapipe.js    ← MediaPipe Hands setup + webcam capture loop
    ├── gesture.js      ← Gesture detection + cube position update
    └── ui.js           ← Reset button handler
```

All JS files use **ES module syntax** (`import`/`export`). The project has **no bundler** (no Webpack, Vite, Parcel, etc.) and **no import map**, which means bare specifier imports like `import * as THREE from 'three'` will fail natively in a browser.

---

## 3. File-by-File Audit

### 3.1 `index.html`

| # | Issue | Severity |
|---|-------|----------|
| 1 | `<script src="js/app.js">` — **`js/app.js` does not exist.** The actual entry point is `js/main.js`. The page will silently fail to load any application code. | **CRITICAL** |
| 2 | The `<script>` tag has no `type="module"` attribute. Because `js/main.js` uses ES module imports, it **must** be loaded as `<script type="module" src="js/main.js">`. Without this, even fixing the filename will throw import errors. | **CRITICAL** |
| 3 | No `#status` element exists in the HTML. Three JS files (`gesture.js`, `mediapipe.js`, `ui.js`) all call `document.getElementById('status')` — they will silently get `null` and their status messages will never appear. | **CRITICAL** |
| 4 | No `#resetBtn` element exists in the HTML. `ui.js` attaches a click listener to it; the button is never rendered. | **HIGH** |
| 5 | No Three.js is loaded. `scene.js` uses `import * as THREE from 'three'` — a bare specifier that requires either an import map or a bundler. Neither is present. | **CRITICAL** |
| 6 | `#gesture-emoji` and `#gesture-name` elements exist in HTML and CSS, but no JS file ever writes to them. The gesture.js module writes only to `#status`. These elements will always show their default placeholder text. | **MEDIUM** |

**What `index.html` should look like (minimum viable fix):**
```html
<!-- Replace the broken script tag -->
<script type="module" src="js/main.js"></script>

<!-- Add an import map above it for Three.js -->
<script type="importmap">
{
  "imports": {
    "three": "https://cdn.jsdelivr.net/npm/three@0.165.0/build/three.module.js",
    "three/addons/": "https://cdn.jsdelivr.net/npm/three@0.165.0/examples/jsm/"
  }
}
</script>

<!-- Add missing DOM elements -->
<div id="status"></div>
<button id="resetBtn">↺ Reset</button>
```

---

### 3.2 `style.css`

| # | Issue | Severity |
|---|-------|----------|
| 7 | No styles for `#status` or `#resetBtn`. These elements are referenced in JS but have no CSS — they would appear as unstyled raw HTML if the DOM elements were added. | **LOW** |
| 8 | The file ends abruptly after the `#gesture-name` block with no closing brace issues, but there is trailing whitespace and no newline at EOF. Minor formatting issue. | **INFO** |

Everything else in `style.css` is correct and complete for the elements that exist in HTML.

---

### 3.3 `js/main.js`

```js
import { initScene, animate } from './scene.js';
import { setupUI } from './ui.js';
import { initMediaPipe } from './mediapipe.js';

initScene();
setupUI();
initMediaPipe();
animate();
```

**Status: Correct in isolation.** All imports point to files that exist. Call order is sensible (scene before mediapipe, animate last). This file has no bugs — it just cannot be reached because `index.html` loads `js/app.js` instead.

---

### 3.4 `js/scene.js`

| # | Issue | Severity |
|---|-------|----------|
| 9 | `import * as THREE from 'three'` and `import { OrbitControls } from 'three/addons/...'` are bare specifiers. Without an import map (see §3.1 fix), these will throw `TypeError: Failed to resolve module specifier "three"`. | **CRITICAL** (same root cause as #5) |
| 10 | `const _targetPos = new THREE.Vector3()` is declared and used only inside `resetCube()` to call `_targetPos.set(0,0,0)`. It is never read back. This is dead code — a leftover from a lerp/smooth-movement approach that was removed. | **LOW** |
| 11 | `cube.rotation.y += 0.02` runs unconditionally inside `updateCube()`, which is called every frame while a hand is detected. The cube auto-spins whenever your hand is visible, regardless of gesture. This may be intentional, but it is not documented and could be confusing. | **INFO** |

Everything else in `scene.js` is correct: scene setup, lighting, OrbitControls wiring, resize handler, export structure.

---

### 3.5 `js/mediapipe.js`

| # | Issue | Severity |
|---|-------|----------|
| 12 | References `document.getElementById('status')` — element does not exist in HTML (see #3). The `✅ Camera ready` and error messages will never display. | **HIGH** (same root cause as #3) |
| 13 | `HAND_CONNECTIONS`, `drawConnectors`, and `drawLandmarks` are used as globals. They are provided by the MediaPipe CDN scripts loaded in `index.html`. This works but is an implicit dependency — if the CDN scripts fail to load, these will throw `ReferenceError` with no helpful message. | **LOW** |

The webcam capture loop using `getUserMedia` + `requestAnimationFrame` + `hands.send({ image: video })` is well-structured and correct. The canvas resize-on-results pattern is correct. Error handling for camera permission denial exists.

---

### 3.6 `js/gesture.js`

| # | Issue | Severity |
|---|-------|----------|
| 14 | Only two gestures are detected: `PINCH` (pinch distance < 0.06) and `OPEN` (everything else). The `#gesture-emoji` and `#gesture-name` elements in HTML suggest a richer gesture vocabulary was intended — the standalone code pasted at the start of this conversation shows 9+ gestures (Fist, Open Hand, Thumbs Up, Pointing, Peace, Rock On, Call Me, Three, OK Sign). That logic was never integrated into this module. | **MEDIUM** |
| 15 | `updateStatus()` writes to `#status` — not to `#gesture-emoji` / `#gesture-name`. The visual gesture display on screen is therefore broken regardless of what gesture is detected. | **HIGH** |
| 16 | `gestureHoldStart` debounce logic is implemented for the PINCH gesture (300 ms hold required) but the debounced result is only used to change the status message text, not to trigger any 3D action. The pinch gesture currently has no effect on the cube beyond what the wrist position already does. | **LOW** |

---

### 3.7 `js/ui.js`

| # | Issue | Severity |
|---|-------|----------|
| 17 | `document.getElementById('resetBtn')` returns `null` (element not in HTML). The function returns early on line 4 (`if (!btn) return`), so no error is thrown — but the reset button simply never works. | **HIGH** (same root cause as #4) |
| 18 | References `#status` (same missing element issue as #3, #12, #15). | **HIGH** |

The logic inside the button handler is correct — `resetCube()` is imported and called properly, the timer-based text reset is fine.

---

## 4. Git Changelog

**No git history exists.** The directory at `e:\Hand-Gesture-3D-Control-System` has never had `git init` run on it. There are no commits, no branches, and no diff history to reconstruct.

If you want to start tracking changes:
```bash
cd "e:\Hand-Gesture-3D-Control-System"
git init
git add .
git commit -m "Initial project state"
```

---

## 5. Bugs Found — Master List

| # | File | Bug | Severity | Fix Required |
|---|------|-----|----------|--------------|
| 1 | index.html | Loads `js/app.js` which does not exist | CRITICAL | Change to `js/main.js` |
| 2 | index.html | Script tag missing `type="module"` | CRITICAL | Add `type="module"` attribute |
| 3 | index.html | Missing `#status` DOM element | CRITICAL | Add `<div id="status">` |
| 4 | index.html | Missing `#resetBtn` DOM element | HIGH | Add `<button id="resetBtn">` |
| 5 | index.html | No import map for Three.js bare specifiers | CRITICAL | Add `<script type="importmap">` |
| 6 | index.html | `#gesture-emoji`/`#gesture-name` never updated by JS | MEDIUM | Wire up in gesture.js |
| 7 | style.css | No styles for `#status` or `#resetBtn` | LOW | Add CSS rules |
| 8 | style.css | Trailing whitespace / no final newline | INFO | Cosmetic |
| 9 | scene.js | Bare import `'three'` fails without import map | CRITICAL | Resolved by fix #5 |
| 10 | scene.js | `_targetPos` declared but never read (dead code) | LOW | Remove the variable |
| 11 | scene.js | `cube.rotation.y += 0.02` always-on during hand tracking | INFO | Clarify/document intent |
| 12 | mediapipe.js | Writes to `#status` which is missing from HTML | HIGH | Resolved by fix #3 |
| 13 | mediapipe.js | Implicit globals `HAND_CONNECTIONS`, `drawConnectors`, `drawLandmarks` | LOW | Add existence check or comment |
| 14 | gesture.js | Only PINCH/OPEN detected; 9-gesture system not integrated | MEDIUM | Port logic from standalone code |
| 15 | gesture.js | Writes to `#status`, not `#gesture-emoji`/`#gesture-name` | HIGH | Update `updateStatus()` target |
| 16 | gesture.js | Pinch debounce computed but not used for any action | LOW | Wire up or remove |
| 17 | ui.js | `#resetBtn` missing from HTML; handler silently does nothing | HIGH | Resolved by fix #4 |
| 18 | ui.js | Writes to `#status` which is missing from HTML | HIGH | Resolved by fix #3 |

**Total bugs: 18** (4 CRITICAL · 6 HIGH · 2 MEDIUM · 4 LOW · 2 INFO)

---

## 6. Current Status

| Component | Status |
|-----------|--------|
| App loads in browser | ❌ Broken — wrong script filename + missing `type="module"` |
| Three.js scene renders | ❌ Broken — no import map for bare specifiers |
| Webcam starts | ❌ Blocked — JS never loads due to above |
| MediaPipe tracking | ❌ Blocked — same reason |
| Cube moves with hand | ❌ Blocked — same reason |
| Gesture detection | ❌ Blocked — same reason; also incomplete even if JS loaded |
| Gesture display (emoji/name) | ❌ Broken — JS writes to wrong element |
| Reset button | ❌ Broken — element missing from HTML |
| Status messages | ❌ Broken — element missing from HTML |
| Visual styling | ✅ Correct for elements that exist |
| MediaPipe webcam loop logic | ✅ Correct (would work once JS loads) |
| Cube / scene code | ✅ Correct (would work once import map added) |
| Module wiring in main.js | ✅ Correct |

---

## 7. Known Issues and Warnings

1. **No bundler / build step.** The project relies on native ES modules in the browser + a CDN import map for Three.js. This works fine for development but means you must serve from a local server (e.g. `npx serve .` or VS Code Live Server) — opening `index.html` directly via `file://` will block `getUserMedia` (camera requires a secure context) and may block module imports.

2. **No error boundary around MediaPipe CDN.** If the CDN is unreachable, `Hands` / `HAND_CONNECTIONS` / `drawConnectors` / `drawLandmarks` will be undefined and throw `ReferenceError` with no user-visible message.

3. **Z-axis depth is approximate.** MediaPipe's `landmark.z` is a relative depth estimate, not metric distance. The mapping `z = wrist.z * 4` in `gesture.js` will feel imprecise — the cube's depth movement will be noisy.

4. **Single hand only.** `maxNumHands: 1` is set. This is intentional but worth noting.

5. **`thumbUp` variable computed but unused.** In the standalone gesture code pasted at session start, `thumbUp = hand[4].x < hand[3].x` is computed but never used in any gesture condition. If that code is integrated, this variable should either be used or removed.

6. **Gesture `thumbUp` logic assumes right hand.** The check `hand[4].x < hand[3].x` (thumb tip left of thumb IP) is only correct for a right hand. A left hand would need `>`. MediaPipe does provide handedness data (`results.multiHandedness`) which is not currently used.

---

## 8. How to Run (After Fixes Are Applied)

### Prerequisites
- A modern browser (Chrome 89+, Edge 89+, Firefox 108+ with import maps)
- A webcam
- A local HTTP server (required — camera and ES modules do not work over `file://`)

### Step 1 — Fix `index.html`

Replace:
```html
<script src="js/app.js"></script>
```

With:
```html
<script type="importmap">
{
  "imports": {
    "three": "https://cdn.jsdelivr.net/npm/three@0.165.0/build/three.module.js",
    "three/addons/": "https://cdn.jsdelivr.net/npm/three@0.165.0/examples/jsm/"
  }
}
</script>
<script type="module" src="js/main.js"></script>
```

Also add inside `<body>` before the closing tag:
```html
<div id="status" class="hidden"></div>
<button id="resetBtn">↺ Reset</button>
```

### Step 2 — Start a local server

```bash
# Option A — Node (if installed)
npx serve "e:\Hand-Gesture-3D-Control-System"

# Option B — Python
python -m http.server 8080 --directory "e:\Hand-Gesture-3D-Control-System"

# Option C — VS Code Live Server extension (right-click index.html → Open with Live Server)
```

### Step 3 — Open in browser

```
http://localhost:8080
```

Allow camera access when prompted. You should see:
- A dark full-screen 3D scene with a cyan wireframe cube
- A webcam thumbnail in the bottom-right with hand skeleton overlay
- The cube moving as you move your wrist

---

*Report generated by static audit. No fabricated history. All findings are based on reading the actual file contents as they exist on disk.*
