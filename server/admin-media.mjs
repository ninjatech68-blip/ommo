// Admin: case study images and the extra featured-case lists.
//  - POST /admin/cases/<slug>/image (multipart): upload, change alt text or remove.
//    Files go to DATA_DIR/uploads/media/<random>.<ext> (outside the web root); the
//    build copies referenced images into dist/assets/uploads/ with hashed names.
//  - GET /admin/media/<id>: the stored image, for thumbnails (signed-in only).
//  - Featured cases screen extras: "also" tiles per offering and site.featuredCases (home, menu).
import { rmSync, mkdirSync, readFileSync, writeFileSync, existsSync } from 'node:fs';
import { join } from 'node:path';
import { randomBytes, createHash } from 'node:crypto';
import { stripMetadata } from './image-meta.mjs';
import { html, raw } from '../src/lib/html.mjs';
import { one } from './admin-http.mjs';
import { detectImage, MEDIA_TYPES, allowedList } from './file-types.mjs';
import { privateDir } from './db.mjs';
import { isVisible, statusOf, diffObjects, stampCaseDates } from './case-schema.mjs';

export const MEDIA_MAX_BYTES = 8 * 1024 * 1024;
export const ALT_MAX = 200;
// Error codes travel in the redirect URL; the text is looked up here (never reflected from the URL).
export const IMAGE_ERRORS = {
  alt: 'Add alt text that describes the image for people who cannot see it.',
  altlong: `Alt text must be ${ALT_MAX} characters or fewer.`,
  type: `Choose a PNG, JPEG or WebP image (${allowedList(MEDIA_TYPES)}, up to ${MEDIA_MAX_BYTES / 1048576} MB) whose contents match its extension.`,
  small: 'The image is too small. Use at least 320 x 180 pixels (1200 px wide works best).',
  nofile: 'Choose an image file to upload.',
};

export function mediaRoutes({ repo, backend, send, redirect, notFound }) {
  const dir = join(backend.uploadsDir, 'media');
  return async function route(req, res, { path, method, body, user, auth }) {
    const mm = /^\/admin\/media\/([a-f0-9]{24})$/.exec(path);
    if (mm) {
      const m = repo.media.get(mm[1]);
      const file = m && join(dir, m.file_name);
      if (!m || !existsSync(file)) return notFound(res, auth);
      send(res, 200, method === 'HEAD' ? undefined : readFileSync(file), { 'Content-Type': m.mime, 'X-Content-Type-Options': 'nosniff', 'Cache-Control': 'private, no-store' });
      return true;
    }
    const cm = /^\/admin\/cases\/([a-z0-9-]+)\/image$/.exec(path);
    if (!cm) return false;
    if (method !== 'POST') return notFound(res, auth);
    const doc = repo.content.get('case-studies');
    const list = doc?.draft || [];
    const idx = list.findIndex((k) => k.slug === cm[1]);
    if (idx === -1) return notFound(res, auth);
    const k = list[idx];
    const back = (flash, err) => redirect(res, `/admin/cases/${encodeURIComponent(k.slug)}?${err ? `imgerr=${encodeURIComponent(err)}` : `flash=${flash}`}#g-image`);
    const action = one(body.action);
    const alt = one(body.alt).replace(/\s+/g, ' ').trim();
    let next;
    if (action === 'remove') {
      if (!k.image) return back('image');
      next = { ...k }; delete next.image;
    } else {
      if (!alt) return back(null, 'alt');
      if (alt.length > ALT_MAX) return back(null, 'altlong');
      const file = (body.__files || []).find((f) => f.field === 'file');
      if (file) {
        const t = detectImage(file.path, file.filename);
        if (!t) return back(null, 'type');
        if (t.width < 320 || t.height < 180) return back(null, 'small');
        // Drop EXIF/IPTC/XMP and text chunks (location, device, author) before storing (SR-16).
        const clean = stripMetadata(readFileSync(file.path), t.ext);
        if (!clean) return back(null, 'type');
        privateDir(dir);
        const id = randomBytes(12).toString('hex');
        const fileName = `${id}.${t.ext}`;
        writeFileSync(join(dir, fileName), clean, { mode: 0o600 });
        rmSync(file.path, { force: true });
        repo.media.add({ id, fileName, originalName: file.filename, mime: t.mime, size: clean.length, sha256: createHash('sha256').update(clean).digest('hex'), width: t.width, height: t.height, createdBy: user.id });
        next = { ...k, image: { media: id, alt } };
      } else if (k.image) next = { ...k, image: { ...k.image, alt } };
      else return back(null, 'nofile');
    }
    const updated = list.slice(); updated[idx] = stampCaseDates(k, next);
    repo.tx(() => {
      repo.content.saveDraft('case-studies', updated, user.id);
      repo.audit.add({ userId: user.id, action: action === 'remove' ? 'case.image_remove' : 'case.image', entityType: 'case-studies', entityId: k.slug, diff: diffObjects({ image: k.image }, { image: next.image }) });
    });
    return back('image');
  };
}

// ---------------------------------------------------------------- featured extras
const figureOptions = (cases) => cases.filter(isVisible).flatMap((k) => (k.headline || []).map((m) => [`${k.slug}|${m.value}`, `${k.cardTitle || k.slug}: ${m.value} ${m.label}`]));

