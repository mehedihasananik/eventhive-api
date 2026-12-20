import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import { pool } from "../../db/db.js";
import config from "../../config/index.js";
import type { Role } from "../../types/index.js";
import type { LoginPayload, SignupPayload } from "./auth.interface.js";

const createAppError = (statusCode: number, message: string) => {
  const err = new Error(message) as Error & { statusCode: number };
  err.statusCode = statusCode;
  return err;
};

const signupIntoDB = async (payload: SignupPayload) => {
  const name = payload.name?.trim();
  const email = payload.email?.trim().toLowerCase();
  const password = payload.password;
  const role: Role = payload.role ?? "attendee";

  if (!name || !email || !password) {
    throw createAppError(400, "Name, email, and password are required");
  }

  if (role !== "attendee" && role !== "organizer") {
    throw createAppError(400, "Role must be attendee or organizer");
  }

  const existing = await pool.query(
    "SELECT id FROM users WHERE email = $1",
    [email],
  );
  if ((existing.rowCount ?? 0) > 0) {
    throw createAppError(409, "Email already registered");
  }

  const hashedPassword = await bcrypt.hash(password, 10);

  const result = await pool.query(
    `INSERT INTO users (name, email, password, role)
     VALUES ($1, $2, $3, $4)
     RETURNING id, name, email, role, created_at, updated_at`,
    [name, email, hashedPassword, role],
  );

  return result.rows[0];
};

const loginIntoDB = async (payload: LoginPayload) => {
  const email = payload.email?.trim().toLowerCase();
  const password = payload.password;

  if (!email || !password) {
    throw createAppError(400, "Email and password are required");
  }

  const result = await pool.query(
    `SELECT id, name, email, password, role
     FROM users
     WHERE email = $1`,
    [email],
  );

  const user = result.rows[0];
  if (!user) {
    throw createAppError(401, "Invalid email or password");
  }

  const isMatch = await bcrypt.compare(password, user.password);
  if (!isMatch) {
    throw createAppError(401, "Invalid email or password");
  }

  const token = jwt.sign(
    { id: user.id, role: user.role },
    config.jwt_secret,
    { expiresIn: config.jwt_expires_in as jwt.SignOptions["expiresIn"] },
  );

  return {
    token,
    user: {
      id: user.id,
      name: user.name,
      email: user.email,
      role: user.role,
    },
  };
};

export const authService = {
  signupIntoDB,
  loginIntoDB,
};