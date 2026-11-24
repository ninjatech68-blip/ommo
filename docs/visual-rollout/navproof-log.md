# Nav and proof alignment log (24 Nov 2026)

Scope: polish the header, mega menus and mobile drawer, and give every proof section a structured, aligned grid. No diagram, offer-panel or hero files were touched (drawings.mjs, bp.mjs, motion.mjs, v5-kit.css, blueprint.css, kit.js, offer.mjs, v4-offer.css, ui.js). Content, figures, nav structure, links and labels are unchanged. No commits.

## 1. Nav bar

### What was wrong (before, :4190)
- Header nav CSS was spread over components.css, v3.css and v4-platform.css, with later layers overriding earlier ones.
- Two underlines could show at once (the current section plus the open menu or a hovered item). The underline floated 6px under the text, not on the header divider.
- The focus ring was a 3px box with a 3px offset, so it overlapped the next item.
- Mega menu: column titles in a monospace font for the numbers; the dark AI tile was a tall, narrow column (about 410px of text); the footer wrapped into two ragged rows with the "Evaluating us" label floating mid-row; the item padding varied; the shadow was heavy.
- Drawer: a dark navy sheet under a white header, with mixed type (sky-blue primary links, white menu titles, a different font for the utility links), and 14px chevrons placed under the title instead of beside it.

### What changed
- **One header block** at the top of `components.css` (`header, mega menus and mobile drawer`). The old overrides were removed from `v3.css` (brand lockup, icon-button, nav padding) and `v4-platform.css` (mega feature tile, drawer utility links, offer grid, column links). `v4-type.css` no longer forces 700 on `.drawer__title`.
- **Bar**: 68px plus a 1px divider (the 69px `--hdr-h` default is kept). The logo, endorsement, nav items (40px), CTA (40px) and menu button (44px) are all centred on y = 34 at 1440, 1366, 1280, 1120, 1024 and 390 (measured with `scripts/measure-nav.mjs`). The row fits inside the container at every desktop width (it overflowed by 15px at 1120 before the spacing pass): items have 10px padding from 70em and 8px at 70–80em.
- **Sticky**: the header is still `position: sticky`. Once the page scrolls more than 4px, `nav.js` adds `.is-scrolled`, which shows a soft shadow under the divider (passive scroll listener, at most one rAF per frame, a class write only when the state changes).
- **Indicator**: one 2px blue bar that sits on the header divider. It marks the hovered item, the open menu or, if neither, the current section (`:has()` hides the current-section bar while another item is hovered or open). The text turns blue with it.
- **Focus**: a 2px inset ring (`outline-offset: -2px`) that stays inside the item. aria-expanded, Escape, the hover intent and the focus-out close are unchanged.
- **Icons**: the nav chevrons are 16px and rotate when open; the mega item icons are 20px, aligned with the first line of the title; the drawer chevrons are 20px, centred beside the title and its description.
- **Mega menus**: Outfit 15/600 titles with 13px muted descriptions; the column titles are small muted labels on a hairline, with the group number in bold blue (no monospace). Two-line group titles keep a reserved height and align to the bottom, so the offerings start on one line. The AI and RFP tiles are wider (min 15rem) and their text is 13px. The footer is now labelled rows (`.mega__foot-row`: a 6.5rem label column, then the pills), with "View all services" or "Who we serve" on the right of the last row. The markup is `footRow()` in `layout.mjs`, and it keeps the same links in the same order. The shadow is softer.
- **Drawer**: a light sheet. Its head mirrors the header (68px, the same lockup with `logo.webp`, and a close button in the same place as the menu button). Primary items are 17–18px/600 ink with hairlines between them; the menu sections show their description under the title and a chevron on the right. Utility links (RFP, Trust Center, About) are quieter, 16px/500 slate, in a group with no rules. The sub-list group labels and links share the title's left edge. The CTA is the standard blue button. `.drawer` was removed from the dark-ground `:is(...)` lists in `base.css`, `components.css` and `v4-platform.css`.
- "a practice of Indegene" is still plain text beside the logo. It stays on one line at 1440 and wraps to two lines at 1120–1360 and on phones, as before.

## 2. Proof sections

