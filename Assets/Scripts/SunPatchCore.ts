// SunPatchCore.ts — pure game logic for the SunPatch SPECS Lens.
// No scene/engine imports: this file is unit-tested outside Lens Studio
// and pasted into the Lens Studio project unchanged (Slice 2 of the build).
// Units: centimetres and degrees. Bed coordinates: x east 0..300,
// z south 0..200 (north = -z), ground y = 0.
// Solar model: simplified NOAA-style declination / hour-angle formulas.
// Sun-hours use solar time; good for garden planning, not an ephemeris.

export interface SunPosition {
  elevationDeg: number;
  azimuthDeg: number; // from north, clockwise
}

export interface Vec2 {
  x: number;
  z: number;
}

export interface PlantDef {
  id: string;
  nameEn: string;
  nameId: string;
  sunMinH: number;
  sunMaxH: number;
  note: string;
  start: Vec2;
  solution: Vec2;
}

export interface PotState {
  plant: PlantDef;
  pos: Vec2;
  sunHours: number;
  inBand: boolean;
  message: string;
}

const DEG = Math.PI / 180;
const clamp = (v: number, lo: number, hi: number): number =>
  Math.max(lo, Math.min(hi, v));

// ---- Scene (real-scale preview stand-ins, cm) ----
export const BED = { widthEast: 300, depthSouth: 200 };
export const SOUTH_FENCE = { h: 150, a: { x: 0, z: 200 }, b: { x: 300, z: 200 } };
export const WEST_FENCE = { h: 120, a: { x: 0, z: 0 }, b: { x: 0, z: 200 } };
export const TREE = { x: 280, z: 180, canopyH: 250, canopyR: 90 };

export const DEMO = { latitude: -6.9175, dayOfYear: 355, place: "Bandung, Indonesia", dateLabel: "21 Dec" };

export const PLANTS: PlantDef[] = [
  {
    id: "cabai",
    nameEn: "Chili",
    nameId: "Cabai",
    sunMinH: 6.0,
    sunMaxH: 12.0,
    note: "Full sun; fruiting needs 6+ direct hours.",
    start: { x: 150, z: 185 },
    solution: { x: 250, z: 20 },
  },
  {
    id: "mint",
    nameEn: "Mint",
    nameId: "Mint",
    sunMinH: 3.5,
    sunMaxH: 6.0,
    note: "Partial shade keeps leaves tender.",
    start: { x: 250, z: 20 },
    solution: { x: 20, z: 60 },
  },
  {
    id: "selada",
    nameEn: "Lettuce",
    nameId: "Selada",
    sunMinH: 2.5,
    sunMaxH: 4.5,
    note: "Shade-tolerant; bolts in harsh afternoon sun.",
    start: { x: 290, z: 20 },
    solution: { x: 100, z: 140 },
  },
];

// ---- Solar math ----
export function declinationDeg(dayOfYear: number): number {
  return -23.44 * Math.cos((360 / 365) * (dayOfYear + 10) * DEG);
}

export function sunPosition(latDeg: number, dayOfYear: number, solarTimeH: number): SunPosition {
  const lat = latDeg * DEG;
  const dec = declinationDeg(dayOfYear) * DEG;
  const hra = 15 * (solarTimeH - 12) * DEG;
  const sinElev = Math.sin(lat) * Math.sin(dec) + Math.cos(lat) * Math.cos(dec) * Math.cos(hra);
  const elev = Math.asin(clamp(sinElev, -1, 1));
  const cosAz =
    (Math.sin(dec) - Math.sin(elev) * Math.sin(lat)) /
    (Math.cos(elev) * Math.cos(lat) + 1e-12);
  let az = Math.acos(clamp(cosAz, -1, 1));
  if (hra > 0) az = 2 * Math.PI - az;
  return { elevationDeg: elev / DEG, azimuthDeg: az / DEG };
}

export function shadowLengthCm(heightCm: number, elevationDeg: number): number | null {
  if (elevationDeg <= 0.5) return null;
  return heightCm / Math.tan(elevationDeg * DEG);
}

/** Shadow displacement (dx east, dz south) of a point at the given height. */
export function shadowOffsetCm(
  heightCm: number,
  elevationDeg: number,
  azimuthDeg: number,
): { dx: number; dz: number } | null {
  const L = shadowLengthCm(heightCm, elevationDeg);
  if (L === null) return null;
  const azr = azimuthDeg * DEG;
  return { dx: -L * Math.sin(azr), dz: L * Math.cos(azr) };
}

