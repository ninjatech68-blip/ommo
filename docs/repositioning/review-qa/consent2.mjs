// QA scratch: what actually reaches the collector around consent (reads the isolated server's events.jsonl).
import { chromium } from 'playwright-core';
import { readFileSync, existsSync } from 'node:fs';
const exe = process.env.BROWSER === 'msedge' ? 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe' : 'C:/Program Files/Google/Chrome/Application/chrome.exe';
const FB = 'http://127.0.0.1:4191'; const FILE = process.env.EVFILE;
const lines = () => (existsSync(FILE) ? readFileSync(FILE, 'utf8').trim().split('\n').filter(Boolean).map((l) => JSON.parse(l)) : []);
const b = await chromium.launch({ executablePath: exe });
const c = await b.newContext({ viewport: { width: 1440, height: 900 } }); const p = await c.newPage();
let n0 = lines().length;
await p.goto(FB + '/'); await p.click('#home-growth-btn'); await p.waitForTimeout(300);
await p.click('[data-consent-choice="granted"]'); await p.waitForTimeout(1200);
let got = lines().slice(n0).map((e) => `${e.event}${e.group ? ':' + e.group : ''}${e.analytics ? ':' + e.analytics : ''}`);
console.log(`[${process.env.BROWSER || 'chrome'}] accept after interacting:`, got.join(', '));
n0 = lines().length;
await p.goto(FB + '/what-we-do/?email=a@b.com'); await p.click('#wwd-growth-btn'); await p.mouse.wheel(0, 6000); await p.waitForTimeout(1200);
got = lines().slice(n0);
console.log('next page:', got.map((e) => `${e.event}${e.percent ? e.percent : ''}`).join(', '), '| any query/email leaked:', JSON.stringify(got).includes('a@b.com'));
// re-open and reject -> no further events
await p.evaluate(() => window.scrollTo(0, document.body.scrollHeight)); await p.click('footer [data-consent-open]'); await p.click('[data-consent-choice="denied"]'); await p.waitForTimeout(500);
n0 = lines().length;
await p.goto(FB + '/what-we-do/'); await p.click('#wwd-operations-btn').catch(() => {}); await p.click('#wwd-marketing-media-btn'); await p.mouse.wheel(0, 6000); await p.waitForTimeout(1200);
console.log('after withdrawing consent, events sent:', lines().slice(n0).map((e) => e.event).join(', ') || 'none');
await b.close();
