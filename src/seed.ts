import { lisbonToIso } from "./i18n";
import { areaFor } from "./labels";
import type { Application, CardType, Data, MatchDay, MediaType, Role, Status } from "./types";

const cap = (press: number, photo: number, broadcast: number) => ({ press, photo, broadcast });
const stadium = "Estádio José Alvalade", pavilion = "Pavilhão João Rocha";
const football = (opponent: string, time: string, competition = "Liga Portugal") => ({ sport: "Futebol", opponent, competition, venue: stadium, time });
const indoor = (sport: string, opponent: string, time: string) => ({ sport, opponent, competition: "Campeonato Nacional", venue: pavilion, time });
type Sample = Omit<MatchDay, "deadline"> & { until: [string, string] };
// Football fixtures are real, as listed on 27 Dec 2026. Pavilion games, deadlines and capacities are examples.
const days: Sample[] = [
  { id: "d1", date: "2026-12-28", games: [indoor("Futsal", "Leões de Porto Salvo", "18:00"), indoor("Andebol", "Águas Santas", "20:30")], until: ["2026-12-28", "14:00"], open: true, capacity: cap(12, 6, 6) },
  { id: "d2", date: "2027-01-02", games: [indoor("Voleibol", "Leixões", "15:00"), football("Santa Clara", "20:30")], until: ["2026-12-31", "18:00"], open: true, capacity: cap(10, 8, 6) },
  { id: "d3", date: "2027-01-16", games: [indoor("Hóquei em patins", "Óquei de Barcelos", "17:00"), football("Estrela da Amadora", "20:30")], until: ["2027-01-14", "18:00"], open: true, capacity: cap(40, 16, 12) },
  { id: "d4", date: "2027-01-20", games: [{ ...football("FC Barcelona", "20:00", "Champions League"), handledBy: "UEFA" }], until: ["2027-01-13", "18:00"], open: false, capacity: cap(0, 0, 0) },
  { id: "d5", date: "2027-02-06", games: [indoor("Basquetebol", "Oliveirense", "16:00"), football("Rio Ave", "")], until: ["2027-02-04", "18:00"], open: true, capacity: cap(40, 16, 12) },
  { id: "d6", date: "2027-02-20", games: [football("Famalicão", "")], until: ["2027-02-18", "18:00"], open: false, capacity: cap(40, 16, 12) },
];

const DAY = 864e5;
/** Once no sample day takes requests any more, moves them all on by whole weeks so the demo never runs dry. */
function currentDays(now: number): MatchDay[] {
  const deadlines = days.filter((d) => d.open).map((d) => new Date(lisbonToIso(...d.until)).getTime());
  const shift = now < Math.max(...deadlines) ? 0 : Math.ceil((now - Math.min(...deadlines)) / (7 * DAY)) * 7 * DAY;
  const move = (date: string) => new Date(Date.parse(date) + shift).toISOString().slice(0, 10);
  return days.map(({ until, ...d }) => ({ ...d, date: move(d.date), deadline: lisbonToIso(move(until[0]), until[1]) }));
}

