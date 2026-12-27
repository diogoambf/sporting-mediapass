export type Category = "press" | "photo" | "broadcast";
export type Role = "writer" | "photographer" | "videographer" | "commentator" | "technician";
export type Status = "pending" | "info" | "approved" | "declined" | "withdrawn";
export type MediaType = "newspaper" | "online" | "radio" | "tv" | "agency" | "freelance";
export type CardType = "ccpj" | "aips" | "letter";

export interface Game {
  sport: string;
  opponent: string;
  competition: string;
  venue: string;
  /** Lisbon time as HH:MM, or empty while it is not set. */
  time: string;
  /** Set when another body handles accreditation, so a request for the day does not cover this game. */
  handledBy?: string;
}
/** One request covers a whole day, whatever is played on it. */
export interface MatchDay {
  id: string;
  /** Lisbon date as YYYY-MM-DD. No two days share one. */
  date: string;
  games: Game[];
  deadline: string;
  open: boolean;
  capacity: Record<Category, number>;
}
/** What a media member fills in when registering and can edit later. */
export interface Profile {
  name: string; email: string; phone: string; outlet: string; mediaType: MediaType;
  role: Role;
  cardType: CardType; cardNumber: string;
  /** Small JPEG as a data URL. */
  photo?: string;
  /** File name only. The demo never keeps the document itself. */
  document?: string;
}
export interface Member extends Profile { id: string; termsAt: string }
export interface Message { from: "staff" | "applicant"; text: string; at: string }
/** Carries a copy of the profile, so an approved pass doesn't change under staff's feet. */
export interface Application extends Profile {
  id: string; memberId: string; dayId: string; category: Category;
  pressConference: boolean; mixedZone: boolean;
  plate: string; notes: string;
  status: Status; submittedAt: string; decidedAt?: string;
  reason?: string; passCode?: string; staffNote?: string;
  messages: Message[];
}
export interface Data {
  days: MatchDay[]; applications: Application[];
  /** The media member using this browser. Becomes a signed-in account once there is a server. */
  member: Member | null;
  /** A registration left half way. */
  draft: { step: number; values: Profile; accepted: boolean } | null;
}
