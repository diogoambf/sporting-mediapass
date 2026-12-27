import type { ReactNode } from "react";
import { L, dateTime, getLang, noon, setLang, shortDate, weekday } from "./i18n";
import type { Application, Game, MatchDay, Status } from "./types";

export const Mark = () => (
  <svg width="20" height="24" viewBox="0 0 20 24" aria-hidden="true"><rect width="20" height="24" rx="4" fill="#fff" /><path d="M0 4a4 4 0 0 1 4-4h12a4 4 0 0 1 4 4v1H0zM0 10h20v5H0zM0 20h20a4 4 0 0 1-4 4H4a4 4 0 0 1-4-4z" fill="#00774d" /></svg>
);
export const Brand = ({ href, sub }: { href: string; sub?: string }) => (
  <a className="brand" href={href}><Mark /><span>Sporting Media Pass{sub && <small>{sub}</small>}</span></a>
);
export function LangSwitch({ onChange }: { onChange: () => void }) {
  const other = getLang() === "pt" ? "en" : "pt";
  return <button className="link" lang={other} onClick={() => { setLang(other); onChange(); }}>{other === "en" ? "English" : "Português"}</button>;
}
export const StatusText = ({ s, children }: { s: Status; children: ReactNode }) => <span className={`status ${s}`}>{children}</span>;
export function Field({ label, error, hint, optional, children }: { label: string; error?: string; hint?: string; optional?: boolean; children: ReactNode }) {
  return (
    <label className={`field${error ? " bad" : ""}`}>
      <span className="field-label">{label}{optional && <em>{L("opcional", "optional")}</em>}</span>
      {children}
      {error ? <span className="error" role="alert">{error}</span> : hint && <span className="hint">{hint}</span>}
    </label>
  );
}
export function Messages({ a, staffView }: { a: Application; staffView: boolean }) {
  return <ul className="messages">{a.messages.map((m, i) => (
    <li key={i}><span>{m.from === "staff" ? "Staff" : staffView ? a.name : L("Você", "You")}, {dateTime(m.at)}</span>{m.text}</li>
  ))}</ul>;
}

/** The holder's photo, or their initials until there is one. */
export const Portrait = ({ name, photo }: { name: string; photo?: string }) => photo
  ? <img className="portrait" src={photo} alt={name} />
  : <span className="portrait" aria-hidden="true">{name.trim().split(/\s+/).filter(Boolean).map((w) => w[0]).filter((_, i, all) => i === 0 || i === all.length - 1).join("").toUpperCase()}</span>;
export const dayName = (d: MatchDay) => `${weekday(noon(d.date))}, ${shortDate(noon(d.date))}`;
export const gameTime = (g: Game) => g.time || L("hora por definir", "time to be set");
export const GameList = ({ day }: { day: MatchDay }) => (
  <ul className="fixtures">{day.games.map((g, i) => (
    <li key={i}><strong>Sporting – {g.opponent}</strong><span>{g.sport}, {gameTime(g)}, {g.venue}{g.handledBy && day.games.some((x) => !x.handledBy) && `. ${L("Fora deste pedido, através da", "Not covered, handled by")} ${g.handledBy}`}</span></li>
  ))}</ul>
);
