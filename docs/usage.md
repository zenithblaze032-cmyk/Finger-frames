# Usage

## Prerequisites

- Python 3 (or any other static file server)
- A webcam
- Chrome or Edge (any browser with WebGL2 and `getUserMedia` support)

## Running

From the project root:

```powershell
py -m http.server 4321
```

Then open <http://localhost:4321> in your browser and allow camera access when prompted.

> **Why a server?** `main.js` is an ES module, and browsers refuse module imports over `file://`. Any static server works - `npx serve`, VS Code Live Server, etc.

## Using the app

1. Wait for the hint to say **"Show both hands · pinch on the left for previous, right for next"**.
2. Hold both hands in front of the camera with your **thumb and index finger** extended on each hand.
3. The rectangle between the four fingertips fills with the current effect. Move and spread your fingers - the region tracks and resizes live.
4. Change the effect with a pinch, a key, or the bottom carousel.
5. Lower your hands and the region fades out.

### Controls

| Control | Action |
| --- | --- |
| `G`, `]`, `→` | Next effect |
| `[`, `←` | Previous effect |
| `1`–`9`, `0` | Select effects 0–9 directly |
| Pinch with the hand on the left of the view | Previous effect |
| Pinch with the hand on the right of the view | Next effect |
| `S` / **Shot** | Download a PNG screenshot |
| `R` / **Rec** | Start/stop a WebM recording (red REC badge while active) |
| `F` / **Full** | Toggle fullscreen |
| `I` | Toggle the FPS overlay (refreshed every 500 ms) |
| `P` / **Settings** | Toggle the settings panel; `Esc` closes it |

Keys are ignored while a settings input has focus, so arrow keys can adjust a slider without switching effects.

### Screenshot and recording together

Press `R` to start recording, then press `S` at any point to save a still frame - recording keeps running. `R` again stops and downloads the WebM. Files are named `finger-frame-<timestamp>.png` and `finger-frame-<timestamp>.webm`.

Both capture the same composite: the mirrored camera frame with the overlay effects drawn on top.

### Settings panel

`P` or the **Settings** button opens five controls:

| Setting | Range / default | Effect |
| --- | --- | --- |
| Smoothing | `0.005`–`0.12`, default `0.04` | Corner-follow EMA rate (lower = smoother, higher = snappier) |
| Pinch sensitivity | `0.25`–`0.6`, default `0.4` | Pinch-on threshold; pinch-off is always threshold + `0.15` |
| Effect scale | `0.5`–`2`, default `1` | Pattern density/size in scale-aware effects |
| Transition (ms) | `0`–`1000`, default `300` | Crossfade duration between effects |
| Show FPS | off by default | Toggles the FPS readout (same as `I`) |

Values persist in `localStorage` under `finger-frame-settings` and are applied on the next load.

## Demo mode and URL params

Append query parameters to `http://localhost:4321/`:

| URL | Behavior |
| --- | --- |
| `/?demo` | Fixed quad for previewing effects without hands |
| `/?effect=anime` | Start on a named effect (case-insensitive id or display name) |
| `/?demo&effect=glitch` | Both combined |

Demo mode still needs the camera and hand-tracking model to load at startup - it only freezes the quad and skips gesture updates ([main.js:127](../main.js#L127), [main.js:242](../main.js#L242)).

## Troubleshooting

| Symptom | Cause / fix |
| --- | --- |
| "Camera unavailable" | Camera permission denied, another app is using it, or the page isn't on `localhost`/HTTPS |
| "Could not load hand tracking" | No internet access to the jsDelivr / Google model CDN, or a proxy blocking it |
| Black video, no rectangle | Camera is on but no hands detected - check lighting and that both hands with thumb + index are visible |
| Rectangle freezes/flickers | Hand tracking dropped both hands for over 400 ms - see [Hand Tracking](hand-tracking.md) |
| Pinch does nothing | Open a closed hand first: a curled fist is deliberately ignored |
| Recording doesn't start | Browser lacks `MediaRecorder` / `canvas.captureStream` - try Chrome or Edge |
| Console warning `Using NORM_RECT without IMAGE_DIMENSIONS ...` | Internal MediaPipe message; harmless |
| `favicon.ico` 404 | Not applicable - `index.html` ships an inline empty icon |

## Performance notes

- Detection only runs when a new video frame is presented (`requestVideoFrameCallback`, with a `currentTime` polling fallback), while drawing runs every animation frame ([main.js:185](../main.js#L185)).
- The hand model runs on the GPU when available, with an automatic CPU fallback.
- ImageData-heavy effects (Halftone, Sketch, Neon, Infrared, ASCII, Anime) work on downscaled buffers and are upscaled.
- Crossfade renders two effects only during the transition window; outside it there is a single draw.
- Camera capture is requested at 1280×720, and the canvas resizes if the video resolution changes ([main.js:198](../main.js#L198)).
