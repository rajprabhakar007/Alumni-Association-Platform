import dotenv from "dotenv";

dotenv.config();

export const jwtSecret = process.env.JWT_SECRET;

if (!jwtSecret) {
  throw new Error("JWT_SECRET is required in environment variables.");
}
