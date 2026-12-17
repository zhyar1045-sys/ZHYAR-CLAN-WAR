import * as THREE from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { World } from "./world";
import { TexKind, makeTexture } from "./textures";

type Pal = Record<string, [TexKind, number, number]>; // texture kind, base colour, tile size (m)
interface Op { at: number; w: number; h: number; y0?: number }
export interface Spawn { x: number; z: number; yaw: number }
export interface MapData {
  group: THREE.Group; world: World; half: number; spawns: [Spawn[], Spawn[]]; zone: { x: number; z: number; r: number };
  sky: THREE.Mesh; fog: { color: number; near: number; far: number }; sun: { color: number; intensity: number; dir: [number, number, number] };
  hemi: { sky: number; ground: number; intensity: number }; env: string; rain: boolean; update: (t: number) => void; dispose: () => void;
}

const BASE: Pal = {
  crate: ["wood", 0x8a6a3a, 2], metal: ["metal", 0x5a6068, 3], barrel: ["metal", 0x3f5a3c, 2], concrete: ["concrete", 0x9a9690, 4],
  car1: ["metal", 0x7a2a2a, 3], car2: ["metal", 0x3a4a5a, 3], car3: ["metal", 0x8a8a7a, 3], trunk: ["wood", 0x4a3420, 2],
  rock: ["rock", 0x7a766e, 5], cloth: ["plaster", 0x6a7a55, 4], dark: ["metal", 0x23262a, 3], glass: ["metal", 0x2a3a48, 3],
};

