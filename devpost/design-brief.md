---
status: approved
---

# Design brief: SunPatch

<!-- Filled in by plan-lens from the learner's interview. Use the learner's words. Mark any value they didn't choose as (default). -->

## The one spatial moment

You stand at the near (north) edge of your true-size garden bed and look down at the soil. You scrub the day from morning to evening and watch the fence and tree shadows sweep across the bed. You pinch-drag the seedling pots out of the wrong spots — the chili starts in the shaded south strip — until each ring turns green inside its sun-hour band and chimes. The moment the third ring turns green, the bed is ready: a success sound plays, the near-edge panel shows "Bed Ready 3/3", and a celebration card appears above the bed center.

## Why it belongs on glasses

- Uses: draws in the world (true-size bed, shadows, and pots on the soil), shares your view (you look down the bed, and edge arrows follow the glance), leaves your body free (you stand at the bed and act with one hand).
- Why it's better than the phone or laptop version: (default) the bed, the moving shadows, and the pots are at true size in the space where you are standing, so you judge a spot by looking at the soil instead of a diagram on a screen.

## Product or overlay

- Type: overlay. The planner responds to a real bed, its fence, its tree, and the sun at your location. The pots, rings, and sliders are how you act on that.
- What the real version would sense: the actual fence, tree, and location.
- Stand-in for the preview: true-size stand-ins measured from the real bed. The shadows are not faked artwork. They are projected from solar declination and hour angle, so shadow length and direction match an independent calculation. The preview proves the geometry and the interaction at real scale.

Bed coordinates, in centimetres: x increases east, z increases south, y up. The origin is the north-west corner. The bed is 300 cm east–west (x = 0 to 300) by 200 cm north–south (z = 0 to 200). South edge is z = 200. West edge is x = 0.

- South fence: along z = 200, 150 cm tall, running the south edge.
- West fence: along x = 0, 120 cm tall, running the west edge.
- Tree: canopy at the south-east corner (x = 280, z = 180), canopy center 250 cm high, radius 90 cm. (default) The canopy is a sphere of that radius. No extra trunk, so the trunk does not change the shadow.
- (default) Fences are about 5 cm thick, sitting on the bed edge, and cast shadows from their full height.
- Sun: Bandung, Indonesia, latitude −6.9175, on 21 December. Slider times are solar time: 12:00 is solar noon. That is what makes the shadow checks below come out (09:00 is hour angle −45°, azimuth 116°; solar noon casts the 35.6 cm west-fence shadow from a 120 cm fence). (default) Declination for 21 December is −23.44°.
- (default) Map bed +x to world +X and bed +z (south) to world −Z, with Y up, so Lens Studio stays right-handed and north stays consistent with solar azimuth measured from north toward east.

Sun-hours are the day's total, not the reading at the slider's instant. Count unshaded time in 15-minute samples from 05:00 to 19:00 solar time. Samples with the sun below the horizon count as zero. Show the total at 0.25 h precision. (default) Sample the center of each pot on the soil. A spot is unshaded only when it is outside both fence shadows and the tree-canopy shadow. The solution readings 9.75 / 5.75 / 4.25 come from this 05:00–19:00 window at latitude −6.9175. The time slider still runs 06:00–18:00 and only changes the shadows you see. The latitude slider changes the sun path, and with it the shadows and the daily totals.

## Where things live

