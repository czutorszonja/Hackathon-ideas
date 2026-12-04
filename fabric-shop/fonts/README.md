# Fonts

The fonts here are under the SIL Open Font License 1.1 (full texts beside them). They are
served from this folder; the shop makes no font requests to other hosts.

The shop's one family is **DM Sans**, declared in `css/base.css` (400, 500 and 600, with
`font-display: swap`); only 400 is preloaded.

| Files | Family | Source package (npm) | Licence file | Reserved Font Name |
|---|---|---|---|---|
| `dm-sans-latin-{400,500,600}-normal.woff2` | DM Sans 400, 500, 600 | `@fontsource/dm-sans@5.1.0` | `OFL-DMSans.txt` | none |
| `space-grotesk-latin-{500,600}-normal.woff2` | Space Grotesk 500, 600 (no longer loaded; removed in the font clean-up) | `@fontsource/space-grotesk@5.3.0` | `OFL-SpaceGrotesk.txt` | none |

The files are copied byte for byte from each package's `files/` folder (`npm pack`, then
`package/files/`); `OFL-DMSans.txt` is the DM Sans package's `LICENSE`. We did not re-subset
or edit them. The "latin" subset is the one Fontsource and Google Fonts publish. The OFL FAQ
counts a subset as a Modified Version, so we keep the original family names only because these
are the publishers' own unmodified subsets. If you ever subset or edit a file yourself, rename
the family in the font and in the CSS.

To update: `npm pack @fontsource/<name>@<version>`, extract it, copy the same file names from
`package/files/`, and update the versions above.
