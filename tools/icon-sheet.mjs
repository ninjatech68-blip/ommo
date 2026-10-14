// Before/after icon review sheet: node tools/icon-sheet.mjs -> docs/icons/icon-review.png
import { chromium } from 'playwright-core';
import { writeFileSync } from 'node:fs';
const { icon } = await import('../src/templates/components.mjs');
const ROWS = [
  ['Offering', 'Campaign Operations', 'send', 'release', 'An approved asset checked and released, not a generic "send"'],
  ['Offering', 'EventOps', 'calendar', 'presenter', 'A presenter on screen: virtual and hybrid events, not a date'],
  ['Offering', 'Omnichannel Strategy & Orchestration', 'target', 'orchestrate', 'One plan feeding every channel'],
  ['Offering', 'Omnichannel Activation', 'route', 'golive', 'Going live across channels'],
  ['Offering', 'Media Planning & Operations', 'megaphone', 'megaphone', 'Kept: paid reach'],
  ['Offering', 'Marketing Operations', 'plug', 'ops', 'The operating engine: platforms, data, workflows'],
  ['Offering', 'Lifecycle Optimization', 'trend', 'secondcurve', 'A second growth curve, not just "up"'],
  ['Offering', 'AI Search Optimization', 'search', 'aisearch', 'Search plus the AI sparkle'],
  ['Industry', 'Pharmaceuticals', 'flask', 'capsule', 'Medicine, not a lab'],
  ['Industry', 'Emerging biotech', 'spark', 'dna', 'Biology; frees the sparkle for AI'],
  ['Industry', 'Medical devices & diagnostics', 'monitor', 'diagnostic', 'A diagnostic readout, not a video screen'],
  ['Industry', 'Animal health', 'globe', 'paw', 'Animals, not the world'],
  ['Event format', 'Webinars, virtual & hybrid', 'monitor', 'monitor', 'Kept: screen with play'],
  ['Event format', 'Congress & conference support', 'globe', 'badge', 'A congress badge'],
  ['Event format', 'Speaker programs', 'users', 'mic', 'A speaker'],
  ['Event format', 'Registration, apps & follow-up', 'app', 'ticket', 'A checked-in registration'],
  ['Role', 'Engagement managers', 'person', 'lead', 'The accountable lead'],
  ['Role', 'Omnichannel orchestrators', 'route', 'orchestrate', 'Same idea as the offering they run'],
  ['Role', 'Liaisons', 'users', 'liaison', 'The link between client and delivery'],
  ['Role', 'Brand and commercial leaders', 'target', 'target', 'Kept: outcomes'],
  ['Role', 'Omnichannel leads', 'route', 'route', 'Kept: journeys'],
  ['Role', 'Marketing operations leads', 'plug', 'ops', 'Matches Marketing Operations'],
  ['Role', 'Procurement and sourcing', 'doc', 'evaluate', 'An evaluation checklist'],
  ['Credential', 'Pharma-native expertise', 'flask', 'capsule', 'Matches Pharmaceuticals'],
];
const tile = (n, size) => `<span class="t" style="width:${size}px;height:${size}px">${icon(n)}</span>`;
const html = `<!doctype html><meta charset="utf-8"><style>
body{font:14px/1.4 'Segoe UI',sans-serif;margin:24px;color:#0F172A;background:#fff}
table{border-collapse:collapse;width:1180px}td,th{padding:8px 12px;border-bottom:1px solid #E2E8F0;text-align:left;vertical-align:middle}
th{font-size:12px;color:#5D6A7E;text-transform:uppercase;letter-spacing:.06em}
.t{display:inline-grid;place-items:center;color:#003EA1;background:#EEF3FB;border-radius:10px;margin-right:8px}.t svg{width:60%;height:60%}
.old .t{color:#7A87A1;background:#F3F4F6}.k{color:#5D6A7E;font-size:12px}.n{font-family:monospace;font-size:11px;color:#5D6A7E}
</style><table><tr><th>Where</th><th>Concept</th><th>Before</th><th>After</th><th>Why</th></tr>
${ROWS.map(([k, c, o, n, w]) => `<tr><td class="k">${k}</td><td><b>${c}</b></td><td class="old">${tile(o, 40)}${tile(o, 64)}<div class="n">${o}</div></td><td>${tile(n, 40)}${tile(n, 64)}<div class="n">${n}</div></td><td>${w}</td></tr>`).join('')}</table>`;
writeFileSync('docs/icons/icon-review.html', html);
const b = await chromium.launch({ executablePath: 'C:/Program Files/Google/Chrome/Application/chrome.exe' });
const p = await b.newPage({ viewport: { width: 1240, height: 900 } });
await p.setContent(html); await p.screenshot({ path: 'docs/icons/icon-review.png', fullPage: true });
await b.close(); console.log('ok');
