# Overview

Finger Frame is a browser app that uses your webcam and real-time hand tracking to create an augmented-reality "window". You point four fingertips at the camera - your **thumb tip** and **index tip** of each hand - and the four points become the corners of a quadrilateral. Inside that region the camera image is styled with a live video effect; outside it stays untouched.

## Features

- Real-time hand tracking in the browser (MediaPipe HandLandmarker, up to 2 hands)
- Quad region defined by 4 fingertips, drawn with a neon border and fingertip dots
- **12 effects**, cycled by pinch, keys, or the clickable carousel: Vaporwave, X-Ray, Pixel, Thermal, Glitch, Halftone, Sketch, Neon, Kaleidoscope, Infrared, ASCII, Anime
- Directional pinch: left side of the mirrored view goes back, right side goes forward
- 300 ms crossfade between effects (duration is adjustable)
- Screenshots (`S`) and WebM screen recording (`R`) that can run at the same time
- Fullscreen (`F`), FPS overlay (`I`), and a settings panel (`P`) persisted to `localStorage`
- `?demo` and `?effect=<id-or-name>` URL modes for hands-free preview
- Smooth tracking with a grace period so brief detection dropouts don't freeze the region
- No build step, no framework, no local dependencies

Mobile support is explicitly out of scope.

## Tech stack

| Piece | Choice |
| --- | --- |
| Language | Plain JavaScript (ES modules), HTML, CSS |
| Hand tracking | [MediaPipe Tasks Vision](https://ai.google.dev/edge/mediapipe/solutions/vision/hand_landmarker) `@mediapipe/tasks-vision@1.3.0` (loaded from jsDelivr CDN) |
| Rendering | Canvas 2D (`clip`, `filter`, blend modes, gradients, ImageData) |
| Camera | `navigator.mediaDevices.getUserMedia` |
| Capture | `canvas.toDataURL` for PNG, `MediaRecorder` + `captureStream(30)` for WebM |
| Test harness | Node (`npm test`) gesture simulation |
| Server | Any static file server (e.g. `py -m http.server`) |

## Project layout

```
.
├── index.html          Markup: stage, video, overlay, HUD, carousel, tools, settings panel
├── style.css           Dark fullscreen layout, neon border HUD, settings panel styling
├── main.js             Tracking, gestures, effects orchestration, capture, UI, settings
├── effects.js          Effect registry, shared helpers, buffer manager, 12 draw functions
├── gestures.js         Pure gesture detector with per-hand pinch hysteresis
├── test/
│   └── gestures.test.mjs   Node simulation harness (6 checks)
├── docs/               This documentation
└── implementationV2.md Feature plan and milestone checklist
```

There is no package manager, bundler, or UI framework - the source is plain ES modules.

## Browser requirements

- A modern Chromium-based browser (Chrome / Edge) with WebGL2 for GPU hand tracking
- A webcam
- Internet access on first load (MediaPipe wasm + the hand model come from CDNs)
- The page must be served from `localhost` or HTTPS - browsers only grant camera access in a secure context

If the GPU delegate fails, the app automatically retries with the CPU delegate ([main.js:127](../main.js#L127)).
