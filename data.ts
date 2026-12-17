// Static game data for ZHYAR: CLAN WAR
export type Lang = "en" | "fa" | "ckb";
export type L3 = [string, string, string]; // en, fa, ckb
export const LANGS: Lang[] = ["en", "fa", "ckb"];
export const LANG_LABEL: Record<Lang, string> = { en: "English", fa: "فارسی", ckb: "کوردی" };
export const LANG_IDX: Record<Lang, number> = { en: 0, fa: 1, ckb: 2 };
export const nm = (n: L3, l: Lang) => n[LANG_IDX[l]];

export type Cat = "assault" | "precision" | "sidearm" | "melee" | "utility" | "defensive";
export type SlotKey = "primary" | "secondary" | "sidearm" | "melee" | "util1" | "util2";
export type Cur = "c" | "g";

export interface WeaponDef {
  id: string; n: L3; cat: Cat; sub: string; slots: SlotKey[];
  dmg: number; rpm: number; mag: number; mags: number; reload: number; spread: number; range: number;
  pellets: number; auto: boolean; scopable: boolean; speed: number; recoil: number; head: number;
  req: number; price: number; cur: Cur; vip: boolean; col: number; len: number; charges: number;
}
const base = { dmg: 20, rpm: 600, mag: 30, mags: 3, reload: 2, spread: 0.015, range: 80, pellets: 1, auto: true, scopable: false, speed: 1, recoil: 0.01, head: 2, req: 1, price: 0, cur: "c" as Cur, vip: false, col: 0x2a2d33, len: 0.8, charges: 0 };
const W = (id: string, n: L3, cat: Cat, sub: string, slots: SlotKey[], o: Partial<WeaponDef>): WeaponDef => ({ ...base, id, n, cat, sub, slots, ...o });

