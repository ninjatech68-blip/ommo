// Loads structured content, validates every cross-reference, and derives
// site-wide data. The local stand-in for a headless CMS: editors change JSON in
// /content; the build fails loudly on a broken reference.
import { readFileSync } from 'node:fs';
import { join } from 'node:path';

const read = (dir, name) => JSON.parse(readFileSync(join(dir, `${name}.json`), 'utf8'));

export const STAGES = ['Launch', 'Growth', 'In-market', 'Mature', 'Pre-LOE'];
export const INDUSTRY_LABELS = {
  pharma: 'Pharmaceuticals',
  biotech: 'Emerging biotech',
  'medtech-diagnostics': 'Medical devices & diagnostics',
  'animal-health': 'Animal health',
};

export function loadContent(dir) {
  const c = {
    site: read(dir, 'site'),
    services: read(dir, 'services'),
    lifecycle: read(dir, 'lifecycle'),
    eventops: read(dir, 'eventops'),
    ai: read(dir, 'ai'),
    credentials: read(dir, 'credentials'),
    capabilities: read(dir, 'capabilities'),
    cases: read(dir, 'case-studies'),
    industries: read(dir, 'industries'),
    insights: read(dir, 'insights'),
    resources: read(dir, 'resources'),
    trust: read(dir, 'trust'),
    company: read(dir, 'company'),
    redirects: read(dir, 'redirects'),
    offer: read(dir, 'offer'),
  };
  validate(c);
  derive(c);
  return c;
}

function validate(c) {
  const errors = [];
  const unique = (list, label) => {
    const seen = new Set();
    for (const item of list) {
      const key = item.slug || item.id;
      if (!key) errors.push(`${label}: missing slug`);
      if (seen.has(key)) errors.push(`${label}: duplicate ${key}`);
      seen.add(key);
    }
    return seen;
  };
  const svc = unique(c.services, 'service');
  const stages = unique(c.lifecycle.stages, 'lifecycle stage');
  unique(c.capabilities, 'capability');
  unique(c.industries, 'industry');
  unique(c.insights, 'insight');
  const cases = unique(c.cases, 'case study');

  for (const k of c.cases) {
    if (!k.headline?.length) errors.push(`case ${k.slug}: no headline metric`);
    if (!STAGES.includes(k.stage)) errors.push(`case ${k.slug}: unknown stage ${k.stage}`);
    if (!INDUSTRY_LABELS[k.industry]) errors.push(`case ${k.slug}: unknown industry ${k.industry}`);
    for (const s of k.services || []) if (!svc.has(s)) errors.push(`case ${k.slug}: unknown service ${s}`);
    if (!k.services?.length) errors.push(`case ${k.slug}: no services`);
    for (const f of ['title', 'summary', 'context', 'challenge', 'approach', 'results', 'period', 'method']) {
      if (!k[f] || (Array.isArray(k[f]) && !k[f].length)) errors.push(`case ${k.slug}: missing ${f}`);
    }
  }
  for (const s of c.services) for (const st of s.stages) if (!stages.has(st)) errors.push(`service ${s.slug}: unknown stage ${st}`);
  for (const st of c.lifecycle.stages) {
    for (const s of st.services) if (!svc.has(s)) errors.push(`stage ${st.id}: unknown service ${s}`);
    if (st.proof && !cases.has(st.proof)) errors.push(`stage ${st.id}: unknown proof case ${st.proof}`);
  }
  // Phases must cover stages 1..N once, in order.
  { let next = 1; for (const p of c.lifecycle.phases || []) { if (p.from !== next || p.to < p.from) errors.push(`lifecycle phase ${p.id}: expected to start at ${next}`); next = p.to + 1; }
    if (next !== c.lifecycle.stages.length + 1) errors.push("lifecycle phases do not cover every stage");
    c.lifecycle.stages.forEach((st, i) => { if (st.n !== i + 1) errors.push(`stage ${st.id}: n should be ${i + 1}`); }); }
  for (const x of c.capabilities) {
    for (const s of x.services) if (!svc.has(s)) errors.push(`capability ${x.slug}: unknown service ${s}`);
    for (const st of x.stages) if (!stages.has(st)) errors.push(`capability ${x.slug}: unknown stage ${st}`);
  }
  for (const i of c.industries) for (const s of i.services) if (!svc.has(s)) errors.push(`industry ${i.slug}: unknown service ${s}`);
  for (const a of c.insights) for (const s of a.services) if (!svc.has(s)) errors.push(`insight ${a.slug}: unknown service ${s}`);
  for (const p of c.eventops.proof) if (!cases.has(p)) errors.push(`eventops: unknown proof case ${p}`);
  for (const l of c.ai.layers) for (const it of l.items) if (it.proof && !cases.has(it.proof)) errors.push(`ai ${it.name}: unknown proof case ${it.proof}`);
  for (const [where, list] of Object.entries(c.site.featuredCases || {})) for (const slug of list) if (!cases.has(slug)) errors.push(`site.featuredCases.${where}: unknown case ${slug}`);

  if (errors.length) throw new Error(`Content validation failed:\n  - ${errors.join('\n  - ')}`);
}

function derive(c) {
  const bySlug = (list) => Object.fromEntries(list.map((x) => [x.slug || x.id, x]));
  c.serviceMap = bySlug(c.services);
  c.stageMap = bySlug(c.lifecycle.stages);
  c.phases = c.lifecycle.phases;
  c.phaseOfStage = (n) => c.phases.find((p) => n >= p.from && n <= p.to);
  c.capabilityMap = bySlug(c.capabilities);
  c.caseMap = bySlug(c.cases);
  c.industryMap = bySlug(c.industries);
  c.casesForService = (slug) => c.cases.filter((k) => k.services.includes(slug));
  c.casesForIndustry = (i) => c.cases.filter((k) => k.industry === i.industryKey || (i.caseFilter && i.caseFilter.stage.includes(k.stage)));

  // Totals. A saving described in two write-ups (savingsGroup) counts once.
  const incremental = c.cases.filter((k) => typeof k.usdIncremental === 'number');
  const savingsGroups = new Map();
  for (const k of c.cases) if (k.usdSavings) savingsGroups.set(k.savingsGroup || k.slug, k.usdSavings);
  c.totals = {
    incrementalUsdM: incremental.reduce((s, k) => s + k.usdIncremental, 0),
    incrementalPrograms: incremental.length,
    savingsUsdM: [...savingsGroups.values()].reduce((s, v) => s + v, 0),
    caseCount: c.cases.length,
    therapyAreas: [...new Set(c.cases.map((k) => k.therapyArea))].filter((t) => t !== 'Multiple therapy areas' && t !== 'Not stated').sort(),
  };
}
