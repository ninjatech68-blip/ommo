# Hero "universe": technology plan

Status: plan only. Nothing is built. Companion to the concept doc in this folder.
Date: 7 October 2026.

The brief from the owner: the hero graphic should be "interactive, super premium, smooth: a complete universe of campaign ops". It replaces the right-hand `opsView()` panel in `src/templates/motion.mjs`. The headline (`#hero-h`) stays the LCP element.

What the scene has to show (from `content/lifecycle.json`):

| Element | Data | Scene role |
|---|---|---|
| 9 stages | `stages[]`, `n` 1–9, `short` labels | Nodes on an orbit, grouped into three arcs |
| 3 phases | `phases[]`: Plan 01–03, Build & release 04–06, Run & measure 07–09 | Three arcs of the orbit, each with its own tint |
| Foundation | stage 04 Platforms (`foundation: true`) | A ground plane under everything; node 04 drops a line to it |
| Parallel lane | stage 08 Field & virtual (`parallel: "deploy"`) | Shares a slot with 07 Go live, offset outwards |
| Indegene Cortex | stages with `ai` set | Central core; thin ties to AI-supported nodes |
| Human approvals | between phases (`HOLDS` in motion.mjs: after 03 and after 06) | Gates on the orbit where one arc meets the next |
| Channels | email, events, field, web, social, messaging | Small satellites that only light up during the Run arc |
| Loop | `loop.label`, `loop.to: [brief, audience]` | A return path from 09 back to 01–02 |

Constraints confirmed in the repo:

- `server/security-headers.mjs` CSP: `default-src 'self'; script-src 'self'; style-src 'self'; img-src 'self' data:; font-src 'self'; connect-src 'self'; object-src 'none'; …`. No `'unsafe-inline'`, no `'unsafe-eval'`, no `'wasm-unsafe-eval'`, no `blob:` anywhere, no `worker-src` (so workers fall back to `default-src 'self'`). The same header goes out through `_headers` and `docs/nginx-snippet.conf`.
- `src/build.mjs` fingerprints vendor files and loads them as classic `defer` scripts on pages with `motion: true`. There is no bundler and no npm runtime dependency.
- GSAP 3.13 core (28.2 KB gz) and ScrollTrigger (17.8 KB gz) are already on the homepage. That is **46 KB gz already spent**.
- `docs/V3-NOTES.md` design rules: no glows, no gradient text, no grid textures, calm and minimal, hero height `100svh` minus the header, capped at 640px. A "premium universe" has to come from depth, light, focus and motion quality, not from bloom and particles.

---

## 1. Rendering options compared

Scores are 1 (poor) to 5 (excellent). "CSP fit" means it works with the current header unchanged.