export const WEAPONS: WeaponDef[] = [
  W("vx7", ["Vanguard VX-7", "ونگارد وی‌ایکس۷", "ڤانگارد ڤی‌ئێکس٧"], "assault", "rifle", ["primary"], { dmg: 24, rpm: 650, mag: 30, reload: 2.0, spread: 0.012, scopable: true, recoil: 0.012, len: 0.85 }),
  W("kr12", ["Striker KR-12", "استرایکر کی‌آر۱۲", "ستڕایکەر کەی‌ئاڕ١٢"], "assault", "rifle", ["primary"], { dmg: 29, rpm: 560, mag: 30, reload: 2.2, spread: 0.011, scopable: true, recoil: 0.015, req: 8, price: 1800, col: 0x3b3328, len: 0.9 }),
  W("ph9", ["Phantom X9", "فانتوم ایکس۹", "فانتۆم ئێکس٩"], "assault", "rifle", ["primary"], { dmg: 21, rpm: 820, mag: 35, reload: 2.1, spread: 0.014, scopable: true, recoil: 0.01, req: 18, price: 3500, col: 0x1a2a3a, len: 0.8 }),
  W("ti5", ["Titan HR-5", "تایتان اچ‌آر۵", "تایتان ئێچ‌ئاڕ٥"], "assault", "lmg", ["primary"], { dmg: 27, rpm: 600, mag: 75, mags: 2, reload: 4.2, spread: 0.02, speed: 0.86, recoil: 0.014, req: 30, price: 6000, col: 0x30343a, len: 1.0 }),
  W("hz1", ["Hydra Z1 (VIP)", "هیدرا زد۱ (ویژه)", "هایدرا زێد١ (VIP)"], "assault", "rifle", ["primary"], { dmg: 31, rpm: 720, mag: 30, reload: 1.8, spread: 0.009, scopable: true, recoil: 0.01, req: 35, price: 450, cur: "g", vip: true, col: 0x8a7030, len: 0.9 }),
  W("lg1", ["Longeye LE-1", "لانگ‌آی ال‌ایی۱", "لۆنگئای ئێل‌ئی١"], "precision", "sniper", ["primary", "secondary"], { dmg: 105, rpm: 48, mag: 5, mags: 4, reload: 3.0, spread: 0.0015, range: 220, auto: false, scopable: true, speed: 0.9, recoil: 0.05, head: 2.5, req: 5, price: 1500, col: 0x2f3a2a, len: 1.25 }),
  W("fk2", ["Falcon DMR", "فالکون دی‌ام‌آر", "فاڵکۆن دی‌ئێم‌ئار"], "precision", "dmr", ["primary", "secondary"], { dmg: 46, rpm: 250, mag: 12, mags: 4, reload: 2.4, spread: 0.004, range: 150, auto: false, scopable: true, speed: 0.94, recoil: 0.022, req: 14, price: 3000, col: 0x40382c, len: 1.0 }),
  W("ob3", ["Obsidian AMR (VIP)", "ابسیدین ای‌ام‌آر (ویژه)", "ئۆبسیدیان ئەی‌ئێم‌ئار (VIP)"], "precision", "sniper", ["primary", "secondary"], { dmg: 140, rpm: 60, mag: 5, mags: 3, reload: 3.4, spread: 0.001, range: 260, auto: false, scopable: true, speed: 0.85, recoil: 0.07, head: 2.2, req: 40, price: 600, cur: "g", vip: true, col: 0x111111, len: 1.35 }),
  W("vp5", ["Viper S5", "وایپر اس۵", "ڤایپەر ئێس٥"], "assault", "smg", ["secondary"], { dmg: 16, rpm: 900, mag: 32, reload: 1.7, spread: 0.02, range: 50, speed: 1.04, recoil: 0.008, len: 0.55 }),
  W("hn9", ["Hornet H9", "هورنت اچ۹", "هۆرنێت ئێچ٩"], "assault", "smg", ["secondary"], { dmg: 19, rpm: 780, mag: 30, reload: 1.8, spread: 0.017, range: 55, speed: 1.03, req: 6, price: 1200, col: 0x353a44, len: 0.55 }),
  W("tp4", ["Tempest PDW", "تمپست پی‌دی‌دبلیو", "تێمپێست پی‌دی‌دەبڵیو"], "assault", "smg", ["secondary"], { dmg: 21, rpm: 850, mag: 40, reload: 2.0, spread: 0.015, range: 60, speed: 1.02, req: 22, price: 3200, col: 0x203040, len: 0.6 }),
  W("br12", ["Breacher B12", "بریچر بی۱۲", "بریچەر بی١٢"], "assault", "shotgun", ["secondary"], { dmg: 11, rpm: 70, mag: 6, mags: 4, reload: 3.2, spread: 0.06, range: 28, pellets: 8, auto: false, speed: 0.96, recoil: 0.04, head: 1.5, req: 10, price: 1600, col: 0x4a3a2a, len: 0.85 }),
  W("mr8", ["Marauder M8", "ماروودر ام۸", "مارۆدەر ئێم٨"], "assault", "shotgun", ["secondary"], { dmg: 9, rpm: 200, mag: 8, mags: 3, reload: 3.6, spread: 0.065, range: 28, pellets: 8, speed: 0.95, recoil: 0.03, head: 1.5, req: 26, price: 4000, col: 0x2d2d2d, len: 0.85 }),
  W("sp9", ["Sparrow P9", "اسپارو پی۹", "سپارۆ پی٩"], "sidearm", "pistol", ["sidearm"], { dmg: 20, rpm: 380, mag: 15, mags: 4, reload: 1.4, spread: 0.01, range: 45, auto: false, speed: 1.05, recoil: 0.01, len: 0.3 }),
  W("jd4", ["Judge J44", "جاج جی۴۴", "جەدج جەی٤٤"], "sidearm", "revolver", ["sidearm"], { dmg: 56, rpm: 150, mag: 6, mags: 4, reload: 2.6, spread: 0.006, range: 55, auto: false, speed: 1.03, recoil: 0.035, req: 12, price: 1400, col: 0x555a60, len: 0.34 }),
  W("ae7", ["Auric Eagle (VIP)", "اوریک ایگل (ویژه)", "ئۆریک ئیگڵ (VIP)"], "sidearm", "pistol", ["sidearm"], { dmg: 48, rpm: 270, mag: 9, mags: 4, reload: 1.8, spread: 0.006, range: 60, auto: false, speed: 1.03, recoil: 0.03, req: 35, price: 300, cur: "g", vip: true, col: 0xb89a40, len: 0.34 }),
  W("rb1", ["Ridge Blade", "ریج بلید", "ڕیج بلەید"], "melee", "blade", ["melee"], { dmg: 55, rpm: 100, mag: 0, mags: 0, range: 2.3, auto: false, speed: 1.08, col: 0xc0c4cc, len: 0.35 }),
  W("kk2", ["Kurdan Kukri", "کوردان کوکری", "کوردان کوکری"], "melee", "blade", ["melee"], { dmg: 66, rpm: 90, mag: 0, mags: 0, range: 2.3, auto: false, speed: 1.07, req: 10, price: 900, col: 0xa8adb5, len: 0.4 }),
  W("th3", ["Storm Tomahawk", "استورم تاماهاک", "ستۆرم تۆماهۆک"], "melee", "axe", ["melee"], { dmg: 72, rpm: 80, mag: 0, mags: 0, range: 2.4, auto: false, speed: 1.06, req: 20, price: 1500, col: 0x8a5a2a, len: 0.45 }),
  W("ks4", ["Crimson Katana (VIP)", "کاتانای سرخ (ویژه)", "کاتانای سوور (VIP)"], "melee", "sword", ["melee"], { dmg: 95, rpm: 75, mag: 0, mags: 0, range: 3.0, auto: false, speed: 1.1, req: 50, price: 700, cur: "g", vip: true, col: 0xa01a2a, len: 0.8 }),
  W("pg1", ["Pulse Grenade", "نارنجک پالس", "نارنجۆکی پاڵس"], "utility", "grenade", ["util1", "util2"], { charges: 2, col: 0x3a4a30, len: 0.12 }),
  W("sm2", ["Smoke Canister", "بمب دودزا", "بۆمبی دووکەڵ"], "utility", "smoke", ["util1", "util2"], { charges: 1, req: 4, price: 400, col: 0x8a8f96, len: 0.12 }),
  W("fb3", ["Flash Burst", "نارنجک نور", "نارنجۆکی ڕووناکی"], "utility", "flash", ["util1", "util2"], { charges: 1, req: 9, price: 600, col: 0xe0e0e8, len: 0.12 }),
  W("mk1", ["Field Medkit", "کیت درمان", "کیتی چارەسەر"], "utility", "medkit", ["util1", "util2"], { charges: 2, col: 0xc02030, len: 0.12 }),
  W("st2", ["Stim Injector", "تزریق‌کننده انرژی", "دەرزی توانا"], "utility", "stim", ["util1", "util2"], { charges: 1, req: 16, price: 1000, col: 0x30c0a0, len: 0.12 }),
  W("ar1", ["Armor Plate", "صفحه زره", "پلێتی زرێ"], "defensive", "armor", ["util1", "util2"], { charges: 1, req: 3, price: 500, col: 0x5a6068, len: 0.12 }),
  W("ag2", ["Aegis Barrier", "سپر آیجیس", "بەربەستی ئەیجیس"], "defensive", "barrier", ["util1", "util2"], { charges: 1, req: 28, price: 2200, col: 0x2080ff, len: 0.12 }),
];
export const WEAPON_MAP: Record<string, WeaponDef> = Object.fromEntries(WEAPONS.map((w) => [w.id, w]));
export const SLOT_ORDER: SlotKey[] = ["primary", "secondary", "sidearm", "melee", "util1", "util2"];
export const CATS: Cat[] = ["assault", "precision", "sidearm", "melee", "utility", "defensive"];

