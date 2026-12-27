import { CalendarDays, Download, Inbox, Plus, Search, X } from "lucide-react";
import { useEffect, useRef, useState, type FormEvent } from "react";
import { L, dateTime, isoToLisbon, lisbonToIso, shortDate, time, weekday } from "./i18n";
import { CATEGORIES, card, category, media, status } from "./labels";
import { approve, askInfo, decline, gameState, hasNewerRequest, isLive, left, reopen, reset, saveGame, setNote, taken, useData } from "./store";
import type { Application, Category, Game, Status } from "./types";
import { Brand, Field, LangSwitch, Messages, StatusText } from "./ui";

const icon = { size: 18, strokeWidth: 1.5, "aria-hidden": true } as const;
const stateLabel = (g: Game) => ({
  open: L("A receber pedidos", "Taking requests"), closed: L("Prazo terminado", "Deadline passed"), soon: L("Por abrir", "Not open"),
  external: `${L("Através da", "Through")} ${g.handledBy}`, past: L("Jogado", "Played"),
})[gameState(g)];

export function Staff({ page, arg, redraw }: { page: string; arg?: string; redraw: () => void }) {
  const data = useData();
  const [asking, setAsking] = useState(false);
  const waiting = data.applications.filter((a) => a.status === "pending" && data.games.some((g) => g.id === a.gameId && !g.handledBy && gameState(g) !== "past")).length;
  const games = page === "games";
  return (
    <div className="staff">
      <aside>
        <Brand href="#/staff" sub="Staff" />
        <nav>
          <a href="#/staff" aria-current={!games ? "page" : undefined}><Inbox {...icon} />{L("Pedidos", "Requests")}<span className="count">{waiting}</span></a>
          <a href="#/staff/games" aria-current={games ? "page" : undefined}><CalendarDays {...icon} />{L("Jogos", "Games")}</a>
        </nav>
        <div className="aside-foot">
          <p>{L("Demonstração, ainda sem início de sessão", "Demo, no sign in yet")}</p>
          <a className="link" href="#/">{L("Ver o site público", "View the public site")}</a>
          <LangSwitch onChange={redraw} />
          {asking ? <span className="row-actions"><button className="link" onClick={() => { reset(); setAsking(false); }}>{L("Apagar tudo e repor", "Erase and restore")}</button><button className="link" onClick={() => setAsking(false)}>{L("Cancelar", "Cancel")}</button></span>
            : <button className="link" onClick={() => setAsking(true)}>{L("Repor dados de exemplo", "Restore sample data")}</button>}
        </div>
      </aside>
      {games ? <Games /> : <Requests gameArg={page === "game" ? arg : undefined} />}
    </div>
  );
}

const ORDER: Status[] = ["pending", "info", "approved", "declined", "withdrawn"];
function Requests({ gameArg }: { gameArg?: string }) {
  const data = useData();
  const games = data.games.filter((g) => !g.handledBy);
  const game = games.find((g) => g.id === gameArg) ?? games.find((g) => gameState(g) !== "past") ?? games.at(-1);
  const [filter, setFilter] = useState<Status | "all">("pending");
  const [area, setArea] = useState<Category | "all">("all");
  const [q, setQ] = useState("");
  const [picked, setPicked] = useState<string[]>([]);
  const [openId, setOpenId] = useState<string | null>(null);
  const [notice, setNotice] = useState("");
  useEffect(() => { setPicked([]); setOpenId(null); setNotice(""); }, [game?.id]);
  if (!game) return <main className="work"><h1>{L("Pedidos", "Requests")}</h1><p className="muted">{L("Adicione um jogo para começar a receber pedidos", "Add a game to start taking requests")}</p></main>;

  const all = data.applications.filter((a) => a.gameId === game.id);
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
          <select aria-label={L("Jogo", "Game")} value={game.id} onChange={(e) => { location.hash = `#/staff/game/${e.target.value}`; }}>
            {games.map((g) => <option key={g.id} value={g.id}>Sporting – {g.opponent}, {shortDate(g.kickoff)}</option>)}
          </select>
          <button className="btn small" disabled={!all.some((a) => a.status === "approved")} onClick={() => exportCsv(game, all)}><Download {...icon} />{L("Exportar aprovados", "Export approved")}</button>
        </div>
        <p className="muted">{game.competition}, {weekday(game.kickoff)}, {game.timeTbc ? L("hora por definir", "time to be set") : time(game.kickoff)}. {L("Pedidos até", "Requests until")} {dateTime(game.deadline)}</p>
        <div className="areas" role="group" aria-label={L("Lugares por área", "Places by area")}>
          {CATEGORIES.map((c) => {
            const used = taken(data, game.id, c), total = game.capacity[c], pend = all.filter((a) => a.category === c && a.status === "pending").length;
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
                <span className="who"><strong>{a.name}</strong><span>{a.outlet}</span></span>
                <span className="r-area">{category(a.category)}</span>
                <span className="r-when">{dateTime(a.submittedAt)}</span>
                <StatusText s={a.status}>{status(a.status)}</StatusText>
              </button>
            </li>
          ))}
        </ul>
        {!rows.length && <p className="none">{q || area !== "all" ? L("Nenhum pedido corresponde aos filtros", "No requests match the filters") : L("Nenhum pedido neste estado", "No requests with this status")}</p>}
      </div>
      {open && <Detail key={open.id} a={open} game={game} close={() => setOpenId(null)} />}
    </main>
  );
}

