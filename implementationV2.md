# Implementation V2

Feature expansion for Finger Frame: 10 new effects, gesture controls, and UX upgrades.
Mobile support is explicitly out of scope.

## Working agreement

- After each milestone/step is implemented, stop and let the user verify it visually (run the app with `?demo&effect=<id>` where applicable) before starting the next step. Do not move on to the next phase without explicit sign-off.

## Locked decisions

| Topic | Decision |
| --- | --- |
| Directional pinch | Pinch on the left side of the (mirrored) view goes to the previous effect; on the right side it goes to the next. **Double-pinch is removed.** |
| Pinch hold / tuning | Removed. A pinch always switches effect on release, no matter how long it is held. |
| Two-hand spread | With both hands open, spreading them zooms the effect pattern in and bringing them together zooms out. No pinch or hold required. |
| Clap | Resets everything: effect 0, `scale = 1`, `phase = 0`. |
| Fist freeze | Removed. A curled fist is ignored by the gesture detector; nothing freezes. |
| Mirroring | Always on (selfie view), no toggle. |
| Mobile | Not supported. |

## Effect lineup (14 total)

Existing: Vaporwave, X-Ray, Pixel, Thermal.

New: Glitch/VHS, Halftone/Comic, Edge Sketch, Neon/Tron, Kaleidoscope, Echo Trail,
Duotone Pop-Art, Infrared Predator, ASCII/Matrix, Anime.

### Common effect interface

Every effect is a registry entry:

```js
{
  id: "glitch",
  name: "Glitch",
  draw(env) { /* ... */ }
}
```

`env` contains:

| Field | Meaning |
| --- | --- |
| `ctx` | Overlay 2D context (already clipped to the quad) |
| `w`, `h` | Canvas dimensions |
| `t` | Animation time in seconds |
| `scale` | Pattern zoom from the two-hand spread gesture (default `1`, clamped `0.25`–`4`) |
| `phase` | Effect phase (default `0`); no gesture changes it now |
| `video` | The `<video>` element |
| `mirrored` | Always `true`; renderer flips when drawing |
| `getBuffer(key, w, h)` | Returns a managed offscreen `{ canvas, ctx }` |

Helper functions should live in `effects.js`: `drawVideo(ctx, video, w, h, mirrored)`,
`luminanceAt(lowBuffer, x, y)`, `sobelEdges(imageData)`, `posterize(imageData, levels)`,
`seededRandom(frame)`.

### Per-effect specs

| # | Effect | Technique | Buffers |
| --- | --- | --- | --- |
| 0 | Vaporwave | Existing: saturated video + animated diagonal hue gradient, `overlay` blend | - |
| 1 | X-Ray | Existing: inverted video + rotating conic gradient, `hue` blend | - |
| 2 | Pixel | Existing: 1/10-res buffer upscaled nearest-neighbor + animated gradient, `soft-light` | `pixel` |
| 3 | Thermal | Existing: grayscale + radial heat gradient, `color` blend | - |
| 4 | Glitch / VHS | Snapshot video; RGB channel split (offset tinted copies); 8–12 horizontal slices displaced by random offsets; scanline rows; sparse noise blocks; slow sine wobble. `scale` drives slice height and noise size | `glitchSrc`, `glitchTintA`, `glitchTintB` |
| 5 | Halftone / Comic | Downscale video to low buffer; per-cell luminance; dot radius `(1 - lum) * step * 0.7` on a light paper background; optional offset CMY dot pass; palette tint animates with `t`. `scale` changes the grid step | `low` |
| 6 | Edge Sketch | Low buffer → grayscale → Sobel; stroke dark edges on paper-white; small per-frame jitter for a hand-drawn feel; faint cross-hatch shading in dark areas | `low` |
| 7 | Neon / Tron | Darkened video base; Sobel edges drawn with cyan/magenta glow (`shadowBlur`); animated horizontal grid lines and a sweeping scan bar | `low` |
| 8 | Kaleidoscope | Snapshot video; draw mirrored wedges around center, alternating flips; segment count `clamp(round(4 * scale), 3, 12)`; slight rotation over time plus `phase` | `kaleidoSrc` |
| 9 | Echo Trail | Persistent trail canvas: fade with `destination-out` fill each frame, draw the current filtered video into it, then composite the trail inside the clip. `scale` controls fade rate (longer/shorter trails) | `trail` (persistent) |
| 10 | Duotone Pop-Art | Grayscale + high contrast video; multiply with color A, screen with color B; palette pair cycles with `t`; posterized look via contrast boost. `phase` shifts the palette | `low` (masks) |
| 11 | Infrared Predator | Low buffer luminance mapped through a rainbow→white ramp (blue → green → yellow → red → white) per pixel, upscaled smoothly. Distinct from Thermal (which maps spatially, not by luminance) | `low` |
| 12 | ASCII / Matrix | Low buffer (≈100×56) luminance → character ramp `` " .:-=+*#%@" `` in monospace green; bright cells get glow; occasional falling glyph streaks. `scale` changes character density | `low` |
| 13 | Anime | Cel shading: posterize luminance into 3–4 bands; saturation boost; dark Sobel outlines; warm highlight bloom; subtle animated sparkle. `scale` controls outline strength/band width | `low` |

