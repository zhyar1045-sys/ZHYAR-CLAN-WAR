"use client";
import { useState } from "react";
import {
  ACCENT_COLORS, ALL_ITEMS, BACKPACK, CATS, CHARS, COSMETICS, CosKind, HAIR_COLORS, ITEM_MAP, ItemKind, Look, OUTFIT_COLORS, SCOPES, ShopItem, SlotKey, WEAPONS, WEAPON_MAP, WeaponDef,
} from "@/game/data";
import { SaveData, buyItem, canBuy, equipWeapon, ownedBackpacks, slotAccepts, updateSave, useSave } from "@/game/save";
import { useT } from "@/game/i18n";
import { audio } from "@/game/audio";
import { Bar, Btn, CurIcon, Icon, Seg } from "./ui";

export type Say = (msg: string, kind?: "ok" | "err") => void;
const hexs = (c: number) => "#" + c.toString(16).padStart(6, "0");

export function useBuy(say: Say) {
  const { t } = useT();
  return (id: string) => {
    const it = ITEM_MAP[id]; const r = buyItem(id);
    if (r === "ok") { audio.ui("buy"); say(t("shop.bought"), "ok"); return true; }
    audio.ui("error");
    if (r === "level") say(t("shop.lockedLevel", { n: it.req }), "err"); else if (r === "funds") say(t("shop.noFunds"), "err");
    return false;
  };
}
export function PriceTag({ it, s }: { it: ShopItem; s: SaveData }) {
  const { fmt, n, t } = useT(); const st = canBuy(s, it.id);
  if (st === "owned") return <span className="text-[0.65rem] text-emerald-400 font-bold">{t("owned")}</span>;
  if (s.level < it.req) return <span className="text-[0.65rem] text-red-400 font-bold flex items-center gap-0.5"><Icon n="lock" className="w-3 h-3" />{t("level")} {n(it.req)}</span>;
  if (it.price === 0) return <span className="text-[0.65rem] text-slate-400">{t("reward")}</span>;
  return <span className={`text-[0.7rem] font-bold flex items-center gap-0.5 ${st === "funds" ? "text-red-300" : "text-white"}`}><CurIcon cur={it.cur} className="w-3 h-3" />{fmt(it.price)}</span>;
}

