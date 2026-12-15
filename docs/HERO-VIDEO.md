# Home hero video

> **15 Dec 2026: current video is Indegene's own hero clip** (`https://indegene-website-assets.s3.amazonaws.com/videos/hero-bg.mp4`, the indegene.com home hero: blue iris zooming into focus; 1280×720, 25 fps, 7.2 s, H.264 1.9 Mb/s). Chosen by the site owner.
> - `hero.mp4` and `hero-1080.mp4` are the source file remuxed with `+faststart` (no re-encode); `hero.webm` and `hero-1080.webm` are VP9 2-pass at 1.9 Mb/s from it. `hero-poster.webp` is the last frame (the focused iris), so reduced-motion visitors see the finished image.
> - It loops with a visible restart every 7.2 s, as on indegene.com (the clip is not a seamless loop).
> - **Before launch:** confirm with Indegene brand that the clip's licence covers this site, and ask for a higher-resolution master (720p looks soft on large 2× screens).
> - The sections below describe the previous video (v2) and the pipeline; loading and layout rules are unchanged.

Source: `14471989_3840_2160_30fps.mp4` (supplied by the site owner; 4K, 20.02 s, 600 frames at 29.97 fps, 39 MB, H.264).
The file name follows the Pexels download pattern. **Confirm the source and licence before launch** and record it in the image register.

## Pipeline (v2, 2026-10-08: "brighter, as sharp as the source")
- **Seamless 18.5 s loop (555 frames).** Output frame *n* is source frame *n* + 45. Source frames 0–44 are laid over the last 45 frames with an alpha fade-in (`overlay` + `fade=alpha=1`, because this ffmpeg build has no `xfade`), so the last frame flows into the first. The PSNR across the loop seam (frame 554 to 0) is 35.2 dB, the same as an ordinary frame step (35.7 dB).
- **2560×1440, Lanczos downscale from 4K, no denoise, no sharpening.** The rendered video is up to ~1250 CSS px wide (object-fit: cover in a box 54% of the viewport wide), so it's ~2500 device px on 2× screens. At the same bitrate, 1440p scored better than 1080p (SSIM 0.983 vs 0.975, measured against the 1440p master). An `unsharp` pass made no visible difference after the 4K downscale and cost extra bits.
- **Brightness-preserving cool tint.** RGB curves keep black at 0 and white near white: `r='0/0 0.5/0.44 1/0.92'`, `g='0/0 0.5/0.51 1/1'`, `b='0/0 0.5/0.57 1/1'`. On a test frame, the source mean Y' is 15.9 and the peak is 255; the tinted frame has a mean of 15.7 and a peak of 251. The v1 grade (monochrome with channel multipliers below 1, contrast and a crushed toe) cut the source mean to ~6 and capped peak white at ~190.

| File | Size | Bitrate | Encode |
|---|---|---|---|
| `src/assets/media/hero.webm` | 3.91 MB | 1.69 Mb/s | VP9 profile 0, 2-pass, `-b:v 1700k -maxrate 2800k -g 150 -tile-columns 2 -row-mt 1 -deadline good -cpu-used 1 -auto-alt-ref 1 -lag-in-frames 25` |
| `src/assets/media/hero.mp4` | 3.92 MB | 1.69 Mb/s | H.264 High@5.1, 2-pass, `-preset veryslow -tune film -b:v 1700k -maxrate 3000k -bufsize 6000k -g 150 -movflags +faststart` |
| `src/assets/media/hero-poster.webp` | 154 KB | | First loop frame, 1920×1080, `libwebp -quality 72 -compression_level 6` |

v1 for comparison: 1280×720, VP9 CRF 44 (1.90 MB, 0.82 Mb/s) and x264 CRF 28 (1.99 MB), with a 77 KB poster.

