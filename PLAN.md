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
   Tests: studio 422, fabric-shop 59, pipacs 53, kavics 53, all passing; every `build_network.mjs --check` up to date.
   Fix round done (30 Nov 2026): trouser legs, sleeve joins, layouts, scan checks, accessibility and site fixes after a full review.

Known issues (open after the fix round):
- [major] Trouser-leg hems are not trued square to the seams (flared, straight-knee and balloon); hem corners not squared.
- [major] Puff sleeve body: underarm seam meets the gathered top and the hem far off square.
- [major] Made-to-measure knee balloon leg, short body, band-F hip: says "tight at the thigh" and calls a lower ring "the zip".
- [major] Made to measure does not yet keep ±5 cm at every boundary for tall band-A knee balloon legs.
- [minor] Legs: flared and big-band straight legs pinch to a tight knee curve; zip edge meets the seams at 82/98 deg; SIDE SEAM / INSIDE LEG labels cross the stitch line on tapered legs; "straight" legs are generous, knee balloon band may bind.
- [minor] Skirt-base and shorts waist darts not trued; base tells a mixed-band body to pick a smaller band that would not fit its hip.
- [minor] Sleeves: squared seams turn very tightly below the zip (about 1 cm radius); cap underarm curve hooks for large bust and slim arm; band F sleeve join fails inside ±5 when measured upper arm is large; room-to-grow band bump and cuff growth untested.
- [minor] Bodice: front waist dart is wide in every band (up to 8.5 cm, 34° at F); FRONT labels cross the grainline.
- [minor] Cutting: cuff, hem band and puff join band print grain across the layout grain; sub-millimetre loops in some cut lines; small seam-geometry nits; leftover % is measured on the lay, not the metres bought; leftovers text repeats the offcut size.
- [minor] Fit copy: "Won't fit" still has status "tight"; "Room to grow about 0 cm"; designer copy leaves the made-to-measure join basis implicit; beyond band F copy warts (says drafted made to measure while every piece is set aside; bodice/sleeve note inconsistent).
- [minor] 3D: walk is subtle from the front; plain shelves on bodice shoulders on the sample scan.
- [minor] Scan: false "hands touch thighs" note when thighs press together; says "Looks good." while thigh and rise are flagged; some errors hidden on noisy or coarse meshes; big bust on arms-down fused scans flagged but passed on; thick arms read 3-6 cm small, marked only "check"; drop zone keeps a refused file's name; measure-scan tests are slow.
- [minor] Studio: "Forget my scan" unreachable after a failed second scan; unsaved typed figures overwritten by outside changes; a tab following a link can lose its scan file; beyond band F with F chosen, auto or made to measure is refused; retrying one designer replaces the collective message; without Web Locks a second fresh tab deletes the first tab's scan (by design); one-off wording has no contact route.
- [minor] Sites: shop nav overflows 1-3 px at 380-382 px; bridge page viewport meta added only by script; merged basket/bag link lines refused whole; percent-encoded bag lines get the wrong reason; top-up message reports a cut below the minimum; dates in US order; postcode regex refuses a non-breaking space; per-site READMEs contain an absolute container path.
- [minor] Tests: Aldrich grading in the bust-point test uses 0.1 cm per cm of bust.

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
