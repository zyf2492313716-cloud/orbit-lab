# Build notes and verification notes

## What is in the Lens
- `Assets/OrbitDirector.ts` — single TypeScript component driving the whole scene.
- `Assets/Scene.scene` — saved Lens Studio scene with the OrbitLab Root hierarchy, custom Unlit materials, HUD text, Sun, Earth, Moon, orbit dots, markers and labels.
- `Assets/Materials/Orbit*.mat` — eight custom Unlit materials for Sun, halo, Earth, Moon, orbit dots, markers, axis and land patches.
- `Packages/` — Lens Studio packages referenced by the project.

## Controls in Lens Studio Preview
- Click on the OrbitDirector object / Interactive Preview tap: advance one month.
- Pinch left or right hand: advance one month (`GestureModule.getPinchDownEvent`).
- Palm tap left or right hand: pause/resume the automatic year (`GestureModule.getPalmTapDownEvent`).

## Verification checklist
- TypeScript compilation: succeeded (Lens Studio TypeScript Status panel).
- Preview 1 refreshed in Lens Studio 5.25.2 and captured on video.
- HUD values observed in the recording: DAY 079 MAR EQUINOX 12.0 h → DAY 172 JUN SOLSTICE 14.9 h → DAY 265 SEP EQUINOX 12.1 h → DAY 355 DEC SOLSTICE 9.1 h.
- One complete orbit observed in 36–39 seconds at speed 10 days per second.
- Four gold markers scale up within 10 days of each season anchor.
- No SPECS hardware was available; hardware hand-tracking gestures are implemented but unverified on device.

## Third-party / pre-existing work
- Built from the official Snap `Base Template` for Spectacles in Lens Studio 5.25.2.
- Scene built with Lens Studio MCP tools; planning brief written from the Lens design; no external code copied.
- Lens Studio 5.25.2's CLAD plugin exposes the MCP route for third-party coding agents; the build used that route. See `devpost/clad-workflow.md` for the exact sequence and the boundary between verified and unverified parts.
