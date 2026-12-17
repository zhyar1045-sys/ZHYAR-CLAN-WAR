"use client";
import { useState } from "react";
import { AVATAR_COUNT, COUNTRIES, KURD_COLORS, KURD_NAME, LANGS, LANG_LABEL } from "@/game/data";
import { getSave, updateSave, useSave } from "@/game/save";
import { useT } from "@/game/i18n";
import { audio } from "@/game/audio";
import { Avatar, Btn, Flag, Icon, KurdFlag } from "./ui";

export default function Register({ edit = false, onDone }: { edit?: boolean; onDone: () => void }) {
  const { t, nm, n } = useT(); const s = useSave();
  const [step, setStep] = useState(0); const [name, setName] = useState(edit ? s.name : ""); const [av, setAv] = useState(edit ? s.avatar : 0);
  const [cc, setCc] = useState(edit ? s.country : "IQ"); const [kf, setKf] = useState({ ...s.kurdFlag }); const [q, setQ] = useState(""); const [err, setErr] = useState("");
  const valid = (v: string) => /^[\p{L}\p{N}_ .-]{3,16}$/u.test(v.trim());
  const next = () => {
    if (step === 0 && !valid(name)) { setErr(t("reg.nameErr")); audio.ui("error"); return; }
    setErr(""); audio.ui("confirm"); setStep(step + 1);
  };
  const confirm = () => { updateSave((d) => { d.name = name.trim(); d.avatar = av; d.country = cc; d.kurdFlag = kf; d.registered = true; }); audio.ui("levelup"); onDone(); };
  const list = COUNTRIES.filter((c) => !q || c.n.some((x) => x.toLowerCase().includes(q.toLowerCase())));
  const steps = [t("reg.s1"), t("reg.s2"), t("reg.s3"), t("reg.s4")];
  return (
    <div className="absolute inset-0 flex flex-col p-3 gap-2" style={{ background: "radial-gradient(ellipse at 20% 10%, rgba(47,107,255,0.18), transparent 50%), radial-gradient(ellipse at 90% 90%, rgba(224,33,58,0.16), transparent 50%), #05070a" }}>
      <div className="flex items-center gap-3">
        <div className="brand metal-text text-xl font-black">ZHYAR</div>
        <div className="flex-1 flex items-center gap-1">
          {steps.map((x, i) => (
            <div key={i} className="flex items-center gap-1 flex-1">
              <div className={`w-5 h-5 rounded-full text-[0.65rem] font-bold flex items-center justify-center border ${i <= step ? "bg-[#2f6bff] border-[#8fb0ff] text-white" : "border-white/20 text-white/40"}`}>{i < step ? <Icon n="check" className="w-3 h-3" /> : n(i + 1)}</div>
              <div className={`text-[0.65rem] truncate ${i === step ? "text-white" : "text-white/40"}`}>{x}</div><div className="flex-1 h-px bg-white/10" />
            </div>
          ))}
        </div>
        <div className="flex gap-1">{LANGS.map((l) => <button key={l} className={`seg ${s.settings.lang === l ? "seg-on" : ""}`} onClick={() => { audio.resume(); audio.ui("tab"); updateSave((d) => { d.settings.lang = l; }); }}>{LANG_LABEL[l]}</button>)}</div>
        {edit && <Btn v="ghost" onClick={onDone} sound="back"><Icon n="close" className="w-4 h-4" /></Btn>}
      </div>
      <div className="panel flex-1 min-h-0 p-3 flex flex-col">
        <div className="text-base font-bold mb-2">{[t("reg.title1"), t("reg.title2"), t("reg.title3"), t("reg.title4")][step]}</div>
        <div className="flex-1 min-h-0">
          {step === 0 && (
            <div className="max-w-sm mx-auto pt-4 flex flex-col gap-2">
              <label className="text-xs text-slate-400">{t("reg.username")}</label>
              <input className="zinput text-center text-lg" maxLength={16} value={name} onChange={(e) => setName(e.target.value)} placeholder={t("reg.placeholder")} autoFocus />
              {err && <div className="text-xs text-red-400">{err}</div>}
              <div className="text-[0.7rem] text-slate-500">{t("reg.nameHint")}</div>
            </div>
          )}
          {step === 1 && (
            <div className="h-full scroll"><div className="grid grid-cols-5 gap-2 p-1 max-w-xl mx-auto">{Array.from({ length: AVATAR_COUNT }, (_, i) => (
              <button key={i} onClick={() => { audio.ui("tab"); setAv(i); }} className={`card flex items-center justify-center p-1.5 ${av === i ? "card-on" : ""}`}><Avatar i={i} className="w-14 h-14" /></button>
            ))}</div></div>
          )}
          {step === 2 && (
            <div className="h-full flex gap-2 min-h-0">
              <div className="flex-1 flex flex-col min-h-0 gap-1">
                <input className="zinput" placeholder={t("reg.search")} value={q} onChange={(e) => setQ(e.target.value)} />
                <div className="scroll flex-1 grid grid-cols-3 gap-1.5 content-start pe-1">
                  {(!q || KURD_NAME.some((x) => x.toLowerCase().includes(q.toLowerCase()))) && <button onClick={() => { audio.ui("tab"); setCc("KU"); }} className={`card flex items-center gap-2 p-1.5 ${cc === "KU" ? "card-on" : ""}`}><Flag code="KU" kurd={kf} className="w-8 h-5" /><span className="text-xs truncate">{nm(KURD_NAME)}</span></button>}
                  {list.map((c) => <button key={c.code} onClick={() => { audio.ui("tab"); setCc(c.code); }} className={`card flex items-center gap-2 p-1.5 ${cc === c.code ? "card-on" : ""}`}><Flag code={c.code} className="w-8 h-5" /><span className="text-xs truncate">{nm(c.n)}</span></button>)}
                </div>
              </div>
              {cc === "KU" && (
                <div className="w-44 panel p-2 flex flex-col gap-1.5 anim-pop">
                  <div className="text-xs font-bold">{t("reg.kurdFlag")}</div>
                  <KurdFlag {...kf} className="w-full h-16 rounded" />
                  {([["c1", "reg.top"], ["c2", "reg.mid"], ["c3", "reg.bot"], ["sun", "reg.sun"]] as const).map(([k, lab]) => (
                    <div key={k}><div className="text-[0.62rem] text-slate-400">{t(lab)}</div><div className="flex gap-1 flex-wrap">{KURD_COLORS.map((c) => <button key={c} onClick={() => { audio.ui("tab"); setKf({ ...kf, [k]: c }); }} className={`w-4 h-4 rounded-full border ${kf[k] === c ? "border-white scale-125" : "border-white/30"}`} style={{ background: c }} />)}</div></div>
                  ))}
                </div>
              )}
            </div>
          )}
          {step === 3 && (
            <div className="flex items-center justify-center h-full gap-6 anim-pop">
              <Avatar i={av} className="w-28 h-28" />
              <div className="flex flex-col gap-2"><div className="brand text-2xl font-black">{name.trim()}</div>
                <div className="flex items-center gap-2"><Flag code={cc} kurd={kf} className="w-10 h-6" /><span>{cc === "KU" ? nm(KURD_NAME) : nm(COUNTRIES.find((c) => c.code === cc)!.n)}</span></div>
                <div className="text-xs text-slate-400">{t("reg.confirmHint")}</div></div>
            </div>
          )}
        </div>
        <div className="flex justify-between pt-2">
          <Btn v="ghost" disabled={step === 0} onClick={() => setStep(step - 1)} sound="back"><Icon n="back" className="w-4 h-4 rtl:rotate-180" />{t("back")}</Btn>
          {step < 3 ? <Btn v="pri" onClick={next}>{t("next")}</Btn> : <Btn v="gold" onClick={confirm}><Icon n="check" className="w-4 h-4" />{t("reg.confirm")}</Btn>}
        </div>
      </div>
      <div className="hidden">{getSave().name}</div>
    </div>
  );
}
