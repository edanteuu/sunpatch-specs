# LEAF full-suite results

All five Slice 1–5 LEAF scenarios completed successfully in Lens Studio 5.25 Preview. The suite ran sequentially against the saved scene. `pluginInstalled` and `leafPackageInstalled` were true, the Preview panel was open, and no JavaScript/runtime errors were found during the run.

| Done criterion | Scenario | Measured result | Result |
|---|---|---|---|
| 1. 09:00 shadow | `sunpatch-criterion-1-09-shadow` | West-fence shadow 125.2 cm; sun azimuth 116.0°; shadow azimuth 296.0° (opposite direction). | PASS |
| 2. Time sweep and noon | `sunpatch-criterion-2-noon-shadow` | West-fence lengths at 08:00 / 12:00 / 16:00: 206.0 / 35.6 / 206.0 cm. Sweep was continuous; noon was shortest. | PASS |
| 3. Solution spots | `sunpatch-criterion-3-solution-sun-hours` | Chili 9.75 h/day; Mint 5.75 h/day; Lettuce 4.25 h/day, each at 0.25 h precision. | PASS |
| 4. Plant-band feedback | `sunpatch-criterion-4-plant-band-feedback` | In-band rings were green and chime feedback fired; out-of-band rings were amber and lower/upper fixes matched `evaluateHours()` (including “needs 6+ h” and “too much sun”). | PASS |
| 5. Bed Ready and Reset | `sunpatch-criterion-5-bed-ready-reset` | Three in-band pots produced 3/3, the success cue and “Bed Ready 3/3” card; leaving a band reduced progress and cleared readiness; Reset restored start positions and 0/3. | PASS |

Overall: **5/5 passed**. The numeric readings above are the values recorded in the LEAF run logs. Interaction feel on physical Spectacles and real-world sensing are outside this Preview verification.
