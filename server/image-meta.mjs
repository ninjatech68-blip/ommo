// Metadata stripping for uploaded case images (audit 03 #19, SR-16): camera EXIF
// (GPS position, device serial, timestamps), IPTC/Photoshop captions, XMP and
// text chunks are removed before the file is stored, so they never reach the
// public site. Pixels are not re-encoded: only metadata segments are dropped.
//   JPEG: APP1 (EXIF, XMP), APP13 (IPTC/Photoshop), APP3-APP12 and APP15, COM.
//         Kept: APP0 (JFIF), APP2 (ICC colour profile), APP14 (Adobe colour transform).
//   PNG:  tEXt, zTXt, iTXt, eXIf, tIME dropped; everything else kept (CRCs untouched).
//   WebP: EXIF and XMP chunks dropped, VP8X flags and the RIFF size updated.
// Each function returns a new Buffer, or null when the file is not well-formed
// (the upload is then refused, like a magic-byte mismatch).

export function stripJpeg(buf) {
  if (!(buf.length > 4 && buf[0] === 0xff && buf[1] === 0xd8)) return null;
  const out = [buf.subarray(0, 2)];
  let i = 2;
  while (i < buf.length) {
    if (buf[i] !== 0xff) return null;
    let marker = buf[i + 1];
    while (marker === 0xff && i + 2 < buf.length) { i++; marker = buf[i + 1]; }   // fill bytes
    if (marker === 0xda) { out.push(buf.subarray(i)); return Buffer.concat(out); }   // start of scan: the rest is image data
    if (marker === 0xd9) { out.push(buf.subarray(i, i + 2)); return Buffer.concat(out); }
    if ((marker >= 0xd0 && marker <= 0xd7) || marker === 0x01) { out.push(buf.subarray(i, i + 2)); i += 2; continue; }
    if (i + 4 > buf.length) return null;
    const len = buf.readUInt16BE(i + 2);
    if (len < 2 || i + 2 + len > buf.length) return null;
    const drop = marker === 0xe1 || marker === 0xed || marker === 0xfe || (marker >= 0xe3 && marker <= 0xec) || marker === 0xef;
    if (!drop) out.push(buf.subarray(i, i + 2 + len));
    i += 2 + len;
  }
  return null;
}

const PNG_SIG = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
const PNG_DROP = new Set(['tEXt', 'zTXt', 'iTXt', 'eXIf', 'tIME']);
export function stripPng(buf) {
  if (buf.length < 8 || !buf.subarray(0, 8).equals(PNG_SIG)) return null;
  const out = [PNG_SIG];
  let i = 8;
  while (i + 12 <= buf.length) {
    const len = buf.readUInt32BE(i);
    const type = buf.subarray(i + 4, i + 8).toString('latin1');
    const end = i + 12 + len;
    if (end > buf.length) return null;
    if (!PNG_DROP.has(type)) out.push(buf.subarray(i, end));
    i = end;
    if (type === 'IEND') return Buffer.concat(out);
  }
  return null;
}

export function stripWebp(buf) {
  if (buf.length < 12 || buf.subarray(0, 4).toString('latin1') !== 'RIFF' || buf.subarray(8, 12).toString('latin1') !== 'WEBP') return null;
  const chunks = [];
  let i = 12;
  while (i + 8 <= buf.length) {
    const type = buf.subarray(i, i + 4).toString('latin1');
    const len = buf.readUInt32LE(i + 4);
    const end = i + 8 + len + (len & 1);
    if (i + 8 + len > buf.length) return null;
    if (type !== 'EXIF' && type !== 'XMP ') chunks.push(Buffer.from(buf.subarray(i, Math.min(end, buf.length))));
    i = end;
  }
  for (const c of chunks) if (c.subarray(0, 4).toString('latin1') === 'VP8X' && c.length >= 9) c[8] &= ~(0x08 | 0x04);   // clear EXIF and XMP flags
  const body = Buffer.concat(chunks);
  const head = Buffer.alloc(12); head.write('RIFF', 0, 'latin1'); head.writeUInt32LE(body.length + 4, 4); head.write('WEBP', 8, 'latin1');
  return Buffer.concat([head, body]);
}

export function stripMetadata(buf, ext) {
  if (ext === 'jpg' || ext === 'jpeg') return stripJpeg(buf);
  if (ext === 'png') return stripPng(buf);
  if (ext === 'webp') return stripWebp(buf);
  return null;
}
