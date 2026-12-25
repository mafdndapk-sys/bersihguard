import { NextRequest, NextResponse } from "next/server";
import { desc } from "drizzle-orm";
import { db } from "@/db";
import { protectionChecksTable } from "@/db/schema";
import { generateNextCode } from "@/lib/id-generator";
import { isAdminAuthenticated } from "@/lib/admin-auth";
import { checkRateLimit, getClientIp } from "@/lib/rate-limit";
import { sanitizeText } from "@/lib/validators";

const VALID_STATUSES = ["protected", "partial", "unprotected"] as const;

export async function GET() {
  const authed = await isAdminAuthenticated();
  if (!authed) {
    return NextResponse.json({ error: "Akses ditolak." }, { status: 401 });
  }

  try {
    const checks = await db
      .select()
      .from(protectionChecksTable)
      .orderBy(desc(protectionChecksTable.id))
      .limit(20);

    return NextResponse.json({ checks });
  } catch (error) {
    console.error("GET /api/checks error:", error);
    return NextResponse.json(
      { error: "Gagal memuat riwayat tes proteksi." },
      { status: 500 }
    );
  }
}

export async function POST(request: NextRequest) {
  const ip = getClientIp(request.headers);
  const limit = checkRateLimit(`checks-post:${ip}`, {
    maxAttempts: 10,
    windowMs: 60 * 1000,
    blockMs: 2 * 60 * 1000,
  });

  if (!limit.allowed) {
    return NextResponse.json(
      {
        error: `Terlalu sering menjalankan tes. Tunggu ${limit.retryAfterSec} detik.`,
      },
      { status: 429 }
    );
  }

  try {
    const body = (await request.json()) as {
      status?: string;
      blockedCount?: number;
      totalTested?: number;
      deviceHint?: string;
    };

    const status = VALID_STATUSES.includes(
      body.status as (typeof VALID_STATUSES)[number]
    )
      ? (body.status as string)
      : "unprotected";

    const totalTested = Math.max(1, Math.min(Number(body.totalTested) || 1, 20));
    const blockedCount = Math.max(
      0,
      Math.min(Number(body.blockedCount) || 0, totalTested)
    );
    const deviceHint = sanitizeText(body.deviceHint || "Perangkat Umum", 60);

    const checkCode = await generateNextCode("check");

    const [created] = await db
      .insert(protectionChecksTable)
      .values({
        checkCode,
        status,
        blockedCount,
        totalTested,
        deviceHint,
      })
      .returning();

    return NextResponse.json({ check: created }, { status: 201 });
  } catch (error) {
    console.error("POST /api/checks error:", error);
    return NextResponse.json(
      { error: "Gagal menyimpan hasil tes proteksi." },
      { status: 500 }
    );
  }
}
