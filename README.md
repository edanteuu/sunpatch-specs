# SunPatch

SunPatch is a true-scale garden bed planner built for Lens Studio Preview Interactive. It places a 300 × 200 cm soil bed, south and west fences, a tree, projected shadows, and three draggable seedling pots in a north-edge viewing setup. A time and latitude panel shows the sun path; pot cards report daily sun hours and band feedback. Reset and Bed Ready state complete the planning flow.

## Open in Lens Studio 5.25

1. Open `SunPatch.esproj` in Lens Studio 5.25 (the source project was saved with Lens Studio 5.25.1).
2. Allow Lens Studio to import the included package archives and generate its local TypeScript support files. The generated `Cache/` and `Support/` folders are intentionally not part of this export.
3. Wait for TypeScript compilation to finish, then open Preview and choose **Interactive**. Use the mouse to pinch-drag pots and operate the controls. The LEAF scenario scripts are in `Assets/Scripts`; running them requires the LEAF plugin/ChatTools enabled in the editor.

The `Packages/` directory contains the project's Lens Studio package archives and metadata. Lens Studio may prompt to resolve or update package versions when opening the project.

## Solar math

`Assets/Scripts/SunPatchCore.ts` is the single source for the solar calculations; its math was preserved. It models December 21 solar declination and solar hour angle, computes sun direction and projected fence/canopy shadow shapes in centimetres, and samples unshaded time in 15-minute increments from 05:00 through 19:00. The time slider controls the displayed instantaneous shadows (06:00–18:00 solar time); latitude changes the path and daily sun-hour totals. Pot hours are rounded to quarter-hour precision. As specified, a spot is shaded if it falls within either fence shadow or the canopy shadow.

## Verified LEAF results

The full five-scenario suite passed in Lens Studio Preview:

- 09:00: west-fence shadow 125.2 cm; sun azimuth 116.0° and opposite shadow direction 296.0°.
- 08:00 / 12:00 / 16:00 west-fence shadow lengths: 206.0 / 35.6 / 206.0 cm.
- Solution sun hours: Chili 9.75, Mint 5.75, Lettuce 4.25 h/day.
- Plant-band feedback and Bed Ready 3/3, band-exit, and Reset behavior passed.

See [`devpost/leaf-results.md`](devpost/leaf-results.md) for scenario-by-scenario measured results. Preview captures are in [`devpost/screenshots/`](devpost/screenshots/).
