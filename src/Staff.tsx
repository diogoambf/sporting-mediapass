import { CalendarDays, Download, Inbox, Plus, Search, X } from "lucide-react";
import { useEffect, useRef, useState, type FormEvent } from "react";
import { saveFile } from "./download";
import { L, dateTime, isoToLisbon, lisbonToIso, noon, shortDate } from "./i18n";
import { CATEGORIES, card, category, media, role, status } from "./labels";
import { approve, askInfo, dayState, decline, endOf, hasNewerRequest, isLive, left, reopen, reset, saveDay, setNote, taken, useData } from "./store";
import type { Application, Category, Game, MatchDay, Status } from "./types";
import { Brand, Field, LangSwitch, Messages, Portrait, StatusText, dayName, gameTime } from "./ui";

const icon = { size: 18, strokeWidth: 1.5, "aria-hidden": true } as const;
const stateLabel = (d: MatchDay) => ({
  open: L("A receber pedidos", "Taking requests"), closed: L("Prazo terminado", "Deadline passed"), soon: L("Por abrir", "Not open"),
  external: `${L("Através da", "Through")} ${d.games[0]?.handledBy}`, past: L("Terminado", "Finished"),
})[dayState(d)];
const isOurs = (d: MatchDay) => d.games.some((g) => !g.handledBy);

export function Staff({ page, arg, redraw }: { page: string; arg?: string; redraw: () => void }) {
  const data = useData();
  const [asking, setAsking] = useState(false);
  const waiting = data.applications.filter((a) => a.status === "pending" && data.days.some((d) => d.id === a.dayId && isOurs(d) && dayState(d) !== "past")).length;
  const onDays = page === "days";
  return (
    <div className="staff">
      <aside>
        <Brand href="#/staff" sub="Staff" />
        <nav>
          <a href="#/staff" aria-current={!onDays ? "page" : undefined}><Inbox {...icon} />{L("Pedidos", "Requests")}<span className="count">{waiting}</span></a>
          <a href="#/staff/days" aria-current={onDays ? "page" : undefined}><CalendarDays {...icon} />{L("Dias de jogo", "Match days")}</a>
        </nav>
        <div className="aside-foot">
          <p>{L("Demonstração, ainda sem início de sessão", "Demo, no sign in yet")}</p>
          <a className="link" href="#/">{L("Ver o site público", "View the public site")}</a>
          <LangSwitch onChange={redraw} />
          {asking ? <span className="row-actions"><button className="link" onClick={() => { reset(); setAsking(false); }}>{L("Apagar tudo e repor", "Erase and restore")}</button><button className="link" onClick={() => setAsking(false)}>{L("Cancelar", "Cancel")}</button></span>
            : <button className="link" onClick={() => setAsking(true)}>{L("Repor dados de exemplo", "Restore sample data")}</button>}
        </div>
      </aside>
      {onDays ? <Days /> : <Requests dayArg={page === "day" ? arg : undefined} />}
    </div>
  );
}

