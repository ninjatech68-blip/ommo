// Single source of truth for lead forms. The build renders HTML constraints from
// it and the server validates submissions against it, so client and server
// rules cannot drift apart (an issue found in the source site).

// The eight offerings (content/offer.json, four groups of two) plus AI. Values
// are the service slugs, so lead routing reads "practice:<slug>".
export const SOLUTION_OPTIONS = [
  ['campaign-operations', 'Campaign Operations'],
  ['event-operations', 'EventOps (webinars, congresses, speaker programs)'],
  ['omnichannel-strategy-orchestration', 'Omnichannel Strategy & Orchestration'],
  ['omnichannel-activation', 'Omnichannel Activation'],
  ['media-planning-operations', 'Media Planning & Operations'],
  ['marketing-operations', 'Marketing Operations'],
  ['lifecycle-optimization', 'Lifecycle Optimization'],
  ['ai-search-optimization', 'AI Search Optimization'],
  ['ai-cortex', 'AI and Indegene Cortex'],
];

// Contact form topic options (one select) use the exact offering names (compliance P2-4); values match SOLUTION_OPTIONS for routing.
const TOPIC_OPTIONS = [
  ['campaign-operations', 'Campaign Operations'],
  ['event-operations', 'EventOps'],
  ['omnichannel-strategy-orchestration', 'Omnichannel Strategy & Orchestration'],
  ['omnichannel-activation', 'Omnichannel Activation'],
  ['media-planning-operations', 'Media Planning & Operations'],
  ['marketing-operations', 'Marketing Operations'],
  ['lifecycle-optimization', 'Lifecycle Optimization'],
  ['ai-search-optimization', 'AI Search Optimization'],
  ['ai-cortex', 'AI & Cortex'],
  // Procurement and sourcing teams (re-audit 08 §8): /rfp/ and the procurement role card preselect it.
  // Not an offering, so leads.mjs routes it to the general queue (practice:rfp, group "general").
  ['rfp', 'RFP or vendor evaluation'],
  ['other', 'Something else'],
];

// Retired topic and scope values (service lines before the 8 Oct 2026
// repositioning) stay accepted so old ?topic= links, saved forms and CRM
// integrations keep working. Each maps to the offering that absorbed it
// (docs/repositioning/03-architecture.md §1.5, risk R5). The lead keeps the
// value that was sent in data.legacy so sales operations can see it.
// Sunset: review after LEGACY_TOPICS_REVIEW_BY, once CRM routing uses the new values.
export const LEGACY_TOPIC_ALIASES = {
  'audience-journey-strategy': 'omnichannel-strategy-orchestration',
  'measurement-analytics': 'omnichannel-strategy-orchestration',
  'content-mlr-operations': 'campaign-operations',
  'field-virtual-engagement': 'omnichannel-activation',
  'platform-integration-automation': 'marketing-operations',
};
export const LEGACY_TOPICS_REVIEW_BY = '2027-01-06';
// Map a submitted topic or scope value to its current value (unknown values pass through unchanged).
export const resolveTopic = (v) => (Object.prototype.hasOwnProperty.call(LEGACY_TOPIC_ALIASES, v) ? LEGACY_TOPIC_ALIASES[v] : v);

const ROLE_OPTIONS = [
  ['vp-plus', 'VP, SVP or C-level'],
  ['director', 'Director or Head of'],
  ['manager', 'Manager or lead'],
  ['procurement', 'Procurement or sourcing'],
  ['other', 'Other'],
];

const name = { type: 'text', label: 'Full name', msg: 'Enter your full name.', required: true, min: 2, max: 100, autocomplete: 'name', known: 'fullName' };
const email = { type: 'email', label: 'Work email', msg: 'Enter your work email address.', required: true, max: 200, autocomplete: 'email', known: 'email', hint: 'Use your company address so we can route you to the right team.' };
const company = { type: 'text', label: 'Company', msg: 'Enter your company name.', required: true, min: 2, max: 150, autocomplete: 'organization', known: 'company' };
const role = { type: 'select', label: 'Your role', msg: 'Choose your role.', required: true, options: ROLE_OPTIONS, known: 'role' };
const privacy = { type: 'consent', consent: 'privacy', required: true };
// Context carried from the linking page (?industry=, ?src=, ?case=, ?role=). Hidden, optional and
// slug-shaped; an unexpected value is dropped silently rather than blocking the visitor.
const ctx = (fromQuery) => ({ type: 'hidden', required: false, max: 80, pattern: '^[a-z0-9\\-]{1,80}$', fromQuery });
const context = { industry: ctx('industry'), src: ctx('src'), caseRef: ctx('case'), persona: ctx('role') };
const marketing = { type: 'consent', consent: 'marketing', required: false };

