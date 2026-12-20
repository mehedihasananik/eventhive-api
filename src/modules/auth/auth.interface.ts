import type { Role } from "../../types";

export interface SignupPayload {
  name: string;
  email: string;
  password: string;
  role?: Role | undefined;
}

export interface LoginPayload {
  email: string;
  password: string;
}