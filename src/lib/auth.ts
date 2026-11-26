import { createHmac, timingSafeEqual } from "crypto";
import { cookies } from "next/headers";

export const ACCESS_COOKIE = "ssi_access";
const COOKIE_MAX_AGE = 60 * 60 * 24 * 30; // 30 days

function getSecrets() {
  const password = process.env.APP_ACCESS_PASSWORD;
  const secret = process.env.APP_ACCESS_SECRET || process.env.APP_ACCESS_PASSWORD;

  if (!password) {
    throw new Error("APP_ACCESS_PASSWORD is not configured");
  }
  if (!secret) {
    throw new Error("APP_ACCESS_SECRET or APP_ACCESS_PASSWORD must be configured");
  }

  return { password, secret };
}

export function createAccessToken(): string {
  const { password, secret } = getSecrets();
  return createHmac("sha256", secret).update(`ssi:${password}`).digest("hex");
}

export function verifyAccessToken(token: string | undefined | null): boolean {
  if (!token) return false;
  try {
    const expected = createAccessToken();
    const a = Buffer.from(token);
    const b = Buffer.from(expected);
    if (a.length !== b.length) return false;
    return timingSafeEqual(a, b);
  } catch {
    return false;
  }
}

export function verifyPassword(input: string): boolean {
  try {
    const { password } = getSecrets();
    const a = Buffer.from(input);
    const b = Buffer.from(password);
    if (a.length !== b.length) return false;
    return timingSafeEqual(a, b);
  } catch {
    return false;
  }
}

export async function isAuthenticated(): Promise<boolean> {
  const jar = await cookies();
  return verifyAccessToken(jar.get(ACCESS_COOKIE)?.value);
}

export async function requireAuth(): Promise<void> {
  const ok = await isAuthenticated();
  if (!ok) {
    throw new Error("Unauthorized");
  }
}

export function accessCookieOptions(token: string) {
  return {
    name: ACCESS_COOKIE,
    value: token,
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax" as const,
    path: "/",
    maxAge: COOKIE_MAX_AGE,
  };
}
