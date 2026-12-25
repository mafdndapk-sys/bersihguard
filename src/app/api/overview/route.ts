import { NextResponse } from "next/server";
import { count, desc, eq } from "drizzle-orm";
import { db } from "@/db";
import {
  dnsServersTable,
  filterDomainsTable,
  protectionChecksTable,
} from "@/db/schema";
import { ensureSeeded } from "@/db/seed";

export async function GET() {
  try {
    await ensureSeeded();

    const [dnsServers, [blockedCountRow], [whitelistCountRow], [checksCountRow]] =
      await Promise.all([
        db
          .select()
          .from(dnsServersTable)
          .where(eq(dnsServersTable.isActive, true))
          .orderBy(desc(dnsServersTable.isRecommended), dnsServersTable.id),
        db
          .select({ total: count() })
          .from(filterDomainsTable)
          .where(eq(filterDomainsTable.ruleType, "block")),
        db
          .select({ total: count() })
          .from(filterDomainsTable)
          .where(eq(filterDomainsTable.ruleType, "allow")),
        db.select({ total: count() }).from(protectionChecksTable),
      ]);

    return NextResponse.json({
      dnsServers,
      stats: {
        blockedDomains: blockedCountRow?.total ?? 0,
        whitelistedDomains: whitelistCountRow?.total ?? 0,
        totalChecks: checksCountRow?.total ?? 0,
      },
    });
  } catch (error) {
    console.error("GET /api/overview error:", error);
    return NextResponse.json(
      { error: "Gagal memuat ringkasan data dari database." },
      { status: 500 }
    );
  }
}
