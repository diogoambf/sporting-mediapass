import "@fontsource-variable/archivo/wdth.css";
import "./styles.css";
import { useEffect, useReducer, useState } from "react";
import { createRoot } from "react-dom/client";
import { getLang, setLang } from "./i18n";
import { Public } from "./Public";
import { Staff } from "./Staff";

setLang(getLang());
const route = () => location.hash.replace(/^#\/?/, "").split("/");

function App() {
  const [path, setPath] = useState(route);
  const [, redraw] = useReducer((n: number) => n + 1, 0);
  useEffect(() => {
    const go = () => { setPath(route()); scrollTo(0, 0); };
    addEventListener("hashchange", go);
    return () => removeEventListener("hashchange", go);
  }, []);
  return path[0] === "staff" ? <Staff page={path[1] ?? ""} arg={path[2]} redraw={redraw} /> : <Public path={path} redraw={redraw} />;
}
createRoot(document.getElementById("root")!).render(<App />);
