import { cookies } from "next/headers";
import crypto from "crypto";

const SESSION_COOKIE = "rk_session";
const SESSION_MAX_AGE = 60 * 60 * 24 * 30; // 30 days

function getPassword(): string {
  return process.env.APP_PASSWORD || "changeme";
}

function hashToken(token: string): string {
  return crypto.createHash("sha256").update(token).digest("hex");
}

export function verifyPassword(password: string): boolean {
  return password === getPassword();
}

export function createSessionToken(): string {
  const token = crypto.randomBytes(32).toString("hex");
  return token;
}

export function getExpectedSessionHash(): string {
  // Session token is a hash of the password + a salt
  // Simple approach: valid session = hash of the current password
  return hashToken(getPassword());
}

export async function setSessionCookie(token: string): Promise<void> {
  const cookieStore = await cookies();
  cookieStore.set(SESSION_COOKIE, token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    maxAge: SESSION_MAX_AGE,
    path: "/",
  });
}

export async function clearSessionCookie(): Promise<void> {
  const cookieStore = await cookies();
  cookieStore.delete(SESSION_COOKIE);
}

export async function isAuthenticated(): Promise<boolean> {
  const cookieStore = await cookies();
  const session = cookieStore.get(SESSION_COOKIE);
  if (!session?.value) return false;
  return session.value === getExpectedSessionHash();
}
