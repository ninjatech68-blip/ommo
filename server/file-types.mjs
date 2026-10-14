// Upload type detection: the extension must be on the allow-list AND the bytes
// must match it. The MIME type is set here, never taken from the client.
import { openSync, readSync, closeSync, readFileSync, statSync } from 'node:fs';
import { extname } from 'node:path';
import { imageSize } from '../src/lib/image-size.mjs';

export const TYPES = {
  pdf: { mime: 'application/pdf', label: 'PDF' },
  pptx: { mime: 'application/vnd.openxmlformats-officedocument.presentationml.presentation', label: 'PowerPoint' },
  docx: { mime: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document', label: 'Word' },
  xlsx: { mime: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet', label: 'Excel' },
  mp4: { mime: 'video/mp4', label: 'MP4 video' },
  png: { mime: 'image/png', label: 'PNG image' },
  jpg: { mime: 'image/jpeg', label: 'JPEG image' },
  webp: { mime: 'image/webp', label: 'WebP image' },
  zip: { mime: 'application/zip', label: 'ZIP archive' },
};
export const PARTNER_TYPES = ['pdf', 'pptx', 'docx', 'xlsx', 'mp4', 'png', 'jpg', 'zip'];
export const MEDIA_TYPES = ['png', 'jpg', 'webp'];

const head = (path, n = 64) => {
  const fd = openSync(path, 'r');
  try { const b = Buffer.alloc(n); const got = readSync(fd, b, 0, n, 0); return b.subarray(0, got); } finally { closeSync(fd); }
};
// Office files are ZIP containers; the part folder names tell them apart.
const zipHas = (path, needle) => {
  if (statSync(path).size > 60 * 1024 * 1024) return false;
  return readFileSync(path).includes(Buffer.from(needle, 'latin1'));
};

// Returns { ext, mime, label } or null when the file is not an allowed type.
export function detectType(path, originalName, allowed = PARTNER_TYPES) {
  let ext = extname(String(originalName || '')).slice(1).toLowerCase();
  if (ext === 'jpeg') ext = 'jpg';
  if (!allowed.includes(ext) || !TYPES[ext]) return null;
  const b = head(path, 64);
  const zip = b.length >= 4 && b[0] === 0x50 && b[1] === 0x4b && (b[2] === 3 || b[2] === 5) && (b[3] === 4 || b[3] === 6);
  let ok = false;
  switch (ext) {
    case 'pdf': ok = b.subarray(0, 5).toString('latin1') === '%PDF-'; break;
    case 'png': ok = b.length >= 8 && b.readUInt32BE(0) === 0x89504e47 && b.readUInt32BE(4) === 0x0d0a1a0a; break;
    case 'jpg': ok = b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff; break;
    case 'webp': ok = b.subarray(0, 4).toString('latin1') === 'RIFF' && b.subarray(8, 12).toString('latin1') === 'WEBP'; break;
    case 'mp4': ok = b.subarray(4, 8).toString('latin1') === 'ftyp'; break;
    case 'zip': ok = zip; break;
    case 'docx': ok = zip && zipHas(path, 'word/'); break;
    case 'pptx': ok = zip && zipHas(path, 'ppt/'); break;
    case 'xlsx': ok = zip && zipHas(path, 'xl/'); break;
    default: ok = false;
  }
  return ok ? { ext, ...TYPES[ext] } : null;
}

// Images: type plus pixel size (read from the first 256 KB).
export function detectImage(path, originalName) {
  const t = detectType(path, originalName, MEDIA_TYPES);
  if (!t) return null;
  const size = imageSize(head(path, 256 * 1024));
  return size && size.width > 0 && size.height > 0 ? { ...t, width: size.width, height: size.height } : null;
}

export const allowedList = (exts) => exts.map((e) => `.${e}`).join(', ');
