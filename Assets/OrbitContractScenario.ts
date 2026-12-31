import {Scenario} from "Leaf.lspkg/Scenarios/scenario/Scenario"
import {ScenarioConfig} from "Leaf.lspkg/Scenarios/scenario/ScenarioConfig"
import {expect} from "Leaf.lspkg/Utils/common/Expect"
import {findSceneObjectByName, waitUntil} from "Leaf.lspkg/Utils/common/Utils"
import {OrbitDirector} from "OrbitDirector"

function textOf(name: string): string {
    const obj = findSceneObjectByName(name)
    expect(obj, `missing scene object ${name}`).toBeTruthy()
    const comp = obj!.getComponent("Component.Text") as Text
    expect(comp, `missing Text component on ${name}`).toBeTruthy()
    return comp.text
}

@component
export class OrbitSceneContractScenario extends Scenario {
    async run(_config?: ScenarioConfig): Promise<void> {
        await waitUntil(() => {
            const title = findSceneObjectByName("HudTitle")
            return title !== undefined && textOf("HudDay").indexOf("DAY") >= 0
        }, 5000, () => "Orbit HUD did not become ready")

        const names = ["OrbitLab Root", "HudTitle", "HudDay", "HudSubtitle", "HudHint",
            "MarkerDec", "MarkerMar", "MarkerJun", "MarkerSep", "EarthAnchor", "EarthTilt",
            "LabelTilt", "Moon", "OrbitDirector"]
        for (const name of names) {
            expect(findSceneObjectByName(name), `missing scene object ${name}`).toBeTruthy()
        }

        expect(textOf("HudTitle").indexOf("ORBIT LAB") >= 0, "title missing ORBIT LAB").toBeTruthy()
        expect(textOf("HudDay").indexOf("Sunlight at 40") >= 0, "day readout missing sunlight line").toBeTruthy()
        expect(textOf("HudSubtitle").indexOf("North Pole") >= 0, "lesson subtitle missing North Pole").toBeTruthy()
        expect(textOf("HudHint").indexOf("PINCH") >= 0, "hint missing PINCH").toBeTruthy()

        // Scientific model: geometric daylight from solar declination and latitude.
        const june = OrbitDirector.daylightHours(172, 23.5, 40)
        const equinox = OrbitDirector.daylightHours(265, 23.5, 40)
        const december = OrbitDirector.daylightHours(355, 23.5, 40)
        const flat = OrbitDirector.daylightHours(355, 0, 40)
        const steep = OrbitDirector.daylightHours(355, 45, 40)
        const southDecember = OrbitDirector.daylightHours(355, 23.5, -40)
        expect(Math.abs(june - 14.85) < 0.1, `june daylight ${june}`).toBeTruthy()
        expect(Math.abs(equinox - 12.0) < 0.1, `equinox daylight ${equinox}`).toBeTruthy()
        expect(Math.abs(december - 9.15) < 0.1, `december daylight ${december}`).toBeTruthy()
        expect(Math.abs(flat - 12.0) < 0.1, `0-degree daylight ${flat}`).toBeTruthy()
        expect(Math.abs(steep - 4.4) < 0.1, `45-degree daylight ${steep}`).toBeTruthy()
        expect(Math.abs(southDecember - 14.85) < 0.1, `south 40-degree December daylight ${southDecember}`).toBeTruthy()

        const directorObj = findSceneObjectByName("OrbitDirector")
        expect(directorObj, "missing OrbitDirector object").toBeTruthy()
        const director = directorObj!.getComponent(OrbitDirector.getTypeName()) as unknown as OrbitDirector
        expect(director, "missing OrbitDirector script").toBeTruthy()

        // Visual daylight arc: the 24 visible 40°N ring samples track the calculated fraction.
        director.testEnterTiltLab()
        const dots0 = director.testLatitudeArcDots(0)
        const dots235 = director.testLatitudeArcDots(23.5)
        const dots45 = director.testLatitudeArcDots(45)
        expect(dots0 >= 11 && dots0 <= 13, `0 deg visible ring dots ${dots0}`).toBeTruthy()
        expect(dots235 >= 8 && dots235 <= 10, `23.5 deg visible ring dots ${dots235}`).toBeTruthy()
        expect(dots45 >= 3 && dots45 <= 6, `45 deg visible ring dots ${dots45}`).toBeTruthy()
        expect(dots45 < dots235 && dots235 < dots0,
            `ring dots not decreasing with tilt: ${dots0}/${dots235}/${dots45}`).toBeTruthy()

        // Negative path 1: a fresh tilt lab ignores a direct reset to 23.5 until 0 and 45 are visited.
        director.testResetLesson()
        director.testEnterTiltLab()
        let state: any = director.testState()
        expect(state.tiltLab === true && state.complete === false, "tilt lab not entered clean").toBeTruthy()
        expect(state.zeroVisited === false && state.fortyFiveVisited === false,
            "tilt lab did not reset visited flags").toBeTruthy()
        director.testSelectTilt(23.5)
        state = director.testState()
        expect(state.complete === false, "direct 23.5 completed before trying 0 and 45").toBeTruthy()
        expect(textOf("HudHint").indexOf("TRY 0° AND 45° FIRST") >= 0, "gating hint missing").toBeTruthy()

        // Visible knob contract: handle appears only in the tilt lab, a screen drag moves the
        // continuous tilt through both endpoints, and releasing near the center completes.
        director.testResetLesson()
        director.testEnterTiltLab()
        await waitUntil(() => textOf("HudSubtitle").indexOf("TILT LAB") >= 0, 2000,
            () => "tilt lab did not open for knob drag")
        state = director.testState()
        expect(state.handleVisible === true, "tilt handle not visible in tilt lab").toBeTruthy()
        const hs: any = director.testHandleScreen()
        expect(hs.camera === true && typeof hs.ax === "number" && typeof hs.bx === "number",
            "handle track screen projection missing").toBeTruthy()
        const hx0: number = hs.ax;
        const hx1: number = hs.bx;
        const hy: number = hs.ay;
        expect(Math.abs(hx1 - hx0) > 0.08, "handle track projects too narrow: " + hx0 + ".." + hx1).toBeTruthy()
        expect(director.testBeginTouchDragAt(hx0 + (hx1 - hx0) * 0.5, hy),
            "touch drag did not hit the projected handle track").toBeTruthy()
        state = director.testState()
        expect(state.touchDragging === true && state.targetTilt > 20 && state.targetTilt < 25,
            "center drag did not map to mid tilt: " + state.targetTilt).toBeTruthy()
        director.testMoveTouchDragTo(hx0 + (hx1 - hx0) * 0.02, hy)
        expect(state = director.testState(), "state").toBeTruthy()
        expect(state.targetTilt <= 1.0 && state.zeroVisited === true,
            "drag left did not reach 0 deg: " + state.targetTilt).toBeTruthy()
        director.testMoveTouchDragTo(hx0 + (hx1 - hx0) * 0.98, hy)
        state = director.testState()
        expect(state.targetTilt >= 44.0 && state.fortyFiveVisited === true,
            "drag right did not reach 45 deg: " + state.targetTilt).toBeTruthy()
        // Pinch ray contract: a ray from the camera through the visible track moves the same knob.
        const tick0 = findSceneObjectByName("TiltTick0");
        const tick6 = findSceneObjectByName("TiltTick6");
        expect(tick0 && tick6, "missing tilt tick endpoints").toBeTruthy()
        const A = tick0!.getTransform().getWorldPosition();
        const B = tick6!.getTransform().getWorldPosition();
        const mid = A.add(B.sub(A).uniformScale(0.5));
        expect(director.testPinchTowardWorld(mid), "pinch toward midpoint did not start").toBeTruthy()
        state = director.testState()
        expect(state.pinchDragging === true && state.targetTilt > 20 && state.targetTilt < 25,
            "pinch midpoint did not map to mid tilt: " + state.targetTilt).toBeTruthy()
        director.testPinchTowardWorld(A.add(B.sub(A).uniformScale(0.02)))
        state = director.testState()
        expect(state.targetTilt <= 2.0, "pinch left did not reach low tilt: " + state.targetTilt).toBeTruthy()
        director.testPinchTowardWorld(A.add(B.sub(A).uniformScale(0.98)))
        state = director.testState()
        expect(state.targetTilt >= 43.0, "pinch right did not reach high tilt: " + state.targetTilt).toBeTruthy()
        director.testPinchTowardWorld(mid)
        director.testEndPinch()
        await waitUntil(() => director.testState().transferActive === true, 3000,
            () => "drag/pinch back to center did not open transfer question")
        state = director.testState()
        expect(state.handleVisible === false && state.tiltLab === false,
            "handle stayed visible after tilt lab").toBeTruthy()
        expect(textOf("HudSubtitle").indexOf("TRANSFER") >= 0 && textOf("HudSubtitle").indexOf("40°S") >= 0,
            "transfer question missing after tilt lab").toBeTruthy()
        // Transfer negative path: wrong first attempt is recorded and completion teaches the answer.
        director.testAnswerTransfer(0)
        state = director.testState()
        expect(state.transferActive === false && state.complete === true && state.transferFirstCorrect === false,
            "wrong transfer answer state wrong").toBeTruthy()
        expect(textOf("HudSubtitle").indexOf("first try missed") >= 0 && textOf("HudSubtitle").indexOf("14.9 h") >= 0,
            "wrong transfer feedback missing answer or miss marker").toBeTruthy()

        // Magnet check: releasing within the center snap band completes without pixel-perfect dragging.
        director.testResetLesson()
        director.testEnterTiltLab()
        director.testSelectTilt(0)
        director.testSelectTilt(45)
        director.testDragTiltTo(24.6 / 45)
        state = director.testState()
        expect(Math.abs(state.targetTilt - 23.5) < 0.01,
            "center magnet did not snap 24.6 to 23.5: " + state.targetTilt).toBeTruthy()
        director.testEndTiltDrag()
        await waitUntil(() => director.testState().transferActive === true, 3000,
            () => "center magnet release did not open transfer question")
        expect(textOf("HudSubtitle").indexOf("TRANSFER") >= 0, "magnet path skipped transfer question").toBeTruthy()
        director.testAnswerTransfer(1)
        state = director.testState()
        expect(state.complete === true && state.transferFirstCorrect === true,
            "correct transfer answer did not complete lesson").toBeTruthy()

        // Negative path 2: quiz wrong answer earns 0, and a duplicate tap during feedback is ignored.
        director.testResetLesson()
        director.testEnterQuiz(0)
        expect(textOf("HudSubtitle").indexOf("QUIZ 1/3") >= 0, "quiz 1 did not open").toBeTruthy()
        director.testAnswerQuiz(1) // correct is A (0)
        state = director.testState()
        expect(state.feedbackActive === true && state.feedbackCorrect === false,
            "wrong answer was marked correct").toBeTruthy()
        expect(state.quizScore === 0 && state.quizActive === false,
            "wrong answer changed score or stayed active").toBeTruthy()
        expect(textOf("HudSubtitle").indexOf("NOT QUITE  ·  0/3") >= 0,
            "wrong-answer feedback missing").toBeTruthy()
        director.testAnswerQuiz(0) // duplicate input while feedback is open
        state = director.testState()
        expect(state.feedbackActive === true && state.quizScore === 0 && state.quizIndex === 0,
            "duplicate answer was accepted during feedback").toBeTruthy()
        director.testFinishFeedback()
        state = director.testState()
        expect(state.feedbackActive === false && state.quizIndex === 1 && state.quizScore === 0,
            "feedback advance changed score or index").toBeTruthy()

        // Positive path: three correct answers produce 3/3 and open the tilt lab.
        director.testResetLesson()
        for (let i = 0; i < 3; i++) {
            director.testEnterQuiz(i)
            director.testAnswerQuiz(i < 2 ? 0 : 1)
            state = director.testState()
            expect(state.feedbackCorrect === true, `quiz ${i + 1} correct answer rejected`).toBeTruthy()
            director.testFinishFeedback()
            state = director.testState()
        }
        expect(state.quizScore === 3, `quiz score ${state.quizScore}, expected 3`).toBeTruthy()
        expect(state.tiltLab === true && state.complete === false, "tilt lab did not open after quiz 3/3").toBeTruthy()
        await waitUntil(() => textOf("HudSubtitle").indexOf("TILT LAB") >= 0, 2000,
            () => "tilt lab did not open")
        expect(textOf("HudDay").indexOf("DAY 355") >= 0, "tilt lab did not move to day 355").toBeTruthy()

        // Negative path 3: duplicate 0, premature reset and post-completion taps do not change state.
        director.testSelectTilt(0)
        await waitUntil(() => textOf("HudSubtitle").indexOf("12.0 h") >= 0, 2000,
            () => "0-degree daylight did not reach HUD")
        expect(textOf("HudSubtitle").indexOf("No tilt-driven seasons") >= 0,
            "0-degree explanation missing").toBeTruthy()
        director.testSelectTilt(0)
        state = director.testState()
        expect(state.zeroVisited === true && state.complete === false,
            "duplicate 0 tap broke tilt state").toBeTruthy()
        director.testSelectTilt(23.5)
        state = director.testState()
        expect(state.complete === false, "23.5 completed before 45 was tried").toBeTruthy()
        expect(textOf("HudHint").indexOf("TRY 0° AND 45° FIRST") >= 0,
            "premature reset hint missing").toBeTruthy()
        director.testSelectTilt(45)
        await waitUntil(() => textOf("HudSubtitle").indexOf("4.4 h") >= 0, 2000,
            () => "45-degree daylight did not reach HUD")
        expect(textOf("HudSubtitle").indexOf("Extreme seasons") >= 0,
            "45-degree explanation missing").toBeTruthy()
        state = director.testState()
        expect(state.zeroVisited === true && state.fortyFiveVisited === true && state.complete === false,
            "45-degree state wrong before reset").toBeTruthy()
        director.testSelectTilt(23.5)
        await waitUntil(() => textOf("HudSubtitle").indexOf("TRANSFER") >= 0, 3000,
            () => "tilt lab reset did not open transfer question")
        state = director.testState()
        expect(state.transferActive === true && state.tiltLab === false && state.complete === false,
            "transfer question state wrong").toBeTruthy()
        expect(textOf("HudSubtitle").indexOf("40°S") >= 0 && textOf("HudHint").indexOf("14.9 h") >= 0,
            "transfer prompt or choices missing").toBeTruthy()
        director.testAnswerTransfer(1)
        await waitUntil(() => textOf("HudSubtitle").indexOf("LESSON COMPLETE") >= 0, 3000,
            () => "transfer answer did not complete lesson")
        state = director.testState()
        expect(state.complete === true && state.transferActive === false && state.transferFirstCorrect === true,
            "completion state wrong").toBeTruthy()
        expect(textOf("HudSubtitle").indexOf("3/3") >= 0, "completion missing quiz score").toBeTruthy()
        expect(textOf("HudSubtitle").indexOf("12.0 h") >= 0 && textOf("HudSubtitle").indexOf("4.4 h") >= 0,
            "completion summary missing tilt comparison").toBeTruthy()
        expect(textOf("HudSubtitle").indexOf("first try OK") >= 0 && textOf("HudSubtitle").indexOf("14.9 h") >= 0,
            "completion missing transfer first-try result").toBeTruthy()
        director.testSelectTilt(0)
        director.testAnswerTransfer(0)
        state = director.testState()
        expect(state.complete === true && state.targetTilt === 23.5 && state.transferFirstCorrect === true,
            "input after completion changed the lesson").toBeTruthy()

        print("OrbitContractScenario PASSED: 14 scene objects, daylight 14.9/12.0/9.1 at 23.5 deg, daylight arc dots " + dots0 + "/" + dots235 + "/" + dots45 + ", "
            + "quiz wrong/duplicate blocked, quiz 3/3 score 3, visible knob touch drag and pinch ray 0->45->center completed, "
            + "tilt gating blocks direct 23.5 and early reset, tilt lab 0 deg=12.0 h, 45 deg=4.4 h, "
            + "reset 23.5 opens 40S transfer question, wrong first try recorded, correct transfer completes with 3/3 and first try OK, "
            + "post-completion input ignored")
    }
}