export type CosKind = "outfit" | "headgear" | "mask" | "gloves" | "bpskin" | "accessory" | "fx" | "skin";
export interface Cosm { id: string; kind: CosKind; n: L3; v: number; req: number; price: number; cur: Cur; vip: boolean; col?: number }
const C = (id: string, kind: CosKind, v: number, n: L3, req = 1, price = 0, cur: Cur = "c", vip = false, col?: number): Cosm => ({ id, kind, n, v, req, price, cur, vip, col });
export const COSMETICS: Cosm[] = [
  C("of0", "outfit", 0, ["Field Tactical", "تاکتیکی میدانی", "تاکتیکی مەیدانی"]),
  C("of1", "outfit", 1, ["Plate Carrier", "جلیقه زرهی", "واسکەتی زرێپۆش"], 3, 600),
  C("of2", "outfit", 2, ["Combat Hoodie", "هودی رزمی", "هۆدی جەنگی"], 7, 900),
  C("of3", "outfit", 3, ["Guard Jacket", "کت نگهبان", "جاکێتی پاسەوان"], 12, 1400),
  C("of4", "outfit", 4, ["Commander Coat", "پالتو فرمانده", "پاڵتۆی فەرماندە"], 20, 2200),
  C("of5", "outfit", 5, ["Elite Exo (VIP)", "اگزوی نخبه (ویژه)", "ئێگزۆی نوخبە (VIP)"], 30, 400, "g", true),
  C("hg0", "headgear", 0, ["No Headgear", "بدون کلاه", "بێ کڵاو"]),
  C("hg1", "headgear", 1, ["Combat Helmet", "کلاه‌خود رزمی", "کلاوی جەنگی"]),
  C("hg2", "headgear", 2, ["Field Cap", "کپ میدانی", "کاپی مەیدانی"], 2, 300),
  C("hg3", "headgear", 3, ["Ranger Beret", "کلاه کاسکت رنجر", "بێرێی ڕەینجەر"], 6, 500),
  C("hg4", "headgear", 4, ["Battle Bandana", "دستمال رزمی", "بەندانای جەنگ"], 4, 350),
  C("hg5", "headgear", 5, ["Boonie Hat", "کلاه بونی", "کڵاوی بوونی"], 9, 700),
  C("hg6", "headgear", 6, ["Heavy Helmet", "کلاه‌خود سنگین", "کلاوی قورس"], 16, 1500),
  C("hg7", "headgear", 7, ["Warlord Horns (VIP)", "شاخ جنگ‌سالار (ویژه)", "قۆچی سەرکردە (VIP)"], 25, 250, "g", true),
  C("mk0", "mask", 0, ["No Mask", "بدون ماسک", "بێ ماسک"]),
  C("mk1", "mask", 1, ["Half-Face Mask", "ماسک نیم‌صورت", "ماسکی نیوەڕوو"], 1, 200),
  C("mk2", "mask", 2, ["Gas Mask", "ماسک گاز", "ماسکی گاز"], 8, 900),
  C("mk3", "mask", 3, ["Skull Mask", "ماسک جمجمه", "ماسکی کەللەسەر"], 15, 1300),
  C("mk4", "mask", 4, ["Cyber Visor", "ویزور سایبری", "ڤایزەری سایبەری"], 22, 2000),
  C("mk5", "mask", 5, ["Golden Phantom (VIP)", "شبح طلایی (ویژه)", "تارماییی زێڕین (VIP)"], 45, 350, "g", true),
  C("gl0", "gloves", 0, ["Standard Gloves", "دستکش معمولی", "دەستکێشی ئاسایی"]),
  C("gl1", "gloves", 1, ["Tactical Gloves", "دستکش تاکتیکی", "دەستکێشی تاکتیکی"], 3, 300),
  C("gl2", "gloves", 2, ["Fingerless Gloves", "دستکش نیم‌انگشت", "دەستکێشی بێ پەنجە"], 7, 500),
  C("gl3", "gloves", 3, ["Armored Gloves", "دستکش زرهی", "دەستکێشی زرێپۆش"], 14, 1100),
  C("gl4", "gloves", 4, ["Gold Gauntlets (VIP)", "دستکش طلایی (ویژه)", "دەستکێشی زێڕین (VIP)"], 33, 200, "g", true),
  C("bs0", "bpskin", 0, ["Olive Pack", "کوله زیتونی", "جانتای زەیتوونی"]),
  C("bs1", "bpskin", 1, ["Midnight Pack", "کوله نیمه‌شب", "جانتای نیوەشەو"], 5, 400),
  C("bs2", "bpskin", 2, ["Desert Camo Pack", "کوله استتار صحرا", "جانتای کامۆی بیابان"], 10, 700),
  C("bs3", "bpskin", 3, ["Crimson Pack", "کوله سرخ", "جانتای سوور"], 18, 1200),
  C("bs4", "bpskin", 4, ["Chrome Pack (VIP)", "کوله کروم (ویژه)", "جانتای کرۆم (VIP)"], 28, 180, "g", true),
  C("ac0", "accessory", 0, ["No Accessory", "بدون لوازم", "بێ ئەکسسوار"]),
  C("ac1", "accessory", 1, ["Tactical Goggles", "عینک تاکتیکی", "چاویلکەی تاکتیکی"], 4, 400),
  C("ac2", "accessory", 2, ["Comms Headset", "هدست ارتباطی", "هێدسێتی پەیوەندی"], 6, 450),
  C("ac3", "accessory", 3, ["Battle Scarf", "شال رزمی", "شاڵی جەنگ"], 11, 800),
  C("ac4", "accessory", 4, ["Dog Tags", "پلاک نظامی", "پلاکی سەربازی"], 13, 600),
  C("ac5", "accessory", 5, ["Elite Shades (VIP)", "عینک نخبه (ویژه)", "چاویلکەی نوخبە (VIP)"], 20, 120, "g", true),
  C("fx0", "fx", 0, ["Standard Tracer", "ردگیر معمولی", "شوێنکەوتووی ئاسایی"], 1, 0, "c", false, 0xffe9a0),
  C("fx1", "fx", 1, ["Azure Tracer", "ردگیر آبی", "شوێنکەوتووی شین"], 6, 600, "c", false, 0x3aa0ff),
  C("fx2", "fx", 2, ["Crimson Tracer", "ردگیر سرخ", "شوێنکەوتووی سوور"], 6, 600, "c", false, 0xff3040),
  C("fx3", "fx", 3, ["Emerald Tracer", "ردگیر زمردی", "شوێنکەوتووی زومروودی"], 12, 1000, "c", false, 0x30e080),
  C("fx4", "fx", 4, ["Gold Tracer (VIP)", "ردگیر طلایی (ویژه)", "شوێنکەوتووی زێڕین (VIP)"], 30, 300, "g", true, 0xffc830),
  C("fx5", "fx", 5, ["Violet Tracer", "ردگیر بنفش", "شوێنکەوتووی مۆر"], 20, 0, "c", false, 0xb060ff),
  C("sk0", "skin", 0, ["Standard Issue", "یونیفرم استاندارد", "جلی ستاندارد"]),
  C("sk1", "skin", 1, ["Midnight Ops", "عملیات نیمه‌شب", "ئۆپەراسیۆنی نیوەشەو"], 5, 800),
  C("sk2", "skin", 2, ["Desert Storm", "طوفان صحرا", "تۆفانی بیابان"], 9, 1100),
  C("sk3", "skin", 3, ["Arctic Ghost", "شبح قطبی", "تارماییی جەمسەر"], 17, 1800),
  C("sk4", "skin", 4, ["Crimson Guard", "نگهبان سرخ", "پاسەوانی سوور"], 24, 2600),
  C("sk5", "skin", 5, ["Black Gold (VIP)", "طلای سیاه (ویژه)", "زێڕی ڕەش (VIP)"], 40, 500, "g", true),
];
export const COS_MAP: Record<string, Cosm> = Object.fromEntries(COSMETICS.map((c) => [c.id, c]));
// skin presets: main, accent, vest
export const SKIN_PRESETS: { main: number; accent: number; vest: number }[] = [
  { main: 0x4b5a3a, accent: 0x2a2d33, vest: 0x2e3a2a },
  { main: 0x1a1d26, accent: 0x2f6bff, vest: 0x0d0f14 },
  { main: 0xb09468, accent: 0x7a5a30, vest: 0x8a7248 },
  { main: 0xdfe5ec, accent: 0x7a8aa0, vest: 0xb0bac8 },
  { main: 0x5a1a22, accent: 0xff3040, vest: 0x2a0d10 },
  { main: 0x14120e, accent: 0xd8b04a, vest: 0x24201a },
];
export const OUTFIT_COLORS = [-1, 0x4b5a3a, 0x1b1d22, 0x1f3a66, 0xb09468, 0x7a1f26, 0x6b7078, 0xd5dae0, 0x2f4a30, 0x4a2f66, 0xb8923a];
export const HAIR_COLORS = [0x15110e, 0x3a2414, 0x6a4a2a, 0xc8a050, 0xa03020, 0x808890, 0x2a3a8a, 0x8a2a6a];
export const ACCENT_COLORS = [0x2f6bff, 0xff2a3a, 0x30e080, 0xffc830, 0xb060ff, 0xe8edf5, 0xff7a20];

