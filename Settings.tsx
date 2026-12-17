"use client";
import { useRef, useState } from "react";
import { CREDITS, LANGS, LANG_LABEL } from "@/game/data";
import { BtnLayout, DEFAULT_CONTROLS, GFX_PRESETS, Settings as SettingsT, getSave, resetSave, updateSave, useSave } from "@/game/save";
import { useT } from "@/game/i18n";
import { audio } from "@/game/audio";
import { Btn, Icon, Seg, Slider, Toggle } from "./ui";
import type { Say } from "./Screens";

const TABS = ["lang", "gfx", "sound", "controls", "sens", "camera", "notif", "account", "privacy", "credits"] as const;
type Tab = (typeof TABS)[number];
export const BTN_ICON: Record<string, string> = { joy: "plus", fire: "fire", aim: "aim", jump: "jump", crouch: "crouch", sprint: "sprint", reload: "reload", switch: "switch", interact: "interact", util1: "grenade", util2: "med" };

const Row = ({ label, children }: { label: string; children: React.ReactNode }) => <div className="flex items-center justify-between gap-3 py-1 border-b border-white/5"><div className="text-xs flex-1">{label}</div><div className="shrink-0 max-w-[60%]">{children}</div></div>;

export default function Settings({ say, onEdit, onLayout }: { say: Say; onEdit: () => void; onLayout: () => void }) {
  const { t, n } = useT(); const s = useSave(); const st = s.settings; const [tab, setTab] = useState<Tab>("lang"); const [confirm, setConfirm] = useState("");
  const set = (fn: (x: SettingsT) => void) => updateSave((d) => fn(d.settings));
  const pct = (v: number) => n(Math.round(v * 100)) + "%";
  const lv3 = (v: number) => [t("low"), t("medium"), t("high")][v];
  const applyPreset = (p: "low" | "medium" | "high") => set((x) => { x.gfx = p; Object.assign(x, GFX_PRESETS[p]); });
  const custom = (fn: (x: SettingsT) => void) => set((x) => { fn(x); const m = (["low", "medium", "high"] as const).find((k) => Object.entries(GFX_PRESETS[k]).every(([a, b]) => (x as unknown as Record<string, number>)[a] === b)); x.gfx = m ?? x.gfx; });
  const vol = (k: keyof SettingsT["vol"], lab: string) => <Row label={lab}><div className="w-36 flex items-center gap-2"><Slider v={st.vol[k]} onChange={(v) => set((x) => { x.vol[k] = v; })} /><span className="text-[0.65rem] w-8 text-end">{pct(st.vol[k])}</span></div></Row>;
  const exportData = () => { try { const b = new Blob([JSON.stringify(getSave(), null, 2)], { type: "application/json" }); const a = document.createElement("a"); a.href = URL.createObjectURL(b); a.download = "zhyar-save.json"; a.click(); say(t("set.exported"), "ok"); } catch { say(t("error"), "err"); } };
  return (
    <div className="flex h-full gap-2 min-h-0">
      <div className="w-[7.6rem] flex flex-col gap-1 scroll pe-1">{TABS.map((k) => <button key={k} onClick={() => { audio.ui("tab"); setTab(k); setConfirm(""); }} className={`btn !min-h-[1.6rem] !py-0.5 !justify-start !text-[0.72rem] ${tab === k ? "btn-pri" : "btn-ghost"}`}>{t("set." + k)}</button>)}</div>
      <div className="flex-1 min-w-0 scroll pe-2">
        {tab === "lang" && (
          <div className="flex flex-col gap-2"><div className="text-xs text-slate-400">{t("set.langHint")}</div>
            {LANGS.map((l) => <button key={l} onClick={() => { audio.ui("confirm"); set((x) => { x.lang = l; }); }} className={`card p-2.5 flex items-center justify-between ${st.lang === l ? "card-on" : ""}`}><span className="text-lg font-bold" dir={l === "en" ? "ltr" : "rtl"} style={{ fontFamily: l === "en" ? "Rajdhani" : l === "fa" ? "Vazirmatn" : "Noto Kufi Arabic" }}>{LANG_LABEL[l]}</span>{st.lang === l && <Icon n="check" className="w-5 h-5 text-emerald-400" />}</button>)}</div>
        )}
        {tab === "gfx" && (
          <div><Row label={t("gfx.preset")}><Seg opts={(["low", "medium", "high"] as const).map((v) => ({ v, label: t(v) }))} v={st.gfx} onChange={applyPreset} /></Row>
            <Row label={t("gfx.shadow")}><Seg opts={[0, 1, 2].map((v) => ({ v, label: v === 0 ? t("off") : lv3(v) }))} v={st.shadow} onChange={(v) => custom((x) => { x.shadow = v; })} /></Row>
            <Row label={t("gfx.texture")}><Seg opts={[0, 1, 2].map((v) => ({ v, label: lv3(v) }))} v={st.texture} onChange={(v) => custom((x) => { x.texture = v; })} /></Row>
            <Row label={t("gfx.res")}><Seg opts={[0.6, 0.8, 1].map((v) => ({ v, label: pct(v) }))} v={st.res} onChange={(v) => custom((x) => { x.res = v; })} /></Row>
            <Row label={t("gfx.fps")}><Seg opts={[30, 45, 60].map((v) => ({ v, label: n(v) }))} v={st.fps} onChange={(v) => custom((x) => { x.fps = v; })} /></Row>
            <Row label={t("gfx.fx")}><Seg opts={[0, 1, 2].map((v) => ({ v, label: lv3(v) }))} v={st.fx} onChange={(v) => custom((x) => { x.fx = v; })} /></Row>
            <div className="text-[0.65rem] text-slate-400 mt-2">{t("gfx.hint")}</div></div>
        )}
        {tab === "sound" && (
          <div>{vol("master", t("vol.master"))}{vol("music", t("vol.music"))}{vol("sfx", t("vol.sfx"))}{vol("env", t("vol.env"))}{vol("ui", t("vol.ui"))}
            <div className="flex gap-1.5 mt-2 flex-wrap"><Btn onClick={() => audio.shot("rifle", 0.8)}>{t("vol.testSfx")}</Btn><Btn onClick={() => audio.headshot()}>{t("vol.testUi")}</Btn><Btn onClick={() => audio.victory()}>{t("vol.testVictory")}</Btn></div></div>
        )}
        {tab === "controls" && (
          <div><Row label={t("ctl.layout")}><Btn v="pri" onClick={onLayout}><Icon n="gear" className="w-4 h-4" />{t("ctl.edit")}</Btn></Row>
            <Row label={t("ctl.opacity")}><div className="w-36 flex items-center gap-2"><Slider v={st.btnOpacity} min={0.2} max={1} onChange={(v) => set((x) => { x.btnOpacity = v; })} /><span className="text-[0.65rem] w-8">{pct(st.btnOpacity)}</span></div></Row>
            <Row label={t("ctl.reset")}><Btn v="ghost" onClick={() => { set((x) => { x.controls = JSON.parse(JSON.stringify(DEFAULT_CONTROLS)); }); say(t("ctl.resetDone"), "ok"); }}>{t("reset")}</Btn></Row>
            <div className="text-[0.65rem] text-slate-400 mt-2 leading-relaxed">{t("ctl.keys")}</div></div>
        )}
        {tab === "sens" && (
          <div><Row label={t("sens.look")}><div className="w-36 flex items-center gap-2"><Slider v={st.sens} min={0.3} max={2.5} onChange={(v) => set((x) => { x.sens = v; })} /><span className="text-[0.65rem] w-8">{n(st.sens.toFixed(1))}</span></div></Row>
            <Row label={t("sens.ads")}><div className="w-36 flex items-center gap-2"><Slider v={st.adsSens} min={0.2} max={1.5} onChange={(v) => set((x) => { x.adsSens = v; })} /><span className="text-[0.65rem] w-8">{n(st.adsSens.toFixed(1))}</span></div></Row>
            <Row label={t("sens.invert")}><Toggle on={st.invertY} onChange={(v) => set((x) => { x.invertY = v; })} /></Row></div>
        )}
        {tab === "camera" && (
          <div><Row label={t("cam.fov")}><div className="w-36 flex items-center gap-2"><Slider v={st.fov} min={60} max={100} step={1} onChange={(v) => set((x) => { x.fov = v; })} /><span className="text-[0.65rem] w-8">{n(st.fov)}</span></div></Row>
            <Row label={t("cam.bob")}><Toggle on={st.bob} onChange={(v) => set((x) => { x.bob = v; })} /></Row>
            <Row label={t("cam.shake")}><Toggle on={st.shake} onChange={(v) => set((x) => { x.shake = v; })} /></Row></div>
        )}
        {tab === "notif" && (
          <div><Row label={t("notif.feed")}><Toggle on={st.notif.killfeed} onChange={(v) => set((x) => { x.notif.killfeed = v; })} /></Row>
            <Row label={t("notif.hints")}><Toggle on={st.notif.hints} onChange={(v) => set((x) => { x.notif.hints = v; })} /></Row>
            <Row label={t("notif.daily")}><Toggle on={st.notif.daily} onChange={(v) => set((x) => { x.notif.daily = v; })} /></Row></div>
        )}
        {tab === "account" && (
          <div className="flex flex-col gap-2"><Row label={t("acc.profile")}><Btn onClick={onEdit}><Icon n="user" className="w-4 h-4" />{t("profile.edit")}</Btn></Row>
            <Row label={t("acc.reset")}>{confirm === "reset" ? <div className="flex gap-1"><Btn v="red" onClick={() => { resetSave(); say(t("acc.resetDone"), "ok"); setConfirm(""); }}>{t("confirm")}</Btn><Btn v="ghost" onClick={() => setConfirm("")}>{t("cancel")}</Btn></div> : <Btn v="red" onClick={() => setConfirm("reset")}>{t("reset")}</Btn>}</Row>
            <div className="text-[0.65rem] text-slate-400">{t("acc.warn")}</div></div>
        )}
        {tab === "privacy" && (
          <div><Row label={t("priv.country")}><Toggle on={st.privacy.showCountry} onChange={(v) => set((x) => { x.privacy.showCountry = v; })} /></Row>
            <Row label={t("priv.stats")}><Toggle on={st.privacy.showStats} onChange={(v) => set((x) => { x.privacy.showStats = v; })} /></Row>
            <Row label={t("priv.analytics")}><Toggle on={st.privacy.analytics} onChange={(v) => set((x) => { x.privacy.analytics = v; })} /></Row>
            <Row label={t("priv.export")}><Btn onClick={exportData}>{t("priv.exportBtn")}</Btn></Row>
            <div className="text-[0.65rem] text-slate-400 mt-2">{t("priv.note")}</div></div>
        )}
        {tab === "credits" && (
          <div className="flex flex-col items-center justify-center h-full gap-2 text-center py-3" style={{ background: "radial-gradient(ellipse at 50% 40%, rgba(47,107,255,0.14), transparent 60%)" }}>
            <div className="brand metal-text text-5xl font-black">ZHYAR</div><div className="brand text-sm tracking-[0.5em]"><span className="text-[#5d8dff]">CLAN</span> <span className="text-[#ff4a5c]">WAR</span></div>
            <div className="h-px w-40 bg-gradient-to-r from-[#2f6bff] via-white to-[#e0213a]" />
            <div className="text-sm"><span className="text-slate-400">{t("cred.creator")}: </span><b>{CREDITS.creator}</b></div>
            {CREDITS.contact && <div className="text-sm"><span className="text-slate-400">{t("cred.contact")}: </span><b dir="ltr">{CREDITS.contact}</b></div>}
            <div className="text-[0.7rem] text-slate-400 max-w-sm leading-relaxed">{t("cred.thanks")}</div><div className="text-[0.65rem] text-slate-500">{t("cred.version")} 1.0.0</div></div>
        )}
      </div>
    </div>
  );
}

