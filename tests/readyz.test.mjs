// /readyz with an absolute SITE_DIR (re-audit 07 P1-1): createObservability must resolve SITE_DIR the
// way server.mjs does. join(ROOT, '/abs/site') pointed inside the repo, so /readyz said "site missing"
// and the build id was null while the site itself served 200.
//   node --test tests/readyz.test.mjs
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, mkdirSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, isAbsolute, relative, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { createServer } from 'node:http';
import { createObservability } from '../server/log.mjs';
import { openDb } from '../server/db.mjs';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const sink = () => ({ write: () => true });

async function readyz(siteDirEnv, dataDir) {
  const saved = process.env.SITE_DIR;
  process.env.SITE_DIR = siteDirEnv;
  const repo = openDb({ dataDir });
  try {
    // dist and privateDir are left to their defaults, so they come from SITE_DIR.
    const obs = createObservability({ dataDir, getDb: () => repo.db, stream: sink(), errStream: sink(), minFreeMb: 1 });
    const server = createServer(obs.wrap((req, res) => res.end('x')));
    await new Promise((r) => server.listen(0, '127.0.0.1', r));
    try {
      const r = await fetch(`http://127.0.0.1:${server.address().port}/readyz`);
      return { status: r.status, body: await r.json() };
    } finally { await new Promise((r) => server.close(r)); }
  } finally {
    repo.close();
    if (saved === undefined) delete process.env.SITE_DIR; else process.env.SITE_DIR = saved;
  }
}

test('/readyz: an absolute SITE_DIR is used as given (site ok, build id read)', async () => {
  const dir = mkdtempSync(join(tmpdir(), 'ommo-readyz-'));
  try {
    const site = join(dir, 'site');
    mkdirSync(site, { recursive: true }); mkdirSync(`${site}.private`, { recursive: true });
    writeFileSync(join(site, 'index.html'), '<!doctype html>');
    writeFileSync(join(`${site}.private`, 'build-info.json'), JSON.stringify({ buildId: 'feedc0de12345678', mode: 'production' }));
    assert.ok(isAbsolute(site));
    const abs = await readyz(site, dir);
    assert.equal(abs.status, 200, JSON.stringify(abs.body));
    assert.equal(abs.body.checks.site, 'ok');
    assert.equal(abs.body.build, 'feedc0de12345678');
    // The relative form (Docker/systemd examples use ../data/site) still works and points at the same folder.
    const rel = await readyz(relative(ROOT, site), dir);
    assert.equal(rel.status, 200, JSON.stringify(rel.body));
    assert.equal(rel.body.build, 'feedc0de12345678');
    // And a missing index.html is still reported.
    rmSync(join(site, 'index.html'));
    const gone = await readyz(site, dir);
    assert.equal(gone.status, 503);
    assert.notEqual(gone.body.checks.site, 'ok');
  } finally { rmSync(dir, { recursive: true, force: true }); }
});
