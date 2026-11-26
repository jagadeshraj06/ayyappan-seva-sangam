/**
 * Edge-compatible auth helpers for proxy.ts (Web Crypto).
 * Keep in sync with token format in auth.ts.
 */

export const ACCESS_COOKIE = "ssi_access";

function getSecrets() {
  const password = process.env.APP_ACCESS_PASSWORD;
  const secret = process.env.APP_ACCESS_SECRET || process.env.APP_ACCESS_PASSWORD;
  if (!password || !secret) return null;
  return { password, secret };
}

async function hmacHex(secret: string, message: string): Promise<string> {
  const enc = new TextEncoder();
  const key = await crypto.subtle.importKey(
    "raw",
    enc.encode(secret),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign"]
  );
  const sig = await crypto.subtle.sign("HMAC", key, enc.encode(message));
  return Array.from(new Uint8Array(sig))
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("");
}

export async function createAccessTokenEdge(): Promise<string | null> {
  const secrets = getSecrets();
  if (!secrets) return null;
  return hmacHex(secrets.secret, `ssi:${secrets.password}`);
}

export function verifyAccessToken(token: string | undefined): boolean {
  // Sync wrapper used by proxy — compute expected via env at request time
  // Using a sync compare against precomputed isn't possible with Web Crypto async.
  // Proxy calls the async version below via an IIFE pattern — see proxy.
  // For sync API: we store a simple signed cookie verification that runs async in proxy.
  void token;
  return false;
}

export async function verifyAccessTokenAsync(
  token: string | undefined
): Promise<boolean> {
  if (!token) return false;
  const expected = await createAccessTokenEdge();
  if (!expected) return false;
  if (token.length !== expected.length) return false;
  let mismatch = 0;
  for (let i = 0; i < token.length; i++) {
    mismatch |= token.charCodeAt(i) ^ expected.charCodeAt(i);
  }
  return mismatch === 0;
}
