# Putting the two SZUGAR sites online

Written 30 November 2026; two sites since 13 December 2026 (see **Retired projects**). Two
sites, two web addresses, one command.

| Site | Folder in the repo | Upload folder | Cloudflare project | Address |
| --- | --- | --- | --- | --- |
| SZUGAR Studio | `studio/` | `deploy/dist/studio` | `szugar-studio` | https://szugar-studio.pages.dev |
| The Remnant Room | `fabric-shop/` | `deploy/dist/remnant_room` | `szugar-remnant-room` | https://szugar-remnant-room.pages.dev |

## How it works

The sites call each other, so each one names the other's address. In the repository
those are local test addresses (`http://127.0.0.1:8080` and so on). One command swaps
them all for the real ones:

```shell
node scripts/set-origins.mjs cloudflare --out deploy/dist
```

It reads the `cloudflare` profile in `deploy/origins.json`, and writes the two sites,
ready to upload, into `deploy/dist/`. It leaves the repository as it is. It also checks
that no local address or file path is left in them, and that each site's `_headers`
file is right. It needs only Node.js, so Cloudflare can run it for you.

## Why Cloudflare Pages

- It is free, and it can build from a **private** GitHub repository.
- One project per site gives each site its **own address** (origin). The sites need
  that: each keeps its visitor's AI key and basket apart, and each trusts the other by
  address.
- It reads the `_headers` file in each site. That file lets other sites read the agent
  files (`Access-Control-Allow-Origin: *`) and locks down the sandbox worker.

**Not GitHub Pages.** All of one account's project sites share one address
(`https://czutorszonja.github.io`), only the path differs. The two sites would share
one origin: one visitor's key and storage, and no way for one site to trust another by
address. GitHub Pages also ignores `_headers`, and a private repository needs a paid
plan for it.

**Netlify works too** (see the end). It also reads `_headers`.

## Automatic updates (how the live sites are set up now)

Since 2 December 2026 every push to `main` that touches a site updates the live sites by
itself (a push to a `feature/` branch deploys previews instead; see **Branch previews**). The GitHub Action in `.github/workflows/deploy.yml` runs the command above and
uploads the two folders to the existing Cloudflare Pages projects with Wrangler. It takes
about a minute; progress shows under the repository's **Actions** tab. It can also be
started by hand there (**Deploy sites**, then **Run workflow**).

The projects were first created by direct upload, and Cloudflare cannot switch a
direct-upload project to its own Git connection later, so GitHub does the upload instead.
The addresses stay the same.

It needs two repository secrets. On GitHub (works on a phone in the browser): the
repository, then **Settings**, **Secrets and variables**, **Actions**, **New repository
secret**:

| Name | Value |
| --- | --- |
| `CLOUDFLARE_API_TOKEN` | A Cloudflare API token with the **Cloudflare Pages: Edit** permission (dash.cloudflare.com, then **My Profile**, **API Tokens**). |
| `CLOUDFLARE_ACCOUNT_ID` | The account ID shown on the Cloudflare dashboard's **Workers & Pages** page. |

To change the token later, make or roll a new one in Cloudflare and paste it into the
same secret (**Update**). Nothing in the repository changes.

## The timeline

The timeline (`docs/timeline`) is a third Cloudflare Pages project, `szugar-timeline`, at
https://szugar-timeline.pages.dev. `.github/workflows/deploy-timeline.yml` updates it after every
push to `main` that changes it, with the same two secrets. `scripts/timeline/public.mjs` writes
the uploaded copy: the same page without links to this repository, so it keeps working when the
repository is private. The older copy on GitHub Pages
(`https://czutorszonja.github.io/szugar-agentic-website/timeline/`) goes offline at that point
on a free GitHub plan.

## Branch previews (feature/** branches)

A push to a branch whose name starts with `feature/` (for example `feature/hero-puzzleware`)
deploys **both sites** as Cloudflare Pages branch previews. The live sites, `main` and
`deploy/active-origins.json` are untouched: the repository keeps the `local` profile, and
Cloudflare treats an upload with `--branch` set to anything but the production branch (`main`)
as a preview only.

Each preview is built to name the other preview, so the studio's links and the shop's basket
window work between previews just as they do between the live sites. The workflow:

1. Works out Cloudflare's branch alias from the branch name: lower case, every character other
   than a-z and 0-9 becomes `-`, cut to 28 characters (a `-` left at the end by the cut is
   dropped). `feature/hero-puzzleware` becomes `feature-hero-puzzleware`.
