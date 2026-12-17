import * as THREE from "three";
import { ACCENT_COLORS, CHARS, COS_MAP, HAIR_COLORS, Look, OUTFIT_COLORS, SKIN_PRESETS, WeaponDef } from "./data";

const geos = new Map<string, THREE.BufferGeometry>();
const mats = new Map<string, THREE.Material>();
export const bx = (w: number, h: number, d: number) => {
  const k = `b${w},${h},${d}`; let g = geos.get(k); if (!g) { g = new THREE.BoxGeometry(w, h, d); geos.set(k, g); } return g;
};
const sp = (r: number, ws = 12, hs = 9, part = false) => {
  const k = `s${r},${ws},${hs},${part}`; let g = geos.get(k);
  if (!g) { g = part ? new THREE.SphereGeometry(r, ws, hs, 0, Math.PI * 2, 0, Math.PI / 2) : new THREE.SphereGeometry(r, ws, hs); geos.set(k, g); } return g;
};
const cy = (r1: number, r2: number, h: number, seg = 10) => {
  const k = `c${r1},${r2},${h},${seg}`; let g = geos.get(k); if (!g) { g = new THREE.CylinderGeometry(r1, r2, h, seg); geos.set(k, g); } return g;
};
export const lm = (c: number, emissive = 0, opacity = 1) => {
  const k = `l${c},${emissive},${opacity}`; let m = mats.get(k);
  if (!m) { m = new THREE.MeshLambertMaterial({ color: c, emissive, transparent: opacity < 1, opacity }); mats.set(k, m); } return m;
};
export const basic = (c: number, opacity = 1) => {
  const k = `m${c},${opacity}`; let m = mats.get(k);
  if (!m) { m = new THREE.MeshBasicMaterial({ color: c, transparent: opacity < 1, opacity, depthWrite: opacity >= 1 }); mats.set(k, m); } return m;
};
const mesh = (g: THREE.BufferGeometry, m: THREE.Material, x = 0, y = 0, z = 0, parent?: THREE.Object3D) => {
  const o = new THREE.Mesh(g, m); o.position.set(x, y, z); if (parent) parent.add(o); return o;
};
const shade = (c: number, f: number) => { const col = new THREE.Color(c); col.multiplyScalar(f); return col.getHex(); };
export const TEAM_COL = [0x2f6bff, 0xff2a3a];

export interface RigState { speed: number; pose: "idle" | "run" | "victory" | "defeat" | "salute"; dead: number; crouch: boolean; armed: boolean }
export interface CharRig {
  group: THREE.Group; body: THREE.Group; head: THREE.Group; armL: THREE.Group; armR: THREE.Group; legL: THREE.Group; legR: THREE.Group;
  torso: THREE.Mesh; gun: THREE.Group | null; muzzle: THREE.Object3D; phase: number;
  update: (t: number, st: RigState) => void;
}

