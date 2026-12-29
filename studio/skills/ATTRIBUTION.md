# Credits and licences for SZUGAR Studio's design knowledge and pattern engine

SZUGAR Studio's design agent follows a design method, a set of short knowledge topics and a garment
vocabulary that are original summaries, written in new words and with changes, of the open sources below.
No source text is copied into the topics; trade facts (ease amounts, gather ratios, circle-skirt radius)
are restated. Two things are used as they are: the pattern-making engine's Python scripts and data
(unmodified, run in the browser) and a subset of Fashionpedia's garment names and ids (reformatted).

The authors and owners of these sources do not endorse SZUGAR, and nothing here suggests that they do.

Short credit line, as shown in the studio's footer and in the look card's "How it was designed":

> Design method and vocabulary adapted from Pattern Making Skill (MIT), Open Design (Apache-2.0),
> Fashion Skill (CC BY 4.0), GarmentCode (MIT), ChatGarment (Apache-2.0), Fashionpedia (CC BY 4.0)
> and Art Direct (MIT); changes made. Licences

Where things live on this site:

- `skills/knowledge/*.md`: the topic sources; `skills/topics.json`: what the agent receives. Each topic ends
  with a line naming its sources ("Adapted, with changes, from: ...") or "SZUGAR practice".
- `skills/vocab/fashionpedia-terms.json`: the Fashionpedia subset, with its BSD-2 notice and CC BY 4.0 credit.
- `skills/LICENSES/`: the licence texts listed below.
- `vendor/pattern-making/`: the engine zip with its own `LICENSE` and `CREDITS.md` beside it.
- `vendor/pyodide-0.27.7/`: Pyodide with `LICENSE` (MPL-2.0) and `PYTHON-LICENSE` (PSF), plus `THIRD-PARTY-NOTICES.md` for the libraries compiled into `pyodide.asm.wasm` and `pyodide.asm.js` (Emscripten, zlib, bzip2, libffi, expat, mpdecimal, HACL*).

## Sources used

