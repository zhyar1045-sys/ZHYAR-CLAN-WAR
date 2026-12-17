import * as THREE from "three";
import { BACKPACK, CHARS, COS_MAP, Look, WEAPON_MAP, WeaponDef, Lang, nm, L3 } from "./data";
import { Diff, Loadout, MatchResult, SaveData } from "./save";
import { Nav, World } from "./world";
import { MapData, Spawn, buildMap } from "./maps";
import { CharRig, TEAM_COL, basic, buildCharacter, buildGun, lm } from "./models";
import { audio } from "./audio";

export interface MatchCfg { map: number; diff: Diff; dur: number; score: number; team: 0 | 1 }
export interface Gfx { shadow: number; texture: number; res: number; fps: number; fx: number; fov: number; sens: number; adsSens: number; invertY: boolean; bob: boolean; shake: boolean }
export interface Input {
  moveX: number; moveY: number; lookDX: number; lookDY: number; fire: boolean; aim: boolean; crouch: boolean; sprint: boolean;
  jump: boolean; reload: boolean; interact: boolean; switchW: boolean; util1: boolean; util2: boolean; slot: number;
}
export const newInput = (): Input => ({ moveX: 0, moveY: 0, lookDX: 0, lookDY: 0, fire: false, aim: false, crouch: false, sprint: false, jump: false, reload: false, interact: false, switchW: false, util1: false, util2: false, slot: -1 });

interface WS { def: WeaponDef; mag: number; reserve: number }
interface Util { def: WeaponDef; n: number }
interface BotAI {
  role: "attack" | "defend" | "flank"; target: Actor | null; visible: boolean; lastSeen: number; reactAt: number; path: { x: number; z: number }[]; pi: number; repathAt: number;
  goal: { x: number; z: number } | null; nextSense: number; strafeDir: number; strafeUntil: number; lx: number; lz: number; stuckT: number; lastKnown: { x: number; z: number; t: number } | null;
  burstUntil: number; pauseUntil: number; throwAt: number; wanderAt: number; blindUntil: number; healUntil: number; lookAt: number; wantYaw: number; px: number; pz: number;
}
export interface Actor {
  id: number; team: 0 | 1; isPlayer: boolean; name: string; charIdx: number; x: number; y: number; z: number; vy: number; yaw: number; pitch: number;
  hp: number; armor: number; alive: boolean; respawnAt: number; prot: number; crouch: boolean; speed: number; grounded: boolean;
  slots: (WS | null)[]; cur: number; utils: Util[]; reloadEnd: number; nextFire: number; swingT: number;
  kills: number; deaths: number; hs: number; dmg: number; melee: number; nade: number; streak: number; best: number;
  barrier: number; stim: number; zoneT?: number; spot: [number, number]; rig: CharRig | null; label: THREE.Sprite | null; ai: BotAI | null; stepT: number; hitAt: number; ownerNade: number;
}
interface Proj { kind: string; x: number; y: number; z: number; vx: number; vy: number; vz: number; fuse: number; owner: Actor; mesh: THREE.Mesh; wid: string }
interface LootItem { wid: string; mag: number; reserve: number; util: number; taken: boolean }
interface Loot { id: number; x: number; y: number; z: number; until: number; items: LootItem[]; mesh: THREE.Group }
interface Smoke { x: number; y: number; z: number; r: number; until: number; mesh: THREE.Group }

export interface HudNote { id: number; key: string; arg?: string; kind: "info" | "good" | "bad" | "hs" }
export interface FeedItem { id: number; t: number; k: string; v: string; kt: number; vt: number; w: string; hs: boolean }
export interface HudState {
  phase: "countdown" | "live" | "ended"; countdown: number; timeLeft: number; scores: [number, number]; limit: number; team: number;
  hp: number; armor: number; weapon: { id: string; mag: number; reserve: number; reloading: boolean; pct: number; melee: boolean; slot: number };
  slots: { id: string | null; mag: number; reserve: number }[]; utils: { id: string; n: number }[];
  squad: { name: string; hp: number; alive: boolean; kills: number; deaths: number; me: boolean; char: number }[];
  feed: FeedItem[]; notes: HudNote[]; loot: { id: number; left: number; rows: { idx: number; wid: string; mode: "ammo" | "swap" | "util"; amount: number }[] } | null;
  hit: number; hitHead: boolean; dmgAngle: number; dmgT: number; flash: number; dead: number; scope: number; scoped: boolean; zone: { owner: number; inside: boolean };
  mags: number; magCap: number; bp: number; streak: number; winner: number; kills: number; deaths: number; reload: boolean; interactHint: boolean; crouch: boolean; sprint: boolean; aim: boolean;
}

const DIFFS = {
  easy: { react: 1.0, spread: 0.07, speed: 0.7, vision: 42, fov: 1.7, dmg: 0.55, team: 0.25, turn: 2.2, strafe: 0.2, nade: 0, burst: [0.3, 0.7, 0.5, 1.1] },
  medium: { react: 0.55, spread: 0.036, speed: 0.88, vision: 62, fov: 2.0, dmg: 0.8, team: 0.6, turn: 3.6, strafe: 0.65, nade: 0.01, burst: [0.5, 1.0, 0.3, 0.7] },
  hard: { react: 0.22, spread: 0.016, speed: 1.0, vision: 85, fov: 2.4, dmg: 1.0, team: 1.0, turn: 6, strafe: 1.0, nade: 0.035, burst: [0.7, 1.4, 0.15, 0.4] },
} as const;
const BOT_NAMES: L3[] = [["Aram", "ئارام", "ئارام"], ["Bahar", "بهار", "بەهار"], ["Cyrus", "کوروش", "کورۆش"], ["Dilan", "دیلان", "دیلان"], ["Evin", "اوین", "ئێڤین"], ["Farhad", "فرهاد", "فەرهاد"], ["Gulan", "گولان", "گوڵان"], ["Hemin", "همین", "هێمن"], ["Ilya", "ایلیا", "ئیلیا"], ["Jivan", "ژیوان", "ژیوان"], ["Karwan", "کاروان", "کاروان"], ["Lana", "لانا", "لانا"], ["Nima", "نیما", "نیما"], ["Ronak", "رونک", "ڕۆناک"], ["Sina", "سینا", "سینا"], ["Tara", "تارا", "تارا"]];
const EYE = 1.6, H_BODY = 1.75;
const rnd = Math.random;
const clamp = (v: number, a: number, b: number) => Math.max(a, Math.min(b, v));
const angDiff = (a: number, b: number) => { let d = b - a; while (d > Math.PI) d -= Math.PI * 2; while (d < -Math.PI) d += Math.PI * 2; return d; };

export class Match {
  renderer: THREE.WebGLRenderer; scene = new THREE.Scene(); camera: THREE.PerspectiveCamera; map: MapData; world: World; nav: Nav;
  input = newInput(); actors: Actor[] = []; player!: Actor; projs: Proj[] = []; loots: Loot[] = []; smokes: Smoke[] = []; lootId = 1;
  simTime = 0; phase: "countdown" | "live" | "ended" = "countdown"; cdTime = 3.2; scores: [number, number] = [0, 0]; winner = -1; endAt = 0; ended = false;
  paused = false; raf = 0; last = 0; lastRender = 0; hudAcc = 0; disposed = false; D: (typeof DIFFS)[Diff];
  feed: FeedItem[] = []; notes: HudNote[] = []; nid = 1; hitT = 0; hitHead = false; dmgAngle = 0; dmgT = 0; flash = 0; shake = 0;
  vm = new THREE.Group(); vmGun: THREE.Group | null = null; vmCur = ""; kick = 0; swing = 0; reloadAnim = 0; switchAnim = 1; bobT = 0; recoilPitch = 0; fovNow = 60;
  sun: THREE.DirectionalLight; rain: THREE.LineSegments | null = null; tracers: { m: THREE.Mesh; t: number }[] = []; sparks: { m: THREE.Mesh; t: number }[] = []; tIdx = 0; sIdx = 0;
  flashMesh: THREE.Mesh; muzzleT = 0; zoneOwner = -1; zoneDisc: THREE.Mesh; zoneTick = 0; baseMini: HTMLCanvasElement | null = null; intel: [Map<number, { x: number; z: number; t: number }>, Map<number, { x: number; z: number; t: number }>] = [new Map(), new Map()];
  wps: { x: number; z: number }[] = []; reach!: Uint8Array; countSec = -1; lastStreak = 0; fxColor = 0xffe9a0; keyHandlers: (() => void)[] = []; lang: Lang;
  pstats = { shots: 0, hits: 0 }; stateCb: (s: HudState) => void; endCb: (r: MatchResult, extra: { shots: number; hits: number }) => void; textures: THREE.Texture[] = [];

