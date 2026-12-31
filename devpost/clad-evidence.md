# CLAD LEAF evidence

This page records the CLAD plugin and LEAF scenario session that verified Orbit Lab in Lens Studio 5.25.2. It is a runtime session log and tool transcript, not a chat transcript.

## Versions and identifiers

| Item | Value |
| --- | --- |
| Lens Studio | 5.25.2.26120502 |
| CLAD plugin | `ls-clad` 1.2.1 |
| Plugin source | `lens-studio-devs/ls-extensions`, commit `9bb47986dca4a48e541104ba58ab79f13447ffb6` |
| LEAF runtime | `Packages/Leaf.lspkg`, with `LEAF Plugin Bridge` and `LeafIndex` in `Assets/Scene.scene` |
| Scenario | `orbit_scene_contract` in `Assets/OrbitContractScenario.ts` |
| Registry | `Assets/OrbitScenarioIndex.ts` |
| Target | `preview` (`Preview 1`) |

SHA-256 of the files used for the final run:

```
50945dca759479161580ae96c18e803b05ab7c4a92732ddb06117d88cadc9abe  Assets/Scene.scene
d6676a0d9bd297d173da2c10b1264cd6bc6e313e48e649ea4a7243f44cdc2ce4  Assets/OrbitDirector.ts
8da17f65bfb5e12ab6b562205acc26a20e9742754a315acb51ccf508cb0d40c9  Assets/OrbitContractScenario.ts
53da4fd14586be3e15c811f2de6468f112a98551780762776e0852af824b6f9a  Assets/OrbitScenarioIndex.ts
```

![CLAD LEAF evidence screenshot](../Docs/screenshots/clad-leaf-evidence.png)

The figure above combines the Lens Studio window after the run (Scene Hierarchy with `LeafIndex`, the LEAF panel tab and the saved `LESSON COMPLETE` state) with the runtime log lines below. The log excerpt is copied verbatim from `LensStudioLog-2026-12-31-01-49-32-820-07cc0.txt`.

## MCP tool calls and responses

The Lens Studio MCP endpoint was called locally while the editor was running. These are the final responses from the saved project.

`RecompileTypeScriptTool {}`

```json
{"status": "succeeded"}
```

`open_leaf_panel {}`

```json
{"created": false, "opened": true}
```

`list_leaf_scenarios {}`

```json
{
  "ensembleDiscovery": "answered",
  "scenarios": [
    {
      "config": {
        "__leaf__diagnostic_policy": "fallback",
        "__leaf__diagnostic_report_duration_ms": "-1",
        "__leaf__disable_user_input": "true",
        "__leaf__log_level": "INFO",
        "__leaf__timeout_secs": "600"
      },
      "id": "orbit_scene_contract"
    }
  ],
  "target": "preview"
}
```

`run_leaf_scenario {"scenarioId":"orbit_scene_contract","parameters":{"__leaf__timeout_secs":"45"}}`

```json
{"scenarioId": "orbit_scene_contract", "status": "succeeded", "target": "preview"}
```

## Scenario result transcript (negative paths included)

`OrbitContractScenario.ts` checks the 14 named scene objects, the daylight function at the four anchors, the quiz score path, duplicate input, the Tilt Lab gate and post-completion taps. The final LEAF run (`run_leaf_scenario {"scenarioId":"orbit_scene_contract","onDevice":false}`, 2026-12-31 13:06:57) printed:

```
[Assets/OrbitDirector.ts:266] OrbitLab tilt lab start at day 355
[Assets/OrbitDirector.ts:220] OrbitLab quiz 1 answer 1 wrong score 0
[Assets/OrbitDirector.ts:220] OrbitLab quiz 1 answer 0 correct score 1
[Assets/OrbitDirector.ts:220] OrbitLab quiz 2 answer 0 correct score 2
[Assets/OrbitDirector.ts:220] OrbitLab quiz 3 answer 1 correct score 3
[Assets/OrbitDirector.ts:266] OrbitLab tilt lab start at day 355
[Assets/OrbitDirector.ts:301] OrbitLab tilt 0 daylight 12.0h
[Assets/OrbitDirector.ts:301] OrbitLab tilt 0 daylight 12.0h
[Assets/OrbitDirector.ts:301] OrbitLab tilt 45 daylight 4.4h
[Assets/OrbitDirector.ts:311] OrbitLab lesson complete score 3 tiltLab 0=12.0 45=4.4 23.5=9.1
[Assets/OrbitContractScenario.ts:137] OrbitContractScenario PASSED: 14 scene objects, daylight 14.9/12.0/9.1 at 23.5 deg, quiz wrong/duplicate blocked, quiz 3/3 score 3, tilt gating blocks direct 23.5 and early reset, tilt lab 0 deg=12.0 h, 45 deg=4.4 h, reset 23.5 deg completed, post-completion tap ignored
[DefaultLeafScenarioManager] PASSED: orbit_scene_contract
```

