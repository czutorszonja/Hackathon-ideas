# Fonts

The font here is under the SIL Open Font License 1.1 (full text beside it). It is
served from this folder; the site makes no font requests to other hosts.

The Studio's one family is **DM Sans**, declared in `css/base.css` (400, 500 and 600, with
`font-display: swap`); only 400 is preloaded.

| Files | Family | Source package (npm) | Licence file | Reserved Font Name |
|---|---|---|---|---|
| `dm-sans-latin-{400,500,600}-normal.woff2` | DM Sans 400, 500, 600 | `@fontsource/dm-sans@5.1.0` | `OFL-DMSans.txt` | none |

The files are copied byte for byte from each package's `files/` folder (`npm pack`, then
`package/files/`); `OFL-DMSans.txt` is the DM Sans package's `LICENSE`. We did not re-subset
or edit them. The "latin" subset is the one Fontsource and Google Fonts publish. The OFL FAQ
counts a subset as a Modified Version, so we keep the original family names only because these
are the publishers' own unmodified subsets. If you ever subset or edit a file yourself, rename
the family in the font and in the CSS, so that it does not use a Reserved Font Name.

To update: `npm pack @fontsource/<name>@<version>`, extract it, copy the same file names
from `package/files/`, and update the versions above. `css/base.css` is byte-identical on
every SZUGAR site, so the same three DM Sans files sit in `designers/_template/fonts/` and
`fabric-shop/fonts/`.

The older display, label and body faces (Unbounded, Space Grotesk, Source Code Pro) were
removed in the font clean-up (capsule wave C4): nothing on any SZUGAR site named them any more.
