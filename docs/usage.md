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

1. Wait for the hint to say **"Show both hands · thumb + index of each"**.
2. Hold both hands in front of the camera with your **thumb and index finger** extended on each hand.
3. The rectangle between the four fingertips fills with the current effect. Move and spread your fingers - the region tracks and resizes live.
4. Change the effect with the keyboard or a gesture:

| Control | Action |
| --- | --- |
| `G` | Next effect |
| Pinch with the hand on the left of the view | Previous effect |
| Pinch with the hand on the right of the view | Next effect |
| Spread both open hands apart / bring them together | Zoom the pattern in / out |
| Clap both hands | Reset effect, zoom and phase |

5. Lower your hands and the region fades out.

## Demo mode

Add `?demo` to the URL:

```
http://localhost:4321/?demo
```

This draws a fixed quad at 30 seconds of startup - useful for previewing effects without hands - and **disables hand tracking updates** ([main.js:79-86](../main.js#L79), [main.js:112](../main.js#L112)).

## Troubleshooting

| Symptom | Cause / fix |
| --- | --- |
| "Camera unavailable" | Camera permission denied, another app is using it, or the page isn't on `localhost`/HTTPS |
| "Could not load hand tracking" | No internet access to the jsDelivr / Google model CDN, or a corporate proxy blocking it |
| Black video, no rectangle | Camera is on but no hands detected - check lighting and that both hands with thumb + index are visible |
| Rectangle freezes/flickers | Hand tracking dropped both hands for over 400 ms - see [Hand Tracking](hand-tracking.md) |
| Console warning `Using NORM_RECT without IMAGE_DIMENSIONS ...` | Internal MediaPipe message; harmless |
| `favicon.ico` 404 | Not applicable - `index.html` ships an inline empty icon ([index.html:7](../index.html#L7)) |

## Performance notes

- Detection only runs when a new video frame arrives (`video.currentTime` changed), while drawing runs every animation frame ([main.js:99-109](../main.js#L99)).
- The hand model runs on the GPU when available, with an automatic CPU fallback.
- Camera capture is requested at 1280×720 ([main.js:62-65](../main.js#L62)).
