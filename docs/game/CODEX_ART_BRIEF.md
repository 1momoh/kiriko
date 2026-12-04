# Codex brief — Kiriko 2D art (planning + sprites)

The game's name is **Kiriko** only. Never title it "Kiriko Heist" or put "Heist" in the wordmark, title screen, window title, or file names. A heist may describe the *gameplay* in a design note, not the product name.

You do art direction and still 2D sprites only. Do not write application code, do not commit, do not push, do not create AGENTS.md, do not make videos or trailers, do not touch `.env`.

Helper Town (3D plaza) is being archived. Do not continue its GTA-like look. Logo B stays (`public/wordmark.svg`, `docs/brand/`).

## Look
A tight 2D arcade thriller: top-down or 3/4 view, readable at a glance, juicy but not sloppy. No photoreal GTA, no voxels, no gooey neon-cyber "AI" clichés, no Inter-on-cream generic UI. Distinct silhouette and palette. High contrast. HUD 18px+ plain words ("Charge blocked. Take the stairs." / "Fire this helper.").

Two rooms on one alarm timer: a **lobby**, then a **laser room**. Stairs are the slow safe route. A locked **shortcut door** is the paid route. Guards have vision cones. There is a loot **case**, an **AI fixer** companion, fail/retry, and a big **FIRE** control.

## Deliverables
1. `docs/game/ART-DIRECTION.md` — palette (4–6 named hex values), type, room layouts in tiles, camera, how guards/doors/lasers/the case read, HUD copy in grandma-plain words, juiciness (hit flash, door slam, alarm pulse), credits. No "Kiriko Heist" in the title.
2. Game-ready PNG sprites under `public/game/` (transparent, integer scale, e.g. 16 or 32 px base, plus 2x):
   - `player.png` (+ walk frames if you can)
   - `fixer.png`
   - `guard.png` (+ a second frame if you can)
   - `case.png`
   - `door-locked.png`, `door-open.png`
   - `stairs.png`
   - title treatment that says **Kiriko** only (can be a lockup with logo B + the word Kiriko, no extra subtitle brand)
3. A short "done" list at the end of ART-DIRECTION.md.

Stay in `/Users/a87/Projects/kiriko`. Do not invent a new logo.
