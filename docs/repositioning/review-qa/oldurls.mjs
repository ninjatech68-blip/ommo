// QA lead scratch: old URLs, param values and anchors land somewhere sensible.
const BASE = 'http://127.0.0.1:4173';
const ids = (html) => new Set([...html.matchAll(/\sid="([^"]+)"/g)].map((m) => m[1]));
async function hop(path, max = 5) {
  const chain = [];
  let cur = path;
  for (let i = 0; i < max; i++) {
    const r = await fetch(BASE + cur, { redirect: 'manual' });
    chain.push(`${r.status}`);
    const loc = r.headers.get('location');
    if (r.status >= 300 && r.status < 400 && loc) { chain.push(loc); if (/^https?:/.test(loc) && !loc.startsWith(BASE)) return { chain, final: loc, ext: true }; cur = loc.replace(BASE, ''); continue; }
    const body = await r.text();
    return { chain, status: r.status, final: cur, body };
  }
  return { chain, final: cur, loop: true };
}
const retired = ['audience-journey-strategy', 'measurement-analytics', 'content-mlr-operations', 'field-virtual-engagement', 'platform-integration-automation'];
const probes = [];
for (const s of retired) {
  probes.push(`/what-we-do/${s}/`, `/what-we-do/${s}`, `/what-we-do/${s}/index.html`, `/what-we-do/${s}/?topic=${s}&utm_source=li`, `/what-we-do/${s}/#faq`, `/WHAT-WE-DO/${s.toUpperCase()}/`, `/what-we-do/${s}/foo`);
}
probes.push('/what-we-do/campaign-operations/#faq', '/what-we-do/campaign-operations/#deliverables', '/what-we-do/campaign-operations/#why', '/what-we-do/campaign-operations/#how', '/what-we-do/#map', '/what-we-do/#proof',
  '/what-we-do/#operations', '/what-we-do/#strategy-activation', '/what-we-do/#marketing-media', '/what-we-do/#growth', '/#ph-tab-plan', '/#ph-tab-build',
  '/how-we-work/#wfh-tab-brief', '/how-we-work/#wfh-tab-field', '/how-we-work/#wf-tab-field', '/how-we-work/#workflow', '/how-we-work/#team', '/how-we-work/#models', '/how-we-work/#governance', '/how-we-work/#capabilities', '/how-we-work/#why',
  '/eventops/#congress', '/eventops/#formats', '/eventops/#faq', '/ai/#cortex', '/ai/#scenarios', '/ai/#tools', '/about/#people', '/trust/#ai',
  '/contact/?topic=content-mlr-operations', '/contact/?topic=bogus', '/contact/?topic=eventops', '/case-studies/?service=measurement-analytics', '/case-studies/?service=field-virtual-engagement',
  '/services.html', '/measurement.html', '/analytics.html', '/execution.html', '/strategy.html', '/Measurement.html', '/index.html', '/what-we-do/index.html', '/what-we-do', '/eventops', '/case-studies/outcomes', '/privacy', '/privacy/',
  '/what-we-do/campaign-operations-activation/', '/what-we-do/omnichannel-strategy/', '/services/', '/solutions/', '/what-we-offer/');
for (const p of probes) {
  const r = await hop(p);
  const u = new URL(r.final, BASE);
  let note = '';
  const hash = p.includes('#') ? p.slice(p.indexOf('#') + 1) : (r.final.includes('#') ? r.final.slice(r.final.indexOf('#') + 1) : '');
  if (r.body && hash) note = ids(r.body).has(hash) ? `#${hash} OK` : `#${hash} MISSING (lands at top)`;
  console.log(`${p}\n   ${r.chain.join(' ')}${r.status ? ' -> ' + r.status : ''}${r.loop ? ' LOOP' : ''} ${note}`);
}
