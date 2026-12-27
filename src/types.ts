export type Category = "press" | "photo" | "broadcast";
export type Status = "pending" | "info" | "approved" | "declined" | "withdrawn";
export type MediaType = "newspaper" | "online" | "radio" | "tv" | "agency" | "freelance";
export type CardType = "ccpj" | "aips" | "letter";

export interface Game {
  id: string;
  opponent: string;
  competition: string;
  venue: string;
  /** ISO. When timeTbc is true only the date is meaningful. */
  kickoff: string;
  timeTbc: boolean;
  deadline: string;
  open: boolean;
  /** Set when another body handles accreditation, so no requests are taken here. */
  handledBy?: string;
  capacity: Record<Category, number>;
}
export interface Profile {
  name: string; email: string; phone: string; outlet: string;
  mediaType: MediaType; cardType: CardType; cardNumber: string;
}
export interface Message { from: "staff" | "applicant"; text: string; at: string }
export interface Application extends Profile {
  id: string; gameId: string; category: Category;
  pressConference: boolean; mixedZone: boolean;
  plate: string; notes: string;
  status: Status; submittedAt: string; decidedAt?: string;
  reason?: string; passCode?: string; staffNote?: string;
  messages: Message[];
}
export interface Data {
  games: Game[]; applications: Application[];
  /** This visitor. A signed-in account replaces these two once there is a server. */
  profile: Profile | null; mine: string[];
}
