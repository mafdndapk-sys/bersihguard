import { NextRequest, NextResponse } from "next/server";
import { eq } from "drizzle-orm";
import { db } from "@/db";
import { filterDomainsTable } from "@/db/schema";
import { isAdminAuthenticated } from "@/lib/admin-auth";
import { generateNextCode } from "@/lib/id-generator";
import {
  isValidDomain,
  normalizeDomain,
  sanitizeText,
  VALID_CATEGORIES,
} from "@/lib/validators";

export async function POST(request: NextRequest) {
  const authed = await isAdminAuthenticated();
  if (!authed) {
    return NextResponse.json({ error: "Akses ditolak." }, { status: 401 });
  }

  try {
    const body = (await request.json()) as {
      domain?: string;
      category?: string;
      notes?: string;
    };

    const domain = normalizeDomain(body.domain ?? "");
    const category = (body.category ?? "ads").trim().toLowerCase();
    const notes = sanitizeText(body.notes ?? "", 180);

    if (!isValidDomain(domain)) {
      return NextResponse.json(
        { error: "Format domain tidak valid (contoh: ads.example.com)." },
        { status: 400 }
      );
    }

    if (!(VALID_CATEGORIES as readonly string[]).includes(category)) {
      return NextResponse.json(
        { error: "Kategori tidak valid." },
        { status: 400 }
      );
    }

    const existing = await db
      .select({ id: filterDomainsTable.id })
      .from(filterDomainsTable)
      .where(eq(filterDomainsTable.domain, domain))
      .limit(1);

    if (existing.length > 0) {
      return NextResponse.json(
        { error: `Domain "${domain}" sudah terdaftar di kamus.` },
        { status: 409 }
      );
    }

    const code = await generateNextCode("domain");
    const ruleType = category === "whitelist" ? "allow" : "block";

    const [created] = await db
      .insert(filterDomainsTable)
      .values({
        code,
        domain,
        category,
        ruleType,
        notes: notes || (ruleType === "allow" ? "Domain diizinkan" : "Domain iklan/pelacak"),
      })
      .returning();

    return NextResponse.json({ domain: created }, { status: 201 });
  } catch (error) {
    console.error("POST /api/admin/domains error:", error);
    return NextResponse.json(
      { error: "Gagal menambahkan domain." },
      { status: 500 }
    );
  }
}

export async function DELETE(request: NextRequest) {
  const authed = await isAdminAuthenticated();
  if (!authed) {
    return NextResponse.json({ error: "Akses ditolak." }, { status: 401 });
  }

  try {
    const { searchParams } = new URL(request.url);
    const id = Number(searchParams.get("id"));
    if (!Number.isInteger(id) || id <= 0) {
      return NextResponse.json({ error: "ID domain tidak valid." }, { status: 400 });
    }

    await db.delete(filterDomainsTable).where(eq(filterDomainsTable.id, id));
    return NextResponse.json({ deleted: true });
  } catch (error) {
    console.error("DELETE /api/admin/domains error:", error);
    return NextResponse.json(
      { error: "Gagal menghapus domain." },
      { status: 500 }
    );
  }
}
