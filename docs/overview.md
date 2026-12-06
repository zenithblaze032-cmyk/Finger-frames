# Overview

Finger Frame is a browser app that uses your webcam and real-time hand tracking to create an augmented-reality "window". You point four fingertips at the camera - your **thumb tip** and **index tip** of each hand - and the four points become the corners of a quadrilateral. Inside that region the camera image is styled with a live video effect; outside it stays untouched.

## Features

- Real-time hand tracking in the browser (MediaPipe HandLandmarker, up to 2 hands)
- Quad region defined by 4 fingertips, drawn with a neon border and fingertip dots
- Four blended video effects cycled with `G`: **Vaporwave**, **X-Ray**, **Pixel**, **Thermal**
- Mirror toggle with `M`
- Smooth, jitter-free tracking with a grace period so brief detection dropouts don't freeze the region
- Fade-in/fade-out of the region when hands appear or leave
- `?demo` mode: a fixed quad for testing the effects without hands
- No build step, no framework, no local dependencies

## Tech stack

| Piece | Choice |
| --- | --- |
| Language | Plain JavaScript (ES modules), HTML, CSS |
| Hand tracking | [MediaPipe Tasks Vision](https://ai.google.dev/edge/mediapipe/solutions/vision/hand_landmarker) `@mediapipe/tasks-vision@1.3.0` (loaded from jsDelivr CDN) |
| Rendering | Canvas 2D (`clip`, `filter`, blend modes, gradients) |
| Camera | `navigator.mediaDevices.getUserMedia` |
| Server | Any static file server (e.g. `py -m http.server`) |

## Project layout

```
.
├── index.html     Markup: stage, video, canvas overlay, hint, HUD
├── style.css      Fullscreen dark layout and neon styling
├── main.js        Tracking, geometry, and rendering (the whole app)
└── docs/          This documentation
```

There is no package manager, bundler, or test framework - the three source files are the entire app.

## Browser requirements

- A modern Chromium-based browser (Chrome / Edge) with WebGL2 for GPU hand tracking
- A webcam
- Internet access on first load (MediaPipe wasm + the hand model come from CDNs)
- The page must be served from `localhost` or HTTPS - browsers only grant camera access in a secure context

If the GPU delegate fails, the app automatically retries with the CPU delegate ([main.js:50](../main.js#L50)).
