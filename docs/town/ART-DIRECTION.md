# KIRIKO · Helper Town art direction

**Gemini Neon · First playable checkpoint · Friday, 4 December 2026, 18:00 WAT**

Open behind the player in a small Lagos-inspired courtyard in late-morning sun. Ada, the shaded money-changing stall and the notice board should be recognizable from the first camera position. Spend the detail budget at eye level on painted plaster, worn concrete, stitched cloth and the hands and faces of three adults. Use realistic human proportions and everyday movement. Exclude voxel geometry, toy-like low-poly styling, neon, night lighting and fog walls.

## Palette

| Colour | Hex | Where it belongs |
| --- | --- | --- |
| Limewash cream | `#F4E7CF` | Sunlit plaster, paper and light HUD text. The warm tint ties receipts to the courtyard walls. |
| Worn concrete | `#A69D8E` | The continuous walking surface. A subdued grey-brown lets people and landmarks stand out. |
| Awning blue | `#33586A` | Faded canvas at the stall. The cool shade gives the player an easy landmark across the yard. |
| Brick red | `#AC392C` | Wax seals and the brief over-budget cue. The same pigment feels at home on painted trim. |
| Brushed brass | `#B9904F` | The crown and small fasteners. A muted yellow metal catches the sun at the board. |
| Warm charcoal | `#211D19` | Board lettering and opaque HUD panels. It echoes dark timber in the shade and gives cream text strong contrast. |

Treat these as sRGB colour targets. Concrete and plaster still need scanned roughness and normal detail. Keep wall wear near the base, at corners and where people touch the surface.

## Plaza plan

Coordinates are in metres from the inside southwest corner. X increases east and Y increases north. The ground is 20 × 20 m. This top-down sketch shows relative placement. Use the coordinates for blocking.

```text
                           N ↑
           20 m ┌──────────────────────────┐
                │   Notice board   Stand  │
                │         ↑                │
                │         └──────── Stall │
                │                    ↑     │
                │ Tunde       Ada ───┘     │
                │              ↑           │
                │            Start         │
            0 m └──────────────────────────┘
              (0,0)           E →        20 m
```

| Landmark | Position | Blocking |
| --- | --- | --- |
| Player start | (10, 3) | Face north. The offset third-person camera looks past the player's shoulder to Ada. |
| Ada | (11, 9) | Waits in open sun, about six metres from spawn. Leave two metres for approaching and turning. |
| Tunde | (4, 10) | Idles at the west façade with a view into the courtyard. Ada gets the first job prompt. |
| Money-changing stall | (16.5, 14) | Counter faces south. Ada approaches via (16.5, 11.5). |
| Notice board | (9, 18.5) | Faces south. Ada stops at (9, 16) to post her card. |
| Crown stand | (12, 18) | Just east of the board, clear of the approach. The crown starts here and rises over Ada after payout when her recorded profit is positive. |

Wrap the perimeter in one- and two-storey plaster façades with closed street doors. Set the south wall back just enough to leave camera clearance behind spawn. Use continuous collision at the collar and keep the central route at least 2.5 m wide. Keep doors and façade details secondary to Ada and the stall. A roughly six-metre walk to Ada and two short legs between landmarks should cover the guided loop.

## Light and materials

- **Sun.** Start with a directional key at 55° elevation, azimuth 110° clockwise from north, colour `#FFF0DA`. Shadows fall west-northwest. Keep the shadow core crisp and soften edges slightly, with clear contact at shoes and posts.
- **Sky and exposure.** Use the bundled 2K Poly Haven HDRI as the visible sky and ambient environment. Rotate it to match the key's azimuth. Start environment lighting at 0.45 and exposure at 1.0 (0 EV), with ACES Filmic tone mapping and sRGB output. Tune in the spawn shot until faces in shade and sunlit cream plaster both retain detail.
- **Bloom and SSAO.** Start bloom at intensity 0.12 with a scene-linear luminance threshold of 1.0. Let the hottest brass highlight catch it briefly. Keep HUD composited after scene effects. Start SSAO with a world-space radius of 0.30 m and a strength of 0.25 on a 0–1 scale, or match that look in the available pass. Check soles, wall bases and the underside of the counter for soft grounding without dark halos.
- **Surface finish.** Use Poly Haven PBR maps for worn concrete and painted plaster where available. Keep pores and scratches small enough to read as material texture at pedestrian distance. Use matte paint and cloth, worn timber edges and restrained metal specular highlights.

## People

Use the existing Rocketbox adults and official neutral walk, breathing idle and gestural talk clips. Keep adult scale around 1.60–1.85 m and match walking speed to the stride so feet feel planted. These are wardrobe targets for the existing rigs. Use ordinary adults in civilian clothes, with natural skin tones in both sun and shade. Exclude uniforms, badges, tactical gear and child proportions.

- **Ada** wears a warm ochre short-sleeve top, dark straight trousers and flat shoes. Keep her arms free and use a small talk gesture when she accepts the job.
- **Tunde** wears a muted blue overshirt over a light tee, dark denim and everyday shoes. Give him a relaxed breathing idle. His position against the west wall keeps the walk toward Ada clear.
- **Player** wears a light neutral tee, mid-tone trousers and worn sneakers. Keep the shoulder silhouette clean for third-person framing. Use walk and idle.

