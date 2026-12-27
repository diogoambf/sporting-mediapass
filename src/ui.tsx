import type { ReactNode } from "react";
import { L, dateTime, getLang, setLang } from "./i18n";
import type { Application, Status } from "./types";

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
