# Orbit Lab

**Orbit Lab** is a Snap Spectacles Lens for the **Learn AR with SPECS** hackathon. It puts a Sun-centred model of Earth's tilted orbit into the room, computes daylight at 40°N from the geometry of that tilt, and turns the reason for the seasons into a short lesson you can inspect in Lens Studio Preview.

Watch the 2:25 walkthrough built from fresh Preview captures and the recorded LEAF run: https://youtu.be/XdfgIVQVHm8

Devpost submission: https://devpost.com/software/orbit-lab-m7z6qj

Teacher notes, age band, lesson sequence and accessibility guidance: [`Docs/teacher-guide.md`](Docs/teacher-guide.md).

## What it does

- A warm amber Sun sits at the centre of a tilted orbital plane traced by 36 cyan dots.
- Earth travels a full orbit in about 36 seconds while keeping its **23.5° axial tilt**, shown with a warm-white axis line.
- The Earth is built from a blue sphere, five green land patches and a white polar cap, with the Moon orbiting it on a ring of 14 dots.
- Four gold markers sit at the March, June, September and December positions and swell when Earth passes within 10 days of each one.
- The HUD reads the current day, season and length of daylight at 40°N, driven by the geometric formula in `OrbitDirector.daylightHours`:
  - `DAY 079 · MAR EQUINOX · 12.0 h`
  - `DAY 172 · JUN SOLSTICE · 14.9 h`
  - `DAY 265 · SEP EQUINOX · 12.0 h`
  - `DAY 355 · DEC SOLSTICE · 9.1 h`
- A classroom layer pauses the year at the June solstice, September equinox and December solstice with three multiple-choice questions. Each answer gets immediate feedback, the score stays visible, and the lesson ends at the Tilt Lab.

| Checkpoint | Question | Correct answer |
| --- | --- | --- |
| Day 172, June solstice | Why 14.9 h at 40°N? | A · North Pole tilts toward Sun |
| Day 265, September equinox | What happens at 40°N today? | A · Day and night are nearly equal |
| Day 355, December solstice | What if Earth's tilt were 0°? | B · No tilt: about 12 h all year |

### Tilt Lab

After the third answer, the orbit stops at day 355 and the Tilt Lab opens on the December solstice.

- A visible tilt knob appears on a tick-marked track beside Earth. Drag the knob left or right, or pinch and move your hand along the track; the knob follows continuously and magnetically snaps at 0°, 23.5° and 45°.
- The axis, Earth, label and daylight number update as the tilt changes. The 24 dots around the 40°N latitude ring split into bright day-side dots and smaller, dim night-side dots that stay visible for inspection, with `12 / 9 / 4` bright dots at `0° / 23.5° / 45°`, matching the daylight fraction.
- 0° tilt shows `12.0 h` and `No tilt-driven seasons`.
- 45° tilt shows `Daylight 4.4 h` and `Extreme seasons`.
- Reset to 23.5° is gated: the user must try both 0° and 45° first. Once both are tried, dragging the knob to the centre snaps to 23.5° and releasing within 2.6° completes the lesson (`CENTER 23.5° · RELEASE TO FINISH`). Releasing at 23.5° opens a scored hemisphere transfer question at the same December solstice: `TRANSFER · STILL DECEMBER · 40°S` / `What daylight at 40°S?` with `TAP LEFT = A · RIGHT = B` and choices `A 9.1 h · B 14.9 h`. The first attempt is recorded; completing shows `LESSON COMPLETE · 3/3` with `0° -> 12.0 h · 45° -> 4.4 h` and `40°S in Dec -> 14.9 h · first try OK` (or `first try missed · answer 14.9 h`).

### Daylight model

`OrbitDirector.daylightHours(day, tiltDeg, latitudeDeg = 40)` maps the day through the four astronomical anchors to a piecewise solar longitude, then computes:

- solar declination `δ = asin(sin(tiltDeg) · sin(λ))`
- hour angle `cos H = clamp(−tan φ · tan δ, −1, 1)`
- daylight `24 · acos(cos H) / π`

This gives 14.9 h at day 172, 12.0 h at days 265 and 79, and 9.1 h at day 355 with the 23.5° tilt. In the Tilt Lab at day 355 it gives 12.0 h at 0° and 4.4 h at 45°, which is the comparison the lesson asks the user to make. The same model transfers to the southern hemisphere: at 40°S on day 355 it gives 14.85 h, and the LEAF contract asserts that value alongside the 40°N cases.

## Controls

| Input | Action |
| --- | --- |
| Drag the visible knob with mouse/touch | Tilt Lab: scrub tilt continuously between 0° and 45°; release at an endpoint or near centre to snap |
| Pinch and move along the tilt track | Normal play: advance one month. Quiz: left hand = A, right hand = B. Feedback: continue. Tilt Lab: grab the knob and move it along the track |
| Tap / mouse click in Preview | Normal play: advance one month. Quiz: left half = A, right half = B. Feedback: continue. Tilt Lab: ignored (the knob owns the tilt). Transfer: left = A, right = B |
| Palm tap, left or right hand | Normal play: pause or resume the year. Quiz: ignored while a quiz is open. Feedback: continue. Tilt Lab: reset to 23.5° (opens the transfer question once both 0° and 45° were tried). Transfer: ignored |

