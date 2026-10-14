# Implementation map

**SOURCE** = `C:\Users\Piyush.Sharma\Projects\Indegene_website` (git, branch `claude/enterprise-website-review-8pomc9`, commit `2faa1f8`). Read-only reference. Nothing in it is modified.

**LOCAL IMPLEMENTATION** = `C:\Users\Piyush.Sharma\Projects\oco-future-site` (this folder, not a git repository). Everything new lives here.

Source files are only *read* (by `tools/extract-source.mjs`) or *copied* (brand images, partner logos).

| Existing element | Keep | Modify | Rebuild | Remove | Decision and reason |
|---|:-:|:-:|:-:|:-:|---|
| Brand palette (`#004e9d` blue, `#ed0977` magenta), Nunito Sans | ✔ | | | | Audit: UI is clean and consistent. Brand continuity. Font now self-hosted for performance and privacy. |
| Logo, favicon, 8 partner logos | ✔ | | | | Copied. Partners now labelled "Technology partners", never shown as clients. |
| 35 hand-written HTML pages with duplicated header/footer | | | ✔ | | Audit hidden problem: every nav change was a 35-file edit. Replaced by templates rendered from structured content. |
| Information architecture (Strategy → Analytics process stages, by role/function/channel) | | | ✔ | | Audit critical: navigation followed internal process, not buyer problems. New IA: Solutions · Proof · How we deliver · Industries · Insights + RFP, Trust, Company. |
| Homepage | | | ✔ | | Rebuilt to the 10-section blueprint (audit section H). |
| 15 case-study narratives and metrics | ✔ | ✔ | | | Real proof; kept verbatim where possible. Figures re-formatted and corrected from each case's own body text; conflicts flagged for verification. Titles rewritten outcome-first. |
| Case-study listing (no numbers, generic tags) | | | ✔ | | Rebuilt: headline metric on every card, filter by solution, therapy area, lifecycle stage and industry. |
| Six capability-stage pages | | ✔ | | | Merged into seven "How we deliver" capability pages that support solution pages. |
| By role / by function / by channel pages | | | | ✔ | Redundant with the three pillars (audit L). Content folded into Delivery & governance and Channel activation. |
| Four industry pages with identical stats | | ✔ | | | Rebuilt with segment-specific proof. Templated stats (42%, 3x, 98%, 60+) removed: unsourced and conflicting. |
| GenAI page | | ✔ | | | Becomes the "Put GenAI to work safely" solution. Filler "3 / 2 / 1" stats removed. "Agentforce" naming flagged for legal review. |
| Anonymous testimonials (3) | ✔ | ✔ | | | Kept as existing content, flagged "attribution pending client approval". No new testimonials invented. |
| Scale facts (20K+, 35+, 80+, 40+) | ✔ | | | | Kept from source homepage; flagged to verify. "60+ markets" conflict resolved in favor of 80+ countries, flagged. |
| Contact page and modal form | | | ✔ | | Audit: one form, dropped consent and enquiry type. Rebuilt as four purpose-built forms with consent records, routing and qualification. |
| reCAPTCHA v3 integration | | | ✔ | | Replaced by provider-neutral spam architecture: honeypot, time trap, rate limit, size limit, and a verifier interface ready for reCAPTCHA or Turnstile with score thresholds. |
| Express/Prisma CMS + EJS admin | | | | ✔ (here) | Not reproduced locally. Structured JSON content with a build-time validator acts as the local CMS. Audit section M: choose CMS after the content model is proven. Source CMS remains untouched. |
| Partner access (private page) | | | | ✔ (here) | Out of scope for the public experience; linked as "Partner portal" placeholder. |
| No analytics | | | ✔ | | New consent-gated analytics layer with event taxonomy, `dataLayer` compatibility and a local mock collector. |
| No robots.txt, no sitemap.xml | | | ✔ | | Generated at build. |
| Netlify `_redirects`, nginx config | | | ✔ | | Generated `_redirects`, `_headers` and nginx snippet including old→new URL redirects and security headers. |
| Bootstrap, jQuery, bootstrap-icons (CDN) | | | | ✔ | Not needed. Hand-written CSS and ~15 KB JS, no third-party runtime code. |
| `oco-styles.css` (192 KB) | | | ✔ | | Replaced by a token-based design system (one stylesheet, fingerprinted). |
