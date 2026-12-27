// The rules in src/store.ts, tested directly: who can move a request from which state.
import assert from "node:assert/strict";
import { after, beforeEach, mock, test } from "node:test";
import { createServer } from "vite";

const memory = new Map();
globalThis.localStorage = { getItem: (k) => memory.get(k) ?? null, setItem: (k, v) => memory.set(k, v) };
globalThis.window = { addEventListener() {} };
mock.timers.enable({ apis: ["Date"], now: new Date("2026-12-28T10:00:00Z") });

const vite = await createServer({ server: { middlewareMode: true, ws: false, watch: null }, appType: "custom", logLevel: "error", optimizeDeps: { noDiscovery: true } });
after(() => vite.close());
const store = await vite.ssrLoadModule("/src/store.ts");

const all = () => JSON.parse(memory.get("mediapass.v1")).applications;
const draft = { name: "Teresa Alvim", email: "teresa@example.com", phone: "1", outlet: "Gazeta", mediaType: "online", cardType: "ccpj", cardNumber: "1", category: "press", pressConference: false, mixedZone: false, plate: "", notes: "" };
const request = () => { assert.equal(store.submit("g2", draft), "ok"); return all().at(-1).id; };
const status = (id) => all().find((a) => a.id === id).status;
beforeEach(() => { mock.timers.setTime(new Date("2026-12-28T10:00:00Z").getTime()); store.reset(); });

test("requests are refused after the deadline", () => {
  mock.timers.setTime(new Date("2027-01-14T18:00:01Z").getTime());
  assert.equal(store.submit("g2", draft), "closed");
});
test("a late reply leaves an approval in place", () => {
  const id = request();
  store.askInfo(id, "?");
  store.approve([id]);
  store.reply(id, "late");
  assert.equal(status(id), "approved");
});
test("staff can't act on a request the applicant has withdrawn", () => {
  const id = request();
  store.withdraw(id);
  store.askInfo(id, "?");
  assert.equal(status(id), "withdrawn");
  store.decline(id, "no");
  assert.equal(status(id), "withdrawn");
});
test("withdrawing doesn't hide a decline", () => {
  const id = request();
  store.decline(id, "no");
  store.withdraw(id);
  assert.equal(status(id), "declined");
});
test("a declined request can't be reopened next to a newer one", () => {
  const first = request();
  store.decline(first, "no");
  const second = request();
  store.reopen(first);
  assert.equal(status(first), "declined");
  store.withdraw(second);
  store.reopen(first);
  assert.equal(status(first), "pending");
});
