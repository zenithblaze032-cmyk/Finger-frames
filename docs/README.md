# Finger Frame - Documentation

Point four fingertips - the thumb and index finger of each hand - to frame a rectangle, and the area inside it gets a Snapchat-style live video effect.

## Documents

| Doc | What's inside |
| --- | --- |
| [Overview](overview.md) | What the project is, features, tech stack, file layout |
| [Usage](usage.md) | How to run it, all controls, demo/URL modes, screenshot and recording, troubleshooting |
| [Architecture](architecture.md) | Modules, app structure, and how a frame flows through it |
| [Hand Tracking](hand-tracking.md) | MediaPipe setup, landmarks, smoothing, corner matching, directional pinch |
| [Effects](effects.md) | Effect registry, rendering pipeline, all 12 recipes, how to add a new one |
| [Configuration](configuration.md) | Every constant, gesture threshold, and persisted setting |

## Quick start

```powershell
py -m http.server 4321
```

Open `http://localhost:4321/?demo` to preview all 12 effects without hands, or <http://localhost:4321> with camera access to use the gesture controls.
