# CLAD and Lens Studio workflow

Orbit Lab was built in Lens Studio 5.25.2 with Snap's CLAD plugin installed. The plugin (`ls-clad` 1.2.1 from `lens-studio-devs/ls-extensions`, commit `9bb47986dca4a48e541104ba58ab79f13447ffb6`) supplied the LEAF runtime, its scenario runner and the Lens Studio MCP tool path used to compile, inject Preview gestures and read runtime logs.

This page separates what CLAD supplied from what was written by hand, and shows how the LEAF tests changed the build. The raw execution transcript is in [`clad-evidence.md`](clad-evidence.md).

## What CLAD supplied

- The `plan-lens` skill pack workflow used to write `devpost/design-brief.md` before the scene was built.
- The `specs-leaf-write-scenarios` and `specs-leaf-run-in-preview` skill docs used to lay out `Assets/OrbitContractScenario.ts`, register it in `Assets/OrbitScenarioIndex.ts` and run it from the LEAF panel.
- The LEAF runtime package (`Packages/Leaf.lspkg`) and its scene bridge (`LEAF Plugin Bridge` and `LeafIndex` objects in `Assets/Scene.scene`).
- Lens Studio MCP tools used during the build: `RecompileTypeScriptTool`, `open_leaf_panel`, `list_leaf_scenarios`, `run_leaf_scenario`, `RunAndCollectLogsTool`, `InjectPreviewGesture` and `CapturePanelScreenshotTool`.
- The LEAF scenario runner executed `orbit_scene_contract` inside Preview 1 and wrote the assertion output to the Lens Studio log.

## What was written by hand

- `Assets/OrbitDirector.ts`: the orbit, Earth/Moon transforms, tilt sign, HUD, `daylightHours`, quiz state, scoring, Tilt Lab state machine and `GestureModule` handlers.
- The OrbitLab scene hierarchy, eight custom Unlit materials, labels and HUD layout in Lens Studio.
- The LEAF scenario assertions in `Assets/OrbitContractScenario.ts`. The scenario is hand-written test code that runs on CLAD's runtime; it was not generated from a natural-language prompt.
- The demo script, intro/outro cards, narration and edited video.
- The decision to keep 40°N, the four anchor days and a 0°/45°/23.5° Tilt Lab, and all lesson copy.

CLAD did not author the lesson content or the visual design. No CLAD chat transcript is claimed here; the recorded evidence is the plugin's LEAF execution session and its runtime output.

## How the tests changed development

1. The first contract scenario only checked that nine scene objects existed and the HUD reported the lesson copy at day 79. That was too shallow to test the part judges would scrutinise, so the scenario was expanded to 14 objects and numeric checks for the new daylight formula.
2. Adding the geometric `daylightHours` model and the Tilt Lab required public test hooks (`testEnterTiltLab` and `testSelectTilt`) so LEAF could drive the tilt states without relying on screen coordinates.
3. The scenario now asserts the four anchor values (14.85 h, 12.0 h, 9.15 h), the two Tilt Lab values (12.0 h at 0°, 4.4 h at 45°) and the reset gate: trying only one tilt must not complete the lesson; trying both and resetting to 23.5° must show `LESSON COMPLETE`.
4. The numeric checks run in the same Preview scene as the Lens. They do not replace visual review: the sign of the EarthTilt rotation was checked by looking at Preview captures (June Earth on the left with the North Pole toward the Sun; December Earth on the right with the North Pole away from the Sun), and the final 68-second recording was reviewed frame by frame before the 74-second edit.

## Run sequence recorded on the build machine

All calls below went to the local Lens Studio MCP endpoint with the editor running and `Preview 1` open.

1. Recompile: `RecompileTypeScriptTool {}` returned `status: succeeded`.
2. Open the LEAF panel: `open_leaf_panel {}` returned `{"created":false,"opened":true}`.
3. List scenarios: `list_leaf_scenarios {}` returned `{"scenarios":[{"id":"orbit_scene_contract",...}],"target":"preview"}`.
4. Run: `run_leaf_scenario {"scenarioId":"orbit_scene_contract","parameters":{"__leaf__timeout_secs":"45"}}` returned `{"scenarioId":"orbit_scene_contract","status":"succeeded","target":"preview"}`.
5. The Lens Studio log then contained the `OrbitContractScenario PASSED` line quoted in `clad-evidence.md`.
6. For the demo, `RunAndCollectLogsTool` refreshed Preview 1; `InjectPreviewGesture` sent taps at normalised x positions (0.25 for A, 0.85 for B, 0.15 for 0°, 0.85 for 45°, 0.5 for continue and centre reset); the resulting Preview log confirmed `score 3` and `tiltLab 0=12.0 45=4.4 23.5=9.1`.
7. The raw capture was taken with macOS `screencapture -l <Lens Studio window id>` while the window was occluded, then cropped to the Preview panel. Audio and cards were added in a local edit; the Preview pixels themselves were not changed.

## Reproduce it

1. Open `OrbitLab.esproj` in Lens Studio 5.25.2 with the CLAD plugin installed.
2. Open `Assets/Scene.scene` and confirm `LeafIndex` is present in the Scene Hierarchy.
3. Open `Preview 1` and press Refresh.
4. Open the LEAF panel, select `orbit_scene_contract` and run it. `run_leaf_scenario` should return `succeeded`; search the Lens Studio log for `OrbitContractScenario PASSED`.
5. To reproduce the lesson manually, click through the three quiz cards, then tap left, right, centre in the Tilt Lab. The HUD should step through 12.0 h, 4.4 h and `LESSON COMPLETE · 3/3`.

## Limits

- The MCP endpoint is local to the editor and stops with Lens Studio, so it is not exposed to judges. The saved scene, scenario source, runtime transcript and screenshots are the reproducible evidence.
- No physical Spectacles were available. The Preview gesture path was exercised; real hand tracking on device is unverified.
- The daylight calculation is a classroom geometry model with piecewise solar longitude, not an ephemeris. It is intended to make the tilt relationship legible, not to predict sunrise times for a date and location.
