// Publish pipeline: export the draft content from the database to a temp
// folder, build the site from it in a child process (src/build.mjs with
// CONTENT_DIR and OMMO_OUT_DIR), and only on success swap the new build into the
// live folder. Every publish is kept as a release (site + content) so the last
// five can be restored with one click. Preview builds go to a separate folder
// that only signed-in admins can see.
import { spawn } from 'node:child_process';
import { mkdirSync, rmSync, writeFileSync, readFileSync, existsSync, cpSync, renameSync, readdirSync, openSync, writeSync, closeSync, unlinkSync } from 'node:fs';
import { hostname } from 'node:os';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { publicCases, isVisible, validateCase, findCaseRefs, figureRefProblems, placeName, placeNames } from './case-schema.mjs';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
export const KEEP_RELEASES = 5;

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
// Windows can briefly lock files that a running server has open: retry renames/deletes.
async function retry(fn, tries = 12) {
  for (let i = 0; ; i++) {
    try { return fn(); } catch (e) {
      if (i >= tries || !['EPERM', 'EBUSY', 'EACCES', 'ENOTEMPTY'].includes(e.code)) throw e;
      await sleep(150 * (i + 1));
    }
  }
}

// ---------------------------------------------------------------- live-site lock (engineering audit P1-3)
// One writer to the live site at a time, across processes: an admin publish or rollback and a
// hand-run `node src/build.mjs` into the live dist/ all take DATA_DIR/publish.lock first.
// The file holds { pid, host, what, at }. A lock is stale (and taken over) when its process is
// gone on this host, or when it is older than staleMs (a build times out after 5 minutes).
export const LOCK_FILE = 'publish.lock';
export const LOCK_STALE_MS = 15 * 60 * 1000;
export function processAlive(pid) {
  if (!Number.isInteger(pid) || pid <= 0) return false;
  try { process.kill(pid, 0); return true; } catch (e) { return e.code === 'EPERM'; }
}
export function readLock(dataDir) {
  try { return JSON.parse(readFileSync(join(dataDir, LOCK_FILE), 'utf8')); } catch { return null; }
}
export function lockIsStale(holder, { now = Date.now(), staleMs = LOCK_STALE_MS, host = hostname() } = {}) {
  if (!holder || typeof holder !== 'object') return true;
  if (!(now - Number(holder.at) < staleMs)) return true;
  return holder.host === host && !processAlive(Number(holder.pid));
}
// Returns { ok: true, release } or { ok: false, holder }.
export function acquireLock(dataDir, { what = 'publish', pid = process.pid, now = Date.now, staleMs = LOCK_STALE_MS } = {}) {
  mkdirSync(dataDir, { recursive: true });
  const file = join(dataDir, LOCK_FILE);
  const mine = { pid, host: hostname(), what, at: now() };
  for (let attempt = 0; attempt < 2; attempt++) {
    try {
      const fd = openSync(file, 'wx', 0o600);
      try { writeSync(fd, JSON.stringify(mine)); } finally { closeSync(fd); }
      let released = false;
      return { ok: true, holder: mine, release: () => {
        if (released) return; released = true;
        const cur = readLock(dataDir);
        if (cur && cur.pid === mine.pid && cur.at === mine.at) { try { unlinkSync(file); } catch { /* already gone */ } }
      } };
    } catch (e) {
      if (e.code !== 'EEXIST') throw e;
      const holder = readLock(dataDir);
      if (attempt === 0 && lockIsStale(holder, { now: now(), staleMs })) { try { unlinkSync(file); } catch { /* raced: retry once */ } continue; }
      return { ok: false, holder };
    }
  }
  return { ok: false, holder: readLock(dataDir) };
}
export const describeLock = (h) => (h ? `${h.what || 'build'} by pid ${h.pid}${h.host ? ` on ${h.host}` : ''} since ${new Date(Number(h.at)).toISOString()}` : 'unknown holder');

// Draft (or published) docs as { key: value }.
export const docsOf = (repo, which = 'draft') => Object.fromEntries(repo.content.all().map((d) => [d.key, d[which]]));

// Write docs as the content/*.json files the build reads. Hidden cases are dropped.
export function exportDocs(docs, dir) {
  rmSync(dir, { recursive: true, force: true });
  mkdirSync(dir, { recursive: true });
  for (const [key, value] of Object.entries(docs)) {
    if (!/^[a-z0-9-]+$/.test(key)) throw new Error(`bad content key ${key}`);
    const out = key === 'case-studies' ? publicCases(value) : value;
    writeFileSync(join(dir, `${key}.json`), JSON.stringify(out, null, 2) + '\n');
  }
}

