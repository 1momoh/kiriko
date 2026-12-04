# Kiriko Design Direction

Kiriko’s interface is a light, high-contrast page — not a dark crypto dashboard.

## Core Layout Motif: The Upside-Down K

The upside-down **K** is the structural grid of the application, not a decorative icon tucked into a corner:

- **Top bar (the spine of the upside-down K):** A thick horizontal job rail spanning the canvas. It anchors the Kiriko wordmark, active job title, client single-payment token, and live settlement state.
- **Central joint:** Positioned directly beneath the job rail, where the single client payment converts and branches.
- **Two downward legs (the split lanes):** Two equal, legible payout lanes descending from the joint — **Agent A** on the left and **Agent B** on the right. Each lane displays the agent's ENS name, resolved payout token, Hedera account, HCS deliverable hash status, spend-gate trace (blocked over-cap quote, allowed cheaper call, revoke status), and external proof slots (HashScan, HCS, Uniswap tx).

On narrow viewports, the joint and rail remain visible above stacked lanes so the parent-to-split hierarchy stays intact.

## Color System

| Role | Token | Hex | Usage |
| --- | --- | --- | --- |
| Ground | `--paper` | `#EEF1F6` | Cool light paper page background |
| Surface | `--surface` | `#F7F9FC` | Elevated ledger cells and lane panels |
| Ink | `--ink` | `#152033` | Primary typography, figures, strong borders |
| Muted Ink | `--ink-muted` | `#4A5872` | Metadata, secondary labels, timestamps |
| Rule | `--rule` | `#C5CCD8` | Hairline dividers, ledger borders, empty proof slots |
| Accent | `--kiriko-blue` | `#5280E8` | Upside-down K mark, active rail joint, primary indicators |
| Status: Blocked / Revoked | `--blocked` | `#B83B2E` | Over-cap quote rejection and post-revoke denial |
| Status: Allowed / Released | `--allowed` | `#1E6B4B` | Within-cap approval and HCS-verified release |

## Typography

- **Display & Wordmark:** `Fraunces` (optical-size serif) for the `Kiriko` wordmark, job title, and key numeric callouts.
- **UI & Tabular Figures:** `IBM Plex Sans` for interface copy, badges, ENS names, and aligned monetary figures (`font-variant-numeric: tabular-nums`).
- **Hashes & Addresses:** System monospace (`ui-monospace`, `SFMono-Regular`, `Menlo`) for tx hashes, HCS sequence numbers, and Hedera account IDs.

## Motion

Motion is restrained and tied strictly to settlement structure:
- On load, the job rail draws in and the split connector traces downward from the central joint into the two agent lanes.
- All animations and transitions are disabled or reduced to instant state changes under `@media (prefers-reduced-motion: reduce)`.

## Non-Negotiable Constraints

- **Light editorial paper only** — no dark-mode dashboard chrome.
- **No generic UI kits** — plain CSS, no shadcn, no Radix default card kit.
- **No AI-slop visuals** — no purple gradients, no glassmorphism, no glowing neon borders, no stock sparkle/robot/brain icons, no Inter-only typography.
- **Brand mark** — the final logo will be chosen from a few original options and then copied into `public/`. Until then the header and favicon use a simple inline upside-down K in `#5280E8`.


## Official mark

The official Kiriko mark is **option B — rounded line and joint**. The wordmark spells **Kiriko**. Assets live in `docs/brand/` and `public/`.
