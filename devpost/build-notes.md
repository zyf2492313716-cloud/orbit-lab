# Build notes and verification notes

## What is in the Lens

- `Assets/OrbitDirector.ts` - single TypeScript component driving the scene: orbital motion, HUD, daylight model, classroom quiz state, Tilt Lab, scoring and input.
- `Assets/Scene.scene` - saved Lens Studio scene with the OrbitLab Root hierarchy, custom Unlit materials, HUD text, Sun, Earth, Moon, orbit dots, markers and labels. The scene also contains the `LeafIndex` object used by the CLAD LEAF scenario runner.
- `Assets/OrbitContractScenario.ts` and `Assets/OrbitScenarioIndex.ts` - LEAF contract scenario and its registry entry.
- `Assets/Materials/Orbit*.mat` - eight custom Unlit materials for Sun, halo, Earth, Moon, orbit dots, markers, axis and land patches.
- `Packages/` - Lens Studio packages referenced by the project, including the template packages and `Leaf.lspkg`.

## Daylight model

`OrbitDirector.daylightHours(day, tiltDeg, latitudeDeg = 40)` computes daylight from the geometry of the tilted axis rather than from a hard-coded table.

1. The day is folded onto the four anchor points (79, 172, 265, 355) and mapped to a piecewise solar longitude from 0° to 360°.
2. Declination is `tiltDeg * sin(lambda)`.
3. The hour angle is `cos H = clamp(-tan(latitude) * tan(declination), -1, 1)`.
4. Daylight hours are `24 * acos(cos H) / PI`.

This is a classroom model, not an ephemeris. The piecewise longitude keeps the four anchors exact while the declination and hour angle respond to the tilt control.

Observed values:

- Day 172, 23.5°: 14.85 h, HUD `14.9 h`
- Day 265, 23.5°: 12.00 h, HUD `12.0 h`
- Day 355, 23.5°: 9.15 h, HUD `9.1 h`
- Day 355, 0°: 12.00 h, Tilt Lab `12.0 h · No tilt-driven seasons`
- Day 355, 45°: 4.39 h, Tilt Lab `Daylight 4.4 h · Extreme seasons`
- Day 79, 23.5°: 12.00 h

## Classroom layer

- The year pauses automatically on day 172 (June solstice), day 265 (September equinox) and day 355 (December solstice).
- Each pause shows one multiple-choice question with A and B options in `HudHint`; `HudSubtitle` carries the question and the operation hint.
- Correct answers: question 1 = A (North Pole tilts toward the Sun), question 2 = A (day and night are nearly equal), question 3 = B (no seasons, about 12 h all year if the tilt were 0°).
- After an answer, the HUD shows `CORRECT · n/3` or `NOT QUITE · n/3` with a one-line explanation. Feedback advances after five seconds or on tap/pinch.
- After the third feedback, the lesson enters the Tilt Lab at day 355.

## Tilt Lab

- The orbit and automatic year are paused. The camera stays on the December solstice geometry at 40°N.
- `Tilt Lab` starts at 23.5° and shows `TILT LAB · DEC SOLSTICE / Change Earth's tilt. Watch 40°N daylight.` with `TAP LEFT 0° · RIGHT 45°`.
- Tap left third or left pinch sets 0°. The axis rotates upright, `LabelTilt` reads `0° AXIS TILT`, and the HUD shows `TILT 0° · DEC SOLSTICE / 12.0 h · No tilt-driven seasons`.
- Tap right third or right pinch sets 45°. The axis leans 45°, `LabelTilt` reads `45° AXIS TILT`, and the HUD shows `TILT 45° · DEC SOLSTICE / Daylight 4.4 h · Extreme seasons`.
- Tap centre or palm tap resets to 23.5°. Reset is gated until both 0° and 45° have been visited; before that the hint reads `TRY 0° AND 45° FIRST / CENTER RESETS 23.5°`.
- After both tilts are tried, the hint reads `BOTH TRIED · TAP CENTER 23.5°` and a centre tap completes the lesson: `LESSON COMPLETE · 3/3 / 0° -> 12.0 h · 45° -> 4.4 h · Tilt controls seasons`. The final state stays on screen and no longer advances the orbit.
- The EarthTilt rotation uses the positive sign on the Z-axis tilt. At the December solstice the Earth sits on the right of the Sun and the North Pole leans right, away from the Sun; at the June solstice it sits on the left and leans right, toward the Sun. An earlier negative sign produced the opposite season and was corrected before the final recording.

## Controls in Lens Studio Preview

