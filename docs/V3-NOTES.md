# v3: calm and minimal

Changes made in response to the owner's ten-point feedback (6 October 2026).

| # | Feedback | What changed |
|---|---|---|
| 1 | Never use "OCO" | Removed from every visible string, title, meta tag, alt text and stat source. Lead references are now `IND-…`. A QA check fails the build review if "OCO" appears on any page. Internal code names (`OCO_OUT`, the JS namespace, the domain) are not shown to visitors. |
| 2 | Old images | The render pool is retired from all pages. Each place that needs a photograph shows a labelled slot (IMG-02 to IMG-15), counted as a placeholder by the production gate. The full specification is in `docs/IMAGE-BRIEF.md`. |
| 3 | Hero taller than the screen | The hero is sized to `100svh` minus the header, capped at 640px. QA checks it ends inside a 1440×900 screen. Also checked at 1366×768 and 1920×1080. |
| 4 | Cluttered type hierarchy | Smaller scale (H1 48px, display 60px, H2 38px). Headings use weight 500. One section-head pattern on the homepage. Section count cut from 13 to 9. |
| 5 | "AI slop" fonts | Space Mono removed. No uppercase tracked labels, no gradient text, no glows, no grid textures. Verify chips are hidden until a reviewer turns them on in the review bar. |
| 6 | Contact form | Two-column page with topic pills, four detail fields, an optional message, consents and a proper success state. No dark banner. |
| 7 | Agency-style numbers | Big-number blocks are gone from the homepage. Indegene recognitions are one sourced line. Results appear as sentences inside case rows. |
| 8 | Motion for bigger workflows | "One campaign, taken apart": a pinned, scroll-driven sequence. One campaign card explodes into ten stages, then the phases draw, the Cortex and platform layers rise, and the loop closes. The hero has a quiet looping lifecycle ring. |
| 9 | Libraries | See below. |
| 10 | Minimal, no overselling | Shorter copy, no superlatives. The "AI in 9 of 10 stages" count is removed. Footer and CTA lines rewritten plainly. |

## Library evaluation (item 9)

| Option | Verdict |
|---|---|
| **GSAP 3.13 + ScrollTrigger** (chosen) | Industry standard for scroll-driven sequences. Pinning, scrubbing and `matchMedia` handle the desktop-only and reduced-motion cases cleanly. Self-hosted (about 45 KB gzipped) and loaded only on pages that declare `motion: true`. CSP-safe: it writes styles through the CSSOM. Licence: GreenSock Standard "No Charge" licence, which Legal should confirm before production. |
| Motion One / Motion | Smaller and good for simple tweens. Pinning and scrubbing would need custom work. |
| Lottie | Needs After Effects source files and a heavier runtime. Text inside the animation is not real, selectable or accessible text. |
| CSS scroll-driven animations (`animation-timeline`) | No library needed, but not yet supported in Safari or Firefox. A candidate for later. |
| Fonts | Kept the brand pair, Outfit and Nunito Sans, rather than adding Inter or Geist (common AI defaults). Removing the third face did more for sharpness than any new font would. |

## Behaviour without motion

The lifecycle markup renders in its finished, exploded state. The animation runs only at 1024px and wider, at 640px tall or more, and only when reduced motion is not requested. Below that, or without JavaScript, visitors see the complete diagram as a static list.

## Tools

- `tools/shots.mjs`: review screenshots (first views, explode frames, full pages, mobile) against the dev server.
- `tools/peek.mjs`, `tools/contrast.mjs`, `tools/overflow.mjs`: spot checks used during the pass.
