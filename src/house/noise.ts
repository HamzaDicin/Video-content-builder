// Textures drawn once per page from a fixed seed, so every frame and every render agree.
const cache = new Map<string, string>();

const lattice = (seed: number) => (x: number, y: number) => {
  let h = (x * 374761393 + y * 668265263 + seed * 1442695041) | 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967295;
};
const smooth = (seed: number) => {
  const l = lattice(seed);
  return (x: number, y: number) => {
    const xi = Math.floor(x), yi = Math.floor(y), u = x - xi, v = y - yi;
    const a = u * u * (3 - 2 * u), b = v * v * (3 - 2 * v);
    return (l(xi, yi) * (1 - a) + l(xi + 1, yi) * a) * (1 - b) + (l(xi, yi + 1) * (1 - a) + l(xi + 1, yi + 1) * a) * b;
  };
};
const fbm = (n: (x: number, y: number) => number, x: number, y: number, octaves = 3) => {
  let s = 0, a = 0.5;
  for (let o = 0; o < octaves; o++) { s += a * n(x, y); x *= 2.03; y *= 2.03; a *= 0.5; }
  return s;
};

const paint = (key: string, w: number, h: number, px: (x: number, y: number) => [number, number, number, number]) => {
  const hit = cache.get(key);
  if (hit) return hit;
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  const g = c.getContext('2d')!, img = g.createImageData(w, h);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) img.data.set(px(x, y), (y * w + x) * 4);
  g.putImageData(img, 0, 0);
  const url = c.toDataURL();
  cache.set(key, url);
  return url;
};

export const grain = () => {
  const l = lattice(11);
  return paint('grain', 256, 256, (x, y) => { const v = l(x, y) * 255; return [v, v, v, 255]; });
};

export const veins = () => {
  const n = smooth(4), m = smooth(9);
  return paint('veins', 540, 960, (x, y) => {
    const u = x / 190, v = y / 190;
    const wx = fbm(n, u + 3, v), wy = fbm(m, u, v + 7);
    const ridge = 1 - Math.abs(2.3 * fbm(n, u * 1.3 + 2 * wx, v * 0.8 + 2 * wy) - 1);
    const vein = Math.max(0, (ridge - 0.93) / 0.07) ** 1.6, cloud = fbm(m, u * 0.7 + wx, v * 0.7 + wy);
    return [205, 216, 200, Math.min(255, vein * 62 + cloud * 30)];
  });
};