The first `answer 1 wrong score 0` is the negative-path probe; the duplicate tap during feedback is ignored and does not appear in the log. The three following answers build 3/3 before the Tilt Lab opens. The second `tilt 0` line is the duplicate-tap probe; it leaves the visited flag true and completion false.

Log: `/Users/zyfz/Library/Preferences/Snap/Lens Studio/logs/LensStudioLog-2026-12-31-01-49-32-820-07cc0.txt` lines 5147–5156. SHA-256: `42ba27f24d19de775d84b87421f0fbcba42630e01892bbd1e387cfd41e55b510`.

## End-to-end Preview run (the recorded lesson)

The 74-second demo was recorded from a fresh `Preview 1` session driven through the same MCP endpoint with `InjectPreviewGesture`. The Preview log for that run reads:

```
[Assets/OrbitDirector.ts:190] OrbitLab quiz 1 start at day 172
[Assets/OrbitDirector.ts:218] OrbitLab quiz 1 answer 0 correct score 1
[Assets/OrbitDirector.ts:190] OrbitLab quiz 2 start at day 265
[Assets/OrbitDirector.ts:218] OrbitLab quiz 2 answer 0 correct score 2
[Assets/OrbitDirector.ts:190] OrbitLab quiz 3 start at day 355
[Assets/OrbitDirector.ts:218] OrbitLab quiz 3 answer 1 correct score 3
[Assets/OrbitDirector.ts:264] OrbitLab tilt lab start at day 355
[Assets/OrbitDirector.ts:299] OrbitLab tilt 0 daylight 12.0h
[Assets/OrbitDirector.ts:299] OrbitLab tilt 45 daylight 4.4h
[Assets/OrbitDirector.ts:309] OrbitLab lesson complete score 3 tiltLab 0=12.0 45=4.4 23.5=9.1
```

The raw capture was 68 seconds. The final video is 74 seconds after adding a 4.6-second intro card, a 4.4-second outro card and narration; the Preview pixels were only cropped and placed beside the side panel. Video: https://youtu.be/Bq-W88CAj4M

## What the scenario asserts

- 14 scene objects exist under `OrbitLab Root`, including `EarthTilt`, `LabelTilt`, `HudTitle`, `HudSubtitle`, `HudDay`, `HudHint` and `OrbitDirector`.
- `daylightHours(172, 23.5)` is 14.85 ± 0.1 h; `daylightHours(265, 23.5)` is 12.0 ± 0.1 h; `daylightHours(355, 23.5)` is 9.15 ± 0.1 h.
- `daylightHours(355, 0)` is 12.0 ± 0.1 h; `daylightHours(355, 45)` is 4.4 ± 0.1 h.
- 3 quiz questions score 3/3 on A, A, B; a wrong answer scores 0 and a duplicate tap during feedback is ignored.
- Entering the Tilt Lab sets day 355, pauses the orbit and shows the Tilt Lab subtitle and hint.
- Selecting 0° shows `12.0 h` and `No tilt-driven seasons`; selecting 45° shows `4.4 h` and `Extreme seasons`.
- A direct tap on center 23.5° does not complete; a duplicate 0° tap does not change state; reset to 23.5° before trying both tilts is blocked; after trying both, releasing at 23.5° opens the 40°S transfer question instead of completing immediately.
- The 40°S transfer question accepts a wrong first answer, records `first try missed`, then the correct answer completes the lesson with `3/3`, `12.0 h`, `4.4 h`, `14.9 h` and `first try OK`; input after completion is ignored.

## Visual scene pass (2026-12-31)

