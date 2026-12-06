# Architecture

## High-level view

Finger Frame is a single-page app with five layers:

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
    subgraph Gestures
        G[Pinch detector - gestures.js]
        CYCLE[cycleEffect]
    end
    subgraph Rendering
        CLIP[Clip to quad]
        FX[Effect registry - effects.js]
        CROSS[fxA / fxB crossfade]
        BORDER[Neon border + dots]
    end

    CAM --> MP --> TIPS --> MATCH --> SMOOTH --> SORT
    TIPS --> G --> CYCLE --> FX
    SORT --> CLIP --> FX
    FX --> CROSS --> BORDER
    CAM --> FX
```

## Files

| File | Responsibility |
| --- | --- |
| `index.html` | Stage, video, overlay canvas, hint, HUD, carousel, tool buttons, REC badge, settings panel |
| `style.css` | Dark fullscreen layout, mirrored video class, neon border, HUD/carousel/panel styling |
| `main.js` | Model loading, camera, frame loop, geometry, gesture events, effect orchestration, capture, keys, settings |
| `effects.js` | `EFFECTS` registry, shared drawing helpers, buffer manager, the 12 `draw` functions |
| `gestures.js` | Pure gesture detector: per-hand pinch hysteresis, fist filtering, side → direction |
| `test/gestures.test.mjs` | Node simulation harness for the detector (6 checks) |

## Runtime flow

1. **Bootstrap** ([main.js:668](../main.js#L668)) - build the carousel, apply `?effect=`, update the HUD, then `init()`.
2. **Init** ([main.js:127](../main.js#L127))
   - Load settings from `localStorage` and apply them (scale, pinch thresholds, FPS visibility).
   - Load the MediaPipe wasm fileset and model (GPU delegate, CPU fallback).
   - Open the webcam at 1280×720 ideal, start playback, listen for video `resize`.
   - Size the overlay canvas and fit the stage to the viewport.
   - `?demo` seeds a fixed quad and sets `demo = true`.
3. **Frame loop** ([main.js:217](../main.js#L217)) - `requestAnimationFrame`:
   - Count frames for the 500 ms FPS readout.
   - If `requestVideoFrameCallback` is unavailable, detect on a new `video.currentTime` here.
   - Draw the overlay every animation frame; while recording, composite a frame into the recorder canvas.
4. **Video-frame detection** ([main.js:185](../main.js#L185)): where supported, `requestVideoFrameCallback` drives `detectForVideo` / `updatePoints` once per presented camera frame, re-registering itself each time.
 5. **Tracking update** ([main.js:242](../main.js#L242)): fingertips → corner slots → smoothed quad (details in [Hand Tracking](hand-tracking.md)). Gesture events from `gestures.update` are applied in the same step.
 6. **Draw** ([main.js:355](../main.js#L355)): fade the quad, build/clip `Path2D`, render the active effect or crossfade, then stroke the border and fingertip dots.
 7. **Effect selection** ([main.js:469](../main.js#L469)): pinch/key/carousel calls `selectEffect`, which starts a transition, switches index, clears managed buffers, and refreshes the HUD.

## Capture paths

Both screenshot and recording draw the same composite into one offscreen canvas via `compositeFrame()` ([main.js:500](../main.js#L500)): mirrored video first, then the overlay canvas on top.

- **Screenshot** ([main.js:518](../main.js#L518)): `toDataURL("image/png")` → `finger-frame-<timestamp>.png`.
- **Recording** ([main.js:526](../main.js#L526)): `captureStream(30)` → `MediaRecorder` (VP9 → VP8 → WebM) → `finger-frame-<timestamp>.webm` on stop, with a red REC badge while active.

They are independent, so `S` works during a recording.

## Settings flow

`SETTINGS_DEFAULTS` → `loadSettings()` → `applySettings()` → runtime targets:

- `params.scale` → every effect's `env.scale`
- `transitionMs` → `drawTransition`
- `smoothing` → EMA in `updatePoints`
- `pinch` → `gestures.configure({ pinchOn, pinchOff })`
- `showFps` → FPS element visibility

Slider input calls `commitSettings()` → `saveSettings()` + `applySettings()`. See [Configuration](configuration.md).

## Coordinate systems

- Hand landmarks arrive normalized (`x`, `y` in 0..1) relative to the video frame.
- They are converted to canvas pixels immediately ([main.js:303](../main.js#L303)).
- Mirroring (always on) is applied in three places that must agree:
  - the `<video>` is flipped with CSS `transform: scaleX(-1)` ([style.css:44](../style.css#L44))
  - tracked points use `1 - lm.x` ([main.js:303](../main.js#L303))
  - effects flip the video when drawing via `drawVideo` ([effects.js:38](../effects.js#L38))

## Design decisions

- **Web instead of OpenCV**: the same MediaPipe hand model, with Canvas 2D providing gradients, blend modes, and glowing strokes for free and no install.
- **No framework/build step**: plain ES modules split only where responsibilities differ (effects, gestures, app).
- **Effect registry instead of a switch**: adding an effect is one object in `EFFECTS`; selection, carousel, URL params, and keys all use the array index.
- **Managed buffers**: `getBuffer(key, w, h)` reuses scratch canvases, and `resetBuffers()` on effect change prevents ghosting.
- **Slots instead of re-sorting every frame**: matching each fingertip to its previous corner keeps the quad stable when hands cross.
- **Grace period instead of instant reset**: corners survive up to 400 ms of missed detections.
- **Crossfade only during transitions**: two effect draws for 300 ms; one draw otherwise.
- **Pure gesture module**: `gestures.js` has no DOM dependencies, so the Node harness can verify detecting rules without a browser.
- **Desktop only**: mobile camera switching and touch fallbacks are intentionally absent.
