import { L } from "./i18n";
import type { CardType, Category, MediaType, Status } from "./types";
export const CATEGORIES: Category[] = ["press", "photo", "broadcast"];
export const MEDIA: MediaType[] = ["newspaper", "online", "radio", "tv", "agency", "freelance"];
export const CARDS: CardType[] = ["ccpj", "aips", "letter"];
export const category = (c: Category) => ({
  press: L("Tribuna de imprensa", "Press box"), photo: L("Fotógrafo no relvado", "Pitchside photo"), broadcast: L("TV e rádio", "TV and radio"),
})[c];
export const categoryHint = (c: Category) => ({
  press: L("Lugar com mesa para escrever", "A seat with a desk to write from"),
  photo: L("Posição junto à linha, com colete", "A position by the line, with a bib"),
  broadcast: L("Posição de comentário ou reportagem", "A commentary or reporting position"),
})[c];
export const media = (m: MediaType) => ({
  newspaper: L("Jornal ou revista", "Newspaper or magazine"), online: L("Online", "Online"), radio: L("Rádio", "Radio"),
  tv: L("Televisão", "Television"), agency: L("Agência", "Agency"), freelance: L("Freelancer", "Freelance"),
})[m];
export const card = (c: CardType) => ({
  ccpj: L("Carteira profissional de jornalista", "Portuguese press card (CCPJ)"), aips: L("Cartão AIPS", "AIPS card"),
  letter: L("Sem cartão, com carta do órgão", "No card, letter from the outlet"),
})[c];
export const status = (s: Status) => ({
  pending: L("Por decidir", "To review"), info: L("À espera de resposta", "Waiting for reply"), approved: L("Aprovado", "Approved"),
  declined: L("Recusado", "Declined"), withdrawn: L("Retirado", "Withdrawn"),
})[s];
/** The same states in the applicant's words. */
export const myStatus = (s: Status) => (s === "pending" ? L("Em análise", "In review") : s === "info" ? L("Falta a sua resposta", "Needs your reply") : status(s));
