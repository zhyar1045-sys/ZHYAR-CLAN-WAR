"use client";
import { useEffect, useState } from "react";
import { ACHIEVEMENTS, CHARS, COUNTRIES, KURD_NAME, MAPS, MAX_LEVEL, MissionDef, WEAPON_MAP, xpNeed } from "@/game/data";
import { Prefs, claimLogin, claimMission, getSave, missionProgress, refreshDaily, updateSave, useSave } from "@/game/save";
import { useT } from "@/game/i18n";
import { audio } from "@/game/audio";
import Stage3D from "./Stage3D";
import { Avatar, Bar, Btn, CurIcon, Flag, Icon, Seg } from "./ui";
import { CharacterScreen, InventoryScreen, LoadoutScreen, Say, ShopScreen, WeaponsScreen } from "./Screens";
import Settings, { ControlEditor } from "./Settings";

type Screen = "lobby" | "play" | "char" | "loadout" | "inventory" | "weapons" | "shop" | "profile" | "missions" | "settings";
const NAV: { id: Screen; icon: string }[] = [
  { id: "play", icon: "play" }, { id: "char", icon: "user" }, { id: "loadout", icon: "shield" }, { id: "inventory", icon: "bag" }, { id: "weapons", icon: "fire" },
  { id: "shop", icon: "gem" }, { id: "profile", icon: "star" }, { id: "missions", icon: "check" }, { id: "settings", icon: "gear" },
];

function MapArt({ id }: { id: number }) {
  const m = MAPS[id]; const c = (x: number) => "#" + x.toString(16).padStart(6, "0");
  return (
    <svg viewBox="0 0 160 90" className="w-full rounded" preserveAspectRatio="xMidYMid slice">
      <defs><linearGradient id={"mg" + id} x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor={c(m.sky[0])} /><stop offset="1" stopColor={c(m.sky[1])} /></linearGradient></defs>
      <rect width="160" height="90" fill={`url(#mg${id})`} />
      {id === 0 && <g><circle cx="125" cy="20" r="9" fill="#fff6c8" /><path d="M0 70 Q40 55 80 68 T160 62 V90 H0Z" fill="#c8a468" /><rect x="50" y="42" width="60" height="26" fill="#a8844c" /><rect x="46" y="34" width="12" height="34" fill="#b8925a" /><rect x="102" y="34" width="12" height="34" fill="#b8925a" /><rect x="72" y="54" width="16" height="14" fill="#3a2a18" /></g>}
      {id === 1 && <g fill="#161a20"><rect x="8" y="30" width="26" height="60" /><rect x="38" y="14" width="22" height="76" /><rect x="64" y="38" width="30" height="52" /><rect x="98" y="22" width="24" height="68" /><rect x="126" y="40" width="28" height="50" /><g fill="#6a7a8a" opacity="0.7">{Array.from({ length: 14 }, (_, i) => <rect key={i} x={12 + (i % 7) * 20} y={34 + Math.floor(i / 7) * 18} width="4" height="6" />)}</g><g stroke="#9ab" opacity="0.5">{Array.from({ length: 12 }, (_, i) => <line key={i} x1={i * 14} y1="0" x2={i * 14 - 6} y2="90" />)}</g></g>}
      {id === 2 && <g><polygon points="0,70 30,28 52,56 82,16 120,60 140,36 160,66 160,90 0,90" fill="#5a6a7a" /><polygon points="82,16 72,32 82,28 92,34" fill="#fff" /><polygon points="30,28 24,38 32,35 38,40" fill="#fff" /><rect x="0" y="72" width="160" height="18" fill="#3a6a3a" /><rect x="60" y="76" width="40" height="5" fill="#3a7ab0" /><rect x="76" y="73" width="8" height="10" fill="#6a4a2a" /></g>}
    </svg>
  );
}