const ORDER: Status[] = ["pending", "info", "approved", "declined", "withdrawn"];
function Requests({ dayArg }: { dayArg?: string }) {
  const data = useData();
  const days = data.days.filter(isOurs);
  const day = days.find((d) => d.id === dayArg) ?? days.find((d) => dayState(d) !== "past") ?? days.at(-1);
  const [filter, setFilter] = useState<Status | "all">("pending");
  const [area, setArea] = useState<Category | "all">("all");
  const [q, setQ] = useState("");
  const [picked, setPicked] = useState<string[]>([]);
  const [openId, setOpenId] = useState<string | null>(null);
  const [notice, setNotice] = useState("");
  useEffect(() => { setPicked([]); setOpenId(null); setNotice(""); }, [day?.id]);
  if (!day) return <main className="work"><h1>{L("Pedidos", "Requests")}</h1><p className="muted">{L("Adicione um dia para começar a receber pedidos", "Add a day to start taking requests")}</p></main>;

  const all = data.applications.filter((a) => a.dayId === day.id);
  const norm = (s: string) => s.normalize("NFD").replace(/\p{M}/gu, "").toLowerCase();
  const rows = all.filter((a) => (filter === "all" || a.status === filter) && (area === "all" || a.category === area)
    && norm(`${a.name} ${a.outlet} ${a.email} ${a.passCode ?? ""}`).includes(norm(q.trim())))
    .sort((a, b) => ORDER.indexOf(a.status) - ORDER.indexOf(b.status) || a.submittedAt.localeCompare(b.submittedAt));
  const selectable = rows.filter((a) => a.status === "pending");
  const chosen = selectable.filter((a) => picked.includes(a.id)).map((a) => a.id);
  const open = all.find((a) => a.id === openId);

  function approvePicked() {
    const n = approve(chosen);
    const skipped = chosen.length - n;
    setPicked([]);
    setNotice(`${n} ${L(n === 1 ? "aprovado" : "aprovados", "approved")}${skipped ? `, ${skipped} ${L("sem lugar na área pedida", "with no place left in their area")}` : ""}`);
  }
  return (
    <main className={`work${open ? " with-panel" : ""}`}>
      <div className="list-side">
        <div className="work-head">
          <h1>{L("Pedidos", "Requests")}</h1>
          <select aria-label={L("Dia", "Day")} value={day.id} onChange={(e) => { location.hash = `#/staff/day/${e.target.value}`; }}>
            {days.map((d) => <option key={d.id} value={d.id}>{dayName(d)}</option>)}
          </select>
          <button className="btn small" disabled={!all.some((a) => a.status === "approved")} onClick={async () => setNotice((await exportCsv(day, all)) ? "" : L("O ficheiro não foi guardado", "The file was not saved"))}><Download {...icon} />{L("Exportar aprovados", "Export approved")}</button>
        </div>
        <p className="muted">{day.games.map((g) => `${g.sport}, ${g.opponent}, ${gameTime(g)}`).join(" · ")}<br />{L("Pedidos até", "Requests until")} {dateTime(day.deadline)}</p>
        <div className="areas" role="group" aria-label={L("Lugares por área", "Places by area")}>
          {CATEGORIES.map((c) => {
            const used = taken(data, day.id, c), total = day.capacity[c], pend = all.filter((a) => a.category === c && a.status === "pending").length;
            return (
              <button key={c} aria-pressed={area === c} onClick={() => setArea(area === c ? "all" : c)}>
                <span>{category(c)}</span>
                <strong>{used}<small> / {total}</small></strong>
                <span className="meter"><i style={{ transform: `scaleX(${total ? Math.min(1, used / total) : 0})` }} /></span>
                <span className={pend > total - used ? "over" : ""}>{pend} {L("por decidir", "to review")}, {Math.max(0, total - used)} {L(total - used === 1 ? "lugar livre" : "lugares livres", total - used === 1 ? "place left" : "places left")}</span>
              </button>
            );
          })}
        </div>
        <div className="tools">
          <div className="tabs" role="group" aria-label={L("Estado", "Status")}>
            {(["pending", "info", "approved", "declined", "all"] as const).map((s) => (
              <button key={s} aria-pressed={filter === s} onClick={() => { setFilter(s); setPicked([]); }}>{s === "all" ? L("Todos", "All") : status(s)}<span>{s === "all" ? all.length : all.filter((a) => a.status === s).length}</span></button>
            ))}
          </div>
          <label className="search"><Search {...icon} /><input type="search" placeholder={L("Procurar", "Search")} aria-label={L("Procurar por nome, órgão ou código", "Search by name, outlet or code")} value={q} onChange={(e) => setQ(e.target.value)} /></label>
        </div>
        <div className="bulk" aria-live="polite">
          {selectable.length > 0 && <label className="check"><input type="checkbox" checked={chosen.length === selectable.length} onChange={(e) => setPicked(e.target.checked ? selectable.map((a) => a.id) : [])} />{chosen.length ? `${chosen.length} ${L(chosen.length === 1 ? "selecionado" : "selecionados", "selected")}` : L("Selecionar todos por decidir", "Select all to review")}</label>}
          {chosen.length > 0 ? <button className="btn small green" onClick={approvePicked}>{L("Aprovar", "Approve")} {chosen.length}</button> : <span className="muted">{notice}</span>}
        </div>
        <ul className="rows">
          {rows.map((a) => (
            <li key={a.id} className={a.id === openId ? "on" : ""}>
              <span className="pick">{a.status === "pending" && <input type="checkbox" aria-label={`${L("Selecionar", "Select")} ${a.name}`} checked={picked.includes(a.id)} onChange={(e) => setPicked((p) => (e.target.checked ? [...p, a.id] : p.filter((x) => x !== a.id)))} />}</span>
              <button aria-expanded={a.id === openId} onClick={() => setOpenId(a.id === openId ? null : a.id)}>
                <span className="who"><strong>{a.name}</strong><span>{role(a.role)}, {a.outlet}</span></span>
                <span className="r-area">{category(a.category)}</span>
                <span className="r-when">{dateTime(a.submittedAt)}</span>
                <StatusText s={a.status}>{status(a.status)}</StatusText>
              </button>
            </li>
          ))}
        </ul>
        {!rows.length && <p className="none">{q || area !== "all" ? L("Nenhum pedido corresponde aos filtros", "No requests match the filters") : L("Nenhum pedido neste estado", "No requests with this status")}</p>}
      </div>
      {open && <Detail key={open.id} a={open} day={day} close={() => setOpenId(null)} />}
    </main>
  );
}