const KIND_ORDER: CosKind[] = ["skin", "outfit", "headgear", "mask", "gloves", "bpskin", "accessory", "fx"];
export function CharacterScreen({ say }: { say: Say }) {
  const { t, nm, n } = useT(); const s = useSave(); const buy = useBuy(say); const [tab, setTab] = useState<CosKind | "colors">("skin");
  const look = s.looks[s.charIdx];
  const setLook = (p: Partial<Look>) => updateSave((d) => { Object.assign(d.looks[d.charIdx], p); });
  const act = (id: string, kind: CosKind) => {
    if (s.owned.includes(id) || (!s.owned.includes(id) && buy(id))) { setLook({ [kind]: id } as Partial<Look>); audio.ui("tab"); }
  };
  const tabs: (CosKind | "colors")[] = [...KIND_ORDER, "colors"];
  return (
    <div className="flex h-full gap-2 min-h-0 pointer-events-none">
      <div className="w-[5.2rem] flex flex-col gap-1 scroll pointer-events-auto">
        {CHARS.map((c, i) => (
          <button key={i} onClick={() => { audio.ui("tab"); updateSave((d) => { d.charIdx = i; }); }} className={`card p-1 flex flex-col items-center ${s.charIdx === i ? "card-on" : ""}`}>
            <div className="w-9 h-9 rounded-full relative overflow-hidden border border-white/30" style={{ background: hexs(c.skin) }}>
              <div className="absolute inset-x-0 top-0 h-3.5" style={{ background: hexs(c.hairCol) }} /><div className="absolute left-2 top-4 w-1 h-1 rounded-full bg-black/80" /><div className="absolute right-2 top-4 w-1 h-1 rounded-full bg-black/80" />
              {c.beard && <div className="absolute inset-x-1.5 bottom-0 h-2 rounded-b-full" style={{ background: hexs(c.hairCol) }} />}
            </div>
            <div className="text-[0.65rem] font-bold leading-tight mt-0.5">{nm(c.n)}</div><div className="text-[0.55rem] text-slate-400 leading-tight">{nm(c.role)}</div>
          </button>
        ))}
      </div>
      <div className="flex-1" />
      <div className="w-[17.5rem] flex flex-col min-h-0 gap-1 pointer-events-auto">
        <div className="scroll-x flex gap-1 pb-1">{tabs.map((k) => <button key={k} onClick={() => { audio.ui("tab"); setTab(k); }} className={`seg ${tab === k ? "seg-on" : ""}`}>{t("cos." + k)}</button>)}</div>
        <div className="scroll flex-1 pe-1">
          {tab !== "colors" ? (
            <div className="grid grid-cols-2 gap-1.5">
              {COSMETICS.filter((c) => c.kind === tab).map((c) => {
                const on = look[c.kind] === c.id; const it = ITEM_MAP[c.id]; const owned = s.owned.includes(c.id); const lock = !owned && s.level < c.req;
                return (
                  <button key={c.id} onClick={() => act(c.id, c.kind)} className={`card p-1.5 text-start flex flex-col gap-0.5 ${on ? "card-on" : ""} ${lock ? "card-lock" : ""}`}>
                    <div className="flex items-center gap-1">{c.kind === "fx" && <span className="w-3 h-3 rounded-full" style={{ background: hexs(c.col ?? 0xffffff) }} />}<span className="text-[0.72rem] font-bold leading-tight flex-1">{nm(c.n)}</span>{on && <Icon n="check" className="w-3.5 h-3.5 text-emerald-400" />}</div>
                    <div className="flex items-center justify-between">{c.vip && <span className="text-[0.55rem] px-1 rounded bg-amber-400/20 text-amber-300 font-bold">VIP</span>}<PriceTag it={it} s={s} /></div>
                  </button>
                );
              })}
            </div>
          ) : (
            <div className="flex flex-col gap-2 p-1">
              {([["col.outfit", OUTFIT_COLORS, "cOutfit"], ["col.accent", ACCENT_COLORS, "cAccent"], ["col.hair", [-1, ...HAIR_COLORS], "cHair"]] as const).map(([lab, arr, key]) => (
                <div key={lab}><div className="text-[0.7rem] text-slate-400 mb-1">{t(lab)}</div>
                  <div className="flex flex-wrap gap-1.5">{(arr as readonly number[]).map((c, i) => {
                    const idx = key === "cHair" ? i - 1 : i; const sel = look[key] === idx;
                    return <button key={i} onClick={() => { audio.ui("tab"); setLook({ [key]: idx } as Partial<Look>); }} className={`w-6 h-6 rounded-full border-2 ${sel ? "border-white scale-110" : "border-white/25"} flex items-center justify-center`} style={{ background: c < 0 ? "linear-gradient(135deg,#444,#999)" : hexs(c) }}>{c < 0 && <span className="text-[0.5rem]">{t("auto")}</span>}</button>;
                  })}</div></div>
              ))}
            </div>
          )}
        </div>
        <div className="text-[0.65rem] text-slate-400">{t("char.drag")} • {t("level")} {n(s.level)}</div>
      </div>
    </div>
  );
}

