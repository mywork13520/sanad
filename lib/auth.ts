import { cookies } from "next/headers";
import { createHmac, scryptSync, timingSafeEqual, randomBytes } from "node:crypto";
import { one } from "./db";

export const SESSION_COOKIE = "sanad_session";
const secret = process.env.SESSION_SECRET || "sanad-dev-secret-change-me";

export type Session = {
  userId: number;
  name: string;
  email: string;
  role: "admin" | "dispatcher" | "technician";
  locale: "en" | "ar";
};

export function hashPassword(password: string) {
  const salt = randomBytes(16).toString("hex");
  const hash = scryptSync(password, salt, 64).toString("hex");
  return `${salt}:${hash}`;
}

export function verifyPassword(password: string, stored: string) {
  const [salt, hash] = stored.split(":");
  if (!salt || !hash) return false;
  const test = scryptSync(password, salt, 64);
  const known = Buffer.from(hash, "hex");
  if (known.length !== test.length) return false;
  return timingSafeEqual(known, test);
}

function sign(payload: string) {
  return createHmac("sha256", secret).update(payload).digest("base64url");
}

export function encodeSession(s: Session) {
  const payload = Buffer.from(JSON.stringify(s)).toString("base64url");
  return `${payload}.${sign(payload)}`;
}

export function decodeSession(raw: string | undefined): Session | null {
  if (!raw) return null;
  const [payload, sig] = raw.split(".");
  if (!payload || !sig) return null;
  const expected = sign(payload);
  if (expected.length !== sig.length) return null;
  if (!timingSafeEqual(Buffer.from(expected), Buffer.from(sig))) return null;
  try {
    return JSON.parse(Buffer.from(payload, "base64url").toString()) as Session;
  } catch {
    return null;
  }
}

export async function getSession(): Promise<Session | null> {
  const store = await cookies();
  return decodeSession(store.get(SESSION_COOKIE)?.value);
}

export async function requireSession(): Promise<Session> {
  const s = await getSession();
  if (!s) throw new Error("UNAUTHENTICATED");
  return s;
}

export async function authenticate(email: string, password: string) {
  const user = await one<{ id: number; name_en: string; email: string; role: Session["role"]; password_hash: string }>(
    "SELECT id, name_en, email, role, password_hash FROM users WHERE lower(email) = lower($1) AND active = true",
    [email.trim()]
  );
  if (!user) return null;
  if (!verifyPassword(password, user.password_hash)) return null;
  return { userId: user.id, name: user.name_en, email: user.email, role: user.role, locale: "en" as const };
}
