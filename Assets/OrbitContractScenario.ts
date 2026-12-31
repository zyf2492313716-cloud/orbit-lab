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

        // Tilt lab state machine: enter at Dec solstice, try 0 and 45, restore 23.5 and complete.
        const directorObj = findSceneObjectByName("OrbitDirector")
        expect(directorObj, "missing OrbitDirector object").toBeTruthy()
        const director = directorObj!.getComponent(OrbitDirector.getTypeName()) as unknown as OrbitDirector
        expect(director, "missing OrbitDirector script").toBeTruthy()
        director.testEnterTiltLab()
        await waitUntil(() => textOf("HudSubtitle").indexOf("TILT LAB") >= 0, 2000,
            () => "tilt lab did not open")
        expect(textOf("HudDay").indexOf("DAY 355") >= 0, "tilt lab did not move to day 355").toBeTruthy()
        director.testSelectTilt(0)
        await waitUntil(() => textOf("HudDay").indexOf("12.0 h") >= 0, 2000,
            () => "0-degree daylight did not reach HUD")
        expect(textOf("HudSubtitle").indexOf("No seasons") >= 0, "0-degree explanation missing").toBeTruthy()
        director.testSelectTilt(45)
        await waitUntil(() => textOf("HudDay").indexOf("4.4 h") >= 0, 2000,
            () => "45-degree daylight did not reach HUD")
        expect(textOf("HudSubtitle").indexOf("Extreme seasons") >= 0, "45-degree explanation missing").toBeTruthy()
        director.testSelectTilt(23.5)
        await waitUntil(() => textOf("HudSubtitle").indexOf("LESSON COMPLETE") >= 0, 3000,
            () => "tilt lab did not complete after reset")
        expect(textOf("HudSubtitle").indexOf("12.0 h") >= 0 && textOf("HudSubtitle").indexOf("4.4 h") >= 0,
            "completion summary missing tilt comparison").toBeTruthy()

        print("OrbitContractScenario PASSED: 14 scene objects, daylight 14.9/12.0/9.1 at 23.5 deg, "
            + "tilt lab 0 deg=12.0 h, 45 deg=4.4 h, reset 23.5 deg completed")
    }
}
