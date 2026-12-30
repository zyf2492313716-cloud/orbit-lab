# CLAD and Lens Studio workflow

The Learn AR with SPECS rules point builders at Snap's CLAD plugin and skill pack. This submission used the pack's `plan-lens` workflow for planning and Lens Studio 5.25.2 with the Spectacles Base Template for the build. It does not claim a recorded CLAD chat transcript or a recorded Lens Studio MCP session; the evidence included here is the saved project, compiler status, Preview recording and build notes.

## How the build ran

1. Read the Learn AR skill pack's `plan-lens` workflow and wrote `devpost/design-brief.md` before touching the scene.
2. Started Lens Studio 5.25.2 from the Spectacles Base Template and authored the OrbitLab Root hierarchy, eight Unlit materials and `Assets/OrbitDirector.ts`.
3. Opened the project in Lens Studio and read the TypeScript status until it reported `TypeScript compilation succeeded`, then refreshed Preview 1 and captured the live recording.
4. After the first blind review, added a three-question classroom layer with automatic solstice and equinox checkpoints, per-answer feedback and a final score. Replaced the earlier `InteractionComponent` path with a scene-level `TapEvent` after mouse clicks in Preview were not reaching the component.
5. Ran the full lesson in Preview with synthetic mouse clicks; the Lens Studio Logger recorded all three answers and `lesson complete score 3`. Recorded a 54-second raw Preview capture and edited the 61-second demo with voiced narration and chapter panels.
6. Saved the project, stopped Lens Studio, reopened it to confirm the saved scene and materials loaded, and recorded the final preview.

## What is verified in the repo

- `Assets/Scene.scene` contains the saved hierarchy used by the recording.
- `Assets/Materials/Orbit*.mat` contains the eight materials used in the scene.
- `Assets/OrbitDirector.ts` is the only custom TypeScript component and compiles in Lens Studio 5.25.2.
- `devpost/build-notes.md` lists the observed HUD values, the quiz answers, the Logger output and the limits of Preview verification.
- `docs/screenshots/` contains a captured frame of the quiz checkpoint and the lesson-complete state.

The MCP endpoint, when enabled in Lens Studio, is local-only and stops with the editor, so it is not exposed to judges. The saved project, preview recording and notes are the reproducible evidence.
