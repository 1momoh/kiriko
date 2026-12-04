# Kiriko

Kiriko is a 2D arcade thriller set in a closed building. Cross the lobby, get the case from the laser room, and reach the exit before the alarm runs out. The player is a clumsy raccoon in an oversized trench coat and a little eye mask. Round ears and a bushy striped tail peeking out from the coat make the silhouette recognizable at a glance. Preserve the existing Logo B geometry.

Draw sprites like a confident ink sketch scanned into the game. Use slightly wobbly edges, uneven line weight, and flat fills. Reserve the finest strokes for details that can disappear at tile size without losing the silhouette. The raccoon can use a warm grey-brown for fur.

## Palette and type

| Color | Hex | Use |
| --- | --- | --- |
| Ink | `#101822` | Outlines, wall faces, HUD background |
| Slate | `#435568` | Floors, door frames, guard helmets |
| Bone | `#F3EAD2` | Text, visor highlights, stair edges |
| Amber | `#F6BB53` | Trench coat, case, lock, donut |
| Sea Glass | `#76C6BA` | Fixer shell, stair rails, open threshold, smoke bomb band |
| Alarm Red | `#F46B65` | Guard shoulders, lasers, alarm, FIRE control, donut icing |

The title pairs the official blue Logo B symbol with the word Kiriko hand-lettered in Bone. Keep the HUD grandma-plain with direct prompts and large controls. Set HUD labels and prompts in Atkinson Hyperlegible Next Bold, with regular weight for supporting copy. Use 18 CSS px minimum for visible HUD text, 24 px tabular numerals for the timer, and a 24 px bold FIRE label in a button at least 120 × 52 CSS px. Keep HUD text off the playfield on a solid Ink panel.

## Camera and tile plans

Use a fixed overhead camera with a slight front view on sprites so visors, treads, and latches stay visible. The grid is orthogonal, with 32 × 32 native pixels per tile. Keep the entire current room in frame. Center the room on whole pixels, render at 1× or 2× with nearest-neighbor filtering, and change rooms on a hard cut. The same alarm timer starts on entering the lobby and keeps counting through both routes and the room cut.

Each plan is 14 tiles wide and 10 tiles high. Columns run left to right and rows top to bottom, starting at 1.

**Lobby · 448 × 320 native pixels**

```text
##############
#...C....D...#
#...C........#
#.....G..+...#
#..##....+...#
#........+...#
#....C.......#
#....C.....S.#
#.P.F........#
##############
```

- `#` wall, `.` clear floor, `C` counter, `+` floor detail, `P` player start, `F` fixer start, `G` guard start, `D` paid shortcut, `S` stairs.
- The guard patrols row 4 between columns 7 and 12, turning at each end. Counters block sight and give the player cover. Use a low-contrast floor stripe for the `+` tiles.
- The locked door at (10, 2) leads straight to the laser room at (10, 8). The stairs at (12, 8) lead to (3, 8) through a short, threat-free descent that spends several seconds on the shared clock. If the charge is blocked, keep the door shut and point to the stairs.

**Laser room · 448 × 320 native pixels**

```text
##############
#..........E.#
#......K.....#
#............#
#.LLLL..LLLL.#
#............#
#....LLLL....#
#.S......D...#
#............#
##############
```

- `L` active beam tile, `K` case, `E` exit. The route letters mark arrival tiles with clear floor on every adjacent interior tile.
- The lower beam at row 7 occupies columns 6–9. Crossing row 5 is possible through the center gap at columns 7–8 or along the outer aisles at columns 2 and 13. Keep beam endpoints visible and align each beam's danger area with its marked tiles.
- The case is at (8, 3). Illuminate the exit at (12, 2) after pickup.

## Readability

