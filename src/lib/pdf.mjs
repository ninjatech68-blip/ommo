// Minimal dependency-free PDF writer for text documents (A4, Helvetica).
// Used to generate the case-study compendium and placeholder vendor-pack files.
const A4 = { w: 595.28, h: 841.89 };
const MARGIN = 56;
const STYLES = {
  h1: { font: 'F2', size: 20, lead: 26, before: 6 },
  h2: { font: 'F2', size: 13, lead: 18, before: 12 },
  meta: { font: 'F1', size: 9, lead: 13, before: 2 },
  p: { font: 'F1', size: 10.5, lead: 15, before: 4 },
  li: { font: 'F1', size: 10.5, lead: 15, before: 2, indent: 12 },
  banner: { font: 'F2', size: 10, lead: 14, before: 0 },
};

const ascii = (s) => String(s)
  .replace(/[→]/g, '->').replace(/™/g, '(TM)').replace(/[—–]/g, '-').replace(/[‘’]/g, "'").replace(/[“”]/g, '"')
  .replace(/…/g, '...').replace(/·/g, '-').replace(/°/g, ' deg').replace(/[^\x20-\x7E]/g, '');
const esc = (s) => s.replace(/\\/g, '\\\\').replace(/\(/g, '\\(').replace(/\)/g, '\\)');

function wrap(text, size, width) {
  const maxChars = Math.floor(width / (size * 0.5));
  const words = ascii(text).split(/\s+/);
  const lines = [];
  let line = '';
  for (const w of words) {
    if ((line + ' ' + w).trim().length > maxChars) { lines.push(line); line = w; } else line = (line + ' ' + w).trim();
  }
  if (line) lines.push(line);
  return lines;
}

export function makePdf({ title, banner, blocks }) {
  const pages = [];
  let ops = [];
  let y = A4.h - MARGIN;
  const footerText = ascii(title);
  const newPage = () => {
    if (ops.length) pages.push(ops);
    ops = [];
    y = A4.h - MARGIN;
    if (banner) {
      ops.push('0.93 0.04 0.47 rg', `${MARGIN} ${y - 14} ${A4.w - 2 * MARGIN} 20 re f`, '1 1 1 rg');
      ops.push(`BT /F2 9 Tf ${MARGIN + 6} ${y - 8} Td (${esc(ascii(banner))}) Tj ET`, '0 0 0 rg');
      y -= 34;
    }
  };
  newPage();
  for (const b of blocks) {
    const st = STYLES[b.type] || STYLES.p;
    const indent = st.indent || 0;
    const lines = wrap(b.type === 'li' ? b.text : b.text, st.size, A4.w - 2 * MARGIN - indent);
    y -= st.before;
    lines.forEach((ln, i) => {
      if (y - st.lead < MARGIN + 20) newPage();
      y -= st.lead;
      const prefix = b.type === 'li' && i === 0 ? '- ' : b.type === 'li' ? '  ' : '';
      const color = b.type === 'meta' ? '0.35 0.4 0.47 rg' : b.type.startsWith('h') ? '0 0.306 0.616 rg' : '0.04 0.07 0.13 rg';
      ops.push(color, `BT /${st.font} ${st.size} Tf ${MARGIN + indent - (prefix ? 10 : 0)} ${y} Td (${esc(prefix + ln)}) Tj ET`);
    });
  }
  pages.push(ops);

  // Assemble objects: 1 catalog, 2 pages, 3 F1, 4 F2, then page+content pairs.
  const objs = [];
  objs[1] = '<< /Type /Catalog /Pages 2 0 R >>';
  objs[3] = '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica /Encoding /WinAnsiEncoding >>';
  objs[4] = '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold /Encoding /WinAnsiEncoding >>';
  const kids = [];
  pages.forEach((p, i) => {
    const pageNo = 5 + i * 2;
    const contentNo = pageNo + 1;
    kids.push(`${pageNo} 0 R`);
    const footer = `0.35 0.4 0.47 rg BT /F1 8 Tf ${MARGIN} 30 Td (${esc(footerText)} - page ${i + 1} of ${pages.length}) Tj ET`;
    const stream = [...p, footer].join('\n');
    objs[pageNo] = `<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${A4.w} ${A4.h}] /Resources << /Font << /F1 3 0 R /F2 4 0 R >> >> /Contents ${contentNo} 0 R >>`;
    objs[contentNo] = `<< /Length ${Buffer.byteLength(stream, 'latin1')} >>\nstream\n${stream}\nendstream`;
  });
  objs[2] = `<< /Type /Pages /Kids [${kids.join(' ')}] /Count ${pages.length} >>`;
  const info = objs.length;
  objs[info] = `<< /Title (${esc(ascii(title))}) /Producer (ommo-future-site build) >>`;

  let out = '%PDF-1.4\n%\xE2\xE3\xCF\xD3\n';
  const offsets = [];
  for (let n = 1; n < objs.length; n++) {
    offsets[n] = Buffer.byteLength(out, 'latin1');
    out += `${n} 0 obj\n${objs[n]}\nendobj\n`;
  }
  const xref = Buffer.byteLength(out, 'latin1');
  out += `xref\n0 ${objs.length}\n0000000000 65535 f \n`;
  for (let n = 1; n < objs.length; n++) out += `${String(offsets[n]).padStart(10, '0')} 00000 n \n`;
  out += `trailer\n<< /Size ${objs.length} /Root 1 0 R /Info ${info} 0 R >>\nstartxref\n${xref}\n%%EOF\n`;
  return Buffer.from(out, 'latin1');
}
