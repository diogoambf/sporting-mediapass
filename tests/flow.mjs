// Drives the built page the way people use it: register, request a day, get approved, edit the profile.
import assert from "node:assert/strict";
import { mkdirSync, readFileSync } from "node:fs";
import { chromium } from "playwright-core";

const page_ = new URL("../dist/index.html", import.meta.url).href;
const shots = process.env.SHOTS;
if (shots) mkdirSync(shots, { recursive: true });
const browser = await chromium.launch({ executablePath: process.env.CHROME || undefined, channel: process.env.CHROME ? undefined : "chrome" });
const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 }, timezoneId: "America/New_York" });
ctx.setDefaultTimeout(5000);
const page = await ctx.newPage();
await page.clock.setFixedTime(new Date("2026-12-28T10:00:00Z"));
const problems = [];
page.on("pageerror", (e) => problems.push(e.message));
page.on("console", (m) => m.type() === "error" && problems.push(m.text()));
const shot = (n, fullPage = false) => shots && page.screenshot({ path: `${shots}/${n}.png`, fullPage });
const btn = (name, p = page) => p.getByRole("button", { name, exact: true });
const go = (hash) => page.evaluate((h) => { location.hash = h; }, hash);
const stored = () => page.evaluate(() => JSON.parse(localStorage["mediapass.v2"]));
const PNG = Buffer.from("iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNkYPj/HwADBwIAMCbHYQAAAABJRU5ErkJggg==", "base64");

await page.goto(page_);
await page.evaluate(() => document.fonts.ready);
await shot("home", true);
await page.getByText("não é um site oficial do Sporting CP").waitFor();
assert.equal(await page.locator(".games").getByRole("link", { name: /^Pedir dia/ }).count(), 4);
await page.getByText("Acreditação através da UEFA").waitFor();

// Asking for a day without an account leads through the four steps and back to that day.
await go("#/apply/d1");
await page.getByText("Passo 1 de 4").waitFor();
await btn("Continuar").click();
assert.equal(await page.locator(".error").count(), 4, "step 1 lists every missing field");
await page.getByLabel("Nome completo").fill("Teresa Alvim");
await page.getByLabel("Órgão de comunicação").fill("Gazeta do Campo");
await page.getByLabel("Email").fill("teresa@example.com");
await page.getByLabel("Telemóvel").fill("+351 910 000 999");
await shot("step1");
await btn("Continuar").click();
await page.getByText("Passo 2 de 4").waitFor();
await page.getByRole("radio", { name: /Fotografia/ }).check();
await shot("step2");
await btn("Continuar").click();
await page.getByText("Passo 3 de 4").waitFor();
await btn("Continuar").click();
await page.getByText("Aceite os termos para continuar").waitFor();
await page.getByLabel("Li e aceito os termos e condições").check();
await shot("step3");
await btn("Continuar").click();
await page.getByText("Passo 4 de 4").waitFor();
const photo = page.locator('input[accept="image/*"]');
await photo.setInputFiles({ name: "notes.txt", mimeType: "text/plain", buffer: Buffer.from("no") });
await page.getByText("Não foi possível abrir esta imagem").waitFor();
await photo.setInputFiles({ name: "me.png", mimeType: "image/png", buffer: PNG });
await page.locator(".upload img.portrait").waitFor();
await page.locator('input[accept*=".pdf"]').setInputFiles({ name: "carteira.pdf", mimeType: "application/pdf", buffer: Buffer.from("secret") });
// A registration left half way is still there after a reload.
await page.waitForFunction(() => JSON.parse(localStorage["mediapass.v2"]).draft?.values.document === "carteira.pdf");
await page.reload();
await page.getByText("Passo 4 de 4").waitFor();
await page.locator(".upload img.portrait").waitFor();
await btn("Concluir registo").click();
await page.getByText("Preencha este campo").waitFor();
await page.getByLabel("Número do cartão").fill("7788");
await shot("step4", true);
await btn("Concluir registo").click();

