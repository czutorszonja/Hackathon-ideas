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
Done (30 Nov 2026):
1. DONE Pattern engine for all six modules (skirt base, skirt length, shorts base, trouser leg, bodice, sleeve) per Aldrich blocks, with waist tabs / side lacing, exact Fit Standard joins, reversible two-fabric cutting, outfit fabric estimate and zero-waste leftovers idea (studio/js/garments/).
2. DONE 3D preview of every module on the mannequin or a scan, reversible face toggle, "your body changes" slider (studio/js/preview3d.js and friends).
3. DONE SZUGAR visual identity and outfit builder in the studio (network szugar_studio).
4. DONE Two designer sites (designers/pipacs, designers/kavics) and the deadstock supplier rebrand (fabric-shop, network remnant_room), agentified and linked through consent-gated bridges.
   Tests: studio 190, fabric-shop 56, pipacs 46, kavics 46, all passing; every `build_network.mjs --check` up to date.

Remaining:
5. Host the four sites on separate HTTPS origins, then replace the local URLs:
   - studio/js/config.js lines 9, 21-22, 28-29 (fabricShopUrl, designer url + network)
   - studio/szugar_studio.hocon lines 44-46 and 125-127 (partner networks), then rebuild studio/szugar_studio.network.json
   - studio/bridge/bridge-actions.js lines 26-28 and studio/agent-manifest.json lines 28-30 (trusted partner origins)
   - fabric-shop/bridge/basket-window.js line 29 and fabric-shop/js/catalog.js line 579 (studio origin)
   - designers/{pipacs,kavics,_template}/bridge/bag-window.js line 32 and js/collective.js line 8 (studio origin); run designers/sync.mjs after editing _template
   - re-run all builds with --check, all tests, and scripts/check_partner.mjs against each hosted origin.
6. Live end-to-end test with a real visitor key (Otari, alibaba/qwen3.8-flash): studio -> designers search/check/add-to-bag -> supplier, every consent card.
7. Devpost write-up and demo video before 11 Jan 2027.

## Source material
The founder's 2022 business report, concept development report and 2023 CYP essay (not in the repo). Key points are summarised in the project memory and in this plan.