  constructor(public canvas: HTMLCanvasElement, public cfg: MatchCfg, public save: SaveData, public gfx: Gfx, onHud: (s: HudState) => void, onEnd: (r: MatchResult, e: { shots: number; hits: number }) => void) {
    this.stateCb = onHud; this.endCb = onEnd; this.D = DIFFS[cfg.diff]; this.lang = save.settings.lang;
    const RF = (globalThis as unknown as { __zhyarGL?: typeof THREE.WebGLRenderer }).__zhyarGL ?? THREE.WebGLRenderer; // test hook allows headless simulation
    this.renderer = new RF({ canvas, antialias: gfx.res >= 1, powerPreference: "high-performance", alpha: false });
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2) * gfx.res);
    this.renderer.shadowMap.enabled = gfx.shadow > 0; this.renderer.shadowMap.type = gfx.shadow > 1 ? THREE.PCFSoftShadowMap : THREE.PCFShadowMap;
    const texSize = [64, 128, 256][gfx.texture] ?? 128;
    this.map = buildMap(cfg.map, texSize, gfx.fx); this.world = this.map.world; this.nav = new Nav(this.world, this.map.half);
    const m = this.map; this.scene.background = new THREE.Color(m.fog.color); this.scene.fog = new THREE.Fog(m.fog.color, m.fog.near, gfx.fx === 0 ? m.fog.far * 0.7 : m.fog.far);
    this.scene.add(m.group); this.scene.add(m.sky);
    this.scene.add(new THREE.HemisphereLight(m.hemi.sky, m.hemi.ground, m.hemi.intensity * 0.6));
    this.sun = new THREE.DirectionalLight(m.sun.color, m.sun.intensity * 0.5); this.scene.add(this.sun, this.sun.target);
    if (gfx.shadow > 0) { const s = this.sun.shadow; s.mapSize.set(gfx.shadow > 1 ? 2048 : 1024, gfx.shadow > 1 ? 2048 : 1024); const c = s.camera; c.left = -34; c.right = 34; c.top = 34; c.bottom = -34; c.near = 1; c.far = 160; s.bias = -0.0006; this.sun.castShadow = true; }
    this.camera = new THREE.PerspectiveCamera(60, 16 / 9, 0.05, 800); this.scene.add(this.camera); this.camera.add(this.vm); this.vm.position.set(0.2, -0.2, -0.4);
    this.fovNow = gfx.fov * 0.8; this.camera.fov = this.fovNow;
    const fxItem = COS_MAP[save.looks[save.charIdx].fx]; this.fxColor = fxItem?.col ?? 0xffe9a0;
    this.flashMesh = new THREE.Mesh(new THREE.PlaneGeometry(0.12, 0.12), new THREE.MeshBasicMaterial({ color: 0xffd080, transparent: true, opacity: 0.95, depthWrite: false })); this.flashMesh.visible = false; this.vm.add(this.flashMesh);
    // zone marker
    this.zoneDisc = new THREE.Mesh(new THREE.CylinderGeometry(m.zone.r, m.zone.r, 0.15, 32, 1, true), new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.18, side: THREE.DoubleSide, depthWrite: false }));
    this.zoneDisc.position.set(m.zone.x, 0.07, m.zone.z); this.scene.add(this.zoneDisc);
    const ring = new THREE.Mesh(new THREE.RingGeometry(m.zone.r - 0.25, m.zone.r, 40), new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.6, side: THREE.DoubleSide, depthWrite: false })); ring.rotation.x = -Math.PI / 2; ring.position.set(m.zone.x, 0.09, m.zone.z); this.zoneDisc.add(ring); ring.position.set(0, 0.02, 0);
    // pools
    const tg = new THREE.BoxGeometry(0.025, 0.025, 1);
    for (let i = 0; i < 28; i++) { const mm = new THREE.Mesh(tg, new THREE.MeshBasicMaterial({ color: this.fxColor, transparent: true, opacity: 0.8 })); mm.visible = false; this.scene.add(mm); this.tracers.push({ m: mm, t: 0 }); }
    const sg = new THREE.SphereGeometry(0.08, 6, 4);
    for (let i = 0; i < 24; i++) { const mm = new THREE.Mesh(sg, new THREE.MeshBasicMaterial({ color: 0xffd9a0, transparent: true, opacity: 0.9 })); mm.visible = false; this.scene.add(mm); this.sparks.push({ m: mm, t: 0 }); }
    if (m.rain && gfx.fx > 0) this.makeRain(gfx.fx > 1 ? 420 : 220);
    this.analyzeNav(); this.createActors();
    audio.resume(); audio.startMusic("battle"); audio.startEnv(m.env);
    this.bindKeys(); this.resize();
    this.last = performance.now(); this.loop = this.loop.bind(this); this.raf = requestAnimationFrame(this.loop);
    this.emitHud();
  }

  // ---------- setup ----------
  makeRain(n: number) {
    const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.BufferAttribute(new Float32Array(n * 6), 3));
    this.rain = new THREE.LineSegments(g, new THREE.LineBasicMaterial({ color: 0xaab8c8, transparent: true, opacity: 0.35, fog: false })); this.rain.frustumCulled = false; this.scene.add(this.rain);
    const p = g.attributes.position as THREE.BufferAttribute; for (let i = 0; i < n; i++) { const x = (rnd() - 0.5) * 40, y = rnd() * 22, z = (rnd() - 0.5) * 40; p.setXYZ(i * 2, x, y, z); p.setXYZ(i * 2 + 1, x + 0.1, y - 0.7, z); }
  }
  analyzeNav() {
    const sp = this.map.spawns[0][0]; this.reach = this.nav.reachable(sp.x, sp.z); const N = this.nav.n;
    for (let k = 0; k < N * N; k += 7) if (this.reach[k] && !this.nav.blocked[k]) { const [x, z] = this.nav.pos(k); if (Math.hypot(x, z) < this.map.half - 4) this.wps.push({ x, z }); }
    if (this.wps.length < 10) this.wps.push({ x: 0, z: 0 });
  }
  pickWeapon(ids: string[]) { return WEAPON_MAP[ids[(rnd() * ids.length) | 0]]; }
  mkWS(def: WeaponDef, bp = 3): WS { return { def, mag: def.mag, reserve: Math.min(def.mags, 99) * def.mag * (bp >= 3 ? 1 : 1) }; }
  fitReserves(a: Actor, cap: number) {
    const guns = a.slots.filter((s): s is WS => !!s && s.def.mag > 0);
    let total = guns.reduce((t, s) => t + s.reserve / s.def.mag, 0);
    while (total > cap) { const big = guns.reduce((p, s) => (s.reserve / s.def.mag > p.reserve / p.def.mag ? s : p), guns[0]); big.reserve = Math.max(0, big.reserve - big.def.mag); total -= 1; }
  }
  loadoutFor(a: Actor) {
    const bp = this.save.backpack;
    if (a.isPlayer) {
      const lo: Loadout = this.save.loadout;
      a.slots = [lo.primary, lo.secondary, lo.sidearm, lo.melee].map((id) => this.mkWS(WEAPON_MAP[id]));
      const ub = BACKPACK[bp].util; a.utils = [lo.util1, lo.util2].map((id) => ({ def: WEAPON_MAP[id], n: WEAPON_MAP[id].charges + ub }));
      this.fitReserves(a, BACKPACK[bp].mags);
    } else {
      const d = this.cfg.diff;
      const prim = d === "easy" ? ["vx7", "kr12", "vx7"] : d === "medium" ? ["vx7", "kr12", "ph9", "fk2"] : ["kr12", "ph9", "fk2", "hz1", "ti5", "lg1"];
      const sec = d === "easy" ? ["vp5", "hn9"] : ["vp5", "hn9", "br12", "tp4"];
      a.slots = [this.pickWeapon(prim), this.pickWeapon(sec), this.pickWeapon(["sp9", "jd4"]), WEAPON_MAP.rb1].map((w) => this.mkWS(w));
      a.utils = [{ def: WEAPON_MAP.pg1, n: d === "easy" ? 0 : 2 }, { def: WEAPON_MAP.mk1, n: 2 }];
    }
    a.cur = 0; a.reloadEnd = 0;
  }
  lookFor(i: number, team: 0 | 1): Look {
    const l: Look = { ...this.save.looks[i % 6] };
    l.cOutfit = team === 0 ? 3 : 5; l.cHair = -1; l.outfit = ["of0", "of1", "of2", "of3", "of4"][(i + team) % 5]; l.headgear = ["hg1", "hg2", "hg6", "hg1", "hg3", "hg1"][i % 6]; l.mask = ["mk0", "mk1", "mk2", "mk0", "mk3", "mk0"][i % 6]; l.skin = "sk0"; l.accessory = ["ac0", "ac1", "ac2", "ac0", "ac4", "ac3"][i % 6]; l.gloves = ["gl0", "gl1", "gl3"][i % 3];
    return l;
  }
  createActors() {
    const names = [...BOT_NAMES].sort(() => rnd() - 0.5); let ni = 0; let id = 0;
    for (const team of [0, 1] as const) {
      for (let k = 0; k < 4; k++) {
        const isPlayer = team === this.cfg.team && k === 0; const chIdx = isPlayer ? this.save.charIdx : (k + team * 2 + (rnd() * 6 | 0)) % 6;
        const a: Actor = {
          id: id++, team, isPlayer, name: isPlayer ? this.save.name || "Player" : nm(names[ni++], this.lang), charIdx: chIdx, x: 0, y: 0, z: 0, vy: 0, yaw: 0, pitch: 0, hp: 100, armor: 0, alive: true, respawnAt: 0, prot: 0,
          crouch: false, speed: 0, grounded: true, slots: [], cur: 0, utils: [], reloadEnd: 0, nextFire: 0, swingT: 0, kills: 0, deaths: 0, hs: 0, dmg: 0, melee: 0, nade: 0, streak: 0, best: 0, barrier: 0, stim: 0, spot: [0, 0],
          rig: null, label: null, ai: null, stepT: 0, hitAt: 0, ownerNade: 0,
        };
        this.loadoutFor(a);
        if (!isPlayer) {
          a.ai = { role: (["defend", "attack", "flank", "attack"] as const)[k % 4], target: null, visible: false, lastSeen: 0, reactAt: 0, path: [], pi: 0, repathAt: 0, goal: null, nextSense: rnd(), strafeDir: 1, strafeUntil: 0, lx: 0, lz: 0, stuckT: 0, lastKnown: null, burstUntil: 0, pauseUntil: 0, throwAt: 0, wanderAt: 0, blindUntil: 0, healUntil: 0, lookAt: 0, wantYaw: 0, px: 0, pz: 0 };
          const look = this.lookFor(chIdx, team);
          a.rig = buildCharacter({ charIdx: chIdx, look, team, weapon: a.slots[0]!.def, bp: 1 + (rnd() * 3 | 0) }); this.scene.add(a.rig.group);
          if (team === this.cfg.team) { a.label = this.makeLabel(a.name, team); this.scene.add(a.label); }
        } else this.player = a;
        this.actors.push(a); this.spawn(a, true);
      }
    }
  }
  makeLabel(text: string, team: number) {
    const cv = document.createElement("canvas"); cv.width = 256; cv.height = 64; const g = cv.getContext("2d")!; g.font = "bold 30px sans-serif"; g.textAlign = "center"; g.fillStyle = "rgba(0,0,0,0.55)"; g.fillRect(40, 10, 176, 44);
    g.fillStyle = team === 0 ? "#6aa0ff" : "#ff6a78"; g.fillText(text, 128, 43); const t = new THREE.CanvasTexture(cv); this.textures.push(t);
    const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: t, depthTest: false, transparent: true })); s.scale.set(1.4, 0.35, 1); s.renderOrder = 10; return s;
  }
  spawn(a: Actor, first = false) {
    const list: Spawn[] = this.map.spawns[a.team]; let best = list[0], bd = -1;
    for (let i = 0; i < 6; i++) { const s = list[(rnd() * list.length) | 0]; let md = 99; for (const o of this.actors) if (o !== a && o.alive) md = Math.min(md, Math.hypot(o.x - s.x, o.z - s.z)); if (md > bd) { bd = md; best = s; } }
    a.x = best.x + (rnd() - 0.5) * 1.5; a.z = best.z + (rnd() - 0.5) * 1.5; a.y = this.world.groundAt(a.x, a.z, 0.5); a.yaw = best.yaw; a.pitch = 0; a.vy = 0;
    if (this.nav.blocked[this.nav.idx(a.x, a.z)]) { const [fx, fz] = this.nav.pos(this.nav.nearestFree(a.x, a.z)); a.x = fx; a.z = fz; }
    const r = this.world.resolve(a.x, a.z, a.y, 0.4, H_BODY); a.x = r.x; a.z = r.z;
    a.hp = 100; a.armor = 0; a.alive = true; a.prot = this.simTime + (first ? 4 : 2.5); a.barrier = 0; a.stim = 0; a.crouch = false;
    if (!first) { const keep = a.utils.map((u) => u.n); this.loadoutFor(a); a.utils.forEach((u, i) => { if (!a.isPlayer) u.n = Math.max(u.n, keep[i] > 0 ? 1 : 0); }); }
    if (a.rig) { a.rig.group.visible = true; a.rig.group.rotation.x = 0; }
    if (a.label) a.label.visible = true;
    if (a.ai) { a.ai.target = null; a.ai.lastKnown = null; a.ai.path = []; a.ai.goal = null; a.ai.visible = false; }
    if (a.isPlayer) { this.input.aim = false; this.setVm(true); this.recoilPitch = 0; }
  }

  // ---------- events / hud ----------
  note(key: string, kind: HudNote["kind"] = "info", arg?: string) { const id = this.nid++; this.notes.push({ id, key, kind, arg }); this.noteTimes.set(id, performance.now()); if (this.notes.length > 4) this.notes.shift(); }
  noteTimes = new Map<number, number>();
  emitHud() {
    const p = this.player; const now = performance.now(); this.notes = this.notes.filter((n) => now - (this.noteTimes.get(n.id) ?? now) < 3200);
    this.feed = this.feed.filter((f) => now - f.t < 5000);
    const ws = p.slots[p.cur]; const def = ws?.def ?? WEAPON_MAP.rb1; const rl = p.reloadEnd > this.simTime;
    const mags = p.slots.reduce((t, s) => t + (s && s.def.mag > 0 ? s.reserve / s.def.mag : 0), 0);
    // nearby loot
    let loot: HudState["loot"] = null;
    for (const l of this.loots) if (Math.hypot(l.x - p.x, l.z - p.z) < 3 && p.alive) {
      const rows: NonNullable<HudState["loot"]>["rows"] = [];
      l.items.forEach((it, idx) => {
        if (it.taken) return; const d = WEAPON_MAP[it.wid];
        if (it.util) rows.push({ idx, wid: it.wid, mode: "util", amount: it.util });
        else { const mine = p.slots.find((s) => s && s.def.id === it.wid); if (d.mag === 0 && mine) return; rows.push({ idx, wid: it.wid, mode: mine ? "ammo" : "swap", amount: it.reserve + it.mag }); }
      });
      loot = { id: l.id, left: Math.max(0, l.until - this.simTime), rows }; break;
    }
    const scopeV = this.scopeLevel(p);
    const st: HudState = {
      phase: this.phase, countdown: Math.max(0, this.cdTime), timeLeft: Math.max(0, this.cfg.dur * 60 - this.simTime), scores: [...this.scores], limit: this.cfg.score, team: this.cfg.team,
      hp: Math.max(0, Math.round(p.hp)), armor: Math.round(p.armor), weapon: { id: def.id, mag: ws?.mag ?? 0, reserve: ws?.reserve ?? 0, reloading: rl, pct: rl ? 1 - (p.reloadEnd - this.simTime) / def.reload : 0, melee: def.mag === 0, slot: p.cur },
      slots: p.slots.map((s) => ({ id: s?.def.id ?? null, mag: s?.mag ?? 0, reserve: s?.reserve ?? 0 })), utils: p.utils.map((u) => ({ id: u.def.id, n: u.n })),
      squad: this.actors.filter((a) => a.team === p.team).map((a) => ({ name: a.name, hp: Math.max(0, Math.round(a.hp)), alive: a.alive, kills: a.kills, deaths: a.deaths, me: a.isPlayer, char: a.charIdx })),
      feed: this.feed, notes: this.notes, loot, hit: now - this.hitT < 220 ? 1 : 0, hitHead: this.hitHead, dmgAngle: this.dmgAngle, dmgT: clamp(1 - (now - this.dmgT) / 900, 0, 1), flash: this.flash,
      dead: p.alive ? 0 : Math.max(0, p.respawnAt - this.simTime), scope: scopeV, scoped: this.input.aim && scopeV >= 4 && p.alive && def.scopable, zone: { owner: this.zoneOwner, inside: Math.hypot(p.x - this.map.zone.x, p.z - this.map.zone.z) < this.map.zone.r },
      mags: Math.ceil(mags), magCap: BACKPACK[this.save.backpack].mags, bp: this.save.backpack, streak: p.streak, winner: this.winner, kills: p.kills, deaths: p.deaths, reload: rl,
      interactHint: !!loot, crouch: this.input.crouch, sprint: this.input.sprint, aim: this.input.aim,
    };
    this.stateCb(st);
  }
  scopeLevel(a: Actor) { const d = a.slots[a.cur]?.def; return d && d.scopable ? this.save.scope : 1; }
  addFeed(k: Actor, v: Actor, w: string, hs: boolean) { this.feed.push({ id: this.nid++, t: performance.now(), k: k.name, v: v.name, kt: k.team, vt: v.team, w, hs }); if (this.feed.length > 5) this.feed.shift(); }
  spatial(x: number, z: number) { const p = this.player; const dx = x - p.x, dz = z - p.z; const d = Math.hypot(dx, dz) || 1; const rx = Math.cos(p.yaw), rz = -Math.sin(p.yaw); return { g: 1 / (1 + d / 14), pan: clamp((dx * rx + dz * rz) / d, -1, 1) * 0.8, d }; }

  // ---------- input ----------
  bindKeys() {
    const down = new Set<string>();
    const upd = () => { const i = this.input; i.moveX = (down.has("KeyD") ? 1 : 0) - (down.has("KeyA") ? 1 : 0); i.moveY = (down.has("KeyW") ? 1 : 0) - (down.has("KeyS") ? 1 : 0); };
    const kd = (e: KeyboardEvent) => {
      if (e.repeat) return; down.add(e.code); const i = this.input;
      if (e.code === "Space") i.jump = true; if (e.code === "KeyR") i.reload = true; if (e.code === "KeyE") i.interact = true; if (e.code === "KeyQ") i.switchW = true;
      if (e.code === "KeyF") i.util1 = true; if (e.code === "KeyG") i.util2 = true; if (e.code === "ControlLeft" || e.code === "KeyC") i.crouch = !i.crouch; if (e.code === "ShiftLeft") { i.sprint = true; this.kbSprint = true; }
      if (e.code.startsWith("Digit")) { const n = Number(e.code.slice(5)); if (n >= 1 && n <= 4) i.slot = n - 1; } upd();
    };
    const ku = (e: KeyboardEvent) => { down.delete(e.code); if (e.code === "ShiftLeft") { this.input.sprint = false; this.kbSprint = false; } upd(); };
    const mm = (e: MouseEvent) => { if (document.pointerLockElement === this.canvas) { this.input.lookDX += e.movementX; this.input.lookDY += e.movementY; } };
    const md = (e: MouseEvent) => { if (document.pointerLockElement !== this.canvas) { this.canvas.requestPointerLock?.(); return; } if (e.button === 0) this.input.fire = true; if (e.button === 2) this.input.aim = !this.input.aim; };
    const mu = (e: MouseEvent) => { if (e.button === 0) this.input.fire = false; };
    const cm = (e: Event) => e.preventDefault();
    window.addEventListener("keydown", kd); window.addEventListener("keyup", ku); window.addEventListener("mousemove", mm); this.canvas.addEventListener("mousedown", md); window.addEventListener("mouseup", mu); this.canvas.addEventListener("contextmenu", cm);
    this.keyHandlers.push(() => { window.removeEventListener("keydown", kd); window.removeEventListener("keyup", ku); window.removeEventListener("mousemove", mm); this.canvas.removeEventListener("mousedown", md); window.removeEventListener("mouseup", mu); this.canvas.removeEventListener("contextmenu", cm); if (document.pointerLockElement === this.canvas) document.exitPointerLock?.(); });
  }
  resize() {
    const w = this.canvas.clientWidth || 640, h = this.canvas.clientHeight || 360; this.renderer.setSize(w, h, false); this.camera.aspect = w / h; this.camera.updateProjectionMatrix();
  }
  setPaused(p: boolean) { this.paused = p; if (!p) this.last = performance.now(); }
  selectSlot(i: number) { const p = this.player; if (i < 0 || i > 3 || i === p.cur || !p.slots[i] || !p.alive) return; p.cur = i; p.reloadEnd = 0; this.switchAnim = 0; this.setVm(); audio.ui("tab"); }

  // ---------- viewmodel ----------
  setVm(force = false) {
    const p = this.player; const ws = p.slots[p.cur]; if (!ws) return; const key = ws.def.id + this.save.scope;
    if (!force && key === this.vmCur) return; this.vmCur = key;
    if (this.vmGun) { this.vm.remove(this.vmGun); }
    const g = new THREE.Group(); const gun = buildGun(ws.def, this.save.scope); g.add(gun);
    const glove = lm(0x1a1c20), skin = lm(CHARS[p.charIdx].skin);
    const rh = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.07, 0.1), glove); rh.position.set(0, -0.08, 0.02); g.add(rh);
    if (ws.def.mag > 0 || ws.def.sub === "grenade") { const lh = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.07, 0.1), glove); lh.position.set(0, -0.045, -ws.def.len * 0.38); g.add(lh); const arm = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.06, 0.4), skin); arm.position.set(-0.02, -0.1, -ws.def.len * 0.38 + 0.25); arm.rotation.x = 0.2; g.add(arm); }
    const arm2 = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.07, 0.4), skin); arm2.position.set(0.02, -0.12, 0.22); g.add(arm2);
    g.userData.muzzle = gun.userData.muzzle; this.vm.add(g); this.vmGun = g; const mz = gun.userData.muzzle as THREE.Object3D; this.flashMesh.position.set(0, 0.01, mz.position.z - 0.06); g.add(this.flashMesh);
    if (ws.def.mag === 0) g.rotation.set(0.3, 0, 0);
  }

  // ---------- combat ----------
  eyePos(a: Actor) { return a.y + (a.crouch ? 1.05 : EYE); }
  bodyH(a: Actor) { return a.crouch ? 1.2 : H_BODY; }
  rayActors(ox: number, oy: number, oz: number, dx: number, dy: number, dz: number, maxD: number, from: Actor): { a: Actor; t: number; head: boolean } | null {
    let best: { a: Actor; t: number; head: boolean } | null = null; const ix = 1 / (dx || 1e-9), iy = 1 / (dy || 1e-9), iz = 1 / (dz || 1e-9);
    for (const a of this.actors) {
      if (a === from || !a.alive || a.team === from.team || a.prot > this.simTime) continue;
      const h = this.bodyH(a), r = 0.32;
      let t1 = (a.x - r - ox) * ix, t2 = (a.x + r - ox) * ix; let tn = Math.min(t1, t2), tf = Math.max(t1, t2);
      t1 = (a.y - oy) * iy; t2 = (a.y + h - oy) * iy; tn = Math.max(tn, Math.min(t1, t2)); tf = Math.min(tf, Math.max(t1, t2));
      t1 = (a.z - r - oz) * iz; t2 = (a.z + r - oz) * iz; tn = Math.max(tn, Math.min(t1, t2)); tf = Math.min(tf, Math.max(t1, t2));
      if (tf >= Math.max(tn, 0) && tn < maxD && (!best || tn < best.t)) { const hy = oy + dy * tn; best = { a, t: Math.max(tn, 0), head: hy > a.y + h - 0.3 }; }
    }
    return best;
  }
  smokeBlocks(ax: number, ay: number, az: number, bx: number, by: number, bz: number) {
    for (const s of this.smokes) { const dx = bx - ax, dy = by - ay, dz = bz - az; const l2 = dx * dx + dy * dy + dz * dz || 1; const t = clamp(((s.x - ax) * dx + (s.y - ay) * dy + (s.z - az) * dz) / l2, 0, 1); const px = ax + dx * t - s.x, py = ay + dy * t - s.y, pz = az + dz * t - s.z; if (px * px + py * py + pz * pz < s.r * s.r) return true; }
    return false;
  }
  tracer(x0: number, y0: number, z0: number, x1: number, y1: number, z1: number, col: number) {
    if (this.gfx.fx === 0 && rnd() > 0.5) return; const t = this.tracers[this.tIdx++ % this.tracers.length]; const d = Math.hypot(x1 - x0, y1 - y0, z1 - z0); if (d < 1) return;
    t.m.position.set((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2); t.m.lookAt(x1, y1, z1); t.m.scale.set(1, 1, d); (t.m.material as THREE.MeshBasicMaterial).color.setHex(col); t.m.visible = true; t.t = 0.07;
  }
  spark(x: number, y: number, z: number, col = 0xffd9a0) { const s = this.sparks[this.sIdx++ % this.sparks.length]; s.m.position.set(x, y, z); s.m.scale.setScalar(1); (s.m.material as THREE.MeshBasicMaterial).color.setHex(col); s.m.visible = true; s.t = 0.2; }
  dirFrom(yaw: number, pitch: number, out = new THREE.Vector3()) { const c = Math.cos(pitch); return out.set(-Math.sin(yaw) * c, Math.sin(pitch), -Math.cos(yaw) * c); }

  shoot(a: Actor, dir: THREE.Vector3, ws: WS) {
    const def = ws.def; const ox = a.x, oy = this.eyePos(a) - 0.1, oz = a.z; const tmp = new THREE.Vector3();
    const dm = a.isPlayer ? 1 : this.D.dmg;
    let spreadMul = 1; if (a.isPlayer) spreadMul = (this.input.aim ? 0.35 : 1) * (a.speed > 1 ? 1.6 : 1) * (a.crouch ? 0.75 : 1) * (!a.grounded ? 2 : 1);
    for (let p = 0; p < def.pellets; p++) {
      const sp = def.spread * spreadMul; tmp.copy(dir); tmp.x += (rnd() + rnd() - 1) * sp * 1.4; tmp.y += (rnd() + rnd() - 1) * sp * 1.4; tmp.z += (rnd() + rnd() - 1) * sp * 1.4; tmp.normalize();
      const wd = this.world.ray(ox, oy, oz, tmp.x, tmp.y, tmp.z, def.range * 1.3); const ah = this.rayActors(ox, oy, oz, tmp.x, tmp.y, tmp.z, wd, a);
      let hx: number, hy: number, hz: number;
      if (ah && ah.t < wd) {
        hx = ox + tmp.x * ah.t; hy = oy + tmp.y * ah.t; hz = oz + tmp.z * ah.t; const fall = ah.t > def.range * 0.6 ? 1 - 0.4 * clamp((ah.t - def.range * 0.6) / (def.range * 0.7), 0, 1) : 1;
        this.spark(hx, hy, hz, 0xff6a5a); this.hurt(ah.a, def.dmg * dm * fall * (ah.head ? def.head : 1), a, ah.head, def.id);
        if (a.isPlayer) this.pstats.hits++;
      } else { hx = ox + tmp.x * wd; hy = oy + tmp.y * wd; hz = oz + tmp.z * wd; if (wd < def.range * 1.3) { this.spark(hx, hy, hz); if (a.isPlayer || Math.hypot(hx - this.player.x, hz - this.player.z) < 20) { const sp2 = this.spatial(hx, hz); audio.impact(sp2.g * 0.6, sp2.pan); } } }
      // tracer from muzzle
      let mx = ox + dir.x * 0.6, my = oy - 0.1 + dir.y * 0.6, mz = oz + dir.z * 0.6;
      if (a.isPlayer && this.vmGun) { const m = this.vmGun.userData.muzzle as THREE.Object3D; const v = new THREE.Vector3(); m.getWorldPosition(v); mx = v.x; my = v.y; mz = v.z; }
      else if (a.rig) { const v = new THREE.Vector3(); a.rig.muzzle.getWorldPosition(v); mx = v.x; my = v.y; mz = v.z; }
      this.tracer(mx, my, mz, hx, hy, hz, a.isPlayer ? this.fxColor : a.team === 0 ? 0x80b0ff : 0xff9090);
    }
    const kind = def.sub === "sniper" || def.sub === "dmr" ? "sniper" : def.sub === "shotgun" ? "shotgun" : def.sub === "pistol" || def.sub === "revolver" ? "pistol" : def.sub === "smg" ? "smg" : "rifle";
    const sp = this.spatial(a.x, a.z); audio.shot(kind, a.isPlayer ? 0.8 : Math.min(1, sp.g * 1.4), a.isPlayer ? 0 : sp.pan);
    // alert nearby enemy bots
    for (const o of this.actors) if (o.ai && o.alive && o.team !== a.team && !o.ai.visible && Math.hypot(o.x - a.x, o.z - a.z) < 35 && rnd() < this.D.team * 0.6 + 0.2) o.ai.lastKnown = { x: a.x, z: a.z, t: this.simTime };
    if (a.isPlayer) { this.kick = 1; this.muzzleT = 0.05; }
    else if (a.rig) { /* bot muzzle flash handled by tracer */ }
  }
  tryFire(a: Actor, dir: THREE.Vector3): boolean {
    const ws = a.slots[a.cur]; if (!ws || !a.alive) return false; const def = ws.def; if (a.nextFire > this.simTime || a.reloadEnd > this.simTime) return false;
    if (def.mag === 0) { this.melee(a, ws); return true; }
    if (ws.mag <= 0) { if (ws.reserve > 0) this.startReload(a); else if (a.isPlayer) { this.note("note.noammo", "bad"); a.nextFire = this.simTime + 0.5; } return false; }
    ws.mag--; a.nextFire = this.simTime + 60 / def.rpm; this.shoot(a, dir, ws); if (a.isPlayer) { this.pstats.shots++; this.recoilPitch += def.recoil * (this.input.aim ? 0.6 : 1); }
    if (ws.mag === 0 && ws.reserve > 0 && !a.isPlayer) this.startReload(a);
    return true;
  }
  melee(a: Actor, ws: WS) {
    const def = ws.def; a.nextFire = this.simTime + 60 / def.rpm; a.swingT = 0.28; if (a.isPlayer) this.swing = 1; audio.shot("melee", 0.7);
    const dir = this.dirFrom(a.yaw, a.pitch); const ox = a.x, oy = this.eyePos(a) - 0.2, oz = a.z;
    const wd = this.world.ray(ox, oy, oz, dir.x, dir.y, dir.z, def.range); const ah = this.rayActors(ox, oy, oz, dir.x, dir.y, dir.z, def.range, a);
    if (ah && ah.t < wd) { this.hurt(ah.a, def.dmg * (a.isPlayer ? 1 : this.D.dmg), a, false, def.id); this.spark(ox + dir.x * ah.t, oy + dir.y * ah.t, oz + dir.z * ah.t, 0xff4a4a); }
  }
  startReload(a: Actor) {
    const ws = a.slots[a.cur]; if (!ws || ws.def.mag === 0 || ws.mag >= ws.def.mag || ws.reserve <= 0 || a.reloadEnd > this.simTime) return;
    a.reloadEnd = this.simTime + ws.def.reload; if (a.isPlayer) { this.reloadAnim = 0.0001; audio.reload(0.8); this.note("note.reloading", "info"); }
  }
  finishReload(a: Actor) { const ws = a.slots[a.cur]; if (!ws) return; const need = ws.def.mag - ws.mag, take = Math.min(need, ws.reserve); ws.mag += take; ws.reserve -= take; a.reloadEnd = 0; if (a.isPlayer) this.reloadAnim = 0; }
  hurt(v: Actor, dmg: number, by: Actor, head: boolean, wid: string) {
    if (!v.alive || this.phase !== "live" || v.prot > this.simTime) return;
    if (v.barrier > this.simTime) dmg *= 0.5;
    if (v.armor > 0) { const ab = Math.min(v.armor, dmg * 0.5); v.armor -= ab; dmg -= ab * 0.9; }
    v.hp -= dmg; by.dmg += dmg;
    if (by.isPlayer) { this.hitT = performance.now(); this.hitHead = head; head ? audio.headshot() : audio.hit(); }
    if (v.isPlayer) { this.dmgT = performance.now(); this.dmgAngle = angDiff(v.yaw, Math.atan2(-(by.x - v.x), -(by.z - v.z))); audio.hurt(); this.shake = Math.max(this.shake, 0.4); }
    if (v.ai) { v.ai.lastKnown = { x: by.x, z: by.z, t: this.simTime }; if (!v.ai.target || !v.ai.visible) { v.ai.target = by; v.ai.reactAt = this.simTime + this.D.react * 0.5; v.ai.wantYaw = Math.atan2(-(by.x - v.x), -(by.z - v.z)); } this.shareIntel(v, by); }
    if (v.hp <= 0) this.kill(v, by, head, wid);
  }
  kill(v: Actor, by: Actor, head: boolean, wid: string) {
    v.alive = false; v.hp = 0; v.deaths++; v.streak = 0; v.respawnAt = this.simTime + 4; by.kills++; by.streak++; by.best = Math.max(by.best, by.streak); if (head) by.hs++;
    const w = WEAPON_MAP[wid]; if (w?.cat === "melee") by.melee++; if (w?.sub === "grenade") by.nade++;
    this.scores[by.team]++; this.addFeed(by, v, wid, head);
    if (by.isPlayer) { audio.kill(); if (head) this.note("note.headshot", "hs"); this.note("note.elim", "good", v.name); if (by.streak === 3 || by.streak === 5 || by.streak === 8) this.note("note.streak", "good", String(by.streak)); }
    else if (v.isPlayer) this.note("note.elimBy", "bad", by.name);
    else if (by.team === this.cfg.team) { /* teammate kill */ }
    // loot container
    const items: LootItem[] = []; v.slots.forEach((s) => { if (s) items.push({ wid: s.def.id, mag: s.mag, reserve: s.reserve, util: 0, taken: false }); }); v.utils.forEach((u) => { if (u.n > 0) items.push({ wid: u.def.id, mag: 0, reserve: 0, util: u.n, taken: false }); });
    this.dropLoot(v, items);
    if (v.rig) { v.label && (v.label.visible = false); setTimeout(() => { if (!v.alive && v.rig) v.rig.group.visible = false; }, 2500); }
    if (v.isPlayer) { this.input.fire = false; this.input.aim = false; }
    const lead = this.scores[by.team];
    if (lead >= this.cfg.score) this.finish(by.team);
  }
  dropLoot(v: Actor, items: LootItem[]) {
    const g = new THREE.Group(); const col = TEAM_COL[v.team];
    const box = new THREE.Mesh(new THREE.BoxGeometry(0.7, 0.45, 0.5), lm(0x3a3d44)); box.position.y = 0.23; g.add(box);
    const top = new THREE.Mesh(new THREE.BoxGeometry(0.72, 0.06, 0.52), basic(col)); top.position.y = 0.48; g.add(top);
    const beam = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 6, 6, 1, true), new THREE.MeshBasicMaterial({ color: 0xffd060, transparent: true, opacity: 0.35, depthWrite: false })); beam.position.y = 3; g.add(beam);
    const y = this.world.groundAt(v.x, v.z, v.y + 0.6); g.position.set(v.x, y, v.z); this.scene.add(g);
    this.loots.push({ id: this.lootId++, x: v.x, y, z: v.z, until: this.simTime + 15, items, mesh: g });
  }
  takeLoot(lootId: number, idx: number) {
    const p = this.player; const l = this.loots.find((x) => x.id === lootId); if (!l || !p.alive) return; const it = l.items[idx]; if (!it || it.taken) return;
    const d = WEAPON_MAP[it.wid]; const cap = BACKPACK[this.save.backpack].mags;
    const used = () => p.slots.reduce((t, s) => t + (s && s.def.mag > 0 ? s.reserve / s.def.mag : 0), 0);
    if (it.util) {
      const mine = p.utils.find((u) => u.def.id === it.wid); const ucap = d.charges + BACKPACK[this.save.backpack].util;
      if (mine) { if (mine.n >= ucap) { this.note("note.full", "bad"); return; } mine.n = Math.min(ucap, mine.n + it.util); }
      else { const target = p.utils.reduce((a, b) => (a.n <= b.n ? a : b)); target.def = d; target.n = Math.min(ucap, it.util); }
    } else {
      const mine = p.slots.find((s) => s && s.def.id === it.wid);
      if (mine) { const free = cap - used(); if (free < 0.2) { this.note("note.full", "bad"); return; } const add = Math.min(it.reserve + it.mag, Math.floor(free * mine.def.mag)); mine.reserve += add; }
      else {
        const si = d.slots.includes("primary") && (d.cat === "assault" || d.cat === "precision") ? (d.slots.includes("primary") ? 0 : 1) : d.slots.includes("secondary") ? 1 : d.slots.includes("sidearm") ? 2 : 3;
        const ns: WS = { def: d, mag: it.mag, reserve: it.reserve }; p.slots[si] = ns; const over = used() - cap; if (over > 0) ns.reserve = Math.max(0, ns.reserve - Math.ceil(over * d.mag)); p.cur = si; this.setVm(true); this.switchAnim = 0;
      }
    }
    it.taken = true; audio.pickup(); this.note("note.looted", "good");
    if (l.items.every((x) => x.taken)) this.removeLoot(l);
  }
  takeAll() { const p = this.player; for (const l of this.loots) if (Math.hypot(l.x - p.x, l.z - p.z) < 3) { l.items.forEach((_, i) => this.takeLoot(l.id, i)); return; } }
  removeLoot(l: Loot) { this.scene.remove(l.mesh); l.mesh.traverse((o) => { const m = o as THREE.Mesh; if (m.isMesh && (m.material as THREE.Material).transparent) { m.geometry.dispose(); (m.material as THREE.Material).dispose(); } }); this.loots = this.loots.filter((x) => x !== l); }

  useUtil(a: Actor, i: number) {
    const u = a.utils[i]; if (!u || u.n <= 0 || !a.alive || this.phase !== "live") return; const d = u.def;
    switch (d.sub) {
      case "grenade": case "smoke": case "flash": {
        u.n--; const dir = this.dirFrom(a.yaw, a.pitch + 0.18); const m = new THREE.Mesh(new THREE.SphereGeometry(0.1, 8, 6), lm(d.col)); const sx = a.x, sy = this.eyePos(a) - 0.1, sz = a.z; m.position.set(sx, sy, sz); this.scene.add(m);
        this.projs.push({ kind: d.sub, x: sx, y: sy, z: sz, vx: dir.x * 16, vy: dir.y * 16 + 2, vz: dir.z * 16, fuse: d.sub === "grenade" ? 2.2 : 1.4, owner: a, mesh: m, wid: d.id }); audio.throwSfx(); break; }
      case "medkit": if (a.hp >= 100) { if (a.isPlayer) this.note("note.fullhp", "info"); return; } u.n--; a.hp = Math.min(100, a.hp + 60); if (a.isPlayer) { audio.heal(); this.note("note.healed", "good"); } break;
      case "stim": u.n--; a.hp = Math.min(100, a.hp + 25); a.stim = this.simTime + 6; if (a.isPlayer) { audio.heal(); this.note("note.stim", "good"); } break;
      case "armor": if (a.armor >= 100) return; u.n--; a.armor = Math.min(100, a.armor + 50); if (a.isPlayer) { audio.pickup(); this.note("note.armor", "good"); } break;
      case "barrier": u.n--; a.barrier = this.simTime + 6; if (a.isPlayer) { audio.heal(); this.note("note.barrier", "good"); } break;
    }
  }
  explode(p: Proj) {
    const R = 7; const ex = p.x, ey = p.y + 0.3, ez = p.z; const sp = this.spatial(ex, ez); audio.explosion(sp.g * 2, sp.pan);
    for (const a of this.actors) {
      if (!a.alive) continue; const d = Math.hypot(a.x - ex, a.y + 1 - ey, a.z - ez); if (d > R) continue;
      if (!this.world.los(ex, ey, ez, a.x, a.y + 1, a.z)) continue; const dmg = 130 * (1 - d / R);
      if (a.team !== p.owner.team) this.hurt(a, dmg, p.owner, false, p.wid); else if (a === p.owner) { a.hp -= dmg * 0.25; if (a.isPlayer) { this.dmgT = performance.now(); this.dmgAngle = 0; audio.hurt(); } if (a.hp <= 0) { a.hp = 1; } }
    }
    const fl = new THREE.Mesh(new THREE.SphereGeometry(1, 12, 8), new THREE.MeshBasicMaterial({ color: 0xffa040, transparent: true, opacity: 0.8, depthWrite: false })); fl.position.set(ex, ey, ez); this.scene.add(fl); this.pops.push({ m: fl, t: 0.4, max: R * 0.6 });
    if (this.player.alive) { const d = Math.hypot(this.player.x - ex, this.player.z - ez); this.shake = Math.max(this.shake, clamp(1 - d / 25, 0, 1)); }
  }
  pops: { m: THREE.Mesh; t: number; max: number }[] = [];
  flashBang(p: Proj) {
    audio.explosion(0.4, 0);
    for (const a of this.actors) {
      if (!a.alive) continue; const d = Math.hypot(a.x - p.x, a.z - p.z); if (d > 22 || !this.world.los(p.x, p.y + 0.3, p.z, a.x, a.y + 1.4, a.z)) continue;
      const facing = Math.cos(angDiff(a.yaw, Math.atan2(-(p.x - a.x), -(p.z - a.z)))); const k = clamp(1 - d / 22, 0.2, 1) * (facing > 0 ? 1 : 0.35);
      if (a.isPlayer) this.flash = Math.max(this.flash, k); else if (a.ai) { a.ai.blindUntil = this.simTime + 3.5 * k; a.ai.target = null; a.ai.visible = false; }
    }
  }
  smoke(p: Proj) {
    const g = new THREE.Group(); const mat = new THREE.MeshBasicMaterial({ color: 0xb8bcc4, transparent: true, opacity: 0.55, depthWrite: false, fog: true });
    for (let i = 0; i < 7; i++) { const s = new THREE.Mesh(new THREE.SphereGeometry(1.6 + rnd(), 8, 6), mat); s.position.set((rnd() - 0.5) * 3, 1.4 + rnd() * 1.4, (rnd() - 0.5) * 3); g.add(s); }
    g.position.set(p.x, Math.max(0, p.y - 0.2), p.z); this.scene.add(g); this.smokes.push({ x: p.x, y: p.y + 1.5, z: p.z, r: 4, until: this.simTime + 11, mesh: g }); audio.shot("melee", 0.5);
  }

  // ---------- movement ----------
  stepActor(a: Actor, wx: number, wz: number, spd: number, dt: number, wantJump = false) {
    const vx = wx * spd, vz = wz * spd; a.speed = Math.hypot(vx, vz);
    const nx = a.x + vx * dt, nz = a.z + vz * dt; const h = this.bodyH(a);
    const r = this.world.resolve(nx, nz, a.y, 0.38, h);
    const rr = Math.hypot(r.x, r.z) > this.map.half - 1.0 ? { x: clamp(r.x, -this.map.half + 1, this.map.half - 1), z: clamp(r.z, -this.map.half + 1, this.map.half - 1) } : r; a.x = rr.x; a.z = rr.z;
    const g = this.world.groundAt(a.x, a.z, a.y);
    if (a.grounded && wantJump) { a.vy = 7.2; a.grounded = false; }
    a.vy -= 22 * dt; a.y += a.vy * dt;
    if (a.y <= g) { a.y = g; a.vy = 0; a.grounded = true; } else a.grounded = a.y - g < 0.05 && a.vy <= 0;
    if (a.y < g + 0.0001 && a.vy < 0) { a.y = g; a.vy = 0; }
    // ceiling
    for (const b of this.world.query(a.x, a.z, 0.3)) if (b.minY > a.y + 0.5 && b.minY < a.y + h + 0.1 && a.x > b.minX && a.x < b.maxX && a.z > b.minZ && a.z < b.maxZ && a.vy > 0) { a.vy = 0; }
  }
  updatePlayer(dt: number) {
    const p = this.player, i = this.input, T = this.simTime;
    // look
    const sc = i.aim ? this.gfx.adsSens / Math.max(1, this.scopeLevel(p) * 0.6) : 1; const k = 0.0026 * this.gfx.sens * sc;
    p.yaw -= i.lookDX * k; p.pitch = clamp(p.pitch - i.lookDY * k * (this.gfx.invertY ? -1 : 1), -1.45, 1.45); i.lookDX = 0; i.lookDY = 0;
    if (!p.alive) { return; }
    if (this.phase !== "live") { i.jump = false; i.reload = false; i.interact = false; i.util1 = i.util2 = false; i.switchW = false; i.slot = -1; return; }
    // slots
    if (i.slot >= 0) { this.selectSlot(i.slot); i.slot = -1; }
    if (i.switchW) { i.switchW = false; let n = p.cur; for (let c = 0; c < 4; c++) { n = (n + 1) % 4; if (p.slots[n]) break; } this.selectSlot(n); }
    const ws = p.slots[p.cur]; const def = ws?.def;
    if (i.reload) { i.reload = false; this.startReload(p); }
    if (p.reloadEnd && p.reloadEnd <= T) this.finishReload(p);
    if (i.util1) { i.util1 = false; this.useUtil(p, 0); } if (i.util2) { i.util2 = false; this.useUtil(p, 1); }
    if (i.interact) { i.interact = false; this.takeAll(); }
    // move
    p.crouch = i.crouch; let mx = i.moveX, my = i.moveY; const ml = Math.hypot(mx, my); if (ml > 1) { mx /= ml; my /= ml; }
    const fx = -Math.sin(p.yaw), fz = -Math.cos(p.yaw), rx = Math.cos(p.yaw), rz = -Math.sin(p.yaw);
    const sprinting = i.sprint && my > 0.3 && !i.aim && !p.crouch; if (!ml && i.sprint && !this.hasKeyboardSprint()) i.sprint = false;
    let spd = 5.2 * (def?.speed ?? 1) * (sprinting ? 1.5 : 1) * (p.crouch ? 0.55 : 1) * (i.aim ? 0.7 : 1) * (p.stim > T ? 1.3 : 1);
    if (p.reloadEnd > T) spd *= 0.9;
    const wx = fx * my + rx * mx, wz = fz * my + rz * mx; this.stepActor(p, wx, wz, spd, dt, i.jump); i.jump = false;
    if (ml > 0.1 && p.grounded) { this.bobT += dt * (sprinting ? 12 : 9) * (p.crouch ? 0.7 : 1); p.stepT -= dt * (sprinting ? 1.5 : 1) * (p.crouch ? 0.5 : 1); if (p.stepT <= 0) { audio.step(p.crouch ? 0.15 : 0.35); p.stepT = 0.44; } }
    // fire
    if (def) {
      const wantFire = i.fire && !sprinting; const auto = def.auto || def.mag === 0 ? true : false;
      if (wantFire && (auto || !this.fireLatch)) { const dir = this.dirFrom(p.yaw, p.pitch + this.recoilPitch * 0.0); const fired = this.tryFire(p, dir); if (fired && !auto) this.fireLatch = true; if (fired && def.mag > 0) { p.pitch = clamp(p.pitch + def.recoil * 0.5, -1.45, 1.45); this.recoilPitch = Math.min(this.recoilPitch, 0.06); } }
      if (!i.fire) this.fireLatch = false;
      if (ws && ws.mag === 0 && ws.reserve > 0 && def.mag > 0 && p.reloadEnd <= T && !i.fire) this.startReload(p);
    }
    // regen at zone
    this.heal(p, dt);
  }
  fireLatch = false;
  kbSprint = false;
  hasKeyboardSprint() { return this.kbSprint; }
  heal(a: Actor, dt: number) {
    const z = this.map.zone; if (this.zoneOwner === a.team && Math.hypot(a.x - z.x, a.z - z.z) < z.r && a.alive) { a.hp = Math.min(100, a.hp + 6 * dt); a.zoneT = (a.zoneT ?? 0) + dt; if (a.zoneT > 8) { a.zoneT = 0; const ws = a.slots.find((s) => s && s.def.mag > 0); if (ws) { const used = a.slots.reduce((t, s) => t + (s && s.def.mag > 0 ? s.reserve / s.def.mag : 0), 0); if (used < BACKPACK[a.isPlayer ? this.save.backpack : 3].mags) ws.reserve += ws.def.mag; } } }
  }

  // ---------- bots ----------
  shareIntel(a: Actor, e: Actor) { if (rnd() < this.D.team) this.intel[a.team].set(e.id, { x: e.x, z: e.z, t: this.simTime }); }
  sense(a: Actor) {
    const ai = a.ai!, D = this.D, T = this.simTime; if (ai.blindUntil > T) { ai.visible = false; return; }
    let best: Actor | null = null, bd = 1e9; const ey = this.eyePos(a);
    for (const e of this.actors) {
      if (!e.alive || e.team === a.team || e.prot > T) continue; const dx = e.x - a.x, dz = e.z - a.z; const d = Math.hypot(dx, dz); if (d > D.vision || d > bd) continue;
      if (d > 6 && Math.abs(angDiff(a.yaw, Math.atan2(-dx, -dz))) > D.fov / 2) continue;
      const ty = e.y + this.bodyH(e) * 0.7; if (!this.world.los(a.x, ey, a.z, e.x, ty, e.z) || this.smokeBlocks(a.x, ey, a.z, e.x, ty, e.z)) continue; best = e; bd = d;
    }
    if (best) {
      if (ai.target !== best || !ai.visible) { ai.reactAt = T + D.react * (0.7 + rnd() * 0.6); }
      ai.target = best; ai.visible = true; ai.lastSeen = T; ai.lastKnown = { x: best.x, z: best.z, t: T }; best.spot[a.team] = T + 1.2; this.shareIntel(a, best);
      // grenade
      if (D.nade > 0 && T > ai.throwAt && bd > 9 && bd < 32 && a.utils[0].n > 0 && a.utils[0].def.sub === "grenade" && rnd() < D.nade * 4) { ai.throwAt = T + 12 + rnd() * 8; a.yaw = Math.atan2(-(best.x - a.x), -(best.z - a.z)); a.pitch = 0.45; this.useUtil(a, 0); }
    } else { ai.visible = false; if (ai.target && T - ai.lastSeen > 4) ai.target = null; }
  }
  newGoal(a: Actor) {
    const ai = a.ai!; const z = this.map.zone; const enemyZ = a.team === 0 ? -1 : 1; let g: { x: number; z: number };
    if (ai.role === "defend") { const an = rnd() * Math.PI * 2, rr = rnd() * z.r * 0.8; g = { x: z.x + Math.cos(an) * rr, z: z.z + Math.sin(an) * rr }; }
    else {
      const pool = this.wps.filter((w) => (ai.role === "flank" ? Math.abs(w.x) > this.map.half * 0.45 : true) && (w.z * enemyZ > -this.map.half * 0.3 || rnd() < 0.2)); const w = pool.length ? pool[(rnd() * pool.length) | 0] : this.wps[(rnd() * this.wps.length) | 0];
      g = ai.role === "attack" && rnd() < 0.3 ? { x: z.x + (rnd() - 0.5) * z.r, z: z.z + (rnd() - 0.5) * z.r } : w;
    }
    ai.goal = g; ai.repathAt = 0;
  }
  updateBot(a: Actor, dt: number) {
    const ai = a.ai!, D = this.D, T = this.simTime; const ws = a.slots[a.cur];
    if (T >= ai.nextSense) { this.sense(a); ai.nextSense = T + 0.16 + rnd() * 0.06; }
    if (a.reloadEnd && a.reloadEnd <= T) this.finishReload(a);
    if (ai.blindUntil > T) { this.stepActor(a, 0, 0, 0, dt); a.yaw += dt * 2; return; }
    const tg = ai.target && ai.target.alive ? ai.target : null; if (!tg) { ai.target = null; ai.visible = false; }
    // heal when hurt & safe
    if (a.hp < 45 && (!tg || !ai.visible) && a.utils[1]?.def.sub === "medkit" && a.utils[1].n > 0 && ai.healUntil < T) { ai.healUntil = T + 2; }
    if (ai.healUntil > T) { this.stepActor(a, 0, 0, 0, dt); if (ai.healUntil - T < dt * 1.5) this.useUtil(a, 1); return; }
    let mvx = 0, mvz = 0; let spd = 5 * D.speed * (ws?.def.speed ?? 1);
    if (tg && ai.visible) {
      const dx = tg.x - a.x, dz = tg.z - a.z, dist = Math.hypot(dx, dz) || 1; const aimY = tg.y + this.bodyH(tg) * (this.cfg.diff === "hard" ? 0.88 : 0.7);
      const wantYaw = Math.atan2(-dx, -dz), wantPitch = Math.atan2(aimY - this.eyePos(a), dist);
      const ty = clamp(angDiff(a.yaw, wantYaw), -D.turn * dt, D.turn * dt); a.yaw += ty; a.pitch += clamp(wantPitch - a.pitch, -D.turn * dt, D.turn * dt);
      // weapon selection
      const wantMelee = dist < 2.6; let want = a.cur; if (wantMelee) want = 3; else if (a.slots[0] && (a.slots[0].mag > 0 || a.slots[0].reserve > 0)) want = 0; else if (a.slots[1] && (a.slots[1].mag > 0 || a.slots[1].reserve > 0)) want = 1; else want = 2;
      if (want !== a.cur) { a.cur = want; a.reloadEnd = 0; a.nextFire = T + 0.3; }
      const def = a.slots[a.cur]!.def; const ideal = def.sub === "shotgun" ? 8 : def.sub === "smg" ? 14 : def.sub === "sniper" || def.sub === "dmr" ? 38 : def.mag === 0 ? 1.5 : 22;
      if (T > ai.strafeUntil) { ai.strafeDir = rnd() > 0.5 ? 1 : -1; ai.strafeUntil = T + 0.7 + rnd() * 1.2; }
      if (dist > ideal * 1.25) { this.followPath(a, tg.x, tg.z, dt, 1); mvx = ai.lx; mvz = ai.lz; } else if (dist < ideal * 0.45 && def.mag > 0) { mvx = -dx / dist; mvz = -dz / dist; spd *= 0.8; }
      else if (rnd() < D.strafe + 0.02 || ai.strafeUntil > T) { if (D.strafe > 0.3 || ai.strafeDir > 0) { mvx = (-dz / dist) * ai.strafeDir * D.strafe; mvz = (dx / dist) * ai.strafeDir * D.strafe; } }
      if (this.cfg.diff === "hard") a.crouch = dist > 18 && Math.abs(ai.strafeDir) > 0 && ai.strafeUntil - T < 0.5; else a.crouch = false;
      // shoot
      if (T >= ai.reactAt && Math.abs(angDiff(a.yaw, wantYaw)) < 0.14 && ws && a.reloadEnd <= T) {
        if (def.mag > 0 && ai.burstUntil < T && ai.pauseUntil < T) { ai.burstUntil = T + D.burst[0] + rnd() * (D.burst[1] - D.burst[0]); }
        if (T < ai.burstUntil || !def.auto || def.mag === 0) {
          const err = D.spread * (1 + dist / 45) * (a.speed > 1 ? 1.35 : 1); const dir = this.dirFrom(a.yaw + (rnd() + rnd() - 1) * err * 2, a.pitch + (rnd() + rnd() - 1) * err * 2);
          this.tryFire(a, dir); if (T >= ai.burstUntil) ai.pauseUntil = T + D.burst[2] + rnd() * (D.burst[3] - D.burst[2]);
        }
      }
      if (ws && ws.mag === 0 && ws.reserve > 0) this.startReload(a);
    } else {
      a.crouch = false;
      if (a.slots[a.cur] && a.slots[a.cur]!.def.mag > 0 && a.cur !== 0 && a.slots[0]!.reserve + a.slots[0]!.mag > 0) a.cur = 0;
      if (ws && ws.def.mag > 0 && ws.mag < ws.def.mag * 0.5 && ws.reserve > 0) this.startReload(a);
      // team intel
      if (!ai.lastKnown || T - ai.lastKnown.t > 6) { let bi: { x: number; z: number; t: number } | null = null; for (const [id, v] of this.intel[a.team]) { if (!this.actors[id].alive) { this.intel[a.team].delete(id); continue; } if (T - v.t < 6 && (!bi || v.t > bi.t) && rnd() < D.team) bi = v; } if (bi) ai.lastKnown = { ...bi }; }
      if (ai.lastKnown && T - ai.lastKnown.t < 9) {
        const lk = ai.lastKnown; if (Math.hypot(lk.x - a.x, lk.z - a.z) < 2.5) ai.lastKnown = null; else { this.followPath(a, lk.x, lk.z, dt, 1); mvx = ai.lx; mvz = ai.lz; this.faceMove(a, mvx, mvz, dt); }
      } else {
        if (!ai.goal || Math.hypot(ai.goal.x - a.x, ai.goal.z - a.z) < 2.2 || T > ai.wanderAt) { if (ai.goal && ai.role === "defend" && Math.hypot(ai.goal.x - a.x, ai.goal.z - a.z) < 2.2 && T < ai.wanderAt) { /* hold */ } else { this.newGoal(a); ai.wanderAt = T + (ai.role === "defend" ? 6 + rnd() * 6 : 14 + rnd() * 8); } }
        if (ai.goal && Math.hypot(ai.goal.x - a.x, ai.goal.z - a.z) > 2.2) { this.followPath(a, ai.goal.x, ai.goal.z, dt, 1); mvx = ai.lx; mvz = ai.lz; this.faceMove(a, mvx, mvz, dt); }
        else { a.yaw += Math.sin(T * 0.7 + a.id) * dt * 0.8; spd = 0; }
      }
      a.pitch *= 0.95;
    }
    // stuck detection
    const mv = Math.hypot(mvx, mvz); const jump = ai.stuckT > 0.8;
    this.stepActor(a, mvx, mvz, mv > 0.05 ? spd * Math.min(1, mv) : 0, dt, jump);
    if (mv > 0.05) { if (Math.hypot(a.x - ai.px, a.z - ai.pz) < dt * spd * 0.25) ai.stuckT += dt; else ai.stuckT = 0; } else ai.stuckT = 0;
    ai.px = a.x; ai.pz = a.z; if (ai.stuckT > 1.6) { ai.stuckT = 0; ai.repathAt = 0; if (!ai.visible) { ai.goal = null; ai.lastKnown = null; } }
    this.heal(a, dt);
  }
  faceMove(a: Actor, mx: number, mz: number, dt: number) { if (Math.hypot(mx, mz) < 0.05) return; const w = Math.atan2(-mx, -mz); a.yaw += clamp(angDiff(a.yaw, w), -4 * dt, 4 * dt); }
  followPath(a: Actor, gx: number, gz: number, dt: number, _s: number) {
    const ai = a.ai!, T = this.simTime; void dt; void _s;
    if (T >= ai.repathAt || !ai.path.length) { ai.path = this.nav.find(a.x, a.z, gx, gz) ?? [{ x: gx, z: gz }]; ai.pi = 0; ai.repathAt = T + 1.2 + rnd() * 0.8; }
    let wp = ai.path[ai.pi]; while (wp && Math.hypot(wp.x - a.x, wp.z - a.z) < 0.9 && ai.pi < ai.path.length - 1) { ai.pi++; wp = ai.path[ai.pi]; }
    if (!wp) { ai.lx = 0; ai.lz = 0; return; }
    const dx = wp.x - a.x, dz = wp.z - a.z, d = Math.hypot(dx, dz) || 1; ai.lx = dx / d; ai.lz = dz / d;
  }

  // ---------- main update ----------
  zoneUpdate(dt: number) {
    const z = this.map.zone; const c = [0, 0]; for (const a of this.actors) if (a.alive && Math.hypot(a.x - z.x, a.z - z.z) < z.r) c[a.team]++;
    const prev = this.zoneOwner; this.zoneOwner = c[0] > 0 && c[1] === 0 ? 0 : c[1] > 0 && c[0] === 0 ? 1 : c[0] > 0 && c[1] > 0 ? -2 : prev === -2 ? -1 : prev;
    if (this.zoneOwner !== prev && this.zoneOwner >= 0) this.note(this.zoneOwner === this.cfg.team ? "note.zoneOurs" : "note.zoneTheirs", this.zoneOwner === this.cfg.team ? "good" : "bad");
    const col = this.zoneOwner >= 0 ? TEAM_COL[this.zoneOwner] : this.zoneOwner === -2 ? 0xffc030 : 0xffffff; (this.zoneDisc.material as THREE.MeshBasicMaterial).color.setHex(col); ((this.zoneDisc.children[0] as THREE.Mesh).material as THREE.MeshBasicMaterial).color.setHex(col); void dt;
    for (const [tm, mp] of this.intel.entries()) { void tm; for (const [id, v] of mp) if (this.simTime - v.t > 8) mp.delete(id); }
  }
  finish(winner: number) {
    if (this.phase === "ended") return; this.phase = "ended"; this.winner = winner; this.endAt = performance.now() + 3200; this.input.fire = false;
    const win = winner === this.cfg.team; audio.stopMusic(); if (winner !== -1) win ? audio.victory() : audio.defeat();
  }
  update(dt: number) {
    const T = this.simTime;
    if (this.phase === "countdown") { const prev = Math.ceil(this.cdTime); this.cdTime -= dt; const n = Math.ceil(this.cdTime); if (n !== prev && n > 0) audio.beep(); if (this.cdTime <= 0) { this.phase = "live"; audio.beep(true); this.note("note.go", "good"); } }
    else if (this.phase === "live") {
      this.simTime += dt; const left = this.cfg.dur * 60 - this.simTime;
      if (left <= 10 && Math.ceil(left) !== this.countSec && left > 0) { this.countSec = Math.ceil(left); audio.beep(false); if (this.countSec === 10) this.note("note.tenSec", "bad"); }
      if (left <= 0) { this.simTime = this.cfg.dur * 60; this.finish(this.scores[0] > this.scores[1] ? 0 : this.scores[1] > this.scores[0] ? 1 : -1); }
    }
    this.updatePlayer(dt);
    for (const a of this.actors) {
      if (!a.alive) { if (a.rig) a.rig.update(T, { speed: 0, pose: "idle", dead: Math.min(1, (T - (a.respawnAt - 4)) * 3), crouch: false, armed: true }); if (this.phase === "live" && T >= a.respawnAt) { this.spawn(a); if (a.isPlayer) this.note("note.respawn", "info"); } continue; }
      if (a.ai && this.phase === "live") this.updateBot(a, dt);
      else if (a.ai) this.stepActor(a, 0, 0, 0, dt);
      if (a.isPlayer && this.phase !== "live") this.stepActor(a, 0, 0, 0, dt);
      if (a.rig) {
        a.rig.group.position.set(a.x, a.y, a.z); a.rig.group.rotation.y = a.yaw; a.rig.update(T, { speed: a.speed / 5, pose: a.speed > 0.8 ? "run" : "idle", dead: 0, crouch: a.crouch, armed: true });
        if (a.slots[a.cur] && a.rig.gun && a.swingT > 0) { a.swingT -= dt; a.rig.armR.rotation.x = -1.35 - Math.sin((a.swingT / 0.28) * Math.PI) * 1.2; }
        if (a.label) { a.label.position.set(a.x, a.y + 2.25 * CHARS[a.charIdx].h, a.z); const d = Math.hypot(a.x - this.player.x, a.z - this.player.z); a.label.visible = d < 70; }
        if (a.spot[this.cfg.team === 0 ? 1 : 0] === 0) { /* noop */ }
      }
    }
    // spot by the player (team vision)
    if (this.player.alive && Math.floor(T * 5) !== Math.floor((T - dt) * 5)) {
      const p = this.player; for (const e of this.actors) if (e.alive && e.team !== p.team) { const dx = e.x - p.x, dz = e.z - p.z; if (Math.hypot(dx, dz) < 90 && Math.abs(angDiff(p.yaw, Math.atan2(-dx, -dz))) < 0.9 && this.world.los(p.x, this.eyePos(p), p.z, e.x, e.y + 1.2, e.z)) e.spot[p.team] = T + 1.2; }
    }
    // projectiles
    for (const pr of [...this.projs]) {
      pr.vy -= 22 * dt; const nx = pr.x + pr.vx * dt, ny = pr.y + pr.vy * dt, nz = pr.z + pr.vz * dt; let hit = false;
      for (const b of this.world.query(nx, nz, 0.3)) if (nx > b.minX - 0.1 && nx < b.maxX + 0.1 && nz > b.minZ - 0.1 && nz < b.maxZ + 0.1 && ny > b.minY && ny < b.maxY) { if (b.maxY - ny < 0.3 && pr.vy < 0) { pr.y = b.maxY + 0.05; pr.vy *= -0.35; pr.vx *= 0.7; pr.vz *= 0.7; } else { pr.vx *= -0.4; pr.vz *= -0.4; } hit = true; break; }
      if (!hit) { pr.x = nx; pr.y = ny; pr.z = nz; }
      if (pr.y < 0.1) { pr.y = 0.1; pr.vy *= -0.35; pr.vx *= 0.7; pr.vz *= 0.7; if (Math.abs(pr.vy) < 0.8) pr.vy = 0; }
      pr.mesh.position.set(pr.x, pr.y, pr.z); pr.fuse -= dt;
      if (pr.fuse <= 0) { if (pr.kind === "grenade") this.explode(pr); else if (pr.kind === "flash") this.flashBang(pr); else this.smoke(pr); this.scene.remove(pr.mesh); pr.mesh.geometry.dispose(); this.projs = this.projs.filter((x) => x !== pr); }
    }
    for (const s of [...this.smokes]) { if (T > s.until) { this.scene.remove(s.mesh); s.mesh.traverse((o) => { const m = o as THREE.Mesh; if (m.isMesh) m.geometry.dispose(); }); const mm = (s.mesh.children[0] as THREE.Mesh).material as THREE.Material; mm.dispose(); this.smokes = this.smokes.filter((x) => x !== s); } else { const fade = clamp((s.until - T) / 2, 0, 1); ((s.mesh.children[0] as THREE.Mesh).material as THREE.MeshBasicMaterial).opacity = 0.55 * fade; } }
    for (const l of [...this.loots]) { if (T >= l.until) this.removeLoot(l); else { l.mesh.rotation.y += dt; l.mesh.children[2].visible = true; } }
    for (const t of this.tracers) if (t.m.visible) { t.t -= dt; if (t.t <= 0) t.m.visible = false; }
    for (const s of this.sparks) if (s.m.visible) { s.t -= dt; s.m.scale.multiplyScalar(1 + dt * 4); if (s.t <= 0) s.m.visible = false; }
    for (const p of [...this.pops]) { p.t -= dt; const k = 1 - p.t / 0.4; p.m.scale.setScalar(1 + k * p.max); (p.m.material as THREE.MeshBasicMaterial).opacity = 0.8 * (1 - k); if (p.t <= 0) { this.scene.remove(p.m); p.m.geometry.dispose(); (p.m.material as THREE.Material).dispose(); this.pops = this.pops.filter((x) => x !== p); } }
    if (this.phase === "live") this.zoneUpdate(dt);
    this.flash = Math.max(0, this.flash - dt * 0.4); this.shake = Math.max(0, this.shake - dt * 1.5);
    if (this.phase === "ended" && !this.ended && performance.now() > this.endAt) { this.ended = true; this.endMatch(false); }
  }
  endMatch(abandoned: boolean) {
    const p = this.player; const r: MatchResult = { winner: this.winner as 0 | 1 | -1, team: this.cfg.team, scores: [this.scores[0], this.scores[1]], duration: Math.round(this.simTime), abandoned, kills: p.kills, deaths: p.deaths, headshots: p.hs, damage: p.dmg, melee: p.melee, grenade: p.nade, streak: p.best, map: this.cfg.map, diff: this.cfg.diff };
    this.endCb(r, { ...this.pstats });
  }
  abandon() { if (this.ended) return; this.ended = true; this.winner = this.cfg.team === 0 ? 1 : 0; this.endMatch(true); }

  // ---------- render ----------
  updateCamera(dt: number) {
    const p = this.player, cam = this.camera; const eye = p.alive ? this.eyePos(p) : p.y + 0.5;
    this.eyeSmooth += (eye - this.eyeSmooth) * Math.min(1, dt * 12);
    let bob = 0; if (this.gfx.bob && p.alive && p.grounded && p.speed > 0.5) bob = Math.sin(this.bobT) * 0.035 * Math.min(1, p.speed / 5);
    cam.position.set(p.x, this.eyeSmooth + bob, p.z);
    const sh = this.gfx.shake ? this.shake : 0; const rx = (rnd() - 0.5) * sh * 0.06, ry = (rnd() - 0.5) * sh * 0.06;
    cam.rotation.order = "YXZ"; cam.rotation.set(p.pitch + rx + this.kick * 0.012, p.yaw + ry, p.alive ? 0 : 0.9 * Math.min(1, 1 - (p.respawnAt - this.simTime) / 4));
    // fov / zoom
    const def = p.slots[p.cur]?.def; const base = this.gfx.fov * 0.8; const zoom = this.input.aim && p.alive ? (def?.scopable ? this.save.scope : def && def.mag > 0 ? 1.25 : 1) : 1; const tf = 2 * Math.atan(Math.tan((base * Math.PI) / 360) / zoom) * (180 / Math.PI);
    this.fovNow += (tf - this.fovNow) * Math.min(1, dt * 14); if (Math.abs(cam.fov - this.fovNow) > 0.01) { cam.fov = this.fovNow; cam.updateProjectionMatrix(); }
    // viewmodel
    this.kick = Math.max(0, this.kick - dt * 9); this.swing = Math.max(0, this.swing - dt * 3.5); this.switchAnim = Math.min(1, this.switchAnim + dt * 4);
    if (this.reloadAnim > 0) { this.reloadAnim = clamp(1 - (p.reloadEnd - this.simTime) / (def?.reload || 1), 0.0001, 1); if (!p.reloadEnd) this.reloadAnim = 0; }
    const scoped = this.input.aim && def?.scopable && this.save.scope >= 4 && p.alive; const aimK = this.input.aim && p.alive ? 1 : 0; this.aimV += (aimK - this.aimV) * Math.min(1, dt * 12);
    const hx = 0.2 * (1 - this.aimV), hy = -0.2 + 0.07 * this.aimV, hz = -0.4 + 0.1 * this.aimV; const wob = Math.sin(this.bobT * 0.5) * 0.008 * (1 - this.aimV) * Math.min(1, p.speed / 4);
    const reloadDip = this.reloadAnim > 0 ? Math.sin(this.reloadAnim * Math.PI) : 0; const sw = this.switchAnim < 1 ? (1 - this.switchAnim) : 0;
    this.vm.position.set(hx + wob, hy - reloadDip * 0.18 - sw * 0.3 + Math.abs(Math.sin(this.bobT)) * 0.006 * Math.min(1, p.speed / 4), hz + this.kick * 0.05 - this.swing * 0.2);
    this.vm.rotation.set(this.kick * 0.05 + reloadDip * 0.6 - this.swing * 0.8, -0.05 * (1 - this.aimV) + this.swing * 0.5, reloadDip * 0.3 + this.swing * 0.9);
    this.vm.visible = !scoped && p.alive;
    this.muzzleT -= dt; this.flashMesh.visible = this.muzzleT > 0 && this.vm.visible; if (this.flashMesh.visible) { this.flashMesh.rotation.z = rnd() * 6; this.flashMesh.scale.setScalar(0.8 + rnd() * 0.8); }
    // sky + sun follow
    this.map.sky.position.copy(cam.position);
    this.sun.position.set(p.x + this.map.sun.dir[0] * 60, 60 * this.map.sun.dir[1] + 20, p.z + this.map.sun.dir[2] * 60); this.sun.target.position.set(p.x, 0, p.z);
    if (this.rain) { const pos = (this.rain.geometry.attributes.position as THREE.BufferAttribute); const n = pos.count / 2; this.rain.position.set(p.x, 0, p.z); for (let i = 0; i < n; i++) { let y = pos.getY(i * 2) - 26 * dt; if (y < 0) y += 22; pos.setY(i * 2, y); pos.setY(i * 2 + 1, y - 0.7); } pos.needsUpdate = true; }
    this.zoneDisc.rotation.y += dt * 0.2;
  }
  eyeSmooth = 1.6; aimV = 0;
  loop(now: number) {
    if (this.disposed) return; this.raf = requestAnimationFrame(this.loop);
    const minDt = 1000 / this.gfx.fps; if (now - this.lastRender < minDt - 2) return; this.lastRender = now;
    let dt = (now - this.last) / 1000; this.last = now; dt = Math.min(dt, 0.05);
    if (!this.paused) {
      try { this.update(dt); this.updateCamera(dt); this.map.update(now / 1000); } catch (e) { console.error("ZHYAR update error", e); }
      this.hudAcc += dt; if (this.hudAcc > 0.1) { this.hudAcc = 0; this.emitHud(); }
    }
    this.renderer.render(this.scene, this.camera);
  }

  // ---------- minimap ----------
  drawMinimap(cv: HTMLCanvasElement) {
    const g = cv.getContext("2d"); if (!g) return; const S = cv.width; const half = this.map.half;
    if (!this.baseMini) {
      const b = document.createElement("canvas"); b.width = b.height = 512; const c = b.getContext("2d")!; const k = 512 / (half * 2);
      c.fillStyle = this.cfg.map === 0 ? "#6a5a3a" : this.cfg.map === 1 ? "#2a3036" : "#2f4a30"; c.fillRect(0, 0, 512, 512);
      for (const bx of this.world.boxes) { if (bx.maxY - bx.minY < 0.9 && bx.maxY < 2) continue; c.fillStyle = bx.noRay ? "#2a6a9a" : bx.maxY > 6 ? "#8a9098" : "#6c737c"; c.fillRect((bx.minX + half) * k, (bx.minZ + half) * k, Math.max(1, (bx.maxX - bx.minX) * k), Math.max(1, (bx.maxZ - bx.minZ) * k)); }
      this.baseMini = b;
    }
    const p = this.player, view = 42; const k = S / (view * 2); const bk = 512 / (half * 2);
    g.save(); g.clearRect(0, 0, S, S); g.beginPath(); g.arc(S / 2, S / 2, S / 2, 0, Math.PI * 2); g.clip(); g.fillStyle = "#0a0c10"; g.fillRect(0, 0, S, S);
    g.translate(S / 2, S / 2); g.rotate(p.yaw); g.scale(k, k); g.translate(-p.x, -p.z);
    g.drawImage(this.baseMini, -half, -half, half * 2, half * 2); void bk;
    const z = this.map.zone; g.beginPath(); g.arc(z.x, z.z, z.r, 0, Math.PI * 2); g.fillStyle = this.zoneOwner >= 0 ? (this.zoneOwner === 0 ? "rgba(47,107,255,0.4)" : "rgba(255,42,58,0.4)") : "rgba(255,255,255,0.22)"; g.fill(); g.lineWidth = 0.6; g.strokeStyle = "#fff"; g.stroke();
    for (const l of this.loots) { g.fillStyle = "#ffd060"; g.fillRect(l.x - 1, l.z - 1, 2, 2); }
    const T = this.simTime;
    for (const a of this.actors) {
      if (!a.alive || a.isPlayer) continue; const mine = a.team === p.team; if (!mine && a.spot[p.team] < T) continue;
      g.beginPath(); g.arc(a.x, a.z, 2.2, 0, Math.PI * 2); g.fillStyle = a.team === 0 ? "#3a7aff" : "#ff3040"; g.fill(); g.lineWidth = 0.5; g.strokeStyle = "#fff"; g.stroke();
    }
    g.restore();
    g.save(); g.translate(S / 2, S / 2); g.fillStyle = "#fff"; g.beginPath(); g.moveTo(0, -S * 0.05); g.lineTo(S * 0.035, S * 0.035); g.lineTo(0, S * 0.015); g.lineTo(-S * 0.035, S * 0.035); g.closePath(); g.fill(); g.restore();
    g.lineWidth = 3; g.strokeStyle = "rgba(200,210,225,0.9)"; g.beginPath(); g.arc(S / 2, S / 2, S / 2 - 1.5, 0, Math.PI * 2); g.stroke();
  }

  // ---------- teardown ----------
  dispose() {
    this.disposed = true; cancelAnimationFrame(this.raf); this.keyHandlers.forEach((f) => f()); audio.stopMusic(); audio.stopEnv();
    this.scene.traverse((o) => { const m = o as THREE.Mesh; if (m.isMesh || (o as THREE.Line).isLine) { m.geometry?.dispose(); } });
    this.map.dispose(); this.textures.forEach((t) => t.dispose()); this.renderer.dispose(); this.renderer.forceContextLoss();
  }
}
