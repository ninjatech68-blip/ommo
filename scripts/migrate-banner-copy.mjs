// One-off content migration: shorter banner titles and ledes, so every inner page banner fits the same
// standard (docs/visual-rollout/banner-copy-log.md): title ≤ ~50 characters, lede one sentence ≤ ~140.
//
//   node scripts/migrate-banner-copy.mjs <DATA_DIR> [--dry-run]
//   node scripts/migrate-banner-copy.mjs --seed            # apply the same edits to content/*.json
//
// Exact-string replacements of whole field values, per document key and item slug, in draft_json and
// published_json. A field that no longer holds the old text (edited in the admin since) is left alone.
// Idempotent: a second run changes nothing and writes no audit row. One audit_log row (content.migrate)
// when anything changed. Run after migrate-case-wording.mjs and migrate-final-round.mjs (two old values
// here are the new values of those scripts). Stop the server first.
import { resolve, join, dirname } from 'node:path';
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');

// [document key, item slug (null for a single-object document), field, from, to]
export const EDITS = [
  // AI & Cortex (the kicker already says "Powered by Indegene Cortex")
  ['ai', null, 'headline', 'AI inside marketing and media operations, powered by Indegene Cortex', 'AI inside marketing and media operations'],
  ['ai', null, 'intro', 'AI works inside the workflow. Proprietary AI/ML suggests who to reach and what to do next. Your brand team decides. GenAI adapts approved content and speeds up operations tasks. Agentic workflows route the work, with human checkpoints before anything reaches an HCP or patient.', 'AI suggests who to reach, adapts approved content and routes the work; your brand team decides before anything reaches an HCP or patient.'],
  // EventOps
  ['eventops', null, 'intro', 'We run the operations behind webinars, virtual and hybrid events, congress support and speaker programs. Each event connects to the campaigns around it, and engaged HCPs go to your field team.', 'We run webinars, virtual and hybrid events, congress support and speaker programs, tied to the campaigns around them and to your field team.'],
  // Services (banner lede only; oneLiner and SEO fields are unchanged)
  ['services', 'ai-search-optimization', 'intro', "With Indegene's AI search (generative engine optimization, GEO) specialists, we check how AI assistants answer questions about your pharma brand and improve the approved content they draw on.", "With Indegene's AI search specialists, we check how AI assistants answer questions about your brand and improve the approved content they use."],
  ['services', 'campaign-operations', 'intro', 'We brief, build, check and release HCP and patient campaigns for pharma and biotech brands inside your platforms, with the same quality gates on each release.', 'We brief, build, check and release HCP and patient campaigns inside your platforms, with the same quality gates on each release.'],
  ['services', 'lifecycle-optimization', 'intro', 'Lifecycle management for mature pharma brands: we help them keep growing, including in the years before loss of exclusivity (LOE), with precise targeting, coordinated digital coverage and results measured against control.', 'We help mature pharma brands keep growing, including before loss of exclusivity, with precise targeting and results measured against control.'],
  ['services', 'marketing-operations', 'intro', 'We run HCP marketing operations for life sciences brands: the platforms, data and workflows behind your campaigns, inside the systems you license.', 'We run HCP marketing operations: the platforms, data and workflows behind your campaigns, inside the systems you license.'],
  ['services', 'omnichannel-strategy-orchestration', 'intro', 'We set the omnichannel plan for your pharma brand: which HCPs matter, what each should hear next and through which channel, measured against a control group set before anything is built.', "We set your brand's omnichannel plan: which HCPs matter, what each hears next and on which channel, measured against a control set first."],
  // Industries
  ['industries', 'pharmaceuticals', 'h1', 'Omnichannel marketing and media operations for pharmaceutical brands', 'Marketing and media operations for pharma brands'],
  ['industries', 'pharmaceuticals', 'intro', 'For pharma companies running launches and in-market brands across many markets, where field, marketing and digital teams need to work from one plan.', 'For pharma companies running launches and in-market brands across many markets, where field, marketing and digital teams need one plan.'],
  ['industries', 'emerging-biotech', 'h1', 'Launch marketing and media operations for emerging biotech', 'Launch marketing and media operations for biotech'],
  ['industries', 'emerging-biotech', 'intro', 'For biotechs launching their first or second product without a full commercial infrastructure, where every HCP and every dollar of launch budget counts.', 'For biotechs launching their first or second product without a full commercial infrastructure, where every HCP and launch dollar counts.'],
  ['industries', 'medtech-diagnostics', 'h1', 'Omnichannel marketing operations for medtech and diagnostics', 'Marketing operations for medtech and diagnostics'],
  ['industries', 'medtech-diagnostics', 'intro', 'For medtech and diagnostics companies selling into longer, education-led cycles where awareness, reimbursement questions and qualified leads drive growth.', 'For medtech and diagnostics teams in longer, education-led cycles, where awareness, reimbursement questions and qualified leads drive growth.'],
  ['industries', 'animal-health', 'h1', 'Omnichannel marketing and media operations for animal health', 'Marketing and media operations for animal health'],
  // Case studies (H1 = title, lede = summary; cardTitle and seoDescription are unchanged)
  ['case-studies', 'campaign-operations-hub-european-markets', 'summary', 'A global pharma company ran content, campaign and data services in separate silos. We set up one operations hub for campaigns, data and consent across its European markets.', 'We set up one operations hub for campaigns, data and consent across the European markets of a global pharma company that ran them in silos.'],
  ['case-studies', 'cardiovascular-digital-first-transition', 'title', 'Cardiovascular brand moves to digital-first and grows TRx 9%', 'Digital-first cardiovascular brand grows TRx 9%'],
  ['case-studies', 'eu-channel-mix-optimization', 'title', 'About 20% lower marketing spend and 10% higher brand sales from channel-mix optimization', '~20% lower marketing spend, 10% higher brand sales'],
  ['case-studies', 'hcp-consents-paid-social', 'summary', 'A non-branded neuroscience education platform needed more HCPs to find it. A 2-month LinkedIn program in 7 countries brought 2.1K consented HCPs to its educational content.', 'A 2-month LinkedIn program in 7 countries brought 2.1K consented HCPs to a non-branded neuroscience education platform.'],
  ['case-studies', 'integrated-hcp-event-framework', 'title', '44% of HCPs opened an email from an integrated omnichannel event framework', '44% of HCPs opened an email from one event framework'],
  ['case-studies', 'integrated-hcp-event-framework', 'summary', 'A global pharma company ran HCP events through several vendors, with paper registration and follow-up up to a week late. Indegene connected registration, consent, the event day and follow-up in one framework.', 'Indegene connected registration, consent, the event day and follow-up in one framework, replacing several vendors and paper registration.'],
  ['case-studies', 'launch-ready-marketing-operations', 'title', 'Launch-ready marketing operations for a mid-size biopharma', 'Launch-ready marketing ops for a mid-size biopharma'],
  ['case-studies', 'launch-ready-marketing-operations', 'summary', 'A mid-size biopharma company needed marketing operations ready for its oncology and immunology launches. We set up the platforms, an offshore hub and delivery liaisons, then scaled over 12 months.', 'We set up the platforms, an offshore hub and delivery liaisons for oncology and immunology launches, then scaled over 12 months.'],
  ['case-studies', 'metastatic-breast-cancer-reactivation', 'title', '$14.2M incremental sales and 936 new prescribers for an acquired oncology brand', '$14.2M incremental sales and 936 new prescribers'],
  ['case-studies', 'mid-year-vendor-transition', 'summary', 'A top-10 global pharma company had gaps in its campaign intake and was not getting full use from its marketing automation platform. Indegene took over mid-year without moving the campaign schedule, then improved intake and journeys.', 'A top-10 global pharma company had campaign intake gaps; we took over mid-year without moving the schedule, then improved intake and journeys.'],
  ['case-studies', 'multiple-sclerosis-launch-whitespace', 'title', '12% Rx lift against control for a multiple sclerosis launch', '12% Rx lift against control for an MS launch'],
  ['case-studies', 'npi-level-media-eye-care-launch', 'summary', 'A leading pharma company was launching several eye care brands to 62,000 US HCPs. We planned the media, negotiated the audience data and ran NPI-level programmatic and social campaigns.', 'We planned the media, negotiated the audience data and ran NPI-level programmatic and social campaigns for a launch to 62,000 US HCPs.'],
  ['case-studies', 'oncology-co-commercialized-launch', 'title', '75,000 customer profiles unified for a co-commercialized oncology launch', '75,000 customer profiles unified for a co-launch'],
  ['case-studies', 'pain-relief-portfolio-market-share', 'title', '$45M incremental sales over 2 years for a mature pain-relief portfolio', '$45M incremental sales for mature pain-relief brands'],
  ['case-studies', 'pediatric-rare-disease-awareness', 'title', '$7M incremental revenue in 12 months for a pediatric rare-disease therapy', '$7M incremental revenue for a pediatric rare-disease therapy'],
  ['case-studies', 'ppi-mature-brand-revitalization', 'title', '1,715 new prescribers for a mature brand in a declining PPI market', '1,715 new prescribers in a declining PPI market'],
  ['case-studies', 'segment-led-hcp-journeys', 'summary', "A global biotech company's cardiovascular brand wanted to stay top of mind with HCPs in a major European market. We ran segment-led email journeys in four waves, with the same release checks every wave.", 'We ran segment-led email journeys for a cardiovascular brand in a major European market in four waves, with the same release checks every wave.'],
  ['case-studies', 'type-2-diabetes-nbrx-whitespace', 'title', '$23M incremental revenue in 10 months for a type 2 diabetes brand', '$23M incremental revenue for a type 2 diabetes brand'],
  ['case-studies', 'urology-whitespace-primary-care', 'title', '1.9x incremental ROI and 3,767 new writers for a urology brand moving into primary care', '1.9x incremental ROI and 3,767 new writers'],
  ['case-studies', 'white-space-npp-mature-respiratory', 'title', '4.7–7:1 ROI against a holdout control for a respiratory brand approaching LOE', '4.7–7:1 ROI against a holdout control'],
  ['case-studies', 'white-space-npp-mature-respiratory', 'summary', 'As a mature respiratory brand neared loss of exclusivity and field coverage fell, a whitespace non-personal promotion program kept HCPs engaged between rep calls.', 'As a mature respiratory brand neared loss of exclusivity, a whitespace non-personal promotion program kept HCPs engaged between rep calls.'],
];

