import { Scenario } from "Leaf.lspkg/Scenarios/scenario/Scenario";
import { expect } from "Leaf.lspkg/Utils/common/Expect";
import { findSceneObjectByName, sleep } from "Leaf.lspkg/Utils/common/Utils";
import { DEMO, sunHoursAt } from "./SunPatchCore";

@component
export class SunPatchCriteria3Scenario extends Scenario {
  async run(): Promise<void> {
    await sleep(800);
    const cases = [
      { potName: "SunPatch Chili Pot", textName: "SunPatch Chili Sun Hours Text", x: 250, z: 20, expected: 9.75, startX: 150, startZ: 185 },
      { potName: "SunPatch Mint Pot", textName: "SunPatch Mint Sun Hours Text", x: 20, z: 60, expected: 5.75, startX: 250, startZ: 20 },
      { potName: "SunPatch Lettuce Pot", textName: "SunPatch Lettuce Sun Hours Text", x: 100, z: 140, expected: 4.25, startX: 290, startZ: 20 },
    ];
    const starts: vec3[] = [];
    const pots: SceneObject[] = [];

    for (const item of cases) {
      const pot = findSceneObjectByName(item.potName);
      pots.push(pot);
      starts.push(pot.getTransform().getWorldPosition());
    }

    try {
      for (const item of cases) {
        const pot = findSceneObjectByName(item.potName);
        pot.getTransform().setWorldPosition(new vec3(item.x, 0, -item.z));
        await sleep(150);

        const calculated = sunHoursAt(item.x, item.z, DEMO.latitude, DEMO.dayOfYear);
        expect(Math.abs(calculated - item.expected) <= 0.25).toBe(true);

        const textObject = findSceneObjectByName(item.textName);
        const text = (textObject.getComponent("Component.Text") as Text).text;
        expect(text.includes(item.expected.toFixed(2))).toBe(true);
        print(`[SunPatch criterion 3] ${item.potName}: ${calculated.toFixed(2)} h/day; card: ${text.replace("\n", " / ")}.`);
      }
    } finally {
      for (let i = 0; i < pots.length; i++) {
        pots[i].getTransform().setWorldPosition(starts[i]);
      }
      await sleep(150);
    }
  }
}
