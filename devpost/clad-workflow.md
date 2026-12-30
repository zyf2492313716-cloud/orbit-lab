# CLAD and Lens Studio MCP workflow

Lens Studio 5.25.2 ships Snap's CLAD plugin. Its own placeholder page says "Run CLAD with your own coding agent" and points to the Lens Studio MCP server. This project followed that route: the coding agent connected to the Lens Studio MCP endpoint exposed by the running editor and used its tools directly. The plugin's built-in chat box was not used.

## How the build ran

1. Read the Learn AR skill pack's `plan-lens` workflow and wrote `devpost/design-brief.md` before touching the scene.
2. Started Lens Studio 5.25.2 from the Spectacles Base Template and connected the coding agent to the local Lens Studio MCP endpoint.
3. Used MCP tools to inspect the scene graph, create the OrbitLab Root hierarchy, create and assign the eight Unlit materials, and write `Assets/OrbitDirector.ts`.
4. Read the editor's TypeScript compilation status after script edits until it reported success, then refreshed Preview 1 and captured the live recording used in the demo video.
5. Saved the project, stopped Lens Studio, reopened it once to confirm the saved scene and materials loaded, and recorded the final preview.

## What is verified in the repo

- `Assets/Scene.scene` contains the saved hierarchy used by the recording.
- `Assets/Materials/Orbit*.mat` contains the eight materials created through the MCP session.
- `Assets/OrbitDirector.ts` is the only custom TypeScript component and compiles in Lens Studio 5.25.2.
- `devpost/build-notes.md` lists the observed HUD values and the limits of Preview verification.

The MCP endpoint is Local-only and stops with Lens Studio, so it is not exposed to judges. The saved project, preview recording and notes are the reproducible evidence.
