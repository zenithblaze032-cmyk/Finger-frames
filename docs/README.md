# Finger Frame - Documentation

Point four fingertips - the thumb and index finger of each hand - to frame a rectangle, and the area inside it gets a Snapchat-style live video effect.

## Documents

| Doc | What's inside |
| --- | --- |
| [Overview](overview.md) | What the project is, features, tech stack, file layout |
| [Usage](usage.md) | How to run it, controls, demo mode, troubleshooting |
| [Architecture](architecture.md) | How the app is structured and how a frame flows through it |
| [Hand Tracking](hand-tracking.md) | MediaPipe setup, landmarks, smoothing, corner matching, loss handling |
| [Effects](effects.md) | The rendering pipeline, every effect recipe, how to add a new one |
| [Configuration](configuration.md) | Every constant and tunable in one place |

## Quick start

```powershell
py -m http.server 4321
```

Open <http://localhost:4321>, allow camera access, and show both hands with thumbs and index fingers extended.
