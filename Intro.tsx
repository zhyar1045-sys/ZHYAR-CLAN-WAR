"use client";
import { useEffect, useRef, useState } from "react";
import { audio } from "@/game/audio";
import { Icon } from "./ui";

export default function Intro({ onDone }: { onDone: () => void }) {
  const [started, setStarted] = useState(false); const [out, setOut] = useState(false); const t0 = useRef(0); const done = useRef(false);
  const finish = () => { if (done.current) return; done.current = true; setOut(true); setTimeout(onDone, 500); };
  useEffect(() => {
    if (!started) return; const id = setTimeout(finish, 6200); return () => clearTimeout(id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [started]);
  const tap = () => {
    if (!started) { audio.resume(); audio.intro(); t0.current = Date.now(); setStarted(true); }
    else if (Date.now() - t0.current > 1500) finish();
  };
  return (
    <div className="absolute inset-0 bg-black flex items-center justify-center overflow-hidden" onPointerDown={tap} style={out ? { animation: "introOut .5s forwards" } : undefined}>
      {!started && (
        <div className="flex items-center justify-center w-20 h-20 rounded-full border border-white/30 text-white/80" style={{ animation: "pulse 1.6s infinite" }}><Icon n="play" className="w-8 h-8" /></div>
      )}
      {started && (
        <>
          <div className="absolute -left-10 top-0 bottom-0 w-[60%]" style={{ background: "radial-gradient(ellipse at 20% 50%, rgba(47,107,255,0.65), transparent 60%)", animation: "introGlowL 2.4s ease-out 1.6s both" }} />
          <div className="absolute -right-10 top-0 bottom-0 w-[60%]" style={{ background: "radial-gradient(ellipse at 80% 50%, rgba(224,33,58,0.65), transparent 60%)", animation: "introGlowR 2.4s ease-out 1.6s both" }} />
          <div className="relative text-center">
            <div className="relative overflow-hidden px-4">
              <div className="brand metal-text text-[5.2rem] font-black leading-none" style={{ animation: "introLogo 2.2s cubic-bezier(.2,.8,.2,1) 1.8s both", opacity: 0 }}>ZHYAR</div>
              <div className="absolute inset-y-0 w-1/4" style={{ background: "linear-gradient(90deg, transparent, rgba(255,255,255,0.85), transparent)", animation: "introSweep 1.3s ease-in-out 3.9s both", mixBlendMode: "overlay" }} />
            </div>
            <div className="brand mt-1 text-[1.05rem] font-bold text-slate-300" style={{ animation: "introSub 1.4s ease-out 4s both", opacity: 0 }}>
              <span className="text-[#5d8dff]">CLAN</span> <span className="text-[#ff4a5c]">WAR</span>
            </div>
            <div className="mx-auto mt-3 h-px w-0" style={{ background: "linear-gradient(90deg, #2f6bff, #fff, #e0213a)", animation: "grow 1.2s ease-out 4.3s forwards" }} />
          </div>
          <style>{`@keyframes grow { to { width: 16rem; } }`}</style>
        </>
      )}
    </div>
  );
}