export const DOC_KEYS = [...new Set(EDITS.map((e) => e[0]))];

const applyToItem = (key, item, n) => {
  if (!item || typeof item !== 'object') return item;
  let out = item;
  for (const [k, slug, field, from, to] of EDITS) {
    if (k !== key || (slug !== null && item.slug !== slug)) continue;
    if (out[field] === from) { out = { ...out, [field]: to }; n.count++; }
  }
  return out;
};
export const applyToDoc = (key, doc, n) => (Array.isArray(doc) ? doc.map((x) => applyToItem(key, x, n)) : applyToItem(key, doc, n));

export async function migrate({ dataDir, dryRun = false, log = console.log }) {
  const { openDb } = await import('../server/db.mjs');
  const { DB_NAME } = await import('../src/lib/db-file.mjs');
  const dir = resolve(dataDir);
  if (!existsSync(join(dir, DB_NAME))) throw new Error(`No ${DB_NAME} in ${dir}. Check DATA_DIR.`);
  const repo = openDb({ dataDir: dir });
  try {
    const n = { count: 0 };
    const updates = [];
    for (const key of DOC_KEYS) {
      const row = repo.db.prepare('SELECT draft_json, published_json FROM content_docs WHERE key = ?').get(key);
      if (!row) { log(`No ${key} document; skipped.`); continue; }
      const draft = JSON.stringify(applyToDoc(key, JSON.parse(row.draft_json), n));
      const published = JSON.stringify(applyToDoc(key, JSON.parse(row.published_json), n));
      // Compare parsed values, so formatting differences alone never count as a change.
      if (draft !== JSON.stringify(JSON.parse(row.draft_json)) || published !== JSON.stringify(JSON.parse(row.published_json))) updates.push([key, draft, published]);
    }
    if (updates.length && !dryRun) {
      repo.tx(() => {
        const st = repo.db.prepare('UPDATE content_docs SET draft_json = ?, published_json = ?, version = version + 1 WHERE key = ?');
        for (const [key, draft, published] of updates) st.run(draft, published, key);
        repo.audit.add({ action: 'content.migrate', entityType: 'content', entityId: 'banner-copy', diff: { migration: 'banner-copy', edits: n.count, docs: updates.map((u) => u[0]) } });
      });
    }
    log(`Database: ${repo.path}`);
    log(updates.length ? `${n.count} edit(s) in ${updates.map((u) => u[0]).join(', ')} ${dryRun ? 'would be made (dry run, nothing written)' : 'made; one audit_log row written. Rebuild to put the change live.'}` : 'Nothing to do: already migrated.');
    return { changed: n.count, docs: updates.map((u) => u[0]) };
  } finally { repo.close(); }
}

const isMain = !!process.argv[1] && resolve(process.argv[1]).toLowerCase() === fileURLToPath(import.meta.url).toLowerCase();
if (isMain) {
  const argv = process.argv.slice(2);
  if (argv.includes('--seed')) {
    for (const key of DOC_KEYS) {
      const f = join(ROOT, 'content', `${key}.json`);
      const n = { count: 0 };
      const next = applyToDoc(key, JSON.parse(readFileSync(f, 'utf8')), n);
      if (n.count) writeFileSync(f, JSON.stringify(next, null, 2) + '\n');
      console.log(n.count ? `content/${key}.json: ${n.count} edit(s).` : `content/${key}.json: nothing to do.`);
    }
  } else {
    const dataDir = argv.find((a) => !a.startsWith('--'));
    if (!dataDir) { console.error('Usage: node scripts/migrate-banner-copy.mjs <DATA_DIR> [--dry-run] | --seed'); process.exit(2); }
    migrate({ dataDir, dryRun: argv.includes('--dry-run') }).catch((e) => { console.error(e.message); process.exit(1); });
  }
}
