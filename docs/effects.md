# Effects

Effects are rendered inside the tracked quad only. The webcam image stays visible - each effect is a filter/composite applied on top of it, like a Snapchat lens.

## Registry

All effects live in `EFFECTS` in [effects.js:1-14](../effects.js#L1). Each entry is `{ id, name, draw }`; the array index is its selection number.

| # | id | Name | # | id | Name |
| --- | --- | --- | --- | --- | --- |
| 0 | `vaporwave` | Vaporwave | 6 | `sketch` | Sketch |
| 1 | `xray` | X-Ray | 7 | `neon` | Neon |
| 2 | `pixel` | Pixel | 8 | `kaleidoscope` | Kaleidoscope |
| 3 | `thermal` | Thermal | 9 | `infrared` | Infrared |
| 4 | `glitch` | Glitch | 10 | `ascii` | ASCII |
| 5 | `halftone` | Halftone | 11 | `anime` | Anime |

Echo Trail and Duotone Pop-Art were tried and dropped; the shipped lineup is 12 effects.

## The `draw(env)` interface

`main.js` calls the active effect with one object ([main.js:399](../main.js#L399)):

| Field | Meaning |
| --- | --- |
| `ctx` | Overlay 2D context, already clipped to the quad |
| `w`, `h` | Canvas dimensions (video resolution) |
| `t` | Animation time in seconds |
| `scale` | Pattern zoom/density from settings, default `1` |
| `phase` | Effect phase, currently fixed at `0` |
| `video` | The `<video>` element |
| `mirrored` | Always `true`; effects flip the video when drawing it |
| `getBuffer(key, w, h)` | Managed offscreen `{ canvas, ctx }`, reused across frames |

Shared helpers exported by `effects.js`: `drawVideo(ctx, video, w, h, mirrored)` ([effects.js:38](../effects.js#L38)), `drawSheen(ctx, w, h, t)` ([effects.js:46](../effects.js#L46)), `luminanceAt` ([effects.js:61](../effects.js#L61)), `sobelEdges` ([effects.js:72](../effects.js#L72)), `posterize` ([effects.js:98](../effects.js#L98)), and `seededRandom` ([effects.js:110](../effects.js#L110)).

Buffers are keyed and resized on demand by `getBuffer` ([effects.js:18](../effects.js#L18)); `resetBuffers()` clears them on every effect change ([main.js:473](../main.js#L473)).

## Rendering pipeline

Every frame ([main.js:355](../main.js#L355)):

1. Clear the overlay canvas.
2. Ease `quadAlpha` toward `targetAlpha` (fade in/out).
3. Build a `Path2D` through the four corners and `ctx.clip()` to it.
4. Run the active effect, or crossfade `fxA`/`fxB` during a transition ([main.js:416](../main.js#L416)).
5. Restore, then stroke the neon border and draw a dot on each fingertip.

```mermaid
flowchart LR
    Q[Quad path] --> C[clip]
    C --> E{transition active?}
    E -- no --> FX[active effect draw]
    E -- yes --> A[fxA outgoing] --> X[smoothstep crossfade] --> B[fxB incoming]
    FX --> S[shared sheen - overlay]
    X --> S
    Q --> N[neon stroke + dots]
```

## Effect recipes

### 0. Vaporwave ([effects.js:140](../effects.js#L140))

Saturated video with `saturate`/`contrast`/`hue-rotate`, plus an animated diagonal multi-stop hue gradient blended with `overlay`.

### 1. X-Ray ([effects.js:158](../effects.js#L158))

Inverted, high-contrast video with a rotating conic gradient blended with `hue`, keeping the inverted luminance while recoloring it. Falls back to a linear gradient if `createConicGradient` is unavailable.

### 2. Pixel ([effects.js:177](../effects.js#L177))

Video drawn at 1/10 resolution into the `pixel` buffer, then upscaled with smoothing off for chunky pixels, with an animated two-stop gradient in `soft-light`.

### 3. Thermal ([effects.js:207](../effects.js#L207))

Grayscale video with a radial yellow → orange → red → purple heat gradient blended with `color`. Maps heat spatially, not by luminance.

### 4. Glitch ([effects.js:249](../effects.js#L249))

Snapshot into `glitchSrc`, then RGB channel split via tinted offset copies (`glitchTintA`, `glitchTintB`), 8–12 randomly displaced horizontal slices, scanlines, sparse noise blocks, and a slow sine wobble. `scale` drives slice height and noise size.

### 5. Halftone ([effects.js:309](../effects.js#L309))

Downscale into the `low` buffer, then draw one luminance-driven dot per grid cell on light paper. Dot radius is `(1 - lum) * step * 0.7`; the tint palette animates with `t` and `scale` changes the grid step.

### 6. Sketch ([effects.js:384](../effects.js#L384))

Sobel edge detection on the `low` buffer, dark strokes on paper-white, slight per-frame jitter for a hand-drawn feel, and faint cross-hatching in dark areas.

### 7. Neon ([effects.js:447](../effects.js#L447))

Darkened video base with Sobel edges drawn in cyan/magenta using `shadowBlur` glow, animated horizontal grid lines, and a sweeping scan bar.

### 8. Kaleidoscope ([effects.js:546](../effects.js#L546))

Snapshot into `kaleidoSrc`, then draw mirrored wedges around the center with alternating flips. Segment count is `clamp(round(4 * scale), 3, 12)`, with slow rotation over time plus `phase`.

### 9. Infrared ([effects.js:640](../effects.js#L640))

Per-pixel luminance from the `low` buffer mapped through a blue → green → yellow → red → white ramp, upscaled smoothly. Enhanced with adaptive contrast, warm-weighted luminance, bloom, and scanlines so it reads distinctly from Thermal.

### 10. ASCII ([effects.js:761](../effects.js#L761))

~100×56 `low` buffer luminance mapped to `" .:-=+*#%@"` in green monospace, with glow on bright cells and occasional falling glyph streaks. `scale` changes character density.

### 11. Anime ([effects.js:840](../effects.js#L840))

Cel shading: luminance posterized into 3–4 bands, saturation boost (`ANIME_SAT = 1.4`), dark Sobel outlines, warm highlight bloom, and subtle animated sparkle. `scale` controls outline strength and band width.

### Shared sheen

Every effect ends with `drawSheen` ([effects.js:46](../effects.js#L46)): an animated diagonal white gradient at 12% opacity in `overlay` blend mode.

## Adding a new effect

1. Add `{ id, name, draw }` to `EFFECTS` in [effects.js:1](../effects.js#L1).
2. Write `drawNewEffect({ ctx, w, h, t, scale, phase, video, mirrored, getBuffer })` in `effects.js` using the helpers above.
3. Use `getBuffer(key, w, h)` for any scratch canvas - it is reused and cleared on effect change.
4. Keep all drawing inside the clip; nothing outside the quad should change.
5. End with `drawSheen(ctx, w, h, t)` to match the other effects.
6. Reload and select it with the carousel, `?effect=<id>`, or `[`/`]`.

Canvas 2D `filter` and blend modes are required for the original four effects; Chrome/Edge support them. ImageData effects read small buffers and upscale, keeping cost low.
