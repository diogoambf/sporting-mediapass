import qrcode from "qrcode-generator";
import { L, shortDate, time, weekday } from "./i18n";
import { category } from "./labels";
import type { Application, Game } from "./types";

function Qr({ value }: { value: string }) {
  const q = qrcode(0, "M"); q.addData(value); q.make();
  const n = q.getModuleCount();
  let d = "";
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) if (q.isDark(y, x)) d += `M${x} ${y}h1v1h-1z`;
  return <svg viewBox={`0 0 ${n} ${n}`} className="qr" shapeRendering="crispEdges" role="img" aria-label={L("Código QR do passe", "Pass QR code")}><path d={d} fill="currentColor" /></svg>;
}

type Holder = Pick<Application, "name" | "outlet" | "category" | "pressConference" | "mixedZone"> & { passCode?: string };
export function Pass({ app, game }: { app: Holder; game: Game }) {
  const extras = [app.pressConference && L("Conferência de imprensa", "Press conference"), app.mixedZone && L("Zona mista", "Mixed zone")].filter(Boolean);
  return (
    <article className="pass" aria-label={L("Passe de imprensa", "Media pass")}>
      <div className="hoops"><span className="slot" /></div>
      <div className="pass-body">
        <p className="pass-game">Sporting<br />{game.opponent}</p>
        <p className="pass-when">{weekday(game.kickoff)}, {shortDate(game.kickoff)}{game.timeTbc ? "" : `, ${time(game.kickoff)}`}<br />{game.venue}</p>
        <div className="pass-holder"><strong>{app.name}</strong><span>{app.outlet}</span></div>
        <div className="pass-foot">
          <div><strong>{category(app.category)}</strong>{extras.map((e) => <span key={String(e)}>{e}</span>)}<span className="code">{app.passCode}</span></div>
          <Qr value={app.passCode ?? ""} />
        </div>
        <p className="void">{L("Demonstração, não dá acesso ao estádio", "Demo, does not give access to the stadium")}</p>
      </div>
    </article>
  );
}
