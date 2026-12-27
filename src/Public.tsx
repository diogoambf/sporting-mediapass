import { ArrowLeft, ArrowRight } from "lucide-react";
import { useRef, useState, type FormEvent } from "react";
import { L, dateTime, day, month, shortDate, time, weekday } from "./i18n";
import { CARDS, CATEGORIES, MEDIA, card, category, categoryHint, media, myStatus } from "./labels";
import { Pass } from "./Pass";
import { gameState, isLive, reply, submit, useData, withdraw, type Draft } from "./store";
import type { Application, CardType, Data, Game, MediaType } from "./types";
import { Brand, Field, LangSwitch, StatusText } from "./ui";

const myApps = (d: Data) => d.applications.filter((a) => d.mine.includes(a.id));
const when = (g: Game) => `${weekday(g.kickoff)}, ${shortDate(g.kickoff)}, ${g.timeTbc ? L("hora por definir", "time to be set") : time(g.kickoff)}`;

export function Public({ path, redraw }: { path: string[]; redraw: () => void }) {
  const data = useData();
  const page = path[0];
  const game = page === "apply" ? data.games.find((g) => g.id === path[1]) : undefined;
  const home = page !== "passes" && !game;
  return (
    <div className={`public${home ? " at-home" : ""}`}>
      <header className="top">
        <Brand href="#/" />
        <nav>
          <a className="link" href="#/" aria-current={home ? "page" : undefined}>{L("Jogos", "Games")}</a>
          <a className="link" href="#/passes" aria-current={page === "passes" ? "page" : undefined}>{L("Os meus pedidos", "My requests")}</a>
          <LangSwitch onChange={redraw} />
        </nav>
        <a className="btn small ghost" href="#/staff">{L("Área do staff", "Staff area")}</a>
      </header>
      {game ? <Apply key={game.id} game={game} /> : page === "passes" ? <Passes /> : <Home />}
      <footer className="foot">
        <p>{L("Versão de demonstração. Os pedidos ficam só neste navegador e as pessoas são inventadas.", "Demo version. Requests stay in this browser only and the people are invented.")}</p>
      </footer>
    </div>
  );
}

function Home() {
  const data = useData();
  const games = data.games.filter((g) => gameState(g) !== "past");
  const next = games.find((g) => gameState(g) === "open" && !myApps(data).some((a) => a.gameId === g.id && isLive(a)));
  const shown = next ?? games[0];
  return (
    <main>
      <section className="hero">
        <div className="hero-text">
          <h1>{L("A sua acreditação para cada jogo em Alvalade", "Your media pass for every game at Alvalade")}</h1>
          <p>{L("Preencha os seus dados uma vez. No jogo seguinte só confirma e envia", "Fill in your details once. For the next game you just confirm and send")}</p>
          <div className="actions">
            {next
              ? <a className="btn light" href={`#/apply/${next.id}`}>{L("Pedir passe para", "Request a pass for")} Sporting – {next.opponent}</a>
              : <a className="btn light" href="#/passes">{L("Ver os meus pedidos", "See my requests")}</a>}
          </div>
        </div>
        {shown && (
          <div className="hang" aria-hidden="true">
            <div className="strap" /><div className="clip" />
            <Pass game={shown} app={{ name: "Marta Quintela", outlet: "Jornal do Lumiar", category: "press", pressConference: true, mixedZone: true, passCode: "SCP-7K4M9Q" }} />
          </div>
        )}
      </section>
      <section className="games" aria-labelledby="games-title">
        <h2 id="games-title">{L("Próximos jogos em casa", "Next home games")}</h2>
        <ul>{games.map((g) => <GameRow key={g.id} g={g} app={myApps(data).findLast((a) => a.gameId === g.id && a.status !== "withdrawn")} />)}</ul>
        {!games.length && <p className="muted">{L("Ainda não há jogos marcados", "No games scheduled yet")}</p>}
      </section>
      <section className="rules">
        <h2>{L("Antes de pedir", "Before you request")}</h2>
        <dl>
          <div><dt>{L("Um pedido por pessoa", "One request per person")}</dt><dd>{L("Cada jornalista, fotógrafo ou técnico faz o seu, jogo a jogo.", "Each journalist, photographer or technician sends their own, game by game.")}</dd></div>
          <div><dt>{L("Carteira ou carta", "Press card or letter")}</dt><dd>{L("Tenha à mão o número da carteira profissional ou do cartão AIPS. Sem cartão, o staff pede-lhe uma carta do órgão.", "Have your press card or AIPS number ready. Without a card, staff will ask for a letter from your outlet.")}</dd></div>
          <div><dt>{L("Passe no telemóvel", "Pass on your phone")}</dt><dd>{L("Quando o pedido é aprovado, o passe aparece em Os meus pedidos.", "Once approved, the pass appears under My requests.")}</dd></div>
        </dl>
      </section>
    </main>
  );
}

