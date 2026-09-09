# The Jar With No Name

- Status: visual review
- Format: 9:16 vertical animated comic
- Story length: 18-22 seconds
- Audience: adults in legal markets
- Visual generation: built-in Image workflow
- Motion target: Higgsfield / Seedance, edited in Remotion

## Beat

WIZL finds an unlabeled jar, refuses to invent an answer, follows the surviving clues with his cat, and records an incomplete but honest field note.

Core thought:

> A blank is better than a beautiful lie.

Product echo:

> Read the label. Remember the experience.

## Asset Rail

- Character master: `the-jar-with-no-name__continuity-master__still__v01__selected.png`
- Review sheet: `the-jar-with-no-name__storyboard-contact-sheet__v01__review.jpg`
- Native frame size: 941 x 1672, vertical 9:16
- Delivery target after motion/edit: 1080 x 1920
- All generated frames are clean plates with no baked-in copy.

## Storyboard

| Shot | File | Story action | Editorial copy | Motion beat | Handoff |
|---|---|---|---|---|---|
| 01 | `the-jar-with-no-name__01-arrival__still__v01__candidate.png` | A sealed jar with no label waits on an apothecary sill after midnight. WIZL stops. | `A jar appeared after midnight.` | Locked camera. Rain, lantern flicker, one small staff pulse, WIZL settles from one step. | Hard cut closer. |
| 02 | `the-jar-with-no-name__02-blank-book__still__v01__candidate.png` | WIZL checks the jar. The Book remains blank. | `No label. No answer.` | Very slow push-in. Thin scan halo turns once. One page edge moves in the rain breeze. | Animate into Shot 03. |
| 03 | `the-jar-with-no-name__03-refusal-and-clue__still__v01__candidate.png` | WIZL closes the Book rather than guessing. The cat notices a trail. | `The Book refused to guess.` | One action: Book closes. Scan halo fades as the scent thread appears. Cat turns its head. Hold clean destination for 12 frames. | Hard cut after the cat look. |
| 04 | `the-jar-with-no-name__04-cat-leads__still__v01__candidate.png` | The cat is on the street and calls WIZL forward. | `But the cat found a trail.` | Cat takes one step and looks back. WIZL pivots. Trail flows deeper into the alley. | Hard cut to stairs. Do not morph cat scale. |
| 05 | `the-jar-with-no-name__05-rooftop-chase__still__v01__candidate.png` | They follow the clue above the market. | No copy. Let the score breathe. | Gentle upward camera tilt. Cat bounds two steps. WIZL climbs one step. Rain and cloak hem move. | Hard cut at the top of the trail. |
| 06 | `the-jar-with-no-name__06-washed-label__still__v01__candidate.png` | A torn label survives, but its name is washed away. | `A scent. A date. A batch.` | Locked camera. Paper flutters once. Rain slows. Cat blinks. Emerald light travels across the three clue marks. | Soft dissolve to the workbench. |
| 07 | `the-jar-with-no-name__07-honest-note__still__v01__candidate.png` | WIZL records only the clues he can verify and leaves the title blank. | `Enough to remember. Not enough to name.` | One action: quill completes one icon and stops before the empty title line. Cat breathes in sleep. Dawn brightens slightly. | Match cut from blank line to open sky. |
| 08 | `the-jar-with-no-name__08-dawn-departure__still__v01__candidate.png` | WIZL and the cat leave at dawn. The mystery remains honest. | `A blank is better than a beautiful lie.` then `The Book remembers.` | Slow locked wide hold. WIZL takes two calm steps. Tail and cloak move in the breeze. Cat blinks. Lanterns fade as sunrise grows. | End on a 16-frame clean hold. |

## Voice-over

Use a warm, intimate English read. No announcer voice.

```text
A jar appeared after midnight.
No label. No name.
The Book could have guessed.
It didn't.
So we followed what remained:
a scent, a date, a batch.
Enough to remember.
Not enough to name.
A blank is better than a beautiful lie.
The Book remembers.
```

## Social Caption

```text
Some mysteries do not need a confident answer.

WIZL found a jar with no name.
The label was gone, but a few clues remained.
So he wrote down what he knew and left the rest blank.

Your own notes matter more than a beautiful guess.

The Book remembers.

For adults in legal markets. Education only.
wizl.space
```