export interface Look { outfit: string; headgear: string; mask: string; gloves: string; bpskin: string; accessory: string; fx: string; skin: string; cOutfit: number; cAccent: number; cHair: number }
export const defaultLook = (): Look => ({ outfit: "of0", headgear: "hg1", mask: "mk0", gloves: "gl0", bpskin: "bs0", accessory: "ac0", fx: "fx0", skin: "sk0", cOutfit: 0, cAccent: 0, cHair: -1 });

export interface CharDef { id: number; n: L3; role: L3; female: boolean; skin: number; hair: string; hairCol: number; eye: number; beard: boolean; scar: boolean; h: number; w: number; lips: number }
export const CHARS: CharDef[] = [
  { id: 0, n: ["Dara", "دارا", "دارا"], role: ["Vanguard", "پیشرو", "پێشەنگ"], female: false, skin: 0xc99a73, hair: "short", hairCol: 0x15110e, eye: 0x3a2414, beard: true, scar: false, h: 1.0, w: 1.0, lips: 0 },
  { id: 1, n: ["Shilan", "شیلان", "شیلان"], role: ["Recon", "شناسایی", "ڕیکۆن"], female: true, skin: 0xd9b08c, hair: "ponytail", hairCol: 0x1a120e, eye: 0x2a1a10, beard: false, scar: false, h: 0.96, w: 0.9, lips: 0xb04050 },
  { id: 2, n: ["Rojan", "ڕۆژان", "ڕۆژان"], role: ["Heavy", "سنگین‌اسلحه", "قورسچەک"], female: false, skin: 0x7a5236, hair: "buzz", hairCol: 0x0c0a08, eye: 0x1a0f08, beard: false, scar: true, h: 1.04, w: 1.12, lips: 0 },
  { id: 3, n: ["Yara", "یارا", "یارا"], role: ["Medic", "پزشک رزمی", "پزیشکی جەنگ"], female: true, skin: 0x5a3a26, hair: "bun", hairCol: 0x0c0a08, eye: 0x1a0f08, beard: false, scar: false, h: 0.97, w: 0.92, lips: 0x8a2a3a },
  { id: 4, n: ["Viktor", "ویکتور", "ڤیکتۆر"], role: ["Breacher", "نفوذی", "بڕەکەر"], female: false, skin: 0xeccdb0, hair: "mohawk", hairCol: 0xc8a050, eye: 0x4a80b0, beard: false, scar: true, h: 1.06, w: 1.05, lips: 0 },
  { id: 5, n: ["Mina", "مینا", "مینا"], role: ["Marksman", "تیرانداز", "تیرهاوێژ"], female: true, skin: 0xf0d4bc, hair: "bob", hairCol: 0xa03020, eye: 0x30804a, beard: false, scar: false, h: 0.95, w: 0.88, lips: 0xc04858 },
];

