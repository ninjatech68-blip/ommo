// CRM integration boundary. The rest of the server only calls createLead() and
// notify(); swapping the store for a real CRM means implementing this interface.
//
//   interface CrmAdapter {
//     name: string
//     createLead(record): Promise<{ id: string }>
//     notify(record): Promise<void>     // alert for the routed owner / shared inbox
//   }
//
// Default ("db", also selected by the old name "mock"): leads are stored in the
// SQLite database and an alert goes to the shared inbox (server/lead-store.mjs,
// admin at /admin/leads). "jsonl" keeps the wave-1 local file store for reference.
// Real adapters (Salesforce, HubSpot, Marketo) must not be wired up without
// explicit authorization and credentials held in environment variables, never in code.
import { appendFile, mkdir } from 'node:fs/promises';
import { join } from 'node:path';

export function mockAdapter(dataDir) {
  const leads = join(dataDir, 'leads.jsonl');
  const notes = join(dataDir, 'notifications.jsonl');
  return {
    name: 'jsonl (local file, legacy)',
    async createLead(record) {
      await mkdir(dataDir, { recursive: true });
      await appendFile(leads, JSON.stringify(record) + '\n');
      return { id: record.id };
    },
    async notify(record) {
      await mkdir(dataDir, { recursive: true });
      const note = {
        at: new Date().toISOString(),
        to: ownerFor(record),
        subject: `[${record.grade}] ${record.formType} lead from ${record.data.company || record.data.email}`,
        reference: record.reference,
        ...(record.nurture ? { alsoTo: ROUTE_OWNERS.nurture } : {}),
      };
      await appendFile(notes, JSON.stringify(note) + '\n');
    },
    // Legacy file store: no mailer, so the email gate only records that a link was due (never the link).
    async sendDownloadLink(record, dl) {
      await mkdir(dataDir, { recursive: true });
      await appendFile(notes, JSON.stringify({ at: new Date().toISOString(), kind: 'download_link', reference: record.reference, asset: dl.id, status: 'not_configured' }) + '\n');
    },
  };
}

// Placeholder owners: replace with real queues/people during CRM set-up.
const ROUTE_OWNERS = {
  practice: 'practice lead for topic (placeholder owner: Sales)',
  infosec: 'information security (placeholder owner: InfoSec)',
  // Downloads are fulfilment only. A record joins nurture only when record.nurture
  // is true (the visitor ticked the marketing opt-in).
  download: 'download fulfilment log (placeholder owner: Marketing operations)',
  nurture: 'marketing automation nurture, opted-in records only (placeholder owner: Marketing)',
  newsletter: 'newsletter list (placeholder owner: Marketing)',
  // Free text that looks like an adverse event or health data (server/privacy.mjs screening): reviewed first.
  // No named owner: the alert goes to the "Safety review address" setting when set, else the lead alert address.
  pv: 'review queue: possible adverse event or health data (safety review address, Admin > Settings)',
};

// Practice leads by offer group (server/leads.mjs PRACTICE_GROUPS). Placeholders until sales operations names the queues.
const PRACTICE_OWNERS = {
  operations: 'practice lead, Campaign & Event Operations (placeholder owner: Sales)',
  'strategy-activation': 'practice lead, Omnichannel Strategy & Activation (placeholder owner: Sales)',
  'marketing-media': 'practice lead, Marketing & Media Operations (placeholder owner: Sales)',
  growth: 'practice lead, Growth & Visibility (placeholder owner: Sales)',
  ai: 'practice lead, AI and Indegene Cortex (placeholder owner: Sales)',
};
export function ownerFor(record) {
  let kind = record.route.replace(/^review:/, '').split(':')[0];
  if (kind === 'rfp-desk') kind = 'practice';   // records from before the RFP desk was retired go to the practice lead
  const group = record.practiceGroup || String(record.offerGroup || '').split(',')[0];
  if (kind === 'practice' && PRACTICE_OWNERS[group]) return PRACTICE_OWNERS[group];
  return ROUTE_OWNERS[kind] || 'marketing-ops (placeholder)';
}

// name: "db" (default) or "mock" -> the database lead store from `backend`; "jsonl" -> legacy file store.
export function getAdapter(name, { dataDir, backend } = {}) {
  if (name === 'db' || name === 'mock' || !name) {
    if (!backend) throw new Error('The database lead store needs the server backend.');
    return backend.leadStore;
  }
  if (name === 'jsonl') return mockAdapter(dataDir);
  throw new Error(`CRM adapter "${name}" is not implemented. Use "db" (default) or "jsonl".`);
}
