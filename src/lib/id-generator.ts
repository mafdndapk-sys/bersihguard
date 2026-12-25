import { like, desc } from "drizzle-orm";
import { db } from "@/db";
import {
  dnsServersTable,
  filterDomainsTable,
  protectionChecksTable,
} from "@/db/schema";

/**
 * Menghasilkan periode YYYYMM berdasarkan zona waktu Asia/Jakarta.
 */
export function getJakartaYearMonth(): string {
  const now = new Date();
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Jakarta",
    year: "numeric",
    month: "2-digit",
  }).formatToParts(now);

  const year = parts.find((p) => p.type === "year")?.value ?? "2026";
  const month = parts.find((p) => p.type === "month")?.value ?? "01";
  return `${year}${month}`;
}

/**
 * Generator kode sekuensial anti-tabrakan (MAX + 1) berformat PREFIX-YYYYMM-XXX.
 */
export async function generateNextCode(
  entity: "dns" | "domain" | "check"
): Promise<string> {
  const ym = getJakartaYearMonth();

  if (entity === "dns") {
    const prefix = `DNS-${ym}-`;
    const rows = await db
      .select({ code: dnsServersTable.code })
      .from(dnsServersTable)
      .where(like(dnsServersTable.code, `${prefix}%`))
      .orderBy(desc(dnsServersTable.code))
      .limit(1);
    return formatNextSequence(prefix, rows[0]?.code);
  }

  if (entity === "domain") {
    const prefix = `DOM-${ym}-`;
    const rows = await db
      .select({ code: filterDomainsTable.code })
      .from(filterDomainsTable)
      .where(like(filterDomainsTable.code, `${prefix}%`))
      .orderBy(desc(filterDomainsTable.code))
      .limit(1);
    return formatNextSequence(prefix, rows[0]?.code);
  }

  const prefix = `CHK-${ym}-`;
  const rows = await db
    .select({ code: protectionChecksTable.checkCode })
    .from(protectionChecksTable)
    .where(like(protectionChecksTable.checkCode, `${prefix}%`))
    .orderBy(desc(protectionChecksTable.checkCode))
    .limit(1);
  return formatNextSequence(prefix, rows[0]?.code);
}

function formatNextSequence(prefix: string, latestCode?: string): string {
  if (!latestCode) {
    return `${prefix}001`;
  }
  const suffix = latestCode.slice(prefix.length);
  const parsed = Number.parseInt(suffix, 10);
  const nextNum = Number.isNaN(parsed) ? 1 : parsed + 1;
  return `${prefix}${String(nextNum).padStart(3, "0")}`;
}
