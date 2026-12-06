# Configuration

Tracking tunables live at the top of `main.js` ([main.js:16-24](../main.js#L16)); gesture tunables live in `GESTURE_DEFAULTS` at the top of `gestures.js` ([gestures.js:1-14](../gestures.js#L1)). There is no config file - edit the constants and reload.

## Constants

| Constant | Value | Defined at | Purpose |
| --- | --- | --- | --- |
| `WASM_PATH` | jsDelivr `.../tasks-vision@1.3.0/wasm` | `main.js:13` | MediaPipe wasm fileset location |
| `MODEL_URL` | Google model storage `hand_landmarker.task` | `main.js:14-15` | Hand landmarker model (float16) |
| `THUMB_TIP` | `4` | `main.js:16` | MediaPipe thumb-tip landmark index |
| `INDEX_TIP` | `8` | `main.js:17` | MediaPipe index-tip landmark index |
| `TIP_INDICES` | `[4, 8]` | `main.js:18` | Landmarks used as corners |
| `SMOOTHING_PER_MS` | `0.04` | `main.js:20` | EMA smoothing rate per millisecond (higher = snappier, lower = smoother) |
| `LOST_GRACE_MS` | `400` | `main.js:21` | How long the quad survives after losing the hands |
| `pinchOn` / `pinchOff` | `0.4` / `0.55` | `gestures.js:2-3` | Pinch hysteresis thresholds (thumb-index distance relative to palm) |
| `spreadEase`, `spreadMinStep` | `0.35`, `0.005` | `gestures.js:4-5` | Spread smoothing and per-frame deadzone |
| `spreadMin` / `spreadMax` | `0.25` / `4` | `gestures.js:6-7` | Zoom limits |
| `clapNear` / `clapFar` | `0.22` / `0.3` | `gestures.js:8-9` | Clap distance thresholds as a fraction of canvas width |
| `clapWindowMs`, `clapCooldownMs` | `400`, `1200` | `gestures.js:10-11` | Clap timing and cooldown |
| `clapSpeed`, `clapSampleMs` | `0.5`, `350` | `gestures.js:12-13` | Minimum approach speed (px/ms) and max sample age for a clap |

## Other fixed settings

| Setting | Value | Where |
| --- | --- | --- |
| Hands tracked | `numHands: 2` | `main.js:48` |
| Running mode | `VIDEO` | `main.js:47` |
| Delegate | `GPU`, falls back to `CPU` | `main.js:46`, `main.js:50-55` |
| Camera request | `1280×720` ideal, no audio | `main.js:62-65` |
| Pixel size for Pixel effect | `px = 10` | `main.js:281` |
| Quad fade rate | `0.12` per frame | `main.js:197` |
| Fade of hint | `1 - quadAlpha * 1.6` | `main.js:203` |
| Effect default | `0` (Vaporwave) | `main.js:36` |

## Tuning recipes

- **Region lags your fingers** → raise `SMOOTHING_PER_MS` (e.g. `0.08`).
- **Region jitters** → lower it (e.g. `0.02`).
- **Region disappears too eagerly** → raise `LOST_GRACE_MS`.
- **Want a different default effect** → change `effect = 0` at [main.js:36](../main.js#L36) and the HUD label in [index.html:15](../index.html#L15).
- **Pinch misses** → raise `pinchOn` or lower `pinchOff`.
- **Zoom feels laggy** → raise `spreadEase`; **zooms from jitter** → raise `spreadMinStep`.
- **Clap triggers too easily** → raise `clapSpeed` or lower `clapNear`; **clap misses** → lower `clapSpeed`.

## URLs and modes

| URL | Behavior |
| --- | --- |
| `http://localhost:4321/` | Normal mode - hand tracking drives the quad |
| `http://localhost:4321/?demo` | Demo mode - fixed quad at startup, tracking updates disabled |