// Current "also" tiles per service, and the home / menu featured lists.
export function featuredExtras(docs) {
  const also = Object.fromEntries((docs.services || []).filter((s) => s.proof && Array.isArray(s.proof.also)).map((s) => [`svc-${s.slug}`, s.proof.also]));
  const fc = docs.site?.featuredCases || {};
  return { also, lists: Object.entries(fc).filter(([, v]) => Array.isArray(v)).map(([key, v]) => ({ key, label: key === 'home' ? 'Home page featured programs' : key === 'menu' ? 'Menu featured programs' : `Featured list "${key}"`, slugs: v })) };
}

export function alsoFieldset(id, also, cases, errors) {
  const opts = figureOptions(cases);
  const slots = Math.max(2, also.length);
  return html`<fieldset class="field field--group${errors[`${id}_also`] ? ' field--error' : ''}" id="f_${id}_also"><legend>Also see tiles <span class="muted">(case and figure)</span></legend>
  ${errors[`${id}_also`] ? html`<p class="field__error">${errors[`${id}_also`]}</p>` : ''}
  ${Array.from({ length: slots }, (_, i) => { const cur = also[i] ? `${also[i].slug}|${also[i].value}` : ''; return html`<div class="field"><label for="f_${id}_also_${i}">Tile ${i + 1}</label><select id="f_${id}_also_${i}" name="${id}_also_${i}"><option value="">None</option>${cur && !opts.some(([v]) => v === cur) ? html`<option value="${cur}" selected>${cur.replace('|', ': ')} (no longer available)</option>` : ''}${opts.map(([v, l]) => html`<option value="${v}"${v === cur ? raw(' selected') : ''}>${l}</option>`)}</select></div>`; })}
  </fieldset>`;
}

export function listsSection(lists, cases, errors) {
  if (!lists.length) return '';
  const visible = cases.filter(isVisible);
  return html`<section class="group" aria-labelledby="ft-lists"><h2 id="ft-lists">Home page and menu</h2><p class="help">Each list shows these programs in this order. Choose a different case for each position.</p>
  ${lists.map((l) => html`<fieldset class="field field--group${errors[`list_${l.key}`] ? ' field--error' : ''}" id="f_list_${l.key}"><legend>${l.label}</legend>${errors[`list_${l.key}`] ? html`<p class="field__error">${errors[`list_${l.key}`]}</p>` : ''}
    ${l.slugs.map((slug, i) => html`<div class="field"><label for="f_list_${l.key}_${i}">Position ${i + 1}</label><select id="f_list_${l.key}_${i}" name="list_${l.key}_${i}">${!visible.some((k) => k.slug === slug) ? html`<option value="${slug}" selected>${slug} (${statusOf(cases.find((k) => k.slug === slug)) || 'missing'})</option>` : ''}${visible.map((k) => html`<option value="${k.slug}"${k.slug === slug ? raw(' selected') : ''}>${k.cardTitle || k.slug}</option>`)}</select></div>`)}
  </fieldset>`)}</section>`;
}

// Parse the extras from the featured form into `services` (mutated clone) and a new site doc.
export function parseFeaturedExtras(body, { services, site, cases }) {
  const errors = {};
  const visible = new Map(cases.filter(isVisible).map((k) => [k.slug, k]));
  for (const s of services) {
    if (!s.proof || !Array.isArray(s.proof.also)) continue;
    const id = `svc-${s.slug}`;
    const slots = Math.max(2, s.proof.also.length);
    const next = [];
    for (let i = 0; i < slots; i++) {
      const v = one(body[`${id}_also_${i}`]);
      if (!(`${id}_also_${i}` in body)) { if (s.proof.also[i]) next.push(s.proof.also[i]); continue; }
      if (!v) continue;
      const [slug, ...rest] = v.split('|'); const value = rest.join('|');
      const k = visible.get(slug);
      if (!k || !(k.headline || []).some((m) => m.value === value)) { errors[`${id}_also`] = `Tile ${i + 1}: choose a published case and one of its figures.`; continue; }
      if (slug === s.proof.featured) { errors[`${id}_also`] = `Tile ${i + 1}: this case is already the featured program.`; continue; }
      const prev = s.proof.also.find((a) => a.slug === slug);
      next.push(prev && prev.value === value ? prev : { ...(prev?.slug === slug ? prev : {}), slug, value });
    }
    if (new Set(next.map((a) => a.slug)).size !== next.length) errors[`${id}_also`] = 'Choose a different case for each tile.';
    s.proof.also = next;
  }
  let siteNext = site;
  if (site?.featuredCases) {
    siteNext = structuredClone(site);
    for (const [key, list] of Object.entries(site.featuredCases)) {
      if (!Array.isArray(list)) continue;
      const picked = list.map((slug, i) => (`list_${key}_${i}` in body ? one(body[`list_${key}_${i}`]) : slug));
      if (picked.some((slug) => !visible.has(slug))) errors[`list_${key}`] = 'Choose a published case for every position.';
      else if (new Set(picked).size !== picked.length) errors[`list_${key}`] = 'Choose a different case for each position.';
      siteNext.featuredCases[key] = picked;
    }
  }
  return { services, site: siteNext, errors };
}
