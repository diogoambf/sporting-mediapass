import { ArrowLeft, ArrowRight } from "lucide-react";
import { useState, type FormEvent } from "react";
import { L, day as dayNumber, dateTime, month, noon, shortDate, weekday } from "./i18n";
import { areaFor, category, myStatus, role } from "./labels";
import { Me } from "./Me";
import { Pass } from "./Pass";
import { ProfilePage, Register } from "./Register";
import { dayState, isLive, myRequests, submit, useData, type Extras } from "./store";
import type { Application, MatchDay } from "./types";
import { Brand, Field, GameList, LangSwitch, Portrait, StatusText, dayName } from "./ui";

export function Public({ path, redraw }: { path: string[]; redraw: () => void }) {
  const { days, member } = useData();
  const [page, arg] = path;
  const day = days.find((d) => d.id === arg);
  // Everything beyond the list of days belongs to a registered member.
  const view = page === "apply" && day ? (member ? <Apply key={day.id} day={day} /> : <Register dayId={day.id} />)
    : page === "me" || page === "register" ? (member ? <Me /> : <Register dayId={day?.id} />)
    : page === "profile" ? (member ? <ProfilePage /> : <Register />)
    : null;
  return (
    <div className={`public${view ? "" : " at-home"}`}>
      <header className="top">
        <Brand href="#/" />
        <nav>
          <a className="link" href="#/" aria-current={view ? undefined : "page"}>{L("Dias de jogo", "Match days")}</a>
          <a className="link" href={member ? "#/me" : "#/register"} aria-current={page === "me" ? "page" : undefined}>{member ? L("A minha área", "My area") : L("Registar", "Register")}</a>
          <LangSwitch onChange={redraw} />
        </nav>
        <a className="btn small ghost" href="#/staff">{L("Área do staff", "Staff area")}</a>
      </header>
      {view ?? <Home />}
    </div>
  );
}

function Home() {
  const data = useData();
  const days = data.days.filter((d) => dayState(d) !== "past");
  const mine = myRequests(data);
  const next = days.find((d) => dayState(d) === "open" && !mine.some((a) => a.dayId === d.id && isLive(a)));
  const shown = next ?? days[0];
  return (
    <main>
      <section className="hero">
        <div className="hero-text">
          <h1>{L("Um pedido, todos os jogos do Sporting nesse dia", "One request, every Sporting game that day")}</h1>
          <p>{L("Registe-se uma vez e peça acreditação para os dias em que vai trabalhar, no estádio e no pavilhão", "Register once and request accreditation for the days you work, at the stadium and the pavilion")}</p>
          <div className="actions">
            {!data.member ? <a className="btn light" href="#/register">{data.draft ? L("Continuar o registo", "Continue registration") : L("Registar-me", "Register")}</a>
              : next ? <a className="btn light" href={`#/apply/${next.id}`}>{L("Pedir para", "Request")} {shortDate(noon(next.date))}</a>
              : <a className="btn light" href="#/me">{L("Ver os meus pedidos", "See my requests")}</a>}
          </div>
        </div>
        {shown && (
          <div className="hang" aria-hidden="true">
            <div className="strap" /><div className="clip" />
            <Pass day={shown} app={{ name: "Marta Quintela", outlet: "Jornal do Lumiar", role: "writer", category: "press", pressConference: true, mixedZone: true, passCode: "SCP-7K4M9Q" }} />
          </div>
        )}
      </section>
      <section className="games" aria-labelledby="days-title">
        <h2 id="days-title">{L("Próximos dias de jogo", "Next match days")}</h2>
        <ul>{days.map((d) => <DayRow key={d.id} d={d} app={mine.findLast((a) => a.dayId === d.id && a.status !== "withdrawn")} />)}</ul>
        {!days.length && <p className="muted">{L("Ainda não há dias marcados", "No days scheduled yet")}</p>}
      </section>
      <section className="rules">
        <h2>{L("Como funciona", "How it works")}</h2>
        <dl>
          <div><dt>{L("Registo uma só vez", "Register once")}</dt><dd>{L("Cada pessoa faz o seu, em quatro passos. Pode mudar os dados no perfil quando quiser.", "Each person does their own, in four steps. You can change your profile whenever you want.")}</dd></div>
          <div><dt>{L("Um pedido por dia", "One request per day")}</dt><dd>{L("Escolha a data. O pedido vale para todos os jogos dessa lista.", "Choose the date. The request covers every game listed for it.")}</dd></div>
          <div><dt>{L("Passe no telemóvel", "Pass on your phone")}</dt><dd>{L("Acompanhe o estado em A minha área. O passe aparece lá quando o staff aprova.", "Follow the status in My area. The pass appears there once staff approve.")}</dd></div>
        </dl>
      </section>
    </main>
  );
}