export default function Menu({ onStart, onEditProfile }: { onStart: () => void; onEditProfile: () => void }) {
  const { t, nm, n, fmt, dir } = useT(); const s = useSave(); const [scr, setScr] = useState<Screen>("lobby"); const [wpn, setWpn] = useState("vx7");
  const [layout, setLayout] = useState(false);
  const [toast, setToast] = useState<{ m: string; k: string; id: number } | null>(null);
  useEffect(() => { audio.startMusic("menu"); audio.stopEnv(); refreshDaily(); }, []);
  const say: Say = (m, k = "ok") => { const id = Date.now(); setToast({ m, k, id }); setTimeout(() => setToast((c) => (c && c.id === id ? null : c)), 2200); };
  const go = (x: Screen) => { audio.resume(); audio.ui("tab"); setScr(x); };
  const look = s.looks[s.charIdx]; const lobby = scr === "lobby";
  const claimable = s.settings.notif.daily && (ACHIEVEMENTS.concat(s.daily.list).some((m) => !s.claimed[m.id] && missionProgress(s, m) >= m.target) || !s.daily.loginClaimed);
  const mode = scr === "weapons" ? "weapon" : scr === "char" ? "char" : "lobby";
  const focus = scr === "weapons" ? "center" : scr === "char" ? "center" : lobby ? "right" : "right";
  return (
    <div className="absolute inset-0" dir={dir}>
      <div className={`absolute inset-0 ${lobby || scr === "char" || scr === "weapons" ? "" : "opacity-40"}`}>
        <Stage3D mode={mode} charIdx={s.charIdx} look={look} weaponId={scr === "weapons" ? wpn : s.loadout.primary} scope={s.scope} bp={s.backpack} focus={focus} fps={lobby || scr === "char" || scr === "weapons" ? s.settings.fps : 20} res={s.settings.res} />
      </div>
      <div className="absolute inset-x-0 top-0 h-14 bg-gradient-to-b from-black/80 to-transparent pointer-events-none" />
      {/* top bar */}
      <div className="absolute top-1.5 inset-x-2 flex items-center gap-2">
        <button className="flex items-center gap-2 panel !rounded-full ps-1 pe-3 py-0.5" onClick={() => go("profile")}>
          <Avatar i={s.avatar} className="w-8 h-8" />
          <div className="text-start leading-tight"><div className="text-xs font-bold flex items-center gap-1">{s.name}<Flag code={s.country} kurd={s.kurdFlag} className="w-4 h-3" /></div>
            <div className="flex items-center gap-1"><span className="text-[0.6rem] text-blue-300 font-bold">{t("lv")} {n(s.level)}</span><div className="w-16"><Bar v={s.level >= MAX_LEVEL ? 1 : s.xp} max={s.level >= MAX_LEVEL ? 1 : xpNeed(s.level)} className="h-1" /></div></div></div>
        </button>
        <div className="flex-1 text-center brand metal-text text-sm font-black tracking-[0.3em]">ZHYAR</div>
        <div className="panel !rounded-full px-3 py-1 flex items-center gap-1 text-xs font-bold"><CurIcon cur="c" />{fmt(s.coins)}</div>
        <div className="panel !rounded-full px-3 py-1 flex items-center gap-1 text-xs font-bold"><CurIcon cur="g" />{fmt(s.gems)}</div>
      </div>
      {/* nav rail */}
      <div className="absolute start-2 top-[3.3rem] bottom-2 w-[8.6rem] flex flex-col gap-1">
        {NAV.map((x) => (
          <button key={x.id} onClick={() => go(x.id)} className={`btn !min-h-[1.7rem] !py-0.5 !justify-start !px-2.5 ${scr === x.id ? "btn-pri" : ""}`}>
            <Icon n={x.icon} className="w-4 h-4" /><span className="flex-1 text-start">{t("nav." + x.id)}</span>{x.id === "missions" && claimable && <span className="w-2 h-2 rounded-full bg-red-500 animate-pulse" />}
          </button>
        ))}
      </div>
      {lobby && (
        <>
          <div className="absolute end-3 bottom-3 flex flex-col items-end gap-1.5 anim-fadeup">
            <div className="panel px-3 py-1.5 text-xs flex flex-col gap-0.5 min-w-[11rem]">
              <div className="flex justify-between gap-3"><span className="text-slate-400">{t("play.map")}</span><b>{nm(MAPS[s.prefs.map].n)}</b></div>
              <div className="flex justify-between gap-3"><span className="text-slate-400">{t("play.diff")}</span><b>{t("diff." + s.prefs.diff)}</b></div>
              <div className="flex justify-between gap-3"><span className="text-slate-400">{t("play.dur")}</span><b>{n(s.prefs.dur)} {t("min")}</b></div>
              <div className="flex justify-between gap-3"><span className="text-slate-400">{t("play.score")}</span><b>{n(s.prefs.score)}</b></div>
            </div>
            <div className="flex gap-1.5"><Btn v="ghost" onClick={() => go("play")}><Icon n="map" className="w-4 h-4" />{t("play.config")}</Btn><Btn v="red" className="!px-6 !min-h-[2.4rem] !text-base brand" onClick={onStart}><Icon n="play" className="w-4 h-4" />{t("play.start")}</Btn></div>
          </div>
          <div className="absolute start-[10rem] bottom-3 panel px-3 py-1.5 anim-fadeup"><div className="text-sm font-black brand">{nm(CHARS[s.charIdx].n)}</div><div className="text-[0.65rem] text-blue-300">{nm(CHARS[s.charIdx].role)} • {nm(WEAPON_MAP[s.loadout.primary].n)}</div></div>
        </>
      )}
      {!lobby && (
        <div className={`absolute start-[9.6rem] end-2 top-[3.3rem] bottom-2 flex flex-col anim-pop ${scr === "char" || scr === "weapons" ? "pointer-events-none" : "panel"}`}>
          <div className={`flex items-center justify-between px-2 py-1 pointer-events-auto ${scr === "char" || scr === "weapons" ? "" : "border-b border-white/10"}`}>
            <div className="text-sm font-black brand tracking-wider flex items-center gap-1.5"><span className="w-1 h-4 bg-[#2f6bff] rounded" />{t("nav." + scr)}</div>
            <Btn v="ghost" className="!min-h-[1.5rem] !px-2" sound="back" onClick={() => { audio.ui("back"); setScr("lobby"); }}><Icon n="close" className="w-3.5 h-3.5" /></Btn>
          </div>
          <div className="flex-1 min-h-0 p-2">
            {scr === "play" && <PlayScreen onStart={onStart} />}
            {scr === "char" && <CharacterScreen say={say} />}
            {scr === "loadout" && <LoadoutScreen say={say} />}
            {scr === "inventory" && <InventoryScreen say={say} />}
            {scr === "weapons" && <WeaponsScreen say={say} onPick={setWpn} />}
            {scr === "shop" && <ShopScreen say={say} />}
            {scr === "profile" && <ProfileScreen onEdit={onEditProfile} />}
            {scr === "missions" && <MissionsScreen say={say} />}
            {scr === "settings" && <Settings say={say} onEdit={onEditProfile} onLayout={() => setLayout(true)} />}
          </div>
        </div>
      )}
      {layout && <ControlEditor onClose={() => setLayout(false)} />}
      {toast && <div className={`absolute top-12 left-1/2 -translate-x-1/2 px-4 py-1.5 rounded-full text-xs font-bold anim-pop z-50 border ${toast.k === "err" ? "bg-red-900/90 border-red-400 text-red-100" : "bg-emerald-900/90 border-emerald-400 text-emerald-100"}`}>{toast.m}</div>}
    </div>
  );
}

