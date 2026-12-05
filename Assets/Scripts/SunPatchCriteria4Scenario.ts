import { Scenario } from "Leaf.lspkg/Scenarios/scenario/Scenario";
import { expect } from "Leaf.lspkg/Utils/common/Expect";
import { findSceneObjectByName, sleep } from "Leaf.lspkg/Utils/common/Utils";
import { BED, DEMO, PLANTS, PlantDef, evaluateHours, sunHoursAt } from "./SunPatchCore";
import { SunPatchPlantPot } from "./SunPatchPlantPot";

@component
export class SunPatchCriteria4Scenario extends Scenario {
  private findBandEdge(plant: PlantDef, wantLow: boolean): { x: number; z: number; hours: number } {
    for (let z = 0; z <= BED.depthSouth; z += 10) {
      for (let x = 0; x <= BED.widthEast; x += 10) {
        const hours = sunHoursAt(x, z, DEMO.latitude, DEMO.dayOfYear);
        const state = evaluateHours(plant, hours);
        if (!state.inBand && (wantLow ? hours < plant.sunMinH : hours > plant.sunMaxH)) {
          return { x, z, hours };
        }
      }
    }
    return null;
  }

  async run(): Promise<void> {
    await sleep(700);
    const cases = [
      { name: "Chili", object: "SunPatch Chili Pot", solution: { x: 250, z: 20 } },
      { name: "Mint", object: "SunPatch Mint Pot", solution: { x: 20, z: 60 } },
      { name: "Lettuce", object: "SunPatch Lettuce Pot", solution: { x: 100, z: 140 } },
    ];
    const starts: vec3[] = [];
    const pots: SceneObject[] = [];

    try {
      for (const item of cases) {
        const sceneObject = findSceneObjectByName(item.object);
        pots.push(sceneObject);
        starts.push(sceneObject.getTransform().getWorldPosition());
        const component = sceneObject.getComponent(SunPatchPlantPot.getTypeName()) as SunPatchPlantPot;
        const plant = PLANTS.find((p) => p.nameEn === item.name)!;
        const low = this.findBandEdge(plant, true);
        const high = this.findBandEdge(plant, false);
        expect(low !== null).toBe(true);
        expect(high !== null).toBe(true);

        const moveAndCheck = async (spot: { x: number; z: number }, expectedInBand: boolean): Promise<void> => {
          sceneObject.getTransform().setWorldPosition(new vec3(spot.x, 0, -spot.z));
          await sleep(180);
          const expectedHours = sunHoursAt(spot.x, spot.z, DEMO.latitude, DEMO.dayOfYear);
          const expected = evaluateHours(plant, expectedHours);
          expect(component.getSunHoursValue()).toBe(expectedHours);
          expect(component.getInBand()).toBe(expectedInBand);
          expect(component.getRingMatchesBand()).toBe(true);
          if (!expectedInBand) expect(component.getCardText().includes(expected.message)).toBe(true);
        };

        const chimesBefore = component.getChimePlayCount();
        await moveAndCheck(item.solution, true);
        expect(component.getChimePlayCount()).toBe(chimesBefore + 1);
        await moveAndCheck(low, false);
        expect(component.getCardText().includes(`needs ${plant.sunMinH}+ h sun`)).toBe(true);
        await moveAndCheck(item.solution, true);
        expect(component.getChimePlayCount()).toBe(chimesBefore + 2);
        await moveAndCheck(high, false);
        expect(component.getCardText().includes("too much sun")).toBe(true);
        print(`[SunPatch criterion 4] ${item.name}: green/chime in band; amber and correct fix below/above band.`);
      }
      print("[SunPatch criterion 4] All three plant bands and both out-of-band card messages passed.");
    } finally {
      for (let i = 0; i < pots.length; i++) pots[i].getTransform().setWorldPosition(starts[i]);
      await sleep(220);
    }
  }
}
