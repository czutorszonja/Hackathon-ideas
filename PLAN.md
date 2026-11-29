# SZUGAR — Open Agentic Web Challenge plan

Deadline: **11 January 2027, 16:00 UTC** (Devpost). Brand: **SZUGAR** — modular, reversible "Puzzleware" that grows with your body.

## The idea in one line
A collective of independent SZUGAR designer sites whose AI agents work together: the SZUGAR studio measures you (tape or 3D scan), finds your fit band or drafts made-to-measure patterns, and builds an outfit from modules offered by different designers — because every designer follows the **SZUGAR Fit Standard**, the pieces join and fit. Deadstock fabric comes from a partner supplier site.

## Sites
| Folder | Site | Role |
|---|---|---|
| `studio/` | SZUGAR Studio | Measure (tape/scan), fit band or made to measure, outfit builder, 3D preview, patterns, fabric. Agent asks designers and the supplier. |
| `designers/pipacs/` | SZUGAR × Pipacs (fictional) | 70s folk prints; sells modules in bands A–F. Agent + bridge. |
| `designers/kavics/` | SZUGAR × Kavics (fictional) | Earthy minimal linen; sells modules. Agent + bridge. |
| `fabric-shop/` | The Remnant Room | Deadstock fabric supplier. Agent + bridge. |
| `standard/` | SZUGAR Fit Standard | Shared rules (bands, joins, adjusters). Copied into each site. |

## SZUGAR Fit Standard v0.1 (`standard/szugar-fit-standard.js`)
- **Fit bands A–F**, two UK sizes each (UK 4–26), 10 cm span on bust/waist/hip. Garments are drafted at the top of the band and take in up to 10 cm, so one garment fits the band and keeps fitting as the body changes.
- **Made to measure**: drafted at your measurement + 5 cm, worn at the middle setting: ±5 cm room.
- **Adjusters**: side button-tab adjusters on waists (3 positions, 2.5 cm apart, each side up to 5 cm); side lacing over an underlay on bodices.
- **Joins**: reversible separating zips at fixed lines with a fixed circumference per band: skirt length (30 cm below waist), trouser leg (6 cm below crotch), sleeve (10 cm below shoulder point).
- **Modules**: skirt base + skirt lengths (knee/midi/maxi × straight/A-line/flared); shorts base + trouser legs (knee/ankle × straight/wide/flared/balloon); bodice (square/boat/high/V neck, cap sleeve) + sleeves (elbow/wrist × straight/bell/bishop/puff).
- **Reversible**: every module is two full layers (side 1 print, side 2 plain), seams enclosed.

## Build phases
1. Pattern engine for all modules (lower body; upper body) — drafted per Aldrich blocks, with adjusters, joins, reversible cutting.
2. 3D preview for all modules on mannequin or scan; reversible face toggle; "your body changes" slider.
3. SZUGAR visual identity + outfit builder in the studio.
4. Two designer sites + deadstock supplier rebrand, agentified and linked.
5. Host on separate HTTPS origins, replace local URLs, live test, Devpost write-up and video.

## Source material
The founder's 2022 business report, concept development report and 2023 CYP essay (not in the repo). Key points are summarised in the project memory and in this plan.
