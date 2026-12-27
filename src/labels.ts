import { L } from "./i18n";
import type { CardType, Category, MediaType, Role, Status } from "./types";
export const CATEGORIES: Category[] = ["press", "photo", "broadcast"];
export const MEDIA: MediaType[] = ["newspaper", "online", "radio", "tv", "agency", "freelance"];
export const CARDS: CardType[] = ["ccpj", "aips", "letter"];
export const category = (c: Category) => ({
  press: L("Tribuna de imprensa", "Press box"), photo: L("Fotografia junto à linha", "Pitchside photo"), broadcast: L("TV e rádio", "TV and radio"),
})[c];
export const ROLES: Role[] = ["writer", "photographer", "videographer", "commentator", "technician"];
export const role = (r: Role) => ({
  writer: L("Jornalista", "Journalist"), photographer: L("Fotografia", "Photographer"), videographer: L("Vídeo", "Videographer"),
  commentator: L("Rádio e comentário", "Radio and commentary"), technician: L("Técnica", "Technician"),
})[r];
export const roleHint = (r: Role) => ({
  writer: L("Escreve a partir da tribuna de imprensa", "Writes from the press box"),
  photographer: L("Fotografa junto à linha, com colete", "Shoots from the line, with a bib"),
  videographer: L("Filma para televisão ou online", "Films for television or online"),
  commentator: L("Relata ou comenta em direto", "Reports or commentates live"),
  technician: L("Trata do som, da imagem ou da ligação", "Handles sound, picture or the link"),
})[r];
/** Each role works from one area, and places are counted by area. */
export const areaFor = (r: Role): Category => (r === "writer" ? "press" : r === "photographer" ? "photo" : "broadcast");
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
export const myStatus = (s: Status) => (s === "pending" ? L("Pendente", "Pending") : s === "info" ? L("Falta a sua resposta", "Needs your reply") : status(s));
