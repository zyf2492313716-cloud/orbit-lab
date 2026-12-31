# Orbit Lab

**Orbit Lab** is a Snap Spectacles Lens for the **Learn AR with SPECS** hackathon. It puts a Sun-centred model of Earth's tilted orbit into the room, computes daylight at 40°N from the geometry of that tilt, and turns the reason for the seasons into a short lesson you can inspect in Lens Studio Preview.

Watch the 74-second demo: https://youtu.be/Bq-W88CAj4M

Devpost submission: https://devpost.com/software/orbit-lab-m7z6qj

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
| Day 355, December solstice | What if Earth's tilt were 0°? | B · No seasons, about 12 h all year |

### Tilt Lab

After the third answer, the orbit stops at day 355 and the Tilt Lab opens on the December solstice.

- Tap or click the left third for 0°, the right third for 45°, or the centre to reset to 23.5°.
- The axis, Earth, label and daylight number update immediately.
- 0° tilt shows `Daylight 12.0 h` and `No seasons`.
- 45° tilt shows `Daylight 4.4 h` and `Extreme seasons`.
- Reset to 23.5° is gated: the user must try both 0° and 45° before the centre completes the lesson. Completion shows `LESSON COMPLETE · 3/3` with `0° -> 12.0 h · 45° -> 4.4 h · Tilt controls seasons`.

### Daylight model

`OrbitDirector.daylightHours(day, tiltDeg, latitudeDeg = 40)` maps the day through the four astronomical anchors to a piecewise solar longitude, then computes:

- solar declination `δ = tiltDeg · sin(λ)`
- hour angle `cos H = clamp(−tan φ · tan δ, −1, 1)`
- daylight `24 · acos(cos H) / π`

This gives 14.9 h at day 172, 12.0 h at days 265 and 79, and 9.1 h at day 355 with the 23.5° tilt. In the Tilt Lab at day 355 it gives 12.0 h at 0° and 4.4 h at 45°, which is the comparison the lesson asks the user to make.

## Controls

| Input | Action |
| --- | --- |
| Pinch, left or right hand | Normal play: advance one month. Quiz: left = A, right = B. Feedback: continue. Tilt Lab: left = 0°, right = 45° |
| Tap / mouse click in Preview | Normal play: advance one month. Quiz: left half = A, right half = B. Feedback: continue. Tilt Lab: left third = 0°, right third = 45°, centre = reset to 23.5° |
| Palm tap, left or right hand | Normal play: pause or resume the year. Quiz: ignored while a quiz is open. Feedback: continue. Tilt Lab: reset to 23.5° and complete once both tilts were tried |

Hardware hand-tracking gestures are wired through `GestureModule` but were not tested on physical Spectacles. The Preview recording was driven through the LEAF scenario runner and Lens Studio MCP gesture injection, which exercised the same scene-level `TapEvent` and preview state used by the lesson.

## Run it

1. Open `OrbitLab.esproj` in **Lens Studio 5.25.2** or newer.
2. Open the `Scene` scene under `Assets/Scene.scene`.
3. Connect to `Preview 1` with the **Plane** environment and press Play / Refresh Preview.
4. Let the year run. When a quiz card appears, click the left or right half of the preview to answer, then click once more during feedback to continue. In the Tilt Lab, click left for 0°, right for 45°, then centre to reset and finish.

Lens Studio may rebuild its local `Cache/` the first time it opens the project; that folder is not tracked.

## How it is built

- One TypeScript component, [`Assets/OrbitDirector.ts`](Assets/OrbitDirector.ts), owns orbital position, Earth and Moon transforms, axis tilt, marker highlight, HUD text, geometric daylight, quiz state, scoring, the Tilt Lab state machine and gesture handlers.
- [`Assets/OrbitContractScenario.ts`](Assets/OrbitContractScenario.ts) is a CLAD LEAF scenario that asserts the saved scene, the daylight numbers and the Tilt Lab transitions inside Lens Studio Preview. It is registered by [`Assets/OrbitScenarioIndex.ts`](Assets/OrbitScenarioIndex.ts).
- The scene is authored in Lens Studio from the **Spectacles Base Template**, with eight custom Unlit materials under `Assets/Materials/Orbit*.mat`.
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
Docs/screenshots/           Preview captures and CLAD evidence
Packages/                   Packages referenced by the project
```

## Verification

- Lens Studio 5.25.2 reports `TypeScript compilation succeeded`.
- CLAD LEAF scenario `orbit_scene_contract` ran against `Preview 1` and returned `{"status":"succeeded","target":"preview"}`. The runtime log printed `OrbitContractScenario PASSED: 14 scene objects, daylight 14.9/12.0/9.1 at 23.5 deg, tilt lab 0 deg=12.0 h, 45 deg=4.4 h, reset 23.5 deg completed`.
- The full 74-second Preview recording shows a 3/3 quiz run and the Tilt Lab: day 172 → 14.9 h, day 265 → 12.0 h, day 355 → 9.1 h, tilt 0° → 12.0 h, tilt 45° → 4.4 h, reset 23.5° → `LESSON COMPLETE · 3/3`. See `Docs/screenshots/tilt-lab-0deg.png`, `tilt-lab-45deg.png`, `lesson-complete.png` and `clad-leaf-evidence.png`.
- The runtime log recorded `quiz 1 answer 0 correct score 1`, `quiz 2 answer 0 correct score 2`, `quiz 3 answer 1 correct score 3`, `tilt lab start at day 355`, `tilt 0 daylight 12.0h`, `tilt 45 daylight 4.4h` and `lesson complete score 3 tiltLab 0=12.0 45=4.4 23.5=9.1`.
- Gesture handlers are type-checked and wired, but real Spectacles hand-tracked gestures remain unverified because no device was available.

## Third-party and template credits

- Built from Snap's official **Spectacles Base Template** in Lens Studio.
- Uses Lens Studio packages already referenced by the template (`UIKit`, `InteractionKit`, `Motion`, `Icons`) plus the CLAD LEAF runtime package (`Leaf.lspkg`).
- No external art or code was copied into the project. All custom scene objects, materials, TypeScript logic, LEAF scenario and video assets were created for this submission.

## Learn AR with SPECS

- Hackathon: https://learn-specs.devpost.com
- Rules: https://learn-specs.devpost.com/rules