// ---- Shadows ----
function fenceShadowQuad(
  fence: { h: number; a: Vec2; b: Vec2 },
  elevationDeg: number,
  azimuthDeg: number,
): Vec2[] | null {
  const off = shadowOffsetCm(fence.h, elevationDeg, azimuthDeg);
  if (!off) return null;
  return [
    fence.a,
    fence.b,
    { x: fence.b.x + off.dx, z: fence.b.z + off.dz },
    { x: fence.a.x + off.dx, z: fence.a.z + off.dz },
  ];
}

export function canopyShadow(
  elevationDeg: number,
  azimuthDeg: number,
): { cx: number; cz: number; r: number } | null {
  const off = shadowOffsetCm(TREE.canopyH, elevationDeg, azimuthDeg);
  if (!off) return null;
  return { cx: TREE.x + off.dx, cz: TREE.z + off.dz, r: TREE.canopyR };
}

/** All ground shadow shapes for rendering: two fence quads + canopy circle. */
export function shadowShapes(elevationDeg: number, azimuthDeg: number): {
  quads: Vec2[][];
  circle: { cx: number; cz: number; r: number } | null;
} {
  const quads: Vec2[][] = [];
  const south = fenceShadowQuad(SOUTH_FENCE, elevationDeg, azimuthDeg);
  if (south) quads.push(south);
  const west = fenceShadowQuad(WEST_FENCE, elevationDeg, azimuthDeg);
  if (west) quads.push(west);
  return { quads, circle: canopyShadow(elevationDeg, azimuthDeg) };
}

export function pointInPolygon(x: number, z: number, poly: Vec2[]): boolean {
  let inside = false;
  const n = poly.length;
  for (let i = 0; i < n; i++) {
    const p1 = poly[i];
    const p2 = poly[(i + 1) % n];
    if (p1.z > z !== p2.z > z) {
      const xin = ((p2.x - p1.x) * (z - p1.z)) / (p2.z - p1.z) + p1.x;
      if (x < xin) inside = !inside;
    }
  }
  return inside;
}

export function isShaded(x: number, z: number, elevationDeg: number, azimuthDeg: number): boolean {
  if (elevationDeg <= 0.5) return true; // night counts as no sun
  const { quads, circle } = shadowShapes(elevationDeg, azimuthDeg);
  for (const q of quads) {
    if (pointInPolygon(x, z, q)) return true;
  }
  if (circle) {
    const dx = x - circle.cx;
    const dz = z - circle.cz;
    if (dx * dx + dz * dz <= circle.r * circle.r) return true;
  }
  return false;
}

/** Daily direct-sun hours at a point: 15-minute samples 05:00–19:00 solar time. */
export function sunHoursAt(x: number, z: number, latDeg: number, dayOfYear: number): number {
  let total = 0;
  for (let t = 5.0; t < 19.0; t += 0.25) {
    const sun = sunPosition(latDeg, dayOfYear, t + 0.125);
    if (sun.elevationDeg > 0.5 && !isShaded(x, z, sun.elevationDeg, sun.azimuthDeg)) {
      total += 0.25;
    }
  }
  return Math.round(total * 100) / 100;
}

// ---- Plant bands & game state ----
export function evaluateHours(plant: PlantDef, hours: number): { inBand: boolean; message: string } {
  if (hours < plant.sunMinH) {
    return { inBand: false, message: `needs ${plant.sunMinH}+ h sun` };
  }
  if (hours > plant.sunMaxH) {
    return { inBand: false, message: "too much sun" };
  }
  return { inBand: true, message: "just right" };
}

export class SunPatchGame {
  latDeg: number;
  dayOfYear: number;
  pots: PotState[];

  constructor(latDeg: number = DEMO.latitude, dayOfYear: number = DEMO.dayOfYear) {
    this.latDeg = latDeg;
    this.dayOfYear = dayOfYear;
    this.pots = PLANTS.map((plant) => this.makePot(plant, plant.start));
  }

  private makePot(plant: PlantDef, pos: Vec2): PotState {
    const hours = sunHoursAt(pos.x, pos.z, this.latDeg, this.dayOfYear);
    const ev = evaluateHours(plant, hours);
    return { plant, pos: { ...pos }, sunHours: hours, inBand: ev.inBand, message: ev.message };
  }

  movePot(plantId: string, x: number, z: number): PotState {
    const i = this.pots.findIndex((p) => p.plant.id === plantId);
    if (i < 0) throw new Error(`unknown plant ${plantId}`);
    const cx = clamp(x, 0, BED.widthEast);
    const cz = clamp(z, 0, BED.depthSouth);
    this.pots[i] = this.makePot(this.pots[i].plant, { x: cx, z: cz });
    return this.pots[i];
  }

  get greenCount(): number {
    return this.pots.filter((p) => p.inBand).length;
  }

  get bedReady(): boolean {
    return this.greenCount === this.pots.length;
  }

  reset(): void {
    this.pots = PLANTS.map((plant) => this.makePot(plant, plant.start));
  }
}