function Detail({ a, day, close }: { a: Application; day: MatchDay; close: () => void }) {
  const data = useData();
  const [mode, setMode] = useState<"" | "info" | "decline">("");
  const [text, setText] = useState("");
  const closeRef = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    closeRef.current?.focus({ preventScroll: true });
    const esc = (e: KeyboardEvent) => { if (e.key === "Escape") close(); };
    addEventListener("keydown", esc);
    return () => removeEventListener("keydown", esc);
  }, []);
  const free = left(data, day, a.category);
  const history = data.applications.filter((x) => x.memberId === a.memberId && x.id !== a.id);
  const deciding = a.status === "pending" || a.status === "info";
  const facts: [string, string][] = [
    [L("Função", "Role"), role(a.role)],
    [L("Área", "Area"), category(a.category)],
    [L("Também pede", "Also requests"), [a.pressConference && L("Conferência de imprensa", "Press conference"), a.mixedZone && L("Zona mista", "Mixed zone")].filter(Boolean).join(", ") || L("Nada mais", "Nothing else")],
    [L("Meio", "Media"), media(a.mediaType)],
    [L("Identificação", "ID"), a.cardNumber ? `${card(a.cardType)}, ${a.cardNumber}` : card(a.cardType)],
    [L("Comprovativo", "Proof"), a.document ?? L("Não enviado", "Not sent")],
    ["Email", a.email], [L("Telemóvel", "Phone"), a.phone],
    ...(a.plate ? [[L("Matrícula", "Car"), a.plate] as [string, string]] : []),
    ...(a.notes ? [[L("Notas", "Notes"), a.notes] as [string, string]] : []),
    ...(a.passCode ? [[L("Código do passe", "Pass code"), a.passCode] as [string, string]] : []),
  ];
  function send(e: FormEvent) {
    e.preventDefault();
    if (!text.trim()) return;
    if (mode === "info") askInfo(a.id, text.trim()); else decline(a.id, text.trim());
    setMode(""); setText("");
  }
  return (
    <section className="panel" aria-label={a.name}>
      <header><Portrait name={a.name} photo={a.photo} /><div className="grow"><h2>{a.name}</h2><p>{a.outlet}</p></div><button ref={closeRef} className="icon-btn" aria-label={L("Fechar", "Close")} onClick={close}><X {...icon} /></button></header>
      <StatusText s={a.status}>{status(a.status)}{a.decidedAt && `, ${dateTime(a.decidedAt)}`}</StatusText>
      {a.reason && <p className="note">{a.reason}</p>}
      <dl className="facts">{facts.map(([k, v]) => <div key={k}><dt>{k}</dt><dd>{v}</dd></div>)}</dl>
      {a.messages.length > 0 && <Messages a={a} staffView />}
      {history.length > 0 && <div className="history"><h3>{L("Outros dias", "Other days")}</h3><ul>{history.map((h) => <li key={h.id}><span>{data.days.filter((d) => d.id === h.dayId).map(dayName)}</span><StatusText s={h.status}>{status(h.status)}</StatusText></li>)}</ul></div>}
      <Field label={L("Nota interna", "Internal note")} hint={L("Só o staff vê", "Only staff can see this")}><textarea rows={2} maxLength={600} value={a.staffNote ?? ""} onChange={(e) => setNote(a.id, e.target.value)} /></Field>
      <div className="decide">
        {deciding && !mode && <>
          {free <= 0 && <p className="error">{L("Não há lugares livres nesta área. Pode aumentá-los em Dias de jogo.", "No places left in this area. You can add more under Match days.")}</p>}
          <button className="btn green" disabled={free <= 0} onClick={() => approve([a.id])}>{L("Aprovar", "Approve")}</button>
          <button className="btn" onClick={() => setMode("info")}>{L("Pedir informação", "Ask for info")}</button>
          <button className="btn" onClick={() => setMode("decline")}>{L("Recusar", "Decline")}</button>
        </>}
        {deciding && mode && <form onSubmit={send}>
          <Field label={mode === "info" ? L("O que falta saber", "What you need to know") : L("Motivo da recusa", "Reason for declining")} hint={L("A pessoa vê este texto em A minha área", "The applicant sees this in My area")}><textarea autoFocus rows={3} maxLength={600} value={text} onChange={(e) => setText(e.target.value)} /></Field>
          <button className={`btn ${mode === "info" ? "green" : "danger"}`} disabled={!text.trim()}>{mode === "info" ? L("Enviar pergunta", "Send question") : L("Recusar pedido", "Decline request")}</button>
          <button type="button" className="btn" onClick={() => { setMode(""); setText(""); }}>{L("Cancelar", "Cancel")}</button>
        </form>}
        {a.status === "declined" && hasNewerRequest(data, a) && <p className="hint">{L("Esta pessoa já fez um novo pedido para este dia", "This person has already sent a new request for this day")}</p>}
        {(a.status === "approved" || (a.status === "declined" && !hasNewerRequest(data, a))) && <button className="btn" onClick={() => reopen(a.id)}>{a.status === "approved" ? L("Anular aprovação", "Undo approval") : L("Voltar a analisar", "Review again")}</button>}
      </div>
    </section>
  );
}

