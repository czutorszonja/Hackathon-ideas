# Fonts

All fonts here are under the SIL Open Font License 1.1 (full texts beside them). They are
served from this folder; the site makes no font requests to other hosts.

| Files | Family | Source package (npm) | Reserved Font Name |
|---|---|---|---|
| `righteous-latin-400-normal.woff2` | Righteous 400 | `@fontsource/righteous@5.3.0` | "Righteous" |
| `source-code-pro-latin-{400,500,600}-normal.woff2`, `source-code-pro-latin-400-italic.woff2` | Source Code Pro | `@fontsource/source-code-pro@5.3.1` | "Source" |
| `bungee-latin-400-normal.woff2` | Bungee 400 | `@fontsource/bungee@5.3.0` | none |

The files are copied byte for byte from each package's `files/` folder (`npm pack`, then
`package/files/`). We did not re-subset or edit them. The "latin" subset is the one
Fontsource and Google Fonts publish. The OFL FAQ counts a subset as a Modified Version, so
we keep the original family names only because these are the publishers' own unmodified
subsets, the same files that Google Fonts serves. If you ever subset or edit a file yourself, rename
the family (for example "SZ Display") in the font and in `styles.css`, so that it does not use a
Reserved Font Name.

To update: `npm pack @fontsource/<name>@<version>`, extract it, copy the same file names
from `package/files/`, and update the versions above.
