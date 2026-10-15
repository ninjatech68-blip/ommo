// Container start-up (scripts/docker-entrypoint.sh): make sure the live site exists in the data volume.
//
//   first start      copy the site built into the image (/app/site-image) to DATA_DIR/site
//   image upgraded   rebuild DATA_DIR/site from the PUBLISHED content in the database with the new
//                    templates (src/build.mjs, which takes the live-site lock and swaps atomically);
//                    if that build fails, the previous site stays live and the error is logged
//   otherwise        nothing
// The image's build id (site-image.private/build-info.json) is recorded in DATA_DIR/.image-build.
// OMMO_REBUILD_ON_UPGRADE=0 skips the rebuild (then publish from the admin to refresh the site).
// Works outside Docker too: IMAGE_SITE, DATA_DIR and SITE_DIR are read from the environment.
import { cpSync, existsSync, readFileSync, writeFileSync, rmSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
import { join, dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { assertRuntime } from '../server/runtime-check.mjs';

assertRuntime();
const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const DATA = resolve(process.env.DATA_DIR || '/data');
const SITE = process.env.SITE_DIR ? resolve(ROOT, process.env.SITE_DIR) : join(DATA, 'site');
const IMAGE_SITE = resolve(process.env.IMAGE_SITE || join(ROOT, 'site-image'));
const MARK = join(DATA, '.image-build');
const log = (level, msg) => process.stdout.write(JSON.stringify({ ts: new Date().toISOString(), level, msg: `[init] ${msg}` }) + '\n');
const buildId = (dir) => { try { return JSON.parse(readFileSync(join(`${dir}.private`, 'build-info.json'), 'utf8')).buildId || null; } catch { return null; } };

const imageId = buildId(IMAGE_SITE);
if (!existsSync(join(IMAGE_SITE, 'index.html'))) {
  log('warn', `no image site at ${IMAGE_SITE}; nothing to seed`);
} else if (!existsSync(join(SITE, 'index.html'))) {
  rmSync(SITE, { recursive: true, force: true });
  cpSync(IMAGE_SITE, SITE, { recursive: true });
  if (existsSync(`${IMAGE_SITE}.private`)) cpSync(`${IMAGE_SITE}.private`, `${SITE}.private`, { recursive: true });
  writeFileSync(MARK, String(imageId || ''));
  log('info', `seeded ${SITE} from the image (build ${imageId})`);
} else {
  const recorded = existsSync(MARK) ? readFileSync(MARK, 'utf8').trim() : '';
  if (recorded === String(imageId || '')) {
    log('info', `site ${SITE} is current for image build ${imageId}`);
  } else if (process.env.OMMO_REBUILD_ON_UPGRADE === '0') {
    log('warn', `image changed (${recorded || 'unknown'} -> ${imageId}); rebuild skipped (OMMO_REBUILD_ON_UPGRADE=0). Publish from the admin to refresh the site.`);
  } else {
    const args = (process.env.PUBLISH_BUILD_ARGS || '--production').split(/\s+/).filter(Boolean);
    log('info', `image changed (${recorded || 'unknown'} -> ${imageId}); rebuilding ${SITE} from the published content (${args.join(' ') || 'review'})`);
    const t0 = Date.now();
    const r = spawnSync(process.execPath, ['src/build.mjs', ...args], { cwd: ROOT, encoding: 'utf8', env: { ...process.env, OMMO_OUT_DIR: SITE, OMMO_OUT: '', CONTENT_DIR: '' }, maxBuffer: 1 << 24 });
    if (r.status === 0) { writeFileSync(MARK, String(imageId || '')); log('info', `rebuilt the live site in ${Date.now() - t0} ms`); }
    else log('error', `rebuild failed (exit ${r.status}); the previous site stays live. Output tail: ${String((r.stderr || '') + (r.stdout || '')).slice(-1500)}`);
  }
}
