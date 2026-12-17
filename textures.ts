import * as THREE from "three";

export type TexKind = "sand" | "concrete" | "asphalt" | "brick" | "plaster" | "metal" | "grass" | "rock" | "snow" | "wood" | "roof" | "water" | "tile";

function hex(c: number) { return [(c >> 16) & 255, (c >> 8) & 255, c & 255]; }

// Procedural canvas textures (generated once per match; size depends on texture quality)
export function makeTexture(kind: TexKind, base: number, size: number, seed = 1): THREE.CanvasTexture {
  const cv = document.createElement("canvas"); cv.width = cv.height = size;
  const g = cv.getContext("2d")!;
  let s = seed * 9301 + kind.length * 49297;
  const rnd = () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; };
  const [r, gg, b] = hex(base);
  g.fillStyle = `rgb(${r},${gg},${b})`; g.fillRect(0, 0, size, size);
  const speck = (n: number, amt: number, minS = 1, maxS = 2) => {
    for (let i = 0; i < n; i++) {
      const v = (rnd() - 0.5) * amt;
      g.fillStyle = `rgba(${v > 0 ? 255 : 0},${v > 0 ? 255 : 0},${v > 0 ? 255 : 0},${Math.abs(v) / 255})`;
      const sz = minS + rnd() * (maxS - minS);
      g.fillRect(rnd() * size, rnd() * size, sz, sz);
    }
  };
  const blotch = (n: number, rad: number, a: number) => {
    for (let i = 0; i < n; i++) {
      const x = rnd() * size, y = rnd() * size, rr = rad * (0.4 + rnd());
      const dark = rnd() > 0.5; const gr = g.createRadialGradient(x, y, 0, x, y, rr);
      gr.addColorStop(0, `rgba(${dark ? "0,0,0" : "255,255,255"},${a})`); gr.addColorStop(1, "rgba(0,0,0,0)");
      g.fillStyle = gr; g.fillRect(x - rr, y - rr, rr * 2, rr * 2);
    }
  };
  const k = size / 128;
  switch (kind) {
    case "sand": blotch(14, 28 * k, 0.12); speck(size * 6, 60, 1, 2); g.strokeStyle = "rgba(255,240,200,0.07)"; for (let i = 0; i < 8; i++) { g.beginPath(); const y = rnd() * size; g.moveTo(0, y); g.bezierCurveTo(size * 0.3, y + 6 * k, size * 0.6, y - 6 * k, size, y + 3 * k); g.stroke(); } break;
    case "concrete": blotch(18, 24 * k, 0.1); speck(size * 8, 50); g.strokeStyle = "rgba(0,0,0,0.25)"; g.lineWidth = 1; g.strokeRect(0.5, 0.5, size - 1, size - 1); break;
    case "asphalt": blotch(10, 30 * k, 0.1); speck(size * 14, 90, 1, 2); g.strokeStyle = "rgba(0,0,0,0.3)"; for (let i = 0; i < 3; i++) { g.beginPath(); g.moveTo(rnd() * size, 0); for (let j = 1; j < 6; j++) g.lineTo(rnd() * size, (j / 5) * size); g.stroke(); } break;
    case "brick": { const bh = size / 8, bw = size / 4; g.fillStyle = "rgba(0,0,0,0.35)"; for (let y = 0; y < 8; y++) { g.fillRect(0, y * bh, size, 2); const off = y % 2 ? bw / 2 : 0; for (let x = -1; x < 5; x++) g.fillRect(x * bw + off, y * bh, 2, bh); } speck(size * 5, 60); blotch(8, 20 * k, 0.1); break; }
    case "plaster": blotch(16, 26 * k, 0.1); speck(size * 5, 40); g.fillStyle = "rgba(0,0,0,0.12)"; g.fillRect(0, size - 3, size, 3); break;
    case "metal": for (let i = 0; i < size / 2; i++) { g.fillStyle = `rgba(${rnd() > 0.5 ? "255,255,255" : "0,0,0"},${rnd() * 0.08})`; g.fillRect(0, rnd() * size, size, 1 + rnd() * 2); } g.strokeStyle = "rgba(0,0,0,0.3)"; g.strokeRect(1, 1, size - 2, size - 2); speck(size * 2, 40); break;
    case "grass": for (let i = 0; i < size * 10; i++) { const v = (rnd() - 0.5) * 70; g.strokeStyle = `rgba(${v > 0 ? "180,230,90" : "10,40,10"},${Math.abs(v) / 120})`; const x = rnd() * size, y = rnd() * size; g.beginPath(); g.moveTo(x, y); g.lineTo(x + (rnd() - 0.5) * 3, y - 2 - rnd() * 3); g.stroke(); } blotch(12, 24 * k, 0.1); break;
    case "rock": blotch(30, 18 * k, 0.18); speck(size * 6, 80, 1, 3); g.strokeStyle = "rgba(0,0,0,0.3)"; for (let i = 0; i < 6; i++) { g.beginPath(); g.moveTo(rnd() * size, rnd() * size); g.lineTo(rnd() * size, rnd() * size); g.stroke(); } break;
    case "snow": blotch(12, 30 * k, 0.07); speck(size * 3, 30); break;
    case "wood": for (let i = 0; i < size / 2; i++) { g.fillStyle = `rgba(${rnd() > 0.5 ? "255,220,170" : "0,0,0"},${rnd() * 0.1})`; g.fillRect(rnd() * size, 0, 1 + rnd() * 2, size); } g.strokeStyle = "rgba(0,0,0,0.3)"; for (let x = 0; x < size; x += size / 4) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x, size); g.stroke(); } break;
    case "roof": { const bh = size / 6; g.fillStyle = "rgba(0,0,0,0.3)"; for (let y = 0; y < 6; y++) g.fillRect(0, y * bh, size, 2); speck(size * 4, 50); break; }
    case "tile": { const t = size / 4; g.strokeStyle = "rgba(0,0,0,0.3)"; for (let i = 0; i < 4; i++) { g.beginPath(); g.moveTo(i * t, 0); g.lineTo(i * t, size); g.moveTo(0, i * t); g.lineTo(size, i * t); g.stroke(); } speck(size * 3, 30); break; }
    case "water": for (let i = 0; i < 40; i++) { g.strokeStyle = `rgba(255,255,255,${rnd() * 0.15})`; g.beginPath(); const y = rnd() * size; g.moveTo(0, y); g.bezierCurveTo(size * 0.3, y + 5, size * 0.6, y - 5, size, y); g.stroke(); } break;
  }
  const tex = new THREE.CanvasTexture(cv);
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping; tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 2;
  return tex;
}
