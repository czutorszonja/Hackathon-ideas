# Retired partner sites

SZUGAR × Pipacs (`szugar-pipacs`) and SZUGAR × Kavics (`szugar-kavics`) were retired on
13 Dec 2026. Their pieces are part of SZUGAR Studio's capsule.

`site/` is what both Cloudflare Pages projects serve after the retirement:

- `_redirects`: every path goes to `https://szugar-studio.pages.dev/#compatible` with a 302
  (temporary, so the decision can still change; switch to 301 when the redirect is for good).
- `_headers`: `noindex` and `no-store` on the fallback page (Pages does not add headers to redirects).
- `index.html`: a short "has closed" page with a link to the Studio, in case a redirect is not applied.
- `robots.txt`: `Disallow: /`.

It is deployed only by hand, with the **Retire partner sites** workflow
(`.github/workflows/retire-partners.yml`, Actions > Run workflow). Pushes never deploy it.

Check afterwards:

```sh
for p in szugar-pipacs szugar-kavics; do
  for path in / /bridge/action-bridge.html /.well-known/nsdeploy.json /pipacs.network.json; do
    curl -sI "https://$p.pages.dev$path" | grep -iE '^(HTTP|location)'
  done
done
```

Each should answer `302` with `location: https://szugar-studio.pages.dev/#compatible`. If the
`#compatible` part is dropped or refused, change the target to `https://szugar-studio.pages.dev/`.
