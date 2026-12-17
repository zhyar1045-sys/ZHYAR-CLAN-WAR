"use client";
import React from "react";
import {
  IQ, IR, TR, SY, US, GB, DE, FR, IT, ES, RU, UA, PL, NL, SE, NO, CA, BR, AR, MX, JP, KR, CN, IN, PK, AF, SA, AE, QA, KW, JO, LB, EG, MA, DZ, TN, LY, AM, AZ, GE, AU, NZ, ZA, NG, GR, CH, AT, BE, FI, DK,
} from "country-flag-icons/string/3x2";
import { audio } from "@/game/audio";

const FLAGS: Record<string, string> = { IQ, IR, TR, SY, US, GB, DE, FR, IT, ES, RU, UA, PL, NL, SE, NO, CA, BR, AR, MX, JP, KR, CN, IN, PK, AF, SA, AE, QA, KW, JO, LB, EG, MA, DZ, TN, LY, AM, AZ, GE, AU, NZ, ZA, NG, GR, CH, AT, BE, FI, DK };

export function KurdFlag({ c1 = "#ed1c24", c2 = "#ffffff", c3 = "#278e43", sun = "#fbd116", className = "" }: { c1?: string; c2?: string; c3?: string; sun?: string; className?: string }) {
  const rays = Array.from({ length: 21 }, (_, i) => { const a = (i / 21) * Math.PI * 2; const r1 = 8, r2 = 15; const w = 0.09; return `${30 + Math.cos(a - w) * r1},${20 + Math.sin(a - w) * r1} ${30 + Math.cos(a) * r2},${20 + Math.sin(a) * r2} ${30 + Math.cos(a + w) * r1},${20 + Math.sin(a + w) * r1}`; });
  return (
    <svg viewBox="0 0 60 40" className={className} preserveAspectRatio="none">
      <rect width="60" height="13.4" fill={c1} /><rect y="13.3" width="60" height="13.4" fill={c2} /><rect y="26.6" width="60" height="13.4" fill={c3} />
      <circle cx="30" cy="20" r="8" fill={sun} />{rays.map((p, i) => <polygon key={i} points={p} fill={sun} />)}
    </svg>
  );
}
export function Flag({ code, kurd, className = "w-8 h-5" }: { code: string; kurd?: { c1: string; c2: string; c3: string; sun: string }; className?: string }) {
  if (code === "KU") return <span className={`inline-block overflow-hidden rounded-[2px] shadow ring-1 ring-white/20 ${className}`}><KurdFlag {...kurd} className="w-full h-full" /></span>;
  return <span className={`inline-block overflow-hidden rounded-[2px] shadow ring-1 ring-white/20 [&>svg]:w-full [&>svg]:h-full ${className}`} dangerouslySetInnerHTML={{ __html: FLAGS[code] ?? "" }} />;
}