class Builder {
  world = new World(); items = new Map<string, THREE.BufferGeometry[]>(); mats = new Map<string, THREE.MeshLambertMaterial>();
  texs: THREE.Texture[] = []; extra: THREE.Mesh[] = []; seed = 7; occ: number[][] = [];
  constructor(public pal: Pal, public tsize: number, public half: number) { this.world.half = half; }
  rnd = () => { this.seed |= 0; this.seed = (this.seed + 0x6d2b79f5) | 0; let t = Math.imul(this.seed ^ (this.seed >>> 15), 1 | this.seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  mat(k: string): THREE.MeshLambertMaterial {
    let m = this.mats.get(k); if (m) return m;
    const d = this.pal[k] ?? BASE[k] ?? BASE.concrete;
    const tex = makeTexture(d[0], d[1], this.tsize, k.length + k.charCodeAt(0)); this.texs.push(tex);
    m = new THREE.MeshLambertMaterial({ map: tex }); this.mats.set(k, m); return m;
  }
  tile(k: string) { return (this.pal[k] ?? BASE[k] ?? BASE.concrete)[2]; }
  push(k: string, g: THREE.BufferGeometry) { let a = this.items.get(k); if (!a) { a = []; this.items.set(k, a); } a.push(g); }
  boxMM(x0: number, z0: number, x1: number, z1: number, h: number, k: string, y = 0, collide = true, noRay = false) {
    const w = x1 - x0, d = z1 - z0; if (w <= 0 || d <= 0 || h <= 0) return;
    const g = new THREE.BoxGeometry(w, h, d); const t = this.tile(k); const uv = g.attributes.uv as THREE.BufferAttribute;
    const dims: [number, number][] = [[d, h], [d, h], [w, d], [w, d], [w, h], [w, h]];
    for (let f = 0; f < 6; f++) for (let i = 0; i < 4; i++) { const n = f * 4 + i; uv.setXY(n, (uv.getX(n) * dims[f][0]) / t, (uv.getY(n) * dims[f][1]) / t); }
    g.translate(x0 + w / 2, y + h / 2, z0 + d / 2); this.push(k, g);
    if (collide) this.world.add({ minX: x0, minY: y, minZ: z0, maxX: x1, maxY: y + h, maxZ: z1, noRay });
  }
  box(cx: number, cz: number, w: number, d: number, h: number, k: string, y = 0, collide = true) { this.boxMM(cx - w / 2, cz - d / 2, cx + w / 2, cz + d / 2, h, k, y, collide); }
  cyl(cx: number, cz: number, r: number, h: number, k: string, y = 0, collide = true, seg = 10, r2?: number) {
    const g = new THREE.CylinderGeometry(r2 ?? r, r, h, seg); g.translate(cx, y + h / 2, cz); this.push(k, g);
    if (collide) this.world.add({ minX: cx - r * 0.85, minY: y, minZ: cz - r * 0.85, maxX: cx + r * 0.85, maxY: y + h, maxZ: cz + r * 0.85 });
  }
  cone(cx: number, cz: number, r: number, h: number, k: string, y = 0, seg = 6) { const g = new THREE.ConeGeometry(r, h, seg); g.translate(cx, y + h / 2, cz); this.push(k, g); }
  sphere(cx: number, cy: number, cz: number, r: number, k: string, sx = 1, sy = 1, sz = 1) { const g = new THREE.SphereGeometry(r, 8, 6); g.scale(sx, sy, sz); g.translate(cx, cy, cz); this.push(k, g); }
  wall(x1: number, z1: number, x2: number, z2: number, h: number, t: number, k: string, ops: Op[] = [], y = 0) {
    const alongX = Math.abs(z2 - z1) < 1e-6; const a0 = alongX ? Math.min(x1, x2) : Math.min(z1, z2), a1 = alongX ? Math.max(x1, x2) : Math.max(z1, z2); const c = alongX ? z1 : x1;
    const seg = (s: number, e: number, y0: number, y1: number) => { if (e - s < 0.01 || y1 - y0 < 0.01) return; if (alongX) this.boxMM(s, c - t / 2, e, c + t / 2, y1 - y0, k, y + y0); else this.boxMM(c - t / 2, s, c + t / 2, e, y1 - y0, k, y + y0); };
    let cur = a0; for (const o of [...ops].sort((p, q) => p.at - q.at)) { const s = a0 + o.at, e = s + o.w, y0 = o.y0 ?? 0; seg(cur, s, 0, h); seg(s, e, 0, y0); seg(s, e, y0 + o.h, h); cur = e; }
    seg(cur, a1, 0, h);
  }
  stairs(x: number, z: number, dir: "N" | "S" | "E" | "W", steps: number, width: number, k: string, rise = 0.4, run = 0.8, y0 = 0) {
    for (let i = 0; i < steps; i++) {
      const o = i * run, hh = (i + 1) * rise;
      if (dir === "E") this.boxMM(x + o, z - width / 2, x + o + run, z + width / 2, hh, k, y0);
      if (dir === "W") this.boxMM(x - o - run, z - width / 2, x - o, z + width / 2, hh, k, y0);
      if (dir === "S") this.boxMM(x - width / 2, z + o, x + width / 2, z + o + run, hh, k, y0);
      if (dir === "N") this.boxMM(x - width / 2, z - o - run, x + width / 2, z - o, hh, k, y0);
    }
  }
  // enclosed building with optional door/window openings; returns inner bounds
  building(cx: number, cz: number, w: number, d: number, h: number, k: string, roofK: string, doors: { side: "N" | "S" | "E" | "W"; at: number; w?: number }[], windows = false, t = 0.5, roof = true) {
    const x0 = cx - w / 2, x1 = cx + w / 2, z0 = cz - d / 2, z1 = cz + d / 2;
    const mk = (side: "N" | "S" | "E" | "W", len: number): Op[] => {
      const ops: Op[] = doors.filter((o) => o.side === side).map((o) => ({ at: o.at, w: o.w ?? 3, h: 2.8 }));
      if (windows) for (let p = 3; p < len - 4; p += 5) if (!ops.some((o) => Math.abs(o.at + o.w / 2 - p - 1) < 3)) ops.push({ at: p, w: 2, h: 1.3, y0: 1.2 });
      return ops;
    };
    this.wall(x0, z0, x1, z0, h, t, k, mk("N", w)); this.wall(x0, z1, x1, z1, h, t, k, mk("S", w));
    this.wall(x0, z0 + t, x0, z1 - t, h, t, k, mk("W", d)); this.wall(x1, z0 + t, x1, z1 - t, h, t, k, mk("E", d));
    if (roof) this.boxMM(x0 - 0.2, z0 - 0.2, x1 + 0.2, z1 + 0.2, 0.4, roofK, h);
    this.occ.push([x0 - 1, z0 - 1, x1 + 1, z1 + 1]);
  }
  free(x: number, z: number, r = 1): boolean {
    if (Math.abs(x) > this.half - 3 || Math.abs(z) > this.half - 3) return false;
    return !this.occ.some((o) => x > o[0] - r && x < o[2] + r && z > o[1] - r && z < o[3] + r);
  }
  crate(x: number, z: number, s = 1.2) { this.box(x, z, s, s, s, "crate"); }
  barrels(x: number, z: number) { this.cyl(x, z, 0.45, 1.0, "barrel", 0, true, 9); if (this.rnd() > 0.4) this.cyl(x + 0.95, z + 0.2, 0.45, 1.0, "barrel", 0, true, 9); }
  sandbags(x: number, z: number, len: number, alongX = true) { if (alongX) this.box(x, z, len, 0.7, 1.0, "cloth"); else this.box(x, z, 0.7, len, 1.0, "cloth"); }
  barrier(x: number, z: number, alongX = true) { if (alongX) this.box(x, z, 2.6, 0.6, 1.0, "concrete"); else this.box(x, z, 0.6, 2.6, 1.0, "concrete"); }
  car(x: number, z: number, alongX: boolean, k = "car1") {
    const L = 4.2, W = 1.9; const [a, b] = alongX ? [L, W] : [W, L]; const [c2a, c2b] = alongX ? [2.2, 1.7] : [1.7, 2.2];
    this.box(x, z, a, b, 0.95, k, 0.35); this.box(x, z, c2a, c2b, 0.7, "glass", 1.3);
    this.box(x, z, a - 0.2, b + 0.1, 0.12, "dark", 0.25, false);
  }
  pine(x: number, z: number, s = 1, collide = true) {
    this.cyl(x, z, 0.28 * s, 2.2 * s, "trunk", 0, collide, 6);
    this.cone(x, z, 1.8 * s, 3 * s, "pine", 1.4 * s); this.cone(x, z, 1.4 * s, 2.6 * s, "pine", 3.2 * s); this.cone(x, z, 0.9 * s, 2.2 * s, "pine", 5 * s);
  }
  lamp(x: number, z: number) { this.cyl(x, z, 0.1, 5, "dark", 0, false, 6); this.box(x + 0.5, z, 1.1, 0.25, 0.15, "metal", 4.9, false); }
  ground(k: string, size: number, tile = this.tile(k)) {
    const g = new THREE.PlaneGeometry(size, size); g.rotateX(-Math.PI / 2); const uv = g.attributes.uv as THREE.BufferAttribute;
    for (let i = 0; i < uv.count; i++) uv.setXY(i, (uv.getX(i) * size) / tile, (uv.getY(i) * size) / tile);
    const m = new THREE.Mesh(g, this.mat(k)); m.receiveShadow = true; this.extra.push(m);
  }
  finish(): THREE.Group {
    const grp = new THREE.Group();
    for (const [k, list] of this.items) {
      const merged = mergeGeometries(list, false); list.forEach((g) => g.dispose()); if (!merged) continue;
      const m = new THREE.Mesh(merged, this.mat(k)); m.castShadow = true; m.receiveShadow = true; grp.add(m);
    }
    this.extra.forEach((e) => grp.add(e)); this.world.build(); return grp;
  }
}

function skyDome(top: number, bot: number): THREE.Mesh {
  const g = new THREE.SphereGeometry(500, 16, 10); const c = new Float32Array(g.attributes.position.count * 3); const a = new THREE.Color(top), b = new THREE.Color(bot), t = new THREE.Color();
  for (let i = 0; i < g.attributes.position.count; i++) { const y = g.attributes.position.getY(i) / 500; t.copy(b).lerp(a, Math.pow(Math.max(0, y), 0.6)); c.set([t.r, t.g, t.b], i * 3); }
  g.setAttribute("color", new THREE.BufferAttribute(c, 3));
  return new THREE.Mesh(g, new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.BackSide, fog: false, depthWrite: false }));
}

