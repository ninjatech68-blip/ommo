import { chromium } from 'playwright-core';
const OUT = 'docs/indegene-review/shots';
const b = await chromium.launch({ executablePath: 'C:/Program Files/Google/Chrome/Application/chrome.exe' });
const p = await (await b.newContext({ viewport: { width: 1440, height: 900 } })).newPage();
await p.goto('https://www.indegene.com/solutions/campaign-operations-pharma', { waitUntil: 'networkidle', timeout: 60000 });
await p.waitForTimeout(1500);
for (const [txt, name] of [['Calendar Mismatch', 'mismatch'], ['Shifts That Will Decide', 'shifts'], ['Precision Engagement Engine', 'engine']]) {
  const h = p.locator(`h2:has-text("${txt}"), h3:has-text("${txt}")`).first();
  if (!(await h.count())) { console.log('missing', txt); continue; }
  const sec = h.locator('xpath=ancestor::section[1]');
  const target = (await sec.count()) ? sec : h;
  await target.scrollIntoViewIfNeeded(); await p.waitForTimeout(1200);
  await target.screenshot({ path: `${OUT}/parent-${name}.png` });
  const info = await target.evaluate((el) => ({
    tabs: el.querySelectorAll('[role="tab"]').length, buttons: el.querySelectorAll('button').length,
    expanded: el.querySelectorAll('[aria-expanded]').length, links: el.querySelectorAll('a').length,
    anim: [...el.querySelectorAll('*')].filter((n) => getComputedStyle(n).animationName !== 'none').length,
    sticky: [...el.querySelectorAll('*')].filter((n) => getComputedStyle(n).position === 'sticky').length,
    text: el.innerText.slice(0, 700),
  }));
  console.log(name, JSON.stringify(info));
}
await b.close();