export const FORMS = {
  expert: {
    title: 'Talk to an expert',
    submit: 'Request a conversation',
    success: 'A practice lead will contact you to arrange a conversation.',
    fields: {
      topic: { type: 'select', wide: true, placeholder: 'Choose a topic', label: 'What would you like to discuss?', msg: 'Choose a topic.', required: true, options: TOPIC_OPTIONS, aliases: LEGACY_TOPIC_ALIASES },
      fullName: name, email: { ...email, hint: undefined }, company, role,
      message: { type: 'textarea', label: 'Anything we should know?', required: false, max: 2000, rows: 3, hint: 'Therapy area, markets or timing help us bring the right specialist.' },
      privacy, marketing, ...context,
    },
  },
  rfp: {
    title: 'Discuss an RFP',
    submit: 'Send to the RFP desk',
    success: 'We will confirm next steps.',
    fields: {
      fullName: name, email, company, role,
      rfpStage: { type: 'select', label: 'Where are you in the process?', msg: 'Choose where you are in the process.', required: true, options: [['exploring', 'Exploring the market'], ['rfi', 'RFI issued or planned'], ['rfp-prep', 'RFP in preparation'], ['rfp-issued', 'RFP issued'], ['renewal', 'Renewal or re-tender']] },
      timeline: { type: 'select', label: 'Decision timeline', msg: 'Choose a decision timeline.', required: true, options: [['lt1', 'Under 1 month'], ['1-3', '1–3 months'], ['3-6', '3–6 months'], ['gt6', 'More than 6 months']] },
      scope: { type: 'checkboxes', label: 'Scope (select all that apply)', msg: 'Select at least one area of scope.', required: true, options: SOLUTION_OPTIONS, aliases: LEGACY_TOPIC_ALIASES },
      therapy: { type: 'text', label: 'Therapy area or brands', required: false, max: 200 },
      markets: { type: 'text', label: 'Markets in scope', required: false, max: 200, hint: 'For example: US, EU5, global.' },
      message: { type: 'textarea', label: 'Anything the RFP desk should know', required: false, max: 3000, hint: 'Do not include confidential RFP documents here. We will arrange secure exchange.' },
      phone: { type: 'tel', label: 'Phone', required: false, max: 30, autocomplete: 'tel', pattern: '^[0-9+\\(\\)\\-. ]{7,30}$' },   // ( ) - escaped: browsers compile pattern with the v flag
      privacy, marketing, industry: context.industry, src: context.src,
    },
  },
  download: {
    title: 'Get the document',
    submit: 'Send me the document',
    // Final round (B1): the signed link is emailed through the outbox, never shown on the page. No arrival time is promised.
    success: 'We have sent a link to the document to the email address you entered.',
    fields: {
      email, company: { ...company, required: false },
      asset: { type: 'hidden', required: true, max: 60 },
      privacy, marketing,
    },
  },
  security: {
    title: 'Request security documentation',
    submit: 'Request documentation',
    success: 'We will contact you about the documentation you need.',
    fields: {
      fullName: name, email, company, role,
      nda: { type: 'radio', label: 'Is an NDA already in place with Indegene?', msg: 'Tell us whether an NDA is in place.', required: true, options: [['yes', 'Yes'], ['no', 'No'], ['unsure', 'Not sure']] },
      message: { type: 'textarea', label: 'Which documents or questionnaires do you need?', required: false, max: 2000 },
      privacy,
    },
  },
  subscribe: {
    title: 'Get new insights',
    submit: 'Subscribe',
    success: 'Subscribed. You can unsubscribe from any email.',
    fields: {
      email,
      marketing: { type: 'consent', consent: 'marketing', required: true },
    },
  },
};