2. Writes the two preview origins to a file outside the repository
   (`$RUNNER_TEMP/preview-origins.json`):

   ```json
   {"studio":"https://<alias>.szugar-studio.pages.dev",
    "remnant_room":"https://<alias>.szugar-remnant-room.pages.dev"}
   ```

3. Builds with that file instead of a profile name, into `deploy/dist` only:

   ```shell
   node scripts/set-origins.mjs "$RUNNER_TEMP/preview-origins.json" --out deploy/dist
   ```

4. Uploads the two folders with `--branch "<branch name>"` to the same two projects.
5. Lists the two preview addresses in the run's summary (the **Actions** tab, the run, then
   **Summary**).

For `feature/hero-puzzleware` the previews are:

| Site | Preview address |
| --- | --- |
| SZUGAR Studio | https://feature-hero-puzzleware.szugar-studio.pages.dev |
| The Remnant Room | https://feature-hero-puzzleware.szugar-remnant-room.pages.dev |

Only pushes that touch a site (`studio/`, `fabric-shop/`, `standard/`), the
origins files or the workflow deploy; a push that changes only `docs/` or `scripts/` does not.

To build the same preview copies on a laptop (nothing in the repository changes):

```shell
printf '{"studio":"https://feature-hero-puzzleware.szugar-studio.pages.dev","remnant_room":"https://feature-hero-puzzleware.szugar-remnant-room.pages.dev"}' > /tmp/po.json
node scripts/set-origins.mjs /tmp/po.json --out /tmp/dist
grep -r "feature-hero-puzzleware.szugar-studio" /tmp/dist/remnant_room/bridge/basket-window.js
```

After a preview deploy, check that the two addresses answer and that the shop's basket window
names the preview studio:

```shell
A=feature-hero-puzzleware
for p in studio remnant-room; do curl -s -o /dev/null -w "%{http_code} $p\n" https://$A.szugar-$p.pages.dev/; done
curl -s https://$A.szugar-remnant-room.pages.dev/bridge/basket-window.js | grep -o "https://$A.szugar-studio.pages.dev"
```

If the API token cannot deploy to one of the projects, that upload fails and the run says so;
the partner flow can still be checked locally with the `local` profile.

## Or: Cloudflare's own Git connection (new projects only)

You need a free Cloudflare account. Do this twice, once per row of the table.

1. Open https://dash.cloudflare.com and sign in.
2. Go to **Workers & Pages**, then **Create**, then the **Pages** tab, then
   **Connect to Git**.
3. Choose **GitHub**. The first time, let Cloudflare see the repository
   `czutorszonja/szugar-agentic-website` (it can stay private).
4. Pick that repository, then **Begin setup**.
5. Fill in:
   - **Project name:** `szugar-studio` (then `szugar-remnant-room`).
   - **Production branch:** `main`.
   - **Framework preset:** None.
   - **Build command** (the same for both):

     ```text
     node scripts/set-origins.mjs cloudflare --out deploy/dist
     ```

   - **Build output directory:** `deploy/dist/studio` (then `deploy/dist/remnant_room`).
   - **Root directory:** leave it empty.
6. Select **Save and Deploy**. A build takes about a minute.
7. When it is done, Cloudflare shows the address. Check it is the one in the table.

**If an address is different** (Cloudflare adds letters when a name is taken, such as
`szugar-studio-4xa.pages.dev`): open `deploy/origins.json` on GitHub, tap the pencil,
change that line in the `cloudflare` profile, and commit. Every project builds again by
itself, with the new address.

From then on, every push to `main` updates both sites.

## Or upload from a laptop (no Git link)

With Node.js 22 on the laptop, from the repository folder:

```shell
node scripts/set-origins.mjs cloudflare --out deploy/dist
npx wrangler login
npx wrangler pages project create szugar-studio --production-branch main
npx wrangler pages project create szugar-remnant-room --production-branch main
npx wrangler pages deploy deploy/dist/studio --project-name szugar-studio --branch main
npx wrangler pages deploy deploy/dist/remnant_room --project-name szugar-remnant-room --branch main
```

The `project create` lines are needed once. After a change, run the first line and the
two `deploy` lines again. A project made this way cannot later be linked to Git.

## Checks after going live

