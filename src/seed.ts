import { isoToLisbon, lisbonToIso } from "./i18n";
import type { Application, CardType, Category, Data, Game, MediaType, Status } from "./types";

const cap = (press: number, photo: number, broadcast: number) => ({ press, photo, broadcast });
const venue = "Estádio José Alvalade";
// Real home fixtures as listed on 27 Dec 2026. Deadlines and capacities are placeholders.
const games: Game[] = [
  { id: "g1", opponent: "Santa Clara", competition: "Liga Portugal", venue, kickoff: "2027-01-02T20:30:00Z", timeTbc: false, deadline: "2026-12-31T18:00:00Z", open: true, capacity: cap(10, 8, 6) },
  { id: "g2", opponent: "Estrela da Amadora", competition: "Liga Portugal", venue, kickoff: "2027-01-16T20:30:00Z", timeTbc: false, deadline: "2027-01-14T18:00:00Z", open: true, capacity: cap(40, 16, 12) },
  { id: "g3", opponent: "FC Barcelona", competition: "Champions League", venue, kickoff: "2027-01-20T20:00:00Z", timeTbc: false, deadline: "2027-01-13T18:00:00Z", open: false, handledBy: "UEFA", capacity: cap(0, 0, 0) },
  { id: "g4", opponent: "Rio Ave", competition: "Liga Portugal", venue, kickoff: "2027-02-06T12:00:00Z", timeTbc: true, deadline: "2027-02-04T18:00:00Z", open: true, capacity: cap(40, 16, 12) },
  { id: "g5", opponent: "Famalicão", competition: "Liga Portugal", venue, kickoff: "2027-02-20T12:00:00Z", timeTbc: true, deadline: "2027-02-18T18:00:00Z", open: false, capacity: cap(40, 16, 12) },
];

const WEEK = 7 * 864e5;
/** Once no sample game takes requests any more, moves them all on by whole weeks so the demo never runs dry. */
function currentGames(now: number): Game[] {
  const deadlines = games.filter((g) => g.open).map((g) => new Date(g.deadline).getTime());
  if (now < Math.max(...deadlines)) return games;
  const shift = Math.ceil((now - Math.min(...deadlines)) / WEEK) * WEEK;
  const move = (iso: string) => {
    const { date, clock } = isoToLisbon(iso);
    return lisbonToIso(new Date(new Date(`${date}T00:00:00Z`).getTime() + shift).toISOString().slice(0, 10), clock);
  };
  return games.map((g) => ({ ...g, kickoff: move(g.kickoff), deadline: move(g.deadline) }));
}

