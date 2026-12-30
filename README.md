# Orbit Lab

**Orbit Lab** is a Snap Spectacles Lens for the **Learn AR with SPECS** hackathon. It puts a Sun-centred model of Earth's tilted orbit into the room and turns the reason for the seasons into something you can walk around and inspect in Lens Studio Preview.

Watch the 56-second demo: https://youtu.be/l3JaMp4sp0A

Devpost submission: https://devpost.com/software/orbit-lab-m7z6qj

## What it does

- A warm amber Sun sits at the centre of a tilted orbital plane traced by 36 cyan dots.
- Earth travels a full orbit in about 36 seconds while keeping its **23.5° axial tilt**, shown with a warm-white axis line.
- The Earth is built from a blue sphere, five green land patches and a white polar cap, with the Moon orbiting it on a ring of 14 dots.
- Four gold markers sit at the March, June, September and December positions and swell when Earth passes within 10 days of each one.
- A HUD reads the current day, season and length of daylight at 40°N, stepping through:
  - `DAY 079 · MAR EQUINOX · 12.0 h`
  - `DAY 172 · JUN SOLSTICE · 14.9 h`
  - `DAY 265 · SEP EQUINOX · 12.1 h`
  - `DAY 355 · DEC SOLSTICE · 9.1 h`

## Controls

| Input | Action |
| --- | --- |
| Pinch (left or right hand) | Advance the model by one month |
| Palm tap (left or right hand) | Pause or resume the automatic year |
| Tap / mouse click on the OrbitDirector object | Advance one month in Interactive Preview |

Hardware hand tracking is implemented but was not tested on physical Spectacles. The mouse/tap path is the fallback for Preview.

## Run it

1. Open `OrbitLab.esproj` in **Lens Studio 5.25.2** or newer.
2. Open the `Scene` scene under `Assets/Scene.scene`.
3. Connect to `Preview 1` with the **Plane** environment and press Play / Refresh Preview.
4. Let the year run, or click the scene to step through a month.

Lens Studio may rebuild its local `Cache/` the first time it opens the project; that folder is not tracked.

## How it is built

- One TypeScript component, [`Assets/OrbitDirector.ts`](Assets/OrbitDirector.ts), owns the animation: orbital position, Earth and Moon transforms, axis tilt, marker highlight, HUD text, daylight formula and gesture handlers.
- The scene is authored in Lens Studio using the **Spectacles Base Template**, with eight custom Unlit materials under `Assets/Materials/Orbit*.mat`.
- The project was driven through Lens Studio MCP tools and TypeScript live compilation. Lens Studio 5.25.2's CLAD plugin exposes that MCP route for third-party coding agents; see [`devpost/clad-workflow.md`](devpost/clad-workflow.md).
- Planning and build notes for the hackathon are in [`devpost/design-brief.md`](devpost/design-brief.md) and [`devpost/build-notes.md`](devpost/build-notes.md).

## Repo layout

```
OrbitLab.esproj          Lens Studio project descriptor
Assets/
  Scene.scene            Saved Lens Studio scene
  OrbitDirector.ts       Animation, HUD and gesture logic
  Materials/Orbit*.mat   Custom Unlit materials
devpost/                 Learn AR skill-pack planning and build notes
docs/screenshots/        Preview capture used in the submission
Packages/                Packages referenced by the project
```

## Verification

- Lens Studio 5.25.2 reports `TypeScript compilation succeeded`.
- Preview 1 was recorded for 39 seconds and the demo was cut from that capture; the recording shows the full orbit from March equinox through June solstice, September equinox, December solstice and back to spring.
- HUD values, season marker highlights, Earth/Moon motion, axis tilt and material setup were checked in Preview.
- Gesture handlers are type-checked and wired, but real Spectacles hand-tracked gestures remain unverified because no device was available.

## Third-party and template credits

- Built from Snap's official **Spectacles Base Template** in Lens Studio.
- Uses Lens Studio packages already referenced by the template (`UIKit`, `InteractionKit`, `Motion`, `Icons`).
- No external code or art was copied into the project. All custom scene objects and TypeScript logic were created for this submission during the hackathon period.

## Learn AR with SPECS

- Hackathon: https://learn-specs.devpost.com
- Rules: https://learn-specs.devpost.com/rules
