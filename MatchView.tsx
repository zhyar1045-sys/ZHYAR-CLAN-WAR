"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import { BACKPACK, MAPS, WEAPON_MAP } from "@/game/data";
import { BtnLayout, MatchResult, getSave, updateSave, useSave } from "@/game/save";
import { Gfx, HudState, Input, Match } from "@/game/engine";
import { useT } from "@/game/i18n";
import { audio } from "@/game/audio";
import { Avatar, Bar, Btn, Icon, Slider } from "./ui";
import { BTN_ICON } from "./Settings";

const LABELS: Record<string, string> = { fire: "ctl.fire", aim: "ctl.aim", jump: "ctl.jump", crouch: "ctl.crouch", sprint: "ctl.sprint", reload: "ctl.reload", switch: "ctl.switch", interact: "ctl.interact", util1: "ctl.util1", util2: "ctl.util2" };
const TC = ["#2f6bff", "#ff2a3a"], TCL = ["#6aa0ff", "#ff6a78"];

function Ctl({ id, lay, op, active, on, off, icon }: { id: string; lay: BtnLayout; op: number; active?: boolean; on: () => void; off?: () => void; icon?: string }) {
  const size = (id === "fire" ? 4.2 : 3.2) * lay.s;
  return (
    <div className="absolute touch-none rounded-full flex items-center justify-center text-white" style={{ left: `${lay.x}%`, top: `${lay.y}%`, width: `${size}rem`, height: `${size}rem`, transform: "translate(-50%,-50%)", opacity: op, background: active ? "radial-gradient(circle, rgba(47,107,255,0.75), rgba(20,40,110,0.7))" : id === "fire" ? "radial-gradient(circle, rgba(224,33,58,0.6), rgba(80,10,20,0.6))" : "radial-gradient(circle, rgba(60,66,80,0.65), rgba(14,16,22,0.7))", border: `2px solid ${active ? "#8fb0ff" : "rgba(220,226,238,0.55)"}`, boxShadow: active ? "0 0 12px #2f6bff" : "0 2px 8px rgba(0,0,0,0.6)" }}
      onPointerDown={(e) => { e.preventDefault(); e.stopPropagation(); e.currentTarget.setPointerCapture?.(e.pointerId); on(); }} onPointerUp={(e) => { e.stopPropagation(); off?.(); }} onPointerCancel={() => off?.()} onContextMenu={(e) => e.preventDefault()}>
      <Icon n={icon ?? BTN_ICON[id]} className={id === "fire" ? "w-1/2 h-1/2" : "w-[48%] h-[48%]"} sw={2.2} />
    </div>
  );
}

function Joystick({ lay, op, input }: { lay: BtnLayout; op: number; input: Input }) {
  const base = useRef<HTMLDivElement>(null); const knob = useRef<HTMLDivElement>(null); const pid = useRef<number | null>(null);
  const size = 5 * lay.s;
  const upd = (e: React.PointerEvent) => {
    const r = base.current!.getBoundingClientRect(); const R = r.width / 2; let dx = (e.clientX - (r.left + R)) / R, dy = (e.clientY - (r.top + R)) / R; const l = Math.hypot(dx, dy); if (l > 1) { dx /= l; dy /= l; }
    input.moveX = Math.abs(dx) < 0.08 ? 0 : dx; input.moveY = Math.abs(dy) < 0.08 ? 0 : -dy; if (-dy > 0.85 && Math.abs(dx) < 0.6) input.sprint = true;
    if (knob.current) knob.current.style.transform = `translate(${dx * R * 0.55}px, ${dy * R * 0.55}px)`;
  };
  const end = () => { pid.current = null; input.moveX = 0; input.moveY = 0; input.sprint = false; if (knob.current) knob.current.style.transform = "translate(0,0)"; };
  return (
    <div className="absolute touch-none" style={{ left: `${lay.x}%`, top: `${lay.y}%`, width: `${size * 1.7}rem`, height: `${size * 1.7}rem`, transform: "translate(-50%,-50%)" }}
      onPointerDown={(e) => { if (pid.current !== null) return; pid.current = e.pointerId; e.currentTarget.setPointerCapture?.(e.pointerId); upd(e); }} onPointerMove={(e) => { if (pid.current === e.pointerId) upd(e); }} onPointerUp={(e) => { if (pid.current === e.pointerId) end(); }} onPointerCancel={end}>
      <div ref={base} className="absolute rounded-full" style={{ inset: "15%", opacity: op, background: "radial-gradient(circle, rgba(30,34,44,0.5), rgba(10,12,18,0.6))", border: "2px solid rgba(220,226,238,0.5)" }}>
        <div ref={knob} className="absolute rounded-full" style={{ inset: "27%", background: "radial-gradient(circle at 35% 30%, #e8edf5, #6a7488)", boxShadow: "0 0 10px rgba(47,107,255,0.6)" }} />
      </div>
    </div>
  );
}

