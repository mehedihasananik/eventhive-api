export type Role = "attendee" | "organizer";

export const USER_ROLE = {
  attendee: "attendee",
  organizer: "organizer",
} as const;

export interface JwtAuthPayload {
  id: number;
  role: Role;
}