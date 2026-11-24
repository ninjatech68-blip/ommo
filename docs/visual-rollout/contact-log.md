# Contact page simplification (/contact/)

Brief: the owner wants /contact/ "pretty simple and clean": a calm, enterprise contact page. Nothing committed.

Screenshots in `docs/visual-rollout/shots-contact/`: `before-1440.png` and `before-390.png` (given), plus `after-1440.png`, `after-390.png`, `after-1440-notice-open.png`, `after-390-notice-open.png`, `after-1440-errors.png` and `after-1440-success.png`. Element shots of the form column can show the sticky header or consent banner stitched over them. That comes from how the screenshots are captured; the page itself is fine. Script: `docs/visual-rollout/shoot-contact.mjs <base>` (shots plus a functional walk-through).

## What changed

### Left column (`contactPage`, src/templates/pages-evaluate.mjs)
- Kept the breadcrumb, the H1 "Talk to our team" and the lead line.
- Added one quiet next-step line, "We reply to agree a time that works for you." This is the wording of the old step 2, unchanged.
- Removed the numbered three-step list.
- "Other enquiries" is now one small line: "Planning an RFP? See the RFP guide · Privacy requests: privacyofficers@…". It keeps `data-track="contact_route_rfp"` and the `id="rfp"` anchor.
- Dropped the careers line, and removed "careers" from the meta description.

### Form
- **Topic.** The 11 pills are now one `<select>` called "What would you like to discuss?", with the placeholder "Choose a topic…".
  - Changed in the schema (`form-schema.mjs`: `type: 'select'`, `wide`, `placeholder`). The field name, values, required message and `aliases` are unchanged, so `validateSubmission`, routing (`practice:<slug>`), retired `?topic=` aliases and `?topic=rfp` work as before.
  - `data-aliases` moved onto the field wrapper, and the existing `select[name="topic"]` prefill in `forms.js` picks it up.
- **Name, email, company, role and message.** Unchanged, and the message is still optional.
- **Message help.** The hint is one line ("Therapy area, markets or timing help us bring the right specialist."). "Up to 2,000 characters." is now visually hidden but still read out through `aria-describedby`.
  - The counter is `hidden` until the text reaches 80% of `maxlength` (forms.js). Without JavaScript, `maxlength` still caps the length.
  - The template-level counter change applies to every textarea, but today only the expert form renders one.
- **Adverse-event notice.** `FREE_TEXT_NOTICE` is still visible directly under the message field, at 13px muted, and is unchanged.
- **Checkboxes.** The required privacy box and the optional marketing box are kept. "Remember my name…" is removed from this form only (`leadForm(…, { remember: false })`).
  - The download dialog keeps the box.
  - A stored profile is still applied on /contact/ (known fields hidden, "Not you?" still works). The cookie page wording ("If you tick … on a form") stays accurate.
- **Notice at collection.** With `collapseNotice: true`, the visible line is the notice's own first sentence, word for word. A closed `<details>` ("How we use your details") holds the full existing text, word for word, through the same `full` template as before. No legal wording was added or changed.
  - When the details are open, the short line hides (`:has()`), so the sentence is not shown twice. Browsers without `:has()` would show it twice, which is harmless.
  - The outer element stays `<div class="form__notice" role="note">`; the variant is marked with a `data-collapsed` attribute.
  - Other forms (download, subscribe, static review copy) render the notice open as before.
- **Layout.** No card border. On desktop a single hairline column divider replaces the card, and the form has generous gaps: 24px between groups and 12px between rows, with each field still keeping its 18px error row so nothing shifts when an error clears. There is one primary button.
  - Empty error rows under checkboxes collapse, because nothing above them can shift.
  - The form is no longer sticky; with a short left column it had no purpose.
- **Kept:** the honeypot, the hidden `pow`, `fillMs`, the hidden context fields, every `data-track`, the error summary and focus behaviour, `aria-invalid`, the live status region, the success panel and the strict CSP. Nothing inline was added, and no CSP errors were seen. The header and footer are unchanged; this page has no hero.

### Files
- `src/lib/form-schema.mjs`
- `src/templates/forms.mjs` (`remember` and `collapseNotice` options, `wide` and `placeholder` select support, hidden counter, visually hidden limit)
- `src/templates/pages-evaluate.mjs`
- `src/assets/js/forms.js` (counter)
- `src/assets/css/v3.css` (contact block; the old `.next-steps` and `.contact__other dl` rules are removed)
- `tests/qa.mjs`
- `docs/handbook/06-public-site.md` (forms table, 6.2 and 6.3)
- New: `docs/visual-rollout/shoot-contact.mjs` and this log.

## Test expectation changes (tests/qa.mjs, only where the change requires it)
- Pills to select: topic options are read from `#expert-topic option`. Preselection checks (URL, retired alias, `?topic=rfp`, sticky CTA) use `inputValue`. The mobile and Edge submissions use `selectOption`.
- Remember box: the contact test now asserts the box is absent. Progressive profiling is exercised through the download dialog instead: the test fills email and company, ticks `#dl-remember`, then checks that /contact/ hides the known fields. Before, the dialog relied on the profile saved by the contact form.
- admin-e2e and privacy.test needed no change.

## Verification
- Isolated production build: `CONTENT_SOURCE=files OMMO_OUT=contact node src/build.mjs --production` with a fresh temp DATA_DIR. 0 placeholders and 0 flags.
- Served on :4197, because :4196 was already held by another process.
- `shoot-contact.mjs` on :4197: 19/19 checks passed.
  - `?topic=rfp` preselects; a retired topic maps to its offering.
  - No remember box; the counter is hidden at rest, shown at 1,700 characters and hidden again.
  - The AE notice is visible; the details are closed with the short line showing.
  - An empty submit shows a focused summary with "Choose a topic." first, the select gets `aria-invalid`, and the summary link focuses the select.
  - A free email domain is rejected by the server.
  - Two leads were submitted: topic `campaign-operations` and `?topic=rfp`.
  - No horizontal scroll at 1440 or 390, and no console, page or CSP errors.
- `node --test tests/*.test.mjs`: 134 pass, 0 fail, 1 skipped.
- `node tests/offer-scroll-e2e.mjs .out-contact`: 36 passed, 0 failed.
- `node tests/admin-e2e.mjs`: 125 passed, 0 failed. The first run failed one check, `class="form__notice"`, because of an added modifier class; the variant now uses `data-collapsed` and the test is unchanged.
- `qa.mjs` on a review build (`.out-contact-review`, :4198, artifacts in `.out-contact-qa-artifacts`): 151/151 passed (the expectations were updated as listed above).

## Notes for the owner
- The visible notice line is the notice's own first sentence, chosen so no new legal wording was needed. If legal prefers a different short line, it has to come from them.
- The left column now ends well above the form on desktop. That is intentional whitespace.
- Unit tests re-run after the last template change: same result. The :4197 server was stopped.
