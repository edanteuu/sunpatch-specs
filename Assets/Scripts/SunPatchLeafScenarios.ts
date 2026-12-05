import { Scenario } from "Leaf.lspkg/Scenarios/scenario/Scenario";
import { expect } from "Leaf.lspkg/Utils/common/Expect";
import { DEMO, shadowLengthCm, shadowShapes, sunPosition } from "./SunPatchCore";

const WEST_FENCE_HEIGHT_CM = 120;

@component
export class SunPatchCriteria1Scenario extends Scenario {
  async run(): Promise<void> {
    const sun = sunPosition(DEMO.latitude, DEMO.dayOfYear, 9);
    const shadowLength = shadowLengthCm(WEST_FENCE_HEIGHT_CM, sun.elevationDeg);
    const shadows = shadowShapes(sun.elevationDeg, sun.azimuthDeg);
    const westFenceShadow = shadows.quads[1];
    const dx = westFenceShadow[3].x - westFenceShadow[0].x;
    const dz = westFenceShadow[3].z - westFenceShadow[0].z;
    const shadowAzimuth = (Math.atan2(dx, -dz) * 180 / Math.PI + 360) % 360;
    const oppositeDirectionError = Math.abs(((shadowAzimuth - sun.azimuthDeg - 180 + 540) % 360) - 180);

    expect(shadowLength !== null && Math.abs(shadowLength - 125.2) <= 5).toBe(true);
    expect(Math.abs(sun.azimuthDeg - 116) <= 3).toBe(true);
    expect(oppositeDirectionError <= 3).toBe(true);
    expect(shadows.quads.length).toBe(2);
    print(`[SunPatch criterion 1] 09:00 west-fence shadow ${shadowLength?.toFixed(1)} cm; sun azimuth ${sun.azimuthDeg.toFixed(1)}°, shadow azimuth ${shadowAzimuth.toFixed(1)}°.`);
  }
}