### What was wrong
- Service pages: a tall feature card on the left (light 68px numbers) beside stacked tiles on the right (bold 34px blue numbers). The heights didn't match, the right column stopped short, the numbers sat on different baselines, the two figures in the media feature stacked vertically, and the EventOps feature sat alone in half the row.
- Industry, What we do and the case hub: a label that wrapped to two lines pushed that card's title and hairline below its neighbours'.
- Case-study stat band: a two-line label pushed that stat's "Reported result" line lower than the others.
- Home: the big number sat lower than the story text beside it (bottom-aligned), with no frame.

### What changed
- **One figure style** for every proof card: Outfit 400 at `--fs-6`, blue, lining numerals, with a 15px/500 slate label underneath (`v5-proof.css`). The case tiles in the hub and on industry pages use it too.
- **Cards are subgrids** of three rows: the figures (with a hairline under them), the title and text, and the tags. In any one row of cards the numbers share a baseline, the labels start on one line, the hairlines line up, the titles start on one line and the tags sit on the bottom edge. Spacing comes from margins, not row gaps, so an empty row (no summary on phones) adds nothing. There is a flexbox fallback where subgrid isn't supported.
- **Service row** (`.svp svp--f<n> svp--t<n>` in `pages-services.mjs`): the feature spans one column per figure and each tile takes one column. At 1280 and up, 2+2 makes 4 columns, 2+1 or 1+2 makes 3, and 3+2 makes 5. From 768 to 1279, rows with 3 columns or fewer keep that layout; wider rows put the feature on its own row with the tiles 2-up below. Below 768 there is one column, and the feature's figures stay side by side. A feature without tiles (EventOps) is one full-width card: the figures on the left, a hairline, then the title, text and tags on the right. The `.svp__side` wrapper was removed so the tiles are grid children, and the title and line are wrapped in `.svp__body`. The `class="card svp__feat" data-case` attribute that qa.mjs reads is unchanged.
- **Case tiles** (`caseTile` in `components.mjs`): the title and summary are wrapped in `.case-tile__body`. The grids that hold only case tiles carry `.case-grid` (the industry proof, the hub results, related cases on case pages, and What we do). The industry "More proof" card spans the full row height.
- **Stat bands** (`.stats > .stat`, so the case-study results, the hub totals and the trust band): value, label and source share rows, so the source lines line up.
- **Home** (`pages-home.mjs`, proof section only): the feature is one card. The figure and its label are on the left and the story and buttons on the right, top-aligned and split by a hairline (stacked with a top rule on phones). The 68px figure is kept.
- The old `.svp` rules were removed from `v4-services.css`.

## Verification
- Build: `CONTENT_SOURCE=files OMMO_OUT=navproof node src/build.mjs --production`, with a fresh temp DATA_DIR, served on :4195. No CSS warnings. One minifier warning, from `.case-tile :is(...)`, was fixed by writing `*:is`.
- Screenshots in `docs/visual-rollout/shots-navproof/`: `before-*` (from :4190) and `after-*` (from :4195). Nav: 1440, 1280, 1024 and 390, closed, both mega menus, hover, focus, scrolled, drawer, and drawer with a section open. Proof: campaign, media, lifecycle, EventOps, What we do, pharma, animal health, home, two case-study stat bands and the hub, each at 1440, 1024 and 390. Scripts: `scripts/shoot-navproof.mjs <base> <prefix>` and `scripts/measure-nav.mjs <base>`. No horizontal overflow.
- `node --test tests/*.test.mjs`: 134 pass, 0 fail, 1 skipped. `node tests/offer-scroll-e2e.mjs .out-navproof`: 36/36.
- `tests/qa.mjs` on the review build `.out-navproof-review` (QA_PORT 4196, artifacts in `.out-navproof-qa`): 150/150 checks passed (axe, overflow, mega menu keyboard and Escape, drawer, header lockup, journeys).
- No test expectations were changed.

## Notes
- The EventOps featured case has the therapy-area tag "Not stated" (content in case-studies.json). I left it as it is. Hiding or relabelling it is a content decision.
- `logo-on-dark.webp` is no longer used by the drawer. The image and `tools/logo-image.mjs --dark` are unchanged.
