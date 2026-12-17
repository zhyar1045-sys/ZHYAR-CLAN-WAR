"use client";
import React, { useCallback, useEffect, useRef, useState } from "react";
import { MatchResult, Rewards, applyMatch, resetSave, useSave } from "@/game/save";
import { audio } from "@/game/audio";
import { tr } from "@/game/i18n";
import Intro from "./Intro";
import Register from "./Register";
import Menu from "./Menu";
import MatchView from "./MatchView";
import Result from "./Result";

type Phase = "intro" | "register" | "menu" | "match" | "result" | "edit";

class Boundary extends React.Component<{ children: React.ReactNode; onReset: () => void }, { err: string }> {
  state = { err: "" };
  static getDerivedStateFromError(e: Error) { return { err: String(e?.message ?? e) }; }
  componentDidCatch(e: Error) { console.error("ZHYAR UI error", e); }
  render() {
    if (!this.state.err) return this.props.children;
    return (
      <div className="absolute inset-0 flex flex-col items-center justify-center gap-3 bg-black text-center p-6">
        <div className="brand metal-text text-3xl font-black">ZHYAR</div><div className="text-sm text-red-300 max-w-md">{this.state.err}</div>
        <button className="btn btn-pri" onClick={() => { this.setState({ err: "" }); this.props.onReset(); }}>OK</button>
      </div>
    );
  }
}

export default function GameRoot() {
  const s = useSave(); const lang = s.settings.lang; const [phase, setPhase] = useState<Phase>("intro"); const [size, setSize] = useState({ w: 0, h: 0, portrait: false });
  const [res, setRes] = useState<{ r: MatchResult; rw: Rewards; acc: number } | null>(null); const [matchKey, setMatchKey] = useState(0);
  const fsTried = useRef(false);
  // 16:9 stage fit
  useEffect(() => {
    const fit = () => {
      const W = window.innerWidth, H = window.innerHeight; const portrait = H > W * 1.05;
      let w = W, h = (W * 9) / 16; if (h > H) { h = H; w = (H * 16) / 9; }
      setSize({ w: Math.floor(w), h: Math.floor(h), portrait }); document.documentElement.style.fontSize = `${(h / 360) * 16}px`;
    };
    fit(); window.addEventListener("resize", fit); window.addEventListener("orientationchange", fit); return () => { window.removeEventListener("resize", fit); window.removeEventListener("orientationchange", fit); };
  }, []);
  useEffect(() => { document.documentElement.lang = lang === "ckb" ? "ckb" : lang; document.documentElement.dir = lang === "en" ? "ltr" : "rtl"; }, [lang]);
  useEffect(() => { audio.setVolumes(s.settings.vol); }, [s.settings.vol]);
  // fullscreen + landscape lock on first interaction
  useEffect(() => {
    const go = () => {
      if (fsTried.current) return; fsTried.current = true;
      try { const el = document.documentElement; if (!document.fullscreenElement && el.requestFullscreen) el.requestFullscreen({ navigationUI: "hide" }).then(() => (screen.orientation as unknown as { lock?: (o: string) => Promise<void> })?.lock?.("landscape").catch(() => {})).catch(() => {}); } catch { /* ignore */ }
    };
    window.addEventListener("pointerdown", go, { once: true }); return () => window.removeEventListener("pointerdown", go);
  }, []);
  const afterIntro = useCallback(() => setPhase(getReg() ? "menu" : "register"), []);
  const finish = useCallback((r: MatchResult, e: { shots: number; hits: number }) => {
    const rw = applyMatch(r); setRes({ r, rw, acc: e.shots ? Math.round((e.hits / e.shots) * 100) : 0 }); setPhase("result");
  }, []);
  const start = () => { audio.resume(); audio.ui("confirm"); setMatchKey((k) => k + 1); setPhase("match"); };
  const hardReset = () => { setPhase("menu"); };
  return (
    <div className="fixed inset-0 bg-black flex items-center justify-center">
      <div className={`stage lang-${lang}`} dir={lang === "en" ? "ltr" : "rtl"} style={{ width: size.w, height: size.h, visibility: size.w ? "visible" : "hidden" }}>
        <Boundary onReset={hardReset}>
          {phase === "intro" && <Intro onDone={afterIntro} />}
          {phase === "register" && <Register onDone={() => setPhase("menu")} />}
          {phase === "edit" && <Register edit onDone={() => setPhase("menu")} />}
          {phase === "menu" && <Menu onStart={start} onEditProfile={() => setPhase("edit")} />}
          {phase === "match" && <MatchView key={matchKey} onFinish={finish} onQuit={() => setPhase("menu")} />}
          {phase === "result" && res && <Result r={res.r} rw={res.rw} acc={res.acc} onLobby={() => setPhase("menu")} onAgain={start} />}
        </Boundary>
        {size.portrait && (
          <div className="fixed inset-0 z-[100] bg-black flex flex-col items-center justify-center gap-4 text-center p-6" dir={lang === "en" ? "ltr" : "rtl"}>
            <svg viewBox="0 0 64 64" className="w-20 h-20 text-white" style={{ animation: "pulse 1.5s infinite" }} fill="none" stroke="currentColor" strokeWidth="3"><rect x="20" y="6" width="24" height="42" rx="4" /><path d="M10 40l-4 8 8 0M54 24l4-8-8 0" /><rect x="6" y="44" width="42" height="14" rx="3" transform="rotate(0)" opacity="0.4" /></svg>
            <div className="brand text-xl font-black">{tr(lang, "rotate.title")}</div><div className="text-sm text-slate-300">{tr(lang, "rotate.msg")}</div>
          </div>
        )}
      </div>
    </div>
  );
}
import { getSave } from "@/game/save";
const getReg = () => getSave().registered;
void resetSave;
