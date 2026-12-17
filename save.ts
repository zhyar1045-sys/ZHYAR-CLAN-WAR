"use client";
import { useSyncExternalStore } from "react";
import {
  ACHIEVEMENTS, ALL_ITEMS, BACKPACK, DAILY_POOL, ITEM_MAP, Lang, Look, MAX_LEVEL, MissionDef, SlotKey, StatKey, WEAPON_MAP,
  defaultLook, isLevelReward, isStarter, xpNeed,
} from "./data";

export interface Stats { matches: number; wins: number; losses: number; draws: number; kills: number; deaths: number; headshots: number; damage: number; melee: number; grenade: number; score: number; streak: number }
export interface BtnLayout { x: number; y: number; s: number }
export type Diff = "easy" | "medium" | "hard";
export interface Prefs { map: number; diff: Diff; dur: 5 | 7 | 10; score: 10 | 20 | 30; team: 0 | 1 }
export interface Loadout { primary: string; secondary: string; sidearm: string; melee: string; util1: string; util2: string }
export interface Settings {
  lang: Lang; vol: { master: number; music: number; sfx: number; env: number; ui: number };
  gfx: "low" | "medium" | "high"; shadow: number; texture: number; res: number; fps: number; fx: number;
  sens: number; adsSens: number; invertY: boolean; fov: number; bob: boolean; shake: boolean; btnOpacity: number;
  notif: { killfeed: boolean; hints: boolean; daily: boolean }; privacy: { showCountry: boolean; showStats: boolean; analytics: boolean };
  controls: Record<string, BtnLayout>;
}
export interface DailyMission extends MissionDef { }
export interface SaveData {
  v: 1; registered: boolean; name: string; avatar: number; country: string; kurdFlag: { c1: string; c2: string; c3: string; sun: string };
  level: number; xp: number; coins: number; gems: number; stats: Stats;
  charIdx: number; looks: Look[]; owned: string[]; loadout: Loadout; scope: number; backpack: number;
  prefs: Prefs; settings: Settings; claimed: Record<string, boolean>;
  daily: { date: string; list: DailyMission[]; base: Partial<Record<StatKey, number>>; loginClaimed: boolean };
  introSeen: boolean;
}

export const DEFAULT_CONTROLS: Record<string, BtnLayout> = {
  joy: { x: 13, y: 70, s: 1 }, fire: { x: 88, y: 68, s: 1.3 }, aim: { x: 76, y: 52, s: 1 }, jump: { x: 93, y: 42, s: 0.9 },
  crouch: { x: 78, y: 86, s: 0.8 }, sprint: { x: 28, y: 44, s: 0.9 }, reload: { x: 66, y: 68, s: 0.9 }, switch: { x: 62, y: 86, s: 0.85 },
  interact: { x: 50, y: 84, s: 0.85 }, util1: { x: 40, y: 86, s: 0.8 }, util2: { x: 32, y: 86, s: 0.8 },
};
export const GFX_PRESETS = {
  low: { shadow: 0, texture: 0, res: 0.6, fps: 30, fx: 0 },
  medium: { shadow: 1, texture: 1, res: 0.8, fps: 45, fx: 1 },
  high: { shadow: 2, texture: 2, res: 1, fps: 60, fx: 2 },
};

export const defaultStats = (): Stats => ({ matches: 0, wins: 0, losses: 0, draws: 0, kills: 0, deaths: 0, headshots: 0, damage: 0, melee: 0, grenade: 0, score: 0, streak: 0 });

export function defaultSave(lang: Lang = "en"): SaveData {
  return {
    v: 1, registered: false, name: "", avatar: 0, country: "IQ", kurdFlag: { c1: "#ed1c24", c2: "#ffffff", c3: "#278e43", sun: "#fbd116" },
    level: 1, xp: 0, coins: 500, gems: 20, stats: defaultStats(),
    charIdx: 0, looks: [0, 1, 2, 3, 4, 5].map(() => defaultLook()),
    owned: ALL_ITEMS.filter(isStarter).map((i) => i.id),
    loadout: { primary: "vx7", secondary: "vp5", sidearm: "sp9", melee: "rb1", util1: "pg1", util2: "mk1" },
    scope: 2, backpack: 1,
    prefs: { map: 0, diff: "medium", dur: 5, score: 10, team: 0 },
    settings: {
      lang, vol: { master: 0.8, music: 0.5, sfx: 0.9, env: 0.6, ui: 0.8 }, gfx: "medium", ...GFX_PRESETS.medium,
      sens: 1, adsSens: 0.6, invertY: false, fov: 75, bob: true, shake: true, btnOpacity: 0.7,
      notif: { killfeed: true, hints: true, daily: true }, privacy: { showCountry: true, showStats: true, analytics: false },
      controls: JSON.parse(JSON.stringify(DEFAULT_CONTROLS)),
    },
    claimed: {}, daily: { date: "", list: [], base: {}, loginClaimed: false }, introSeen: false,
  };
}

