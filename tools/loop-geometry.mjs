// Geometry for the homepage "operations loop" hero visual (isometric).
// Shared by the plan sketch and, once approved, the site component.
// Isometric projection: ground-plane point (x, y) and height z map to screen.
export const C30 = Math.cos(Math.PI / 6), S30 = 0.5;
export const iso = (x, y, z = 0, cx = 260, cy = 236) => [cx + (x - y) * C30, cy + (x + y) * S30 - z];
const f = (n) => Math.round(n * 10) / 10;
const pts = (a) => a.map(([x, y]) => `${f(x)},${f(y)}`).join(' ');

// An isometric slab: square footprint of half-size h at ground centre (gx, gy), height t, lifted by z.
export function slab(gx, gy, h, t, z, cls) {
  const top = [iso(gx - h, gy - h, z + t), iso(gx + h, gy - h, z + t), iso(gx + h, gy + h, z + t), iso(gx - h, gy + h, z + t)];
  const fl = [iso(gx - h, gy + h, z + t), iso(gx + h, gy + h, z + t), iso(gx + h, gy + h, z), iso(gx - h, gy + h, z)];
  const fr = [iso(gx + h, gy - h, z + t), iso(gx + h, gy + h, z + t), iso(gx + h, gy + h, z), iso(gx + h, gy - h, z)];
  return `<g class="${cls}"><polygon class="s-l" points="${pts(fl)}"/><polygon class="s-r" points="${pts(fr)}"/><polygon class="s-t" points="${pts(top)}"/></g>`;
}

// The loop track: an isometric circle of radius R on the ground, as an SVG path (clockwise from the back).
export function loopPath(R, z = 0, n = 96) {
  const p = [];
  for (let i = 0; i <= n; i++) { const a = (i / n) * Math.PI * 2 - Math.PI * 0.75; p.push(iso(R * Math.cos(a), R * Math.sin(a), z)); }
  return 'M' + p.map(([x, y]) => `${f(x)} ${f(y)}`).join('L') + 'Z';
}
// Ground position on the loop at angle a (radians).
export const onLoop = (R, a, z = 0) => iso(R * Math.cos(a), R * Math.sin(a), z);
