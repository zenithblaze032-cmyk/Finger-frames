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
| `G`, `]`, `→` | Next effect |
| `[`, `←` | Previous effect |
| `1`–`9`, `0` | Select effect 0–9 directly |
| Pinch on the left side of the view | Previous effect |
| Pinch on the right side of the view | Next effect |
| `S` / **Shot** | Save a PNG screenshot (works while recording) |
| `R` / **Rec** | Start or stop WebM recording |
| `F` / **Full** | Toggle fullscreen |
| `I` | Toggle the FPS overlay |
| `P` / **Settings** | Open the settings panel |

The bottom carousel shows the active effect name and one clickable dot per effect.

## Effects

12 effects, in selection order: Vaporwave, X-Ray, Pixel, Thermal, Glitch, Halftone, Sketch, Neon, Kaleidoscope, Infrared, ASCII, Anime.

Add `?demo` to preview effects on a fixed region without using your hands, and `?effect=<id-or-name>` to pick the starting effect (e.g. `?demo&effect=anime`).

## Requirements

- A webcam and a modern Chromium-based browser (WebGL2)
- Internet access on first load (MediaPipe wasm and the hand model are fetched from CDNs)
- Any static file server - `main.js` is an ES module and won't load over `file://`
- Desktop only - mobile support is out of scope

## Testing

```powershell
npm test
```

Runs the Node gesture simulation harness (`test/gestures.test.mjs`).

## Documentation

Full documentation lives in [docs/](docs/README.md):

- [Overview](docs/overview.md) - features, tech stack, project layout
- [Usage](docs/usage.md) - running, controls, demo mode, screenshot/recording, troubleshooting
- [Architecture](docs/architecture.md) - modules and how a frame flows through the app
- [Hand Tracking](docs/hand-tracking.md) - tracking, smoothing, corner matching, pinch gesture
- [Effects](docs/effects.md) - registry, rendering pipeline, and effect recipes
- [Configuration](docs/configuration.md) - constants and the persisted settings panel