export const FREE_EMAIL_DOMAINS = ['gmail.com', 'yahoo.com', 'hotmail.com', 'outlook.com', 'live.com', 'icloud.com', 'aol.com', 'proton.me', 'protonmail.com', 'gmx.com', 'mail.com', 'yandex.com'];

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
// Control characters (except tab, newline and carriage return) are stripped from text before validation.
// eslint-disable-next-line no-control-regex
const CONTROL_CHARS = /[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g;
export const PRIVACY_REQUIRED_MSG = 'Please confirm you have read the Privacy Policy so we can respond.';
// Shown under every free-text box: these forms are not a channel for health data or safety reports.
export const FREE_TEXT_NOTICE = 'Please do not include patient information or other health data. To report a side effect or product complaint, contact the product’s manufacturer or your local regulator.';

// Validate a submission. Returns { ok, errors, data } where data contains only
// known fields, trimmed and normalised.
export function validateSubmission(formType, input) {
  const form = FORMS[formType];
  if (!form) return { ok: false, errors: { form: 'Unknown form.' }, data: {} };
  const errors = {};
  const data = {};
  const legacy = {};
  // A retired value is replaced by its current one; the value sent is kept in data.legacy.
  const alias = (f, key, x) => {
    if (!f.aliases || !Object.prototype.hasOwnProperty.call(f.aliases, x)) return x;
    (legacy[key] ||= []).push(x);
    return f.aliases[x];
  };
  for (const [key, f] of Object.entries(form.fields)) {
    let v = input[key];
    if (f.type === 'checkboxes') {
      const list = (Array.isArray(v) ? v : v ? [v] : []).map(String).map((x) => alias(f, key, x.trim()));
      const allowed = new Set(f.options.map((o) => o[0]));
      const clean = [...new Set(list.filter((x) => allowed.has(x)))];
      if (f.required && !clean.length) errors[key] = f.msg || 'Select at least one option.';
      data[key] = clean;
      continue;
    }
    if (f.type === 'consent') {
      const on = v === true || v === 'on' || v === 'true' || v === 'yes';
      if (f.required && !on) errors[key] = f.consent === 'privacy' ? PRIVACY_REQUIRED_MSG : 'Please confirm you would like to receive emails.';
      data[key] = on;
      continue;
    }
    v = (typeof v === 'string' ? v : v == null ? '' : String(v)).replace(CONTROL_CHARS, '').trim();
    if (!v) {
      if (f.required) errors[key] = f.msg || (f.type === 'select' || f.type === 'radio' ? 'Choose an option.' : 'Fill in this field.');
      data[key] = '';
      continue;
    }
    if (f.type === 'radio' || f.type === 'select') v = alias(f, key, v);
    if (f.type === 'hidden' && f.pattern && !new RegExp(f.pattern).test(v)) { data[key] = ''; continue; }
    // Length first: an over-long value is rejected before any regular expression sees it
    // (EMAIL_RE backtracks quadratically on long dotted input; security review SR-01).
    if (f.max && v.length > f.max) { errors[key] = `Use ${f.max} characters or fewer.`; data[key] = ''; continue; }
    if (f.min && v.length < f.min) errors[key] = `Use at least ${f.min} characters.`;
    if (f.type === 'email' && !EMAIL_RE.test(v)) errors[key] = 'Enter an email address in the format name@company.com.';
    if (f.pattern && !new RegExp(f.pattern).test(v)) errors[key] = 'Enter a valid phone number, using digits and + ( ) - . only.';
    if ((f.type === 'select' || f.type === 'radio') && !f.options.some((o) => o[0] === v)) errors[key] = 'Choose one of the options.';
    data[key] = f.type === 'email' ? v.toLowerCase() : v;
  }
  if (formType === 'expert' || formType === 'rfp' || formType === 'security') {
    const domain = (data.email || '').split('@')[1];
    if (domain && FREE_EMAIL_DOMAINS.includes(domain)) errors.email = 'Please use your work email address so we can verify your organization.';
  }
  if (Object.keys(legacy).length) data.legacy = Object.fromEntries(Object.entries(legacy).map(([k, list]) => [k, list.join(',')]));
  return { ok: Object.keys(errors).length === 0, errors, data };
}