function PlayScreen({ onStart }: { onStart: () => void }) {
  const { t, nm, n } = useT(); const s = useSave(); const p = s.prefs;
  const set = (patch: Partial<Prefs>) => updateSave((d) => { Object.assign(d.prefs, patch); });
  return (
    <div className="flex h-full gap-3 min-h-0">
      <div className="flex-1 grid grid-cols-3 gap-2 content-start">
        {MAPS.map((m) => (
          <button key={m.id} onClick={() => { audio.ui("tab"); set({ map: m.id }); }} className={`card p-1.5 text-start flex flex-col gap-1 ${p.map === m.id ? "card-on" : ""}`}>
            <MapArt id={m.id} /><div className="text-xs font-bold leading-tight">{nm(m.n)}</div><div className="text-[0.58rem] text-slate-400 leading-tight min-h-[1.6rem]">{nm(m.d)}</div>
          </button>
        ))}
        <div className="col-span-3 panel p-2 text-xs flex items-center gap-4 justify-center"><span className="text-[#5d8dff] font-black">{t("team.alpha")} 4</span><span className="text-slate-400">{t("play.vs")}</span><span className="text-[#ff4a5c] font-black">{t("team.bravo")} 4</span><span className="text-slate-400">• {t("play.bots")}</span></div>
      </div>
      <div className="w-[13rem] flex flex-col gap-2">
        {([
          ["play.diff", <Seg key="d" opts={(["easy", "medium", "hard"] as const).map((v) => ({ v, label: t("diff." + v) }))} v={p.diff} onChange={(v) => set({ diff: v })} />],
          ["play.dur", <Seg key="u" opts={([5, 7, 10] as const).map((v) => ({ v, label: n(v) + " " + t("min") }))} v={p.dur} onChange={(v) => set({ dur: v })} />],
          ["play.score", <Seg key="c" opts={([10, 20, 30] as const).map((v) => ({ v, label: n(v) }))} v={p.score} onChange={(v) => set({ score: v })} />],
          ["play.team", <Seg key="t" opts={[{ v: 0, label: t("team.alpha") }, { v: 1, label: t("team.bravo") }]} v={p.team} onChange={(v) => set({ team: v as 0 | 1 })} />],
        ] as const).map(([k, el]) => <div key={k}><div className="text-[0.65rem] text-slate-400 mb-0.5 uppercase tracking-wider">{t(k)}</div>{el}</div>)}
        <div className="text-[0.6rem] text-slate-400 leading-tight">{t("play.rules")}</div>
        <Btn v="red" className="!min-h-[2.4rem] !text-base brand mt-auto" onClick={onStart}><Icon n="play" className="w-4 h-4" />{t("play.start")}</Btn>
      </div>
    </div>
  );
}

