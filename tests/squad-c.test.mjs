// Final round, squad C: per-case dates, the RFP contact topic, contact links without tracking
// parameters, and the Organization logo size.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { stampCaseDates, parseCaseForm } from '../server/case-schema.mjs';
import { caseDates, organizationLd } from '../src/lib/seo.mjs';
import { validateSubmission } from '../src/lib/form-schema.mjs';
import { contactLink } from '../src/templates/components.mjs';
import { imageSize } from '../src/lib/image-size.mjs';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');

test('case dates: an edit stamps only that case; a no-op save keeps the dates', () => {
  const t1 = new Date('2026-11-01T10:00:00Z');
  const a = { slug: 'a', title: 'A', addedAt: '2026-10-12T08:12:35Z', updatedAt: '2026-10-13' };
  const same = stampCaseDates(a, { ...a }, t1);
  assert.equal(same.updatedAt, '2026-10-13', 'nothing changed');
  assert.equal(stampCaseDates(a, { ...a, adminStatus: 'unpublished' }, t1).updatedAt, '2026-10-13', 'status is not a content change');
  const edited = stampCaseDates(a, { ...a, title: 'A2' }, t1);
  assert.equal(edited.updatedAt, t1.toISOString());
  assert.equal(edited.addedAt, a.addedAt, 'addedAt never moves');
  const created = stampCaseDates({}, { slug: 'n', title: 'N' }, t1);
  assert.equal(created.addedAt, t1.toISOString());
  assert.equal(created.updatedAt, t1.toISOString());
  // The admin form path: an unchanged submission keeps the stored dates, so the admin sees no diff.
  const body = { f_slug: 'a', f_title: 'A' };
  const stored = { ...parseCaseForm(body, {}), addedAt: a.addedAt, updatedAt: a.updatedAt };
  assert.equal(parseCaseForm(body, stored).updatedAt, a.updatedAt);
  assert.equal(parseCaseForm({ ...body, f_title: 'A2' }, stored, t1).updatedAt !== a.updatedAt, true);
});

test('case dates: Article dates come from the case itself, a day stays a day', () => {
  assert.deepEqual(caseDates({ addedAt: '2026-10-12T08:12:35Z', updatedAt: '2026-10-13' }), { published: '2026-10-12T08:12:35.000Z', modified: '2026-10-13', lastmod: '2026-10-13' });
  const d = caseDates({ addedAt: '2026-10-12T08:12:35Z', updatedAt: '2026-10-14T13:08:35Z' });
  assert.equal(d.modified, '2026-10-14T13:08:35.000Z');
  assert.equal(d.lastmod, '2026-10-14');
  const cases = JSON.parse(readFileSync(join(ROOT, 'content/case-studies.json'), 'utf8'));
  assert.ok(cases.every((x) => x.addedAt && x.updatedAt), 'every seed case is dated');
});

test('contact form: "RFP or vendor evaluation" topic is accepted by the server', () => {
  const r = validateSubmission('expert', { topic: 'rfp', fullName: 'Pat Buyer', email: 'pat@examplepharma.com', company: 'Example', role: 'procurement', privacy: 'on' });
  assert.equal(r.ok, true, JSON.stringify(r.errors));
  assert.equal(r.data.topic, 'rfp');
});

test('contact links carry only the topic in the URL; context goes in data attributes', () => {
  assert.deepEqual(contactLink({ topic: 'rfp', src: 'rfp' }), { href: '/contact/?topic=rfp', attrs: ' data-contact-src="rfp"' });
  assert.deepEqual(contactLink({ case: 'x-y', src: 'case-hero' }), { href: '/contact/', attrs: ' data-contact-src="case-hero" data-contact-case="x-y"' });
  assert.equal(contactLink({ src: '"><script>' }).attrs, ' data-contact-src="script"');
});

test('Organization logo: square, at least 112x112, and the markup matches the file', () => {
  const logo = organizationLd({ baseUrl: 'https://ommo.indegene.com', parentSite: 'https://www.indegene.com' }).department.logo;
  const size = imageSize(readFileSync(join(ROOT, 'src', logo.url.replace('https://ommo.indegene.com/', ''))));
  assert.equal(logo.width, size.width);
  assert.equal(logo.height, size.height);
  assert.ok(size.width >= 112 && size.height >= 112);
});