export default function MatchView({ onFinish, onQuit }: { onFinish: (r: MatchResult, e: { shots: number; hits: number }) => void; onQuit: () => void }) {
  const { t, n, nm, dir } = useT(); const s = useSave(); const cv = useRef<HTMLCanvasElement>(null); const mini = useRef<HTMLCanvasElement>(null); const eng = useRef<Match | null>(null);
  const [hud, setHud] = useState<HudState | null>(null); const [err, setErr] = useState(""); const [panel, setPanel] = useState<"none" | "pause" | "inv">("none"); const [leave, setLeave] = useState(false);
  const finishRef = useRef(onFinish); finishRef.current = onFinish; const doneRef = useRef(false);
  useEffect(() => {
    const c = cv.current!; const save = getSave(); const st = save.settings;
    const gfx: Gfx = { shadow: st.shadow, texture: st.texture, res: st.res, fps: st.fps, fx: st.fx, fov: st.fov, sens: st.sens, adsSens: st.adsSens, invertY: st.invertY, bob: st.bob, shake: st.shake };
    let m: Match | null = null;
    try { m = new Match(c, { map: save.prefs.map, diff: save.prefs.diff, dur: save.prefs.dur, score: save.prefs.score, team: save.prefs.team }, save, gfx, setHud, (r, e) => { if (doneRef.current) return; doneRef.current = true; finishRef.current(r, e); }); eng.current = m; }
    catch (e) { console.error(e); setErr(String(e)); return; }
    const ro = new ResizeObserver(() => m?.resize()); ro.observe(c);
    const iv = setInterval(() => { if (mini.current && m && !m.paused) m.drawMinimap(mini.current); }, 110);
    return () => { clearInterval(iv); ro.disconnect(); m?.dispose(); eng.current = null; };
  }, []);
  const E = () => eng.current; const inp = () => eng.current?.input;
  const pause = useCallback((p: "pause" | "inv" | "none") => { setPanel(p); E()?.setPaused(p !== "none"); }, []);
  // look layer
  const look = useRef<{ id: number; x: number; y: number } | null>(null);
  if (err) return <div className="absolute inset-0 flex flex-col items-center justify-center gap-3 bg-black"><div className="text-red-400 text-sm max-w-md text-center">{t("match.err")}</div><Btn onClick={onQuit}>{t("back")}</Btn></div>;
  const h = hud; const C = s.settings.controls; const op = s.settings.btnOpacity; const myTeam = s.prefs.team;
  const mm = (v: number) => n(`${Math.floor(v / 60)}:${String(Math.floor(v % 60)).padStart(2, "0")}`);
  const noteText = (nt: HudState["notes"][number]) => t(nt.key, { a: nt.arg ?? "" }).replace("{a}", nt.arg ?? "");
  const zoneTxt = !h ? "" : h.zone.owner === 0 ? t("team.alpha") : h.zone.owner === 1 ? t("team.bravo") : h.zone.owner === -2 ? t("zone.contested") : t("zone.neutral");
  const win = h?.winner === myTeam, draw = h?.winner === -1;
  return (
    <div className="absolute inset-0 bg-black overflow-hidden" dir="ltr" onContextMenu={(e) => e.preventDefault()}>
      <canvas ref={cv} className="absolute inset-0 w-full h-full" />
      {/* look layer */}
      <div className="absolute inset-0 touch-none" onPointerDown={(e) => { if (e.pointerType === "mouse") { const c = cv.current; if (document.pointerLockElement !== c) { c?.requestPointerLock?.(); return; } if (e.button === 0) { const i = inp(); if (i) i.fire = true; } else if (e.button === 2) { const i = inp(); if (i) i.aim = !i.aim; } return; } if (look.current) return; look.current = { id: e.pointerId, x: e.clientX, y: e.clientY }; e.currentTarget.setPointerCapture?.(e.pointerId); }}
        onPointerMove={(e) => { const l = look.current; if (!l || l.id !== e.pointerId || e.pointerType === "mouse") return; const i = inp(); if (i) { i.lookDX += (e.clientX - l.x) * 1.5; i.lookDY += (e.clientY - l.y) * 1.5; } l.x = e.clientX; l.y = e.clientY; }}
        onPointerUp={(e) => { if (e.pointerType === "mouse") { const i = inp(); if (i && e.button === 0) i.fire = false; return; } if (look.current?.id === e.pointerId) look.current = null; }} onPointerCancel={() => { look.current = null; }} />
      {h && (
        <>
          {/* vignettes */}
          {h.dmgT > 0 && <div className="absolute inset-0 pointer-events-none" style={{ boxShadow: `inset 0 0 ${5 * h.dmgT + 2}rem rgba(255,0,20,${0.75 * h.dmgT})` }} />}
          {h.dmgT > 0.3 && <div className="absolute left-1/2 top-1/2 w-0 h-0 pointer-events-none" style={{ transform: `rotate(${h.dmgAngle}rad)` }}><div className="absolute -translate-x-1/2 -translate-y-[6.5rem] border-x-[0.7rem] border-x-transparent border-b-[1.2rem] border-b-red-500" style={{ opacity: h.dmgT }} /></div>}
          {h.flash > 0 && <div className="absolute inset-0 bg-white pointer-events-none" style={{ opacity: Math.min(1, h.flash * 1.3) }} />}
          {h.scoped && <div className="absolute inset-0 pointer-events-none" style={{ background: "radial-gradient(circle at 50% 50%, transparent 0, transparent 38vh, #000 39vh)" }}><div className="absolute left-0 right-0 top-1/2 h-px bg-black/80" /><div className="absolute top-0 bottom-0 left-1/2 w-px bg-black/80" /><div className="absolute left-1/2 top-1/2 w-1.5 h-1.5 rounded-full bg-red-500 -translate-x-1/2 -translate-y-1/2" /><div className="absolute left-[56%] top-[56%] text-xs font-bold text-white/80">{n(h.scope)}x</div></div>}
          {!h.scoped && h.dead === 0 && <div className="absolute left-1/2 top-1/2 pointer-events-none -translate-x-1/2 -translate-y-1/2"><div className={`relative ${h.aim ? "w-3 h-3" : "w-6 h-6"} transition-all`}>{[["top-0 left-1/2 w-px h-[35%]"], ["bottom-0 left-1/2 w-px h-[35%]"], ["left-0 top-1/2 h-px w-[35%]"], ["right-0 top-1/2 h-px w-[35%]"]].map((c, i) => <div key={i} className={`absolute bg-white/90 ${c[0]}`} />)}<div className="absolute left-1/2 top-1/2 w-0.5 h-0.5 -translate-x-1/2 -translate-y-1/2 bg-white" />
            {h.hit > 0 && <div className={`absolute -inset-1.5 ${h.hitHead ? "text-red-500" : "text-white"}`}><Icon n="close" className="w-full h-full" sw={3} /></div>}</div></div>}
          {/* top: minimap + squad */}
          <div className="absolute start-2 top-2 flex items-start gap-1.5 pointer-events-none">
            <div className="relative"><canvas ref={mini} width={180} height={180} className="w-[6.4rem] h-[6.4rem] rounded-full shadow-[0_0_14px_rgba(0,0,0,0.8)]" /><div className="absolute -bottom-1 inset-x-2 text-center text-[0.55rem] font-bold rounded px-1 truncate" style={{ background: "rgba(0,0,0,0.75)", color: h.zone.owner >= 0 ? TCL[h.zone.owner] : "#ddd" }}>{t("zone")}: {zoneTxt}</div></div>
            <div className="flex flex-col gap-0.5 w-[6.2rem]" dir={dir}>{h.squad.map((m, i) => (
              <div key={i} className="flex items-center gap-1 rounded px-1 py-px" style={{ background: "rgba(0,0,0,0.55)", borderInlineStart: `3px solid ${TC[myTeam]}`, opacity: m.alive ? 1 : 0.45 }}>
                <span className="text-[0.58rem] font-bold flex-1 truncate">{m.name}</span><div className="w-7"><Bar v={m.hp} className="h-1" color={m.hp > 40 ? "#30e080" : "#ff3040"} /></div></div>
            ))}</div>
          </div>
          {/* scoreboard */}
          <div className="absolute left-1/2 -translate-x-1/2 top-1.5 flex flex-col items-center pointer-events-none">
            <div className="flex items-stretch rounded-md overflow-hidden border border-white/25 shadow-lg" style={{ background: "rgba(5,7,10,0.8)" }}>
              <div className="px-3 py-0.5 text-center" style={{ background: "linear-gradient(180deg,#3b7bff,#123aa0)" }}><div className="text-[0.5rem] font-bold leading-none">{t("team.alpha")}</div><div className="brand text-lg font-black leading-tight">{n(h.scores[0])}</div></div>
              <div className="px-3 flex flex-col items-center justify-center min-w-[4.2rem]"><div className={`brand text-sm font-black ${h.timeLeft <= 10 && h.phase === "live" ? "text-red-400" : ""}`} style={h.timeLeft <= 10 && h.phase === "live" ? { animation: "pulse 1s infinite" } : undefined}>{mm(h.timeLeft)}</div><div className="text-[0.5rem] text-slate-400 leading-none">{t("match.first")} {n(h.limit)}</div></div>
              <div className="px-3 py-0.5 text-center" style={{ background: "linear-gradient(180deg,#e8334a,#8c1022)" }}><div className="text-[0.5rem] font-bold leading-none">{t("team.bravo")}</div><div className="brand text-lg font-black leading-tight">{n(h.scores[1])}</div></div>
            </div>
            <div className="flex flex-col items-center gap-0.5 mt-1" dir={dir}>{h.notes.map((nt) => <div key={nt.id} className={`px-3 py-0.5 rounded-full text-[0.72rem] font-bold border ${nt.kind === "hs" ? "bg-red-600/80 border-red-300 text-white" : nt.kind === "good" ? "bg-emerald-800/80 border-emerald-400" : nt.kind === "bad" ? "bg-red-900/80 border-red-400" : "bg-black/70 border-white/30"}`} style={{ animation: "noteIn 3.2s forwards" }}>{nt.kind === "hs" && "✦ "}{noteText(nt)}</div>)}</div>
          </div>
          {/* feed + buttons */}
          <div className="absolute end-2 top-2 flex flex-col items-end gap-1">
            <div className="flex gap-1.5"><button className="w-8 h-8 rounded-full bg-black/60 border border-white/40 flex items-center justify-center" onClick={() => { audio.ui("click"); pause("inv"); }}><Icon n="bag" className="w-4 h-4" /></button><button className="w-8 h-8 rounded-full bg-black/60 border border-white/40 flex items-center justify-center" onClick={() => { audio.ui("click"); pause("pause"); }}><Icon n="pause" className="w-4 h-4" /></button></div>
            {s.settings.notif.killfeed && <div className="flex flex-col gap-0.5 items-end pointer-events-none" dir={dir}>{h.feed.map((f) => <div key={f.id} className="flex items-center gap-1 rounded px-1.5 py-0.5 text-[0.62rem] font-bold anim-pop" style={{ background: "rgba(0,0,0,0.65)" }}><span style={{ color: TCL[f.kt] }}>{f.k}</span><span className="text-slate-300 text-[0.55rem]">{nm(WEAPON_MAP[f.w].n)}</span>{f.hs && <span className="text-red-400">✦</span>}<span style={{ color: TCL[f.vt] }}>{f.v}</span></div>)}</div>}
          </div>
          {/* bottom HUD */}
          <div className="absolute pointer-events-none" style={{ left: "36%", bottom: "1.5%", width: "14.5%" }}>
            <div className="rounded-md px-2 py-1 border border-white/20" style={{ background: "rgba(5,7,10,0.72)" }}>
              <div className="flex items-center gap-1"><Icon n="med" className="w-3.5 h-3.5 text-red-400" /><b className={`brand text-base leading-none ${h.hp < 30 ? "text-red-400" : ""}`}>{n(h.hp)}</b><div className="flex-1"><Bar v={h.hp} className="h-2" color={h.hp > 50 ? "#30e080" : h.hp > 25 ? "#ffc830" : "#ff3040"} /></div></div>
              <div className="flex items-center gap-1 mt-0.5"><Icon n="shield" className="w-3 h-3 text-blue-300" /><span className="text-[0.6rem] w-4">{n(h.armor)}</span><div className="flex-1"><Bar v={h.armor} className="h-1" color="#6aa0ff" /></div></div>
            </div>
          </div>
          <div className="absolute" style={{ left: "51.5%", bottom: "1.5%", width: "17%" }}>
            <div className="rounded-md px-2 py-1 border border-white/20 pointer-events-auto" style={{ background: "rgba(5,7,10,0.72)" }}>
              <div className="flex items-baseline justify-between" dir={dir}><span className="text-[0.62rem] font-bold truncate">{nm(WEAPON_MAP[h.weapon.id].n)}</span>{!h.weapon.melee && <span className="brand"><b className={`text-lg ${h.weapon.mag === 0 ? "text-red-400" : ""}`}>{n(h.weapon.mag)}</b><span className="text-[0.65rem] text-slate-400"> / {n(h.weapon.reserve)}</span></span>}</div>
              {h.weapon.reloading && <Bar v={h.weapon.pct * 100} className="h-1" color="#ffc830" />}
              <div className="flex gap-1 mt-0.5">{h.slots.map((sl, i) => <button key={i} onPointerDown={(e) => { e.stopPropagation(); E()?.selectSlot(i); }} className={`flex-1 rounded text-[0.55rem] py-px border ${h.weapon.slot === i ? "bg-blue-600/70 border-blue-300" : "bg-white/5 border-white/20"} ${sl.id ? "" : "opacity-30"}`}>{n(i + 1)}</button>)}
                {h.utils.map((u, i) => <span key={i} className="flex-1 text-center rounded text-[0.55rem] py-px border bg-white/5 border-white/20">{n(u.n)}×</span>)}</div>
            </div>
          </div>
          {/* loot */}
          {h.loot && (
            <div className="absolute end-[26%] top-[28%] w-44 panel p-1.5 anim-pop" dir={dir}>
              <div className="flex justify-between items-center text-[0.65rem] font-bold mb-1"><span className="flex items-center gap-1"><Icon n="bag" className="w-3.5 h-3.5 text-amber-300" />{t("loot.title")}</span><span className="text-red-300 brand">{n(Math.ceil(h.loot.left))}s</span></div>
              <Bar v={h.loot.left} max={15} className="h-1 mb-1" color="#ffc830" />
              {h.loot.rows.map((r) => <button key={r.idx} className="btn !min-h-[1.4rem] !py-0 !text-[0.65rem] w-full mb-0.5 !justify-between" onPointerDown={(e) => { e.stopPropagation(); E()?.takeLoot(h.loot!.id, r.idx); }}><span className="truncate">{nm(WEAPON_MAP[r.wid].n)}</span><span className="text-amber-300">{r.mode === "swap" ? t("loot.swap") : "+" + n(r.amount)}</span></button>)}
              {s.settings.notif.hints && <div className="text-[0.55rem] text-slate-400">{t("loot.hint")}</div>}
            </div>
          )}
          {/* touch controls */}
          <Joystick lay={C.joy} op={op} input={eng.current!.input} />
          <Ctl id="fire" lay={C.fire} op={op} on={() => { inp()!.fire = true; }} off={() => { inp()!.fire = false; }} />
          <Ctl id="aim" lay={C.aim} op={op} active={h.aim} on={() => { const i = inp()!; i.aim = !i.aim; audio.ui("toggle"); }} />
          <Ctl id="jump" lay={C.jump} op={op} on={() => { inp()!.jump = true; }} />
          <Ctl id="crouch" lay={C.crouch} op={op} active={h.crouch} on={() => { const i = inp()!; i.crouch = !i.crouch; }} />
          <Ctl id="sprint" lay={C.sprint} op={op} active={h.sprint} on={() => { const i = inp()!; i.sprint = !i.sprint; }} />
          <Ctl id="reload" lay={C.reload} op={op} active={h.reload} on={() => { inp()!.reload = true; }} />
          <Ctl id="switch" lay={C.switch} op={op} on={() => { inp()!.switchW = true; }} />
          <Ctl id="interact" lay={C.interact} op={op} active={h.interactHint} on={() => { inp()!.interact = true; }} />
          <Ctl id="util1" lay={C.util1} op={op} on={() => { inp()!.util1 = true; }} icon={h.utils[0] && WEAPON_MAP[h.utils[0].id].sub === "medkit" ? "med" : "grenade"} />
          <Ctl id="util2" lay={C.util2} op={op} on={() => { inp()!.util2 = true; }} icon={h.utils[1] && WEAPON_MAP[h.utils[1].id].sub === "medkit" ? "med" : "grenade"} />
          {/* overlays */}
          {h.phase === "countdown" && <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none bg-black/30"><div className="text-xs tracking-[0.4em] text-slate-300 mb-1">{nm(MAPS[s.prefs.map].n)}</div><div key={Math.ceil(h.countdown)} className="brand text-[5rem] font-black metal-text" style={{ animation: "cdPop 1s forwards" }}>{h.countdown > 0 ? n(Math.ceil(h.countdown)) : t("match.go")}</div><div className="text-sm font-bold" style={{ color: TCL[myTeam] }}>{myTeam === 0 ? t("team.alpha") : t("team.bravo")}</div></div>}
          {h.phase === "live" && h.timeLeft <= 10 && h.timeLeft > 0 && <div key={Math.ceil(h.timeLeft)} className="absolute left-1/2 top-[22%] -translate-x-1/2 brand text-[4rem] font-black text-red-500 pointer-events-none" style={{ animation: "cdPop 1s forwards", textShadow: "0 0 20px #f00" }}>{n(Math.ceil(h.timeLeft))}</div>}
          {h.dead > 0 && h.phase === "live" && <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none bg-red-950/40"><div className="brand text-2xl font-black text-red-400">{t("match.eliminated")}</div><div className="text-sm">{t("match.respawn")} {n(Math.ceil(h.dead))}</div></div>}
          {h.phase === "ended" && <div className="absolute inset-0 flex items-center justify-center bg-black/55 pointer-events-none"><div className="brand text-5xl font-black" style={{ color: draw ? "#ddd" : win ? "#ffd860" : "#ff4a5c", animation: "slideBanner .6s both" }}>{draw ? t("res.draw") : win ? t("res.victory") : t("res.defeat")}</div></div>}
        </>
      )}
      {panel !== "none" && h && (
        <div className="absolute inset-0 bg-black/75 flex items-center justify-center z-40" dir={dir}>
          <div className="panel w-[28rem] max-w-[92%] p-3 flex flex-col gap-2 anim-pop">
            <div className="flex items-center justify-between"><div className="brand font-black">{panel === "inv" ? t("nav.inventory") : t("match.paused")}</div><Btn v="ghost" onClick={() => pause("none")}><Icon n="close" className="w-4 h-4" /></Btn></div>
            {panel === "inv" ? (
              <div className="flex flex-col gap-1.5">
                <div className="text-[0.7rem] text-slate-400">{t("backpack")} {n(h.bp)} — {t("inv.mags")}: {n(h.mags)} / {n(h.magCap)}</div><Bar v={h.mags} max={h.magCap} className="h-2" color={h.mags >= h.magCap ? "#ffc830" : "#2f6bff"} />
                <div className="grid grid-cols-2 gap-1.5">{h.slots.map((sl, i) => sl.id && (
                  <button key={i} onClick={() => { E()?.selectSlot(i); audio.ui("tab"); }} className={`card p-1.5 text-start ${h.weapon.slot === i ? "card-on" : ""}`}><div className="text-[0.55rem] text-slate-400">{t("slot." + (["primary", "secondary", "sidearm", "melee"] as const)[i])}</div><div className="text-xs font-bold">{nm(WEAPON_MAP[sl.id].n)}</div>{WEAPON_MAP[sl.id].mag > 0 && <div className="text-[0.65rem]">{n(sl.mag)} / {n(sl.reserve)}</div>}</button>
                ))}</div>
                <div className="flex gap-1.5">{h.utils.map((u, i) => <div key={i} className="card flex-1 p-1.5 !cursor-default"><div className="text-xs font-bold">{nm(WEAPON_MAP[u.id].n)}</div><div className="text-[0.7rem]">× {n(u.n)} / {n(WEAPON_MAP[u.id].charges + BACKPACK[h.bp].util)}</div></div>)}</div>
              </div>
            ) : (
              <div className="flex flex-col gap-1.5">
                <div className="flex items-center gap-2 text-xs"><span className="w-24">{t("sens.look")}</span><Slider v={s.settings.sens} min={0.3} max={2.5} onChange={(v) => { updateSave((d) => { d.settings.sens = v; }); if (eng.current) eng.current.gfx.sens = v; }} /></div>
                <div className="flex items-center gap-2 text-xs"><span className="w-24">{t("vol.master")}</span><Slider v={s.settings.vol.master} onChange={(v) => { updateSave((d) => { d.settings.vol.master = v; }); }} /></div>
                <Btn v="pri" onClick={() => pause("none")}>{t("match.resume")}</Btn><Btn onClick={() => setPanel("inv")}>{t("nav.inventory")}</Btn>
                {!leave ? <Btn v="red" onClick={() => setLeave(true)}>{t("match.leave")}</Btn> : <div className="flex flex-col gap-1"><div className="text-xs text-red-300 text-center">{t("match.leaveWarn")}</div><div className="flex gap-1.5"><Btn v="red" className="flex-1" onClick={() => { audio.ui("back"); E()?.abandon(); }}>{t("confirm")}</Btn><Btn v="ghost" className="flex-1" onClick={() => setLeave(false)}>{t("cancel")}</Btn></div></div>}
              </div>
            )}
          </div>
        </div>
      )}
      <div className="hidden"><Avatar i={0} /></div>
    </div>
  );
}
