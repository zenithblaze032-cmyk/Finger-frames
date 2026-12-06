# Effects

Effects are rendered inside the tracked quad only. The webcam image stays visible - the effect is a filter and color grade composited on top of it, like a Snapchat lens.

## Rendering pipeline

For every frame ([main.js:195-236](../main.js#L195)):

1. Clear the overlay canvas.
2. Ease `quadAlpha` toward `targetAlpha` (fade in/out).
3. Build a `Path2D` through the four corners and `ctx.clip()` to it.
4. Run the active effect (video + filter + blend layer).
5. Restore, then stroke the neon border and draw a dot on each fingertip.

```mermaid
flowchart LR
    Q[Quad path] --> C[clip]
    C --> V[draw video with CSS filter]
    V --> B[blend color layer]
    B --> S[animated sheen - overlay]
    Q --> N[neon stroke + dots]
```

## The effects

`EFFECTS = ["Vaporwave", "X-Ray", "Pixel", "Thermal"]` ([main.js:21](../main.js#L21)); `G` cycles them ([main.js:356-359](../main.js#L356)). All four are implemented in `drawEffect` ([main.js:238-346](../main.js#L238)).

### Vaporwave - case 0

- Video filter: `saturate(1.7) contrast(1.08) hue-rotate(95deg)`
- Color layer: diagonal linear gradient of four hue-shifted HSL stops, advanced 40°/s
- Blend: `overlay`

### X-Ray - case 1

- Video filter: `invert(1) contrast(1.3)` - the "x-ray" negative look
- Color layer: rotating conic gradient (`createConicGradient`, fallback linear if unsupported), 60° hue steps animated over time
- Blend: `hue` - keeps the luminance of the inverted video but recolors it

### Pixel - case 2

- The video is drawn at 1/10 resolution into an offscreen buffer (`px = 10`) with smoothing off, then upscaled with `imageSmoothingEnabled = false` for chunky pixels
- The buffer respects mirroring by flipping when drawn
- Color layer: animated two-stop linear gradient
- Blend: `soft-light`

### Thermal - case 3 (default)

- Video filter: `grayscale(1) contrast(1.35) brightness(1.1)`
- Color layer: radial heat map - yellow → orange → red → purple
- Blend: `color` - applies the heat palette to the grayscale luminance

### Shared sheen

Every effect ends with an animated diagonal white sheen at 12% opacity in `overlay` blend mode ([main.js:334-345](../main.js#L334)), which gives the region a glassy, alive feel.

## Adding a new effect

1. Add its name to `EFFECTS` ([main.js:21](../main.js#L21)).
2. Add a `case` for the new index in `drawEffect` ([main.js:242](../main.js#L242)) following the existing pattern:
   - `ctx.save()` → set `ctx.filter` → `drawVideo(w, h)` → `ctx.restore()`
   - `ctx.save()` → set `ctx.globalCompositeOperation` → fill a gradient → `ctx.restore()`
3. Keep the effect inside the existing clip - nothing outside the quad should change.
4. Reload and press `G` to inspect it.

Effectful video filters depend on the browser's Canvas 2D filter support (Chrome/Edge have it). If `ctx.filter` is unsupported, the effect still runs but without the video treatment.