export const AVATAR_COUNT = 15;

export interface MapDef { id: number; n: L3; d: L3; sky: [number, number]; env: string }
export const MAPS: MapDef[] = [
  { id: 0, n: ["Desert Fortress", "دژ صحرا", "قەڵای بیابان"], d: ["Walled fortress, roads and towers under a burning sun.", "دژی محصور، جاده‌ها و برج‌ها زیر آفتاب سوزان.", "قەڵایەکی دیوارپێچراو، ڕێگا و بورج لە ژێر خۆری سووتێنەر."], sky: [0x5aa0d8, 0xf0d8a8], env: "desert" },
  { id: 1, n: ["Abandoned City", "شهر متروکه", "شاری وەلانراو"], d: ["Rain-soaked streets, interiors and rooftops.", "خیابان‌های بارانی، فضای داخلی و پشت‌بام‌ها.", "شەقامی باراناوی، ژوورەکان و سەربان."], sky: [0x3a4650, 0x7a8890], env: "city" },
  { id: 2, n: ["Mountain Base", "پایگاه کوهستان", "بنکەی چیا"], d: ["Alpine military base with river bridges and forests.", "پایگاه نظامی کوهستانی با پل‌ها و جنگل.", "بنکەی سەربازی چیایی لەگەڵ پرد و دارستان."], sky: [0x3a78d0, 0xcfe4f4], env: "mountain" },
];

