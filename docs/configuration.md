# Configuration

Tracking constants live at the top of `main.js` ([main.js:33-48](../main.js#L33)); gesture defaults live in `GESTURE_DEFAULTS` in [gestures.js:1-5](../gestures.js#L1). Runtime tunables are edited in the settings panel and persisted in `localStorage` under `finger-frame-settings` ([main.js:41](../main.js#L41)).

## Fixed constants

| Constant | Value | Defined at | Purpose |
| --- | --- | --- | --- |
| `WASM_PATH` | jsDelivr `.../tasks-vision@1.3.0/wasm` | [main.js:33](../main.js#L33) | MediaPipe wasm fileset location |
| `MODEL_URL` | Google model storage `hand_landmarker.task` | [main.js:34](../main.js#L34) | Hand landmarker model (float16) |
| `THUMB_TIP` | `4` | [main.js:36](../main.js#L36) | MediaPipe thumb-tip landmark index |
| `INDEX_TIP` | `8` | [main.js:37](../main.js#L37) | MediaPipe index-tip landmark index |
| `TIP_INDICES` | `[4, 8]` | [main.js:38](../main.js#L38) | Landmarks used as corners |
| `LOST_GRACE_MS` | `400` | [main.js:39](../main.js#L39) | How long the quad survives after losing the hands |
| `PINCH_OFF_GAP` | `0.15` | [main.js:40](../main.js#L40) | Added to the pinch-on setting to get the release threshold |
| `SETTINGS_KEY` | `"finger-frame-settings"` | [main.js:41](../main.js#L41) | `localStorage` key for persisted settings |

## Gesture defaults (`GESTURE_DEFAULTS`)

| Key | Default | Purpose |
| --- | --- | --- |
| `pinchOn` | `0.4` | Pinch onset: thumb-index distance ÷ palm size |
| `pinchOff` | `0.55` | Pinch release (hysteresis) |
| `fistCurlRatio` | `1.1` | Curl ratio used to ignore closed hands |

These are initial values only. The settings panel overrides `pinchOn`/`pinchOff` at runtime through `gestures.configure()` ([main.js:111](../main.js#L111), [gestures.js:87](../gestures.js#L87)). `fistCurlRatio` is not exposed in the UI.

## Persisted settings

Defaults are defined in `SETTINGS_DEFAULTS` ([main.js:42-48](../main.js#L42)); the panel reads and writes them via `loadSettings()` / `commitSettings()` ([main.js:84](../main.js#L84), [main.js:122](../main.js#L122)).

| Setting | Default | Slider range | Runtime target |
| --- | --- | --- | --- |
| `smoothing` | `0.04` | `0.005`–`0.12`, step `0.005` | EMA blend rate per ms in `updatePoints` ([main.js:272](../main.js#L272)) |
| `pinch` | `0.4` | `0.25`–`0.6`, step `0.01` | `pinchOn`, with `pinchOff = pinch + 0.15` |
| `scale` | `1` | `0.5`–`2`, step `0.05` | `params.scale` passed to every effect |
| `transitionMs` | `300` | `0`–`1000`, step `50` | Crossfade duration in `drawTransition` ([main.js:416](../main.js#L416)) |
| `showFps` | `false` | checkbox | Visibility of the FPS element (`I` toggles the same value) |

## Other fixed settings

| Setting | Value | Where |
| --- | --- | --- |
| Hands tracked | `numHands: 2` | [main.js:127](../main.js#L127) |
| Running mode | `VIDEO` | [main.js:127](../main.js#L127) |
| Delegate | `GPU`, falls back to `CPU` | [main.js:127](../main.js#L127) |
| Camera request | `1280×720` ideal, no audio | [main.js:148](../main.js#L148) |
| Recording frame rate | `captureStream(30)` | [main.js:535](../main.js#L535) |
| Recording codecs | VP9 → VP8 → WebM | [main.js:536](../main.js#L536) |
| Quad fade rate | `0.12` per frame | [main.js:357](../main.js#L357) |
| Hint fade | `1 - quadAlpha * 1.6` | [main.js:363](../main.js#L363) |
| Effect default | index `0` (Vaporwave), overridable by URL | [main.js:658](../main.js#L658) |

## Tuning recipes

- **Region lags your fingers** → lower Smoothing (e.g. `0.02` is smoother; raise toward `0.08` for snappier tracking).
- **Region jitters** → lower the Smoothing slider.
- **Region disappears too eagerly** → raise `LOST_GRACE_MS`.
- **Pinch misses** → raise the Pinch sensitivity slider; **pinch releases too early** → it also raises `pinchOff` by the same gap.
- **A fist triggers a pinch** → lower `fistCurlRatio` in `gestures.js`.
- **Want a different default effect** → use `?effect=<id>` or change `effect = 0` in `main.js`.
- **Want no crossfade** → set Transition to `0`.

## URLs and modes

| URL | Behavior |
| --- | --- |
| `http://localhost:4321/` | Normal mode - hand tracking drives the quad |
| `http://localhost:4321/?demo` | Demo mode - fixed quad, gesture updates disabled |
| `http://localhost:4321/?effect=anime` | Start on a specific effect (case-insensitive id or name) |
| `http://localhost:4321/?demo&effect=glitch` | Both combined |
