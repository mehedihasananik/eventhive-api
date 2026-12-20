import "dotenv/config";

const port = Number(process.env.PORT ?? 5000);
const databaseUrl = process.env.DATABASE_URL;
const jwtSecret = process.env.JWT_SECRET;
const jwtExpiresIn = process.env.JWT_EXPIRES_IN ?? "7d";

if (!databaseUrl) {
  throw new Error("DATABASE_URL is missing from environment variables");
}

if (!jwtSecret) {
  throw new Error("JWT_SECRET is missing from environment variables");
}

if (Number.isNaN(port) || port <= 0) {
  throw new Error("PORT must be a valid positive number");
}

export const env = {
  port,
  databaseUrl,
  jwtSecret,
  jwtExpiresIn,
} as const;