function ProfileScreen({ onEdit }: { onEdit: () => void }) {
  const { t, nm, n, fmt } = useT(); const s = useSave(); const st = s.stats; const c = COUNTRIES.find((x) => x.code === s.country);
  const kd = st.deaths ? (st.kills / st.deaths).toFixed(2) : st.kills.toFixed(2); const wr = st.matches ? Math.round((st.wins / st.matches) * 100) : 0;
  const cells: [string, string][] = [["st.matches", fmt(st.matches)], ["st.wins", fmt(st.wins)], ["st.losses", fmt(st.losses)], ["st.winrate", n(wr) + "%"], ["st.kills", fmt(st.kills)], ["st.deaths", fmt(st.deaths)], ["st.kd", n(kd)], ["st.hs", fmt(st.headshots)], ["st.streak", n(st.streak)]];
  return (
    <div className="flex h-full gap-3 min-h-0">
      <div className="w-[12rem] panel p-3 flex flex-col items-center gap-1.5">
        <Avatar i={s.avatar} className="w-20 h-20" /><div className="brand text-lg font-black">{s.name}</div>
        {s.settings.privacy.showCountry && <div className="flex items-center gap-1.5 text-xs"><Flag code={s.country} kurd={s.kurdFlag} className="w-6 h-4" />{s.country === "KU" ? nm(KURD_NAME) : c ? nm(c.n) : ""}</div>}
        <div className="w-full mt-1"><div className="flex justify-between text-[0.65rem]"><b className="text-blue-300">{t("level")} {n(s.level)}</b><span className="text-slate-400">{s.level >= MAX_LEVEL ? t("max") : `${n(s.xp)} / ${n(xpNeed(s.level))} XP`}</span></div><Bar v={s.level >= MAX_LEVEL ? 1 : s.xp} max={s.level >= MAX_LEVEL ? 1 : xpNeed(s.level)} className="h-2" /></div>
        <div className="flex gap-3 text-xs font-bold mt-1"><span className="flex items-center gap-1"><CurIcon cur="c" />{fmt(s.coins)}</span><span className="flex items-center gap-1"><CurIcon cur="g" />{fmt(s.gems)}</span></div>
        <Btn className="mt-auto" onClick={onEdit}><Icon n="user" className="w-4 h-4" />{t("profile.edit")}</Btn>
      </div>
      <div className="flex-1 grid grid-cols-3 gap-2 content-start">
        {s.settings.privacy.showStats ? cells.map(([k, v]) => <div key={k} className="panel p-2 text-center"><div className="text-xl font-black brand">{v}</div><div className="text-[0.65rem] text-slate-400">{t(k)}</div></div>) : <div className="col-span-3 panel p-4 text-center text-slate-400">{t("profile.hidden")}</div>}
        <div className="col-span-3 panel p-2 text-[0.7rem] text-slate-300">{t("profile.nextUnlock")}: {nextUnlock(s.level, t, nm)}</div>
      </div>
    </div>
  );
}
import { ALL_ITEMS } from "@/game/data";
function nextUnlock(level: number, t: (k: string, a?: Record<string, string | number>) => string, nmf: (x: [string, string, string]) => string) {
  const nx = ALL_ITEMS.filter((i) => i.req > level).sort((a, b) => a.req - b.req)[0];
  return nx ? `${nmf(nx.n)} — ${t("level")} ${digitsOf(nx.req, t)}` : t("max");
}
const digitsOf = (v: number, t: (k: string, a?: Record<string, string | number>) => string) => t("num", { v });