function DayRow({ d, app }: { d: MatchDay; app?: Application }) {
  const s = dayState(d);
  return (
    <li className="game">
      <div className="date"><strong>{dayNumber(noon(d.date))}</strong><span>{month(noon(d.date))}, {weekday(noon(d.date))}</span></div>
      <GameList day={d} />
      <div className="until">
        {app ? <StatusText s={app.status}>{myStatus(app.status)}</StatusText>
          : s === "open" ? <>{L("Pedidos até", "Requests until")} {dateTime(d.deadline)}</>
          : s === "external" ? <>{L("Acreditação através da", "Accreditation through")} {d.games[0].handledBy}</>
          : s === "closed" ? L("Pedidos encerrados", "Requests closed") : L("Pedidos ainda por abrir", "Requests not open yet")}
      </div>
      <div className="go">
        {app && app.status !== "declined" ? <a className="btn small" href="#/me">{app.status === "approved" ? L("Ver passe", "View pass") : L("Ver pedido", "View request")}</a>
          : s === "open" && <a className="btn small green" href={`#/apply/${d.id}`} aria-label={`${L("Pedir dia", "Request day")}, ${dayName(d)}`}>{app ? L("Pedir de novo", "Request again") : L("Pedir dia", "Request day")}</a>}
      </div>
    </li>
  );
}

function Apply({ day }: { day: MatchDay }) {
  const member = useData().member!;
  const [x, setX] = useState<Extras>({ pressConference: true, mixedZone: false, plate: "", notes: "" });
  const [error, setError] = useState("");
  const set = (change: Partial<Extras>) => setX((v) => ({ ...v, ...change }));
  const back = <a className="link back" href="#/"><ArrowLeft size={18} strokeWidth={1.5} aria-hidden />{L("Dias de jogo", "Match days")}</a>;
  if (dayState(day) !== "open") return (
    <main className="narrow">{back}<h1>{dayName(day)}</h1><p className="lead">{L("Este dia não está a receber pedidos", "This day is not taking requests")}</p></main>
  );
  function send(e: FormEvent) {
    e.preventDefault();
    const r = submit(day.id, x);
    if (r === "ok") location.hash = "#/me";
    else setError(r === "duplicate" ? L("Já tem um pedido para este dia", "You already have a request for this day") : L("Os pedidos para este dia acabaram de encerrar", "Requests for this day have just closed"));
  }
  return (
    <main className="narrow">
      {back}
      <h1>{dayName(day)}</h1>
      <p className="lead">{L("O pedido vale para todos os jogos deste dia", "The request covers every game on this day")}. {L("Pedidos até", "Requests until")} {dateTime(day.deadline)}</p>
      <GameList day={day} />
      <form onSubmit={send}>
        <div className="me">
          <Portrait name={member.name} photo={member.photo} />
          <div><strong>{member.name}</strong><span>{role(member.role)}, {member.outlet}</span><span>{L("Área", "Area")}: {category(areaFor(member.role))}</span></div>
          <a className="btn small" href="#/profile">{L("Editar perfil", "Edit profile")}</a>
        </div>
        <fieldset>
          <legend>{L("Também precisa de", "You also need")}</legend>
          <div className="checks">
            <label className="check"><input type="checkbox" checked={x.pressConference} onChange={(e) => set({ pressConference: e.target.checked })} />{L("Conferência de imprensa depois dos jogos", "Press conference after the games")}</label>
            <label className="check"><input type="checkbox" checked={x.mixedZone} onChange={(e) => set({ mixedZone: e.target.checked })} />{L("Zona mista", "Mixed zone")}</label>
          </div>
        </fieldset>
        <fieldset>
          <legend>{L("Para o staff saber", "For staff to know")}</legend>
          <div className="grid">
            <Field label={L("Matrícula do carro", "Car registration")} optional hint={L("Se precisar de estacionar", "If you need parking")}><input value={x.plate} maxLength={20} onChange={(e) => set({ plate: e.target.value })} /></Field>
            <Field label={L("Notas", "Notes")} optional hint={L("Equipamento, acessibilidade ou hora de chegada", "Equipment, accessibility or arrival time")}><textarea rows={3} maxLength={600} value={x.notes} onChange={(e) => set({ notes: e.target.value })} /></Field>
          </div>
        </fieldset>
        {error && <p className="error" role="alert">{error}</p>}
        <button className="btn green send">{L("Enviar pedido", "Send request")}<ArrowRight size={18} strokeWidth={1.5} aria-hidden /></button>
      </form>
    </main>
  );
}