// Problems that block a publish: invalid cases, hidden cases still referenced, figure references.
export function checkDocs(docs) {
  const issues = [];
  const cases = docs['case-studies'] || [];
  const services = docs.services || [];
  for (const k of cases.filter(isVisible)) {
    const { errors } = validateCase(k, { cases: cases.filter((x) => x !== k), services, originalSlug: k.slug });
    for (const msg of Object.values(errors)) issues.push({ message: `Case "${k.cardTitle || k.slug}": ${msg}`, href: `/admin/cases/${encodeURIComponent(k.slug)}` });
  }
  for (const k of cases.filter((x) => !isVisible(x))) {
    const refs = findCaseRefs(docs, k.slug);
    const places = placeNames(docs, refs);
    if (refs.length) issues.push({ message: `Case "${k.cardTitle || k.slug}" is hidden but still shown on: ${places.slice(0, 3).join('; ')}${places.length > 3 ? ` and ${places.length - 3} more` : ''}. Choose another case there, or publish it again.`, href: '/admin/featured' });
  }
  const title = (slug) => { const k = cases.find((x) => x.slug === slug); return k?.cardTitle || slug; };
  for (const p of figureRefProblems(docs)) issues.push({ message: `${p.place || placeName(docs, p.where)} shows the figure "${p.value}" from the case "${title(p.slug)}", but that case no longer has this figure. Choose its figures again on the Featured cases page.`, href: '/admin/featured' });
  return issues;
}

// Run src/build.mjs in a child process. Resolves { ok, code, output }.
export function runBuild({ contentDir, outDir, mediaDir, args = [], timeoutMs = 5 * 60 * 1000, buildScript = join(ROOT, 'src', 'build.mjs') }) {
  return new Promise((resolve) => {
    // MEDIA_DIR: uploaded case images (DATA_DIR/uploads/media), copied into the build with hashed names.
    const env = { ...process.env, CONTENT_DIR: contentDir, OMMO_OUT_DIR: outDir, ...(mediaDir ? { MEDIA_DIR: mediaDir } : {}) };
    delete env.OMMO_OUT;
    const child = spawn(process.execPath, [buildScript, ...args], { cwd: ROOT, env, windowsHide: true });
    let output = '';
    const add = (d) => { output += d; if (output.length > 200000) output = output.slice(-200000); };
    child.stdout.on('data', add); child.stderr.on('data', add);
    const timer = setTimeout(() => { add('\nBuild timed out.'); child.kill(); }, timeoutMs);
    child.on('error', (e) => { clearTimeout(timer); resolve({ ok: false, code: -1, output: output + String(e) }); });
    child.on('close', (code) => { clearTimeout(timer); resolve({ ok: code === 0, code, output }); });
  });
}

// Replace `live` with a copy of `from` (copy aside, then two renames).
async function swapIn(from, live) {
  const stamp = `${process.pid}-${Date.now()}`;
  const incoming = `${live}.admin-in-${stamp}`;
  const old = `${live}.admin-old-${stamp}`;
  rmSync(incoming, { recursive: true, force: true });
  if (existsSync(from)) cpSync(from, incoming, { recursive: true });
  else mkdirSync(incoming, { recursive: true });
  const had = existsSync(live);
  if (had) await retry(() => renameSync(live, old));
  try { await retry(() => renameSync(incoming, live)); } catch (e) {
    if (had && !existsSync(live)) renameSync(old, live);
    rmSync(incoming, { recursive: true, force: true });
    throw e;
  }
  if (had) await retry(() => rmSync(old, { recursive: true, force: true })).catch(() => {});
}

