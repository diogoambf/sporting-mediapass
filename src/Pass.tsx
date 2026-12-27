import qrcode from "qrcode-generator";
import { L, noon, shortDate, weekday } from "./i18n";
import { category, role } from "./labels";
import type { Application, MatchDay } from "./types";
import { Portrait } from "./ui";

function Qr({ value }: { value: string }) {
  const q = qrcode(0, "M"); q.addData(value); q.make();
  const n = q.getModuleCount();
  let d = "";
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) if (q.isDark(y, x)) d += `M${x} ${y}h1v1h-1z`;
  return <svg viewBox={`0 0 ${n} ${n}`} className="qr" shapeRendering="crispEdges" role="img" aria-label={L("Código QR do passe", "Pass QR code")}><path d={d} fill="currentColor" /></svg>;
}

type Holder = Pick<Application, "name" | "outlet" | "role" | "category" | "photo" | "pressConference" | "mixedZone"> & { passCode?: string };
export function Pass({ app, day }: { app: Holder; day: MatchDay }) {
  const extras = [app.pressConference && L("Conferência de imprensa", "Press conference"), app.mixedZone && L("Zona mista", "Mixed zone")].filter(Boolean);
  return (
    <article className="pass" aria-label={L("Passe de imprensa", "Media pass")}>
      <div className="hoops"><span className="slot" /></div>
      <div className="pass-body">
        <p className="pass-day">{shortDate(noon(day.date))}<small>{weekday(noon(day.date))}</small></p>
        <ul className="pass-games">{day.games.filter((g) => !g.handledBy).map((g, i) => <li key={i}><span>{g.time || L("a definir", "to be set")}</span>{g.sport}, {g.opponent}</li>)}</ul>
        <div className="pass-holder"><Portrait name={app.name} photo={app.photo} /><div><strong>{app.name}</strong><span>{app.outlet}</span><span>{role(app.role)}</span></div></div>
        <div className="pass-foot">
          <div><strong>{category(app.category)}</strong>{extras.map((e) => <span key={String(e)}>{e}</span>)}<span className="code">{app.passCode}</span></div>
          {app.passCode && <Qr value={app.passCode} />}
        </div>
        <p className="void">{L("Demonstração, não dá acesso aos recintos", "Demo, does not give access to the venues")}</p>
      </div>
    </article>
  );
}