const AV: [string, string][] = [["#2f6bff", "#0a1a44"], ["#ff2a3a", "#3a0810"], ["#c8ced8", "#3a3f48"], ["#ffc830", "#4a3408"], ["#30e080", "#08341e"], ["#b060ff", "#26104a"], ["#ff7a20", "#441e06"], ["#30c8ff", "#06303f"], ["#e8edf5", "#2a2d34"], ["#ff4a8a", "#44102a"], ["#9aff30", "#1e3a06"], ["#2f6bff", "#ff2a3a"], ["#ffc830", "#2f6bff"], ["#c8ced8", "#ff2a3a"], ["#30e080", "#2f6bff"]];
function Glyph({ i }: { i: number }) {
  const f = "#fff";
  switch (i) {
    case 0: return <polygon points="50,14 61,40 88,40 66,57 74,84 50,68 26,84 34,57 12,40 39,40" fill={f} />;
    case 1: return <path d="M20 72 L20 38 L37 55 L50 28 L63 55 L80 38 L80 72 Z M22 78 H78 V84 H22 Z" fill={f} />;
    case 2: return <g fill={f}><path d="M50 16 C28 16 20 32 22 48 C23 56 30 58 32 62 V72 H68 V62 C70 58 77 56 78 48 C80 32 72 16 50 16Z" /><circle cx="39" cy="46" r="7" fill="#111" /><circle cx="61" cy="46" r="7" fill="#111" /><rect x="46" y="58" width="8" height="8" fill="#111" /></g>;
    case 3: return <path d="M50 14 L80 26 V50 C80 70 64 80 50 88 C36 80 20 70 20 50 V26 Z" fill={f} />;
    case 4: return <polygon points="58,12 28,56 46,56 40,88 72,40 53,40" fill={f} />;
    case 5: return <g fill={f}><polygon points="18,20 40,36 60,36 82,20 80,56 62,78 50,86 38,78 20,56" /><polygon points="34,48 46,52 40,58" fill="#111" /><polygon points="66,48 54,52 60,58" fill="#111" /></g>;
    case 6: return <g fill={f}><path d="M10 40 L40 30 L50 50 L60 30 L90 40 L70 48 L58 76 L50 62 L42 76 L30 48Z" /></g>;
    case 7: return <g><polygon points="50,12 82,44 50,88 18,44" fill={f} /><polygon points="50,24 68,44 50,70 32,44" fill="#111" opacity="0.35" /></g>;
    case 8: return <g stroke={f} strokeWidth="6" fill="none"><circle cx="50" cy="50" r="26" /><line x1="50" y1="12" x2="50" y2="34" /><line x1="50" y1="66" x2="50" y2="88" /><line x1="12" y1="50" x2="34" y2="50" /><line x1="66" y1="50" x2="88" y2="50" /><circle cx="50" cy="50" r="3" fill={f} /></g>;
    case 9: return <path d="M50 12 C58 30 76 38 74 60 C73 76 62 86 50 86 C38 86 27 76 27 62 C27 50 36 44 38 34 C44 40 46 44 48 46 C50 36 46 24 50 12Z" fill={f} />;
    case 10: return <g fill={f}><polygon points="46,10 54,10 56,62 44,62" /><rect x="32" y="62" width="36" height="7" /><rect x="46" y="69" width="8" height="16" /></g>;
    case 11: return <g fill={f}><path d="M18 58 C18 30 34 16 50 16 C66 16 82 30 82 58 L82 66 H18 Z" /><rect x="30" y="50" width="40" height="8" fill="#111" opacity="0.5" /><rect x="22" y="70" width="56" height="8" /></g>;
    case 12: return <g><polygon points="8,80 38,32 52,54 66,38 92,80" fill={f} /><polygon points="38,32 30,46 38,42 44,48" fill="#9fc4ff" /></g>;
    case 13: return <g fill={f}><polygon points="50,10 84,30 84,70 50,90 16,70 16,30" /><polygon points="50,28 68,62 32,62" fill="#111" opacity="0.4" /></g>;
    default: return <g fill={f}><circle cx="50" cy="50" r="16" />{Array.from({ length: 21 }, (_, k) => { const a = (k / 21) * Math.PI * 2; return <polygon key={k} points={`${50 + Math.cos(a - 0.08) * 22},${50 + Math.sin(a - 0.08) * 22} ${50 + Math.cos(a) * 36},${50 + Math.sin(a) * 36} ${50 + Math.cos(a + 0.08) * 22},${50 + Math.sin(a + 0.08) * 22}`} />; })}</g>;
  }
}
export function Avatar({ i, className = "w-12 h-12", ring = true }: { i: number; className?: string; ring?: boolean }) {
  const [a, b] = AV[i % 15]; const id = `av${i}${className.length}`;
  return (
    <svg viewBox="0 0 100 100" className={className}>
      <defs><linearGradient id={id} x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor={a} /><stop offset="1" stopColor={b} /></linearGradient><linearGradient id={id + "r"} x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#f4f6fa" /><stop offset="0.5" stopColor="#7c8493" /><stop offset="1" stopColor="#dfe3ea" /></linearGradient></defs>
      <circle cx="50" cy="50" r="47" fill={`url(#${id})`} />{ring && <circle cx="50" cy="50" r="47" fill="none" stroke={`url(#${id}r)`} strokeWidth="4" />}
      <g transform="translate(15 15) scale(0.7)"><Glyph i={i % 15} /></g>
    </svg>
  );
}

