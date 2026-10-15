// Practice rename (OCO -> OMMO, Omnichannel Marketing & Media Operations): the database file move, the
// content migration, pre-rename backups, and a guard that the old code name does not come back.
// Run: node --test tests/rename-ommo.test.mjs
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { join, dirname, relative } from 'node:path';
import { fileURLToPath } from 'node:url';
import { mkdtempSync, writeFileSync, readFileSync, readdirSync, existsSync, rmSync, statSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { resolveDbFile, DB_NAME, LEGACY_DB_NAME } from '../src/lib/db-file.mjs';
import { migrateValue } from '../scripts/migrate-ommo.mjs';
import { BACKUP_RE } from '../server/backup.mjs';
import { organizationLd } from '../src/lib/seo.mjs';
import { jsonLd } from '../src/lib/html.mjs';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const OLD = /(?<![A-Za-z])oco(?![a-z])|(?<![A-Za-z])OCO(?![A-Za-z])|(?<![A-Z])Oco(?![a-z])/;

test('a pre-rename database (and its -wal/-shm) is moved to ommo.db once; readers leave an open one alone', () => {
  const dir = mkdtempSync(join(tmpdir(), 'ommo-dbfile-'));
  try {
    writeFileSync(join(dir, LEGACY_DB_NAME), 'main');
    writeFileSync(join(dir, `${LEGACY_DB_NAME}-wal`), 'wal');
    // A reader (the build) sees a non-empty -wal: a server may still hold the file, so it reads the old name.
    assert.equal(resolveDbFile(dir, { writer: false }), join(dir, LEGACY_DB_NAME));
    assert.ok(existsSync(join(dir, LEGACY_DB_NAME)));
    // The owner (server, CLI) moves it.
    assert.equal(resolveDbFile(dir), join(dir, DB_NAME));
    assert.equal(readFileSync(join(dir, DB_NAME), 'utf8'), 'main');
    assert.equal(readFileSync(join(dir, `${DB_NAME}-wal`), 'utf8'), 'wal');
    assert.ok(!existsSync(join(dir, LEGACY_DB_NAME)) && !existsSync(join(dir, `${LEGACY_DB_NAME}-wal`)));
    // Idempotent: ommo.db wins, a stray old file is never moved over it.
    writeFileSync(join(dir, LEGACY_DB_NAME), 'stray');
    assert.equal(resolveDbFile(dir), join(dir, DB_NAME));
    assert.equal(readFileSync(join(dir, DB_NAME), 'utf8'), 'main');
    // A closed legacy database (no -wal) is moved by a reader too.
    const dir2 = mkdtempSync(join(tmpdir(), 'ommo-dbfile-'));
    writeFileSync(join(dir2, LEGACY_DB_NAME), 'x');
    assert.equal(resolveDbFile(dir2, { writer: false }), join(dir2, DB_NAME));
    rmSync(dir2, { recursive: true, force: true });
  } finally { rmSync(dir, { recursive: true, force: true }); }
});

test('content migration renames the name, keys and host, and is idempotent', () => {
  const stats = { names: 0, keys: 0, urls: 0, site: 0 };
  const site = { name: 'Omnichannel Campaign Operations, a practice of Indegene', practiceName: 'Omnichannel Campaign Operations', titleSuffix: 'Indegene', baseUrl: 'https://oco.indegene.com' };
  const out = migrateValue(site, 'site', stats);
  assert.deepEqual(out, { name: 'Omnichannel Marketing & Media Operations, a practice of Indegene', brand: 'OMMO', practiceName: 'Omnichannel Marketing & Media Operations', titleSuffix: 'OMMO · Indegene', baseUrl: 'https://ommo.indegene.com' });
  const cr = migrateValue({ ocoStats: [], whyOco: [{ name: 'x', text: 'campaign operations' }] }, 'credentials', stats);
  assert.deepEqual(Object.keys(cr), ['ommoStats', 'whyOmmo']);
  assert.equal(cr.whyOmmo[0].text, 'campaign operations', 'lower-case descriptive copy is not the name');
  const again = { names: 0, keys: 0, urls: 0, site: 0 };
  assert.deepEqual(migrateValue(out, 'site', again), out);
  assert.deepEqual(again, { names: 0, keys: 0, urls: 0, site: 0 });
});

test('pre-rename backups are still recognized (verify, restore and retention pruning)', () => {
  assert.ok(BACKUP_RE.test('ommo-backup-20261014T023000Z'));
  assert.ok(BACKUP_RE.test('ommo-backup-20261014T023000Z-2'));
  assert.ok(BACKUP_RE.test(`${LEGACY_DB_NAME.replace('.db', '')}-backup-20261001T000000Z`));
  assert.ok(!BACKUP_RE.test('ommo-backup-latest'));
});

test('the practice entity is OMMO with the full name as alternateName, "&" left raw in JSON-LD', () => {
  const site = JSON.parse(readFileSync(join(ROOT, 'content', 'site.json'), 'utf8'));
  const ld = organizationLd(site);
  assert.equal(ld.department.name, 'OMMO');
  assert.equal(ld.department.alternateName, 'Omnichannel Marketing & Media Operations');
  assert.equal(site.baseUrl, 'https://ommo.indegene.com');
  const out = String(jsonLd(ld));
  assert.ok(out.includes('"alternateName":"Omnichannel Marketing & Media Operations"') && !out.includes('&amp;'), 'JSON-LD is JSON, not HTML: no entity');
});

// Guard: the old code name stays out of everything that reaches the site: content, templates, client
// assets, the build and the server. (src/lib/db-file.mjs holds the one deliberate legacy constant.)
test('no "oco" identifier or old visible name in content, templates, assets or asset names', () => {
  const hits = [];
  const ALLOW = new Set(['src/lib/db-file.mjs']);
  const walk = (d) => {
    for (const e of readdirSync(d, { withFileTypes: true })) {
      const p = join(d, e.name);
      const rel = relative(ROOT, p).replace(/\\/g, '/');
      if (/(?<![a-z])oco(?![a-z])/i.test(e.name)) hits.push(`file name ${rel}`);
      if (e.isDirectory()) { walk(p); continue; }
      if (ALLOW.has(rel) || !/\.(mjs|js|css|json|html|svg|txt|xml)$/.test(e.name) || statSync(p).size > 4e6) continue;
      const txt = readFileSync(p, 'utf8');
      const m = txt.match(OLD);
      if (m) hits.push(`${rel}: "${txt.slice(Math.max(0, m.index - 30), m.index + 30).replace(/\s+/g, ' ')}"`);
      if (txt.includes('Omnichannel Campaign Operations')) hits.push(`${rel}: old visible name`);
    }
  };
  for (const d of ['content', 'src']) walk(join(ROOT, d));
  assert.deepEqual(hits, []);
});
