import { Scenario } from "Leaf.lspkg/Scenarios/scenario/Scenario";
import { expect } from "Leaf.lspkg/Utils/common/Expect";
import { findSceneObjectByName, sleep } from "Leaf.lspkg/Utils/common/Utils";
import { PLANTS } from "./SunPatchCore";
import { SunPatchPlantPot } from "./SunPatchPlantPot";
import { SunPatchSlice2 } from "./SunPatchSlice2";

@component
export class SunPatchCriteria5Scenario extends Scenario {
  async run(): Promise<void> {
    await sleep(500);
    const controllerObject = findSceneObjectByName("SunPatch Slice2 Controller");
    const controller = controllerObject.getComponent(SunPatchSlice2.getTypeName()) as SunPatchSlice2;
    const cases = [
      { name: "Chili", object: "SunPatch Chili Pot", x: 250, z: 20 },
      { name: "Mint", object: "SunPatch Mint Pot", x: 20, z: 60 },
      { name: "Lettuce", object: "SunPatch Lettuce Pot", x: 100, z: 140 },
    ];
    const pots = cases.map((item) => findSceneObjectByName(item.object));
    const original = pots.map((pot) => pot.getTransform().getWorldPosition());

    try {
      controller.resetGarden();
      await sleep(200);
      expect(controller.getReadyCount()).toBe(0);
      expect(controller.getProgressText()).toBe("BED READY 0/3");
      expect(controller.isCelebrationVisible()).toBe(false);
      expect(controller.isResetButtonReady()).toBe(true);

      const successBefore = controller.getSuccessPlayCount();
      for (let i = 0; i < cases.length; i++) {
        pots[i].getTransform().setWorldPosition(new vec3(cases[i].x, 0, -cases[i].z));
        await sleep(220);
      }
      await sleep(240);
      expect(controller.getReadyCount()).toBe(3);
      expect(controller.getProgressText()).toBe("BED READY 3/3");
      expect(controller.isCelebrationVisible()).toBe(true);
      expect(controller.getCelebrationText()).toBe("Bed Ready 3/3");
      expect(controller.getSuccessPlayCount()).toBe(successBefore + 1);
      print("[SunPatch criterion 5] Three green pots show 3/3, play the success cue, and show the celebration card.");

      pots[0].getTransform().setWorldPosition(new vec3(150, 0, -185));
      await sleep(240);
      expect(controller.getReadyCount()).toBe(2);
      expect(controller.getProgressText()).toBe("BED READY 2/3");
      expect(controller.isCelebrationVisible()).toBe(false);

      controller.resetGarden();
      await sleep(240);
      expect(controller.getReadyCount()).toBe(0);
      expect(controller.getProgressText()).toBe("BED READY 0/3");
      expect(controller.isCelebrationVisible()).toBe(false);
      for (let i = 0; i < cases.length; i++) {
        const plant = PLANTS.find((item) => item.nameEn === cases[i].name)!;
        const pot = pots[i].getComponent(SunPatchPlantPot.getTypeName()) as SunPatchPlantPot;
        const position = pot.getBedPosition();
        expect(Math.abs(position.x - plant.start.x) < 0.1).toBe(true);
        expect(Math.abs(position.z - plant.start.z) < 0.1).toBe(true);
      }
      print("[SunPatch criterion 5] Leaving a band drops progress and hides the card; Reset restores all starts and 0/3.");
    } finally {
      controller.resetGarden();
      await sleep(200);
    }
  }
}