// ------- Control layout editor -------
const LABEL: Record<string, string> = { joy: "ctl.joy", fire: "ctl.fire", aim: "ctl.aim", jump: "ctl.jump", crouch: "ctl.crouch", sprint: "ctl.sprint", reload: "ctl.reload", switch: "ctl.switch", interact: "ctl.interact", util1: "ctl.util1", util2: "ctl.util2" };
export function ControlEditor({ onClose }: { onClose: () => void }) {
  const { t, n } = useT(); const s = useSave(); const [lay, setLay] = useState<Record<string, BtnLayout>>(() => JSON.parse(JSON.stringify(s.settings.controls)));
  const [sel, setSel] = useState("fire"); const area = useRef<HTMLDivElement>(null); const drag = useRef<string | null>(null);
  const move = (e: React.PointerEvent) => {
    if (!drag.current || !area.current) return; const r = area.current.getBoundingClientRect();
    const x = Math.max(4, Math.min(96, ((e.clientX - r.left) / r.width) * 100)), y = Math.max(6, Math.min(94, ((e.clientY - r.top) / r.height) * 100));
    setLay((l) => ({ ...l, [drag.current!]: { ...l[drag.current!], x, y } }));
  };
  const save = () => { updateSave((d) => { d.settings.controls = lay; }); audio.ui("confirm"); onClose(); };
  return (
    <div className="absolute inset-0 z-50 bg-black/90 flex flex-col" dir="ltr">
      <div className="flex items-center justify-between px-3 py-1.5 gap-2">
        <div className="text-sm font-black brand">{t("ctl.edit")}</div><div className="text-[0.65rem] text-slate-400 flex-1 text-center">{t("ctl.dragHint")}</div>
        <div className="flex items-center gap-2 w-56"><span className="text-[0.65rem]">{t("ctl.size")}</span><Slider v={lay[sel].s} min={0.6} max={1.8} onChange={(v) => setLay((l) => ({ ...l, [sel]: { ...l[sel], s: v } }))} /><span className="text-[0.65rem] w-8">{n(lay[sel].s.toFixed(1))}</span></div>
        <Btn v="ghost" onClick={() => setLay(JSON.parse(JSON.stringify(DEFAULT_CONTROLS)))}>{t("reset")}</Btn><Btn v="ghost" sound="back" onClick={onClose}>{t("cancel")}</Btn><Btn v="pri" onClick={save}><Icon n="check" className="w-4 h-4" />{t("save")}</Btn>
      </div>
      <div ref={area} className="relative flex-1 mx-3 mb-3 rounded-lg border border-white/20 overflow-hidden" style={{ background: "linear-gradient(135deg,#10141c,#1a2230)", backgroundImage: "linear-gradient(rgba(255,255,255,0.05) 1px, transparent 1px), linear-gradient(90deg, rgba(255,255,255,0.05) 1px, transparent 1px)", backgroundSize: "10% 10%" }} onPointerMove={move} onPointerUp={() => { drag.current = null; }} onPointerLeave={() => { drag.current = null; }}>
        {Object.entries(lay).map(([id, b]) => { const size = (id === "joy" ? 5 : 3.4) * b.s; return (
          <div key={id} onPointerDown={(e) => { e.currentTarget.setPointerCapture?.(e.pointerId); drag.current = id; setSel(id); audio.ui("tab"); }} className={`absolute rounded-full flex flex-col items-center justify-center text-white touch-none cursor-grab ${sel === id ? "ring-2 ring-[#2f6bff] bg-[#2f6bff]/30" : "bg-white/10 border border-white/40"}`} style={{ left: `${b.x}%`, top: `${b.y}%`, width: `${size}rem`, height: `${size}rem`, transform: "translate(-50%,-50%)", opacity: Math.max(0.5, s.settings.btnOpacity) }}>
            <Icon n={BTN_ICON[id]} className="w-1/2 h-1/2" /><span className="text-[0.5rem] leading-none">{t(LABEL[id])}</span></div>
        ); })}
      </div>
    </div>
  );
}
