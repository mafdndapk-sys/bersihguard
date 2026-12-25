import { createHmac, timingSafeEqual } from "node:crypto";
import { cookies } from "next/headers";

const COOKIE_NAME = "bersihguard_admin_session";

function getAdminPin(): string {
  return process.env.ADMIN_PIN || "";
}

function getSigningSecret(): string {
  const base = process.env.ADMIN_PIN || process.env.DATABASE_URL || "bersihguard-fallback";
  return createHmac("sha256", "bersihguard-session-salt").update(base).digest("hex");
}

export function verifyPin(inputPin: string): boolean {
  const expected = getAdminPin();
  if (!expected || !inputPin) return false;

  const a = Buffer.from(inputPin.trim(), "utf8");
  const b = Buffer.from(expected.trim(), "utf8");
  if (a.length !== b.length) return false;
  return timingSafeEqual(a, b);
}

export function createSessionToken(): string {
  const issuedAt = String(Date.now());
  const sig = createHmac("sha256", getSigningSecret()).update(issuedAt).digest("hex");
  return `${issuedAt}.${sig}`;
}

export function verifySessionToken(token: string | undefined): boolean {
  if (!token || !getAdminPin()) return false;
  const parts = token.split(".");
  if (parts.length !== 2) return false;

  const [issuedAt, sig] = parts;
  const issuedMs = Number.parseInt(issuedAt, 10);
  if (Number.isNaN(issuedMs)) return false;

  // Sesi berlaku 24 jam
  if (Date.now() - issuedMs > 24 * 60 * 60 * 1000) return false;

  const expectedSig = createHmac("sha256", getSigningSecret())
    .update(issuedAt)
    .digest("hex");

  const a = Buffer.from(sig, "utf8");
  const b = Buffer.from(expectedSig, "utf8");
  if (a.length !== b.length) return false;
  return timingSafeEqual(a, b);
}

export async function isAdminAuthenticated(): Promise<boolean> {
  const cookieStore = await cookies();
  const token = cookieStore.get(COOKIE_NAME)?.value;
  return verifySessionToken(token);
}

export function getAdminCookieName(): string {
  return COOKIE_NAME;
}