- Where the user is looking during the main task: down at the soil from the north edge. The near edge is about 70 cm from your feet and the far (south) edge is about 2.7 m away. The bed is the whole stage. Nothing sits behind you.
- (default) The preview starts in that stance: feet about 70 cm north of z = 0, eye height about 160 cm, looking down at the soil. The time slider opens at 09:00 solar time and the latitude slider opens at −6.9175.
- Bed: 300 × 200 cm of soil on the ground, true size.
- Shadows: projected on the soil from the fences and the tree. Shadow edges are bright, so they read on the soil. A sun icon rides the sky edge and shows the sun's direction.
- Three seedling pots: 14 cm radius cylinders on the soil. Each has a ring around its base and a small card 25 cm above it with the plant name, the live sun-hours at 0.25 h precision, and the fix in words when the hours are outside the band. (default) The ring sits just outside the pot, about 18 cm in radius and a few centimetres tall.
- They start in the wrong spots on purpose, in bed centimetres: Chili (150, 185) on the shaded south strip, Mint (250, 20), Lettuce (290, 20). The south strip reads 0 h, which is the trap the chili starts in.
- Solution spots on this bed: Chili 9.75 h at (250, 20), Mint 5.75 h at (20, 60), Lettuce 4.25 h at (100, 140).
- Bands: Chili 6–12 h, Mint 3.5–6 h, Lettuce 2.5–4.5 h. The ring is green only while the computed sun-hours are inside that band. Below the band the card says "needs more sun" with the target (for example "needs 6+ h"). Above the band it says "too much sun".
- Low panel: at the bed's near (north) edge, below eye level, so your gaze stays on the soil. It holds the time slider (06:00–18:00), the latitude slider (−60 to 60), one big Reset button, and the progress chip. (default) Centered on the north edge, about 40 cm above the soil, within easy reach.
- Celebration card: above the bed center (x = 150, z = 100), for when you look across the bed. (default) About 40 cm above the soil.
- (default) Pots stay on the bed soil while you drag them.

## Hands and input

- Pinch-drag: one hand, to move a pot across the soil. Targets are large and highlight when aimed at.
- Slider: time, 06:00–18:00 solar time, and latitude, −60 to 60.
- Button: Reset, on the same low panel.
- Voice: none.

## When things show

