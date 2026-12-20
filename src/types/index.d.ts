import type { JwtAuthPayload } from "./index.js";

declare global {
  namespace Express {
    interface Request {
      user?: JwtAuthPayload;
    }
  }
}

export {};