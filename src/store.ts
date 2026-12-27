// The only file that knows where data lives. Today that is this browser;
// moving to a server means replacing load/save and the actions below.
import { useSyncExternalStore } from "react";
import { lisbonToIso } from "./i18n";
import { areaFor } from "./labels";
import { passCode, seed } from "./seed";
import type { Application, Category, Data, MatchDay, Member, Profile, Status } from "./types";

// v2: registered members and requests by day. v1 demo data has no equivalent.
const KEY = "mediapass.v2";
function load(): Data {
  try {
    localStorage.removeItem("mediapass.v1");
    const raw = localStorage.getItem(KEY);
    if (raw) return JSON.parse(raw);
  } catch { /* fall through to a fresh copy */ }
  return seed();
}
let data = load();
const listeners = new Set<() => void>();
const emit = () => listeners.forEach((f) => f());
function save(next: Data) {
  data = next;
  try { localStorage.setItem(KEY, JSON.stringify(data)); } catch { /* keeps working until the tab closes */ }
  emit();
}
save(data);
// Keeps an applicant tab and a staff tab in step.
window.addEventListener("storage", (e) => { if (e.key === KEY) { data = load(); emit(); } });

export const useData = () => useSyncExternalStore((f) => (listeners.add(f), () => { listeners.delete(f); }), () => data);
const now = () => new Date().toISOString();
const id = () => crypto.getRandomValues(new Uint32Array(2)).join("");
const patch = (appId: string, change: (a: Application) => Partial<Application>) =>
  save({ ...data, applications: data.applications.map((a) => (a.id === appId ? { ...a, ...change(a) } : a)) });

export type DayState = "open" | "closed" | "soon" | "external" | "past";
export const endOf = (date: string) => lisbonToIso(date, "23:59");
export function dayState(d: MatchDay): DayState {
  const t = now();
  if (endOf(d.date) < t) return "past";
  if (d.games.every((g) => g.handledBy)) return "external";
  if (d.deadline < t) return "closed";
  return d.open ? "open" : "soon";
}
export const taken = (d: Data, dayId: string, c: Category) =>
  d.applications.filter((a) => a.dayId === dayId && a.category === c && a.status === "approved").length;
export const left = (d: Data, day: MatchDay, c: Category) => day.capacity[c] - taken(d, day.id, c);
export const isLive = (a: Application) => a.status !== "withdrawn" && a.status !== "declined";
export const myRequests = (d: Data) => (d.member ? d.applications.filter((a) => a.memberId === d.member!.id) : []);
const UNDECIDED: Status[] = ["pending", "info"];

// Registration and profile

export const saveDraft = (draft: Data["draft"]) => save({ ...data, draft });
const tidy = (p: Profile): Profile => ({
  ...p, name: p.name.trim(), email: p.email.trim().toLowerCase(), phone: p.phone.trim(), outlet: p.outlet.trim(),
  cardNumber: p.cardType === "letter" ? "" : p.cardNumber.trim(),
});
export function register(profile: Profile) {
  save({ ...data, member: { ...tidy(profile), id: id(), termsAt: now() }, draft: null });
}
/** Undecided requests follow the profile. Passes already approved, and past decisions, stay as staff saw them. */
export function updateProfile(profile: Profile) {
  const member = data.member;
  if (!member) return;
  const next = tidy(profile);
  save({
    ...data, member: { ...member, ...next },
    applications: data.applications.map((a) =>
      a.memberId === member.id && UNDECIDED.includes(a.status) ? { ...a, ...next, category: areaFor(next.role) } : a),
  });
}
export function deleteMember() {
  const member = data.member;
  if (!member) return;
  save({
    ...data, member: null, draft: null,
    applications: data.applications.map((a) => (a.memberId === member.id && isLive(a) ? { ...a, status: "withdrawn", passCode: undefined } : a)),
  });
}

// Requests

export type Extras = Pick<Application, "pressConference" | "mixedZone" | "plate" | "notes">;
export function submit(dayId: string, extras: Extras): "ok" | "duplicate" | "closed" | "unregistered" {
  const day = data.days.find((d) => d.id === dayId);
  if (!data.member) return "unregistered";
  if (!day || dayState(day) !== "open") return "closed";
  if (myRequests(data).some((a) => a.dayId === dayId && isLive(a))) return "duplicate";
  const { id: memberId, termsAt: _, ...profile }: Member = data.member;
  save({ ...data, applications: [...data.applications, {
    ...profile, ...extras, id: id(), memberId, dayId, category: areaFor(profile.role), status: "pending", submittedAt: now(), messages: [],
  }] });
  return "ok";
}
/** Changes a request only from the states the action makes sense in; otherwise whoever acted first wins. */
const move = (appId: string, from: Status[], change: (a: Application) => Partial<Application>) =>
  patch(appId, (a) => (from.includes(a.status) ? change(a) : {}));

export const withdraw = (appId: string) =>
  move(appId, [...UNDECIDED, "approved"], () => ({ status: "withdrawn", passCode: undefined }));
export const reply = (appId: string, text: string) =>
  move(appId, ["info"], (a) => ({ status: "pending", messages: [...a.messages, { from: "applicant", text, at: now() }] }));

/** Approves in order until each area is full. Returns how many were approved. */
export function approve(ids: string[]): number {
  let done = 0;
  for (const appId of ids) {
    const a = data.applications.find((x) => x.id === appId);
    const day = a && data.days.find((x) => x.id === a.dayId);
    if (!a || !day || !UNDECIDED.includes(a.status) || left(data, day, a.category) <= 0) continue;
    patch(appId, () => ({ status: "approved", decidedAt: now(), passCode: passCode(), reason: undefined }));
    done++;
  }
  return done;
}
export const decline = (appId: string, reason: string) =>
  move(appId, UNDECIDED, () => ({ status: "declined", decidedAt: now(), reason }));
export const askInfo = (appId: string, text: string) =>
  move(appId, UNDECIDED, (a) => ({ status: "info", messages: [...a.messages, { from: "staff", text, at: now() }] }));
/** The same person asked again for this day after a decline. */
export const hasNewerRequest = (d: Data, a: Application) =>
  d.applications.some((x) => x.id !== a.id && x.dayId === a.dayId && x.memberId === a.memberId && isLive(x));
export function reopen(appId: string) {
  const a = data.applications.find((x) => x.id === appId);
  if (!a || hasNewerRequest(data, a)) return;
  move(appId, ["approved", "declined"], () => ({ status: "pending", decidedAt: undefined, reason: undefined, passCode: undefined }));
}
export const setNote = (appId: string, staffNote: string) => patch(appId, () => ({ staffNote }));

export function saveDay(d: Omit<MatchDay, "id"> & { id?: string }) {
  const day = { ...d, id: d.id ?? id(), games: [...d.games].sort((a, b) => (a.time || "99").localeCompare(b.time || "99")) };
  const exists = data.days.some((x) => x.id === day.id);
  save({ ...data, days: (exists ? data.days.map((x) => (x.id === day.id ? day : x)) : [...data.days, day])
    .sort((a, b) => a.date.localeCompare(b.date)) });
}
export const reset = () => save(seed());
