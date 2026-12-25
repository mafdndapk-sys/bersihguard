import { NextRequest, NextResponse } from "next/server";
import { and, count, desc, eq, ilike, or, type SQL } from "drizzle-orm";
import { db } from "@/db";
import { filterDomainsTable } from "@/db/schema";
import { ensureSeeded } from "@/db/seed";
import { VALID_CATEGORIES } from "@/lib/validators";

export async function GET(request: NextRequest) {
  try {
    await ensureSeeded();

    const { searchParams } = new URL(request.url);
    const q = (searchParams.get("q") ?? "").trim();
    const category = (searchParams.get("category") ?? "all").trim().toLowerCase();
    const pageRaw = Number.parseInt(searchParams.get("page") ?? "1", 10);
    const limitRaw = Number.parseInt(searchParams.get("limit") ?? "8", 10);

    const page = Number.isNaN(pageRaw) || pageRaw < 1 ? 1 : pageRaw;
    const limit =
      Number.isNaN(limitRaw) || limitRaw < 1 ? 8 : Math.min(limitRaw, 50);
    const offset = (page - 1) * limit;

    const conditions: SQL[] = [];

    if (q.length > 0) {
      const pattern = `%${q}%`;
      const searchCond = or(
        ilike(filterDomainsTable.domain, pattern),
        ilike(filterDomainsTable.notes, pattern),
        ilike(filterDomainsTable.code, pattern)
      );
      if (searchCond) conditions.push(searchCond);
    }

    if (
      category !== "all" &&
      (VALID_CATEGORIES as readonly string[]).includes(category)
    ) {
      conditions.push(eq(filterDomainsTable.category, category));
    }

    const whereClause = conditions.length > 0 ? and(...conditions) : undefined;

    const [items, [totalRow]] = await Promise.all([
      db
        .select()
        .from(filterDomainsTable)
        .where(whereClause)
        .orderBy(desc(filterDomainsTable.id))
        .limit(limit)
        .offset(offset),
      db
        .select({ total: count() })
        .from(filterDomainsTable)
        .where(whereClause),
    ]);

    const total = totalRow?.total ?? 0;
    const totalPages = Math.max(1, Math.ceil(total / limit));

    return NextResponse.json({
      items,
      total,
      page,
      limit,
      totalPages,
    });
  } catch (error) {
    console.error("GET /api/domains error:", error);
    return NextResponse.json(
      { error: "Gagal memuat daftar domain filter." },
      { status: 500 }
    );
  }
}
