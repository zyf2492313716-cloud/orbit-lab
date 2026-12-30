# Build notes and verification notes

## What is in the Lens
- `Assets/OrbitDirector.ts` — single TypeScript component driving the whole scene: orbital motion, HUD, classroom quiz state, scoring and input.
- `Assets/Scene.scene` — saved Lens Studio scene with the OrbitLab Root hierarchy, custom Unlit materials, HUD text, Sun, Earth, Moon, orbit dots, markers and labels.
- `Assets/Materials/Orbit*.mat` — eight custom Unlit materials for Sun, halo, Earth, Moon, orbit dots, markers, axis and land patches.
- `Packages/` — Lens Studio packages referenced by the project.

## Classroom layer
- The year pauses automatically on day 172 (June solstice), day 265 (September equinox) and day 355 (December solstice).
- Each pause shows one multiple-choice question with A and B options in `HudHint`; `HudSubtitle` carries the question and the operation hint.
- Correct answers: question 1 = A (North Pole tilts toward Sun), question 2 = A (day and night are equal), question 3 = B (North Pole tilts away).
- After an answer, the HUD shows `CORRECT · n/3` or `NOT QUITE · n/3` with a one-line explanation. Feedback advances after five seconds or on tap/pinch.
- After the third answer the HUD shows `LESSON COMPLETE · n/3` and `Tilt, not distance, drives seasons.` for eight seconds, then the orbit keeps running.

## Controls in Lens Studio Preview
- Scene-level `TapEvent`: in normal play advances one month; during a quiz, the left half selects A and the right half selects B; during feedback, continues.
- Pinch left or right hand: advances one month in normal play; left pinch = A and right pinch = B during a quiz; continues during feedback (`GestureModule.getPinchDownEvent`).
- Palm tap left or right hand: pause or resume the automatic year in normal play; ignored while a quiz is open (`GestureModule.getPalmTapDownEvent`).

## Verification checklist
- TypeScript compilation: succeeded (Lens Studio TypeScript Status panel).
- Preview 1 refreshed in Lens Studio 5.25.2 and captured on video (54-second raw recording, 61-second edited demo).
- HUD values observed in the recording: DAY 079 MAR EQUINOX 12.0 h → DAY 172 JUN SOLSTICE 14.9 h → DAY 265 SEP EQUINOX 12.1 h → DAY 355 DEC SOLSTICE 9.1 h.
- One complete orbit observed in 36–39 seconds at speed 10 days per second.
- Four gold markers scale up within 10 days of each season anchor.
- Synthetic mouse clicks in Preview drove the complete quiz path; Logger recorded `quiz 1 answer 0 correct score 1`, `quiz 2 answer 0 correct score 2`, `quiz 3 answer 1 correct score 3`, `lesson complete score 3`.
- The scene-level `TapEvent` replaced the earlier `InteractionComponent` path after Preview clicks were not reaching the component; the tap position is read with `getTapPosition()` and compared with 0.5 on the x axis.
- No SPECS hardware was available; hardware hand-tracking gestures are implemented but unverified on device.

## Third-party / pre-existing work
- Built from the official Snap `Base Template` for Spectacles in Lens Studio 5.25.2.
- Scene built with Lens Studio MCP tools; planning brief written from the Lens design; no external code copied.
- Lens Studio 5.25.2's CLAD plugin exposes the MCP route for third-party coding agents; the build used that route. See `devpost/clad-workflow.md` for the exact sequence and the boundary between verified and unverified parts.
