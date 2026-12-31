import {scenariosIndex} from "Leaf.lspkg/Scenarios/decorator/ScenarioIndexDecorator"
import {ScenarioMetadata} from "Leaf.lspkg/Scenarios/scenario/ScenarioMetadata"
import {OrbitSceneContractScenario} from "OrbitContractScenario"

@component
export class ScenarioIndex extends BaseScriptComponent {
    @scenariosIndex
    static readonly scenarios: ScenarioMetadata[] = [
        {
            id: "orbit_scene_contract",
            typename: OrbitSceneContractScenario.getTypeName(),
        },
    ]
}
