// Collision world, ray casting and grid navigation
export interface Box { minX: number; minY: number; minZ: number; maxX: number; maxY: number; maxZ: number; noRay?: boolean; q?: number }

export class World {
  boxes: Box[] = []; cell = 8; grid = new Map<number, Box[]>(); half = 60; qid = 0;
  add(b: Box) { this.boxes.push(b); }
  build() {
    this.grid.clear();
    for (const b of this.boxes) {
      const x0 = Math.floor(b.minX / this.cell), x1 = Math.floor(b.maxX / this.cell), z0 = Math.floor(b.minZ / this.cell), z1 = Math.floor(b.maxZ / this.cell);
      for (let x = x0; x <= x1; x++) for (let z = z0; z <= z1; z++) { const k = x * 4096 + z; let a = this.grid.get(k); if (!a) { a = []; this.grid.set(k, a); } a.push(b); }
    }
  }
  private out: Box[] = [];
  query(x: number, z: number, r: number): Box[] {
    const o = this.out; o.length = 0; const q = ++this.qid; const c = this.cell;
    const x0 = Math.floor((x - r) / c), x1 = Math.floor((x + r) / c), z0 = Math.floor((z - r) / c), z1 = Math.floor((z + r) / c);
    for (let i = x0; i <= x1; i++) for (let j = z0; j <= z1; j++) { const a = this.grid.get(i * 4096 + j); if (a) for (const b of a) if (b.q !== q) { b.q = q; o.push(b); } }
    return o;
  }
  groundAt(x: number, z: number, feet: number, step = 0.6): number {
    let g = 0; const bs = this.query(x, z, 0.3);
    for (const b of bs) if (x > b.minX && x < b.maxX && z > b.minZ && z < b.maxZ && b.maxY <= feet + step && b.maxY > g) g = b.maxY;
    return g;
  }
  // Move a vertical cylinder, resolving against boxes. Returns [x, z]
  resolve(x: number, z: number, feet: number, r: number, h: number, step = 0.6): { x: number; z: number; hit: boolean } {
    let hit = false;
    for (let pass = 0; pass < 3; pass++) {
      const bs = this.query(x, z, r + 0.1);
      for (const b of bs) {
        if (b.maxY <= feet + step || b.minY >= feet + h) continue;
        const cx = Math.max(b.minX, Math.min(x, b.maxX)), cz = Math.max(b.minZ, Math.min(z, b.maxZ));
        let dx = x - cx, dz = z - cz; const d2 = dx * dx + dz * dz;
        if (d2 >= r * r) continue;
        hit = true;
        if (d2 > 1e-8) { const d = Math.sqrt(d2); const pen = r - d; x += (dx / d) * pen; z += (dz / d) * pen; }
        else { // centre inside box: push out along shortest axis
          const l = x - b.minX, rr = b.maxX - x, t = z - b.minZ, bt = b.maxZ - z; const m = Math.min(l, rr, t, bt);
          if (m === l) x = b.minX - r; else if (m === rr) x = b.maxX + r; else if (m === t) z = b.minZ - r; else z = b.maxZ + r;
        }
        dx = 0; dz = 0;
      }
    }
    return { x, z, hit };
  }
  // Slab ray test. Returns distance to first solid hit or maxD
  ray(ox: number, oy: number, oz: number, dx: number, dy: number, dz: number, maxD: number): number {
    let best = maxD;
    const ix = 1 / (dx || 1e-9), iy = 1 / (dy || 1e-9), iz = 1 / (dz || 1e-9);
    for (const b of this.boxes) {
      if (b.noRay) continue;
      let t1 = (b.minX - ox) * ix, t2 = (b.maxX - ox) * ix; let tn = Math.min(t1, t2), tf = Math.max(t1, t2);
      t1 = (b.minY - oy) * iy; t2 = (b.maxY - oy) * iy; tn = Math.max(tn, Math.min(t1, t2)); tf = Math.min(tf, Math.max(t1, t2));
      t1 = (b.minZ - oz) * iz; t2 = (b.maxZ - oz) * iz; tn = Math.max(tn, Math.min(t1, t2)); tf = Math.min(tf, Math.max(t1, t2));
      if (tf >= Math.max(tn, 0) && tn < best && tn > 0) best = tn;
      else if (tf >= 0 && tn <= 0 && tf < 0.001) continue;
    }
    return best;
  }
  los(ax: number, ay: number, az: number, bx: number, by: number, bz: number): boolean {
    const dx = bx - ax, dy = by - ay, dz = bz - az; const d = Math.hypot(dx, dy, dz);
    if (d < 0.01) return true;
    return this.ray(ax, ay, az, dx / d, dy / d, dz / d, d) >= d - 0.05;
  }
}

class Heap {
  a: number[] = []; f: Float32Array;
  constructor(f: Float32Array) { this.f = f; }
  push(n: number) { const a = this.a; a.push(n); let i = a.length - 1; while (i > 0) { const p = (i - 1) >> 1; if (this.f[a[p]] <= this.f[a[i]]) break; [a[p], a[i]] = [a[i], a[p]]; i = p; } }
  pop(): number {
    const a = this.a; const top = a[0]; const last = a.pop()!;
    if (a.length) { a[0] = last; let i = 0; for (;;) { const l = 2 * i + 1, r = l + 1; let m = i; if (l < a.length && this.f[a[l]] < this.f[a[m]]) m = l; if (r < a.length && this.f[a[r]] < this.f[a[m]]) m = r; if (m === i) break; [a[m], a[i]] = [a[i], a[m]]; i = m; } }
    return top;
  }
}