- `Earth` and `LandA`–`LandE` are now children of `EarthTilt`; before this pass only the axis line rotated, so the globe did not visibly change tilt. In the Tilt Lab the continents and 40°N ring now rotate with the axis.
- `Lat40Dot00`–`Lat40Dot23` are 24 gold dots on the 40°N latitude circle, children of `EarthTilt` at a radius of 2.36 from Earth's centre. They mark the latitude used in every HUD daylight readout.
- `TerminatorRing` is a child of `EarthAnchor` holding `TerminatorDot00`–`TerminatorDot23` in a circle; `OrbitDirector` calls `quat.lookAt` toward the Sun every frame so the day/night boundary stays perpendicular to the Earth–Sun line.
- `Docs/screenshots/preview.png` was recaptured from `Preview 1` after the pass. The 74-second YouTube build predates this visual pass and still shows the earlier plain globe and the earlier "No seasons" wording; the current build says "No tilt-driven seasons".

## Reproduce

1. Install the CLAD plugin (`ls-clad` 1.2.1) and open `OrbitLab.esproj` in Lens Studio 5.25.2.
2. Open `Assets/Scene.scene`; confirm `LeafIndex` appears in the Scene Hierarchy.
3. Open `Preview 1`, let it compile and press Refresh.
4. Open the LEAF panel (or call `open_leaf_panel`), select `orbit_scene_contract` and run it. Expected tool response: `{"scenarioId":"orbit_scene_contract","status":"succeeded","target":"preview"}`.
5. Search the Lens Studio log for `OrbitContractScenario PASSED: 14 scene objects, daylight 14.9/12.0/9.1 at 23.5 deg, daylight arc dots 12/9/4, quiz wrong/duplicate blocked, quiz 3/3 score 3, visible knob touch drag and pinch ray 0->45->center completed, tilt gating blocks direct 23.5 and early reset, tilt lab 0 deg=12.0 h, 45 deg=4.4 h, reset 23.5 opens 40S transfer question, wrong first try recorded, correct transfer completes with 3/3 and first try OK, post-completion input ignored`.


## 40°S transfer update (2026-12-31 17:20–17:35 local)

The Tilt Lab now ends with a scored transfer question before the completion screen. The updated LEAF run at 17:20:58 returned `status: succeeded` and printed:

```
[Assets/OrbitDirector.ts:511] OrbitLab transfer quiz start · 40S December
[Assets/OrbitDirector.ts:523] OrbitLab transfer answer 1 correct · lesson complete score 0 · 40S Dec 14.9 h · tiltLab 0=12.0 45=4.4 23.5=9.1
[Assets/OrbitDirector.ts:511] OrbitLab transfer quiz start · 40S December
[Assets/OrbitDirector.ts:523] OrbitLab transfer answer 1 correct · lesson complete score 3 · 40S Dec 14.9 h · tiltLab 0=12.0 45=4.4 23.5=9.1
[Assets/OrbitContractScenario.ts:242] OrbitContractScenario PASSED: 14 scene objects, daylight 14.9/12.0/9.1 at 23.5 deg, daylight arc dots 12/9/4, quiz wrong/duplicate blocked, quiz 3/3 score 3, visible knob touch drag and pinch ray 0->45->center completed, tilt gating blocks direct 23.5 and early reset, tilt lab 0 deg=12.0 h, 45 deg=4.4 h, reset 23.5 opens 40S transfer question, wrong first try recorded, correct transfer completes with 3/3 and first try OK, post-completion input ignored
```

The first transfer line is the negative-path probe: answering `9.1 h` first is recorded as a miss and the completion screen teaches `14.9 h`. A fresh Preview run at 17:35 drove the three quizzes, both tilt endpoints and the centre snap through MCP gesture injection, then answered the transfer question:

```
[Assets/OrbitDirector.ts:511] OrbitLab transfer quiz start · 40S December
[Assets/OrbitDirector.ts:523] OrbitLab transfer answer 1 correct · lesson complete score 3 · 40S Dec 14.9 h · tiltLab 0=12.0 45=4.4 23.5=9.1
```

Raw log lines: `/Users/zyfz/Library/Preferences/Snap/Lens Studio/logs/LensStudioLog-2026-12-31-01-49-32-820-07cc0.txt` lines 10351–10363 and 11203–11212. The matching captures are `Docs/screenshots/tilt-lab-transfer.png` and `Docs/screenshots/lesson-complete.png`.

## Limits

- No physical Spectacles were available; all evidence is from Lens Studio Preview.
- The MCP endpoint is local and stops with Lens Studio. The saved project, scenario source and this transcript are the durable evidence.
- `testEnterTiltLab`, `testSelectTilt`, `testResetLesson`, `testEnterQuiz`, `testAnswerQuiz`, `testFinishFeedback` and `testState` are public test hooks on `OrbitDirector`; they call the same lesson methods used by tap and pinch handlers and expose state only for the contract scenario.
