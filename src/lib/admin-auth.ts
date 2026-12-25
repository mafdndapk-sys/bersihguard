import { createHmac, timingSafeEqual } from "node:crypto";
import { cookies } from "next/headers";

const COOKIE_NAME = "bersihguard_admin_session";

function getAdminPin(): string {
  return process.env.ADMIN_PIN?.trim() || "";
}

function getSigningSecret(): string | null {
  const pin = getAdminPin();
  if (!pin) return null;
  const dbHint = process.env.DATABASE_URL || "";
  return createHmac("sha256", "bersihguard-session-salt-v2")
    .update(`${pin}:${dbHint}`)
    .digest("hex");
}

export function verifyPin(inputPin: string): boolean {
  const expected = getAdminPin();
  if (!expected || !inputPin) return false;

  const a = Buffer.from(inputPin.trim(), "utf8");
  const b = Buffer.from(expected, "utf8");
  if (a.length !== b.length) return false;
  return timingSafeEqual(a, b);
}

export function createSessionToken(): string {
  const secret = getSigningSecret();
  if (!secret) {
    throw new Error("ADMIN_PIN belum dikonfigurasi.");
  }
  const issuedAt = String(Date.now());
  const sig = createHmac("sha256", secret).update(issuedAt).digest("hex");
  return `${issuedAt}.${sig}`;
}

export function verifySessionToken(token: string | undefined): boolean {
  const secret = getSigningSecret();
  if (!token || !secret) return false;

  const parts = token.split(".");
  if (parts.length !== 2) return false;

  const [issuedAt, sig] = parts;
  const issuedMs = Number.parseInt(issuedAt, 10);
  if (Number.isNaN(issuedMs)) return false;

  // Sesi berlaku maksimal 12 jam
  if (Date.now() - issuedMs > 12 * 60 * 60 * 1000) return false;

  const expectedSig = createHmac("sha256", secret)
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