function exportCsv(day: MatchDay, all: Application[]) {
  // A leading = + - @ would run as a formula when the file opens in Excel. Plain phone numbers are safe.
  const cell = (s: string) => `"${(/^[=+\-@\t\r]/.test(s) && !/^\+[\d ]+$/.test(s) ? "'" + s : s).replace(/"/g, '""')}"`;
  const head = [L("Código", "Code"), L("Nome", "Name"), L("Órgão", "Outlet"), L("Função", "Role"), L("Área", "Area"), L("Conferência de imprensa", "Press conference"), L("Zona mista", "Mixed zone"), L("Matrícula", "Car"), "Email", L("Telemóvel", "Phone")];
  const yes = (b: boolean) => (b ? L("Sim", "Yes") : L("Não", "No"));
  const lines = all.filter((a) => a.status === "approved").map((a) => [a.passCode ?? "", a.name, a.outlet, role(a.role), category(a.category), yes(a.pressConference), yes(a.mixedZone), a.plate, a.email, a.phone]);
  const csv = "\ufeff" + [head, ...lines].map((r) => r.map(cell).join(";")).join("\r\n");
  return saveFile(`sporting-${day.date}.csv`, new Blob([csv], { type: "text/csv" }));
}

function Days() {
  const data = useData();
  const [editing, setEditing] = useState<MatchDay | "new" | null>(null);
  return (
    <main className={`work${editing ? " with-panel" : ""}`}>
      <div className="list-side">
        <div className="work-head"><h1>{L("Dias de jogo", "Match days")}</h1><button className="btn small green" onClick={() => setEditing("new")}><Plus {...icon} />{L("Adicionar dia", "Add day")}</button></div>
        <ul className="rows game-rows">
          {data.days.map((d) => {
            const n = data.applications.filter((a) => a.dayId === d.id && a.status !== "withdrawn").length;
            return <li key={d.id} className={editing !== "new" && editing?.id === d.id ? "on" : ""}><button onClick={() => setEditing(d)}>
              <span className="who"><strong>{dayName(d)}</strong>{d.games.map((g, i) => <span key={i}>{g.sport}, {g.opponent}, {gameTime(g)}</span>)}</span>
              <span className="r-when">{isOurs(d) && `${L("até", "until")} ${shortDate(d.deadline)}`}</span>
              <span className="r-area">{isOurs(d) && `${n} ${L(n === 1 ? "pedido" : "pedidos", n === 1 ? "request" : "requests")}`}</span>
              <span className={`status ${dayState(d) === "open" ? "approved" : "withdrawn"}`}>{stateLabel(d)}</span>
            </button></li>;
          })}
        </ul>
      </div>
      {editing && <DayForm key={editing === "new" ? "new" : editing.id} d={editing === "new" ? null : editing} close={() => setEditing(null)} />}
    </main>
  );
}

