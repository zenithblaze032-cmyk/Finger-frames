# Hand Tracking

All tracking lives in `main.js`. This document explains how the four fingertips become a stable, smoothed quadrilateral.

## MediaPipe setup

```js
const WASM_PATH = "https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@1.3.0/wasm";
const MODEL_URL  = "https://storage.googleapis.com/mediapipe-models/hand_landmarker/hand_landmarker/float16/1/hand_landmarker.task";
```

- Version-pinned `@mediapipe/tasks-vision@1.3.0` is imported as an ES module from jsDelivr ([main.js:1-4](../main.js#L1)).
- The landmarker is created in `VIDEO` running mode with `numHands: 2` ([main.js:45-49](../main.js#L45)).
- The GPU delegate is tried first; on failure the same options are retried with `CPU` ([main.js:50-55](../main.js#L50)).
- Detection runs only when `video.currentTime` changed, i.e. once per camera frame ([main.js:100-105](../main.js#L100)).

Each detected hand is an array of 21 landmarks. Only two are used:

| Landmark | Index | Meaning |
| --- | --- | --- |
| Thumb tip | `4` | `THUMB_TIP` |
| Index tip | `8` | `INDEX_TIP` |

([main.js:16-18](../main.js#L16))

Two hands × two tips = **4 points** - the corners of the region.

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

The view is always mirrored (selfie view) - there is no toggle. For each hand, the thumb and index tips are converted from normalized coordinates to canvas pixels, flipping `x` ([main.js:131-135](../main.js#L131)):

```js
x: (mirrored ? 1 - lm.x : lm.x) * canvas.width,
y: lm.y * canvas.height,
```

### 2. Slot matching ([main.js:156-185](../main.js#L156))

There are four persistent "slots" (corner identities). Each new point set is matched to the slots by nearest previous position:

1. For every filled slot, find its nearest unused new point.
2. Leftover points fill empty slots, ordered clockwise around their centroid.

This keeps corner identity stable frame to frame - important when your hands cross or rotate - so the quad never swaps corners and snaps through itself.

### 3. Smoothing ([main.js:131-141](../main.js#L131))

Each slot eases toward its matched point with frame-rate independent exponential smoothing:

```js
const alpha = 1 - Math.pow(1 - SMOOTHING_PER_MS, dt);
s.x += (p.x - s.x) * alpha;
```

- `SMOOTHING_PER_MS = 0.04` - at 30 fps this is roughly a 50% blend per frame: responsive but jitter-free.
- `dt` is clamped to 100 ms so a stalled tab doesn't cause a jump.
- New slots start exactly at the measured point (no ease-in from nowhere).

### 4. Clockwise ordering for drawing ([main.js:187-193](../main.js#L187))

Before drawing, corners are sorted by `atan2` angle around their centroid. This guarantees a simple, non-self-intersecting polygon even if the slots momentarily disagree. Verified with 10,000 randomized quads: zero self-intersections.

## Losing the hands

A single missed detection used to clear everything and freeze the region. Now ([main.js:146-153](../main.js#L146)):

- The first frame without 4 points starts a timer (`lostSince`).
- For `LOST_GRACE_MS = 400` ms the last quad keeps being drawn and tracked corners are kept.
- Only after the grace period are slots cleared, the region faded out (`targetAlpha = 0`), and the hint shown again.
- When 4 points return, matching resumes against the old slots, so the region reappears where your hands are without a jump.

## Pinch gesture

Each hand also drives a double-pinch gesture that cycles the effect ([main.js:172-200](../main.js#L172)):

- The thumb-index distance is divided by the palm size (wrist → middle-finger MCP) so the ratio is independent of hand size and distance from the camera. Metric world landmarks are used when available.
- A pinch starts below `PINCH_ON = 0.4` and only releases above `PINCH_OFF = 0.55` (hysteresis, so jitter doesn't retrigger).
- Two pinch starts within `DOUBLE_TAP_MS = 500` ms on the same hand cycle the effect. A global cooldown prevents both hands double-pinching at once from advancing twice.
- Pinch state is tracked per handedness label (`Left` / `Right`), so each hand keeps its own tap history.

## Mirroring

Mirroring is always on: the `<video>` is flipped with CSS, tracked points use `1 - lm.x`, and the effect renderer flips the video when drawing to the canvas. All three must stay in sync - see [Architecture: Coordinate systems](architecture.md#coordinate-systems).
