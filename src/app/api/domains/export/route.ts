import { NextRequest, NextResponse } from "next/server";
import { asc } from "drizzle-orm";
import { db } from "@/db";
import { filterDomainsTable } from "@/db/schema";
import { ensureSeeded } from "@/db/seed";

export async function GET(request: NextRequest) {
  try {
    await ensureSeeded();

    const { searchParams } = new URL(request.url);
    const format = searchParams.get("format") === "hosts" ? "hosts" : "adguard";

    const domains = await db
      .select()
      .from(filterDomainsTable)
      .orderBy(asc(filterDomainsTable.ruleType), asc(filterDomainsTable.domain));

    const header = [
      `! Title: BersihGuard Filter List (${format.toUpperCase()})`,
      `! Generated: ${new Date().toISOString()}`,
      `! Total Rules: ${domains.length}`,
      "",
    ];

    const lines = domains.map((item) => {
      if (format === "hosts") {
        if (item.ruleType === "allow") {
          return `# WHITELIST: ${item.domain} (${item.notes})`;
        }
        return `0.0.0.0 ${item.domain} # ${item.category}`;
      }

      if (item.ruleType === "allow") {
        return `@@||${item.domain}^`;
      }
      return `||${item.domain}^`;
    });

    const content = [...header, ...lines].join("\n");
    const filename =
      format === "hosts" ? "bersihguard-hosts.txt" : "bersihguard-adguard.txt";

    return new NextResponse(content, {
      status: 200,
      headers: {
        "Content-Type": "text/plain; charset=utf-8",
        "Content-Disposition": `attachment; filename="${filename}"`,
        "Cache-Control": "no-store",
      },
    });
  } catch (error) {
    console.error("GET /api/domains/export error:", error);
    return NextResponse.json(
      { error: "Gagal mengekspor daftar filter." },
      { status: 500 }
    );
  }
}