function GameRow({ g, app }: { g: Game; app?: Application }) {
  const s = gameState(g);
  return (
    <li className="game">
      <div className="date"><strong>{day(g.kickoff)}</strong><span>{month(g.kickoff)}</span></div>
      <div className="fixture"><strong>Sporting – {g.opponent}</strong><span>{g.competition}, {weekday(g.kickoff)}, {g.timeTbc ? L("hora por definir", "time to be set") : time(g.kickoff)}</span></div>
      <div className="until">
        {app ? <StatusText s={app.status}>{myStatus(app.status)}</StatusText>
          : s === "open" ? <>{L("Pedidos até", "Requests until")} {dateTime(g.deadline)}</>
          : s === "external" ? <>{L("Acreditação através da", "Accreditation through")} {g.handledBy}</>
          : s === "closed" ? L("Pedidos encerrados", "Requests closed") : L("Pedidos ainda por abrir", "Requests not open yet")}
      </div>
      <div className="go">
        {app ? <a className="btn small" href="#/passes">{app.status === "approved" ? L("Ver passe", "View pass") : L("Ver pedido", "View request")}</a>
          : s === "open" && <a className="btn small green" href={`#/apply/${g.id}`} aria-label={`${L("Pedir passe", "Request pass")}, Sporting – ${g.opponent}`}>{L("Pedir passe", "Request pass")}</a>}
      </div>
    </li>
  );
}

