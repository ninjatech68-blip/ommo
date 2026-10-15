// Renders the default Open Graph image (1200x630) with headless Chrome.
//   node tools/og-image.mjs
import { chromium } from 'playwright-core';
import { readFileSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const font = readFileSync(join(ROOT, 'src/assets/fonts/outfit-latin-var.woff2')).toString('base64');
const logo = readFileSync(join(ROOT, 'src/assets/img/logo.webp')).toString('base64');
// Matches the home hero: dark ground, signature gradient on the last words, endorsement line.
const page = `<!doctype html><style>
@font-face{font-family:O;src:url(data:font/woff2;base64,${font}) format("woff2");font-weight:100 900}
body{margin:0;width:1200px;height:630px;font-family:O,sans-serif;background:linear-gradient(140deg,#07091D 0%,#11154B 46%,#07091D 100%);color:#fff;position:relative;overflow:hidden}
.wrap{position:absolute;inset:64px 80px;display:flex;flex-direction:column;justify-content:space-between}
.logo{background:#fff;border-radius:12px;padding:14px 20px;align-self:flex-start}.logo img{height:40px;display:block}
h1{font-size:84px;line-height:1;margin:0;font-weight:300;letter-spacing:-.045em}
h1 span{display:block}.soft{color:#8D99B3}
h1 b{font-weight:700;background:linear-gradient(135deg,#00C0F3,#ED0677);-webkit-background-clip:text;background-clip:text;color:transparent}
p{font-size:26px;margin:0;color:#C3CDE0}
</style><div class="wrap">
<div class="logo"><img src="data:image/webp;base64,${logo}"></div>
<h1><span>Every campaign,</span><span class="soft">every event,</span><b>run well.</b></h1>
<p>Omnichannel Marketing &amp; Media Operations · a practice of Indegene</p>
</div>`;

const browser = await chromium.launch({ executablePath: 'C:/Program Files/Google/Chrome/Application/chrome.exe' });
const p = await browser.newPage({ viewport: { width: 1200, height: 630 } });
await p.setContent(page, { waitUntil: 'load' });
await p.screenshot({ path: join(ROOT, 'src/assets/img/og-default.png') });
await browser.close();
console.log('Wrote src/assets/img/og-default.png');
