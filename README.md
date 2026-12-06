# Finger Frame

Point four fingertips - the thumb and index finger of each hand - to frame a rectangle, and the area inside it gets a Snapchat-style live video effect. Everything outside the frame stays untouched.

Built with plain JavaScript, [MediaPipe HandLandmarker](https://ai.google.dev/edge/mediapipe/solutions/vision/hand_landmarker), and Canvas 2D. No framework, no build step.

## Quick start

```powershell
py -m http.server 4321
```

Open <http://localhost:4321> (Chrome or Edge), allow camera access, and show both hands with thumbs and index fingers extended.

## Controls

| Control | Action |
| --- | --- |
| `G` | Next effect |
| Pinch on the left side of the view | Previous effect |
| Pinch on the right side of the view | Next effect |
| Spread both open hands apart / together | Zoom the effect pattern in / out |
| Clap both hands | Reset to the first effect and zoom `1` |

Add `?demo` to the URL to preview effects on a fixed region without using your hands.

## Requirements

- A webcam and a modern Chromium-based browser (WebGL2)
- Internet access on first load (MediaPipe wasm and the hand model are fetched from CDNs)
- Any static file server - `main.js` is an ES module and won't load over `file://`

## Documentation

Full documentation lives in [docs/](docs/README.md):

- [Overview](docs/overview.md) - features, tech stack, project layout
- [Usage](docs/usage.md) - running, controls, troubleshooting
- [Architecture](docs/architecture.md) - how a frame flows through the app
- [Hand Tracking](docs/hand-tracking.md) - tracking, smoothing, corner matching
- [Effects](docs/effects.md) - rendering pipeline and effect recipes
- [Configuration](docs/configuration.md) - every tunable constant
