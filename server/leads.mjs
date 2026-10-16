// Lead pipeline: spam defence -> validation -> qualification -> routing ->
// consent record -> CRM adapter -> notification.
import { randomBytes, createHmac, timingSafeEqual } from 'node:crypto';
import { validateSubmission, FREE_EMAIL_DOMAINS, resolveTopic } from '../src/lib/form-schema.mjs';
import { screenSubmission, SENSITIVE_NOTICE } from './privacy.mjs';

const MIN_FILL_MS = 2500;   // humans rarely complete a form faster than this

// Spam verifier interface: verify({ pow, token }, ip) -> { ok, verified, score }.
// The default is the self-hosted proof of work (server/bot-check.mjs, createLeadVerifier),
// optionally combined with Turnstile/reCAPTCHA. `verified: false` means no proof was sent
// (no JavaScript): the lead is kept but flagged for review. Reject below SCORE_THRESHOLD.
export const SCORE_THRESHOLD = 0.5;
// Always passes. Tests and local development only (BOT_CHECK=mock); production refuses it
// (server/bot-check.mjs assertProductionVerifier, checked at start-up and in createHandler).
export const mockVerifier = { name: 'mock', async verify() { return { ok: true, verified: true, score: 0.9 }; } };

const ROLE_POINTS = { 'vp-plus': 30, director: 25, procurement: 20, manager: 15, other: 5 };
const TIMELINE_POINTS = { lt1: 25, '1-3': 20, '3-6': 10, gt6: 5 };

export function qualify(formType, data) {
  let score = 0;
  score += ROLE_POINTS[data.role] || 0;
  if (formType === 'rfp') score += 30 + (TIMELINE_POINTS[data.timeline] || 0) + (['rfp-prep', 'rfp-issued'].includes(data.rfpStage) ? 10 : 0);
  if (formType === 'expert') score += 20;
  if (formType === 'security') score += 15;
  if (formType === 'download') score += data.asset === 'case-study-compendium' ? 10 : 5;
  const domain = (data.email || '').split('@')[1] || '';
  if (domain && !FREE_EMAIL_DOMAINS.includes(domain)) score += 10;
  const grade = score >= 60 ? 'A' : score >= 35 ? 'B' : 'C';
  return { score, grade };
}

// Practice routing table: each topic goes to the practice lead for its offer
// group (content/offer.json). Retired topics resolve to their new offering first,
// so a lead on an old value lands in the same queue as the current one.
export const PRACTICE_GROUPS = {
  'campaign-operations': 'operations',
  'event-operations': 'operations',
  'omnichannel-strategy-orchestration': 'strategy-activation',
  'omnichannel-activation': 'strategy-activation',
  'media-planning-operations': 'marketing-media',
  'marketing-operations': 'marketing-media',
  'lifecycle-optimization': 'growth',
  'ai-search-optimization': 'growth',
  'ai-cortex': 'ai',
  rfp: 'general',   // "RFP or vendor evaluation" (procurement and sourcing teams): not an offering
  other: 'general',
};
export const practiceGroup = (topic) => PRACTICE_GROUPS[resolveTopic(topic)] || 'general';

export function route(formType, data) {
  // The RFP desk is retired (Oct 2026). An RFP enquiry from an older page goes to the practice lead of
  // its first scope item; older records stored with route 'rfp-desk' still get an owner (crm-adapter ownerFor).
  if (formType === 'rfp') return 'practice:' + (Array.isArray(data.scope) && data.scope[0] ? resolveTopic(data.scope[0]) : 'general');
  if (formType === 'security') return 'infosec';
  // A download is fulfilled, not nurtured: marketing follow-up needs the separate opt-in (see nurture()).
  if (formType === 'download') return 'download:' + data.asset;
  if (formType === 'subscribe') return 'newsletter';
  return 'practice:' + (data.topic ? resolveTopic(data.topic) : 'general');
}

// Marketing nurture only with the explicit, unticked-by-default opt-in. The
// subscribe form cannot be submitted without it.
export const nurture = (formType, data) => data.marketing === true;

// Store the page path and campaign parameters only: other query values can carry
// personal data (for example an email address in a campaign link).
export function sourcePath(sourcePage) {
  try { return new URL(String(sourcePage || ''), 'http://x').pathname.slice(0, 300); } catch { return ''; }
}

const reference = () => {
  const d = new Date();
  return `IND-${d.toISOString().slice(2, 10).replace(/-/g, '')}-${randomBytes(3).toString('hex').toUpperCase()}`;
};

function utmFrom(sourcePage) {
  try {
    const u = new URL(sourcePage, 'http://x');
    const out = {};
    for (const k of ['utm_source', 'utm_medium', 'utm_campaign', 'utm_term', 'utm_content']) if (u.searchParams.get(k)) out[k] = u.searchParams.get(k).slice(0, 100);
    return out;
  } catch { return {}; }
}

// Gated downloads are emailed (final round B1): the link must outlive a slow inbox, so 72 hours.
export const DOWNLOAD_LINK_TTL_MS = 72 * 60 * 60 * 1000;
export function signDownload(secret, assetId, ttlMs = DOWNLOAD_LINK_TTL_MS) {
  const exp = Date.now() + ttlMs;
  const sig = createHmac('sha256', secret).update(`${assetId}|${exp}`).digest('hex');
  return { exp, sig };
}
export function verifyDownload(secret, assetId, exp, sig) {
  if (!exp || !sig || Number(exp) < Date.now()) return false;
  const expected = createHmac('sha256', secret).update(`${assetId}|${exp}`).digest('hex');
  const a = Buffer.from(expected), b = Buffer.from(String(sig));
  return a.length === b.length && timingSafeEqual(a, b);
}