export interface Country { code: string; n: L3 }
export const COUNTRIES: Country[] = [
  { code: "IQ", n: ["Iraq", "عراق", "عێراق"] }, { code: "IR", n: ["Iran", "ایران", "ئێران"] }, { code: "TR", n: ["Turkey", "ترکیه", "تورکیا"] },
  { code: "SY", n: ["Syria", "سوریه", "سووریا"] }, { code: "US", n: ["United States", "ایالات متحده", "ئەمریکا"] }, { code: "GB", n: ["United Kingdom", "بریتانیا", "بەریتانیا"] },
  { code: "DE", n: ["Germany", "آلمان", "ئەڵمانیا"] }, { code: "FR", n: ["France", "فرانسه", "فەڕەنسا"] }, { code: "IT", n: ["Italy", "ایتالیا", "ئیتاڵیا"] },
  { code: "ES", n: ["Spain", "اسپانیا", "ئیسپانیا"] }, { code: "RU", n: ["Russia", "روسیه", "ڕووسیا"] }, { code: "UA", n: ["Ukraine", "اوکراین", "ئۆکرانیا"] },
  { code: "PL", n: ["Poland", "لهستان", "پۆڵەندا"] }, { code: "NL", n: ["Netherlands", "هلند", "هۆڵەندا"] }, { code: "SE", n: ["Sweden", "سوئد", "سوید"] },
  { code: "NO", n: ["Norway", "نروژ", "نەرویج"] }, { code: "CA", n: ["Canada", "کانادا", "کەنەدا"] }, { code: "BR", n: ["Brazil", "برزیل", "بەرازیل"] },
  { code: "AR", n: ["Argentina", "آرژانتین", "ئەرجەنتین"] }, { code: "MX", n: ["Mexico", "مکزیک", "مەکسیک"] }, { code: "JP", n: ["Japan", "ژاپن", "یابان"] },
  { code: "KR", n: ["South Korea", "کره جنوبی", "کۆریای باشوور"] }, { code: "CN", n: ["China", "چین", "چین"] }, { code: "IN", n: ["India", "هند", "هیندستان"] },
  { code: "PK", n: ["Pakistan", "پاکستان", "پاکستان"] }, { code: "AF", n: ["Afghanistan", "افغانستان", "ئەفغانستان"] }, { code: "SA", n: ["Saudi Arabia", "عربستان سعودی", "عەرەبستانی سعودی"] },
  { code: "AE", n: ["UAE", "امارات", "ئیمارات"] }, { code: "QA", n: ["Qatar", "قطر", "قەتەر"] }, { code: "KW", n: ["Kuwait", "کویت", "کوەیت"] },
  { code: "JO", n: ["Jordan", "اردن", "ئوردن"] }, { code: "LB", n: ["Lebanon", "لبنان", "لوبنان"] }, { code: "EG", n: ["Egypt", "مصر", "میسر"] },
  { code: "MA", n: ["Morocco", "مراکش", "مەغریب"] }, { code: "DZ", n: ["Algeria", "الجزایر", "جەزائیر"] }, { code: "TN", n: ["Tunisia", "تونس", "تونس"] },
  { code: "LY", n: ["Libya", "لیبی", "لیبیا"] }, { code: "AM", n: ["Armenia", "ارمنستان", "ئەرمەنستان"] }, { code: "AZ", n: ["Azerbaijan", "آذربایجان", "ئازەربایجان"] },
  { code: "GE", n: ["Georgia", "گرجستان", "گورجستان"] }, { code: "AU", n: ["Australia", "استرالیا", "ئوسترالیا"] }, { code: "NZ", n: ["New Zealand", "نیوزیلند", "نیوزیلەندا"] },
  { code: "ZA", n: ["South Africa", "آفریقای جنوبی", "ئەفریقیای باشوور"] }, { code: "NG", n: ["Nigeria", "نیجریه", "نایجیریا"] }, { code: "GR", n: ["Greece", "یونان", "یۆنان"] },
  { code: "CH", n: ["Switzerland", "سوئیس", "سویسرا"] }, { code: "AT", n: ["Austria", "اتریش", "نەمسا"] }, { code: "BE", n: ["Belgium", "بلژیک", "بەلجیکا"] },
  { code: "FI", n: ["Finland", "فنلاند", "فینلاند"] }, { code: "DK", n: ["Denmark", "دانمارک", "دانیمارک"] },
];
export const KURD_NAME: L3 = ["Kurdistan", "کردستان", "کوردستان"];
export const KURD_COLORS = ["#ed1c24", "#ffffff", "#278e43", "#fbd116", "#1b6fe0", "#111111", "#ff7a20"];