// Invented people and outlets.
type Row = [string, string, MediaType, Role, CardType, Status, number, string?];
const rows: Row[] = [
  ["Marta Quintela", "Jornal do Lumiar", "newspaper", "writer", "ccpj", "approved", 98],
  ["Rui Salgueiro", "Jornal do Lumiar", "newspaper", "photographer", "ccpj", "approved", 97],
  ["Inês Barradas", "Rádio Campo Grande", "radio", "commentator", "ccpj", "approved", 92],
  ["Tomás Vilhena", "Rádio Campo Grande", "radio", "commentator", "ccpj", "approved", 92],
  ["Helena Prates", "Agência Atlântica", "agency", "writer", "ccpj", "approved", 88],
  ["Duarte Lobato", "Agência Atlântica", "agency", "photographer", "ccpj", "approved", 87],
  ["Carolina Mestre", "Canal Segunda Parte", "tv", "videographer", "ccpj", "approved", 81],
  ["Nuno Farrobo", "Golo de Letra", "online", "writer", "ccpj", "approved", 76],
  ["Beatriz Amarelo", "Tribuna do Norte", "newspaper", "writer", "ccpj", "approved", 74],
  ["Oliver Hartwell", "Lisbon Football Weekly", "online", "writer", "aips", "approved", 70],
  ["Sofia Carrilho", "Correio da Linha", "newspaper", "writer", "ccpj", "approved", 66],
  ["Pedro Valadas", "Bancada Sul", "online", "writer", "letter", "declined", 64, "Sem carteira profissional nem carta do órgão de comunicação"],
  ["Gonçalo Teixo", "Freelancer", "freelance", "photographer", "letter", "info", 60, "Pode enviar o nome do órgão que vai publicar as fotografias?"],
  ["Leonor Pimentão", "Açores Hoje", "newspaper", "writer", "ccpj", "pending", 52],
  ["Hugo Marcelino", "Açores Hoje", "newspaper", "photographer", "ccpj", "pending", 52],
  ["Vasco Reguengo", "Rádio Ilha Verde", "radio", "commentator", "ccpj", "pending", 47],
  ["Joana Sobreiro", "Golo de Letra", "online", "photographer", "ccpj", "pending", 41],
  ["Emil Lindqvist", "Nordisk Fotboll", "online", "writer", "aips", "pending", 36],
  ["Catarina Moita", "Canal Segunda Parte", "tv", "videographer", "ccpj", "pending", 33],
  ["Miguel Fontainhas", "Canal Segunda Parte", "tv", "videographer", "ccpj", "pending", 33],
  ["Rita Cordovil", "Verde e Letras", "online", "writer", "letter", "pending", 27],
  ["André Pestana", "Correio da Linha", "newspaper", "photographer", "ccpj", "pending", 22],
  ["Filipa Noronha", "Meia Volta", "online", "writer", "ccpj", "pending", 15],
  ["Samuel Queirós", "Tribuna do Norte", "newspaper", "writer", "ccpj", "pending", 9],
  ["Daniela Vergueiro", "Freelancer", "freelance", "photographer", "ccpj", "pending", 4],
];
// Row number and status of the people who also asked for the first day.
const firstDay: [number, Status][] = [[0, "approved"], [1, "approved"], [2, "approved"], [4, "pending"], [7, "pending"], [16, "pending"], [18, "pending"], [22, "pending"]];

const slug = (s: string) => s.normalize("NFD").replace(/[^a-zA-Z ]/g, "").toLowerCase().trim().replace(/ +/g, ".");
const CODES = "ACDEFGHJKLMNPQRTUVWXY34679";
export function passCode(random: () => number = Math.random) {
  return "SCP-" + Array.from({ length: 6 }, () => CODES[Math.floor(random() * CODES.length)]).join("");
}

export function seed(): Data {
  const now = Date.now();
  let n = 7;
  const rnd = () => ((n = (n * 16807) % 2147483647) / 2147483647); // fixed, so the demo is the same every time
  const make = (r: Row, i: number, dayId: string, id: string, status: Status, hours: number): Application => {
    const at = new Date(now - hours * 3600e3).toISOString();
    const decided = new Date(now - (hours * 3600e3) / 2).toISOString();
    const [name, outlet, mediaType, role, cardType] = r;
    const category = areaFor(role);
    return {
      id, memberId: slug(name), dayId, name, outlet, mediaType, role, cardType, category,
      email: `${slug(name)}@example.com`, phone: `+351 910 000 ${String(100 + i)}`,
      cardNumber: cardType === "letter" ? "" : cardType === "aips" ? `PT-${20410 + i * 7}` : String(5120 + i * 83),
      document: cardType === "letter" ? undefined : "cartao.pdf",
      pressConference: category !== "photo", mixedZone: category === "broadcast" || i % 3 === 0,
      plate: role === "videographer" ? `AB-${10 + i}-CD` : "", notes: "",
      status, submittedAt: at,
      decidedAt: status === "approved" || status === "declined" ? decided : undefined,
      reason: status === "declined" ? r[7] : undefined,
      passCode: status === "approved" ? passCode(rnd) : undefined,
      messages: status === "info" ? [{ from: "staff", text: r[7]!, at: decided }] : [],
    };
  };
  return {
    days: currentDays(now),
    applications: [
      ...firstDay.map(([i, s], k) => make(rows[i], i, "d1", `b${k + 1}`, s, 20 - k * 2)),
      ...rows.map((r, i) => make(r, i, "d2", `a${i + 1}`, r[5], r[6])),
    ],
    member: null, draft: null,
  };
}
