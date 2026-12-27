// Drives the built page through the whole loop: request, question, reply, approval, pass, withdrawal.
import assert from "node:assert/strict";
import { mkdirSync, readFileSync } from "node:fs";
import { chromium } from "playwright-core";

const page_ = new URL("../dist/index.html", import.meta.url).href;
const shots = process.env.SHOTS;
if (shots) mkdirSync(shots, { recursive: true });
const browser = await chromium.launch({ executablePath: process.env.CHROME || undefined, channel: process.env.CHROME ? undefined : "chrome" });
const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 }, timezoneId: "America/New_York" });
const page = await ctx.newPage();
await page.clock.setFixedTime(new Date("2026-12-28T10:00:00Z"));
const problems = [];
page.on("pageerror", (e) => problems.push(e.message));
page.on("console", (m) => m.type() === "error" && problems.push(m.text()));
const shot = (n, fullPage = false) => shots && page.screenshot({ path: `${shots}/${n}.png`, fullPage });
const btn = (name) => page.getByRole("button", { name, exact: true });
const go = (hash) => page.evaluate((h) => { location.hash = h; }, hash);

await page.goto(page_);
await page.evaluate(() => document.fonts.ready);
await shot("home", true);
await page.getByText("não é um site oficial do Sporting CP").waitFor();
// Kick-off is shown in Lisbon time whatever the browser's timezone.
await page.getByText("20:30").first().waitFor();
assert.equal(await page.locator(".games").getByRole("link", { name: /^Pedir passe/ }).count(), 3);

await go("#/apply/g2");
await btn("Enviar pedido").click();
assert.equal(await page.locator(".error").count(), 6, "empty form lists every missing field");
await page.getByLabel("Nome completo").fill("Teresa Alvim");
await page.getByLabel("Órgão de comunicação").fill("Gazeta do Campo");
await page.getByLabel("Email").fill("teresa@example.com");
await page.getByLabel("Telemóvel").fill("+351 910 000 999");
await page.getByLabel("Número do cartão").fill("7788");
await page.getByLabel(/Os dados estão certos/).check();
await shot("apply", true);
await btn("Enviar pedido").click();
await page.getByText("Em análise").waitFor();

await go("#/apply/g2");
assert.equal(await page.getByLabel("Nome completo").inputValue(), "Teresa Alvim", "details are remembered");
await page.getByLabel(/Os dados estão certos/).check();
await btn("Enviar pedido").click();
await page.getByText("Já existe um pedido com este email").waitFor();

await go("#/staff/game/g2");
await page.getByRole("button", { name: /Teresa Alvim/ }).click();
await btn("Pedir informação").click();
await page.getByLabel("O que falta saber").fill("A que horas chega?");
await btn("Enviar pergunta").click();
await go("#/passes");
await page.getByText("A que horas chega?").waitFor();
await page.getByLabel("A sua resposta").fill("Às 18:00");
await btn("Responder").click();
await go("#/staff/game/g2");
await page.getByRole("button", { name: /Teresa Alvim/ }).click();
await page.getByText("Às 18:00").waitFor();
await btn("Aprovar").click();
await page.getByText(/^Aprovado, /).waitFor();
await go("#/passes");
await page.getByText(/^SCP-\w{6}$/).waitFor();
await shot("pass", true);
await page.locator(".pass").getByText("não dá acesso ao estádio").waitFor();
await btn("Retirar pedido").click();
await btn("Retirar").click();
assert.equal(await page.locator(".pass").count(), 0);

// Bulk approval stops at the number of places.
await go("#/staff/game/g1");
await shot("requests");
await page.getByRole("button", { name: /Leonor Pimentão/ }).click();
await shot("detail");
await btn("Fechar").click();
await page.getByLabel("Selecionar todos por decidir").check();
await btn("Aprovar 12").click();
await page.getByText("11 aprovados, 1 sem lugar na área pedida").waitFor();
const g1 = await page.evaluate(() => JSON.parse(localStorage["mediapass.v1"]));
for (const c of ["press", "photo", "broadcast"]) {
  const n = g1.applications.filter((a) => a.gameId === "g1" && a.category === c && a.status === "approved").length;
  assert.ok(n <= g1.games[0].capacity[c], `${c} stays within its places`);
}
await shot("bulk");

await go("#/staff/games");
await btn("Adicionar jogo").click();
await page.getByLabel("Adversário").fill("Sporting de Braga");
await page.getByLabel("Data", { exact: true }).fill("2027-07-06");
await page.getByLabel("Hora", { exact: false }).first().fill("19:00");
await page.getByLabel("Pedidos até").fill("2027-07-04");
await shot("game-form");
await btn("Guardar").click();
await page.getByText("6 jul, 19:00").waitFor();
const summer = await page.evaluate(() => JSON.parse(localStorage["mediapass.v1"]).games.at(-1).kickoff);
assert.equal(summer, "2027-07-06T18:00:00.000Z", "Lisbon summer time");
const [dl] = await Promise.all([page.waitForEvent("download"), go("#/staff/game/g1").then(() => btn("Exportar aprovados").click())]);
assert.match(dl.suggestedFilename(), /^sporting-santa-clara-2027-01-02\.csv$/);