1. **Open each address, then ask across the two sites.** Each page loads. On the studio,
   with a key (see check 6), ask: "How much Ink and Pearl crepe do I need, and could The
   Remnant Room supply it?" The chat shows a consent card naming
   `szugar-remnant-room.pages.dev`; allow it, and the answer gives the metres and the shop
   link. Then say "add it to my bag": the shop's own window opens with the cut, where you
   confirm. That call goes through the shop's `bridge/action-bridge.html`, so it also shows
   the bridge works. (Cloudflare drops `.html` from addresses with a redirect; the bridge
   pages still load.)
2. **Headers.** From a laptop:

   ```shell
   curl -sI https://szugar-studio.pages.dev/agent-manifest.json | grep -i access-control
   curl -sI https://szugar-studio.pages.dev/runtime/sandbox-worker.js | grep -i content-security
   ```

   The first should say `access-control-allow-origin: *`, the second
   `default-src 'none'; script-src blob:; ...`. Do the same for The Remnant Room.
3. **Partner checks**, with the starter kit (https://github.com/cognizant-ai-labs/agentic-web)
   cloned next to the repository:

   ```shell
   S=../agentic-web/skills/agentify-website/scripts
   node $S/check_partner.mjs https://szugar-remnant-room.pages.dev/remnant_room --origin https://szugar-studio.pages.dev
   node $S/check_partner.mjs https://szugar-studio.pages.dev/szugar_studio
   ```

   Each should end without errors. (`node scripts/set-origins.mjs cloudflare` also writes
   these into the READMEs; `node scripts/set-origins.mjs local` puts them back.)
4. **The starter kit's validation script**, once the challenge publishes it: run it
   against both network URLs above.
5. **Agent Atlas.** Check each site's address with the Agent Atlas checker and fix
   anything it flags.
6. **A live run with a real key.** On the studio, open **⚙ AI model settings**, connect
   or paste a key (hosted Otari, `alibaba/qwen3.8-flash`), and run check 1. Then ask
   "make the bell sleeves in rust viscose": the sleeves change colour on the figure and the
   fabric list names the viscose. Afterwards, select **Delete setup** and close the tab.

## Netlify instead

Make two sites from the same repository (**Add new site**, **Import an existing
project**, **GitHub**). For each:

- **Base directory:** empty.
- **Build command:** `node scripts/set-origins.mjs netlify --out deploy/dist`
- **Publish directory:** `deploy/dist/studio` (then `remnant_room`).
- Then **Site configuration**, **Change site name**: `szugar-studio` and so on, so the
  addresses match the `netlify` profile in `deploy/origins.json` (or change the profile).

## Working on the sites locally

Nothing changes: the repository keeps the `local` profile, and `README.md` has the
commands. To see the hosted addresses in the files themselves (for example to run the
checks above from the READMEs), on a laptop with the starter kit:

```shell
node scripts/set-origins.mjs cloudflare   # rewrite, rebuild and check
node scripts/set-origins.mjs local        # back to the committed files, byte for byte
```

Commit only with the `local` profile. The tests expect it.

## What the command changes

Every place that names another site's address or network URL: `studio/js/config.js`,
the studio network's `tools` and `link_labels` (`studio/szugar_studio.hocon` and the
built `.network.json`), `allowed_peers` in `studio/agent-manifest.json`, the studio's
`bridge/bridge-actions.js`, the shop's `bridge/basket-window.js` and `js/catalog.js`, and
the `check_partner` lines between
`<!-- set-origins:start -->` and `<!-- set-origins:end -->` in the READMEs.
`deploy/active-origins.json` records which profile the files use now.

## Retired projects

SZUGAR × Pipacs (`szugar-pipacs`) and SZUGAR × Kavics (`szugar-kavics`) were retired on
13 December 2026: their sleeves, lengths and legs are part of the Studio's capsule. No push
deploys them any more. Their two Cloudflare projects still exist; the **Retire partner sites**
workflow (`.github/workflows/retire-partners.yml`, run by hand: **Actions**, **Retire partner
sites**, **Run workflow**) replaces what they serve with `deploy/retired/site/`: every path
redirects to the Studio's "Sleeves, lengths and legs" panel with a 302 (temporary, so the
decision can still change), and a short "has closed" page is the fallback. It uses the same
two secrets as above. How to check it, and what to change if Pages drops the `#compatible`
part, is in `deploy/retired/README.md`.

If either retired project was ever connected to Git in the dashboard, pause its automatic
deployments (**Settings**, **Builds**) first: its build would fail now that the command
writes no upload folder for a retired site. Deleting the two
projects is a separate step that cannot be undone, and frees the names; it is not planned yet.