export class Nav {
  cs = 1.5; n: number; half: number; blocked: Uint8Array; region: Int32Array;
  g: Float32Array; f: Float32Array; from: Int32Array; closed: Uint8Array;
  constructor(public world: World, half: number) {
    this.half = half; this.n = Math.ceil((half * 2) / this.cs); const N = this.n * this.n;
    this.blocked = new Uint8Array(N); this.g = new Float32Array(N); this.f = new Float32Array(N); this.from = new Int32Array(N); this.closed = new Uint8Array(N); this.region = new Int32Array(N);
    for (let i = 0; i < this.n; i++) for (let j = 0; j < this.n; j++) {
      const x = -half + (i + 0.5) * this.cs, z = -half + (j + 0.5) * this.cs;
      let bl = Math.abs(x) > half - 1 || Math.abs(z) > half - 1;
      if (!bl) {
        for (const b of world.query(x, z, 1.2)) {
          if (b.maxY > 0.65 && b.minY < 1.6 && x > b.minX - 0.5 && x < b.maxX + 0.5 && z > b.minZ - 0.5 && z < b.maxZ + 0.5) { bl = true; break; }
        }
      }
      this.blocked[j * this.n + i] = bl ? 1 : 0;
    }
  }
  idx(x: number, z: number) {
    const i = Math.max(0, Math.min(this.n - 1, Math.floor((x + this.half) / this.cs))), j = Math.max(0, Math.min(this.n - 1, Math.floor((z + this.half) / this.cs)));
    return j * this.n + i;
  }
  pos(id: number): [number, number] { const i = id % this.n, j = (id / this.n) | 0; return [-this.half + (i + 0.5) * this.cs, -this.half + (j + 0.5) * this.cs]; }
  nearestFree(x: number, z: number): number {
    const id = this.idx(x, z); if (!this.blocked[id]) return id;
    const ci = id % this.n, cj = (id / this.n) | 0;
    for (let r = 1; r < 10; r++) for (let di = -r; di <= r; di++) for (let dj = -r; dj <= r; dj++) {
      if (Math.max(Math.abs(di), Math.abs(dj)) !== r) continue;
      const i = ci + di, j = cj + dj; if (i < 0 || j < 0 || i >= this.n || j >= this.n) continue;
      if (!this.blocked[j * this.n + i]) return j * this.n + i;
    }
    return id;
  }
  // flood fill walkable region from a seed; returns ids reachable
  reachable(x: number, z: number): Uint8Array {
    const seen = new Uint8Array(this.n * this.n); const s = this.nearestFree(x, z); const q = [s]; seen[s] = 1;
    while (q.length) { const c = q.pop()!; const i = c % this.n, j = (c / this.n) | 0; for (const [di, dj] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const a = i + di, b = j + dj; if (a < 0 || b < 0 || a >= this.n || b >= this.n) continue; const k = b * this.n + a; if (!seen[k] && !this.blocked[k]) { seen[k] = 1; q.push(k); } } }
    return seen;
  }
  freeLine(ax: number, az: number, bx: number, bz: number): boolean {
    const d = Math.hypot(bx - ax, bz - az); const steps = Math.ceil(d / 0.7);
    for (let i = 1; i <= steps; i++) { const t = i / steps; if (this.blocked[this.idx(ax + (bx - ax) * t, az + (bz - az) * t)]) return false; }
    return true;
  }
  find(sx: number, sz: number, gx: number, gz: number): { x: number; z: number }[] | null {
    const s = this.nearestFree(sx, sz), e = this.nearestFree(gx, gz); const N = this.n;
    if (s === e) return [{ x: gx, z: gz }];
    this.closed.fill(0); this.g.fill(1e9); const [ex, ez] = this.pos(e);
    const heap = new Heap(this.f); this.g[s] = 0; this.f[s] = 0; this.from[s] = -1; heap.push(s);
    const h = (id: number) => { const i = id % N, j = (id / N) | 0; const ei = e % N, ej = (e / N) | 0; const dx = Math.abs(i - ei), dz = Math.abs(j - ej); return (dx + dz + (1.414 - 2) * Math.min(dx, dz)) * this.cs; };
    let found = false, iter = 0;
    while (heap.a.length && iter++ < 7000) {
      const c = heap.pop(); if (this.closed[c]) continue; this.closed[c] = 1;
      if (c === e) { found = true; break; }
      const ci = c % N, cj = (c / N) | 0;
      for (let di = -1; di <= 1; di++) for (let dj = -1; dj <= 1; dj++) {
        if (!di && !dj) continue; const i = ci + di, j = cj + dj; if (i < 0 || j < 0 || i >= N || j >= N) continue;
        const k = j * N + i; if (this.blocked[k] || this.closed[k]) continue;
        if (di && dj && (this.blocked[cj * N + i] || this.blocked[j * N + ci])) continue;
        const ng = this.g[c] + (di && dj ? 1.414 : 1) * this.cs;
        if (ng < this.g[k]) { this.g[k] = ng; this.f[k] = ng + h(k); this.from[k] = c; heap.push(k); }
      }
    }
    if (!found) return null;
    const raw: { x: number; z: number }[] = []; let c = e;
    while (c !== -1 && c !== s) { const [x, z] = this.pos(c); raw.push({ x, z }); c = this.from[c]; }
    raw.reverse(); raw[raw.length - 1] = { x: ex, z: ez };
    // string pulling
    const out: { x: number; z: number }[] = []; let ax = sx, az = sz, i = 0;
    while (i < raw.length) {
      let j = raw.length - 1; while (j > i && !this.freeLine(ax, az, raw[j].x, raw[j].z)) j--;
      out.push(raw[j]); ax = raw[j].x; az = raw[j].z; i = j + 1;
    }
    return out;
  }
}