const csv = readFileSync(await dl.path(), "utf8");
assert.match(csv, /"\+351 910 000 100"/, "phone numbers are exported as written");

// Text that Excel would run as a formula is neutralised.
await page.evaluate(() => {
  const d = JSON.parse(localStorage["mediapass.v1"]);
  d.applications[0].outlet = "=1+1";
  localStorage["mediapass.v1"] = JSON.stringify(d);
});
await page.reload();
const [risky] = await Promise.all([page.waitForEvent("download"), btn("Exportar aprovados").click()]);
assert.match(readFileSync(await risky.path(), "utf8"), /"'=1\+1"/);

// On claude.ai files are saved through the host, and a refusal is shown.
await page.evaluate(() => { window.claude = { use: async () => ({ save: async (f) => { window.saved = f.filename; } }) }; });
await btn("Exportar aprovados").click();
await page.waitForFunction(() => window.saved === "sporting-santa-clara-2027-01-02.csv");
await page.evaluate(() => { window.claude = { use: async () => null }; });
await btn("Exportar aprovados").click();
await page.getByText("O ficheiro não foi guardado").waitFor();

// Places can't drop below the approved number, and the deadline must come before kick-off.
await go("#/staff/games");
await page.getByRole("button", { name: /Santa Clara/ }).click();
await page.getByLabel("Tribuna de imprensa").fill("9");
await btn("Guardar").click();
await page.getByText("Tribuna de imprensa: já há 10 aprovados").waitFor();
await page.getByLabel("Tribuna de imprensa").fill("10");
await page.getByLabel("Pedidos até").fill("2027-01-03");
await btn("Guardar").click();
await page.getByText("O prazo tem de ser antes do jogo").waitFor();
await btn("Fechar").click();

// A game with active requests can't be handed to another body.
await go("#/staff/games");
await page.getByRole("button", { name: /Santa Clara/ }).click();
await page.getByLabel("Acreditação tratada por").fill("UEFA");
await btn("Guardar").click();
await page.getByText("Este jogo já tem pedidos ativos").waitFor();
await btn("Fechar").click();

// Staff approve while the applicant is still typing a reply: the approval stands.
await go("#/apply/g4");
await page.getByLabel(/Os dados estão certos/).check();
await btn("Enviar pedido").click();
const staffTab = await ctx.newPage();
await staffTab.clock.setFixedTime(new Date("2026-12-28T10:00:00Z"));
await staffTab.goto(page_ + "#/staff/game/g4");
await staffTab.getByRole("button", { name: /Teresa Alvim/ }).click();
await staffTab.getByRole("button", { name: "Pedir informação" }).click();
await staffTab.getByLabel("O que falta saber").fill("Leva tripé?");
await staffTab.getByRole("button", { name: "Enviar pergunta" }).click();
await page.getByText("Leva tripé?").waitFor();
await page.getByLabel("A sua resposta").fill("Sim");
await staffTab.getByRole("button", { name: "Aprovar", exact: true }).click();
await page.getByText(/^SCP-\w{6}$/).waitFor();
assert.equal(await btn("Responder").count(), 0, "the reply form goes away once decided");
await staffTab.close();

await page.setViewportSize({ width: 390, height: 844 });
for (const [n, h] of [["m-home", "#/"], ["m-apply", "#/apply/g4"], ["m-staff", "#/staff/game/g1"], ["m-games", "#/staff/games"]]) {
  await go(h); await page.waitForTimeout(50); await shot(n, true);
  assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), `${n} fits the screen`);
}
await page.setViewportSize({ width: 1440, height: 900 });
await go("#/");
await btn("English").click();
await page.getByRole("heading", { name: "Next home games" }).waitFor();
await shot("home-en");

// A first visit long after the sample fixtures still finds games to request.
const later = await browser.newContext();
const latePage = await later.newPage();
await latePage.clock.setFixedTime(new Date("2027-09-15T10:00:00Z"));
await latePage.goto(page_);
assert.equal(await latePage.locator(".games").getByRole("link", { name: /^Pedir passe/ }).count(), 3);
assert.equal(await latePage.getByText("Liga Portugal, sábado, 20:30").count(), 2, "same weekday and Lisbon time in summer");
assert.deepEqual(problems, []);
await browser.close();
console.log("flow passed");