const SLOTS: SlotKey[] = ["primary", "secondary", "sidearm", "melee", "util1", "util2"];
export function WStats({ w }: { w: WeaponDef }) {
  const { t, n } = useT(); const melee = w.cat === "melee";
  const rows: [string, number, number][] = melee ? [["st.dmg", w.dmg, 100], ["st.rate", w.rpm, 120], ["st.range", w.range, 3.5]] : w.cat === "utility" || w.cat === "defensive" ? [] : [["st.dmg", w.dmg * (w.pellets > 1 ? w.pellets * 0.6 : 1), 140], ["st.rate", w.rpm, 900], ["st.mag", w.mag, 75], ["st.range", w.range, 260], ["st.ctrl", Math.max(3, 100 - w.spread * 1400), 100]];
  return <div className="flex flex-col gap-0.5">{rows.map(([k, v, m]) => <div key={k} className="flex items-center gap-1"><span className="w-12 text-[0.6rem] text-slate-400">{t(k)}</span><Bar v={v} max={m} className="h-1.5 flex-1" color="#2f6bff" /><span className="w-7 text-[0.6rem] text-end">{n(Math.round(v))}</span></div>)}</div>;
}
export function LoadoutScreen({ say }: { say: Say }) {
  const { t, nm, n } = useT(); const s = useSave(); const [slot, setSlot] = useState<SlotKey>("primary");
  const lo = s.loadout; const opts = WEAPONS.filter((w) => w.slots.includes(slot) && s.owned.includes(w.id));
  const used = (["primary", "secondary", "sidearm"] as const).reduce((a, k) => a + WEAPON_MAP[lo[k]].mags, 0); const cap = BACKPACK[s.backpack].mags;
  const eq = (w: WeaponDef) => { if (!equipWeapon(slot, w.id)) { audio.ui("error"); say(t("loadout.dup"), "err"); } else audio.ui("confirm"); };
  return (
    <div className="flex h-full gap-2 min-h-0">
      <div className="w-[11rem] flex flex-col gap-1">
        <div className="grid grid-cols-2 gap-1">{SLOTS.map((k) => { const w = WEAPON_MAP[lo[k]]; return (
          <button key={k} onClick={() => { audio.ui("tab"); setSlot(k); }} className={`card p-1.5 text-start ${slot === k ? "card-on" : ""}`}><div className="text-[0.55rem] uppercase text-slate-400">{t("slot." + k)}</div><div className="text-[0.7rem] font-bold leading-tight">{nm(w.n)}</div><div className="text-[0.55rem] text-blue-300">{t("cat." + w.cat)}</div></button>
        ); })}</div>
        <div className="text-[0.6rem] text-slate-400 leading-tight">{t("loadout.limits")}</div>
        <div className="panel p-1.5 flex flex-col gap-1">
          <div className="flex items-center justify-between text-[0.65rem]"><span className="font-bold">{t("backpack")}</span><span>{t("level")} {n(s.backpack)}</span></div>
          <Seg opts={[1, 2, 3].map((l) => ({ v: l, label: n(l), locked: !ownedBackpacks(s).includes(l) }))} v={s.backpack} onChange={(v) => updateSave((d) => { d.backpack = v; })} />
          <div className="text-[0.6rem] text-slate-400">{t("inv.mags")}: {n(used)} / {n(cap)}</div><Bar v={used} max={cap} color={used > cap ? "#e0213a" : "#2f6bff"} className="h-1.5" />
        </div>
        <div className="panel p-1.5 flex flex-col gap-1"><div className="text-[0.65rem] font-bold">{t("optic")}</div>
          <Seg opts={SCOPES.map((x) => ({ v: x, label: n(x) + "x", locked: !s.owned.includes("sc" + x) }))} v={s.scope} onChange={(v) => updateSave((d) => { d.scope = v; })} /></div>
      </div>
      <div className="flex-1 min-w-0 flex flex-col">
        <div className="text-xs font-bold mb-1">{t("slot." + slot)} — {t("loadout.choose")}</div>
        <div className="scroll flex-1 grid grid-cols-2 gap-1.5 content-start pe-1">
          {opts.map((w) => { const on = lo[slot] === w.id; const ok = on || slotAccepts(slot, w.id, lo); return (
            <button key={w.id} onClick={() => eq(w)} className={`card p-1.5 text-start ${on ? "card-on" : ""} ${ok ? "" : "opacity-50"}`}>
              <div className="flex items-center justify-between"><span className="text-[0.75rem] font-bold">{nm(w.n)}</span>{on && <Icon n="check" className="w-3.5 h-3.5 text-emerald-400" />}</div>
              <div className="text-[0.55rem] text-blue-300 mb-0.5">{t("cat." + w.cat)}{w.scopable ? ` • ${t("optic")}` : ""}</div><WStats w={w} />
            </button>
          ); })}
        </div>
      </div>
    </div>
  );
}

