// Where the admin database lives: DATA_DIR/ommo.db.
//
// The practice was renamed (OMMO, Omnichannel Marketing & Media Operations). Installs from before the
// rename keep their database as DATA_DIR/<LEGACY_NAME>.db. resolveDbFile() moves it (and its -wal/-shm
// companions) to ommo.db the first time it is opened, so the server, the build and the CLI tools all
// find the same file. It is idempotent: once ommo.db exists, nothing is renamed again.
//
// LEGACY_NAME is the one place the pre-rename code name is kept on purpose: it names files that
// already exist on disk (the database, older backups) and key-derivation labels that existing data
// was sealed with (server/mfa.mjs). Changing it would orphan that data.
import { existsSync, renameSync, statSync } from 'node:fs';
import { join } from 'node:path';

export const LEGACY_NAME = 'oco';
export const DB_NAME = 'ommo.db';
export const LEGACY_DB_NAME = `${LEGACY_NAME}.db`;
const COMPANIONS = ['', '-wal', '-shm'];

// Path of the database in dataDir, after moving a pre-rename database into place.
//   writer: true   the server and CLI (they own the database): always migrate the file name.
//   writer: false  read-only readers (the build): if the legacy database looks open (a non-empty
//                  -wal file, so a server may still be running on it), leave it where it is and read it
//                  under its old name; the server moves it on its next start.
// Returns the path to open. If the rename fails (on Windows, a file another process holds open cannot
// be renamed), the legacy path is returned so the caller still reads the right data.
export function resolveDbFile(dataDir, { writer = true, log = null } = {}) {
  const current = join(dataDir, DB_NAME);
  const legacy = join(dataDir, LEGACY_DB_NAME);
  if (existsSync(current) || !existsSync(legacy)) return current;
  if (!writer) {
    let hot = false;
    try { hot = statSync(`${legacy}-wal`).size > 0; } catch { /* no -wal: closed cleanly */ }
    if (hot) return legacy;
  }
  const moved = [];
  try {
    // Companions first, the main file last: a crash in between leaves the main file under its old
    // name, so the next start finds it and finishes the job.
    for (const suffix of ['-wal', '-shm', '']) {
      if (existsSync(legacy + suffix) && !existsSync(current + suffix)) { renameSync(legacy + suffix, current + suffix); moved.push(suffix); }
    }
  } catch (e) {
    for (const suffix of moved) { try { renameSync(current + suffix, legacy + suffix); } catch { /* best effort */ } }
    log?.(`[db] could not rename ${legacy} to ${current} (${e.code || e.message}); using the old name for now.`);
    return legacy;
  }
  log?.(`[db] renamed ${COMPANIONS.filter((s) => moved.includes(s)).map((s) => LEGACY_DB_NAME + s).join(', ')} to ${DB_NAME} in ${dataDir}`);
  return current;
}