| Element | What the player sees |
| --- | --- |
| Player | Round ears, dark eye mask, cream muzzle, striped tail, and an Amber trench coat with sleeves that hang past the wrists. Alternate a long, awkward step with a shorter recovery step. |
| AI fixer | Small robot partner with a low, wide Sea Glass shell, side pods, a crooked antenna, and two Bone eyes. |
| Guard | Broad helmet, straight Bone visor, and red shoulders. Clip a lightly tinted vision cone to walls and counters. Add a solid rim and a `!` over the helmet when the guard spots the player. Rotate the cone with the guard's facing. |
| Shortcut door | Closed steel leaf, visible seam, amber lock. Open state shows the floor through the frame, with a Sea Glass threshold. |
| Stairs | Repeated Bone nosings and Sea Glass rails. The arrow follows the direction into the stairwell. |
| Lasers | Thin Alarm Red beam with a bright Bone core and a square emitter at each end. The core goes dark while the beam is off. |
| Case | Blocky amber luggage, top handle, paired Bone latches. Remove the floor sprite on pickup and add a case icon beside the timer. |
| Donut | A red-iced ring the player can pick up. Throw it to draw a guard toward where it lands. |
| Smoke bomb | A round Slate bomb with a crooked wick and Sea Glass band. The fixer sells it. Smoke briefly breaks the guard's line of sight. |
| Cover | A broad supply crate with Sea Glass bracing. Counters also work as cover. Show enough height and width for the raccoon to disappear behind it. |

## Chase and hide

When a guard spots the raccoon, show the alert above the guard and start a brief chase. The raccoon can round a counter or duck behind a crate to break line of sight. The guard checks the last place they saw the raccoon, then returns to patrol if the raccoon stays hidden. The alarm clock keeps running throughout.

## HUD copy

| When | On screen |
| --- | --- |
| During both rooms | **Alarm in 0:42** |
| Near the shortcut | **Pay to open the shortcut.** |
| Charge fails | **Charge blocked. Take the stairs.** |
| Near the stairs | **Take the stairs.** |
| Fire control | **FIRE** · Fire this helper. |
| After firing | **Helper fired.** |
| Before pickup | **Get the case.** |
| After pickup | **Case secured. Get to the exit.** |
| Spotted | **A guard saw you. Get behind cover.** |
| Chase ends | **You lost the guard.** |
| Alarm expires | **The alarm went off.** · **Try again** |

Keep the FIRE control in the same HUD position across both rooms. Give it an Alarm Red fill with Ink text and a visible focus outline. Retry starts at the lobby with a fresh timer and a reset room state.

## Feedback

- **Hit flash** — swap the affected sprite to Bone for 80 ms, then restore its colors. Keep the floor and HUD steady.
- **Door slam** — snap the leaf into place and jolt the door art one native pixel for 70 ms. Leave the frame and collision edge aligned to the tile.
- **Alarm pulse** — during the final ten seconds, pulse a two-pixel Alarm Red border once per second. Keep the timer readable. A steady red border serves as the reduced-motion state.
- **Case pickup** — lift the case two native pixels and clear it within 120 ms. Update the HUD icon on the pickup frame.

## Sprite handoff and credits

`public/game/` contains transparent RGBA PNGs. Gameplay sprites use 32 × 32 canvases with a center placement anchor at (16, 16). Characters are front-facing three-quarter views, with the visible ground contact near the bottom of the tile. Every gameplay `@2x` file is an exact 64 × 64 nearest-neighbor enlargement. Keep nearest-neighbor filtering when drawing either size. Door sprites share the same frame registration. Use `player-walk-1` and `player-walk-2` as alternating steps with `player` as the idle or passing pose. Alternate `guard` and `guard-walk-1` for a short patrol loop.

The still title lockup is 449 × 110 native and 898 × 220 at 2×. Place it on Ink.

- Blue Logo B symbol from the project's existing title asset and brand files in `docs/brand/`.
- Ink-sketch sprites and title lettering created for Kiriko with Codex and ImageGen.
- Atkinson Hyperlegible Next designed for the Braille Institute.

## Done files

Each line lists the native PNG and its nearest-neighbor 2× pair in `public/game/`.

- `player.png`, `player@2x.png`
- `player-walk-1.png`, `player-walk-1@2x.png`
- `player-walk-2.png`, `player-walk-2@2x.png`
- `fixer.png`, `fixer@2x.png`
- `guard.png`, `guard@2x.png`
- `guard-walk-1.png`, `guard-walk-1@2x.png`
- `case.png`, `case@2x.png`
- `door-locked.png`, `door-locked@2x.png`
- `door-open.png`, `door-open@2x.png`
- `stairs.png`, `stairs@2x.png`
- `title.png`, `title@2x.png`
- `donut.png`, `donut@2x.png`
- `smoke-bomb.png`, `smoke-bomb@2x.png`
- `cover.png`, `cover@2x.png`
- `docs/game/ART-DIRECTION.md`
