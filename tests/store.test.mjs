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

const saved = () => JSON.parse(memory.get("mediapass.v2"));
const profile = { name: " Teresa Alvim ", email: "Teresa@Example.com", phone: "1", outlet: "Gazeta", mediaType: "online", role: "writer", cardType: "ccpj", cardNumber: "77" };
const extras = { pressConference: false, mixedZone: false, plate: "", notes: "" };
const mine = () => saved().applications.filter((a) => a.memberId === saved().member?.id);
const request = (day = "d3") => { assert.equal(store.submit(day, extras), "ok"); return mine().at(-1).id; };
const find = (id) => saved().applications.find((a) => a.id === id);
const status = (id) => find(id).status;
const at = (iso) => mock.timers.setTime(new Date(iso).getTime());
beforeEach(() => { at("2026-12-28T10:00:00Z"); store.reset(); store.register(profile); });

test("only registered members can request a day", () => {
  store.reset();
  assert.equal(store.submit("d3", extras), "unregistered");
});
test("registering tidies the details and records when the terms were accepted", () => {
  const { member, draft } = saved();
  assert.deepEqual([member.name, member.email, member.termsAt, draft], ["Teresa Alvim", "teresa@example.com", "2026-12-28T10:00:00.000Z", null]);
});
test("one active request per day, and another after a decline", () => {
  const first = request();
  assert.equal(store.submit("d3", extras), "duplicate");
  assert.equal(store.submit("d5", extras), "ok");
  store.decline(first, "no");
  assert.equal(store.submit("d3", extras), "ok");
});
test("requests are refused after the deadline, before opening and when UEFA handles the day", () => {
  assert.equal(store.submit("d6", extras), "closed");
  assert.equal(store.submit("d4", extras), "closed");
  at("2027-01-14T18:00:01Z");
  assert.equal(store.submit("d3", extras), "closed");
});
test("the role decides the area", () => {
  assert.equal(find(request("d3")).category, "press");
  store.updateProfile({ ...profile, role: "photographer" });
  assert.equal(find(request("d5")).category, "photo");
});
test("profile changes reach undecided requests but not approved passes", () => {
  const approved = request("d3"), waiting = request("d5");
  store.approve([approved]);
  store.updateProfile({ ...profile, outlet: "Nova", role: "videographer" });
  assert.deepEqual([find(approved).outlet, find(approved).category], ["Gazeta", "press"]);
  assert.deepEqual([find(waiting).outlet, find(waiting).category], ["Nova", "broadcast"]);
});
test("deleting the registration withdraws active requests and frees the place", () => {
  const approved = request("d3"), declined = request("d5");
  store.approve([approved]);
  store.decline(declined, "no");
  store.deleteMember();
  assert.equal(saved().member, null);
  assert.deepEqual([status(approved), find(approved).passCode, status(declined)], ["withdrawn", undefined, "declined"]);
});
test("approval stops when the area is full", () => {
  const ids = saved().applications.filter((a) => a.dayId === "d2" && a.status === "pending").map((a) => a.id);
  assert.equal(store.approve(ids), ids.length - 1);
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
