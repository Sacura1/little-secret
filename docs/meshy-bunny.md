# Meshy Christmas bunny

The live app now loads a real textured, skinned Meshy model through Three.js. The original illustrated bunny remains available through the local comparison button or `?bunny=illustrated`, and stays visible if WebGL/model loading fails. The comparison button is excluded from production builds with the other local examples.

## Assets and provenance

- Standing reference: `art/meshy/bunny-reference.png`, generated using the built-in image tool from the existing neutral bunny atlas.
- Meshy original model: `art/meshy/bunny-source.glb`.
- Meshy rig: `art/meshy/bunny-rig.glb`.
- Web model: `public/models/bunny.glb` (4.34 MB; unchanged geometry/skin, embedded textures resized to 2048 px).
- Meshy text-to-motion exports: `art/meshy/bunny-{idle,sad,joy}.glb`.
- Web animation-only clips: `public/models/bunny-{idle,sad,joy}.json`.
- Reference prompt: `docs/meshy-reference-prompt.txt`.

Meshy task IDs:

| Task | ID | Credits |
| --- | --- | --- |
| Image to 3D | 01a248a2-6af0-7422-8e2c-20f5f4defe71 | 15 |
| Rigging | 01a248a5-6fce-7608-ba33-d25b4601046c | 5 |
| Curious motion | 01a248a5-2d1e-714a-abf5-c2909bdf3775 | 10 |
| Sad motion | 01a248a6-25a4-7471-81e2-2334d8f989f5 | 10 |
| Joy motion | 01a248a6-e999-7455-8de3-dc1f96a32981 | 10 |
| Curious retarget | 01a248a7-cc64-7240-aebc-0a0981175c07 | 3 |
| Sad retarget | 01a248a7-f651-7667-bacf-089fc61ce5db | 3 |
| Joy retarget | 01a248a8-dcfc-7776-a3c8-3164cef327c5 | 3 |

Total spent: 59 credits. Balance checked after completion: 365 (315 monthly, 50 permanent).

## Motion prompts

Idle, prime, 6 seconds: Standing in place, a shy friendly character gently breathes, looks left then right with a curious head tilt, gives a small warm wave with the right hand, and returns to a relaxed standing pose. Feet stay planted. Subtle natural movement, no walking.

Sad, prime, 5 seconds: Standing still, a cute shy character notices a mistake, shoulders gently slump, chin lowers, head slowly shakes no twice, then right hand softly wipes below the right eye, and both hands settle near chest. Gentle disappointed pantomime, feet stay planted, no walking.

Joy, prime, 4.5 seconds: A small delighted character does a gentle anticipation crouch, one little joyful hop with both hands raised beside the cheeks, lands softly with bent knees, then clasps hands happily at the chest and settles. Stationary, facing forward throughout, no spin, no travel.

## Added animation work

Meshy's automatic rig supplies body bones, not a facial rig. `src/bunny-3d.js` adds local eyelid, brow/muzzle, smile and ear morphs plus head-attached tear geometry. Gaze follows the pointer gently. Body actions crossfade; one-shot expressions replay after repeated wrong answers. Head/chest rotations are softened during extraction to suit an oversized head. Root travel is anchored to the parcel stage. Reduced motion uses a still pose and expression changes; background tabs stop advancing/rendering the character.

The original reference has softer, finer fur than the real-time mesh: the 3D version uses textured surface detail, not strand fur. The parcel and room retain their existing illustrated assets and unwrap animation.

## Rebuild assets

`node scripts/prepare-bunny.mjs`

`node scripts/extract-bunny-motion.mjs idle`

`node scripts/extract-bunny-motion.mjs sad`

`node scripts/extract-bunny-motion.mjs joy`

Generation responses are stored privately under `art/meshy`, not copied to the public site. Do not submit another create command to fetch an existing asset: reuse its saved task ID.