type Errors = Partial<Record<keyof Draft | "consent" | "form", string>>;
function Apply({ game }: { game: Game }) {
  const { profile } = useData();
  const form = useRef<HTMLFormElement>(null);
  const [d, setD] = useState<Draft>(() => ({
    name: "", email: "", phone: "", outlet: "", mediaType: "newspaper", cardType: "ccpj", cardNumber: "",
    ...profile, category: "press", pressConference: true, mixedZone: false, plate: "", notes: "",
  }));
  const [consent, setConsent] = useState(false);
  const [errors, setErrors] = useState<Errors>({});
  const set = <K extends keyof Draft>(k: K, v: Draft[K]) => { setD((x) => ({ ...x, [k]: v })); setErrors((e) => ({ ...e, [k]: undefined, form: undefined })); };
  const text = (k: "name" | "email" | "phone" | "outlet" | "cardNumber" | "plate", extra = {}) =>
    ({ value: d[k], onChange: (e: { target: { value: string } }) => set(k, e.target.value), "aria-invalid": !!errors[k], maxLength: 120, ...extra });

  if (gameState(game) !== "open") return (
    <main className="narrow"><Back /><h1>Sporting – {game.opponent}</h1>
      <p className="lead">{L("Este jogo não está a receber pedidos", "This game is not taking requests")}</p></main>
  );

  function send(e: FormEvent) {
    e.preventDefault();
    const need = L("Preencha este campo", "Fill in this field");
    const er: Errors = {};
    for (const k of ["name", "phone", "outlet"] as const) if (!d[k].trim()) er[k] = need;
    if (!/^\S+@\S+\.\S+$/.test(d.email.trim())) er.email = L("Escreva um email válido, como nome@jornal.pt", "Enter a valid email, like name@paper.com");
    if (d.cardType !== "letter" && !d.cardNumber.trim()) er.cardNumber = need;
    if (!consent) er.consent = L("Confirme para enviar o pedido", "Confirm to send the request");
    if (!Object.keys(er).length) {
      const r = submit(game.id, { ...d, cardNumber: d.cardType === "letter" ? "" : d.cardNumber });
      if (r === "ok") { location.hash = "#/passes"; return; }
      er.form = r === "duplicate" ? L("Já existe um pedido com este email para este jogo", "There is already a request with this email for this game") : L("Os pedidos para este jogo acabaram de encerrar", "Requests for this game have just closed");
    }
    setErrors(er);
    requestAnimationFrame(() => form.current?.querySelector<HTMLElement>("[aria-invalid=true]")?.focus());
  }

  return (
    <main className="narrow">
      <Back />
      <h1>Sporting – {game.opponent}</h1>
      <p className="lead">{when(game)}<br />{L("Pedidos até", "Requests until")} {dateTime(game.deadline)}</p>
      <form ref={form} onSubmit={send} noValidate>
        <fieldset>
          <legend>{L("Quem é", "About you")}</legend>
          {profile && <p className="hint">{L("Preenchido com os dados do último pedido. Confirme se continuam certos.", "Filled in from your last request. Check that it is still right.")}</p>}
          <div className="grid">
            <Field label={L("Nome completo", "Full name")} error={errors.name}><input {...text("name", { autoComplete: "name" })} /></Field>
            <Field label={L("Órgão de comunicação", "Media outlet")} error={errors.outlet}><input {...text("outlet", { autoComplete: "organization" })} /></Field>
            <Field label="Email" error={errors.email}><input type="email" {...text("email", { autoComplete: "email" })} /></Field>
            <Field label={L("Telemóvel", "Mobile phone")} error={errors.phone}><input type="tel" {...text("phone", { autoComplete: "tel" })} /></Field>
            <Field label={L("Tipo de meio", "Type of media")}><select value={d.mediaType} onChange={(e) => set("mediaType", e.target.value as MediaType)}>{MEDIA.map((m) => <option key={m} value={m}>{media(m)}</option>)}</select></Field>
            <Field label={L("Identificação profissional", "Professional ID")}><select value={d.cardType} onChange={(e) => set("cardType", e.target.value as CardType)}>{CARDS.map((c) => <option key={c} value={c}>{card(c)}</option>)}</select></Field>
            {d.cardType !== "letter" && <Field label={L("Número do cartão", "Card number")} error={errors.cardNumber}><input {...text("cardNumber")} /></Field>}
          </div>
        </fieldset>
        <fieldset>
          <legend>{L("Onde vai trabalhar", "Where you will work")}</legend>
          <div className="choices">
            {CATEGORIES.map((c) => (
              <label key={c} className="choice"><input type="radio" name="category" checked={d.category === c} onChange={() => set("category", c)} /><span><strong>{category(c)}</strong>{categoryHint(c)}</span></label>
            ))}
          </div>
          <div className="checks">
            <label className="check"><input type="checkbox" checked={d.pressConference} onChange={(e) => set("pressConference", e.target.checked)} />{L("Conferência de imprensa depois do jogo", "Press conference after the game")}</label>
            <label className="check"><input type="checkbox" checked={d.mixedZone} onChange={(e) => set("mixedZone", e.target.checked)} />{L("Zona mista", "Mixed zone")}</label>
          </div>
        </fieldset>
        <fieldset>
          <legend>{L("Para o staff saber", "For staff to know")}</legend>
          <div className="grid">
            <Field label={L("Matrícula do carro", "Car registration")} optional hint={L("Se precisar de estacionar", "If you need parking")}><input {...text("plate")} /></Field>
            <Field label={L("Notas", "Notes")} optional hint={L("Equipamento, acessibilidade ou hora de chegada", "Equipment, accessibility or arrival time")}><textarea rows={3} maxLength={600} value={d.notes} onChange={(e) => set("notes", e.target.value)} /></Field>
          </div>
        </fieldset>
        <label className="check"><input type="checkbox" checked={consent} aria-invalid={!!errors.consent} onChange={(e) => { setConsent(e.target.checked); setErrors((x) => ({ ...x, consent: undefined })); }} />{L("Os dados estão certos e o Sporting pode usá-los para tratar desta acreditação", "The details are correct and Sporting can use them to handle this accreditation")}</label>
        {errors.consent && <p className="error" role="alert">{errors.consent}</p>}
        {errors.form && <p className="error" role="alert">{errors.form}</p>}
        <button className="btn green send">{L("Enviar pedido", "Send request")}<ArrowRight size={18} strokeWidth={1.5} aria-hidden /></button>
      </form>
    </main>
  );
}
const Back = () => <a className="link back" href="#/"><ArrowLeft size={18} strokeWidth={1.5} aria-hidden />{L("Jogos", "Games")}</a>;