// ---------------- MAP 1: DESERT FORTRESS ----------------
function desert(b: Builder) {
  const H = 64; b.ground("sand", 700, 10);
  // roads
  b.boxMM(-4, -H, 4, H, 0.03, "road", 0, false); b.boxMM(-H, -33, H, -27, 0.03, "road", 0, false); b.boxMM(-H, 27, H, 33, 0.03, "road", 0, false);
  for (let z = -H + 3; z < H; z += 6) b.boxMM(-0.15, z, 0.15, z + 2.5, 0.05, "line", 0, false);
  // perimeter walls
  b.boxMM(-H - 2, -H - 2, H + 2, -H, 6, "stone"); b.boxMM(-H - 2, H, H + 2, H + 2, 6, "stone"); b.boxMM(-H - 2, -H, -H, H, 6, "stone"); b.boxMM(H, -H, H + 2, H, 6, "stone");
  for (const [sx, sz] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) { b.box(sx * (H - 3), sz * (H - 3), 6, 6, 9, "stone"); b.box(sx * (H - 3), sz * (H - 3), 6.6, 6.6, 0.5, "adobe", 9, false); }
  // fortress compound
  const F = 17, gate: Op[] = [{ at: F - 3.5, w: 7, h: 5 }];
  b.wall(-F, -F, F, -F, 5, 1.2, "stone", gate); b.wall(-F, F, F, F, 5, 1.2, "stone", gate);
  b.wall(-F, -F + 0.6, -F, F - 0.6, 5, 1.2, "stone", [{ at: F - 3.5 - 0.6, w: 7, h: 5 }]); b.wall(F, -F + 0.6, F, F - 0.6, 5, 1.2, "stone", [{ at: F - 3.5 - 0.6, w: 7, h: 5 }]);
  for (const [sx, sz] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) {
    b.box(sx * F, sz * F, 5, 5, 6.5, "stone"); b.box(sx * F, sz * F, 5.6, 5.6, 0.6, "adobe", 6.5);
  }
  b.occ.push([-F - 3, -F - 3, F + 3, F + 3]);
  // stairs up inside along walls to corner towers
  b.stairs(-4.9, -15.5, "W", 16, 2, "stone", 0.4, 0.6, 0); b.stairs(4.9, 15.5, "E", 16, 2, "stone", 0.4, 0.6, 0);
  // HQ
  b.building(0, -4, 12, 9, 4.2, "adobe", "roof", [{ side: "S", at: 4.5 }, { side: "N", at: 4.5 }, { side: "E", at: 3 }], true);
  b.box(-3, -5, 2, 1, 1, "crate", 0); b.box(3, -3, 1.4, 1.4, 1.4, "crate"); b.box(0, -5.5, 4, 0.8, 1, "dark", 0);
  b.sandbags(-9, 8, 5); b.sandbags(9, 8, 5); b.crate(-12, 12); b.crate(12, 11, 1.4); b.barrels(12, -9); b.barrels(-12, -10); b.crate(-11, -12, 1.6);
  b.cyl(0, 11.5, 1.2, 0.9, "stone", 0, true, 12); // central monument ring
  // outer buildings
  const houses: [number, number, number, number, "N" | "S" | "E" | "W"][] = [[-42, -42, 14, 10, "S"], [42, -40, 12, 12, "W"], [-44, 18, 12, 10, "E"], [44, 20, 14, 10, "W"], [-32, 40, 10, 8, "N"], [32, -52, 10, 8, "S"], [-30, -14, 9, 8, "E"], [30, 12, 9, 8, "W"]];
  for (const [x, z, w, d, side] of houses) {
    const dd = side === "S" || side === "N" ? w : d; b.building(x, z, w, d, 3.8, "adobe", "roof", [{ side, at: dd / 2 - 1.5 }, { side: side === "S" ? "E" : "S", at: 2 }], true);
    b.crate(x - w / 4, z, 1.1); if (w > 10) b.box(x + w / 4, z + 1, 2, 1, 0.9, "crate");
  }
  // fuel station
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) b.cyl(26 + sx * 4, -6 + sz * 3, 0.3, 4.5, "metal", 0, true, 8);
  b.boxMM(21.5, -10, 30.5, -2, 0.4, "metal", 4.5); b.box(26, -6, 1, 4, 1.3, "dark"); b.occ.push([21, -11, 31, -1]);
  b.car(26, -14, true, "car3");
  // watchtowers
  for (const sx of [-1, 1]) { const tx = sx * 30, tz = -3; b.box(tx, tz, 3.4, 3.4, 4.8, "stone"); b.boxMM(tx - 1.9, tz - 1.9, tx + 1.9, tz - 1.5, 1, "stone", 4.8); b.boxMM(tx - 1.9, tz + 1.5, tx + 1.9, tz + 1.9, 1, "stone", 4.8); b.boxMM(tx - 1.9, tz - 1.5, tx - 1.5, tz + 1.5, 1, "stone", 4.8); b.boxMM(tx + 1.5, tz - 1.5, tx + 1.9, tz + 1.5, 1, "stone", 4.8);
    if (sx > 0) b.stairs(tx + 1.7 + 12, tz, "W", 12, 2, "stone", 0.4, 1.0); else b.stairs(tx - 1.7 - 12, tz, "E", 12, 2, "stone", 0.4, 1.0);
    b.occ.push([tx - 3, tz - 3, tx + 16 * sx, tz + 3]); }
  // spawn camps
  for (const [sz, k] of [[56, 1], [-56, -1]] as const) { b.sandbags(0, sz - 6 * k, 10); b.sandbags(-14, sz - 4 * k, 6); b.sandbags(14, sz - 4 * k, 6); b.box(-20, sz + 1 * k, 7, 5, 3, "cloth", 0, true); b.box(20, sz + 1 * k, 7, 5, 3, "cloth"); b.occ.push([-24, sz - 5, 24, sz + 5]); }
  // scatter cover
  const types = ["crate", "barrels", "barrier", "car", "sand"]; let n = 0, guard = 0;
  while (n < 46 && guard++ < 500) {
    const x = (b.rnd() - 0.5) * 116, z = (b.rnd() - 0.5) * 116; if (!b.free(x, z, 2.5)) continue;
    if (Math.abs(x) < 4.8) continue; // keep main road clear
    const t = types[(b.rnd() * types.length) | 0]; const ax = b.rnd() > 0.5;
    if (t === "crate") { b.crate(x, z, 0.9 + b.rnd() * 0.8); if (b.rnd() > 0.5) b.crate(x + 1.3, z + 0.3, 1.0); } else if (t === "barrels") b.barrels(x, z); else if (t === "barrier") b.barrier(x, z, ax);
    else if (t === "car") b.car(x, z, ax, b.rnd() > 0.5 ? "car3" : "car2"); else b.sandbags(x, z, 4, ax);
    b.occ.push([x - 2, z - 2, x + 2, z + 2]); n++;
  }
  // far dunes & mesas (decor)
  for (let i = 0; i < 26; i++) { const a = (i / 26) * Math.PI * 2, r = 110 + b.rnd() * 60; b.sphere(Math.cos(a) * r, -2, Math.sin(a) * r, 30 + b.rnd() * 30, "sand", 1.8, 0.45, 1.2); }
  for (let i = 0; i < 9; i++) { const a = (i / 9) * Math.PI * 2 + 0.3, r = 190; b.boxMM(Math.cos(a) * r - 18, Math.sin(a) * r - 12, Math.cos(a) * r + 18, Math.sin(a) * r + 12, 30 + b.rnd() * 20, "rock", 0, false); }
}

