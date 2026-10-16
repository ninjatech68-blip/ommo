// Renders the practice logo images with headless Chrome. The lockup follows the original practice logo:
// the mark, then "Omnichannel" in blue with a magenta dot on the i, over "MARKETING & MEDIA OPERATIONS"
// in spaced magenta capitals set to the same width. Both lines are in Outfit.
//   node tools/logo-image.mjs            src/assets/img/logo.webp (horizontal lockup, 3x the header size),
//                                        used in the header and by tools/og-image.mjs. Run tools/og-image.mjs
//                                        after this one, and update LOGO in src/templates/layout.mjs if the
//                                        printed size changed.
//   node tools/logo-image.mjs --dark     src/assets/img/logo-on-dark.webp (the same, white word, for the menu drawer).
//   node tools/logo-image.mjs --square   src/assets/img/logo-square.png (512x512: the mark above the wordmark on
//                                        white). The Organization logo in the structured data (src/lib/seo.mjs),
//                                        which Google wants at least 112x112. seo.mjs reads its real size.
import { chromium } from 'playwright-core';
import { readFileSync, writeFileSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const SQUARE = process.argv.includes('--square');
// --dark: the same lockup for dark backgrounds (the menu drawer), with the word in white.
const DARK = !SQUARE && process.argv.includes('--dark');
const OUT = SQUARE ? 'src/assets/img/logo-square.png' : DARK ? 'src/assets/img/logo-on-dark.webp' : 'src/assets/img/logo.webp';
const font = readFileSync(join(ROOT, 'src/assets/fonts/outfit-latin-var.woff2')).toString('base64');
const MARK = '<svg viewBox="0 0 50 50"><rect x="0" y="0" width="39" height="10.5" fill="#00C0F3"/><rect x="39" y="0" width="11" height="10.5" fill="#0047AB"/><rect x="39" y="10.5" width="11" height="39.5" fill="#ED0677"/><rect x="0" y="16.5" width="22" height="10.5" fill="#00C0F3"/><rect x="22" y="16.5" width="11" height="10.5" fill="#0047AB"/><rect x="22" y="27" width="11" height="23" fill="#ED0677"/></svg>';
const BLUE = DARK ? '#FFFFFF' : '#0A4DA2', MAGENTA = DARK ? '#FF4FA3' : '#ED0677';

// Word size in px at the rendered scale. The sub line is fitted to the word's width after the font loads.
const WORD = SQUARE ? 76 : 132;
const css = `
@font-face{font-family:O;src:url(data:font/woff2;base64,${font}) format("woff2");font-weight:100 900}
html,body{margin:0;background:${SQUARE ? '#fff' : 'transparent'}}
.l{display:inline-flex;align-items:center;gap:${Math.round(WORD * 0.26)}px;padding:${Math.round(WORD * 0.06)}px;box-sizing:border-box}
.sq{width:512px;height:512px;flex-direction:column;justify-content:center;gap:30px;padding:0}
svg{display:block;flex:none}
.w{display:flex;flex-direction:column;align-items:flex-start}
.word{font-family:O,sans-serif;font-weight:500;font-size:${WORD}px;line-height:.86;letter-spacing:-.012em;color:${BLUE};white-space:nowrap}
.i{position:relative;display:inline-block}
.i b{position:absolute;left:50%;top:.115em;width:.14em;height:.14em;margin-left:-.07em;border-radius:50%;background:${MAGENTA}}
.sub{font-family:O,sans-serif;font-weight:500;line-height:1;color:${MAGENTA};white-space:nowrap;margin-top:${Math.round(WORD * 0.2)}px}`;
const page = `<!doctype html><style>${css}</style>
<div class="l${SQUARE ? ' sq' : ''}" id="l">${MARK}<div class="w"><span class="word" id="word">Omn<span class="i">ı<b></b></span>channel</span><span class="sub" id="sub">MARKETING &amp; MEDIA OPERATIONS</span></div></div>`;

const browser = await chromium.launch({ executablePath: 'C:/Program Files/Google/Chrome/Application/chrome.exe' });
const p = await browser.newPage({ viewport: { width: 1600, height: 600 }, deviceScaleFactor: 1 });
await p.setContent(page, { waitUntil: 'load' });
await p.evaluate(() => document.fonts.ready);
// Fit the sub line to the width of "Omnichannel": spaced capitals, size first, then tracking.
await p.evaluate((sq) => {
  const word = document.getElementById('word'), sub = document.getElementById('sub');
  const target = word.getBoundingClientRect().width;
  const n = sub.textContent.length;
  const track = 0.16;                       // em, as open as the original
  let size = 10;
  for (; size < 200; size += 0.25) {
    sub.style.fontSize = `${size}px`; sub.style.letterSpacing = `${track}em`;
    if (sub.getBoundingClientRect().width - size * track > target) break;
  }
  size -= 0.25;
  sub.style.fontSize = `${size}px`;
  // Spread the remainder over the gaps so both lines end on the same edge (the last letter has no trailing gap).
  sub.style.letterSpacing = '0px';
  const natural = sub.getBoundingClientRect().width;
  sub.style.letterSpacing = `${(target - natural) / (n - 1)}px`;
  sub.style.marginRight = `-${(target - natural) / (n - 1)}px`;
  // The mark spans the cap height of the word down to the baseline of the sub line.
  const svg = document.querySelector('svg');
  const w = word.getBoundingClientRect(), s = sub.getBoundingClientRect();
  const h = sq ? 230 : Math.round(s.bottom - w.top - w.height * 0.12);
  svg.style.width = `${h}px`; svg.style.height = `${h}px`;
}, SQUARE);
const box = await p.evaluate(() => { const r = document.getElementById('l').getBoundingClientRect(); return { x: 0, y: 0, width: Math.ceil(r.width), height: Math.ceil(r.height) }; });
const png = await p.screenshot({ clip: box, omitBackground: !SQUARE });
if (SQUARE) {
  await browser.close();
  writeFileSync(join(ROOT, 'src/assets/img/logo-square.png'), png);
  console.log(`Wrote src/assets/img/logo-square.png (${box.width}x${box.height})`);
} else {
  // Chrome encodes WebP from a canvas; quality 0.95 keeps the edges of the mark crisp.
  const webp = await p.evaluate(async (b64) => {
    const img = new Image(); img.src = `data:image/png;base64,${b64}`; await img.decode();
    const c = document.createElement('canvas'); c.width = img.naturalWidth; c.height = img.naturalHeight;
    c.getContext('2d').drawImage(img, 0, 0);
    return c.toDataURL('image/webp', 0.95).split(',')[1];
  }, png.toString('base64'));
  await browser.close();
  writeFileSync(join(ROOT, OUT), Buffer.from(webp, 'base64'));
  console.log(`Wrote ${OUT} (${box.width}x${box.height})`);
}