function Detail({ a, game, close }: { a: Application; game: Game; close: () => void }) {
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
  const free = left(data, game, a.category);
  const history = data.applications.filter((x) => x.email === a.email && x.id !== a.id);
  const deciding = a.status === "pending" || a.status === "info";
  const facts: [string, string][] = [
    [L("Área", "Area"), category(a.category)],
    [L("Também pede", "Also requests"), [a.pressConference && L("Conferência de imprensa", "Press conference"), a.mixedZone && L("Zona mista", "Mixed zone")].filter(Boolean).join(", ") || L("Nada mais", "Nothing else")],
    [L("Meio", "Media"), media(a.mediaType)],
    [L("Identificação", "ID"), a.cardNumber ? `${card(a.cardType)}, ${a.cardNumber}` : card(a.cardType)],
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
      <header><div><h2>{a.name}</h2><p>{a.outlet}</p></div><button ref={closeRef} className="icon-btn" aria-label={L("Fechar", "Close")} onClick={close}><X {...icon} /></button></header>
      <StatusText s={a.status}>{status(a.status)}{a.decidedAt && `, ${dateTime(a.decidedAt)}`}</StatusText>
      {a.reason && <p className="note">{a.reason}</p>}
      <dl className="facts">{facts.map(([k, v]) => <div key={k}><dt>{k}</dt><dd>{v}</dd></div>)}</dl>
      {a.messages.length > 0 && <Messages a={a} staffView />}
      {history.length > 0 && <div className="history"><h3>{L("Outros jogos", "Other games")}</h3><ul>{history.map((h) => <li key={h.id}><span>{data.games.find((g) => g.id === h.gameId)?.opponent}</span><StatusText s={h.status}>{status(h.status)}</StatusText></li>)}</ul></div>}
      <Field label={L("Nota interna", "Internal note")} hint={L("Só o staff vê", "Only staff can see this")}><textarea rows={2} maxLength={600} value={a.staffNote ?? ""} onChange={(e) => setNote(a.id, e.target.value)} /></Field>
      <div className="decide">
        {deciding && !mode && <>
          {free <= 0 && <p className="error">{L("Não há lugares livres nesta área. Pode aumentá-los em Jogos.", "No places left in this area. You can add more under Games.")}</p>}
          <button className="btn green" disabled={free <= 0} onClick={() => approve([a.id])}>{L("Aprovar", "Approve")}</button>
          <button className="btn" onClick={() => setMode("info")}>{L("Pedir informação", "Ask for info")}</button>
          <button className="btn" onClick={() => setMode("decline")}>{L("Recusar", "Decline")}</button>
        </>}
        {deciding && mode && <form onSubmit={send}>
          <Field label={mode === "info" ? L("O que falta saber", "What you need to know") : L("Motivo da recusa", "Reason for declining")} hint={L("O jornalista vê este texto em Os meus pedidos", "The applicant sees this under My requests")}><textarea autoFocus rows={3} maxLength={600} value={text} onChange={(e) => setText(e.target.value)} /></Field>
          <button className={`btn ${mode === "info" ? "green" : "danger"}`} disabled={!text.trim()}>{mode === "info" ? L("Enviar pergunta", "Send question") : L("Recusar pedido", "Decline request")}</button>
          <button type="button" className="btn" onClick={() => { setMode(""); setText(""); }}>{L("Cancelar", "Cancel")}</button>
        </form>}
        {a.status === "declined" && hasNewerRequest(data, a) && <p className="hint">{L("Esta pessoa já fez um novo pedido para este jogo", "This person has already sent a new request for this game")}</p>}
        {(a.status === "approved" || (a.status === "declined" && !hasNewerRequest(data, a))) && <button className="btn" onClick={() => reopen(a.id)}>{a.status === "approved" ? L("Anular aprovação", "Undo approval") : L("Voltar a analisar", "Review again")}</button>}
      </div>
    </section>
  );
}