// ---------------- MAP 2: ABANDONED CITY ----------------
function city(b: Builder) {
  const H = 56; b.ground("road", 600, 6);
  b.boxMM(-H - 2, -H - 2, H + 2, -H, 6, "concrete"); b.boxMM(-H - 2, H, H + 2, H + 2, 6, "concrete"); b.boxMM(-H - 2, -H, -H, H, 6, "concrete"); b.boxMM(H, -H, H + 2, H, 6, "concrete");
  for (const cz of [-30, 0, 30]) for (const cx of [-30, 0, 30]) b.boxMM(cx - 11, cz - 11, cx + 11, cz + 11, 0.18, "pave", 0, false);
  // crosswalk lines
  for (const c of [-15, 15]) for (let i = -4; i <= 4; i += 2) { for (const o of [-30, 0, 30]) { b.boxMM(c - 3, o + i - 0.4, c + 3, o + i + 0.4, 0.04, "line", 0, false); b.boxMM(o + i - 0.4, c - 3, o + i + 0.4, c + 3, 0.04, "line", 0, false); } }
  // plaza (centre) with monument and fountain
  b.cyl(0, 0, 3, 0.7, "concrete", 0, true, 16); b.cyl(0, 0, 0.9, 6, "stone", 0.7, true, 8); b.box(-7, 0, 0.8, 4, 0.6, "concrete"); b.box(7, 0, 0.8, 4, 0.6, "concrete"); b.box(0, 7, 4, 0.8, 0.6, "concrete"); b.box(0, -7, 4, 0.8, 0.6, "concrete");
  b.box(-6, -6, 2, 2, 1.1, "concrete"); b.box(6, 6, 2, 2, 1.1, "concrete"); b.box(6, -6, 2, 2, 1.1, "concrete"); b.box(-6, 6, 2, 2, 1.1, "concrete"); b.occ.push([-11, -11, 11, 11]);
  // buildings per block
  const defs: [number, number, number, number, number, string][] = [
    [-30, -30, 16, 14, 11, "brick"], [0, -30, 15, 15, 14, "plaster"], [30, -30, 16, 16, 9, "brick"],
    [-30, 0, 15, 16, 12, "plaster"], [30, 0, 16, 15, 10, "brick"], [-30, 30, 16, 16, 4.8, "plaster"], [0, 30, 14, 14, 13, "brick"], [30, 30, 16, 14, 4.8, "brick"],
  ];
  defs.forEach(([x, z, w, d, h, k], i) => {
    const doors = [{ side: (["S", "N", "E", "W"] as const)[i % 4], at: (i % 2 ? w : d) / 2 - 1.5 }, { side: (["E", "W", "N", "S"] as const)[i % 4], at: 3 }, { side: (["N", "S", "W", "E"] as const)[i % 4], at: 4 }];
    b.building(x, z, w, d, h, k, "roof", doors, true, 0.6);
    // interior partitions with doorways
    b.wall(x - w / 2 + 0.6, z + 0.5, x + w / 2 - 0.6, z + 0.5, 3.2, 0.3, "plaster", [{ at: 3, w: 2.6, h: 2.6 }, { at: w - 7, w: 2.6, h: 2.6 }], 0.0);
    b.wall(x - 2, z - d / 2 + 0.6, x - 2, z + 0.5, 3.2, 0.3, "plaster", [{ at: 2.5, w: 2.4, h: 2.6 }]);
    b.box(x + w / 4, z - d / 4, 2.4, 1, 0.9, "crate"); b.box(x - w / 4, z + d / 4, 1.2, 2.6, 1.8, "dark"); b.box(x + w / 4, z + d / 3, 1.5, 1.5, 0.8, "crate");
    if (h < 6) b.stairs(x + w / 2 + 1.5, z - d / 2 + 2, "S", Math.ceil(h / 0.4), 2, "concrete", 0.4, 0.55);
  });
  // street furniture & wrecks
  const spots: [number, number, boolean, string][] = [[-15, -20, false, "car1"], [-15, 6, false, "car2"], [15, -8, false, "car3"], [15, 22, false, "car1"], [-24, -15, true, "car2"], [8, -15, true, "car1"], [22, 15, true, "car3"], [-8, 15, true, "car2"], [-15, 38, false, "car3"], [15, -38, false, "car2"], [-44, 0, false, "car1"], [44, 0, false, "car3"], [0, -46, true, "car2"], [0, 46, true, "car1"]];
  for (const [x, z, ax, k] of spots) { b.car(x, z, ax, k); }
  for (let i = 0; i < 22; i++) { const x = (b.rnd() - 0.5) * 104, z = (b.rnd() - 0.5) * 104; if (!b.free(x, z, 2)) continue; const t = b.rnd(); if (t < 0.35) b.barrier(x, z, b.rnd() > 0.5); else if (t < 0.6) b.box(x, z, 2.2, 1.1, 1.4, "metal"); else if (t < 0.8) b.crate(x, z, 1.2); else b.barrels(x, z); }
  for (let i = -3; i <= 3; i++) { b.lamp(-10.8, i * 15); b.lamp(10.8, i * 15 + 7); }
  // rubble piles
  for (let i = 0; i < 18; i++) { const x = (b.rnd() - 0.5) * 100, z = (b.rnd() - 0.5) * 100; if (!b.free(x, z, 2)) continue; b.box(x, z, 1.8 + b.rnd() * 1.5, 1.2 + b.rnd(), 0.5 + b.rnd() * 0.5, "rock"); }
  // spawn areas: corner barricades
  for (const [sx, sz] of [[-1, 1], [1, -1]]) { b.sandbags(sx * 44, sz * 38, 8); b.sandbags(sx * 38, sz * 44, 8, false); b.box(sx * 51, sz * 51, 6, 3, 2.4, "metal"); }
  // distant skyline
  for (let i = 0; i < 34; i++) { const a = (i / 34) * Math.PI * 2, r = 85 + b.rnd() * 50; const w = 12 + b.rnd() * 16, hh = 25 + b.rnd() * 60, cx = Math.cos(a) * r, cz = Math.sin(a) * r; b.boxMM(cx - w / 2, cz - w / 2, cx + w / 2, cz + w / 2, hh, b.rnd() > 0.5 ? "brick" : "plaster", 0, false); }
}

