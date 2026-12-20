import type { NextFunction, Request, Response } from "express";
import jwt from "jsonwebtoken";
import config from "../config/index.js";
import type { JwtAuthPayload, Role } from "../types/index.js";

const createAppError = (statusCode: number, message: string) => {
  const err = new Error(message) as Error & { statusCode: number };
  err.statusCode = statusCode;
  return err;
};

const auth = (...roles: Role[]) => {
  return (req: Request, _res: Response, next: NextFunction) => {
    try {
      const header = req.headers.authorization;
      if (!header) {
        throw createAppError(401, "Unauthorized access");
      }

      const token = header.startsWith("Bearer ")
        ? header.slice(7).trim()
        : header.trim();

      if (!token) {
        throw createAppError(401, "Unauthorized access");
      }

      const decoded = jwt.verify(token, config.jwt_secret) as JwtAuthPayload;
      if (!decoded?.id || !decoded?.role) {
        throw createAppError(401, "Invalid token payload");
      }

      (req as Request & { user?: JwtAuthPayload }).user = {
        id: Number(decoded.id),
        role: decoded.role,
      };

      if (roles.length > 0 && !roles.includes(decoded.role)) {
        throw createAppError(403, "Forbidden");
      }

      next();
    } catch (error) {
      next(error);
    }
  };
};

export default auth;