export function InventoryScreen({ say }: { say: Say }) {
  const { t, nm, n } = useT(); const s = useSave(); const [tab, setTab] = useState<"w" | "c" | "p">("w");
  const lo = s.loadout; const cap = BACKPACK[s.backpack]; const used = (["primary", "secondary", "sidearm"] as const).reduce((a, k) => a + WEAPON_MAP[lo[k]].mags, 0);
  const owned = ALL_ITEMS.filter((i) => s.owned.includes(i.id));
  const quick = (w: WeaponDef) => { const k = SLOTS.find((x) => w.slots.includes(x) && slotAccepts(x, w.id, lo)) ?? w.slots[0]; if (equipWeapon(k, w.id)) { audio.ui("confirm"); say(t("inv.equipped") + " → " + t("slot." + k), "ok"); } else { audio.ui("error"); say(t("loadout.dup"), "err"); } };
  return (
    <div className="flex h-full gap-2 min-h-0">
      <div className="w-[10rem] flex flex-col gap-1.5">
        <div className="panel p-2 flex flex-col gap-1"><div className="flex items-center gap-1 text-xs font-bold"><Icon n="bag" className="w-4 h-4 text-blue-300" />{t("backpack")} {n(s.backpack)}</div>
          <div className="text-[0.65rem] text-slate-400">{t("inv.cap")}</div><Bar v={used} max={cap.mags} color={used > cap.mags ? "#e0213a" : "#2f6bff"} className="h-2" /><div className="text-[0.65rem]">{n(used)} / {n(cap.mags)} {t("inv.mags")}</div>
          <div className="text-[0.65rem] text-slate-400">{t("inv.utilBonus")}: +{n(cap.util)}</div></div>
        <div className="panel p-2 text-[0.68rem] flex flex-col gap-0.5">{SLOTS.map((k) => <div key={k} className="flex justify-between gap-1"><span className="text-slate-400">{t("slot." + k)}</span><span className="font-bold truncate">{nm(WEAPON_MAP[lo[k]].n)}</span></div>)}</div>
        <div className="text-[0.62rem] text-slate-400">{t("inv.loot")}</div>
      </div>
      <div className="flex-1 min-w-0 flex flex-col gap-1">
        <Seg opts={[{ v: "w", label: t("inv.weapons") }, { v: "c", label: t("inv.cosmetics") }, { v: "p", label: t("inv.packs") }]} v={tab} onChange={setTab} />
        <div className="scroll flex-1 grid grid-cols-3 gap-1.5 content-start pe-1">
          {owned.filter((i) => (tab === "w" ? i.kind === "weapon" : tab === "p" ? i.kind === "backpack" || i.kind === "scope" : i.kind !== "weapon" && i.kind !== "backpack" && i.kind !== "scope")).map((i) => (
            <button key={i.id} className="card p-1.5 text-start" onClick={() => { if (i.kind === "weapon") quick(WEAPON_MAP[i.id]); else if (i.kind === "backpack") updateSave((d) => { d.backpack = i.v; }); else if (i.kind === "scope") updateSave((d) => { d.scope = i.v; }); }}>
              <div className="text-[0.72rem] font-bold leading-tight">{nm(i.n)}</div><div className="text-[0.55rem] text-blue-300">{t("kind." + i.kind)}</div>
              {i.kind === "weapon" && Object.values(lo).includes(i.id) && <div className="text-[0.55rem] text-emerald-400 font-bold">{t("equipped")}</div>}
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}

export function WeaponsScreen({ say, onPick }: { say: Say; onPick: (id: string) => void }) {
  const { t, nm, n } = useT(); const s = useSave(); const buy = useBuy(say); const [cat, setCat] = useState(CATS[0]); const [sel, setSel] = useState("vx7");
  const list = WEAPONS.filter((w) => w.cat === cat); const w = WEAPON_MAP[sel] ?? list[0]; const it = ITEM_MAP[w.id];
  const pick = (id: string) => { setSel(id); onPick(id); audio.ui("tab"); };
  return (
    <div className="flex h-full gap-2 min-h-0 pointer-events-none">
      <div className="w-[11rem] flex flex-col gap-1 min-h-0 pointer-events-auto">
        <div className="scroll-x flex gap-1 pb-1 shrink-0">{CATS.map((c) => <button key={c} className={`seg ${cat === c ? "seg-on" : ""}`} onClick={() => { audio.ui("tab"); setCat(c); const f = WEAPONS.find((x) => x.cat === c)!; pick(f.id); }}>{t("cat." + c)}</button>)}</div>
        <div className="scroll flex-1 flex flex-col gap-1 pe-1">
          {list.map((x) => { const i2 = ITEM_MAP[x.id]; return (
            <button key={x.id} onClick={() => pick(x.id)} className={`card p-1.5 text-start flex items-center justify-between ${sel === x.id ? "card-on" : ""} ${!s.owned.includes(x.id) && s.level < x.req ? "card-lock" : ""}`}>
              <span className="text-[0.72rem] font-bold leading-tight">{nm(x.n)}</span><PriceTag it={i2} s={s} /></button>
          ); })}
        </div>
      </div>
      <div className="flex-1" />
      <div className="w-[11.5rem] flex flex-col gap-1.5 pointer-events-auto">
        <div className="panel p-2 flex flex-col gap-1.5"><div className="text-sm font-bold leading-tight">{nm(w.n)}</div>
          <div className="flex gap-1 flex-wrap"><span className="text-[0.6rem] px-1 rounded bg-blue-500/20 text-blue-300">{t("cat." + w.cat)}</span>{w.vip && <span className="text-[0.6rem] px-1 rounded bg-amber-400/20 text-amber-300 font-bold">VIP</span>}{w.scopable && <span className="text-[0.6rem] px-1 rounded bg-white/10">{t("optic")}</span>}</div>
          <WStats w={w} />
          {(w.cat === "utility" || w.cat === "defensive") && <div className="text-[0.65rem] text-slate-300">{t("util." + w.sub)} • {t("util.charges")}: {n(w.charges)}</div>}
        </div>
        {s.owned.includes(w.id) ? (
          <div className="flex flex-col gap-1">{w.slots.map((k) => { const on = s.loadout[k] === w.id; return <Btn key={k} v={on ? "ghost" : "pri"} onClick={() => { if (equipWeapon(k, w.id)) { audio.ui("confirm"); say(t("inv.equipped"), "ok"); } else { audio.ui("error"); say(t("loadout.dup"), "err"); } }}>{on ? <><Icon n="check" className="w-3.5 h-3.5" />{t("equipped")}</> : `${t("equip")} (${t("slot." + k)})`}</Btn>; })}</div>
        ) : (
          <Btn v={s.level < it.req ? "ghost" : "gold"} disabled={s.level < it.req} onClick={() => buy(w.id)}>{s.level < it.req ? <><Icon n="lock" className="w-3.5 h-3.5" />{t("level")} {n(it.req)}</> : <><CurIcon cur={it.cur} className="w-3.5 h-3.5" />{t("buy")} {n(it.price)}</>}</Btn>
        )}
      </div>
    </div>
  );
}

const GROUPS: { id: string; kinds: ItemKind[] }[] = [
  { id: "all", kinds: [] }, { id: "weapon", kinds: ["weapon"] }, { id: "skins", kinds: ["skin", "outfit"] }, { id: "gear", kinds: ["headgear", "mask", "gloves", "accessory"] }, { id: "packs", kinds: ["bpskin", "backpack", "scope"] }, { id: "fx", kinds: ["fx"] },
];
export function ShopScreen({ say }: { say: Say }) {
  const { t, nm, n, fmt } = useT(); const s = useSave(); const buy = useBuy(say); const [shop, setShop] = useState<"std" | "prem" | "vip">("std"); const [grp, setGrp] = useState("all");
  const g = GROUPS.find((x) => x.id === grp)!;
  const items = ALL_ITEMS.filter((i) => (shop === "std" ? i.cur === "c" : shop === "prem" ? i.cur === "g" && i.kind !== "weapon" : i.vip && i.kind === "weapon") && (!g.kinds.length || g.kinds.includes(i.kind)) && !(i.price === 0 && i.req <= 1));
  return (
    <div className="flex flex-col h-full gap-1.5 min-h-0">
      <div className="flex items-center justify-between gap-2">
        <Seg opts={[{ v: "std", label: t("shop.std") }, { v: "prem", label: t("shop.prem") }, { v: "vip", label: t("shop.vip") }]} v={shop} onChange={setShop} />
        <div className="flex items-center gap-3 text-xs font-bold"><span className="flex items-center gap-1"><CurIcon cur="c" />{fmt(s.coins)}</span><span className="flex items-center gap-1"><CurIcon cur="g" />{fmt(s.gems)}</span></div>
      </div>
      <div className="scroll-x flex gap-1 shrink-0">{GROUPS.map((x) => <button key={x.id} className={`seg ${grp === x.id ? "seg-on" : ""}`} onClick={() => { audio.ui("tab"); setGrp(x.id); }}>{t("grp." + x.id)}</button>)}</div>
      <div className="scroll flex-1 grid grid-cols-4 gap-1.5 content-start pe-1">
        {items.map((i) => { const st = canBuy(s, i.id); const lock = st !== "owned" && s.level < i.req; return (
          <div key={i.id} className={`card p-1.5 flex flex-col gap-1 cursor-default ${lock ? "card-lock" : ""} ${i.vip ? "!border-amber-400/50" : ""}`}>
            <div className="text-[0.72rem] font-bold leading-tight min-h-[1.9rem]">{nm(i.n)}</div>
            <div className="flex items-center justify-between"><span className="text-[0.55rem] text-blue-300">{t("kind." + i.kind)}</span>{i.vip && <span className="text-[0.55rem] px-1 rounded bg-amber-400/20 text-amber-300 font-bold">VIP</span>}</div>
            {i.kind === "weapon" && <div className="text-[0.55rem] text-slate-400">{t("cat." + WEAPON_MAP[i.id].cat)}</div>}
            {st === "owned" ? <div className="text-[0.7rem] text-emerald-400 font-bold text-center py-1">{t("owned")}</div>
              : lock ? <div className="rounded bg-red-500/15 border border-red-500/40 text-red-300 text-[0.65rem] font-bold text-center py-1 flex items-center justify-center gap-1"><Icon n="lock" className="w-3 h-3" />{t("level")} {n(i.req)}</div>
                : <Btn v="gold" className="!min-h-[1.5rem] !py-0 !text-[0.7rem]" onClick={() => buy(i.id)}><CurIcon cur={i.cur} className="w-3 h-3" />{fmt(i.price)}</Btn>}
          </div>
        ); })}
      </div>
    </div>
  );
}