const IC: Record<string, string> = {
  fire: "M12 3v4M12 17v4M3 12h4M17 12h4M12 8a4 4 0 100 8 4 4 0 000-8z", aim: "M12 5a7 7 0 100 14 7 7 0 000-14zM12 11a1 1 0 100 2 1 1 0 000-2z", jump: "M6 15l6-6 6 6M6 20l6-6 6 6",
  crouch: "M6 9l6 6 6-6M6 4l6 6 6-6", sprint: "M5 6l6 6-6 6M12 6l6 6-6 6", reload: "M20 12a8 8 0 11-3-6.2M20 4v5h-5", switch: "M4 8h14l-3-3M20 16H6l3 3",
  interact: "M5 11h14v9H5zM8 11V7a4 4 0 018 0v4", util: "M12 8a6 6 0 100 12 6 6 0 000-12zM10 8V5h4v3", med: "M9 4h6v5h5v6h-5v5H9v-5H4V9h5z", pause: "M8 5v14M16 5v14", bag: "M8 8V6a4 4 0 018 0v2M5 8h14l1 12H4z",
  lock: "M7 11V8a5 5 0 0110 0v3M5 11h14v10H5z", plus: "M12 5v14M5 12h14", close: "M6 6l12 12M18 6L6 18", back: "M15 5l-7 7 7 7", check: "M5 12l5 5 9-9", gear: "M12 9a3 3 0 100 6 3 3 0 000-6zM12 3v3M12 18v3M3 12h3M18 12h3M5.6 5.6l2.1 2.1M16.3 16.3l2.1 2.1M5.6 18.4l2.1-2.1M16.3 7.7l2.1-2.1",
  grenade: "M12 9a5 5 0 100 10 5 5 0 000-10zM11 9V6h3l2-2", shield: "M12 3l7 3v6c0 5-4 8-7 9-3-1-7-4-7-9V6z", coin: "M12 4a8 8 0 100 16 8 8 0 000-16zM12 8v8M9.5 10h4a1.5 1.5 0 010 3h-3a1.5 1.5 0 000 3h4", gem: "M6 4h12l4 6-10 11L2 10z", user: "M12 4a4 4 0 100 8 4 4 0 000-8zM4 21c0-4 4-6 8-6s8 2 8 6",
  play: "M7 4l13 8-13 8z", star: "M12 3l2.7 6 6.3.6-4.8 4.3 1.5 6.3L12 17l-5.7 3.2 1.5-6.3L3 9.6 9.3 9z", map: "M3 6l6-2 6 2 6-2v14l-6 2-6-2-6 2zM9 4v14M15 6v14", team: "M8 11a3 3 0 100-6 3 3 0 000 6zM16 11a3 3 0 100-6 3 3 0 000 6zM2 20c0-3 3-5 6-5s6 2 6 5M14 15c4 0 8 1 8 5",
};
export function Icon({ n, className = "w-5 h-5", sw = 2 }: { n: string; className?: string; sw?: number }) {
  return <svg viewBox="0 0 24 24" className={className} fill="none" stroke="currentColor" strokeWidth={sw} strokeLinecap="round" strokeLinejoin="round"><path d={IC[n] ?? IC.star} /></svg>;
}

type BtnProps = React.ButtonHTMLAttributes<HTMLButtonElement> & { v?: "def" | "pri" | "red" | "ghost" | "gold"; sound?: "click" | "back" | "confirm" | "tab" | "none" };
export function Btn({ v = "def", sound = "click", className = "", onClick, children, disabled, ...rest }: BtnProps) {
  const cls = { def: "btn", pri: "btn btn-pri", red: "btn btn-red", ghost: "btn btn-ghost", gold: "btn btn-gold" }[v];
  return <button {...rest} disabled={disabled} className={`${cls} ${className}`} onClick={(e) => { if (disabled) return; audio.resume(); if (sound !== "none") audio.ui(sound); onClick?.(e); }}>{children}</button>;
}
export function Panel({ className = "", children, title }: { className?: string; children: React.ReactNode; title?: string }) {
  return <div className={`panel ${className}`}>{title && <div className="panel-title">{title}</div>}{children}</div>;
}
export function Bar({ v, max = 100, color = "#2f6bff", className = "h-2" }: { v: number; max?: number; color?: string; className?: string }) {
  return <div className={`rounded-full bg-black/60 overflow-hidden ring-1 ring-white/10 ${className}`}><div className="h-full rounded-full transition-all duration-300" style={{ width: `${Math.max(0, Math.min(100, (v / max) * 100))}%`, background: `linear-gradient(90deg, ${color}, ${color}cc)`, boxShadow: `0 0 8px ${color}88` }} /></div>;
}
export function Slider({ v, min = 0, max = 1, step = 0.01, onChange, className = "" }: { v: number; min?: number; max?: number; step?: number; onChange: (v: number) => void; className?: string }) {
  return <input type="range" dir="ltr" className={`zslider ${className}`} min={min} max={max} step={step} value={v} onChange={(e) => onChange(parseFloat(e.target.value))} />;
}
export function Toggle({ on, onChange }: { on: boolean; onChange: (v: boolean) => void }) {
  return <button role="switch" aria-checked={on} className={`tgl ${on ? "tgl-on" : ""}`} onClick={() => { audio.resume(); audio.ui("toggle"); onChange(!on); }}><i /></button>;
}
export function Seg<T extends string | number>({ opts, v, onChange, className = "" }: { opts: { v: T; label: string; locked?: boolean }[]; v: T; onChange: (v: T) => void; className?: string }) {
  return (
    <div className={`flex gap-1 ${className}`}>
      {opts.map((o) => (
        <button key={String(o.v)} disabled={o.locked} onClick={() => { audio.resume(); audio.ui("tab"); onChange(o.v); }} className={`seg ${o.v === v ? "seg-on" : ""} ${o.locked ? "opacity-40" : ""}`}>{o.locked && <Icon n="lock" className="w-3 h-3 inline me-1" />}{o.label}</button>
      ))}
    </div>
  );
}
export function CurIcon({ cur, className = "w-4 h-4" }: { cur: "c" | "g"; className?: string }) {
  return <Icon n={cur === "c" ? "coin" : "gem"} className={`${className} ${cur === "c" ? "text-amber-300" : "text-cyan-300"}`} />;
}