const KEY = "zhyar_clanwar_save_v1";
function merge<T>(def: T, src: unknown): T {
  if (Array.isArray(def)) return (Array.isArray(src) ? src : def) as T;
  if (def && typeof def === "object") {
    const out: Record<string, unknown> = { ...(def as Record<string, unknown>) };
    if (src && typeof src === "object") {
      for (const k of Object.keys(src as object)) {
        const dv = (def as Record<string, unknown>)[k];
        const sv = (src as Record<string, unknown>)[k];
        out[k] = dv !== undefined && typeof dv === "object" && !Array.isArray(dv) ? merge(dv, sv) : sv !== undefined ? sv : dv;
      }
    }
    return out as T;
  }
  return (typeof src === typeof def ? src : def) as T;
}
export function detectLang(): Lang {
  if (typeof navigator === "undefined") return "en";
  const l = (navigator.language || "en").toLowerCase();
  if (l.startsWith("fa")) return "fa";
  if (l.startsWith("ku") || l.startsWith("ckb")) return "ckb";
  return "en";
}
function sanitize(s: SaveData): SaveData {
  s.level = Math.max(1, Math.min(MAX_LEVEL, Math.floor(s.level) || 1));
  while (s.looks.length < 6) s.looks.push(defaultLook());
  s.looks = s.looks.map((l) => merge(defaultLook(), l));
  s.charIdx = Math.max(0, Math.min(5, s.charIdx | 0));
  grantLevelRewards(s);
  ensureDaily(s);
  return s;
}
function load(): SaveData {
  try {
    const raw = typeof localStorage !== "undefined" ? localStorage.getItem(KEY) : null;
    if (raw) return sanitize(merge(defaultSave(detectLang()), JSON.parse(raw)));
  } catch (e) {
    console.warn("ZHYAR: save load failed, using defaults", e);
  }
  return sanitize(defaultSave(detectLang()));
}

let state: SaveData | null = null;
const subs = new Set<() => void>();
const SERVER = defaultSave("en");
export function getSave(): SaveData {
  if (!state) state = load();
  return state;
}
function persist() {
  try { localStorage.setItem(KEY, JSON.stringify(state)); } catch (e) { console.warn("ZHYAR: save failed", e); }
}
export function updateSave(fn: (s: SaveData) => void) {
  const next: SaveData = JSON.parse(JSON.stringify(getSave()));
  fn(next);
  state = next;
  persist();
  subs.forEach((f) => f());
}
export function resetSave() {
  const lang = getSave().settings.lang;
  state = sanitize(defaultSave(lang));
  persist();
  subs.forEach((f) => f());
}
export function useSave(): SaveData {
  return useSyncExternalStore(
    (cb) => { subs.add(cb); return () => { subs.delete(cb); }; },
    () => getSave(),
    () => SERVER,
  );
}

// ---------- Items & shop ----------
export type BuyReason = "ok" | "owned" | "level" | "funds";
export function canBuy(s: SaveData, id: string): BuyReason {
  const it = ITEM_MAP[id];
  if (!it) return "owned";
  if (s.owned.includes(id)) return "owned";
  if (s.level < it.req) return "level"; // level lock always wins, regardless of funds
  if (isLevelReward(it)) return "level";
  const bal = it.cur === "c" ? s.coins : s.gems;
  return bal >= it.price ? "ok" : "funds";
}
export function buyItem(id: string): BuyReason {
  const r = canBuy(getSave(), id);
  if (r !== "ok") return r;
  updateSave((s) => {
    // re-validate inside the transaction
    const it = ITEM_MAP[id];
    if (s.level < it.req) return;
    if (it.cur === "c") { if (s.coins < it.price) return; s.coins -= it.price; } else { if (s.gems < it.price) return; s.gems -= it.price; }
    s.owned.push(id);
  });
  return "ok";
}
export function grantLevelRewards(s: SaveData) {
  for (const it of ALL_ITEMS) if (isLevelReward(it) && s.level >= it.req && !s.owned.includes(it.id)) s.owned.push(it.id);
}
export function slotAccepts(slot: SlotKey, id: string, lo: Loadout): boolean {
  const w = WEAPON_MAP[id];
  if (!w || !w.slots.includes(slot)) return false;
  if (slot === "primary" && lo.secondary === id) return false;
  if (slot === "secondary" && lo.primary === id) return false;
  if (slot === "util1" && lo.util2 === id) return false;
  if (slot === "util2" && lo.util1 === id) return false;
  return true;
}
export function equipWeapon(slot: SlotKey, id: string): boolean {
  const s = getSave();
  if (!s.owned.includes(id) || !slotAccepts(slot, id, s.loadout)) return false;
  updateSave((n) => { n.loadout[slot] = id; });
  return true;
}
export function capacity(bp: number) { return BACKPACK[bp] ?? BACKPACK[1]; }
export function ownedBackpacks(s: SaveData) { return [1, 2, 3].filter((l) => l === 1 || s.owned.includes("bp" + l)); }

