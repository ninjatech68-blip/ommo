// Escape-by-default HTML templating. Every interpolated value is escaped unless
// it is a SafeHtml produced by `html` itself or explicitly wrapped with `raw`.
class SafeHtml {
  constructor(value) { this.value = value; }
  toString() { return this.value; }
}

const ESC = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };
export const escape = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ESC[c]);

const render = (v) => {
  if (v === null || v === undefined || v === false) return '';
  if (v instanceof SafeHtml) return v.value;
  if (Array.isArray(v)) return v.map(render).join('');
  return escape(v);
};

export function html(strings, ...values) {
  let out = strings[0];
  for (let i = 0; i < values.length; i++) out += render(values[i]) + strings[i + 1];
  return new SafeHtml(out);
}

export const raw = (s) => new SafeHtml(String(s));
export const join = (items, sep = '') => new SafeHtml(items.map(render).join(sep));

// JSON for <script type="application/ld+json">: escape "<" so content cannot close the tag.
export const jsonLd = (obj) => raw(JSON.stringify(obj).replace(/</g, '\\u003c'));

export const attrs = (obj) => raw(Object.entries(obj)
  .filter(([, v]) => v !== false && v !== null && v !== undefined)
  .map(([k, v]) => (v === true ? ` ${k}` : ` ${k}="${escape(v)}"`)).join(''));