## Props

| Prop | Build and silhouette |
| --- | --- |
| Money-changing stall | About 2.8 m wide × 1.8 m deep × 2.5 m high. Use a 0.95 m timber counter, slim posts and a slightly sagging blue canvas awning with a stitched hem. Paint “Money changing stall” on a cream fascia in charcoal lettering and check legibility from Ada's starting spot. Give the budget rejection a single brief red flash on the fascia or counter edge. |
| Notice board | Roughly 1.8 m wide × 1.2 m high, with the bottom edge 0.8 m off the ground. Use oiled timber, two posts and cream cards about 22 × 30 cm. A brick-red wax disc and bold “Work checked” title carry the proof beat. Keep the latest card close to eye level, with room around it for the stamp to read. |
| Profit crown | A brushed-brass band about 28 cm wide with three broad tips, on a plain 0.95 m stand. After payout, hold the crown about 25 cm above Ada's head. Read its silhouette at 3–5 m and keep it clear of the awning and HUD. Show the profit amount in the HUD using payout less recorded input costs. |

## HUD and demo shots

Use **Inter**, with **system-ui** as fallback. Set prompts, buttons, status text and “For judges” to at least 18 CSS px, with 20 px prompts at weight 600 and 24 px results at weight 700. Use cream text on opaque warm charcoal for about 13.7:1 contrast. Keep status words readable when the scene flashes red. Place one current instruction or status in the lower safe area. Hold important results until the next action or beat. Put the quiet “For judges” link in a corner outside the prompt.

Use the shots as holds in the live third-person view. The first job is a check of a public list. For the board, keep payment behind the proof beat and show the actual short finding only once the check returns.

| Beat | Camera and action | Main HUD copy |
| --- | --- | --- |
| Approach | Open behind the player. Ada is straight ahead with the stall past her right shoulder. | “Walk to Ada. Press E to give her a job.” |
| Pay once | Hold at conversational distance. Ada acknowledges the job with a small talk gesture. | “Pay once with practice money.” |
| Stall and rejection | Follow Ada to the counter. Hold the stall sign as the over-budget request triggers one short red flash. | “Over budget. No money spent.” |
| Cheaper spend | Keep the same view for the approved retry, then follow Ada toward the board. | “The cheaper option went through.” |
| Work and proof | Show the actual list-check result, then frame the paper as its wax stamp lands on the board once proof is confirmed. | “Ada checked the list.” → “Proof posted.” |
| Payout and crown | Widen to include Ada and the stand. Once payout is recorded, lift the brass crown into clear sky above her. | “Ada was paid.” → “Ada kept [profit] after costs.” |
| Shutoff | Hold on Ada and the settled proof. Show the confirmed shutoff, then the rejection of a later spend request. | “Turn off Ada’s spending.” → “Spending off. No money spent.” |

The quoted lines are successive states. During a new run, wait for each recorded outcome before moving to its success state. Label recorded runs “Practice replay.” Keep the existing engine story visible through “For judges” with ENS helper identity and payout preference, Uniswap conversion, Hedera spend limits and proof, and payout evidence. The 120 USDC record attributes the over-cap block and cheaper retry to Tunde (`kirikoscout.eth`). Use those as a clearly attributed example if replaying that pair. Ada’s (`kirikoscribe.eth`) record has the $3.10 allowed spend and a $1.50 request rejected after shutoff. The stall is the conversion landmark and the place where spending decisions are surfaced. Preserve the distinction between conversion and the recorded input-spend decisions in the judge view. [Existing job evidence](../live/job-120.json) · [ENS records](../live/ens-records.json)

## Credits and licences

- **Microsoft Rocketbox** · Adult avatars by the Rocketbox team, published by Microsoft Research under MIT, © 2020 Microsoft. The local web GLBs come from the `codepawl/rocketbox-avatars-glb` conversion. Walk, idle and talk are the official Rocketbox FBX clips. Keep the MIT notice with the bundled assets. The upstream repo carries MIT and its animation-specific licence clarification remains open. [Project credits](CREDITS.md) · [MIT notice](ROCKETBOX_LICENSE.md) · [Upstream library](https://github.com/microsoft/Microsoft-Rocketbox) · [Animation licence question](https://github.com/microsoft/Microsoft-Rocketbox/issues/24)
- **Poly Haven** · CC0 for the existing Syferfontein 18d Clear PurSky HDRI and Poly Haven PBR textures selected for the courtyard. Record the texture titles when the final maps are selected. [HDRI asset](https://polyhaven.com/a/syferfontein_18d_clear_puresky) · [Poly Haven licence](https://polyhaven.com/license)
- **KIRIKO** · Use the official option B rounded-line mark and joint with the existing wordmark. Credit it to Kiriko as the project’s brand artwork. The brand README gives the approved identity and supplies no separate logo licence. [Brand reference](../brand/README.md) · [Official wordmark](../../public/wordmark.svg)

## Done

- `docs/town/ART-DIRECTION.md`