| Option | Fidelity | Smoothness | Interactivity | Weight (gz, added) | CSP fit | A11y | Effort |
|---|---|---|---|---|---|---|---|
| SVG + GSAP | 3 | 3 (DOM-bound, drops at ~300+ animated nodes) | 4 | ~0 KB (GSAP loaded) | 5 | 5 (real DOM) | 2 (low) |
| Canvas 2D | 3 | 4 | 3 (own hit-testing) | ~0–5 KB | 5 | 2 (needs overlay) | 3 |
| Three.js r16x | 5 | 5 | 5 (Raycaster, cameras) | ~170–180 KB (full `three.module.min.js`, no tree-shaking without a bundler); ~110–130 KB if pre-bundled with only what's used | 4 (see notes) | 2 (needs overlay) | 3 |
| **OGL** | 5 | 5 | 4 (has `Raycast`, `Orbit`; camera tweens via GSAP) | **~12–20 KB** for Renderer, Camera, Transform, Mesh, Program, Geometry, a few primitives, Raycast | **5** | 2 (needs overlay) | 4 (more shader work) |
| Raw WebGL2 | 5 | 5 | 3 (write everything) | ~6–10 KB of own code | 5 | 2 | 5 (high) |
| Rive | 4 (vector, 2.5D) | 5 | 4 (state machines) | `@rive-app/canvas` ~150 KB gz incl. WASM; `canvas-lite` ~80–100 KB gz | **1**: needs `'wasm-unsafe-eval'` in `script-src`; WASM must be self-hosted (default loads from unpkg) | 2 (text in canvas) | 3 (needs Rive editor skills) |
| Lottie | 3 | 3–4 (SVG renderer heavy on big comps) | 1 (playback, not a scene) | `lottie_light` ~45 KB gz, full ~65 KB gz, plus JSON 50–300 KB | 3 (full build's expressions use `eval`; light build is OK) | 2 | 3 (needs After Effects) |
| CSS 3D transforms | 2–3 | 4 (compositor) for <30 layers | 3 | 0 KB | 5 | 5 | 2 |
| Spline | 4 | 3 (heavy runtime, physics) | 4 | runtime 500 KB+ gz plus WASM, plus scene file | **0**: scene and runtime load from `prod.spline.design` (blocked by `script-src`/`connect-src 'self'`), needs `'wasm-unsafe-eval'`, can't be fully self-hosted reliably; vendor lock-in | 1 | 1 (easy to author, hard to own) |

### Notes per option

- **SVG + GSAP.** The previous rejected attempts were all SVG. It is the right tool for a diagram, not for a "universe": no real depth of field, no lighting, no perspective camera, no thousands of particles at 60fps. Keep it, though, as the **poster, the no-JS view and the reduced-motion view** (see §5).
- **Canvas 2D.** Cheap and safe, but fake 3D (manual projection, painter's sort) looks like a 2010 Flash piece at "premium" scrutiny. No real lighting or soft focus.
- **Three.js.** The richest ecosystem. Problems specific to this repo:
  - No bundler: the honest cost is the whole `three.module.min.js` (~175 KB gz) plus `three.core` split in r171+. That alone blows the budget.
  - It is ESM-only since r160 (the UMD `build/three.min.js` was removed). Loading it needs `<script type="module">` or `import()`; both are fine under `script-src 'self'`.
  - `GLTFLoader` turns embedded textures into `blob:` URLs, which `img-src 'self' data:` blocks. `DRACOLoader`/`KTX2Loader` use WASM and blob workers: blocked. If Three.js were chosen, geometry must be procedural or plain `.bin` + `.png`/`.avif` files.
- **OGL.** A thin, modern WebGL layer (~one-tenth of Three.js) with the same mental model (renderer, camera, transform graph, mesh, program). No loaders we need, no eval, no WASM, no workers, no blob URLs. Shaders are strings compiled by the GPU driver: CSP does not apply to GLSL. Main cost is that materials (lighting, fog, depth-of-field) are hand-written GLSL, which is exactly where a "studio" look comes from anyway.
- **Raw WebGL.** Smallest, but we would rebuild OGL badly. Not worth it.
- **Rive.** The best tool for 2D/2.5D interactive state machines and it would look polished. It fails the CSP today (WASM requires `'wasm-unsafe-eval'`), adds 80–150 KB, and puts text in the canvas. Changing the site-wide CSP for one hero graphic is the wrong trade. Revisit only if the owner explicitly prefers a flat illustrated style.
- **Lottie.** Playback, not interaction. Already judged against in V3 (text not real, needs AE sources).
- **CSS 3D.** Good for a few dozen tilted cards. Can't do particles, soft lighting or a convincing orbit with occlusion. Useful for the HTML label layer (see §3.8).
- **Spline.** Fast to mock up, but the runtime is external, large and needs WASM and outside connections. It cannot pass this CSP without loosening three directives, and the scene would live in a third-party account. Use it, if at all, only as a look-dev sketching tool, never in production.

### What CSP changes would each option need?

| Option | CSP change |
|---|---|
| SVG, Canvas 2D, CSS 3D, OGL, raw WebGL | None |
| Three.js (procedural geometry, no glTF textures) | None |
| Three.js with glTF embedded textures | `img-src 'self' data: blob:` |
| Three.js with Draco/KTX2 | `'wasm-unsafe-eval'` in `script-src`, `worker-src 'self' blob:` |
| Rive | `'wasm-unsafe-eval'` in `script-src` (+ self-host the `.wasm` and `.riv`) |
| Spline | `'wasm-unsafe-eval'`, external `script-src`/`connect-src`/`img-src` hosts |

WebGL itself is not governed by CSP. `canvas.getContext('webgl2')` works under the current header.

### Recommendation: OGL + GSAP + HTML overlay

**Render the universe with OGL (WebGL2, WebGL1 fallback), drive camera moves and state changes with the GSAP already on the page, and draw every label, button and control as real HTML positioned over the canvas.**

Reasons:

1. **Weight.** OGL ~16 KB gz + scene code ~20 KB gz + shaders ~6 KB gz = ~42 KB gz added. Three.js would add ~175 KB for the same picture.
2. **CSP unchanged.** No eval, WASM, workers or blob URLs. Nothing to explain to security reviewers.
3. **Fidelity ceiling is the same as Three.js** for this scene, which is ~30 meshes, one instanced particle field and custom shaders. We don't need Three.js's loaders, PBR or post-processing stack.
4. **GSAP reuse.** Camera dolly, focus transitions and the poster crossfade use `gsap.to()` on plain JS objects; no second animation system.
5. **Zero-dependency build fits.** OGL is vendored once as a single pre-bundled file (see §6, M0), exactly like `src/assets/vendor/gsap.min.js` today.
6. **Accessibility lives in HTML**, which is the only way to get crisp text, focus rings, screen-reader names and translation.

Fallback recommendation: if the team has no one comfortable writing GLSL, use **Three.js pre-bundled with esbuild (once, offline) to only the classes used**, and accept ~115 KB gz added; total homepage JS then lands around 175 KB gz, so the budget in §3.7 would need owner sign-off.

---

## 2. Interaction model

All numbers are starting values for look-dev; tune in M2 but keep inside the ranges given.

### 2.1 Idle ambient motion

- **Orbit drift:** the stage ring rotates 360° in 180 s (0.033 rad/s). Slow enough to read labels, fast enough to feel alive.
- **Core breathing:** Cortex core scale 1.00 → 1.03 → 1.00 on a 6 s sine. Emissive intensity follows at ±8%. No glow halo (V3 rule): light shows as rim lighting on the core and its reflection on the floor.
- **Work packets:** 24–48 small instanced points travel along the orbit from 01 towards 09 at ~0.05 orbit/s, pausing 400 ms at each approval gate (after 03 and 06) before passing. This is the "campaign moving through ops" story, told without text.
- **Channel satellites:** six satellites idle at 30% opacity; when a packet reaches 07/08 (Run), the satellite for a random channel brightens to 100% over 300 ms and fades over 1.2 s.
- **Loop return:** when a packet leaves 09 it rides the return arc to 01/02 (`loop.to`). Trail is a dashed line with a moving dash offset, 2.5 s per trip.
- **Ambient particles:** a sparse field of 400 (desktop) / 150 (mobile) points at three depths, moving with parallax only (no independent drift). Provides depth, not decoration.
- **Camera breathing:** ±0.6° yaw, ±0.3° pitch, 14 s Lissajous, only while the pointer is idle for 3 s.

The full loop is longer than 5 s, so a pause control is required (§4.3).

### 2.2 Pointer parallax with inertia

Critically damped follow, frame-rate independent:

```
target = pointerNDC * maxTilt            // pointerNDC in [-1, 1]
alpha  = 1 - Math.exp(-dt / tau)         // dt in seconds
current += (target - current) * alpha
```

| Parameter | Value |
|---|---|
| `maxTilt` yaw / pitch | 6° / 4° (camera orbit around the core) |
| `tau` (time constant) | 0.35 s (≈ lerp 0.045 per frame at 60fps) |
| Layer parallax (particles near / mid / far) | 1.6× / 1.0× / 0.4× of camera offset |
| Return to centre when pointer leaves hero | same `tau`, target 0 |
| Dead zone | 4% of half-width around centre |

If the team prefers a spring for the focus moves: stiffness 120, damping 20, mass 1 (ζ ≈ 0.91, slightly underdamped, settles in ~0.6 s with a <1% overshoot). Do not use a bouncier spring; "premium" here means no wobble.

Pointer events: `pointermove` on the hero element (passive), stored into a single `{x, y}` object; read once per frame in the rAF loop. Never compute layout inside the handler.

### 2.3 Hover on stage nodes

Hit-testing: OGL `Raycast` against simple proxy spheres (radius = node radius × 1.6 for a forgiving target), run once per frame only when the pointer moved.

On hover (desktop, `(hover: hover) and (pointer: fine)`):

- Node scales 1.0 → 1.18, 220 ms, `power2.out`.
- Its phase arc brightens +20%; other two arcs dim to 55%, 300 ms.
- If the stage has `ai`, its tie to the Cortex core draws in (dash offset), 350 ms.
- The HTML label for that stage fades from 0.7 to 1.0 opacity and shows `aiShort` as a second line.
- Cursor: `pointer`.
- Hover out: reverse, 260 ms, `power2.inOut`. Hover intent delay: 60 ms, to avoid flicker when sweeping across nodes.

### 2.4 Click / tap to focus

- **Camera dolly:** camera moves from the overview (distance 10 units, FOV 35°) to a point 3.2 units from the selected node, offset so the node sits in the right third of the canvas and leaves room for the detail card. Duration **1.1 s**, ease **`expo.inOut`** (GSAP), or the spring above. Orbit drift slows to 0 over the same duration.
- **Depth of field:** focus distance tweens to the node; the rest of the ring softens (shader blur via mip-biased sampling or a two-pass separable blur at half resolution). Tier-dependent (§3.3).
- **Detail card (HTML):** slides in 16 px and fades in, 280 ms, starting at 60% of the dolly. Content from `lifecycle.json`: `name`, `role`, `tools`, `aiShort`, link to `/how-we-work/#wfh-tab-{id}`.
- **Next/previous:** arrow buttons on the card move to the neighbouring stage with a 0.8 s arc move along the orbit (camera follows the ring, not a straight line).
- **Return:** "Back to overview" button, Esc, or clicking empty space. 0.9 s, `expo.inOut`.
- **Interrupts:** a new focus request mid-tween kills the running tween and starts from the current position (`overwrite: 'auto'`). No queueing.

### 2.5 Keyboard

The canvas is `aria-hidden="true"` and not focusable. Focus moves through the HTML overlay, which mirrors the scene (§4.1).

| Key | Action |
|---|---|
| Tab / Shift+Tab | Moves through: pause button → phase groups → stage buttons 01–09 → Cortex button → "Platforms" foundation button. Focusing a stage button applies the hover state in the scene (same as §2.3), so sighted keyboard users see where they are. |
| Enter / Space | Focus that stage (§2.4). Focus moves to the detail card heading (`tabindex="-1"`). |
| Left / Right (inside the stage list) | Optional roving tabindex: previous / next stage. Decide in M2; if used, the list is one Tab stop. |
| Esc | Return to overview; focus returns to the stage button that opened the card. |
| Space on pause button | Toggle pause. |

No keyboard trap: the hero is a normal region; Tab past the last control continues to the page.

### 2.6 Touch

- **No hover state.** First tap focuses a stage directly (§2.4). Tap targets: the HTML buttons are at least 44×44 CSS px (WCAG 2.5.5 AAA target, 2.5.8 AA minimum is 24×24).
- **Tilt:** no device-orientation parallax (needs permission prompts on iOS, and `Permissions-Policy` direction is restrictive). Idle camera breathing replaces it.
- **Drag:** **no free drag-to-rotate on mobile.** A horizontal drag on a full-width hero fights vertical scroll and back-swipe gestures. Instead, in focus mode only, a horizontal swipe on the detail card (≥ 48 px, < 30° from horizontal) moves to next/previous stage. Canvas gets `touch-action: pan-y` so vertical scrolling is never blocked.
- Desktop drag: allowed, optional (M2 decision). Drag rotates the orbit with velocity carry-over (friction 0.92/frame at 60fps, i.e. velocity × 0.92^(dt·60)), and snaps to the nearest stage when velocity < 0.002 rad/frame.

### 2.7 Scroll

- **No scroll hijack in the hero.** No `wheel` listeners, no pinning, no `preventDefault` on touch. The page scrolls normally from the first pixel.
- Optional, cheap: as the hero scrolls out, a ScrollTrigger (`scrub: true`, start `top top`, end `bottom top`) eases the camera back 1.5 units and fades the scene to 0.6. This uses scroll as an input, not a lock.
- The pinned "One campaign, taken apart" section (`explode.js`) stays the place for scroll-driven storytelling. The hero must not duplicate it.

---

## 3. Smoothness engineering

### 3.1 Frame budget

| Target | Desktop (mid laptop, integrated GPU) | Mobile (390 px, mid Android / iPhone 12+) | Low-end laptop (tier 1) |
|---|---|---|---|
| Frame rate | 60 fps (120 on ProMotion if headroom) | 60 fps, 30 fps acceptable floor | 30 fps locked |
| JS per frame (update + draw calls) | ≤ 3 ms | ≤ 4 ms | ≤ 5 ms |
| GPU per frame | ≤ 8 ms | ≤ 10 ms | ≤ 20 ms |
| Dropped frames during focus tween | 0 long frames (> 50 ms); p95 frame time ≤ 18 ms | p95 ≤ 20 ms | p95 ≤ 36 ms |
| Draw calls | ≤ 25 | ≤ 15 | ≤ 12 |
| Triangles | ≤ 60 k | ≤ 25 k | ≤ 15 k |

Use instancing for nodes, packets and particles (3 instanced draws, not 400+).

### 3.2 devicePixelRatio caps

- Desktop: `min(devicePixelRatio, 1.75)`.
- Mobile: `min(devicePixelRatio, 1.5)` (an iPhone at DPR 3 renders 2.25× fewer pixels than native; labels stay crisp because they are HTML).
- Tier 1: `1.0`.
- Dynamic resolution: if the rolling 60-frame average exceeds 20 ms for 2 s, drop render scale by 0.15 (floor 0.6 of the cap); recover by 0.1 after 5 s under 12 ms. Resize via `renderer.setSize` with the canvas CSS size fixed, so layout is untouched.

### 3.3 Adaptive quality tiers

Decide the tier once at engine start, then let the dynamic-resolution loop fine-tune.

| Signal | How |
|---|---|
| Reduced motion | `matchMedia('(prefers-reduced-motion: reduce)')` → **no engine at all** (static poster) |
| Save-Data | `navigator.connection?.saveData === true` → no engine |
| Slow network | `navigator.connection?.effectiveType` in `slow-2g`, `2g` → no engine |
| Memory | `navigator.deviceMemory` ≤ 2 → tier 1; ≤ 4 → tier 2 cap |
| CPU | `navigator.hardwareConcurrency` ≤ 4 → max tier 2 |
| GPU | `WEBGL_debug_renderer_info` unmasked renderer string (where exposed) matched against a short list: "SwiftShader", "llvmpipe", "Microsoft Basic Render" → no engine; "Intel(R) HD Graphics [2-5]xx", "Mali-4", "Adreno 3" → tier 1 |
| WebGL failure | no `webgl2` and no `webgl` context, or `failIfMajorPerformanceCaveat: true` fails → no engine |
| Warm-up probe | Render 30 frames with the scene hidden behind the poster; if median > 22 ms → drop one tier before the crossfade |

| Tier | Contents |
|---|---|
| 3 (full) | DOF blur (half-res), 400 particles, 48 packets, soft shadow on floor (baked blob texture, not shadow maps), MSAA via `antialias: true` |
| 2 | No DOF (focus via opacity and scale only), 200 particles, 32 packets, antialias on |
| 1 | 30 fps cap, 100 particles, 16 packets, antialias off (FXAA-free; edges are soft by design), DPR 1 |
| 0 | Static poster (same as reduced motion) |

Context loss: listen for `webglcontextlost` (call `preventDefault`), show the poster, try `webglcontextrestored` once; on a second loss stay on the poster.

### 3.4 Pausing

- **IntersectionObserver** on the hero, `threshold: 0`, `rootMargin: '0px'`: when not intersecting, cancel rAF. Resume on intersect.
- **`visibilitychange`**: `document.hidden` → cancel rAF; on return, reset `lastTime` so `dt` doesn't spike (clamp `dt` to ≤ 1/20 s anyway).
- **User pause** (§4.3): stops the loop entirely and renders one still frame. Pointer hover and click still work because they request single frames on demand.
- **Idle throttle:** after 60 s with no pointer or keyboard activity, drop to 30 fps. After the hero has been visible and idle for 5 minutes, stop ambient motion and hold a frame (battery).

### 3.5 Avoid layout thrash

- One rAF loop owned by the engine. GSAP's ticker drives it (`gsap.ticker.add`) so GSAP tweens and rendering share one frame and never double up.
- Read layout (`getBoundingClientRect` of the hero) only in a `ResizeObserver` callback; cache it.
- HTML labels are positioned with `transform: translate3d(x, y, 0)` via CSSOM (`el.style.transform`), never `top`/`left`. Labels get `will-change: transform` only while the scene is animating.
- Batch label writes: compute all 9 screen positions first, then write all 9 transforms. No reads between writes.
- Round label positions to device pixels (`Math.round(x * dpr) / dpr`) to keep text sharp.
- Hide labels that face away (back of the orbit) with `opacity` and `visibility`, not `display`.
- `content-visibility` not used on the hero (it is above the fold).

### 3.6 Loading strategy (LCP-safe)

The order matters more than any optimisation.

1. **HTML (first byte):** headline, lead, CTAs, and the **overlay markup** (stage list, phase groups, pause button hidden) are in the server HTML. The headline is the LCP element and has no dependency on the scene.
2. **Poster (first paint):** a **build-time inline SVG** of the scene's overview composition, generated by a new `heroUniverse(c)` template in `motion.mjs` from `lifecycle.json`. Same camera, same node positions (computed in Node with the same projection maths the engine uses, so the crossfade doesn't jump). SVG, not AVIF, because:
   - it is crisp at every DPR, ~8–12 KB gz inline;
   - it can carry the same class hooks for reduced-motion CSS states;
   - it is not an image candidate that could steal LCP from the headline. If an AVIF backdrop (soft lighting, floor reflection) is wanted for richness, keep it ≤ 25 KB, `fetchpriority="low"`, `decoding="async"`, and make sure its rendered area is smaller than the headline's text block; verify with the LCP entry in M3.
   The poster reserves the exact box the canvas will use (`aspect-ratio` set in CSS), so **CLS = 0**.
3. **Engine load:** after `load`, inside `requestIdleCallback` (timeout 2 s; `setTimeout(…, 1200)` fallback for Safari), and only if the hero is intersecting and the tier is > 0. The script tag is a self-hosted classic `defer` script (`hero-boot.[hash].js`, ≤ 3 KB gz) that does the gating, then `import()`s the hashed engine module, whose URL the build writes into a `data-engine` attribute on the hero (no inline script; `script-src 'self'` permits `import()` from same origin).
4. **Warm-up:** engine builds the scene into a hidden canvas, compiles shaders (use `KHR_parallel_shader_compile` where present, to avoid a main-thread stall), runs the 30-frame probe (§3.3).
5. **Crossfade:** canvas opacity 0 → 1 and poster 1 → 0 over **600 ms**, `power1.inOut`, both on the compositor (opacity only). After the fade, the SVG poster stays in the DOM (`aria-hidden`), hidden with `visibility: hidden`, for context-loss recovery.
6. Interaction becomes available only after the crossfade. Before that, the overlay buttons already work: they scroll to `#workflow` or link to `/how-we-work/#wfh-tab-{id}` (progressive enhancement).

Expected timings on a throttled "Fast 3G / 4× CPU" Lighthouse mobile run: LCP unchanged from today (headline, target ≤ 2.0 s); engine visible at ~3.5–4.5 s; TBT increase ≤ 50 ms (shader compile chunked).

### 3.7 Budgets

| Item | Budget (gz) |
|---|---|
| GSAP + ScrollTrigger (existing) | 46 KB |
| `hero-boot.js` (gating, loader) | ≤ 3 KB |
| OGL (vendored subset, single file) | ≤ 18 KB |
| Scene code + shaders | ≤ 28 KB |
| Data (stage subset, inlined from `lifecycle.json` at build into the module) | ≤ 2 KB |
| **Total homepage JS** | **≤ 120 KB** (fits: ~97 KB + existing `site.js`; confirm `site.js` size in M0) |
| Inline SVG poster | ≤ 12 KB |
| Optional AVIF backdrop | ≤ 25 KB |
| Textures | none required (procedural); if any, ≤ 2 × 256² PNG/AVIF, `'self'` only |
| GPU memory | ≤ 64 MB |
| Main-thread work at engine start | no task > 50 ms; total ≤ 150 ms on 4× CPU throttle |

The build should print the hero budget and fail the review step (like the existing "OCO" check) when a number is exceeded.

### 3.8 Text rendering: HTML overlay, not in-canvas text

Recommendation: **all text is HTML** (stage short names, numbers 01–09, phase names, Cortex label, approval gate labels, detail card).

- Crisp at any DPR and zoom, uses the brand fonts already preloaded (Outfit, Nunito Sans), no SDF font atlas to ship (~60–150 KB saved).
- Screen readers, translation, find-in-page, text selection and Windows High Contrast all work.
- Labels track 3D positions each frame (projection from the engine, §3.5). On mobile, labels show numbers only, and the name appears on focus.
- The only in-canvas "text-like" marks are the dots and ticks of approval gates, which are decorative.

---

## 4. Accessibility

### 4.1 Semantic layer

Server-rendered in the hero, styled to sit over the canvas:

```html
<figure class="uni" aria-labelledby="uni-t" aria-describedby="uni-d">
  <p id="uni-t" class="visually-hidden">The campaign lifecycle</p>
  <p id="uni-d" class="visually-hidden">Nine stages in three phases. Plan: 01 Brief, 02 Audiences,
     03 Journeys. Build and release: 04 Platforms, 05 Content, 06 Build and QA. Run and measure:
     07 Go live, 08 Field and virtual, 09 Measure. People approve before Build and before Run.
     Indegene Cortex supports seven stages. Everything runs on your platforms.
     Results feed the next brief.</p>
  <canvas aria-hidden="true"></canvas>          <!-- added by JS -->
  <svg class="uni__poster" aria-hidden="true">…</svg>
  <button class="uni__pause" aria-pressed="false" hidden>Pause animation</button>
  <ol class="uni__phases">
    <li><span class="uni__ph">Plan</span>
      <ol><li><button data-stage="brief" aria-describedby="…">01 Brief</button></li>…</ol></li>
    …
  </ol>
  <div class="uni__card" role="region" aria-live="polite" aria-labelledby="uni-card-h" hidden>…</div>
</figure>
```

- The description is generated from `lifecycle.json` at build so it never drifts (the AI count, stage names and order come from data, not hand-typed copy).
- Before the engine loads, stage controls are links (`<a href="/how-we-work/#wfh-tab-…">`). The engine upgrades them to buttons only if it actually starts. Without the engine nothing claims to be interactive that isn't.
- The detail card uses `aria-live="polite"` for the stage name only (not the whole card), so screen-reader users hear "05 Content" when they arrive.

### 4.2 Focus management

- Enter on a stage → focus to the card heading (`tabindex="-1"`).
- Esc or "Back to overview" → focus back to the originating stage button.
- Visible focus ring uses the existing `--focus: #7FDCFF` on the dark hero; 2 px outline, 2 px offset. The 3D node also gets its hover state, but the HTML ring is the guaranteed indicator (WCAG 2.4.7, 2.4.11 not obscured: ensure the card never covers the focused button; on mobile the card docks to the bottom and the list scrolls).

### 4.3 Pause / play

- Visible button, top-right of the scene, 44×44 px, icon plus text label "Pause" / "Play" (`aria-pressed`). Required by WCAG 2.2.2 because the ambient loop runs longer than 5 s alongside other content.
- State persists for the session (`sessionStorage`, wrapped in try/catch).
- Pausing stops all ambient motion and the particle field; user-triggered focus moves still animate (they are a direct result of the user's action), but at 0.6 s instead of 1.1 s.

### 4.4 Reduced motion

`prefers-reduced-motion: reduce` → the engine never downloads. The static SVG poster is the final composition: full ring, all nine labels visible, approval gates, Cortex ties, foundation plane, loop arrow. Stage controls stay as links. Matches the existing behaviour in `explode.js` (motion only under `prefers-reduced-motion: no-preference`). If the preference changes while the page is open, listen to the media query `change` event and tear the engine down to the poster.

### 4.5 Contrast

Overlay labels sit on a dark, moving background. Rules:

- Label text `#FFFFFF` or `--on-dark-2`; minimum 4.5:1 against the **brightest** pixel the scene can put behind a label. Guarantee it structurally: each label has a `rgba(5, 11, 31, .62)` backing pill (same as `.hero__chip`), so contrast against `#050B1F`-ish ground stays ≥ 7:1 whatever the scene does.
- Non-text contrast (WCAG 1.4.11): node outlines and focus rings ≥ 3:1 against the background.
- Phase tints never carry meaning alone; each node also shows its number and phase position.
- Check with `tools/contrast.mjs` on the poster and on 5 captured canvas frames (overview, each phase focus, Cortex focus).

### 4.6 Other

- `forced-colors: active` → hide canvas and poster fills, show the HTML list as a plain ordered list with system colours.
- Zoom to 200% and 400% (reflow, 1.4.10): at ≤ 320 CSS px the overlay drops to the list layout.
- No flashing: brightness changes ≤ 3 per second and below the general flash threshold (2.3.1).
- The scene adds no audio.

---

## 5. Fallbacks

| Situation | What the visitor gets |
|---|---|
| No JS | Inline SVG poster + list of stage links (to `/how-we-work/#wfh-tab-…`). Complete and accurate. |
| Reduced motion / Save-Data / 2G / software GPU | Same as no JS, plus the pause button stays hidden (nothing moves). |
| No WebGL / context creation fails | Poster stays. `hero-boot.js` stops before downloading the engine (it probes `getContext` on a throwaway 1×1 canvas first, ~0 cost). |
| Context lost mid-session | Crossfade back to poster (300 ms), one restore attempt. |
| Mobile (≤ 47.99em) | Simplified mode: camera fixed 12° higher for a top-down orbit that fits portrait; tier ≤ 2; 150 particles; labels show numbers only; detail card is a bottom sheet (max 60% of hero height); no drag; swipe on the card for next/previous. The hero stacks: copy first, scene second, so the headline stays LCP and above the fold at 390×844. Scene height on mobile: `min(56svh, 420px)`. |
| Tablet / small laptop under 640 px tall | Same as mobile scene composition, side-by-side layout kept. |
| Old Safari (no `requestIdleCallback`) | `setTimeout` fallback; WebGL1 path. |

---

## 6. Build plan and milestones

Estimated effort for one creative developer with design support: about 5–6 weeks.

### M0. Prototype spike (3–4 days)

- Vendor OGL: one-time offline bundle of the needed classes into `src/assets/vendor/ogl.min.js` (ESM, single file, licence header kept; OGL is MIT), with a `README.txt` line like the GSAP one. No npm dependency added to the build.
- Extend `src/build.mjs` motion list with `hero-boot.js` and a hashed `hero-engine.[hash].js` module; write the engine URL into `data-engine`.
- Grey-box scene: 9 instanced nodes on an orbit, core, floor, camera, rAF via `gsap.ticker`, pointer parallax.
- Test on the real CSP via `server/server.mjs` (not a dev server without headers).

Acceptance: zero CSP violations in console on Chrome, Safari, Firefox; 60 fps on a mid laptop; engine + OGL ≤ 30 KB gz; headline still LCP in a Lighthouse run; decision recorded OGL vs Three.js fallback.

### M1. Look-dev (7–8 days)

- Materials: core (fresnel rim, subsurface-like inner gradient), node glass (no bloom), floor with soft reflection and baked contact shadow, three phase tints from the brand palette (`--cyan-500`, `--bg-deep`, plus one approved accent).
- Packets, approval gates, Cortex ties, channel satellites, loop path.
- Build-time SVG poster from the same layout maths; side-by-side diff with a canvas still (target: node positions within 2 px).
- Owner review on two stills plus a 20 s capture before interaction work begins.

Acceptance: owner sign-off on look; poster/canvas crossfade shows no visible jump; tier 3 GPU ≤ 8 ms on the reference laptop; no glows, gradient text or grid textures (V3 rules).

### M2. Interaction (6–7 days)

- Hover, focus dolly, detail card, next/previous, Esc, desktop drag (if kept), mobile bottom sheet and swipe.
- HTML overlay label tracking; keyboard mapping; links-to-buttons upgrade.
- Analytics: reuse `data-track` (`hero_stage_focus`, `hero_pause`), sent through the existing `analytics.js` consent gate.

Acceptance: every stage reachable and operable by keyboard only (Tab, Enter, Esc) and by touch only; focus never lost or trapped; p95 frame time ≤ 18 ms during focus tweens on desktop, ≤ 20 ms on a mid phone; tap targets ≥ 44 px.

### M3. Performance and accessibility hardening (5–6 days)

- Tier detection, warm-up probe, dynamic resolution, IntersectionObserver / visibility pausing, idle throttle, context loss.
- Reduced motion, Save-Data, forced colours, pause control, screen-reader description, contrast pass.
- Budget check added to the build output.

Acceptance:

| Metric | Target |
|---|---|
| LCP element | `#hero-h` headline (checked via PerformanceObserver in a Playwright test) |
| LCP (Lighthouse mobile, simulated) | ≤ 2.0 s, no regression > 100 ms vs current homepage |
| CLS | 0.00 in the hero; ≤ 0.02 page |
| TBT | increase ≤ 50 ms vs current |
| INP (stage click) | ≤ 100 ms |
| Homepage JS | ≤ 120 KB gz |
| axe-core (already in `node_modules`) | 0 violations on home, in poster state and in engine state with a card open |
| Frame rate | desktop ≥ 58 fps average over 30 s idle; tier 1 holds 30 fps |
| CPU when offscreen / tab hidden | rAF stopped (0 frames rendered, verified via a counter) |

### M4. QA (3–4 days)

- Device matrix: Chrome / Edge / Firefox / Safari latest on Windows and macOS; iOS Safari 16+ (iPhone 12, SE), Android Chrome (Pixel 6a, a Samsung A-series); a low-end Windows laptop with Intel UHD 620; a Windows VM (software rendering → must get poster).
- Screen readers: NVDA + Firefox, VoiceOver + Safari (macOS and iOS), TalkBack.
- `tools/shots.mjs` extended with hero frames (poster, engine overview, focus on 05, mobile 390×844, reduced motion). Check hero still ends inside 1440×900, 1366×768 and 1920×1080 (V3 rule).
- "OCO" string check still passes (new labels and descriptions included).

Acceptance: no P1/P2 defects open; all M3 targets re-met on the matrix; owner sign-off.

---

## 7. Risks and mitigations

| Risk | Likelihood | Impact | Mitigation |
|---|---|---|---|
| "Premium" read as glow-and-particles, which V3 bans | High | High | Agree a look-dev board in M1 built on light, depth, materials and motion timing; review stills before code goes further. |
| Owner rejects again after effort is spent | Medium | High | M1 gate is stills + a 20 s capture, about 2 weeks in. Poster SVG is reusable whatever happens. |
| Engine delays LCP or competes with headline | Low (with plan) | High | Engine loads after `load` + idle; poster is inline SVG; LCP check is an automated test in M3. |
| Low-end laptops run hot or stutter | Medium | Medium | Tiers, 30 fps cap, dynamic resolution, idle throttle, offscreen pause, software-GPU blocklist. |
| GLSL skill gap | Medium | Medium | Fallback to Three.js (pre-bundled subset) is pre-agreed; budget exception needs owner sign-off. |
| CSP accidentally loosened to fit a tool | Low | High | Recommended stack needs no CSP change. Any PR touching `security-headers.mjs` needs security review. No glTF embedded textures, Draco, KTX2, Rive or Spline. |
| Labels jitter or blur over a moving scene | Medium | Medium | Pixel-snapped transforms, label positions updated in the same frame as render, backing pills. |
| Mobile hero gets too tall, pushes CTAs down | Medium | Medium | Copy first, scene capped at `min(56svh, 420px)`; check at 390×844 in shots. |
| Screen-reader users get a different story from the visual | Low | Medium | Description and list generated from `lifecycle.json` at build; same source as the scene. |
| Data in the scene drifts from site copy (e.g. stage count; the mega-menu still says "10-stage") | Medium | Low | Scene reads `stages.length` and `phases` from data; flag the mega-menu "10-stage" text in `layout.mjs` for content review. |
| GSAP licence for production | Low | Medium | Already flagged in V3-NOTES for Legal; the hero adds no new GSAP plugins. OGL is MIT. |
| WebGL driver bugs (Safari, older Intel) | Medium | Low | WebGL1 path, context-loss handling, poster fallback; test matrix in M4. |
| Battery drain on long sessions | Low | Low | Idle throttle at 60 s, hold frame after 5 min, visibility pause. |