export async function handleLead(input, ctx) {
  const { adapter, verifier, downloads, secret, consentVersion, userAgent, referer } = ctx;
  const formType = String(input.formType || '');

  // 1. Honeypot: only bots fill the hidden field. Respond as success, store nothing.
  if (input.website) return { status: 200, body: { ok: true, reference: reference(), route: 'discarded' }, spam: 'honeypot' };

  // 2. Time trap. The browser measures how long the form was open (performance.now(),
  //    immune to clock skew). Fast or missing timings are stored but flagged for
  //    review instead of being dropped, so a real lead is never silently lost.
  const fillMs = Number.isFinite(Number(input.fillMs)) && input.fillMs !== '' ? Number(input.fillMs) : null;

  // 3. Bot check: proof of work (and the optional external token). A wrong, expired or
  //    replayed proof is refused so the browser can fetch a new challenge and retry; no
  //    proof at all (no JavaScript) is accepted but flagged, under a stricter rate limit.
  const v = await verifier.verify({ pow: input.pow, token: input.captchaToken }, ctx.ip);
  const verified = v.verified !== false;
  if (!v.ok || (verified && v.score < SCORE_THRESHOLD)) return { status: 422, body: { ok: false, retry: 'pow', errors: { form: 'We could not verify this submission. Please try again.' } } };
  if (!verified && ctx.limitUnverified?.()) return { status: 429, body: { ok: false, error: 'rate_limited' } };
  const suspect = fillMs === null || fillMs < MIN_FILL_MS || !verified;

  // 4. Validation against the shared schema, including the consent wording version.
  const result = validateSubmission(formType, input);
  if (result.ok && result.data.privacy && consentVersion && input.privacyVersion !== consentVersion) {
    result.ok = false;
    result.errors.privacy = 'The privacy wording on this form has been updated. Please reload the page and confirm again.';
  }
  if (!result.ok) return { status: 422, body: { ok: false, errors: result.errors } };
  const data = result.data;

  // Email gate (final round B1, security re-audit #2): the signed link is emailed to the address given,
  // never returned in the response, so the PDF needs a real inbox. See adapter.sendDownloadLink.
  let download = null;
  if (formType === 'download') {
    const asset = downloads.find((d) => d.id === data.asset);
    if (!asset || asset.gate !== 'email') return { status: 422, body: { ok: false, errors: { asset: 'This document is not available for download.' } } };
    const { exp, sig } = signDownload(secret, asset.id);
    download = { id: asset.id, title: asset.title || asset.id, url: `${String(ctx.baseUrl || '').replace(/\/$/, '')}/api/download/${asset.id}?exp=${exp}&sig=${sig}`, expiresAt: new Date(exp).toISOString() };
  }

  // 5. Adverse-event / health-data screening of the free text (privacy audit P1-2). A match is stored
  //    flagged `sensitive` in the "Review: possible adverse event" queue (route review:pv:...), masked
  //    in lists and CSV, and the visitor is told this form is not a safety-reporting channel.
  const screening = screenSubmission(formType, data);

  // 6. Qualification and routing.
  const { score, grade } = qualify(formType, data);
  const baseRoute = route(formType, data);
  const now = new Date().toISOString();
  const record = {
    id: randomBytes(8).toString('hex'),
    reference: reference(),
    receivedAt: now,
    formType,
    route: screening ? `review:pv:${baseRoute}` : suspect ? `review:${baseRoute}` : baseRoute,
    ...(formType === 'expert' ? { practiceGroup: practiceGroup(data.topic) } : {}),
    nurture: nurture(formType, data),
    score, grade,
    data: Object.fromEntries(Object.entries(data).filter(([k]) => !['privacy', 'marketing'].includes(k))),
    consent: {
      privacy: { given: !!data.privacy, version: String(input.privacyVersion || '').slice(0, 40) || null, at: data.privacy ? now : null },
      marketing: { given: !!data.marketing, version: String(input.marketingVersion || '').slice(0, 40) || null, at: data.marketing ? now : null },
    },
    source: { page: sourcePath(input.sourcePage), referer: referer ? sourcePath(referer) : null, utm: utmFrom(input.sourcePage || ''), userAgent: String(userAgent || '').slice(0, 200) },
    spam: { fillMs, suspect, verifier: verifier.name, score: v.score, verified, ...(v.method ? { method: v.method } : {}) },
    ...(screening ? { sensitive: true, screening } : {}),
  };

  // 7. Persist and notify through the adapter. A possible adverse event alerts the inbox (no PII, marked
  //    "Review"); a spam suspect waits silently in its review queue.
  await adapter.createLead(record);
  if (!suspect || screening) await adapter.notify(record);
  if (download) await adapter.sendDownloadLink?.(record, download);
  return { status: 200, body: { ok: true, reference: record.reference, route: baseRoute, ...(download ? { emailed: true } : {}), ...(screening ? { review: 'sensitive', notice: SENSITIVE_NOTICE } : {}) }, record };
}