// ---------------- MAP 3: MOUNTAIN BASE ----------------
function mountain(b: Builder) {
  const H = 62; b.ground("grass", 700, 7);
  b.boxMM(-H - 3, -H - 3, H + 3, -H, 16, "rock"); b.boxMM(-H - 3, H, H + 3, H + 3, 16, "rock"); b.boxMM(-H - 3, -H, -H, H, 16, "rock"); b.boxMM(H, -H, H + 3, H, 16, "rock");
  // river blockers (not blocking bullets) + water
  const gaps = [-26, 0, 26]; let prev = -H;
  for (const g of gaps) { b.boxMM(prev, -4.5, g - 4, 4.5, 5, "rock", -3, true, true); prev = g + 4; } b.boxMM(prev, -4.5, H, 4.5, 5, "rock", -3, true, true);
  const wg = new THREE.PlaneGeometry(H * 2, 9); wg.rotateX(-Math.PI / 2); const wm = new THREE.Mesh(wg, new THREE.MeshLambertMaterial({ map: b.mat("water").map, transparent: true, opacity: 0.85, color: 0x4a90c0 })); wm.position.y = 0.04; (wm.material as THREE.MeshLambertMaterial).map!.repeat.set(30, 3); b.extra.push(wm); b.occ.push([-H, -5, H, 5]);
  for (const g of gaps) {
    b.boxMM(g - 4, -5, g + 4, 5, 0.2, "wood", 0, true); b.boxMM(g - 4, -5, g - 3.8, 5, 1.1, "metal", 0.2); b.boxMM(g + 3.8, -5, g + 4, 5, 1.1, "metal", 0.2);
    for (let z = -4; z <= 4; z += 4) { b.boxMM(g - 4.1, z - 0.15, g - 3.7, z + 0.15, 1.8, "dark", 0.0, false); b.boxMM(g + 3.7, z - 0.15, g + 4.1, z + 0.15, 1.8, "dark", 0.0, false); }
  }
  // north: military facility (Bravo)
  b.building(-28, -34, 22, 14, 8, "metal", "dark", [{ side: "S", at: 8, w: 6 }, { side: "E", at: 4 }, { side: "W", at: 4 }], false, 0.6);
  b.box(-33, -36, 6, 2, 2.2, "crate"); b.box(-22, -38, 3, 3, 1.6, "metal"); b.crate(-26, -31, 1.2);
  b.building(30, -30, 16, 8, 4, "concrete", "roof", [{ side: "S", at: 4 }, { side: "W", at: 2 }], true); b.building(34, -44, 12, 8, 3.8, "concrete", "roof", [{ side: "W", at: 2.5 }, { side: "S", at: 3 }], true);
  b.cyl(0, -38, 1.6, 6, "metal", 0, true, 10); const dish = new THREE.CylinderGeometry(4, 0.4, 1.2, 14); dish.rotateX(Math.PI / 2.6); dish.translate(0, 8, -38); b.push("metal", dish); b.occ.push([-3, -41, 3, -35]);
  for (const sx of [-1, 1]) { const tx = sx * 20, tz = -16; b.box(tx, tz, 3.2, 3.2, 4.6, "wood"); if (sx > 0) b.stairs(tx + 1.6 + 10.8, tz, "W", 12, 2, "wood", 0.4, 0.9); else b.stairs(tx - 1.6 - 10.8, tz, "E", 12, 2, "wood", 0.4, 0.9); b.boxMM(tx - 1.6, tz - 1.6, tx + 1.6, tz - 1.3, 1, "wood", 4.6); b.boxMM(tx - 1.6, tz + 1.3, tx + 1.6, tz + 1.6, 1, "wood", 4.6); b.occ.push([tx - 3, tz - 3, tx + sx * 13, tz + 3]); }
  for (let x = -12; x <= 12; x += 12) b.sandbags(x, -50, 6);
  // south: lodge, barn, bunker (Alpha)
  b.building(30, 30, 14, 10, 4.5, "wood", "roof", [{ side: "N", at: 5.5 }, { side: "W", at: 3 }], true); b.building(-32, 34, 12, 9, 4.5, "wood", "roof", [{ side: "N", at: 4.5 }, { side: "E", at: 3 }], true);
  b.building(0, 38, 10, 6, 3.2, "concrete", "concrete", [{ side: "N", at: 3.5 }], false, 0.7); b.box(0, 34, 3, 1, 1, "concrete");
  for (let x = -12; x <= 12; x += 12) b.sandbags(x, 50, 6);
  for (const [x, z] of [[-8, 14], [10, 18], [-14, -14], [12, -12], [24, 8], [-24, -10], [-36, 12], [38, -10]]) { if (b.rnd() > 0.3) b.crate(x, z, 1.3); else b.barrels(x, z); b.occ.push([x - 2, z - 2, x + 2, z + 2]); }
  // forest & rocks
  let n = 0, guard = 0;
  while (n < 85 && guard++ < 700) {
    const x = (b.rnd() - 0.5) * 124, z = (b.rnd() - 0.5) * 124; if (!b.free(x, z, 2.5) || Math.abs(z) < 7) continue;
    if (Math.abs(x) < 6 && Math.abs(z) < 30) continue; if (Math.abs(z) > 48 && Math.abs(x) < 20) continue;
    b.pine(x, z, 0.8 + b.rnd() * 0.7); b.occ.push([x - 1.5, z - 1.5, x + 1.5, z + 1.5]); n++;
  }
  for (let i = 0; i < 22; i++) { const x = (b.rnd() - 0.5) * 120, z = (b.rnd() - 0.5) * 120; if (!b.free(x, z, 3) || Math.abs(z) < 7) continue; const s = 1.4 + b.rnd() * 2; b.sphere(x, s * 0.45, z, s, "rock", 1, 0.8, 1); b.world.add({ minX: x - s * 0.8, minY: 0, minZ: z - s * 0.8, maxX: x + s * 0.8, maxY: s * 1.1, maxZ: z + s * 0.8 }); b.occ.push([x - s, z - s, x + s, z + s]); }
  // mountains (decor)
  for (let i = 0; i < 24; i++) { const a = (i / 24) * Math.PI * 2 + b.rnd() * 0.2, r = 100 + b.rnd() * 60, hgt = 55 + b.rnd() * 70, rad = 40 + b.rnd() * 30; const cx = Math.cos(a) * r, cz = Math.sin(a) * r; b.cone(cx, cz, rad, hgt, "rock", 0, 7); b.cone(cx, cz, rad * 0.32, hgt * 0.32, "snow", hgt * 0.68, 7); }
}

