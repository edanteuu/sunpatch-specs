import { Scenario } from "Leaf.lspkg/Scenarios/scenario/Scenario";
import { expect } from "Leaf.lspkg/Utils/common/Expect";
import { DEMO, shadowLengthCm, shadowShapes, sunPosition } from "./SunPatchCore";

@component
export class SunPatchCriteria2Scenario extends Scenario {
  async run(): Promise<void> {
    const hours = [8, 12, 16];
    const lengths = hours.map((hour) => {
      const sun = sunPosition(DEMO.latitude, DEMO.dayOfYear, hour);
      const length = shadowLengthCm(120, sun.elevationDeg);
      expect(length !== null && Number.isFinite(length)).toBe(true);
      return length as number;
    });

    expect(Math.abs(lengths[1] - 35.6) <= 5).toBe(true);
    expect(lengths[1] < lengths[0]).toBe(true);
    expect(lengths[1] < lengths[2]).toBe(true);

    let previousTip: { x: number; z: number } | null = null;
    for (let hour = 8; hour <= 16.0001; hour += 0.25) {
      const sun = sunPosition(DEMO.latitude, DEMO.dayOfYear, hour);
      const shape = shadowShapes(sun.elevationDeg, sun.azimuthDeg).quads[1];
      expect(shape !== undefined).toBe(true);
      const tip = shape[2];
      if (previousTip) {
        const step = Math.hypot(tip.x - previousTip.x, tip.z - previousTip.z);
        expect(step < 30).toBe(true);
      }
      previousTip = tip;
    }
    print(`[SunPatch criterion 2] west-fence shadow at 08:00 / 12:00 / 16:00: ${lengths.map((n) => n.toFixed(1)).join(" / ")} cm.`);
  }
}