export function buildGun(def: WeaponDef, scope = 0): THREE.Group {
  const g = new THREE.Group(); const L = def.len; const c = def.col; const dark = 0x15171a;
  const add = (geo: THREE.BufferGeometry, col: number, x: number, y: number, z: number, rx = 0) => { const m = mesh(geo, lm(col), x, y, z, g); m.rotation.x = rx; return m; };
  const barrelCyl = (r: number, len: number, z: number, col = dark, y = 0) => { const m = mesh(cy(r, r, len, 8), lm(col), 0, y, z, g); m.rotation.x = Math.PI / 2; return m; };
  let muzzleZ = -L;
  switch (def.sub) {
    case "rifle": case "lmg": case "smg":
      add(bx(0.06, 0.1, L * 0.5), c, 0, 0, -L * 0.22); barrelCyl(0.014, L * 0.45, -L * 0.7); add(bx(0.05, 0.1, L * 0.22), shade(c, 0.8), 0, -0.02, L * 0.2);
      add(bx(0.045, def.sub === "lmg" ? 0.1 : 0.15, 0.07), dark, 0, -0.12, -L * 0.2, 0.15); add(bx(0.04, 0.1, 0.04), dark, 0, -0.09, -0.01, -0.2);
      add(bx(0.03, 0.03, 0.04), dark, 0, 0.065, -L * 0.45); add(bx(0.02, 0.03, 0.02), dark, 0, 0.065, -L * 0.85);
      muzzleZ = -L * 0.93; break;
    case "shotgun":
      add(bx(0.06, 0.09, L * 0.35), c, 0, 0, -L * 0.1); barrelCyl(0.024, L * 0.7, -L * 0.5); add(bx(0.065, 0.06, 0.22), shade(c, 0.7), 0, -0.04, -L * 0.5); add(bx(0.05, 0.11, L * 0.25), shade(c, 0.8), 0, -0.02, L * 0.25);
      muzzleZ = -L * 0.88; break;
    case "sniper": case "dmr":
      add(bx(0.055, 0.1, L * 0.4), c, 0, 0, -L * 0.1); barrelCyl(0.014, L * 0.6, -L * 0.62); add(bx(0.05, 0.12, L * 0.25), shade(c, 0.8), 0, -0.02, L * 0.27);
      add(bx(0.04, 0.13, 0.06), dark, 0, -0.1, -L * 0.1, 0.1); barrelCyl(0.03, 0.22, -0.1, 0x101216, 0.08);
      muzzleZ = -L * 0.93; break;
    case "pistol": case "revolver":
      add(bx(0.04, 0.06, L * 0.9), c, 0, 0.02, -L * 0.3); add(bx(0.035, 0.1, 0.045), dark, 0, -0.04, -0.0, -0.2);
      if (def.sub === "revolver") barrelCyl(0.03, 0.06, -0.05, shade(c, 0.9), 0.015);
      muzzleZ = -L * 0.75; break;
    case "blade": add(bx(0.03, 0.03, 0.12), 0x2a1c14, 0, 0, 0.02); add(bx(0.012, 0.045, L), c, 0, 0.0, -L * 0.5 - 0.04); add(bx(0.07, 0.02, 0.02), dark, 0, 0, -0.04); break;
    case "axe": add(bx(0.03, 0.03, L), 0x4a2c14, 0, 0, -L * 0.4); add(bx(0.015, 0.12, 0.1), c, 0, 0.05, -L * 0.8); break;
    case "sword": add(bx(0.035, 0.035, 0.22), 0x1a1a1a, 0, 0, 0.05); add(bx(0.014, 0.05, L), c, 0, 0, -L * 0.5 - 0.06); add(bx(0.1, 0.015, 0.025), 0xc8a040, 0, 0, -0.06); break;
    case "medkit": add(bx(0.14, 0.1, 0.1), 0xe8e8e8, 0, 0, 0); add(bx(0.06, 0.02, 0.02), c, 0, 0.055, 0); add(bx(0.02, 0.02, 0.06), c, 0, 0.056, 0); break;
    case "armor": case "barrier": add(bx(0.2, 0.2, 0.03), c, 0, 0, 0); break;
    default: mesh(sp(0.05, 10, 8), lm(c), 0, 0, 0, g); mesh(cy(0.012, 0.012, 0.03, 6), lm(0x999999), 0, 0.055, 0, g);
  }
  if (scope && def.scopable) { const sc = scope >= 6 ? 0.2 : 0.14; barrelCyl(0.03 + scope * 0.002, sc, -L * 0.28, 0x0c0e10, 0.1); mesh(sp(0.03, 8, 6), lm(0x66aaff, 0x1a3a66), 0, 0.1, -L * 0.28 - sc / 2 - 0.005, g); }
  const mz = new THREE.Object3D(); mz.position.set(0, 0.01, muzzleZ); g.add(mz); g.userData.muzzle = mz;
  return g;
}

export interface CharOpts { charIdx: number; look: Look; team: 0 | 1 | null; weapon?: WeaponDef | null; bp?: number; scope?: number }

