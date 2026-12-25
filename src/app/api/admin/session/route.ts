import { NextRequest, NextResponse } from "next/server";
import {
  createSessionToken,
  getAdminCookieName,
  isAdminAuthenticated,
  verifyPin,
} from "@/lib/admin-auth";
import {
  checkRateLimit,
  getClientIp,
  resetRateLimit,
} from "@/lib/rate-limit";

export async function GET() {
  const authenticated = await isAdminAuthenticated();
  return NextResponse.json({ authenticated });
}

export async function POST(request: NextRequest) {
  const ip = getClientIp(request.headers);
  const rateKey = `admin-login:${ip}`;

  const limit = checkRateLimit(rateKey, {
    maxAttempts: 5,
    windowMs: 60 * 1000,
    blockMs: 5 * 60 * 1000,
  });

  if (!limit.allowed) {
    return NextResponse.json(
      {
        error: `Terlalu banyak percobaan PIN. Coba lagi dalam ${limit.retryAfterSec} detik.`,
      },
      { status: 429 }
    );
  }

  try {
    const body = (await request.json()) as { pin?: string };
    const pin = typeof body.pin === "string" ? body.pin : "";

    if (!verifyPin(pin)) {
      return NextResponse.json(
        { error: "PIN Admin salah atau belum dikonfigurasi." },
        { status: 401 }
      );
    }

    resetRateLimit(rateKey);
    const token = createSessionToken();
    const response = NextResponse.json({ authenticated: true });
    response.cookies.set(getAdminCookieName(), token, {
      httpOnly: true,
      sameSite: "lax",
      secure: process.env.NODE_ENV === "production",
      path: "/",
      maxAge: 60 * 60 * 12,
    });

    return response;
  } catch {
    return NextResponse.json(
      { error: "Permintaan login tidak valid." },
      { status: 400 }
    );
  }
}

export async function DELETE() {
  const response = NextResponse.json({ authenticated: false });
  response.cookies.delete(getAdminCookieName());
  return response;
}
