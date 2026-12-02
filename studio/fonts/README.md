# Fonts

All fonts here are under the SIL Open Font License 1.1 (full texts beside them). They are
served from this folder; the site makes no font requests to other hosts.

| Files | Family | Source package (npm) | Reserved Font Name |
|---|---|---|---|
| `unbounded-latin-{500,700}-normal.woff2` | Unbounded 500, 700 (display) | `@fontsource/unbounded@5.3.0` | none |
| `space-grotesk-latin-{500,600}-normal.woff2` | Space Grotesk 500, 600 (labels) | `@fontsource/space-grotesk@5.3.0` | none |
| `source-code-pro-latin-{400,500,600}-normal.woff2`, `source-code-pro-latin-400-italic.woff2` | Source Code Pro (body) | `@fontsource/source-code-pro@5.3.1` | "Source" |

The files are copied byte for byte from each package's `files/` folder (`npm pack`, then
`package/files/`). We did not re-subset or edit them. The "latin" subset is the one
Fontsource and Google Fonts publish. The OFL FAQ counts a subset as a Modified Version, so
we keep the original family names only because these are the publishers' own unmodified
subsets, the same files that Google Fonts serves. If you ever subset or edit a file yourself, rename
the family (for example "SZ Display") in the font and in `styles.css`, so that it does not use a
Reserved Font Name.

To update: `npm pack @fontsource/<name>@<version>`, extract it, copy the same file names
from `package/files/`, and update the versions above.
