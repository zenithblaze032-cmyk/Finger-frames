# Architecture

## High-level view

Finger Frame is a single-page app with three layers:

```mermaid
flowchart LR
    subgraph Input
        CAM[Webcam video]
    end
    subgraph Tracking
        MP[MediaPipe HandLandmarker]
        TIPS[4 fingertip points]
    end
    subgraph Geometry
        MATCH[Slot matching]
        SMOOTH[EMA smoothing]
        SORT[Clockwise ordering]
    end
    subgraph Rendering
        CLIP[Clip to quad]
        FX[Effect: video filter + blend]
        BORDER[Neon border + dots]
    end

    CAM --> MP --> TIPS --> MATCH --> SMOOTH --> SORT
    SORT --> CLIP --> FX --> BORDER
    CAM --> FX
```

## Files

| File | Responsibility |
| --- | --- |
| `index.html` | The stage: `<video id="cam">`, `<canvas id="overlay">`, hint pill, HUD ([index.html:11-16](../index.html#L11)) |
| `style.css` | Layout and look: fullscreen dark stage locked to the camera aspect ratio, mirrored video class, hint/HUD styling ([style.css:20-46](../style.css#L20)) |
| `main.js` | Everything else: model loading, camera, tracking loop, geometry, and canvas rendering |

## Runtime flow

1. **Init** ([main.js:42-90](../main.js#L42))
   - Load the MediaPipe wasm fileset and hand model (GPU delegate, CPU fallback).
   - Open the webcam at 1280×720 ideal and start playback.
   - Size the overlay canvas to the video resolution and fit the stage to the viewport.
   - Optional `?demo` seeds a fixed quad.
2. **Frame loop** ([main.js:99-109](../main.js#L99)) - `requestAnimationFrame`:
   - If the video has a new frame, run `detectForVideo` and update the tracked corners.
   - Draw the overlay every animation frame regardless.
3. **Tracking update** ([main.js:111-154](../main.js#L111)): fingertips → corner slots → smoothed quad (details in [Hand Tracking](hand-tracking.md)).
4. **Draw** ([main.js:195-236](../main.js#L195)):
   - Fade the quad in/out (`quadAlpha` eases toward `targetAlpha`).
   - Build a `Path2D` from the corners and `ctx.clip()` to it.
   - Render the active effect inside the clip.
   - Stroke the border with a glow and dot each fingertip.

## Coordinate systems

- Hand landmarks arrive normalized (`x`, `y` in 0..1) relative to the video frame.
- They are converted to canvas pixels immediately ([main.js:122-123](../main.js#L122)).
- Mirroring (always on) is applied in three places that must agree:
  - the `<video>` is flipped with CSS `transform: scaleX(-1)` ([style.css:44-46](../style.css#L44))
  - tracked points use `1 - lm.x` ([main.js:122](../main.js#L122))
  - the effect renderer also flips the video when drawing to canvas ([main.js:348-354](../main.js#L348))

## Design decisions

- **Web instead of OpenCV**: both use the same MediaPipe hand model, but Canvas 2D on the GPU gives smooth gradients, blend modes and glowing strokes for free, and the app needs no install.
- **No framework/build step**: the whole app is ~370 lines of one module - a bundler would add nothing.
- **Slots instead of re-sorting every frame**: matching each new fingertip to its previous corner keeps the quad stable when hands cross ([main.js:156-185](../main.js#L156)).
- **Grace period instead of instant reset**: a single missed detection frame used to freeze the region; now corners survive up to 400 ms of loss ([main.js:146-153](../main.js#L146)).
- **Effect = video + filter + blend layer**: keeping the camera image visible (rather than covering it) is what makes it feel like a Snapchat filter ([main.js:238-346](../main.js#L238)).