export function buildMap(id: number, texSize: number, fx: number): MapData {
  const pals: Pal[] = [
    { sand: ["sand", 0xd4b27a, 8], road: ["asphalt", 0x3c3c3e, 6], line: ["concrete", 0xeeeeee, 2], stone: ["plaster", 0xc8a46c, 4], adobe: ["plaster", 0xb8905a, 4], roof: ["concrete", 0xa49a88, 4] },
    { road: ["asphalt", 0x34383c, 6], pave: ["concrete", 0x80858a, 4], line: ["concrete", 0xd8d8d0, 2], brick: ["brick", 0x8a4a3a, 4], plaster: ["plaster", 0x8a8a84, 4], stone: ["concrete", 0x707478, 4], roof: ["concrete", 0x4a4e52, 4], rock: ["rock", 0x6a6a66, 3] },
    { grass: ["grass", 0x4a7a3a, 7], pine: ["grass", 0x1f4a2a, 3], water: ["water", 0x3a6a9a, 6], wood: ["wood", 0x7a5a38, 3], snow: ["snow", 0xf0f4f8, 8], concrete: ["concrete", 0x8a8e90, 4], roof: ["roof", 0x5a4a40, 4], metal: ["metal", 0x6a7480, 3], dark: ["metal", 0x2a2e34, 3], rock: ["rock", 0x7a7a76, 8] },
  ];
  const halves = [64, 56, 62];
  const b = new Builder(pals[id], texSize, halves[id]);
  if (id === 0) desert(b); else if (id === 1) city(b); else mountain(b);
  const group = b.finish(); const H = halves[id];
  const skies: [number, number][] = [[0x4a90d0, 0xf4dcae], [0x2a3238, 0x6c7880], [0x2a6ac8, 0xd0e6f6]];
  const sky = skyDome(skies[id][0], skies[id][1]);
  const sp = (x: number, z: number, yaw: number): Spawn => ({ x, z, yaw });
  let spawns: [Spawn[], Spawn[]]; let zone: { x: number; z: number; r: number };
  if (id === 1) {
    spawns = [[sp(-50, 44, -Math.PI / 4), sp(-46, 49, -Math.PI / 4), sp(-50, 50, -Math.PI / 4), sp(-44, 46, -Math.PI / 4)], [sp(50, -44, (3 * Math.PI) / 4), sp(46, -49, (3 * Math.PI) / 4), sp(50, -50, (3 * Math.PI) / 4), sp(44, -46, (3 * Math.PI) / 4)]];
    zone = { x: 0, z: 0, r: 7 };
  } else {
    const z0 = id === 0 ? 56 : 54;
    spawns = [[-9, -3, 3, 9].map((x) => sp(x, z0, 0)) as Spawn[], [-9, -3, 3, 9].map((x) => sp(x, -z0, Math.PI)) as Spawn[]];
    zone = id === 0 ? { x: 0, z: 10, r: 6 } : { x: 0, z: 0, r: 6.5 };
  }
  const water = group.children.find((c) => (c as THREE.Mesh).material && ((c as THREE.Mesh).material as THREE.MeshLambertMaterial).transparent) as THREE.Mesh | undefined;
  const cfg = [
    { fog: { color: 0xe3cfa4, near: 40, far: 240 }, sun: { color: 0xfff0d0, intensity: 2.0, dir: [-0.5, 0.8, 0.35] as [number, number, number] }, hemi: { sky: 0xbcd8f4, ground: 0xc8a878, intensity: 0.9 }, env: "desert", rain: false },
    { fog: { color: 0x707a82, near: 18, far: 130 }, sun: { color: 0xb8c4d0, intensity: 1.1, dir: [0.4, 0.8, -0.3] as [number, number, number] }, hemi: { sky: 0x8a96a0, ground: 0x4a4e52, intensity: 0.9 }, env: "city", rain: true },
    { fog: { color: 0xc4dcee, near: 60, far: 260 }, sun: { color: 0xfff6e0, intensity: 2.1, dir: [0.4, 0.9, 0.5] as [number, number, number] }, hemi: { sky: 0xb4d4f4, ground: 0x4a6a3a, intensity: 0.9 }, env: "mountain", rain: false },
  ][id];
  void fx; void H;
  return {
    group, world: b.world, half: H, spawns, zone, sky, ...cfg,
    update: (t) => { const m = water?.material as THREE.MeshLambertMaterial | undefined; if (m?.map) m.map.offset.x = t * 0.02; },
    dispose: () => { b.texs.forEach((t) => t.dispose()); b.mats.forEach((m) => m.dispose()); group.traverse((o) => { const m = o as THREE.Mesh; if (m.geometry) m.geometry.dispose(); }); sky.geometry.dispose(); (sky.material as THREE.Material).dispose(); },
  };
}
