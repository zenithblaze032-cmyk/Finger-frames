# Graph Report - Finger-Frames  (2026-12-06)

## Corpus Check
- 14 files · ~14,075 words
- Verdict: corpus is large enough that graph structure adds value.

## Summary
- 218 nodes · 302 edges · 15 communities
- Extraction: 93% EXTRACTED · 7% INFERRED · 0% AMBIGUOUS · INFERRED: 22 edges (avg confidence: 0.85)
- Token cost: 0 input · 0 output

## Graph Freshness
- Built from commit: `dad9ee72`
- Run `git rev-parse HEAD` and compare to check if the graph is stale.
- Run `graphify update .` after code changes (no API cost).

## Community Hubs (Navigation)
- main.js
- effects.js
- updatePoints
- docs/README.md
- Implementation V2
- Effect recipes
- gestures.test.mjs
- selectEffect
- From landmarks to corners
- draw
- Usage
- Architecture
- Configuration
- package.json
- applySettings

## God Nodes (most connected - your core abstractions)
1. `drawVideo()` - 14 edges
2. `Effect recipes` - 14 edges
3. `getBuffer()` - 13 edges
4. `Implementation V2` - 10 edges
5. `updatePoints()` - 8 edges
6. `Architecture` - 8 edges
7. `Milestones` - 8 edges
8. `init()` - 7 edges
9. `Finger Frame` - 7 edges
10. `Configuration` - 7 edges

## Surprising Connections (you probably didn't know these)
- `drawEffect()` --indirect_call--> `getBuffer()`  [INFERRED]
  main.js → effects.js
- `renderEffect()` --indirect_call--> `getBuffer()`  [INFERRED]
  main.js → effects.js
- `compositeFrame()` --calls--> `drawVideo()`  [EXTRACTED]
  main.js → effects.js
- `selectEffect()` --calls--> `resetBuffers()`  [EXTRACTED]
  main.js → effects.js
- `drawEffect()` --calls--> `drawSheen()`  [EXTRACTED]
  main.js → effects.js

## Import Cycles
- None detected.

## Communities (15 total, 0 thin omitted)

### Community 0 - "main.js"
Cohesion: 0.05
Nodes (35): btnFs, btnRec, btnSettings, btnShot, canvas, carousel, ctx, effectName (+27 more)

### Community 1 - "effects.js"
Cohesion: 0.16
Nodes (24): buffers, drawAnime(), drawAscii(), drawGlitch(), drawHalftone(), drawInfrared(), drawKaleidoscope(), drawNeon() (+16 more)

### Community 2 - "updatePoints"
Cohesion: 0.16
Nodes (14): compositeFrame(), handKey(), init(), layout(), loop(), matchSlots(), onVideoFrame(), setHint() (+6 more)

### Community 3 - "docs/README.md"
Cohesion: 0.13
Nodes (15): Browser requirements, Features, Overview, Project layout, Tech stack, Documents, Finger Frame - Documentation, Quick start (+7 more)

### Community 4 - "Implementation V2"
Cohesion: 0.09
Nodes (21): 1. Foundations, 2. Effects A, 3. Effects B, 4. Effects C, 5. Gestures, 6. UX, 7. Docs & verification, Acceptance criteria (+13 more)

### Community 5 - "Effect recipes"
Cohesion: 0.11
Nodes (19): 0. Vaporwave ([effects.js:140](../effects.js#L140)), 10. ASCII ([effects.js:761](../effects.js#L761)), 11. Anime ([effects.js:840](../effects.js#L840)), 1. X-Ray ([effects.js:158](../effects.js#L158)), 2. Pixel ([effects.js:177](../effects.js#L177)), 3. Thermal ([effects.js:207](../effects.js#L207)), 4. Glitch ([effects.js:249](../effects.js#L249)), 5. Halftone ([effects.js:309](../effects.js#L309)) (+11 more)

### Community 6 - "gestures.test.mjs"
Cohesion: 0.19
Nodes (9): createGestures(), handState(), update(), CURL_PAIRS, dist(), GESTURE_DEFAULTS, failures, hand() (+1 more)

### Community 7 - "selectEffect"
Cohesion: 0.33
Nodes (6): resetBuffers(), applyGestureEvents(), buildCarousel(), cycleEffect(), selectEffect(), updateHud()

### Community 8 - "From landmarks to corners"
Cohesion: 0.18
Nodes (11): 1. Extraction and mirroring, 2. Slot matching ([main.js:316](../main.js#L316)), 3. Smoothing ([main.js:272](../main.js#L272)), 4. Clockwise ordering for drawing ([main.js:347](../main.js#L347)), 5. Resolution changes ([main.js:198](../main.js#L198)), Directional pinch, From landmarks to corners, Hand Tracking (+3 more)

### Community 9 - "draw"
Cohesion: 0.47
Nodes (6): drawSheen(), draw(), drawEffect(), drawTransition(), prepareCanvas(), renderEffect()

### Community 10 - "Usage"
Cohesion: 0.20
Nodes (10): Controls, Demo mode and URL params, Performance notes, Prerequisites, Running, Screenshot and recording together, Settings panel, Troubleshooting (+2 more)

### Community 11 - "Architecture"
Cohesion: 0.25
Nodes (8): Architecture, Capture paths, Coordinate systems, Design decisions, Files, High-level view, Runtime flow, Settings flow

### Community 12 - "Configuration"
Cohesion: 0.29
Nodes (7): Configuration, Fixed constants, Gesture defaults (`GESTURE_DEFAULTS`), Other fixed settings, Persisted settings, Tuning recipes, URLs and modes

### Community 13 - "package.json"
Cohesion: 0.33
Nodes (5): name, private, scripts, test, type

### Community 14 - "applySettings"
Cohesion: 0.40
Nodes (5): applySettings(), commitSettings(), saveSettings(), syncSettingInputs(), toggleFps()

## Knowledge Gaps
- **120 isolated node(s):** `buffers`, `IR_STOPS`, `GESTURE_DEFAULTS`, `CURL_PAIRS`, `video` (+115 more)
  These have ≤1 connection - possible missing edges or undocumented components.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `Effects` connect `Effect recipes` to `docs/README.md`?**
  _High betweenness centrality (0.048) - this node is a cross-community bridge._
- **Why does `Hand Tracking` connect `From landmarks to corners` to `docs/README.md`?**
  _High betweenness centrality (0.030) - this node is a cross-community bridge._
- **Are the 2 inferred relationships involving `getBuffer()` (e.g. with `drawEffect()` and `renderEffect()`) actually correct?**
  _`getBuffer()` has 2 INFERRED edges - model-reasoned connections that need verification._
- **What connects `buffers`, `IR_STOPS`, `GESTURE_DEFAULTS` to the rest of the system?**
  _120 weakly-connected nodes found - possible documentation gaps or missing edges._
- **Should `main.js` be split into smaller, more focused modules?**
  _Cohesion score 0.05 - nodes in this community are weakly interconnected._
- **Should `docs/README.md` be split into smaller, more focused modules?**
  _Cohesion score 0.12648221343873517 - nodes in this community are weakly interconnected._
- **Should `Implementation V2` be split into smaller, more focused modules?**
  _Cohesion score 0.09090909090909091 - nodes in this community are weakly interconnected._