// One request covers both games of the day.
await page.getByRole("heading", { name: "segunda, 28 dez" }).waitFor();
assert.equal(await page.locator(".fixtures li").count(), 2);
await shot("apply", true);
await btn("Enviar pedido").click();
await page.getByRole("heading", { name: "A minha área" }).waitFor();
await page.locator(".mine").getByText("Pendente").waitFor();
const d = await stored();
assert.match(d.member.photo, /^data:image\/jpeg/);
assert.equal(d.member.document, "carteira.pdf");
assert.ok(!JSON.stringify(d).includes("secret") && !JSON.stringify(d).includes(Buffer.from("secret").toString("base64")), "the document itself is not kept");
await go("#/apply/d1");
await btn("Enviar pedido").click();
await page.getByText("Já tem um pedido para este dia").waitFor();

// Staff ask, the applicant answers, and staff approve while another reply is being written.
const staff = await ctx.newPage();
staff.on("pageerror", (e) => problems.push(e.message));
await staff.clock.setFixedTime(new Date("2026-12-28T10:00:00Z"));
await staff.goto(page_ + "#/staff/day/d1");
await staff.getByRole("button", { name: /Teresa Alvim/ }).click();
await staff.getByText("carteira.pdf").waitFor();
await btn("Pedir informação", staff).click();
await staff.getByLabel("O que falta saber").fill("Leva tripé?");
await btn("Enviar pergunta", staff).click();
await go("#/me");
await page.getByText("Leva tripé?").waitFor();
await page.getByLabel("A sua resposta").fill("Sim");
await btn("Responder").click();
await staff.locator(".messages li").filter({ hasText: "Sim" }).waitFor();
// A new role moves the undecided request to its area.
await go("#/profile");
await page.getByRole("radio", { name: /Vídeo/ }).check();
await btn("Guardar alterações").click();
await page.getByText("Alterações guardadas").waitFor();
await shot("profile", true);
await staff.locator(".facts").getByText("TV e rádio").waitFor();
await btn("Aprovar", staff).click();
await go("#/me");
await page.getByText(/^SCP-\w{6}$/).waitFor();
await page.locator(".pass").getByText("não dá acesso aos recintos").waitFor();
assert.equal(await page.locator(".pass-games li").count(), 2);
await shot("me", true);
await page.getByRole("button", { name: /^Recusados/ }).click();
await page.getByText("Nenhum pedido neste estado").waitFor();
await page.getByRole("button", { name: /^Aprovados/ }).click();
await btn("Retirar pedido").click();
await btn("Retirar").click();
await page.getByText("Nenhum pedido neste estado").waitFor();
await staff.close();

// A game handed to UEFA leaves the passes for that day, and a removed game leaves the day.
await go("#/apply/d3");
await btn("Enviar pedido").click();
await go("#/staff/day/d3");
await page.getByRole("button", { name: /Teresa Alvim/ }).click();
await btn("Aprovar").click();
const editDay = async (change) => {
  await go("#/staff/days");
  await page.getByRole("button", { name: /sábado, 16 jan/ }).click();
  await change();
  await btn("Guardar").click();
  await page.locator(".panel").waitFor({ state: "detached" });
};
await editDay(() => page.getByLabel("Acreditação tratada por").nth(1).fill("UEFA"));
await go("#/me");
assert.deepEqual(await page.locator(".pass-games li").allTextContents(), ["17:00Hóquei em patins, Óquei de Barcelos"]);
await editDay(() => btn("Remover jogo 2").click());
assert.deepEqual((await stored()).days.find((x) => x.id === "d3").games.map((g) => g.sport), ["Hóquei em patins"]);

// Bulk approval stops at the number of places.
await go("#/staff/day/d2");
await page.getByRole("button", { name: /Leonor Pimentão/ }).click();
await shot("staff");
await btn("Fechar").click();
await page.getByLabel("Selecionar todos por decidir").check();
await btn("Aprovar 12").click();
await page.getByText("11 aprovados, 1 sem lugar na área pedida").waitFor();
const [dl] = await Promise.all([page.waitForEvent("download"), btn("Exportar aprovados").click()]);
assert.equal(dl.suggestedFilename(), "sporting-2027-01-02.csv");
assert.match(readFileSync(await dl.path(), "utf8"), /"\+351 910 000 100"/, "phone numbers are exported as written");

