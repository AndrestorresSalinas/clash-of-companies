/**
 * Procedural noise and canvas textures for the 3D campus. Everything is generated
 * on the client from a fixed seed, so no image assets are downloaded.
 */
import * as THREE from "three";

export function rng(seed: number) {
  let s = seed >>> 0;
  return () => {
    s = (Math.imul(s, 1664525) + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

function hash(x: number, y: number) {
  let h = Math.imul(x | 0, 374761393) + Math.imul(y | 0, 668265263);
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967295;
}

export function noise2(x: number, y: number) {
  const xi = Math.floor(x), yi = Math.floor(y), xf = x - xi, yf = y - yi;
  const u = xf * xf * (3 - 2 * xf), v = yf * yf * (3 - 2 * yf);
  const a = hash(xi, yi), b = hash(xi + 1, yi), c = hash(xi, yi + 1), d = hash(xi + 1, yi + 1);
  return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
}

export function fbm(x: number, y: number, oct = 5) {
  let s = 0, a = 0.5, f = 1;
  for (let i = 0; i < oct; i++) { s += a * noise2(x * f, y * f); f *= 2; a *= 0.5; }
  return s;
}

/** Ridged noise: sharp crests like mountain ridges. */
export function ridged(x: number, y: number, oct = 5) {
  let s = 0, a = 0.5, f = 1;
  for (let i = 0; i < oct; i++) { s += a * (1 - Math.abs(noise2(x * f, y * f) * 2 - 1)); f *= 2.1; a *= 0.5; }
  return s;
}

export const smoothstep = (a: number, b: number, x: number) => {
  const t = Math.max(0, Math.min(1, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
};

const cache = new Map<string, THREE.Texture>();

function canvasTex(key: string, w: number, h: number, draw: (ctx: CanvasRenderingContext2D, w: number, h: number) => void, repeat: [number, number] = [1, 1], color = true) {
  const k = `${key}:${repeat.join("x")}`;
  const hit = cache.get(k);
  if (hit) return hit;
  const c = document.createElement("canvas");
  c.width = w; c.height = h;
  const ctx = c.getContext("2d")!;
  draw(ctx, w, h);
  const t = new THREE.CanvasTexture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.repeat.set(repeat[0], repeat[1]);
  t.anisotropy = 8;
  if (color) t.colorSpace = THREE.SRGBColorSpace;
  cache.set(k, t);
  return t;
}

function pixelNoise(ctx: CanvasRenderingContext2D, w: number, h: number, scale: number, pick: (n: number, r: number) => [number, number, number]) {
  const img = ctx.createImageData(w, h);
  const r = rng(7);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    // tileable: sample noise on a torus-ish wrap by blending edges
    const n = fbm(x / scale, y / scale, 4);
    const [R, G, B] = pick(n, r());
    const i = (y * w + x) * 4;
    img.data[i] = R; img.data[i + 1] = G; img.data[i + 2] = B; img.data[i + 3] = 255;
  }
  ctx.putImageData(img, 0, 0);
}

export const grassTexture = (repeat: [number, number] = [6, 6]) => canvasTex("grass", 512, 512, (ctx, w, h) => {
  pixelNoise(ctx, w, h, 48, (n, r) => {
    const k = n * 0.8 + r * 0.25;
    return [62 + k * 60, 112 + k * 70, 34 + k * 30];
  });
  const r = rng(3);
  for (let i = 0; i < 9000; i++) {
    const x = r() * w, y = r() * h, l = 2 + r() * 5;
    ctx.strokeStyle = `rgba(${r() < 0.5 ? "40,80,20" : "160,200,90"},${0.25 + r() * 0.3})`;
    ctx.lineWidth = 1;
    ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + (r() - 0.5) * 3, y - l); ctx.stroke();
  }
  for (let i = 0; i < 60; i++) { // tiny flowers
    ctx.fillStyle = ["#fff7d6", "#ffd84a", "#f5a3c7"][i % 3];
    ctx.beginPath(); ctx.arc(r() * w, r() * h, 1.4, 0, 7); ctx.fill();
  }
}, repeat);

export const asphaltTexture = (repeat: [number, number] = [1, 1]) => canvasTex("asphalt", 256, 256, (ctx, w, h) => {
  pixelNoise(ctx, w, h, 6, (n, r) => { const v = 52 + n * 30 + r * 22; return [v, v + 2, v + 6]; });
}, repeat);

export const concreteTexture = (repeat: [number, number] = [1, 1]) => canvasTex("concrete", 256, 256, (ctx, w, h) => {
  pixelNoise(ctx, w, h, 20, (n, r) => { const v = 186 + n * 40 + r * 14; return [v, v - 2, v - 8]; });
  ctx.strokeStyle = "rgba(90,90,90,0.25)";
  for (let i = 0; i <= 4; i++) { ctx.beginPath(); ctx.moveTo(0, i * 64); ctx.lineTo(w, i * 64); ctx.stroke(); }
}, repeat);

export const rockTexture = (repeat: [number, number] = [4, 1]) => canvasTex("rock", 512, 128, (ctx, w, h) => {
  pixelNoise(ctx, w, h, 14, (n, r) => {
    const v = n + r * 0.15;
    return [92 + v * 70, 74 + v * 55, 54 + v * 40];
  });
  ctx.fillStyle = "rgba(70,120,40,0.9)";
  ctx.fillRect(0, 0, w, 10);
}, repeat);

export const woodTexture = () => canvasTex("wood", 256, 256, (ctx, w, h) => {
  pixelNoise(ctx, w, h, 30, (n, r) => [150 + n * 60 + r * 10, 98 + n * 40, 52 + n * 20]);
  ctx.strokeStyle = "rgba(60,35,15,0.35)";
  for (let x = 0; x < w; x += 16) { ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, h); ctx.stroke(); }
});

/** Glass curtain wall: dark reflective panes, mullions and some warm lit offices. */
export function windowTextures(floors: number) {
  const draw = (lit: boolean) => (ctx: CanvasRenderingContext2D, w: number, h: number) => {
    const r = rng(11);
    const rows = 16, cols = 8, cw = w / cols, rh = h / rows;
    if (!lit) {
      const g = ctx.createLinearGradient(0, 0, w, h);
      g.addColorStop(0, "#5f87a8"); g.addColorStop(0.5, "#2c4a66"); g.addColorStop(1, "#7aa3c2");
      ctx.fillStyle = g; ctx.fillRect(0, 0, w, h);
    } else { ctx.fillStyle = "#000"; ctx.fillRect(0, 0, w, h); }
    for (let y = 0; y < rows; y++) for (let x = 0; x < cols; x++) {
      const on = r() < 0.28;
      if (lit) {
        if (on) { ctx.fillStyle = `rgba(255,${200 + r() * 40},${130 + r() * 60},1)`; ctx.fillRect(x * cw + 3, y * rh + 3, cw - 6, rh - 6); }
      } else if (on) { ctx.fillStyle = "rgba(255,226,170,0.35)"; ctx.fillRect(x * cw + 3, y * rh + 3, cw - 6, rh - 6); }
    }
    if (!lit) {
      ctx.fillStyle = "#c9d3dc";
      for (let x = 0; x <= cols; x++) ctx.fillRect(x * cw - 1.5, 0, 3, h);
      ctx.fillStyle = "#e3e8ec";
      for (let y = 0; y <= rows; y++) ctx.fillRect(0, y * rh - 2.5, w, 5);
    }
  };
  const rep: [number, number] = [1, floors / 16];
  return { map: canvasTex("win", 256, 512, draw(false), rep), emissive: canvasTex("winlit", 256, 512, draw(true), rep) };
}
