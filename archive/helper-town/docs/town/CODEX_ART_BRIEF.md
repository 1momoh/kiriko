# Codex brief — Kiriko town art direction

You are Codex (gpt-6.2-sol). Art direction and still image assets only. Do not write application code, do not refactor the existing dashboard, do not commit, do not push, do not create AGENTS.md, and do not make videos or trailers.

## What Kiriko is now
The product is **Helper Town, named KIRIKO**: a small, realistic, browser 3D plaza (not a dashboard-first pitch). The official logo is **option B** (the rounded-line mark and wordmark already in `public/wordmark.svg` and `docs/brand/`). Keep it. Do not redesign the logo.

Deadline for a first playable checkpoint: Friday 6 PM WAT, 4 Dec 2026. Keep the plaza tiny so it can look expensive.

## Look
- **No voxels, no blocky Minecraft/Sandbox style, no low-poly toy look.**
- Characters should feel like ordinary people in a warm, sunny open-world game (the user’s words: “off GTA 6”). We cannot use Rockstar or GTA assets. We will use **Microsoft Rocketbox** humans (MIT) with official Rocketbox walk / idle / talk animations, plus **Poly Haven** CC0 HDRI and PBR textures. Credit them in the art doc.
- Warm late-morning Lagos-inspired courtyard: painted plaster walls, worn concrete, a fabric stall awning, a wood notice board, a modest profit crown on a stand. Tight space: one plaza, maybe 20×20 metres of playable ground, buildings as a backdrop collar so the player cannot wander off.
- Lighting: hard warm sun, soft contact shadows, ACES filmic tone mapping, a real HDRI sky (not a flat hex colour), subtle bloom, SSAO. No neon cyberpunk, no night scene, no fog wall.
- HUD / prompts must pass the grandma rule: 18px+ type, high contrast, one clear instruction at a time, e.g. “Walk to Ada. Press E to give her a job.” No raw crypto words on the main path. “For judges” is a separate quiet link.

## Named people and places
- **Ada** — helper, ENS `kirikoscribe.eth`. She takes a small real job (translate a note, or check a public list).
- **Tunde** — helper, ENS `kirikoscout.eth`. Present in the plaza but the first guided job is Ada only.
- **Player** — third-person character, walk and idle.
- **Swap stall** — the place Ada walks to when she needs to change money (Uniswap, but the sign should read in plain words, e.g. “Money changing stall”).
- **Notice board** — Hedera proof stamps appear here as paper/wax-stamp cards, not as explorer dumps.
- **Profit crown** — sits on or above the helper who made a profit; it should be readable from a few metres away.

## Deliverables (write these files only)
1. `docs/town/ART-DIRECTION.md` — the working bible for Gemini Neon:
   - Palette (4–6 named hex values) and why they belong to this courtyard
   - Type for HUD (one or two families, sizes, contrast notes)
   - Top-down plaza layout with approximate metres and what sits where (Ada, Tunde, stall, board, crown, player start)
   - Lighting recipe: sun colour/angle, exposure, tone mapping, bloom and SSAO starting values
   - How Ada, Tunde and the player should look (everyday clothes, not uniforms, not children, not police/military)
   - How the stall, notice board and crown should be built (materials, scale, silhouette)
   - Shot list for the live demo (the “wow” beats: too-big spend flashes red at the stall, cheaper spend goes through, stamp hits the board, crown appears, revoke moment)
   - Grandma HUD copy for the guided first job, in plain words
   - Credits and licences for Rocketbox, Poly Haven, and logo B
2. Still image assets only, if useful, under `docs/town/ref/` (top-down layout sketch, colour keys, HUD frame). PNG or SVG. No video. No new logo. No fake screenshots that claim to be the running game.

## Constraints
- Reuse the existing Kiriko engine story; do not invent a new brand.
- Do not add AGENTS.md, .env, or secrets.
- When you finish, leave a short “done” note at the end of ART-DIRECTION.md listing every file you wrote.
