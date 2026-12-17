"use client";
import { D } from "./dict";
import { L3, LANG_IDX, Lang, nm } from "./data";
import { useSave } from "./save";

const FA = "۰۱۲۳۴۵۶۷۸۹", AR = "٠١٢٣٤٥٦٧٨٩";
export function digits(s: string | number, lang: Lang): string {
  const str = String(s); if (lang === "en") return str;
  const map = lang === "fa" ? FA : AR; return str.replace(/[0-9]/g, (d) => map[Number(d)]);
}
export function tr(lang: Lang, key: string, args?: Record<string, string | number>): string {
  const e = D[key]; let s = e ? e[LANG_IDX[lang]] : key;
  if (args) for (const k of Object.keys(args)) s = s.replace(`{${k}}`, digits(args[k], lang));
  return s;
}
export function useT() {
  const s = useSave(); const lang = s.settings.lang; const rtl = lang !== "en";
  return {
    lang, rtl, dir: (rtl ? "rtl" : "ltr") as "rtl" | "ltr",
    t: (key: string, args?: Record<string, string | number>) => tr(lang, key, args),
    n: (v: string | number) => digits(v, lang),
    nm: (x: L3) => nm(x, lang),
    fmt: (v: number) => digits(v.toLocaleString("en-US"), lang).replace(/,/g, lang === "en" ? "," : "٬"),
  };
}
export type TFn = ReturnType<typeof useT>;