- Bed, fences, tree, shadows, pots, rings, pot cards, sun icon, and the low panel: shown for the whole planning moment.
- Ring and card: the ring stays amber outside the band and turns green, with a chime, only while the sun-hours are inside the band. The card always shows the plant name and the live sun-hours. It adds "needs 6+ h" (or that plant's own lower target) when the spot is below the band, and "too much sun" when it is above. Leaving the band returns the ring to amber. (default) No sound on leaving the band. Entering again chimes again.
- Edge pointer, pots only: when a pot is outside the current glance, a small amber arrow sits at the nearest edge of the view, pointing toward that pot, with a tiny chip showing the plant name and its sun-hours. The arrow pulses gently while that pot is out of band. The moment the pot enters the view, the arrow disappears. Shadows have no pointer of their own. The sun icon shows the light direction, and the shadow edges are bright.
- Green and still outside the view: the amber arrow becomes a small green check, so an off-view pot still tells you it is done. The check disappears once that pot enters the view.
- Bed Ready is a game state, not a visibility state. The moment the third ring turns green, the success sound plays, the low panel shows a persistent "Bed Ready 3/3" chip you can always see, and the celebration card appears above the bed center. (default) Before that the chip shows the count as 0/3, 1/3, and 2/3. If a ring leaves its band, that pot is no longer green, the count drops, and Bed Ready clears.
- Reset: restores the three start positions, clears the chip to 0/3, and removes the celebration card and the success state.

## Done criteria

Each one can be checked in Lens Studio's preview.

1. At 09:00 in Bandung on 21 December, the west-fence shadow measures 125.2 cm (within 5 cm) and points opposite the sun azimuth of 116 degrees (within 3 degrees).
2. Scrubbing the time slider 08:00 to 12:00 to 16:00 sweeps the shadows continuously, and solar noon gives the shortest west-fence shadow, 35.6 cm (within 5 cm).
3. Each pot card shows sun-hours at 0.25 h precision, and at the solution spots the values read Chili 9.75, Mint 5.75, Lettuce 4.25 (each within 0.25 h).
4. A ring turns green with a chime only inside its plant's band; outside, the ring stays amber and the card names the fix ("needs 6+ h" / "too much sun").
5. All three green shows the persistent "Bed Ready 3/3" chip on the near-edge panel plus the celebration card and success sound, and Reset restores the start positions and 0/3.

## Out of scope

- Sensing the real fence, tree, soil, or GPS location. This version uses the measured stand-ins and the latitude slider.
- Any date other than 21 December.
- Remembering a layout after the preview closes.
- Plants other than Chili, Mint, and Lettuce.
- Recording, identifying, or following people.

## Risks and open questions

- You kept the true-size 300 × 200 cm bed. From the north edge the glasses' view is about 32° wide and 37° tall, so the whole bed does not fit in one downward glance. The south strip, including the chili's start, begins outside that slice. Edge arrows, green checks, and the always-visible panel chip are how you still know what is waiting and when the bed is ready. Whether scanning that bed stays comfortable is feel unproven.
- The display is additive, so a black filled shadow would disappear. You asked for bright shadow edges. Those edges are what the preview has to show.
- Pinching a pot on the far south strip is a long reach from the north edge. The preview can still drag it. How that feels on the glasses is feel unproven.
- The real product would sense the actual fence, tree, and location. This version does not, on purpose.
- The 09:00 and solar-noon shadow numbers, and the three solution-spot readings, are the spec for the solar math. Slider times are solar time, as those numbers require. Say if 09:00 was meant to be clock time instead.

## Build notes for CLAD

- Build for SPECS so it runs and can be demonstrated in Lens Studio's preview. No SPECS device is available.
- Use Spectacles Interaction Kit (SIK) and UI Kit for all interactions, so they work with the mouse in Interactive Preview and with LEAF.
- Build any stand-in exactly as described above, and keep it obvious in the scene.
- Use real-world scale in centimeters. Keep content inside the user's view during the main task.
- The display is additive: black renders as transparent. Don't rely on black or very dark content to be seen; keep text light and readable from where the user stands.
- Get the basic flow working first, then add detail.
- Write LEAF scenarios for each done criterion, run them in preview, and report which pass. Say which criteria have no test.
- Don't record, identify, or follow people.
- A unit-tested logic file, `SunPatchCore.ts`, will be placed in the project root at build time. It already implements the solar math, shadow shapes, sun-hours, plant bands, and game state. Wire the scene to that file instead of rewriting the math.

## After the build: judge it

This part is for you, after CLAD finishes.

1. **Does it work?** Ask your agent which LEAF tests passed and which done criteria have no test.
2. **Walk around it.** Open the preview in Interactive Preview. Use WASD to move, Q and E to go down and up, and right-drag (or hold Shift) to look around. Clicking acts as a pinch. Stand where a user would and look at the task.
3. **Ask the three questions.**
   - Does it use what I'm looking at?
   - Does it put something in my space, where it belongs?
   - Does it free my hands or let me keep my eyes up?
   - Would it be just as good on a phone? If so, what would make it need the glasses?
4. **Check comfort.**
   - Everything I need is in view while I do the task. Nothing sits at the edges, behind me, or stuck to my face.
   - Every control is within reach of someone standing there.
   - Text reads easily from where I stand. No dark UI disappearing.
   - Things show when needed and get out of the way.
5. **Label what you know.** Write "logic proven" next to anything the tests and preview show working, and "feel unproven" next to anything only real glasses could tell you (comfort over time, real hand tracking, real recognition).
6. **Fix with design notes, not code.** Tell your agent what to change in design terms, for example: "Move the step card 15 cm lower and next to the pan. Make the Next button twice as big. Re-run the tests." If a fix takes under a minute, like nudging a panel, do it yourself in the scene.
7. **Submit.** Record a video under 3 minutes of your Lens in the preview, public on YouTube. Make your repo public with your Lens Studio project and this `devpost/` folder. Details are on the hackathon site: https://learn-specs.devpost.com/resources
