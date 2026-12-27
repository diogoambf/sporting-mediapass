import { useState } from "react";
import { L } from "./i18n";
import { category, myStatus, role } from "./labels";
import { Pass } from "./Pass";
import { dayState, isLive, myRequests, reply, useData, withdraw } from "./store";
import type { Application, MatchDay, Status } from "./types";
import { Field, GameList, Messages, Portrait, StatusText, dayName } from "./ui";

const FILTERS: { id: string; label: () => string; states: Status[] }[] = [
  { id: "all", label: () => L("Todos", "All"), states: ["pending", "info", "approved", "declined", "withdrawn"] },
  { id: "pending", label: () => L("Pendentes", "Pending"), states: ["pending", "info"] },
  { id: "approved", label: () => L("Aprovados", "Approved"), states: ["approved"] },
  { id: "declined", label: () => L("Recusados", "Declined"), states: ["declined"] },
];

export function Me() {
  const data = useData();
  const member = data.member!;
  const [filter, setFilter] = useState(FILTERS[0]);
  const all = myRequests(data).flatMap((a) => { const day = data.days.find((d) => d.id === a.dayId); return day ? [{ a, day }] : []; })
    .sort((x, y) => x.day.date.localeCompare(y.day.date) || y.a.submittedAt.localeCompare(x.a.submittedAt));
  const shown = all.filter(({ a }) => filter.states.includes(a.status));
  return (
    <main className="narrow">
      <h1>{L("A minha área", "My area")}</h1>
      <div className="me">
        <Portrait name={member.name} photo={member.photo} />
        <div><strong>{member.name}</strong><span>{role(member.role)}, {member.outlet}</span></div>
        <a className="btn small" href="#/profile">{L("Editar perfil", "Edit profile")}</a>
      </div>
      <div className="mine-top">
        <h2>{L("Os meus pedidos", "My requests")}</h2>
        {all.length > 0 && <a className="btn small green" href="#/">{L("Pedir outro dia", "Request another day")}</a>}
      </div>
      {all.length > 0 && <div className="tabs" role="group" aria-label={L("Estado", "Status")}>
        {FILTERS.map((f) => <button key={f.id} aria-pressed={f === filter} onClick={() => setFilter(f)}>{f.label()}<span>{all.filter(({ a }) => f.states.includes(a.status)).length}</span></button>)}
      </div>}
      {!all.length && <div className="empty"><p>{L("Ainda não pediu acreditação para nenhum dia", "You have not requested a day yet")}</p><a className="btn green" href="#/">{L("Escolher um dia", "Choose a day")}</a></div>}
      {all.length > 0 && !shown.length && <p className="none">{L("Nenhum pedido neste estado", "No requests with this status")}</p>}
      <ul className="mine">{shown.map(({ a, day }) => <Mine key={a.id} a={a} day={day} />)}</ul>
    </main>
  );
}

function Mine({ a, day }: { a: Application; day: MatchDay }) {
  const [text, setText] = useState("");
  const [sure, setSure] = useState(false);
  return (
    <li>
      <div className="mine-head">
        <div><h3>{dayName(day)}</h3><p>{role(a.role)}, {category(a.category)}</p></div>
        <StatusText s={a.status}>{myStatus(a.status)}</StatusText>
      </div>
      {a.status === "approved" ? <Pass app={a} day={day} /> : <GameList day={day} />}
      {a.status === "declined" && a.reason && <p className="note">{a.reason}</p>}
      {a.messages.length > 0 && a.status !== "withdrawn" && <Messages a={a} staffView={false} />}
      {a.status === "info" && (
        <form className="reply" onSubmit={(e) => { e.preventDefault(); if (text.trim()) { reply(a.id, text.trim()); setText(""); } }}>
          <Field label={L("A sua resposta", "Your reply")}><textarea rows={3} maxLength={600} value={text} onChange={(e) => setText(e.target.value)} /></Field>
          <button className="btn green small" disabled={!text.trim()}>{L("Responder", "Reply")}</button>
        </form>
      )}
      {isLive(a) && dayState(day) !== "past" && (
        <div className="row-actions">
          {sure ? <><span>{a.status === "approved" ? L("O passe deixa de ser válido", "The pass will stop working") : L("O pedido sai da lista do staff", "Staff will no longer review it")}</span>
            <button className="btn small danger" onClick={() => withdraw(a.id)}>{L("Retirar", "Withdraw")}</button><button className="btn small" onClick={() => setSure(false)}>{L("Manter", "Keep")}</button></>
            : <button className="link" onClick={() => setSure(true)}>{L("Retirar pedido", "Withdraw request")}</button>}
        </div>
      )}
    </li>
  );
}
