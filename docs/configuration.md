# Configuration

Every tunable lives at the top of `main.js` ([main.js:13-21](../main.js#L13)) plus a few fixed choices elsewhere. There is no config file - edit the constants and reload.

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
| `PINCH_ON` | `0.4` | `main.js:23` | Thumb-index distance (relative to palm) that counts as a pinch |
| `PINCH_OFF` | `0.55` | `main.js:24` | Distance at which a pinch is considered released (hysteresis) |
| `DOUBLE_TAP_MS` | `500` | `main.js:25` | Max time between two pinches to count as a double pinch |
| `EFFECTS` | `["Vaporwave", "X-Ray", "Pixel", "Thermal"]` | `main.js:26` | Effect cycle order |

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
- **Double pinch feels too strict** → raise `DOUBLE_TAP_MS` or lower `PINCH_ON`.

## URLs and modes

| URL | Behavior |
| --- | --- |
| `http://localhost:4321/` | Normal mode - hand tracking drives the quad |
| `http://localhost:4321/?demo` | Demo mode - fixed quad at startup, tracking updates disabled |