export function buildCharacter(o: CharOpts): CharRig {
  const ch = CHARS[o.charIdx % CHARS.length]; const look = o.look;
  const skin = SKIN_PRESETS[COS_MAP[look.skin]?.v ?? 0];
  const mainC = look.cOutfit > 0 ? OUTFIT_COLORS[look.cOutfit] : skin.main;
  const accent = o.team !== null ? TEAM_COL[o.team] : ACCENT_COLORS[look.cAccent % ACCENT_COLORS.length] ?? skin.accent;
  const pants = shade(mainC, 0.62); const vestC = skin.vest; const hairC = look.cHair >= 0 ? HAIR_COLORS[look.cHair] : ch.hairCol;
  const outfit = COS_MAP[look.outfit]?.v ?? 0, hg = COS_MAP[look.headgear]?.v ?? 0, mask = COS_MAP[look.mask]?.v ?? 0;
  const gl = COS_MAP[look.gloves]?.v ?? 0, bs = COS_MAP[look.bpskin]?.v ?? 0, acc = COS_MAP[look.accessory]?.v ?? 0;
  const skinM = lm(ch.skin), w = ch.w;
  const group = new THREE.Group(); const body = new THREE.Group(); group.add(body); group.scale.setScalar(ch.h);

  // legs
  const mkLeg = (sx: number) => {
    const l = new THREE.Group(); l.position.set(sx * 0.115 * w, 0.9, 0);
    mesh(bx(0.17 * w, 0.8, 0.2), lm(pants), 0, -0.4, 0, l); mesh(bx(0.19 * w, 0.14, 0.3), lm(0x16171a), 0, -0.83, -0.04, l);
    mesh(bx(0.19 * w, 0.1, 0.13), lm(shade(pants, 1.3)), 0, -0.3, -0.11, l);
    body.add(l); return l;
  };
  const legL = mkLeg(-1), legR = mkLeg(1);
  // torso
  const torso = mesh(bx(0.46 * w, 0.6, 0.27), lm(mainC), 0, 1.2, 0, body);
  mesh(bx(0.47 * w, 0.07, 0.28), lm(0x16171a), 0, 0.93, 0, body); mesh(bx(0.05, 0.06, 0.02), lm(0xb0b4bc), 0, 0.93, -0.145, body);
  if (outfit === 1) { mesh(bx(0.5 * w, 0.42, 0.31), lm(vestC), 0, 1.27, 0, body); for (let i = -1; i <= 1; i++) mesh(bx(0.1, 0.12, 0.06), lm(shade(vestC, 1.5)), i * 0.14 * w, 1.15, -0.18, body); }
  if (outfit === 2) { mesh(sp(0.17, 10, 8, true), lm(mainC), 0, 1.5, 0.1, body).rotation.x = -0.9; mesh(bx(0.3 * w, 0.14, 0.04), lm(shade(mainC, 0.8)), 0, 1.05, -0.15, body); }
  if (outfit === 3) { for (const s of [-1, 1]) mesh(bx(0.2, 0.07, 0.25), lm(vestC), s * 0.3 * w, 1.52, 0, body); mesh(bx(0.3, 0.07, 0.2), lm(shade(mainC, 0.7)), 0, 1.53, 0, body); mesh(bx(0.06 * w, 0.4, 0.02), lm(accent), 0, 1.25, -0.145, body); }
  if (outfit === 4) { mesh(bx(0.52 * w, 0.62, 0.32), lm(shade(mainC, 0.9)), 0, 0.64, 0, body); mesh(bx(0.34, 0.08, 0.28), lm(shade(mainC, 0.7)), 0, 1.53, 0.0, body); mesh(bx(0.04, 0.55, 0.02), lm(accent), 0, 0.65, -0.17, body); }
  if (outfit === 5) { mesh(bx(0.4 * w, 0.34, 0.08), lm(0x22262e, 0x0a0a0a), 0, 1.28, -0.17, body); mesh(bx(0.3 * w, 0.03, 0.02), basic(accent), 0, 1.3, -0.215, body); mesh(bx(0.03, 0.3, 0.02), basic(accent), 0, 1.28, -0.215, body); for (const s of [-1, 1]) { mesh(sp(0.11, 8, 6), lm(0x22262e), s * 0.3 * w, 1.5, 0, body); mesh(bx(0.03, 0.2, 0.03), basic(accent), s * 0.1, 1.25, 0.17, body); } }
  // chest team stripe
  mesh(bx(0.3 * w, 0.03, 0.01), basic(accent), 0, 1.05, -0.142, body);
  // head
  const head = new THREE.Group(); head.position.set(0, 1.62, 0); body.add(head);
  mesh(cy(0.06, 0.07, 0.1, 8), skinM, 0, 1.55, 0, body);
  const hs = mesh(sp(0.15, 14, 10), skinM, 0, 0, 0, head); hs.scale.set(0.95 * (ch.female ? 0.95 : 1), 1.1, 1);
  const eyeY = 0.02, ez = -0.138;
  for (const s of [-1, 1]) {
    mesh(bx(0.045, 0.024, 0.01), lm(0xf2f2f2), s * 0.055, eyeY, ez, head); mesh(bx(0.02, 0.022, 0.012), lm(ch.eye), s * 0.055, eyeY, ez - 0.003, head);
    mesh(bx(0.06, 0.012, 0.012), lm(shade(hairC, 0.9)), s * 0.055, eyeY + 0.035, ez, head).rotation.z = s * (ch.female ? 0.15 : -0.12);
  }
  mesh(bx(0.026, 0.05, 0.03), lm(shade(ch.skin, 0.9)), 0, -0.012, ez - 0.012, head);
  mesh(bx(0.06, 0.012, 0.01), lm(ch.lips ? ch.lips : shade(ch.skin, 0.6)), 0, -0.065, ez + 0.005, head);
  if (ch.beard) mesh(bx(0.2, 0.09, 0.1), lm(hairC), 0, -0.085, -0.075, head);
  if (ch.scar) mesh(bx(0.012, 0.07, 0.01), lm(0x9a4a4a), 0.07, -0.02, ez + 0.006, head).rotation.z = 0.5;
  const capCovered = [1, 2, 3, 5, 6, 7].includes(hg);
  const hairM = lm(hairC);
  if (!capCovered && ch.hair !== "mohawk") mesh(sp(ch.hair === "buzz" ? 0.153 : 0.165, 14, 8, true), hairM, 0, 0.005, 0.005, head).scale.set(0.97, 1.1, 1.02);
  switch (ch.hair) {
    case "long": mesh(bx(0.3, 0.42, 0.09), hairM, 0, -0.17, 0.11, head); break;
    case "ponytail": { const t = mesh(bx(0.06, 0.3, 0.06), hairM, 0, -0.12, 0.2, head); t.rotation.x = -0.3; break; }
    case "bun": mesh(sp(0.075, 8, 6), hairM, 0, 0.13, 0.1, head); break;
    case "mohawk": if (hg !== 1 && hg !== 6 && hg !== 7) mesh(bx(0.05, 0.1, 0.3), hairM, 0, 0.16, 0, head); mesh(bx(0.17, 0.02, 0.29), lm(shade(hairC, 0.5)), 0, 0.12, 0, head); break;
    case "bob": mesh(bx(0.33, 0.18, 0.1), hairM, 0, -0.07, 0.11, head); for (const s of [-1, 1]) mesh(bx(0.04, 0.17, 0.2), hairM, s * 0.15, -0.04, 0.04, head); break;
  }
  // headgear
  const hc = shade(mainC, 0.85), hdark = lm(0x1b1e22);
  if (hg === 1) { mesh(sp(0.178, 14, 8, true), lm(vestC), 0, 0.02, 0, head).scale.set(1, 1.05, 1.05); mesh(bx(0.34, 0.03, 0.04), lm(accent), 0, 0.06, -0.15, head); }
  if (hg === 2) { mesh(sp(0.17, 12, 8, true), lm(hc), 0, 0.03, 0, head); mesh(bx(0.22, 0.015, 0.12), lm(hc), 0, 0.03, -0.2, head); }
  if (hg === 3) { const b = mesh(cy(0.2, 0.18, 0.06, 14), lm(0x6a1f26), 0.04, 0.14, 0, head); b.rotation.z = -0.25; mesh(cy(0.18, 0.18, 0.04, 14), lm(0x16171a), 0, 0.09, 0, head); }
  if (hg === 4) { mesh(bx(0.33, 0.07, 0.32), lm(accent), 0, 0.09, 0, head); mesh(bx(0.08, 0.1, 0.04), lm(accent), 0, 0.04, 0.17, head); mesh(sp(0.16, 10, 8, true), lm(accent), 0, 0.1, 0, head); }
  if (hg === 5) { mesh(sp(0.17, 12, 8, true), lm(shade(mainC, 0.9)), 0, 0.04, 0, head); mesh(cy(0.3, 0.3, 0.015, 16), lm(shade(mainC, 0.9)), 0, 0.045, 0, head); }
  if (hg === 6) { mesh(sp(0.19, 14, 9, true), lm(0x30343a), 0, 0.02, 0, head).scale.set(1.05, 1.15, 1.1); for (const s of [-1, 1]) mesh(bx(0.04, 0.16, 0.2), lm(0x30343a), s * 0.17, -0.06, 0.02, head); mesh(bx(0.3, 0.05, 0.05), lm(0x30343a), 0, 0.07, -0.18, head); }
  if (hg === 7) { mesh(sp(0.178, 14, 8, true), lm(0x2a2418), 0, 0.02, 0, head); for (const s of [-1, 1]) { const h = mesh(cy(0.005, 0.04, 0.28, 8), lm(0xe0d4b0), s * 0.15, 0.2, 0, head); h.rotation.z = -s * 0.5; } }
  // masks
  if (mask === 1) mesh(bx(0.27, 0.11, 0.06), lm(0x1b1e22), 0, -0.06, -0.12, head);
  if (mask === 2) { mesh(bx(0.24, 0.16, 0.09), lm(0x2a3028), 0, -0.04, -0.13, head); for (const s of [-1, 1]) mesh(cy(0.035, 0.035, 0.04, 8), lm(0x555a50), s * 0.07, -0.08, -0.2, head).rotation.x = Math.PI / 2; mesh(bx(0.24, 0.05, 0.03), lm(0x0a2a2a, 0x0a3a3a), 0, 0.03, -0.14, head); }
  if (mask === 3) { mesh(bx(0.24, 0.17, 0.05), lm(0xe8e8e0), 0, -0.03, -0.14, head); for (const s of [-1, 1]) mesh(bx(0.05, 0.05, 0.02), lm(0x0a0a0a), s * 0.055, 0.02, -0.168, head); mesh(bx(0.12, 0.025, 0.02), lm(0x222222), 0, -0.09, -0.168, head); }
  if (mask === 4) mesh(bx(0.3, 0.06, 0.05), basic(0x30e0ff, 0.85), 0, 0.025, -0.14, head);
  if (mask === 5) { mesh(bx(0.25, 0.12, 0.06), lm(0xc8a040, 0x2a2008), 0, -0.06, -0.135, head); mesh(bx(0.3, 0.035, 0.05), lm(0xc8a040, 0x3a300a), 0, 0.03, -0.14, head); }
  // accessories
  if (acc === 1) { mesh(bx(0.32, 0.07, 0.05), lm(0x222428), 0, 0.09, -0.14, head); mesh(bx(0.26, 0.05, 0.02), basic(0x3a90ff, 0.9), 0, 0.09, -0.17, head); }
  if (acc === 2) { for (const s of [-1, 1]) mesh(cy(0.05, 0.05, 0.04, 8), lm(0x1b1e22), s * 0.16, 0, 0, head).rotation.z = Math.PI / 2; mesh(bx(0.02, 0.02, 0.1), lm(0x1b1e22), -0.12, -0.05, -0.1, head); }
  if (acc === 3) mesh(cy(0.12, 0.13, 0.09, 10), lm(accent), 0, 1.52, 0, body);
  if (acc === 4) { mesh(bx(0.05, 0.08, 0.01), lm(0xc0c4cc), 0, 1.38, -0.145, body); mesh(bx(0.012, 0.1, 0.01), lm(0x888c94), 0, 1.45, -0.14, body); }
  if (acc === 5) mesh(bx(0.3, 0.05, 0.04), lm(0x08080a), 0, 0.025, -0.145, head);
  // arms
  const gloveColor = gl === 4 ? 0xc8a040 : gl === 3 ? 0x4a4f58 : gl === 1 ? 0x22262a : gl === 2 ? 0x2a2a2a : 0x16171a;
  const mkArm = (sx: number) => {
    const a = new THREE.Group(); a.position.set(sx * (0.3 * w), 1.46, 0);
    mesh(bx(0.14, 0.58, 0.15), lm(mainC), 0, -0.28, 0, a); mesh(bx(0.155, 0.07, 0.165), basic(accent), 0, -0.1, 0, a);
    const glv = mesh(bx(gl === 3 ? 0.17 : 0.14, 0.12, 0.16), lm(gloveColor, gl === 4 ? 0x2a2008 : 0), 0, -0.62, 0, a);
    if (gl === 2) mesh(bx(0.12, 0.05, 0.14), skinM, 0, -0.68, -0.01, a);
    if (gl === 1 || gl === 3) mesh(bx(0.1, 0.03, 0.12), lm(0x6a6f78), 0, -0.56, 0, a);
    void glv; body.add(a); return a;
  };
  const armL = mkArm(-1), armR = mkArm(1);
  // backpack
  const bpl = o.bp ?? 1; const bpc = [0x4a5030, 0x15181e, 0x9a8458, 0x6a1a22, 0xc0c6cf][bs] ?? 0x4a5030;
  const bw = 0.26 + bpl * 0.05, bh = 0.28 + bpl * 0.08, bd = 0.1 + bpl * 0.04;
  mesh(bx(bw, bh, bd), lm(bpc, bs === 4 ? 0x15171a : 0), 0, 1.25, 0.14 + bd / 2, body);
  if (bpl >= 2) mesh(bx(bw * 0.8, 0.12, 0.05), lm(shade(bpc, 0.8)), 0, 1.12, 0.16 + bd, body);
  if (bpl >= 3) for (const s of [-1, 1]) mesh(bx(0.07, 0.2, 0.14), lm(shade(bpc, 0.85)), s * (bw / 2 + 0.04), 1.2, 0.2 + bd / 2, body);
  // gun
  let gun: THREE.Group | null = null; let muzzle: THREE.Object3D = new THREE.Object3D();
  if (o.weapon) {
    gun = buildGun(o.weapon, o.scope ?? 0); gun.position.set(0.12, 1.28, -0.28); body.add(gun); muzzle = gun.userData.muzzle as THREE.Object3D;
  }
  const rig: CharRig = {
    group, body, head, armL, armR, legL, legR, torso, gun, muzzle, phase: Math.random() * 10,
    update(t, st) {
      const ph = t + rig.phase; const armed = st.armed && !!gun;
      const run = st.pose === "run" ? Math.min(1, st.speed) : 0;
      const sw = Math.sin(ph * 9) * 0.9 * run;
      legL.rotation.x = sw; legR.rotation.x = -sw;
      body.position.y = Math.sin(ph * 1.8) * 0.008 + (st.crouch ? -0.25 : 0) + Math.abs(Math.sin(ph * 9)) * 0.03 * run;
      if (st.crouch) { legL.rotation.x -= 0.5; legR.rotation.x -= 0.5; }
      torso.scale.y = 1 + Math.sin(ph * 1.8) * 0.012;
      head.rotation.set(0, Math.sin(ph * 0.6) * (run ? 0.05 : 0.2), 0);
      armL.rotation.set(0, 0, 0); armR.rotation.set(0, 0, 0);
      body.rotation.set(0, 0, 0); group.rotation.x = 0;
      switch (st.pose) {
        case "victory": armL.rotation.set(-2.9 + Math.sin(ph * 6) * 0.25, 0, -0.2); armR.rotation.set(-2.9 + Math.cos(ph * 6) * 0.25, 0, 0.2); body.position.y += Math.abs(Math.sin(ph * 5)) * 0.12; head.rotation.x = -0.2; legL.rotation.x = legR.rotation.x = 0; break;
        case "defeat": head.rotation.x = 0.55; torso.rotation.x = 0.0; body.rotation.x = 0.22; armL.rotation.set(0.15, 0, -0.1); armR.rotation.set(0.15, 0, 0.1); body.position.y -= 0.04; break;
        case "salute": armR.rotation.set(-2.4, 0.3, 0.7); armL.rotation.set(0.05 + Math.sin(ph * 1.8) * 0.03, 0, -0.08); break;
        default:
          if (armed) { armR.rotation.set(-1.35, 0.25, 0); armL.rotation.set(-1.45, -0.45, 0); if (gun) gun.rotation.set(0, 0, 0); }
          else { armL.rotation.set(sw * 0.8 + Math.sin(ph * 1.8) * 0.04, 0, -0.06); armR.rotation.set(-sw * 0.8 - Math.sin(ph * 1.8) * 0.04, 0, 0.06); }
      }
      if (st.dead > 0) { group.rotation.x = Math.min(1, st.dead) * (Math.PI / 2) * 0.98; }
    },
  };
  return rig;
}
