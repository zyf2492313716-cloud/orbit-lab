---
status: approved
---

# Design brief: Orbit Lab

> Build update (Dec 31, 2026): this brief is kept as the original planning document. The final Lens adds the geometric daylight model, a zero-tilt third question and the Tilt Lab; the Preview click path now uses a scene-level `TapEvent` rather than `InteractionComponent`. See `README.md` and `devpost/build-notes.md` for the current behaviour and `devpost/clad-evidence.md` for the LEAF test evidence.

## The one spatial moment
Standing in a room, the user sees a Sun-centred model of Earth's orbit about arm's length away and slightly below eye level. Earth travels around the Sun with its axis tilted 23.5°, the Moon circles Earth, and a compact HUD reads out the current day, season and length of daylight at 40°N. A pinch moves the model one month forward; a palm tap pauses or resumes the year.

## Why it belongs on glasses
- Uses: draws in the world / leaves your body free
- Why it's better than the phone or laptop version: the orbit is a physical, three-dimensional diagram the user can walk around and inspect from any side while keeping both hands free. The moving Earth, tilted axis and seasonal markers make an abstract idea legible in the room rather than behind a screen.

## Product or overlay
- Type: product: the virtual thing is the experience
- What the real version would sense: nothing
- Stand-in for the preview: none needed

## Where things live
- Where the user is looking during the main task: straight ahead at the orbital plane, roughly 1–2 metres away and slightly below eye level.
- OrbitLab Root: sits at 68 cm forward, 9 cm below the camera origin, holding the whole diagram at roughly 30 cm across.
- Sun and SunHalo: at the centre of the orbital plane, rendered as a warm amber sphere with a soft additive halo.
- Orbit plane: flattened ellipse tilted 66° about X, traced with 36 small cyan dots at radius 15 cm; four larger gold markers sit at March, June, September and December positions.
- Earth and Moon: Earth is a 4.6 cm-radius blue sphere with five green continent patches, a white polar cap and a warm-white axis line tilted 23.5°. It is parented to EarthAnchor, which follows the orbit; the Moon (1.5 cm radius) orbits Earth on a 4.3 cm ring with 14 small dots.
- HUD: a title pill `ORBIT LAB`, subtitle `WHY EARTH HAS SEASONS`, a live status pill `DAY 0xx · <season>\nSunlight at 40°N · x.x h`, and a two-line gesture hint pill fixed in front of the user at the top and bottom of the view.

## Hands and input
- Pinch (left or right hand): advance the model by one month (30.44 days) via `GestureModule.getPinchDownEvent`.
- Palm tap (left or right hand): toggle play/pause via `GestureModule.getPalmTapDownEvent`.
- Tap / mouse click on the OrbitDirector object: also advances one month via `InteractionComponent.onTap`, so the flow can be exercised in Interactive Preview.
- Targets are big and highlight when aimed at.

## When things show
- Title and subtitle: always visible at the top of the view, compact enough not to cover the orbit.
- Status pill: always visible below the orbit; updates day, season and daylight hours every frame.
- Gesture hint: always visible at the bottom; switches between `PALM TAP PAUSE` and `PALM TAP RESUME`.
- Four gold season markers: scale up when Earth is within 10 days of a solstice or equinox, otherwise settle to 0.88× scale.
- If something needs attention out of view: none; the whole model stays inside the central view.

## Done criteria
Each one can be checked in Lens Studio's preview.
1. Opening the project and refreshing `Preview 1` shows the grey Plane environment with `ORBIT LAB` title, `WHY EARTH HAS SEASONS` subtitle and the orange Sun at the centre.
2. Earth completes a full tilted orbit in about 36 seconds, passing the four gold markers in order while the axis keeps its 23.5° tilt.
3. The status pill steps through `DAY 079 · MAR EQUINOX · 12.0 h`, `DAY 172 · JUN SOLSTICE · 14.9 h`, `DAY 265 · SEP EQUINOX · 12.1 h` and `DAY 355 · DEC SOLSTICE · 9.1 h`.
4. A pinch (or a click in Interactive Preview) advances the status pill by one month.
5. A palm tap toggles between `PALM TAP PAUSE` and `PALM TAP RESUME`; when paused the day counter stops advancing.

## Out of scope
- Real-time ephemeris, other planets, eclipses or moon phases beyond the decorative orbiting Moon.
- Voice input, multiplayer, eye tracking, custom two-hand gestures or hand-speed gestures.
- Reading or recording people or the real room.

## Risks and open questions
- Standalone hand-gesture events (`getPinchDownEvent`, `getPalmTapDownEvent`) can only be truly exercised with hand tracking or gesture emulation; the click/tap path is the mouse-accessible fallback in interactive preview.
- Real-glasses comfort over long sessions and physical hand-tracking range are unverified.

## Build notes for CLAD
- Build for SPECS so it runs and can be demonstrated in Lens Studio's preview. No SPECS device is available.
- Use a small number of large, bright controls and keep the model in the central view.
- Text is light on subtle navy pills; the scene uses the neutral Plane preview background so the orbit and labels stay readable.
- Get the basic orbit working first, then add the Moon, axis, land patches and season highlight.
- Verify with Lens Studio preview and runtime logs; gesture paths that need hardware are marked unproven.

## After the build: judge it
1. **Does it work?** Observed in Lens Studio Preview 1: full orbit, day/season/sunlight HUD, season marker highlights, axis tilt and Moon motion all run. Gesture events are bound in `OrbitDirector.ts` but hardware gestures remain unproven.
2. **Walk around it.** Open Preview 1 in Interactive mode and look from front/side; the orbit is a tilted ellipse in 3D with labels on the front plane.
3. **Ask the three questions.** It draws Earth's tilt and seasons into the room; it frees both hands; a phone animation would lose the walk-around 3D presence.
4. **Check comfort.** All key labels sit inside the central view; title at 16 cm and status pill at −12.7 cm local stay clear of the orbit.
5. **Label what you know.** Logic proven: orbit geometry, day labels, daylight calculation, marker highlight and HUD updates. Feel unproven: comfort and gesture recognition on real Spectacles.
6. **Fix with design notes, not code.** Done during build: moved the scene lower, enlarged HUD text, removed overlapping season labels, switched preview background to Plane, added soft pill backgrounds.
7. **Submit.** Recorded a 55-second demo under two minutes, public on YouTube; repo contains the Lens Studio project and this `devpost/` folder.
