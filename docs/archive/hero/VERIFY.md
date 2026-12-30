# What the previews and this evidence cannot show

The evidence in `docs/hero/` (DEMO.md, UX-TASKS.md) was captured in Chromium (Playwright) on a 4-CPU
container with **software WebGL (SwiftShader)**, with the sites served from the CEA worktree (the Capsule CF tree, `b374bde`) at their
local origins (`127.0.0.1:8080` the Studio, `localhost:8081` The Remnant Room; then also the two partner
shops, since retired). The screens, task 5 and pairs are re-captured on the two-site tree. The branch previews
(`https://feature-hero-puzzleware.<site>.pages.dev`, BUILD §10) deploy the same files, but this
container's proxy blocks `*.pages.dev`, so they were not opened from here. What neither the previews nor
these screenshots can prove:

1. **A real model's judgement.** The no-key route is the prepared example (fixed sentences, fixed
   calls; its replies begin "Without an AI key:" and the look's status reads "Sample look · no AI key
   needed"). The assistant turns were also run through the Studio's real
   assistant runtime (real instructions, real tool schemas, tools executed by the page), but the model
   answers came from a **scripted model** in `scripts/evidence/capsule-route.cjs`, not from a provider.
   That proves the site side (two separate calls, the stage between them, the replies shown), not that
   a given model chooses those calls. A live run needs a visitor's own key (bring your own key); none
   was used here.
2. **Real-GPU timing and phone frame rate.** In software rendering each action takes about 1-10 s to show and a
   screenshot of the live stage takes seconds, so the paced runs end later than 90 s. The timing runs
   without screenshots (`route-<size>-timing.json`) are the closest stand-in: about 91 s at 390, 107-114 s
   at 1440, where the software renderer draws a larger stage. Frame rate on a phone GPU,
   battery and heat are not measured (C4A recorded triangle counts: about 119k in the scene, up to
   232k per frame with the shadow pass for the wide-leg jumpsuit).
3. **Other browsers.** Chromium only: no Safari or iOS WebKit, no Firefox. The shop opens in a new tab
   from **Find cloth at The Remnant Room**; going back to the Studio is closing that tab.
4. **A phone's on-screen keyboard and real touch.** The 390 x 844 runs use `isMobile` and touch events;
   the keyboard stand-in is the 390 x 500 viewport test in `studio/tests/creator-browser.test.mjs`.
5. **Screen-reader output.** Labels, roles, live regions and focus order are checked in code and tests;
   no screen reader was run.
6. **The garments themselves.** The 3D pieces are the browser "tailor-hang" method (method A): drafted
   pattern pieces shaped onto the clay figure, not a cloth simulation; the zip tapes are drawn, not
   working zips; the waist tabs and side lacing are drawn from the Fit Standard's adjusters. No toile
   was sewn, so the zip positions (sleeve 10 cm below the shoulder point, skirt 36 cm below the waist,
   legs 6 cm below the crotch), the 5 cm each side the tabs claim and the reversible seams are
   unproven in cloth. The Blender drape library (`scripts/drape-library/`) is offline only and is not
   on any site.
7. **Fit across bodies.** The demo dresses the sample figure (175 / 87 / 65 / 93). Other bodies draw
   through the same path but were not photographed for this evidence.
8. **Persistence beyond one browser.** Saved looks live in that browser's localStorage (the outfit of a
   tab in its sessionStorage); nothing syncs across devices, and the evidence reopens a look in a new
   tab of the same browser, not on another device.
9. **Shops and payment.** The Remnant Room is a fictional demo shop; its bag and checkout are
   demonstrations and nothing is sold. A fabric or colour "on request" is a note, not an order.
10. **Video.** No recording is committed (size); the route is shown as numbered frames and contact
    strips. The Playwright recordings stayed in session scratch.