export function createPublisher({ repo, dataDir, liveDir, livePrivateDir, buildArgs = [], buildScript, log = console }) {
  const releasesDir = join(dataDir, 'releases');
  const workDir = join(dataDir, 'work');
  const previewDir = join(dataDir, 'preview');
  const mediaDir = join(dataDir, 'uploads', 'media');
  let busy = null;   // one build at a time
  // Progress of the running (or last) build, for the Publish page's progress region (audit 06 P1-8).
  const STEPS = {
    publish: [['check', 'Check the drafts'], ['export', 'Export the drafts'], ['build', 'Build the site'], ['swap', 'Put the new build live']],
    'preview build': [['export', 'Export the drafts'], ['build', 'Build the preview']],
    rollback: [['swap', 'Restore the release']],
  };
  let progress = null;
  const step = (id) => {
    if (!progress) return;
    const t = Date.now();
    for (const x of progress.steps) if (x.state === 'active') { x.state = 'done'; x.ms = t - x.startedAt; }
    const x = progress.steps.find((y) => y.id === id);
    if (x) { x.state = 'active'; x.startedAt = t; }
  };
  const finish = (ok) => {
    if (!progress) return;
    const t = Date.now();
    for (const x of progress.steps) if (x.state === 'active') { x.state = ok ? 'done' : 'failed'; x.ms = t - x.startedAt; }
    progress.finishedAt = t; progress.ok = !!ok;
  };
  // In-process: one build at a time. Publish and rollback change the live site, so they also
  // take the cross-process file lock (a hand-run build into dist/ honours the same file).
  const lock = async (what, fn, { live = false } = {}) => {
    if (busy) return { ok: false, error: `A ${busy} is already running. Try again in a few seconds.` };
    const fileLock = live ? acquireLock(dataDir, { what }) : null;
    if (fileLock && !fileLock.ok) return { ok: false, error: `Another build of the live site is running (${describeLock(fileLock.holder)}). Try again when it has finished.` };
    busy = what;
    progress = { what, startedAt: Date.now(), finishedAt: null, ok: null, steps: (STEPS[what] || []).map(([id, label]) => ({ id, label, state: 'pending', startedAt: null, ms: null })) };
    let ok = false;
    try { const r = await fn(); ok = !!r?.ok; return r; } finally { finish(ok); busy = null; fileLock?.release(); }
  };

  const releasePath = (name) => join(releasesDir, name);
  const saveReleaseDocs = (dir, docs) => { mkdirSync(dir, { recursive: true }); writeFileSync(join(dir, 'docs.json'), JSON.stringify(docs)); };

  // Keep the release folders of the most recent KEEP_RELEASES history rows; delete older ones.
  function prune() {
    const rows = repo.publishes.list(500).filter((r) => r.snapshot_dir);
    const keep = new Set();
    for (const r of rows) { if (keep.size >= KEEP_RELEASES && !keep.has(r.snapshot_dir)) continue; keep.add(r.snapshot_dir); }
    for (const r of rows) if (!keep.has(r.snapshot_dir)) repo.publishes.update(r.id, { snapshot_dir: null });
    if (existsSync(releasesDir)) for (const name of readdirSync(releasesDir)) if (!keep.has(name)) rmSync(releasePath(name), { recursive: true, force: true });
  }

  // Before the first admin publish, keep what is live now as a baseline release.
  function ensureBaseline(userId) {
    if (repo.publishes.lastLive() || !existsSync(liveDir)) return;
    const name = `baseline-${Date.now()}`;
    const dir = releasePath(name);
    cpSync(liveDir, join(dir, 'site'), { recursive: true });
    if (livePrivateDir && existsSync(livePrivateDir)) cpSync(livePrivateDir, join(dir, 'site.private'), { recursive: true });
    saveReleaseDocs(dir, docsOf(repo, 'published'));
    repo.publishes.add({ userId, note: 'Site as it was before the first admin publish', snapshotDir: name, status: 'superseded', kind: 'baseline' });
  }

  async function publish({ userId, note = '' }) {
    return lock('publish', async () => {
      step('check');
      const docs = docsOf(repo, 'draft');
      const issues = checkDocs(docs);
      if (issues.length) return { ok: false, error: 'Fix these problems before publishing.', issues };
      ensureBaseline(userId);
      const id = repo.publishes.add({ userId, note: String(note).slice(0, 300), status: 'building' });
      const name = `r${String(id).padStart(5, '0')}`;
      const dir = releasePath(name);
      const contentDir = join(workDir, `publish-${id}`);
      rmSync(dir, { recursive: true, force: true });
      step('export');
      exportDocs(docs, contentDir);
      const t0 = Date.now();
      step('build');
      const result = await runBuild({ contentDir, outDir: join(dir, 'site'), mediaDir, args: buildArgs, buildScript });
      rmSync(contentDir, { recursive: true, force: true });
      if (!result.ok) {
        rmSync(dir, { recursive: true, force: true });
        repo.publishes.update(id, { status: 'failed', error: result.output.slice(-20000) });
        repo.audit.add({ userId, action: 'publish.failed', entityType: 'publish', entityId: id, diff: { code: result.code } });
        log.error?.(`[admin] publish ${id} failed (build exit ${result.code})`);
        return { ok: false, id, error: 'The build failed, so nothing went live.', output: result.output };
      }
      saveReleaseDocs(dir, docs);
      step('swap');
      try { await swapIn(join(dir, 'site'), liveDir); if (livePrivateDir) await swapIn(join(dir, 'site.private'), livePrivateDir); } catch (e) {
        repo.publishes.update(id, { status: 'failed', error: `Could not swap the new build into place: ${e.code || e.message}` });
        return { ok: false, id, error: 'The build passed but could not be moved into place. The live site is unchanged.' };
      }
      const changed = repo.content.pending().map((p) => p.key);
      repo.tx(() => {
        for (const [key, value] of Object.entries(docs)) repo.content.setPublished(key, value, userId, false);
        repo.publishes.markSuperseded();
        repo.publishes.update(id, { status: 'live', snapshot_dir: name });
      });
      repo.audit.add({ userId, action: 'publish', entityType: 'publish', entityId: id, diff: { changed, ms: Date.now() - t0, note: note || undefined } });
      prune();
      return { ok: true, id, changed, ms: Date.now() - t0 };
    }, { live: true });
  }

  // Restore a kept release: its site goes live and the published docs become its content.
  // Drafts with no pending edits follow; drafts with pending edits are kept.
  async function rollback({ userId, id }) {
    return lock('rollback', async () => {
      const target = repo.publishes.get(Number(id));
      if (!target || !target.snapshot_dir) return { ok: false, error: 'That release is no longer kept.' };
      const dir = releasePath(target.snapshot_dir);
      if (!existsSync(join(dir, 'site')) || !existsSync(join(dir, 'docs.json'))) return { ok: false, error: 'That release folder is missing.' };
      const docs = JSON.parse(readFileSync(join(dir, 'docs.json'), 'utf8'));
      step('swap');
      try { await swapIn(join(dir, 'site'), liveDir); if (livePrivateDir) await swapIn(join(dir, 'site.private'), livePrivateDir); } catch (e) {
        return { ok: false, error: `Could not restore the release (${e.code || e.message}). The live site is unchanged.` };
      }
      const pendingKeys = new Set(repo.content.pending().map((p) => p.key));
      // Case studies created after that release are kept, hidden, so a rollback never deletes work.
      if (Array.isArray(docs['case-studies'])) {
        const inRelease = new Set(docs['case-studies'].map((k) => k.slug));
        const current = repo.content.get('case-studies');
        const extra = new Map();
        for (const k of [...(current?.published || []), ...(current?.draft || [])]) if (!inRelease.has(k.slug) && !extra.has(k.slug)) extra.set(k.slug, { ...k, adminStatus: k.adminStatus === 'archived' ? 'archived' : 'unpublished' });
        docs['case-studies'] = [...docs['case-studies'], ...extra.values()];
      }
      let newId;
      repo.tx(() => {
        for (const [key, value] of Object.entries(docs)) if (repo.content.get(key)) repo.content.setPublished(key, value, userId, !pendingKeys.has(key));
        repo.publishes.markSuperseded();
        newId = repo.publishes.add({ userId, note: `Rolled back to #${target.id}${target.note ? ` (${target.note})` : ''}`, snapshotDir: target.snapshot_dir, status: 'live', kind: 'rollback' });
      });
      repo.audit.add({ userId, action: 'publish.rollback', entityType: 'publish', entityId: newId, diff: { restored: target.id, keptDrafts: [...pendingKeys] } });
      prune();
      return { ok: true, id: newId, restored: target.id, keptDrafts: [...pendingKeys] };
    }, { live: true });
  }

  // Build the current drafts into the preview folder (review mode: verify flags visible).
  async function preview({ userId }) {
    return lock('preview build', async () => {
      const docs = docsOf(repo, 'draft');
      const contentDir = join(workDir, 'preview-content');
      step('export');
      exportDocs(docs, contentDir);
      const t0 = Date.now();
      step('build');
      const result = await runBuild({ contentDir, outDir: join(previewDir, 'site'), mediaDir, args: [], buildScript });
      rmSync(contentDir, { recursive: true, force: true });
      const meta = { at: Date.now(), userId, ok: result.ok, ms: Date.now() - t0, error: result.ok ? null : result.output.slice(-20000) };
      repo.settings.set('preview', JSON.stringify(meta));
      repo.audit.add({ userId, action: result.ok ? 'preview.build' : 'preview.failed', entityType: 'preview', entityId: null });
      return { ok: result.ok, output: result.output, ms: meta.ms };
    });
  }
  const previewMeta = () => { try { return JSON.parse(repo.settings.get('preview') || 'null'); } catch { return null; } };

  // A copy of the progress, with the elapsed time; null before the first build of this process.
  const progressNow = () => (progress ? { ...progress, steps: progress.steps.map((x) => ({ ...x })), running: !progress.finishedAt, elapsedMs: (progress.finishedAt || Date.now()) - progress.startedAt } : null);
  return { publish, rollback, preview, previewMeta, previewSite: join(previewDir, 'site'), releasesDir, isBusy: () => busy, prune, progress: progressNow };
}