| Source | Author | Licence | Commit read | Licence file | What was used |
| --- | --- | --- | --- | --- | --- |
| [Pattern Making Skill](https://github.com/adriendelmas/pattern-making-skill) | Adrien Delmas | MIT | 3d40085b8aab | `LICENSES/pattern-making-skill.MIT.txt`; `vendor/pattern-making/LICENSE` | Knowledge topics (volume, shapes, seams, openings, sleeves, necklines, hems, fabric, fit, sculptural, pattern requests); the drafting engine (`pattern.py`, `garment.py`, `library.py`, `templates.py`, `data/`), unmodified, in `vendor/pattern-making/pattern-engine-3d40085.zip` with its `CREDITS.md` |
| [Open Design, fashion skills](https://github.com/shoongpark-create/open-design) (a fork of the Open Design project) | shoongpark-create and Open Design contributors | Apache-2.0 | 9d59e1d2bdf9 | `LICENSES/open-design.Apache-2.0.txt` | The design-development method: concept as one mood against one tension, restraint, a "not this" list, palette tiers, the fit ladder (brief, combine, restraint, colour, fit topics) |
| [Fashion Skill](https://github.com/googlarz/fashion-skill) | Dawid Piaskowski (googlarz) | CC BY 4.0 | da3224bba51d | `LICENSES/fashion-skill.CC-BY-4.0.txt` | Styling method: context first, why each piece works, one styling move, honest verdicts (styling, designer-note, colour topics). No questionnaire, profile, shopping or weather features |
| [GarmentCode](https://github.com/maria-korosteleva/GarmentCode) (Korosteleva and Sorkine-Hornung, SIGGRAPH Asia 2023) | Maria Korosteleva | MIT | d44962997902 | `LICENSES/garmentcode.MIT.txt` | The design-parameter space (`assets/design_params/default.yaml`) adapted into the studio's cut fields: shirt length, width and flare; strapless; collar depths and curves; standing shoulder; sleeve widths, ruffle and cuff; the LEFT/RIGHT asymmetry block; pencil, circle, godet and multi-level skirts; per-side slits; asymmetric front length; trouser width, flare and cuff (vocabulary, hems and asymmetry topics). No code |
| [ChatGarment](https://github.com/biansy000/ChatGarment) (Bian et al., CVPR 2025) | Siyuan Bian and co-authors | Apache-2.0 | 798c34ac0431 | `LICENSES/chatgarment.Apache-2.0.txt` | The two-step method: a photo becomes a text description of each part's geometry (no colour, texture or material), then parameters; edits are text instructions applied to the parameters (method, read-refs and edit-scope topics, the photo-reading prompt in `js/design-notes.js`). No code, prompts or model |
| [Fashionpedia API](https://github.com/KMnP/fashionpedia-api) | Menglin Jia | BSD 2-Clause | 1ef732050e15 | `LICENSES/fashionpedia-api.BSD-2-Clause.txt` (its copyright notice is also inside the vocabulary file) | `data/demo/category_attributes_descriptions.json`: a subset of category and attribute names with their ids |
| Fashionpedia ontology and annotations (Jia, Shi, Sirotenko, Cui, Cardie, Hariharan, Adam, Belongie, ECCV 2020) | the Fashionpedia authors | CC BY 4.0 (see the note below) | as above | `LICENSES/fashionpedia.CC-BY-4.0.txt` | The garment, part and attribute names the agent uses to read photos and name its designs (vocabulary topic, `vocab/fashionpedia-terms.json`) |
| [Art Direct](https://github.com/nraford7/art-direct) | Noah Raford | MIT | 2b2c4506abbe | `LICENSES/art-direct.MIT.txt` | The approach to options: 2 or 3 genuinely different directions, each named and with what it avoids, the visitor develops one (alternatives topic) |
| [Editorial Portfolio Chapters](https://github.com/MengTo/Skills) (`agent-skills/web-design/editorial-portfolio-chapters`) | Meng To | MIT | 5521c162a09d | `LICENSES/editorial-portfolio-chapters.MIT.txt` | Structure of the homepage and collection pages: one opening image, chapters that move from the whole silhouette to the detail that explains it to the next look. No text or assets |
| [Award Website Builder](https://github.com/SorarinX/award-website-builder) | Sorarin | MIT | 7b950ba08d4d | `LICENSES/award-website-builder.MIT.txt` | Techniques only (type scale, mask reveals). Nothing from the fashion brand's site it drew on: no look, text or assets |
| [Pyodide](https://github.com/pyodide/pyodide) 0.27.7 (npm package `pyodide`) | Pyodide contributors | MPL-2.0 | npm 0.27.7 | `vendor/pyodide-0.27.7/LICENSE` | `pyodide.mjs`, `pyodide.asm.js`, `pyodide.asm.wasm`, `pyodide-lock.json`, unmodified; runs the engine in a Web Worker |
| CPython 3.12 standard library (inside `python_stdlib.zip`) | Python Software Foundation | PSF License Agreement | Pyodide 0.27.7 | `vendor/pyodide-0.27.7/PYTHON-LICENSE` | The Python standard library the engine runs on, unmodified |

## Read, not used

| Source | Commit | Why |
| --- | --- | --- |
| Lumina Studio, `.claude/skills/fashion-production` (amo-tech-ai/lumina-studio) | b2d3de8e5b31 | No licence covers that folder (only its `app/` folder has an MIT file), so it is treated as all rights reserved. It was read for ideas about presenting a chosen design as a lookbook. The lookbook topic is written in our own words; no text or code was used. |

## Changes made

- Every topic is a new summary written for SZUGAR's modular, reversible garments, shortened to 1,500 characters
  or less and rewritten to the studio's own field names (for example `hem.backCm`, `sleeve.profile`, `drape`).
- GarmentCode's parameters were renamed, reduced and given ranges that fit SZUGAR's joins; its LEFT/RIGHT block
  became the `asym` object ("the named side differs from the other side by").
- ChatGarment's prompts were not copied; the two-step idea was rewritten as the photo-reading prompt and the
  read-refs topic.
- Fashionpedia's names were filtered to garments, garment parts, silhouettes, necklines, lengths, openings,
  waistlines, garment techniques and a subset of nicknames, and reformatted into a compact file.
- Art Direct's photography method was adapted to garments: the directions must differ in cut, volume,
  proportion or fabric behaviour and must still read when shown in one colour on the same figure and pose.

## Licence notes

- **MIT** (Pattern Making Skill, GarmentCode, Art Direct, Editorial Portfolio Chapters, Award Website Builder):
  the copyright notice and permission notice ship in `LICENSES/` and, for the engine, next to the engine zip.
- **Apache-2.0** (Open Design, ChatGarment): the summaries are treated, conservatively, as derivative works.
  A copy of the licence ships in `LICENSES/`; every topic states that changes were made. Neither upstream
  repository has a NOTICE file. SZUGAR is not presented as Open Design or ChatGarment.
- **CC BY 4.0** (Fashion Skill; Fashionpedia ontology and annotations): creator, copyright notice where given,
  a link to the material, the licence link https://creativecommons.org/licenses/by/4.0/ (legal code:
  https://creativecommons.org/licenses/by/4.0/legalcode) and the indication that changes were made are given
  here and in the licence files. No endorsement is implied and no further restrictions are added: the adapted
  text may be reused under the same terms with this attribution.
  CC BY 4.0 disclaimer: unless otherwise separately undertaken by the Licensor, to the extent possible, the
  Licensor offers the Licensed Material as-is and as-available, and makes no representations or warranties of
  any kind concerning the Licensed Material.
- **Fashionpedia annotation licence: not confirmed.** CC BY 4.0 comes from the founder's checked table of
  sources. The Fashionpedia project page could not be reached from the build machine on 2 December 2026, and
  neither cloned repository states the annotation licence. If the project page says otherwise, this credit
  and the vocabulary file must be updated.
- **BSD 2-Clause** (Fashionpedia API): its copyright notice, conditions and disclaimer are in
  `LICENSES/fashionpedia-api.BSD-2-Clause.txt` and inside `vocab/fashionpedia-terms.json`.
- **MPL-2.0** (Pyodide): the files are unmodified; the licence ships beside them. Source:
  https://github.com/pyodide/pyodide (release 0.27.7).
- **PSF** (CPython standard library): the licence ships beside `python_stdlib.zip`.

## Places, rooms and lettering of the seamstresses' profiles

- **Towns:** GeoNames (https://www.geonames.org/), CC BY 4.0 (https://creativecommons.org/licenses/by/4.0/), by way of
  the npm package `all-the-cities` (MIT). Changed: cut to names, countries and rounded positions of the larger
  towns (`js/places-data.js`).
- **UK postcode districts:** https://github.com/Gibbs/uk-postcodes, CC0 1.0. Changed: the first halves only, with rounded positions.
- **Rooms behind the photographs:** Poly Haven panoramas (https://polyhaven.com/hdris), CC0 1.0. Each is named in
  `scripts/seamstress-photos/plan.mjs`. The clothes and the dress stands are the studio's own renders.
- **The lettering of the name labels:** 16 fonts under the SIL Open Font License 1.1, listed with their authors in
  `fonts/OFL-labels.txt`.

## What was not taken

- No pattern images, knowledge-base entries or worked examples from the Pattern Making Skill; only methods and
  trade numbers, plus the unmodified engine.
- No templates, image prompts, brand tables or business data from Open Design; no personal-profile, shopping,
  calendar or weather features from Fashion Skill.
- No neural models, simulation or GPU code from GarmentCode or ChatGarment.
- No reference photos supplied to the studio are part of this pack, its topics or its examples.