Master command (the intermediate is x264 CRF 4 at 2560×1440, so the encoders don't decode 4K twice):
```
ffmpeg -i SRC -i SRC -filter_complex "[0:v]select='gte(n,45)',setpts=N*1001/30000/TB[main];[1:v]select='lt(n,45)',setpts=(N+510)*1001/30000/TB,format=yuva420p,fade=t=in:s=0:n=44:alpha=1[head];[main][head]overlay=eof_action=pass,scale=2560:1440:flags=lanczos+accurate_rnd,curves=r='0/0 0.5/0.44 1/0.92':g='0/0 0.5/0.51 1/1':b='0/0 0.5/0.57 1/1',format=yuv420p[o]" -map "[o]" -an -r 30000/1001 -c:v libx264 -preset veryfast -crf 4 master1440.mkv
```

The build adds a content hash to each file name, and the files are served with a one-year immutable cache. The local server supports byte ranges (Safari needs them).

## Loading rules (`src/assets/js/ui.js`, "hero video"; unchanged)
- **Desktop only (≥ 64em).** On phones and tablets in portrait, the text takes the full width, so the video would sit behind it. Nothing is downloaded there.
- **Requested only after the `load` event and an idle callback**, so it never competes with the headline (LCP) or the fonts.
- **Reduced motion or Save-Data/2G:** shows the still poster only and doesn't load the video.
- **Pauses** when the hero is off-screen or the browser tab is hidden.
- **Visible pause/play control** (WCAG 2.2.2), keyboard operable, with its label updating.

## Layout rules (`src/assets/css/blueprint.css`, "Hero video")
- The video occupies the right 54% of the hero, behind a radial mask: `ellipse 60% 70% at 70% 50%`, solid to 40% of the radius, 70% strength at 60%, transparent at 92%. v1 was solid only to 22% and dropped to 55% strength by 55%.
- **Opacity 0.95** (v1: 0.72).
- **`mix-blend-mode: screen` is on the masked wrapper `.hero__media`.** In v1 it was on the `<video>`. A masked element is its own compositing group, so a blend on the video only blended with transparent pixels, and its blacks covered the navy ground instead of disappearing.
- Gap between the right edge of the copy and the point where the mask reaches 55% strength (`tools/hero-video-check.mjs`): 193 px at 1920×1080, 164 px at 1440×900, 150 px at 1536×730, 132 px at 1366×768 and 1366×625, 126 px at 1280×600, 107 px at 1024×768. The text sits on dark ground at every size.

## Rendered brightness (Chrome, video frozen at t = 6 s)
Measured with `node tools/hero-video-check.mjs <dir> --luma <label>`. The core box is centred at 68% across and 50% down the media box, and spans 24% of its width and 36% of its height. Y' is on a 0–255 scale. Screenshots are in `docs/hero-video-shots/`.

| Viewport | Before: mean / p99 / p99.9 / max | After: mean / p99 / p99.9 / max | Source, same crop: p99.9 / max |
|---|---|---|---|
| 1440×900 | 8.0 / 51 / 100 / 138 | 27.6 / 120 / 191 / 236 | 209 / 253 |
| 1920×1080 | 9.5 / 58 / 118 / 139 | 30.8 / 133 / 224 / 236 | 246 / 255 |
| 1536×730 | | 28.2 / 127 / 200 / 238 | |
| 1366×625 | | 28.6 / 127 / 195 / 235 | |
| 1280×600 | | 28.5 / 126 / 195 / 236 | |

The mean includes the navy hero ground under the screen blend. Peak white now reaches ~93% of the source peak (0.95 opacity), up from ~54%.

## Known issue (not in the video CSS)
In **review builds**, the 40 px draft bar pushes the hero down. On short screens (`v4-viewport.css`, `max-height: 860px`, min-height `100svh - --hdr-h`), the hero's bottom edge, and with it the pause button, ends 40 px below the first screen. This happens at 1366×625, 1280×600, 1536×730, 1366×768 and 1024×768. Production builds have no bar, so the hero fits there. `hero-video-check.mjs` reports `btnInHero` and `btnOnScreen` separately.

## Size variants (2026-10-09)
Two encodes of the same graded 1440p master (`mB1440.mkv`):

| File | Size | Served when |
|---|---|---|
| `hero-1080.webm` / `hero-1080.mp4` (1920×1080, VP9 900 kb/s / H.264 950 kb/s, 2-pass) | 2.07 MB / 2.21 MB | the video box needs ≤ 1920 device px (`innerWidth × 0.54 × devicePixelRatio`): every laptop and 1080p desktop, and 1440×900 at 2× |
| `hero.webm` / `hero.mp4` (2560×1440) | 3.91 MB / 3.92 MB | larger high-density boxes, e.g. 1920 CSS px wide at 2× |

Selection is in `src/assets/js/ui.js` (hero video). It runs once, at load; the poster and all loading rules above are unchanged.

## Compression
The build writes `.br` (Brotli 11) and `.gz` copies of every text file of 1 KB or more. `server/server.mjs` sends the smallest one the browser accepts, with `Vary: Accept-Encoding`. On nginx, use `brotli_static on; gzip_static on;`; CDNs compress on their own. Example sizes: CSS 123 KB → 19.9 KB, JS 59 KB → 15.8 KB, home HTML 53 KB → 8.1 KB.
