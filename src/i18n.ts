export type Lang = "pt" | "en";
const KEY = "mediapass.lang";
let lang: Lang = "pt";
try { if (localStorage.getItem(KEY) === "en") lang = "en"; } catch { /* storage unavailable */ }

export const getLang = () => lang;
export function setLang(next: Lang) {
  lang = next;
  document.documentElement.lang = next === "pt" ? "pt-PT" : "en";
  try { localStorage.setItem(KEY, next); } catch { /* storage unavailable */ }
}
/** Portuguese and English side by side, so a missing translation can't slip through. */
export const L = (pt: string, en: string) => (lang === "pt" ? pt : en);

const TZ = "Europe/Lisbon";
const locale = () => (lang === "pt" ? "pt-PT" : "en-GB");
const fmt = (iso: string, o: Intl.DateTimeFormatOptions) =>
  new Intl.DateTimeFormat(locale(), { timeZone: TZ, ...o }).format(new Date(iso));

const clean = (s: string) => s.replace(/\./g, "").replace(/ de /g, " ");
export const day = (iso: string) => fmt(iso, { day: "numeric" });
export const month = (iso: string) => clean(fmt(iso, { month: "short" }));
export const weekday = (iso: string) => clean(fmt(iso, { weekday: "short" })).replace("-feira", "");
export const time = (iso: string) => fmt(iso, { hour: "2-digit", minute: "2-digit", hourCycle: "h23" });
export const shortDate = (iso: string) => `${day(iso)} ${month(iso)}`;
export const dateTime = (iso: string) => `${shortDate(iso)}, ${time(iso)}`;

/** A calendar date as an instant that falls on that date in Lisbon all year. */
export const noon = (date: string) => `${date}T12:00:00Z`;

/** Wall-clock date and time in Lisbon to ISO, whatever timezone the browser is in. */
export function lisbonToIso(date: string, clock: string) {
  const guess = new Date(`${date}T${clock}:00Z`);
  const { date: d, clock: c } = isoToLisbon(guess.toISOString());
  const drift = new Date(`${d}T${c}:00Z`).getTime() - guess.getTime();
  return new Date(guess.getTime() - drift).toISOString();
}
export function isoToLisbon(iso: string) {
  const p = Object.fromEntries(new Intl.DateTimeFormat("en-GB", {
    timeZone: TZ, year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit", hourCycle: "h23",
  }).formatToParts(new Date(iso)).map((x) => [x.type, x.value]));
  return { date: `${p.year}-${p.month}-${p.day}`, clock: `${p.hour}:${p.minute}` };
}