export const CREDITS = { creator: "ZHYAR Studio", contact: "" };

// Progression
export const MAX_LEVEL = 100;
export const xpNeed = (lvl: number) => 80 + lvl * 18;
export const BACKPACK: Record<number, { mags: number; util: number }> = { 1: { mags: 10, util: 0 }, 2: { mags: 14, util: 1 }, 3: { mags: 20, util: 2 } };
export const SCOPES = [2, 4, 6, 8];

export type ItemKind = "weapon" | CosKind | "backpack" | "scope";
export interface ShopItem { id: string; kind: ItemKind; n: L3; req: number; price: number; cur: Cur; vip: boolean; v: number }
export const ALL_ITEMS: ShopItem[] = [
  ...WEAPONS.map((w): ShopItem => ({ id: w.id, kind: "weapon", n: w.n, req: w.req, price: w.price, cur: w.cur, vip: w.vip, v: 0 })),
  ...COSMETICS.map((c): ShopItem => ({ id: c.id, kind: c.kind, n: c.n, req: c.req, price: c.price, cur: c.cur, vip: c.vip, v: c.v })),
  { id: "bp2", kind: "backpack", n: ["Level 2 Backpack", "کوله پشتی سطح ۲", "جانتای ئاست ٢"], req: 12, price: 1500, cur: "c", vip: false, v: 2 },
  { id: "bp3", kind: "backpack", n: ["Level 3 Backpack", "کوله پشتی سطح ۳", "جانتای ئاست ٣"], req: 30, price: 4000, cur: "c", vip: false, v: 3 },
  { id: "sc2", kind: "scope", n: ["2x Optic", "اپتیک ۲ برابر", "ئۆپتیکی ٢ هێندە"], req: 1, price: 0, cur: "c", vip: false, v: 2 },
  { id: "sc4", kind: "scope", n: ["4x Optic", "اپتیک ۴ برابر", "ئۆپتیکی ٤ هێندە"], req: 8, price: 700, cur: "c", vip: false, v: 4 },
  { id: "sc6", kind: "scope", n: ["6x Optic", "اپتیک ۶ برابر", "ئۆپتیکی ٦ هێندە"], req: 24, price: 2000, cur: "c", vip: false, v: 6 },
  { id: "sc8", kind: "scope", n: ["8x Optic", "اپتیک ۸ برابر", "ئۆپتیکی ٨ هێندە"], req: 40, price: 4500, cur: "c", vip: false, v: 8 },
];
export const ITEM_MAP: Record<string, ShopItem> = Object.fromEntries(ALL_ITEMS.map((i) => [i.id, i]));
export const isStarter = (i: ShopItem) => i.price === 0 && i.req <= 1;
export const isLevelReward = (i: ShopItem) => i.price === 0 && i.req > 1;

