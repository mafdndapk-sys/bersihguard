import { NextRequest, NextResponse } from "next/server";
import { desc, eq } from "drizzle-orm";
import { db } from "@/db";
import { dnsServersTable } from "@/db/schema";
import { isAdminAuthenticated } from "@/lib/admin-auth";
import { generateNextCode } from "@/lib/id-generator";
import { isValidDomain, normalizeDomain, sanitizeText } from "@/lib/validators";

export async function GET() {
  const authed = await isAdminAuthenticated();
  if (!authed) {
    return NextResponse.json({ error: "Akses ditolak." }, { status: 401 });
  }

  const servers = await db
    .select()
    .from(dnsServersTable)
    .orderBy(desc(dnsServersTable.isRecommended), dnsServersTable.id);
  return NextResponse.json({ servers });
}

export async function POST(request: NextRequest) {
  const authed = await isAdminAuthenticated();
  if (!authed) {
    return NextResponse.json({ error: "Akses ditolak." }, { status: 401 });
  }

  try {
    const body = (await request.json()) as {
      name?: string;
      hostname?: string;
      description?: string;
      isRecommended?: boolean;
    };

    const name = sanitizeText(body.name ?? "", 80);
    const hostname = normalizeDomain(body.hostname ?? "");
    const description = sanitizeText(body.description ?? "", 240);
    const isRecommended = Boolean(body.isRecommended);

    if (!name || !isValidDomain(hostname)) {
      return NextResponse.json(
        { error: "Nama dan alamat hostname DNS (contoh: dns.adguard-dns.com) wajib valid." },
        { status: 400 }
      );
    }

    const code = await generateNextCode("dns");

    if (isRecommended) {
      await db
        .update(dnsServersTable)
        .set({ isRecommended: false })
        .where(eq(dnsServersTable.isRecommended, true));
    }

    const [created] = await db
      .insert(dnsServersTable)
      .values({
        code,
        name,
        hostname,
        description: description || "Server Private DNS pemblokir iklan.",
        isRecommended,
        isActive: true,
      })
      .returning();

    return NextResponse.json({ server: created }, { status: 201 });
  } catch (error) {
    console.error("POST /api/admin/dns error:", error);
    return NextResponse.json(
      { error: "Gagal menambahkan server DNS." },
      { status: 500 }
    );
  }
}

export async function PATCH(request: NextRequest) {
  const authed = await isAdminAuthenticated();
  if (!authed) {
    return NextResponse.json({ error: "Akses ditolak." }, { status: 401 });
  }

  try {
    const body = (await request.json()) as {
      id?: number;
      isActive?: boolean;
      isRecommended?: boolean;
    };

    const id = Number(body.id);
    if (!Number.isInteger(id) || id <= 0) {
      return NextResponse.json({ error: "ID server tidak valid." }, { status: 400 });
    }

    if (body.isRecommended === true) {
      await db
        .update(dnsServersTable)
        .set({ isRecommended: false })
        .where(eq(dnsServersTable.isRecommended, true));
    }

    const updates: Partial<typeof dnsServersTable.$inferInsert> = {};
    if (typeof body.isActive === "boolean") updates.isActive = body.isActive;
    if (typeof body.isRecommended === "boolean") {
      updates.isRecommended = body.isRecommended;
    }

    const [updated] = await db
      .update(dnsServersTable)
      .set(updates)
      .where(eq(dnsServersTable.id, id))
      .returning();

    if (!updated) {
      return NextResponse.json({ error: "Server tidak ditemukan." }, { status: 404 });
    }

    return NextResponse.json({ server: updated });
  } catch (error) {
    console.error("PATCH /api/admin/dns error:", error);
    return NextResponse.json(
      { error: "Gagal memperbarui server DNS." },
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
      return NextResponse.json({ error: "ID tidak valid." }, { status: 400 });
    }

    await db.delete(dnsServersTable).where(eq(dnsServersTable.id, id));
    return NextResponse.json({ deleted: true });
  } catch (error) {
    console.error("DELETE /api/admin/dns error:", error);
    return NextResponse.json(
      { error: "Gagal menghapus server DNS." },
      { status: 500 }
    );
  }
}
