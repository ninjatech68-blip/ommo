// Software bill of materials (CycloneDX 1.5 JSON), written by hand from the lockfile:
//   node scripts/sbom.mjs [--out reports/sbom.json]
//
// Lists every package in package-lock.json (npm integrity converted to a hash entry;
// dev-only packages are marked scope "excluded": they are never shipped), the vendored
// GSAP files that the public site does ship (SHA-256 of each file, compared by the
// security audit with the npm tarball), and the Node.js runtime range from `engines`.
// No dependencies: node:fs, node:crypto only. Deterministic apart from the timestamp
// and serial number.
import { readFileSync, writeFileSync, mkdirSync, existsSync } from 'node:fs';
import { createHash, randomUUID } from 'node:crypto';
import { join, dirname, relative } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');

const sriToHash = (integrity) => {
  const out = [];
  for (const part of String(integrity || '').split(/\s+/).filter(Boolean)) {
    const m = /^(sha512|sha384|sha256|sha1)-(.+)$/.exec(part);
    if (!m) continue;
    out.push({ alg: { sha512: 'SHA-512', sha384: 'SHA-384', sha256: 'SHA-256', sha1: 'SHA-1' }[m[1]], content: Buffer.from(m[2], 'base64').toString('hex') });
  }
  return out;
};
const purl = (name, version) => `pkg:npm/${name.startsWith('@') ? `%40${name.slice(1)}` : name}@${version}`;

export function buildSbom({ root = ROOT, now = new Date(), serial = randomUUID() } = {}) {
  const pkg = JSON.parse(readFileSync(join(root, 'package.json'), 'utf8'));
  const lock = JSON.parse(readFileSync(join(root, 'package-lock.json'), 'utf8'));
  const components = [];
  const dependsOnRoot = [];

  for (const [path, p] of Object.entries(lock.packages || {})) {
    if (!path) continue;   // the root project
    const name = p.name || path.replace(/^.*node_modules\//, '');
    const ref = purl(name, p.version);
    dependsOnRoot.push(ref);
    components.push({
      type: 'library', 'bom-ref': ref, name, version: p.version, purl: ref,
      scope: p.dev ? 'excluded' : 'required',
      ...(p.license ? { licenses: [{ license: { id: p.license } }] } : {}),
      hashes: sriToHash(p.integrity),
      externalReferences: p.resolved ? [{ type: 'distribution', url: p.resolved }] : [],
      properties: [{ name: 'cdx:npm:package:path', value: path }, ...(p.dev ? [{ name: 'cdx:npm:package:development', value: 'true' }] : [])],
    });
  }

  // Vendored browser libraries: shipped to every visitor, so hashed file by file.
  const vendorDir = join(root, 'src', 'assets', 'vendor');
  const vendored = [['gsap.min.js', 'GSAP'], ['ScrollTrigger.min.js', 'ScrollTrigger']].filter(([f]) => existsSync(join(vendorDir, f)));
  if (vendored.length) {
    const files = vendored.map(([f, label]) => {
      const buf = readFileSync(join(vendorDir, f));
      const version = new RegExp(`${label} (\\d+\\.\\d+\\.\\d+)`).exec(buf.subarray(0, 400).toString('latin1'))?.[1] || 'unknown';
      return { f, label, version, sha256: createHash('sha256').update(buf).digest('hex'), sha512: createHash('sha512').update(buf).digest('hex') };
    });
    const version = files[0].version;
    const ref = purl('gsap', version);
    dependsOnRoot.push(ref);
    components.push({
      type: 'library', 'bom-ref': ref, name: 'gsap', version, purl: ref, scope: 'required',
      supplier: { name: 'GreenSock (Webflow)', url: ['https://gsap.com'] },
      licenses: [{ license: { name: 'GSAP Standard License', url: 'https://gsap.com/standard-license' } }],
      description: 'Vendored (copied into src/assets/vendor/), not installed from npm. Shipped to visitors on pages with motion.',
      externalReferences: [{ type: 'distribution', url: `https://registry.npmjs.org/gsap/-/gsap-${version}.tgz` }],
      components: files.map((x) => ({
        type: 'file', 'bom-ref': `file:src/assets/vendor/${x.f}`, name: `src/assets/vendor/${x.f}`, version: x.version,
        hashes: [{ alg: 'SHA-256', content: x.sha256 }, { alg: 'SHA-512', content: x.sha512 }],
      })),
    });
  }

  const nodeRange = pkg.engines?.node || '';
  if (nodeRange) components.push({ type: 'platform', 'bom-ref': 'platform:nodejs', name: 'Node.js', version: nodeRange, description: 'Runtime (engines range). The server and build import node:* built-ins only.' });

  const rootRef = `pkg:npm/${pkg.name}@${pkg.version}`;
  return {
    $schema: 'http://cyclonedx.org/schema/bom-1.5.schema.json',
    bomFormat: 'CycloneDX',
    specVersion: '1.5',
    serialNumber: `urn:uuid:${serial}`,
    version: 1,
    metadata: {
      timestamp: now.toISOString(),
      tools: { components: [{ type: 'application', name: 'scripts/sbom.mjs', version: '1' }] },
      component: { type: 'application', 'bom-ref': rootRef, name: pkg.name, version: pkg.version, description: pkg.description || '', purl: rootRef },
      properties: [{ name: 'runtime-dependencies', value: String(Object.keys(pkg.dependencies || {}).length) }],
    },
    components,
    dependencies: [{ ref: rootRef, dependsOn: dependsOnRoot }],
  };
}

const isMain = process.argv[1] && fileURLToPath(import.meta.url).toLowerCase() === join(process.argv[1]).toLowerCase();
if (isMain) {
  const i = process.argv.indexOf('--out');
  const out = join(ROOT, i !== -1 ? process.argv[i + 1] : join('reports', 'sbom.json'));
  const bom = buildSbom();
  mkdirSync(dirname(out), { recursive: true });
  writeFileSync(out, JSON.stringify(bom, null, 2) + '\n');
  console.log(`SBOM: ${bom.components.length} components -> ${relative(ROOT, out)}`);
}
