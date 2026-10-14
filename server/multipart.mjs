// multipart/form-data parser (node built-ins only). Streams file parts to a
// temporary file while hashing them, so a 50 MB upload is never held in memory.
//
//   const { fields, files } = await parseMultipart(req, { tmpDir, maxFileBytes: 50 * 1024 * 1024 });
//   files[i] = { field, filename, clientType, path, size, sha256 }
//
// Limits: total body, per-file size, number of files, number of fields, field
// size and header size. Any limit breach rejects with err.status = 413, a
// malformed body with 400; temporary files are removed on every failure.
// The client's filename and Content-Type are returned for information only:
// callers must detect the real type from the bytes (server/file-types.mjs).
import { openSync, writeSync, closeSync, rmSync, mkdirSync } from 'node:fs';
import { join, basename } from 'node:path';
import { randomBytes, createHash } from 'node:crypto';

const fail = (status, message) => Object.assign(new Error(message), { status });

export function boundaryOf(contentType) {
  const ct = String(contentType || '');
  if (!/^multipart\/form-data\s*;/i.test(ct)) return null;
  const m = /;\s*boundary=(?:"([^"]{1,70})"|([^\s;"]{1,70}))/i.exec(ct);
  return m ? (m[1] || m[2]) : null;
}

// Last path segment, no control characters, at most 200 characters.
export const cleanFilename = (name) => basename(String(name || '').replace(/\\/g, '/')).replace(/[\x00-\x1f\x7f"]/g, '').trim().slice(-200);

function parseHeaders(text) {
  const out = {};
  for (const line of text.split('\r\n')) {
    const i = line.indexOf(':');
    if (i > 0) out[line.slice(0, i).trim().toLowerCase()] = line.slice(i + 1).trim();
  }
  const cd = out['content-disposition'] || '';
  if (!/^form-data\b/i.test(cd)) return null;
  const param = (key) => { const m = new RegExp(`;\\s*${key}="((?:[^"\\\\]|\\\\.)*)"`, 'i').exec(cd) || new RegExp(`;\\s*${key}=([^;\\s]+)`, 'i').exec(cd); return m ? m[1].replace(/\\(.)/g, '$1') : null; };
  return { name: param('name'), filename: param('filename'), type: out['content-type'] || '' };
}

export async function parseMultipart(req, {
  tmpDir, maxFileBytes = 50 * 1024 * 1024, maxFiles = 1, maxFields = 50, maxFieldBytes = 64 * 1024, maxHeaderBytes = 8 * 1024,
  maxTotalBytes = maxFileBytes + 1024 * 1024, fileFields = null,
} = {}) {
  const boundary = boundaryOf(req.headers['content-type']);
  if (!boundary) throw fail(400, 'not multipart/form-data');
  if (Number(req.headers['content-length'] || 0) > maxTotalBytes) { req.resume(); throw fail(413, 'too large'); }
  mkdirSync(tmpDir, { recursive: true, mode: 0o700 });

  const delim = Buffer.from(`\r\n--${boundary}`);
  const fields = Object.create(null);
  const files = [];
  let fieldCount = 0;
  let state = 'preamble';
  let buf = Buffer.from('\r\n');   // so the first boundary matches "\r\n--boundary" too
  let total = 0;
  let part = null;   // { name, filename, clientType, chunks, size, fd, path, hash }

  const cleanup = () => { if (part?.fd != null) { try { closeSync(part.fd); } catch { /* closed */ } } for (const f of [...files, part].filter((x) => x?.path)) rmSync(f.path, { force: true }); };

  const startPart = (h) => {
    if (!h || !h.name) throw fail(400, 'part without a name');
    if (h.name === '__proto__' || h.name === 'constructor' || h.name === 'prototype') throw fail(400, 'bad field name');
    if (h.filename !== null) {
      if (fileFields && !fileFields.includes(h.name)) throw fail(400, `unexpected file field ${h.name}`);
      part = { name: h.name, filename: cleanFilename(h.filename), clientType: h.type.slice(0, 100), size: 0, isFile: true, hash: createHash('sha256') };
      if (part.filename) {
        if (files.length >= maxFiles) throw fail(413, 'too many files');
        part.path = join(tmpDir, `up-${randomBytes(12).toString('hex')}.part`);
        part.fd = openSync(part.path, 'wx', 0o600);
      }
    } else {
      if (++fieldCount > maxFields) throw fail(413, 'too many fields');
      part = { name: h.name, chunks: [], size: 0, isFile: false };
    }
  };
  const partData = (chunk) => {
    if (!chunk.length) return;
    part.size += chunk.length;
    if (part.isFile) {
      if (!part.filename) { if (part.size > 0 && part.size > 1024) throw fail(400, 'file data without a filename'); return; }
      if (part.size > maxFileBytes) throw fail(413, 'file too large');
      part.hash.update(chunk);
      writeSync(part.fd, chunk);
    } else {
      if (part.size > maxFieldBytes) throw fail(413, 'field too large');
      part.chunks.push(chunk);
    }
  };
  const endPart = () => {
    if (part.isFile) {
      if (part.fd != null) { closeSync(part.fd); part.fd = null; }
      if (part.filename && part.size > 0) files.push({ field: part.name, filename: part.filename, clientType: part.clientType, path: part.path, size: part.size, sha256: part.hash.digest('hex') });
      else if (part.path) rmSync(part.path, { force: true });
    } else {
      const v = Buffer.concat(part.chunks).toString('utf8');
      fields[part.name] = fields[part.name] === undefined ? v : [].concat(fields[part.name], v);
    }
    part = null;
  };

  const step = () => {
    for (;;) {
      if (state === 'preamble' || state === 'body') {
        const i = buf.indexOf(delim);
        if (i === -1) {
          const keep = delim.length - 1;
          if (state === 'body' && buf.length > keep) { partData(buf.subarray(0, buf.length - keep)); buf = buf.subarray(buf.length - keep); }
          else if (state === 'preamble' && buf.length > 64 * 1024) throw fail(400, 'no boundary');
          return;
        }
        if (state === 'body') { partData(buf.subarray(0, i)); endPart(); }
        buf = buf.subarray(i + delim.length);
        state = 'after';
      } else if (state === 'after') {
        if (buf.length < 2) return;
        const two = buf.subarray(0, 2).toString('latin1');
        if (two === '--') { state = 'done'; return; }
        if (two !== '\r\n') throw fail(400, 'malformed boundary');
        buf = buf.subarray(2);
        state = 'headers';
      } else if (state === 'headers') {
        const i = buf.indexOf('\r\n\r\n');
        if (i === -1) { if (buf.length > maxHeaderBytes) throw fail(413, 'part headers too large'); return; }
        if (i > maxHeaderBytes) throw fail(413, 'part headers too large');
        startPart(parseHeaders(buf.subarray(0, i).toString('utf8')));
        buf = buf.subarray(i + 4);
        state = 'body';
      } else return;   // done: ignore the epilogue
    }
  };

  try {
    for await (const chunk of req.iterator({ destroyOnReturn: false })) {
      total += chunk.length;
      if (total > maxTotalBytes) throw fail(413, 'too large');
      if (state === 'done') continue;
      buf = buf.length ? Buffer.concat([buf, chunk]) : chunk;
      step();
    }
    if (state !== 'done') throw fail(400, 'unexpected end of multipart body');
    return { fields, files };
  } catch (e) {
    cleanup();
    req.resume();   // drain the rest so a clean error response can be sent
    if (!e.status) e.status = 400;
    throw e;
  }
}

// Remove the temporary files of a parsed request (call after moving the ones you keep).
export const discardFiles = (files) => { for (const f of files || []) if (f.path) rmSync(f.path, { force: true }); };