Shared finishing sheen stays at the end of every effect (existing behavior).

## Gesture system

All tuning lives in `GESTURE_DEFAULTS` in `gestures.js`. Per-hand state uses pinch
hysteresis; spread and clap use cooldowns and an approach-speed check. Pinch ratio =
thumb-index distance ÷ palm size, using metric world landmarks when available. Hand
coordinates come from the mirrored canvas, so "left" and "right" mean what the user sees.

```js
// per hand
{ pinched, pinchStart, pinchX, fist }
```

### Detection rules

| Gesture | Detection | Action |
| --- | --- | --- |
| Directional pinch | Pinch onset (ratio < `pinchOn`, release at > `pinchOff`); side taken from palm x at onset | `cycleEffect(-1)` on the left half, `cycleEffect(1)` on the right half. One cycle per frame even if both hands pinch |
| Curled fist | ≥ 3 of 4 fingers curled (×1.1), clears at ≤ 1 | Ignored by all gestures - no freeze, no cycle |
| Two-hand spread | Both hands open (not pinched, not fists); baseline palm distance captured when the pair appears | Incremental `scale *= smoothedDistance / previousDistance`, clamped `0.25`–`4`. Re-baselines when a hand is lost or after a clap |
| Clap | Open hands go from > 30% of width apart to < 22%, approaching faster than `0.5 px/ms`, within 400 ms | Reset: effect 0, `scale = 1`, `phase = 0`; 1.2 s cooldown. Slow spread zoom-outs do not trigger it |

### Constants (`GESTURE_DEFAULTS`)

```js
pinchOn: 0.4, pinchOff: 0.55,
spreadEase: 0.35, spreadMinStep: 0.005, spreadMin: 0.25, spreadMax: 4,
clapNear: 0.22, clapFar: 0.3, clapWindowMs: 400,
clapCooldownMs: 1200, clapSpeed: 0.5, clapSampleMs: 350,
fistCurlRatio: 1.1,
```

- `fistCurlRatio` is kept only to ignore curled hands; it is not a gesture.
- `phase` is no longer driven by any gesture (pinch-hold tuning was removed).
- Gesture state is tracked per handedness label (`Left` / `Right`).
- `createGestures()` exposes `reset()` so the app can clear gesture state on demand.

## UX & features

| Feature | Spec |
| --- | --- |
| Effect carousel HUD | Bottom strip: active effect name + one dot per effect, current highlighted, clickable to select |
| Smooth transitions | Render outgoing and incoming effects into `fxA` / `fxB`, crossfade over 300 ms; no cost outside the transition |
| Screenshot | `S` key + HUD button; composite video + overlay into a temp canvas; download `finger-frame-<timestamp>.png` |
| Recording | `R` key + HUD button; `MediaRecorder` over a composite canvas stream at 30 fps; download WebM on stop; red REC badge while active |
| Number keys | `1`–`9`, `0` select effects 0–9; `[` / `]` and arrow keys step through all 14 |
| Fullscreen | `F` toggles fullscreen |
| URL params | `?effect=<id-or-name>` (case-insensitive) selects the starting effect; `?demo` keeps working; combine both |
| FPS overlay | FPS text in the HUD, refreshed every 500 ms, toggled with `I` |
| Settings panel | `P` or gear icon; sliders for smoothing, pinch sensitivity, effect scale, transition duration, FPS overlay; persisted to `localStorage` (`finger-frame-settings`) |