function exportCsv(game: Game, all: Application[]) {
  // A leading = + - @ would run as a formula when the file opens in Excel. Plain phone numbers are safe.
  const cell = (s: string) => `"${(/^[=+\-@\t\r]/.test(s) && !/^\+[\d ]+$/.test(s) ? "'" + s : s).replace(/"/g, '""')}"`;
  const head = [L("Código", "Code"), L("Nome", "Name"), L("Órgão", "Outlet"), L("Área", "Area"), L("Conferência de imprensa", "Press conference"), L("Zona mista", "Mixed zone"), L("Matrícula", "Car"), "Email", L("Telemóvel", "Phone")];
  const yes = (b: boolean) => (b ? L("Sim", "Yes") : L("Não", "No"));
  const lines = all.filter((a) => a.status === "approved").map((a) => [a.passCode ?? "", a.name, a.outlet, category(a.category), yes(a.pressConference), yes(a.mixedZone), a.plate, a.email, a.phone]);
  const url = URL.createObjectURL(new Blob(["\ufeff" + [head, ...lines].map((r) => r.map(cell).join(";")).join("\r\n")], { type: "text/csv" }));
  const link = document.createElement("a");
  link.href = url; link.download = `sporting-${game.opponent.toLowerCase().replace(/\s+/g, "-")}-${isoToLisbon(game.kickoff).date}.csv`; link.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

function Games() {
  const data = useData();
  const [editing, setEditing] = useState<Game | "new" | null>(null);
  return (
    <main className={`work${editing ? " with-panel" : ""}`}>
      <div className="list-side">
        <div className="work-head"><h1>{L("Jogos", "Games")}</h1><button className="btn small green" onClick={() => setEditing("new")}><Plus {...icon} />{L("Adicionar jogo", "Add game")}</button></div>
        <ul className="rows game-rows">
          {data.games.map((g) => {
            const n = data.applications.filter((a) => a.gameId === g.id && a.status !== "withdrawn").length;
            return <li key={g.id} className={editing !== "new" && editing?.id === g.id ? "on" : ""}><button onClick={() => setEditing(g)}>
              <span className="who"><strong>Sporting – {g.opponent}</strong><span>{g.competition}, {g.venue}</span></span>
              <span className="r-when">{shortDate(g.kickoff)}, {g.timeTbc ? L("por definir", "to be set") : time(g.kickoff)}</span>
              <span className="r-area">{g.handledBy ? "" : `${n} ${L(n === 1 ? "pedido" : "pedidos", n === 1 ? "request" : "requests")}`}</span>
              <span className={`status ${gameState(g) === "open" ? "approved" : "withdrawn"}`}>{stateLabel(g)}</span>
            </button></li>;
          })}
        </ul>
      </div>
      {editing && <GameForm key={editing === "new" ? "new" : editing.id} g={editing === "new" ? null : editing} close={() => setEditing(null)} />}
    </main>
  );
}

function GameForm({ g, close }: { g: Game | null; close: () => void }) {
  const data = useData();
  const k = g ? isoToLisbon(g.kickoff) : { date: "", clock: "" };
  const dl = g ? isoToLisbon(g.deadline) : { date: "", clock: "18:00" };
  const [f, setF] = useState({
    opponent: g?.opponent ?? "", competition: g?.competition ?? "Liga Portugal", venue: g?.venue ?? "Estádio José Alvalade",
    date: k.date, clock: g?.timeTbc ? "" : k.clock, dDate: dl.date, dClock: dl.clock,
    open: g?.open ?? true, handledBy: g?.handledBy ?? "", ...(g?.capacity ?? { press: 40, photo: 16, broadcast: 12 }),
  });
  const [error, setError] = useState("");
  const set = (p: Partial<typeof f>) => { setF((x) => ({ ...x, ...p })); setError(""); };
  function save(e: FormEvent) {
    e.preventDefault();
    const external = f.handledBy.trim();
    if (!f.opponent.trim() || !f.competition.trim() || !f.venue.trim() || !f.date || (!external && (!f.dDate || !f.dClock)))
      return setError(L("Preencha adversário, competição, recinto, data e prazo", "Fill in opponent, competition, venue, date and deadline"));
    const kickoff = lisbonToIso(f.date, f.clock || "12:00");
    const deadline = f.dDate && f.dClock ? lisbonToIso(f.dDate, f.dClock) : kickoff;
    if (!external && deadline >= kickoff) return setError(L("O prazo tem de ser antes do jogo", "The deadline must be before the game"));
    if (g && external && !g.handledBy && data.applications.some((a) => a.gameId === g.id && isLive(a)))
      return setError(L("Este jogo já tem pedidos ativos. Recuse-os antes de passar a acreditação para outra entidade", "This game already has active requests. Decline them before handing accreditation to someone else"));
    if (g) for (const c of CATEGORIES) if (f[c] < taken(data, g.id, c))
      return setError(`${category(c)}: ${L("já há", "there are already")} ${taken(data, g.id, c)} ${L("aprovados", "approved")}`);
    saveGame({ id: g?.id, opponent: f.opponent.trim(), competition: f.competition.trim(), venue: f.venue.trim(), kickoff, timeTbc: !f.clock, deadline, open: f.open,
      handledBy: external || undefined, capacity: { press: f.press, photo: f.photo, broadcast: f.broadcast } });
    close();
  }
  return (
    <section className="panel" aria-label={L("Jogo", "Game")}>
      <header><h2>{g ? `Sporting – ${g.opponent}` : L("Novo jogo", "New game")}</h2><button className="icon-btn" aria-label={L("Fechar", "Close")} onClick={close}><X {...icon} /></button></header>
      <form onSubmit={save} noValidate>
        <Field label={L("Adversário", "Opponent")}><input value={f.opponent} maxLength={60} onChange={(e) => set({ opponent: e.target.value })} /></Field>
        <Field label={L("Competição", "Competition")}><input value={f.competition} maxLength={60} onChange={(e) => set({ competition: e.target.value })} /></Field>
        <Field label={L("Recinto", "Venue")}><input value={f.venue} maxLength={60} onChange={(e) => set({ venue: e.target.value })} /></Field>
        <div className="two">
          <Field label={L("Data", "Date")}><input type="date" value={f.date} onChange={(e) => set({ date: e.target.value })} /></Field>
          <Field label={L("Hora", "Kick-off")} hint={L("Vazio se por definir", "Empty if not set")}><input type="time" value={f.clock} onChange={(e) => set({ clock: e.target.value })} /></Field>
          <Field label={L("Pedidos até", "Requests until")}><input type="date" value={f.dDate} onChange={(e) => set({ dDate: e.target.value })} /></Field>
          <Field label={L("Hora limite", "Deadline time")}><input type="time" value={f.dClock} onChange={(e) => set({ dClock: e.target.value })} /></Field>
        </div>
        <div className="three">{CATEGORIES.map((c) => <Field key={c} label={category(c)}><input type="number" min={0} max={999} value={f[c]} onChange={(e) => set({ [c]: Math.min(999, Math.max(0, Math.floor(Number(e.target.value)) || 0)) })} /></Field>)}</div>
        <Field label={L("Acreditação tratada por", "Accreditation handled by")} optional hint={L("Por exemplo UEFA. O site deixa de aceitar pedidos para este jogo", "For example UEFA. The site stops taking requests for this game")}><input value={f.handledBy} maxLength={40} onChange={(e) => set({ handledBy: e.target.value })} /></Field>
        <label className="check"><input type="checkbox" checked={f.open} onChange={(e) => set({ open: e.target.checked })} />{L("Aceitar pedidos no site", "Take requests on the site")}</label>
        {error && <p className="error" role="alert">{error}</p>}
        <div className="decide"><button className="btn green">{L("Guardar", "Save")}</button><button type="button" className="btn" onClick={close}>{L("Cancelar", "Cancel")}</button></div>
      </form>
    </section>
  );
}
