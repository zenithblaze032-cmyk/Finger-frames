# Hand Tracking

Tracking lives in `main.js`; the gesture detector is isolated in `gestures.js` and verified by `test/gestures.test.mjs`. This document explains how four fingertips become a stable quadrilateral and how a pinch changes the effect.

## MediaPipe setup

```js
const WASM_PATH = "https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@1.3.0/wasm";
const MODEL_URL  = "https://storage.googleapis.com/mediapipe-models/hand_landmarker/hand_landmarker/float16/1/hand_landmarker.task";
```

- Version-pinned `@mediapipe/tasks-vision@1.3.0` is imported as an ES module from jsDelivr ([main.js:1-4](../main.js#L1)).
- The landmarker is created in `VIDEO` mode with `numHands: 2`; GPU is tried first, then CPU ([main.js:127](../main.js#L127)).
- Detection runs once per presented camera frame via `requestVideoFrameCallback` when available ([main.js:185](../main.js#L185)); browsers without it fall back to polling `video.currentTime` in the animation loop ([main.js:217](../main.js#L217)).
- Demo mode skips `updatePoints`, so gestures never fire ([main.js:242](../main.js#L242)).

Each hand has 21 landmarks; only the thumb tip (`4`) and index tip (`8`) become corners ([main.js:36-38](../main.js#L36)). Two hands × two tips = **4 points**.

## From landmarks to corners

```mermaid
flowchart TD
    A[Landmarks of up to 2 hands] --> B[Take thumb + index tips]
    B --> C[Convert to canvas pixels, apply mirror]
    C --> D{4 points?}
    D -- no --> E[Grace period 400 ms]
    E --> F[Fade out and reset]
    D -- yes --> G[Match points to previous slots]
    G --> H[Smooth each slot - EMA]
    H --> I[Store lastQuad]
```

### 1. Extraction and mirroring

The view is always mirrored (selfie view) - there is no toggle. Tips are converted from normalized coordinates to canvas pixels, flipping `x` ([main.js:303](../main.js#L303)):

```js
x: (mirrored ? 1 - lm.x : lm.x) * canvas.width,
y: lm.y * canvas.height,
```

### 2. Slot matching ([main.js:316](../main.js#L316))

Four persistent slots keep corner identity stable:

1. Each filled slot takes its nearest unused new point.
2. Leftover points fill empty slots, ordered clockwise around their centroid.

This prevents the quad from swapping corners and snapping through itself when hands cross.

### 3. Smoothing ([main.js:272](../main.js#L272))

Each slot eases toward its matched point with frame-rate-independent exponential smoothing:

```js
const alpha = 1 - Math.pow(1 - Number(settings.smoothing), dt);
s.x += (p.x - s.x) * alpha;
```

`dt` is clamped to 100 ms. The rate is adjustable with the Smoothing slider in [Configuration](configuration.md).

### 4. Clockwise ordering for drawing ([main.js:347](../main.js#L347))

Corners are sorted by `atan2` angle around their centroid before drawing, guaranteeing a simple, non-self-intersecting polygon.

### 5. Resolution changes ([main.js:198](../main.js#L198))

`syncCanvasSize` listens for the video's `resize` event and reassigns canvas dimensions when the stream resolution changes, clearing stale slots so the quad does not jump.

## Losing the hands

- The first frame without 4 points starts `lostSince`.
- For `LOST_GRACE_MS = 400` ms the last quad keeps being drawn.
- After the grace period, slots clear, `targetAlpha = 0`, and the hint returns.
- When 4 points return, matching resumes against the old slots.

## Directional pinch

The pinch is the **only** gesture, and it only switches effects ([gestures.js:22](../gestures.js#L22)):

- Thumb-index distance is divided by palm size (wrist → middle-finger MCP), so the ratio is independent of hand size and camera distance. Metric world landmarks are used when available.
- Pinch starts when the ratio drops below `pinchOn` (`0.4` by default) and releases above `pinchOff` (`pinchOn + 0.15`). Hysteresis prevents retriggering from jitter.
- The side is taken from palm `x` **at pinch onset**, in mirrored canvas coordinates. Left half → `cycleEffect(-1)` (previous); right half → `cycleEffect(1)` (next).
- Only one cycle event is emitted per update even if both hands pinch at once ([gestures.js:74](../gestures.js#L74)).
- State is tracked per handedness label (`Left` / `Right`) from MediaPipe.
- A curled fist (≥3 of 4 fingers curled at `fistCurlRatio = 1.1`) is ignored entirely and clears any pinch state; it does **not** freeze anything.

Pinch thresholds are changed live by the settings panel through `gestures.configure()` ([gestures.js:87](../gestures.js#L87)). Double-pinch, pinch-hold tuning, two-hand zoom, clap/reset, and fist freeze were all removed.

## Mirroring

Mirroring is always on: the `<video>` is flipped with CSS, tracked points use `1 - lm.x`, and the effect renderer flips the video when drawing. All three stay in sync - see [Architecture: Coordinate systems](architecture.md#coordinate-systems).
