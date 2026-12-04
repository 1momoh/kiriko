# Codex — restyle Kiriko sprites (do not start over)

The game's name is still **Kiriko** only. Never title it "Kiriko Heist". Logo B stays.

The player chose a new look while prototyping in Google Pillowfort. If Pillowfort files appear later, treat them as visual reference only — never copy their code. Right now, redo art direction and sprites yourself.

## New look (required)
- The **player is a clumsy raccoon** in an **oversized trench coat and a mask**. Silhouette should read in one second: round ears, bushy tail peeking from the coat, coat too big, little mask.
- Art is a **hand-drawn sketchy cartoon with ink outlines**. Wobbly, uneven, slightly imperfect line work. Not clean vector, not watercolor, not glossy cell-shade, not photoreal, not "AI slop". Think a confident ink sketch scanned into the game, then flat fills from the existing palette (Ink `#101822`, Slate `#435568`, Bone `#F3EAD2`, Amber `#F6BB53`, Sea Glass `#76C6BA`, Alarm Red `#F46B65`) — you may adjust slightly if the raccoon fur needs a warm grey-brown, but keep high contrast for the HUD.
- Same 32 px tile grid (ship `@1x` and `@2x` PNGs, transparent). Nearest-neighbor. Characters may be 32–48 px tall if the coat/tail need it, but keep them on the 32 px grid.

## New / replaced sprites under `public/game/`
Replace the existing clean player/fixer/guard/case/door/stairs/title frames with this ink-sketch style:
- `player.png`, `player-walk-1.png`, `player-walk-2.png` (and `@2x`) — clumsy raccoon in the big coat; walk should feel a bit ungainly
- `fixer.png` (+ `@2x`) — also sketchy; a small partner, not a second raccoon unless that reads clearly
- `guard.png`, `guard-walk-1.png`
- `case.png`, `door-locked.png`, `door-open.png`, `stairs.png`
- `title.png`, `title@2x.png` — the word **Kiriko** only, plus Logo B if it fits, sketchy ink consistent with the rooms
Add:
- `donut.png` (+ `@2x`) — a pickup that will distract guards
- `smoke-bomb.png` (+ `@2x`) — a small bomb the fixer can sell
- `cover.png` (+ `@2x`) — something to duck behind (a crate, desk, or column) with enough mass to hide a raccoon

## Also update
`docs/game/ART-DIRECTION.md`: record this character, the sketchy ink style, cover, donuts, smoke bomb, and a short chase-and-hide beat (a guard spotting you starts a brief chase; the player can duck behind cover to shake them — not an instant restart). HUD stays grandma-plain and 18px+. End with a done-file list.

Do not write game code. Do not commit. Do not create AGENTS.md. Do not touch `.env`. Do not make videos.
