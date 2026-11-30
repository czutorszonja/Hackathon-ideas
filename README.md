# SZUGAR — Open Agentic Web Challenge entry

A collective of open agentic websites, built for the
[Open Agentic Web Challenge](https://cognizant-agenticweb.devpost.com/). **SZUGAR** makes
modular, reversible **Puzzleware** that grows with your body: bases and zip-on pieces, each
a print on one side and a plain on the other. Independent designers sell pieces that join
because they all follow the **SZUGAR Fit Standard** (`standard/szugar-fit-standard.js`):
fit bands A–F (or made to measure), adjusters that take a piece in by up to 10 cm, and
fixed join circumferences per band.

| Folder | Site | Network | Local URL |
| --- | --- | --- | --- |
| `studio/` | **SZUGAR Studio**: measure (tape or 3D scan), fit band or made to measure, Puzzleware outfit builder with pieces from the collective, 3D preview inside out and as your body changes, print-at-home patterns, both cloths' metres and leftovers | `szugar_studio` | http://127.0.0.1:8080/ |
| `designers/pipacs/` | **SZUGAR × Pipacs** (fictional): 70s folk prints | `pipacs` | http://[::1]:8082/ |
| `designers/kavics/` | **SZUGAR × Kavics** (fictional): linen, hemp, indigo | `kavics` | http://[::1]:8083/ |
| `fabric-shop/` | **The Remnant Room** (demo): deadstock fabric, reversible pairs | `remnant_room` | http://localhost:8081/ |

The studio's assistant asks the designers for pieces in the visitor's band and the
supplier for deadstock cloth for both faces, each only after the visitor allows it on a
consent card; adding to a designer's bag or the shop's basket happens in that site's own
window. Everything runs in the browser: no server code. Visitors bring their own AI key
(default router: hosted Otari, model `alibaba/qwen3.8-flash`). The designers and the shop
are fictional demos: no payment, nothing made or posted.

## Run locally

Needs Node.js 22+ and the challenge's starter kit (for the build and serve scripts):

```shell
git clone https://github.com/cognizant-ai-labs/agentic-web ../agentic-web
S=../agentic-web/skills/agentify-website/scripts
node $S/serve_site.mjs studio --port 8080 --open-as 127.0.0.1
node $S/serve_site.mjs fabric-shop --port 8081 --open-as localhost
node $S/serve_site.mjs designers/pipacs --host ::1 --port 8082 --open-as '[::1]'
node $S/serve_site.mjs designers/kavics --host ::1 --port 8083 --open-as '[::1]'
```

The host names matter: the runtime keeps its key cookie per host name, and it treats only
`localhost`, `127.0.0.1` and `[::1]` as local. So there are three host names here: the studio
(`127.0.0.1`), the supplier (`localhost`) and the two designers, which share `[::1]` (and its
key cookie) on ports 8082 and 8083.

On a machine without IPv6 `--host ::1` cannot start. Serve the designers with
`--host 127.0.0.1 --open-as 127.0.0.1` instead: the shops work, but the studio (which asks
`http://[::1]:8082` and `:8083`) shows both designers offline, and the studio→designer
partner checks below cannot run. Run those on a machine with IPv6 (they were not run in
the IPv6-less container this was built in; the same checks pass against
`http://127.0.0.1:8082/pipacs` and `http://127.0.0.1:8083/kavics`).

## Test

```shell
npm test                                     # every site's unit tests (studio, supplier, both designers)
npm run test:studio                          # or one site: test:studio, test:shop, test:designers
node $S/build_network.mjs studio/szugar_studio.hocon --manifest studio/agent-manifest.json --check
node $S/build_network.mjs fabric-shop/remnant_room.hocon --manifest fabric-shop/agent-manifest.json --check
node $S/build_network.mjs designers/pipacs/pipacs.hocon --manifest designers/pipacs/agent-manifest.json --check
node $S/build_network.mjs designers/kavics/kavics.hocon --manifest designers/kavics/agent-manifest.json --check
```

## Before hosting (replace the local addresses)

Host each site on its own HTTPS origin, then follow "Hosting" in `studio/README.md`,
`fabric-shop/README.md` and `designers/README.md`: partner network URLs in
`studio/szugar_studio.hocon` (`tools`, `link_labels`), origins in
`studio/agent-manifest.json` (`allowed_peers`), `studio/js/config.js` (`SITE`,
`COLLECTIVE`), and the studio's origin in the shops' bag and basket windows. Rebuild the
networks and run the tests.

## Drafting method

The blocks follow Aldrich, *Metric Pattern Cutting for Women's Wear*, adapted to the Fit
Standard (`studio/js/garments/`). Always make a toile first. See `PLAN.md` for the plan
and the standard.