Hardware hand-tracking gestures are wired through `GestureModule` but were not tested on physical Spectacles. The Preview run was driven through Lens Studio MCP gesture injection plus the same `TouchStart`/`TouchMove`/`TouchEnd` handlers used by the knob; the LEAF scenario also exercises the knob projection, drag and pinch ray contracts directly.

## Run it

1. Open `OrbitLab.esproj` in **Lens Studio 5.25.2** or newer.
2. Open the `Scene` scene under `Assets/Scene.scene`.
3. Connect to `Preview 1` with the **Plane** environment and press Play / Refresh Preview.
4. Let the year run. When a quiz card appears, click the left or right half of the preview to answer. Wait five seconds for feedback to advance. In the Tilt Lab, drag the visible knob to 0° and 45°, then drag back to the centre and release to finish.

Lens Studio may rebuild its local `Cache/` the first time it opens the project; that folder is not tracked.

## How it is built

- One TypeScript component, [`Assets/OrbitDirector.ts`](Assets/OrbitDirector.ts), owns orbital position, Earth and Moon transforms, axis tilt, marker highlight, HUD text, geometric daylight, quiz state, scoring, the Tilt Lab state machine and gesture handlers.
- [`Assets/OrbitContractScenario.ts`](Assets/OrbitContractScenario.ts) is a CLAD LEAF scenario that asserts the saved scene, the daylight numbers and the Tilt Lab transitions inside Lens Studio Preview. It is registered by [`Assets/OrbitScenarioIndex.ts`](Assets/OrbitScenarioIndex.ts).
- The scene is authored in Lens Studio from the **Spectacles Base Template**, with custom Unlit materials under `Assets/Materials` (`Orbit*.mat`, `SunMat.mat`, `TiltKnobMat.mat` and `TiltTrackMat.mat`). The Tilt Lab handle, track, ticks and 24 `Lat40Dot*` ring markers are scene objects built through the CLAD virtual-scene tool.
- Lens Studio 5.25.2's CLAD plugin (`ls-clad` 1.2.1) provided the MCP tool path and the LEAF scenario runner used during development. See [`devpost/clad-workflow.md`](devpost/clad-workflow.md) and [`devpost/clad-evidence.md`](devpost/clad-evidence.md).
- Planning and build notes are in [`devpost/design-brief.md`](devpost/design-brief.md) and [`devpost/build-notes.md`](devpost/build-notes.md).

## Repo layout

```
OrbitLab.esproj             Lens Studio project descriptor
Assets/
  Scene.scene               Saved Lens Studio scene, including the LeafIndex object
  OrbitDirector.ts          Animation, HUD, daylight model, quiz and Tilt Lab logic
  OrbitContractScenario.ts  CLAD LEAF contract scenario
  OrbitScenarioIndex.ts     LEAF scenario registry
  Materials/Orbit*.mat      Custom Unlit materials
devpost/                    Learn AR skill-pack planning and build notes
Docs/screenshots/           Preview captures: day-part orbits, Tilt Lab 0/23.5/45°, completion and CLAD evidence
Packages/                   Packages referenced by the project
```

## Verification

- Lens Studio 5.25.2 reports `TypeScript compilation succeeded` after the exact-declination, framing and bright/dim ring update.
- CLAD LEAF scenario `orbit_scene_contract` ran against `Preview 1` at 17:20 local and returned `{"status":"succeeded","target":"preview"}`. The runtime log printed `OrbitContractScenario PASSED: 14 scene objects, daylight 14.9/12.0/9.1 at 23.5 deg, daylight arc dots 12/9/4, quiz wrong/duplicate blocked, quiz 3/3 score 3, visible knob touch drag and pinch ray 0->45->center completed, tilt gating blocks direct 23.5 and early reset, tilt lab 0 deg=12.0 h, 45 deg=4.4 h, reset 23.5 opens 40S transfer question, wrong first try recorded, correct transfer completes with 3/3 and first try OK, post-completion input ignored`.
- Preview screenshots in `Docs/screenshots/` show the Tilt Lab start at 23.5° (`9.1 h`), 0° (`12.0 h`), 45° (`4.4 h`), the 40°S transfer question (`tilt-lab-transfer.png`) and the first-try completion (`lesson-complete.png`). The Tilt Lab re-centres the scene so Earth, the full 0°–45° track and the 45° label stay inside the frame, while bright and dim dots expose the day/night side split.
- The MCP-driven Preview run recorded `quiz 1 answer 0 correct score 1`, `quiz 2 answer 0 correct score 2`, `quiz 3 answer 1 correct score 3`, `tilt lab start at day 355` `transfer quiz start · 40S December`, `transfer answer 1 correct · lesson complete score 3 · 40S Dec 14.9 h · tiltLab 0=12.0 45=4.4 23.5=9.1`.
- Gesture handlers are type-checked and wired, but real Spectacles hand-tracked gestures remain unverified because no device was available.

## Third-party and template credits

- Built from Snap's official **Spectacles Base Template** in Lens Studio.
- Uses Lens Studio packages already referenced by the template (`UIKit`, `InteractionKit`, `Motion`, `Icons`) plus the CLAD LEAF runtime package (`Leaf.lspkg`).
- No external art or code was copied into the project. All custom scene objects, materials, TypeScript logic, LEAF scenario and video assets were created for this submission.

## Learn AR with SPECS

- Hackathon: https://learn-specs.devpost.com
- Rules: https://learn-specs.devpost.com/rules