// ---------- Progression ----------
export function addProgress(s: SaveData, xp: number, coins: number, gems: number): number {
  s.coins += coins; s.gems += gems;
  let gained = 0;
  if (s.level < MAX_LEVEL) {
    s.xp += xp;
    while (s.level < MAX_LEVEL && s.xp >= xpNeed(s.level)) {
      s.xp -= xpNeed(s.level); s.level++; gained++;
      s.coins += 100 + s.level * 10;
      if (s.level % 5 === 0) s.gems += 10;
    }
    if (s.level >= MAX_LEVEL) s.xp = 0;
  }
  if (gained) grantLevelRewards(s);
  return gained;
}

export interface MatchResult {
  winner: 0 | 1 | -1; team: 0 | 1; scores: [number, number]; duration: number; abandoned: boolean;
  kills: number; deaths: number; headshots: number; damage: number; melee: number; grenade: number; streak: number;
  map: number; diff: Diff;
}
export interface Rewards { xp: number; coins: number; gems: number; levelsGained: number; outcome: "win" | "loss" | "draw"; newLevel: number }
export function computeRewards(r: MatchResult): { xp: number; coins: number; gems: number } {
  if (r.abandoned) return { xp: 0, coins: 0, gems: 0 };
  const win = r.winner === r.team, draw = r.winner === -1;
  const dm = r.diff === "hard" ? 1.3 : r.diff === "medium" ? 1.0 : 0.8;
  const own = r.scores[r.team];
  const xp = Math.round((60 + r.kills * 12 + r.headshots * 5 + (win ? 150 : draw ? 60 : 20) + (own >= 20 ? 40 : 0)) * dm);
  const coins = Math.round((50 + r.kills * 10 + r.headshots * 4 + (win ? 120 : draw ? 40 : 10)) * dm);
  const gems = win && r.diff === "hard" ? 2 : win ? 1 : 0;
  return { xp, coins, gems };
}
export function applyMatch(r: MatchResult): Rewards {
  const rw = computeRewards(r);
  const out: Rewards = { ...rw, levelsGained: 0, outcome: r.winner === r.team ? "win" : r.winner === -1 ? "draw" : "loss", newLevel: 1 };
  updateSave((s) => {
    const st = s.stats;
    st.matches++;
    if (out.outcome === "win") st.wins++; else if (out.outcome === "draw") st.draws++; else st.losses++;
    st.kills += r.kills; st.deaths += r.deaths; st.headshots += r.headshots; st.damage += Math.round(r.damage);
    st.melee += r.melee; st.grenade += r.grenade; st.score += r.scores[r.team]; st.streak = Math.max(st.streak, r.streak);
    out.levelsGained = addProgress(s, rw.xp, rw.coins, rw.gems);
    out.newLevel = s.level;
  });
  return out;
}

// ---------- Missions ----------
export const todayStr = () => { const d = new Date(); return `${d.getFullYear()}-${d.getMonth() + 1}-${d.getDate()}`; };
export function ensureDaily(s: SaveData) {
  const date = todayStr();
  if (s.daily.date === date && s.daily.list.length) return;
  for (const k of Object.keys(s.claimed)) if (k.startsWith("d_")) delete s.claimed[k];
  let seed = 0; for (const c of date) seed = (seed * 31 + c.charCodeAt(0)) >>> 0;
  const pool = [...DAILY_POOL]; const list: DailyMission[] = [];
  for (let i = 0; i < 3; i++) {
    seed = (seed * 1664525 + 1013904223) >>> 0;
    const p = pool.splice(seed % pool.length, 1)[0];
    list.push({ ...p, id: `d_${date}_${i}` });
  }
  s.daily = { date, list, base: { ...s.stats }, loginClaimed: false };
}
export function missionProgress(s: SaveData, m: MissionDef): number {
  const total = s.stats[m.stat];
  const v = m.id.startsWith("d_") ? total - (s.daily.base[m.stat] ?? 0) : total;
  return Math.max(0, Math.min(m.target, v));
}
export function claimMission(id: string): boolean {
  const s = getSave();
  const m = [...ACHIEVEMENTS, ...s.daily.list].find((x) => x.id === id);
  if (!m || s.claimed[id] || missionProgress(s, m) < m.target) return false;
  updateSave((n) => { n.claimed[id] = true; addProgress(n, m.xp, m.coins, m.gems); });
  return true;
}
export function claimLogin(): boolean {
  if (getSave().daily.loginClaimed) return false;
  updateSave((n) => { n.daily.loginClaimed = true; addProgress(n, 100, 250, 5); });
  return true;
}
export function refreshDaily() { updateSave((s) => ensureDaily(s)); }