function MissionsScreen({ say }: { say: Say }) {
  const { t, n, fmt } = useT(); const s = useSave();
  const claim = (m: MissionDef) => { if (claimMission(m.id)) { audio.ui("levelup"); say(t("missions.claimed"), "ok"); } else audio.ui("error"); };
  const row = (m: MissionDef) => { const p = missionProgress(s, m); const done = p >= m.target; const cl = s.claimed[m.id]; return (
    <div key={m.id} className="panel p-1.5 flex items-center gap-2">
      <div className="flex-1 min-w-0"><div className="text-[0.72rem] font-bold leading-tight">{t("m." + m.stat, { n: m.target })}</div><Bar v={p} max={m.target} className="h-1.5 my-0.5" color={done ? "#30e080" : "#2f6bff"} />
        <div className="text-[0.6rem] text-slate-400 flex gap-2 items-center"><span>{fmt(p)} / {fmt(m.target)}</span><span>+{fmt(m.xp)} XP</span><span className="flex items-center gap-0.5"><CurIcon cur="c" className="w-3 h-3" />{fmt(m.coins)}</span>{m.gems > 0 && <span className="flex items-center gap-0.5"><CurIcon cur="g" className="w-3 h-3" />{n(m.gems)}</span>}</div></div>
      <Btn v={cl ? "ghost" : done ? "gold" : "ghost"} disabled={cl || !done} onClick={() => claim(m)} className="!min-h-[1.6rem] !text-[0.7rem]">{cl ? t("claimed") : t("claim")}</Btn>
    </div>); };
  return (
    <div className="h-full scroll pe-1 flex flex-col gap-1.5">
      <div className="panel p-2 flex items-center gap-2 !border-amber-400/40"><Icon n="gem" className="w-6 h-6 text-cyan-300" /><div className="flex-1"><div className="text-xs font-bold">{t("missions.login")}</div><div className="text-[0.62rem] text-slate-400">+250 <CurIcon cur="c" className="w-3 h-3 inline" /> +5 <CurIcon cur="g" className="w-3 h-3 inline" /> +100 XP</div></div>
        <Btn v="gold" disabled={s.daily.loginClaimed} onClick={() => { if (claimLogin()) { audio.ui("levelup"); say(t("missions.claimed"), "ok"); } }}>{s.daily.loginClaimed ? t("claimed") : t("claim")}</Btn></div>
      <div className="text-[0.7rem] uppercase tracking-widest text-blue-300 mt-1">{t("missions.daily")}</div>{s.daily.list.map(row)}
      <div className="text-[0.7rem] uppercase tracking-widest text-blue-300 mt-1">{t("missions.ach")}</div>{ACHIEVEMENTS.map(row)}
      <div className="hidden">{getSave().name}</div>
    </div>
  );
}