export type StatKey = "kills" | "wins" | "matches" | "headshots" | "melee" | "grenade" | "damage" | "score" | "streak";
export interface MissionDef { id: string; stat: StatKey; target: number; xp: number; coins: number; gems: number }
export const ACHIEVEMENTS: MissionDef[] = [
  { id: "a_k1", stat: "kills", target: 25, xp: 150, coins: 200, gems: 0 },
  { id: "a_k2", stat: "kills", target: 100, xp: 400, coins: 600, gems: 5 },
  { id: "a_k3", stat: "kills", target: 500, xp: 1500, coins: 2500, gems: 25 },
  { id: "a_w1", stat: "wins", target: 3, xp: 200, coins: 300, gems: 0 },
  { id: "a_w2", stat: "wins", target: 15, xp: 600, coins: 900, gems: 10 },
  { id: "a_w3", stat: "wins", target: 60, xp: 2000, coins: 3000, gems: 30 },
  { id: "a_m1", stat: "matches", target: 10, xp: 250, coins: 400, gems: 0 },
  { id: "a_m2", stat: "matches", target: 50, xp: 900, coins: 1500, gems: 10 },
  { id: "a_h1", stat: "headshots", target: 20, xp: 300, coins: 450, gems: 2 },
  { id: "a_h2", stat: "headshots", target: 150, xp: 1200, coins: 2000, gems: 15 },
  { id: "a_me", stat: "melee", target: 10, xp: 350, coins: 500, gems: 3 },
  { id: "a_gr", stat: "grenade", target: 15, xp: 350, coins: 500, gems: 3 },
  { id: "a_sc", stat: "score", target: 200, xp: 500, coins: 700, gems: 5 },
  { id: "a_st", stat: "streak", target: 5, xp: 300, coins: 400, gems: 3 },
];
export const DAILY_POOL: Omit<MissionDef, "id">[] = [
  { stat: "kills", target: 10, xp: 120, coins: 150, gems: 0 },
  { stat: "kills", target: 20, xp: 220, coins: 280, gems: 1 },
  { stat: "wins", target: 1, xp: 180, coins: 220, gems: 1 },
  { stat: "matches", target: 2, xp: 100, coins: 140, gems: 0 },
  { stat: "headshots", target: 5, xp: 150, coins: 200, gems: 1 },
  { stat: "score", target: 15, xp: 160, coins: 200, gems: 0 },
  { stat: "damage", target: 1500, xp: 140, coins: 180, gems: 0 },
  { stat: "melee", target: 1, xp: 130, coins: 160, gems: 0 },
];