function Passes() {
  const data = useData();
  const list = myApps(data).flatMap((a) => { const g = data.games.find((x) => x.id === a.gameId); return g ? [{ a, g }] : []; })
    .sort((x, y) => x.g.kickoff.localeCompare(y.g.kickoff) || y.a.submittedAt.localeCompare(x.a.submittedAt));
  return (
    <main className="narrow">
      <h1>{L("Os meus pedidos", "My requests")}</h1>
      {!list.length && <div className="empty"><p>{L("Ainda não pediu nenhum passe", "You have not requested a pass yet")}</p><a className="btn green" href="#/">{L("Escolher um jogo", "Choose a game")}</a></div>}
      <ul className="mine">{list.map(({ a, g }) => <Mine key={a.id} a={a} g={g} />)}</ul>
    </main>
  );
}
function Mine({ a, g }: { a: Application; g: Game }) {
  const [text, setText] = useState("");
  const [sure, setSure] = useState(false);
  return (
    <li>
      <div className="mine-head">
        <div><h2>Sporting – {g.opponent}</h2><p>{when(g)}<br />{category(a.category)}, {a.outlet}</p></div>
        <StatusText s={a.status}>{myStatus(a.status)}</StatusText>
      </div>
      {a.status === "approved" && <Pass app={a} game={g} />}
      {a.status === "declined" && a.reason && <p className="note">{a.reason}</p>}
      {a.messages.length > 0 && a.status !== "withdrawn" && <Messages a={a} staffView={false} />}
      {a.status === "info" && (
        <form className="reply" onSubmit={(e) => { e.preventDefault(); if (text.trim()) { reply(a.id, text.trim()); setText(""); } }}>
          <Field label={L("A sua resposta", "Your reply")}><textarea rows={3} maxLength={600} value={text} onChange={(e) => setText(e.target.value)} /></Field>
          <button className="btn green small" disabled={!text.trim()}>{L("Responder", "Reply")}</button>
        </form>
      )}
      {isLive(a) && gameState(g) !== "past" && (
        <div className="row-actions">
          {sure ? <><span>{a.status === "approved" ? L("O passe deixa de ser válido", "The pass will stop working") : L("O pedido sai da lista do staff", "Staff will no longer review it")}</span>
            <button className="btn small danger" onClick={() => withdraw(a.id)}>{L("Retirar", "Withdraw")}</button><button className="btn small" onClick={() => setSure(false)}>{L("Manter", "Keep")}</button></>
            : <button className="link" onClick={() => setSure(true)}>{L("Retirar pedido", "Withdraw request")}</button>}
        </div>
      )}
    </li>
  );
}
export function Messages({ a, staffView }: { a: Application; staffView: boolean }) {
  return <ul className="messages">{a.messages.map((m, i) => (
    <li key={i}><span>{m.from === "staff" ? "Staff" : staffView ? a.name : L("Você", "You")}, {dateTime(m.at)}</span>{m.text}</li>
  ))}</ul>;
}