- Scene-level `TapEvent`: normal play advances one month; during a quiz the left half selects A and the right half selects B; during feedback continues; in the Tilt Lab the left third selects 0°, the right third 45° and the centre resets to 23.5° or completes.
- Pinch left or right hand: advances one month in normal play; left pinch = A and right pinch = B during a quiz; continues during feedback; 0° or 45° in the Tilt Lab.
- Palm tap left or right hand: pause or resume the automatic year in normal play; ignored while a quiz is open; continues feedback; resets to 23.5° in the Tilt Lab.

## Verification checklist

- TypeScript compilation: succeeded (Lens Studio TypeScript Status panel, Lens Studio 5.25.2).
- CLAD LEAF scenario `orbit_scene_contract` returned `{"scenarioId":"orbit_scene_contract","status":"succeeded","target":"preview"}`.
- LEAF runtime log printed `OrbitContractScenario PASSED: 14 scene objects, daylight 14.9/12.0/9.1 at 23.5 deg, daylight arc dots 12/9/4, quiz wrong/duplicate blocked, quiz 3/3 score 3, visible knob touch drag and pinch ray 0->45->center completed, tilt gating blocks direct 23.5 and early reset, tilt lab 0 deg=12.0 h, 45 deg=4.4 h, reset 23.5 opens 40S transfer question, wrong first try recorded, correct transfer completes with 3/3 and first try OK, post-completion input ignored`.
- Preview 1 recorded end-to-end through MCP gesture injection. The Logger recorded `quiz 1 answer 0 correct score 1`, `quiz 2 answer 0 correct score 2`, `quiz 3 answer 1 correct score 3`, `tilt lab start at day 355`, `tilt lab start at day 355`, `transfer quiz start · 40S December` and `transfer answer 1 correct · lesson complete score 3 · 40S Dec 14.9 h · tiltLab 0=12.0 45=4.4 23.5=9.1`.
- Raw Preview capture was 68 seconds; the edited demo is 74 seconds including intro and outro cards.
- HUD values observed in the recording: DAY 079 MAR EQUINOX 12.0 h -> DAY 172 JUN SOLSTICE 14.9 h -> DAY 265 SEP EQUINOX 12.0 h -> DAY 355 DEC SOLSTICE 9.1 h.
- One complete orbit observed in 36-39 seconds at speed 10 days per second.
- Four gold markers scale up within 10 days of each season anchor.
- The scene-level `TapEvent` replaced the earlier `InteractionComponent` path after Preview clicks were not reaching the component; the tap position is read with `getTapPosition()`.
- No SPECS hardware was available; hardware hand-tracking gestures are implemented but unverified on device.

## Third-party and pre-existing work

- Built from the official Snap `Base Template` for Spectacles in Lens Studio 5.25.2. The template supplied the camera, lighting, device camera render target and package setup.
- The OrbitLab Root hierarchy, custom materials, HUD, all `OrbitDirector.ts` logic, the LEAF scenario, the demo cards and the narration were created for this submission.
- Lens Studio 5.25.2 with the CLAD plugin (`ls-clad` 1.2.1, `lens-studio-devs/ls-extensions` commit `9bb47986dca4a48e541104ba58ab79f13447ffb6`) was used to author and test the scene through MCP. The plugin's LEAF runtime executed `orbit_scene_contract` against Preview. See `devpost/clad-workflow.md` and `devpost/clad-evidence.md` for the exact tool sequence and the boundary between CLAD-run checks and manual verification.


## Post-recording visual and contract pass (2026-12-31)

The 74-second video was recorded before this pass. In the saved project now:

- `Earth` and `LandA`–`LandE` are parented to `EarthTilt`, so the continents visibly tilt with the axis instead of only the axis line moving.
- A 40°N latitude ring of 24 gold dots (`Lat40Dot00`–`Lat40Dot23`) sits around the globe as a child of `EarthTilt`.
- A 24-dot day/night terminator ring (`TerminatorRing` / `TerminatorDot00`–`TerminatorDot23`) is a child of `EarthAnchor` and is re-aimed at the Sun every frame.
- `OrbitDirector` exposes deterministic quiz and Tilt Lab test hooks; `OrbitContractScenario` now covers a wrong answer, a duplicate answer during feedback, 3/3 scoring, a direct center tap before both tilts, a duplicate 0° tap, an early reset, completion and a post-completion tap.
- The 0° copy says `No tilt-driven seasons` instead of `No seasons`.

The updated preview is `Docs/screenshots/preview.png`; the LEAF log and full assertion transcript are in `devpost/clad-evidence.md`.
