// Renders the OMMO logo images with headless Chrome: the mark and the "OMMO" wordmark in Outfit, as in the
// header lockup (src/templates/layout.mjs).
//   node tools/logo-image.mjs            src/assets/img/logo.webp (440x106, horizontal lockup), used by
//                                        tools/og-image.mjs. Run tools/og-image.mjs after this one.
//   node tools/logo-image.mjs --square   src/assets/img/logo-square.png (512x512: the mark above the wordmark on
//                                        white). The Organization logo in the structured data (src/lib/seo.mjs),
//                                        which Google wants at least 112x112. seo.mjs reads its real size.
import { chromium } from 'playwright-core';
import { readFileSync, writeFileSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const SQUARE = process.argv.includes('--square');
const font = readFileSync(join(ROOT, 'src/assets/fonts/outfit-latin-var.woff2')).toString('base64');
const MARK = '<svg viewBox="0 0 50 50"><rect x="0" y="0" width="39" height="10.5" fill="#00C0F3"/><rect x="39" y="0" width="11" height="10.5" fill="#0047AB"/><rect x="39" y="10.5" width="11" height="39.5" fill="#ED0677"/><rect x="0" y="16.5" width="22" height="10.5" fill="#00C0F3"/><rect x="22" y="16.5" width="11" height="10.5" fill="#0047AB"/><rect x="22" y="27" width="11" height="23" fill="#ED0677"/></svg>';
const W = SQUARE ? 512 : 440, H = SQUARE ? 512 : 106;
const layout = SQUARE
  ? `.l{width:${W}px;height:${H}px;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:34px;box-sizing:border-box}
svg{width:250px;height:250px;display:block}
b{font-family:O,sans-serif;font-weight:700;font-size:104px;line-height:1;letter-spacing:.07em;color:#00308A;padding-left:.07em}`
  : `.l{width:${W}px;height:${H}px;display:flex;align-items:center;gap:22px;padding-left:4px;box-sizing:border-box}
svg{width:${H - 8}px;height:${H - 8}px;display:block}
b{font-family:O,sans-serif;font-weight:700;font-size:92px;line-height:1;letter-spacing:.07em;color:#00308A}`;
const page = `<!doctype html><style>
@font-face{font-family:O;src:url(data:font/woff2;base64,${font}) format("woff2");font-weight:100 900}
html,body{margin:0;background:#fff}
${layout}
</style><div class="l">${MARK}<b>OMMO</b></div>`;

const browser = await chromium.launch({ executablePath: 'C:/Program Files/Google/Chrome/Application/chrome.exe' });
const p = await browser.newPage({ viewport: { width: W, height: H } });
await p.setContent(page, { waitUntil: 'load' });
await p.evaluate(() => document.fonts.ready);
const png = await p.screenshot({ clip: { x: 0, y: 0, width: W, height: H } });
if (SQUARE) {
  await browser.close();
  writeFileSync(join(ROOT, 'src/assets/img/logo-square.png'), png);
  console.log(`Wrote src/assets/img/logo-square.png (${W}x${H})`);
} else {
  // Chrome encodes WebP from a canvas; lossless-quality 0.95 keeps the edges of the mark crisp.
  const webp = await p.evaluate(async (b64) => {
    const img = new Image(); img.src = `data:image/png;base64,${b64}`; await img.decode();
    const c = document.createElement('canvas'); c.width = img.naturalWidth; c.height = img.naturalHeight;
    c.getContext('2d').drawImage(img, 0, 0);
    return c.toDataURL('image/webp', 0.95).split(',')[1];
  }, png.toString('base64'));
  await browser.close();
  writeFileSync(join(ROOT, 'src/assets/img/logo.webp'), Buffer.from(webp, 'base64'));
  console.log(`Wrote src/assets/img/logo.webp (${W}x${H})`);
}
