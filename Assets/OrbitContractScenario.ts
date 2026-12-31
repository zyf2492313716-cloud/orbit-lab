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
        expect(Math.abs(june - 14.85) < 0.1, `june daylight ${june}`).toBeTruthy()
        expect(Math.abs(equinox - 12.0) < 0.1, `equinox daylight ${equinox}`).toBeTruthy()
        expect(Math.abs(december - 9.15) < 0.1, `december daylight ${december}`).toBeTruthy()
        expect(Math.abs(flat - 12.0) < 0.1, `0-degree daylight ${flat}`).toBeTruthy()
        expect(Math.abs(steep - 4.4) < 0.1, `45-degree daylight ${steep}`).toBeTruthy()

        const directorObj = findSceneObjectByName("OrbitDirector")
        expect(directorObj, "missing OrbitDirector object").toBeTruthy()
        const director = directorObj!.getComponent(OrbitDirector.getTypeName()) as unknown as OrbitDirector
        expect(director, "missing OrbitDirector script").toBeTruthy()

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
        await waitUntil(() => textOf("HudSubtitle").indexOf("LESSON COMPLETE") >= 0, 3000,
            () => "tilt lab did not complete after reset")
        state = director.testState()
        expect(state.complete === true && state.tiltLab === false, "completion state wrong").toBeTruthy()
        expect(textOf("HudSubtitle").indexOf("3/3") >= 0, "completion missing quiz score").toBeTruthy()
        expect(textOf("HudSubtitle").indexOf("12.0 h") >= 0 && textOf("HudSubtitle").indexOf("4.4 h") >= 0,
            "completion summary missing tilt comparison").toBeTruthy()
        director.testSelectTilt(0)
        state = director.testState()
        expect(state.complete === true && state.targetTilt === 23.5,
            "tap after completion changed the lesson").toBeTruthy()

        print("OrbitContractScenario PASSED: 14 scene objects, daylight 14.9/12.0/9.1 at 23.5 deg, "
            + "quiz wrong/duplicate blocked, quiz 3/3 score 3, tilt gating blocks direct 23.5 and early reset, "
            + "tilt lab 0 deg=12.0 h, 45 deg=4.4 h, reset 23.5 deg completed, post-completion tap ignored")
    }
}
