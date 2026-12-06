# Implementation V2

Feature expansion for Finger Frame: 10 new effects, gesture controls, and UX upgrades.
Mobile support is explicitly out of scope.

## Working agreement

- After each milestone/step is implemented, stop and let the user verify it visually (run the app with `?demo&effect=<id>` where applicable) before starting the next step. Do not move on to the next phase without explicit sign-off.

## Locked decisions

| Topic | Decision |
| --- | --- |
| Single pinch | Cycles to the next effect. **Double-pinch is removed.** |
| Pinch hold | Hold ≥ 600 ms to tune the active effect (horizontal hand movement adjusts `phase`); release locks it. |
| Two-hand spread | While both hands are pinched, spreading them controls the effect pattern `scale`. |
| Clap | Resets everything: effect 0, `scale = 1`, `phase = 0`. |
| Fist freeze | Hold a fist to freeze; open the hand to resume. |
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
| `t` | Animation time in seconds. Stops advancing while frozen |
| `scale` | Pattern zoom from the two-hand spread gesture (default `1`, clamped `0.25`–`4`) |
| `phase` | Offset from pinch-hold tuning (default `0`) |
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

Per-hand state with hysteresis and cooldowns. Pinch ratio = thumb-index distance ÷
palm size, using metric world landmarks when available (existing `detectPinch` logic).

```js
// per hand
{ pinched, pinchStart, holdMode, holdOrigin, fist, tapArmed }
```

### Detection rules

| Gesture | Detection | Action |
| --- | --- | --- |
| Fist freeze | ≥ 3 of 4 fingers curled (tip closer to wrist than its MCP, ×1.1); releases at ≤ 1 | While held: pause video, freeze `t` and quad slots, show "FROZEN" badge. Open hand resumes |
| Single pinch | Pinch onset, then release before `PINCH_HOLD_MS` | `cycleEffect()` |
| Pinch hold | Pinch still active at `PINCH_HOLD_MS` | Enter tune mode; `phase += (hand.x - holdOrigin.x) * k`; release locks. No tap fires |
| Two-hand spread | Both hands pinched and in hold mode ≥ 300 ms | Capture baseline hand distance and `scale`; `scale = clamp(startScale * dist / baseline, 0.25, 4)`. Takes priority over per-hand tuning |
| Clap | Hand-centroid distance drops below 18% of width (after being above 30%) within 400 ms | Reset: effect 0, `scale = 1`, `phase = 0`; 1.2 s cooldown |

### New constants

```js
const PINCH_HOLD_MS = 600;
const SPREAD_ARM_MS = 300;
const FIST_CURL_RATIO = 1.1;
const CLAP_NEAR = 0.18;
const CLAP_FAR = 0.3;
const CLAP_WINDOW_MS = 400;
const CLAP_COOLDOWN_MS = 1200;
```

- Gesture state is tracked per handedness label (`Left` / `Right`), like the current pinch state.
- The on-screen hint text is updated to describe the new gesture set.
- The old double-pinch logic and `DOUBLE_TAP_MS` are removed.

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

- [ ] Effect registry (`EFFECTS` as objects with `id`, `name`, `draw(env)`) replaces the `switch`.
- [ ] Split effects into `effects.js`; `main.js` keeps tracking, gestures, and UI.
- [ ] Managed buffer helper `getBuffer(key, w, h)` with persistent buffers for Echo Trail.
- [ ] Runtime `params` object (`scale`, `phase`, `speed`) that overrides tunable constants; settings panel edits it.
- [ ] Use `requestVideoFrameCallback` when available; keep the `currentTime` fallback.
- [ ] Handle video resolution changes instead of sizing the canvas once at startup.
- [ ] Extend `index.html` / `style.css` for the carousel, settings panel, badges, and buttons.

## Milestones

### 1. Foundations
- [ ] Effect registry + `effects.js` split (port the existing 4 effects)
- [ ] Buffer manager, params object, env interface
- [ ] HUD skeleton (carousel container, badges, FPS slot)
- [ ] `node --check` passes on both modules

### 2. Effects A
- [ ] Glitch / VHS
- [ ] Halftone / Comic
- [ ] Edge Sketch
- [ ] Neon / Tron

### 3. Effects B
- [x] Kaleidoscope
- [x] Echo Trail - dropped by request (looked bad)
- [x] Duotone Pop-Art - dropped by request (looked bad)
- [x] Infrared Predator - improved on request (adaptive contrast, warm-weighted luminance, bloom, scanlines)

### 4. Effects C
- [ ] ASCII / Matrix
- [ ] Anime

### 5. Gestures
- [ ] Fist freeze (hold) with FROZEN badge
- [ ] Single pinch cycles effect (remove double-pinch)
- [ ] Pinch hold tunes `phase`
- [ ] Two-hand spread tunes `scale`
- [ ] Clap resets
- [ ] Gesture simulation harness in node (extend the pinch test)

### 6. UX
- [ ] Carousel HUD with click selection
- [ ] Crossfade transitions
- [ ] Screenshot
- [ ] Recording
- [ ] Number/arrow keys
- [ ] Fullscreen
- [ ] `?effect=` URL param
- [ ] FPS overlay
- [ ] Settings panel with `localStorage` persistence

### 7. Docs & verification
- [ ] Update `README.md`, `docs/usage.md`, `docs/effects.md`, `docs/configuration.md`, `docs/hand-tracking.md`, `docs/architecture.md`, `docs/overview.md`
- [ ] `node --check` on all JS
- [ ] Manual demo-mode pass per effect (`?demo&effect=<id>`)
- [ ] Manual gesture pass in front of the camera

## Acceptance criteria

- All 14 effects render inside the quad and can be selected by carousel, keys, and URL param.
- Each gesture fires only its intended action; no gesture triggers another (verified with the simulation harness).
- Effects hold ~60 fps on the low-res-buffer path; crossfade is the only double-cost frame window.
- Freeze pauses the image and effect animation, and resumes cleanly.
- `?demo` and `?demo&effect=anime` work without hands.
- No mirror toggle remains anywhere in code or docs.

## Risks / notes

- ImageData effects (Halftone, ASCII, Anime, Infrared) run on low-res buffers and are upscaled - keeps cost low.
- Gesture false positives are mitigated with hysteresis, hold timers, and cooldowns; clap requires hands to have been clearly apart first.
- Crossfade doubles effect drawing for 300 ms only.
- Persistent trail buffer must be cleared on effect change and unfreeze to avoid ghosting.