const SPORTS = ["Futebol", "Futsal", "Andebol", "Hóquei em patins", "Voleibol", "Basquetebol"];
const VENUES = ["Estádio José Alvalade", "Pavilhão João Rocha"];
const newGame = (): Game => ({ sport: "", opponent: "", competition: "", venue: VENUES[1], time: "" });

function DayForm({ d, close }: { d: MatchDay | null; close: () => void }) {
  const data = useData();
  const until = d ? isoToLisbon(d.deadline) : { date: "", clock: "18:00" };
  const [f, setF] = useState({ date: d?.date ?? "", dDate: until.date, dClock: until.clock, open: d?.open ?? true, ...(d?.capacity ?? { press: 40, photo: 16, broadcast: 12 }) });
  // Keys keep each block's inputs in place when another one is removed.
  const [games, setGames] = useState(() => (d?.games ?? [newGame()]).map((g, key) => ({ ...g, key })));
  const [error, setError] = useState("");
  const set = (change: Partial<typeof f>) => { setF((x) => ({ ...x, ...change })); setError(""); };
  const setGame = (key: number, change: Partial<Game>) => { setGames((all) => all.map((g) => (g.key === key ? { ...g, ...change } : g))); setError(""); };

  function save(e: FormEvent) {
    e.preventDefault();
    const list: Game[] = games.map(({ key: _, ...g }) => ({ ...g, sport: g.sport.trim(), opponent: g.opponent.trim(), competition: g.competition.trim(), venue: g.venue.trim(), handledBy: g.handledBy?.trim() || undefined }));
    const external = list.every((g) => g.handledBy);
    if (!f.date || (!external && (!f.dDate || !f.dClock))) return setError(L("Preencha a data e o prazo", "Fill in the date and the deadline"));
    if (list.some((g) => !g.sport || !g.opponent || !g.venue)) return setError(L("Preencha modalidade, adversário e recinto em cada jogo", "Fill in sport, opponent and venue for each game"));
    if (data.days.some((x) => x.date === f.date && x.id !== d?.id)) return setError(L("Esse dia já existe. Acrescente o jogo a esse dia", "That day already exists. Add the game to it"));
    const first = list.filter((g) => g.time && !g.handledBy).map((g) => g.time).sort()[0];
    const starts = first ? lisbonToIso(f.date, first) : endOf(f.date);
    const deadline = f.dDate && f.dClock ? lisbonToIso(f.dDate, f.dClock) : starts;
    if (!external && deadline >= starts) return setError(L("O prazo tem de ser antes do primeiro jogo", "The deadline must be before the first game"));
    if (d && external && data.applications.some((a) => a.dayId === d.id && isLive(a)))
      return setError(L("Este dia já tem pedidos ativos. Recuse-os antes de passar todos os jogos para outra entidade", "This day already has active requests. Decline them before handing every game to someone else"));
    if (d) for (const c of CATEGORIES) if (f[c] < taken(data, d.id, c))
      return setError(`${category(c)}: ${L("já há", "there are already")} ${taken(data, d.id, c)} ${L("aprovados", "approved")}`);
    saveDay({ id: d?.id, date: f.date, games: list, deadline, open: f.open, capacity: { press: f.press, photo: f.photo, broadcast: f.broadcast } });
    close();
  }
  return (
    <section className="panel" aria-label={L("Dia de jogo", "Match day")}>
      <header><h2>{d ? dayName(d) : L("Novo dia", "New day")}</h2><button className="icon-btn" aria-label={L("Fechar", "Close")} onClick={close}><X {...icon} /></button></header>
      <form onSubmit={save} noValidate>
        <Field label={L("Data", "Date")}><input type="date" value={f.date} onChange={(e) => set({ date: e.target.value })} /></Field>
        <div className="two">
          <Field label={L("Pedidos até", "Requests until")}><input type="date" value={f.dDate} onChange={(e) => set({ dDate: e.target.value })} /></Field>
          <Field label={L("Hora limite", "Deadline time")}><input type="time" value={f.dClock} onChange={(e) => set({ dClock: e.target.value })} /></Field>
        </div>
        {games.map((g, i) => (
          <fieldset key={g.key} className="game-block">
            <legend>{L("Jogo", "Game")} {i + 1}</legend>
            <div className="two">
              <Field label={L("Modalidade", "Sport")}><input list="sports" value={g.sport} maxLength={40} onChange={(e) => setGame(g.key, { sport: e.target.value })} /></Field>
              <Field label={L("Hora", "Time")} hint={L("Vazio se por definir", "Empty if not set")}><input type="time" value={g.time} onChange={(e) => setGame(g.key, { time: e.target.value })} /></Field>
            </div>
            <Field label={L("Adversário", "Opponent")}><input value={g.opponent} maxLength={60} onChange={(e) => setGame(g.key, { opponent: e.target.value })} /></Field>
            <Field label={L("Recinto", "Venue")}><input list="venues" value={g.venue} maxLength={60} onChange={(e) => setGame(g.key, { venue: e.target.value })} /></Field>
            <Field label={L("Competição", "Competition")} optional><input value={g.competition} maxLength={60} onChange={(e) => setGame(g.key, { competition: e.target.value })} /></Field>
            <Field label={L("Acreditação tratada por", "Accreditation handled by")} optional hint={L("Por exemplo UEFA. O pedido do dia deixa de cobrir este jogo", "For example UEFA. The day's request stops covering this game")}><input value={g.handledBy ?? ""} maxLength={40} onChange={(e) => setGame(g.key, { handledBy: e.target.value })} /></Field>
            {games.length > 1 && <button type="button" className="link" onClick={() => { setGames((all) => all.filter((x) => x.key !== g.key)); setError(""); }}>{L("Remover jogo", "Remove game")} {i + 1}</button>}
          </fieldset>
        ))}
        <datalist id="sports">{SPORTS.map((x) => <option key={x} value={x} />)}</datalist>
        <datalist id="venues">{VENUES.map((x) => <option key={x} value={x} />)}</datalist>
        <button type="button" className="btn small" onClick={() => setGames((all) => [...all, { ...newGame(), key: Math.max(...all.map((g) => g.key)) + 1 }])}><Plus {...icon} />{L("Adicionar jogo", "Add game")}</button>
        <fieldset className="game-block">
          <legend>{L("Lugares no dia", "Places for the day")}</legend>
          <div className="three">{CATEGORIES.map((c) => <Field key={c} label={category(c)}><input type="number" min={0} max={999} value={f[c]} onChange={(e) => set({ [c]: Math.min(999, Math.max(0, Math.floor(Number(e.target.value)) || 0)) })} /></Field>)}</div>
        </fieldset>
        <label className="check"><input type="checkbox" checked={f.open} onChange={(e) => set({ open: e.target.checked })} />{L("Aceitar pedidos no site", "Take requests on the site")}</label>
        {error && <p className="error" role="alert">{error}</p>}
        <div className="decide"><button className="btn green">{L("Guardar", "Save")}</button><button type="button" className="btn" onClick={close}>{L("Cancelar", "Cancel")}</button></div>
      </form>
    </section>
  );
}
