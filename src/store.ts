// The only file that knows where data lives. Today that is this browser;
// moving to a server means replacing load/save and the actions below.
import { useSyncExternalStore } from "react";
import { passCode, seed } from "./seed";
import type { Application, Category, Data, Game, Profile, Status } from "./types";

const KEY = "mediapass.v1";
function load(): Data {
  try { const raw = localStorage.getItem(KEY); if (raw) return JSON.parse(raw); } catch { /* fall through to a fresh copy */ }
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

export type GameState = "open" | "closed" | "soon" | "external" | "past";
export function gameState(g: Game): GameState {
  const t = Date.now();
  // A game stays current until the day after kick-off.
  if (new Date(g.kickoff).getTime() + 12 * 3600e3 < t) return "past";
  if (g.handledBy) return "external";
  if (new Date(g.deadline).getTime() < t) return "closed";
  return g.open ? "open" : "soon";
}
export const taken = (d: Data, gameId: string, c: Category) =>
  d.applications.filter((a) => a.gameId === gameId && a.category === c && a.status === "approved").length;
export const left = (d: Data, g: Game, c: Category) => g.capacity[c] - taken(d, g.id, c);
export const isLive = (a: Application) => a.status !== "withdrawn" && a.status !== "declined";

export type Draft = Profile & Pick<Application, "category" | "pressConference" | "mixedZone" | "plate" | "notes">;
export function submit(gameId: string, d: Draft): "ok" | "duplicate" | "closed" {
  const game = data.games.find((g) => g.id === gameId);
  if (!game || gameState(game) !== "open") return "closed";
  const email = d.email.trim().toLowerCase();
  if (data.applications.some((a) => a.gameId === gameId && a.email.toLowerCase() === email && isLive(a))) return "duplicate";
  const app: Application = { ...d, email, id: id(), gameId, status: "pending", submittedAt: now(), messages: [] };
  const { name, phone, outlet, mediaType, cardType, cardNumber } = d;
  save({ ...data, applications: [...data.applications, app], mine: [...data.mine, app.id],
    profile: { name, email, phone, outlet, mediaType, cardType, cardNumber } });
  return "ok";
}
/** Changes a request only from the states the action makes sense in; otherwise whoever acted first wins. */
const move = (appId: string, from: Status[], change: (a: Application) => Partial<Application>) =>
  patch(appId, (a) => (from.includes(a.status) ? change(a) : {}));
const UNDECIDED: Status[] = ["pending", "info"];

export const withdraw = (appId: string) =>
  move(appId, [...UNDECIDED, "approved"], () => ({ status: "withdrawn", passCode: undefined }));
export const reply = (appId: string, text: string) =>
  move(appId, ["info"], (a) => ({ status: "pending", messages: [...a.messages, { from: "applicant", text, at: now() }] }));

/** Approves in order until each area is full. Returns how many were approved. */
export function approve(ids: string[]): number {
  let done = 0;
  for (const appId of ids) {
    const a = data.applications.find((x) => x.id === appId);
    const g = a && data.games.find((x) => x.id === a.gameId);
    if (!a || !g || !UNDECIDED.includes(a.status) || left(data, g, a.category) <= 0) continue;
    patch(appId, () => ({ status: "approved", decidedAt: now(), passCode: passCode(), reason: undefined }));
    done++;
  }
  return done;
}
export const decline = (appId: string, reason: string) =>
  move(appId, UNDECIDED, () => ({ status: "declined", decidedAt: now(), reason }));
export const askInfo = (appId: string, text: string) =>
  move(appId, UNDECIDED, (a) => ({ status: "info", messages: [...a.messages, { from: "staff", text, at: now() }] }));
/** The same person asked again for this game after a decline. */
export const hasNewerRequest = (d: Data, a: Application) =>
  d.applications.some((x) => x.id !== a.id && x.gameId === a.gameId && x.email === a.email && isLive(x));
export function reopen(appId: string) {
  const a = data.applications.find((x) => x.id === appId);
  if (!a || hasNewerRequest(data, a)) return;
  move(appId, ["approved", "declined"], () => ({ status: "pending", decidedAt: undefined, reason: undefined, passCode: undefined }));
}
export const setNote = (appId: string, staffNote: string) => patch(appId, () => ({ staffNote }));
export function saveGame(g: Omit<Game, "id"> & { id?: string }) {
  const game = { ...g, id: g.id ?? id() };
  const exists = data.games.some((x) => x.id === game.id);
  save({ ...data, games: (exists ? data.games.map((x) => (x.id === game.id ? game : x)) : [...data.games, game])
    .sort((a, b) => a.kickoff.localeCompare(b.kickoff)) });
}
export const reset = () => save(seed());
