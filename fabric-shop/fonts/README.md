# Fonts

The one font here is under the SIL Open Font License 1.1 (full text beside it). It is
served from this folder; the shop makes no font requests to other hosts. Body text uses
the visitor's own system sans, so only headings and labels load a file.

| Files | Family | Source package (npm) | Reserved Font Name |
|---|---|---|---|
| `space-grotesk-latin-{500,600}-normal.woff2` | Space Grotesk 500, 600 | `@fontsource/space-grotesk@5.3.0` | none |

The files are copied byte for byte from the package's `files/` folder (`npm pack`, then
`package/files/`). We did not re-subset or edit them. The "latin" subset is the one
Fontsource and Google Fonts publish. The OFL FAQ counts a subset as a Modified Version, so
we keep the original family name only because this is the publisher's own unmodified
subset. If you ever subset or edit a file yourself, rename the family in the font and in
`styles.css`.

To update: `npm pack @fontsource/space-grotesk@<version>`, extract it, copy the same file
names from `package/files/`, and update the version above.
