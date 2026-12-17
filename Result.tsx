"use client";
import { useEffect } from "react";
import { ALL_ITEMS } from "@/game/data";
import { MatchResult, Rewards, useSave } from "@/game/save";
import { useT } from "@/game/i18n";
import { audio } from "@/game/audio";
import Stage3D from "./Stage3D";
import { Btn, CurIcon, Icon } from "./ui";

export default function Result({ r, rw, acc, onLobby, onAgain }: { r: MatchResult; rw: Rewards; acc: number; onLobby: () => void; onAgain: () => void }) {
  const { t, n, fmt, nm, dir } = useT(); const s = useSave();
  const win = rw.outcome === "win", draw = rw.outcome === "draw"; const col = draw ? "#d8dde6" : win ? "#ffd860" : "#ff4a5c";
  useEffect(() => { audio.stopMusic(); if (!r.abandoned) { if (win) audio.victory(); else if (!draw) audio.defeat(); } if (rw.levelsGained) setTimeout(() => audio.ui("levelup"), 900); }, [win, draw, r.abandoned, rw.levelsGained]);
  const mm = `${Math.floor(r.duration / 60)}:${String(r.duration % 60).padStart(2, "0")}`;
  const unlocked = ALL_ITEMS.filter((i) => i.req > rw.newLevel - rw.levelsGained && i.req <= rw.newLevel).slice(0, 6);
  const stats: [string, string][] = [["res.kills", n(r.kills)], ["res.deaths", n(r.deaths)], ["res.hs", n(r.headshots)], ["res.acc", n(acc) + "%"], ["res.dmg", fmt(Math.round(r.damage))], ["res.streak", n(r.streak)], ["res.time", n(mm)]];
  return (
    <div className="absolute inset-0 bg-black" dir={dir}>
      <div className="absolute inset-0"><Stage3D mode={win || draw ? "victory" : "defeat"} charIdx={s.charIdx} look={s.looks[s.charIdx]} team={r.team} squad={[s.charIdx, (s.charIdx + 1) % 6, (s.charIdx + 3) % 6, (s.charIdx + 4) % 6]} fps={s.settings.fps} res={s.settings.res} /></div>
      <div className="absolute inset-0 pointer-events-none" style={{ background: win ? "radial-gradient(ellipse at 50% 0%, rgba(255,216,96,0.25), transparent 60%)" : "radial-gradient(ellipse at 50% 0%, rgba(255,40,60,0.25), transparent 60%), rgba(0,0,0,0.35)" }} />
      <div className="absolute inset-x-0 top-2 text-center">
        <div className="brand text-[3.2rem] font-black leading-none" style={{ color: col, textShadow: `0 0 24px ${col}88`, animation: "slideBanner .7s both" }}>{r.abandoned ? t("res.left") : draw ? t("res.draw") : win ? t("res.victory") : t("res.defeat")}</div>
        <div className="flex items-center justify-center gap-3 mt-1 brand font-black"><span className="text-2xl text-[#6aa0ff]">{n(r.scores[0])}</span><span className="text-xs text-slate-400">{t("team.alpha")} – {t("team.bravo")}</span><span className="text-2xl text-[#ff6a78]">{n(r.scores[1])}</span></div>
      </div>
      <div className="absolute start-3 bottom-14 w-[12.5rem] panel p-2 anim-fadeup flex flex-col gap-0.5">
        <div className="panel-title !px-0">{t("res.stats")}</div>
        {stats.map(([k, v]) => <div key={k} className="flex justify-between text-xs"><span className="text-slate-400">{t(k)}</span><b>{v}</b></div>)}
      </div>
      <div className="absolute end-3 bottom-14 w-[12.5rem] panel p-2 anim-fadeup flex flex-col gap-1" style={{ animationDelay: ".2s" }}>
        <div className="panel-title !px-0">{t("res.rewards")}</div>
        <div className="flex justify-between text-sm font-bold"><span className="text-blue-300">XP</span><span>+{fmt(rw.xp)}</span></div>
        <div className="flex justify-between text-sm font-bold"><span className="flex items-center gap-1"><CurIcon cur="c" />{t("coins")}</span><span>+{fmt(rw.coins)}</span></div>
        {rw.gems > 0 && <div className="flex justify-between text-sm font-bold"><span className="flex items-center gap-1"><CurIcon cur="g" />{t("gems")}</span><span>+{n(rw.gems)}</span></div>}
        {rw.levelsGained > 0 && <div className="rounded bg-amber-400/20 border border-amber-300/60 text-amber-200 text-center text-xs font-black py-1 brand" style={{ animation: "pulse 1.2s infinite" }}>{t("res.levelUp")} {n(rw.newLevel)}</div>}
        {unlocked.length > 0 && <div className="text-[0.6rem] text-slate-300 leading-tight"><span className="text-emerald-300 font-bold">{t("res.unlocked")}:</span> {unlocked.map((i) => nm(i.n)).join("، ").replace(/، /g, ", ")}</div>}
        {r.abandoned && <div className="text-[0.6rem] text-red-300">{t("res.noRewards")}</div>}
      </div>
      <div className="absolute inset-x-0 bottom-2 flex justify-center gap-2"><Btn v="ghost" className="!min-h-[2.2rem] !px-5" sound="back" onClick={onLobby}><Icon n="back" className="w-4 h-4 rtl:rotate-180" />{t("res.lobby")}</Btn><Btn v="pri" className="!min-h-[2.2rem] !px-5" onClick={onAgain}><Icon n="play" className="w-4 h-4" />{t("res.again")}</Btn></div>
    </div>
  );
}