No mirror toggle. No mobile camera switching or touch fallback.

## Foundations

- [x] Effect registry (`EFFECTS` as objects with `id`, `name`, `draw(env)`) replaces the `switch`.
- [x] Split effects into `effects.js`; `main.js` keeps tracking, gestures, and UI.
- [x] Managed buffer helper `getBuffer(key, w, h)` with persistent buffers for Echo Trail.
- [ ] Runtime `params` object (`scale`, `phase`, `speed`) that overrides tunable constants; settings panel edits it.
- [ ] Use `requestVideoFrameCallback` when available; keep the `currentTime` fallback.
- [ ] Handle video resolution changes instead of sizing the canvas once at startup.
- [ ] Extend `index.html` / `style.css` for the carousel, settings panel, badges, and buttons.

## Milestones

### 1. Foundations
- [x] Effect registry + `effects.js` split (port the existing 4 effects)
- [x] Buffer manager, params object, env interface
- [ ] HUD skeleton (carousel container, badges, FPS slot)
- [x] `node --check` passes on both modules

### 2. Effects A
- [x] Glitch / VHS
- [x] Halftone / Comic
- [x] Edge Sketch
- [x] Neon / Tron

### 3. Effects B
- [x] Kaleidoscope
- [x] Echo Trail - dropped by request (looked bad)
- [x] Duotone Pop-Art - dropped by request (looked bad)
- [x] Infrared Predator - improved on request (adaptive contrast, warm-weighted luminance, bloom, scanlines)

### 4. Effects C
- [x] ASCII / Matrix
- [x] Anime

### 5. Gestures
- [x] Directional pinch switches effect (left = previous, right = next; double-pinch removed)
- [x] Pinch-hold tuning and fist freeze removed
- [x] Two-hand open spread tunes `scale`
- [x] Clap resets
- [x] Gesture simulation harness in node (`test/gestures.test.mjs`)

### 6. UX
- [ ] Carousel HUD with click selection
- [ ] Crossfade transitions
- [ ] Screenshot
- [ ] Recording
- [ ] Number/arrow keys
- [ ] Fullscreen
- [x] `?effect=` URL param
- [ ] FPS overlay
- [ ] Settings panel with `localStorage` persistence

### 7. Docs & verification
- [ ] Update `README.md`, `docs/usage.md`, `docs/effects.md`, `docs/configuration.md`, `docs/hand-tracking.md`, `docs/architecture.md`, `docs/overview.md`
- [ ] `node --check` on all JS
- [ ] Manual demo-mode pass per effect (`?demo&effect=<id>`)
- [ ] Manual gesture pass in front of the camera

## Acceptance criteria

- All  effects render inside the quad and can be selected by carousel, keys, and URL param.
- Each gesture fires only its intended action; no gesture triggers another (verified with the simulation harness).
- Effects hold ~60 fps on the low-res-buffer path; crossfade is the only double-cost frame window.
- Pinch direction maps to previous/next effect and never triggers tuning or freezing.
- `?demo` and `?demo&effect=anime` work without hands.
- No mirror toggle remains anywhere in code or docs.

## Risks / notes

- ImageData effects (Halftone, ASCII, Anime, Infrared) run on low-res buffers and are upscaled - keeps cost low.
- Gesture false positives are mitigated with pinch hysteresis, spread smoothing/deadzone, and a clap cooldown; clap requires hands to have been clearly apart first and approaching quickly, so a slow spread zoom-out does not reset.
- Crossfade doubles effect drawing for 300 ms only.
- Persistent trail buffer must be cleared on effect change to avoid ghosting.
