import { scenariosIndex } from "Leaf.lspkg/Scenarios/decorator/ScenarioIndexDecorator";
import { ScenarioMetadata } from "Leaf.lspkg/Scenarios/scenario/ScenarioMetadata";
import { SunPatchCriteria1Scenario } from "./SunPatchLeafScenarios";
import { SunPatchCriteria2Scenario } from "./SunPatchCriteria2Scenario";
import { SunPatchCriteria3Scenario } from "./SunPatchCriteria3Scenario";
import { SunPatchCriteria4Scenario } from "./SunPatchCriteria4Scenario";
import { SunPatchCriteria5Scenario } from "./SunPatchCriteria5Scenario";

@component
export class SunPatchLeafIndex extends BaseScriptComponent {
  @scenariosIndex
  static scenariosIndex: ScenarioMetadata[] = [
    { id: "sunpatch-criterion-1-09-shadow", typename: SunPatchCriteria1Scenario.getTypeName() },
    { id: "sunpatch-criterion-2-noon-shadow", typename: SunPatchCriteria2Scenario.getTypeName() },
    { id: "sunpatch-criterion-3-solution-sun-hours", typename: SunPatchCriteria3Scenario.getTypeName() },
    { id: "sunpatch-criterion-4-plant-band-feedback", typename: SunPatchCriteria4Scenario.getTypeName() },
    { id: "sunpatch-criterion-5-bed-ready-reset", typename: SunPatchCriteria5Scenario.getTypeName() },
  ];
}