## Image Generation Rail

Use the continuity master as the first reference on every retry. Use the immediately previous selected frame only for local lighting and location continuity.

Base prompt:

```text
Use case: illustration-story
Asset type: vertical WIZL animated-comic storyboard keyframe
Strict references: the character master locks identity, proportions, wardrobe, cat, staff, satchel and Book; the previous frame locks only local geography, weather, palette and screen direction.
Character: exactly one small adult anthropomorphic weasel wizard with a slim agile body, elongated tapered muzzle, chestnut-brown fur, cream muzzle and chest, warm brown eyes, patched oversized purple cloak, weathered pointed purple hat, brown boots, gnarled staff with one emerald crystal, leather crossbody satchel, and exactly one small orange cat.
Style: premium hand-drawn 2D graphic novel and storybook animation keyframe, clean dark ink contour, controlled cel shading, subtle watercolor paper texture, crisp animation-friendly silhouettes. Not photorealistic, not 3D, not painterly realism, not chibi.
Frame: 9:16 vertical, important action inside a centered 80 percent safe area, no baked-in copy.
Global constraints: one WIZL, one cat, one staff and one Book; no duplicate limbs or props; no consumption; no smoke; no real brand; no readable shop signs; no text, logo, watermark, border or speech bubble.
```

Shot deltas:

1. `Arrival`: rainy midnight apothecary exterior; WIZL stops at an unlabeled sealed amber jar on a window ledge; cat remains in satchel; wide establishing frame.
2. `Blank Book`: same ledge; close-medium view; WIZL scans the jar; Book page remains completely blank.
3. `Refusal and clue`: same view; WIZL closes the Book; scan light fades; cat turns toward a thin silver-green scent thread leaving the jar.
4. `Cat leads`: cat stands on wet cobblestones and looks back; WIZL turns to follow; jar remains distant on the ledge; trail leads into the alley.
5. `Rooftop chase`: low-angle exterior stair; cat three steps ahead; WIZL climbs; trail exits through the top of frame.
6. `Washed label`: rooftop; one torn wet fragment under an amber lantern; only citrus curl, batch seal and date-grid icons remain; the name area is blank.
7. `Honest note`: sheltered workbench before dawn; jar, fragment and open Book together; WIZL writes only the three icons; title line remains empty; cat sleeps.
8. `Dawn departure`: rain-cleared rooftop; WIZL walks toward sunrise with closed Book; cat is back in satchel; no trail remains; open sky for editorial copy.

## Motion Rules

- Add copy only in Remotion, never in image or video generation.
- Animate one principal action per shot.
- Keep character face, hat silhouette, cloak patches, satchel, staff crystal and cat markings locked.
- Use hard cuts for 01 to 02, 03 to 04, 04 to 05 and 05 to 06.
- Use a soft dissolve for 06 to 07 and a blank-line/sky match cut for 07 to 08.
- Do not use frame interpolation to morph the cat between different scales.
- Environmental motion is limited to two systems per shot: rain plus lanterns, paper plus rain, or breeze plus reflections.
- Require a clean final hold on every generated clip so Remotion has an edit point.
- Reject any take that adds smoking, consumption, extra characters, readable labels, a strain name, or a second prop copy.

## Continuity Review

Current storyboard verdict: `REVIEW`

- Identity: PASS. WIZL remains a small adult weasel with stable wardrobe and silhouette.
- Visual language: PASS. All eight frames share the same inked 2D storybook treatment and night-to-dawn palette.
- Story readability: PASS. The narrative reads without baked-in text.
- Product truth: PASS. The story explicitly refuses visual identification and invented certainty.
- Cat continuity: REVIEW. Scale changes with framing in Shots 04, 06 and 07; use hard cuts rather than generated morphs.
- Prop continuity: REVIEW. Book carry position changes between chase shots; acceptable across cuts, but lock it during each clip.
- Motion approval: WAITING. Approve the still sequence before spending video credits.

## Approval Gate

Before animation, Sergey approves:

- this WIZL face and body as the working 2D continuity master;
- the orange cat design;
- the eight-shot story order;
- the English voice-over;
- the final line: `A blank is better than a beautiful lie.`