// Invented people and outlets.
type Row = [string, string, MediaType, Category, CardType, Status, number, string?];
const rows: Row[] = [
  ["Marta Quintela", "Jornal do Lumiar", "newspaper", "press", "ccpj", "approved", 98],
  ["Rui Salgueiro", "Jornal do Lumiar", "newspaper", "photo", "ccpj", "approved", 97],
  ["Inês Barradas", "Rádio Campo Grande", "radio", "broadcast", "ccpj", "approved", 92],
  ["Tomás Vilhena", "Rádio Campo Grande", "radio", "broadcast", "ccpj", "approved", 92],
  ["Helena Prates", "Agência Atlântica", "agency", "press", "ccpj", "approved", 88],
  ["Duarte Lobato", "Agência Atlântica", "agency", "photo", "ccpj", "approved", 87],
  ["Carolina Mestre", "Canal Segunda Parte", "tv", "broadcast", "ccpj", "approved", 81],
  ["Nuno Farrobo", "Golo de Letra", "online", "press", "ccpj", "approved", 76],
  ["Beatriz Amarelo", "Tribuna do Norte", "newspaper", "press", "ccpj", "approved", 74],
  ["Oliver Hartwell", "Lisbon Football Weekly", "online", "press", "aips", "approved", 70],
  ["Sofia Carrilho", "Correio da Linha", "newspaper", "press", "ccpj", "approved", 66],
  ["Pedro Valadas", "Bancada Sul", "online", "press", "letter", "declined", 64, "Sem carteira profissional nem carta do órgão de comunicação"],
  ["Gonçalo Teixo", "Freelancer", "freelance", "photo", "letter", "info", 60, "Pode enviar o nome do órgão que vai publicar as fotografias?"],
  ["Leonor Pimentão", "Açores Hoje", "newspaper", "press", "ccpj", "pending", 52],
  ["Hugo Marcelino", "Açores Hoje", "newspaper", "photo", "ccpj", "pending", 52],
  ["Vasco Reguengo", "Rádio Ilha Verde", "radio", "broadcast", "ccpj", "pending", 47],
  ["Joana Sobreiro", "Golo de Letra", "online", "photo", "ccpj", "pending", 41],
  ["Emil Lindqvist", "Nordisk Fotboll", "online", "press", "aips", "pending", 36],
  ["Catarina Moita", "Canal Segunda Parte", "tv", "broadcast", "ccpj", "pending", 33],
  ["Miguel Fontainhas", "Canal Segunda Parte", "tv", "broadcast", "ccpj", "pending", 33],
  ["Rita Cordovil", "Verde e Letras", "online", "press", "letter", "pending", 27],
  ["André Pestana", "Correio da Linha", "newspaper", "photo", "ccpj", "pending", 22],
  ["Filipa Noronha", "Meia Volta", "online", "press", "ccpj", "pending", 15],
  ["Samuel Queirós", "Tribuna do Norte", "newspaper", "press", "ccpj", "pending", 9],
  ["Daniela Vergueiro", "Freelancer", "freelance", "photo", "ccpj", "pending", 4],
];
const early: [number, Status][] = [[0, "pending"], [1, "pending"], [4, "pending"], [7, "pending"], [9, "pending"], [2, "pending"]];

const slug = (s: string) => s.normalize("NFD").replace(/[^a-zA-Z ]/g, "").toLowerCase().trim().replace(/ +/g, ".");
const CODES = "ACDEFGHJKLMNPQRTUVWXY34679";
export function passCode(random: () => number = Math.random) {
  return "SCP-" + Array.from({ length: 6 }, () => CODES[Math.floor(random() * CODES.length)]).join("");
}

export function seed(): Data {
  const now = Date.now();
  let n = 7;
  const rnd = () => ((n = (n * 16807) % 2147483647) / 2147483647); // fixed, so the demo is the same every time
  const make = (r: Row, i: number, gameId: string, id: string, status: Status, hours: number): Application => {
    const at = new Date(now - hours * 3600e3).toISOString();
    const decided = new Date(now - (hours * 3600e3) / 2).toISOString();
    return {
      id, gameId, name: r[0], outlet: r[1], mediaType: r[2], category: r[3], cardType: r[4],
      email: `${slug(r[0])}@example.com`, phone: `+351 910 000 ${String(100 + i)}`,
      cardNumber: r[4] === "letter" ? "" : r[4] === "aips" ? `PT-${20410 + i * 7}` : String(5120 + i * 83),
      pressConference: r[3] !== "photo", mixedZone: r[3] === "broadcast" || i % 3 === 0,
      plate: r[3] === "broadcast" && r[2] === "tv" ? `AB-${10 + i}-CD` : "", notes: "",
      status, submittedAt: at,
      decidedAt: status === "approved" || status === "declined" ? decided : undefined,
      reason: status === "declined" ? r[7] : undefined,
      passCode: status === "approved" ? passCode(rnd) : undefined,
      messages: status === "info" ? [{ from: "staff", text: r[7]!, at: decided }] : [],
    };
  };
  return {
    games: currentGames(now),
    applications: [
      ...rows.map((r, i) => make(r, i, "g1", `a${i + 1}`, r[5], r[6])),
      ...early.map(([i, s], k) => make(rows[i], i, "g2", `b${k + 1}`, s, 20 - k * 3)),
    ],
    profile: null, mine: [],
  };
}