// Text that Excel would run as a formula is neutralised.
await page.evaluate(() => {
  const s = JSON.parse(localStorage["mediapass.v2"]);
  s.applications.find((a) => a.id === "a1").outlet = "=1+1";
  localStorage["mediapass.v2"] = JSON.stringify(s);
});
await page.reload();
const [risky] = await Promise.all([page.waitForEvent("download"), btn("Exportar aprovados").click()]);
assert.match(readFileSync(await risky.path(), "utf8"), /"'=1\+1"/);

// On claude.ai files are saved through the host, and a refusal is shown.
await page.evaluate(() => { window.claude = { use: async () => ({ save: async (f) => { window.saved = f.filename; } }) }; });
await btn("Exportar aprovados").click();
await page.waitForFunction(() => window.saved === "sporting-2027-01-02.csv");
await page.evaluate(() => { window.claude = { use: async () => null }; });
await btn("Exportar aprovados").click();
await page.getByText("O ficheiro não foi guardado").waitFor();

// Rules when staff edit a day.
await go("#/staff/days");
await page.getByRole("button", { name: /sábado, 2 jan/ }).click();
await shot("days");
const refused = async (message) => { await btn("Guardar").click(); await page.getByText(message).waitFor(); };
await page.getByLabel("Tribuna de imprensa").fill("9");
await refused("Tribuna de imprensa: já há 10 aprovados");
await page.getByLabel("Tribuna de imprensa").fill("10");
await page.getByLabel("Pedidos até").fill("2027-01-02");
await refused("O prazo tem de ser antes do primeiro jogo");
await page.getByLabel("Pedidos até").fill("2026-12-31");
await page.getByLabel("Data", { exact: true }).fill("2027-01-16");
await refused("Esse dia já existe");
await page.getByLabel("Data", { exact: true }).fill("2027-01-02");
for (const i of [0, 1]) await page.getByLabel("Acreditação tratada por").nth(i).fill("UEFA");
await refused("Este dia já tem pedidos ativos");
await btn("Fechar").click();

// A new day with two games, kept in order of time, in Lisbon summer time.
await btn("Adicionar dia").click();
await page.getByLabel("Data", { exact: true }).fill("2027-07-06");
await page.getByLabel("Pedidos até").fill("2027-07-04");
await btn("Adicionar jogo").click();
for (const [i, sport, time] of [[0, "Futsal", "21:00"], [1, "Andebol", "18:30"]]) {
  await page.getByLabel("Modalidade").nth(i).fill(sport);
  await page.getByLabel("Adversário").nth(i).fill("Benfica");
  await page.getByLabel("Hora", { exact: false }).nth(i + 1).fill(time);
}
await btn("Guardar").click();
await page.getByText("terça, 6 jul").waitFor();
const summer = (await stored()).days.at(-1);
assert.deepEqual(summer.games.map((g) => g.sport), ["Andebol", "Futsal"]);
assert.equal(summer.deadline, "2027-07-04T17:00:00.000Z");

await page.setViewportSize({ width: 390, height: 844 });
for (const [n, h] of [["m-home", "#/"], ["m-me", "#/me"], ["m-profile", "#/profile"], ["m-apply", "#/apply/d5"], ["m-staff", "#/staff/day/d2"], ["m-days", "#/staff/days"]]) {
  await go(h); await page.waitForTimeout(50); await shot(n, true);
  assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), `${n} fits the screen`);
}
await go("#/profile");
await btn("Apagar o meu registo").click();
await btn("Apagar").click();
await page.getByRole("link", { name: "Registar-me" }).waitFor();
await go("#/register");
await page.getByText("Passo 1 de 4").waitFor();
await shot("m-register", true);
await page.setViewportSize({ width: 1440, height: 900 });
await go("#/");
await btn("English").click();
await page.getByRole("heading", { name: "Next match days" }).waitFor();

// A first visit long after the sample days still finds some to request.
const later = await browser.newContext();
const latePage = await later.newPage();
await latePage.clock.setFixedTime(new Date("2027-09-15T10:00:00Z"));
await latePage.goto(page_);
assert.equal(await latePage.locator(".games").getByRole("link", { name: /^Pedir dia/ }).count(), 4);
await latePage.getByText("Futsal, 18:00, Pavilhão João Rocha").waitFor();
assert.deepEqual(problems, []);
await browser.close();
console.log("flow passed");
