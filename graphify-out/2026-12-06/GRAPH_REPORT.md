# Graph Report - Finger-Frames  (2026-12-06)

## Corpus Check
- Corpus is ~10,526 words - fits in a single context window. You may not need a graph.

## Summary
- 56 nodes · 106 edges · 10 communities (9 shown, 1 thin omitted)
- Extraction: 87% EXTRACTED · 13% INFERRED · 0% AMBIGUOUS · INFERRED: 14 edges (avg confidence: 0.85)
- Token cost: 0 input · 0 output

## Community Hubs (Navigation)
- Main App Bootstrap
- Infrared Color Helpers
- Render Loop Hand Tracking
- Halftone Neon Sketch
- ASCII Anime Effects
- Glitch Kaleidoscope Buffers
- Classic Video Effects
- Effect Cycling Pinch
- App Init Layout
- Shared Sheen Rendering

## God Nodes (most connected - your core abstractions)
1. `getBuffer()` - 12 edges
2. `drawVideo()` - 12 edges
3. `drawInfrared()` - 6 edges
4. `updatePoints()` - 6 edges
5. `drawSketch()` - 5 edges
6. `drawAnime()` - 5 edges
7. `drawHalftone()` - 4 edges
8. `drawNeon()` - 4 edges
9. `drawAscii()` - 4 edges
10. `init()` - 4 edges

## Surprising Connections (you probably didn't know these)
- `drawEffect()` --indirect_call--> `getBuffer()`  [INFERRED]
  main.js → effects.js
- `cycleEffect()` --calls--> `resetBuffers()`  [EXTRACTED]
  main.js → effects.js
- `drawEffect()` --calls--> `drawSheen()`  [EXTRACTED]
  main.js → effects.js

## Import Cycles
- None detected.

## Communities (10 total, 1 thin omitted)

### Community 0 - "Main App Bootstrap"
Cohesion: 0.14
Nodes (11): canvas, carousel, ctx, effectName, hint, params, pinchStates, slots (+3 more)

### Community 1 - "Infrared Color Helpers"
Cohesion: 0.27
Nodes (7): buffers, drawInfrared(), EFFECTS, getIrScratch(), getScanTile(), IR_STOPS, irColor()

### Community 2 - "Render Loop Hand Tracking"
Cohesion: 0.40
Nodes (6): draw(), handKey(), loop(), matchSlots(), sortClockwise(), updatePoints()

### Community 3 - "Halftone Neon Sketch"
Cohesion: 0.40
Nodes (5): drawHalftone(), drawNeon(), drawSketch(), getPaperTile(), sobelAlpha()

### Community 4 - "ASCII Anime Effects"
Cohesion: 0.50
Nodes (4): drawAnime(), drawAscii(), seededRandom(), sobelEdges()

### Community 5 - "Glitch Kaleidoscope Buffers"
Cohesion: 0.50
Nodes (4): drawGlitch(), drawKaleidoscope(), drawPixel(), getBuffer()

### Community 6 - "Classic Video Effects"
Cohesion: 0.50
Nodes (4): drawThermal(), drawVaporwave(), drawVideo(), drawXRay()

### Community 7 - "Effect Cycling Pinch"
Cohesion: 0.50
Nodes (4): resetBuffers(), cycleEffect(), detectPinch(), updateHud()

### Community 8 - "App Init Layout"
Cohesion: 0.67
Nodes (3): init(), layout(), setHint()

## Knowledge Gaps
- **13 isolated node(s):** `buffers`, `IR_STOPS`, `video`, `canvas`, `ctx` (+8 more)
  These have ≤1 connection - possible missing edges or undocumented components.
- **1 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `getBuffer()` connect `Glitch Kaleidoscope Buffers` to `Main App Bootstrap`, `Infrared Color Helpers`, `Halftone Neon Sketch`, `ASCII Anime Effects`, `Shared Sheen Rendering`?**
  _High betweenness centrality (0.099) - this node is a cross-community bridge._
- **Why does `drawVideo()` connect `Classic Video Effects` to `Infrared Color Helpers`, `Halftone Neon Sketch`, `ASCII Anime Effects`, `Glitch Kaleidoscope Buffers`?**
  _High betweenness centrality (0.015) - this node is a cross-community bridge._
- **Why does `resetBuffers()` connect `Effect Cycling Pinch` to `Main App Bootstrap`, `Infrared Color Helpers`?**
  _High betweenness centrality (0.007) - this node is a cross-community bridge._
- **What connects `buffers`, `IR_STOPS`, `video` to the rest of the system?**
  _13 weakly-connected nodes found - possible documentation gaps or missing edges._
- **Should `Main App Bootstrap` be split into smaller, more focused modules?**
  _Cohesion score 0.14285714285714285 - nodes in this community are weakly interconnected._